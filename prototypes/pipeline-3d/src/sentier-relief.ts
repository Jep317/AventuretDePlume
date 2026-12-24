// Le relief du sentier du sommet (lot FD2) : la montagne de l'île elle-même (sur-ile.ts), où le chemin des gardiens et les
// chemins qui se trompent sont taillés en banquette, avec trois replats aux carrefours et le lit du torrent sous le pont.
import { Color } from 'three'
import { nappe, pente } from './matieres'
import { adoucir, bruit, doux } from './relief'
import { CARREFOURS, IMPASSES, MONTEE, PONT as PONT_ILE, SENTIER, SOURCE, type Carrefour } from './sentier-place'
import { matiere } from './ile-relief'
import { surIle } from './sur-ile'

export const ILE = surIle(SENTIER)
type P3 = [number, number, number]
const local = ([x, z, y]: P3): P3 => { const [a, b] = ILE.depuisIle(x, z); return [a, b, y - SENTIER.y] }
/** Les lignes [x, z, y] dans le repère du décor. */
export const CHEMIN = MONTEE.map(local)
export const FAUX = Object.fromEntries(Object.entries(IMPASSES).map(([k, l]) => [k, l.map((c) => c.map(local))])) as Record<Carrefour, P3[][]>
export const REPLATS = Object.fromEntries(Object.entries(CARREFOURS).map(([k, i]) => [k, CHEMIN[i]])) as Record<Carrefour, P3>
export const RAYON = 2.5                   // un replat : sept personnes et la charrette y tiennent
export const DEMI = 0.8                    // la demi-largeur du sentier : la charrette (1,2 m) y passe
export const PONT = { x: ILE.depuisIle(...PONT_ILE.en)[0], z: ILE.depuisIle(...PONT_ILE.en)[1], y: PONT_ILE.y - SENTIER.y, demi: 2.75 }

/** Une ligne arrondie, ses hauteurs avec, un point tous les 30 cm. */
function fil(l: P3[]): P3[] {
  const s = adoucir(l.map(([x, z]) => [x, z]), 0.3), L = [0]
  // la hauteur suit la distance parcourue entre deux points donnés
  const rang = l.map(([x, z]) => s.reduce((b, p, i) => (Math.hypot(p[0] - x, p[1] - z) < Math.hypot(s[b][0] - x, s[b][1] - z) ? i : b), 0))
  for (let i = 1; i < s.length; i++) L.push(L[i - 1] + Math.hypot(s[i][0] - s[i - 1][0], s[i][1] - s[i - 1][1]))
  return s.map(([x, z], i) => {
    let k = 0
    while (k < rang.length - 2 && i > rang[k + 1]) k++
    const a = L[rang[k]], b = L[rang[k + 1]], t = b > a ? Math.min(1, Math.max(0, (L[i] - a) / (b - a))) : 0
    let y = l[k][2] + (l[k + 1][2] - l[k][2]) * t
    // à un carrefour on est à plat, et l'on repart en pente douce
    for (const [a, b, h] of Object.values(REPLATS)) y = h + (y - h) * doux(RAYON - 0.6, RAYON + 2.6, Math.hypot(x - a, z - b))
    return [x, z, y]
  })
}
export const FIL = fil(CHEMIN)
export const FILS_FAUX = Object.values(FAUX).flat().map(fil)
const POINTS: P3[] = [FIL, ...FILS_FAUX].flat()
/** Le sentier le plus proche : sa distance (0 sur un replat) et sa hauteur, celles des lacets voisins fondues entre elles. */
export function sentier(x: number, z: number): [number, number] {
  let best = Infinity, s = 0, h = 0
  const voir = (d: number, y: number) => { best = Math.min(best, d); const p = (d + 0.05) ** -6; s += p; h += p * y }
  for (const [a, b, y] of POINTS) { const dx = a - x, dz = b - z; if (dx * dx + dz * dz < 25) voir(Math.hypot(dx, dz), y) }
  for (const [a, b, y] of Object.values(REPLATS)) { const d = Math.hypot(a - x, b - z); if (d < RAYON + 5) for (let k = 0; k < 6; k++) voir(Math.max(0, d - RAYON + DEMI), y) }
  return [best, s ? h / s : 0]
}

/** Le torrent, de sa source au pied de l'alpage. Sous le pont, son eau est 1,35 m sous le passage. */
const AVAL: [number, number][] = [[68.65, -95.4], [68.1, -91.9], [72.7, -87.9], [71.8, -81.5]]
export const TORRENT = adoucir([...SOURCE, ...AVAL].map((p) => ILE.depuisIle(...p)), 0.5)
export const LARGEUR_TORRENT = 0.9
/** Le niveau de l'eau en chaque point du torrent : elle descend toujours, et passe sous l'arche à la bonne hauteur. */
export const NIVEAU: number[] = (() => {
  const k = TORRENT.reduce((b, p, i) => (Math.hypot(p[0] - PONT.x, p[1] - PONT.z) < Math.hypot(TORRENT[b][0] - PONT.x, TORRENT[b][1] - PONT.z) ? i : b), 0), y = PONT.y - 1.4
  const n = TORRENT.map(([x, z]) => ILE.hauteur(x, z) - 0.15)
  n[k] = y
  for (let i = k - 1; i >= 0; i--) n[i] = Math.max(n[i + 1] + 0.03, Math.min(n[i], n[i + 1] + 0.45))
  for (let i = k + 1; i < n.length; i++) n[i] = Math.min(n[i - 1] - 0.03, n[i])
  return n
})()
export function torrent(x: number, z: number): [number, number] {
  let best = Infinity, y = 0
  TORRENT.forEach(([a, b], i) => { const d = Math.hypot(a - x, b - z); if (d < best) { best = d; y = NIVEAU[i] } })
  return [best, y]
}
const surLePont = (x: number, z: number, m = 0): boolean => Math.abs(x - PONT.x) < PONT.demi + m && Math.abs(z - PONT.z) < 1 + m

/** La terrasse où tient le gros rocher, au-dessus du torrent. */
export const SOCLE = { x: 1.9, z: 7.9, y: -4.6, r: 1.7 }
/** Le terrain. */
export function hauteur(x: number, z: number): number {
  let y = ILE.hauteur(x, z)
  if (x < -16 || x > 20 || z < -30 || z > 28) return y
  y += (bruit(x + 7, z - 3, 2.6) - 0.5) * 0.7                       // la montagne de l'île est lisse de près : des bosses, des ressauts
  const [d, h] = sentier(x, z), k = 1 - doux(DEMI + 0.1, 3.4, d)
  if (k > 0) y = y * (1 - k) + (h + (bruit(x, z, 0.9) - 0.5) * 0.06) * k
  const ks = 1 - doux(SOCLE.r, SOCLE.r + 1.3, Math.hypot(x - SOCLE.x, z - SOCLE.z))
  if (ks > 0) y = y * (1 - ks) + SOCLE.y * ks
  const [dt, n] = torrent(x, z)
  if (dt < 3.2) { const lit = n - 0.25 + Math.max(0, dt - 0.45) * 1.25; if (lit < y) y = lit }
  if (Math.abs(x - PONT.x) < PONT.demi + 0.15 && Math.abs(z - PONT.z) < 1.4) y = Math.min(y, PONT.y - 0.2)          // rien ne perce le passage
  return y
}
/** Le sol où l'on pose le pied : le pont, sinon le terrain. */
export const sol = (x: number, z: number): number => (surLePont(x, z) ? PONT.y + 0.05 : hauteur(x, z))
export { surLePont }

/** Les couleurs : un pré ras et de la roche en bas, puis des plaques de neige, plus nombreuses vers le sommet. */
export function teinte(x: number, y: number, z: number, p: number, b: number): Color {
  const loin = doux(17, 34, Math.hypot(x - 2, (z + 1) * 0.8)), large = bruit(x + 40, z - 13, 7)
  let c = pente(large * 0.7 + b * 0.3, p, [0.9, 1.4, 1.2, 1.7]).lerp(nappe('pierre', large * 0.5 + b * 0.5, 1, 2.2), Math.max(doux(0.75, 1.15, p), 0.3 + 0.35 * doux(0, 9, y)))
  const plaque = bruit(x * 1.1 + 31, z * 1.1 + 5, 5)
  c.lerp(nappe('neige', b, 2.2, 3), doux(0.56 - 0.22 * doux(2, 20, y), 0.66 - 0.22 * doux(2, 20, y), plaque) * (1 - doux(0.9, 1.4, p)))
  const [dt] = torrent(x, z)
  if (dt < 1.3) c.lerp(nappe('pierre', b, 1.5, 2.3), 1 - doux(0.7, 1.3, dt))
  if (loin > 0) { const [X, Z] = ILE.versIle(x, z); c = c.lerp(matiere(X, y + SENTIER.y, Z, p, b), loin) }
  return c
}
/** Là où la terre battue se peint (chemins.ts, cheminDoux) : le vrai chemin et les autres, pareils. */
export function terreBattue(x: number, z: number): boolean {
  if (surLePont(x, z, -0.2) || hauteur(x, z) < sentier(x, z)[1] - 0.4) return false          // (ni sur le pont, ni sur la paroi du ravin)
  const m = DEMI * (0.85 + 0.4 * (bruit(x, z, 1.4) - 0.5))
  return POINTS.some(([a, b]) => (a - x) ** 2 + (b - z) ** 2 < m * m) || Object.values(REPLATS).some(([a, b]) => Math.hypot(a - x, b - z) < RAYON * (0.62 + 0.5 * (bruit(x + 9, z, 1.8) - 0.5)))
}
