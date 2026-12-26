// L'aventure s'ouvre au public partie par partie (Jérémie, 26/12). Le jeu en ligne est construit avec
// VITE_PARTIE_OUVERTE=1 (outils/en-ligne.cjs, à la racine) ; sans ce réglage (lien d'essai, robots), tout est ouvert.
//   1 : du bateau d'Ondine à la récompense de la première journée ; 2 et plus : le lendemain matin, et la suite.
// La partie de l'enfant reste gardée au bord de la suite (`reveil`) : quand elle s'ouvre, « Reprendre » y mène.
const ouverte = Number(import.meta.env?.VITE_PARTIE_OUVERTE || Infinity)
export const LENDEMAIN_OUVERT = ouverte >= 2
