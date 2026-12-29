// Réseau d'abord, cache en secours : le jeu reste jouable hors connexion après une première visite.
importScripts("version.js");
const CACHE = `neptune-${VERSION}`, FICHIERS = ["./", "version.js", "mots.js", "regles.js", "joueurs.js", "reprise.js", "elo.js", "scores.js", "scan.js", "maj.js", "lib/qrcode.js", "lib/jsQR.js", "aube.js", "app.js", "manifest.webmanifest", "icone-192.png", "icone-512.png"];
self.addEventListener("install", e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FICHIERS.map(f => new Request(f, { cache: "reload" })))).then(() => self.skipWaiting())));
self.addEventListener("activate", e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => /^neptune-[\d.]+$/.test(k) && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener("fetch", e => {
  if (e.request.method !== "GET") return;
  // Nos fichiers sont toujours revérifiés auprès du serveur : sans cela, le navigateur peut garder dix minutes un fichier d'une autre version que les autres.
  const ici = new URL(e.request.url).origin === location.origin;
  e.respondWith(fetch(e.request, ici ? { cache: "no-cache" } : {}).then(r => {
    const copie = r.clone();
    e.waitUntil(caches.open(CACHE).then(c => c.put(e.request, copie)).catch(() => {}));
    return r;
  }).catch(() => caches.open(CACHE).then(async c => await c.match(e.request) ?? c.match(e.request, { ignoreSearch: true })).then(r => r || Response.error())));
});
