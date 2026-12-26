// La machine à inventions de Noisette et Moka (jeu annexe 3, lot JA8) : tout ce qui se dit et s'écrit. PROPOSÉ, à relire en
// jeu par Jérémie. Enregistré par outils/voix/repliques.ts. Une commande n'est jamais dite : l'enfant la lit. La phrase
// de la machine se dit seulement après le levier, morceau par morceau (18 morceaux enregistrés, 216 inventions).
import type { Emotion } from '../../../src/adventure/noyau/emotions'

interface Replique { qui: string; texte: string; emotion: Emotion }
const d = (qui: string, texte: string, nom: Emotion['nom'], force: Emotion['force'] = 1, nuance?: string): Replique => ({ qui, texte, emotion: { nom, force, ...(nuance ? { nuance } : {}) } })

export const PROPOSER = [
  d('noisette', 'Ohé, Plume ! Notre machine marche ! Elle fabrique ce qu’on lui écrit.', 'enthousiasme', 2),
  d('noisette', 'Tu viens l’essayer avec nous ?', 'curiosite'),
]
export const REPROPOSER = [d('noisette', 'La machine est encore chaude ! Tu viens inventer ?', 'enthousiasme')]
export const PLUS_TARD = d('noisette', 'D’accord ! La machine ne s’envolera pas. Enfin, je crois.', 'joie')
export const REGLE = d('noisette', 'Tourne les trois rouleaux pour écrire une phrase. Puis tire le levier !', 'enthousiasme')
/** La toute première invention : tout est permis. */
export const LIBRE = d('moka', 'Choisis les mots que tu veux !', 'joie', 2)
export const CA_MARCHE = [
  d('moka', 'Elle est vivante ! Elle est vivante !', 'joie', 3),
  d('noisette', 'Je le note dans mon carnet : ça marche.', 'fierte'),
]
/** Quand une invention sort (une à la fois, à tour de rôle). */
export const SORTIES = [
  d('moka', 'Ha ha ! Encore ! Encore !', 'joie', 3),
  d('noisette', 'Exactement comme sur mon dessin !', 'fierte'),
  d('moka', 'Celle-là, je veux dormir avec !', 'joie', 2),
  d('noisette', 'Il ne manque pas un boulon. Bravo, la machine !', 'fierte'),
]
export const QUE_FAIRE = d('noisette', 'On a des commandes du village ! Que veux-tu faire ?', 'curiosite')
export const LIS_COMMANDE = d('noisette', 'Lis la commande, et devine ce qu’il faut fabriquer.', 'curiosite')
export const JUSTE = [
  d('noisette', 'C’est tout à fait la commande ! Elle part ce soir.', 'fierte', 2),
  d('moka', 'Bravo ! Je l’emballe ! Enfin, si elle veut bien.', 'joie', 2),
]
export const PLUS_DE_COMMANDE = d('noisette', 'Toutes les commandes sont prêtes ! Maintenant, on invente !', 'fierte', 2)
export const INSTALLER = d('moka', 'On la porte au village ! Tu la verras sur la place.', 'joie', 2)
export const AU_REVOIR = d('moka', 'Reviens vite ! La machine a encore plein d’idées !', 'joie', 2)

/** Les morceaux de la phrase : un par rouleau. Noisette commence, Moka lui coupe la parole, Noisette finit. */
export const OBJETS = [
  { id: 'bateau', texte: 'Un bateau' },
  { id: 'lit', texte: 'Un lit' },
  { id: 'téléphone', texte: 'Un téléphone' },
  { id: 'auto', texte: 'Une auto' },
  { id: 'ballon', texte: 'Un ballon' },
  { id: 'cadeau', texte: 'Un cadeau' },
] as const
export const ACTIONS = [
  { id: 'chante', texte: 'qui chante' },
  { id: 'vole', texte: 'qui vole' },
  { id: 'brille', texte: 'qui brille' },
  { id: 'danse', texte: 'qui danse' },
  { id: 'saute', texte: 'qui saute' },
  { id: 'ronfle', texte: 'qui ronfle' },
] as const
export const ACCESSOIRES = [
  { id: 'lunettes', texte: 'avec des lunettes' },
  { id: 'chapeau', texte: 'avec un chapeau' },
  { id: 'moustache', texte: 'avec une moustache' },
  { id: 'roulettes', texte: 'avec des roulettes' },
  { id: 'parapluie', texte: 'avec un parapluie' },
  { id: 'écharpe', texte: 'avec une écharpe' },
] as const
export const ROULEAUX = [OBJETS, ACTIONS, ACCESSOIRES] as const
/** Un numéro par rouleau. */
export type Phrase = [objet: number, action: number, accessoire: number]
export const ecrire = (p: Phrase): string => `${p.map((k, r) => ROULEAUX[r][k].texte).join(' ')}.`
const voixDe = ['noisette', 'moka', 'noisette'] as const, FIN = ['…', '…', ' !']
/** Ce que les écureuils lisent quand le levier est tiré. */
export const LUE = ROULEAUX.map((l, r) => l.map((x) => d(voixDe[r], x.texte + FIN[r], 'enthousiasme', r === 2 ? 2 : 1)))

/** Les commandes : trois lignes, une par rouleau ; l'objet n'est jamais nommé. Chaque morceau sert une fois. */
export interface Commande { id: string; de: string; lignes: [string, string, string]; bonne: Phrase }
export const COMMANDES: Commande[] = [
  { id: 'capitaine', de: 'Le Capitaine', lignes: ['Je veux aller sur l’eau.', 'Je veux entendre de la musique.', 'Et s’il pleut, je veux rester au sec !'], bonne: [0, 0, 4] },
  { id: 'margot', de: 'Margot', lignes: ['Je veux parler à ma cousine, qui habite loin.', 'Je veux le voir même dans le noir.', 'Et il doit rouler derrière moi !'], bonne: [2, 2, 3] },
  { id: 'lucien', de: 'Lucien', lignes: ['Je veux faire la sieste.', 'Je veux la faire là-haut, dans les nuages.', 'Et j’ai souvent froid au cou.'], bonne: [1, 1, 5] },
  { id: 'milo', de: 'Milo', lignes: ['C’est pour jouer avec mes copains.', 'Il doit monter et descendre : hop, hop, hop !', 'Et il doit bien voir de près.'], bonne: [4, 4, 0] },
  { id: 'rosalie', de: 'Rosalie', lignes: ['Je veux porter mes gâteaux par la route.', 'Je veux qu’elle fasse des pas de valse.', 'Et le soleil lui chauffe la tête !'], bonne: [3, 3, 1] },
  { id: 'hector', de: 'Hector', lignes: ['C’est une surprise, avec un ruban.', 'Chut ! Elle dort, et on l’entend de loin.', 'Et elle a des poils sous le nez, comme mon oncle.'], bonne: [5, 5, 2] },
]

/** Ce que Plume répond quand l'invention n'est pas la commande (elle sort quand même). */
export const NOTES = {
  autre: 'C’est drôle ! Mais ce n’est pas la commande. Relis-la !',
  garde: 'Ce qui va bien ne bouge plus.',
  question: ['Relis la première ligne. Que faut-il fabriquer ?', 'Relis la deuxième ligne. Que doit-il faire ?', 'Relis la troisième ligne. Qu’est-ce qu’il lui faut en plus ?'],
  tourne: 'Je tourne un rouleau pour t’aider. À toi de finir !',
  moins: 'J’enlève des mots qui ne vont pas. Relis bien !',
} as const
export const PHRASES_NOTES = [NOTES.autre, NOTES.garde, ...NOTES.question, NOTES.tourne, NOTES.moins].map((texte) => ({ qui: 'plume', texte }))

export const TITRES = { libre: 'Écris une phrase, puis tire le levier.', commande: 'Lis la commande et écris la bonne phrase.' }
export const BOUTONS = {
  oui: 'J’arrive !', non: 'Une autre fois', levier: 'Tire le levier !',
  commande: 'Lire une commande', inventer: 'Inventer', installer: 'La poser au village', fini: 'J’ai fini',
}
/** Le panneau de bois, sur le sentier (l'enfant le lit). */
export const PANCARTE = 'Chez Noisette et Moka'
