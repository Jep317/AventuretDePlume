// Le déroulé de la scène et l'état des objets que les personnages manipulent.
import { Quaternion, Vector3 } from 'three'
import { BED, BROOM, DESK } from './layout'
import { clamp, lerp, smooth } from './mathx'
import { Frames, mixPose, type Pose, type Shape } from './rig'
import type { Icon } from './room'

/** Les instants de la scène, en secondes. */
export const T = {
  // 1. Le réveil.
  wake: 2.6,
  yawn: 5.0,
  sit: 8.2,
  swing: 10.9,
  slide: 13.6,
  up: 15.9,
  // 2. Le ménage.
  toBroom: 17.6,
  grab: 22.2,
  carry: 23.9,
  ready: 26.3,
  sweep: 27.1,
  /** Durée d'un coup de balai, pas de côté compris. */
  stroke: 1.8,
  strokes: 4,
  sweepEnd: 33.7,
  back: 34.4,
  lean: 37.1,
  // 3. La lettre.
  toDesk: 38.7,
  chair: 43.3,
  stepIn: 44.9,
  sitDown: 46.2,
  scoot: 47.8,
  pen: 49.4,
  write: 51.4,
  writeEnd: 58.2,
  penBack: 58.4,
  fold: 60.1,
  door: 61.2,
  take: 62.4,
  rise: 63.5,
  // 4. La rencontre.
  plumeWalk: 63.8,
  plumeThere: 68.0,
  toPlume: 65.0,
  talk: 70.0,
  // 5. La transmission.
  give: 77.7,
  taken: 79.8,
  read: 81.3,
  end: 87.6,
}

export const CHAPTERS = [
  { t: 0, name: 'Le réveil' },
  { t: T.toBroom - 0.4, name: 'Le ménage' },
  { t: T.toDesk - 0.3, name: 'La lettre' },
  { t: T.door - 0.6, name: 'La rencontre' },
  { t: T.give - 0.6, name: 'La transmission' },
]

/** Tout ce que la scène fait aux objets : calculé avec les poses, appliqué ensuite au décor. */
export interface Props {
  blanketFold: number
  blanketAir: number
  slipperL: number
  slipperR: number
  broomHead: Vector3
  broomTop: Vector3
  broomHint: Vector3
  /** Avancement de chaque coup de balai (0 à 1). */
  strokes: number[]
  /** Petit nuage de poussière : force (0 à 1) et endroit. */
  puff: number
  puffAt: Vector3
  chairZ: number
  penTip: Vector3
  penDir: Vector3
  written: number
  paperPos: Vector3
  paperQuat: Quaternion
  paperFold: number
  door: number
  bubbleB: Icon | null
  bubbleBOpen: number
  bubbleP: Icon | null
  bubblePOpen: number
}

export function newProps(): Props {
  return {
    blanketFold: BED.z1 + 0.2, blanketAir: 0, slipperL: 0, slipperR: 0,
    broomHead: BROOM.restHead.clone(), broomTop: BROOM.restTop.clone(), broomHint: new Vector3(1, 0, 0),
    strokes: [0, 0, 0, 0], puff: 0, puffAt: new Vector3(),
    chairZ: 0, penTip: new Vector3(), penDir: new Vector3(0, 1, 0), written: 0,
    paperPos: new Vector3(), paperQuat: new Quaternion(), paperFold: 0, door: 0,
    bubbleB: null, bubbleBOpen: 0, bubbleP: null, bubblePOpen: 0,
  }
}

const F = new Frames()
const _d = new Vector3()
const _s = new Vector3()
const _c = new Vector3()

/** Un point donné par rapport au bassin, en ne tenant compte que de la direction du corps. */
export function yawPoint(p: Pose, x: number, yWorld: number, z: number, out = new Vector3()): Vector3 {
  const c = Math.cos(p.yaw)
  const s = Math.sin(p.yaw)
  return out.set(p.hip.x + x * c + z * s, yWorld, p.hip.z - x * s + z * c)
}

/**
 * Pose la main sur une prise : le poignet se place juste derrière le point tenu.
 * `w` dose le geste (0 : la main reste où elle était ; 1 : elle tient).
 */
export function hold(p: Pose, shape: Shape, side: 'L' | 'R', grip: Vector3, axis: Vector3 | null, w = 1, back = 0.065): void {
  if (w <= 0) return
  F.set(p, shape)
  F.chestPoint(side === 'L' ? shape.shoulderX : -shape.shoulderX, shape.shoulderY, 0, _s)
  _d.copy(grip).sub(_s)
  if (axis) _d.addScaledVector(axis, -_d.dot(axis))
  if (_d.lengthSq() < 1e-8) F.chestDir(0, -1, 0, _d)
  _d.normalize()
  const hand = side === 'L' ? p.handL : p.handR
  _s.copy(grip).addScaledVector(_d, -back)
  // Un manche se tient DEVANT la paume, pas au milieu de la main : le poignet recule d'autant.
  if (axis && shape.palm) _s.addScaledVector(_c.crossVectors(axis, _d).normalize(), -shape.palm)
  hand.lerp(_s, clamp(w))
  const ax = side === 'L' ? p.axisL : p.axisR
  if (axis) ax.copy(axis).multiplyScalar(clamp(w))
  else ax.set(0, 0, 0)
}

/**
 * Passe d'une pose debout à une autre en deux pas : un pied se déplace, puis l'autre.
 * Le pied qui ne bouge pas reste exactement où il est.
 */
export function shift(a: Pose, b: Pose, u: number, first: 'L' | 'R', out: Pose, lift = 0.05): Pose {
  const k = clamp(u)
  mixPose(a, b, smooth(k), out)
  const u1 = smooth(clamp(k / 0.52))
  const u2 = smooth(clamp((k - 0.48) / 0.52))
  const fa = first === 'L' ? u1 : u2
  const fb = first === 'L' ? u2 : u1
  out.footL.copy(a.footL).lerp(b.footL, fa)
  out.footL.y += Math.sin(Math.PI * fa) * lift
  out.footYawL = lerp(a.footYawL, b.footYawL, fa)
  out.footR.copy(a.footR).lerp(b.footR, fb)
  out.footR.y += Math.sin(Math.PI * fb) * lift
  out.footYawR = lerp(a.footYawR, b.footYawR, fb)
  // Le corps s'appuie sur le pied qui porte et s'abaisse un peu au milieu du geste.
  out.hip.y -= 0.03 * Math.sin(Math.PI * k)
  return out
}

/** Un point du bureau dans la pièce (rappel : x vers la gauche de Barnabé assis, z devant lui). */
export function desk(x: number, y: number, z: number, out = new Vector3()): Vector3 {
  const c = Math.cos(DESK.yaw)
  const s = Math.sin(DESK.yaw)
  return out.set(DESK.origin.x + x * c + z * s, y, DESK.origin.z - x * s + z * c)
}
export function deskDir(x: number, y: number, z: number, out = new Vector3()): Vector3 {
  const c = Math.cos(DESK.yaw)
  const s = Math.sin(DESK.yaw)
  return out.set(x * c + z * s, y, -x * s + z * c)
}
