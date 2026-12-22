// La carte postale de Plume (jeu annexe 18, lot JA4) : tout ce qui se lit et tout ce qui se dit. PROPOSÉ, à relire en jeu
// par Jérémie. Les cartes et les réponses se lisent (la voix ne les dit que si l'enfant demande à lire avec Plume).
import { DEFAULT_DICTEES } from '../../../src/data/dictees'
import type { Emotion } from '../../../src/adventure/noyau/emotions'

export interface Replique { qui: string; texte: string; emotion: Emotion }
const d = (qui: string, texte: string, nom: Emotion['nom'], force: Emotion['force'] = 1, nuance?: string): Replique => ({ qui, texte, emotion: { nom, force, ...(nuance ? { nuance } : {}) } })

/** Les amis restés sur les îles : les mascottes du vestiaire (moins celle qui joue). `reponse` : la carte qu'on reçoit. */
export const AMIS = {
  pistache: { cher: 'Cher Pistache', reponse: 'J’ai lu ta carte tout de suite. Il y a un petit trou noir au milieu. Pardon, j’ai éternué !' },
  roussette: { cher: 'Chère Roussette', reponse: 'J’ai caché ta carte sous mon lit. C’est un secret. Chut !' },
  boulon: { cher: 'Cher Boulon', reponse: 'Bip ! J’ai lu ta carte dix fois. La dixième, j’ai souri.' },
  rubis: { cher: 'Cher Rubis', reponse: 'J’ai fait une chanson avec ta carte. Maintenant, toute l’île chante. Très faux, mais très fort !' },
  gribouille: { cher: 'Cher Gribouille', reponse: 'J’ai sauté de joie ! Le vase est tombé. La table aussi. Écris-moi encore !' },
  caramel: { cher: 'Cher Caramel', reponse: 'J’ai rangé ta carte près de mes carottes. C’est la meilleure place de la maison.' },
  paillette: { cher: 'Chère Paillette', reponse: 'J’ai collé des étoiles sur ta carte. Elle brille la nuit. Je n’arrive plus à dormir !' },
} as const
export type Ami = keyof typeof AMIS
export const NOM_AMI = (a: Ami) => a[0].toUpperCase() + a.slice(1)

/** Une image, sa phrase à remettre dans l'ordre, ses deux phrases où il manque un mot (entre crochets, pris dans les
 *  dictées : lui seul s'écrit). Le mot ne se voit pas ailleurs sur la carte. */
export const IMAGES = {
  phare: { legende: 'Le grand phare', phrase: ['Ici,', 'un grand phare', 'brille', 'sur la mer.'], trous: ['Il y a aussi un [bateau] bleu.', 'Ce sont de belles [vacances] !'] },
  village: { legende: 'Le petit village', phrase: ['Ce village', 'est petit,', 'mais tout le monde', 'est gentil.'], trous: ['Je connais toute la [rue].', 'Je vais [chez] Rosalie manger une brioche.'] },
  poste: { legende: 'La poste de Barnabé', phrase: ['Chaque matin,', 'je porte', 'des lettres', 'aux voisins.'], trous: ['J’ai un gros [sac] sur le ventre.', 'J’aime [beaucoup] mon travail.'] },
  ponton: { legende: 'Le port', phrase: ['La loutre Ondine', 'conduit', 'son bateau', 'jusqu’au village.'], trous: ['Quand il y a des vagues, elle veut [chanter].', 'Brrr ! L’[eau] est froide.'] },
} as const
export type Image = keyof typeof IMAGES
export const MOT = /\[([^\]]+)\]/
export const motDe = (trou: string) => trou.match(MOT)![1]
export const nue = (t: string) => t.replace(MOT, '$1')
/** Le texte d'une carte, ligne par ligne, sans la signature. */
export const texteDe = (a: Ami, i: Image): string[] => [`${AMIS[a].cher},`, IMAGES[i].phrase.join(' '), ...IMAGES[i].trous.map(nue)]

export const PROPOSER = [
  d('barnabe', 'Hmpf. Tes amis, sur les îles… Ils savent où tu es ?', 'curiosite'),
  d('barnabe', 'J’ai des cartes postales. Tu veux leur écrire ?', 'tendresse', 1, 'bourru'),
]
export const REPROPOSER = [d('barnabe', 'Hmpf. Encore une carte pour tes amis ?', 'curiosite')]
export const PLUS_TARD = d('barnabe', 'Bon. Les cartes ne vont pas s’envoler.', 'calme', 1, 'bourru')
export const QUESTIONS = {
  ami: d('barnabe', 'À qui veux-tu écrire ?', 'curiosite'),
  image: d('barnabe', 'Choisis une image. Ils voudront voir.', 'calme'),
  phrase: d('barnabe', 'Ma phrase est toute mélangée. Remets-la dans l’ordre.', 'gene', 1, 'bourru'),
  mot: d('barnabe', 'Il manque un mot. Écoute bien.', 'calme'),
}
export const RELIRE = d('plume', 'Je relis ma carte, et hop, à la poste !', 'joie')
export const PARTIE = d('barnabe', 'Pas mal. Elle part ce soir.', 'fierte', 1, 'bourru')
export const GARDEE = d('barnabe', 'J’en accroche une pareille au mur. Hmpf. C’est pour décorer.', 'tendresse', 1, 'il cache son émotion')
export const COURRIER = d('barnabe', 'Hmpf. Du courrier. Pour toi, cette fois !', 'joie')
export const CHAUD = d('plume', 'Une réponse ! Ça fait chaud au cœur.', 'joie', 2)

/** Les mots écrits, tels que la dictée les dit : à enregistrer (src/ecrire.ts). */
export const MOTS_A_ECRIRE: string[] = Object.values(IMAGES).flatMap((i) => i.trous.map(motDe))
const dit = (mot: string) => { const w = DEFAULT_DICTEES.flatMap((x) => x.words).find((x) => x.text === mot); return w?.say ?? mot }
export const DICTEES = MOTS_A_ECRIRE.flatMap((m) => [d('barnabe', `Écris : ${dit(m)}.`, 'calme'), d('barnabe', `${dit(m)}.`, 'calme', 1, 'lentement')])
