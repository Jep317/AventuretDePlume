// Barnabé doit rire (jeu annexe 11, lot JA7) : tout ce qui se lit et tout ce qui se dit. PROPOSÉ, à relire en jeu par
// Jérémie. Lino a des blagues, mais il a perdu les chutes. Trois fins par blague : la drôle ; une fin vraie, ou possible,
// mais pas drôle ; une fin qui n'a rien à voir. Il faut comprendre le jeu de mots.
import type { Emotion } from '../../../src/adventure/noyau/emotions'

export interface Replique { qui: string; texte: string; emotion: Emotion }
const d = (qui: string, texte: string, nom: Emotion['nom'], force: Emotion['force'] = 1): Replique => ({ qui, texte, emotion: { nom, force } })

export interface Blague { question: string; drole: string; serieuse: string; rien: string }
/** Deux tournées de quatre blagues ; la dernière est pour Barnabé. */
export const SERIES: Blague[][] = [
  [
    { question: 'Quelle lettre est toujours mouillée ?', drole: 'La lettre O, comme de l’eau !', serieuse: 'La lettre tombée dans la flaque.', rien: 'La lettre du lundi.' },
    { question: 'Quel fruit les poissons détestent-ils ?', drole: 'La pêche !', serieuse: 'La pomme, ils n’en mangent pas.', rien: 'La brouette.' },
    { question: 'Pourquoi les oiseaux volent-ils vers le sud ?', drole: 'Parce qu’à pied, c’est trop long !', serieuse: 'Parce qu’il y fait plus chaud.', rien: 'Parce que la soupe est verte.' },
    { question: 'Qui fait le tour du monde en restant dans son coin ?', drole: 'Un timbre !', serieuse: 'Un grand voyageur.', rien: 'Une chaussette.' },
  ],
  [
    { question: 'Que dit un zéro à un huit ?', drole: 'Jolie ceinture !', serieuse: 'Bonjour, monsieur le huit.', rien: 'Passe-moi le sel.' },
    { question: 'Qu’est-ce qui est jaune et qui attend ?', drole: 'Jonathan !', serieuse: 'Un citron sur la table.', rien: 'Une fraise pressée.' },
    { question: 'Pourquoi les plongeurs sautent-ils en arrière ?', drole: 'Sinon, ils tombent dans le bateau !', serieuse: 'Pour garder leur masque sur le nez.', rien: 'Parce que le lundi, il pleut.' },
    { question: 'Quel est l’oiseau le plus heureux ?', drole: 'Le hibou, car sa femme est chouette !', serieuse: 'Le merle, car il chante bien.', rien: 'Le camion, car il roule vite.' },
  ],
]
/** À qui on raconte les trois premières (ils entrent à la poste), et comment chacun rit. */
export const PUBLIC = ['mila', 'hector', 'lucien'] as const
export const RIRES: Record<string, Replique> = {
  mila: d('mila', 'Hi hi hi ! Elle est trop bien ! Je vais la dire à tout le monde !', 'joie', 2),
  hector: d('hector', 'Ho. Ho. Ho. Voilà, j’ai ri. C’était fort drôle.', 'joie'),
  lucien: d('lucien', 'Ha ha… ha… Oh, rire, ça fatigue… Bonne nuit.', 'joie'),
}
export const HMPF = [
  d('barnabe', 'Hmpf.', 'tristesse'),
  d('barnabe', 'Hmpf… Je ne ris pas. J’ai une plume dans la gorge.', 'gene'),
  d('barnabe', 'Hhh… hmpf ! Non, non. Je tousse.', 'gene', 2),
]
export const ECLAT = d('barnabe', 'Ha… Ha ha… HA HA HA ! Arrête, ça secoue le plâtre !', 'joie', 3)
export const MERCI = d('barnabe', 'Ouf… Je n’avais pas ri depuis ma chute. Merci, les petits.', 'tendresse', 2)

export const PROPOSER = [
  d('lino', 'Barnabé ne rit jamais, avec sa patte dans le plâtre. J’ai des blagues pour lui !', 'enthousiasme'),
  d('lino', 'Mais j’ai perdu la fin de chaque blague. Tu m’aides ?', 'gene'),
]
export const REPROPOSER = [d('lino', 'J’ai encore des blagues sans fin ! On fait rire Barnabé ?', 'malice')]
export const PLUS_TARD = d('lino', 'D’accord ! Je garde mes blagues au chaud.', 'joie')
export const TITRE = 'Quelle fin est la plus drôle ?'
export const CONSIGNE = d('lino', 'Lis les trois fins, et choisis celle qui fait rire !', 'enthousiasme')
export const SUIVANTE = d('lino', 'J’en ai une autre !', 'malice')
export const POUR_BARNABE = d('lino', 'La dernière, c’est pour Barnabé !', 'malice', 2)
export const PRENDRE = 'C’est celle-là !'
export const RELANCE = d('plume', 'Je relis la question, puis chaque fin.', 'calme')
export const NOTES = {
  serieuse: d('lino', 'Oui, ça se peut… Mais ce n’est pas drôle !', 'curiosite'),
  rien: d('lino', 'Euh… Ça n’a rien à voir avec ma question !', 'surprise'),
  /** La deuxième fois : comment marche une blague. */
  mots: d('plume', 'Dans une blague, un mot peut vouloir dire deux choses.', 'curiosite'),
}
export const TROUVE = d('lino', 'Hi hi ! C’est ça ! Je vais la raconter.', 'joie', 2)
export const FINI = d('lino', 'On a réussi ! Barnabé a ri !', 'joie', 3)
/** Ce que Lino raconte à voix haute, une fois la fin trouvée (pour enregistrer sa voix). */
export const RACONTEES: Replique[] = SERIES.flat().flatMap((b) => [d('lino', b.question, 'malice'), d('lino', b.drole, 'malice', 2)])
