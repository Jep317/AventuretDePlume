// Le chef de halte (jeu annexe 14) : tout ce qui se dit et s'écrit. PROPOSÉ, à relire en jeu par Jérémie.
// Enregistré par outils/voix/repliques.ts. Les billets, les noms des wagons et la note de départ ne sont jamais dits : l'enfant les lit.
import type { Emotion } from '../../../src/adventure/noyau/emotions'

interface Replique { qui: string; texte: string; emotion: Emotion }
const d = (qui: string, texte: string, nom: Emotion['nom'], force: Emotion['force'] = 1): Replique => ({ qui, texte, emotion: { nom, force } })

/** À la halte, quand le petit train est là : le bouton, et ce que dit Plume quand elle revient. */
export const BOUTON = '🎩 Aider le chef de halte'
export const REVENUE = d('plume', 'Chef de halte, c’est un vrai métier ! Tchou, tchou !', 'joie')
/** Le train a sifflé pour elle, au retour à la halte. */
export const SIFFLE = d('plume', 'Tu entends ? Le petit train siffle pour nous !', 'joie')

export const ACCUEIL = [
  d('hector', 'Trois voyageurs, un train, et je n’ai que deux ailes !', 'surprise'),
  d('hector', 'Tiens, une casquette. Aujourd’hui, le chef de halte, c’est toi !', 'joie'),
]
export const CONSIGNE = d('hector', 'Lis chaque billet, puis touche le bon wagon.', 'calme')
export const RELANCE = d('plume', 'Je lis le billet, je lis les wagons, et je touche le bon.', 'calme')
/** Après deux wagons essayés pour le même voyageur. */
export const RELIRE = d('plume', 'Je relis le billet : qu’est-ce qu’il veut, dans le train ?', 'curiosite')

export type Wagon = 'calme' | 'musique' | 'air'
export const WAGONS: readonly { id: Wagon; nom: string }[] = [
  { id: 'calme', nom: 'Au calme' },
  { id: 'musique', nom: 'En musique' },
  { id: 'air', nom: 'Grand air' },
]
export type Voyageur = 'lucien' | 'milo' | 'mila'
export const BONJOUR: Record<Voyageur, Replique> = {
  lucien: d('lucien', 'Bonjour, chef… Voilà mon billet… Aaah…', 'calme'),
  milo: d('milo', 'Bonjour, chef ! J’ai un billet ! Un vrai !', 'joie'),
  mila: d('mila', 'Bonjour, chef ! Mon billet est un peu froissé.', 'joie'),
}
/** Le voyageur a passé la tête dans un wagon qui n'est pas le sien. */
export const PAS_LE_MIEN: Record<Voyageur, Replique> = {
  lucien: d('lucien', 'Oh non… Ce n’est pas écrit ça, sur mon billet.', 'surprise'),
  milo: d('milo', 'Euh… Moi, j’ai demandé autre chose !', 'surprise'),
  mila: d('mila', 'Oups ! Ce wagon n’est pas pour moi.', 'surprise'),
}
export const MERCI: Record<Voyageur, Replique> = {
  lucien: d('lucien', 'C’est tout à fait ça… Merci, chef.', 'tendresse'),
  milo: d('milo', 'Ouiii ! C’est le mien ! Merci, chef !', 'joie', 2),
  mila: d('mila', 'Parfait ! Bravo, chef !', 'joie'),
}

export interface Service {
  /** `ecrit` : lu par l'enfant, jamais enregistré. */
  billets: readonly { qui: Voyageur; ecrit: string; wagon: Wagon }[]
  /** Les deux notes d'Hector et l'heure à annoncer (h, min). */
  depart: { note: string; heure: readonly [number, number] }
  suivant: { note: string; heure: readonly [number, number] }
}
/** Une partie après l'autre. */
export const SERVICES: readonly Service[] = [
  {
    billets: [
      { qui: 'lucien', ecrit: 'Je veux dormir jusqu’au bout.\nPas un bruit, s’il vous plaît !', wagon: 'calme' },
      { qui: 'milo', ecrit: 'J’apporte mon tambour.\nJe veux chanter avec les autres.', wagon: 'musique' },
      { qui: 'mila', ecrit: 'Il fait trop chaud !\nJe veux sentir le vent sur mon nez.', wagon: 'air' },
    ],
    depart: { note: 'Le train part\nà trois heures et demie.', heure: [3, 30] },
    suivant: { note: 'Le train est parti à trois heures et demie.\nLe prochain part une heure après.', heure: [4, 30] },
  },
  {
    billets: [
      { qui: 'mila', ecrit: 'J’ai un gros livre à finir.\nJe lis mieux dans le silence.', wagon: 'calme' },
      { qui: 'lucien', ecrit: 'J’ai le mal du train.\nIl me faut une fenêtre ouverte.', wagon: 'air' },
      { qui: 'milo', ecrit: 'Je connais dix chansons.\nQui veut danser avec moi ?', wagon: 'musique' },
    ],
    depart: { note: 'Le train part\nà deux heures.', heure: [2, 0] },
    suivant: { note: 'Le train est parti à deux heures.\nLe prochain part une demi-heure après.', heure: [2, 30] },
  },
  {
    billets: [
      { qui: 'milo', ecrit: 'Je veux voir passer les nuages\net faire coucou aux oiseaux.', wagon: 'air' },
      { qui: 'mila', ecrit: 'J’ai ma flûte dans mon sac.\nOn joue ensemble ?', wagon: 'musique' },
      { qui: 'lucien', ecrit: 'Je n’ai pas dormi de la nuit.\nChut !', wagon: 'calme' },
    ],
    depart: { note: 'Le train part\nà midi et demi.', heure: [12, 30] },
    suivant: { note: 'Le train est parti à midi et demi.\nLe prochain part trois heures après.', heure: [3, 30] },
  },
]

export const TOUS_ASSIS = d('hector', 'Tout le monde est assis ! À quelle heure on part ? Lis ma note, et règle la pancarte.', 'joie')
export const AUTRE_HEURE = d('hector', 'Hum… Ce n’est pas l’heure de ma note. Relis-la bien.', 'calme')
export const EN_VOITURE = d('hector', 'C’est l’heure ! Chef, le signal !', 'joie')
export const SIFFLET = '🚂 Faire partir le train'
export const AU_REVOIR = d('mila', 'Au revoir, chef ! À bientôt !', 'joie', 2)
export const LE_SUIVANT = d('hector', 'Et le prochain train ? Lis, compte, et change la pancarte.', 'curiosite')
export const FIN = [
  d('hector', 'Quel chef ! Jamais un départ n’a été aussi bien fait.', 'joie'),
  d('hector', 'Le petit train sifflera quand tu passeras.', 'tendresse'),
]
