// Le vestiaire du jeu en 3D, prêt à être servi à côté des pages : vérifie que chaque pièce fabriquée est bien un objet
// du jeu, dans les mêmes couleurs et à la même place, puis écrit vestiaire/<mascotte>/ (modèles allégés, une image
// WebP par couleur, index.json).
// Usage : npx tsx outils/vestiaire.ts <dossier des pages> [mascotte]     (apercus/prologue)
import { mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import sharp from 'sharp'
import type { FichePiece } from '../src/personnage'
import { alleger } from './alleger'
import { racine } from './ressources'

// Les objets du jeu sont des dessins React : la fabrique d'éléments doit exister avant de les lire (tsx, sans navigateur).
Object.assign(globalThis, { React: await import('react' as string) })
const { COLORS, ITEMS } = await import('../../../src/data/wardrobe')

const [dossier, perso = 'plume'] = process.argv.slice(2)
if (!dossier) throw new Error('usage : npx tsx outils/vestiaire.ts <dossier des pages> [mascotte]')
const PLACE: Record<string, string> = { tete: 'head', yeux: 'eyes', cou: 'neck', corps: 'body', pieds: 'feet', dos: 'back' }
const teintes = readFileSync(racine('atelier/pieces/vestiaire/_jeu.py'), 'utf8')
const erreurs: string[] = []
for (const [c, { hex }] of Object.entries(COLORS)) if (!teintes.includes(`${c}='${hex}'`)) erreurs.push(`la teinte « ${c} » n'est pas celle du jeu (${hex})`)
const src = racine(`modele/${perso}/vestiaire/`)
const but = `${dossier}/vestiaire/${perso}/`
rmSync(but, { recursive: true, force: true })
mkdirSync(but, { recursive: true })
const index: Record<string, unknown> = {}
let poids = 0
const ecrire = (nom: string, b: Uint8Array | string) => { writeFileSync(but + nom, b); poids += b.length }
// La casquette de Barnabé est une pièce de l'histoire (modele/plume/casquette, une seule couleur) ET un cadeau du vestiaire.
const PIECES = [...readdirSync(src).filter((x) => x.endsWith('.json')).sort().map((f) => ({ f, src, couleurs: undefined as string[] | undefined })), ...(perso === 'plume' ? [{ f: 'casquette.json', src: racine('modele/plume/'), couleurs: ['marine'] }] : [])]
for (const { f, src, couleurs } of PIECES) {
  const fiche = { ...(JSON.parse(readFileSync(src + f, 'utf8')) as FichePiece), ...(couleurs && { couleurs }) }
  const item = ITEMS.find((i) => i.id === fiche.id)
  if (!item) { erreurs.push(`« ${fiche.id} » n'est pas un objet du jeu`); continue }
  if (item.slot !== PLACE[fiche.emplacement]) erreurs.push(`« ${fiche.id} » : emplacement ${fiche.emplacement}, dans le jeu ${item.slot}`)
  if (item.colors.join() !== fiche.couleurs!.join()) erreurs.push(`« ${fiche.id} » : couleurs ${fiche.couleurs}, dans le jeu ${item.colors}`)
  if (fiche.controle.erreurs.length) erreurs.push(`« ${fiche.id} » : ${fiche.controle.erreurs.join(' ; ')}`)
  ecrire(`${fiche.id}.glb`, await alleger(new Uint8Array(readFileSync(src + fiche.id + '.glb'))))
  ecrire(f, JSON.stringify({ ...fiche, mesures: undefined, controle: undefined }))
  for (const [i, c] of fiche.couleurs!.entries()) ecrire(`${fiche.id}.${c}.webp`, await sharp(src + fiche.images[i ? c : '']).webp({ quality: 88, effort: 6 }).toBuffer())
  index[fiche.id] = { nom: item.name, emplacement: item.slot, couleurs: item.colors }
}
ecrire('index.json', JSON.stringify(index))
const communs = ITEMS.filter((i) => !i.only || (perso === 'plume' && i.only === 'owl')).length
console.log(`${Object.keys(index).length} objets sur ${communs} pour ${perso}, ${(poids / 1e6).toFixed(2)} Mo dans ${but}`)
for (const e of erreurs) console.log('ERREUR  ' + e)
process.exit(erreurs.length ? 1 : 0)
