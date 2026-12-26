// Les briques des gestes : se pencher jusqu'à atteindre, tenir un objet, mener une main.
//
// Tout est déduit de ce que déclarent le corps et l'objet. Aucune de ces fonctions ne connaît
// un meuble, un personnage ou une scène en particulier.
import { Quaternion, Vector3 } from 'three'
import { clamp, smooth } from '../../../personnages-libres/src/mathx'
import { restArms, standing } from '../../../personnages-libres/src/poses'
import { Frames, newParts, Rig, type Pose } from '../../../personnages-libres/src/rig'
import type { Corps, Cote } from './corps'
import { dansBoite, Refus, type Boite, type ObjetDef } from './monde'

export interface Place {
  x: number
  z: number
  yaw: number
}

export interface Pose3 {
  pos: Vector3
  quat: Quaternion
}

export type Role = 'donneur' | 'receveur'

export interface PriseDef {
  cote: Cote
  /** Où se place le milieu de la main, dans le repère de l'objet tel qu'on le tient. */
  local: Vector3
  /** Vers où regarde la paume, dans le même repère. */
  paume: Vector3
  /** Vers où pointent les doigts, dans le même repère : le poignet plie pour s'y conformer. */
  doigts: Vector3
  /** De combien les doigts se ferment sur l'objet (0 : main à plat, 1 : poing). */
  ferme: number
}

const F = new Frames()
const Y = new Vector3(0, 1, 0)
const _v = new Vector3()
const _w = new Vector3()
const _q = new Quaternion()
const _x = new Vector3()
/** Jusqu'où plie un poignet (la même limite que dans le squelette). */
const POIGNET = 1.15

export const cote = (c: Cote) => (c === 'L' ? 1 : -1)
export const rayonMain = (c: Corps) => c.shape.handR ?? 0.05
export const epauleY = (c: Corps) => c.shape.stand + c.shape.waist + c.shape.shoulderY

/** La taille de l'objet vu par celui qui le tient : tourné de `tour` quarts de tour. */
export function tailleVue(o: ObjetDef, tour: number): [number, number, number] {
  const [w, h, d] = o.taille
  return tour % 2 === 0 ? [w, h, d] : [d, h, w]
}

/**
 * Où vont les mains sur un objet, selon sa prise déclarée et le rôle de celui qui le tient.
 * Repère : x vers la gauche du porteur, y vers le haut, z devant lui (sauf la pince, où l'axe
 * long de l'objet part du donneur vers le receveur).
 */
export function prisesDe(o: ObjetDef, role: Role, c: Corps, tour: number, main: Cote = c.main): PriseDef[] {
  const [w, h] = tailleVue(o, tour)
  const hr = rayonMain(c)
  // La paume se pose sur l'objet : le milieu de la main en est à une demi-épaisseur de paume.
  const g = c.shape.grasp
  const k = g ? g.palm + 0.004 : hr * 0.75
  // Les doigts se ferment jusqu'à toucher une chose ronde de ce rayon, pas plus.
  const serre = (r: number, defaut: number): number => {
    if (!g) return defaut
    let f = g.wrap[0][1]
    for (const [rr, gg] of g.wrap) if (rr <= r + 1e-6) f = gg
    return f
  }
  if (o.prise === 'pince') {
    // La main reste au-delà du bout, à plat au-dessus : seuls les bouts des doigts viennent se
    // poser sur les derniers centimètres. La hauteur et l'avancée viennent de la forme de la main.
    const [grip, hautMain, avance] = c.shape.pinch ?? [0.3, 0.85 * hr, 1.2 * hr]
    const s = role === 'donneur' ? -1 : 1
    const bout = s * (w / 2 + avance - Math.min(0.03, w / 4))
    return [{ cote: main, local: new Vector3(bout, h / 2 + hautMain, 0), paume: new Vector3(0, -1, 0), doigts: new Vector3(-s, 0, 0), ferme: grip }]
  }
  const haut = new Vector3(0, 1, 0)
  const avant = new Vector3(0, 0, 1)
  if (o.prise === 'paume') {
    if (role === 'receveur') return [{ cote: main, local: new Vector3(0, -(h / 2 + k), 0), paume: haut, doigts: avant, ferme: Math.min(0.5, serre(Math.min(w, h) / 2, 0.5)) }]
    const n = new Vector3(cote(main) * 0.5, 0.85, 0).normalize()
    // Jusqu'à la surface de l'objet dans cette direction : son rayon s'il est rond, son coin sinon.
    const bord = o.forme === 'ronde' ? Math.min(w, h) / 2 : Math.abs(n.x) * (w / 2) + Math.abs(n.y) * (h / 2)
    return [{ cote: main, local: n.clone().multiplyScalar(bord + k), paume: n.clone().negate(), doigts: avant, ferme: serre(Math.min(w, h) / 2, 0.82) }]
  }
  if (role === 'receveur') {
    return [
      { cote: 'L', local: new Vector3(w / 4, -(h / 2 + k), 0), paume: haut, doigts: avant, ferme: 0.2 },
      { cote: 'R', local: new Vector3(-w / 4, -(h / 2 + k), 0), paume: haut, doigts: avant, ferme: 0.2 },
    ]
  }
  return [
    { cote: 'L', local: new Vector3(w / 2 + k, 0, 0), paume: new Vector3(-1, 0, 0), doigts: avant, ferme: 0.25 },
    { cote: 'R', local: new Vector3(-(w / 2 + k), 0, 0), paume: new Vector3(1, 0, 0), doigts: avant, ferme: 0.25 },
  ]
}

/** L'orientation de l'objet tel qu'on le tient, par rapport au buste du porteur. */
function quartPrise(o: ObjetDef, role: Role, out: Quaternion): Quaternion {
  if (o.prise !== 'pince') return out.identity()
  return out.setFromAxisAngle(Y, role === 'donneur' ? -Math.PI / 2 : Math.PI / 2)
}

/** Où la main qui porte se tient, dans le repère du buste. */
function mainPortee(c: Corps, s: number, out: Vector3): Vector3 {
  const y = c.shape.shoulderY - 0.3 * c.portee
  const h = epauleY(c) - 0.3 * c.portee
  const hr = rayonMain(c)
  const devant = Math.max(c.profil(h - hr), c.profil(h), c.profil(h + hr))
  return out.set(s * c.shape.shoulderX * 0.85, y, devant + hr + 0.04)
}

/**
 * Où est l'objet quand on le porte : devant le ventre, à une distance qui dépend de sa taille.
 * `out` reçoit sa place dans la pièce ; `tour` dit comment il était tourné quand on l'a pris.
 */
export function ancre(c: Corps, o: ObjetDef, role: Role, tour: number, p: Pose, out: Pose3, pr: PriseDef[] = prisesDe(o, role, c, tour)): Pose3 {
  F.set(p, c.shape)
  const [, h, d] = tailleVue(o, tour)
  const q = quartPrise(o, role, _q).premultiply(F.chestQ)
  if (pr.length === 1) {
    mainPortee(c, cote(pr[0].cote), _v).applyMatrix4(F.chest)
    out.pos.copy(_v).sub(_w.copy(pr[0].local).applyQuaternion(q))
  } else {
    const y = role === 'donneur' ? c.shape.shoulderY - 0.42 * c.portee : c.shape.shoulderY - 0.5 * c.portee + h / 2
    F.chestPoint(0, y, c.ventre + d / 2 + 0.04, out.pos)
  }
  out.quat.copy(q).multiply(_q.setFromAxisAngle(Y, (-tour * Math.PI) / 2))
  return out
}

/** La place d'une prise dans la pièce, pour un objet posé ou tenu en `at`. */
export function priseMonde(at: Pose3, local: Vector3, tour: number, out: Vector3): Vector3 {
  return out.copy(local).applyAxisAngle(Y, (tour * Math.PI) / 2).applyQuaternion(at.quat).add(at.pos)
}
/** Une direction du repère de la prise, dans la pièce. */
export function sensMonde(at: Pose3, local: Vector3, tour: number, out: Vector3): Vector3 {
  return out.copy(local).applyAxisAngle(Y, (tour * Math.PI) / 2).applyQuaternion(at.quat)
}

/** Dans quel sens prendre l'objet pour le tourner le moins possible en le portant. */
export function choisirTour(c: Corps, o: ObjetDef, role: Role, repos: Pose3, debout: Pose): number {
  // Tous les sens se valent : on pince le bord qui se présente, sans tordre le poignet.
  const tours = [0, 1, 2, 3]
  let best = tours[0]
  let bestA = Infinity
  const a: Pose3 = { pos: new Vector3(), quat: new Quaternion() }
  for (const k of tours) {
    ancre(c, o, role, k, debout, a)
    const ang = a.quat.angleTo(repos.quat)
    if (ang < bestA - 1e-6) {
      bestA = ang
      best = k
    }
  }
  return best
}

// ─── Se pencher ──────────────────────────────────────────────────────────────

export function debout(c: Corps, pl: Place, out: Pose): Pose {
  return standing(c.shape, pl.x, pl.z, pl.yaw, out)
}

/**
 * Se pencher depuis la station debout. `e` est l'effort, de 0 à 1 : le buste s'incline, puis
 * les genoux plient. `bassin` est la part de l'inclinaison prise par le bassin (grande pour
 * ramasser au sol, petite pour se pencher au-dessus d'une table).
 */
export function pencher(c: Corps, pl: Place, e: number, bassin: number, out: Pose): Pose {
  debout(c, pl, out)
  if (e <= 0) return out
  const s = c.shape
  // Au sol, on s'accroupit d'abord et l'on se penche ensuite, sans jamais se plier en deux : la
  // tête reste au-dessus des épaules. Contre une table, on reste droit sur ses jambes.
  const auSol = bassin > 0.25
  const angle = (auSol ? 0.95 : 1.45) * e
  const k = auSol ? smooth(clamp(e / 0.6)) : 0
  // Au sol, on s'accroupit tout à fait : le ventre presque par terre, les genoux écartés.
  const plie = (s.stand - c.dessous - 0.04) * k
  // Un corps d'une seule pièce ne plie presque pas à la taille : c'est son bassin qui bascule.
  const plieTaille = Math.min(angle * (1 - bassin), s.bendMax ?? Infinity)
  out.pitch = angle - plieTaille
  out.bend = 0.04 + plieTaille
  out.hip.y -= plie
  // Le bassin recule pour garder l'équilibre.
  const recul = auSol ? 0.1 * Math.sin(Math.min(angle, 1.57)) + 0.02 * e : 0.02 * e
  out.hip.x -= Math.sin(pl.yaw) * recul
  out.hip.z -= Math.cos(pl.yaw) * recul
  // Un corps rond s'accroupit les genoux écartés : ils passent de part et d'autre du ventre.
  out.kneeOut = 0.12 + 1.6 * k
  restArms(out, s)
  return out
}

/** Accroupi et penché de `e`, de combien l'épaule s'avance devant les pieds : c'est là que la main descend d'aplomb. */
export function aplomb(c: Corps, e: number, bassin: number, scratch: Pose): number {
  pencher(c, { x: 0, z: 0, yaw: 0 }, e, bassin, scratch)
  F.set(scratch, c.shape)
  return F.chestPoint(0, c.shape.shoulderY, 0, _v).z
}

const _p = {} as { pose?: Pose }
/**
 * Le plus petit effort qui met toutes les cibles à portée de main. Refuse si aucune façon de
 * se pencher n'y arrive : la scène est alors signalée, au lieu d'un bras qui s'étire.
 */
export function effort(c: Corps, pl: Place, cibles: { cote: Cote; point: Vector3; doigts?: Vector3 }[], bassin: number, scratch: Pose, quoi = 'la cible', boites: Boite[] = []): number {
  const s = c.shape
  const max = 0.93 * c.portee
  const off = s.handOff ?? 0.05
  let pire = 0
  const buste = (s.body ?? []).filter((e) => e.on === 'chest')
  for (let e = 0; e <= 1.0001; e += 0.04) {
    pencher(c, pl, e, bassin, scratch)
    F.set(scratch, s)
    // On ne se penche pas jusqu'à coucher le buste dans un meuble.
    if (e > 0 && buste.some((g) => boites.some((b) => dansBoite(b, F.chestPoint(g.c[0], g.c[1], g.c[2], _v), Math.min(...g.r)) > 0.004))) break
    pire = 0
    for (const k of cibles) {
      F.chestPoint(cote(k.cote) * s.shoulderX, s.shoulderY, 0, _v)
      // C'est le poignet que le bras doit amener : il est en retrait du milieu de la main, dans
      // le sens des doigts (le poignet plie vers eux, jusqu'à sa limite).
      _w.copy(k.point).sub(_v).normalize()
      if (k.doigts) {
        const a = Math.min(_w.angleTo(k.doigts), POIGNET)
        _q.setFromAxisAngle(_x.crossVectors(_w, k.doigts).normalize(), a)
        if (_x.lengthSq() > 1e-8) _w.applyQuaternion(_q)
      }
      _w.multiplyScalar(-off).add(k.point)
      pire = Math.max(pire, _v.distanceTo(_w) - max)
    }
    if (pire <= 0) return e
  }
  _p.pose = scratch
  throw new Refus(`${c.id} ne peut pas atteindre ${quoi} d'ici : il manque ${(pire * 100).toFixed(0)} cm.`)
}

export function aPortee(c: Corps, pl: Place, cibles: { cote: Cote; point: Vector3; doigts?: Vector3 }[], bassin: number, scratch: Pose, boites: Boite[] = []): number | null {
  try {
    return effort(c, pl, cibles, bassin, scratch, 'la cible', boites)
  } catch (err) {
    if (err instanceof Refus) return null
    throw err
  }
}

// ─── Mener une main ──────────────────────────────────────────────────────────

/** Le milieu de la main quand le bras pend (d'après une pose où les bras sont au repos). */
export function mainAuRepos(c: Corps, p: Pose, k: Cote, out: Vector3): Vector3 {
  F.set(p, c.shape)
  const w = k === 'L' ? p.handL : p.handR
  F.chestPoint(cote(k) * c.shape.shoulderX, c.shape.shoulderY, 0, _v)
  return out.copy(w).sub(_v).normalize().multiplyScalar(c.shape.handOff ?? 0.05).add(w)
}

/** Un point de la courbe qui part de a, passe par `via` à mi-chemin et arrive en b. */
export function courbe(a: Vector3, via: Vector3, b: Vector3, u: number, out: Vector3): Vector3 {
  const k = clamp(u)
  // Le point de contrôle qui fait passer la courbe par `via` au milieu.
  _w.copy(via).multiplyScalar(2).addScaledVector(a, -0.5).addScaledVector(b, -0.5)
  const i = 1 - k
  return out.set(0, 0, 0).addScaledVector(a, i * i).addScaledVector(_w, 2 * i * k).addScaledVector(b, k * k)
}

/** Le corps de celui qui bouge la main, vu comme un obstacle : son axe, et de combien un point y entre. */
export interface Soi {
  x: number
  z: number
  dans(pt: Vector3): number
}

const squelettes = new WeakMap<Corps, Rig>()
/** Le squelette nu d'un personnage : il sert à savoir où sont ses genoux dans une pose. */
function squelette(c: Corps): Rig {
  let r = squelettes.get(c)
  if (!r) squelettes.set(c, (r = new Rig(c.shape, newParts())))
  return r
}

/** Le corps dans une pose donnée, grossi de `r` : les volumes du bassin et du buste, et les jambes. */
export function autourDe(c: Corps, p: Pose, r: number): Soi {
  const jambes: [Vector3, Vector3][] = []
  if (c.shape.legR) {
    const g = squelette(c)
    g.apply(p)
    jambes.push([g.hipL.clone(), g.kneeL.clone()], [g.kneeL.clone(), g.ankleL.clone()], [g.hipR.clone(), g.kneeR.clone()], [g.kneeR.clone(), g.ankleR.clone()])
  }
  const R = (c.shape.legR ?? 0) + r
  const seg = new Vector3()
  F.set(p, c.shape)
  const oeufs = (c.shape.body ?? []).filter((e) => e.on !== 'head').map((e) => {
    const q = (e.on === 'hips' ? F.hipsQ : F.chestQ).clone()
    const o = (e.on === 'hips' ? F.hipsPoint(e.c[0], e.c[1], e.c[2]) : F.chestPoint(e.c[0], e.c[1], e.c[2])).clone()
    return { o, qi: q.invert(), r: e.r }
  })
  const l = new Vector3()
  return {
    x: p.hip.x,
    z: p.hip.z,
    dans(pt) {
      let m = 0
      for (const e of oeufs) {
        l.copy(pt).sub(e.o).applyQuaternion(e.qi)
        const k = Math.hypot(l.x / (e.r[0] + r), l.y / (e.r[1] + r), l.z / (e.r[2] + r))
        if (k < 1) m = Math.max(m, (1 - k) * (Math.min(...e.r) + r))
      }
      for (const [a, b] of jambes) {
        seg.copy(b).sub(a)
        const u = clamp(l.copy(pt).sub(a).dot(seg) / Math.max(1e-9, seg.lengthSq()))
        m = Math.max(m, R - l.copy(a).addScaledVector(seg, u).distanceTo(pt))
      }
      return m
    },
  }
}

/**
 * Par où passer pour aller de a à b sans traverser un meuble : on part du milieu, un peu
 * relevé, et on le relève tant que la main (une boule de rayon r) touche quelque chose.
 */
export function passage(a: Vector3, b: Vector3, r: number, boites: Boite[], leve = 0.05, soi?: Soi | ((u: number) => Soi)): Vector3 {
  const via = new Vector3().copy(a).add(b).multiplyScalar(0.5)
  via.y = Math.max(via.y, Math.min(a.y, b.y) + leve) + leve * 0.5
  const pt = new Vector3()
  const corps: Soi[] = []
  if (soi) {
    // La main fait le tour de son propre corps au lieu de passer au travers : on écarte le
    // milieu du trajet de l'axe du corps tant que le trajet s'en approche trop.
    for (let essai = 0; essai < 10; essai++) {
      let manque = 0
      for (let i = 2; i <= 10; i++) {
        courbe(a, via, b, i / 12, pt)
        manque = Math.max(manque, (typeof soi === 'function' ? (corps[i] ??= soi(i / 12)) : soi).dans(pt))
      }
      if (manque <= 0) break
      const axe = typeof soi === 'function' ? (corps[6] ??= soi(0.5)) : soi
      const d = Math.hypot(via.x - axe.x, via.z - axe.z) || 1e-6
      via.x += ((via.x - axe.x) / d) * (manque * 1.5 + 0.01)
      via.z += ((via.z - axe.z) / d) * (manque * 1.5 + 0.01)
    }
  }
  // Ce que le départ ou l'arrivée touchent déjà ne se contourne pas en montant : on ne le
  // regarde que loin de ce bout-là.
  const auDepart = boites.map((bo) => dansBoite(bo, a, r + 0.012) > 0)
  const aLArrivee = boites.map((bo) => dansBoite(bo, b, r + 0.012) > 0)
  const plafond = Math.max(a.y, b.y) + 0.22
  for (let essai = 0; essai < 14 && via.y < plafond; essai++) {
    let touche = false
    for (let i = 1; i < 12 && !touche; i++) {
      courbe(a, via, b, i / 12, pt)
      for (let n = 0; n < boites.length; n++) {
        if ((auDepart[n] && i <= 4) || (aLArrivee[n] && i >= 8)) continue
        if (dansBoite(boites[n], pt, r + 0.012) > 0) {
          touche = true
          break
        }
      }
    }
    if (!touche) return via
    via.y += 0.035
  }
  return via
}

/** Pose une main sur une prise : son milieu y va, les doigts se ferment de `ferme`. */
export function mainSur(p: Pose, k: Cote, point: Vector3, poids: number, ferme: number, paume?: Vector3, tourne = poids, doigts?: Vector3): void {
  if (k === 'L') {
    p.palmAtL.copy(point)
    p.holdL = poids
    p.gripL = ferme
    if (paume) p.palmL.copy(paume).normalize().multiplyScalar(tourne)
    if (doigts) p.tipL.copy(doigts).normalize().multiplyScalar(tourne)
  } else {
    p.palmAtR.copy(point)
    p.holdR = poids
    p.gripR = ferme
    if (paume) p.palmR.copy(paume).normalize().multiplyScalar(tourne)
    if (doigts) p.tipR.copy(doigts).normalize().multiplyScalar(tourne)
  }
}

/** Si une jambe n'atteint pas son pied, le bassin descend : un pied posé ne décolle jamais. */
export function garderJambes(c: Corps, p: Pose): void {
  const s = c.shape
  const L = (s.thigh + s.shin) * 0.992
  for (let tour = 0; tour < 3; tour++) {
    F.set(p, s)
    let manque = 0
    for (const [k, foot, hang] of [[1, p.footL, p.hangL], [-1, p.footR, p.hangR]] as const) {
      if (hang > 0.5) continue
      F.hipsPoint(k * s.hipX, -s.hipDrop, 0, _v)
      const dy = _v.y - (foot.y + s.ankle)
      const dh = Math.hypot(_v.x - foot.x, _v.z - foot.z)
      const d = Math.hypot(dy, dh)
      if (d > L && dy > 0) manque = Math.max(manque, dy - Math.sqrt(Math.max(0, L * L - dh * dh)))
    }
    if (manque <= 1e-5) return
    p.hip.y -= Math.min(manque, 0.08)
  }
}
