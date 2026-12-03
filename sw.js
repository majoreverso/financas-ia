// Service worker: guarda a "casca" do app (abre offline) e recebe o "Compartilhar" do Android.
// Dados financeiros NUNCA passam por aqui: eles vão direto do app para as Planilhas Google.
const CACHE = "financas-v2";
const SHELL = ["./", "index.html", "style.css", "app.js", "data.js", "config.js", "manifest.webmanifest", "icon.svg", "icon-192.png"];

self.addEventListener("install", (e) => e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting())));
self.addEventListener("activate", (e) => e.waitUntil(
  caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE && k !== "share-inbox").map((k) => caches.delete(k)))).then(() => self.clients.claim())));

self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  if (url.origin !== location.origin) return;                      // Google APIs: sempre direto na rede

  // Compartilhar (Android): guarda texto/foto e abre o app
  if (e.request.method === "POST" && url.pathname.endsWith("/share")) {
    e.respondWith((async () => {
      const form = await e.request.formData();
      const text = ["title", "text", "url"].map((k) => form.get(k)).filter(Boolean).join("\n");
      const file = form.get("image");
      const cache = await caches.open("share-inbox");
      await cache.put("meta", new Response(JSON.stringify({ text, hasImage: !!(file && file.size) })));
      if (file && file.size) await cache.put("image", new Response(file, { headers: { "content-type": file.type || "image/jpeg" } }));
      return Response.redirect(new URL("./?share=1", self.registration.scope).href, 303);
    })());
    return;
  }

  if (e.request.method !== "GET") return;
  // rede primeiro (pega atualizações); sem internet, usa a cópia guardada
  e.respondWith(fetch(e.request).then((r) => {
    if (r.ok) { const copy = r.clone(); caches.open(CACHE).then((c) => c.put(e.request, copy)); }
    return r;
  }).catch(() => caches.match(e.request, { ignoreSearch: true }).then((r) => r || caches.match("index.html"))));
});
