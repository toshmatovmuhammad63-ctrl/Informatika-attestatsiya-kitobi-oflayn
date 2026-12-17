const V = "att-kitob-v5";
const FILES = ["./", "./index.html", "./bazasi.html", "./manifest.json"];
self.addEventListener("install", e => {
  e.waitUntil(caches.open(V).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET" || new URL(req.url).origin !== location.origin) return;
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
