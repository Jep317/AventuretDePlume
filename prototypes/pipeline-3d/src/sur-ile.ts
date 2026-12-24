// Un décor à l'échelle 1 posé sur l'île (sorti de alpage-relief.ts au deuxième usage : le sommet et le sentier de la fête). Le
// lieu dit où il est (`en`, repère de ile-plan.ts), comment il est tourné (`lacet`) et à quelle hauteur est son zéro (`y`) ;
// son lointain est alors l'île elle-même, sans rien y inventer. Même calcul que surIle (survol-lieux.ts).
import { hauteur } from './ile-relief'

export interface PlaceIle { en: readonly [number, number]; lacet: number; y: number }
export interface SurIle {
  /** Un point du décor, dans le repère de l'île ; et l'inverse. */
  versIle(x: number, z: number): [number, number]
  depuisIle(x: number, z: number): [number, number]
  /** La hauteur de l'île sous un point du décor, dans le repère du décor. */
  hauteur(x: number, z: number): number
  /** La hauteur de la mer dans le décor. */
  mer: number
}
export function surIle({ en, lacet, y }: PlaceIle): SurIle {
  const c = Math.cos(lacet), s = Math.sin(lacet)
  const versIle = (x: number, z: number): [number, number] => [en[0] + x * c + z * s, en[1] - x * s + z * c]
  return {
    versIle,
    depuisIle: (x, z) => { const a = x - en[0], b = z - en[1]; return [a * c - b * s, a * s + b * c] },
    hauteur: (x, z) => hauteur(...versIle(x, z)) - y,
    mer: -y,
  }
}
