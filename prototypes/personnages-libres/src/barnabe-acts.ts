// Tout ce que fait Barnabé, du réveil jusqu'au don de la lettre.
//
// Chaque geste part d'une pose simple (couché, assis, debout, en marche) et y ajoute ce qui
// le rend vivant. Les mains et les pieds sont donnés dans la pièce : sur le matelas, sur le
// manche du balai, sur le dossier de la chaise, sur le stylo.
import { Vector3 } from 'three'
import { BARNABE_SHAPE as S } from './characters'
import { blink, faceAt, FACES, talk, type FaceKey } from './faces'
import { BED, BROOM, DESK, MEET, SLIPPERS } from './layout'
import { clamp, lerp, lerpAngle, noise, pulse, ramp, smooth, smoother, track } from './mathx'
import { BADGER_GAIT, frameOf, handAt, makePath, planWalk, restArms, standing, walkPose, type Walk } from './poses'
import { copyPose, mixPose, newPose, type Pose } from './rig'
import { SHEET, type Room } from './room'
import { desk, deskDir, hold, shift, T, yawPoint, type Props } from './stage'

const HALF = Math.PI / 2
const hx = BED.lieHipX
const A = newPose()
const B = newPose()
const C = newPose()
const K1 = newPose()
const K2 = newPose()
const v1 = new Vector3()
const v2 = new Vector3()
const v3 = new Vector3()
const s1 = new Vector3()
const s2 = new Vector3()
const s3 = new Vector3()
const dir = new Vector3()

// ─── Les lieux et les trajets ────────────────────────────────────────────────
const BROOM_SPOT = { x: 0.97, z: -1.98 }
const SWEEP_Z = -0.8
const sweepX = (k: number) => 0.78 - 0.42 * Math.min(k, T.strokes - 1)
const CHAIR_SIDE = desk(0.4, 0, -0.13)
const CHAIR_YAW = DESK.yaw + 0.52
const SEAT_FRONT = desk(0, 0, -0.12)
const SEAT_Y = DESK.seat + 0.145
const MEET_YAW = -1.2
const GIVE_STEP = 0.08

const wToBroom = planWalk(makePath([[hx, SLIPPERS.z], [-1.25, -0.72], [0.1, -1.05], [BROOM_SPOT.x, BROOM_SPOT.z]]), BADGER_GAIT, 0, Math.PI, 'L')
const wCarry = planWalk(makePath([[BROOM_SPOT.x, BROOM_SPOT.z], [0.92, -1.4], [sweepX(0), SWEEP_Z]]), BADGER_GAIT, Math.PI, 0, 'R')
const wBack = planWalk(makePath([[sweepX(3), SWEEP_Z], [0.3, -1.25], [BROOM_SPOT.x, BROOM_SPOT.z]]), BADGER_GAIT, 0, Math.PI, 'L')
const wToDesk = planWalk(makePath([[BROOM_SPOT.x, BROOM_SPOT.z], [1.7, -1.82], [2.52, -1.32], [2.6, -0.86], [CHAIR_SIDE.x, CHAIR_SIDE.z]]), BADGER_GAIT, Math.PI, CHAIR_YAW, 'L')
const wToMeet = planWalk(makePath([[SEAT_FRONT.x, SEAT_FRONT.z], [2.44, -0.6], [2.2, 0.08], [1.3, 0.32], [MEET.barnabe.x, MEET.barnabe.z]]), BADGER_GAIT, DESK.yaw, MEET_YAW, 'L')

/** L'avancement d'une marche : départ et arrivée en douceur, allure régulière entre les deux. */
function stride(w: Walk, t: number, t0: number, t1: number): number {
  const u = clamp((t - t0) / (t1 - t0))
  return w.steps * lerp(u, smooth(u), 0.55)
}

// ─── Le balai ────────────────────────────────────────────────────────────────
//
// Barnabé a le ventre rond et les bras courts : le balai se tient EN TRAVERS du corps, la main
// droite en haut devant l'épaule droite, la main gauche plus bas devant le ventre, la tête du
// balai posée devant lui sur sa gauche. Rien ne passe alors par la tête ni par le buste.
const GRIP_LOW = 0.74
const GRIP_TOP = 1.07
const GRIP_CARRY = 0.5
/** Le coup de balai : l'ensemble corps + balai tourne de ±SWEEP_TURN, le bassin se déplace de ±SWEEP_SWAY. */
const SWEEP_TURN = 0.22
const SWEEP_SWAY = 0.11
const HEAD_AT = { x: 0.52, z: 0.52 }
const TOP_AT = { x: -0.15, y: 0.79, z: 0.3 }

function broomDir(props: Props, out: Vector3): Vector3 {
  return out.copy(props.broomTop).sub(props.broomHead).normalize()
}
function broomGrip(props: Props, s: number, out: Vector3): Vector3 {
  return out.copy(props.broomHead).addScaledVector(broomDir(props, dir), s)
}
/** Le balai porté de la main gauche, droit le long du corps, la tête juste au-dessus du sol. */
function carryBroom(p: Pose, props: Props): void {
  const dy = p.hip.y - S.stand
  yawPoint(p, 0.36, 0.05 + dy, 0.2, props.broomHead)
  yawPoint(p, 0.43, 1.2 + dy, 0.03, props.broomTop)
  props.broomHint.set(Math.cos(p.yaw), 0, -Math.sin(p.yaw))
}
function restBroom(props: Props): void {
  props.broomHead.copy(BROOM.restHead)
  props.broomTop.set(BROOM.restTop.x, Math.sqrt(BROOM.length ** 2 - (BROOM.restHead.z - BROOM.restTop.z) ** 2), BROOM.restTop.z)
  props.broomHint.set(1, 0, 0)
}
/** `at` : à quelle distance de la tête du balai la main gauche le tient. */
function holdBroom(p: Pose, props: Props, low: number, top: number, at = GRIP_CARRY): void {
  if (low > 0) {
    broomGrip(props, at, v1)
    hold(p, S, 'L', v1, broomDir(props, v2), low)
    p.gripL = lerp(p.gripL, 1, clamp(low * 1.5 - 0.5))
  }
  if (top > 0) {
    broomGrip(props, GRIP_TOP, v1)
    hold(p, S, 'R', v1, broomDir(props, v2), top)
    p.gripR = lerp(p.gripR, 1, clamp(top * 1.5 - 0.5))
  }
}
/** Où est la tête du balai pendant le coup k, à l'avancement q (0 à 1) : sert aussi aux miettes. */
function sweepHead(k: number, q: number, out: Vector3): Vector3 {
  const h = 1 - 2 * q
  const a = SWEEP_TURN * h
  const c = Math.cos(a)
  const s = Math.sin(a)
  return out.set(sweepX(k) + SWEEP_SWAY * h + HEAD_AT.x * c + HEAD_AT.z * s, 0, SWEEP_Z - HEAD_AT.x * s + HEAD_AT.z * c)
}
/** Le balai tenu à deux mains : tourné de `a` autour du corps, la tête soulevée de `lift`. */
function sweepBroom(p: Pose, a: number, lift: number, props: Props): void {
  const c = Math.cos(p.yaw + a)
  const s = Math.sin(p.yaw + a)
  const dy = p.hip.y - S.stand
  v1.set(p.hip.x + TOP_AT.x * c + TOP_AT.z * s, TOP_AT.y + dy, p.hip.z - TOP_AT.x * s + TOP_AT.z * c)
  v2.set(p.hip.x + HEAD_AT.x * c + HEAD_AT.z * s, 0.012 + lift, p.hip.z - HEAD_AT.x * s + HEAD_AT.z * c)
  dir.copy(v1).sub(v2).normalize()
  props.broomHead.copy(v1).addScaledVector(dir, -GRIP_TOP)
  props.broomTop.copy(v1).addScaledVector(dir, 0.08)
  // Les brins s'étalent en travers du geste : dans l'axe qui va du corps à la tête du balai.
  props.broomHint.set(HEAD_AT.x * c + HEAD_AT.z * s, 0, -HEAD_AT.x * s + HEAD_AT.z * c).normalize()
}

// ─── Au lit ──────────────────────────────────────────────────────────────────

/** Assis, les mains se posent sur les genoux : devant le ventre, jamais dedans. */
function onKnees(p: Pose, outL: Vector3, outR: Vector3): void {
  yawPoint(p, 0.135, p.hip.y + 0.09, 0.3, outL)
  yawPoint(p, -0.135, p.hip.y + 0.09, 0.3, outR)
}

function inBed(t: number, p: Pose, props: Props, room: Room): void {
  standing(S, hx, BED.lieZ, HALF, p)
  const sit = ramp(t, T.sit + 0.55, T.sit + 2.2, smoother)
  const stretch = pulse(t, T.yawn + 0.5, T.yawn + 1.4, T.yawn + 2.3, T.yawn + 3.0)
  const curl = Math.sin(Math.PI * sit)
  p.pitch = lerp(-HALF, -0.12, sit) - 0.05 * stretch
  p.hip.set(hx, lerp(BED.top + 0.17, BED.top + 0.14, sit), BED.lieZ)
  p.bend = lerp(0.2, 0.22, sit) + 0.3 * curl - 0.2 * stretch
  p.headPitch = lerp(0.2, 0, sit) + 0.25 * curl - 0.22 * stretch
  p.headRoll = lerp(-0.14, 0, ramp(t, T.wake + 0.6, T.yawn))
  p.headYaw = 0.25 * pulse(t, T.wake + 1.3, T.wake + 2.0, T.yawn - 0.2, T.yawn + 0.3)
  // Les jambes, allongées sur le matelas.
  const reach = 0.385 + 0.012 * stretch
  yawPoint(p, 0.1, BED.top + 0.03, reach, p.footL)
  yawPoint(p, -0.1, BED.top + 0.03, reach, p.footR)
  p.footYawL = p.footYawR = HALF
  p.hangL = p.hangR = 1
  p.kneeOut = 0.1

  // La couverture : Barnabé l'attrape de la main droite et la rabat vers le mur.
  const throwU = ramp(t, T.sit + 0.45, T.sit + 1.6)
  props.blanketFold = lerp(BED.z1 + 0.2, -2.08, throwU)
  props.blanketAir = Math.sin(Math.PI * throwU) * (1 - 0.3 * throwU)
  room.blanket.fold = props.blanketFold
  room.blanket.air = props.blanketAir

  // Les bras : posés sur le ventre, puis étirés, puis sur les genoux.
  // Endormi, les deux mains reposent sur la couverture ; une fois la couverture partie, elles
  // restent posées SUR le ventre (et ne tombent pas dedans).
  const f = frameOf(p, S)
  f.hipsPoint(0.075, 0.2, 0.25, v1)
  f.hipsPoint(-0.08, 0.13, 0.27, v2)
  room.blanket.point(v1.x, v1.z, p.handL)
  room.blanket.point(v2.x, v2.z, p.handR)
  p.handL.set(v1.x, Math.max(p.handL.y + 0.022, v1.y), v1.z)
  p.handR.set(v2.x, Math.max(p.handR.y + 0.022, v2.y), v2.z)
  const resting = (1 - ramp(t, T.yawn + 0.3, T.yawn + 0.9))
  p.palmL.set(0, -resting, 0)
  p.palmR.set(0, -resting, 0)
  f.chestPoint(0.3, 0.6, 0.12, v1)
  f.chestPoint(-0.3, 0.6, 0.12, v2)
  p.handL.lerp(v1, stretch)
  p.handR.lerp(v2, stretch)
  onKnees(p, v1, v2)
  p.handL.lerp(v1, sit)
  p.handR.lerp(v2, sit)
  const flat = 1 - sit
  p.poleL.set(lerp(0.7, 1, flat), lerp(-0.4, -0.3, flat), lerp(-0.7, -0.5 + 0.75 * stretch, flat))
  p.poleR.set(-lerp(0.7, 1, flat), lerp(-0.4, -0.3, flat), lerp(-0.7, -0.5 + 0.75 * stretch, flat))
  p.gripL = p.gripR = lerp(0.45, 0.05, stretch)
  // La main gauche s'appuie sur le matelas pour se redresser.
  const push = pulse(t, T.sit + 0.5, T.sit + 1.0, T.sit + 1.9, T.sit + 2.3)
  yawPoint(p, 0.3, BED.top + 0.07, -0.1, v1)
  p.handL.lerp(v1, push)
  // La main droite tient un point précis de la couverture, puis la lâche.
  const grab = pulse(t, T.sit - 0.15, T.sit + 0.4, T.sit + 0.85, T.sit + 1.15)
  if (grab > 0) {
    room.blanket.point(-2.14, -1.4, v1)
    v1.y += 0.02
    hold(p, S, 'R', v1, null, grab, 0.05)
    p.gripR = lerp(p.gripR, 0.9, grab)
  }
  p.twist = 0.3 * pulse(t, T.sit + 0.5, T.sit + 1.1, T.sit + 1.5, T.sit + 2.1)
  p.breath = Math.sin(t * 1.7) * lerp(1, 0.4, ramp(t, T.wake, T.yawn)) + 1.2 * stretch
}

/** Du lit au bord du lit : il pivote sur les fesses et sort les jambes. u va de 0 à 1. */
function toEdge(u: number, dangle: number, t: number, p: Pose, props: Props, room: Room): void {
  inBed(T.swing, p, props, room)
  p.yaw = lerp(HALF, 0, u)
  p.pitch = lerp(-0.12, 0.03, u)
  p.hip.set(hx, BED.top + 0.14 + 0.03 * Math.sin(Math.PI * u), lerp(BED.lieZ, BED.edgeZ, u))
  p.bend = lerp(0.22, 0.14, u)
  p.twist = -0.28 * Math.sin(Math.PI * u)
  const fy = track(u, [[0, BED.top + 0.03], [0.3, BED.top + 0.085], [0.5, BED.top + 0.075], [0.75, BED.top - 0.04], [1, 0.095]])
  const fwd = track(u, [[0, 0.385], [0.55, 0.35], [1, 0.19]])
  yawPoint(p, 0.1, fy, fwd + dangle * 0.05 * Math.sin(t * 6.5), p.footL)
  yawPoint(p, -0.1, fy, fwd - dangle * 0.05 * Math.sin(t * 6.5), p.footR)
  p.footYawL = p.footYawR = p.yaw
  p.hangL = p.hangR = lerp(1, 0.75, u)
  // Les mains quittent les cuisses et s'appuient sur le matelas de chaque côté.
  const w = ramp(u, 0, 0.3)
  onKnees(p, v1, v2)
  p.handL.copy(v1).lerp(yawPoint(p, 0.29, BED.top + 0.1, 0, v3), w)
  p.handR.copy(v2).lerp(yawPoint(p, -0.29, BED.top + 0.1, 0, v3), w)
  p.poleL.set(0.8, -0.2, -0.6)
  p.poleR.set(-0.8, -0.2, -0.6)
  p.gripL = p.gripR = lerp(0.45, 0.15, w)
  p.breath = Math.sin(t * 1.7) * 0.4
}

/** Il glisse du lit, enfile ses chaussons et se lève. */
function slideOff(t: number, p: Pose, props: Props, room: Room): void {
  toEdge(1, 0, t, p, props, room)
  const aL = ramp(t, T.slide, T.slide + 0.75)
  const aR = ramp(t, T.slide + 0.22, T.slide + 0.97)
  const a = ramp(t, T.slide, T.slide + 0.95)
  const b = ramp(t, T.slide + 0.85, T.slide + 2.0, smoother)
  p.hip.z = lerp(lerp(BED.edgeZ, -1.2, a), SLIPPERS.z, b)
  p.hip.y = lerp(lerp(BED.top + 0.14, BED.top + 0.125, a), S.stand, b)
  p.pitch = 0.03 + 0.26 * Math.sin(Math.PI * b)
  p.bend = 0.14 + 0.28 * Math.sin(Math.PI * b) - 0.1 * b
  // Chaque pied descend dans son chausson.
  v1.set(SLIPPERS.xL, 0, SLIPPERS.z)
  p.footL.lerp(v1, aL)
  p.footL.y += 0.03 * Math.sin(Math.PI * aL)
  v1.set(SLIPPERS.xR, 0, SLIPPERS.z)
  p.footR.lerp(v1, aR)
  p.footR.y += 0.03 * Math.sin(Math.PI * aR)
  p.hangL = 0.75 * (1 - aL)
  p.hangR = 0.75 * (1 - aR)
  p.footYawL = 0.12 * aL
  p.footYawR = -0.12 * aR
  props.slipperL = aL >= 1 ? 1 : 0
  props.slipperR = aR >= 1 ? 1 : 0
  // Les mains poussent sur le bord du matelas, puis lâchent.
  const hz = lerp(BED.edgeZ, -1.33, a)
  v1.set(hx + 0.29, BED.top + 0.1, hz)
  v2.set(hx - 0.29, BED.top + 0.1, hz)
  copyPose(p, A)
  restArms(A, S)
  const release = ramp(t, T.slide + 0.6, T.slide + 1.35)
  p.handL.copy(v1).lerp(A.handL, release)
  p.handR.copy(v2).lerp(A.handR, release)
  p.poleL.lerp(A.poleL, release)
  p.poleR.lerp(A.poleR, release)
  p.gripL = p.gripR = lerp(0.15, 0.3, release)
  // Il finit bien droit, exactement debout.
  standing(S, hx, SLIPPERS.z, 0, B)
  mixPose(p, B, ramp(t, T.up - 0.45, T.up), C)
  copyPose(C, p)
}

// ─── Le visage et le regard ──────────────────────────────────────────────────

const FACE_KEYS: FaceKey[] = [
  [0, FACES.endormi],
  [T.wake + 0.7, FACES.somnolent],
  [T.yawn + 0.6, FACES.baille],
  [T.yawn + 2.3, FACES.baille],
  [T.yawn + 3.1, FACES.somnolent],
  [T.sit + 0.3, FACES.calme],
  [T.sit + 1.2, FACES.effort],
  [T.sit + 2.5, FACES.content],
  [T.slide + 0.2, FACES.calme],
  [T.slide + 1.4, FACES.effort],
  [T.up + 0.6, FACES.ravi],
  [T.up + 1.2, FACES.ravi],
  [T.toBroom, FACES.calme],
  [T.grab + 1.0, FACES.content],
  [T.sweep, FACES.applique],
  [T.sweepEnd + 0.5, FACES.content],
  [T.back + 1, FACES.calme],
  [T.chair + 0.8, FACES.effort],
  [T.stepIn, FACES.calme],
  [T.scoot + 0.5, FACES.effort],
  [T.pen, FACES.calme],
  [T.write, FACES.applique],
  [T.write + 2.75, FACES.applique],
  [T.write + 3.2, FACES.songeur],
  [T.write + 3.75, FACES.surpris],
  [T.write + 4.2, FACES.applique],
  [T.writeEnd + 0.4, FACES.content],
  [T.fold + 0.4, FACES.applique],
  [T.door + 0.9, FACES.surpris],
  [T.door + 1.7, FACES.content],
  [T.talk + 1.2, FACES.content],
  [T.talk + 3.4, FACES.calme],
  [T.talk + 3.9, FACES.ecoute],
  [T.talk + 5.6, FACES.content],
  [T.give + 0.8, FACES.fier],
  [T.taken + 0.4, FACES.content],
  [T.read + 1.6, FACES.ravi],
  [T.read + 2.6, FACES.content],
]

type LookKey = [number, Vector3, number, number]
const WINDOW = new Vector3(-1.95, 1.6, -2.4)
const DOORWAY = new Vector3(0, 0.6, -2.4)
const CAMERA = new Vector3(0.3, 1.4, 5)
const PAPER = desk(DESK.paper.x, DESK.top, DESK.paper.z)
const PLUME_HEAD = new Vector3(MEET.plume.x, 0.695, MEET.plume.z)
const lookOut = new Vector3()

function lookAtKeys(t: number, keys: LookKey[], p: Pose): void {
  let i = 0
  while (i < keys.length - 1 && t >= keys[i + 1][0]) i++
  const a = keys[i]
  const b = keys[Math.min(keys.length - 1, i + 1)]
  const k = a === b ? 0 : ramp(t, b[0] - Math.min(0.5, b[0] - a[0]), b[0])
  p.look.copy(a[1]).lerp(b[1], k)
  p.lookHead = lerp(a[2], b[2], k)
  p.lookEyes = lerp(a[3], b[3], k)
}

// ─── L'acte complet ──────────────────────────────────────────────────────────

/** Le coup de balai numéro k (tau en secondes depuis son début). */
function stroke(k: number, tau: number, p: Pose, props: Props): void {
  const last = k >= T.strokes - 1
  const xa = sweepX(k)
  const xn = sweepX(k + 1)
  const side = last ? 0 : ramp(tau, 1.0, 1.75)
  standing(S, xa, SWEEP_Z, 0, K1, 1.25)
  standing(S, xn, SWEEP_Z, 0, K2, 1.25)
  shift(K1, K2, side, 'R', p, 0.04)
  const q = ramp(tau, 0.3, 0.95)
  const down = ramp(tau, 0, 0.3)
  const up = ramp(tau, 0.95, 1.2)
  const ret = last ? 0 : ramp(tau, 1.05, 1.75, smooth)
  // h : de +1 (balai à gauche, prêt) à -1 (fin du coup), puis retour pendant le pas de côté.
  const h = lerp(1 - 2 * q, 1, ret)
  props.strokes[k] = q
  props.puff = Math.sin(Math.PI * q) * 0.8
  // Le corps accompagne : genoux pliés, buste penché, tout le haut du corps tourne avec le balai.
  p.hip.y -= 0.04
  p.hip.x += SWEEP_SWAY * h
  p.pitch = 0.06
  p.bend = 0.2 + 0.05 * Math.sin(Math.PI * q)
  p.twist = SWEEP_TURN * h
  p.roll = -0.04 * h
  p.headRoll = 0.05 * h
  restArms(p, S)
  sweepBroom(p, SWEEP_TURN * h, 0.09 * Math.max(1 - down, up), props)
  props.puffAt.copy(props.broomHead)
  holdBroom(p, props, 1, 1, GRIP_LOW)
  p.poleL.set(0.9, -0.3, -0.4)
  p.poleR.set(-0.9, -0.1, -0.5)
}

export function actBarnabe(t: number, p: Pose, props: Props, room: Room): void {
  props.slipperL = props.slipperR = t >= T.slide + 1 ? 1 : 0
  props.blanketFold = -2.08
  props.blanketAir = 0
  room.blanket.fold = -2.08
  room.blanket.air = 0
  restBroom(props)
  props.strokes.fill(t >= T.sweepEnd ? 1 : 0)
  props.puff = 0
  props.chairZ = 0
  props.written = t >= T.writeEnd ? 1 : 0
  props.paperFold = t >= T.fold + 1.45 ? 1 : 0
  // Le stylo dans son pot.
  const pot = desk(DESK.pot.x, DESK.top + 0.012, DESK.pot.z, v3)
  props.penTip.copy(pot)
  deskDir(0.2, 1, -0.22, props.penDir).normalize()
  let talking = 0
  let life = 1

  if (t < T.swing) {
    inBed(t, p, props, room)
    life = 0
  } else if (t < T.slide) {
    const u = ramp(t, T.swing, T.swing + 2.0, smoother)
    const dangle = pulse(t, T.swing + 1.9, T.swing + 2.2, T.slide - 0.35, T.slide)
    toEdge(u, dangle, t, p, props, room)
    life = 0
  } else if (t < T.up) {
    slideOff(t, p, props, room)
    life = 0
  } else if (t < T.toBroom) {
    // Debout : il se cambre, les mains dans le dos.
    standing(S, hx, SLIPPERS.z, 0, p)
    const s = pulse(t, T.up + 0.1, T.up + 0.7, T.up + 1.1, T.up + 1.6)
    p.bend = 0.04 - 0.24 * s
    p.pitch = -0.04 * s
    p.headPitch = -0.3 * s
    p.hip.z += 0.02 * s
    restArms(p, S)
    const f = frameOf(p, S)
    f.hipsPoint(0.17, 0.1, -0.25, v1)
    f.hipsPoint(-0.17, 0.1, -0.25, v2)
    p.handL.lerp(v1, s)
    p.handR.lerp(v2, s)
    p.poleL.set(lerp(0.7, 0.95, s), lerp(-0.4, -0.05, s), lerp(-0.7, -0.4, s))
    p.poleR.set(-lerp(0.7, 0.95, s), lerp(-0.4, -0.05, s), lerp(-0.7, -0.4, s))
    p.breath = 1.5 * s
  } else if (t < T.grab) {
    walkPose(wToBroom, S, stride(wToBroom, t, T.toBroom, T.grab), p)
  } else if (t < T.carry) {
    // Il attrape le balai posé contre le mur et le ramène vers lui.
    standing(S, BROOM_SPOT.x, BROOM_SPOT.z, Math.PI, p)
    const r = ramp(t, T.grab + 0.1, T.grab + 0.7)
    const pull = ramp(t, T.grab + 0.75, T.grab + 1.6, smoother)
    p.bend = 0.04 + 0.34 * r * (1 - pull)
    p.pitch = 0.1 * r * (1 - pull)
    p.twist = 0.15 * r * (1 - pull)
    restArms(p, S)
    restBroom(props)
    v1.copy(props.broomHead)
    v2.copy(props.broomTop)
    v3.copy(props.broomHint)
    carryBroom(p, props)
    props.broomHead.lerpVectors(v1, props.broomHead, pull)
    props.broomHead.y += 0.06 * Math.sin(Math.PI * pull)
    props.broomTop.lerpVectors(v2, props.broomTop, pull)
    props.broomHint.lerpVectors(v3, props.broomHint, pull).normalize()
    holdBroom(p, props, r, 0)
  } else if (t < T.ready) {
    walkPose(wCarry, S, stride(wCarry, t, T.carry, T.ready), p)
    carryBroom(p, props)
    holdBroom(p, props, 1, 0)
  } else if (t < T.sweep) {
    // Il prend le balai à deux mains et le place : le manche passe devant lui, jamais à travers.
    const u = ramp(t, T.ready, T.sweep, smoother)
    standing(S, sweepX(0), SWEEP_Z, 0, A)
    carryBroom(A, props)
    s1.copy(props.broomHead)
    s2.copy(props.broomTop)
    s3.copy(props.broomHint)
    stroke(0, 0, B, props)
    props.strokes[0] = 0
    props.puff = 0
    // Les pieds s'écartent en deux petits pas.
    shift(A, B, u, 'L', p, 0.03)
    p.twist = lerp(A.twist, B.twist, u)
    restArms(p, S)
    props.broomHead.lerpVectors(s1, props.broomHead, u)
    props.broomTop.lerpVectors(s2, props.broomTop, u)
    // Le haut du manche passe DEVANT le museau, plus bas que les yeux.
    props.broomTop.z += 0.34 * Math.sin(Math.PI * u)
    props.broomTop.y -= 0.14 * Math.sin(Math.PI * u)
    p.bend = lerp(p.bend, 0.04, Math.sin(Math.PI * u))
    props.broomHint.lerpVectors(s3, props.broomHint, u).normalize()
    holdBroom(p, props, 1, ramp(u, 0.45, 0.95), lerp(GRIP_CARRY, GRIP_LOW, ramp(u, 0.1, 0.6)))
    p.poleL.lerp(B.poleL, u)
    p.poleR.lerp(B.poleR, u)
  } else if (t < T.sweepEnd) {
    const k = Math.min(T.strokes - 1, Math.floor((t - T.sweep) / T.stroke))
    for (let i = 0; i < k; i++) props.strokes[i] = 1
    stroke(k, t - T.sweep - k * T.stroke, p, props)
  } else if (t < T.back) {
    // Il se redresse et reprend le balai d'une main.
    const u = ramp(t, T.sweepEnd, T.back, smoother)
    stroke(T.strokes - 1, T.sweepEnd - T.sweep - (T.strokes - 1) * T.stroke, A, props)
    props.puff = 0
    v1.copy(props.broomHead)
    v2.copy(props.broomTop)
    v3.copy(props.broomHint)
    standing(S, sweepX(3), SWEEP_Z, 0, B)
    shift(A, B, u, 'R', p, 0.03)
    restArms(p, S)
    carryBroom(B, props)
    props.broomHead.lerpVectors(v1, props.broomHead, u)
    props.broomTop.lerpVectors(v2, props.broomTop, u)
    // Le haut du manche passe DEVANT le museau, plus bas que les yeux.
    props.broomTop.z += 0.34 * Math.sin(Math.PI * u)
    props.broomTop.y -= 0.14 * Math.sin(Math.PI * u)
    p.bend = lerp(p.bend, 0.04, Math.sin(Math.PI * u))
    props.broomHint.lerpVectors(v3, props.broomHint, u).normalize()
    holdBroom(p, props, 1, 1 - ramp(u, 0.05, 0.5), lerp(GRIP_LOW, GRIP_CARRY, ramp(u, 0.4, 0.9)))
    p.poleL.copy(A.poleL).lerp(B.poleL, u)
    p.poleR.copy(A.poleR).lerp(B.poleR, u)
  } else if (t < T.lean) {
    walkPose(wBack, S, stride(wBack, t, T.back, T.lean), p)
    carryBroom(p, props)
    holdBroom(p, props, 1, 0)
  } else if (t < T.toDesk) {
    // Il repose le balai contre le mur.
    standing(S, BROOM_SPOT.x, BROOM_SPOT.z, Math.PI, p)
    const put = ramp(t, T.lean + 0.05, T.lean + 0.95, smoother)
    const free = ramp(t, T.lean + 1.0, T.lean + 1.5)
    p.bend = 0.04 + 0.34 * put * (1 - free)
    p.pitch = 0.1 * put * (1 - free)
    p.twist = 0.15 * put * (1 - free)
    restArms(p, S)
    carryBroom(p, props)
    v1.copy(props.broomHead)
    v2.copy(props.broomTop)
    v3.copy(props.broomHint)
    restBroom(props)
    props.broomHead.lerpVectors(v1, props.broomHead, put)
    props.broomHead.y += 0.06 * Math.sin(Math.PI * put)
    props.broomTop.lerpVectors(v2, props.broomTop, put)
    props.broomHint.lerpVectors(v3, props.broomHint, put).normalize()
    holdBroom(p, props, 1 - free, 0)
  } else if (t < T.chair) {
    walkPose(wToDesk, S, stride(wToDesk, t, T.toDesk, T.chair), p)
  } else if (t < T.stepIn) {
    // Il tire la chaise par le dossier.
    standing(S, CHAIR_SIDE.x, CHAIR_SIDE.z, CHAIR_YAW, p)
    const r = pulse(t, T.chair + 0.05, T.chair + 0.5, T.chair + 1.3, T.chair + 1.6)
    const pull = ramp(t, T.chair + 0.55, T.chair + 1.25, smoother)
    props.chairZ = DESK.pulled * pull
    p.twist = -0.22 * r
    p.bend = 0.04 + 0.1 * r
    p.hip.y -= 0.01 * r
    restArms(p, S)
    desk(0.13, 0.775, props.chairZ - 0.14, v1)
    hold(p, S, 'R', v1, deskDir(1, 0, 0, v2), r)
    p.gripR = lerp(0.3, 1, clamp(r * 1.5 - 0.4))
  } else if (t < T.sitDown) {
    // Deux pas de côté pour se placer devant la chaise.
    props.chairZ = DESK.pulled
    standing(S, CHAIR_SIDE.x, CHAIR_SIDE.z, CHAIR_YAW, A)
    standing(S, SEAT_FRONT.x, SEAT_FRONT.z, DESK.yaw, B)
    shift(A, B, ramp(t, T.stepIn, T.sitDown - 0.1), 'R', p, 0.045)
    restArms(p, S)
  } else if (t < T.scoot) {
    // Il s'assoit : le bassin recule et descend, les pieds restent au sol.
    props.chairZ = DESK.pulled
    standing(S, SEAT_FRONT.x, SEAT_FRONT.z, DESK.yaw, p)
    const s = ramp(t, T.sitDown, T.scoot - 0.15, smoother)
    desk(0, lerp(S.stand, SEAT_Y, s), lerp(-0.12, DESK.pulled + 0.02, s), p.hip)
    p.pitch = 0.3 * Math.sin(Math.PI * s)
    p.bend = 0.04 + 0.3 * Math.sin(Math.PI * s) + 0.1 * s
    restArms(p, S)
    const w = ramp(s, 0.25, 0.85)
    onKnees(p, v1, v2)
    p.handL.lerp(v1, w)
    p.handR.lerp(v2, w)
    p.gripL = p.gripR = lerp(0.3, 0.2, w)
    p.palmL.set(0, -w, 0)
    p.palmR.set(0, -w, 0)
  } else if (t < T.pen) {
    // Il rapproche la chaise en deux petits sauts.
    seated(p, props, 0)
    const h0 = ramp(t, T.scoot + 0.1, T.scoot + 0.6)
    const h1 = ramp(t, T.scoot + 0.8, T.scoot + 1.3)
    const c = DESK.pulled + 0.14 * (h0 + h1)
    props.chairZ = c
    const hop = Math.sin(Math.PI * h0) + Math.sin(Math.PI * h1)
    desk(0, SEAT_Y + 0.022 * hop, c + 0.02, p.hip)
    p.bend = lerp(0.14, 0.16, (h0 + h1) / 2) + 0.12 * hop
    // Les pieds suivent à petits pas, l'un après l'autre.
    const fa = ramp(t, T.scoot + 0.15, T.scoot + 0.5)
    const fb = ramp(t, T.scoot + 0.3, T.scoot + 0.65)
    const fc = ramp(t, T.scoot + 0.85, T.scoot + 1.2)
    const fd = ramp(t, T.scoot + 1.0, T.scoot + 1.35)
    desk(0.105, 0.03 * (Math.sin(Math.PI * fa) + Math.sin(Math.PI * fc)), -0.12 + 0.13 * (fa + fc), p.footL)
    desk(-0.105, 0.03 * (Math.sin(Math.PI * fb) + Math.sin(Math.PI * fd)), -0.12 + 0.13 * (fb + fd), p.footR)
    // Premier saut les mains sur les genoux ; pour le second, il se tire par le bord du bureau.
    const pullIn = ramp(t, T.scoot + 0.5, T.scoot + 0.85, smooth)
    onKnees(p, p.handL, p.handR)
    p.handL.lerp(desk(0.165, DESK.top + 0.055, 0.215, v1), pullIn)
    p.handR.lerp(desk(-0.17, DESK.top + 0.055, 0.24, v1), pullIn)
    p.handL.y += 0.05 * Math.sin(Math.PI * pullIn)
    p.handR.y += 0.05 * Math.sin(Math.PI * pullIn)
  } else if (t < T.rise) {
    atDesk(t, p, props, room)
    life = 0.4
  } else if (t < T.toPlume) {
    // Il se lève : les pieds reculent sous lui, une main pousse sur le bureau, la chaise recule.
    const s = ramp(t, T.rise, T.toPlume - 0.1, smoother)
    atDesk(T.rise, A, props, room)
    standing(S, SEAT_FRONT.x, SEAT_FRONT.z, DESK.yaw, B)
    mixPose(A, B, s, p)
    const back = ramp(s, 0, 0.3)
    const fl = smooth(clamp(back * 2))
    const fr = smooth(clamp(back * 2 - 1))
    p.footL.copy(A.footL).lerp(B.footL, fl)
    p.footL.y += 0.04 * Math.sin(Math.PI * fl)
    p.footR.copy(A.footR).lerp(B.footR, fr)
    p.footR.y += 0.04 * Math.sin(Math.PI * fr)
    p.footYawL = lerp(A.footYawL, B.footYawL, fl)
    p.footYawR = lerp(A.footYawR, B.footYawR, fr)
    p.pitch = 0.3 * Math.sin(Math.PI * s)
    p.bend = lerp(0.16, 0.04, s) + 0.3 * Math.sin(Math.PI * s)
    props.chairZ = lerp(-0.08, -0.3, ramp(s, 0.2, 0.7))
    restArms(p, S)
    const push = 1 - ramp(s, 0.5, 0.85)
    p.handL.lerp(A.handL, push)
    p.palmL.copy(A.palmL).multiplyScalar(push)
    p.gripL = lerp(0.3, A.gripL, push)
  } else if (t < T.talk - 0.4) {
    walkPose(wToMeet, S, stride(wToMeet, t, T.toPlume, T.talk - 0.4), p)
  } else {
    talking = meeting(t, p)
  }

  // Le visage, le regard, et la petite vie du corps au repos.
  faceAt(t, FACE_KEYS, p.face)
  if (t < T.yawn) {
    const lids = track(t, [[T.wake, 1], [T.wake + 0.45, 0.55], [T.wake + 0.75, 0.9], [T.wake + 1.25, 0.3], [T.wake + 1.6, 0.55], [T.wake + 2.1, 0.22]])
    p.face.lidL = p.face.lidR = lids
  } else {
    const b = blink(t, 1)
    p.face.lidL = Math.max(p.face.lidL, b)
    p.face.lidR = Math.max(p.face.lidR, b)
  }
  p.face.mouth = Math.max(p.face.mouth, talk(t, talking))
  lookAtKeys(t, LOOKS, p)
  if (t >= T.grab - 2 && t < T.grab + 0.8) p.look.copy(props.broomHead).setY(0.6)
  if (t >= T.sweep - 0.5 && t < T.sweepEnd + 0.3) p.look.copy(props.broomHead)
  if (t >= T.pen + 0.9 && t < T.penBack + 1.2) p.look.copy(props.penTip)
  if (life > 0) {
    p.breath = Math.sin(t * 2.1) * 0.5
    p.hip.x += noise(t * 0.5, 3) * 0.004 * life
    p.headRoll += noise(t * 0.6, 5) * 0.03 * life
  }
  p.ears = pulse(t, T.door + 0.6, T.door + 0.9, T.door + 2, T.door + 2.6) + 0.5 * pulse(t, T.write + 3.6, T.write + 3.8, T.write + 4.3, T.write + 4.6)
  p.tail = Math.sin(t * 5) * ramp(t, T.read, T.read + 1) * 0.6
}

const LOOKS: LookKey[] = [
  [0, new Vector3(-2.5, 3, -1.5), 0, 0],
  [T.wake + 1.4, new Vector3(-2.2, 3, -1.2), 0, 0.6],
  [T.wake + 2.2, new Vector3(-1.0, 2.6, -1.0), 0, 0.9],
  [T.sit + 2.3, new Vector3(-0.5, 0.9, -1.2), 0.2, 0.8],
  [T.swing + 0.8, WINDOW, 0.6, 1],
  [T.swing + 2.3, CAMERA, 0.5, 1],
  [T.slide, new Vector3(hx, 0, SLIPPERS.z), 0.8, 1],
  [T.slide + 1.9, CAMERA, 0.3, 1],
  [T.up + 0.5, new Vector3(-1.9, 3, 1), 0, 0.2],
  [T.toBroom + 0.3, new Vector3(1, 0.7, -2.2), 0.5, 1],
  [T.carry + 0.3, new Vector3(0.6, 0, -0.4), 0.3, 1],
  [T.sweep, new Vector3(0.6, 0, -0.4), 0.35, 1],
  [T.sweepEnd + 0.6, CAMERA, 0.4, 1],
  [T.back + 0.6, new Vector3(1, 0.7, -2.2), 0.4, 1],
  [T.toDesk + 0.4, new Vector3(2.0, 0.6, -1.0), 0.5, 1],
  [T.chair, new Vector3(2.05, 0.7, -1.0), 0.6, 1],
  [T.sitDown, PAPER, 0.5, 1],
  [T.pen + 0.4, desk(DESK.pot.x, DESK.top + 0.08, DESK.pot.z), 0.7, 1],
  [T.pen + 1.2, PAPER, 0.3, 1],
  [T.write + 2.9, PAPER, 0.3, 1],
  [T.write + 3.3, new Vector3(-1.5, 2.2, -1.5), 0.6, 1],
  [T.write + 3.9, new Vector3(-1.5, 2.2, -1.5), 0.5, 1],
  [T.write + 4.2, PAPER, 0.3, 1],
  [T.fold, PAPER, 0.3, 1],
  [T.door + 0.6, PAPER, 0.3, 1],
  [T.door + 1.0, DOORWAY, 0.75, 1],
  [T.take, DOORWAY, 0.7, 1],
  [T.take + 0.3, PAPER, 0.3, 1],
  [T.rise + 0.4, PAPER, 0.3, 0.8],
  [T.toPlume + 0.6, PLUME_HEAD, 0.6, 1],
  [T.talk + 1.6, PLUME_HEAD, 0.8, 1],
  [T.talk + 2.1, new Vector3(0.3, 0.7, 0.35), 0.5, 1],
  [T.talk + 2.9, PLUME_HEAD, 0.8, 1],
  [T.talk + 6.0, PLUME_HEAD, 0.8, 1],
  [T.talk + 6.5, new Vector3(-3, 1.1, 0.9), 0.55, 1],
  [T.talk + 7.2, PLUME_HEAD, 0.8, 1],
  [T.give + 0.5, new Vector3(0, 0.57, 0.33), 0.5, 1],
  [T.give + 1.4, PLUME_HEAD, 0.8, 1],
  [T.taken + 0.8, new Vector3(-0.2, 0.62, 0.45), 0.55, 1],
  [T.read + 1.2, PLUME_HEAD, 0.8, 1],
]

/** Assis au bureau. `tucked` : 0 quand la chaise est encore reculée, 1 quand il est installé. */
function seated(p: Pose, props: Props, tucked: number): void {
  const c = lerp(DESK.pulled, -0.08, tucked)
  props.chairZ = c
  standing(S, SEAT_FRONT.x, SEAT_FRONT.z, DESK.yaw, p)
  desk(0, SEAT_Y, c + 0.02, p.hip)
  p.bend = lerp(0.14, 0.16, tucked)
  const fz = lerp(-0.12, 0.14, tucked)
  desk(0.105, 0, fz, p.footL)
  desk(-0.105, 0, fz, p.footR)
  p.footYawL = DESK.yaw + 0.12
  p.footYawR = DESK.yaw - 0.12
  restArms(p, S)
  // Chaise reculée : les mains sur les genoux. Installé : elles sont déjà sur le bureau.
  onKnees(p, p.handL, p.handR)
  if (tucked >= 1) {
    desk(0.165, DESK.top + 0.055, 0.215, p.handL)
    desk(-0.17, DESK.top + 0.055, 0.24, p.handR)
  }
  p.gripL = p.gripR = 0.2
  p.palmL.set(0, -1, 0)
  p.palmR.set(0, -1, 0)
}

const PEN_GRIP = 0.075
const WRITE_DIR = deskDir(-0.42, 0.8, -0.42).normalize()
const tipLocal = new Vector3()
const paperPoint = (x: number, y: number, z: number, out: Vector3) => desk(DESK.paper.x + x, DESK.top + 0.003 + y, DESK.paper.z + z, out)

/** Du pot à stylos jusqu'à la lettre pliée, prête à être prise. */
function atDesk(t: number, p: Pose, props: Props, room: Room): void {
  seated(p, props, 1)
  const settle = ramp(t, T.pen, T.pen + 0.55)
  // Les mains quittent l'assise : la gauche se pose sur la feuille, la droite attend près d'elle.
  desk(0.165, DESK.top + 0.055, 0.215, v1)
  desk(-0.17, DESK.top + 0.055, 0.24, v2)
  p.handL.lerp(v1, settle)
  p.handR.lerp(v2, settle)
  p.gripL = lerp(0.2, 0.15, settle)
  p.gripR = lerp(0.2, 0.3, settle)
  p.palmL.set(0, -1, 0)
  p.palmR.set(0, -1, 0)

  // Le stylo : dans le pot, puis en l'air, puis sur la feuille, puis de retour dans le pot.
  const pot = desk(DESK.pot.x, DESK.top + 0.012, DESK.pot.z, new Vector3())
  const potDir = deskDir(0.2, 1, -0.22, new Vector3()).normalize()
  const reach = ramp(t, T.pen + 0.2, T.pen + 0.8) * (1 - ramp(t, T.penBack + 1.05, T.penBack + 1.45))
  const out = ramp(t, T.pen + 0.9, T.write - 0.1, smoother)
  const home = ramp(t, T.penBack, T.penBack + 1.0, smoother)
  // L'écriture avance, s'arrête le temps d'une idée, puis reprend.
  const k = track(t, [[T.write, 0], [T.write + 2.75, 0.47], [T.write + 4.0, 0.47], [T.writeEnd, 1]], (x) => lerp(x, smooth(x), 0.5))
  const think = pulse(t, T.write + 2.75, T.write + 3.15, T.write + 3.8, T.write + 4.05)
  props.written = t < T.write ? 0 : k
  const lift = room.paper.tip(t < T.write ? 0 : k, tipLocal)
  const land = ramp(t, T.write - 0.1, T.write + 0.12)
  paperPoint(tipLocal.x, 0.002 + lift + 0.03 * (1 - land) + 0.045 * think, tipLocal.z, v1)
  const away = Math.min(out, 1 - home)
  props.penTip.copy(pot).lerp(v1, away)
  props.penTip.y += 0.09 * Math.sin(Math.PI * away)
  props.penDir.copy(potDir).lerp(WRITE_DIR, away).normalize()
  // Le buste se penche sur la feuille, davantage pour les lignes du haut.
  const work = Math.min(ramp(t, T.pen + 0.9, T.write), 1 - ramp(t, T.penBack, T.penBack + 1.2))
  const far = clamp((tipLocal.z + SHEET.d / 2) / SHEET.d)
  p.bend = 0.16 + (0.12 + 0.1 * far) * work - 0.12 * think
  p.twist = 0.17 * work + 0.1 * reach * (1 - work)
  p.headPitch = -0.14 * work
  // La main droite tient le stylo.
  v2.copy(props.penTip).addScaledVector(props.penDir, PEN_GRIP)
  hold(p, S, 'R', v2, props.penDir, reach, 0.06)
  p.gripR = lerp(p.gripR, 0.95, clamp(reach * 1.6 - 0.5))
  if (reach > 0) p.palmR.set(0, 0, 0)

  // Le pliage : la main gauche tient la feuille, la droite rabat la moitié du haut.
  const fold = ramp(t, T.fold + 0.6, T.fold + 1.45, smoother)
  props.paperFold = fold
  const toEdge = ramp(t, T.fold + 0.05, T.fold + 0.55) * (1 - ramp(t, T.take - 0.25, T.take + 0.1))
  if (toEdge > 0) {
    const ang = Math.PI * fold
    const press = ramp(t, T.fold + 1.5, T.fold + 2.0)
    // Le bord que la main accompagne, puis le pli qu'elle lisse.
    paperPoint(lerp(-0.04, -0.005, press), 0.012 + Math.sin(ang) * (SHEET.d / 2) + 0.012, lerp(Math.cos(ang) * (SHEET.d / 2), -0.01, press), v1)
    p.handR.lerp(v1.addScaledVector(deskDir(-1, 0.35, -0.15, v2).normalize(), 0.055), toEdge)
    p.palmR.set(0, -1, 0)
    p.gripR = lerp(p.gripR, 0.35, toEdge)
    p.bend = Math.max(p.bend, 0.16 + 0.26 * toEdge * (1 - press * 0.4))
    p.twist += 0.12 * toEdge
  }
}

/** Face à Plume : il salue, parle, écoute, répond. Rend combien il parle (0 à 1). */
function meeting(t: number, p: Pose): number {
  // Pour donner la lettre, il fait un pas vers Plume ; il le refait en arrière ensuite.
  standing(S, MEET.barnabe.x, MEET.barnabe.z, MEET_YAW, A)
  standing(S, MEET.barnabe.x + Math.sin(MEET_YAW) * GIVE_STEP, MEET.barnabe.z + Math.cos(MEET_YAW) * GIVE_STEP, MEET_YAW, B)
  if (t < T.taken + 0.5) shift(A, B, ramp(t, T.give - 0.1, T.give + 0.85), 'L', p, 0.035)
  else shift(B, A, ramp(t, T.taken + 0.5, T.taken + 1.5), 'R', p, 0.035)
  const f = frameOf(p, S)
  const greet = pulse(t, T.talk - 0.3, T.talk + 0.25, T.talk + 1.0, T.talk + 1.45)
  const say1 = pulse(t, T.talk + 1.5, T.talk + 1.9, T.talk + 3.3, T.talk + 3.7)
  const nod = pulse(t, T.talk + 4.8, T.talk + 5.0, T.talk + 5.25, T.talk + 5.5)
  const point = pulse(t, T.talk + 5.9, T.talk + 6.4, T.talk + 6.9, T.talk + 7.3)
  const lean = ramp(t, T.give, T.give + 1.0, smoother) * (1 - ramp(t, T.taken + 0.2, T.taken + 1.2, smoother))
  const proud = ramp(t, T.taken + 0.6, T.taken + 1.5, smoother)
  const say2 = pulse(t, T.talk + 5.6, T.talk + 5.9, T.talk + 7.1, T.talk + 7.5)
  p.bend = 0.04 + 0.08 * say1 + 0.13 * lean - 0.06 * proud
  p.pitch = 0.08 * lean
  p.hip.y += 0.012 * greet * Math.abs(Math.sin(t * 7)) - 0.012 * lean
  p.headPitch = 0.22 * nod - 0.12 * lean
  p.headRoll = 0.1 * pulse(t, T.talk + 3.7, T.talk + 4.1, T.talk + 4.7, T.talk + 5.0)
  p.twist = 0.22 * lean
  restArms(p, S)
  // La main gauche (côté caméra) fait les gestes ; la droite tient la lettre.
  f.set(p, S)
  f.chestPoint(0.4 + 0.05 * Math.sin(t * 11), 0.36, 0.2, v1)
  p.handL.lerp(v1, greet)
  f.chestPoint(0.25, 0.1 + 0.035 * Math.sin(t * 8.5), 0.3, v1)
  p.handL.lerp(v1, say1)
  f.chestPoint(0.24, 0.33, 0.4, v1)
  p.handL.lerp(v1, point)
  // À la fin, tout fier, il pose les poings sur les hanches.
  f.chestPoint(0.3, -0.04, 0.05, v1)
  p.handL.lerp(v1, proud)
  f.chestPoint(-0.3, -0.04, 0.05, v1)
  p.handR.lerp(v1, proud)
  const open = Math.max(greet, say1, point)
  p.gripL = lerp(lerp(0.3, 0.75, proud), 0.05, open)
  p.gripR = lerp(p.gripR, 0.75, proud)
  if (greet > 0) f.chestDir(0, 0, 1, p.palmL).multiplyScalar(greet)
  if (say1 > 0) p.palmL.set(0, 1, 0).multiplyScalar(say1)
  p.poleL.set(lerp(0.7, 0.9, open), -0.4, lerp(-0.7, -0.3, open))
  p.poleL.lerp(v1.set(1, 0.1, -0.45), proud)
  p.poleR.lerp(v1.set(-1, 0.1, -0.45), proud)
  return Math.max(greet * 0.8, say1, say2)
}

/** Le chemin que suit Barnabé vers le bureau passe derrière la chaise : utile pour la caméra. */
export const BARNABE_SPOTS = { BROOM_SPOT, SWEEP_Z, sweepX, sweepHead, CHAIR_SIDE, SEAT_FRONT, MEET_YAW }
export { handAt, lerpAngle }
