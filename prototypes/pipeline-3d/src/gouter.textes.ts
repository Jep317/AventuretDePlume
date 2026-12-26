// Le goûter de Rosalie (jeu annexe 1, lot JA1) : tout ce qui se lit et tout ce qui se dit. PROPOSÉ, à relire en jeu par
// Jérémie. Les billets et les indices se lisent (la voix ne les dit pas d'avance) ; les répliques sont enregistrées par
// outils/voix/repliques.ts. Les goûts viennent des fiches de caractère (src/adventure/histoire/caracteres.ts).
import type { Emotion } from '../../../src/adventure/noyau/emotions'

export interface Replique { qui: string; texte: string; emotion: Emotion }
const d = (qui: string, texte: string, nom: Emotion['nom'], force: Emotion['force'] = 1, nuance?: string): Replique => ({ qui, texte, emotion: { nom, force, ...(nuance ? { nuance } : {}) } })

/** Ce que Rosalie vend : le nom sur l'étiquette, au pluriel, avec son article, et le prix en gemmes. */
export const GOURMANDISES = {
  croissant: { nom: 'croissant', plusieurs: 'croissants', un: 'un croissant', le: 'le croissant', prix: 2 },
  baguette: { nom: 'baguette', plusieurs: 'baguettes', un: 'une baguette', le: 'la baguette', prix: 2 },
  brioche: { nom: 'brioche', plusieurs: 'brioches', un: 'une brioche', le: 'la brioche', prix: 3 },
  chou: { nom: 'chou', plusieurs: 'choux', un: 'un chou', le: 'le chou', prix: 1 },
  sable: { nom: 'sablé', plusieurs: 'sablés', un: 'un sablé', le: 'le sablé', prix: 1 },
  chausson: { nom: 'chausson', plusieurs: 'chaussons', un: 'un chausson', le: 'le chausson', prix: 4 },
  tarte: { nom: 'tarte', plusieurs: 'tartes', un: 'une tarte', le: 'la tarte', prix: 5 },
} as const
export type Gourmandise = keyof typeof GOURMANDISES
export const LISTE = Object.keys(GOURMANDISES) as Gourmandise[]

type Voulu = Partial<Record<Gourmandise, number>>
/** Un client : son billet (l'enfant le lit), et ce qu'il veut vraiment. */
export interface Client {
  qui: string
  billet: string
  veut: Voulu
  /** Il change d'avis quand son plateau est prêt : un second billet, et ce qu'il veut finalement (le tout, pas la différence). */
  change?: { billet: string; veut: Voulu }
  /** Les gemmes qu'il donne : trop, on lui rend la monnaie ; pas assez, on cherche ce qui manque. Absent : l'enfant fait la somme. */
  donne?: number
  /** Cet ami paie la moitié. */
  partage?: string
}
export const GOUTERS: Client[][] = [
  [
    { qui: 'hector', billet: 'Deux baguettes, bien droites. Merci bien.', veut: { baguette: 2 } },
    { qui: 'milo', billet: 'Deux brioches, mais pas de tarte.', veut: { brioche: 2 } },
    { qui: 'mila', billet: 'Une brioche pour moi, une brioche pour Milo et un sablé.', veut: { brioche: 2, sable: 1 }, donne: 10 },
  ],
  [
    { qui: 'lucie', billet: 'Un chausson et un croissant, s’il te plaît.', veut: { chausson: 1, croissant: 1 } },
    { qui: 'lucien', billet: 'Une brioche et un chou. Pas de baguette, ça pique !', veut: { brioche: 1, chou: 1 } },
    { qui: 'milo', billet: 'Trois choux. Non, deux ! Et une tarte pour Mila.', veut: { chou: 2, tarte: 1 }, donne: 10 },
  ],
  [
    { qui: 'mila', billet: 'Une tarte et deux sablés, s’il te plaît.', veut: { tarte: 1, sable: 2 } },
    { qui: 'hector', billet: 'Trois croissants. Pas de chou : la crème tache mon nœud.', veut: { croissant: 3 } },
    { qui: 'lucie', billet: 'Un chausson pour moi, et la même chose pour Lucien.', veut: { chausson: 2 }, donne: 10 },
  ],
]

export const PROPOSER = [
  d('rosalie', 'Petite chouette ! C’est l’heure du goûter, et j’ai les pattes dans la pâte !', 'enthousiasme', 1, 'pressée'),
  d('rosalie', 'Tu veux servir mes clients à ma place ?', 'curiosite'),
]
export const REVENIR = d('rosalie', 'Te revoilà, petite chouette ! Tu viens m’aider, ou choisir une gourmandise ?', 'joie')
export const PLUS_TARD = d('rosalie', 'D’accord, petite chouette. La porte est toujours ouverte !', 'calme')
export const ENTREE = d('rosalie', 'Passe derrière le comptoir ! Lis le billet, et mets ce qu’il faut sur le plateau.', 'enthousiasme')
export const RELANCE_LIRE = d('plume', 'Je relis le billet, puis je touche les assiettes.', 'calme')
export const RELANCE_CHOISIR = d('plume', 'Je touche une assiette pour choisir.', 'calme')
export const PAYER = d('rosalie', 'C’est tout bon ! Maintenant, compte les gemmes.', 'joie')
/** Ce que dit chacun quand son plateau est prêt. */
export const SERVI: Record<string, Replique> = {
  hector: d('hector', 'Parfait. Rien ne dépasse. Merci bien.', 'fierte'),
  milo: d('milo', 'Miam ! Je vais tout tenir. Enfin… presque tout !', 'joie', 2),
  mila: d('mila', 'Tu as bien lu, petite chouette. Merci !', 'joie'),
  lucie: d('lucie', 'Ça sent bon… Merci beaucoup.', 'tendresse'),
  lucien: d('lucien', 'Hmm… Merci. Je le mange, puis je dors.', 'joie', 1, 'ensommeillé'),
}
/** Le dernier client donne un sac de dix. */
export const MONNAIE: Record<string, Replique> = {
  mila: d('mila', 'Je n’ai qu’un sac de dix gemmes. Tu me rends la monnaie ?', 'gene'),
  milo: d('milo', 'J’ai un gros sac de dix gemmes ! Tu me rends la monnaie ?', 'joie'),
  lucie: d('lucie', 'Voilà un sac de dix gemmes. Tu me rends la monnaie ?', 'calme'),
}
/** Celui qui revient servir : un client donne un sac de vingt (src/gouter-commandes.ts). PROPOSÉES (26/12), sans voix. */
export const MONNAIE_VINGT: Record<string, Replique> = {
  hector: d('hector', 'Voici un gros sac : vingt gemmes. Tu me rends la monnaie ?', 'fierte'),
  milo: d('milo', 'J’ai un énorme sac de vingt gemmes ! Tu me rends la monnaie ?', 'joie', 2),
  mila: d('mila', 'Je n’ai qu’un sac de vingt gemmes. Tu me rends la monnaie ?', 'gene'),
  lucie: d('lucie', 'Voilà un sac de vingt gemmes. Tu me rends la monnaie ?', 'calme'),
  lucien: d('lucien', 'Hmm… J’ai un sac de vingt gemmes. Tu me rends la monnaie ?', 'calme', 1, 'ensommeillé'),
}
/** Le plateau est prêt, et le client change d'avis. La voix annonce le billet, elle ne le lit pas. PROPOSÉES (26/12), sans voix. */
export const CHANGE: Record<string, Replique> = {
  hector: d('hector', 'Un instant ! J’ai changé d’avis. Tout est sur mon billet.', 'gene'),
  milo: d('milo', 'Oh ! Attends, attends ! J’ai changé d’avis. Lis mon billet !', 'surprise', 2),
  mila: d('mila', 'Pardon… J’ai changé d’avis. Tu veux bien relire mon billet ?', 'gene'),
  lucie: d('lucie', 'Oh, attends ! J’ai changé d’avis. C’est écrit sur mon billet.', 'surprise'),
  lucien: d('lucien', 'Hmm… Attends. J’ai changé d’avis. Lis mon billet.', 'calme', 1, 'ensommeillé'),
}
/** D'autres façons de compter que la somme et la monnaie. PROPOSÉES (26/12), sans voix. */
export const MANQUE = d('rosalie', 'Oh, le compte n’y est pas ! Combien de gemmes manque-t-il ?', 'curiosite')
export const MOITIE = d('rosalie', 'Deux amis paient ensemble, la même chose chacun. Combien paie chacun ?', 'curiosite')
/** Les aides du plateau, de la plus légère à la plus grande (écrites et dites). */
export const NOTES = {
  vide: d('plume', 'Le plateau est vide. Que dit le billet ?', 'curiosite'),
  relire: d('plume', 'Ce n’est pas tout à fait ça. Je relis le billet.', 'calme'),
  trop: d('plume', 'Il y a quelque chose en trop. Je compte encore.', 'calme'),
  manque: d('plume', 'Il manque quelque chose. Je compte encore.', 'calme'),
  autre: d('plume', 'Il y a une chose que le billet ne demande pas.', 'calme'),
  garde: d('plume', 'Je garde ce qui est bon. Que dit encore le billet ?', 'calme'),
  plein: d('plume', 'Le plateau est plein. Touche une gourmandise pour la reposer.', 'calme'),
}
export const FINI = d('rosalie', 'Tout le monde a son goûter. Bravo ! Choisis une gourmandise : elle est pour toi.', 'fierte', 2)
export const ACHETER = d('rosalie', 'Que veux-tu, petite chouette ? Les prix sont sur les étiquettes.', 'joie')
export const MIAM = [
  d('plume', 'Miam ! C’est tout chaud !', 'joie', 2),
  d('plume', 'Mmh… J’ai des miettes plein les plumes !', 'joie', 2),
  d('plume', 'C’est trop bon ! Je mange même les miettes.', 'joie', 2),
]
export const A_QUI = d('plume', 'À qui va-t-elle plaire ? Rosalie m’a prêté son carnet.', 'curiosite')
export const PANIER_PLEIN = d('plume', 'Mon panier est plein. Je vais d’abord offrir ce que j’ai.', 'calme')
export const AU_REVOIR = d('rosalie', 'À bientôt, petite chouette !', 'joie')

/** Le carnet de Rosalie : un indice à lire par habitant ; son péché mignon se devine. */
export const GOUTS: Record<string, { aime: Gourmandise; indice: string }> = {
  hector: { aime: 'baguette', indice: 'Hector aime ce qui est long et bien droit.' },
  lucien: { aime: 'brioche', indice: 'Lucien veut dormir dessus. C’est tout mou !' },
  milo: { aime: 'chou', indice: 'Milo aime se mettre de la crème sur le nez.' },
  mila: { aime: 'tarte', indice: 'Mila aime les petits fruits rouges.' },
  lucie: { aime: 'chausson', indice: 'Lucie met des pommes partout.' },
  capitaine: { aime: 'croissant', indice: 'Le Capitaine regarde la lune, la nuit.' },
  barnabe: { aime: 'sable', indice: 'Barnabé aime les étoiles.' },
}
/** Le cadeau qui tombe juste (une joie, puis une confidence), et celui qui est seulement gentil. */
export const CADEAUX: Record<string, { bien: [Replique, Replique]; gentil: Replique }> = {
  hector: {
    bien: [d('hector', 'Une baguette ! Bien droite, comme moi !', 'joie', 2), d('hector', 'Je te dis un secret : le matin, je salue mon réverbère. Il se tient si bien !', 'gene', 1, 'confidence')],
    gentil: d('hector', 'C’est un peu rond pour moi. Mais merci bien.', 'calme'),
  },
  lucien: {
    bien: [d('lucien', 'Oh… Un oreiller qui se mange !', 'joie', 2, 'ensommeillé'), d('lucien', 'Je te dis un secret : pour m’endormir, je compte les brioches.', 'tendresse', 1, 'ensommeillé')],
    gentil: d('lucien', 'Hmm… Merci. Je la mangerai au lit.', 'calme', 1, 'ensommeillé'),
  },
  milo: {
    bien: [d('milo', 'De la crème ! Regarde, j’ai une moustache !', 'enthousiasme', 2), d('milo', 'Je te dis un secret : un jour, j’ai perdu un chou. Il était sur ma tête !', 'joie', 2)],
    gentil: d('milo', 'Pour moi ? Merci ! Je la mange avant de la perdre !', 'joie'),
  },
  mila: {
    bien: [d('mila', 'Des fraises ! Comment as-tu deviné ?', 'surprise', 2), d('mila', 'Je te dis un secret : la plus grosse, je la garde pour Milo.', 'tendresse', 1, 'chuchoté')],
    gentil: d('mila', 'Oh, merci ! Je vais la partager avec Milo.', 'joie'),
  },
  lucie: {
    bien: [d('lucie', 'Des pommes toutes chaudes ! Que c’est gentil.', 'tendresse', 2), d('lucie', 'Je te dis un secret : quand Lucien ronfle, je ris sous mon oreiller.', 'joie', 1, 'chuchoté')],
    gentil: d('lucie', 'Merci, petite chouette. J’en garde un bout pour Lucien.', 'tendresse'),
  },
  capitaine: {
    bien: [d('capitaine', 'Oh… On dirait la lune, sur la mer.', 'tendresse', 2), d('capitaine', 'Je te dis un secret : chaque nuit, je lui dis bonsoir.', 'tendresse', 1, 'confidence')],
    gentil: d('capitaine', 'Merci, petite. Je vais la manger… tout doucement.', 'calme'),
  },
  barnabe: {
    bien: [d('barnabe', 'Hmpf. Une étoile. Pour moi ?', 'surprise', 1, 'ému'), d('barnabe', 'Un secret, alors. Avant le jour, je leur faisais un signe avec ma casquette.', 'tendresse', 1, 'bourru')],
    gentil: d('barnabe', 'Hmpf. Pose ça là. C’est… gentil.', 'gene', 1, 'bourru'),
  },
}
