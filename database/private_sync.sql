-- Development server only. Neither browser role can access this schema.
CREATE ROLE learning_sync_writer NOLOGIN NOINHERIT;
GRANT learning_sync_writer TO postgres;
GRANT USAGE ON SCHEMA learning_app TO learning_sync_writer;
SET LOCAL ROLE learning_app;
CREATE TABLE learning_app.encrypted_records (
  source uuid NOT NULL,
  record uuid NOT NULL,
  revision bigint NOT NULL CHECK(revision>0),
  ciphertext text NOT NULL CHECK(octet_length(ciphertext) BETWEEN 40 AND 6000000),
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY(source,record)
);
ALTER TABLE learning_app.encrypted_records ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON learning_app.encrypted_records FROM PUBLIC,anon,authenticated,service_role;
GRANT SELECT, INSERT, UPDATE (revision,ciphertext,updated_at) ON learning_app.encrypted_records TO learning_sync_writer;
CREATE POLICY private_sync ON learning_app.encrypted_records
  FOR ALL TO learning_sync_writer USING (true) WITH CHECK (true);
RESET ROLE;
