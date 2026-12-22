// Le mot doux (jeu annexe 27) : tout ce qui se lit et tout ce qui se dit. PROPOSÉ, à relire en jeu par Jérémie. Les
// mots se lisent (la voix ne les dit pas d'avance) ; les répliques sont enregistrées par outils/voix/repliques.ts.
import type { Emotion } from '../../../src/adventure/noyau/emotions'

interface Replique { qui: string; texte: string; emotion: Emotion }
const d = (qui: string, texte: string, nom: Emotion['nom'], force: Emotion['force'] = 1, nuance?: string): Replique => ({ qui, texte, emotion: { nom, force, ...(nuance ? { nuance } : {}) } })

/** Les mots écrits par Mila ; `pour` : à qui il va le mieux. Tous sont gentils : aucun choix n'est faux. */
export const MOTS: { id: string; texte: string; pour: string }[] = [
  { id: 'reves', texte: 'Fais de beaux rêves.', pour: 'lucien' },
  { id: 'heure', texte: 'Tu es toujours à l’heure. Bravo !', pour: 'hector' },
  { id: 'rire', texte: 'Avec toi, je ris tout le temps !', pour: 'milo' },
  { id: 'pomme', texte: 'Merci pour la pomme.', pour: 'lucie' },
]
export const PROPOSER = [
  d('mila', 'Psst, petite chouette ! J’ai écrit des mots doux, mais je n’ose pas les donner.', 'gene', 1, 'chuchoté'),
  d('mila', 'Tu veux en glisser un dans une boîte, pour moi ?', 'curiosite'),
]
export const REPROPOSER = [d('mila', 'J’ai encore des mots doux, petite chouette. On en donne un ?', 'joie')]
export const LIRE = d('mila', 'Lis-les bien, et choisis celui que tu veux donner.', 'calme')
export const A_QUI = d('plume', 'À qui va-t-il faire plaisir ? Lis les noms sur les boîtes.', 'curiosite')
export const PLUS_TARD = d('mila', 'D’accord. Si tu changes d’avis, viens me voir !', 'calme')
/** Quand le mot lui va très bien, et quand il est seulement gentil. */
export const REACTIONS: Record<string, { bien: Replique; gentil: Replique }> = {
  hector: { bien: d('hector', 'Toujours à l’heure ! Enfin quelqu’un qui l’a remarqué. Merci bien.', 'fierte', 2), gentil: d('hector', 'Un mot, pour moi ? Je le range dans ma poche. Bien droit.', 'surprise') },
  milo: { bien: d('milo', 'C’est vrai, je suis drôle ! Je vais le dire à tout le monde !', 'enthousiasme', 2), gentil: d('milo', 'Un mot doux ! Celui-là, je ne le perds pas. Promis !', 'joie', 2) },
  lucien: { bien: d('lucien', 'Hmm… De beaux rêves… J’y retourne tout de suite.', 'tendresse', 1, 'ensommeillé'), gentil: d('lucien', 'Hmm… Un mot doux… Ça réveille en douceur.', 'joie', 1, 'ensommeillé') },
  lucie: { bien: d('lucie', 'Oh, la pomme ! Je t’en garde une autre.', 'tendresse', 2), gentil: d('lucie', 'Que c’est gentil… Je le mets sous mon oreiller.', 'tendresse') },
}
export const CHEZ_MILA = d('mila', 'Mais c’est ma boîte ! Choisis quelqu’un d’autre.', 'surprise', 1, 'elle rit')
export const PERSONNE = d('plume', 'Il n’y a pas de nom, ici. Je choisis quelqu’un que je connais.', 'curiosite')
export const MERCI = d('mila', 'Tu as vu son sourire ? C’est grâce à toi !', 'joie', 2)
