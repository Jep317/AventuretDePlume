// Service worker minimal : garde une copie du jeu pour jouer sans réseau.
const CACHE = 'plume-v1'
const FILES = ['./', './index.html', './manifest.webmanifest', './favicon.svg']
const AVENTURE = /\/(assets|voix|sons|mascottes|vestiaire)\/|\/(?!index\.)[\w-]+\.html$|\/lien\.json$/

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()))
})
self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE && !k.startsWith('plume-iles')).map((k) => caches.delete(k)))).then(() => self.clients.claim()),
  )
})
// Réseau d'abord (pour recevoir les mises à jour), cache si hors ligne.
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return
  // L'aventure (des dizaines de Mo) reste au navigateur : cette réserve ne garde que le jeu.
  if (AVENTURE.test(new URL(e.request.url).pathname)) return
  e.respondWith(
    fetch(e.request)
      .then((r) => {
        const copy = r.clone()
        if (r.ok && new URL(e.request.url).origin === location.origin) caches.open(CACHE).then((c) => c.put(e.request, copy))
        return r
      })
      .catch(() => caches.match(e.request).then((r) => r || caches.match('./index.html'))),
  )
})
