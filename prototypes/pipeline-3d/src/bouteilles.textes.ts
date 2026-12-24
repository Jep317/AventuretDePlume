// Les bouteilles à la mer (jeu annexe 10, au bout du quai, avec le Capitaine Écaille) : tout ce qui se dit et s'écrit. PROPOSÉ, à
// relire en jeu par Jérémie. Enregistré par outils/voix/repliques.ts. Un feuilleton en six lettres : le vieil ami du Capitaine le
// cherche sur toutes les mers. L'eau a déchiré chaque lettre : l'enfant remet deux phrases dans l'ordre, puis le Capitaine les lit.
// (Le vieil ami n'a pas de nom, et n'arrive jamais : la fête de l'île n'en dépend pas.)
import type { Emotion } from '../../../src/adventure/noyau/emotions'

interface Replique { qui: string; texte: string; emotion: Emotion }
const d = (qui: string, texte: string, nom: Emotion['nom'], force: Emotion['force'] = 1): Replique => ({ qui, texte, emotion: { nom, force } })
const c = (texte: string, nom: Emotion['nom'], force: Emotion['force'] = 1) => d('capitaine', texte, nom, force)

export const PROPOSER = [
  c('Tiens… Là, dans l’eau. Une bouteille !', 'surprise'),
  c('Il y a un papier dedans. Tu m’aides à la repêcher ?', 'curiosite'),
]
export const PLUS_TARD = c('Elle ne partira pas. La mer est calme.', 'calme')
/** Une nouvelle bouteille, à une autre visite. */
export const ENCORE_UNE = c('Regarde, dans l’eau ! Encore une bouteille !', 'joie')
export const ON_LA_GARDE = c('On la garde pour plus tard. Elle a bien attendu des années.', 'calme')
export const MELANGE = [
  c('C’est son écriture… Mon vieil ami !', 'surprise', 2),
  c('L’eau a déchiré la lettre. Les morceaux sont tout mélangés.', 'tristesse'),
]
export const CONSIGNE = d('plume', 'Je vais remettre les morceaux dans l’ordre !', 'joie')
export const TITRE = 'La lettre de la bouteille'
export const REVIENS = c('La mer en apportera peut-être une autre. Reviens voir !', 'calme')

export interface Lettre {
  /** Les deux phrases, en morceaux, dans l'ordre. */
  phrases: readonly (readonly string[])[]
  /** Ce qu'en dit le Capitaine, une fois la lettre lue. */
  apres: Replique
}
export const LETTRES: readonly Lettre[] = [
  { phrases: [['Je te cherche', 'sur toutes', 'les mers.'], ['Mon bateau', 'est arrivé', 'sur une île', 'toute ronde.']], apres: c('Il me cherche… Et moi qui croyais qu’il m’avait oublié !', 'tendresse', 2) },
  { phrases: [['Une chèvre', 'habite', 'sur cette île.'], ['Elle a mangé', 'mon chapeau', 'de marin.']], apres: c('Ha ! Il l’aimait tant, ce chapeau. Il dormait avec.', 'joie') },
  { phrases: [['La chèvre', 'me suit', 'du matin', 'au soir.'], ['Je l’appelle', 'Capitaine,', 'comme toi.']], apres: c('Une chèvre qui porte mon nom ! Elle doit être très belle.', 'fierte') },
  { phrases: [['Hier,', 'le vent', 'a cassé', 'mon grand mât.'], ['J’ai planté', 'un arbre', 'pour faire', 'un nouveau mât.']], apres: c('Planter un arbre pour faire un mât… Il est patient. Plus que moi !', 'joie') },
  { phrases: [['La chèvre', 'a mangé', 'mon petit arbre.'], ['Alors', 'je lui apprends', 'à ramer.']], apres: c('Une chèvre qui rame ! J’ai tout vu sur la mer. Mais ça, jamais.', 'surprise', 2) },
  { phrases: [['Nous partons', 'demain', 'tous les deux.'], ['Garde-moi', 'une place', 'sur ton banc.']], apres: c('Une place sur mon banc ? Regarde. Elle est déjà prête.', 'tendresse', 2) },
]
export const phraseDe = (morceaux: readonly string[]): string => morceaux.join(' ')
/** Le Capitaine lit la lettre, une fois remise dans l'ordre (la voix les enregistre). */
export const LUES: Replique[] = LETTRES.flatMap((l) => l.phrases.map((x) => c(phraseDe(x), 'tendresse')))
export const TITRE_RELIRE = 'Les lettres du vieil ami'
export const RELIRE = c('On les relit ? Je ne m’en lasse pas.', 'joie')
