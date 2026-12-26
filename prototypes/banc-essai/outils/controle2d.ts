// Contrôle de la piste pantin 2D, sur toute la durée de la scène, à 60 images par seconde.
// Usage : npx tsx outils/controle2d.ts [scene-a] [--detail]
//
// En 2D, deux dessins ne se « traversent » pas : ce qui se voit, c'est
//   - une chose dessinée devant une autre alors qu'elle est derrière dans la pièce (ordre faux) ;
//   - deux choses qui se recouvrent dans l'image alors qu'elles sont au même endroit de la pièce
//     (un corps dans un meuble, une main dans une table) : c'est la traversée de cette piste ;
//   - un ordre qui s'inverse d'une image à l'autre pendant que les deux dessins se recouvrent
//     (une « saute » de couche) ;
//   - une main qui n'arrive pas sur sa prise, un pied posé qui glisse, une patte trop tirée,
//     un bras dessiné plus court que lui-même, un morceau qui saute d'une image à l'autre ;
//   - une main ou un objet qui passe devant un œil.
// Un bras dessiné à moins de 80 % de sa longueur et un morceau qui bouge de plus de 6 cm en une
// image comptent comme des défauts (remarque de la revue du 20/12 : ils se voient).
// Deux lectures, comme pour la piste 3D : les seuils figés (plus de 1 cm pendant plus de 0,1 s)
// et la lecture stricte (plus de 3 mm, même sur une seule image).
import { readFileSync, writeFileSync } from 'node:fs'
import { Refus, type BancDef } from '../src/actions/monde'
import type { SceneDef } from '../src/actions/plan'
import { TROUPE_2D } from '../src/piste-2d/corps2d'
import { controler, duree, endroits, FIGE } from '../src/piste-2d/controle'
import { planifier2, type Scene2 } from '../src/piste-2d/plan2d'

export { controler, endroits, type Rapport, type Suivi } from '../src/piste-2d/controle'

function main(): void {
  const args = process.argv.slice(2)
  const detail = args.includes('--detail')
  const nomScene = args.find((a) => !a.startsWith('--')) ?? 'scene-a'
  const banc = JSON.parse(readFileSync(new URL('../commun/banc.json', import.meta.url), 'utf8')) as BancDef
  const scene = JSON.parse(readFileSync(new URL(`../commun/${nomScene}.json`, import.meta.url), 'utf8')) as SceneDef
  let sc: Scene2
  try {
    sc = planifier2(banc, scene, TROUPE_2D)
  } catch (e) {
    if (e instanceof Refus) {
      console.log('SCÈNE REFUSÉE :', e.message)
      return
    }
    throw e
  }
  const { images, fige, strict, ecartMax, ecartT, horsPortee, glisseMax, glisseT, etireMax, courtMin, courtT, sautMax, sautQuoi } = controler(sc)
  const cm = (v: number) => (v * 100).toFixed(1) + ' cm'
  console.log(`Piste pantin 2D, ${scene.nom} : ${sc.duree.toFixed(1)} s, ${images} images.`)
  console.log(`Seuils figés (plus de 1 cm, plus de 0,1 s) : ${fige.length} défauts en ${endroits(fige)} endroits.`)
  console.log(`Lecture stricte (plus de 3 mm, même une image) : ${strict.length} défauts en ${endroits(strict)} endroits.`)
  for (const g of ['traversée', 'ordre faux', 'saute de couche', 'devant un œil', 'bras raccourci', 'saut']) console.log(`  ${g} : ${strict.filter((s) => s.genre === g).length} (figés : ${fige.filter((s) => s.genre === g).length})`)
  console.log(`Main sur sa prise : écart le plus grand ${cm(ecartMax)} à ${ecartT.toFixed(2)} s (seuil ${cm(FIGE.ecart)}). Cible hors de portée : ${cm(horsPortee)}.`)
  console.log(`Pied posé qui glisse : ${cm(glisseMax)} à ${glisseT.toFixed(2)} s (seuil ${cm(FIGE.glisse)}).`)
  console.log(`Patte tirée au-delà de sa longueur : ${(Math.max(0, etireMax) * 100).toFixed(1)} % (seuil 3 %). Bras dessiné le plus court : ${(courtMin * 100).toFixed(0)} % de sa longueur à ${courtT.toFixed(2)} s.`)
  console.log(`Plus grand déplacement d'une image à l'autre : ${cm(sautMax)} (${sautQuoi}).`)
  if (detail) {
    const tri = [...strict].sort((x, y) => y.pire - x.pire)
    for (const s of tri) console.log(`  ${s.genre.padEnd(16)} ${s.a} × ${s.b} : ${cm(s.pire)} pendant ${duree(s).toFixed(2)} s (de ${s.t0.toFixed(2)} à ${s.t1.toFixed(2)} s, pire à ${s.tPire.toFixed(2)})`)
  }
  const sortie = args.find((a) => a.startsWith('--json='))
  if (sortie) writeFileSync(sortie.slice(7), JSON.stringify({ scene: scene.nom, duree: sc.duree, fige: { defauts: fige.length, endroits: endroits(fige) }, strict: { defauts: strict.length, endroits: endroits(strict), liste: strict }, ecartMax, horsPortee, glisseMax, etireMax, courtMin, sautMax, sautQuoi }, null, 1))
}
if (process.argv[1]?.endsWith('controle2d.ts')) main()
