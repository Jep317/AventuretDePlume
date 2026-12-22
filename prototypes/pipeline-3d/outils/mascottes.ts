// Les modèles des mascottes, allégés, à côté des pages (src/heros.ts les charge à la demande : seule celle qui joue).
// Usage : npx tsx outils/mascottes.ts [dossier] [mascotte…]   (par défaut : apercus/prologue, toutes)
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import sharp from 'sharp'
import { MASCOTTES } from '../src/heros'
import { alleger } from './alleger'
import { racine } from './ressources'

const [dossier = racine('apercus/prologue'), ...qui] = process.argv.slice(2)
mkdirSync(`${dossier}/mascottes`, { recursive: true })
for (const m of qui.length ? qui : Object.keys(MASCOTTES)) {
  const de = racine(`modele/${m}/${m}`), a = `${dossier}/mascottes/${m}`
  const glb = await alleger(readFileSync(de + '.glb'))
  const img = await sharp(readFileSync(de + '.png')).webp({ quality: 90, effort: 6 }).toBuffer()
  writeFileSync(a + '.glb', glb)
  writeFileSync(a + '.webp', img)
  writeFileSync(a + '.json', JSON.stringify(JSON.parse(readFileSync(de + '.json', 'utf8'))))
  console.log(`${m} : ${Math.round((glb.length + img.length) / 1024)} ko`)
}
