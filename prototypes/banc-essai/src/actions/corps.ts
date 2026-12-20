// Ce qu'un personnage déclare de son corps pour que les actions s'y adaptent.
import type { Gait } from '../../../personnages-libres/src/poses'
import type { Shape } from '../../../personnages-libres/src/rig'

export type Cote = 'L' | 'R'

export interface Corps {
  id: string
  shape: Shape
  gait: Gait
  /** Durée d'un pas, en secondes. */
  pas: number
  /** Place prise au sol (pour contourner les meubles). */
  rayon: number
  /** Place qu'il faut pour marcher et se retourner, les bras le long du corps. */
  envergure: number
  /** Du bassin au bas du corps : ce qui repose sur un siège. */
  dessous: number
  /** Avancée du ventre et recul du dos par rapport au bassin. */
  ventre: number
  dos: number
  /** Longueur du bras, de l'épaule au poignet. */
  portee: number
  /** La main dont il se sert d'abord. */
  main: Cote
  /** Le dessous de la tête, debout : une main tendue devant soi reste en dessous. */
  teteBas: number
  /** Jusqu'où le corps avance devant le bassin à une hauteur donnée (debout). */
  profil(y: number): number
}

/** Déduit les mesures utiles des volumes du corps. */
export function corpsDe(id: string, shape: Shape, gait: Gait, pas: number, main: Cote = 'R'): Corps {
  let dessous = 0.1
  let ventre = 0.1
  let dos = 0.1
  let rayon = 0.1
  for (const e of shape.body ?? []) {
    if (e.on === 'head') continue
    rayon = Math.max(rayon, Math.abs(e.c[0]) + e.r[0], Math.abs(e.c[2]) + e.r[2])
    if (e.on !== 'hips') continue
    dessous = Math.max(dessous, e.r[1] - e.c[1])
    ventre = Math.max(ventre, e.c[2] + e.r[2])
    dos = Math.max(dos, e.r[2] - e.c[2])
  }
  // Les bras pendent à côté du corps et balancent quand on marche : il leur faut de la place aussi.
  const envergure = Math.max(rayon, shape.shoulderX + (shape.armOut ?? 0.1) + (shape.handR ?? 0.05) + 0.02)
  const socle = { hips: shape.stand, chest: shape.stand + shape.waist, head: shape.stand + shape.waist + shape.neck }
  let teteBas = socle.head
  for (const e of shape.body ?? []) if (e.on === 'head') teteBas = Math.min(teteBas, socle.head + e.c[1] - e.r[1])
  const profil = (y: number) => {
    let z = 0
    for (const e of shape.body ?? []) {
      const k = (y - socle[e.on] - e.c[1]) / e.r[1]
      if (Math.abs(k) < 1) z = Math.max(z, e.c[2] + e.r[2] * Math.sqrt(1 - k * k))
    }
    return z
  }
  return { id, shape, gait, pas, rayon, envergure, dessous, ventre, dos, portee: shape.upperArm + shape.foreArm, main, teteBas, profil }
}
