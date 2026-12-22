// Le petit serveur des robots : il sert un dossier d'aperçus comme le fait un hébergeur (githack, GitHub Pages) :
// même origine pour toutes les pages, le bon type pour chaque fichier (un module .js refusé sinon), les textes
// compressés en gzip, les autres fichiers tels quels, et de quoi laisser le navigateur garder ce qu'il a déjà lu
// (ETag + Cache-Control). Il compte ce qui part sur le fil, et peut ralentir le débit (banc outils/chargement.cjs).
// Usage : const { servir } = require('./serveur.cjs') ; const s = servir(dossier, { debit: 20 }) ; s.base ; s.compte ; s.fermer()
// (s.serveur : le serveur http lui-même, pour les robots qui en lisent le port.)
const http = require('node:http')
const path = require('node:path')
const fs = require('node:fs')
const zlib = require('node:zlib')

const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.json': 'application/json', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json',
  '.glb': 'model/gltf-binary', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg',
  '.mp3': 'audio/mpeg', '.woff2': 'font/woff2', '.wasm': 'application/wasm',
}
// Ce qu'un hébergeur compresse de lui-même : les textes. Un .glb ou une image partent tels quels.
const COMPRESSES = new Set(['.html', '.js', '.css', '.json', '.svg', '.webmanifest', '.wasm'])

/** Sert `racine`. `debit` : mégabits par seconde (0 : sans limite). `cache` : false pour que rien ne soit gardé. */
function servir(racine, { debit = 0, cache = true } = {}) {
  racine = path.resolve(racine)
  const compte = { requetes: 0, fil: 0, octets: 0, fichiers: [] }
  // Débit limité : toutes les 50 ms, ce que la ligne laisse passer est partagé entre les réponses en cours.
  const file = []
  let minuteur = null
  const couler = () => {
    let reste = Math.max(1024, Math.round((debit * 1e6 / 8) * 0.05))
    while (reste > 0 && file.length) {
      const part = Math.max(512, Math.ceil(reste / file.length))
      for (const e of [...file]) {
        if (!e.r.destroyed) e.r.write(e.corps.subarray(e.i, e.i + part))
        reste -= Math.min(part, e.corps.length - e.i); e.i += part
        if (e.i >= e.corps.length || e.r.destroyed) { e.r.end(); file.splice(file.indexOf(e), 1) }
      }
    }
    if (!file.length) { clearInterval(minuteur); minuteur = null }
  }
  const gz = new Map()   // chemin → { mtime, corps } : on ne compresse qu'une fois
  const serveur = http.createServer((q, r) => {
    const f = path.join(racine, decodeURIComponent(new URL(q.url, 'http://x').pathname))
    if (!f.startsWith(racine) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end() }
    const st = fs.statSync(f)
    const ext = path.extname(f)
    const etag = `"${st.size}-${Math.round(st.mtimeMs)}"`
    const tetes = { 'content-type': TYPES[ext] ?? 'application/octet-stream', etag, 'cache-control': cache ? 'max-age=3600' : 'no-store' }
    compte.requetes++
    if (cache && q.headers['if-none-match'] === etag) { r.writeHead(304, tetes); return r.end() }
    let corps = fs.readFileSync(f)
    compte.octets += corps.length
    if (COMPRESSES.has(ext) && /\bgzip\b/.test(q.headers['accept-encoding'] ?? '')) {
      let c = gz.get(f)
      if (!c || c.mtime !== st.mtimeMs) gz.set(f, (c = { mtime: st.mtimeMs, corps: zlib.gzipSync(corps, { level: 6 }) }))
      corps = c.corps
      tetes['content-encoding'] = 'gzip'
    }
    tetes['content-length'] = corps.length
    compte.fil += corps.length
    compte.fichiers.push([path.relative(racine, f), corps.length])
    r.writeHead(200, tetes)
    if (!debit) return r.end(corps)
    file.push({ r, corps, i: 0 })
    if (!minuteur) minuteur = setInterval(couler, 50)
  }).listen(0)
  return { serveur, base: `http://127.0.0.1:${serveur.address().port}/`, compte, fermer: () => serveur.close() }
}

module.exports = { servir }
