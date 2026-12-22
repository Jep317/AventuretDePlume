// Le cœur du contrôle des traversées, pour n'importe quel tableau. Il relit LA PEAU, point par
// point : chaque point de la peau de chaque personnage (pièces portées comprises) est replacé à
// chaque image, puis comparé
//   - aux meubles, aux objets, au sol et aux autres personnages ;
//   - aux parties de son propre corps qui ne sont pas ses voisines (deux parties sont voisines
//     quand l'os de l'une porte l'os de l'autre) ;
//     Deux parties emboîtées l'une dans l'autre debout au repos (la tête de Plume coiffe son
//     corps) sont jointes par construction et comptées comme voisines ;
//   - aux parties voisines, mais seulement pour la peau qui en était loin au repos : c'est une
//     « pliure » (le menton dans le buste, l'avant-bras dans le bras), mesurée et rapportée à part,
//     jamais comptée comme une traversée. Près de l'articulation, les deux peaux se fondent par
//     construction et ne sont pas comparées.
// Ce que le personnage se recouvre déjà lui-même debout, au repos, hors de toute scène, est
// retiré : un œil dans une tête n'est pas une traversée. Cette référence ne dépend pas de la
// scène : une scène qui commence par une traversée est donc vue.
// Rien ici ne dépend d'un écran ni d'un fichier : l'outil de contrôle et le choix des plans
// s'en servent tous les deux.
import type { Bone, SkinnedMesh } from 'three'
import type { Personnage } from './personnage'
import { LARGEUR, type Releve, type Tableau } from './tableau'

export interface Defaut { quoi: string; d: number }
export const SEUIL = 0.003

interface Peau { mesh: SkinnedMesh; PA: Float32Array; IA: Uint16Array; WA: Float32Array; PI: Uint8Array; W: Float32Array; n: number; aretes: Uint32Array }
interface Corps { id: string; p: Personnage; peaux: Peau[]; parties: string[]; propres: number[]; autres: number[]; VOIS: Uint8Array; repos: Map<number, number>[]; loin: Uint8Array[]; voisines: Set<string> }
/** Une pliure : la peau d'une partie qui entre dans la partie voisine, alors qu'au repos elle en était à plus de 1,5 cm. */
export const PLIURE = 'pliure'
const LOIN = 0.015
/** Une pliure est MESURÉE, pas jugée : à une articulation les deux peaux se fondent par construction, et une épaule
 *  levée enfonce de 5 cm la peau du bras dans le buste sans que rien ne se voie. Au-delà de ce seuil, le contrôle dit
 *  seulement « à regarder » : c'est l'œil qui tranche (voir le README, « Ce que le contrôle ne voit pas »). */
export const PLIURE_A_VOIR = 0.03
/** De combien un volume doit entrer dans l'autre, au repos, pour que deux parties soient dites jointes par construction. */
const EMBOITE = 0.005
const JOINTES = 1
/** Ne garde, parmi les défauts d'une image, que ceux qui comptent : les traversées. Les pliures sont rapportées à part. */
/** Un objet est MINCE quand sa plus petite demi-épaisseur est sous le seuil (la lettre : 2 mm). Un point de peau
 *  ne peut jamais y être enfoncé de plus de 3 mm : le seuil commun ne le verrait jamais. Il est donc jugé autrement
 *  (voir `image`) : un point de peau enfoncé de plus de la moitié de sa demi-épaisseur, ou une arête de la peau qui
 *  passe le plan du milieu de l'objet, à l'intérieur de son contour. */
export const MINCE = SEUIL
/** OS=1 dans l'environnement : un objet mince traversé dit aussi par quel os (quel doigt). */
const OS = typeof process !== 'undefined' && !!process.env?.OS
/** VOLUME=1 dans l'environnement : un meuble traversé dit aussi quel volume (la porte d'un décor, pas « decor »). */
const VOLUME = typeof process !== 'undefined' && !!process.env?.VOLUME
/** Les arêtes d'un maillage (chaque paire de points reliés, une fois). */
function aretes(index: ArrayLike<number> | null, n: number): Uint32Array {
  const vu = new Set<number>()
  const out: number[] = []
  const tri = index ?? Array.from({ length: n }, (_, i) => i)
  for (let t = 0; t + 2 < tri.length; t += 3) {
    for (const [a, b] of [[tri[t], tri[t + 1]], [tri[t + 1], tri[t + 2]], [tri[t + 2], tri[t]]]) {
      const k = a < b ? a * n + b : b * n + a
      if (vu.has(k)) continue
      vu.add(k)
      out.push(a, b)
    }
  }
  return Uint32Array.from(out)
}
export const quiComptent = (l: Defaut[]) => l.filter((d) => !d.quoi.startsWith(PLIURE))

export class Controle {
  readonly NV: number
  readonly D: Float32Array
  private readonly K: string[]
  private readonly ROT: Float32Array
  private readonly BOULE: Float32Array
  private readonly PLEIN: Float32Array
  /** Le seuil de chaque volume : 3 mm, ou la moitié de sa demi-épaisseur pour un objet plus mince. */
  private readonly SV: Float32Array
  /** Les objets minces (boîtes), et l'axe de leur épaisseur. */
  private readonly minces: { j: number; axe: number; h: number }[] = []
  private readonly corps: Corps[] = []
  /** Le nombre de points de peau relus à chaque image. */
  points = 0
  /** Les parties jointes par construction (elles se touchent déjà au repos), pour le compte rendu. */
  jointes: string[] = []
  /** Les mêmes, pour demander : « qui.partie|qui.partie ». */
  paireJointe = new Set<string>()

  constructor(readonly T: Tableau, readonly releve: Releve) {
    const desc = releve.desc
    this.NV = desc.length
    this.D = new Float32Array(this.NV * LARGEUR)
    this.K = desc.map((d) => d.k)
    this.ROT = new Float32Array(this.NV * 9)
    this.BOULE = new Float32Array(this.NV * 4)
    this.PLEIN = Float32Array.from(desc.map((d) => d.plein ?? 0))
    for (const [id, p] of T.persos) {
      // À quelle partie du corps appartient chaque os : celle de ses volumes, sinon celle de l'os qui le porte.
      const partieDeLos: Record<string, string> = {}
      for (const x of p.volumes) partieDeLos[x.v.os] ??= x.v.partie
      const partie = (b: Bone): string => partieDeLos[b.name] ?? ((b.parent as Bone | null)?.isBone ? partie(b.parent as Bone) : b.name)
      // Deux parties sont voisines quand l'os de l'une porte l'os de l'autre.
      const voisines = new Set<string>()
      for (const b of Object.values(p.os)) {
        const par = b.parent as Bone | null
        if (!par?.isBone) continue
        voisines.add(`${partie(b)}|${partie(par)}`)
        voisines.add(`${partie(par)}|${partie(b)}`)
      }
      const parties: string[] = []
      const peaux: Peau[] = []
      for (const mesh of [p.peau, ...[...p.pieces.values()].map((x) => x.peau)]) {
        const g = mesh.geometry
        const sW = g.attributes.skinWeight
        const sI = g.attributes.skinIndex
        const n = g.attributes.position.count
        const WA = Float32Array.from(sW.array as ArrayLike<number>)
        if (sW.normalized) for (let i = 0; i < WA.length; i++) WA[i] /= (sW.array as Uint8Array | Uint16Array).BYTES_PER_ELEMENT === 1 ? 255 : 65535
        const IA = Uint16Array.from(sI.array as ArrayLike<number>)
        const PI = new Uint8Array(n)
        for (let i = 0; i < n; i++) {
          let best = 0
          let w = -1
          for (let k = 0; k < 4; k++) if (WA[i * 4 + k] > w) { w = WA[i * 4 + k]; best = IA[i * 4 + k] }
          const nom = partie(mesh.skeleton.bones[best])
          let j = parties.indexOf(nom)
          if (j < 0) j = parties.push(nom) - 1
          PI[i] = j
        }
        peaux.push({ mesh, PA: Float32Array.from(g.attributes.position.array as ArrayLike<number>), IA, WA, PI, W: new Float32Array(n * 3), n, aretes: aretes(g.index?.array ?? null, n) })
        this.points += n
      }
      const propres = desc.map((d, i) => (d.qui === id ? i : -1)).filter((i) => i >= 0)
      const autres = desc.map((d, i) => (d.qui !== id ? i : -1)).filter((i) => i >= 0)
      const VOIS = new Uint8Array(parties.length * this.NV)
      parties.forEach((a, ia) => { for (const j of propres) VOIS[ia * this.NV + j] = a === desc[j].partie ? 2 : voisines.has(`${a}|${desc[j].partie}`) ? 1 : 0 })
      this.corps.push({ id, p, peaux, parties, propres, autres, VOIS, voisines, repos: peaux.map(() => new Map()), loin: peaux.map((s) => new Uint8Array(s.n * this.NV)) })
    }
    this.SV = new Float32Array(this.NV).fill(SEUIL)
    this.reference()
    // Les seuils des objets, d'après leurs mesures (relues au repos : elles ne changent pas).
    desc.forEach((d, j) => {
      if (d.genre !== 'objet' && d.genre !== 'meuble') return
      const o = j * LARGEUR
      const h = this.K[j] === 'c' ? this.D[o + 6] : Math.min(this.D[o + 7], this.D[o + 8], this.D[o + 9])
      this.SV[j] = Math.min(SEUIL, h / 2)
      if (this.K[j] === 'b' && h < MINCE) this.minces.push({ j, axe: [7, 8, 9].findIndex((k) => this.D[o + k] === h), h })
    })
  }

  /** Ce que chaque personnage se recouvre lui-même, debout au repos. */
  private reference(): void {
    for (const c of this.corps) {
      c.p.mouvoir(0)
      c.p.poserPieds()
      c.p.exprimer({})
      c.p.pendre()
      c.p.racine.updateMatrixWorld(true)
    }
    this.preparer()
    const desc = this.releve.desc
    for (const c of this.corps) {
      // Premier passage : quelles parties sont emboîtées l'une dans l'autre, debout au repos ? Elles sont
      // JOINTES PAR CONSTRUCTION (une tête qui coiffe le corps, le haut d'une patte dans les plumes du
      // ventre) : entre elles, comme entre deux parties qui se suivent, la peau glisse et l'on mesure
      // des pliures. On le lit sur les volumes, pas sur la peau : le cœur d'un volume (son axe, son
      // centre) est à moins de son rayon moins 5 mm de l'autre volume.
      const compte = new Map<string, number>()
      const D = this.D
      const solide = (j: number) => desc[j].genre !== 'doigt' && desc[j].genre !== 'souple' && !desc[j].partie.startsWith('hand')
      for (const j1 of c.propres) {
        if (!solide(j1)) continue
        const o = j1 * LARGEUR
        const coeur: number[][] = []
        let r1: number
        if (this.K[j1] === 'c') {
          r1 = D[o + 6]
          for (let t = 0; t <= 4; t++) coeur.push([D[o] + (D[o + 3] - D[o]) * t / 4, D[o + 1] + (D[o + 4] - D[o + 1]) * t / 4, D[o + 2] + (D[o + 5] - D[o + 2]) * t / 4])
        } else {
          r1 = Math.min(D[o + 7], D[o + 8], D[o + 9])
          coeur.push([D[o], D[o + 1], D[o + 2]])
        }
        for (const j2 of c.propres) {
          if (!solide(j2) || desc[j2].partie === desc[j1].partie) continue
          if (coeur.some((q) => this.sdf(j2, q[0], q[1], q[2], true) < r1 - EMBOITE)) compte.set(`${desc[j1].partie}|${desc[j2].partie}`, JOINTES)
        }
      }
      for (const [k, n] of compte) {
        if (n < JOINTES) continue
        const [a, b] = k.split('|')
        if (c.voisines.has(k)) continue
        const ia = c.parties.indexOf(a), ib = c.parties.indexOf(b)
        for (const j of c.propres) {
          if (desc[j].partie === b && ia >= 0) c.VOIS[ia * this.NV + j] = 1
          if (desc[j].partie === a && ib >= 0) c.VOIS[ib * this.NV + j] = 1
        }
        if (!this.jointes.includes(`${c.id} : ${b} et ${a}`)) this.jointes.push(`${c.id} : ${a} et ${b}`)
        this.paireJointe.add(`${c.id}.${a}|${c.id}.${b}`).add(`${c.id}.${b}|${c.id}.${a}`)
      }
      c.peaux.forEach((s, si) => {
        this.replacer(s)
        for (let i = 0; i < s.n; i++) {
          const x = s.W[i * 3], y = s.W[i * 3 + 1], z = s.W[i * 3 + 2]
          for (const j of c.propres) {
            const v = c.VOIS[s.PI[i] * this.NV + j]
            if (v === 2) continue
            const d = -this.sdf(j, x, y, z)
            if (v === 1) { if (d < -LOIN) c.loin[si][i * this.NV + j] = 1 }
            else if (d > 0) c.repos[si].set(i * this.NV + j, d)
          }
        }
      })
    }
  }

  private replacer(s: Peau): void {
    s.mesh.skeleton.update()
    const B = s.mesh.skeleton.boneMatrices!
    const { PA, IA, WA, W } = s
    for (let i = 0; i < s.n; i++) {
      const px = PA[i * 3], py = PA[i * 3 + 1], pz = PA[i * 3 + 2]
      let x = 0, y = 0, z = 0
      for (let k = 0; k < 4; k++) {
        const w = WA[i * 4 + k]
        if (w === 0) continue
        const o = IA[i * 4 + k] * 16
        x += w * (B[o] * px + B[o + 4] * py + B[o + 8] * pz + B[o + 12])
        y += w * (B[o + 1] * px + B[o + 5] * py + B[o + 9] * pz + B[o + 13])
        z += w * (B[o + 2] * px + B[o + 6] * py + B[o + 10] * pz + B[o + 14])
      }
      W[i * 3] = x
      W[i * 3 + 1] = y
      W[i * 3 + 2] = z
    }
  }

  /** Relit les volumes du tableau tel qu'il est posé, et prépare les distances. */
  private preparer(): void {
    const { D, K, ROT, BOULE } = this
    this.releve.ecrire(D)
    for (let i = 0; i < this.NV; i++) {
      const o = i * 10
      if (K[i] === 'c') {
        BOULE[i * 4] = (D[o] + D[o + 3]) / 2
        BOULE[i * 4 + 1] = (D[o + 1] + D[o + 4]) / 2
        BOULE[i * 4 + 2] = (D[o + 2] + D[o + 5]) / 2
        BOULE[i * 4 + 3] = Math.hypot(D[o + 3] - D[o], D[o + 4] - D[o + 1], D[o + 5] - D[o + 2]) / 2 + Math.max(D[o + 6], this.PLEIN[i])
        continue
      }
      const x = -D[o + 3], y = -D[o + 4], z = -D[o + 5], w = D[o + 6]
      const r = i * 9
      ROT[r] = 1 - 2 * (y * y + z * z); ROT[r + 1] = 2 * (x * y - z * w); ROT[r + 2] = 2 * (x * z + y * w)
      ROT[r + 3] = 2 * (x * y + z * w); ROT[r + 4] = 1 - 2 * (x * x + z * z); ROT[r + 5] = 2 * (y * z - x * w)
      ROT[r + 6] = 2 * (x * z - y * w); ROT[r + 7] = 2 * (y * z + x * w); ROT[r + 8] = 1 - 2 * (x * x + y * y)
      BOULE[i * 4] = D[o]
      BOULE[i * 4 + 1] = D[o + 1]
      BOULE[i * 4 + 2] = D[o + 2]
      BOULE[i * 4 + 3] = K[i] === 'e' ? Math.max(D[o + 7], D[o + 8], D[o + 9]) : Math.hypot(D[o + 7], D[o + 8], D[o + 9])
    }
  }

  /** Pour une boîte : rend une fonction qui donne les coordonnées d'un point dans son repère, ou null s'il est loin. */
  private local(i: number): (x: number, y: number, z: number) => [number, number, number] | null {
    const { ROT, BOULE } = this
    const q = i * 4
    const r = i * 9
    const R = BOULE[q + 3] + 0.05
    return (x, y, z) => {
      const ex = x - BOULE[q], ey = y - BOULE[q + 1], ez = z - BOULE[q + 2]
      if (ex * ex + ey * ey + ez * ez > R * R) return null
      return [ROT[r] * ex + ROT[r + 1] * ey + ROT[r + 2] * ez, ROT[r + 3] * ex + ROT[r + 4] * ey + ROT[r + 5] * ez, ROT[r + 6] * ex + ROT[r + 7] * ey + ROT[r + 8] * ez]
    }
  }

  /** Distance signée d'un point à un volume ; 1 si le point est hors de la boule qui l'entoure. */
  private sdf(i: number, x: number, y: number, z: number, partout = false): number {
    const { D, K, ROT, BOULE } = this
    const q = i * 4
    const ex = x - BOULE[q], ey = y - BOULE[q + 1], ez = z - BOULE[q + 2]
    const R = BOULE[q + 3]
    if (!partout && ex * ex + ey * ey + ez * ez > R * R) return 1
    const o = i * 10
    if (K[i] === 'c') {
      const ax = D[o], ay = D[o + 1], az = D[o + 2]
      const bx = D[o + 3] - ax, by = D[o + 4] - ay, bz = D[o + 5] - az
      const l2 = bx * bx + by * by + bz * bz
      const t = l2 < 1e-12 ? 0 : Math.max(0, Math.min(1, ((x - ax) * bx + (y - ay) * by + (z - az) * bz) / l2))
      const fx = D[o + 7], fy = D[o + 8], fz = D[o + 9]
      const plat = Math.hypot(fx, fy, fz)
      if (plat > 0) {
        // Un boudin aplati : on étire l'espace dans le sens de l'aplatissement, on mesure, on revient.
        let qx = x - ax - bx * t, qy = y - ay - by * t, qz = z - az - bz * t
        const e = ((qx * fx + qy * fy + qz * fz) / (plat * plat)) * (1 / plat - 1)
        qx += fx * e; qy += fy * e; qz += fz * e
        return (Math.hypot(qx, qy, qz) - this.PLEIN[i]) * plat
      }
      return Math.hypot(x - ax - bx * t, y - ay - by * t, z - az - bz * t) - D[o + 6]
    }
    const r = i * 9
    const lx = ROT[r] * ex + ROT[r + 1] * ey + ROT[r + 2] * ez
    const ly = ROT[r + 3] * ex + ROT[r + 4] * ey + ROT[r + 5] * ez
    const lz = ROT[r + 6] * ex + ROT[r + 7] * ey + ROT[r + 8] * ez
    const hx = D[o + 7], hy = D[o + 8], hz = D[o + 9]
    if (K[i] === 'e') {
      const k0 = Math.hypot(lx / hx, ly / hy, lz / hz)
      const k1 = Math.hypot(lx / (hx * hx), ly / (hy * hy), lz / (hz * hz))
      return k1 < 1e-9 ? -Math.min(hx, hy, hz) : (k0 * (k0 - 1)) / k1
    }
    const dx = Math.abs(lx) - hx, dy = Math.abs(ly) - hy, dz = Math.abs(lz) - hz
    return Math.hypot(Math.max(dx, 0), Math.max(dy, 0), Math.max(dz, 0)) + Math.min(Math.max(dx, dy, dz), 0)
  }

  /**
   * Juge le tableau tel qu'il vient d'être posé : rend ce qui se traverse de plus de 3 mm.
   * `tenus` : les objets tenus en ce moment (pour le dire dans le compte rendu).
   * `seulement` : ne relire que la peau de ces parties (pour aller vite quand on compare des plans).
   */
  image(tenus: Set<string> = new Set(), seulement?: (partie: string) => boolean): Defaut[] {
    this.preparer()
    const desc = this.releve.desc
    const pire = new Map<string, number>()
    const note = (quoi: string, d: number) => { if (d > (pire.get(quoi) ?? 0)) pire.set(quoi, d) }
    const nom = (j: number) => (desc[j].genre === 'meuble' || desc[j].genre === 'objet' ? (VOLUME ? desc[j].id : desc[j].qui) + (tenus.has(desc[j].qui) ? ' (tenu)' : '') : desc[j].id)
    for (const c of this.corps) {
      const actives = seulement ? c.parties.map(seulement) : null
      // À plusieurs, chaque défaut dit de qui est la peau.
      const qui = this.corps.length > 1 ? `${c.id} : ` : ''
      // Qui nage a l'eau à y = 0 (mouvements.py) : son corps passe dessous, il n'y a pas de sol à traverser.
      const nage = this.T.persos.get(c.id)?.piedsLibres ?? false
      c.peaux.forEach((s, si) => {
        this.replacer(s)
        const repos = c.repos[si]
        const loin = c.loin[si]
        for (let i = 0; i < s.n; i++) {
          const x = s.W[i * 3], y = s.W[i * 3 + 1], z = s.W[i * 3 + 2]
          const pi = s.PI[i]
          if (actives && !actives[pi]) continue
          if (!nage && -y > SEUIL) note(`${qui}peau (${c.parties[pi]}) × sol`, -y)
          for (const j of c.autres) {
            const d = -this.sdf(j, x, y, z)
            if (d > this.SV[j]) note(`${qui}peau (${c.parties[pi]}) × ${nom(j)}`, d)
          }
          for (const j of c.propres) {
            const v = c.VOIS[pi * this.NV + j]
            if (v === 2 || (v === 1 && !loin[i * this.NV + j])) continue
            let d = -this.sdf(j, x, y, z)
            if (d <= SEUIL) continue
            if (v === 1) { note(`${PLIURE} ${qui}(${c.parties[pi]}) × ${desc[j].id.split('.').slice(1).join('.')}`, d); continue }
            d -= repos.get(i * this.NV + j) ?? 0
            if (d > SEUIL) note(`${qui}peau (${c.parties[pi]}) × ${desc[j].id.split('.').slice(1).join('.')}`, d)
          }
        }
        // Les objets minces : une arête de la peau qui passe le plan du milieu, à l'intérieur du contour,
        // veut dire que la peau entre jusqu'au cœur de l'objet, ou le traverse (un doigt dans la lettre).
        // Un pouce dessus et un index dessous, qui pincent sans entrer, n'ont aucune arête qui le passe.
        for (const { j, axe, h } of this.minces) {
          if (!c.autres.includes(j)) continue
          const L = this.local(j)
          const o = j * LARGEUR
          const H = [this.D[o + 7], this.D[o + 8], this.D[o + 9]]
          const A = s.aretes
          for (let e = 0; e < A.length; e += 2) {
            const a = A[e], b = A[e + 1]
            if (actives && !actives[s.PI[a]]) continue
            const la = L(s.W[a * 3], s.W[a * 3 + 1], s.W[a * 3 + 2])
            if (!la) continue
            const lb = L(s.W[b * 3], s.W[b * 3 + 1], s.W[b * 3 + 2])
            if (!lb) continue
            const sa = la[axe], sb = lb[axe]
            if (sa * sb >= 0) continue
            const t = sa / (sa - sb)
            let dedans = true
            for (let k = 0; k < 3; k++) if (k !== axe && Math.abs(la[k] + (lb[k] - la[k]) * t) > H[k]) dedans = false
            if (dedans) note(`${qui}peau (${c.parties[s.PI[a]]}${OS ? ' ' + s.mesh.skeleton.bones[s.IA[a * 4]].name : ''}) × ${nom(j)} (mince)`, h + Math.min(Math.abs(sa), Math.abs(sb), h))
          }
        }
      })
    }
    return [...pire].map(([quoi, d]) => ({ quoi, d }))
  }
}

/** Range les défauts image après image en suites : où, combien de temps, jusqu'où. */
export class Suites {
  private readonly ouvertes = new Map<string, { quoi: string; debut: number; fin: number; max: number; quand: number }>()
  readonly finies: { quoi: string; debut: number; fin: number; max: number; quand: number }[] = []

  noter(f: number, defauts: Defaut[], pas = 1): void {
    for (const { quoi, d } of defauts) {
      const s = this.ouvertes.get(quoi)
      if (s && s.fin >= f - pas) {
        s.fin = f
        if (d > s.max) { s.max = d; s.quand = f }
      } else {
        if (s) this.finies.push(s)
        this.ouvertes.set(quoi, { quoi, debut: f, fin: f, max: d, quand: f })
      }
    }
  }

  /** Les endroits, du pire au moins grave. */
  bilan(fps: number, pas = 1): { quoi: string; fois: number; duree: number; max: number; quand: number }[] {
    for (const s of this.ouvertes.values()) this.finies.push(s)
    this.ouvertes.clear()
    const g = new Map<string, { quoi: string; fois: number; duree: number; max: number; quand: number }>()
    for (const s of this.finies) {
      const e = g.get(s.quoi) ?? { quoi: s.quoi, fois: 0, duree: 0, max: 0, quand: 0 }
      e.fois++
      e.duree += (s.fin - s.debut + pas) / fps
      if (s.max > e.max) { e.max = s.max; e.quand = s.quand / fps }
      g.set(s.quoi, e)
    }
    return [...g.values()].sort((x, y) => y.max - x.max)
  }
}
