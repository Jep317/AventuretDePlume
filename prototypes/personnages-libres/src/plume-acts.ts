// Ce que fait Plume : elle pousse la porte, entre, écoute Barnabé et reçoit la lettre.
import { Quaternion, Vector3 } from 'three'
import { BARNABE_SHAPE, PLUME_SHAPE as S } from './characters'
import { blink, faceAt, FACES, talk, type FaceKey } from './faces'
import { DESK, DOOR, MEET } from './layout'
import { clamp, lerp, noise, pulse, ramp, smooth, smoother } from './mathx'
import { frameOf, makePath, OWL_GAIT, planWalk, restArms, standing, walkPose } from './poses'
import { newPose, type Pose } from './rig'
import { SHEET } from './room'
import { desk, hold, shift, T, type Props } from './stage'

const v1 = new Vector3()
const v2 = new Vector3()
const PA = newPose()
const PB = newPose()
const DOOR_SPOT = { x: 0.06, z: -2.8 }
const PLUME_YAW = 0.98
const READ_YAW = 0.5
const GIVE_YAW = 1.4
const DOOR_OPEN = 1.42
const wIn = planWalk(makePath([[DOOR_SPOT.x, DOOR_SPOT.z], [0.0, -1.9], [-0.2, -0.7], [MEET.plume.x, MEET.plume.z]]), OWL_GAIT, 0, PLUME_YAW, 'R')

/** L'angle de la porte : poussée par Plume, elle finit de s'ouvrir sur son élan. */
function doorAngle(t: number): number {
  const u = ramp(t, T.door + 0.2, T.door + 1.7, (x) => 1 - Math.pow(1 - clamp(x), 2.6))
  return DOOR_OPEN * u + 0.03 * Math.sin((t - T.door - 1.7) * 9) * pulse(t, T.door + 1.6, T.door + 1.75, T.door + 2.1, T.door + 2.6)
}

const FACE_KEYS: FaceKey[] = [
  [0, FACES.calme],
  [T.door + 1.3, FACES.demande],
  [T.door + 2.0, FACES.content],
  [T.plumeThere + 0.4, FACES.content],
  [T.talk + 0.3, FACES.ravi],
  [T.talk + 1.0, FACES.ravi],
  [T.talk + 1.7, FACES.ecoute],
  [T.talk + 3.9, FACES.demande],
  [T.talk + 5.6, FACES.ecoute],
  [T.talk + 7.3, FACES.fier],
  [T.give + 1.1, FACES.surpris],
  [T.taken + 0.4, FACES.content],
  [T.read + 0.3, FACES.lit],
  [T.read + 1.6, FACES.lit],
  [T.read + 2.1, FACES.ravi],
  [T.read + 3.0, FACES.content],
]

/** Le corps de Plume, sans les mains sur la lettre (elles sont posées ensuite, avec la lettre). */
export function actPlume(t: number, p: Pose, props: Props, barnabeHead: Vector3): void {
  props.door = t < T.door ? 0 : doorAngle(t)
  let talking = 0
  if (t < T.plumeWalk) {
    // Dehors, puis à la porte : elle pousse, la porte s'ouvre, elle passe la tête et fait coucou.
    standing(S, DOOR_SPOT.x, DOOR_SPOT.z, 0, p)
    const push = pulse(t, T.door - 0.45, T.door + 0.05, T.door + 0.27, T.door + 0.6)
    const peek = ramp(t, T.door + 1.1, T.door + 1.7) * (1 - ramp(t, T.plumeWalk - 0.35, T.plumeWalk))
    const wave = pulse(t, T.door + 1.5, T.door + 1.8, T.plumeWalk - 0.5, T.plumeWalk - 0.15)
    p.bend = 0.04 + 0.2 * push + 0.12 * peek
    p.pitch = 0.08 * push
    p.side = -0.16 * peek
    p.headRoll = -0.2 * peek
    restArms(p, S)
    // L'aile gauche est posée sur la porte tant qu'elle peut la suivre.
    const a = props.door
    v1.set(DOOR.x0 + 0.74 * Math.cos(a) + 0.03 * Math.sin(a), 0.52, DOOR.z + 0.02 + 0.74 * Math.sin(a) - 0.03 * Math.cos(a))
    hold(p, S, 'L', v1, null, push, 0.07)
    p.palmL.set(0, 0, 1).multiplyScalar(push)
    p.gripL = lerp(0.3, 0.05, push)
    const f = frameOf(p, S)
    f.chestPoint(0.3 + 0.05 * Math.sin(t * 12), 0.3, 0.14, v2)
    p.handL.lerp(v2, wave)
    if (wave > 0) {
      f.chestDir(0, 0, 1, p.palmL).multiplyScalar(wave)
      p.gripL = lerp(p.gripL, 0.02, wave)
    }
    p.look.copy(barnabeHead)
    p.lookHead = 0.7 * peek
    p.lookEyes = peek
  } else if (t < T.plumeThere) {
    const u = clamp((t - T.plumeWalk) / (T.plumeThere - T.plumeWalk))
    walkPose(wIn, S, wIn.steps * lerp(u, smooth(u), 0.5), p)
    p.look.copy(barnabeHead)
    p.lookHead = 0.6
    p.lookEyes = 1
  } else {
    // Deux petits sauts de joie pour dire bonjour, et deux à la fin.
    const h1 = ramp(t, T.talk - 0.05, T.talk + 0.4)
    const h2 = ramp(t, T.talk + 0.45, T.talk + 0.9)
    const h3 = ramp(t, T.read + 2.0, T.read + 2.45)
    const h4 = ramp(t, T.read + 2.5, T.read + 2.95)
    // La lettre en main, elle se tourne un peu pour la lire, puis revient d'un saut vers Barnabé.
    // Pour recevoir la lettre, elle se tourne franchement vers Barnabé : son aile va droit devant
    // elle au lieu de passer en travers de son buste.
    if (t < T.give + 0.1) standing(S, MEET.plume.x, MEET.plume.z, PLUME_YAW, p)
    else if (t < T.taken + 0.4) {
      standing(S, MEET.plume.x, MEET.plume.z, PLUME_YAW, PA)
      standing(S, MEET.plume.x, MEET.plume.z, GIVE_YAW, PB)
      shift(PA, PB, ramp(t, T.give + 0.1, T.give + 0.85), 'L', p, 0.025)
    } else if (t < T.read + 2.0) {
      standing(S, MEET.plume.x, MEET.plume.z, GIVE_YAW, PA)
      standing(S, MEET.plume.x, MEET.plume.z, READ_YAW, PB)
      shift(PA, PB, ramp(t, T.taken + 0.4, T.read + 0.1), 'R', p, 0.025)
    } else standing(S, MEET.plume.x, MEET.plume.z, lerp(READ_YAW, PLUME_YAW, smoother(h3)), p)
    const f = frameOf(p, S)
    const hop = Math.sin(Math.PI * h1) + Math.sin(Math.PI * h2) + Math.sin(Math.PI * h3) + Math.sin(Math.PI * h4)
    const crouch = pulse(t, T.talk - 0.3, T.talk - 0.05, T.talk - 0.05, T.talk + 0.1) + pulse(t, T.read + 1.8, T.read + 2.0, T.read + 2.0, T.read + 2.15)
    p.hip.y += 0.075 * hop - 0.02 * crouch
    p.footL.y += Math.max(0, 0.075 * hop - 0.012)
    p.footR.y += Math.max(0, 0.075 * hop - 0.012)
    p.footPitchL = p.footPitchR = 0.5 * clamp(hop)
    const wave = pulse(t, T.talk - 0.1, T.talk + 0.25, T.talk + 0.95, T.talk + 1.3)
    const listen1 = pulse(t, T.talk + 1.5, T.talk + 2.0, T.talk + 3.4, T.talk + 3.8)
    const ask = pulse(t, T.talk + 3.7, T.talk + 4.1, T.talk + 5.2, T.talk + 5.6)
    const nod = pulse(t, T.talk + 2.6, T.talk + 2.8, T.talk + 2.95, T.talk + 3.15) + pulse(t, T.talk + 6.9, T.talk + 7.05, T.talk + 7.2, T.talk + 7.4)
    const salute = pulse(t, T.talk + 7.25, T.talk + 7.6, T.give + 0.35, T.give + 0.8)
    const reach = ramp(t, T.give + 0.9, T.give + 1.6, smoother) * (1 - ramp(t, T.taken + 0.1, T.read, smoother))
    const reading = ramp(t, T.taken + 0.5, T.read + 0.2, smoother)
    p.bend = 0.04 + 0.08 * listen1 + 0.24 * reach + 0.1 * reading
    p.twist = 0.25 * reach
    p.pitch = 0.06 * reach
    p.headRoll = 0.16 * listen1 - 0.2 * ask
    p.headPitch = 0.22 * nod
    restArms(p, S)
    f.set(p, S)
    // L'aile droite (côté caméra) salue, questionne, puis touche la casquette.
    f.chestPoint(-0.3 - 0.05 * Math.sin(t * 12), 0.3, 0.14, v1)
    p.handR.lerp(v1, wave)
    f.chestPoint(-0.26, 0.06 + 0.03 * Math.sin(t * 7), 0.25, v1)
    p.handR.lerp(v1, ask)
    f.chestPoint(-0.2, 0.33, 0.16, v1)
    p.handR.lerp(v1, salute)
    const open = Math.max(wave, ask, salute)
    p.gripR = lerp(0.3, 0.04, open)
    if (wave > 0) f.chestDir(0, 0, 1, p.palmR).multiplyScalar(wave)
    if (ask > 0) p.palmR.set(0, 1, 0).multiplyScalar(ask)
    p.poleR.set(-lerp(0.7, 0.95, open), lerp(-0.4, -0.2, open), lerp(-0.7, -0.25, open))
    talking = ask + pulse(t, T.talk + 0.1, T.talk + 0.3, T.talk + 0.8, T.talk + 1.0) * 0.7 + pulse(t, T.read + 2.0, T.read + 2.2, T.read + 2.9, T.read + 3.1) * 0.6
    p.look.copy(barnabeHead)
    p.lookHead = 0.8
    p.lookEyes = 1
    p.hip.x += noise(t * 0.6, 11) * 0.004
  }
  faceAt(t, FACE_KEYS, p.face)
  const b = blink(t, 4.2)
  p.face.lidL = Math.max(p.face.lidL, b)
  p.face.lidR = Math.max(p.face.lidR, b)
  p.face.mouth = Math.max(p.face.mouth, talk(t + 3, talking))
  p.breath = Math.sin(t * 2.6) * 0.6
  p.tail = Math.sin(t * 6) * 0.5 * ramp(t, T.plumeThere, T.talk)
}

// ─── La lettre ───────────────────────────────────────────────────────────────

const Q0 = new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), DESK.yaw)
const RX = (a: number) => new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), a)
const RY = (a: number) => new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), a)
const Q_CARRY = RX(1.2)
const Q_SHOW = RY(Math.PI).multiply(RX(-0.87))
const Q_PLUME = RY(Math.PI).multiply(RX(-1.2))
const centre = new Vector3()
const quat = new Quaternion()
const c1 = new Vector3()
const q1 = new Quaternion()
const HALF_FOLD = SHEET.d / 4
const SHOW_AT = new Vector3(0.03, 0.57, 0.33)

/**
 * La lettre a quatre places : sur le bureau, dans la main de Barnabé, tendue entre les deux,
 * puis dans les ailes de Plume. Elle glisse de l'une à l'autre, et les mains sont posées
 * dessus : c'est la lettre qui emmène les mains, pas l'inverse.
 */
export function letterState(t: number, pb: Pose, pp: Pose, props: Props): void {
  const take = ramp(t, T.take + 0.45, T.take + 1.05, smoother)
  const show = ramp(t, T.give, T.give + 1.0, smoother)
  const toPlume = ramp(t, T.taken, T.read, smoother)
  const lift = pulse(t, T.talk + 1.5, T.talk + 2.0, T.talk + 3.2, T.talk + 3.7)
  desk(DESK.paper.x, DESK.top + 0.004, DESK.paper.z - HALF_FOLD, centre)
  quat.copy(Q0)
  if (take > 0) {
    const f = frameOf(pb, BARNABE_SHAPE)
    f.chestPoint(-0.13 + 0.03 * lift, 0.0 + 0.1 * lift, 0.26 + 0.05 * lift, c1)
    q1.copy(f.chestQ).multiply(Q_CARRY)
    centre.lerp(c1, take)
    centre.y += 0.05 * Math.sin(Math.PI * take)
    quat.slerp(q1, take)
  }
  if (show > 0) {
    centre.lerp(SHOW_AT, show)
    quat.slerp(Q_SHOW, show)
  }
  if (toPlume > 0) {
    const f = frameOf(pp, S)
    const hug = ramp(t, T.read + 1.5, T.read + 2.0)
    f.chestPoint(0, lerp(0.06, 0.03, hug), lerp(0.285, 0.26, hug), c1)
    q1.copy(f.chestQ).multiply(Q_PLUME)
    centre.lerp(c1, toPlume)
    quat.slerp(q1, toPlume)
  }
  props.paperQuat.copy(quat)
  props.paperPos.set(0, 0, HALF_FOLD).applyQuaternion(quat).add(centre)

  // Barnabé tient le bout de la lettre qui est de son côté, jusqu'à ce que Plume l'ait bien en main.
  const holdB = ramp(t, T.take, T.take + 0.4) * (1 - ramp(t, T.taken - 0.45, T.taken - 0.05))
  if (holdB > 0) {
    v1.set(-0.085, 0, 0).applyQuaternion(quat).add(centre)
    hold(pb, BARNABE_SHAPE, 'R', v1, null, holdB, 0.05)
    pb.gripR = lerp(pb.gripR, 0.8, holdB)
    v2.set(0, 1, 0).applyQuaternion(quat)
    pb.palmR.copy(v2).multiplyScalar(-holdB)
  }
  // Plume saisit l'autre bout de l'aile droite, puis pose l'aile gauche sur le bout libéré.
  const holdP = ramp(t, T.give + 1.15, T.give + 1.7)
  if (holdP > 0) {
    v1.set(0.08, 0, -0.04).applyQuaternion(quat).add(centre)
    hold(pp, S, 'R', v1, null, holdP, 0.06)
    pp.gripR = lerp(pp.gripR, 0.8, holdP)
    // D'abord posée sur la lettre, l'aile passe derrière elle quand Plume la redresse pour la regarder.
    v2.set(0, 1, 0).applyQuaternion(quat)
    pp.palmR.copy(v2).multiplyScalar(holdP * (2 * toPlume - 1))
  }
  const holdP2 = ramp(t, T.taken + 0.5, T.read + 0.1)
  if (holdP2 > 0) {
    v1.set(-0.08, 0, -0.04).applyQuaternion(quat).add(centre)
    hold(pp, S, 'L', v1, null, holdP2, 0.06)
    pp.gripL = lerp(pp.gripL, 0.8, holdP2)
    v2.set(0, 1, 0).applyQuaternion(quat)
    pp.palmL.copy(v2).multiplyScalar(holdP2)
  }
  // Plume regarde la lettre, puis relève les yeux vers Barnabé.
  const readW = ramp(t, T.taken + 0.5, T.read + 0.2) * (1 - ramp(t, T.read + 1.5, T.read + 1.9))
  if (readW > 0) {
    pp.look.lerp(centre, readW)
    pp.lookHead = lerp(pp.lookHead, 0.55, readW)
  }
}
