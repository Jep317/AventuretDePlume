// Essai de la boucle « proposer puis contrôler » sur la piste pantin 2D.
// Usage : npx tsx outils/boucle2d.ts [scene-a] [--detail] [--json=fichier]
//   --json : range les choix gardés dans un fichier, pour que la page les rejoue sans recalculer.
//
// La scène est planifiée comme d'habitude, puis reparer.ts propose, pour chaque défaut de bras que
// le contrôle trouve, de tenir le coude d'un même côté pendant le geste, et garde ce que le
// contrôle juge le plus propre. On donne le contrôle entier avant et après.
import { readFileSync, writeFileSync } from 'node:fs'
import { Refus, type BancDef } from '../src/actions/monde'
import type { SceneDef } from '../src/actions/plan'
import { TROUPE_2D } from '../src/piste-2d/corps2d'
import { duree, endroits, type Rapport } from '../src/piste-2d/controle'
import { planifier2 } from '../src/piste-2d/plan2d'
import { reparer } from '../src/piste-2d/reparer'

const args = process.argv.slice(2)
const nomScene = args.find((a) => !a.startsWith('--')) ?? 'scene-a'
const lire = (f: string) => JSON.parse(readFileSync(new URL(`../commun/${f}`, import.meta.url), 'utf8'))
const cm = (v: number) => (v * 100).toFixed(1) + ' cm'
const ligne = (nom: string, r: Rapport) => console.log(`${nom} : seuils figés ${r.fige.length} défauts en ${endroits(r.fige)} endroits ; lecture stricte ${r.strict.length} en ${endroits(r.strict)} ; bras le plus court ${(r.courtMin * 100).toFixed(0)} % ; plus grand saut ${cm(r.sautMax)} ; prise ${cm(r.ecartMax)}.`)
try {
  const sc = planifier2(lire('banc.json') as BancDef, lire(`${nomScene}.json`) as SceneDef, TROUPE_2D)
  const r = reparer(sc)
  ligne('Avant', r.avant)
  ligne('Après', r.apres)
  console.log(`${r.gardes.length} propositions gardées, ${r.abandons} défauts de bras laissés, ${r.essais} contrôles, ${(r.ms / 1000).toFixed(1)} s de calcul.`)
  for (const g of r.gardes) console.log(`  ${g.qui} bras ${g.bras} : coude tenu du côté ${g.sens > 0 ? '+' : '−'} de ${g.de.toFixed(2)} à ${g.a.toFixed(2)} s (pour : ${g.pour})`)
  const sortie = args.find((x) => x.startsWith('--json='))
  if (sortie) writeFileSync(sortie.slice(7), JSON.stringify({ scene: nomScene, avant: { fige: r.avant.fige.length, strict: r.avant.strict.length }, apres: { fige: r.apres.fige.length, strict: r.apres.strict.length }, essais: r.essais, gardes: r.gardes }, null, 1) + '\n')
  if (args.includes('--detail')) for (const s of [...r.apres.strict].sort((x, y) => y.pire - x.pire)) console.log(`  reste  ${s.genre.padEnd(16)} ${s.a} × ${s.b} : ${cm(s.pire)} pendant ${duree(s).toFixed(2)} s (pire à ${s.tPire.toFixed(2)} s)`)
} catch (e) {
  if (!(e instanceof Refus)) throw e
  console.log('SCÈNE REFUSÉE :', e.message)
}
