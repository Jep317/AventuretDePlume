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
