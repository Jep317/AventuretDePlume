// Les répliques des fins de journée de l'aventure (textes 78 à 83, VALIDÉS par Jérémie le 22/12 ; le carnet expliqué
// case par case : sa demande du 23/12), dites par Plume. Sans style ni écran :
// outils/voix/repliques.ts lit ce fichier pour les enregistrer.
import type { Emotion } from '../../../src/adventure/noyau/emotions'
import type { Trouvaille } from './carnet'
import { PEPIN_JOUERA } from './preparatifs.textes'

/** `traversee` n'est pas une journée : la fin de la partie 2 en ligne (src/parties.ts), une fois la rivière passée. */
export type Journee = 'tournee' | 'traversee' | 'nuit' | 'la-haut' | 'enquete' | 'horloge'
interface Replique { qui: 'plume'; texte: string; emotion: Emotion }
const plume = (texte: string, nom: Emotion['nom'], force: Emotion['force']): Replique => ({ qui: 'plume', texte, emotion: { nom, force } })

export const FIN_DE: Record<Exclude<Journee, 'traversee'>, Replique> = {
  tournee: plume('Quelle première journée ! On fait une belle équipe, toi et moi.', 'joie', 2),
  nuit: plume('Quelle nuit ! Toute l’île a travaillé ensemble.', 'joie', 2),
  'la-haut': plume('J’ai vu la Grande Lanterne de tout près ! Quelle belle journée !', 'joie', 3),
  // PROPOSÉ (lot RE, 24/12), comme `tarte` plus bas ; le secret de Mamie ne se dit pas.
  enquete: plume('Quelle enquête ! On sait qui écrit en violet… mais chut !', 'joie', 3),
  // Chapitre de l'horloge (lot RH), acceptée par Jérémie le 24/12 ; pas encore de voix.
  horloge: plume('L’horloge sonne de nouveau, grâce à nous ! On l’entend dans toute l’île.', 'joie', 3),
}
/** La rivière passée : une phrase par façon de traverser, aucune meilleure qu'une autre. PROPOSÉES (26/12), sans voix. */
export type Passage = 'pont' | 'ensemble' | 'train' | 'passerelle' | 'radeau' | 'grottes' | 'crique'
export const DE_L_AUTRE_COTE: Record<Passage, Replique> = {
  pont: plume('Le pont est réparé, et nous voilà sur l’autre rive ! Bravo, toi !', 'joie', 3),
  ensemble: plume('Augustin et Firmin ont travaillé ensemble, et nous voilà sur l’autre rive !', 'joie', 3),
  train: plume('Le petit train roule de nouveau, et nous voilà sur l’autre rive !', 'joie', 3),
  passerelle: plume('Le barrage des castors tient bon, et nous voilà sur l’autre rive !', 'joie', 3),
  radeau: plume('Notre radeau a bien flotté, et nous voilà sur l’autre rive !', 'joie', 3),
  grottes: plume('On a passé la rivière par-dessous ! Merci, Mamie Bérénice !', 'joie', 3),
  crique: plume('Quelle belle traversée en bateau ! Merci, les loutres !', 'joie', 3),
}
/** Ce qui attend l'enfant dans la partie d'après (sans dire où elles vont : c'est le défi du poteau). */
export const DEUX_LETTRES = plume('Il me reste encore deux lettres à porter… On cherchera le bon chemin ensemble !', 'determination', 2)
export const GEMMES_POUR_TOI = plume('Regarde ! Des gemmes, pour toi !', 'joie', 3)
export const LA_CASQUETTE = plume('La casquette de Barnabé ! Elle t’attend aussi dans le vestiaire.', 'joie', 2)
export const LE_CARNET = plume('Pour la fête, il faut une lumière, un gâteau, de la musique et des invités.', 'calme', 1)
export const ET_AUJOURDHUI = plume('Qu’est-ce qu’on a trouvé, aujourd’hui ?', 'curiosite', 2)
/** Pourquoi la case se remplit : ce qu'on a fait, puis ce que ça donne pour la fête. Redit quand l'enfant touche la case. */
export const POURQUOI: Record<Trouvaille, Replique> = {
  recette: plume('Dans la lettre de Rosalie, il y avait sa recette : elle fera un gâteau pour la fête !', 'joie', 2),
  amis: plume('On a porté leurs lettres aux habitants : ils viendront à la fête !', 'joie', 2),
  ile: plume('Cette nuit, on s’est tous aidés. On aura encore plus d’invités à la fête !', 'joie', 2),
  rose: plume('Les miroirs d’Anatole font une lumière rose : elle éclairera la fête !', 'joie', 2),
  guirlande: plume('Avec les éclats des miroirs, on fera une guirlande de lumière pour la fête !', 'joie', 2),
  lait: plume('Gisèle donnera son lait pour faire le gâteau de la fête !', 'joie', 2),
  poeme: plume('Un poème signé d’une note de musique : c’est une piste pour la fête !', 'curiosite', 2),
  gisele: plume('Gisèle a reçu sa lettre : elle viendra à la fête !', 'joie', 2),
  tarte: plume('Rosalie fera une énorme tarte aux mûres pour la fête !', 'joie', 2),
  pepin: PEPIN_JOUERA,
}
export const PHRASES_FIN_DE_JOURNEE = [...Object.values(FIN_DE), ...Object.values(DE_L_AUTRE_COTE), DEUX_LETTRES, GEMMES_POUR_TOI, LA_CASQUETTE, LE_CARNET, ET_AUJOURDHUI, ...Object.values(POURQUOI)]
/** Écrit sur le dernier écran du lien (texte 67) : le mystère du chapitre suivant. */
export const A_SUIVRE = 'À suivre : Qui écrit en violet ?'
