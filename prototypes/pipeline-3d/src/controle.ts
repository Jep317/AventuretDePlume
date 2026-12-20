// Le cœur du contrôle des traversées, pour n'importe quel tableau. Il relit LA PEAU, point par
// point : chaque point de la peau de chaque personnage (pièces portées comprises) est replacé à
// chaque image, puis comparé
//   - aux meubles, aux objets, au sol et aux autres personnages ;
//   - aux parties de son propre corps qui ne sont pas ses voisines (deux parties sont voisines
//     quand l'os de l'une porte l'os de l'autre) ;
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

interface Peau { mesh: SkinnedMesh; PA: Float32Array; IA: Uint16Array; WA: Float32Array; PI: Uint8Array; W: Float32Array; n: number }
interface Corps { id: string; p: Personnage; peaux: Peau[]; parties: string[]; propres: number[]; autres: number[]; VOIS: Uint8Array; repos: Map<number, number>[]; loin: Uint8Array[] }
/** Une pliure : la peau d'une partie qui entre dans la partie voisine, alors qu'au repos elle en était à plus de 1,5 cm. */
export const PLIURE = 'pliure'
const LOIN = 0.015
/** Une pliure est MESURÉE, pas jugée : à une articulation les deux peaux se fondent par construction, et une épaule
 *  levée enfonce de 5 cm la peau du bras dans le buste sans que rien ne se voie. Au-delà de ce seuil, le contrôle dit
 *  seulement « à regarder » : c'est l'œil qui tranche (voir le README, « Ce que le contrôle ne voit pas »). */
export const PLIURE_A_VOIR = 0.03
/** Ne garde, parmi les défauts d'une image, que ceux qui comptent : les traversées. Les pliures sont rapportées à part. */
export const quiComptent = (l: Defaut[]) => l.filter((d) => !d.quoi.startsWith(PLIURE))

export class Controle {
  readonly NV: number
  readonly D: Float32Array
  private readonly K: string[]
  private readonly ROT: Float32Array
  private readonly BOULE: Float32Array
  private readonly corps: Corps[] = []
  /** Le nombre de points de peau relus à chaque image. */
  points = 0

  constructor(readonly T: Tableau, readonly releve: Releve) {
    const desc = releve.desc
    this.NV = desc.length
    this.D = new Float32Array(this.NV * LARGEUR)
    this.K = desc.map((d) => d.k)
    this.ROT = new Float32Array(this.NV * 9)
    this.BOULE = new Float32Array(this.NV * 4)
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
        peaux.push({ mesh, PA: Float32Array.from(g.attributes.position.array as ArrayLike<number>), IA, WA, PI, W: new Float32Array(n * 3), n })
        this.points += n
      }
      const propres = desc.map((d, i) => (d.qui === id ? i : -1)).filter((i) => i >= 0)
      const autres = desc.map((d, i) => (d.qui !== id ? i : -1)).filter((i) => i >= 0)
      const VOIS = new Uint8Array(parties.length * this.NV)
      parties.forEach((a, ia) => { for (const j of propres) VOIS[ia * this.NV + j] = a === desc[j].partie ? 2 : voisines.has(`${a}|${desc[j].partie}`) ? 1 : 0 })
      this.corps.push({ id, p, peaux, parties, propres, autres, VOIS, repos: peaux.map(() => new Map()), loin: peaux.map((s) => new Uint8Array(s.n * this.NV)) })
    }
    this.reference()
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
    for (const c of this.corps) {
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
        BOULE[i * 4 + 3] = Math.hypot(D[o + 3] - D[o], D[o + 4] - D[o + 1], D[o + 5] - D[o + 2]) / 2 + D[o + 6]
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

  /** Distance signée d'un point à un volume ; 1 si le point est hors de la boule qui l'entoure. */
  private sdf(i: number, x: number, y: number, z: number): number {
    const { D, K, ROT, BOULE } = this
    const q = i * 4
    const ex = x - BOULE[q], ey = y - BOULE[q + 1], ez = z - BOULE[q + 2]
    const R = BOULE[q + 3]
    if (ex * ex + ey * ey + ez * ez > R * R) return 1
    const o = i * 10
    if (K[i] === 'c') {
      const ax = D[o], ay = D[o + 1], az = D[o + 2]
      const bx = D[o + 3] - ax, by = D[o + 4] - ay, bz = D[o + 5] - az
      const l2 = bx * bx + by * by + bz * bz
      const t = l2 < 1e-12 ? 0 : Math.max(0, Math.min(1, ((x - ax) * bx + (y - ay) * by + (z - az) * bz) / l2))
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
    for (const c of this.corps) {
      const actives = seulement ? c.parties.map(seulement) : null
      c.peaux.forEach((s, si) => {
        this.replacer(s)
        const repos = c.repos[si]
        const loin = c.loin[si]
        for (let i = 0; i < s.n; i++) {
          const x = s.W[i * 3], y = s.W[i * 3 + 1], z = s.W[i * 3 + 2]
          const pi = s.PI[i]
          if (actives && !actives[pi]) continue
          if (-y > SEUIL) note(`peau (${c.parties[pi]}) × sol`, -y)
          for (const j of c.autres) {
            const d = -this.sdf(j, x, y, z)
            if (d > SEUIL) note(`peau (${c.parties[pi]}) × ${desc[j].genre === 'meuble' || desc[j].genre === 'objet' ? desc[j].qui + (tenus.has(desc[j].qui) ? ' (tenu)' : '') : desc[j].id}`, d)
          }
          for (const j of c.propres) {
            const v = c.VOIS[pi * this.NV + j]
            if (v === 2 || (v === 1 && !loin[i * this.NV + j])) continue
            let d = -this.sdf(j, x, y, z)
            if (d <= SEUIL) continue
            if (v === 1) { note(`${PLIURE} (${c.parties[pi]}) × ${desc[j].id.split('.').slice(1).join('.')}`, d); continue }
            d -= repos.get(i * this.NV + j) ?? 0
            if (d > SEUIL) note(`peau (${c.parties[pi]}) × ${desc[j].id.split('.').slice(1).join('.')}`, d)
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
