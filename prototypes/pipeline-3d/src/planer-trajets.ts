// Où l'on plane là-haut (22/12) : de l'alpage à l'observatoire par le ciel, et retour. Le sol : alpage-relief.ts.
// À chaque étape, deux courants aussi bons l'un que l'autre : par les rochers de Chevrette ou par le sentier, puis d'un
// côté ou de l'autre des nuages. Plume ne va pas jusqu'à la Grande Lanterne (elle la verra de près au télescope).
import type { Trajet } from './planer-vol'

/** L'observatoire au loin, à l'ouest, sur sa colline, à sa place sur l'île : le but du voyage se voit d'en haut. */
export const OBSERVATOIRE = { x: -58.6, z: -23.4 }

export const ALLER: Trajet = {
  depart: { en: [-0.4, 0, 0.4], lacet: 0, auSol: true },
  etapes: [
    [{ id: 'cour', x: 2.6, z: 5.6, bas: 2.0, haut: 12, grains: 'petales' }],
    [{ id: 'sentier', x: -8, z: -17, bas: 9, haut: 22, grains: 'feuilles' }, { id: 'rochers', x: 12, z: -15, bas: 9, haut: 22, grains: 'graines' }],
    [{ id: 'nuages-ouest', x: -20, z: -27, bas: 20, haut: 34, grains: 'flocons' }, { id: 'nuages-est', x: 17, z: -37, bas: 20, haut: 34, grains: 'petales' }],
  ],
  fin: [[-29, 31, -27], [-36, 27, -23], [-43, 22, -22], [-49, 18, -22.5]],
}
export const RETOUR: Trajet = {
  depart: { en: [-54, 18, -14], lacet: Math.PI / 2, auSol: false },
  etapes: [
    [{ id: 'bois', x: -36, z: 9, bas: 15, haut: 25, grains: 'feuilles' }, { id: 'pre', x: -35, z: -15, bas: 15, haut: 25, grains: 'graines' }],
    [{ id: 'lisiere', x: -13, z: 11, bas: 13, haut: 21, grains: 'petales' }, { id: 'sentier', x: -11, z: -17, bas: 14, haut: 21, grains: 'flocons' }],
  ],
  fin: [[7, 9, 1], [5, 4.2, 6]],
  pose: { en: [-0.4, 0, 0.4], lacet: Math.PI },
}
