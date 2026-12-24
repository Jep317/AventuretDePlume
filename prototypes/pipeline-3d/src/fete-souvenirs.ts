// Ce que la fête relit (lot FM, 24/12) : le souvenir de la partie (src/souvenirs.ts) et les traces des jeux annexes, chacune
// par son propre lecteur. `composerFete(souvenirsDeLaFete())` (src/adventure/histoire/fete.ts) en fait la fête ; une trace
// absente ou illisible = on fait sans. Le moteur ne lit jamais ces traces : l'histoire ne dépend pas d'un jeu annexe.
import type { SouvenirsDeLaFete, TracesDesJeux } from '../../../src/adventure/histoire/fete'
import { paroles, versDe } from './chanson'
import { ciel } from './etoiles'
import { plusOfferte } from './gouter'
import { preferee } from './machine'
import { couleurs } from './peindre'
import { souvenirs } from './souvenirs'
import { cahier } from './theatre'

export function tracesDesJeux(): TracesDesJeux {
  const mots = paroles()
  return {
    gourmandise: plusOfferte(),
    piece: cahier().preferee >= 0,
    constellations: ciel(),
    facades: Object.keys(couleurs().maisons).length,
    chanson: mots && versDe(mots),
    invention: !!preferee(),
  }
}
export const souvenirsDeLaFete = (): SouvenirsDeLaFete => ({ faits: souvenirs.lire().faits, jeux: tracesDesJeux() })
