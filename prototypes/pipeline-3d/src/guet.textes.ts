// Les mots de la nuit de guet qui ne sont pas dans les fiches (lot JE3 du mystère, 24/12). PROPOSÉS : à juger en jeu par
// Jérémie. Les répliques, elles, viennent toutes de src/adventure/histoire/mystere.ts.
import type { Cachette } from './poste-enquete'

/** Les trois boutons : on choisit la cachette qu'on veut, elles sont toutes bonnes. */
export const BOUTONS_CACHETTES: Record<Cachette, string> = { sac: 'Le gros sac', comptoir: 'Le comptoir', porte: 'La porte' }
