// Le relief de la rive ouest et du pont du moulin (lot PC), propre au lieu : la rivière qui serpente dans son
// vallon, descend un petit rapide en amont et file vers la mer en aval ; la rive ouest qui monte vers le village
// (premier plan) et en colline derrière le moulin ; la rive est plus haute, en pente boisée ; au loin les
// collines, la montagne du Grand Sapin et sa lanterne, la mer. Près du pont, le terrain garde les mesures
// des objets de l'atelier (atelier/objets/_riviere.py : berges à y = 0, eau à -1,6, haut des berges à |x| = 5,4).
import { Color } from 'three'
import { lointain, nappe, pente, ton } from './matieres'
import { doux, bruit, talus } from './relief'
import { lit, TRACE } from './ruisseau'
import { retoucherBerge, surSentierBerge } from './berge-relief'

export const EAU = -1.6
export const MER = -4.0
export const VOIE_Z = -0.45
export const PASSE_Z = 0.86, PASSE_H = 0.35

/** Où naît la rivière : sur le flanc de la montagne du Grand Sapin, d'où elle descend en cascades. */
export const SOURCE_Z = -98

/** La ligne de la rivière : son milieu en x pour chaque z (droite sous le pont, elle serpente ailleurs, et
 *  remonte en amont vers le flanc de la montagne du Grand Sapin). */
export function centre(z: number): number {
  if (z < -7) {
    const u = -z - 7
    return -3.0 * doux(0, 10, u) + 4.6 * doux(9, 20, u) - 3.4 * doux(19, 30, u) + 2.2 * doux(30, 40, u) + 15 * doux(36, 91, u) + 1.5 * Math.sin(u * 0.22) * doux(40, 55, u)
  }
  if (z > 7) { const u = z - 7; return 3.4 * doux(0, 12, u) - 4.6 * doux(12, 26, u) + 3.0 * doux(26, 40, u) - 1.5 * doux(40, 55, u) }
  return 0
}
/** La largeur de l'eau : elle s'amincit en montant vers la source. */
export const largeur = (z: number): number =>
  (7.8 + 1.4 * Math.sin(z * 0.23 + 1) * doux(7, 12, Math.abs(z))) * (1 - 0.72 * doux(-30, -95, z))

/** Les rapides : [z, hauteur de la marche] ; en amont ils se rapprochent et grandissent (cascades). */
export const RAPIDES: [number, number][] = [[16, 0.4], [28, 0.45], [-11, 0.55], [-21, 0.6], [-31, 0.65], [-43, 0.8], [-52, 1.2], [-59, 1.6], [-66, 2.0], [-72, 2.4], [-78, 2.8], [-84, 3.2], [-90, 3.6], [-95, 3.0]]
/** Le niveau de l'eau : plat sous le pont, par marches (les rapides) vers l'amont, et la pente vers la mer en aval. */
export function niveau(z: number): number {
  let n = EAU
  for (const [zr, h] of RAPIDES) {
    if (zr < 0) n += h * doux(zr + 0.7, zr - 0.7, z)
    else n -= h * doux(zr - 0.7, zr + 0.7, z)
  }
  n += 0.02 * Math.max(0, -z - 9) - 0.045 * Math.max(0, z - 9)
  return Math.max(MER - 0.05, n)
}

// ─── Les chemins des piétons : ils arrivent au passage du pont (z = 0,86, 25 cm plus haut que la voie) ──────────
/** Le chemin de la rive ouest (vient de la place, devant à gauche) ; celui de la rive est (part vers l'aval). */
const cheminOuest = (x: number): number => PASSE_Z + 5.4 * doux(6, 25, -x)            // jusqu'à Mirabou (x ≈ -27)
const VILLAGE = { x: -31, z: 0.1 }
const cheminEst = (x: number): number => PASSE_Z + 3.0 * Math.pow(Math.max(0, (x - 5.5) / 9), 1.5)
export function surChemin(x: number, z: number, marge = 0): boolean {
  const w = 0.55 + marge + 0.08 * Math.sin(x * 2.1)
  return (x < -5.2 && x > -27.5 && Math.abs(z - cheminOuest(x)) < w) || (x > 5.2 && Math.abs(z - cheminEst(x)) < w)
}

/** Le sentier des grottes (lot CR7) : il quitte le chemin du village derrière le wagon du petit train à l'arrêt, passe la
 *  voie et monte dans la colline, à gauche du moulin. */
export const SENTIER_GROTTES: [number, number][] = [[-12.6, 2.1], [-12.5, -1.8], [-11.5, -5], [-11.0, -9], [-12.4, -13], [-15.4, -16.4], [-16.6, -19.6], [-18.4, -22.4], [-19.6, -24.4]]
/** Le ruisseau qui descend des grottes au jardin des mots, à gauche du moulin. */
export const RUISSEAU = lit(TRACE.map(([x, z, , y]) => [x, y, z]), 0.5, 1.6, { ouverts: 4 })
/** Les petits ponts : là où le sentier des grottes, puis le chemin du village, passent l'eau : [x, z, sens de la marche, longueur]. */
export const PONTS_RUISSEAU: [number, number, number, number][] = [[-14.65, -15.55, 0.72, 2.6], [-17.9, 4.55, 1.95, 4.4]]
export function surSentierGrottes(x: number, z: number, marge = 0): boolean {
  if (x > -7 || x < -21 || z > 2.6 || z < -26) return false
  const w = 0.42 + marge + 0.07 * Math.sin(z * 2.3)
  return SENTIER_GROTTES.slice(1).some(([bx, bz], i) => {
    const [ax, az] = SENTIER_GROTTES[i], dx = bx - ax, dz = bz - az
    const t = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)))
    return Math.hypot(x - ax - t * dx, z - az - t * dz) < w
  })
}

/** Le gros rocher derrière le moulin (passage de Gribouille, src/cascade.ts), et le petit sentier qui y va depuis celui
 *  des grottes. Rien de haut ne pousse devant (`devantRocher`). */
export const ROCHER = { x: -9.3, z: -6.9, lacet: -0.55 }
/** Sa roche (demi-largeur, hauteur), et la pente dont elle est la coupe : le terrain monte derrière elle (pas du côté du moulin). */
export const BUTTE = { L: 2.35, H: 2.15 }
const PIED = { ...ROCHER, x: ROCHER.x - 0.42 * Math.sin(ROCHER.lacet), z: ROCHER.z - 0.42 * Math.cos(ROCHER.lacet) }
export const penteDuRocher = (x: number, z: number): number => talus(x, z, PIED, { l: 0.6, gorge: 0.7, ...BUTTE, cote: 3.2, loin: [3.5, 9] }) * doux(-5.6, -7.6, z)
/** Là où cette pente se voit de près : le sol y est lisse à la lumière. */
export const presDuRocher = (x: number, z: number): boolean => Math.hypot(x - ROCHER.x, z - ROCHER.z) < 9
const SENTIER_CASCADE: [number, number][] = [[-11.4, -5.0], [-10.3, -5.4], [-9.55, -6.3], [-9.2, -7.4]]
const surSentierCascade = (x: number, z: number, marge = 0): boolean => x > -12 && x < -8 && z > -8 && z < -4 && SENTIER_CASCADE.slice(1).some(([bx, bz], i) => {
  const [ax, az] = SENTIER_CASCADE[i], dx = bx - ax, dz = bz - az
  const t = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)))
  return Math.hypot(x - ax - t * dx, z - az - t * dz) < 0.34 + marge + 0.05 * Math.sin((x + z) * 3)
})
export const devantRocher = (x: number, z: number): boolean => Math.hypot(x - ROCHER.x, z - ROCHER.z) < 2.2 || surSentierCascade(x, z, 0.7)

// ─── Les zones gardées planes (là où sont posés les objets de l'atelier) ──────────────────────────
const boite = (x: number, z: number, x0: number, x1: number, z0: number, z1: number, m = 2.5) =>
  Math.min(doux(x0 - m, x0, x), 1 - doux(x1, x1 + m, x), doux(z0 - m, z0, z), 1 - doux(z1, z1 + m, z))
/** Des replats de plus, [x0, x1, z0, z1], qu'une page ajoute AVANT de monter le monde (les quais du petit train) ; vide
 *  partout ailleurs : le terrain des autres pages ne change pas. */
export const REPLATS: [number, number, number, number][] = []
/** Là où rien ne pousse (sous les quais), même forme ; vide ailleurs. */
export const NUS: [number, number, number, number][] = []
export const surNu = (x: number, z: number): boolean => NUS.some(([x0, x1, z0, z1]) => x > x0 && x < x1 && z > z0 && z < z1)
export const surReplat = (x: number, z: number): boolean => REPLATS.some(([x0, x1, z0, z1]) => x > x0 && x < x1 && z > z0 && z < z1)
function plat(x: number, z: number): number {
  return Math.max(
    ...REPLATS.map(([x0, x1, z0, z1]) => boite(x, z, x0, x1, z0, z1, 8)),
    boite(x, z, -9, 9, -2.2, 2.6),                       // les deux têtes du pont
    boite(x, z, -10, -3.5, -7, 1),                       // le moulin, la pile de planches
    boite(x, z, VILLAGE.x - 8, VILLAGE.x + 6, VILLAGE.z - 5, VILLAGE.z + 16, 4), // Mirabou, au bout du chemin
    boite(x, z, -60, 60, VOIE_Z - 1.1, VOIE_Z + 1.1, 2.0), // la voie du petit train (en tranchée dans les collines)
  )
}

/** Le sol hors de la rivière, avant que les berges l'entaillent. */
function sol(x: number, z: number): number {
  let y = 0
  if (x < 0) {
    y += 6.5 * doux(-8, -24, z) * (0.7 + 0.6 * bruit(x, z, 9))     // la colline derrière le moulin, en amont
    y += 1.8 * doux(3, 16, z) * doux(-6, -14, x)                    // vers le village : le chemin descend au pont
    y += 3.5 * doux(-22, -40, x)
  } else {
    y += 4.5 * doux(7, 18, x) * (0.8 + 0.5 * bruit(x, z, 8))        // la rive est, plus haute, en pente boisée
    y += 3.5 * doux(-5, -20, z) * doux(4, 10, x)
    y -= 1.2 * doux(8, 26, z) * doux(4, 12, x)                      // elle s'abaisse vers la mer, en aval
  }
  y += (bruit(x + 40, z, 7) - 0.5) * 1.4
  // un peu plus loin, des collines rondes partout
  const r = Math.hypot(x, z + 10)
  y += 7 * doux(30, 70, r) * bruit(x, z, 22)
  // les montagnes, au fond (vers l'amont) : la montagne du Grand Sapin à droite, plus haute
  y += montagnes(x, z)
  // l'île : elle descend à la mer en aval, et sur les côtés au loin
  y -= 0.32 * Math.max(0, z - 30) * doux(20, 40, z)
  y -= 0.25 * Math.max(0, Math.abs(x) - 150)
  const p = plat(x, z)
  return y * (1 - p) + penteDuRocher(x, z)
}

export const SOMMET = { x: 45, z: -115, y: 72 }
/** Les montagnes du fond (repère de la rive ouest) ; reprises par la halte de la rive est (halte-relief.ts). */
export function montagnes(x: number, z: number): number {
  const pics: [number, number, number, number][] = [[SOMMET.x, SOMMET.z, 74, 0.95], [-50, -125, 42, 0.8], [0, -95, 22, 0.6], [-115, -80, 30, 0.55], [120, -70, 28, 0.5], [100, -130, 48, 0.8]]
  let y = 0
  for (const [px, pz, h, k] of pics) {
    const d = Math.hypot(x - px, z - pz)
    y = Math.max(y, h - k * d + (bruit(x, z, 14) - 0.5) * h * 0.25)
  }
  return Math.max(0, y)
}

/** La hauteur du terrain partout : le sol, entaillé par la rivière (berges à 45°, lit en creux). */
export function hauteur(x: number, z: number): number {
  const k = doux(SOURCE_Z - 1, SOURCE_Z + 3, z)                      // au-delà de la source : plus de lit
  if (k <= 0) return sol(x, z)
  const c = centre(z), d = Math.abs(x - c), demi = (largeur(z) / 2) * k, n = Math.min(niveau(z), sol(c, z) - 0.9)
  const pres = doux(6, 10, Math.abs(z))                              // près du pont, la berge est nette
  const lit = n - 0.1 - 0.75 * (1 - (d / demi) ** 2)
  if (d < demi) return lit
  const berge = n - 0.05 + (d - demi) * (1 - 0.35 * pres) + (bruit(x, z, 2) - 0.5) * 0.5 * pres
  let s = sol(x, z)
  // le chemin monte de 30 cm en arrivant sur le passage surélevé du pont
  if (surChemin(x, z, 0.1)) s += (PASSE_H - 0.05) * doux(9, 5.6, Math.abs(x))
  return RUISSEAU.creuser(x, z, retoucherBerge(x, z, Math.min(s, berge), n))     // la berge aux saules et le débarcadère (lot RS)
}

const surUnChemin = (x: number, z: number): boolean => surChemin(x, z) || surSentierBerge(x, z) || surSentierGrottes(x, z) || surSentierCascade(x, z)
/** Là où la terre des chemins se voit (chemins.ts) : ni dans l'eau, ni sur les galets de la rive. */
export function terreBattue(x: number, z: number): boolean {
  return surUnChemin(x, z) && !(Math.abs(x - centre(z)) < largeur(z) / 2 + 1.2 && hauteur(x, z) < niveau(z) + 0.4)
}

/** Les couleurs du terrain (charte des matières, README § 9 : nappes douces prises dans la palette, comme aux grottes). */
export function teinte(x: number, y: number, z: number, p: number, b: number, avecChemins = true): Color {
  const c = centre(z), d = Math.abs(x - c), n = niveau(z)
  const large = bruit(x + 40, z - 13, 7)                                                 // de grandes taches (7 m)
  if (y < MER + 0.6 && z > 25) return lointain(nappe('sable', b, 1.5, 2.5), Math.hypot(x, z))   // la plage, vers la mer
  if (d < largeur(z) / 2 + 0.05 && y < n) return y < n - 0.5 ? ton('pierre', 0.4) : nappe('terre', b, 0.4, 1)   // le lit
  if (y < n + 0.4 && d < largeur(z) / 2 + 1.2) return nappe('pierre', b, 1.6, 2.4)       // les galets au bord de l'eau
  const [dr, eau] = RUISSEAU.pres(x, z)
  if (dr < 1.2 && y < eau + 0.12) return nappe('pierre', b, 1.4, 2.2)                     // le lit du ruisseau
  let k: Color
  if (y > 46) k = p > 1.6 ? ton('pierre', 2.2) : nappe('neige', large, 2, 3)              // la neige
  else if (y > 28) k = nappe('pierre', large, 1, 2)                                       // la roche
  else if (avecChemins && surUnChemin(x, z)) k = nappe('terre', b, 2.2, 2.8)      // les chemins : un ton de terre
  else {
    // herbe, terre puis pierre selon la pente ; en hauteur, l'herbe fonce d'un demi-ton ; les berges nues près de l'eau
    const pres = d < largeur(z) / 2 + 4 ? 0.25 : 0
    k = pente(large * 0.7 + b * 0.3, penteDuRocher(x, z) > 0.1 ? Math.min(p, 0.3) : p + pres, [0.85, 1.15, 1.2, 1.6])          // (la pente du gros rocher est d'herbe : sa roche est la sienne)
    if (y > 14) k.lerp(ton('herbe', 0.6), doux(14, 24, y) * 0.5 * (1 - doux(0.9, 1.2, p)))
  }
  return lointain(k, Math.hypot(x + 6, z - 8))
}
