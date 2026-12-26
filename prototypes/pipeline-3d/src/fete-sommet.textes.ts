// Ce que la page du sommet dit en plus des fiches (lot JF3, 24/12) : PROPOSÉ, à juger en jeu par Jérémie, puis voix à faire.
import type { Emotion } from '../../../src/adventure/noyau/emotions'

interface Replique { qui: string; texte: string; emotion: Emotion }
/** Quand l'enfant n'a encore rien posé : comment on fait. */
export const COMMENT_DECORER: Replique = { qui: 'plume', texte: 'Touche une décoration. Puis touche l’endroit où tu la veux !', emotion: { nom: 'joie', force: 1 } }
/** Quand il a décoré, mais que la table attend. */
export const LA_TABLE_ATTEND: Replique = { qui: 'rosalie', texte: 'Pose aussi les assiettes et le gâteau. Ils vont sur la grande table.', emotion: { nom: 'tendresse', force: 1 } }
export const PHRASES_DU_SOMMET = [COMMENT_DECORER, LA_TABLE_ATTEND]
/** Écrits sur la page. */
export const TITRE = 'Le sommet'
export const RECIT = 'Le jour de la fête. Tout le monde monte.'
export const PARTIR = '▶ Arriver au sommet'
export const A_SUIVRE = 'La Grande Lanterne est rallumée !'
// La soirée (lot JF4) : les boutons écrits. Les répliques sont toutes dans les fiches (FE40 à FE52, src/adventure/histoire/fete.ts).
export const C_EST_L_HEURE = 'C’est l’heure !'
export const PAS_ENCORE = 'Pas encore'
export const FAIRE_LA_PHOTO = 'Faire la photo'
export const NOMS_DES_LUMIERES = { lentille: 'la lentille', miroir: 'le miroir rose', lucioles: 'les lucioles' } as const
export const NOMS_DES_CADRES = { bois: 'Le cadre en bois', fleurs: 'Le cadre à fleurs', etoiles: 'Le cadre à étoiles' } as const
