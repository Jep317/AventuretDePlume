// Ce que Perle dit au ponton, en plus des fiches (src/adventure/histoire/pont.ts, moment « au-ponton »), et ce qui
// s'écrit sur la pancarte. PROPOSÉ, à relire en jeu par Jérémie. Enregistré par outils/voix/repliques.ts.
import type { Emotion } from '../../../src/adventure/noyau/emotions'

const perle = (texte: string, nom: Emotion['nom'], force: Emotion['force'] = 1) => ({ qui: 'perle', texte, emotion: { nom, force } as Emotion })

/** L'enfant ne tourne rien : comment on règle la pancarte (jamais l'heure). */
export const COMMENT_REGLER = perle('Tourne la grande aiguille, puis touche le bouton vert.', 'calme')
/** À partir de la deuxième erreur : lire l'heure sur un cadran (la méthode, jamais l'heure à mettre). */
export const AIDE_HEURE = perle('Regarde bien : la petite aiguille montre l’heure. La grande, tout en haut, dit que c’est l’heure pile.', 'calme')
export const ON_ATTEND = perle('Oui ! À 4 heures, la mer sera haute. On s’assoit et on attend.', 'joie')
export const QUI_CONDUIT = perle('Il est 4 heures, et le bateau flotte ! Qui va conduire ?', 'joie')

/** Ce qui est écrit sur la pancarte. */
export const PANCARTE = { titre: 'Prochain départ' }
