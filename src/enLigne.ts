/**
 * Ce que montre le jeu en ligne (réglé par outils/en-ligne.cjs), à côté du lien d'essai qui, lui, montre tout.
 * - EN_LIGNE : le bateau de l'aventure n'arrive qu'après la première dictée réussie (choix de Jérémie, 21/12).
 * - JEU_3D : la carte, la maison et les mascottes en 3D, et le téléphone couché. Sans elles, le jeu garde ses dessins.
 */
export const EN_LIGNE = !!import.meta.env.VITE_PARTIE_OUVERTE
export const JEU_3D = import.meta.env.VITE_JEU_3D !== 'non'
