// Les panneaux de Chevrette (jeu annexe 24) : tout ce qui se dit et ce qui est écrit sur les pancartes. PROPOSÉ, à relire
// en jeu par Jérémie. Enregistré par outils/voix/repliques.ts. Une pancarte n'est lue tout haut que si l'enfant demande
// à la lire avec Plume.
import type { Emotion } from '../../../src/adventure/noyau/emotions'

interface Replique { qui: string; texte: string; emotion: Emotion }
const d = (qui: string, texte: string, nom: Emotion['nom'], force: Emotion['force'] = 1, nuance?: string): Replique => ({ qui, texte, emotion: { nom, force, ...(nuance ? { nuance } : {}) } })

export const PROPOSER = [
  d('gisele', 'Chevrette a mélangé toutes mes pancartes ! Plus personne ne s’y retrouve.', 'surprise', 2),
  d('gisele', 'Tu les lis et tu les remets à leur place ?', 'curiosite'),
]
export const REPROPOSER = [d('gisele', 'Mes pancartes sont toujours mélangées. On les range ?', 'curiosite')]
export const PLUS_TARD = d('gisele', 'Ça ne presse pas. Mes brebis, elles, ne savent pas lire.', 'calme')
export const REGLE = d('plume', 'Je lis les pancartes. J’en touche deux, et elles changent de place.', 'curiosite')
export const MERCI = d('gisele', 'Merci ! Chacun retrouve son chemin.', 'joie')
export const RIRE = d('chevrette', 'Hi hi ! C’était moi ! Je vais recommencer ailleurs !', 'joie', 2)

/** À l'observatoire, une fois les pancartes de l'alpage rangées. */
export const ENCORE_ELLE = d('plume', 'Oh ! Chevrette a aussi mélangé les pancartes d’ici. Je peux les ranger.', 'surprise')
export const QUESTION_ICI = d('plume', 'On remet ces pancartes à leur place ?', 'curiosite')
export const TANT_PIS = d('plume', 'Je les rangerai plus tard.', 'calme')
export const FINI_ICI = d('plume', 'Voilà ! Tout est rangé. Quelle farceuse, cette Chevrette !', 'joie')

export const NOTES = {
  juste: 'Chaque pancarte est à sa place !',
  reste: { 2: 'Il reste deux pancartes mal placées. Relis-les.', 3: 'Il reste trois pancartes mal placées. Relis-les.', 4: 'Les quatre pancartes sont mal placées. Relis-les.' } as Record<number, string>,
  sures: 'Les pancartes vertes sont à leur place. Cherche les autres.',
  posee: 'J’en ai remis une à sa place. À toi pour la suite !',
  echange: 'Il n’en reste que deux. Échange-les !',
} as const
export const PHRASES_NOTES = [NOTES.juste, ...Object.values(NOTES.reste), NOTES.sures, NOTES.posee, NOTES.echange].map((texte) => ({ qui: 'plume', texte }))

/** Les pancartes de chaque lieu : l'endroit, ce qui est écrit, et la question qui met sur la voie. */
export interface Pancarte { id: string; texte: string; question: string }
export const LIEUX: Record<string, Pancarte[]> = {
  'montagne.alpage': [
    { id: 'etable', texte: 'Chut ! Les brebis dorment ici la nuit.', question: 'Où dorment les brebis ?' },
    { id: 'ferme', texte: 'Frappe à la porte de Gisèle avant d’entrer.', question: 'Où habite Gisèle ?' },
    { id: 'abreuvoir', texte: 'Ici, on boit de l’eau fraîche.', question: 'Où y a-t-il de l’eau ?' },
    { id: 'enclos', texte: 'Ferme bien la barrière !', question: 'Où y a-t-il une barrière ?' },
  ],
  'montagne.observatoire': [
    { id: 'banc', texte: 'Assieds-toi et repose tes pattes.', question: 'Où peut-on s’asseoir ?' },
    { id: 'miroirs', texte: 'Ne touche pas les miroirs avec tes doigts.', question: 'Où sont les grands miroirs ?' },
    { id: 'lunette', texte: 'Regarde les étoiles avec un seul œil.', question: 'Avec quoi regarde-t-on les étoiles ?' },
    { id: 'escalier', texte: 'Attention, l’escalier descend !', question: 'Par où descend-on ?' },
  ],
}
/** Lire avec Plume, et les questions : des phrases entières, qui s'enregistrent. */
export const PHRASES_PANCARTES = Object.values(LIEUX).flat().flatMap((p) => [{ qui: 'plume', texte: p.texte }, { qui: 'plume', texte: p.question }])
export const BOUTONS = { valider: 'C’est bon !', lire: '🔊 Lire avec Plume', oui: 'On les range', non: 'Plus tard' }
