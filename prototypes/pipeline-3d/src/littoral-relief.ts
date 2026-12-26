// Le relief du bord de mer (lot RP de la rive est, 21/12) : le ponton du port (port.ponton) et la crique de la plage
// est (foret.plage-est). Les deux lieux ont le même genre de sol : un ESTRAN (le sable que la mer découvre à marée
// basse, mouillé sous la laisse de haute mer), une côte qui monte en collines, la montagne au loin ; la mer monte et
// descend (src/eau.ts, Maree). Mesures communes avec l'atelier (atelier/objets/_ponton.py) : y = 0 le dessus des
// planches ; haute mer à -0,32 (le niveau du quai), basse mer à -1,35.
import { Color } from 'three'
import { lointain, nappe, pente, ton } from './matieres'
import { bruit, doux } from './relief'

export const EAU_HAUTE = -0.32
export const EAU_BASSE = -1.35
/** Les heures de la marée, celles du panneau (défi panneau-des-marees, version P5) : basse 10 h 30, haute 16 h. */
export const MAREE = { basse: 10.5, haute: 16, niveauBas: EAU_BASSE, niveauHaut: EAU_HAUTE }

/** Une montagne lointaine en (x, z), de hauteur h, de pente k. */
function pics(x: number, z: number, liste: [number, number, number, number][]): number {
  let y = 0
  for (const [px, pz, h, k] of liste) y = Math.max(y, h - k * Math.hypot(x - px, z - pz) + (bruit(x, z, 14) - 0.5) * h * 0.25)
  return Math.max(0, y)
}

/** La teinte commune (charte des matières, README § 9 : nappes douces prises dans la palette, comme aux grottes) :
 * sable mouillé (sous la laisse de haute mer), sable sec, herbe, terre puis pierre selon la pente, roche, neige. */
function teinteLittoral(x: number, y: number, z: number, p: number, b: number, chemin = false): Color {
  const large = bruit(x + 40, z - 13, 7)                                                   // de grandes taches (7 m)
  const loin = (k: Color) => lointain(k, Math.hypot(x, z))
  if (y < EAU_HAUTE - 0.02) return loin(p > 0.9 ? nappe('pierre', b, 0.4, 1.1) : nappe('sable', b * 0.6 + large * 0.4, 0, 1).lerp(ton('terre', 1.6), 0.3))   // l'estran, mouillé
  if (y < EAU_HAUTE + 0.35 && p < 0.9) return loin(nappe('sable', b, 2, 3))                // le sable sec, en haut de plage
  let k: Color
  if (y > 46) k = p > 1.6 ? ton('pierre', 2.2) : nappe('neige', large, 2, 3)              // la neige
  else if (y > 26) k = nappe('pierre', large, 1, 2)                                       // la roche
  else if (chemin) k = nappe('terre', b, 2.2, 2.8)                                         // le chemin : un ton de terre
  else {
    // herbe, terre puis pierre selon la pente (falaises de roche) ; en hauteur, l'herbe fonce d'un demi-ton
    k = pente(large * 0.7 + b * 0.3, p, [0.8, 1.05, 1.1, 1.45])
    if (y > 14) k.lerp(ton('herbe', 0.6), doux(14, 24, y) * 0.5 * (1 - doux(0.9, 1.2, p)))
  }
  return loin(k)
}

// ─── Le ponton du port ──────────────────────────────────────────────────────────────────────────────────────
// Le quai de pierre (ponton_quai) est à gauche, de x = -7 à -1,2 et de z = -6,5 à 4,2 ; il continue par le quai de bois du
// port (quai_bout, `BOIS`), avec le pavé derrière jusqu'à z = 8,4 ; le ponton part vers +x. La côte
// fait une baie : au-delà du quai, elle s'avance dans la mer de chaque côté. La terre monte derrière en collines.
export const PONTON = { x0: -1.2, quai: [-7.0, -1.2, -6.5, 8.4] as const }
/** Le quai de bois : de z0 à z1, le mur de pierre est derrière lui, à x = `mur`. */
export const BOIS = { z0: 4.2, z1: 8.4, mur: -3.17 }
/** La côte : pour chaque z, le x où commence l'estran. */
export const cotePonton = (z: number): number => (z > BOIS.z0 ? BOIS.mur : PONTON.x0) + 0.22 * Math.pow(Math.max(0, z > 0 ? z - PONTON.quai[3] : PONTON.quai[2] - z), 1.35)
/** La hauteur du fond (sable, roche) sous la mer ou sur la côte. */
export function hauteurPonton(x: number, z: number): number {
  const [qx0, qx1, qz0, qz1] = PONTON.quai
  const mur = z > BOIS.z0 ? BOIS.mur : qx1
  if (x > qx0 - 0.01 && x < mur + 0.01 && z > qz0 - 0.01 && z < qz1 + 0.01) {
    // sous le quai ; le long du mur (une maille du terrain) le sable, sinon le terrain dépasse du mur et cache la marée
    return x > mur - 0.45 || (x > BOIS.mur - 0.45 && z > BOIS.z0 - 0.45) ? -0.75 : -0.05
  }
  let s = x - cotePonton(z)
  if (s > 0) {
    // l'estran, en pente douce, puis le fond qui descend au large ; quelques creux et bancs de sable
    if (z > BOIS.z0) s = Math.max(0, s - (qx1 - BOIS.mur) * (1 - doux(BOIS.z0, BOIS.z1, z)))   // la plage passe sans marche devant le quai de bois
    const y = -0.6 - 0.12 * s - 0.6 * doux(9, 20, s) + (bruit(x, z, 3) - 0.5) * 0.25 * doux(0.5, 2, s)
    return Math.max(-3.2, z > BOIS.z0 - 0.4 && z < BOIS.z1 + 0.4 && x < qx1 ? Math.max(y, -0.56) : y)      // (le sable au pied des pieux du quai de bois)
  }
  // à terre : un haut de plage, puis la pente qui monte en collines, et la montagne au loin
  // (derrière le quai, la côte passe sans marche du mur de pierre au mur reculé)
  const d = -s + (z > BOIS.z0 ? (qx1 - BOIS.mur) * (1 - doux(BOIS.z0, BOIS.z1, z)) : 0)
  let y = -0.6 + 0.95 * doux(0, 2.5, d)
  y += 5.5 * doux(3, 22, d) * (0.6 + 0.8 * bruit(x, z, 9))
  y += 9 * doux(20, 70, Math.hypot(x + 10, z)) * bruit(x * 0.7, z, 20)
  y += pics(x, z, [[-95, -55, 70, 0.9], [-70, 40, 38, 0.75], [-120, -5, 45, 0.7], [-40, -110, 30, 0.6]])
  // derrière le quai, le sol se raccorde au pavé
  const pres = Math.min(doux(qx0 - 3, qx0, x), doux(qz0 - 3, qz0, z)) * (1 - doux(qz1, qz1 + 8, z))
  return y * (1 - pres) + 0.02 * pres
}
export const teintePonton = (x: number, y: number, z: number, pente: number, b: number): Color => teinteLittoral(x, y, z, pente, b)

// ─── La crique de la plage est ───────────────────────────────────────────────────────────────────────────────
// La mer est devant (+z), la terre derrière (-z). Une petite crique : une plage en arc entre deux avancées de rochers ;
// le débarcadère (plage_debarcadere) à gauche contre les rochers, le bateau des loutres le long de son côté gauche.
// Le chemin part de la plage à droite et monte à la lisière de la forêt (foret.lisiere), la montagne au fond.
/** La côte de la crique (z du haut de l'estran à marée haute) pour chaque x. */
export function cotePlage(x: number): number {
  const u = Math.abs(x)
  return -1.8 - 0.7 * Math.max(0, 1 - (x / 4.6) ** 2) + 5.5 * doux(4.4, 8.5, u + (x < 0 ? 0.3 : 0))
}
/** Le chemin vers la lisière : son x pour chaque z (il part de la plage en x ≈ 1,6 et monte en lacets doux). */
export const cheminPlage = (z: number): number => 1.6 + 0.9 * Math.sin((z + 4.5) * 0.35) * doux(-4.5, -9, z) + 0.12 * (-4.5 - z) * doux(-4.5, -12, z)
export const surCheminPlage = (x: number, z: number, marge = 0): boolean => z < -3.2 && z > -24 && Math.abs(x - cheminPlage(z)) < 0.5 + marge
export function hauteurPlage(x: number, z: number): number {
  const c = cotePlage(x), s = z - c
  const avancee = doux(4.2, 7, Math.abs(x))                                       // les avancées rocheuses
  if (s > 0) {
    const y = -0.38 - 0.5 * s - 0.8 * doux(6, 16, s) + (bruit(x, z, 2) - 0.5) * 0.1
    return Math.max(-3.2, y) + avancee * 1.2 * doux(0, -3, -s) * bruit(x, z, 1.5)
  }
  const d = -s
  let y = -0.38 + 0.55 * doux(0, 2.2, d)                                          // le haut de plage
  y += 0.6 * doux(2.2, 3.3, d)                                                    // le talus du haut de plage (les marches du chemin)
  y += 1.6 * doux(2.5, 9, d) * (0.7 + 0.6 * bruit(x, z, 5))                       // la pente de la lisière
  y += avancee * (1.8 + 1.4 * bruit(x, z, 2.2)) * doux(-0.5, 1.5, d + 1.2)        // les rochers des avancées
  y += 6 * doux(10, 40, d) * (0.5 + bruit(x, z, 11))                              // les collines de la forêt
  y += pics(x, z, [[25, -120, 72, 0.95], [-45, -130, 44, 0.8], [70, -95, 30, 0.6], [-90, -80, 26, 0.5]])
  if (surCheminPlage(x, z, 0.3)) y -= 0.12
  return y
}
export const teintePlage = (x: number, y: number, z: number, pente: number, b: number): Color => teinteLittoral(x, y, z, pente, b)
/** Là où la terre battue se peint (chemins.ts, cheminDoux) : au-dessus du sable sec, bords à peine irréguliers. */
export const terreDeLaPlage = (x: number, z: number): boolean => surCheminPlage(x, z, 0.3 * (bruit(x, z, 1.4) - 0.5)) && hauteurPlage(x, z) > EAU_HAUTE + 0.35
