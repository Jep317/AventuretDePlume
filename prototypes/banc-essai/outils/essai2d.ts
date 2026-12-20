// Déroule la scène pour les pantins, sans rien afficher : dit ce qui se passe et où chacun se place.
import { readFileSync } from 'node:fs'
import { Refus, type BancDef } from '../src/actions/monde'
import type { SceneDef } from '../src/actions/plan'
import { TROUPE_2D } from '../src/piste-2d/corps2d'
import { planifier2 } from '../src/piste-2d/plan2d'

const banc = JSON.parse(readFileSync(new URL('../commun/banc.json', import.meta.url), 'utf8')) as BancDef
const scene = JSON.parse(readFileSync(new URL(`../commun/${process.argv[2] ?? 'scene-a'}.json`, import.meta.url), 'utf8')) as SceneDef
try {
  const sc = planifier2(banc, scene, TROUPE_2D)
  console.log(`durée ${sc.duree.toFixed(1)} s`)
  for (const e of sc.evenements) console.log(`${e.t0.toFixed(2).padStart(6)} → ${e.t1.toFixed(2).padStart(6)}  ${e.texte}`)
  for (const a of sc.acteurs) console.log(a.id, 'finit en', a.pose.x.toFixed(2), a.pose.z.toFixed(2), a.tient ? `tient ${a.tient.objet} (${a.tient.main})` : '')
  if (process.argv[3]) {
    for (const t of process.argv.slice(3).map(Number)) {
      const m = sc.at(t)
      console.log(t, JSON.stringify(m.poses, (_k, v) => (typeof v === 'number' ? Math.round(v * 1000) / 1000 : v)))
      console.log(JSON.stringify(m.objets, (_k, v) => (typeof v === 'number' ? Math.round(v * 1000) / 1000 : v)))
    }
  }
} catch (e) {
  if (e instanceof Refus) console.log('REFUS :', e.message)
  else throw e
}
