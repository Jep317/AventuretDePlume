// Le bateau de papier (jeu annexe 23) : tout ce qui se dit et ce qui s'écrit. PROPOSÉ, à relire en jeu par Jérémie.
// Enregistré par outils/voix/repliques.ts.
import { type Replique } from './jardin.textes'
import type { Emotion } from '../../../src/adventure/noyau/emotions'
import type { MotObjet } from './mots-objets'

const d = (qui: string, texte: string, nom: Emotion['nom'], force: Emotion['force'] = 1, nuance?: string): Replique => ({ qui, texte, emotion: { nom, force, ...(nuance ? { nuance } : {}) } })

export const PROPOSER = d('capitaine', 'J’ai plié un petit bateau, dans une vieille carte. Mais un bateau sans nom se perd en route.', 'tendresse', 1, 'lent')
export const REPROPOSER = d('capitaine', 'Le premier est déjà loin. Tiens, en voilà un autre.', 'joie')
export const CHOISIR = d('capitaine', 'Comment va-t-il s’appeler ?', 'curiosite')
export const LANCER = d('plume', 'Va, petit bateau ! Bon voyage !', 'joie', 2)
export const OU_VA_T_IL = d('capitaine', 'Le ruisseau va à la rivière, et la rivière va à la mer. Ouvre l’œil : tu le reverras.', 'tendresse', 1, 'lent')
/** Ce que Plume dit quand elle le recroise. */
export const REVU = {
  pont: d('plume', 'Oh, regarde ! Mon petit bateau de papier !', 'surprise', 2),
  port: d('plume', 'Mon petit bateau ! Il a trouvé le port tout seul.', 'joie', 2),
  mer: d('plume', 'Le voilà en pleine mer ! Bon vent, petit bateau !', 'joie', 2),
}
/** Les noms qu'on peut lui donner (la dictée ne met pas de majuscule ; la coque, si). */
export const NOMS: readonly MotObjet[] = ['cheval', 'fleur', 'vacances', 'ballon', 'chien', 'cadeau', 'âne', 'lunettes', 'eau']
export const ECRIT = { choisir: 'Choisis son nom.', ecrire: 'Écris son nom sur la coque.' }
