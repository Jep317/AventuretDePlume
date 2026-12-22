// L'écart entre deux personnages (Jérémie, 22/12, Plume collée à Rosalie : « ils sont trop près »). La sonde des
// traversées ne juge qu'un personnage contre un décor ; ici, un personnage contre un autre.
//
// Deux usages, une seule règle :
//   - PLACER : `recul(a, b)` dit à quelle distance (centre à centre, au sol) deux personnages se tiennent pour se
//     parler : leurs deux corps, lus dans leurs fiches, et une place libre entre eux (PLACE). Un chiffre écrit à la
//     main (0,5 m) convient à une souris et colle Plume au ventre d'une ourse.
//   - JUGER : `Ecarts` (branché par src/sonde.ts) relève, pendant qu'un robot joue, pour deux personnages visibles :
//     · TROP PRÈS : arrêtés tous les deux, moins de TROP_PRES entre leurs corps (tronc et tête, sans bras, ni pattes, ni
//       queue : on se donne la main de près) ;
//     · TRAVERSE : arrêtés ou non, un point de l'un (bras et queue compris) entré de plus de TRAVERSE dans le tronc ou la
//       tête de l'autre, lus sur les volumes de sa fiche. Deux bras qui se croisent ne sont pas jugés.
import { Matrix4, Vector3, type Object3D, type SkinnedMesh } from 'three'
import type { Personnage } from './personnage'

/** La place libre entre les deux corps quand on se parle (m). */
export const PLACE = 0.3
/** Sous ce vide entre les corps, deux personnages arrêtés sont trop près (m). */
export const TROP_PRES = 0.12

interface Corps { fiche: { volumes: { os: string; k: string; r?: number | number[] }[] } }
const TRONC = new Set(['hips', 'chest', 'head'])
/** Un point de l'un, plus profond que ça dans le corps de l'autre : ils se traversent (m). Les volumes sont un peu plus ronds que la peau. */
export const TRAVERSE = 0.025

/** Le demi-tour de taille d'un personnage : le plus large de son tronc et de sa tête, au sol. */
export function demiCorps(b: Corps): number {
  let r = 0
  for (const v of b.fiche.volumes) {
    const t = v.r
    if (v.k === 'e' && TRONC.has(v.os) && Array.isArray(t)) r = Math.max(r, t[0], t[2])
  }
  return r || 0.2
}
/** De centre à centre, la distance où deux personnages se parlent sans se toucher. */
export const recul = (a: Corps, b: Corps, place = PLACE): number => demiCorps(a) + demiCorps(b) + place

/**
 * Où se mettre pour parler à quelqu'un : à `r` m de lui, du côté d'où l'on vient (`depuis`), ou au plus près de ce côté
 * si un meuble y est (`gene` : de combien un point entre dans un meuble, `empreintes` de navigation.ts).
 */
export function placePour(lui: Vector3, depuis: Vector3, r: number, gene: (p: Vector3) => number): Vector3 {
  const a0 = Math.atan2(depuis.x - lui.x, depuis.z - lui.z)
  let mieux: Vector3 | null = null, moins = Infinity
  for (const da of [0, 0.25, -0.25, 0.5, -0.5, 0.75, -0.75, 1, -1, 1.3, -1.3, 1.6, -1.6]) {
    const p = new Vector3(lui.x + Math.sin(a0 + da) * r, 0, lui.z + Math.cos(a0 + da) * r), g = gene(p)
    if (g < moins - 1e-3) { mieux = p; moins = g }
    if (!g) break
  }
  return mieux!
}
/**
 * Un trajet au sol qui ne frôle personne : chaque point, sauf le départ, est poussé hors du tour de ceux qui sont là
 * (`place` : le vide laissé au passage). Le but aussi : on ne s'arrête pas contre quelqu'un parce que la chose à prendre
 * est à côté de lui. À passer avant `contourner` (navigation.ts), qui s'occupe des meubles.
 */
export function ecarter(points: Vector3[], moi: Corps, gens: (Corps & { racine: Object3D })[], place = 0.17): Vector3[] {
  const c = gens.map((g) => ({ c: g.racine.getWorldPosition(new Vector3()), r: recul(moi, g, place) }))
  return points.map((p0, i) => {
    if (!i) return p0
    const p = p0.clone()
    for (let tour = 0; tour < 3; tour++) for (const g of c) {
      const d = new Vector3(p.x - g.c.x, 0, p.z - g.c.z), l = d.length()
      if (l >= g.r) continue
      // Pile sur quelqu'un : on revient du côté d'où l'on vient.
      if (l < 0.01) d.set(points[0].x - g.c.x, 0, points[0].z - g.c.z)
      d.normalize()
      p.x = g.c.x + d.x * g.r
      p.z = g.c.z + d.z * g.r
    }
    return p
  })
}

export interface Proximite {
  a: string; b: string
  /** Le plus petit vide entre les corps, arrêtés (m ; null : jamais arrêtés trop près), et la distance des centres alors. */
  vide: number | null; centres: number
  /** La plus grande profondeur de l'un dans l'autre (m), et l'os qui y entre. */
  dedans: number; os: string
  quand: number; ou: [number, number, number]; moment: string
  /** Relevés fautifs, et parmi eux ceux où le point est dans le champ. */
  images: number; aLEcran: number
}

const MEMBRE = /arm|hand|finger|thumb|tail|thigh|shin|foot/i
interface Points { corps: number[]; membres: number[]; os: Map<number, string> }
/** Quelques centaines de points de la peau, choisis une fois : ceux du tronc et de la tête, et ceux des membres. */
const choisis = new WeakMap<object, Points>()
function pointsDe(m: SkinnedMesh): Points {
  let l = choisis.get(m.geometry)
  if (l) return l
  const si = m.geometry.attributes.skinIndex, sw = m.geometry.attributes.skinWeight, corps: number[] = [], membres: number[] = []
  const os = new Map<number, string>()
  for (let i = 0; i < si.count; i++) {
    let k = 0
    for (let j = 1; j < 4; j++) if (sw.getComponent(i, j) > sw.getComponent(i, k)) k = j
    const nom = m.skeleton.bones[si.getComponent(i, k)].name
    os.set(i, nom)
    ;(MEMBRE.test(nom) ? membres : corps).push(i)
  }
  const trier = (t: number[]) => { const pas = Math.max(1, t.length / 400), r: number[] = []; for (let i = 0; i < t.length; i += pas) r.push(t[Math.floor(i)]); return r }
  l = { corps: trier(corps), membres: trier(membres), os }
  choisis.set(m.geometry, l)
  return l
}

/** Le plus petit vide entre deux nuages de points, et son milieu. */
export function vide(A: Vector3[], B: Vector3[]): { d: number; ou: Vector3 } {
  let d2 = Infinity, a = A[0], b = B[0]
  for (const p of A) for (const q of B) { const e = p.distanceToSquared(q); if (e < d2) { d2 = e; a = p; b = q } }
  return { d: Math.sqrt(d2), ou: a.clone().lerp(b, 0.5) }
}
/** De combien un point (repère de l'ellipsoïde, centré) est entré dans un ellipsoïde de rayons r ; 0 dehors. */
export function dansEllipsoide(p: Vector3, r: number[]): number {
  const q = Math.hypot(p.x / r[0], p.y / r[1], p.z / r[2])
  if (q < 1e-6) return Math.min(...r)
  return q >= 1 ? 0 : Math.min(p.length() * (1 / q - 1), Math.min(...r) * (1 - q))
}
/** Le personnage à qui appartient une peau (une sacoche ou un chapeau porté est à celui qui le porte). */
const porteur = (o: Object3D | null): Personnage | null => {
  let p: Personnage | null = null
  for (; o; o = o.parent) if (typeof o.userData?.personnage === 'function') p = o.userData.personnage() as Personnage
  return p
}

interface Vu { b: Personnage; qui: string; c: Vector3; arrete: boolean; corps?: Vector3[]; membres?: Vector3[] }
export class Ecarts {
  readonly liste = new Map<string, Proximite>()
  private avant = new Map<Personnage, Vector3>()
  /** Un relevé des peaux visibles. `vu` : ce point est-il à l'écran ? `montrer` : en prendre l'image. Vrai s'il y a du nouveau. */
  relever(peaux: { mesh: SkinnedMesh; qui: string }[], t: number, moment: () => string, vu: (ou: Vector3) => boolean, montrer?: (cle: string) => void): boolean {
    let neuf = false
    const gens: Vu[] = []
    for (const { mesh } of peaux) {
      const b = porteur(mesh)
      if (!b || b.peau !== mesh || !b.os.hips) continue
      const c = b.os.hips.getWorldPosition(new Vector3()), a = this.avant.get(b)
      this.avant.set(b, c)
      gens.push({ b, qui: b.id, c, arrete: !!a && a.distanceTo(c) < 0.02 })
    }
    const lire = (g: Vu) => {
      if (g.corps) return
      const l = pointsDe(g.b.peau), pt = (k: number) => g.b.peau.getVertexPosition(k, new Vector3()).applyMatrix4(g.b.peau.matrixWorld)
      g.corps = l.corps.map(pt)
      g.membres = l.membres.map(pt)
    }
    for (let i = 0; i < gens.length; i++) for (let j = i + 1; j < gens.length; j++) {
      const A = gens[i], B = gens[j]
      if (A.c.distanceTo(B.c) > 1.4) continue
      lire(A); lire(B)
      let pres: number | null = null, ou = new Vector3()
      if (A.arrete && B.arrete) { const v = vide(A.corps!, B.corps!); if (v.d < TROP_PRES) { pres = v.d; ou = v.ou } }
      const d1 = this.dedans(A, B), d2 = this.dedans(B, A), d = d1.d > d2.d ? d1 : d2
      const traverse = d.d >= TRAVERSE
      if (pres === null && !traverse) continue
      if (traverse) ou = d.ou
      const [a, b] = [A.qui, B.qui].sort(), m = moment(), cle = `${a}|${b}|${m}`, ecran = vu(ou)
      const la = { centres: Math.hypot(A.c.x - B.c.x, A.c.z - B.c.z), quand: t, ou: ou.toArray().map((x) => Math.round(x * 100) / 100) as [number, number, number] }
      let p = this.liste.get(cle), pire = false
      if (!p) { this.liste.set(cle, p = { a, b, moment: m, vide: pres, dedans: 0, os: '', images: 0, aLEcran: 0, ...la }); neuf = pire = true }
      p.images++
      p.aLEcran += +ecran
      if (pres !== null && (p.vide === null || pres < p.vide - 0.005)) { p.vide = pres; pire = true; Object.assign(p, la) }
      if (traverse && d.d > p.dedans + 0.005) { p.dedans = d.d; p.os = d.os; pire = true; Object.assign(p, la) }
      if (ecran && (pire || p.aLEcran === 1)) montrer?.(`pres|${cle}`)
    }
    return neuf
  }
  /** Le point de A le plus enfoncé dans le tronc ou la tête de B. */
  private dedans(A: Vu, B: Vu): { d: number; os: string; ou: Vector3 } {
    const pire = { d: 0, os: '', ou: new Vector3() }, inv = new Matrix4(), p = new Vector3(), l = pointsDe(A.b.peau)
    for (const v of B.b.volumes) {
      if (v.piece || v.v.k !== 'e' || !TRONC.has(v.os.name) || !Array.isArray(v.v.r)) continue
      inv.multiplyMatrices(v.os.matrixWorld, v.local).invert()
      for (const [pts, ids] of [[A.corps!, l.corps], [A.membres!, l.membres]] as const) for (let i = 0; i < pts.length; i++) {
        const d = dansEllipsoide(p.copy(pts[i]).applyMatrix4(inv), v.v.r)
        if (d > pire.d) { pire.d = d; pire.os = l.os.get(ids[i])!; pire.ou.copy(pts[i]) }
      }
    }
    return pire
  }
}
