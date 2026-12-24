// Le relief de l'alpage de Gisèle (lot MA du chapitre « Là-haut », 22/12), propre au lieu. Mesures communes :
// atelier/objets/_alpage.py. La caméra regarde vers le nord (-z).
//   - la COUR de la ferme, plate (y = 0) ; la ferme au fond à gauche ;
//   - à droite, la TERRASSE de l'enclos, taillée dans la pente (y = ENCLOS_Y), tenue par un muret de pierres sèches ;
//   - derrière, les prés montent vers le nord et l'est, de plus en plus raides ; les rochers de Chevrette au-dessus de
//     l'enclos ; le sentier du sommet monte en lacets et se perd dans les nuages ; la montagne du Grand Sapin au fond,
//     et la Grande Lanterne sur son sommet, au-dessus des nuages ;
//   - le RUISSEAU descend de la montagne entre la cour et l'enclos, passe à droite de l'abreuvoir (une rigole y
//     puise, le trop-plein y retourne), puis dévale la pente vers le sud-est par petites chutes ;
//   - au sud, la pente descend vers la forêt des Murmures (le chemin part au sud-ouest), et très loin, la mer.
import { Color } from 'three'
import { lointain, nappe, pente, ton } from './matieres'
import { bruit, doux } from './relief'

export const FERME = { x: -4.0, z: -3.4 }
export const ENCLOS = { x: 6.4, z: -6.2, y: 0.85, lx: 7.0, lz: 5.0 }
export const ROCHERS = { x: 8.6, z: -12.6 }
export const ABREUVOIR = { x: 0.35, z: -1.6 }
export const SOMMET = { x: 2, z: -84, y: 58 }
export const MER_Y = -34
/** Les bords de la terrasse de l'enclos (le muret est sur le devant et le côté gauche). */
export const TERRASSE = { x0: ENCLOS.x - ENCLOS.lx / 2 - 0.5, x1: ENCLOS.x + ENCLOS.lx / 2 + 0.6, z0: ENCLOS.z - ENCLOS.lz / 2 - 0.6, z1: ENCLOS.z + ENCLOS.lz / 2 + 0.5 }

/** La retenue où la rigole de l'abreuvoir prend l'eau : z du début et de la fin, hauteur de l'eau (atelier/objets/
 *  alpage_abreuvoir.py : PRISE et « retenue »). */
export const RETENUE = { z0: -7.15, z1: -6.72, y: 1.1 }
/** Le ruisseau, de la montagne jusqu'à côté de l'abreuvoir, [x, z]. RUISSEAU_BAS le continue : une seule eau. */
export const RUISSEAU_HAUT: [number, number][] = [[3.5, -44], [1.0, -36], [2.6, -28], [1.2, -21], [2.4, -15], [1.6, -10], [1.8, -8.2], [1.83, -7.5], [1.85, RETENUE.z0], [1.88, RETENUE.z1], [1.92, -6.4], [1.95, -5.4], [1.95, -4.4], [1.95, -3.1]]
/** Le ruisseau à côté de l'abreuvoir (il reçoit le trop-plein), puis vers le sud-est, en bas de la pente. */
export const RUISSEAU_BAS: [number, number][] = [[1.95, -3.1], [1.95, -1.6], [1.95, -0.4], [2.05, 0.7], [2.7, 2.2], [3.9, 4.0], [5.0, 6.3], [6.6, 9.0], [8.4, 12.4], [10.8, 16.5], [13.5, 21.5], [16, 28], [19, 36]]
/** Le sentier du sommet : de la cour, en lacets, jusque dans les nuages. */
export const SENTIER: [number, number][] = [[-1.4, -3.9], [-1.2, -6.2], [-0.2, -8.0], [-3.2, -10.6], [-0.4, -13.8], [-4.0, -17.0], [-1.0, -20.6], [-4.6, -24.4], [-1.6, -28.4], [-4.4, -32.4], [-2.2, -36.6], [-3.4, -41]]
/** Le chemin de la forêt des Murmures : de la cour vers le sud-ouest, il descend dans les arbres. */
/** Le gué du ruisseau du bas : des pierres plates d'une berge à l'autre [x, z, rayon] ; on marche sur leur dessus. */
export const GUE: { y: number; pierres: [number, number, number][] } = { y: 0.05, pierres: [[1.5, 0.66, 0.27], [2.02, 0.91, 0.25], [2.52, 1.12, 0.27]] }
/** Le sol où l'on pose les pieds : le dessus du gué quand on le passe, sinon le terrain. */
export function solDeLAlpage(x: number, z: number): number {
  const y = hauteur(x, z), [a, , b] = GUE.pierres
  return pres([[a[0], a[1]], [b[0], b[1]]], x, z)[0] < 0.3 ? Math.max(y, GUE.y) : y
}
export const CHEMIN: [number, number][] = [[-1.6, 1.4], [-3.0, 3.6], [-4.8, 5.8], [-6.6, 8.4], [-8.0, 11.6], [-9.8, 15.5], [-12.5, 20]]
/** Les nuages qui barrent le sentier : leur hauteur. */
export const NUAGES_Y = 12

const boite = (x: number, z: number, x0: number, x1: number, z0: number, z1: number, m = 2) =>
  Math.min(doux(x0 - m, x0, x), 1 - doux(x1, x1 + m, x), doux(z0 - m, z0, z), 1 - doux(z1, z1 + m, z))
/** La distance d'un point à une ligne brisée [x, z], et la part (0 à 1) de la ligne où il est le plus près. */
export function pres(lig: [number, number][], x: number, z: number): [number, number] {
  let best = Infinity, u = 0
  for (let i = 0; i < lig.length - 1; i++) {
    const [ax, az] = lig[i], [bx, bz] = lig[i + 1]
    const dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l2))
    const d = Math.hypot(x - ax - t * dx, z - az - t * dz)
    if (d < best) { best = d; u = (i + t) / (lig.length - 1) }
  }
  return [best, u]
}
function montagnes(x: number, z: number): number {
  const pics: [number, number, number, number][] = [[SOMMET.x, SOMMET.z, SOMMET.y, 1.0], [-48, -122, 46, 0.6], [58, -118, 42, 0.6], [110, -70, 30, 0.55], [-95, -80, 26, 0.5], [75, -165, 44, 0.55]]
  let y = 0
  for (const [px, pz, h, k] of pics) {
    const d = Math.hypot(x - px, z - pz), sommet = px === SOMMET.x && pz === SOMMET.z
    // le sommet du Grand Sapin : un petit replat de rochers où tient la lanterne (pas de bosse de bruit dessus)
    y = Math.max(y, h - k * (sommet ? Math.max(0, d - 5) : d) + (bruit(x, z, 14) - 0.5) * h * 0.22 * (sommet ? doux(5, 18, d) : 1))
  }
  return Math.max(0, y)
}
/** Le sol, avant le ruisseau, la cour et la terrasse. */
function sol(x: number, z: number): number {
  const n = -z
  let y = 0.2 * Math.pow(Math.max(0, n - 3), 1.15)                               // les prés montent vers le nord
  y += 0.07 * Math.max(0, x) * doux(-2, -8, z)                                    // et vers l'est, derrière l'enclos
  y += 0.12 * Math.max(0, -x - 9)                                                 // à gauche, une croupe
  y -= 0.17 * Math.max(0, z - 3) + 0.3 * Math.max(0, z - 26)                      // au sud, la pente vers la forêt, puis la mer
  y += (bruit(x + 13, z - 7, 6) - 0.5) * 1.1 * doux(4, 12, Math.hypot(x, z))
  y += 6 * doux(30, 70, Math.hypot(x, z)) * bruit(x, z, 22)
  const m = montagnes(x, z)
  if (m > 0) y = Math.max(y, m)
  return y
}
/** La hauteur du terrain partout : la cour, la terrasse de l'enclos, le lit du ruisseau. */
export function hauteur(x: number, z: number): number {
  let y = sol(x, z)
  const cour = boite(x, z, -8.6, 1.1, -4.3, 2.6, 1.6)
  y = y * (1 - cour)
  const T = TERRASSE, t = boite(x, z, T.x0, T.x1, T.z0, T.z1, 0.25)
  // la terrasse : plate, à ENCLOS.y ; devant et à gauche, le muret (le sol tombe d'un coup) ; derrière, la pente coupée
  y = y * (1 - t) + ENCLOS.y * t
  // devant le muret, le pied est au niveau de la cour
  const pied = boite(x, z, T.x0 - 0.2, T.x1 + 0.4, T.z1 + 0.05, T.z1 + 1.6, 0.8) * (1 - t)
  y = y * (1 - pied) + Math.min(y, 0.05) * pied
  // le lit du ruisseau, au-dessus et au-dessous de l'abreuvoir
  const d = Math.min(pres(RUISSEAU_HAUT, x, z)[0], pres(RUISSEAU_BAS, x, z)[0])
  if (d < 0.7 && !(t > 0.5)) y -= 0.22 * (1 - (d / 0.7) ** 2)
  return y
}
/** Les couleurs du terrain (charte des matières, README § 9 : nappes douces prises dans la palette). */
export function teinte(x: number, y: number, z: number, p: number, b: number): Color {
  const large = bruit(x + 40, z - 13, 7)
  for (const lig of [RUISSEAU_HAUT, RUISSEAU_BAS]) if (pres(lig, x, z)[0] < 0.42) return nappe('pierre', b, 1.6, 2.4)   // les galets du ruisseau
  let c: Color
  const cour = boite(x, z, -8.0, 0.7, -3.9, 2.2, 0.6)
  const r = (bruit(x * 1.7, z * 1.7, 9) - 0.5) * 6                                     // des bords de neige et de roche qui ondulent
  if (y > 46 + r) c = p > 1.5 ? ton('pierre', 2.2) : nappe('neige', large, 2, 3)
  else if (y > 32 + r) c = nappe('pierre', large * 0.6 + b * 0.4, 1, 2.2)
  else if (y > 24 + r) c = pente(large * 0.7 + b * 0.3, p * 1.6 + 0.4, [1.0, 1.3, 1.25, 1.7])
  else if (pres(SENTIER, x, z)[0] < 0.45 || pres(CHEMIN, x, z)[0] < 0.6) c = nappe('terre', b, 2.2, 2.8)
  else if (boite(x, z, TERRASSE.x0 - 0.4, TERRASSE.x1 + 0.4, TERRASSE.z0 - 1.6, TERRASSE.z0 + 0.4, 0.5) > 0.5 && p > 0.5) c = nappe('terre', large, 1.6, 2.4)   // le talus derrière l'enclos
  else if (cour > 0.6) c = nappe('terre', large * 0.6 + b * 0.4, 1.9, 2.6).lerp(ton('herbe', 1.6), 0.35 * (1 - cour))   // la cour, terre battue
  else c = pente(large * 0.7 + b * 0.3, p, [1.0, 1.3, 1.25, 1.7])
  return lointain(c, Math.hypot(x, z + 4))
}
