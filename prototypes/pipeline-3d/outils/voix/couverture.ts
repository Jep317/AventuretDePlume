// Ce qui manque au dossier de sons d'une mascotte : ses phrases (celles de Plume, dites à sa façon) et ce que les autres
// lui disent autrement qu'à Plume. Depuis prototypes/pipeline-3d : npx tsx outils/voix/couverture.ts <mascotte> [--copier]
// --copier : reprend d'une autre mascotte les phrases des autres personnages qui sont exactement les mêmes.
import { copyFileSync, existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { pourHeros } from '../../src/heros-textes'

const V = 'apercus/prologue/voix/'
type Son = { qui: string; texte: string; fichier: string }
const lire = (d: string): Record<string, Son> => (existsSync(V + d + 'index.json') ? JSON.parse(readFileSync(V + d + 'index.json', 'utf8')) : {})
const cle = (s: string): string => {
  let h = 0x811c9dc5
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 0x01000193) >>> 0
  return h.toString(16).padStart(8, '0')
}
const m = process.argv[2]
const siens = lire(m + '/')
const autres = readdirSync(V, { withFileTypes: true }).filter((d) => d.isDirectory() && d.name !== m).map((d) => d.name + '/')
const passages = readFileSync('src/passages.textes.ts', 'utf8')
let copies = 0
for (const v of Object.values(lire(''))) {
  const t = pourHeros(v.texte, m as never)
  if (v.qui !== 'plume' && t === v.texte) continue
  if (v.qui === 'plume' && passages.includes(v.texte)) continue // le passage d'une mascotte a ses propres phrases
  const qui = v.qui === 'plume' ? m : v.qui, k = cle(qui + '|' + t)
  if (siens[k]) continue
  const d = qui === m ? undefined : autres.find((x) => lire(x)[k])
  if (d && process.argv.includes('--copier')) {
    siens[k] = lire(d)[k]; copyFileSync(V + d + k + '.mp3', V + m + '/' + k + '.mp3'); copies++
  } else console.log('MANQUE', k, qui, '|', t, d ? `(existe dans ${d})` : '')
}
if (copies) writeFileSync(V + m + '/index.json', JSON.stringify(siens, null, 1))
console.log(m, Object.keys(siens).length, 'sons,', copies, 'repris d’une autre mascotte')
