// Ce qui se dit à l'enfant qui ne sait plus quoi faire (revue « l'enfant sait-il quoi faire ? », fiches 1, 2, 5 et 7,
// acceptées par Jérémie le 26/12). Une relance nomme la chose et le geste ; jamais la bonne réponse d'un défi.
const plume = (texte: string) => ({ qui: 'plume', texte }), mamie = (texte: string) => ({ qui: 'mamie-berenice', texte })

// ─── Là-haut : ce qu'il y a à faire ici, avant de redire les chemins (montagne.ts, butIci) ───
export const PAPIER_BLEU = plume('Tiens, un papier bleu, par terre. Touche-le, on va le lire !')
export const LETTRE_GISELE = plume('J’ai une lettre pour Gisèle. Touche la lettre, puis touche Gisèle.')
export const A_GISELE = plume('Touche Gisèle : je lui donne sa lettre.')
export const MOT_GISELE = plume('Gisèle a écrit un petit mot. Touche Gisèle, on va le lire !')
export const ATTENDRE_LE_SOIR = plume('Le professeur dort jusqu’au soir. Touche le banc pour attendre.')
export const MOT_DE_LA_PORTE = plume('Il y a un mot sur la porte. Touche-le !')
export const LETTRE_ANATOLE = plume('J’ai une lettre pour le professeur. Touche la lettre, puis touche le professeur.')
export const A_ANATOLE = plume('Touche le professeur : je lui donne sa lettre.')
export const TELESCOPE = plume('Touche le télescope : le professeur va me montrer le ciel.')

// ─── La nuit de tempête : il reste des portraits à poser (nuit.ts) ───
export const PLACER = plume('Touche un portrait : on lit ce qu’il sait faire. Puis touche le lieu où il sera utile.')

// ─── Le casier de tri (tri.ts) ───
export const CASIER = plume('Touche une case du casier : j’y range la lettre.')

// ─── Le carrefour des grottes (grottes-jeu.ts) : jamais « sortir » ni « sortie », c'est le mot à lire ───
export const PLAQUE = plume('Touche la plaque qui mène dehors.')
export const PAS_LA_SALLE = mamie('Hum… par là, ça descend. Moi, je veux revoir le jour ! Relis bien.')
