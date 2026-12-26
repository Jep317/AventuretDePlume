// Ce que Plume dit au poteau de la halte pour guider l'enfant (demande de Jérémie, 22/12 : « pourquoi je clique sur les
// panneaux et pourquoi ma chouette ne bouge pas après ? Il faut que je fasse quoi ? », puis « un indice sur quoi faire
// après, évoquer des choix possibles »). La veille de la tempête : rive-est.ts ; le lendemain : montagne.ts.
// Jamais le mot d'un bras ni l'adresse : c'est ce que l'enfant lit. PROPOSÉS, à relire en jeu.
const plume = (texte: string) => ({ qui: 'plume', texte })

// ─── La veille : on cherche les chemins, on ne part pas encore ───
export const CHOISIR = plume('D’abord, je choisis une lettre dans ma sacoche.')
/** Par lettre. La question porte sur la personne, pas sur le dessin du mot (Jérémie, 26/12 : « je touche le même mot » donnait
 *  la méthode) ; une erreur renvoie au lieu où elle habite. Ces quatre phrases n'ont pas encore de voix. */
export const CHERCHER = {
  'lettre.gisele': plume('Je lis l’adresse. Quel chemin mène chez elle ?'),
  'lettre.anatole': plume('Je lis l’adresse. Quel chemin mène chez lui ?'),
}
export const PAS_PAR_LA = {
  'lettre.gisele': plume('Ce chemin ne va pas chez Gisèle. Je relis où elle habite.'),
  'lettre.anatole': plume('Ce chemin ne va pas chez le professeur. Je relis où il habite.'),
}
export type LettreDuPoteau = keyof typeof CHERCHER
export const TROUVE = plume('C’est par là ! Je retiens ce chemin.')
export const AUTRE_LETTRE = plume('Et mon autre lettre ? Je cherche son chemin aussi.')
export const PAS_CE_SOIR = plume('C’est trop loin pour ce soir. J’irai un autre jour.')

/** Les deux chemins trouvés : ce qu'on peut faire ensuite. Seuls les choix ouverts sont dits, et montrés en boutons. */
export const ET_MAINTENANT = plume('Et maintenant, je fais quoi ?')
export const CHOIX: { vers: string; bouton: string | null; dit: { qui: string; texte: string } }[] = [
  { vers: 'jouer:regarder-au-loin', bouton: 'La longue-vue', dit: plume('Je peux regarder dans la longue-vue.') },
  { vers: 'train', bouton: null, dit: plume('Je peux faire un tour de petit train.') },
  { vers: 'foret.lisiere', bouton: 'Me promener', dit: plume('Je peux me promener sous les arbres.') },
  { vers: 'attendre:soir', bouton: 'Le banc, jusqu’au soir', dit: plume('Je peux m’asseoir sur le banc, jusqu’au soir.') },
]

// ─── Le lendemain : les chemins sont ouverts ───
export const DEJA_DONNEE = plume('Là-bas, ma lettre est déjà donnée. Je prends l’autre chemin.')
export const PLUS_HAUT = plume('Ce chemin monte tout en haut. D’abord, mes lettres !')
