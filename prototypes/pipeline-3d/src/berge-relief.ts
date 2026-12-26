// La berge aux saules (lot RS, solution C du pont : le radeau des écureuils), dans le monde de la rivière
// (src/riviere-relief.ts) : en aval du pont, sur la rive ouest, la berge descend en pente douce jusqu'à une grève
// de galets au ras de l'eau (le chantier du radeau) ; en face, sur la rive est, une encoche dans la berge pour le
// débarcadère et son escalier. Deux sentiers : de la rive ouest (chemin du pont) jusqu'à la grève, et du débarcadère
// jusqu'au chemin de l'est (vers la halte). Ce fichier ne connaît pas la rivière : riviere-relief.ts lui passe le
// niveau de l'eau (pas d'import circulaire).
import { doux } from './relief'

/** Les repères du lieu (scene/berge.decor.json les reprend). */
export const BERGE = {
  /** le milieu du chantier, sur la grève (rive ouest) */
  chantier: { x: -3.3, z: 11.8 },
  /** le haut de l'escalier du débarcadère (rive est) ; le ponton descend vers l'ouest */
  debarcadere: { x: 7.9, z: 12.9 },
  /** la grève : du pied de la pente (x0) jusqu'à l'eau, entre z0 et z1 */
  greve: { x0: -4.4, z0: 9.6, z1: 13.8 },
}

const fenetre = (a0: number, a1: number, b0: number, b1: number, v: number) => doux(a0, a1, v) * (1 - doux(b0, b1, v))

/** Retouche la hauteur `y` du terrain près de la berge aux saules et du débarcadère (`n` : le niveau de l'eau en z). */
export function retoucherBerge(x: number, z: number, y: number, n: number): number {
  if (z < 8 || z > 16) return y
  const g = BERGE.greve
  // la grève, au ras de l'eau (10 cm au-dessus), puis une pente douce (24°) qui remonte vers l'ouest
  const w = fenetre(g.z0 - 1.2, g.z0, g.z1, g.z1 + 1.2, z) * doux(-10, -8.3, x) * (1 - doux(-2.4, -1.9, x))
  if (w > 0) {
    const cible = n + 0.1 + Math.max(0, g.x0 - x) * 0.45 + 0.04 * Math.sin(x * 3 + z * 2)
    // au bord de l'eau, la grève ne monte jamais au-dessus du lit (on garde l'eau là où elle est)
    y = x > -2.6 ? Math.min(y, y + w * (cible - y)) : y + w * (cible - y)
  }
  // l'encoche du débarcadère : le terrain s'abaisse sous le ponton et suit l'escalier
  const d = BERGE.debarcadere
  const k = fenetre(d.z - 0.9, d.z - 0.55, d.z + 0.55, d.z + 0.9, z) * fenetre(d.x - 2.6, d.x - 2.2, d.x + 0.1, d.x + 0.5, x)
  if (k > 0) {
    const cible = n - 0.25 + Math.max(0, x - (d.x - 1.2)) * 1.6
    y = Math.min(y, y + k * (cible - y))
  }
  return y
}

/** Les deux sentiers de la berge (couleur de terre battue dans la teinte du terrain). */
export function surSentierBerge(x: number, z: number): boolean {
  // rive ouest : du chemin du pont (x ≈ -7, z ≈ 1,5) jusqu'à la grève (x ≈ -4,6, z ≈ 10,4), en descendant la pente
  if (z > 1.2 && z < 11 && x < -3) {
    const u = (z - 1.2) / (11 - 1.2), cx = -7.2 + 2.6 * u + 0.5 * Math.sin(u * 5)
    if (Math.abs(x - cx) < 0.42 + 0.05 * Math.sin(z * 3)) return true
  }
  // rive est : du haut de l'escalier jusqu'au chemin de l'est
  const d = BERGE.debarcadere
  if (z > 2.2 && z < d.z + 0.2 && x > 6) {
    const u = (d.z - z) / (d.z - 2.2), cx = d.x + 0.3 + 3.6 * u * u
    if (Math.abs(x - cx) < 0.4 + 0.05 * Math.sin(z * 3)) return true
  }
  return false
}
