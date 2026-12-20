// Le corps d'un pantin 2D : les mêmes repères que le vestiaire du jeu (cadre 200 × 230, corps en
// ellipse 100, 132, 64 × 78 ; pivots des ailes en 48 et 152, 128 ; pattes vers 74 et 126, sol en 218).
// Tout est rendu ici en mètres, à partir d'un point posé au sol sous le milieu du corps.
//
// Le pantin est toujours vu de face. « L » et « R » désignent la gauche et la droite DE L'IMAGE.

export type Cote = 'L' | 'R'
export const SIGNE: Record<Cote, number> = { L: -1, R: 1 }
export const AUTRE: Record<Cote, Cote> = { L: 'R', R: 'L' }

/** De combien l'image monte quand on recule d'un mètre dans la pièce (vue de face, un peu plongeante). */
export const K = 0.4

export interface Pantin {
  id: string
  nom: string
  /** Mètres par unité du cadre 200 × 230. */
  u: number
  corps: { cy: number; rx: number; ry: number }
  epaule: { x: number; y: number }
  /** Haut du bras et avant-bras (jusqu'au milieu de la paume). */
  bras: [number, number]
  main: number
  hanche: { x: number; y: number }
  /** Longueur de patte disponible : le haut reste caché derrière le corps. */
  jambe: number
  cheville: number
  pied: { rx: number; ry: number }
  yeux: { x: number; y: number; r: number }
  /** Place prise au sol : demi-largeur et demi-épaisseur. */
  demi: { x: number; z: number }
  /** Durée et longueur d'un pas. */
  pas: number
  foulee: number
  usuelle: Cote
}

export function pantinDe(id: string, nom: string, u: number, pas: number, foulee: number, usuelle: Cote = 'R'): Pantin {
  return {
    id, nom, u,
    corps: { cy: 86 * u, rx: 64 * u, ry: 78 * u },
    epaule: { x: 52 * u, y: 90 * u },
    bras: [36 * u, 36 * u],
    main: 9 * u,
    hanche: { x: 26 * u, y: 24 * u },
    jambe: 28 * u,
    cheville: 5 * u,
    pied: { rx: 13 * u, ry: 7 * u },
    yeux: { x: 26 * u, y: 122 * u, r: 22 * u },
    demi: { x: 66 * u, z: 20 * u },
    pas, foulee, usuelle,
  }
}

/** Les pantins du banc, à la taille des personnages de la piste 3D : Barnabé 1,24 m, Plume 0,90 m. La même silhouette, deux tailles. */
export const TROUPE_2D: Record<string, Pantin> = {
  barnabe: pantinDe('barnabe', 'Barnabé', 0.007, 0.24, 0.19),
  plume: pantinDe('plume', 'Plume', 0.005, 0.2, 0.125),
}
