// Preuve C, piste pantin 2D : la scène de la preuve A rejouée en changeant seulement des noms.
// Usage : npx tsx outils/preuve-c2d.ts [--detail] [--boucle] [--part=k/n]
//   --boucle : après le plan, la boucle « proposer puis contrôler » de reparer.ts choisit le côté des coudes ;
//   --part=k/n : ne joue qu'une combinaison sur n (pour lancer n processus à la fois).
//
// Pour chaque combinaison de la matrice (objet pris, siège, premier personnage, destination),
// on remplace les noms dans la scène, on la planifie et on la contrôle. Rien d'autre n'est écrit.
// Une combinaison passe si la scène n'est pas refusée et si le contrôle ne trouve aucun défaut
// aux seuils figés ; la lecture stricte est donnée à côté.
import { readFileSync } from 'node:fs'
import { Refus, type BancDef } from '../src/actions/monde'
import type { SceneDef } from '../src/actions/plan'
import { TROUPE_2D } from '../src/piste-2d/corps2d'
import { planifier2 } from '../src/piste-2d/plan2d'
import { reparer } from '../src/piste-2d/reparer'
import { controler, endroits } from './controle2d'

const lire = (f: string) => JSON.parse(readFileSync(new URL(`../commun/${f}`, import.meta.url), 'utf8'))
const banc = lire('banc.json') as BancDef
const mat = lire('matrice-c.json') as { base: string; variantes: Record<string, string[]> }
const base = lire(mat.base) as SceneDef
const detail = process.argv.includes('--detail')
const boucle = process.argv.includes('--boucle')
const [part, parts] = (process.argv.find((a) => a.startsWith('--part='))?.slice(7) ?? '0/1').split('/').map(Number)

const remplace = (objet: string, siege: string, acteur: string, lieu: string): SceneDef => {
  const autre = acteur === 'plume' ? 'barnabe' : 'plume'
  const texte = JSON.stringify(base).replaceAll('"lettre"', `"${objet}"`).replaceAll('"chaise"', `"${siege}"`)
  const sc = JSON.parse(texte) as SceneDef
  sc.acteurs = { a: acteur, b: autre }
  sc.places = { ...sc.places, b: lieu }
  return sc
}

let total = 0
let passe = 0
let propre = 0
const refus = new Map<string, string[]>()
const fautes = new Map<string, number>()
for (const acteur of mat.variantes['acteur-a']) {
  for (const objet of mat.variantes['objet-pris']) {
    for (const siege of mat.variantes.siege) {
      for (const lieu of mat.variantes.destination) {
        const nom = `${acteur} · ${objet} · ${siege} · ${lieu}`
        if (total++ % parts !== part) continue
        if (!TROUPE_2D[acteur]) {
          refus.set('Ce personnage n\u2019existe pas encore sur cette piste.', [...(refus.get('Ce personnage n\u2019existe pas encore sur cette piste.') ?? []), nom])
          continue
        }
        try {
          const sc = planifier2(banc, remplace(objet, siege, acteur, lieu), TROUPE_2D)
          const r = boucle ? reparer(sc).apres : controler(sc)
          const ok = r.fige.length === 0 && r.ecartMax <= 0.005 && r.glisseMax <= 0.005 && r.horsPortee <= 0.002
          if (ok) passe++
          if (ok && r.strict.length === 0) propre++
          for (const s of r.strict) fautes.set(`${s.genre} ${s.a.replace(/^[ab]\./, '')} × ${s.b.replace(/^[ab]\./, '')}`, (fautes.get(`${s.genre} ${s.a.replace(/^[ab]\./, '')} × ${s.b.replace(/^[ab]\./, '')}`) ?? 0) + 1)
          if (detail) console.log(`${ok ? (r.strict.length ? 'passe ' : 'propre') : 'ÉCHEC '}  ${nom.padEnd(40)} figés ${r.fige.length}, stricts ${r.strict.length} en ${endroits(r.strict)} endroits, prise ${(r.ecartMax * 100).toFixed(1)} cm, pied ${(r.glisseMax * 100).toFixed(1)} cm, bras ${(r.courtMin * 100).toFixed(0)} %`)
        } catch (e) {
          if (!(e instanceof Refus)) throw e
          refus.set(e.message, [...(refus.get(e.message) ?? []), nom])
          if (detail) console.log(`REFUS   ${nom.padEnd(40)} ${e.message}`)
        }
      }
    }
  }
}
console.log(`\nPreuve C, piste pantin 2D : ${total} combinaisons.`)
console.log(`Passent aux seuils figés : ${passe} (${Math.round((100 * passe) / total)} %). Sans aucun défaut en lecture stricte : ${propre} (${Math.round((100 * propre) / total)} %).`)
console.log(`Refusées par le planificateur : ${[...refus.values()].reduce((n, l) => n + l.length, 0)}.`)
for (const [m, l] of [...refus].sort((x, y) => y[1].length - x[1].length)) console.log(`  ${String(l.length).padStart(3)} × ${m}`)
if (fautes.size) {
  console.log('Défauts en lecture stricte, par endroit (nombre de combinaisons touchées) :')
  for (const [m, n] of [...fautes].sort((x, y) => y[1] - x[1]).slice(0, 15)) console.log(`  ${String(n).padStart(3)} × ${m}`)
}
