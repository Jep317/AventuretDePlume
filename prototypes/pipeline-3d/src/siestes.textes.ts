// Les siestes du chat (jeu annexe 21, dans toute l'île) : tout ce qui se dit et s'écrit. PROPOSÉ, à relire en jeu par Jérémie.
// Enregistré par outils/voix/repliques.ts. Le chat de la place tient un carnet : une phrase par jour dit où il a dormi. Le but d'abord
// (chercher ses coins), puis la question sur le chat qui dort là, trois phrases seulement ; le carnet vient après, un indice à la fois. La voix ne lit une phrase du carnet que si on le lui demande.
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
  d('Chaque jour, il y écrit où il a dormi. On cherche tous ses coins ?', 'joie'),
]
export const OUI = 'On cherche !'
export const PLUS_TARD = d('Je le repose. Il est très bien, là.', 'calme')
export const ICI = d('Regarde où il dort. Quelle phrase va avec cet endroit ?', 'curiosite')
export const TITRE = 'Quelle phrase va avec cet endroit ?'
export const PRENDRE = 'Cette phrase !'
export const RELIS = d('Hum… Regarde bien autour de lui, et relis.', 'calme')
export const DIMANCHE = [
  d('Oui ! Oh… il ouvre un œil, et il s’en va !', 'surprise'),
  d('Il a encore six autres coins. On peut les trouver, si tu veux.', 'curiosite'),
]
/** Le carnet s'ouvre : à quoi il sert, et qu'on peut s'arrêter là (demandé par Jérémie, 24/12). */
export const CHERCHER = d('Si tu veux continuer à chercher le chat, tout son carnet est ici : il dit où il dort. Sinon, ferme-le.', 'curiosite')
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
export const TITRE_CARNET = 'Le carnet du chat'
/** Le bouton vert du carnet : il se ferme, et l'on cherche. */
export const ON_Y_VA = 'Je le cherche !'
export const REFERMER = 'Refermer le carnet'
/** Écrit sous les phrases du moulin et de la halte : on n'y va pas depuis le village. */
export const PLUS_LOIN = 'Cet endroit est plus loin dans l’histoire. Le chat t’attendra.'
/** Ce que la voix enregistre du carnet (lu avec Plume, à la demande). */
export const PHRASES: Replique[] = [...JOURS.map((j) => CARNET[j].phrase), DERNIERE].map((t) => d(t, 'calme'))
