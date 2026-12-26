// Le relief du sommet de la montagne du Grand Sapin, où se fait la fête (lot FD1, 24/12), propre au lieu. Repère : l'origine est
// le milieu du plateau (sommet-place.ts), la caméra regarde vers -z, c'est-à-dire vers le SUD de l'île. Trois niveaux :
//   - la BUTTE de la Grande Lanterne, au fond, à laquelle mènent des marches ;
//   - la COUR, plate (y = 0) : la table à gauche, l'estrade à droite ;
//   - le PALIER où débouche le sentier, un peu plus bas, au fond à gauche ;
// et des bosses de roche et de neige au bord. À plus de 16 m, TOUT est l'île (sur-ile.ts) : ne rien y inventer.
import { Color } from 'three'
import { matiere } from './ile-relief'
import { nappe, pente } from './matieres'
import { bruit, doux } from './relief'
import { ARRIVEE, PLATEAU } from './sommet-place'
import { surIle } from './sur-ile'

export const ILE = surIle(PLATEAU)
export const LANTERNE = { x: 0, z: -3.4, y: 0.6 }
export const PALIER = (([x, z]) => ({ x, z, y: -0.45 }))(ILE.depuisIle(...ARRIVEE))
/** Les marches de la butte : [z du nez, hauteur du dessus], de bas en haut (x au milieu : celui de la Lanterne). */
export const MARCHES: [number, number][] = [[-0.15, 0.2], [-0.5, 0.4], [-0.85, 0.6]]
export const LARGEUR_MARCHES = 1.9
/** Au-delà de ce rayon, le terrain est celui de l'île ; monterIle s'arrête un peu avant (les deux se recouvrent). */
export const BORD = 17
export const trouDansLIle = (x: number, z: number): boolean => Math.hypot(x - PLATEAU.en[0], z - PLATEAU.en[1]) < BORD - 1.6

/** De 0 (le milieu du plateau) à 1 (son bord). */
export const auBord = (x: number, z: number): number => Math.hypot(x / PLATEAU.rx, z / PLATEAU.rz)
/** Le chemin des pieds : du palier à la cour, puis aux marches. */
export const PAS: [number, number][] = [[PALIER.x, PALIER.z], [-4.9, -2.3], [-3.0, -0.6], [-0.6, 0.6], [0, 0.4]]
export function pres(l: [number, number][], x: number, z: number): number {
  let d = Infinity
  for (let i = 0; i < l.length - 1; i++) {
    const [ax, az] = l[i], dx = l[i + 1][0] - ax, dz = l[i + 1][1] - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)))
    d = Math.min(d, Math.hypot(x - ax - t * dx, z - az - t * dz))
  }
  return d
}
/** Le sol du sommet. */
export function hauteur(x: number, z: number): number {
  const r = auBord(x, z), d = Math.hypot(x, z)
  // la cour, plate au milieu ; des bosses de roche au bord, plus hautes au nord-est et au sud-ouest
  let y = (bruit(x + 11, z - 4, 2.6) - 0.35) * 1.5 * doux(0.78, 1.1, r) * (1 - doux(1.3, 1.9, r))
  // la butte de la Lanterne
  const b = Math.hypot(x - LANTERNE.x, (z - LANTERNE.z) * 1.05)
  y += (LANTERNE.y - y) * (1 - doux(2.35, 3.15, b))
  // le palier du sentier, et le passage qui en monte
  const p = Math.hypot(x - PALIER.x, z - PALIER.z)
  y += (PALIER.y - y) * (1 - doux(1.1, 2.6, p))
  const loin = doux(9, BORD - 2, d) * doux(0.95, 1.25, r)
  return y * (1 - loin) + ILE.hauteur(x, z) * loin - 0.5 * doux(BORD - 0.9, BORD, Math.max(Math.abs(x), Math.abs(z)))
}
/** Les couleurs : une herbe rase et pelée au milieu, la roche et la neige au bord, puis les matières de l'île. */
export function teinte(x: number, y: number, z: number, p: number, b: number): Color {
  const r = auBord(x, z), large = bruit(x + 31, z + 8, 3.2)
  const c = p > 0.55 ? nappe('pierre', large, 1.3, 2.3) : pente(large * 0.6 + b * 0.4, p, [1.4, 1.9, 1.5, 2.1])
  if (p < 0.55) c.lerp(nappe('pierre', b, 1.8, 2.5), 0.75 * doux(0.5, 0.68, large) + 0.25)
  const passe = 1 - doux(0.35, 0.8, pres(PAS, x, z) + (b - 0.5) * 0.4)
  c.lerp(nappe('terre', b, 2.2, 2.8), 0.85 * passe)
  c.lerp(nappe('neige', large, 2.2, 3), doux(0.52, 0.66, bruit(x - 7, z + 19, 2.2) + 0.45 * doux(0.72, 1.2, r) - 0.25) * (1 - passe) * (1 - doux(0.9, 1.4, p)))
  const loin = doux(8, 12, Math.hypot(x, z))
  if (loin > 0) { const [X, Z] = ILE.versIle(x, z); c.lerp(matiere(X, y + PLATEAU.y, Z, p, b), loin) }
  return c
}
