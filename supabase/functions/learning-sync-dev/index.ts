// In addition to the Supabase gateway JWT, require a signature from Django.
// Only the verification key is deployed. No student data is decrypted here.
import postgres from "npm:postgres@3.4.7";

const bytes = (v: string) => Uint8Array.from(atob(v), c => c.charCodeAt(0));
const verifyKey = crypto.subtle.importKey("raw", bytes("VERIFY_KEY_BASE64"),
  {name: "Ed25519"}, false, ["verify"]);
const sql = postgres(Deno.env.get("SUPABASE_DB_URL")!, {
  prepare: false, max: 1, connect_timeout: 6, idle_timeout: 10,
});
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const reply = (status: number, data: unknown = {}) =>
  Response.json(data,{status,headers:{"cache-control":"no-store"}});

Deno.serve(async req => {
  if (req.method !== "POST") return reply(405);
  const sig = req.headers.get("x-learning-signature");
  if (!sig || sig.length !== 88) return reply(403);
  const length = Number(req.headers.get("content-length"));
  if (!length || length > 6500000) return reply(413);
  const body = await req.arrayBuffer();
  let msg;
  try {
    if (!(await crypto.subtle.verify("Ed25519",await verifyKey,bytes(sig),body))) return reply(403);
    msg = JSON.parse(new TextDecoder().decode(body));
    if (!Number.isInteger(msg.time) || Math.abs(Date.now()/1000 - msg.time)>90 ||
        !uuid.test(msg.source) || msg.audience !== "learning-sync-dev-v1") return reply(403);
  } catch {return reply(403);}
  const {source, action, items, cursor} = msg;
  if (action === "pull") {
    if (!uuid.test(cursor)) return reply(400);
  } else if (action === "push") {
    if (!Array.isArray(items) || !items.length || items.length>50 ||
      !items.every(i=>i && uuid.test(i.record) && Number.isSafeInteger(i.revision) &&
        i.revision>0 && typeof i.ciphertext==="string")) return reply(400);
  } else return reply(400);
  try {
    const result = await sql.begin(async tx => {
      await tx`SET LOCAL ROLE learning_sync_writer`;
      if (action === "pull") {
        return tx`SELECT record,revision,ciphertext FROM learning_app.encrypted_records
          WHERE source=${source} AND record>${cursor} ORDER BY record LIMIT 10`;
      }
      const accepted = [];
      for (const i of items) {
        const rows = await tx`INSERT INTO learning_app.encrypted_records AS current
          (source,record,revision,ciphertext)
          VALUES (${source},${i.record},${i.revision},${i.ciphertext})
          ON CONFLICT(source,record) DO UPDATE SET revision=excluded.revision,
          ciphertext=excluded.ciphertext, updated_at=now()
          WHERE current.revision < excluded.revision
          OR (current.revision=excluded.revision AND current.ciphertext=excluded.ciphertext)
          RETURNING record,revision`;
        if (rows.length !== 1) throw Error("revision");
        accepted.push(rows[0]);
      }
      return accepted;
    });
    return reply(200,{items:result});
  } catch (error) {
    return reply(error.message === "revision" ? 409 : 503);
  }
});
