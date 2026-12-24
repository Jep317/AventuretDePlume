// Le relief de l'île entière (22/12), d'après le plan (ile-plan.ts), en vrais mètres : la même montagne et la même
// rivière que celles qu'on voit du pont (montagnes, centre, largeur, niveau de riviere-relief.ts), la côte, les
// collines, les replats des lieux, la voie du petit train. y = 0 : la mer.
import { Color } from 'three'
import { nappe, pente, ton } from './matieres'
import { bruit, doux } from './relief'
import { lit, TRACE } from './ruisseau'
import { horsDuPlateau } from './sommet-place'
import { CHEMINS, COLLINES, COTE, PAVES, PHARE, PORT, PONT_Y, REPLATS, RUISSEAUX, VOIE, type P2 } from './ile-plan'
import { centre, largeur as largeurVraie, montagnes, niveau as niveauVrai, SOURCE_Z, SOMMET } from './riviere-relief'

export const ZONE = { x0: -156, x1: 166, z0: -190, z1: 120, pas: 1.5 }

// ─── La côte : la ligne du plan, arrondie et un peu dentelée ─────────────────────────────────────
export const LITTORAL: P2[] = (() => {
  const n = COTE.length, out: P2[] = []
  const cr = (a: number, b: number, c: number, d: number, t: number) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t)
  for (let i = 0; i < n; i++) {
    const [a, b, c, d] = [COTE[(i + n - 1) % n], COTE[i], COTE[(i + 1) % n], COTE[(i + 2) % n]]
    for (let k = 0; k < 5; k++) {
      const t = k / 5, x = cr(a[0], b[0], c[0], d[0], t), z = cr(a[1], b[1], c[1], d[1], t)
      const port = x > -75 && x < -30 && z > 40 ? 0 : 1                          // devant le port, la côte reste nette
      out.push([x + (bruit(x, z, 9) - 0.5) * 7 * port, z + (bruit(x + 50, z, 9) - 0.5) * 7 * port])
    }
  }
  return out
})()
const segment = (x: number, z: number, a: P2, b: P2): [number, number] => {
  const dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz)))
  return [Math.hypot(x - a[0] - t * dx, z - a[1] - t * dz), t]
}
/** La distance à la côte : positive à terre, négative en mer (l'îlot du phare compris). */
export function terre(x: number, z: number): number {
  let d = Infinity, dedans = false
  for (let i = 0, j = LITTORAL.length - 1; i < LITTORAL.length; j = i++) {
    const a = LITTORAL[i], b = LITTORAL[j]
    d = Math.min(d, segment(x, z, a, b)[0])
    if (a[1] > z !== b[1] > z && x < ((b[0] - a[0]) * (z - a[1])) / (b[1] - a[1]) + a[0]) dedans = !dedans
  }
  return dedans ? d : -Math.min(d, Math.hypot(x - PHARE.x, z - PHARE.z) - PHARE.r)
}
export function distLigne(x: number, z: number, l: readonly P2[]): number {
  let best = Infinity
  for (let i = 0; i < l.length - 1; i++) best = Math.min(best, segment(x, z, l[i], l[i + 1])[0])
  return best
}
const chemins = Object.values(CHEMINS)
/** La hauteur du sommet au-dessus de la mer. */
export const SOMMET_Y = 84
export const surChemin = (x: number, z: number, marge = 0): boolean => chemins.some((l) => distLigne(x, z, l) < 0.9 + marge)

const ruisseaux = Object.values(RUISSEAUX)
/** Celui du jardin, qui descend des grottes : il creuse son lit à son niveau (il franchit une bosse près du chemin). */
export const RUISSEAU_JARDIN = lit(TRACE.map(([x, z, y]) => [x, y, z]), 1.0, 0.9, { ouverts: 4 })
/** La distance au ruisseau le plus proche. */
export const ruisseau = (x: number, z: number): number => Math.min(...ruisseaux.map((l) => distLigne(x, z, l)))

// ─── La rivière : la ligne vraie ; elle s'ouvre en estuaire et finit au niveau de la mer ─────────
export const EMBOUCHURE = 64
export { centre, SOURCE_Z }
export const largeur = (z: number): number => largeurVraie(z) * (z < -40 ? 1.35 : 1) + 9 * doux(28, EMBOUCHURE, z)
const N0 = niveauVrai(0), N1 = niveauVrai(EMBOUCHURE)
// (en haut, la source est plus haute que vue du pont : du large, la grande cascade doit se voir au flanc de la montagne)
export const niveau = (z: number): number => z <= 0 ? PONT_Y - 1.6 + niveauVrai(z) - N0 + 20 * doux(-56, -99, z) : ((PONT_Y - 1.6) * (niveauVrai(Math.min(z, EMBOUCHURE)) - N1)) / (N0 - N1) + 0.05

const niveauMoyen = (z: number): number => { let s = 0; for (let k = -3; k <= 3; k++) s += niveau(Math.max(SOURCE_Z, z + k * 3)); return s / 7 }

// ─── La voie du petit train ──────────────────────────────────────────────────────────────────────
const VOIE2 = VOIE.map(([x, z]) => [x, z] as P2)
/** La voie au point le plus proche : [distance, hauteur]. */
export function voie(x: number, z: number): [number, number] {
  let best: [number, number] = [Infinity, 0]
  for (let i = 0; i < VOIE.length - 1; i++) { const [d, t] = segment(x, z, VOIE2[i], VOIE2[i + 1]); if (d < best[0]) best = [d, VOIE[i][2] + (VOIE[i + 1][2] - VOIE[i][2]) * t] }
  return best
}

/** Les montagnes de la rive ouest ; celle du Grand Sapin comme on la voit de l'alpage (alpage-relief.ts) : un seul grand
 *  sommet net, avec le plateau de rochers où tient la Grande Lanterne et où se fait la fête (sommet-place.ts). */
function monts(x: number, z: number): number {
  const d = Math.hypot(x - SOMMET.x, z - SOMMET.z), k = doux(40, 75, d)
  const a = Math.atan2(z - SOMMET.z, x - SOMMET.x), aretes = Math.sin(a * 5 + 0.6) * 4 * doux(6, 30, d)
  // (près du sommet, la pente part du bord du plateau ; au large, la montagne garde sa forme)
  const h = horsDuPlateau(x, z), bord = Math.min(1.32 * Math.max(0, Math.min(d, 26) - 3.5), 1.7 * h)
  const grand = SOMMET_Y - bord - 0.72 * Math.max(0, d - 26) + aretes * doux(0, 9, h) + (bruit(x + 53, z - 31, 14) - 0.5) * 16 * doux(0, 20, h)
  return Math.max(0, grand, montagnes(x, z) * k)
}
function sol(x: number, z: number): number {
  // le bas pays : il monte de la mer vers le nord ; Mirabou est en pente douce, du port à la gare
  let y = 3 + 4.6 * doux(50, 0, z) + 3 * doux(-10, -70, z)
  for (const [cx, cz, h, r] of COLLINES) { const d = Math.hypot(x - cx, z - cz) / r; if (d < 1.7) y += h * Math.exp(-2.2 * d * d) }
  y += (bruit(x, z, 13) - 0.5) * 5 * doux(4, 20, Math.hypot(x + 42, z - 22) - 22)     // bosselé partout, sauf au village
  const m = monts(x, z)
  y = Math.max(y, m + 3) + Math.min(y, m) * 0.12
  for (const [cx, cz, r, h] of REPLATS) { const k = 1 - doux(r, r + 1.1 * h, Math.hypot(x - cx, z - cz)); y = y * (1 - k) + h * k }
  return y
}
/** Dans quelle mesure on est sur le front de mer (1 : dessus ; 0 : à plus de 7 m). */
export const auPort = (x: number, z: number): number => Math.max(...PORT.plats.map(([x0, x1, z0, z1]) => z > z1 ? 0 : 1 - doux(0, 7, Math.hypot(Math.max(x0 - x, 0, x - x1), Math.max(z0 - z, 0)))))
export function hauteurVraie(x: number, z: number): number {
  const d = terre(x, z)
  const dp = PHARE.r - Math.hypot(x - PHARE.x, z - PHARE.z)
  if (dp > -3) return Math.min(2.2, dp * 0.9) + (bruit(x, z, 3) - 0.5)
  if (d < -1) return Math.max(-6, -0.4 + d * 0.22)
  // plage douce ou falaise : la côte est sauvage à l'ouest, au nord et à l'est, douce au port et dans les criques
  const falaise = doux(0.35, 0.6, bruit(x + 9, z + 31, 26)) * (1 - doux(20, 50, z) * doux(-95, -78, x) * (1 - doux(62, 80, x)))
  const rampe = 0.16 * d + 0.4 * Math.max(0, d - 5) + 1.6 * Math.max(0, d - 22) + falaise * (6 * doux(-0.5, 3.5, d) + 0.7 * Math.max(0, d - 3))
  let y = Math.min(sol(x, z), rampe + 0.1)
  const port = auPort(x, z)
  if (port) y += (PORT.h - y) * port
  // la rivière dans son vallon, plus ouvert vers la mer (du large, on voit le pont)
  if (z > SOURCE_Z - 2 && z < 90) {
    const dr = Math.abs(x - centre(z)), demi = largeur(z) / 2, n = niveau(z)
    // en montagne, la rive suit la pente moyenne (pas les marches des cascades : elles rayeraient le vallon)
    const haut = z > -9 ? n : n + (niveauMoyen(z) - n) * doux(0, 4, dr - demi)
    const creuse = Math.min(y, dr < demi ? n - 0.7 : haut + 0.35 + (dr - demi) * (0.95 + 0.5 * doux(-20, -70, z) - 0.68 * doux(2, 30, z)) + (bruit(x, z, 11) - 0.5) * 0.35 * Math.min(20, dr - demi))
    y += (creuse - y) * (dr < demi ? 1 : doux(SOURCE_Z - 2, SOURCE_Z + 12, z))
  }
  y -= 0.75 * (1 - doux(0.5, 2.6, ruisseau(x, z)))
  y = RUISSEAU_JARDIN.creuser(x, z, y)
  const [dv, hv] = voie(x, z), naturel = y
  if (dv < 7 && Math.abs(x) > 5.6) { const k = 1 - doux(1.8, 7, dv); y = y * (1 - k) + (hv - 0.05) * k
    // là où un ruisseau passe la voie, le remblai s'ouvre : il coule dessous, sous un petit pont de pierre (voie_pont, halte_pont)
    const dr = ruisseau(x, z)
    if (dr < 5) y = Math.min(y, Math.min(naturel, hv - 1.3) + Math.max(0, dr - 1.1) * 1.3)
  }
  return y
}

// ─── La grille : la hauteur une fois pour toutes, lue ensuite sans rien recalculer ───────────────
const NX = Math.round((ZONE.x1 - ZONE.x0) / ZONE.pas), NZ = Math.round((ZONE.z1 - ZONE.z0) / ZONE.pas)
let grille: Float32Array | undefined
/** La hauteur du terrain (lue dans la grille, entre deux points : une moyenne). */
export function hauteur(x: number, z: number): number {
  if (!grille) {
    grille = new Float32Array((NX + 1) * (NZ + 1))
    for (let j = 0; j <= NZ; j++) for (let i = 0; i <= NX; i++) grille[j * (NX + 1) + i] = hauteurVraie(ZONE.x0 + i * ZONE.pas, ZONE.z0 + j * ZONE.pas)
  }
  const fx = Math.max(0, Math.min(NX - 1e-4, (x - ZONE.x0) / ZONE.pas)), fz = Math.max(0, Math.min(NZ - 1e-4, (z - ZONE.z0) / ZONE.pas))
  const i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j, k = j * (NX + 1) + i
  return (grille[k] * (1 - u) + grille[k + 1] * u) * (1 - v) + (grille[k + NX + 1] * (1 - u) + grille[k + NX + 2] * u) * v
}
/** La pente au point de la grille (0 plat, 1 à 45°). */
export const penteEn = (x: number, z: number): number => Math.hypot(hauteur(x + ZONE.pas, z) - hauteur(x - ZONE.pas, z), hauteur(x, z + ZONE.pas) - hauteur(x, z - ZONE.pas)) / (2 * ZONE.pas)
/** Une forêt : 0 (pré) à 1 (bois serré). L'est est la forêt des Murmures ; à l'ouest, des bois sur les collines. */
export function bois(x: number, z: number): number {
  const est = doux(10, 26, x) * doux(56, 40, z), b = bruit(x + 70, z + 20, 24)
  const y = hauteur(x, z)
  return Math.max(est * doux(0.24, 0.42, b), doux(0.5, 0.62, b) * doux(6, 11, y)) * (1 - doux(33, 42, y))
}

/** Vers le soleil (la lumière de la page, src/rendu.ts) : pour l'ombre que les reliefs portent. */
const SOLEIL = [-0.58, 0.71, 0.4]
function ombre(x: number, y: number, z: number): number {
  let o = 0
  for (let s = 3; s < 60; s *= 1.25) o = Math.max(o, Math.min(1, (hauteur(x + SOLEIL[0] * s, z + SOLEIL[2] * s) - y - SOLEIL[1] * s) / (0.06 * s + 0.6)))
  return o
}
/** Les matières du sol : celles de la rive ouest et de la halte (charte des matières), sans ombre peinte (un décor qui a son
 *  propre soleil les reprend telles quelles : l'alpage). */
export function matiere(x: number, y: number, z: number, p: number, b: number): Color {
  const large = bruit(x + 40, z - 13, 18)
  let c: Color
  const dr = Math.abs(x - centre(z))
  if (y < 0.2) c = nappe('sable', b, 0.6, 1.4)
  else if (Math.hypot(x - PHARE.x, z - PHARE.z) < PHARE.r + 3) c = y > 1.4 ? nappe('herbe', b, 1, 2) : nappe('pierre', b, 1, 2)
  else if (z > SOURCE_Z && dr < largeur(z) / 2 + 1.6 && y < niveau(z) + 1) c = z > 40 ? nappe('sable', b, 1.6, 2.6) : nappe('pierre', b, 1.6, 2.4)
  else {
    // l'herbe des prés, plus claire en bas ; la roche des falaises et de la montagne ; la neige au sommet
    const bord = (bruit(x * 1.7, z * 1.7, 9) - 0.5) * 9
    c = pente(large * 0.7 + b * 0.3, p, [1.15, 1.5, 1.35, 1.7])
    c.lerp(nappe('pierre', large * 0.6 + b * 0.4, 1, 2.2), doux(34, 42, y + bord))
    c.lerp(nappe('neige', large, 2.2, 3).lerp(ton('pierre', 2.6), 0.45 * doux(1.75, 2.3, p)), doux(50, 56, y + bord))
    if (p < 0.9) c.lerp(nappe('sable', b, 2, 3), (1 - doux(1.3, 2.1, y)) * (1 - Math.min(1, 5 * auPort(x, z))))                   // la plage, bord fondu
    if (PAVES.some(([a, k, r]) => Math.hypot(x - a, z - k) < r + (b - 0.5) * 2) || auPort(x, z) > 0.98) c = nappe('pave', b, 1.6, 2.6)
    else if (ruisseau(x, z) < 1.3) c = nappe('pierre', b, 1.5, 2.3)
    else if (voie(x, z)[0] < 1.4) c = nappe('pierre', b, 1.8, 2.3)
    else c.lerp(ton('sapin', 1.1), 0.62 * bois(x, z) * (1 - doux(0.9, 1.4, p)))        // le sol des bois est sombre
  }
  return c
}
/** Les couleurs de l'île vue de loin : les matières, et l'ombre des reliefs. */
export function teinte(x: number, y: number, z: number, p: number, b: number): Color {
  const o = ombre(x, y, z)
  return matiere(x, y, z, p, b).multiplyScalar(1 - 0.42 * o).lerp(ton('eau', 0), 0.1 * o)
}
export { SOMMET }
