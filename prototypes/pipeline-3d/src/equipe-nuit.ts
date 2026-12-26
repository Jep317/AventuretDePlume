// L'équipe de la nuit de tempête (lot CR3) : les cinq aides que l'enfant pose sur le plan, tels que les trois lieux de
// la nuit les montrent (src/equipe.ts). Les modèles sont rangés ici une fois pour les trois pages ; chaque page donne ses
// places, sa lampe, son sol. Bérénice porte cette nuit-là son châle de pluie (outils/peau-de-nuit.py).
import { Vector3 } from 'three'
import { Equipe, type PlaceEquipe } from './equipe'
import { octets, type Rendu } from './rendu'
import type { Ressources } from './tableau'

const GLB = import.meta.glob('../modele/{capitaine,hector,berenice,augustin,firmin}/{capitaine,hector,berenice,augustin,firmin}.glb', { query: '?inline', import: 'default', eager: true }) as Record<string, string>
const PNG = import.meta.glob(['../modele/{capitaine,hector,augustin,firmin}/{capitaine,hector,augustin,firmin}.png', '../modele/berenice/berenice_nuit.png'], { query: '?inline', import: 'default', eager: true }) as Record<string, string>
const FICHES = import.meta.glob('../modele/{capitaine,hector,berenice,augustin,firmin}/{capitaine,hector,berenice,augustin,firmin}.json', { import: 'default', eager: true }) as Record<string, unknown>
const res: Ressources = { glb: async (c) => octets(GLB['../modele/' + c]), fiche: async (c) => FICHES['../modele/' + c] }

/** L'équipe d'un lieu de la nuit. `deja` : ceux que la page a déjà en scène (Firmin au barrage) ne sont pas doublés. */
export function equipeDeNuit(R: Rendu, places: PlaceEquipe[], o: { lampe: [number, number, number]; force?: number; portee?: number; sol?: (x: number, z: number) => number; regard: () => Vector3 }): Equipe {
  return new Equipe(R, res, (c) => PNG['../modele/' + c], places, { ...o, peau: { berenice: 'berenice/berenice_nuit.png' } })
}
