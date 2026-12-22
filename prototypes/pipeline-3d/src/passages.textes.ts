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
