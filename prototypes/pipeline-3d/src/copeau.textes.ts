// Que dit Copeau ? (jeu annexe 22, au barrage des castors) : tout ce qui se dit et s'écrit. PROPOSÉ, à relire en jeu par Jérémie.
// Enregistré par outils/voix/repliques.ts. Copeau répond « Hm. » ; l'enfant choisit la phrase qu'il voulait dire, d'après ce qui
// vient de se passer. La voix ne lit jamais les phrases à choisir d'avance.
import type { Emotion } from '../../../src/adventure/noyau/emotions'

interface Replique { qui: string; texte: string; emotion: Emotion }
const d = (qui: string, texte: string, nom: Emotion['nom'], force: Emotion['force'] = 1): Replique => ({ qui, texte, emotion: { nom, force } })

export const BOUTON = '🪵 Que dit Copeau ?'
export const REVENUE = d('plume', 'Copeau parle peu. Mais il dit beaucoup !', 'joie')

export const ACCUEIL = [
  d('firmin', 'Ah, Plume ! Toi qui comprends tout… Copeau dit « Hm. » du matin au soir.', 'surprise'),
  d('firmin', 'Qu’est-ce qu’il raconte ? Personne ne le sait !', 'curiosite'),
]
export const HM = d('copeau', 'Hm.', 'calme')
export const HM_NON = d('copeau', 'Hm ?', 'curiosite')
export const CONSIGNE = d('plume', 'Qu’est-ce qu’il veut dire ? Lis, et choisis sa phrase.', 'curiosite')
export const PAS_CA = d('plume', 'Ce n’est pas ça. Regardons encore ce qui s’est passé.', 'calme')
export const TITRE = 'Que veut dire ce «\u00a0Hm.\u00a0»\u00a0?'
export const PRENDRE = 'C’est ça qu’il dit !'

export interface Scene {
  id: 'trois' | 'planche' | 'mouille' | 'travail' | 'hutte' | 'histoire'
  /** Ce qui se dit juste avant le « Hm. ». */
  avant: readonly Replique[]
  phrases: readonly { id: string; texte: string }[]
  /** La réponse des autres, une fois la phrase trouvée. */
  apres: Replique
}
/** La phrase juste a toujours l'id « juste » ; la page les mélange. */
const p = (juste: string, a: string, b: string) => [{ id: 'juste', texte: juste }, { id: 'a', texte: a }, { id: 'b', texte: b }]
export const SCENES: readonly Scene[] = [
  { id: 'trois', avant: [d('firmin', 'Regarde ce barrage. Je l’ai fini tout seul !', 'fierte')], phrases: p('On était trois.', 'Il est tout petit.', 'Je n’ai jamais vu ce barrage.'), apres: d('firmin', 'Bon, bon… On était trois. Mais c’est moi qui criais !', 'surprise') },
  { id: 'planche', avant: [d('brindille', 'Tiens, Copeau ! J’ai repêché la planche que tu cherchais.', 'joie')], phrases: p('Merci, Brindille.', 'Remets-la dans l’eau.', 'Ce n’est pas ma planche.'), apres: d('brindille', 'De rien, Copeau !', 'joie') },
  { id: 'mouille', avant: [d('brindille', 'Regardez mon grand coup de queue !', 'joie', 2)], phrases: p('Maintenant, je suis tout mouillé.', 'Je n’ai rien senti.', 'Il ne pleut jamais ici.'), apres: d('brindille', 'Oh, pardon, Copeau ! Je t’ai arrosé !', 'surprise') },
  { id: 'travail', avant: [d('brindille', 'Copeau ! Viens nager avec moi !', 'joie')], phrases: p('Je finis mon travail d’abord.', 'J’arrive tout de suite !', 'Je ne sais pas nager.'), apres: d('brindille', 'D’accord. Je t’attends !', 'joie') },
  { id: 'hutte', avant: [d('plume', 'Elle est belle, votre hutte. On y est bien.', 'joie')], phrases: p('C’est gentil. Reviens quand tu veux.', 'Je n’aime pas les visites.', 'Cette hutte n’est pas à nous.'), apres: d('plume', 'Oh, merci ! Je reviendrai.', 'joie') },
  { id: 'histoire', avant: [d('firmin', 'Je vous ai déjà raconté le jour de la grande crue ?', 'fierte')], phrases: p('Oui. Dix fois.', 'Non, jamais. Raconte !', 'Il n’y a pas d’eau ici.'), apres: d('firmin', 'Dix fois ? Alors… ça fera onze !', 'joie') },
]
/** À la fin, il parle. */
export const IL_PARLE = d('copeau', 'Merci, Plume.', 'tendresse', 2)
export const FIN = [
  d('firmin', 'Il… il a parlé ! Vous avez entendu ?', 'surprise', 2),
  d('brindille', 'Il parle tout le temps, Firmin. C’est toi qui n’écoutes pas !', 'joie'),
]
