// Le relief de la forêt des Murmures (lot MF du chapitre « Là-haut », 22/12), propre au lieu (src/relief.ts commun) :
// une pente boisée qui monte de la lisière (en bas, au sud, y = 0) vers l'alpage (en haut, au nord-est). Le sentier
// y grimpe en lacets ; à droite, un ruisseau descend en petites cascades (une suite de vasques et de marches) et le
// sentier du haut le passe sur une passerelle de rondins avant de sortir vers l'alpage. À gauche, de l'autre côté
// d'un ravin, une butte où se dresse l'arbre de la cabane des écureuils ; plus loin à gauche, le terrain plonge vers
// la vallée où dort le lac du barrage et son île (voie B). Au fond, au-dessus des arbres, la montagne du Grand
// Sapin et sa Grande Lanterne (règle du relief de Jérémie : des niveaux, de l'eau qui coule, la montagne au fond).
// Repère propre (pas celui de la halte) : x vers l'est, -z vers le haut de la pente.
import type { Color } from 'three'
import { lointain, nappe, pente, ton } from './matieres'
import { bruit, doux } from './relief'
import { poserRondins, surRondins } from './rondins'

/** Le sentier en lacets, du bas (sortie vers la lisière) au haut (sortie vers l'alpage), [x, z]. */
export const CHEMIN: [number, number][] = [
  [1.5, 13], [1.8, 6.5], [0, 3.2], [-5.5, 0.6], [-7, -1.4], [-5.8, -3.4], [4.0, -7.6], [5.4, -9.6], [4.2, -11.6],
  [-5.0, -15.6], [-6.4, -18], [-5.2, -20.2], [3.5, -24.4], [7.2, -27.4], [10.5, -29.6], [13.6, -31.6], [16.5, -35.5], [18.5, -42],
]
/** Le ruisseau, de la source (en haut) jusqu'en bas, [x, z]. */
export const RUISSEAU: [number, number][] = [[15, -52], [13.4, -44], [11.8, -36], [10.5, -29.6], [10.2, -24], [10.0, -18], [9.6, -12], [9.4, -6], [9.0, 0], [8.4, 6], [7.6, 12], [6.6, 19]]
/** La passerelle de rondins : là où le sentier du haut passe le ruisseau. */
export const PASSERELLE = { x: 10.5, z: -29.6, lacet: 0.581 }
/** La butte de la cabane des écureuils, de l'autre côté du ravin (à gauche). */
export const BUTTE = { x: -21, z: -21 }
/** Le vieux jardin caché (le passage de Caramel, src/jardin-cache.ts) : un replat de l'autre côté du ravin, en face du
 *  premier lacet de gauche ; le ravin y est plus creux et plus étroit, on voit le jardin sans pouvoir y aller. */
export const JARDIN = { x: -20, y: 3.6, z: -4.5 }
/** Là où rien de haut ne pousse : le jardin, et ce qu'on en voit depuis le sentier. */
export const vueDuJardin = (x: number, z: number) => Math.hypot(x - JARDIN.x, z - JARDIN.z) < 5.4 || (x > -17 && x < -5 && z > -8 && z < 4)
/** Le lac du barrage, loin en bas à gauche (voie B : son île et le vieux fanal). */
export const LAC = { x: -128, z: 26, r: 38, y: -30 }
export const ILE = { x: -122, z: 22 }
/** La Grande Lanterne : le sommet de la montagne du Grand Sapin, au fond. */
export const SOMMET = { x: 28, z: -205 }

/** Le bord du lac n'est pas un rond : son rayon selon la direction (une anse, une avancée). */
export function rayonLac(x: number, z: number): number {
  const a = Math.atan2(z - LAC.z, x - LAC.x)
  return LAC.r * (1 + 0.16 * Math.sin(2 * a + 0.7) + 0.09 * Math.sin(3 * a - 1.2) + 0.05 * Math.sin(5 * a + 2))
}
/** La piste sous les fougères (le passage de Roussette, src/terrier.ts) : l'entrée du terrier, au-dessus du premier lacet ;
 *  d'où l'on part sur le sentier, et par où passent les traces. */
export const PISTE = { x: -0.8, z: -9.9 }
export const DEPART_PISTE: [number, number] = [-2.6, -4.85]
export const TRACES: [number, number][] = [[-2.3, -5.7], [-1.75, -6.5], [-1.95, -7.4], [-1.2, -8.1], [-0.85, -8.55]]
/** Là où rien ne pousse au hasard : les traces, l'entrée, et ce qui les cacherait depuis le sentier. */
export const surPiste = (x: number, z: number): boolean => Math.hypot(x - PISTE.x, z - PISTE.z) < 1.9 || distLigne(x, z, [DEPART_PISTE, ...TRACES])[0] < 1.0
/** La balançoire des écureuils (24/12, src/balancoire-monte.ts) : d'où et jusqu'où va le siège, et à combien de lui passe le
 *  panier qui fait contrepoids (vers la droite quand on monte). Du deuxième bout droit du sentier jusqu'après le dernier lacet. */
export const BALANCOIRE = { bas: [0.9, -8.3] as [number, number], haut: [5.6, -27.6] as [number, number], ecart: 1.3 }
/** Là où rien ne pousse : sous les deux lianes, et aux deux bouts (les roues) ; `gauche` : plus large de ce côté pour ce
 *  qui est haut (la caméra monte par là). */
export function surBalancoire(x: number, z: number, marge = 0, gauche = 1.0): boolean {
  const { bas, haut, ecart } = BALANCOIRE, dx = haut[0] - bas[0], dz = haut[1] - bas[1], l = Math.hypot(dx, dz), ux = dx / l, uz = dz / l
  const px = x - bas[0], pz = z - bas[1], s = px * ux + pz * uz, d = px * -uz + pz * ux
  return s > -2.2 - marge && s < l + 2.2 + marge && d > -gauche - marge && d < ecart + 1.0 + marge
}
/** L'atelier de Noisette et Moka (jeu annexe 3, src/machine-monde.ts) : sa terrasse sur le dos de la butte, juste devant
 *  l'arbre de la cabane ; elle regarde vers le sentier. Sa hauteur : juste au-dessus du plus haut du sol qu'elle couvre. */
export const ATELIER = { x: -17.1, z: -20.6, lacet: Math.PI / 2, y: () => HAUT_ATELIER ??= Math.max(...[-24, -22.5, -21, -19.5, -18].flatMap((z) => [-18, -17, -16].map((x) => hauteur(x, z)))) + 0.14 }
let HAUT_ATELIER: number | undefined
/** Rien ne pousse à travers les planches, ni (ce qui est haut) devant l'œil qui les regarde. */
export const surAtelier = (x: number, z: number, haut = true): boolean => (x > -19.2 && x < -14.2 && z > -25.6 && z < -16.2) || (haut && x >= -14.2 && x < -6 && Math.abs(z - ATELIER.z) < 4.2)
/** Son panneau de bois, au bord du sentier : [x, z, lacet]. */
export const PANNEAU_ATELIER: [number, number, number] = [3.0, -4.9, -0.12]
const sp = (t: number, w = 2) => (t + Math.sqrt(t * t + w * w)) / 2           // une rampe adoucie (0 avant, t après)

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
/** Un point d'une polyligne à la position s (indice du segment + t). */
export function aLaPosition(l: [number, number][], s: number): [number, number] {
  const i = Math.max(0, Math.min(l.length - 2, Math.floor(s))), t = Math.min(1, s - i)
  return [l[i][0] + (l[i + 1][0] - l[i][0]) * t, l[i][1] + (l[i + 1][1] - l[i][1]) * t]
}
export const surChemin = (x: number, z: number, marge = 0): boolean => distLigne(x, z, CHEMIN)[0] < 0.6 + marge
export const surRuisseau = (x: number, z: number, marge = 0): boolean => distLigne(x, z, RUISSEAU)[0] < LARGEUR_RUISSEAU / 2 + marge

function montagnes(x: number, z: number): number {
  const pics: [number, number, number, number][] = [[SOMMET.x, SOMMET.z, 72, 0.62], [-45, -225, 50, 0.55], [105, -190, 44, 0.55], [-120, -170, 30, 0.5], [170, -230, 58, 0.6]]
  let y = 0
  for (const [px, pz, h, k] of pics) y = Math.max(y, h - k * Math.hypot(x - px, z - pz) + (bruit(x, z, 14) - 0.5) * h * 0.25)
  return Math.max(0, y)
}

/** Le sol, avant le sentier et le ruisseau. */
function sol(x: number, z: number): number {
  const ouest = doux(-14, -40, x)                                                  // à gauche, la pente tourne vers la vallée du lac
  let y = (0.42 * sp(8 - z) - 0.3 * sp(-36 - z, 4)) * (1 - 0.8 * ouest)            // la pente de la forêt ; plus douce en haut (l'alpage)
  y -= 0.55 * sp(-16 - x, 3)                                                       // la descente vers la vallée du lac
  y -= 2.6 * Math.exp(-(((x + 13.5) / 3.2) ** 2)) * doux(14, 0, z)                 // le ravin entre le sentier et la butte
  y += 3.2 * (1 - doux(2, 9, Math.hypot(x - BUTTE.x, z - BUTTE.z)))               // la butte de la cabane
  y += (JARDIN.y - y) * (1 - doux(4.4, 7.6, Math.hypot(x - JARDIN.x, z - JARDIN.z)))      // le replat du jardin
  y -= 2.8 * Math.exp(-(((x + 13) / 1.5) ** 4)) * doux(4, -1, z) * doux(-13, -8, z)       // devant lui, le ravin se creuse
  y += 3.5 * doux(14, 24, x) * doux(10, -6, z)                                     // à droite, une crête boisée au-delà du ruisseau
  y += (bruit(x + 7, z - 11, 7) - 0.5) * 1.4
  y += 10 * doux(60, 120, Math.hypot(x, z + 20)) * bruit(x, z, 26)                 // les collines autour
  y += montagnes(x, z)
  y -= 0.25 * Math.max(0, z - 30)                                                  // vers le sud, l'île descend à la mer
  // la vallée du lac : un fond presque plat, et le lac creusé dedans
  const dl = Math.hypot(x - LAC.x, z - LAC.z), rl = rayonLac(x, z)
  y = Math.max(y, LAC.y + 0.6 + (0.1 + 0.25 * bruit(x, z, 30)) * Math.max(0, dl - rl))      // les rives remontent en collines douces
  if (dl < rl + 6) y = Math.min(y, LAC.y + 0.6 + (dl - rl) * 0.25)
  const di = Math.hypot(x - ILE.x, z - ILE.z)
  if (di < 9) y = Math.max(y, LAC.y - 1.2 + 0.9 * (1 - di / 9))          // le haut-fond sous l'île (l'île est un objet : rien ne se voit hors voie B)
  return y
}

/** La hauteur du sentier à la position s : celle du sol sur sa ligne, lissée (pas de marche brusque). */
const hautsChemin: number[] = (() => {
  const n: number[] = []
  for (let i = 0; i < CHEMIN.length; i++) n.push(sol(...CHEMIN[i]))
  return n
})()
export function hautChemin(s: number): number {
  const [x, z] = aLaPosition(CHEMIN, s)
  const i = Math.max(0, Math.min(CHEMIN.length - 2, Math.floor(s))), t = Math.min(1, s - i)
  // la ligne entre les points, plus un peu du sol réel (les petites bosses du bruit), pour ne pas paraître tirée au cordeau
  return (hautsChemin[i] + (hautsChemin[i + 1] - hautsChemin[i]) * t) * 0.7 + sol(x, z) * 0.3
}

// ─── Le ruisseau : des vasques à plat et des marches (les petites cascades) ───────────────────────────
export const LARGEUR_RUISSEAU = 0.9
const PAS_R = 0.25, MARCHE = 2.6
/** Les points du ruisseau tous les 25 cm, avec leur position s le long de RUISSEAU. */
export const POINTS_RUISSEAU: { x: number; z: number; s: number; d: number }[] = (() => {
  const out: { x: number; z: number; s: number; d: number }[] = []
  let d = 0
  for (let i = 0; i < RUISSEAU.length - 1; i++) {
    const [x0, z0] = RUISSEAU[i], [x1, z1] = RUISSEAU[i + 1], L = Math.hypot(x1 - x0, z1 - z0), n = Math.ceil(L / PAS_R)
    for (let k = 0; k < n; k++) out.push({ x: x0 + (x1 - x0) * (k / n), z: z0 + (z1 - z0) * (k / n), s: i + k / n, d: d + (L * k) / n })
    d += L
  }
  const [x, z] = RUISSEAU[RUISSEAU.length - 1]
  out.push({ x, z, s: RUISSEAU.length - 1, d })
  return out
})()
/** Le niveau de l'eau en continu (toujours en descente), puis par vasques : chaque vasque est au niveau de son bout aval. */
const niveaux = (() => {
  const c: number[] = []
  POINTS_RUISSEAU.forEach((p, i) => { let y = sol(p.x, p.z) - 0.3; if (i > 0) y = Math.min(y, c[i - 1] - 0.01); c.push(y) })
  const vasque = POINTS_RUISSEAU.map((p) => Math.floor(p.d / MARCHE))
  const fin = new Map<number, number>()
  vasque.forEach((v, i) => fin.set(v, c[i]))
  return { vasque, niveau: vasque.map((v) => fin.get(v)!) }
})()
/** Les vasques : pour chacune, l'indice de son premier et de son dernier point, et son niveau. */
export const VASQUES: { i0: number; i1: number; y: number }[] = (() => {
  const out: { i0: number; i1: number; y: number }[] = []
  niveaux.vasque.forEach((v, i) => { const d = out[out.length - 1]; if (d && niveaux.vasque[d.i0] === v) d.i1 = i; else out.push({ i0: i, i1: i, y: niveaux.niveau[i] }) })
  return out
})()
/** Le niveau de l'eau au point du ruisseau le plus proche de la position s. */
export function niveauRuisseau(s: number): number {
  let best = 0, e = Infinity
  // les points sont rangés par s : une recherche par dichotomie
  let a = 0, b = POINTS_RUISSEAU.length - 1
  while (b - a > 1) { const m = (a + b) >> 1; if (POINTS_RUISSEAU[m].s < s) a = m; else b = m }
  for (const i of [a, b]) { const d = Math.abs(POINTS_RUISSEAU[i].s - s); if (d < e) { e = d; best = i } }
  return niveaux.niveau[best]
}

/** La hauteur du terrain partout : le sol, le banc du sentier taillé dans la pente, le lit du ruisseau. */
export function hauteur(x: number, z: number): number {
  let y = sol(x, z)
  // le sentier : un banc à plat en travers, raccordé à la pente
  const [dc, sc] = distLigne(x, z, CHEMIN)
  if (dc < 3) { const k = 1 - doux(0.75, 2.6, dc); y = y * (1 - k) + hautChemin(sc) * k }
  // le ruisseau : son lit creusé, des berges qui montent vite
  const [d, s] = distLigne(x, z, RUISSEAU)
  const n = niveauRuisseau(s), w = LARGEUR_RUISSEAU / 2
  if (d < w) y = Math.min(y, n - 0.08 - 0.16 * (1 - (d / w) ** 2))
  else y = Math.min(y, n + 0.02 + (d - w) * 0.9 + 0.3 * Math.max(0, d - w - 1.5) ** 2)
  return y
}

/** La passerelle entre ses rives, et le sol où l'on pose les pieds : ses planches quand on est dessus. */
export const RONDINS = poserRondins(PASSERELLE, hauteur)
export const solDesMurmures = (x: number, z: number): number => surRondins([RONDINS], x, z, hauteur(x, z))

/** Là où la terre du sentier se voit (chemins.ts) : pas sur les galets du ruisseau. */
export function terreBattue(x: number, z: number): boolean {
  if (!surChemin(x, z)) return false
  const [d, s] = distLigne(x, z, RUISSEAU)
  return !(d < LARGEUR_RUISSEAU / 2 + 0.25 && hauteur(x, z) < niveauRuisseau(s) + 0.25)
}

/** Les couleurs du terrain (charte des matières : nappes douces, sous-bois un peu plus sombre que la prairie). */
export function teinte(x: number, y: number, z: number, p: number, b: number, avecChemin = true): Color {
  const large = bruit(x + 31, z - 17, 6)
  const [dr] = distLigne(x, z, RUISSEAU)
  if (dr < LARGEUR_RUISSEAU / 2 + 0.25 && y < niveauRuisseau(distLigne(x, z, RUISSEAU)[1]) + 0.25) return nappe('pierre', b, 1.4, 2.3)   // les galets du lit
  const dl = Math.hypot(x - LAC.x, z - LAC.z)
  let c: Color
  if (dl < rayonLac(x, z) + 2 && y < LAC.y + 1.2) c = nappe('sable', b, 0.8, 1.6)
  else if (y > 70) c = p > 1.6 ? ton('pierre', 2.2) : nappe('neige', large, 2, 3)
  else if (y > 48) c = nappe('pierre', large, 1, 2)
  else if (avecChemin && surChemin(x, z)) c = nappe('terre', b, 1.9, 2.6)
  else if (Math.hypot(x, z) < 45) {
    // le sous-bois : herbe à l'ombre, feuilles mortes (terre) par grandes taches ; la pente découvre la terre puis la pierre
    c = pente(large * 0.7 + b * 0.3, p, [0.75, 1.0, 1.2, 1.6]).lerp(nappe('herbe', large, 0.4, 1.0), 0.5)
    c.lerp(nappe('terre', b, 1.1, 1.7), 0.5 * doux(0.55, 0.75, bruit(x - 9, z + 4, 3.5)))      // bords fondus
  } else c = pente(large * 0.7 + b * 0.3, p, [1.0, 1.3, 1.25, 1.7])
  return lointain(c, Math.hypot(x - 2, z - 15))
}

/** Le vrai sommet près d'un point (le plus haut du terrain à `r` mètres autour) : la Grande Lanterne y est posée. */
export function sommet(x0: number, z0: number, r = 25): { x: number; z: number; y: number } {
  let b = { x: x0, z: z0, y: -Infinity }
  for (let x = x0 - r; x <= x0 + r; x += 1) for (let z = z0 - r; z <= z0 + r; z += 1) { const y = hauteur(x, z); if (y > b.y) b = { x, z, y } }
  return b
}
