// Les petits détails des sols du village (charte des matières, README § 9, lot V du 21/12 : « fais ça partout », Jérémie
// après l'essai du pont). Comme aux grottes et au pont : des touffes d'herbe, des fleurettes, quelques cailloux, et
// des buissons seulement loin de là où l'on joue. Sur les pavés, rien au milieu : un peu d'herbe au pied des murs et
// le long des bordures, comme dans une vraie rue. Les sols eux-mêmes sont peints à l'atelier (place_sol, rue_sol,
// boulangerie_rue). Coordonnées : le repère du lieu (scene/<lieu>.decor.json), sol plat à y = 0.
// Commun à la page du village (village.ts) et à la tournée jouable (tournee.ts).
import { Group, type Object3D } from 'three'
import { nature } from './details'
import { hexton } from './matieres'
import { semer, touffes } from './relief'

type L = [number, number, number][]
const plat = () => 0
const T = (l: [number, number][], f: (i: number) => number): L => l.map(([x, z], i) => [x, z, f(i)])
const herbes = () => [hexton('herbe', 1.8), hexton('herbe', 2.3), hexton('herbe', 1.5), hexton('herbe', 2.6)]

/** Le long d'une ligne (x0, z0) → (x1, z1) : n points serrés contre elle (écart `e`), pour l'herbe au pied d'un mur. */
function long(n: number, x0: number, z0: number, x1: number, z1: number, e: number, graine: number): [number, number][] {
  return semer(n, 0, 1, -1, 1, () => true, graine).map(([t, d]) => [x0 + (x1 - x0) * t + d * e * (z1 - z0 ? 1 : 0), z0 + (z1 - z0) * t + d * e * (z1 - z0 ? 0 : 1)])
}

function garnir(touf: L, fleurs: L, amas: L = [], arbustes: L = [], arbrisseaux: L = []): Object3D {
  const g = new Group()
  if (touf.length) g.add(touffes(touf, plat, herbes()))
  g.add(nature({ fleurettes: fleurs, amas, arbustes, arbrisseaux }, plat))
  g.name = 'sol-details'
  return g
}

/** Des points en cercle (rayon r ± 0,1) autour de (x, z). */
function anneau(x: number, z: number, r: number, n: number, graine: number): [number, number][] {
  return semer(n, 0, 6.283, -1, 1, () => true, graine).map(([a, d]) => [x + Math.cos(a) * (r + d * 0.1), z + Math.sin(a) * (r + d * 0.1)])
}
/** Une couronne de touffes au pied de chaque [x, z, rayon]. */
const autour = (pieds: L, graine: number): L => pieds.flatMap(([x, z, r], k) => T(anneau(x, z, r, Math.round(10 + r * 20), graine + k), (i) => 0.4 + (i % 4) * 0.1))
// Les pieds de la place (scene/place.decor.json) : arbres, panneau, réverbères, poteau.
const PIEDS: L = [[-5.4, -0.9, 0.35], [-7.0, 0.7, 0.35], [8.4, 4.2, 0.35], [-5.6, -3.6, 0.3], [-2.05, -3.55, 0.12], [5.6, 1.05, 0.12], [-4.9, 0.6, 0.12], [4.2, 2.3, 0.12]]

/** La place : l'herbe autour du pavé (place_sol.py), le bord du chemin du moulin ; buissons au loin seulement. */
function place(): Object3D {
  const pave = (x: number, z: number) => (Math.abs(x) < 6.3 && z > -5.1 && z < 3.5) || (x < -3.4 && Math.abs(z - 1.6 - (-x - 3.5) * 0.35) < 0.85) || (x > -3.5 && x < 0.6 && z < -3.9)
  const moulin = (x: number, z: number) => x > 5 && Math.abs(z - 2.0 + (x - 5) * 0.05) < 0.75
  const herbe = (x: number, z: number) => !pave(x, z) && !moulin(x, z) && z > -3.2 && Math.abs(x) < 13.8 && z < 7.8
  const loin = (x: number, z: number) => herbe(x, z) && (Math.abs(x) > 8.5 || z > 5.5) && !(x > 6 && z < 5) && !(x < -6 && z > 0.5 && z < 5)
  return garnir(
    [...T(semer(1400, -14, 14, -3.2, 7.8, herbe, 81), (i) => 0.7 + (i % 5) * 0.14),
      // quelques brins entre les pavés, le long de la bordure (z = 3,4) et au pied des façades
      ...T(long(60, -6.1, 3.38, 6.1, 3.38, 0.08, 82), (i) => 0.45 + (i % 3) * 0.1),
      // une couronne d'herbe au pied des arbres, du panneau, des réverbères, du poteau et autour du bassin
      ...autour(PIEDS, 83), ...T(anneau(0.4, -1.0, 1.25, 40, 86), (i) => 0.4 + (i % 3) * 0.08),
      // les deux bords du chemin de terre du moulin, dès la sortie des pavés
      ...T([...long(55, 6.1, 1.28, 14, 0.9, 0.12, 105), ...long(55, 6.1, 2.6, 14, 2.2, 0.12, 106)], (i) => 0.4 + (i % 4) * 0.12),
      // et quelques brins entre les pavés, loin du milieu de la place
      ...T(semer(70, -6.1, 6.1, -3.4, 3.3, (x, z) => Math.hypot(x - 0.4, z + 1) > 3.4, 87), (i) => 0.35 + (i % 3) * 0.08)],
    [...T(semer(120, -14, 14, -3.2, 7.8, herbe, 83), (i) => 0.8 + (i % 4) * 0.15), ...PIEDS.slice(0, 4).flatMap(([x, z, r], k) => T(anneau(x, z, r + 0.15, 3, 88 + k), () => 0.6))],
    T(semer(18, -14, 14, -3.2, 7.8, herbe, 84), (i) => 0.25 + (i % 4) * 0.08),
    T(semer(26, -14, 14, -3.2, 7.8, loin, 85), (i) => 0.55 + (i % 5) * 0.1),
  )
}

/** La rue : de l'herbe au pied des façades des deux trottoirs (rue_sol.py), autour de l'aire de jeux. */
function rue(): Object3D {
  const touf = [
    ...T(long(90, -8.2, -2.24, 10.0, -2.24, 0.05, 91), (i) => 0.4 + (i % 3) * 0.1),     // pied des maisons des habitants
    ...T(long(60, -8.2, 2.36, 3.4, 2.36, 0.05, 92), (i) => 0.4 + (i % 3) * 0.1),       // pied des maisons d'en face
    ...T(long(30, -2.0, -2.36, 2.0, -2.36, 0.05, 93), (i) => 0.55 + (i % 3) * 0.12),   // le bord de l'aire de jeux
    // la place de la gare : au pied des maisons du sud et de l'est, au pied de l'arbre du milieu
    ...T(long(45, 2.95, 4.5, 2.95, 10.8, 0.05, 96), (i) => 0.4 + (i % 3) * 0.1), ...T(long(60, 3.3, 11.24, 12.6, 11.24, 0.05, 97), (i) => 0.4 + (i % 3) * 0.1),
    ...autour([[7.6, 6.9, 0.45]], 98),
  ]
  return garnir(touf, [...T(long(14, -8.0, -2.24, 10.0, -2.24, 0.04, 94), (i) => 0.5 + (i % 3) * 0.1), ...T(long(7, -8.0, 2.36, 3.4, 2.36, 0.04, 95), (i) => 0.5 + (i % 3) * 0.1)])
}

/** La rue de la boulangerie : un peu d'herbe au pied des façades (z = 0) et autour du muret du bout. */
function boulangerie(): Object3D {
  return garnir(
    [...T(long(80, -8, 0.04, 8, 0.04, 0.04, 101), (i) => 0.4 + (i % 3) * 0.1), ...T(semer(50, -7.8, -4.6, 2.0, 3.0, (x, z) => Math.abs(z - 2.2) > 0.15, 102), (i) => 0.6 + (i % 4) * 0.12)],
    T(semer(10, -7.8, -4.6, 2.0, 3.0, (x, z) => Math.abs(z - 2.2) > 0.15, 103), (i) => 0.7 + (i % 3) * 0.12),
    T(semer(3, -7.8, -4.6, 2.4, 3.0, () => true, 104), (i) => 0.25 + (i % 3) * 0.08),
  )
}

/** Les détails du sol d'un lieu du village (null : rien à ajouter). */
export function detailsDuSol(lieu: string): Object3D | null {
  return lieu === 'place' ? place() : lieu === 'rue' ? rue() : lieu === 'boulangerie' ? boulangerie() : null
}
