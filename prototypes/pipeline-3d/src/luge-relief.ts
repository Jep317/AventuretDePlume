// Le relief de la descente en luge (22/12), propre au lieu. On descend vers -z : u = -z est le chemin vers le bas.
//   - en haut, la combe qui garde la neige, au pied du sommet (la Grande Lanterne est derrière, au-dessus) ;
//   - la piste serpente dans un creux bordé de talus ; à gauche le flanc de la montagne monte, à droite il plonge vers
//     la vallée : on voit loin, jusqu'à la mer ;
//   - la neige finit au ruisseau (le tremplin l'enjambe) ; dessous, les prés en fleurs ;
//   - en bas, le village au bord de l'eau, puis la mer et le large.
import { Color, Vector3 } from 'three'
import { COULOIR, LONGUEUR, RUISSEAU, TREMPLIN } from './luge-course'
import { lointain, nappe, pente, ton } from './matieres'
import { bruit, doux } from './relief'

const HAUT = 80
export const MER_Y = -9
export const SOMMET = { x: -34, z: 150, y: 150 }
/** Le village : le milieu de sa place, et sa hauteur. */
export const VILLAGE = { x: 6, z: -(LONGUEUR + 40), y: -4.4 }
/** Où la neige s'arrête (m vers le bas). */
export const NEIGE = RUISSEAU - 1

/** Le milieu de la piste à u : elle serpente, et finit droit. */
export const milieu = (u: number): number => (10 * Math.sin(u / 31) + 4 * Math.sin(u / 17 + 1)) * doux(-10, 60, u) * (1 - doux(LONGUEUR - 70, LONGUEUR + 10, u))
const serre = (u: number) => Math.hypot(1, (milieu(u + 0.5) - milieu(u - 0.5)))
/** La hauteur de la piste au milieu, sans ruisseau ni tremplin : raide en haut, douce en bas, avec de longues vagues. */
function profil(u: number): number {
  if (u < 0) return HAUT - u * 0.36
  if (u > LONGUEUR) return VILLAGE.y * doux(LONGUEUR, VILLAGE.z * -1 - 12, u)
  return HAUT * Math.pow(1 - u / LONGUEUR, 1.3) + 0.7 * Math.sin(u / 9) * doux(10, 50, u) * (1 - doux(200, 225, u)) + 0.5 * Math.sin(u / 11) * doux(262, 280, u) * (1 - doux(300, 325, u))
}
function montagne(x: number, z: number): number {
  const d = Math.hypot(x - SOMMET.x, z - SOMMET.z)
  let y = SOMMET.y - 0.62 * Math.max(0, d - 6) + (bruit(x, z, 16) - 0.5) * 22 * doux(6, 26, d)
  for (const [px, pz, h, k] of [[-150, -60, 92, 0.62], [-190, -230, 70, 0.55], [170, 60, 84, 0.6], [230, -120, 60, 0.5], [-120, 90, 110, 0.7]]) {
    y = Math.max(y, h - k * Math.hypot(x - px, z - pz) + (bruit(x, z, 18) - 0.5) * h * 0.3)
  }
  return y
}

/** Le sol partout. */
export function hauteur(x: number, z: number): number {
  const u = -z, e = (x - milieu(u)) / serre(u), a = Math.abs(e)
  const bas = doux(LONGUEUR - 80, LONGUEUR + 4, u), base = profil(u)
  // le creux de la piste, ses talus
  let y = base + 0.018 * Math.min(a, 4) ** 2 + 0.95 * doux(2.7, 4.6, a) * (1 - bas * 0.85)
  // à gauche le flanc monte ; à droite il plonge vers la vallée ; en bas tout s'adoucit
  const loin = Math.max(0, a - 5)
  y += (e < 0 ? 0.3 * loin - 0.0012 * loin * loin * (loin < 125 ? 1 : 0) : -0.42 * Math.max(0, loin - 3) * doux(0, 14, loin)) * (1 - bas)
  y += (bruit(x, z, 9) - 0.45) * 3.2 * doux(4.6, 13, a) * (1 - 0.7 * bas) + (bruit(x + 9, z, 2.6) - 0.5) * 0.5 * doux(3.4, 6, a)
  y = Math.max(y, montagne(x, z))
  // la vallée, les collines basses de l'île, la rive
  const plage = doux(VILLAGE.z * -1 + 16, VILLAGE.z * -1 + 44, u)
  const plaine = VILLAGE.y + (bruit(x, z, 40) - 0.35) * 15 * doux(26, 80, Math.hypot(x - VILLAGE.x, (z - VILLAGE.z) * 0.8))
  y = Math.max(y, plaine)
  y = y * (1 - plage) + (MER_Y - 3) * plage
  // l'eau aussi à l'est, au loin
  const est = doux(150, 230, x - u * 0.12)
  y = y * (1 - est) + (MER_Y - 3) * est
  // le ruisseau qui traverse, et le tremplin de neige juste avant
  const r = u - RUISSEAU - ruisseauX(x)
  y -= 1.7 * (1 - doux(1.5, 3.6, Math.abs(r)))
  if (a < 4) y += 0.75 * doux(TREMPLIN.de - 7, TREMPLIN.de, u) * (1 - doux(TREMPLIN.de, TREMPLIN.de + 0.6, u)) * (1 - doux(2.6, 3.8, a))
  return y
}
/** Le ruisseau ondule : de combien il s'écarte de RUISSEAU à x (nul sur la piste). */
export const ruisseauX = (x: number): number => { const d = x - milieu(RUISSEAU); return 2.6 * Math.sin(d / 9) * doux(4, 14, Math.abs(d)) }

/** La piste sous la luge (sans le creux du ruisseau). */
export function piste(u: number, ecart: number): Vector3 {
  const x = milieu(u), pente = milieu(u + 0.5) - milieu(u - 0.5), l = Math.hypot(1, pente)
  // à droite quand on descend (vers -z) : +x
  const X = x + ecart / l, Z = -u + (ecart * pente) / l
  return new Vector3(X, hauteur(X, Z), Z)
}
/** Où va la piste à u : une direction dans le plan du sol. */
export const cap = (u: number): Vector3 => new Vector3(milieu(u + 0.5) - milieu(u - 0.5), 0, -1).normalize()
/** L'écart au milieu de la piste (m, + à droite). */
export const ecartDe = (x: number, z: number): number => (x - milieu(-z)) / serre(-z)
export const couloirA = (u: number, c: number): Vector3 => piste(u, c * COULOIR)

/** Combien il y a de neige ici (0 à 1) : tout en haut, puis des plaques. */
export function neige(x: number, z: number): number {
  const u = -z + (bruit(x, z, 5) - 0.5) * 22 * doux(3, 7, Math.abs(ecartDe(x, z)))
  return 1 - doux(NEIGE - 1, NEIGE + 1.5, u)
}
/** Les couleurs du terrain (charte des matières, README § 9). */
export function teinte(x: number, y: number, z: number, p: number, b: number): Color {
  const large = bruit(x + 40, z - 13, 9), u = -z, a = Math.abs(ecartDe(x, z))
  let c: Color
  if (neige(x, z) > 0.5) {
    c = p > 1.25 ? nappe('pierre', b, 1, 2) : nappe('neige', large * 0.75 + b * 0.25, 1.7, 3)
    if (a < 2.6 && u > -4) c = nappe('neige', b, 2.4, 3)                            // la piste, neige lisse et claire
  } else if (u > LONGUEUR + 52 && y < MER_Y + 2.2) c = nappe('sable', b, 1.4, 2.6)
  else if (y > 74 + (large - 0.5) * 12) c = p > 1.2 ? ton('pierre', 2) : nappe('neige', large, 2, 3)
  else {
    c = pente(large * 0.7 + b * 0.3, p, [0.9, 1.15, 1.15, 1.6])
    if (a < 2.4 && u > NEIGE && u < LONGUEUR + 12) c.lerp(ton('herbe', 3), 0.45)      // l'herbe rase de la piste
  }
  if (Math.abs(u - RUISSEAU - ruisseauX(x)) < 3.3) c = nappe('pierre', b, 1.4, 2.4)
  return lointain(c, Math.abs(x), 60, 240)
}
