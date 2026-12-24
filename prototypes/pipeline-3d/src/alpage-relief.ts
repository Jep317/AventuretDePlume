// Le relief de l'alpage de Gisèle (lot MA du chapitre « Là-haut », 22/12), propre au lieu. Mesures communes :
// atelier/objets/_alpage.py. La caméra regarde vers le nord (-z).
//   - la COUR de la ferme, plate (y = 0) ; la ferme au fond à gauche ;
//   - à droite, la TERRASSE de l'enclos, taillée dans la pente (y = ENCLOS_Y), tenue par un muret de pierres sèches ;
//   - derrière, les prés montent vers le nord et l'est, de plus en plus raides ; les rochers de Chevrette au-dessus de
//     l'enclos ; le sentier du sommet monte en lacets et se perd dans les nuages ;
//   - le RUISSEAU descend de la montagne entre la cour et l'enclos, passe à droite de l'abreuvoir (une rigole y
//     puise, le trop-plein y retourne), puis dévale la pente vers le sud-est par petites chutes ;
//   - au sud, la pente descend vers la forêt des Murmures (le chemin part au sud-ouest) ;
//   - à plus de 25 m de la ferme, TOUT est l'île elle-même (ile-relief.ts, à la place ALPAGE du plan) : la montagne du
//     Grand Sapin et sa neige, la forêt, l'observatoire, la rivière, la côte et la mer. Ne rien y inventer (24/12).
import { Color } from 'three'
import { ALPAGE } from './alpage-place'
import { hauteur as hauteurIle, matiere, SOMMET as SOMMET_ILE } from './ile-relief'
import { lointain, nappe, pente } from './matieres'
import { adoucir, bruit, doux } from './relief'

export const FERME = { x: -4.0, z: -3.4 }
export const ENCLOS = { x: 6.4, z: -6.2, y: 0.85, lx: 7.0, lz: 5.0 }
export const ROCHERS = { x: 8.6, z: -12.6 }
export const ABREUVOIR = { x: 0.35, z: -1.6 }
// ─── La place sur l'île ──────────────────────────────────────────────────────────────────────────
const COS = Math.cos(ALPAGE.lacet), SIN = Math.sin(ALPAGE.lacet)
/** Un point de l'alpage, dans le repère de l'île (le même calcul que surIle, survol-lieux.ts), et l'inverse. */
export const versIle = (x: number, z: number): [number, number] => [ALPAGE.en[0] + x * COS + z * SIN, ALPAGE.en[1] - x * SIN + z * COS]
export const depuisIle = (x: number, z: number): [number, number] => { const a = x - ALPAGE.en[0], b = z - ALPAGE.en[1]; return [a * COS - b * SIN, a * SIN + b * COS] }
const ile = (x: number, z: number): number => hauteurIle(...versIle(x, z)) - ALPAGE.y
export const SOMMET = (([x, z]) => ({ x, z, y: ile(x, z) }))(depuisIle(SOMMET_ILE.x, SOMMET_ILE.z))
export const MER_Y = -ALPAGE.y
/** De 0 (le terrain de la ferme) à 1 (l'île). */
const auLoin = (x: number, z: number): number => doux(24, 44, Math.hypot(x - 1, z + 6))
/** Les bords de la terrasse de l'enclos (le muret est sur le devant et le côté gauche). */
export const TERRASSE = { x0: ENCLOS.x - ENCLOS.lx / 2 - 0.5, x1: ENCLOS.x + ENCLOS.lx / 2 + 0.6, z0: ENCLOS.z - ENCLOS.lz / 2 - 0.6, z1: ENCLOS.z + ENCLOS.lz / 2 + 0.5 }

/** La retenue où la rigole de l'abreuvoir prend l'eau : z du début et de la fin, hauteur de l'eau (atelier/objets/
 *  alpage_abreuvoir.py : PRISE et « retenue »). */
export const RETENUE = { z0: -7.15, z1: -6.72, y: 1.1 }
/** Le ruisseau, de la montagne jusqu'à côté de l'abreuvoir, [x, z]. RUISSEAU_BAS le continue : une seule eau. */
export const RUISSEAU_HAUT: [number, number][] = [[5.5, -52], [2.2, -46.5], [4.8, -41], [1.4, -35.5], [4.2, -30.5], [3.6, -26], [0.9, -22.4], [2.2, -18.4], [4.0, -15.2], [2.2, -12.4], [1.6, -10], [1.8, -8.2], [1.83, -7.5], [1.85, RETENUE.z0], [1.88, RETENUE.z1], [1.92, -6.4], [1.95, -5.4], [1.95, -4.4], [1.95, -3.1]]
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
/** Le sol, avant le ruisseau, la cour et la terrasse. */
function sol(x: number, z: number): number {
  const n = -z
  let y = 0.2 * Math.pow(Math.max(0, n - 3), 1.15)                               // les prés montent vers le nord
  y += 0.07 * Math.max(0, x) * doux(-2, -8, z)                                    // et vers l'est, derrière l'enclos
  y += 0.12 * Math.max(0, -x - 9)                                                 // à gauche, une croupe
  y -= 0.17 * Math.max(0, z - 3) + 0.3 * Math.max(0, z - 26)                      // au sud, la pente vers la forêt, puis la mer
  y += (bruit(x + 13, z - 7, 6) - 0.5) * 1.1 * doux(4, 12, Math.hypot(x, z))
  const k = auLoin(x, z)
  return k > 0 ? y * (1 - k) + ile(x, z) * k : y
}
/** Le fil des deux ruisseaux : leur lit, leurs galets et l'eau suivent le même. Arrondi loin de l'abreuvoir ; à côté, les
 *  points exacts de la retenue. */
const [RH, RB] = [RUISSEAU_HAUT.findIndex(([, z]) => z >= -10), RUISSEAU_BAS.findIndex(([, z]) => z > 2)]
export const FIL_HAUT = [...adoucir(RUISSEAU_HAUT.slice(0, RH + 1), 0.7), ...RUISSEAU_HAUT.slice(RH + 1)]
export const FIL_BAS = [...RUISSEAU_BAS.slice(0, RB), ...adoucir(RUISSEAU_BAS.slice(RB), 0.7)]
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
  if (Math.hypot(x, z) < 62) {
    const d = Math.min(pres(FIL_HAUT, x, z)[0], pres(FIL_BAS, x, z)[0]), large = Math.max(doux(-9.5, -12, z), doux(2, 4, z))      // plus large loin de l'abreuvoir
    if (d < 1.1 && !(t > 0.5)) y -= 0.22 * Math.max(0, 1 - (d / 0.7) ** 2) * (1 - large) + 0.3 * (1 - doux(0.25, 1.1, d)) * large
  }
  return y
}
/** Les couleurs du terrain (charte des matières, README § 9 : nappes douces prises dans la palette). */
export function teinte(x: number, y: number, z: number, p: number, b: number): Color {
  const large = bruit(x + 40, z - 13, 7), b2 = large * 0.7 + b * 0.3
  // la cour, terre battue : son bord se fond dans l'herbe
  const cour = doux(0.3, 0.75, boite(x, z, -7.8, 0.6, -3.9, 2.0, 1.4) + (bruit(x - 5, z + 3, 2) - 0.5) * 0.5)
  const talus = boite(x, z, TERRASSE.x0 - 0.4, TERRASSE.x1 + 0.4, TERRASSE.z0 - 1.6, TERRASSE.z0 + 0.4, 0.5) > 0.5 && p > 0.5
  let c = talus ? nappe('terre', large, 1.6, 2.4) : pente(b2, p, [1.0, 1.3, 1.25, 1.7])       // le talus derrière l'enclos ; les prés
  if (cour > 0) c.lerp(nappe('terre', large * 0.6 + b * 0.4, 1.9, 2.6), cour)
  const k = auLoin(x, z)
  if (k > 0) { const [X, Z] = versIle(x, z); c = c.lerp(matiere(X, y + ALPAGE.y, Z, p, b), k) }  // au loin, les matières de l'île
  return lointain(c, Math.hypot(x, z + 4), 60, 240)
}
