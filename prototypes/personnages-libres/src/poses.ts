// Poses de base et marche : les briques que toutes les scènes réutilisent.
import { Vector3 } from 'three'
import { clamp, lerp, lerpAngle, smooth } from './mathx'
import { Frames, newPose, type Pose, type Shape } from './rig'

const F = new Frames()
const _v = new Vector3()

/** Laisse pendre les deux bras le long du corps (à appeler une fois le corps placé). */
export function restArms(p: Pose, s: Shape, swingL = 0, swingR = 0, out = s.armOut ?? 0.055): Pose {
  F.set(p, s)
  const drop = (s.upperArm + s.foreArm) * 0.9
  F.chestPoint(s.shoulderX + out, s.shoulderY - drop * Math.cos(swingL), 0.03 + drop * Math.sin(swingL), p.handL)
  F.chestPoint(-s.shoulderX - out, s.shoulderY - drop * Math.cos(swingR), 0.03 + drop * Math.sin(swingR), p.handR)
  const [px, py, pz] = s.restPole ?? [0.7, -0.4, -0.7]
  p.poleL.set(px, py, pz)
  p.poleR.set(-px, py, pz)
  p.axisL.set(0, 0, 0)
  p.axisR.set(0, 0, 0)
  p.palmL.set(0, 0, 0)
  p.palmR.set(0, 0, 0)
  return p
}

/** Place une main en un point donné dans le repère du buste. */
export function handAt(p: Pose, s: Shape, side: 'L' | 'R', x: number, y: number, z: number): Vector3 {
  F.set(p, s)
  return F.chestPoint(x, y, z, side === 'L' ? p.handL : p.handR)
}

export function frameOf(p: Pose, s: Shape): Frames {
  return F.set(p, s)
}

/** Debout, pieds posés, bras le long du corps. */
export function standing(s: Shape, x: number, z: number, yaw: number, out = newPose(), spread = 1): Pose {
  const p = out
  p.hip.set(x, s.stand, z)
  p.yaw = yaw
  p.pitch = 0
  p.roll = 0
  p.bend = 0.04
  p.twist = 0
  p.side = 0
  p.headYaw = p.headPitch = p.headRoll = 0
  const c = Math.cos(yaw)
  const sn = Math.sin(yaw)
  const w = s.hipX * spread
  p.footL.set(x + c * w, 0, z - sn * w)
  p.footR.set(x - c * w, 0, z + sn * w)
  p.footYawL = yaw + 0.12
  p.footYawR = yaw - 0.12
  p.footPitchL = p.footPitchR = 0
  p.hangL = p.hangR = 0
  p.kneeOut = 0.12
  restArms(p, s)
  p.gripL = p.gripR = 0.3
  return p
}

// ─── La marche ───────────────────────────────────────────────────────────────

export interface Path {
  pts: Vector3[]
  /** Longueur cumulée jusqu'à chaque point. */
  len: number[]
  total: number
}

/** Un chemin au sol passant par les points donnés, aux angles arrondis. */
export function makePath(points: [number, number][], rounds = 3): Path {
  let pts = points.map(([x, z]) => new Vector3(x, 0, z))
  for (let r = 0; r < rounds && pts.length > 2; r++) {
    const next: Vector3[] = [pts[0]]
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i]
      const b = pts[i + 1]
      if (i > 0) next.push(a.clone().lerp(b, 0.25))
      if (i < pts.length - 2) next.push(a.clone().lerp(b, 0.75))
    }
    next.push(pts[pts.length - 1])
    pts = next
  }
  const len = [0]
  for (let i = 1; i < pts.length; i++) len.push(len[i - 1] + pts[i].distanceTo(pts[i - 1]))
  return { pts, len, total: len[len.length - 1] }
}

function along(path: Path, d: number, out: Vector3): number {
  const x = clamp(d, 0, path.total)
  let i = 1
  while (i < path.len.length - 1 && path.len[i] < x) i++
  const a = path.pts[i - 1]
  const b = path.pts[i]
  const seg = path.len[i] - path.len[i - 1] || 1
  out.copy(a).lerp(b, (x - path.len[i - 1]) / seg)
  return Math.atan2(b.x - a.x, b.z - a.z)
}

/** Direction du chemin, lissée sur une petite distance. */
function heading(path: Path, d: number): number {
  const a = along(path, d - 0.12, _v)
  const b = along(path, d + 0.12, _v)
  return lerpAngle(a, b, 0.5)
}

export interface Gait {
  /** Longueur d'un pas. */
  step: number
  /** Hauteur à laquelle le pied se lève. */
  lift: number
  /** Le corps monte et descend, et se balance d'un pied sur l'autre. */
  bob: number
  sway: number
  /** Écart des pieds. */
  width: number
  /** Balancement des bras. */
  arms: number
  /** Le buste se penche un peu en avant. */
  lean: number
  /** Dandinement : le bassin roule d'un côté à l'autre. */
  waddle: number
}

export interface Walk {
  path: Path
  gait: Gait
  /** Durée de la marche, comptée en pas de marche (un pas pour tourner sur place compte moins). */
  steps: number
  /** Où chaque pas se pose (distance le long du chemin), vers où il regarde, et quand il commence. */
  land: number[]
  yaws: number[]
  start: number[]
  yawStart: number
  yawEnd: number
  firstFoot: 'L' | 'R'
}

const TURN = 1.05
const TURN_TIME = 0.62
const turnTo = (a: number, b: number) => lerpAngle(a, b, 1) - a

/**
 * Prépare une marche : les pas sont décidés d'avance, donc un pied posé ne glisse jamais.
 * Si le personnage ne regarde pas dans le sens du chemin, il se tourne d'abord sur place, à
 * petits pas : ses jambes ne se croisent pas.
 */
export function planWalk(path: Path, gait: Gait, yawStart: number, yawEnd: number, firstFoot: 'L' | 'R' = 'L'): Walk {
  const land: number[] = []
  const yaws: number[] = []
  const time: number[] = []
  const h0 = heading(path, 0.12)
  const t0 = turnTo(yawStart, h0)
  const nT = Math.abs(t0) > 0.6 ? Math.ceil(Math.abs(t0) / TURN) : 0
  for (let k = 1; k <= nT; k++) {
    land.push(0)
    yaws.push(yawStart + (t0 * k) / nT)
    time.push(TURN_TIME)
  }
  const from = nT > 0 ? h0 : yawStart
  const yawOn = (d: number) => {
    const h = heading(path, d)
    const a = smooth(clamp(d / Math.min(0.45, path.total / 2)))
    const b = smooth(clamp((path.total - d) / Math.min(0.45, path.total / 2)))
    return lerpAngle(lerpAngle(from, h, a), yawEnd, 1 - b)
  }
  const full = Math.max(1, Math.round(path.total / gait.step))
  const stride = path.total / full
  for (let i = 0; i < full; i++) {
    const d = Math.min(path.total, (i + 1) * stride)
    land.push(d)
    yaws.push(yawOn(d))
    time.push(1)
  }
  // Un dernier pas ramène l'autre pied à côté du premier.
  land.push(path.total)
  yaws.push(yawEnd)
  time.push(1)
  const start = [0]
  for (const x of time) start.push(start[start.length - 1] + x)
  return { path, gait, steps: start[start.length - 1], land, yaws, start, yawStart, yawEnd, firstFoot }
}

function footSpot(w: Walk, d: number, side: number, yaw: number, out: Vector3): void {
  along(w.path, d, out)
  out.x += Math.cos(yaw) * w.gait.width * side
  out.z -= Math.sin(yaw) * w.gait.width * side
}

const _from = new Vector3()
const _to = new Vector3()
const _fa = new Vector3()
const _fb = new Vector3()
/**
 * La pose de marche quand `g` va de 0 (immobile au départ) à `w.steps` (arrivé, pieds joints).
 * Chaque unité de g est un pas : un pied se lève, avance et se repose pendant que l'autre porte.
 */
export function walkPose(w: Walk, s: Shape, g: number, out: Pose): Pose {
  const p = out
  const n = w.land.length
  // Du temps (compté en pas de marche) au numéro du pas et à son avancement.
  const time = clamp(g, 0, w.steps)
  let i = 0
  while (i < n - 1 && w.start[i + 1] <= time) i++
  const tau = clamp((time - w.start[i]) / (w.start[i + 1] - w.start[i]))
  const gg = i + tau
  const yawOf = (k: number) => (k < 0 ? w.yawStart : w.yaws[k])
  // Où sont les pieds avant le pas i, et où va le pied qui bouge.
  const firstSide = w.firstFoot === 'L' ? 1 : -1
  const landOf = (k: number) => (k < 0 ? 0 : w.land[k])
  const body = (k: number) => (k <= 0 ? 0 : (landOf(k - 1) + landOf(k - 2)) / 2)
  // Le corps avance de façon continue, toujours entre ses deux pieds.
  const bodyLin = (x: number) => {
    const k = Math.min(n - 1, Math.max(0, Math.floor(x)))
    return lerp(body(k), body(k + 1), clamp(x - k))
  }
  const d = (bodyLin(gg - 0.3) + bodyLin(gg) * 2 + bodyLin(gg + 0.3)) / 4
  // Le corps se tourne pendant que le pied avance, un peu en avance sur lui.
  const yaw = lerpAngle(lerpAngle(yawOf(i - 2), yawOf(i - 1), 0.5), lerpAngle(yawOf(i - 1), yawOf(i), 0.5), smooth(tau))
  along(w.path, d, p.hip)
  const moving = i % 2 === 0 ? firstSide : -firstSide
  // Le pied qui porte.
  const stanceD = landOf(i - 1)
  const stanceYaw = yawOf(i - 1)
  const stance = moving > 0 ? p.footR : p.footL
  footSpot(w, stanceD, -moving, stanceYaw, stance)
  // Le pied qui avance : il part de son dernier appui et se pose au suivant.
  const fromD = landOf(i - 2)
  const toD = landOf(i)
  footSpot(w, fromD, moving, yawOf(i - 2), _from)
  footSpot(w, toD, moving, yawOf(i), _to)
  const swingT = smooth(clamp((tau - 0.08) / 0.84))
  const swing = moving > 0 ? p.footL : p.footR
  swing.copy(_from).lerp(_to, swingT)
  // Dans un virage, le pied qui avance couperait la jambe qui porte : il la contourne, à
  // l'écart qu'ont les deux pieds au repos.
  const dx = swing.x - stance.x
  const dz = swing.z - stance.z
  const dd = Math.hypot(dx, dz)
  // Seulement en l'air : là où il se pose, le pied ne bouge pas.
  const ecart = lerp(dd, 2 * w.gait.width * 0.98, Math.sin(Math.PI * swingT))
  if (dd < ecart) {
    const ux = dd > 1e-5 ? dx / dd : Math.cos(yaw) * moving
    const uz = dd > 1e-5 ? dz / dd : -Math.sin(yaw) * moving
    swing.x = stance.x + ux * ecart
    swing.z = stance.z + uz * ecart
  }
  const far = _from.distanceTo(_to)
  const lift = Math.sin(Math.PI * swingT) * w.gait.lift * clamp(far / w.gait.step + 0.35)
  swing.y = lift
  const swingYaw = lerpAngle(yawOf(i - 2), yawOf(i), swingT)
  const pitch = (Math.sin(Math.PI * swingT) * 0.5 - Math.sin(Math.PI * clamp(swingT * 2 - 1)) * 0.35) * clamp(far / w.gait.step)
  if (moving > 0) {
    p.footYawL = swingYaw + 0.12
    p.footPitchL = pitch
    p.footYawR = stanceYaw - 0.12
    p.footPitchR = 0
  } else {
    p.footYawR = swingYaw - 0.12
    p.footPitchR = pitch
    p.footYawL = stanceYaw + 0.12
    p.footPitchL = 0
  }
  // Le corps : il monte quand le pied passe, se déporte vers le pied qui porte, se dandine.
  // L'ampleur du pas précédent se fond dans celle de ce pas : rien ne saute d'un pas à l'autre.
  const farOf = (k: number) => {
    if (k < 0) return 0
    const side = k % 2 === 0 ? firstSide : -firstSide
    footSpot(w, landOf(k - 2), side, yawOf(k - 2), _fa)
    footSpot(w, landOf(k), side, yawOf(k), _fb)
    return _fa.distanceTo(_fb)
  }
  const ampl = lerp(clamp(farOf(i - 1) / w.gait.step), clamp(far / w.gait.step), smooth(tau))
  const move = ampl * smooth(clamp(gg / 0.7)) * smooth(clamp((n - gg) / 0.7))
  const arc = Math.sin(Math.PI * tau)
  p.hip.y = s.stand - 0.032 * move + w.gait.bob * (arc - 0.5) * move
  const sway = w.gait.sway * arc * -moving * move
  p.hip.x += Math.cos(yaw) * sway
  p.hip.z -= Math.sin(yaw) * sway
  p.yaw = yaw
  p.pitch = w.gait.lean * move
  p.roll = -w.gait.waddle * arc * moving * move
  p.bend = 0.04 + w.gait.lean * 0.5 * move
  p.twist = 0.1 * Math.cos(Math.PI * tau) * -moving * move
  p.side = w.gait.waddle * 0.6 * arc * moving * move
  p.headYaw = -p.twist * 0.6
  p.headPitch = 0
  p.headRoll = -p.side * 0.5
  p.hangL = p.hangR = 0
  p.kneeOut = 0.12
  const sw = Math.cos(Math.PI * tau) * w.gait.arms * move * moving
  restArms(p, s, sw, -sw)
  p.gripL = p.gripR = 0.3
  return p
}

/** Le pas de Barnabé : court, un peu dandinant. */
export const BADGER_GAIT: Gait = { step: 0.3, lift: 0.07, bob: 0.022, sway: 0.03, width: 0.105, arms: 0.42, lean: 0.06, waddle: 0.06 }
/** Le pas de Plume : de petits pas sautillants. */
export const OWL_GAIT: Gait = { step: 0.17, lift: 0.055, bob: 0.03, sway: 0.022, width: 0.075, arms: 0.3, lean: 0.05, waddle: 0.08 }
