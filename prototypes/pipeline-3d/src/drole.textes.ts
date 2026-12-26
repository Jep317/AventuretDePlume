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
  suzette: [d('suzette', 'Ma cuillère ! Qui a pris ma cuillère ?', 'surprise', 2, 'elle est dans son chignon'), d('suzette', 'Comment va mon grognon préféré ? Fais-lui un bisou sur le nez de ma part !', 'malice', 2, 'taquine, tendre')],
  augustin: [d('augustin', 'Un, deux, trois, quatre… Lino ! Où est Lino ?', 'inquietude', 2, 'compte ses enfants sur ses doigts')],
  lino: [d('lino', 'Ce n’est pas moi. C’est la confiture.', 'malice', 2, 'les doigts collants')],
  firmin: [d('firmin', 'Ce barrage, je le fais tout seul en une heure ! … Copeau ? Brindille ? Vous venez ?', 'fierte', 3, 'se vante, puis appelle son équipe')],
  copeau: [d('copeau', 'Hm.', 'calme', 1, 'un seul mot')],
  lucien: [d('lucien', 'Bonjour ! … Ou bonsoir ? Quelle heure est-il ?', 'surprise', 1, 'mal réveillé')],
  hector: [d('hector', 'Enfin ! Ce caillou est droit.', 'fierte', 2, 'très sérieux pour une chose minuscule')],
  berenice: [d('berenice', 'Mes lunettes ? Je les cherche depuis ce matin.', 'malice', 1, 'rit doucement')],
}

/** Dans la tournée, le premier toucher : chacun dit son nom (Jérémie, 23/12 : « j'ai aucun moyen de savoir quel personnage
 *  s'appelle comment »). PROPOSÉES, à relire en jeu. */
export const PRESENTATIONS: Record<string, Replique[]> = {
  mila: [d('mila', 'Bonjour ! Moi, c’est Mila.', 'joie', 1, 'polie')],
  milo: [d('milo', 'Salut ! Moi, c’est Milo !', 'enthousiasme', 2)],
  lucie: [d('lucie', 'Bonjour, moi, c’est Lucie.', 'tendresse', 1, 'douce')],
  lucien: [d('lucien', 'Hmm… Bonjour. Moi, c’est Lucien.', 'calme', 1, 'bâille, ensommeillé')],
  hector: [d('hector', 'Bonjour. Je m’appelle Hector.', 'calme', 1, 'digne')],
  rosalie: [d('rosalie', 'Bonjour ! Moi, c’est Rosalie, la boulangère.', 'joie', 2, 'chaleureuse')],
  suzette: [d('suzette', 'Bonjour ! Moi, c’est Suzette. L’auberge, c’est chez moi.', 'joie', 2, 'accueillante')],
  capitaine: [d('capitaine', 'Bonjour… Je suis le Capitaine Écaille.', 'tendresse', 1, 'lent')],
  barnabe: [d('barnabe', 'Hmpf. Moi, c’est Barnabé.', 'colere', 1, 'bougon, sans méchanceté')],
}

/** Dites d'abord, une fois chacune, quand la page dit que c'est arrivé : Barnabé, quand l'enfant a écrit l'ardoise de sa femme. */
export const SUITES: Record<string, { si: 'ardoise'; r: Replique }[]> = {
  barnabe: [
    { si: 'ardoise', r: d('barnabe', 'Hmpf. L’ardoise de Suzette, c’est toi ? … Pas mal.', 'tendresse', 1, 'bougon, un compliment caché') },
    { si: 'ardoise', r: d('barnabe', 'Dis à Suzette que je vais très bien. … Et que sa soupe me manque.', 'gene', 2, 'ému, regarde ailleurs') },
  ],
}

/** Juste après avoir piqué du nez (le gag « pique-du-nez », src/gags.ts), on le touche : il se défend. */
export const APRES_SOMME: Record<string, Replique> = {
  capitaine: d('capitaine', 'Je ne dormais pas. Je comptais les vagues.', 'gene', 1, 'pris en faute, digne'),
}
