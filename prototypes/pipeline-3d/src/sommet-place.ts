/** Le sommet de la montagne du Grand Sapin, où se fait la fête (lot FD1), posé sur l'île (repère de ile-plan.ts). La Grande
 *  Lanterne ne bouge pas (SOMMET, riviere-relief.ts) ; le plateau s'étend derrière elle, vers le nord. Dans le décor, la caméra
 *  regarde vers le SUD : la Lanterne, et derrière elle toute l'île en bas. Lu par le décor (sommet-relief.ts), le relief de l'île
 *  et la carte à survoler. Sans three : outils/miniatures.ts le lit aussi. */
export const PLATEAU = { en: [45, -118.4] as [number, number], lacet: Math.PI, y: 84, rx: 8.8, rz: 6.6 }
/** Où le sentier du sommet débouche sur le plateau (repère de l'île) : au sud-est, à gauche dans l'image. */
export const ARRIVEE: [number, number] = [51.8, -115.2]
/** De combien un point de l'île est hors du plateau (m) ; 0 dessus. */
export function horsDuPlateau(x: number, z: number): number {
  const dx = x - PLATEAU.en[0], dz = z - PLATEAU.en[1], r = Math.hypot(dx / PLATEAU.rx, dz / PLATEAU.rz)
  return r <= 1 ? 0 : Math.hypot(dx, dz) * (1 - 1 / r)
}
