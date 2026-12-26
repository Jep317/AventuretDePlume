// Prendre le petit train depuis n'importe quelle page de l'aventure (22/12) : la page du train (train.html) s'ouvre par-dessus
// celle-ci, qui s'endort (rendu.ts : elle ne dessine plus), et rend la gare où l'enfant descend. La page qui appelle garde son
// moteur : elle dit d'où l'on part, jusqu'où va la voie (garesOuvertes, src/adventure/histoire/train.ts), où l'on peut descendre
// (les gares qu'elle sait montrer ensuite ; aux autres le train fait une escale) et l'état du pont.
import type { Gare } from '../../../src/adventure/histoire/train'
import { ouvrirPage } from './ouvrir-page'

type PontVu = 'emporte' | 'repare' | 'pietons' | 'au-barrage' | 'sans'
/** `visite` : en promenade, descendre n'est pas finir la journée. */
interface Voyage { depuis: Gare; ouvertes: Gare[]; descendre: Gare[]; pont: PontVu; visite?: boolean; vite?: boolean; muet?: boolean }

export const BOUTON_TRAIN = '🚂 Prendre le petit train'

export function prendreLeTrain(v: Voyage): Promise<Gare> {
  return ouvrirPage({
    id: 'cadre-train', titre: 'Le petit train',
    adresse: `train.html#cadre&depuis=${v.depuis}&ouvertes=${v.ouvertes.join(',')}&descendre=${v.descendre.join(',')}&pont=${v.pont}${v.visite ? '&visite' : ''}${v.vite ? '&vite' : ''}${v.muet ? '&muet' : ''}`,
    lire: (x) => { const m = x as { train?: boolean; gare?: Gare } | null; return m?.train ? m.gare : undefined },
  })
}
