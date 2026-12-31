const C = "muscu-1798701488";
const FILES = ["./", "index.html", "manifest.webmanifest", "icons/icon-180.png", "icons/icon-192.png", "icons/icon-512.png", "vendor/three.min.js", "vendor/OrbitControls.js", "vendor/chart.umd.min.js", "vendor/zxing.min.js"];
self.addEventListener("install", e => { e.waitUntil(caches.open(C).then(c => c.addAll(FILES.map(f => new Request(f, { cache: "reload" })))).then(() => self.skipWaiting())); });
self.addEventListener("activate", e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== C && !k.startsWith("muscu-anatomy") && !k.startsWith("muscu-photos") && !k.startsWith("muscu-langues")).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener("fetch", e => {
  const u = new URL(e.request.url);
  // photos des exercices (free-exercise-db) et vignettes : gardées une fois vues, dans un cache qui survit aux mises à jour (30/11)
  // demandées en CORS (jsdelivr l'autorise) : réponse lisible, on ne garde que les bonnes (jamais une erreur ni une réponse opaque)
  const isPhoto = u.href.startsWith("https://cdn.jsdelivr.net/gh/yuhonas/free-exercise-db"), isThumb = u.origin === location.origin && (u.pathname.includes("/exthumbs/") || u.pathname.includes("/rangs/")); // + blasons des rangs (29/12)
  if (e.request.method === "GET" && (isPhoto || isThumb)) {
    e.respondWith(caches.open("muscu-photos-1").then(c => c.match(e.request.url).then(hit => hit || fetch(isPhoto ? new Request(e.request.url, { mode: "cors", credentials: "omit" }) : e.request).then(r => { if (r.ok) c.put(e.request.url, r.clone()); return r; })))); return; }
  if (e.request.method !== "GET" || u.origin !== location.origin || u.pathname.endsWith("version.json")) return; // Supabase, IA, Open Food Facts : réseau direct
  if (u.pathname.includes("/aliments/")) return; // base d'aliments : gardée une seule fois, dans IndexedDB (aliments.js), pas en double ici
  if (e.request.mode === "navigate") { e.respondWith(fetch(e.request, { cache: "no-store" }).then(r => { const cp = r.clone(); caches.open(C).then(c => c.put("index.html", cp)); return r; }).catch(() => caches.match("index.html"))); return; }
  if (u.pathname.includes("/i18n/")) return; // langues : gardées par i18n.js dans leur propre cache (muscu-langues-1), pas en double ici
  // modèle anatomique (2 Mo) : cache séparé qui survit aux mises à jour de l'app
  if (u.pathname.includes("/anatomy/")) { e.respondWith(caches.open("muscu-anatomy-1").then(c => c.match(e.request).then(hit => hit || fetch(e.request).then(r => { if (r.ok) c.put(e.request, r.clone()); return r; })))); return; }
  e.respondWith(caches.match(e.request).then(hit => hit || fetch(e.request).then(r => { const cp = r.clone(); caches.open(C).then(c => c.put(e.request, cp)); return r; })));
});
