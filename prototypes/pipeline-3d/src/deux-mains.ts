// Tenir un objet léger qui passe de main en main (né avec la casquette de Barnabé) : l'objet suit son propre chemin, et les
// mains vont à lui, une par une ou les deux. À appeler après vivre() : chaque main part de là où le corps la porte, et
// `k` (0 à 1) dose le trajet. Pour un objet lourd à deux prises, voir porter.ts.
import { Quaternion, Vector3 } from 'three'
import type { Cote, Personnage } from './personnage'

/** Une main vers un point du monde : `paume` et `doigts` sont des directions dans le repère du personnage. `hautCoude` : de combien
 *  le coude monte (négatif : il descend) ; à lever pour passer par-dessus un bord (un tiroir). */
export function mainVers(b: Personnage, cote: Cote, point: Vector3, paume: Vector3, doigts: Vector3, k: number, hautCoude = -0.65): void {
  if (k <= 0.001) return
  const libre = b.mainLibre(cote), s = k * k * (3 - 2 * k)
  const la = b.duMonde(point.clone()).addScaledVector(paume, -b.fiche.mains[cote].demiEpaisseur)
  const repere = new Quaternion().slerpQuaternions(libre.repere, b.repereMain(doigts, paume), s)
  // Le coude s'ouvre un peu sur le côté et vers le bas : l'avant-bras ne rentre pas dans le ventre.
  const pole = libre.coude.clone().lerp(new Vector3(cote === 'L' ? 0.75 : -0.75, hautCoude, -0.1), s).normalize()
  b.poserMain(cote, libre.centre.clone().lerp(la, s), repere, pole)
  b.racine.updateMatrixWorld(true)
}

/** Les ailes (ou les bras) jointes devant soi, pour un passage large comme le corps : le pont des piétons, le portillon de l'aire
 *  de jeux. `k` : 0 libre, 1 jointes. À appeler à chaque image, après vivre(). */
export function joindreAiles(b: Personnage, k: number): void {
  if (k <= 0.001) return
  for (const c of ['L', 'R'] as const) {
    const x = c === 'L' ? 1 : -1
    mainVers(b, c, b.versMonde(new Vector3(x * 0.07, 0.38, 0.3)), new Vector3(0, 0, -1), new Vector3(-x, 0.3, 0.2).normalize(), k, -2)
  }
}

/** Une main sur le côté d'un objet rond de rayon `rayon` (mètres du monde), tenu devant soi en `centre`. */
export function mainAuCote(b: Personnage, cote: Cote, centre: Vector3, rayon: number, k: number): void {
  if (k <= 0.001) return
  const x = cote === 'L' ? 1 : -1, e = b.racine.scale.x || 1
  const cl = b.duMonde(centre.clone())
  // Un peu en deçà du plus large : les paumes serrent, les bouts des doigts dépassent devant.
  const p = cl.add(new Vector3(x * 0.94, 0, -0.34).multiplyScalar(rayon / e))
  mainVers(b, cote, b.versMonde(p), new Vector3(-x * 0.94, 0, 0.34), new Vector3(-x * 0.2, 0.1, 0.97), k)
}
