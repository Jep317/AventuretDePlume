// Range les compagnons du jeu (Plume et les sept mascottes) dans public/trois/, prêts pour le jeu des exercices :
// le modèle allégé (outils/alleger.ts), une image par couleur (WebP), la fiche. Les noms sont ceux de la
// sauvegarde du jeu (src/data/companions.ts) : owl.glb, owl.turquoise.webp, owl.json.
//   npx tsx outils/compagnons.ts [pistache_jeu boulon_jeu …]
import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import sharp from 'sharp'
import { alleger } from './alleger'

/** modèle -> [compagnon du jeu, nom de sa couleur d'origine] */
const QUI: Record<string, [string, string]> = {
  plume_jeu: ['owl', 'turquoise'], pistache_jeu: ['dragon', 'vert'], boulon_jeu: ['robot', 'gris'], gribouille_jeu: ['dino', 'violet'],
  roussette_jeu: ['fox', 'roux'], ondine: ['ondine', 'marine'], rubis_jeu: ['robin', 'brun'], caramel_jeu: ['rabbit', 'caramel'], paillette_jeu: ['unicorn', 'blanc'],
}
/** Objets de l'aventure montrés aussi sur la carte du jeu (le ponton, src/trois/ponton.ts). */
const OBJETS = ['bateau_loutres']
const SORTIE = '../../public/trois'
mkdirSync(SORTIE, { recursive: true })
const ko = (f: string) => Math.round(statSync(f).size / 1024)
await Promise.all(Object.entries(QUI).filter(([m]) => process.argv.length < 3 || process.argv.includes(m)).map(async ([modele, [id, origine]]) => {
  const d = `modele/${modele}`
  if (!existsSync(`${d}/${modele}.glb`)) return
  const fiche = JSON.parse(readFileSync(`${d}/${modele}.json`, 'utf8')) as { images: Record<string, string> }
  writeFileSync(`${SORTIE}/${id}.glb`, await alleger(new Uint8Array(readFileSync(`${d}/${modele}.glb`)), true))
  writeFileSync(`${SORTIE}/${id}.json`, JSON.stringify(fiche))
  const images = []
  for (const [tenue, png] of Object.entries(fiche.images)) {
    const f = `${SORTIE}/${id}.${tenue || origine}.webp`
    await sharp(`${d}/${png}`).webp({ quality: 86, effort: 5 }).toFile(f)
    images.push(ko(f))
  }
  console.log(`${id} : modèle ${ko(`${SORTIE}/${id}.glb`)} ko, images ${images.join(' + ')} ko`)
}))
for (const o of OBJETS.filter((x) => process.argv.length < 3 || process.argv.includes(x))) {
  const d = 'modele/objets'
  writeFileSync(`${SORTIE}/${o}.glb`, await alleger(new Uint8Array(readFileSync(`${d}/${o}.glb`)), true))
  writeFileSync(`${SORTIE}/${o}.json`, readFileSync(`${d}/${o}.json`))
  await sharp(`${d}/${o}.png`).webp({ quality: 90, effort: 5 }).toFile(`${SORTIE}/${o}.webp`)
  console.log(`${o} : modèle ${ko(`${SORTIE}/${o}.glb`)} ko, image ${ko(`${SORTIE}/${o}.webp`)} ko`)
}
