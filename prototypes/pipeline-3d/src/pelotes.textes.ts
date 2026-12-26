// La commande de Gisèle (jeu annexe 25) : tout ce qui se dit et s'écrit. PROPOSÉ, à relire en jeu par Jérémie.
// Enregistré par outils/voix/repliques.ts. La commande (les nombres en lettres) n'est jamais dite : l'enfant la lit.
import type { Emotion } from '../../../src/adventure/noyau/emotions'

interface Replique { qui: string; texte: string; emotion: Emotion }
const d = (qui: string, texte: string, nom: Emotion['nom'], force: Emotion['force'] = 1): Replique => ({ qui, texte, emotion: { nom, force } })

export const PROPOSER = [
  d('plume', 'Oh ! Une caisse de laine, avec un mot de Gisèle.', 'surprise'),
  d('plume', 'C’est sa commande de pelotes. On la prépare ?', 'curiosite'),
]
export const REPROPOSER = [d('plume', 'La laine de Gisèle est toujours là. On prépare sa commande ?', 'curiosite')]
export const PLUS_TARD = d('plume', 'La laine peut attendre. Elle est bien au chaud.', 'calme')
export const REGLE = d('plume', 'Je lis le mot : combien de pelotes, et de quelle couleur ?', 'curiosite')
export const PRETE = d('plume', 'La commande est prête ! Il reste un peu de laine pour une écharpe.', 'joie')
export const CHOISIR = d('plume', 'De quelle couleur ? Et pour qui ?', 'curiosite')
export const PARTIE = d('plume', 'J’emporte la laine chez Gisèle, à l’alpage.', 'joie')
/** Chez Gisèle, à l'alpage. */
export const GISELE_RECOIT = [
  d('gisele', 'Ma laine ! Le compte est bon. Tu lis bien les nombres !', 'joie', 2),
  d('gisele', 'Et une écharpe à tricoter ? Mes aiguilles sont déjà parties !', 'joie'),
]
export const ANATOLE_PORTE = d('anatole', 'Quelle douce écharpe ! Je vais m’endormir debout.', 'tendresse')

export const COULEURS = [
  { id: 'rouge', des: 'rouges', teinte: '#C8483A' },
  { id: 'bleu', des: 'bleues', teinte: '#3F78B5' },
  { id: 'jaune', des: 'jaunes', teinte: '#E0A92E' },
] as const
export type Couleur = (typeof COULEURS)[number]['id']
/** Le nom d'une couleur au féminin (« une écharpe bleue »). */
export const AU_FEMININ: Record<Couleur, string> = { rouge: 'rouge', bleu: 'bleue', jaune: 'jaune' }
export const POUR = [{ id: 'barnabe', nom: 'Barnabé' }, { id: 'lucien', nom: 'Lucien' }, { id: 'anatole', nom: 'Anatole' }] as const

/** Les commandes : trois nombres en lettres, un par couleur, jamais dans l'ordre de la caisse ; on tourne d'une fois à l'autre. */
export const COMMANDES: { lettres: string; n: number; couleur: Couleur }[][] = [
  [{ lettres: 'quinze', n: 15, couleur: 'bleu' }, { lettres: 'trente', n: 30, couleur: 'jaune' }, { lettres: 'quarante', n: 40, couleur: 'rouge' }],
  [{ lettres: 'vingt-deux', n: 22, couleur: 'jaune' }, { lettres: 'treize', n: 13, couleur: 'rouge' }, { lettres: 'trente-cinq', n: 35, couleur: 'bleu' }],
]
export const indice = (c: { lettres: string; n: number }) => `« ${c.lettres[0].toUpperCase() + c.lettres.slice(1)} », c’est ${c.n}.`

export const NOTES = {
  vide: 'Prends des pelotes : un panier en contient dix.',
  trop: 'Il y a trop de pelotes. Tu peux en reposer.',
  'pas-assez': 'Il manque encore des pelotes.',
  arrange: 'Comptons ensemble. Regarde le total, et finis !',
  juste: 'C’est le bon nombre !',
} as const
/** La couleur est fausse : on invite à relire, sans la dire ; à la troisième fois, les mauvaises pelotes retournent dans la caisse. */
export const NOTES_COULEUR = {
  fausse: 'Il y a une erreur de couleur. Relis la commande !',
  rangee: 'Je range les pelotes qui ne vont pas. Relis bien la couleur !',
} as const
export const PHRASES_NOTES = [...Object.values(NOTES), ...Object.values(NOTES_COULEUR)].map((texte) => ({ qui: 'plume', texte }))
export const BOUTONS = { oui: 'Je la prépare', non: 'Une autre fois', halte: 'La laine de Gisèle' }
