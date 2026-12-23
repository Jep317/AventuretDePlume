// Le matin, sur la place : Plume (ou la mascotte) remarque le journal de Margot au panneau, et l'enfant choisit d'aller le
// lire ou de partir au moulin (Jérémie, 23/12). Dits par tournee.ts (remarquerLeJournal). PROPOSÉS, à relire en jeu.
// Dire où ils sont, c'est de la direction : permis. Ce que dit le journal, jamais : c'est à l'enfant de le lire.
const plume = (texte: string) => ({ qui: 'plume', texte })

export const REMARQUE = plume('Oh ! Il y a un journal tout neuf sur le panneau.')
export const ON_Y_VA = plume('On va le lire ? Ou on part tout de suite vers le moulin, avec mes deux lettres ?')
/** La relance : où est chaque chose à l'écran (le panneau, à gauche de la poste). */
export const OU_SONT_ILS = plume('Le journal est sur le panneau, à côté de la poste. Le chemin du moulin est à droite.')

export const BOUTON_JOURNAL = 'Lire le journal'
export const BOUTON_MOULIN = 'Partir au moulin'
