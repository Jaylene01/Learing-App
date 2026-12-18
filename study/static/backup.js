(async () => {
  if (location.origin !== "https://j1-maths-whole-numbers.jaylenepang.chatgpt.site")
    throw Error("请在原站页面运行");
  const key = "math01.orbit.2";
  const raw = localStorage.getItem(key);
  if (!raw) throw Error("此浏览器没有找到旧记录");
  const hash = await crypto.subtle.digest("SHA-256",new TextEncoder().encode(raw));
  const sha256 = Array.from(new Uint8Array(hash),x=>x.toString(16).padStart(2,"0")).join("");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([JSON.stringify({key,raw,sha256})],{type:"application/json"}));
  a.download = "orbit-" + Date.now() + ".json";
  a.click();
  console.log("请另存 SHA-256",sha256);
  setTimeout(()=>URL.revokeObjectURL(a.href),5000);
})();
