// Joue le début de l'aventure sur l'écran d'essai, dans un vrai navigateur, comme l'enfant :
// chaque toucher passe par la page, et la partie enregistrée par la page est comparée à celle
// que le moteur prévoit. Rend le relevé de ce qui manque encore à l'écran.
//
//   node outils/aventure/jouer-ecran.mjs [--erreurs] [--etoiles] [--courrier] [--taille=844x390]
//        [--json=releve.json] [--captures=dossier] [--dist=dossier déjà construit]
//   CHROMIUM=/chemin/vers/chrome si Playwright n'a pas son propre navigateur.
//
// Sans --dist, la page est servie par Vite, depuis les sources (rien à construire avant).
// --courrier : l'essai du courrier du jour (les sept courriers d'essai, refus compris) au lieu du prologue ;
//   avec --dist, le dossier doit avoir été construit avec VITE_ADVENTURE_PREVIEW=courrier.
import { createServer as serveStatic } from 'node:http'
import { readFile } from 'node:fs/promises'
import { extname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createServer } from 'vite'

const racine = resolve(fileURLToPath(import.meta.url), '../../..')
const options = Object.fromEntries(process.argv.slice(2).map((a) => a.replace(/^--/, '').split('=')).map(([k, v]) => [k, v ?? true]))

process.env.VITE_ADVENTURE_PREVIEW = options.courrier ? 'courrier' : '1'
// Le jeu habituel lit sa sauvegarde en se chargeant : ici, il n'y en a pas.
const rien = new Map()
globalThis.localStorage ??= { getItem: (k) => rien.get(k) ?? null, setItem: (k, v) => void rien.set(k, String(v)), removeItem: (k) => void rien.delete(k) }
const vite = await createServer({ root: racine, logLevel: 'error', server: { port: 0, host: '127.0.0.1' }, appType: 'spa' })

let adresse
let statique
if (options.dist) {
  const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.json': 'application/json', '.webmanifest': 'application/manifest+json' }
  statique = serveStatic(async (req, res) => {
    const chemin = decodeURIComponent(new URL(req.url, 'http://x').pathname)
    try {
      const fichier = join(resolve(options.dist), chemin === '/' ? 'index.html' : chemin)
      res.writeHead(200, { 'content-type': TYPES[extname(fichier)] ?? 'application/octet-stream' }).end(await readFile(fichier))
    } catch {
      res.writeHead(404).end()
    }
  })
  await new Promise((ok) => statique.listen(0, '127.0.0.1', ok))
  adresse = `http://127.0.0.1:${statique.address().port}/`
} else {
  await vite.listen()
  adresse = vite.resolvedUrls.local[0]
}

let code = 0
try {
  const { jouer } = await vite.ssrLoadModule('/outils/aventure/jouer-ecran.ts')
  code = await jouer(adresse, options)
} catch (e) {
  console.error(e)
  code = 1
} finally {
  await vite.close()
  statique?.close()
}
process.exit(code)
