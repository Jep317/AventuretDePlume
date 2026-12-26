// La gazette de Margot (jeu annexe 5, lot JA9) : tout ce qui se lit et tout ce qui se dit. PROPOSÉ, à relire en jeu par
// Jérémie. Trois titres par image : le vrai, celui de Margot (elle exagère), et un faux tout proche du vrai. Rien n'est dit
// de ce qu'il y a à lire : la voix ne lit un titre que si l'enfant demande à lire avec Plume.
import type { Emotion } from '../../../src/adventure/noyau/emotions'
import type { Replique } from './gouter.textes'
const d = (qui: string, texte: string, nom: Emotion['nom'], force: Emotion['force'] = 1): Replique => ({ qui, texte, emotion: { nom, force } })

export const NUMEROS = ['banc', 'quai', 'boulangerie', 'rue'] as const
export type Numero = (typeof NUMEROS)[number]
export const CHOIX = ['vrai', 'margot', 'faux'] as const
export type Choix = (typeof CHOIX)[number]

export const TITRES: Record<Numero, Record<Choix, string>> = {
  banc: { vrai: 'Un chat se repose sur un banc', margot: 'ALERTE ! Un tigre garde la place !', faux: 'Un chat se repose sur un toit' },
  quai: { vrai: 'Le Capitaine est assis sur son banc', margot: 'CATASTROPHE ! La mer avale le quai !', faux: 'Le Capitaine nage dans la mer' },
  boulangerie: { vrai: 'Rosalie attend devant sa boulangerie', margot: 'INCROYABLE ! Un gâteau géant roule dans la rue !', faux: 'Rosalie dort devant sa boulangerie' },
  rue: { vrai: 'Milo joue près du toboggan', margot: 'EXPLOIT ! Milo glisse jusqu’à la lune !', faux: 'Milo joue sous la pluie' },
}
/** Ce que montre l'image (pour le lecteur d'écran). */
export const NOM: Record<Numero, string> = { banc: 'le banc de la place', quai: 'le bout du quai', boulangerie: 'la boulangerie', rue: 'l’aire de jeux de la rue' }

export const PROPOSER = [
  d('margot', 'Je veux faire un grand journal ! Mais on dit que j’exagère…', 'gene'),
  d('margot', 'Il me faut un reporter. Tu regardes, et tu choisis le titre ?', 'enthousiasme'),
]
export const REPROPOSER = [d('margot', 'Mon reporter ! Tu viens pour le journal ?', 'joie')]
export const PLUS_TARD = d('margot', 'D’accord. Je garde l’encre au frais.', 'calme')
export const CONSIGNE = d('plume', 'Je regarde bien l’image. Quel titre vais-je imprimer ?', 'curiosite')
export const RELANCE = d('plume', 'Je lis les trois titres, puis j’en touche un.', 'calme')
export const IMPRIMER = d('margot', 'Et hop, on imprime !', 'enthousiasme', 2)

/** Le lendemain, avec le vrai titre. */
export const VRAI = [
  d('hector', 'Voilà un journal sérieux. Chaque mot est vrai.', 'joie'),
  d('lucie', 'Bravo, Plume ! Et bravo, Margot !', 'joie', 2),
]
export const FIERE = d('margot', 'Un vrai reporter ! Ton journal est sur le panneau.', 'joie', 2)
/** Avec celui de Margot : tout le monde arrive avec une casserole sur la tête. */
export const AFFOLES: Record<Numero, Replique> = {
  banc: d('rosalie', 'Un tigre ! Où est le tigre ? J’ai mis ma casserole !', 'peur', 2),
  quai: d('rosalie', 'La mer arrive ! J’ai mis ma casserole !', 'peur', 2),
  boulangerie: d('rosalie', 'Un gâteau géant ? Je n’ai rien fait ! J’ai mis ma casserole !', 'peur', 2),
  rue: d('rosalie', 'Milo est sur la lune ? Et s’il retombe ? J’ai mis ma casserole !', 'peur', 2),
}
export const CASSEROLE = d('hector', 'Cette casserole sent la soupe.', 'fierte')
export const OUPS = d('margot', 'Oups. J’ai peut-être exagéré un tout petit peu.', 'gene')
/** Avec le faux : ils ont cherché, et n'ont rien vu de tel. */
export const PERPLEXES: Record<Numero, Replique> = {
  banc: d('rosalie', 'J’ai regardé sur tous les toits. Pas un seul chat !', 'surprise'),
  quai: d('rosalie', 'Dans la mer ? Le Capitaine était tout sec !', 'surprise'),
  boulangerie: d('rosalie', 'Moi, je dormais ? Et qui a fait le pain ?', 'surprise'),
  rue: d('rosalie', 'Quelle pluie ? Mon linge est tout sec !', 'surprise'),
}
export const VERIFIER = d('margot', 'Tiens, tiens. Même moi, je n’y avais pas pensé !', 'malice')

export const RECTIFICATIF = d('margot', 'Vite, un rectificatif ! On imprime le vrai titre.', 'enthousiasme')
export const RELIRE = d('plume', 'Je regarde l’image, et je relis chaque mot.', 'calme')
export const SOULAGES = d('hector', 'Ah, je préfère. Merci, Plume.', 'joie')

export const ENCORE = 'Un nouveau numéro', RELIRE_JOURNAUX = 'Relire mes journaux'
