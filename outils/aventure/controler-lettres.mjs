// Contrôle des lettres du courrier du jour AVANT qu'elles entrent dans le jeu :
//   node outils/aventure/controler-lettres.mjs outils/aventure/lettres-brouillon.json [--json=sortie.json]
// Pour chaque lettre : ses dictées et ses mots existent, chaque mot annoncé est écrit dans le texte,
// et ce que l'enfant lit seul ou avec Plume quand ses dictées (et celles d'avant) ont deux étoiles.
import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createServer } from 'vite'

const racine = resolve(fileURLToPath(import.meta.url), '../../..')
const [fichier, ...reste] = process.argv.slice(2)
const options = Object.fromEntries(reste.map((a) => a.replace(/^--/, '').split('=')).map(([k, v]) => [k, v ?? true]))
if (!fichier) {
  console.error('Donne le fichier des lettres à contrôler.')
  process.exit(2)
}
// Le jeu habituel lit sa sauvegarde en se chargeant : ici, il n'y en a pas.
const rien = new Map()
globalThis.localStorage ??= { getItem: (k) => rien.get(k) ?? null, setItem: (k, v) => void rien.set(k, String(v)), removeItem: (k) => void rien.delete(k) }
const vite = await createServer({ root: racine, logLevel: 'error', server: { middlewareMode: true }, appType: 'custom' })
let code = 0
try {
  const { controler } = await vite.ssrLoadModule('/outils/aventure/controler-lettres.ts')
  code = await controler(JSON.parse(await readFile(resolve(fichier), 'utf8')), options)
} catch (e) {
  console.error(e)
  code = 1
} finally {
  await vite.close()
}
process.exit(code)
