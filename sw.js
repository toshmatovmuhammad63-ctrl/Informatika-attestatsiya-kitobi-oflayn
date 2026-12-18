const V = "att-kitob-demo-v10";
const AUD = "att-audio-demo-v1";
const FILES = ["./", "./index.html", "./bazasi.html", "./manifest.json"];
self.addEventListener("install", e => {
  e.waitUntil(caches.open(V).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V && k !== AUD).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
// Audio: birinchi tinglashda butun MP3 saqlanadi, keyin internetsiz ham ishlaydi
async function audio(req) {
  const url = new URL(req.url); url.search = "";
  const c = await caches.open(AUD);
  let full = await c.match(url.href);
  if (!full) {
    try {
      const r = await fetch(url.href);
      if (!r.ok) return r;
      await c.put(url.href, r.clone());
      full = r;
    } catch (x) {
      return new Response("", { status: 503 });
    }
  }
  const range = req.headers.get("range");
  if (!range) return full;
  const buf = await full.arrayBuffer();
  const m = /bytes=(\d*)-(\d*)/.exec(range) || [];
  const size = buf.byteLength;
  const start = m[1] ? +m[1] : 0;
  const end = m[2] ? Math.min(+m[2], size - 1) : size - 1;
  return new Response(buf.slice(start, end + 1), {
    status: 206,
    headers: { "Content-Type": "audio/mpeg", "Content-Range": `bytes ${start}-${end}/${size}`, "Content-Length": String(end - start + 1), "Accept-Ranges": "bytes" }
  });
}
self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET" || new URL(req.url).origin !== location.origin) return;
  if (new URL(req.url).pathname.endsWith(".mp3")) { e.respondWith(audio(req)); return; }
  const nav = req.mode === "navigate";
  // Bosh sahifa ("/") index.html dan, boshqa sahifalar (masalan bazasi.html) o'z nomi bilan olinadi
  const key = nav && new URL(req.url).pathname.endsWith("/") ? "./index.html" : req;
  e.respondWith(caches.open(V).then(async c => {
    const hit = await c.match(key, { ignoreSearch: true });
    const net = fetch(req).then(res => {
      if (res && res.ok) c.put(key, res.clone());
      return res;
    }).catch(() => null);
    if (hit) { e.waitUntil(net); return hit; }
    return (await net) || new Response("Internet yo'q va bu fayl hali saqlanmagan.", { status: 503, headers: { "Content-Type": "text/plain; charset=utf-8" } });
  }));
});
