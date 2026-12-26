// Le relief de l'observatoire du professeur Anatole (lot MO du chapitre « Là-haut », 22/12), propre au lieu
// (src/relief.ts commun). Le lieu est un replat haut sur les contreforts de la montagne du Grand Sapin, au bord de la
// vallée de la rivière : à l'ouest le terrain tombe en falaise vers la rivière (une petite source y descend en
// cascades), au nord-est il monte vers la montagne et la Grande Lanterne, au sud un escalier de pierre descend dans la
// pente vers la halte (on la voit en bas, 23 m plus bas), la mer au loin.
// Le lointain est CELUI de la halte (src/halte-relief.ts), décalé : l'origine du lieu est le point où la halte pose
// son observatoire (OBSERVATOIRE), sa hauteur y est 0. Repère des objets : atelier/objets/_observatoire.py (terrasse
// en y = 0, caméra au sud, tour au nord, maison à l'ouest de la tour, lunette à l'est).
import { Color } from 'three'
import { hauteur as hauteurHalte, MER as MER_HALTE, OBSERVATOIRE, riviereLargeur as rl, riviereNiveau as rn, riviereX as rx, SOMMET as SOMMET_HALTE, sommet as sommetHalte } from './halte-relief'
import { lointain, nappe, pente, ton } from './matieres'
import { bruit, doux } from './relief'

/** Le décalage : un point (x, z) du lieu est en (x + OX, z + OZ) dans le repère de la halte. */
export const OX = OBSERVATOIRE.x, OZ = OBSERVATOIRE.z
/** La hauteur de la halte sous l'observatoire : le 0 du lieu. */
const Y0 = hauteurHalte(OX, OZ)
const loin = (x: number, z: number) => hauteurHalte(x + OX, z + OZ) - Y0
export const MER = MER_HALTE - Y0
/** La halte (le butoir), en bas au sud. */
export const HALTE = { x: -OX, z: -OZ }
export const riviereX = (z: number) => rx(z + OZ) - OX
export const riviereLargeur = (z: number) => rl(z + OZ)
export const riviereNiveau = (z: number) => rn(z + OZ) - Y0
/** Le vrai sommet (la Grande Lanterne), dans le repère du lieu. */
export function sommet(): { x: number; z: number; y: number } {
  const s = sommetHalte(SOMMET_HALTE.x, SOMMET_HALTE.z)
  return { x: s.x - OX, z: s.z - OZ, y: s.y - Y0 }
}

/** La terrasse (y = 0) : un rond un peu allongé autour de la tour et de la maison. */
export const TERRASSE = { x: -0.6, z: -0.8, rx: 7.6, rz: 6.6 }
const dansTerrasse = (x: number, z: number) => Math.hypot((x - TERRASSE.x) / TERRASSE.rx, (z - TERRASSE.z) / TERRASSE.rz)

// ─── Les chemins ─────────────────────────────────────────────────────────────────────────────────
/** L'escalier puis le sentier de la halte : du bord sud de la terrasse, en lacets dans la pente, jusqu'à la halte. */
export const CHEMIN: [number, number][] = [[1.4, 4.6], [1.8, 6.6], [3.0, 9.0], [1.9, 11.6], [3.2, 14.4], [3.0, 17.4], [4.6, 20.4], [4.4, 24], [5.4, 28], [5.8, 33], [6.0, 39], [HALTE.x, HALTE.z]]
function distSegment(x: number, z: number, a: [number, number], b: [number, number]): [number, number] {
  const dx = b[0] - a[0], dz = b[1] - a[1], L2 = dx * dx + dz * dz
  const t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / L2))
  return [Math.hypot(x - a[0] - t * dx, z - a[1] - t * dz), t]
}
/** Distance à une polyligne, et la position le long (indice du segment + t). */
export function distLigne(x: number, z: number, l: [number, number][]): [number, number] {
  let best = Infinity, s = 0
  for (let i = 0; i < l.length - 1; i++) { const [d, t] = distSegment(x, z, l[i], l[i + 1]); if (d < best) { best = d; s = i + t } }
  return [best, s]
}
export const LARGEUR_CHEMIN = 1.1
export const surChemin = (x: number, z: number, marge = 0) => distLigne(x, z, CHEMIN)[0] < LARGEUR_CHEMIN / 2 + marge

// ─── Le sol avant les entailles ──────────────────────────────────────────────────────────────────
function sol(x: number, z: number): number {
  let y = loin(x, z)
  // le nord-est monte vers la montagne, mais doucement au bord de la terrasse (la tour n'est pas enterrée)
  const r = dansTerrasse(x, z)
  // autour de la terrasse, le sol rejoint le lointain : en falaise à l'ouest (la vallée), en pente au sud (l'escalier),
  // en montant au nord-est (la montagne)
  y = y * doux(1.0, 2.6, r) + (bruit(x + 4, z - 9, 3) - 0.5) * 0.6 * doux(1.0, 1.6, r)
  // au sud, une croupe descend doucement vers la halte : l'escalier puis le sentier la suivent
  if (z > 3) {
    const c = croupe(z), dx = Math.abs(x - crete(z))
    y = Math.max(y, c - 0.35 * Math.max(0, dx - 1.8) ** 1.4)
  }
  // la terrasse elle-même : plate, à peine bombée
  const t = 1 - doux(0.92, 1.12, r)
  y = y * (1 - t) + (0.02 * (1 - r * r)) * t
  return y
}

/** La croupe du sud : sa crête (x selon z) et sa hauteur, de la terrasse (z = 5) jusqu'au pied de la pente (z = 40). */
const crete = (z: number) => 2.2 + 2.2 * doux(10, 30, z) + 0.6 * Math.sin(z * 0.35)
const croupe = (z: number) => { const t = Math.min(1, Math.max(0, (z - 5) / 35)); return -22 * (t * 0.7 + 0.3 * t * t) }

/** Le profil du chemin : il descend toujours, de la terrasse jusqu'à la halte (s : la position le long). */
const niveauxChemin: number[] = (() => {
  const n: number[] = []
  CHEMIN.forEach(([x, z], i) => {
    let y = i === 0 ? 0 : sol(x, z) + 0.05
    if (i > 0) y = Math.min(y, n[i - 1] - 0.15)
    n.push(y)
  })
  n[n.length - 1] = loin(HALTE.x, HALTE.z)
  return n
})()
export function niveauChemin(s: number): number {
  const i = Math.min(CHEMIN.length - 2, Math.floor(s)), t = s - i
  return niveauxChemin[i] + (niveauxChemin[i + 1] - niveauxChemin[i]) * t
}

// ─── La source : elle sort des rochers au nord-est, passe derrière la tour, tombe en cascades à l'ouest ──
export const SOURCE: [number, number][] = [[9.5, -10.5], [6.5, -9.6], [3.5, -9.4], [0.5, -9.2], [-2.8, -8.6], [-5.8, -7.6], [-8.2, -6.4], [-10.2, -5.6], [-12.5, -5.2], [-15.5, -4.6], [-19, -4.2], [riviereX(-4) + 3.5, -4]]
export const LARGEUR_SOURCE = 0.5
const niveauxSource: number[] = (() => {
  const n: number[] = []
  SOURCE.forEach(([x, z], i) => {
    let y = sol(x, z) - 0.2
    if (i > 0) y = Math.min(y, n[i - 1] - 0.08)
    n.push(y)
  })
  return n
})()
export function niveauSource(s: number): number {
  const i = Math.min(SOURCE.length - 2, Math.floor(s)), t = s - i
  return niveauxSource[i] + (niveauxSource[i + 1] - niveauxSource[i]) * t
}

/** La hauteur du terrain partout : le sol, le chemin creusé en pente douce, la source dans son lit. */
export function hauteur(x: number, z: number): number {
  let y = sol(x, z)
  // le chemin : le terrain suit son profil sous lui, les bords remontent vers le sol
  const [d, s] = distLigne(x, z, CHEMIN)
  if (s > 0.02) {
    const n = niveauChemin(s), w = LARGEUR_CHEMIN / 2
    const k = 1 - doux(w, w + 1.6, d)
    y = y * (1 - k) + n * k
  }
  // la source
  const [ds, ss] = distLigne(x, z, SOURCE)
  const ns = niveauSource(ss), ws = LARGEUR_SOURCE / 2
  if (ds < ws) y = Math.min(y, ns - 0.05 - 0.1 * (1 - (ds / ws) ** 2))
  else y = Math.min(y, ns + 0.03 + (ds - ws) * 0.8 + 0.25 * Math.max(0, ds - ws - 2.5) ** 2)
  return Math.max(y, MER - 3)
}

/** Les couleurs du terrain (charte des matières : nappe, pente, lointain). */
/** Là où la terre battue se peint (chemins.ts, cheminDoux) : le sentier, sauf l'herbe rase de la terrasse et l'eau. */
export function terreBattue(x: number, z: number): boolean {
  return surChemin(x, z, 0.05 + 0.3 * (bruit(x, z, 1.4) - 0.5)) && dansTerrasse(x, z) >= 0.97 && distLigne(x, z, SOURCE)[0] >= LARGEUR_SOURCE / 2 + 0.3
    && !(Math.abs(x - riviereX(z)) < riviereLargeur(z) / 2 + 1.0 && hauteur(x, z) < riviereNiveau(z) + 0.5)
}
export function teinte(x: number, y: number, z: number, p: number, b: number, avecChemin = true): Color {
  const large = bruit(x + 31, z - 7, 7)
  const yH = y + Y0                                                         // la hauteur dans le repère de la halte
  if (yH < MER_HALTE + 0.7 && z - OZ > 30) return lointain(nappe('sable', b, 1.2, 2.2), Math.hypot(x, z - 10))
  if (Math.abs(x - riviereX(z)) < riviereLargeur(z) / 2 + 1.0 && y < riviereNiveau(z) + 0.5) return nappe('sable', b, 0.5, 1.5)
  const [ds] = distLigne(x, z, SOURCE)
  if (ds < LARGEUR_SOURCE / 2 + 0.3) return nappe('pierre', b, 1.4, 2.3)         // les galets de la source
  let c: Color
  if (yH > 52) c = p > 1.6 ? ton('pierre', 2.2) : nappe('neige', large, 2, 3)
  else if (yH > 36) c = nappe('pierre', large, 1, 2)
  else if (dansTerrasse(x, z) < 0.97) c = nappe('herbe', large * 0.6 + b * 0.4, 1.6, 2.4)            // l'herbe rase de la terrasse
  else if (avecChemin && surChemin(x, z, 0.05)) c = nappe('terre', b, 2.1, 2.7)
  else c = pente(large * 0.7 + b * 0.3, p, [0.9, 1.2, 1.25, 1.7])
  return lointain(c, Math.hypot(x, z - 12))
}
