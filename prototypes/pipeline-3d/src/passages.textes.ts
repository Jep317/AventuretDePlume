// Ce qui se dit aux passages des mascottes (src/passages.ts). PROPOSÉ, à relire en jeu par Jérémie. Enregistré par
// outils/voix/repliques.ts. « plume » est le rôle du héros : une réplique que seule la mascotte peut dire est à enregistrer
// avec sa voix.
import type { Emotion } from '../../../src/adventure/noyau/emotions'

interface Replique { qui: string; texte: string; emotion: Emotion }
const d = (qui: string, texte: string, nom: Emotion['nom'], force: Emotion['force'] = 1): Replique => ({ qui, texte, emotion: { nom, force } })
const MAMIE = 'mamie-berenice'

export const SOUVENIR_GAGNE = d('plume', 'Je le range dans l’album de Barnabé !', 'joie')

/** Pistache : le vieux brasero des grottes et la salle peinte. */
export const BRASERO = {
  // Tout le monde.
  vu: d('plume', 'Oh, un vieux brasero ! Il est tout froid. Et derrière, on ne voit rien.', 'curiosite'),
  attend: d(MAMIE, 'Il attend la flamme d’un petit dragon. Un jour, peut-être…', 'tendresse'),
  suite: d(MAMIE, 'Viens, la sortie n’est plus très loin !', 'tendresse'),
  // Pistache.
  demande: d(MAMIE, 'Il attend la flamme d’un petit dragon… comme toi ! Tu veux l’allumer ?', 'malice'),
  relance: d('plume', 'Je souffle sur le brasero ? Ou on continue vers la sortie ?', 'curiosite'),
  pret: d('plume', 'Je prends beaucoup d’air… et je souffle !', 'joie'),
  dessins: d('plume', 'Oh ! Il y a des dessins partout sur les murs !', 'surprise', 2),
  salle: d(MAMIE, 'La salle peinte ! Je croyais qu’elle n’existait pas.', 'surprise'),
  dragon: d('plume', 'Regarde ! Un petit dragon, avec une flamme, comme moi !', 'joie', 2),
  mots: d('plume', 'Et là, des mots sont peints sur la pierre. Je les lis.', 'curiosite'),
  consigne: d('plume', 'Voilà trois pierres. Je touche celle que les mots demandent.', 'curiosite'),
  relis: d(MAMIE, 'Hum… Non, pas celle-là. Relis bien les mots.', 'tendresse'),
  relancePierres: d(MAMIE, 'Lis encore les mots peints, puis touche une pierre.', 'tendresse'),
  trouve: d(MAMIE, 'Oui ! Un dragon l’a laissée là pour toi.', 'joie'),
}
/** Ce qui est peint (lu par l'enfant ; dit tout haut seulement s'il demande à lire ensemble) : court, ou plus long. */
export const PEINT = { court: 'Prends la pierre rose.', long: 'Prends la pierre rose, mais laisse la rouge et la bleue.' }

const CAPITAINE = 'capitaine'
/** Boulon : la vieille machine du bout du quai et l'atelier du phare. */
export const MACHINE = {
  // Tout le monde.
  vu: d('plume', 'Tiens, une drôle de machine ! Toutes ses lampes sont éteintes.', 'curiosite'),
  attend: d(CAPITAINE, 'Elle dort depuis longtemps. Il lui faudrait un petit robot pour la réveiller… Un jour, peut-être.', 'tendresse'),
  // Boulon.
  demande: d(CAPITAINE, 'Elle dort depuis longtemps. Il lui faudrait un petit robot… comme toi ! Tu veux te brancher ?', 'malice'),
  relance: d('plume', 'Je me branche à la machine ? Ou je reste sur le quai ?', 'curiosite'),
  pret: d('plume', 'Bip ! Je me branche… Oh, ça chatouille !', 'joie'),
  ouverte: d('plume', 'Elle se réveille ! Et là, une trappe s’ouvre !', 'surprise', 2),
  va: d(CAPITAINE, 'L’atelier du vieux phare ! Je croyais la trappe rouillée. Va voir, petit !', 'surprise'),
  oh: d('plume', 'Oh ! C’est ici qu’on réparait le phare !', 'surprise', 2),
  mots: d('plume', 'Il y a un message sur le tableau noir. Je le lis.', 'curiosite'),
  consigne: d('plume', 'Voilà trois objets. Je touche celui que le tableau demande.', 'curiosite'),
  relis: d('plume', 'Bzzt… Non, pas celui-là. Je relis bien le tableau.', 'curiosite'),
  relanceObjets: d('plume', 'Je relis le tableau, puis je touche un objet.', 'curiosite'),
  trouve: d('plume', 'Bip, bip ! C’est elle ! Et la lampe du phare se rallume !', 'joie', 2),
  fin: d(CAPITAINE, 'La petite roue du phare ! Garde-la bien, petit. Tu l’as méritée.', 'joie'),
  encore: d('plume', 'Bip ! Elle tourne toujours, ma machine !', 'joie'),
}
/** Écrit à la craie dans l'atelier (lu par l'enfant). */
export const TABLEAU_NOIR = { court: 'Prends la petite roue.', long: 'Prends la petite roue, mais laisse la grande roue et la petite clé.' }

const LOLA = 'lola'
/** Gribouille : le gros rocher derrière le moulin et la petite cascade. */
export const ROCHER = {
  // Tout le monde.
  appel: d(LOLA, 'Viens voir derrière le moulin ! Un gros rocher bouche le sentier de la cascade.', 'curiosite'),
  vu: d('plume', 'Oh là là, qu’il est gros ! Je n’arrive pas à le bouger.', 'surprise'),
  attend: d(LOLA, 'Papa dit qu’il faudrait un tricératops, avec de grandes cornes… Un jour, peut-être !', 'malice'),
  // Gribouille.
  demande: d(LOLA, 'Papa dit qu’il faudrait un tricératops, avec de grandes cornes… Mais c’est toi, ça ! Tu veux le pousser ?', 'malice'),
  relance: d('plume', 'Je pousse le rocher ? Ou je continue mon chemin ?', 'curiosite'),
  pret: d('plume', 'Je baisse la tête… et je pousse !', 'joie'),
  ouverte: d('plume', 'Il a roulé ! Et derrière, il y a un sentier !', 'surprise', 2),
  oh: d('plume', 'Oh ! Une petite cascade, rien que pour moi !', 'surprise', 2),
  mots: d('plume', 'Il y a un panneau, près de l’eau. Je le lis.', 'curiosite'),
  consigne: d('plume', 'Voilà trois trésors. Je touche celui que le panneau demande.', 'curiosite'),
  relis: d('plume', 'Hum… Non, pas ça. Je relis bien le panneau.', 'curiosite'),
  relanceObjets: d('plume', 'Je relis le panneau, puis je touche un trésor.', 'curiosite'),
  trouve: d('plume', 'C’est la fleur ! Oh, regarde : un arc-en-ciel !', 'joie', 2),
  fin: d(LOLA, 'Tu as trouvé la cascade ! Je vais le dire à Papa !', 'joie'),
  encore: d('plume', 'Le sentier est ouvert, maintenant. C’est moi qui ai poussé !', 'joie'),
}
/** Peint sur le panneau de la cascade (lu par l'enfant). */
export const PANNEAU_CASCADE = { court: 'Prends la fleur, pas la feuille.', long: 'Prends la fleur, mais laisse la feuille et la plume.' }
/** Rubis : l'horloge à oiseau de la poste, dont l'oiseau ne chante plus, et sa petite chambre. */
export const HORLOGE = {
  // Tout le monde.
  vu: d('plume', 'Oh, une horloge à oiseau ! Mais l’oiseau ne chante pas.', 'curiosite'),
  attend: d('barnabe', 'Il a perdu sa chanson. Il attend celle d’un rouge-gorge.', 'tristesse'),
  // Rubis.
  demande: d('barnabe', 'Il a perdu sa chanson. Il attend celle d’un rouge-gorge… comme toi ! Tu chantes pour lui ?', 'malice'),
  relance: d('plume', 'Je chante pour l’oiseau ? Ou je continue ma tournée ?', 'curiosite'),
  plusTard: d('barnabe', 'D’accord. Touche l’horloge quand tu veux chanter.', 'tendresse'),
  pret: d('plume', 'Écoute bien, petit oiseau : voilà ma chanson !', 'joie'),
  repond: d('barnabe', 'Il chante ! Il chante avec toi !', 'surprise', 2),
  porte: d('plume', 'Oh ! Sa petite porte s’ouvre. C’est sa chambre !', 'surprise', 2),
  mots: d('plume', 'Il y a des mots au mur. Je les lis.', 'curiosite'),
  consigne: d('plume', 'Voilà trois clés. Je touche celle que les mots demandent.', 'curiosite'),
  relis: d('barnabe', 'Hum… Non, pas cette clé. Relis bien les mots.', 'tendresse'),
  relanceCles: d('barnabe', 'Lis encore les mots, puis touche une clé.', 'tendresse'),
  trouve: d('barnabe', 'Oui ! C’est la clé de sa musique. Il te la donne !', 'joie', 2),
  encore: d('barnabe', 'Quel joli duo ! Merci, mon ami.', 'tendresse'),
}
/** Écrit au mur de la petite chambre. */
export const MUR_HORLOGE = { court: 'Prends la plus petite clé.', long: 'Prends la plus petite clé, mais laisse la plus grande.' }

/** Roussette : la piste sous les fougères, dans la forêt des Murmures, et le terrier aux trésors (elle y est seule). */
export const PISTE = {
  // Tout le monde.
  vu: d('plume', 'Oh, de petites traces ! Elles filent sous les fougères…', 'curiosite'),
  attend: d('plume', 'Et là, plus rien. Il faudrait un nez de renard pour suivre la piste !', 'curiosite'),
  // Roussette.
  demande: d('plume', 'Et là, plus rien… Mais moi, j’ai un nez de renarde ! Je suis la piste ?', 'malice'),
  relance: d('plume', 'Je suis la piste ? Ou je continue sur le sentier ?', 'curiosite'),
  plusTard: d('plume', 'Une autre fois ! Je me souviendrai de cette odeur.', 'tendresse'),
  pret: d('plume', 'Snif, snif… Ça sent la noisette. Par ici !', 'joie'),
  ouverte: d('plume', 'Un terrier ! Il était caché sous les fougères !', 'surprise', 2),
  oh: d('plume', 'Oh ! Quelqu’un range ses trésors ici !', 'surprise', 2),
  mots: d('plume', 'Il y a un petit mot, écrit sur l’écorce. Je le lis.', 'curiosite'),
  consigne: d('plume', 'Voilà trois trésors. Je touche celui que je peux prendre.', 'curiosite'),
  relis: d('plume', 'Hum… Non, pas celui-là. Je relis bien le petit mot.', 'curiosite'),
  relanceObjets: d('plume', 'Je relis le petit mot, puis je touche un trésor.', 'curiosite'),
  trouve: d('plume', 'Le bouton rouge ! Oh, regarde : les lucioles dansent !', 'joie', 2),
  fin: d('plume', 'Merci, petit voisin ! Je garderai ton secret.', 'tendresse'),
  encore: d('plume', 'Le terrier aux trésors ! Chut… C’est un secret.', 'malice'),
}
/** Écrit sur l'écorce, dans le terrier (lu par l'enfant). */
export const MOT_TERRIER = { court: 'Tu peux prendre le bouton.', long: 'Tu peux prendre le bouton, mais laisse ma bille et ma noisette.' }

/** Caramel : le vieux jardin de l'autre côté du ravin, dans la forêt des Murmures (il y est seul : il se parle). */
export const RAVIN = {
  // Tout le monde.
  vu: d('plume', 'Oh, un vieux jardin, de l’autre côté du ravin ! Mais le pont est cassé.', 'curiosite'),
  attend: d('plume', 'Le vent souffle trop fort pour voler. Il faudrait un grand saut de lapin !', 'curiosite'),
  // Caramel.
  demande: d('plume', 'Un grand saut de lapin ? Ça, je sais faire ! Je saute ?', 'malice'),
  relance: d('plume', 'Je saute par-dessus le ravin ? Ou je continue sur le sentier ?', 'curiosite'),
  plusTard: d('plume', 'Une autre fois ! Le jardin m’attendra.', 'tendresse'),
  pret: d('plume', 'Je prends mon élan… Hop hop !', 'joie', 2),
  jardin: d('plume', 'J’y suis ! Un jardin caché, avec des carottes !', 'joie', 2),
  mots: d('plume', 'Il y a des mots sur la pancarte. Je les lis.', 'curiosite'),
  consigne: d('plume', 'Voilà trois carottes. Je tire celle que les mots demandent.', 'curiosite'),
  relis: d('plume', 'Hum… Non, pas celle-là. Je relis bien les mots.', 'curiosite'),
  relanceCarottes: d('plume', 'Je lis encore la pancarte, puis je touche une carotte.', 'curiosite'),
  trouve: d('plume', 'Oh ! Une carotte dorée ! Je fais trois bonds de joie !', 'joie', 2),
  retour: d('plume', 'Et hop, je retourne sur le sentier !', 'joie'),
  encore: d('plume', 'Mon jardin caché ! C’est là que j’ai trouvé ma carotte dorée.', 'tendresse'),
}
/** Écrit sur la pancarte du jardin. */
export const PANCARTE_JARDIN = { court: 'Tire la carotte près du seau.', long: 'Tire la carotte près du seau, mais laisse celle du panier.' }

/** Paillette : la salle des cristaux, au fond de la galerie de droite. */
export const CRISTAUX = {
  // Tout le monde.
  viens: d(MAMIE, 'Oui, la sortie est par là ! Mais viens d’abord voir la salle des cristaux.', 'tendresse'),
  vu: d('plume', 'Oh, des cristaux partout ! Mais ils sont tout éteints.', 'curiosite'),
  attend: d(MAMIE, 'Ils dorment. Seule la corne d’une licorne les fait chanter.', 'tendresse'),
  suite: d(MAMIE, 'Allez, en route vers la sortie !', 'tendresse'),
  // Paillette.
  demande: d(MAMIE, 'Ils dorment. Seule la corne d’une licorne les fait chanter… et toi, tu en as une ! Tu essaies ?', 'malice'),
  relance: d('plume', 'Je touche un cristal avec ma corne ? Ou on va vers la sortie ?', 'curiosite'),
  pret: d('plume', 'Tout doucement, avec le bout de ma corne… Tadam !', 'joie'),
  chantent: d(MAMIE, 'Écoute ! Ils chantent !', 'surprise', 2),
  arc: d('plume', 'Un arc-en-ciel ! Ça fait des paillettes partout !', 'joie', 2),
  dessin: d('plume', 'Oh, un dessin sur la roche ! C’est une licorne, comme moi !', 'surprise', 2),
  mots: d('plume', 'Et là, il y a des mots. Je les lis.', 'curiosite'),
  consigne: d('plume', 'Voilà trois petits cristaux. Je touche celui que les mots demandent.', 'curiosite'),
  relis: d(MAMIE, 'Hum… Non, pas celui-là. Relis bien les mots.', 'tendresse'),
  relanceCristaux: d(MAMIE, 'Lis encore les mots, puis touche un petit cristal.', 'tendresse'),
  trouve: d(MAMIE, 'Oui ! La lune de cristal ! Elle brille pour toi.', 'joie'),
}
/** Peint sous la licorne. */
export const MOTS_CRISTAUX = { court: 'Prends la lune de cristal.', long: 'Prends la lune de cristal, mais laisse l’étoile et le cœur.' }
