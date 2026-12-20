// Le squelette commun aux personnages.
//
// Un personnage est une pose : où est son bassin, comment son buste se penche, où sont ses
// mains et ses pieds dans la pièce. Le squelette en déduit les coudes et les genoux. Une main
// posée sur un objet ou un pied posé au sol y restent donc vraiment, quoi que fasse le corps.
import { Group, Matrix4, Object3D, Quaternion, Vector3 } from 'three'
import { aim, clamp, lerp, lerpAngle } from './mathx'

export interface Face {
  /** Paupières du haut : 0 ouvert, 1 fermé. */
  lidL: number
  lidR: number
  /** Paupières du bas, qui remontent quand le personnage sourit. */
  lidLow: number
  /** Sourcils : hauteur (-1 à 1) et inclinaison (-1 décidé, 1 inquiet). */
  browH: number
  browA: number
  /** Bouche : ouverture (0 à 1) et sourire (-1 à 1). */
  mouth: number
  smile: number
  /** Joues roses (0 à 1). */
  blush: number
}

export interface Pose {
  // Le bassin.
  hip: Vector3
  yaw: number
  pitch: number
  roll: number
  // Le buste par rapport au bassin.
  bend: number
  twist: number
  side: number
  // La tête par rapport au buste.
  headYaw: number
  headPitch: number
  headRoll: number
  /** Ce que le personnage regarde (dans la pièce) et la part de la tête dans ce regard. */
  look: Vector3
  lookHead: number
  lookEyes: number
  // Les mains : poignets dans la pièce, sens du coude, fermeture des doigts.
  handL: Vector3
  handR: Vector3
  poleL: Vector3
  poleR: Vector3
  gripL: number
  gripR: number
  /** Axe de ce que tient la main (un manche, par exemple), ou zéro si la main est libre. */
  axisL: Vector3
  axisR: Vector3
  /** Vers où regarde la paume (dans la pièce), ou zéro pour laisser faire le coude. */
  palmL: Vector3
  palmR: Vector3
  /**
   * Vers où pointent les doigts (dans la pièce), ou zéro pour les laisser dans le prolongement de
   * l'avant-bras. C'est le poignet qui plie, jusqu'à sa limite. La longueur (0 à 1) dose l'effet.
   */
  tipL: Vector3
  tipR: Vector3
  // Les pieds : semelles dans la pièce.
  footL: Vector3
  footR: Vector3
  footYawL: number
  footYawR: number
  footPitchL: number
  footPitchR: number
  /** 0 : le pied est posé à plat ; 1 : il pend au bout de la jambe. */
  hangL: number
  hangR: number
  /** Écart des genoux vers l'extérieur. */
  kneeOut: number
  face: Face
  /** Respiration (gonfle un peu le buste). */
  breath: number
  /** Queue, oreilles : petits angles libres. */
  tail: number
  ears: number
  /** 1 : les bras contournent le corps (réglage normal) ; 0 : ils vont exactement où on les pose. */
  avoid: number
  /**
   * Une prise : où doit se trouver le MILIEU de la main (et non le poignet), et avec quel poids
   * (0 : la main suit `handL` ; 1 : le milieu de la main est exactement sur la prise).
   */
  palmAtL: Vector3
  palmAtR: Vector3
  holdL: number
  holdR: number
}

export const newFace = (): Face => ({ lidL: 0, lidR: 0, lidLow: 0, browH: 0, browA: 0, mouth: 0, smile: 0.2, blush: 0 })

export function newPose(): Pose {
  return {
    hip: new Vector3(), yaw: 0, pitch: 0, roll: 0,
    bend: 0, twist: 0, side: 0,
    headYaw: 0, headPitch: 0, headRoll: 0,
    look: new Vector3(0, 1, 5), lookHead: 0, lookEyes: 0,
    handL: new Vector3(), handR: new Vector3(),
    poleL: new Vector3(0.7, -0.5, -0.6), poleR: new Vector3(-0.7, -0.5, -0.6),
    gripL: 0.25, gripR: 0.25,
    axisL: new Vector3(), axisR: new Vector3(),
    palmL: new Vector3(), palmR: new Vector3(), tipL: new Vector3(), tipR: new Vector3(),
    footL: new Vector3(), footR: new Vector3(),
    footYawL: 0, footYawR: 0, footPitchL: 0, footPitchR: 0,
    hangL: 0, hangR: 0, kneeOut: 0.12,
    face: newFace(), breath: 0, tail: 0, ears: 0, avoid: 1,
    palmAtL: new Vector3(), palmAtR: new Vector3(), holdL: 0, holdR: 0,
  }
}

const NUM: (keyof Pose)[] = ['pitch', 'roll', 'bend', 'twist', 'side', 'headYaw', 'headPitch', 'headRoll', 'lookHead', 'lookEyes', 'gripL', 'gripR', 'footPitchL', 'footPitchR', 'hangL', 'hangR', 'kneeOut', 'breath', 'tail', 'ears', 'avoid', 'holdL', 'holdR']
const ANG: (keyof Pose)[] = ['yaw', 'footYawL', 'footYawR']
const VEC: (keyof Pose)[] = ['hip', 'look', 'handL', 'handR', 'poleL', 'poleR', 'axisL', 'axisR', 'palmL', 'palmR', 'tipL', 'tipR', 'footL', 'footR', 'palmAtL', 'palmAtR']
const FACE: (keyof Face)[] = ['lidL', 'lidR', 'lidLow', 'browH', 'browA', 'mouth', 'smile', 'blush']

export function copyPose(a: Pose, out: Pose): Pose {
  const o = out as unknown as Record<string, unknown>
  const s = a as unknown as Record<string, unknown>
  for (const k of NUM) o[k] = s[k]
  for (const k of ANG) o[k] = s[k]
  for (const k of VEC) (o[k] as Vector3).copy(s[k] as Vector3)
  for (const k of FACE) out.face[k] = a.face[k]
  return out
}

/** Mélange deux poses : k = 0 donne a, k = 1 donne b. Le résultat va dans `out`. */
export function mixPose(a: Pose, b: Pose, k: number, out: Pose): Pose {
  if (k <= 0) return copyPose(a, out)
  if (k >= 1) return copyPose(b, out)
  const o = out as unknown as Record<string, unknown>
  const x = a as unknown as Record<string, unknown>
  const y = b as unknown as Record<string, unknown>
  for (const key of NUM) o[key] = lerp(x[key] as number, y[key] as number, k)
  for (const key of ANG) o[key] = lerpAngle(x[key] as number, y[key] as number, k)
  for (const key of VEC) (o[key] as Vector3).copy(x[key] as Vector3).lerp(y[key] as Vector3, k)
  for (const key of FACE) out.face[key] = lerp(a.face[key], b.face[key], k)
  return out
}

/** Les mesures d'un personnage. */
/** Une main : d'où partent les doigts, leurs deux phalanges, leurs angles ouverts et fermés, le pouce. */
export interface HandShape {
  xs: number[]
  y: number
  len: [number, number]
  r: number
  wide?: number
  thick?: number
  open?: [number, number]
  closed: [number, number]
  splay?: number
  thumb: { x: number; y: number; z: number; len: number }
}

export interface Shape {
  /** Hanche : écart par rapport au centre du bassin, et descente. */
  hipX: number
  hipDrop: number
  thigh: number
  shin: number
  /** Hauteur de la cheville au-dessus de la semelle. */
  ankle: number
  /** Du bassin au pivot de la taille, de la taille au cou. */
  waist: number
  neck: number
  shoulderX: number
  shoulderY: number
  upperArm: number
  foreArm: number
  /** Hauteur du bassin quand le personnage est debout, jambes presque tendues. */
  stand: number
  /** Les volumes du corps que les bras ne doivent pas traverser. */
  body?: Egg[]
  /** Rayon de la main, du bras, de la jambe ; distance du poignet au milieu de la main. */
  handR?: number
  armR?: number
  legR?: number
  handOff?: number
  /** Bras au repos : écart de la main par rapport à l'épaule, et sens du coude. */
  armOut?: number
  restPole?: [number, number, number]
  /** Distance de la paume à l'axe d'un manche tenu en main. */
  palm?: number
  /** Les doigts : où est leur milieu au-delà du poignet, et leur rayon (ils contournent le corps eux aussi). */
  fingers?: [number, number]
  /** La forme de la main, doigt par doigt : ils contournent le corps eux aussi, ouverts ou fermés. */
  hand?: HandShape
  /** Pincer une chose plate posée : fermeture des doigts, hauteur du milieu de la main au-dessus d'elle, avancée des bouts de doigts. */
  pinch?: [number, number, number]
  /** Tenir une chose ronde dans la paume : demi-épaisseur de la paume, et fermeture des doigts selon le rayon de la chose. */
  grasp?: { palm: number; wrap: [number, number][] }
  /** Jusqu'où le buste plie par rapport au bassin (un corps d'une seule pièce ne plie presque pas : c'est le bassin qui bascule). */
  bendMax?: number
  /** Jusqu'où la tête peut se baisser pour regarder (sinon elle entrerait dans le col). */
  headDown?: number
}

/** Un œuf du corps, accroché au bassin, au buste ou à la tête. */
export interface Egg {
  on: 'hips' | 'chest' | 'head'
  c: [number, number, number]
  r: [number, number, number]
}

/** Les morceaux à dessiner : chaque personnage y accroche ses formes. */
export interface Parts {
  root: Group
  hips: Group
  chest: Group
  head: Group
  upperArmL: Group
  upperArmR: Group
  foreArmL: Group
  foreArmR: Group
  handL: Group
  handR: Group
  thighL: Group
  thighR: Group
  shinL: Group
  shinR: Group
  footL: Group
  footR: Group
}

export function newParts(): Parts {
  const root = new Group()
  const make = () => {
    const g = new Group()
    root.add(g)
    return g
  }
  return {
    root,
    hips: make(), chest: make(), head: make(),
    upperArmL: make(), upperArmR: make(), foreArmL: make(), foreArmR: make(), handL: make(), handR: make(),
    thighL: make(), thighR: make(), shinL: make(), shinR: make(), footL: make(), footR: make(),
  }
}

const _q = new Quaternion()
const _q2 = new Quaternion()
const _v = new Vector3()
const _v2 = new Vector3()
const _v3 = new Vector3()
const _m = new Matrix4()
const _la = new Vector3()
const _lp = new Vector3()
const _ld = new Vector3()
const _lt = new Vector3()
const _lx = new Vector3()
const X = new Vector3(1, 0, 0)
const Y = new Vector3(0, 1, 0)
const Z = new Vector3(0, 0, 1)
const _e = new Vector3()
const _qi = new Quaternion()
const _t = new Vector3()
const _h = new Vector3()
const _h0 = new Vector3()
const _dl = new Vector3()
const _pole = new Vector3()
const _seg = new Vector3()
const _push = new Vector3()
const _f = new Vector3()
const _f0 = new Vector3()
const _lpole = new Vector3()
const _wt = new Vector3()
const _wa = new Vector3()
/** Jusqu'où plie un poignet. */
const WRIST = 1.15

/** Repères du bassin et du buste d'une pose (sans rien dessiner). */
export class Frames {
  hips = new Matrix4()
  chest = new Matrix4()
  hipsQ = new Quaternion()
  chestQ = new Quaternion()
  chestP = new Vector3()

  set(p: Pose, s: Shape): this {
    this.hipsQ.setFromAxisAngle(Y, p.yaw)
    this.hipsQ.multiply(_q.setFromAxisAngle(X, p.pitch)).multiply(_q.setFromAxisAngle(Z, p.roll))
    this.hips.compose(p.hip, this.hipsQ, _v.set(1, 1, 1))
    this.chestQ.copy(this.hipsQ)
    this.chestQ.multiply(_q.setFromAxisAngle(Y, p.twist)).multiply(_q.setFromAxisAngle(X, p.bend)).multiply(_q.setFromAxisAngle(Z, p.side))
    this.chestP.set(0, s.waist, 0).applyMatrix4(this.hips)
    this.chest.compose(this.chestP, this.chestQ, _v.set(1, 1, 1))
    return this
  }
  /** Un point donné dans le repère du buste, placé dans la pièce. */
  chestPoint(x: number, y: number, z: number, out = new Vector3()): Vector3 {
    return out.set(x, y, z).applyMatrix4(this.chest)
  }
  hipsPoint(x: number, y: number, z: number, out = new Vector3()): Vector3 {
    return out.set(x, y, z).applyMatrix4(this.hips)
  }
  chestDir(x: number, y: number, z: number, out = new Vector3()): Vector3 {
    return out.set(x, y, z).applyQuaternion(this.chestQ)
  }
  hipsDir(x: number, y: number, z: number, out = new Vector3()): Vector3 {
    return out.set(x, y, z).applyQuaternion(this.hipsQ)
  }
}

/** Ce que le squelette a dû corriger : sert à relire une animation. */
export interface Strain {
  /** De combien une main ou un pied était hors de portée (0 si tout va bien). */
  armL: number
  armR: number
  legL: number
  legR: number
}

export class Rig {
  frames = new Frames()
  strain: Strain = { armL: 0, armR: 0, legL: 0, legR: 0 }
  // Positions calculées, utiles pour accrocher un objet ou vérifier un contact.
  shoulderL = new Vector3()
  shoulderR = new Vector3()
  elbowL = new Vector3()
  elbowR = new Vector3()
  wristL = new Vector3()
  wristR = new Vector3()
  kneeL = new Vector3()
  kneeR = new Vector3()
  ankleL = new Vector3()
  ankleR = new Vector3()
  headQ = new Quaternion()
  headP = new Vector3()
  /** Direction du regard dans le repère de la tête (pour les pupilles). */
  gaze = new Vector3(0, 0, 1)
  hipL = new Vector3()
  hipR = new Vector3()
  /** De combien chaque main a été écartée du corps (pour relire : une main qui tient un objet ne doit pas l'être). */
  pushed = { L: 0, R: 0 }
  /** Vers où pointe chaque main, une fois le poignet plié. */
  readonly handDir = { L: new Vector3(0, -1, 0), R: new Vector3(0, -1, 0) }
  private hipP = new Vector3()

  constructor(readonly shape: Shape, readonly parts: Parts, private readonly eyeHeight = 0.16) {}

  apply(p: Pose): void {
    const s = this.shape
    const f = this.frames.set(p, s)
    const P = this.parts
    P.hips.position.copy(p.hip)
    P.hips.quaternion.copy(f.hipsQ)
    P.chest.position.copy(f.chestP)
    P.chest.quaternion.copy(f.chestQ)

    // La tête : d'abord sa pose, puis elle se tourne vers ce qu'elle regarde.
    this.headP.set(0, s.neck, 0).applyMatrix4(f.chest)
    this.headQ.copy(f.chestQ)
    let yaw = p.headYaw
    let pitch = p.headPitch
    const eye = _v.set(0, this.eyeHeight, 0).applyQuaternion(f.chestQ).add(this.headP)
    const toLook = _v2.copy(p.look).sub(eye)
    const local = _v3.copy(toLook).applyQuaternion(_q.copy(f.chestQ).invert())
    const wantYaw = Math.atan2(local.x, local.z)
    const wantPitch = -Math.atan2(local.y, Math.hypot(local.x, local.z))
    if (p.lookHead > 0) {
      yaw = lerp(yaw, clamp(wantYaw, -1.2, 1.2), p.lookHead)
      pitch = lerp(pitch, clamp(wantPitch, -0.7, s.headDown ?? 0.8), p.lookHead)
    }
    this.headQ.multiply(_q.setFromAxisAngle(Y, yaw)).multiply(_q.setFromAxisAngle(X, pitch)).multiply(_q.setFromAxisAngle(Z, p.headRoll))
    P.head.position.copy(this.headP)
    P.head.quaternion.copy(this.headQ)
    // Les yeux font le reste du chemin.
    this.gaze.set(0, 0, 1)
    if (p.lookEyes > 0) {
      const g = _v3.copy(toLook).applyQuaternion(_q.copy(this.headQ).invert()).normalize()
      g.x = clamp(g.x, -0.55, 0.55)
      g.y = clamp(g.y, -0.4, 0.4)
      this.gaze.lerp(g, p.lookEyes).normalize()
    }

    // Les jambes d'abord : la cheville est au-dessus de la semelle.
    this.hipP.copy(p.hip)
    f.hipsPoint(s.hipX, -s.hipDrop, 0, this.hipL)
    this.foot(P.footL, p.footL, p.footYawL, p.footPitchL, this.ankleL)
    this.strain.legL = this.limb(this.hipL, this.ankleL, s.thigh, s.shin, f.hipsDir(p.kneeOut, 0.15, 1, _v), this.kneeL, this.ankleL, P.thighL, P.shinL)
    this.hang(P.footL, this.kneeL, this.ankleL, p.hangL, f, p.footYawL, p.footPitchL)
    f.hipsPoint(-s.hipX, -s.hipDrop, 0, this.hipR)
    this.foot(P.footR, p.footR, p.footYawR, p.footPitchR, this.ankleR)
    this.strain.legR = this.limb(this.hipR, this.ankleR, s.thigh, s.shin, f.hipsDir(-p.kneeOut, 0.15, 1, _v), this.kneeR, this.ankleR, P.thighR, P.shinR)
    this.hang(P.footR, this.kneeR, this.ankleR, p.hangR, f, p.footYawR, p.footPitchR)

    // Puis les bras, qui contournent le corps et les jambes.
    f.chestPoint(s.shoulderX, s.shoulderY, 0, this.shoulderL)
    f.chestPoint(-s.shoulderX, s.shoulderY, 0, this.shoulderR)
    // Une main qui tient un objet reste sur lui : c'est à la scène de tenir l'objet hors du corps.
    this.strain.armL = this.arm(this.shoulderL, p.handL, f.chestDir(p.poleL.x, p.poleL.y, p.poleL.z, _v2), this.elbowL, this.wristL, P.upperArmL, P.foreArmL, p.avoid, 1 - clamp(p.axisL.length()), 'L', p.palmAtL, p.holdL, p.tipL, P.handL, p.axisL, p.palmL, p.gripL)
    this.strain.armR = this.arm(this.shoulderR, p.handR, f.chestDir(p.poleR.x, p.poleR.y, p.poleR.z, _v2), this.elbowR, this.wristR, P.upperArmR, P.foreArmR, p.avoid, 1 - clamp(p.axisR.length()), 'R', p.palmAtR, p.holdR, p.tipR, P.handR, p.axisR, p.palmR, p.gripR)
    this.hand(P.handL, this.handDir.L, this.wristL, p.axisL, p.palmL, f, 1)
    this.hand(P.handR, this.handDir.R, this.wristR, p.axisR, p.palmR, f, -1)
  }

  /** Sort un point des volumes du corps, à `margin` de leur surface. */
  private push(pt: Vector3, margin: number): void {
    const s = this.shape
    const f = this.frames
    if (!s.body) return
    for (let pass = 0; pass < 2; pass++) {
      for (const e of s.body) {
        const q = e.on === 'hips' ? f.hipsQ : e.on === 'chest' ? f.chestQ : this.headQ
        const o = e.on === 'hips' ? this.hipP : e.on === 'chest' ? f.chestP : this.headP
        _e.copy(pt).sub(o).applyQuaternion(_qi.copy(q).invert())
        _e.x -= e.c[0]
        _e.y -= e.c[1]
        _e.z -= e.c[2]
        const sx = e.r[0] + margin
        const sy = e.r[1] + margin
        const sz = e.r[2] + margin
        const k = Math.hypot(_e.x / sx, _e.y / sy, _e.z / sz)
        if (k >= 1) continue
        if (k < 1e-4) _e.set(0, 0, sz)
        else _e.multiplyScalar(1 / k)
        _e.x += e.c[0]
        _e.y += e.c[1]
        _e.z += e.c[2]
        pt.copy(_e).applyQuaternion(q).add(o)
      }
      if (s.legR) {
        const R = s.legR + margin
        for (const [a, b] of [[this.hipL, this.kneeL], [this.kneeL, this.ankleL], [this.hipR, this.kneeR], [this.kneeR, this.ankleR]] as const) {
          _seg.copy(b).sub(a)
          const u = clamp(_e.copy(pt).sub(a).dot(_seg) / Math.max(1e-9, _seg.lengthSq()))
          _e.copy(a).addScaledVector(_seg, u)
          const d = pt.distanceTo(_e)
          if (d < R && d > 1e-5) pt.sub(_e).multiplyScalar(R / d).add(_e)
        }
      }
    }
  }

  /** Un bras : la main puis le coude s'écartent du corps s'ils allaient y entrer. */
  private arm(shoulder: Vector3, target: Vector3, pole: Vector3, joint: Vector3, end: Vector3, upper: Group, lower: Group, avoid: number, free: number, side: 'L' | 'R', palmAt?: Vector3, hold = 0, tip?: Vector3, g?: Group, axis?: Vector3, palm?: Vector3, grip = 0): number {
    const s = this.shape
    const dir = this.handDir[side]
    // La main prolonge l'avant-bras, sauf si l'on demande où pointent les doigts : le poignet plie alors.
    const wrist = (): Vector3 => {
      dir.copy(end).sub(joint).normalize()
      const w = tip ? clamp(tip.length()) : 0
      if (w < 1e-4) return dir
      _wt.copy(tip!).normalize()
      const a = Math.min(dir.angleTo(_wt), WRIST) * w
      _wa.crossVectors(dir, _wt)
      if (a < 1e-5 || _wa.lengthSq() < 1e-10) return dir
      return dir.applyAxisAngle(_wa.normalize(), a)
    }
    _pole.copy(pole)
    _t.copy(target)
    _push.set(0, 0, 0)
    // Résout le bras. Avec une prise, c'est le milieu de la main qui doit y être : le poignet
    // recule le long de l'avant-bras, et l'avant-bras dépend du poignet (quatre tours suffisent).
    const solve = (): number => {
      let st = this.limb(shoulder, _t, s.upperArm, s.foreArm, _lpole.copy(_pole), joint, end, upper, lower)
      if (palmAt && hold > 0) {
        for (let i = 0; i < 4; i++) {
          _h0.copy(palmAt).addScaledVector(wrist(), -(s.handOff ?? 0.05))
          _t.copy(target).lerp(_h0, clamp(hold)).add(_push)
          st = this.limb(shoulder, _t, s.upperArm, s.foreArm, _lpole.copy(_pole), joint, end, upper, lower)
        }
      }
      wrist()
      return st
    }
    let strain = solve()
    this.pushed[side] = 0
    if (avoid <= 0 || !s.body) return strain
    const handR = s.handR ?? 0.05
    const armR = s.armR ?? 0.05
    // La main : son milieu est un peu au-delà du poignet, dans le prolongement de l'avant-bras.
    // Plusieurs passes : une fois la main écartée, l'avant-bras a tourné et les doigts avec lui.
    const ecarter = (n: number) => {
    for (let pass = 0; pass < n && free > 0; pass++) {
      _h.copy(dir).multiplyScalar(s.handOff ?? 0.05).add(end)
      _h0.copy(_h)
      this.push(_h, handR)
      _dl.copy(_h).sub(_h0)
      if (s.hand && g && axis && palm) {
        // Chaque doigt, et le pouce, là où la main est vraiment tournée et fermée comme elle l'est :
        // celui qui entre le plus dans le corps écarte la main.
        const sg = side === 'L' ? 1 : -1
        const st = s.hand
        this.hand(g, dir, end, axis, palm, this.frames, sg)
        const sonde = (x: number, y: number, z: number, r: number) => {
          _f.set(x, y, z).applyQuaternion(g.quaternion).add(end)
          _f0.copy(_f)
          this.push(_f, r)
          if (_f.sub(_f0).lengthSq() > _dl.lengthSq()) _dl.copy(_f)
        }
        const c = clamp(grip)
        const open = st.open ?? [0.1, 0.08]
        const a = lerp(open[0], st.closed[0], c)
        const b = a + lerp(open[1], st.closed[1], c)
        const r = st.r * (st.wide ?? 1)
        st.xs.forEach((x, i) => {
          const phi = -(st.splay ?? 0) * (i - (st.xs.length - 1) / 2)
          const ux = -Math.sin(phi)
          const uy = Math.cos(phi)
          const l1 = st.len[0]
          sonde(x + ux * Math.cos(a) * l1 * 0.5, st.y + uy * Math.cos(a) * l1 * 0.5, Math.sin(a) * l1 * 0.5, r)
          const l2 = st.len[1] * 0.6
          sonde(x + ux * (Math.cos(a) * l1 + Math.cos(b) * l2), st.y + uy * (Math.cos(a) * l1 + Math.cos(b) * l2), Math.sin(a) * l1 + Math.sin(b) * l2, r)
        })
        const tx = lerp(0.15, 1.5, c)
        const tz = lerp(0.75, 0, c)
        const h = st.thumb.len * 0.6
        sonde(sg * (st.thumb.x + Math.sin(tz) * h), st.thumb.y + Math.cos(tz) * Math.cos(tx) * h, st.thumb.z + Math.cos(tz) * Math.sin(tx) * h, st.r)
      } else if (s.fingers) {
        // Les doigts dépassent de la main : s'ils entrent davantage dans le corps, ce sont eux qui écartent.
        _f.copy(dir).multiplyScalar(s.fingers[0]).add(end)
        _f0.copy(_f)
        this.push(_f, s.fingers[1])
        if (_f.sub(_f0).lengthSq() > _dl.lengthSq()) _dl.copy(_f)
      }
      if (_dl.lengthSq() <= 1e-10) break
      _push.addScaledVector(_dl, avoid * free)
      this.pushed[side] = _push.length()
      _t.addScaledVector(_dl, avoid * free)
      strain = solve()
    }
    }
    ecarter(3)
    // Le coude, et le milieu de l'avant-bras (qui déplace le coude deux fois plus).
    _h.copy(joint)
    this.push(_h, armR)
    _dl.copy(_h).sub(joint)
    _h.copy(joint).add(end).multiplyScalar(0.5)
    _h0.copy(_h)
    this.push(_h, armR)
    _dl.addScaledVector(_h.sub(_h0), 2)
    // Et le milieu du bras, qui longe le ventre quand la main part devant.
    _h.copy(joint).add(shoulder).multiplyScalar(0.5)
    _h0.copy(_h)
    this.push(_h, armR)
    _dl.addScaledVector(_h.sub(_h0), 2)
    if (_dl.lengthSq() > 1e-10) {
      _pole.copy(joint).addScaledVector(_dl, avoid).sub(shoulder)
      strain = solve()
      // Le coude a bougé, la main a tourné avec lui : on la regarde une dernière fois.
      ecarter(2)
    }
    return strain
  }

  /** Un membre en deux segments : trouve le coude ou le genou. Rend le dépassement de portée. */
  private limb(a0: Vector3, target: Vector3, l1: number, l2: number, pole0: Vector3, joint: Vector3, end: Vector3, upper: Group, lower: Group): number {
    const a = _la.copy(a0)
    const pole = _lp.copy(pole0)
    const along = _ld.copy(target).sub(a)
    const want = along.length()
    const max = (l1 + l2) * 0.999
    const d = clamp(want, Math.abs(l1 - l2) + 1e-4, max)
    if (want < 1e-6) along.set(0, -1, 0)
    else along.divideScalar(want)
    const cos = clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1)
    const sin = Math.sqrt(1 - cos * cos)
    const perp = pole.addScaledVector(along, -pole.dot(along))
    if (perp.lengthSq() < 1e-8) perp.set(0, 0, 1).addScaledVector(along, -along.z)
    perp.normalize()
    joint.copy(a).addScaledVector(along, l1 * cos).addScaledVector(perp, l1 * sin)
    const tip = _lt.copy(a).addScaledVector(along, d)
    upper.position.copy(a)
    aim(_lx.copy(joint).sub(a), perp, upper.quaternion)
    lower.position.copy(joint)
    aim(_lx.copy(tip).sub(joint), perp, lower.quaternion)
    end.copy(tip)
    return Math.max(0, want - max)
  }

  private hand(g: Group, dir: Vector3, wrist: Vector3, axis: Vector3, palm: Vector3, f: Frames, side: number): void {
    const fore = _v.copy(dir)
    g.position.copy(wrist)
    if (axis.lengthSq() > 1e-6) {
      // La main tient un manche : ses doigts s'enroulent autour de l'axe donné.
      const ax = _v2.copy(axis).normalize()
      const y = _v3.copy(fore).addScaledVector(ax, -fore.dot(ax))
      if (y.lengthSq() < 1e-6) y.copy(f.chestDir(0, -1, 0, _v3))
      y.normalize()
      const z = _v.crossVectors(ax, y)
      _m.makeBasis(ax, y, z)
      _q.setFromRotationMatrix(_m)
      const k = clamp(axis.length())
      aim(fore.copy(dir), f.chestDir(side * 0.2, 0, 1, _v2), _q2)
      g.quaternion.copy(_q2).slerp(_q, k)
    } else if (palm.lengthSq() > 1e-6) {
      // Une paume à moitié demandée (longueur entre 0 et 1) glisse depuis la main libre.
      aim(fore, f.chestDir(-side * 0.9, 0, 0.45, _v2), _q2)
      aim(fore, palm, _q)
      g.quaternion.copy(_q2).slerp(_q, clamp(palm.length()))
    } else {
      // Main libre : la paume regarde vers le corps.
      aim(fore, f.chestDir(-side * 0.9, 0, 0.45, _v2), g.quaternion)
    }
  }

  private foot(g: Group, sole: Vector3, yaw: number, pitch: number, ankle: Vector3): void {
    ankle.copy(sole)
    ankle.y += this.shape.ankle
    _q.setFromAxisAngle(Y, yaw).multiply(_q2.setFromAxisAngle(X, pitch))
    g.quaternion.copy(_q)
  }

  private hang(g: Group, knee: Vector3, ankle: Vector3, hang: number, f: Frames, _yaw: number, _pitch: number): void {
    g.position.copy(ankle)
    if (hang <= 0) return
    // Le pied pend : il prolonge la jambe, les orteils vers l'avant du bassin.
    const up = _v.copy(knee).sub(ankle).normalize()
    const toes = f.hipsDir(0, 0.25, 1, _v2)
    aim(up, toes, _q)
    g.quaternion.slerp(_q, clamp(hang))
  }

  /** Place un objet dans la main : `offset` est donné dans le repère de la main. */
  inHand(side: 'L' | 'R', obj: Object3D, offset: Vector3, rot?: Quaternion): void {
    const h = side === 'L' ? this.parts.handL : this.parts.handR
    obj.position.copy(offset).applyQuaternion(h.quaternion).add(h.position)
    obj.quaternion.copy(h.quaternion)
    if (rot) obj.quaternion.multiply(rot)
  }
}
