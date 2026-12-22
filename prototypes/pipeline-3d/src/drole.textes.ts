// Les répliques drôles des personnages (22/12, Jérémie : « rajoute aussi parfois de l'humour » ; liste relue et
// validée : « Ok c'est bon merge », 22/12 16 h 10). Dites quand l'enfant touche le personnage, hors d'un défi et
// quand personne ne parle (src/drole.ts). Elles viennent des fiches de caractère (tics, humour). Sans DOM :
// outils/voix/repliques.ts les lit hors d'une page pour les enregistrer.
import type { Emotion } from '../../../src/adventure/noyau/emotions'

export interface Replique { qui: string; texte: string; emotion: Emotion }
const d = (qui: string, texte: string, nom: Emotion['nom'], force: Emotion['force'] = 1, nuance?: string): Replique => ({ qui, texte, emotion: { nom, force, ...(nuance ? { nuance } : {}) } })

/** Au toucher, chacun dit ses répliques l'une après l'autre (puis recommence). */
export const DROLES: Record<string, Replique[]> = {
  barnabe: [d('barnabe', 'Hmpf. … Pas mal.', 'colere', 1, 'bougon, un compliment caché'), d('barnabe', 'Je ne boude pas. Je réfléchis.', 'colere', 1, 'bougon, digne')],
  margot: [
    d('margot', 'Une nouvelle ! Une nouvelle ! … Ah non, c’est un nuage.', 'enthousiasme', 3, 'puis déçue d’un coup'),
    d('margot', 'C’est une catastrophe ! … Il manque une miette sur le quai.', 'peur', 2, 'exagère tout, pour rire'),
  ],
  capitaine: [d('capitaine', 'Il y a si longtemps… quand j’étais jeune… J’avais déjà cette casquette.', 'tendresse', 1, 'se perd dans ses souvenirs')],
  rosalie: [d('rosalie', 'Je goûte, c’est pour vérifier. Encore une, pour bien vérifier.', 'malice', 1)],
  augustin: [d('augustin', 'Un, deux, trois, quatre… Lino ! Où est Lino ?', 'inquietude', 2, 'compte ses enfants sur ses doigts')],
  lino: [d('lino', 'Ce n’est pas moi. C’est la confiture.', 'malice', 2, 'les doigts collants')],
  firmin: [d('firmin', 'Ce barrage, je le fais tout seul en une heure ! … Copeau ? Brindille ? Vous venez ?', 'fierte', 3, 'se vante, puis appelle son équipe')],
  copeau: [d('copeau', 'Hm.', 'calme', 1, 'un seul mot')],
  lucien: [d('lucien', 'Bonjour ! … Ou bonsoir ? Quelle heure est-il ?', 'surprise', 1, 'mal réveillé')],
  hector: [d('hector', 'Enfin ! Ce caillou est droit.', 'fierte', 2, 'très sérieux pour une chose minuscule')],
  berenice: [d('berenice', 'Mes lunettes ? Je les cherche depuis ce matin.', 'malice', 1, 'rit doucement')],
}

/** Juste après avoir piqué du nez (le gag « pique-du-nez », src/gags.ts), on le touche : il se défend. */
export const APRES_SOMME: Record<string, Replique> = {
  capitaine: d('capitaine', 'Je ne dormais pas. Je comptais les vagues.', 'gene', 1, 'pris en faute, digne'),
}
