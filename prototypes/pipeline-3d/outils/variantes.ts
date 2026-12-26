// Rejoue le contrôle sur des variantes d'un tableau, sans toucher au code : l'objet ailleurs sur
// le meuble, plus petit, plus gros, l'autre main, le personnage plus loin. Pour chaque variante le
// contrôle choisit lui-même le plan (src/juger.ts). Sert à savoir si ce qui marche sur un tableau
// tient ailleurs, ou seulement sur celui qui a servi à régler.
// Usage : npx tsx outils/variantes.ts [scene/pomme.json]      -> écrit scene/<nom>.variantes.json
import type { PrendreMontrer } from '../src/prise'
import { readFileSync, writeFileSync } from 'node:fs'
import type { DefTableau } from '../src/tableau'
import { controler } from './controle'
import { racine } from './ressources'

const fichier = process.argv[2] ?? racine('scene/pomme.json')
const base = JSON.parse(readFileSync(fichier, 'utf8')) as DefTableau
const p0 = base.objets[0].en
const V: [string, (d: DefTableau) => void][] = [
  ['le tableau tel quel', () => {}],
  ['objet plus près du bord', (d) => (d.objets[0].en = [p0[0], p0[1] + 0.06])],
  ['objet plus loin sur le meuble', (d) => (d.objets[0].en = [p0[0], p0[1] - 0.08])],
  ['objet plus à droite', (d) => (d.objets[0].en = [p0[0] + 0.12, p0[1] - 0.01])],
  ['objet devant lui', (d) => (d.objets[0].en = [p0[0] - 0.1, p0[1]])],
  ['petit objet (trois quarts)', (d) => (d.objets[0].echelle = 0.75)],
  ['gros objet (un tiers de plus)', (d) => (d.objets[0].echelle = 1.375)],
  ['main gauche, objet à gauche', (d) => { d.geste!.main = 'L'; d.objets[0].en = [p0[0] - 0.3, p0[1]] }],
  ['personnage plus loin du meuble', (d) => (d.personnages[0].recul = (d.personnages[0].recul ?? 0) + 0.06)],
]
const lignes: unknown[] = []
let propres = 0
for (const [nom, change] of V) {
  const d = structuredClone(base)
  change(d)
  const r = await controler(d, { dir: '/tmp/pipeline-3d/variantes' })
  const pire = r.endroits[0]
  const ch = r.choix as PrendreMontrer['choix']   // les variantes ne rejouent que le geste de la pomme
  const pl = ch.plan
  if (r.propre) propres++
  console.log(`${r.propre ? 'propre  ' : 'DÉFAUTS '} ${nom.padEnd(32)} volumes : ${r.volumes.figes} figées, ${r.volumes.stricts} strictes ; peau : ${r.traversees} en ${r.endroits.length} endroits${pire ? ` (pire ${(pire.max * 100).toFixed(1)} cm, ${pire.quoi})` : ''} ; ${r.recherche!.essayes} essais, ${r.recherche!.secondes} s ; penché ${Math.round(ch.penche * 100)} %${pl.avance ? `, déplacé de ${Math.round(pl.avance * 100)} cm` : ''} ; hors de portée ${(r.horsPortee * 100).toFixed(1)} cm`)
  lignes.push({ nom, propre: r.propre, figees: r.volumes.figes, strictes: r.volumes.stricts, peau: r.traversees, endroitsPeau: r.endroits.length, pire: pire ? { cm: Math.round(pire.max * 1000) / 10, quoi: pire.quoi } : null, plan: pl, penche: ch.penche, horsPortee: r.horsPortee, essais: r.recherche!.essayes, secondes: r.recherche!.secondes })
}
console.log(`${propres} variantes propres sur ${V.length}.`)
writeFileSync(fichier.replace(/\.json$/, '.variantes.json'), JSON.stringify(lignes, null, 1) + '\n')
