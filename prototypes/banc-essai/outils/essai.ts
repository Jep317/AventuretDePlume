// Essai sans affichage : joue une scène avec le squelette seul et relève ce qui cloche.
// Usage : npx tsx outils/essai.ts [scene.json]
import { readFileSync } from 'node:fs'
import { Vector3 } from 'three'
import { newParts, Rig } from '../../personnages-libres/src/rig'
import { planifier, type SceneDef } from '../src/actions/plan'
import { TROUPE } from '../src/actions/troupe'
import { Refus, type BancDef } from '../src/actions/monde'

const banc = JSON.parse(readFileSync(new URL('../commun/banc.json', import.meta.url), 'utf8')) as BancDef
const def = JSON.parse(readFileSync(process.argv[2] ?? new URL('../commun/scene-a.json', import.meta.url), 'utf8')) as SceneDef
let sc
try {
  sc = planifier(banc, def, TROUPE)
} catch (e) {
  if (e instanceof Refus) {
    console.log('REFUS :', e.message)
    process.exit(2)
  }
  throw e
}
console.log(`durée ${sc.duree.toFixed(1)} s`)
for (const e of sc.evenements) console.log(`  ${e.t0.toFixed(2)} → ${e.t1.toFixed(2)}  ${e.texte}`)
const rigs = Object.fromEntries(sc.acteurs.map((a) => [a.id, new Rig(a.corps.shape, newParts())]))
const prev: Record<string, { fl: Vector3; fr: Vector3; hip: Vector3; wl: Vector3; wr: Vector3 } | null> = {}
const pire = { bras: 0, jambe: 0, prise: 0, pousse: 0, glisse: 0, saut: 0, sol: 0 }
const quand: Record<string, string> = {}
const note = (k: keyof typeof pire, v: number, t: number, qui: string) => {
  if (v > pire[k]) {
    pire[k] = v
    quand[k] = `${qui} à ${t.toFixed(2)} s`
  }
}
const DET = process.env.DET ? Number(process.env.DET) : 0
const dt = 1 / 60
for (let t = 0; t <= sc.duree; t += dt) {
  const m = sc.at(t)
  for (const a of sc.acteurs) {
    const p = m.poses[a.id]
    const r = rigs[a.id]
    r.apply(p)
    if (DET && Math.abs(t - DET) < 0.06) console.log(t.toFixed(3), a.id, 'hip', p.hip.toArray().map((x) => x.toFixed(3)).join(' '), 'yaw', p.yaw.toFixed(2), 'fL', p.footL.toArray().map((x) => x.toFixed(3)).join(' '), 'fR', p.footR.toArray().map((x) => x.toFixed(3)).join(' '), 'wL', r.wristL.toArray().map((x) => x.toFixed(3)).join(' '), 'strain', r.strain.legL.toFixed(3), r.strain.legR.toFixed(3))
    note('bras', Math.max(r.strain.armL, r.strain.armR), t, a.id)
    note('jambe', Math.max(r.strain.legL, r.strain.legR), t, a.id)
    note('sol', Math.max(0, -p.footL.y, -p.footR.y), t, a.id)
    for (const k of m.prises) {
      if (k.acteur !== a.id || !k.tenu) continue
      const w = k.main === 'L' ? r.wristL : r.wristR
      const e = k.main === 'L' ? r.elbowL : r.elbowR
      const c = new Vector3().copy(w).sub(e).normalize().multiplyScalar(a.corps.shape.handOff ?? 0.05).add(w)
      note('prise', c.distanceTo(k.point), t, `${a.id} main ${k.main}`)
      note('pousse', r.pushed[k.main], t, `${a.id} main ${k.main}`)
    }
    const q = prev[a.id]
    if (q) {
      if (p.footL.y < 1e-4 && q.fl.y < 1e-4) note('glisse', Math.hypot(p.footL.x - q.fl.x, p.footL.z - q.fl.z), t, a.id + ' pied L')
      if (p.footR.y < 1e-4 && q.fr.y < 1e-4) note('glisse', Math.hypot(p.footR.x - q.fr.x, p.footR.z - q.fr.z), t, a.id + ' pied R')
      note('saut', Math.max(p.hip.distanceTo(q.hip) - 0.03, r.wristL.distanceTo(q.wl) - 0.05, r.wristR.distanceTo(q.wr) - 0.05, 0), t, a.id)
      q.fl.copy(p.footL); q.fr.copy(p.footR); q.hip.copy(p.hip); q.wl.copy(r.wristL); q.wr.copy(r.wristR)
    } else prev[a.id] = { fl: p.footL.clone(), fr: p.footR.clone(), hip: p.hip.clone(), wl: r.wristL.clone(), wr: r.wristR.clone() }
  }
}
for (const [k, v] of Object.entries(pire)) console.log(`${k.padEnd(7)} ${(v * 100).toFixed(2)} cm  ${quand[k] ?? ''}`)
