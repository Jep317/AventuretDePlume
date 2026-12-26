// Les répliques de la page des préparatifs que les fiches n'ont pas (lot JF1) : ce qu'on fait d'une caisse prise, et ce que
// le carnet montre. PROPOSÉES, à juger en jeu par Jérémie ; leurs voix se font après. Sans style ni écran :
// outils/voix/repliques.ts lit ce fichier pour les enregistrer.
import type { Emotion } from '../../../src/adventure/noyau/emotions'
interface Replique { qui: string; texte: string; emotion: Emotion }
const plume = (texte: string, nom: Emotion['nom'], force: Emotion['force']): Replique & { qui: 'plume' } => ({ qui: 'plume', texte, emotion: { nom, force } })

/** La caisse est dans ses ailes : où elle va. */
export const POSE_LA = { charrette: plume('Hop ! Je la porte jusqu’à la charrette !', 'joie', 2), castors: plume('Hop ! Je la porte jusqu’au brancard des castors !', 'joie', 2) }
/** Une relance, quand il ne reste que des cartons, des caisses ou le départ à toucher. */
export const RELANCES = {
  carnet: plume('Touche le carnet ouvert, sur la table.', 'curiosite', 1),
  cartons: plume('Touche un carton. Barnabé te dira le mot qui manque.', 'curiosite', 1),
  porte: plume('Les cartons sont partis. Pour aller sur la place, touche la porte !', 'joie', 1),
  tout: plume('Touche une caisse pour la charger. Ou touche les lumières, sur la table.', 'curiosite', 1),
  caisses: plume('Touche une caisse. Je la porterai !', 'curiosite', 1),
  lumieres: plume('Touche les lumières, sur la table du Capitaine.', 'curiosite', 1),
  depart: plume('Tout est prêt. Touche le chargement quand tu veux partir !', 'joie', 1),
}
/** Le carnet, case après case : on y redit d'où vient chaque chose (les textes des fins de journée, POURQUOI). */
export const CARNET_OUVERT = plume('Voilà tout ce qu’on a pour la fête. Touche un dessin, je te raconte !', 'joie', 2)
export const PEPIN_JOUERA = plume('Pépin jouera de la flûte. On aura de la musique à la fête !', 'joie', 2)
export const PHRASES_PREPARATIFS = [...Object.values(POSE_LA), ...Object.values(RELANCES), CARNET_OUVERT, PEPIN_JOUERA]
/** Le lendemain de la fête (lot JF4), sur les boutons ; les répliques sont dans les fiches (FE53, FE54). */
export const REVOIR_LA_CARTE = 'Revoir la carte'
export const ALLER_SUR_L_ILE = 'Aller sur l’île ▶'
