// Les répliques des fins de journée de l'aventure (textes 78 à 83, VALIDÉS par Jérémie le 22/12), dites par Plume. Sans style ni écran :
// outils/voix/repliques.ts lit ce fichier pour les enregistrer.
import type { Emotion } from '../../../src/adventure/noyau/emotions'

export type Journee = 'tournee' | 'nuit' | 'la-haut'
interface Replique { qui: 'plume'; texte: string; emotion: Emotion }
const plume = (texte: string, nom: Emotion['nom'], force: Emotion['force']): Replique => ({ qui: 'plume', texte, emotion: { nom, force } })

export const FIN_DE: Record<Journee, Replique> = {
  tournee: plume('Quelle première journée ! On fait une belle équipe, toi et moi.', 'joie', 2),
  nuit: plume('Quelle nuit ! Toute l’île a travaillé ensemble.', 'joie', 2),
  'la-haut': plume('J’ai vu la Grande Lanterne de tout près ! Quelle belle journée !', 'joie', 3),
}
export const GEMMES_POUR_TOI = plume('Regarde ! Des gemmes, pour toi !', 'joie', 3)
export const LA_CASQUETTE = plume('La casquette de Barnabé ! Elle t’attend aussi dans le vestiaire.', 'joie', 2)
export const LE_CARNET = plume('J’ouvre le carnet de la fête. Qu’est-ce qu’on a trouvé, aujourd’hui ?', 'curiosite', 2)
export const PHRASES_FIN_DE_JOURNEE = [...Object.values(FIN_DE), GEMMES_POUR_TOI, LA_CASQUETTE, LE_CARNET]
/** Écrit sur le dernier écran du lien (texte 67) : le mystère du chapitre suivant. */
export const A_SUIVRE = 'À suivre : Qui écrit en violet ?'
