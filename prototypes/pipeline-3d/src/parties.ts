// L'aventure s'ouvre au public partie par partie (Jérémie, 26/12). Le jeu en ligne est construit avec
// VITE_PARTIE_OUVERTE=1 (outils/en-ligne.cjs, à la racine) ; sans ce réglage (lien d'essai, robots), tout est ouvert.
//   1 : du bateau d'Ondine à la récompense de la première journée ;
//   2 : le lendemain matin, le pont, et l'autre rive par n'importe quel chemin (la récompense de la traversée) ;
//   3 et plus : la halte de la rive est, la nuit de tempête, et la suite.
// La partie de l'enfant reste gardée au bord de la suite (`reveil`) : quand elle s'ouvre, « Reprendre » y mène.
const ouverte = Number(import.meta.env?.VITE_PARTIE_OUVERTE || Infinity)
export const LENDEMAIN_OUVERT = ouverte >= 2
export const AUTRE_RIVE_OUVERTE = ouverte >= 3
/** La partie gardée attend-elle une suite qui n'est pas encore en ligne ? `page` : le tableau gardé ; `plus` : le reste de son point. */
export const auBordDeLaSuite = (page: string, plus: Record<string, unknown> | undefined): boolean =>
  plus?.reveil === true && !(page.startsWith('rive-est.html') ? AUTRE_RIVE_OUVERTE : LENDEMAIN_OUVERT)
