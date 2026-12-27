// Le relief de la halte de la rive est (lot RE de la rive est, 21/12), propre au lieu (src/relief.ts commun) :
// une clairière haute et plate où la voie du petit train finit au butoir ; derrière le quai (nord) la pente monte
// doucement vers la forêt puis la montagne du Grand Sapin, qu'on voit en entier ; à l'est la lisière, un cran
// plus haut (sortie du haut des grottes) ; à l'ouest le terrain plonge vers la vallée de la rivière du moulin
// (on la voit couler en bas) ; au sud il descend vers la mer. Un ruisseau descend de la lisière, longe le quai
// par derrière, passe sous la voie (un petit pont de pierre) et tombe vers la vallée.
// Repère : celui des objets (atelier/objets/_halte.py) : voie le long de x, axe en z = -0,45, butoir en x = 1,5,
// quai au nord de la voie ; le sol de la clairière en y = 0. Le même lointain que la rive ouest : la halte est en
// x = +OX du repère de la rive ouest (riviere-relief.ts), à la hauteur de la voie.
import { Color } from 'three'
import { lointain, nappe, pente, ton } from './matieres'
import { bruit, doux, talus } from './relief'
import { poserRondins, surRondins, type Rondins } from './rondins'
import { montagnes, SOMMET as SOMMET_RIVIERE } from './riviere-relief'

const OX = 28
export const VOIE_Z = -0.45
export const MER = -9
const RIVIERE_Y = -7
/** La lisière (lieu foret.lisiere) : un replat plus haut, à l'est. */
export const LISIERE = { x: 14.5, z: -4, y: 2.4 }
/** La sortie du haut des grottes (scene/halte.decor.json, objet lisiere_sortie) et la butte boisée dont elle est la coupe : elle
 *  monte derrière la roche et retombe au ruisseau. */
const SORTIE_GROTTES = { x: 15.3, z: -6.6, lacet: -0.15 }
const butteSortie = (x: number, z: number): number => talus(x, z, SORTIE_GROTTES, { l: 0.5, gorge: 1.0, L: 2.7, H: 2.2, cote: 4.4, loin: [2.6, 6] }) * doux(10.6, 12.4, x)
/** Dans la bouche, le sol reste celui du replat (1), sans remonter avec la pente. */
function dansLaSortie(x: number, z: number): number {
  const dx = x - SORTIE_GROTTES.x, dz = z - SORTIE_GROTTES.z, c = Math.cos(SORTIE_GROTTES.lacet), s = Math.sin(SORTIE_GROTTES.lacet), d = -(dx * s + dz * c)
  return (1 - doux(0.65, 1, Math.abs(dx * c - dz * s))) * doux(-0.4, 0, d) * (1 - doux(1.2, 1.8, d))
}
/** Là où la butte se voit de près : le sol y est lisse à la lumière. */
export const presDeLaSortie = (x: number, z: number): boolean => Math.hypot(x - SORTIE_GROTTES.x, z - SORTIE_GROTTES.z) < 8
/** Le sommet de la montagne du Grand Sapin (la Grande Lanterne), dans le repère de la halte. */
export const SOMMET = { x: SOMMET_RIVIERE.x - OX, z: SOMMET_RIVIERE.z }
/** Le chalet de l'alpage (nord-est) et l'observatoire (nord-nord-ouest), vus à la longue-vue. */
const ALPAGE = { x: 52, z: -49 }
export const OBSERVATOIRE = { x: -6, z: -46 }

/** La rivière du moulin, en bas à l'ouest : son milieu en x pour chaque z. */
export const riviereX = (z: number): number => -31 + 3 * Math.sin(z * 0.045) + 2 * Math.sin(z * 0.11 + 1)
export const riviereLargeur = (z: number): number => 7 + 1.2 * Math.sin(z * 0.07)
export const riviereNiveau = (z: number): number => RIVIERE_Y - 0.02 * Math.max(0, z) - 0.03 * Math.max(0, z - 30) + 0.025 * Math.max(0, -z - 10)

/** Le ruisseau : de la lisière, derrière le quai, sous le pont de la voie (en x = PONT.x), vers la vallée. */
/** Le pont de pierre (atelier/objets/halte_pont.py) : son milieu, sa demi-longueur, le passage des piétons (z0 à z1, dessus y) et
 *  le niveau de l'eau sous l'arche. Tout près, le ruisseau s'élargit et son lit se creuse. */
export const PONT = { x: -12, demi: 2.75, z0: 0.44, z1: 1.42, y: 0.05, eau: -1.45 }
export const RUISSEAU: [number, number][] = [[19.5, -11.5], [16, -9.6], [11, -8.6], [6, -7.4], [0, -7.0], [-6, -6.4], [-10.5, -4.8], [-12, -2.4], [PONT.x, -0.45], [-12.2, 1.6], [-14, 4.4], [-17.5, 7.5], [-22, 10.5], [riviereX(13) + 3, 13]]

// ─── Les chemins ─────────────────────────────────────────────────────────────────────────────────
/** Les chemins (polylignes [x, z]) : vers le pont (ouest, le long de la voie), vers le débarcadère (sud-ouest,
 *  en descendant), vers la lisière (est, en montant), de la lisière vers la plage est (sud), et (lot JR) le chemin
 *  de berge vers la passerelle des castors, en amont. */
export const CHEMINS: Record<string, [number, number][]> = {
  pont: [[1.8, 0.7], [-4, 0.75], [-10, 0.8], [-17, 0.9], [-21, 1.4], [-24, 3.0]],
  debarcadere: [[-7, 0.85], [-9.5, 3.2], [-13, 6.2], [-18, 9.3], [-23.5, 11.8]],
  lisiere: [[1.8, 0.7], [3.4, -0.6], [6.5, -1.6], [9.5, -2.6], [12.5, -3.4]],
  plage: [[15.5, -2], [17, 2], [18.5, 7], [20, 13], [22, 22], [24, 34]],
  // Lot JR : le chemin de berge vers la passerelle des castors (amont), après le pont, par-dessus la voie (voie_passage), en descendant vers la rivière.
  passerelle: [[-15.5, 0.9], [-15.8, -1.5], [-17.5, -3.2], [-20.5, -6.5], [-23.5, -10.5], [-26, -15], [-28, -20]],
  // 24/12 : le sentier de la forêt (vers l'alpage) quitte celui de la lisière avant le grand chêne et les rochers des
  // grottes, passe le ruisseau sur des rondins et monte vers les arbres ; celui de l'observatoire part entre la rampe
  // du quai et le poteau, passe l'eau de même, puis monte en lacets (les mêmes que CHEMIN, observatoire-relief.ts).
  foret: [[9.5, -2.6], [10.3, -4.2], [10.0, -6.2], [9.5, -8.24], [9.0, -10.3], [9.9, -12.8], [13, -15.4], [17, -17.4], [21.4, -18.9], [24, -24]],
  observatoire: [[2.3, 0.4], [2.7, -1.8], [3.1, -3.6], [2.7, -5.2], [2.5, -7.17], [2.2, -9.2], [1.2, -11.6], [-0.2, -14.4], [-0.6, -18], [-1.6, -22], [-1.4, -25.6], [-3, -28.6], [-2.8, -31.6], [-4.1, -34.4], [-3, -37], [-4.2, -39.4], [-4.6, -41.4]],
}
/** Les passerelles de rondins sur le ruisseau (src/rondins.ts) : celle de la forêt, celle de l'observatoire. */
const PASSERELLES: Record<'foret' | 'observatoire', Rondins> = {
  foret: { x: 9.5, z: -8.24, lacet: 1.81 },
  observatoire: { x: 2.5, z: -7.17, lacet: 1.64 },
}
function distSegment(x: number, z: number, a: [number, number], b: [number, number]): [number, number] {
  const dx = b[0] - a[0], dz = b[1] - a[1], L2 = dx * dx + dz * dz
  const t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / L2))
  return [Math.hypot(x - a[0] - t * dx, z - a[1] - t * dz), t]
}
/** Distance à une polyligne, et la position le long (indice du segment + t). */
export function distLigne(x: number, z: number, l: [number, number][]): [number, number] {
  let best = Infinity, s = 0
  for (let i = 0; i < l.length - 1; i++) { const [d, t] = distSegment(x, z, l[i], l[i + 1]); if (d < best) { best = d; s = i + t } }
  return [best, s]
}
export function surChemin(x: number, z: number, marge = 0): boolean {
  for (const l of Object.values(CHEMINS)) if (distLigne(x, z, l)[0] < 0.5 + marge + 0.06 * Math.sin(x * 2.3 + z)) return true
  return false
}

// ─── Les zones gardées planes ────────────────────────────────────────────────────────────────────
const boite = (x: number, z: number, x0: number, x1: number, z0: number, z1: number, m = 2.5) =>
  Math.min(doux(x0 - m, x0, x), 1 - doux(x1, x1 + m, x), doux(z0 - m, z0, z), 1 - doux(z1, z1 + m, z))
/** La clairière de la halte et la voie (y = 0) ; le replat de la lisière (y = LISIERE.y). */
const plat = (x: number, z: number) => Math.max(boite(x, z, -7, 5.5, -4.6, 2.6), boite(x, z, -21, 2.5, VOIE_Z - 1.0, VOIE_Z + 1.0, 1.6))
const platLisiere = (x: number, z: number) => boite(x, z, LISIERE.x - 3.2, LISIERE.x + 3.4, LISIERE.z - 2.4, LISIERE.z + 3.2, 2.2)

/** Le sol avant les entailles (rivière, ruisseau). */
function sol(x: number, z: number): number {
  let y = 0
  y += 1.6 * doux(-4.5, -12, z) + 0.12 * Math.max(0, -z - 12) * doux(-30, 10, x)     // derrière le quai : ça monte vers la forêt
  y += 3.2 * doux(5, 13, x) * doux(6, -2, z)                                       // l'est : la lisière, un cran plus haut
  y += 2.5 * doux(-6, -16, z) * doux(12, 20, x)                                    // la pente boisée au-dessus de la lisière
  y -= 7.5 * doux(-12, -28, x)                                                    // l'ouest : la vallée de la rivière
  y -= 1.4 * doux(3, 14, z) + 0.13 * Math.max(0, z - 14)                           // le sud : vers la mer
  y += (bruit(x + 11, z - 3, 6) - 0.5) * 1.3
  // les collines rondes autour, et la colline de l'observatoire
  const r = Math.hypot(x, z + 20)
  y += 8 * doux(35, 80, r) * bruit(x, z, 20)
  y += 16 * (1 - doux(0, 34, Math.hypot(x - OBSERVATOIRE.x, z - OBSERVATOIRE.z)))
  // les montagnes du fond (le même lointain que la rive ouest)
  y += 0.72 * montagnes(x + OX, z)                                                 // plus bas qu'à la rive ouest : la halte est déjà en hauteur
  y -= 0.3 * Math.max(0, Math.abs(x) - 170)
  const p = plat(x, z), q = platLisiere(x, z)
  y = (y * (1 - p)) * (1 - q) + q * LISIERE.y
  // les replats lointains où sont posés l'alpage et l'observatoire
  for (const r of REPLATS) { const k = 1 - doux(r.r, r.r + 9, Math.hypot(x - r.x, z - r.z)); if (k > 0) y = y * (1 - k) + r.y * k }
  return y
}
/** Les replats de l'alpage et de l'observatoire : leur hauteur est celle du terrain en leur milieu (calculée une fois). */
const REPLATS: { x: number; z: number; r: number; y: number }[] = []
for (const [c, r, h] of [[ALPAGE, 7, 0], [OBSERVATOIRE, 5, 0]] as const) REPLATS.push({ x: c.x, z: c.z, r, y: sol(c.x, c.z) + h })

/** Le niveau d'eau du ruisseau à la position s le long de RUISSEAU (il descend toujours). */
const niveauxRuisseau: number[] = (() => {
  const n: number[] = []
  RUISSEAU.forEach(([x, z], i) => {
    let y = sol(x, z) - 0.25
    if (i > 0) y = Math.min(y, n[i - 1] - 0.05)
    if (x === PONT.x) y = Math.min(y, PONT.eau)
    n.push(y)
  })
  return n
})()
export function niveauRuisseau(s: number): number {
  const i = Math.min(RUISSEAU.length - 2, Math.floor(s)), t = s - i
  return niveauxRuisseau[i] + (niveauxRuisseau[i + 1] - niveauxRuisseau[i]) * t
}
export const LARGEUR_RUISSEAU = 0.55
/** Sa largeur en un point : il s'étale sous le pont. */
const presDuPont = (x: number, z: number): number => 1 - doux(1.8, 4.2, Math.hypot(x - PONT.x, z - 0.1))
export const largeurRuisseau = (x: number, z: number): number => LARGEUR_RUISSEAU + 1.0 * presDuPont(x, z)

/** Le remblai de la voie à l'ouest du pont : au bord de la vallée, elle reste de niveau jusqu'à son dernier rail. */
const remblai = (x: number, z: number): number => x > PONT.x ? -Infinity : -0.02 - 0.72 * Math.max(0, Math.hypot(Math.max(0, Math.abs(z - 0.2) - 1.9), 2.2 * Math.max(0, -22.8 - x)) - 0.4 * bruit(x, z, 2))

/** Le milieu de chaque passerelle et la hauteur de ses rives : celle du sol en moyenne, au moins 35 cm au-dessus de l'eau. */
const RIVES: [number, number, number][] = Object.values(PASSERELLES).map((p) => {
  const c = Math.cos(p.lacet) * 1.8, s = -Math.sin(p.lacet) * 1.8
  return [p.x, p.z, Math.max((sol(p.x - c, p.z - s) + sol(p.x + c, p.z + s)) / 2, niveauRuisseau(distLigne(p.x, p.z, RUISSEAU)[1]) + 0.35)]
})

/** Le vrai sommet près d'un point (le plus haut du terrain à `r` mètres autour) : la Grande Lanterne y est posée. */
export function sommet(x0: number, z0: number, r = 25): { x: number; z: number; y: number } {
  let b = { x: x0, z: z0, y: -Infinity }
  for (let x = x0 - r; x <= x0 + r; x += 1) for (let z = z0 - r; z <= z0 + r; z += 1) { const y = hauteur(x, z); if (y > b.y) b = { x, z, y } }
  return b
}

/** La hauteur du terrain partout : le sol, entaillé par la rivière en bas et par le ruisseau. */
export function hauteur(x: number, z: number): number {
  let y = sol(x, z) + butteSortie(x, z)
  y += (LISIERE.y - y) * dansLaSortie(x, z)
  // de part et d'autre d'une passerelle, les deux rives se rapprochent d'une même hauteur
  for (const [px, pz, h] of RIVES) { const d = Math.hypot(x - px, z - pz); if (d < 3.6) y += (h - y) * 0.7 * (1 - doux(1.9, 3.6, d)) }
  // la rivière, dans la vallée
  const dr = Math.abs(x - riviereX(z)), demi = riviereLargeur(z) / 2, nr = riviereNiveau(z)
  if (dr < demi) y = Math.min(y, nr - 0.1 - 0.7 * (1 - (dr / demi) ** 2))
  else y = Math.min(y, nr - 0.05 + (dr - demi) * 0.9 + 0.12 * Math.max(0, dr - demi - 14) ** 2 + (bruit(x, z, 2) - 0.5) * 0.4)   // la vallée s'ouvre en s'éloignant
  if (dr > demi) y = Math.max(y, remblai(x, z))
  // le ruisseau ; sous le pont, une petite grève de chaque côté de l'eau, puis des berges plus raides
  const [d0, s] = distLigne(x, z, RUISSEAU), k = presDuPont(x, z)
  const n = niveauRuisseau(s), w = largeurRuisseau(x, z) / 2, d = d0 < w ? d0 : w + Math.max(0, d0 - w - 0.2 * k)
  if (d < w) y = Math.min(y, n - 0.06 - 0.12 * (1 - (d / w) ** 2))
  else y = Math.min(y, n + 0.02 + (d - w) * (0.75 + 0.35 * k) + 0.2 * Math.max(0, d - w - 3) ** 2)
  return Math.max(y, MER - 3)
}

/** Les couleurs du terrain (charte des matières, README § 9 : nappes douces prises dans la palette, comme aux grottes). */
/** Là où la terre battue se peint (chemins.ts, cheminDoux) : les chemins, sauf dans l'eau et sur ses galets. */
export function terreBattue(x: number, z: number): boolean {
  if (!surChemin(x, z)) return false
  const y = hauteur(x, z), [d, s] = distLigne(x, z, RUISSEAU)
  return !(d < largeurRuisseau(x, z) / 2 + 0.25 + 0.2 * presDuPont(x, z) && y < niveauRuisseau(s) + 0.15)
    && !(Math.abs(x - riviereX(z)) < riviereLargeur(z) / 2 + 1.2 && y < riviereNiveau(z) + 0.5)
}
export function teinte(x: number, y: number, z: number, p: number, b: number, avecChemins = true): Color {
  const large = bruit(x + 40, z - 13, 7)                                                 // de grandes taches (7 m)
  if (y < MER + 0.7 && z > 30) return lointain(nappe('sable', b, 1.5, 2.5), Math.hypot(x, z))   // la plage
  const dr = Math.abs(x - riviereX(z))
  if (dr < riviereLargeur(z) / 2 + 0.05 && y < riviereNiveau(z)) return nappe('terre', b, 0.4, 1)
  if (dr < riviereLargeur(z) / 2 + 1.2 && y < riviereNiveau(z) + 0.5) return nappe('pierre', b, 1.6, 2.4)
  const [d, s] = distLigne(x, z, RUISSEAU)
  if (d < largeurRuisseau(x, z) / 2 + 0.25 + 0.2 * presDuPont(x, z) && y < niveauRuisseau(s) + 0.15) return nappe('pierre', b, 1.3, 2.1)   // les galets du ruisseau
  let k: Color
  if (y > 46) k = p > 1.6 ? ton('pierre', 2.2) : nappe('neige', large, 2, 3)
  else if (y > 28) k = nappe('pierre', large, 1, 2)
  else if (avecChemins && surChemin(x, z)) k = nappe('terre', b, 2.2, 2.8)
  else {
    k = pente(large * 0.7 + b * 0.3, butteSortie(x, z) > 0.1 ? Math.min(p, 0.3) : p, [0.85, 1.15, 1.2, 1.6])
    if (y > 14) k.lerp(ton('herbe', 0.6), doux(14, 24, y) * 0.5 * (1 - doux(0.9, 1.2, p)))
  }
  return lointain(k, Math.hypot(x, z - 10))
}

/** Les passerelles entre leurs rives. */
export const RONDINS = { foret: poserRondins(PASSERELLES.foret, hauteur), observatoire: poserRondins(PASSERELLES.observatoire, hauteur) }

/** Le quai de la halte, et le sol où Plume pose les pieds (le quai, sa rampe à l'est, sinon le terrain) : commun à la
 *  rive est et au lendemain de la tempête. */
export const QUAI = { x0: -5, x1: 1, z0: -2.6, z1: -1.0, y: 0.32 }
export function solDeLaHalte(x: number, z: number): number {
  if (x >= QUAI.x0 && x <= QUAI.x1 && z >= QUAI.z0 && z <= QUAI.z1) return QUAI.y
  if (x > QUAI.x1 && x < 2.2 && z > -2.2 && z < -1.3) return QUAI.y * (1 - (x - QUAI.x1) / 1.2) + Math.max(0, hauteur(x, z)) * ((x - QUAI.x1) / 1.2)
  if (Math.abs(x - PONT.x) < PONT.demi && z > PONT.z0 - 0.1 && z < PONT.z1 + 0.1) return PONT.y          // le passage des piétons, sur le pont
  return surRondins(Object.values(RONDINS), x, z, hauteur(x, z))
}
