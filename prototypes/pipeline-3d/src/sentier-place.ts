/** Le sentier du sommet (lot FD2, la montée de la fête), posé sur l'île (repère de ile-plan.ts), de l'alpage au plateau de la
 *  Grande Lanterne : trois carrefours, dans l'ordre du mot de Mamie (le gros rocher, le pont de pierre, la cloche). Une seule
 *  description, lue par le décor (sentier-relief.ts), le plan de l'île et la carte à survoler. Sans three :
 *  outils/miniatures.ts le lit aussi. */
import { ARRIVEE, PLATEAU } from './sommet-place'

/** L'origine du décor ; il n'est pas tourné : -z est le nord. `y` : la hauteur de son zéro au-dessus de la mer. */
export const SENTIER = { en: [64, -102] as [number, number], lacet: 0, y: 56 }
/** Le chemin des gardiens, d'en bas à en haut : [x, z, hauteur au-dessus de la mer]. */
export const MONTEE: [number, number, number][] = [
  [68.1, -81.1, 42.5], [65.2, -84.6, 46.3], [62, -90.5, 51],                                          // … le gros rocher
  [57.5, -93, 53], [56.5, -97.5, 55.4], [58.5, -101, 57.6], [62, -100.5, 58.6],                       // les sapins … deuxième carrefour
  [64, -98.4, 57.7], [66, -97.1, 56.95], [68.75, -97, 56.9], [71.6, -97.1, 56.95], [75, -101.5, 57.6], [76, -107, 59.8], [73, -112, 63], [68, -113, 65.6],     // le pont de pierre … troisième carrefour
  [63.6, -119, 69.4], [61.5, -124, 72.2], [58.6, -122.2, 74], [58, -116.5, 76.8], [56.6, -111, 79.6], [...ARRIVEE, PLATEAU.y],             // la cloche … le sommet
]
export const CARREFOURS = { rocher: 2, pont: 6, cloche: 14 } as const          // leur rang dans MONTEE
export type Carrefour = keyof typeof CARREFOURS
/** Les chemins qui se trompent : ils partent du carrefour et se perdent dans le brouillard. */
export const IMPASSES: Record<Carrefour, [number, number, number][][]> = {
  rocher: [[[62, -90.5, 51], [62.6, -94, 51.6], [62, -97, 52.6]], [[62, -90.5, 51], [65.2, -90.2, 50.6], [67.4, -88.9, 50.2]]],
  pont: [[[62, -100.5, 58.6], [62.3, -104, 59.9], [63.6, -107.2, 61.4]], [[62, -100.5, 58.6], [65.2, -101.2, 58.6], [67.6, -103.4, 59.2]]],
  cloche: [[[68, -113, 65.6], [64.8, -112, 66.8], [62.4, -110, 68.2]], [[68, -113, 65.6], [68.8, -116.4, 65.6], [68, -119.6, 65.8]]],
}
/** Le petit pont de pierre (son axe suit le sentier) et le torrent qui passe dessous : il sort des rochers sous le troisième
 *  carrefour et devient le ruisseau de l'alpage (RUISSEAUX.alpage, ile-plan.ts). */
export const PONT = { en: [68.75, -97] as [number, number], lacet: 0, y: 56.85 }
export const SOURCE: [number, number][] = [[69.6, -107.6], [70.6, -104], [69.4, -101], [68.75, -98.4]]
