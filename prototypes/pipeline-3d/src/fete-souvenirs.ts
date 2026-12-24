// Ce que la fête relit (lot FM, 24/12) : le souvenir de la partie (src/souvenirs.ts) et les traces des jeux annexes, chacune
// par son propre lecteur. `composerFete(souvenirsDeLaFete())` (src/adventure/histoire/fete.ts) en fait la fête ; une trace
// absente ou illisible = on fait sans. Le moteur ne lit jamais ces traces : l'histoire ne dépend pas d'un jeu annexe.
// À la réunion des jeux 3 et 15 (claude/project-thread-tvtvuh), ajouter ici leurs deux lignes :
//   chanson: (() => { const p = paroles(); return p && versDe(p) })(),   // src/chanson.ts
//   invention: !!preferee(),                                             // src/machine.ts
import type { SouvenirsDeLaFete, TracesDesJeux } from '../../../src/adventure/histoire/fete'
import { ciel } from './etoiles'
import { plusOfferte } from './gouter'
import { couleurs } from './peindre'
import { souvenirs } from './souvenirs'
import { cahier } from './theatre'

export function tracesDesJeux(): TracesDesJeux {
  return {
    gourmandise: plusOfferte(),
    piece: cahier().preferee >= 0,
    constellations: ciel(),
    facades: Object.keys(couleurs().maisons).length,
  }
}
export const souvenirsDeLaFete = (): SouvenirsDeLaFete => ({ faits: souvenirs.lire().faits, jeux: tracesDesJeux() })
