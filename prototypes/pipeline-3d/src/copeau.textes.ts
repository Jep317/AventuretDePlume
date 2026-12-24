// Que dit Copeau ? (jeu annexe 22, au barrage des castors) : tout ce qui se dit et s'écrit. PROPOSÉ, à relire en jeu par Jérémie.
// Enregistré par outils/voix/repliques.ts. Copeau ne dit que « Hm. », mais il dit toujours CE QU'IL FAIT : l'enfant le regarde, lit
// trois phrases, et choisit celle qui va avec ce qu'on voit (Jérémie, 24/12 : deviner ce qu'il pense était trop difficile).
// Une phrase fausse ne change qu'un mot ou deux, et ce mot se voit : le geste, la chose, le nombre. La voix ne lit jamais les
// phrases à choisir d'avance, et personne ne dit la réponse avant.
import type { Emotion } from '../../../src/adventure/noyau/emotions'

interface Replique { qui: string; texte: string; emotion: Emotion }
const d = (qui: string, texte: string, nom: Emotion['nom'], force: Emotion['force'] = 1): Replique => ({ qui, texte, emotion: { nom, force } })

export const BOUTON = '🪵 Que dit Copeau ?'
export const REVENUE = d('plume', 'Copeau parle peu. Mais il dit beaucoup !', 'joie')

export const ACCUEIL = [
  d('firmin', 'Ah, Plume ! Copeau dit « Hm. » du matin au soir. Je n’y comprends rien !', 'surprise'),
  d('brindille', 'C’est facile, pourtant ! Copeau dit toujours ce qu’il fait.', 'joie'),
]
export const HM = d('copeau', 'Hm.', 'calme')
export const HM_NON = d('copeau', 'Hm ?', 'curiosite')
export const CONSIGNE = d('plume', 'Regardons bien Copeau. Lis les phrases, et choisis celle qui dit ce qu’il fait.', 'curiosite')
export const PAS_CA = d('plume', 'Ce n’est pas ça. Regardons-le encore.', 'calme')
export const TITRE = 'Regarde Copeau. Que dit-il\u00a0?'
export const PRENDRE = 'C’est ça qu’il dit !'

export interface Scene {
  id: 'ronge' | 'mouille' | 'pommes' | 'planche' | 'dort' | 'nage'
  /** Ce qui se dit juste avant le « Hm. ». */
  avant: Replique
  phrases: readonly { id: string; texte: string }[]
  /** Après une erreur : où regarder (jamais ce qu'il y a à voir). */
  regarde: Replique
  /** La réponse des autres, une fois la phrase trouvée. */
  apres: Replique
}
/** La phrase juste a toujours l'id « juste » ; la page les mélange. */
const p = (juste: string, a: string, b: string) => [{ id: 'juste', texte: juste }, { id: 'a', texte: a }, { id: 'b', texte: b }]
/** Trois scènes par partie : les trois premières, puis les trois autres. */
export const SCENES: readonly Scene[] = [
  { id: 'ronge', avant: d('firmin', 'Eh bien, Copeau ? Qu’est-ce que tu fais ?', 'curiosite'), phrases: p('Je ronge une poutre.', 'Je ronge une pomme.', 'Je porte une poutre.'), regarde: d('plume', 'Regarde ses dents, et ce qu’il y a devant lui.', 'curiosite'), apres: d('firmin', 'Ah, il travaille ! Très bien. Moi, je surveille.', 'fierte') },
  { id: 'mouille', avant: d('brindille', 'Regardez mon grand coup de queue !', 'joie', 2), phrases: p('Je suis tout mouillé.', 'Je suis tout sec.', 'Je suis tout seul.'), regarde: d('plume', 'Regarde son pull, et regarde autour de lui.', 'curiosite'), apres: d('brindille', 'Oh, pardon, Copeau ! Je t’ai arrosé !', 'surprise') },
  { id: 'pommes', avant: d('firmin', 'Tiens, revoilà Copeau ! Qu’est-ce que tu nous apportes ?', 'curiosite'), phrases: p('J’ai deux pommes.', 'J’ai trois pommes.', 'J’ai deux planches.'), regarde: d('plume', 'Regarde bien dans ses mains.', 'curiosite'), apres: d('brindille', 'Miam ! Merci, Copeau. C’est l’heure du goûter !', 'joie') },
  { id: 'planche', avant: d('firmin', 'Ah, Copeau ! Tu viens m’aider ?', 'curiosite'), phrases: p('Je porte une planche.', 'Je porte une pierre.', 'Je ronge une planche.'), regarde: d('plume', 'Regarde ce qu’il a dans les mains.', 'curiosite'), apres: d('firmin', 'Parfait ! Tu portes, et moi, je dirige.', 'fierte') },
  { id: 'dort', avant: d('firmin', 'Et maintenant, je vous raconte la grande crue. Il pleuvait, il pleuvait…', 'fierte'), phrases: p('Je dors debout.', 'Je mange debout.', 'Je dors dans mon lit.'), regarde: d('plume', 'Regarde ses yeux, et regarde où il est.', 'curiosite'), apres: d('firmin', 'Quoi ? Mais c’était le meilleur moment !', 'surprise') },
  { id: 'nage', avant: d('brindille', 'Copeau ! Qu’est-ce que tu fais, là-bas ?', 'curiosite'), phrases: p('Je nage dans la rivière.', 'Je dors dans la rivière.', 'Je nage dans la mer.'), regarde: d('plume', 'Regarde ses bras, et regarde où il est.', 'curiosite'), apres: d('brindille', 'Attends-moi, Copeau ! J’arrive !', 'joie') },
]
/** À la fin, il parle. */
export const IL_PARLE = d('copeau', 'Merci, Plume.', 'tendresse', 2)
export const FIN = [
  d('firmin', 'Il… il a parlé ! Vous avez entendu ?', 'surprise', 2),
  d('brindille', 'Il parle tout le temps, Firmin. C’est toi qui ne le regardes pas !', 'joie'),
]
