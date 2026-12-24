// Régler une pancarte à l'heure qu'on a lue (jeux annexes 14 et 26) : les aides de Plume. PROPOSÉ, à relire en jeu par Jérémie.
// Aucune ne dit l'heure à mettre : d'abord la méthode, puis Plume pose la grande aiguille, l'enfant finit.
import type { Emotion } from '../../../src/adventure/noyau/emotions'

const d = (texte: string, nom: Emotion['nom']) => ({ qui: 'plume', texte, emotion: { nom, force: 1 } as Emotion })

export const COMMENT = d('Fais tourner la grande aiguille. La petite suit.', 'calme')
export const METHODE = d('La petite aiguille montre l’heure. La grande, en haut : heure pile. En bas : et demie.', 'calme')
export const GRANDE_POSEE = d('Je mets la grande aiguille à sa place. Trouve l’heure, toi !', 'joie')
export const FAIT = 'C’est réglé !'
