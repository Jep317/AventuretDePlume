// Mirabou en couleurs (jeu annexe 4, lot JA6) : tout ce qui se lit et tout ce qui se dit. PROPOSÉ, à relire en jeu par
// Jérémie. Chaque habitant a écrit ce qu'il aime, jamais une couleur : l'enfant lit et en déduit les pots. Toute couleur
// est acceptée : une couleur inattendue fait rire, et l'habitant s'y fait.
import type { Emotion } from '../../../src/adventure/noyau/emotions'
import type { Replique } from './gouter.textes'
const d = (qui: string, texte: string, nom: Emotion['nom'], force: Emotion['force'] = 1): Replique => ({ qui, texte, emotion: { nom, force } })

export const ROLES = ['mur', 'volet', 'porte'] as const
export type Role = (typeof ROLES)[number]
export const NOM_ROLE: Record<Role, string> = { mur: 'Le mur', volet: 'Les volets', porte: 'La porte' }

export const POTS = {
  mer: { nom: 'bleu mer', teinte: '#4C93C9' },
  lavande: { nom: 'violet lavande', teinte: '#9C83C8' },
  rose: { nom: 'rose bonbon', teinte: '#EFA3B5' },
  cerise: { nom: 'rouge cerise', teinte: '#CF463E' },
  carotte: { nom: 'orange carotte', teinte: '#E98C3B' },
  soleil: { nom: 'jaune soleil', teinte: '#F3CB52' },
  herbe: { nom: 'vert herbe', teinte: '#74A850' },
  lait: { nom: 'blanc lait', teinte: '#F8F2E4' },
  nuit: { nom: 'noir nuit', teinte: '#3A3D58' },
} as const
export type Pot = keyof typeof POTS

export const HABITANTS = ['mila', 'lucien', 'hector', 'milo', 'lucie', 'rosalie'] as const
export type Habitant = (typeof HABITANTS)[number]
export const MAISON_DE: Record<Habitant, string> = { mila: 'La maison de Mila', lucien: 'La maison de Lucien', hector: 'La maison d’Hector', milo: 'La maison de Milo', lucie: 'La maison de Lucie', rosalie: 'La boulangerie' }

/** Le mot de chacun (l'enfant le lit), ce qui lui plaît, ce qu'il redoute. */
export const MOTS: Record<Habitant, { texte: string; aime: Pot[]; craint: Pot[] }> = {
  mila: { texte: 'Je rêve de la mer, mais j’ai peur du noir.', aime: ['mer'], craint: ['nuit'] },
  lucien: { texte: 'Je dors le jour. Je veux une maison sombre comme la nuit.', aime: ['nuit'], craint: ['soleil', 'lait'] },
  hector: { texte: 'J’aime l’herbe où dorment les grenouilles. Je n’aime pas les bonbons.', aime: ['herbe'], craint: ['rose'] },
  milo: { texte: 'Je veux une maison qui donne faim, avec des cerises et des carottes !', aime: ['cerise', 'carotte'], craint: ['lait', 'nuit'] },
  lucie: { texte: 'J’aime la lavande du jardin. Le rouge me fait mal aux yeux.', aime: ['lavande'], craint: ['cerise'] },
  rosalie: { texte: 'Le soleil fait monter ma pâte. La mer est trop froide pour moi.', aime: ['soleil'], craint: ['mer'] },
}

export const PROPOSER = [
  d('lili', 'La tempête a sali toutes les maisons.', 'tristesse'),
  d('lili', 'J’ai des pots de peinture. Mais je n’ose pas demander aux voisins. Tu viens avec moi ?', 'inquietude'),
]
export const REPROPOSER = [d('lili', 'Il me reste de la peinture. On y retourne ?', 'joie')]
export const PLUS_TARD = d('lili', 'D’accord. Je garde les pinceaux.', 'calme')
export const LIRE = d('lili', 'Chacun a écrit ce qu’il aime. Lis, et choisis une maison.', 'calme')
export const CHEZ_ROSALIE = d('lili', 'La boulangerie est sur la place. On y va !', 'joie')
export const PEINDRE = d('lili', 'Choisis un pot. La couleur va monter toute seule.', 'joie')
/** Quand une couleur aimée est là et aucune redoutée ; quand une redoutée s'est glissée ; sinon. */
export const REACTIONS: Record<Habitant, { bien: Replique; oups: Replique; autre: Replique }> = {
  mila: {
    bien: d('mila', 'On dirait la mer ! Je vais entendre les vagues en dormant.', 'joie', 2),
    oups: d('mila', 'Du noir ! Oh. Avec une petite lampe, je serai très courageuse.', 'surprise'),
    autre: d('mila', 'Ce n’est pas la mer, mais c’est joli. Je rêverai d’autre chose !', 'joie'),
  },
  lucien: {
    bien: d('lucien', 'Parfait… Il fait déjà nuit… Bonne nuit…', 'joie'),
    oups: d('lucien', 'Ouh, ça brille ! Je vais dormir avec un chapeau.', 'surprise'),
    autre: d('lucien', 'C’est très beau… Je regarderai demain… les yeux ouverts.', 'calme'),
  },
  hector: {
    bien: d('hector', 'Du vert, bien droit. Toutes les grenouilles vont vouloir habiter ici.', 'fierte'),
    oups: d('hector', 'Rose bonbon. Moi. Hum. Que personne ne lèche mon mur.', 'surprise', 2),
    autre: d('hector', 'Ce n’est pas ce que j’attendais. C’est donc une surprise. J’accepte.', 'fierte'),
  },
  milo: {
    bien: d('milo', 'Miam ! J’ai envie de croquer ma porte !', 'enthousiasme', 2),
    oups: d('milo', 'Oh, ça ne se mange pas. Tant mieux, je garderai ma maison entière !', 'joie', 2),
    autre: d('milo', 'Wouah ! Personne n’a la même ! Je cours le dire à tout le monde !', 'enthousiasme', 2),
  },
  lucie: {
    bien: d('lucie', 'De la lavande… Les abeilles vont se tromper de jardin !', 'joie', 2),
    oups: d('lucie', 'Du rouge ! Je mettrai mes lunettes de soleil pour rentrer.', 'surprise'),
    autre: d('lucie', 'Tiens, je n’y avais pas pensé. Ça me va bien, non ?', 'joie'),
  },
  rosalie: {
    bien: d('rosalie', 'Du soleil sur mes murs ! Mon pain va dorer rien qu’en les regardant.', 'joie', 2),
    oups: d('rosalie', 'Brrr, la mer ! Je vais tricoter une écharpe à ma boutique.', 'surprise'),
    autre: d('rosalie', 'Eh bien, on me verra de loin ! C’est très bon pour les brioches.', 'joie'),
  },
}
export const TIMIDE = d('lili', 'Tu as vu ? Ils sourient. Je n’ai presque plus peur.', 'joie')
export const MERCI = d('lili', 'La rue ressemble à mes dessins. Merci.', 'joie', 2)

export const ENSEIGNE_ROSALIE = d('rosalie', 'Et mon enseigne ? Il manque un mot. Tu l’écris ?', 'joie')
export const ENSEIGNE_ROSALIE_FAITE = d('rosalie', 'Chez Rosalie ! Maintenant, tout le monde sait où sont les croissants.', 'fierte')
export const ENSEIGNE_AUBERGE = d('lili', 'J’ai cloué une planche sur le toit de l’auberge, avec un bateau. Il manque deux mots.', 'inquietude')
export const ENSEIGNE_AUBERGE_FAITE = d('lili', 'Au beau bateau. C’est comme si la maison allait partir en voyage.', 'joie', 2)
/** Les enseignes : ce qui se lira, et les mots des dictées qu'on y écrit (chacun à sa place). */
export const ENSEIGNES = {
  rosalie: { mots: ['chez'], debut: '', fin: ' Rosalie', ecrit: 'Chez Rosalie' },
  auberge: { mots: ['beau', 'bateau'], debut: 'Au ', fin: '', ecrit: 'Au beau bateau' },
} as const
export type Enseigne = keyof typeof ENSEIGNES

/** Dans le village après la tempête (la promenade) : en arrivant, puis si l'enfant cherche quoi faire. */
export const ARRIVEE = d('plume', 'La tempête est partie. Mais regarde les murs : ils sont tout gris !', 'surprise')
export const OU_ALLER = {
  facades: d('plume', 'Lili a sorti ses pinceaux. On va la voir, dans la rue de Mirabou ?', 'curiosite'),
  souhaits: d('plume', 'J’ai vu une boîte rouge, sur la place. On va la lire ?', 'curiosite'),
  marelle: d('plume', 'Lulu joue à la marelle, sur la place. On va sauter avec elle ?', 'curiosite'),
  blagues: d('plume', 'Lino est à la poste, avec ses blagues. On va l’écouter ?', 'curiosite'),
  promenade: d('plume', 'On se promène ! Touche l’endroit où tu veux aller.', 'joie'),
}
