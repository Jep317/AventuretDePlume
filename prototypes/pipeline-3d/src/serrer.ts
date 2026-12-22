// Le cadrage AU TÉLÉPHONE (22/12, critique CR5 : « Plume et ce qui se touche font quelques points »). Les vues sont
// réglées sur un ordinateur ; sur un téléphone couché (moins de 480 points de haut), les mêmes plans larges font une
// Plume de trente points. Plutôt qu'une seconde vue par lieu, la caméra (src/camera.ts) se rapproche d'elle-même
// quand l'enfant peut toucher : même direction de regard (la composition du lieu reste), l'œil avance juste ce qu'il
// faut pour que Plume soit assez grande, tant que Plume et tout ce qui se touchait dans la vue y restent. Rien n'est
// jamais effacé devant elle (règle du 21/12) : si un décor est sur le passage, l'œil avance moins.
// Seulement du calcul, sans page : essayé par outils/serrer-essai.ts.
import { Vector3 } from 'three'

/** En dessous de cette hauteur d'écran (points), c'est un téléphone couché. */
export const ECRAN_BAS = 480
/** La part de l'image (du centre au bord) où tiennent Plume et ce qui se touche : le bord reste aux boutons. */
const MARGE_X = 0.9, MARGE_Y = 0.84

export interface Serre {
  /** La vue demandée [œil, point visé]. */
  vue: number[]
  /** L'angle vertical (degrés) et la largeur / hauteur de l'image. */
  fov: number
  aspect: number
  /** Les pieds de Plume et sa hauteur (m). */
  pieds: Vector3
  taille: number
  /** Ce qui se touche (le milieu de chaque chose). Ce qui est déjà hors de la vue demandée ne compte pas. */
  points: Vector3[]
  /** La hauteur de Plume voulue (part de la hauteur de l'image) : on n'avance pas plus. */
  but: number
  /** La part de la hauteur de l'image couverte en bas (des boutons écrits) : rien d'utile ne s'y met. */
  couvert?: number
}

/**
 * La vue resserrée, ou null s'il n'y a rien à gagner (déjà assez près, ou Plume hors de la vue demandée).
 * À regard fixe, « tout tient dans l'image » s'écrit pour chaque point −k' (c − Z) ≤ a − X ≤ k (c − Z) (a : à droite, c :
 * devant, X et Z : le déplacement de l'œil) : le plus grand Z possible se lit directement, sans chercher.
 */
export function serrer({ vue, fov, aspect, pieds, taille, points, but, couvert = 0 }: Serre): number[] | null {
  const oeil = new Vector3().fromArray(vue), vise = new Vector3().fromArray(vue, 3)
  const n = vise.clone().sub(oeil).normalize()
  const droite = n.clone().cross(new Vector3(0, 1, 0)).normalize(), haut = droite.clone().cross(n)
  const t = Math.tan((fov * Math.PI) / 360), kx = t * aspect * MARGE_X, ky = t * MARGE_Y, kbas = t * Math.min(MARGE_Y, 0.95 - 2 * couvert)
  const repere = (p: Vector3) => { const d = p.clone().sub(oeil); return { a: d.dot(droite), b: d.dot(haut), c: d.dot(n) } }
  const voit = (q: { a: number; b: number; c: number }) => q.c > 0.1 && Math.abs(q.a) < t * aspect * q.c && Math.abs(q.b) < t * q.c
  const corps = [pieds, pieds.clone().setY(pieds.y + taille)].map(repere)
  if (!corps.every(voit)) return null
  const q = [...corps, ...points.map(repere).filter(voit)]
  /** `k` : du côté où f grandit (à droite, en haut) ; `l` : de l'autre (à gauche, en bas). */
  const borne = (f: (x: (typeof q)[number]) => number, k: number, l: number) => {
    const bas = Math.max(...q.map((x) => f(x) - k * x.c)), sommet = Math.min(...q.map((x) => f(x) + l * x.c))
    return { bas, sommet, z: (sommet - bas) / (k + l) }
  }
  const x = borne((p) => p.a, kx, kx), y = borne((p) => p.b, ky, kbas)
  const z = Math.min(x.z, y.z, corps[0].c - taille / (2 * t * but))
  if (z < 0.05 * corps[0].c) return null
  // De côté : au milieu de ce qui est possible. En hauteur : plutôt vers le haut (avancer le long d'un regard qui
  // descend mènerait l'œil au ras du sol ; et le paysage reste au-dessus de Plume).
  const ou = (e: { bas: number; sommet: number }, k: number, l: number, part: number) => { const a = e.bas + k * z, b = e.sommet - l * z; return a + (b - a) * part }
  const d = n.multiplyScalar(z).addScaledVector(droite, ou(x, kx, kx, 0.5)).addScaledVector(haut, ou(y, ky, kbas, 0.8))
  return [...oeil.add(d).toArray(), ...vise.add(d).toArray()]
}
