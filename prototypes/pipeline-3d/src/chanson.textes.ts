// La chanson de Pépin (jeu annexe 15, lot JA8) : tout ce qui se dit et s'écrit. PROPOSÉ, à relire en jeu par Jérémie.
// Enregistré par outils/voix/repliques.ts. Les vers s'écrivent ; Pépin ne les dit qu'une fois le mot choisi.
// Rien ici ne parle des lettres violettes : ce jeu s'ouvre dès la rencontre avec Pépin, parfois avant la fin de leur mystère.
import type { Emotion } from '../../../src/adventure/noyau/emotions'

interface Replique { qui: string; texte: string; emotion: Emotion }
const d = (qui: string, texte: string, nom: Emotion['nom'], force: Emotion['force'] = 1, nuance?: string): Replique => ({ qui, texte, emotion: { nom, force, ...(nuance ? { nuance } : {}) } })

export const PROPOSER = [
  d('pepin', 'Oh… C’est toi, Plume ? Tu peux rester. Je me cache moins, maintenant.', 'gene', 1, 'timide, tout bas'),
  d('pepin', 'J’ai un air de flûte, mais il me manque des mots. Tu m’aides à finir ma chanson ?', 'curiosite', 1, 'timide'),
]
export const REPROPOSER = [d('pepin', 'Tu reviens pour ma chanson ? On peut changer des mots.', 'joie', 1, 'timide')]
export const PLUS_TARD = d('pepin', 'D’accord. Je vais jouer tout doucement en t’attendant.', 'calme', 1, 'timide')
export const REGLE = d('pepin', 'Choisis un mot qui finit par le même son. Alors, ma chanson rime !', 'curiosite')
export const RIME = [
  d('pepin', 'Oh oui ! Ça rime !', 'joie'),
  d('pepin', 'C’est joli, dans ma flûte !', 'joie'),
  d('pepin', 'Je n’y aurais jamais pensé.', 'surprise'),
  d('pepin', 'Et voilà la fin. Elle est toute à nous !', 'joie', 2),
]
export const ON_CHANTE = d('pepin', 'Je la joue en entier. Ne me regarde pas trop, d’accord ?', 'gene', 1, 'timide et content')
export const BRAVO = d('plume', 'Bravo, Pépin ! C’est la plus belle chanson de la forêt !', 'joie', 2)
export const MERCI = d('pepin', 'Merci… Je la jouerai encore. Même devant du monde. Peut-être.', 'joie', 1, 'timide et fier')

/** Un couplet : deux vers ; le dernier mot du second est à choisir. Deux mots riment, et les deux sont bons. */
export interface Couplet {
  vers: [string, string]
  /** Le mot avec lequel il faut rimer. */
  fin: string
  mots: string[]
  riment: string[]
}
export const COUPLETS: Couplet[] = [
  { vers: ['Dans la forêt, il fait très beau.', 'Je joue un air pour un'], fin: 'beau', mots: ['mouton', 'oiseau', 'renard', 'chapeau'], riment: ['oiseau', 'chapeau'] },
  { vers: ['Le vent s’endort dans le sapin.', 'Il rêve d’un petit'], fin: 'sapin', mots: ['lapin', 'gâteau', 'pain', 'cheval'], riment: ['lapin', 'pain'] },
  { vers: ['La lune a mis son manteau blanc.', 'Elle danse avec un'], fin: 'blanc', mots: ['cochon', 'hibou', 'éléphant', 'serpent'], riment: ['éléphant', 'serpent'] },
  { vers: ['Viens à la fête, ma chanson !', 'Je t’ai gardé un gros'], fin: 'chanson', mots: ['poisson', 'cadeau', 'bonbon', 'gâteau'], riment: ['bonbon', 'poisson'] },
]
/** Le second vers, fini. */
export const secondVers = (k: number, mot: string): string => `${COUPLETS[k].vers[1]} ${mot}.`
/** Ce que Pépin chante : les quatre premiers vers, et les huit fins possibles. */
export const PREMIERS = COUPLETS.map((c) => d('pepin', c.vers[0], 'joie', 1, 'il chantonne'))
export const SECONDS = COUPLETS.flatMap((c, k) => c.riment.map((m) => d('pepin', secondVers(k, m), 'joie', 1, 'il chantonne')))
/** Deux mots à comparer à l'oreille : celui du vers, puis celui qu'on tient. */
export const duo = (k: number, mot: string): string => `${COUPLETS[k].fin}… ${mot}.`
export const DUOS = COUPLETS.flatMap((c, k) => c.mots.map((m) => d('pepin', duo(k, m), 'calme', 1, 'lentement, les deux mots bien séparés')))

export const NOTES = {
  faux: 'Ma flûte grince. Ça ne finit pas pareil.',
  ecoute: 'Touche le haut-parleur. On écoute les deux mots.',
  moins: 'J’enlève un mot qui ne rime pas. Relis les autres !',
} as const
export const PHRASES_NOTES = Object.values(NOTES).map((texte) => ({ qui: 'pepin', texte }))
export const TITRE = 'Choisis le mot qui rime.'
export const BOUTONS = { oui: 'Je t’aide !', non: 'Une autre fois', chanter: 'Chanter', ecouter: '🔊 Écouter', encore: 'La réécouter', changer: 'Changer des mots', fini: 'J’ai fini' }
