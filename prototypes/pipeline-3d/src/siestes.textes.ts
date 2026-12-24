// Les siestes du chat (jeu annexe 21, dans toute l'île) : tout ce qui se dit et s'écrit. PROPOSÉ, à relire en jeu par Jérémie.
// Enregistré par outils/voix/repliques.ts. Le chat de la place tient un carnet : une phrase par jour dit où il a dormi. L'enfant lit,
// cherche le chat, puis trouve la phrase qui va avec l'endroit. La voix ne lit une phrase du carnet que si on le lui demande.
import type { Emotion } from '../../../src/adventure/noyau/emotions'

interface Replique { qui: string; texte: string; emotion: Emotion }
const d = (texte: string, nom: Emotion['nom'], force: Emotion['force'] = 1): Replique => ({ qui: 'plume', texte, emotion: { nom, force } })

export const JOURS = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'] as const
export type Jour = (typeof JOURS)[number]
/** Le carnet : ce que le chat a écrit, et le lieu (l'histoire le nomme) où on le trouve. */
export const CARNET: Record<Jour, { lieu: string; phrase: string }> = {
  dimanche: { lieu: 'village.place', phrase: 'Dimanche, j’ai dormi sur le banc de la place.' },
  lundi: { lieu: 'village.boulangerie', phrase: 'Lundi, j’ai dormi au chaud, près du pain.' },
  mardi: { lieu: 'village.poste', phrase: 'Mardi, j’ai dormi sur un sac plein de lettres.' },
  mercredi: { lieu: 'village.rue-de-mirabou', phrase: 'Mercredi, j’ai dormi dans la rue, sous une boîte.' },
  jeudi: { lieu: 'port.bout-du-quai', phrase: 'Jeudi, j’ai dormi au bout du quai. Ça sent le poisson !' },
  vendredi: { lieu: 'riviere.rive-ouest', phrase: 'Vendredi, j’ai dormi près du moulin et de la rivière.' },
  samedi: { lieu: 'riviere.rive-est', phrase: 'Samedi, j’ai dormi à la halte, au bout des rails.' },
}
export const PROPOSER = [
  d('Le chat dort encore ! Et là, sur le banc… un tout petit carnet.', 'curiosite'),
  d('C’est le carnet de ses siestes. On le lit ?', 'joie'),
]
export const OUI = 'On le lit !'
export const PLUS_TARD = d('Je le repose. Il est très bien, là.', 'calme')
export const ICI = d('Regarde où il dort. Quelle phrase va avec cet endroit ?', 'curiosite')
export const TITRE = 'Où dort le chat ?'
export const PRENDRE = 'C’est ici !'
export const RELIS = d('Hum… Regarde bien autour de lui, et relis.', 'calme')
export const DIMANCHE = [
  d('Oui ! Oh… il ouvre un œil, et il s’en va !', 'surprise'),
  d('Il a six autres coins pour ses siestes. Son carnet dit où. On le cherche ?', 'curiosite'),
]
export const LE_VOILA = d('Chut… Le voilà ! Il ronfle.', 'joie')
/** Trouvé : il en reste 5, 4, 3, 2, 1. */
export const RESTE: Record<number, Replique> = {
  5: d('C’est bien ici ! Encore cinq siestes à trouver.', 'joie'),
  4: d('C’est bien ici ! Encore quatre siestes à trouver.', 'joie'),
  3: d('C’est bien ici ! Encore trois siestes à trouver.', 'joie'),
  2: d('C’est bien ici ! Encore deux siestes à trouver.', 'joie'),
  1: d('C’est bien ici ! Plus qu’une sieste à trouver.', 'joie'),
}
export const TOUTES = [
  d('Sept siestes ! On a trouvé tous ses coins secrets.', 'joie', 2),
  d('Oh, il a écrit une ligne de plus…', 'curiosite'),
]
/** La dernière ligne du carnet, une fois les sept siestes trouvées. */
export const DERNIERE = 'Aujourd’hui, je dors sur mon banc. Avec un ami, on dort mieux.'
export const BOUTON_CARNET = '📖 Carnet'
export const TITRE_CARNET = 'Le carnet de mes siestes'
/** Écrit sous le carnet, tant que le pont ou la halte ne sont pas ouverts. */
export const PLUS_LOIN = 'Certains endroits sont plus loin dans l’histoire. Le chat t’attendra.'
/** Ce que la voix enregistre du carnet (lu avec Plume, à la demande). */
export const PHRASES: Replique[] = [...JOURS.map((j) => CARNET[j].phrase), DERNIERE].map((t) => d(t, 'calme'))
