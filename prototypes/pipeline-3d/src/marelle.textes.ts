// La marelle (jeu annexe 20, lot JA7) : tout ce qui se lit et tout ce qui se dit. PROPOSÉ, à relire en jeu par Jérémie.
// Lulu a écrit une phrase à la craie, un mot par case, mais les cases sont mélangées. Chaque phrase n'a qu'un seul ordre
// possible ; la majuscule et le point aident.
import type { Emotion } from '../../../src/adventure/noyau/emotions'

export interface Replique { qui: string; texte: string; emotion: Emotion }
const d = (qui: string, texte: string, nom: Emotion['nom'], force: Emotion['force'] = 1): Replique => ({ qui, texte, emotion: { nom, force } })

/** Deux marelles de trois phrases (4, 5 puis 6 mots). `cases` : l'ordre des mots sur le sol (rang à rang, de gauche à droite). */
export const MARELLES: { phrase: string; cases: number[] }[][] = [
  [
    { phrase: 'Les petits mulots sautent.', cases: [2, 0, 3, 1] },
    { phrase: 'Un chat gris dort dehors.', cases: [3, 1, 4, 0, 2] },
    { phrase: 'Ma sœur mange une pomme rouge.', cases: [4, 0, 2, 3, 5, 1] },
  ],
  [
    { phrase: 'Le train siffle fort.', cases: [1, 3, 0, 2] },
    { phrase: 'Papa lave ses grandes bottes.', cases: [4, 2, 0, 3, 1] },
    { phrase: 'Une souris danse sous la lune.', cases: [2, 5, 1, 4, 0, 3] },
  ],
]
export const CIEL = 'Ciel', TERRE = 'Terre'

export const PROPOSER = [
  d('lulu', 'Plume ! J’ai écrit des mots dans ma marelle. Mais tout est mélangé !', 'enthousiasme'),
  d('lulu', 'Tu sautes sur la phrase avec moi ?', 'curiosite'),
]
export const REPROPOSER = [d('lulu', 'J’ai dessiné une nouvelle marelle ! Tu sautes ?', 'enthousiasme')]
export const PLUS_TARD = d('lulu', 'D’accord ! La marelle reste là.', 'joie')
export const CONSIGNE = d('lulu', 'Touche les mots dans l’ordre de la phrase, et puis saute au Ciel !', 'enthousiasme')
export const SUIVANTE = d('lulu', 'Encore une phrase ! Elle est plus longue.', 'joie')
export const RELANCE = d('plume', 'Je lis tous les mots, puis je cherche celui qui commence la phrase.', 'calme')
export const RELANCE_SUITE = d('plume', 'Je relis le début. Quel mot vient après ?', 'curiosite')
export const AU_CIEL = d('lulu', 'La phrase est finie ! Saute au Ciel !', 'joie', 2)
export const NOTES = {
  debut: d('plume', 'Une phrase commence par une majuscule.', 'calme'),
  suite: d('plume', 'Non, pas encore ce mot. Je relis le début.', 'calme'),
  fin: d('plume', 'Le dernier mot a un point derrière lui.', 'curiosite'),
  ecarte: d('plume', 'Je mets de côté ce que j’ai déjà essayé.', 'calme'),
}
export const BRAVOS = [d('lulu', 'Bravo ! Tu sautes comme un mulot !', 'joie', 2), d('lulu', 'Au Ciel ! Au Ciel !', 'joie', 2), d('lulu', 'Gagné ! Tu as sauté toute la marelle !', 'joie', 3)]
/** La phrase, dite quand elle est finie (pour enregistrer la voix de Lulu). */
export const PHRASES: Replique[] = MARELLES.flat().map((m) => d('lulu', m.phrase, 'joie'))
