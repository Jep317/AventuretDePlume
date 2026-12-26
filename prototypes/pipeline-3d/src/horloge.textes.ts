// Les phrases que la page de l'horloge ajoute à celles du moteur (src/adventure/histoire/horloge.ts) : le geste à faire
// pendant un défi, l'aide pour lire un cadran. PROPOSÉES par le lot JH1, à juger en jeu par Jérémie ; pas encore de voix.
import type { Dit } from './page-moteur'

const plume = (texte: string): Dit => ({ qui: 'plume', texte })
/** Devant les deux montres. */
export const VOIR_UNE_MONTRE = plume('Touche une montre, pour la voir de près.')
export const VOIR_L_AUTRE = plume('Et l’autre montre, que dit-elle ?')
/** Deuxième fois que l'heure mise n'est pas la bonne : comment lire un cadran (l'aide de Perle, au ponton, dite par Plume). */
export const AIDE_CADRAN = plume('La petite aiguille montre l’heure. La grande, tout en haut, dit que c’est l’heure pile.')
/** Les trois gestes de la notice, écrits quand ils sont faits (à la place de la phrase du moteur, qui dit les trois). */
export const GESTES_FAITS: Record<string, string> = {
  'poser-la-roue': 'la roue s’emboîte sur son axe : clic !',
  'fermer-la-porte': 'la porte se ferme : clac !',
  'tourner-la-manivelle': 'la manivelle tourne, et les poids remontent',
}
/** La manivelle se tourne tant que l'enfant garde le doigt. */
export const LA_MANIVELLE = plume('Garde ton doigt sur la manivelle, et je tourne !')
export const BOUTONS = {
  hector: 'La montre d’Hector', capitaine: 'La montre du Capitaine',
  heure: 'Voilà l’heure !', relire: 'Revoir la montre d’Hector',
  notice: 'Relire la notice',
  apresMidi: 'Attendre l’après-midi', dormir: 'Dormir jusqu’à demain matin',
  moulin: 'Aller au moulin', berge: 'Aller à la berge',
}
