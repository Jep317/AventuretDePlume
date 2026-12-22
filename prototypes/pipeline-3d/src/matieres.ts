// Les matières du décor (charte du 21/12, README § 9 ; Jérémie : « les textures sont plus nombreuses mais pas
// harmonieuses »). Une seule palette, scene/palette.json, lue aussi par l'atelier (atelier/fabrique/matieres.py) :
//   - ton(famille, k)          : un ton de la rampe (0 ombre … 3 clair), k peut être fractionnaire (mélange doux) ;
//   - nappe(famille, b, a, z)  : une couleur de terrain qui glisse doucement entre deux tons selon un bruit (0 à 1),
//                                au lieu de tirer au hasard entre deux couleurs contrastées (effet « patchwork ») ;
//   - lointain(c, d)           : la perspective aérienne : plus c'est loin, plus la couleur se fond dans la brume ;
//   - pente(b, p, …)           : herbe, terre puis pierre selon la pente, avec des bords fondus.
// Rien ici ne change un décor existant : un lieu passe à la charte en remplaçant ses tons écrits en dur par ces appels.
import { Color } from 'three'
import PALETTE from '../scene/palette.json'

export type Famille = 'herbe' | 'feuillage' | 'sapin' | 'terre' | 'pierre' | 'pave' | 'bois' | 'planche' | 'bouleau' | 'sable' | 'eau' | 'neige' | 'toit' | 'fleur'
const P = PALETTE as unknown as Record<Famille, string[]> & { brume: string }
const RAMPES = new Map<Famille, Color[]>()
const rampe = (f: Famille): Color[] => {
  let r = RAMPES.get(f)
  if (!r) { r = P[f].map((h) => new Color(h)); RAMPES.set(f, r) }
  return r
}
export const BRUME = new Color(P.brume)

/** Un ton d'une famille : k de 0 (ombre) à 3 (clair) ; entre deux, un mélange. Rend une couleur neuve. */
export function ton(f: Famille, k: number): Color {
  const r = rampe(f), t = Math.min(r.length - 1, Math.max(0, k)), i = Math.min(r.length - 2, Math.floor(t))
  return r[i].clone().lerp(r[i + 1], t - i)
}
/** Une couleur de terrain : entre les tons a et z de la famille, en suivant doucement le bruit b (0 à 1). */
export function nappe(f: Famille, b: number, a = 1, z = 2): Color {
  const s = b * b * (3 - 2 * b)
  return ton(f, a + (z - a) * s)
}
/** La perspective aérienne : d en mètres de la caméra habituelle du lieu ; 0 près, ~0,35 de brume au-delà de `loin`. */
export function lointain(c: Color, d: number, pres = 40, loin = 160): Color {
  const t = Math.min(1, Math.max(0, (d - pres) / (loin - pres)))
  return c.lerp(BRUME, 0.35 * t * t * (3 - 2 * t))
}
/** Herbe, terre puis pierre selon la pente (0 plat, 1 à 45°), bords fondus ; b : un bruit doux (0 à 1). */
export function pente(b: number, p: number, seuils: [number, number, number, number] = [0.65, 0.85, 1.05, 1.3]): Color {
  const herbe = nappe('herbe', b), terre = nappe('terre', b, 1, 2), pierre = nappe('pierre', b, 1, 2)
  const m = (x: number, a: number, z: number) => { const t = Math.min(1, Math.max(0, (x - a) / (z - a))); return t * t * (3 - 2 * t) }
  return herbe.lerp(terre, m(p, seuils[0], seuils[1])).lerp(pierre, m(p, seuils[2], seuils[3]))
}
/** Le même ton, écrit '#rrggbb' (pour les fonctions communes qui prennent une couleur écrite). */
export const hexton = (f: Famille, k: number): string => '#' + ton(f, k).getHexString()
