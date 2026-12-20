// La scène assemblée : les deux personnages, les objets qu'ils manipulent, la caméra.
import { Quaternion, Vector3 } from 'three'
import { actBarnabe, BARNABE_SPOTS } from './barnabe-acts'
import type { Character } from './characters'
import { BROOM, SLIPPERS } from './layout'
import { aim, clamp, hash, lerp, pulse, ramp, smoother } from './mathx'
import { actPlume, letterState } from './plume-acts'
import { newPose, type Pose } from './rig'
import type { Icon, Room } from './room'
import { CHAPTERS, newProps, T } from './stage'

export interface Shot {
  pos: Vector3
  target: Vector3
  fov: number
}
export interface Film {
  duration: number
  chapters: { t: number; name: string }[]
  update(t: number, dt: number, reset: boolean): Shot
  /** Les poses de l'instant courant (pour faire jouer la scène à d'autres personnages, en mesure). */
  poses: { barnabe: Pose; plume: Pose }
  /** Pour relire une animation : les efforts du squelette à l'instant courant. */
  debug(): Record<string, number>
}

type CamKey = [number, [number, number, number], [number, number, number], number?]
const CAMERA: CamKey[] = [
  [0, [-0.75, 1.3, 1.25], [-2.02, 0.52, -1.62]],
  [T.sit + 2.4, [-0.75, 1.3, 1.25], [-2.02, 0.52, -1.62]],
  [T.swing + 2.2, [-1.25, 1.3, 1.9], [-1.9, 0.58, -1.3]],
  [T.slide + 0.6, [-1.25, 1.3, 1.9], [-1.9, 0.58, -1.3]],
  [T.up + 0.2, [-1.2, 1.3, 2.5], [-1.85, 0.66, -1.0]],
  [T.toBroom + 0.3, [-1.2, 1.3, 2.5], [-1.85, 0.66, -1.0]],
  [T.toBroom + 2.6, [0.1, 1.9, 4.5], [-0.15, 0.6, -1.15]],
  [T.grab - 0.4, [0.1, 1.55, 2.6], [0.8, 0.62, -1.7]],
  [T.carry + 0.4, [0.1, 1.55, 2.6], [0.8, 0.62, -1.7]],
  [T.ready + 0.2, [0.4, 1.3, 2.75], [0.45, 0.5, -0.6]],
  [T.sweepEnd, [-0.1, 1.3, 2.75], [-0.05, 0.5, -0.6]],
  [T.back + 0.2, [-0.1, 1.3, 2.75], [-0.05, 0.5, -0.6]],
  [T.lean, [0.1, 1.55, 2.6], [0.8, 0.62, -1.7]],
  [T.toDesk + 0.4, [0.1, 1.55, 2.6], [0.8, 0.62, -1.7]],
  [T.chair - 0.4, [1.0, 1.5, 2.7], [2.02, 0.6, -0.9]],
  [T.sitDown, [1.0, 1.5, 2.7], [2.02, 0.6, -0.9]],
  [T.pen, [0.95, 1.35, 2.1], [1.95, 0.62, -0.9]],
  [T.write, [0.78, 1.22, 1.18], [1.86, 0.62, -0.82]],
  [T.fold + 1.0, [0.78, 1.22, 1.18], [1.86, 0.62, -0.82]],
  [T.door + 0.9, [0.85, 1.6, 3.8], [0.95, 0.72, -1.3]],
  [T.plumeWalk + 1.2, [0.85, 1.6, 3.8], [0.95, 0.72, -1.3]],
  [T.talk - 0.5, [0.1, 1.05, 3.25], [0.1, 0.62, 0.27]],
  [T.give, [0.1, 1.05, 3.25], [0.1, 0.62, 0.27]],
  [T.give + 1.3, [0.1, 1.0, 2.95], [0.08, 0.7, 0.3]],
  [T.read + 1.3, [0.02, 0.98, 2.85], [0.02, 0.69, 0.3]],
  [T.end - 1.2, [0.1, 1.08, 3.2], [0.1, 0.62, 0.27]],
]

const _v = new Vector3()
const _d = new Vector3()
const _q = new Quaternion()
const Y = new Vector3(0, 1, 0)

function shotAt(t: number, out: Shot): Shot {
  let i = 0
  while (i < CAMERA.length - 1 && t >= CAMERA[i + 1][0]) i++
  const a = CAMERA[i]
  const b = CAMERA[Math.min(CAMERA.length - 1, i + 1)]
  const k = a === b ? 0 : smoother((t - a[0]) / (b[0] - a[0]))
  out.pos.set(lerp(a[1][0], b[1][0], k), lerp(a[1][1], b[1][1], k), lerp(a[1][2], b[1][2], k))
  out.target.set(lerp(a[2][0], b[2][0], k), lerp(a[2][1], b[2][1], k), lerp(a[2][2], b[2][2], k))
  out.fov = lerp(a[3] ?? 30, b[3] ?? 30, k)
  return out
}

export function makeFilm(room: Room, barnabe: Character, plume: Character): Film {
  const shot: Shot = { pos: new Vector3(), target: new Vector3(), fov: 30 }
  const pb = newPose()
  const pp = newPose()
  const props = newProps()
  const head = new Vector3(2, 1, -1)
  let lastWritten = -1
  let lastFold = -100
  const crumb0 = room.crumbs.map((_, i) => new Vector3(1.3 - i * 0.125 + (hash(i + 40) - 0.5) * 0.05, 0.006, BARNABE_SPOTS.SWEEP_Z + 0.3 + hash(i + 60) * 0.24))

  const applyProps = (t: number) => {
    const rb = barnabe.rig
    // La couverture épouse le corps tant qu'il est dans le lit.
    const bl = room.blanket
    const inBed = t < T.slide + 0.4
    const sig = bl.fold * 1000 + bl.air + (inBed ? t : 0)
    if (sig !== lastFold) {
      lastFold = sig
      bl.bumps.length = 0
      if (inBed) {
        const lying = 1 - ramp(t, T.sit + 0.5, T.sit + 1.6)
        if (lying > 0) {
          bl.bumps.push({ p: _v.copy(pb.hip).setY(pb.hip.y - 0.02 - 0.25 * (1 - lying)).clone(), r: 0.24 })
          bl.bumps.push({ p: rb.frames.chestPoint(0, 0.1, 0, new Vector3()).setY(lerp(0.3, rb.frames.chestP.y - 0.06, lying)), r: 0.2 })
        }
        for (const j of [rb.kneeL, rb.kneeR]) bl.bumps.push({ p: j.clone(), r: 0.1 })
        for (const j of [rb.ankleL, rb.ankleR]) {
          bl.bumps.push({ p: j.clone().setY(j.y + 0.03), r: 0.085 })
          // Les orteils pointent vers le plafond : le tissu passe par-dessus.
          if (lying > 0) bl.bumps.push({ p: j.clone().setY(j.y + lerp(0.03, 0.075, lying)), r: 0.1 })
        }
      }
      bl.update()
    }
    // Les chaussons suivent les pieds une fois enfilés.
    for (const [on, slip, foot, x, yaw] of [
      [props.slipperL, room.slipperL, barnabe.parts.footL, SLIPPERS.xL, 0.12],
      [props.slipperR, room.slipperR, barnabe.parts.footR, SLIPPERS.xR, -0.12],
    ] as const) {
      if (on) {
        slip.quaternion.copy(foot.quaternion)
        slip.position.set(0, -barnabe.shape.ankle, 0).applyQuaternion(foot.quaternion).add(foot.position)
      } else {
        slip.position.set(x, 0, SLIPPERS.z)
        slip.quaternion.setFromAxisAngle(Y, yaw)
      }
    }
    // Le balai.
    _d.copy(props.broomTop).sub(props.broomHead).normalize()
    room.broom.position.copy(props.broomHead)
    aim(_d, props.broomHint, room.broom.quaternion)
    // Les miettes : chaque coup de balai pousse devant lui celles qu'il rencontre.
    room.crumbs.forEach((c, i) => {
      let x = crumb0[i].x
      let z = crumb0[i].z
      let pushed = 0
      for (let k = 0; k < T.strokes; k++) {
        const q = props.strokes[k]
        if (q <= 0) continue
        const from = BARNABE_SPOTS.sweepHead(k, 0, _v).x
        const at = BARNABE_SPOTS.sweepHead(k, q, _v)
        const headX = at.x - 0.04 - hash(i + 5) * 0.07
        if (x <= from + 0.03 && x > headX) {
          x = headX
          z = lerp(z, at.z + (hash(i + 60) - 0.5) * 0.2, clamp(q * 1.5))
          pushed += q
        }
      }
      c.position.set(x, 0.006, z)
      c.rotation.y = hash(i + 20) * 6 + pushed * 2
    })
    room.puffs.forEach((m, i) => {
      const life = (t * 1.6 + i / room.puffs.length) % 1
      m.visible = props.puff > 0.05
      if (!m.visible) return
      m.position.set(props.puffAt.x + 0.1 + life * 0.12 + (hash(i) - 0.5) * 0.1, 0.03 + life * 0.1, props.puffAt.z + (hash(i + 9) - 0.5) * 0.3)
      m.scale.setScalar(0.02 + life * 0.05)
      ;(m.material as { opacity: number }).opacity = props.puff * 0.5 * (1 - life)
    })
    // La chaise, le stylo, la feuille.
    room.chair.position.z = props.chairZ
    room.pen.position.copy(props.penTip)
    aim(props.penDir, _v.set(1, 0, 0), room.pen.quaternion)
    const w = Math.round(props.written * 400) / 400
    if (w !== lastWritten) {
      lastWritten = w
      room.paper.write(w)
    }
    room.paper.fold(props.paperFold)
    room.paper.group.position.copy(props.paperPos)
    room.paper.group.quaternion.copy(props.paperQuat)
    room.door.rotation.y = -props.door
    // Les bulles, au-dessus des têtes.
    const say = (from: number, to: number) => pulse(t, from, from + 0.25, to - 0.2, to)
    const bB: [Icon, number][] = [['lettre', say(T.talk + 1.6, T.talk + 3.5)], ['coeur', say(T.talk + 5.8, T.talk + 7.3)]]
    const bP: [Icon, number][] = [['question', say(T.talk + 3.9, T.talk + 5.4)], ['note', say(T.read + 2.0, T.read + 3.6)]]
    const pick = (list: [Icon, number][]) => list.reduce((a, b) => (b[1] > a[1] ? b : a))
    const [ib, ob] = pick(bB)
    room.bubbleB.show(ob > 0 ? ib : null, ob, _v.copy(barnabe.rig.headP).add(_d.set(0.22, 0.62, 0)))
    const [ip, op] = pick(bP)
    room.bubbleP.show(op > 0 ? ip : null, op, _v.copy(plume.rig.headP).add(_d.set(-0.22, 0.56, 0)))
    room.clock.rotation.z = -t * 0.02
    room.details.update(t, [pb.hip, pp.hip])
  }

  // Le balai commence contre le mur.
  room.broom.position.copy(BROOM.restHead)
  void _q

  return {
    duration: T.end,
    chapters: CHAPTERS,
    poses: { barnabe: pb, plume: pp },
    update(t0, dt, reset) {
      const t = clamp(t0, 0, T.end)
      actPlume(t, pp, props, head)
      actBarnabe(t, pb, props, room)
      letterState(t, pb, pp, props)
      barnabe.apply(pb, dt, reset)
      plume.apply(pp, dt, reset)
      head.copy(barnabe.rig.headP).setY(barnabe.rig.headP.y + 0.17)
      applyProps(t)
      return shotAt(t, shot)
    },
    debug() {
      const b = barnabe.rig.strain
      const p = plume.rig.strain
      return { bArmL: b.armL, bArmR: b.armR, bLegL: b.legL, bLegR: b.legR, pArmL: p.armL, pArmR: p.armR, pLegL: p.legL, pLegR: p.legR }
    },
  }
}
