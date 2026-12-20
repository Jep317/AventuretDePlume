import { readFileSync } from 'node:fs'
import { Vector3 } from 'three'
import { newParts, Rig } from '../../personnages-libres/src/rig'
import { planifier } from '../src/actions/plan'
import { TROUPE } from '../src/actions/troupe'
const banc = JSON.parse(readFileSync(new URL('../commun/banc.json', import.meta.url), 'utf8'))
const def = JSON.parse(readFileSync(new URL('../commun/scene-a.json', import.meta.url), 'utf8'))
const sc = planifier(banc, def, TROUPE)
const qui = process.argv[2] ?? 'a'
const side = (process.argv[3] ?? 'R') as 'L' | 'R'
const a = sc.acteur(qui)
const r = new Rig(a.corps.shape, newParts())
const f = (v: Vector3) => v.toArray().map((x) => x.toFixed(3)).join(' ')
for (const ts of process.argv.slice(4)) {
  const t = Number(ts)
  const m = sc.at(t)
  const p = m.poses[qui]
  r.apply(p)
  const [w, e, sh, at, hold] = side === 'L' ? [r.wristL, r.elbowL, r.shoulderL, p.palmAtL, p.holdL] : [r.wristR, r.elbowR, r.shoulderR, p.palmAtR, p.holdR]
  const c = new Vector3().copy(w).sub(e).normalize().multiplyScalar(a.corps.shape.handOff ?? 0.05).add(w)
  console.log(t, 'hold', hold.toFixed(2), 'palmAt', f(at), 'centre', f(c), 'sh', f(sh), 'el', f(e), 'wr', f(w), 'd', sh.distanceTo(at).toFixed(3), 'pushed', r.pushed[side].toFixed(3), 'hip', f(p.hip), 'yaw', p.yaw.toFixed(2), 'bend', p.bend.toFixed(2), 'pitch', p.pitch.toFixed(2))
  for (const [id, o] of Object.entries(m.objets)) console.log('   ', id, f(o.pos))
}
