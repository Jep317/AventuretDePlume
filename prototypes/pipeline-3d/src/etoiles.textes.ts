// Les étoiles d'Anatole (jeu annexe 7) : tout ce qui se dit. PROPOSÉ, à relire en jeu par Jérémie. Enregistré par
// outils/voix/repliques.ts. Le mot à écrire est dit, jamais écrit.
import type { Emotion } from '../../../src/adventure/noyau/emotions'
import { FIGURES } from './etoiles.figures'

interface Replique { qui: string; texte: string; emotion: Emotion }
const d = (qui: string, texte: string, nom: Emotion['nom'], force: Emotion['force'] = 1, nuance?: string): Replique => ({ qui, texte, emotion: { nom, force, ...(nuance ? { nuance } : {}) } })

export const PROPOSER = [
  d('anatole', 'Oh ! Ma carte du ciel s’est envolée dans la tempête.', 'tristesse', 1),
  d('anatole', 'Tu m’aides à retrouver mes étoiles, petite chouette ?', 'curiosite'),
]
export const REPROPOSER = [d('anatole', 'Il manque encore des étoiles sur ma carte. On continue ?', 'joie')]
export const PLUS_TARD = d('anatole', 'Bien. Les étoiles savent attendre.', 'calme', 1, 'il bâille')
export const REGLE = d('anatole', 'Chaque étoile porte une lettre. Relie-les dans l’ordre du mot.', 'calme')
export const ENCORE = d('anatole', 'On cherche une autre étoile ?', 'curiosite')
export const MERCI = d('anatole', 'Quel beau ciel ! Je le note vite, avant de bâiller.', 'joie', 2)

/** Ce que dit Anatole pour dicter (des phrases entières : elles s'enregistrent). */
export const dicter = (mot: string) => `Cherche le mot : ${mot}.`
export const DICTEES = FIGURES.map((f) => d('anatole', dicter(f.mot), 'calme'))
export const LENTEMENT = FIGURES.map((f) => d('anatole', `${f.mot}.`, 'calme', 1, 'lentement'))
/** Quand la figure paraît. */
export const PARAIT: Record<string, Replique> = {
  fleur: d('anatole', 'Une fleur ! Celle-là ne fane jamais.', 'tendresse'),
  bateau: d('anatole', 'Un bateau ! Il navigue sans se mouiller.', 'joie'),
  cheval: d('anatole', 'Un cheval ! Il galope toute la nuit. Moi, ça m’épuise.', 'joie'),
  ballon: d('anatole', 'Un ballon ! Voilà donc où il était parti.', 'surprise'),
  chien: d('anatole', 'Un chien ! Il garde la Lune. Il ne mord pas.', 'joie'),
  cadeau: d('anatole', 'Un cadeau ! Qui va oser l’ouvrir ?', 'curiosite'),
  auto: d('anatole', 'Une auto ! Là-haut, personne ne klaxonne.', 'joie'),
  lunettes: d('anatole', 'Des lunettes ! Je les cherchais partout.', 'surprise'),
}
/** Écrit sur les boutons. */
export const BOUTONS = { encore: 'Encore une étoile', fini: 'J’ai fini' }
