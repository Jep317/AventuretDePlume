// Lino lit (jeu annexe 8, lot JA7) : tout ce qui se lit et tout ce qui se dit. PROPOSÉ, à relire en jeu par Jérémie.
// Lino, le plus petit des mulots, apprend à lire : il lit à voix haute, et le texte est écrit devant l'enfant. Dans
// certaines phrases, il dit un mot pour un autre. « le [gâteau|bateau] » : il est écrit « gâteau », Lino dit « bateau ».
import type { Emotion } from '../../../src/adventure/noyau/emotions'

export interface Replique { qui: string; texte: string; emotion: Emotion }
const d = (qui: string, texte: string, nom: Emotion['nom'], force: Emotion['force'] = 1): Replique => ({ qui, texte, emotion: { nom, force } })

/** Trois histoires, de moins en moins d'erreurs (4, 3, 2) : Lino fait des progrès, et il faut écouter de mieux en mieux. */
export const HISTOIRES: { titre: string; phrases: string[] }[] = [
  { titre: 'Le gâteau de Mamie', phrases: [
    'Mamie pose le [gâteau|bateau] sur la table.',
    'Un petit [chat|rat] saute sur la chaise.',
    'Il met sa [patte|natte] dans la crème.',
    'Mamie arrive avec son balai.',
    'Le chat se cache sous le [tapis|radis] !',
  ] },
  { titre: 'Papi à la pêche', phrases: [
    'Papi met son grand [chapeau|château].',
    'Il attend longtemps au bord de la rivière.',
    'Un gros [poisson|poison] tire sur le fil.',
    'Papi glisse et tombe dans l’eau !',
    'Le poisson repart avec sa [botte|boîte].',
  ] },
  { titre: 'Le mouton a froid', phrases: [
    'Un soir, le [mouton|bouton] frappe à la porte.',
    'Il a froid et il veut dormir au chaud.',
    'La fermière lui prête son pyjama.',
    'Le matin, une [poule|boule] a pondu dedans !',
    'Tout le monde rit, et le mouton aussi.',
  ] },
]

export const PROPOSER = [
  d('lino', 'Plume, j’apprends à lire ! Mais parfois, je dis un mot pour un autre.', 'gene'),
  d('lino', 'Tu veux bien suivre pendant que je lis ?', 'curiosite'),
]
export const REPROPOSER = [
  [d('lino', 'Je me suis entraîné ! J’ai une nouvelle histoire. Tu m’écoutes ?', 'joie')],
  [d('lino', 'Maintenant, je lis presque tout ! Tu m’écoutes encore ?', 'joie', 2)],
]
export const RELIRE = [d('lino', 'J’aime trop mes histoires ! On en relit une ?', 'enthousiasme')]
export const PLUS_TARD = d('lino', 'D’accord ! Je m’entraîne tout seul en attendant.', 'calme')
/** Ce qu'il faut faire, dit une fois et gardé au titre. */
export const TITRE = 'Quel mot Lino a mal lu ?'
export const CONSIGNE = d('lino', 'Si je me trompe, touche le mot que j’ai mal lu. Sinon, touche « Bien lu » !', 'enthousiasme')
export const RELANCE = d('plume', 'Je réécoute Lino, et je suis avec mon doigt.', 'calme')
export const BIEN_LU = 'Bien lu !', REECOUTER = '🔊 Réécouter'
/** Trouvé : Lino relit la phrase comme il faut. */
export const TROUVE = [d('lino', 'Ah oui ! Je recommence.', 'joie'), d('lino', 'Oups ! Tu as raison.', 'gene'), d('lino', 'Oh, c’est vrai ! Attends…', 'surprise')]
export const TOUT_BON = [d('lino', 'Tout est bon ? Youpi !', 'joie', 2), d('lino', 'J’ai tout bien lu ! Je grandis !', 'fierte')]
export const NOTES = {
  /** Un mot que Lino a bien lu. */
  mot: d('lino', 'Ce mot-là, je l’ai bien lu. Écoute encore.', 'calme'),
  /** « Bien lu ! », alors qu'il s'est trompé. */
  bien: d('lino', 'Hum… Il y a un mot bizarre dans ma phrase. Écoute encore.', 'gene'),
  suivre: d('plume', 'Je suis chaque mot avec mon doigt pendant que Lino lit.', 'curiosite'),
  ecarte: d('plume', 'Je mets de côté ce que j’ai déjà essayé.', 'calme'),
}
export const FINS = [
  d('lino', 'J’ai lu toute l’histoire ! Merci, Plume !', 'joie', 2),
  d('lino', 'Trois erreurs seulement ! La dernière fois, il y en avait quatre !', 'fierte', 2),
  d('lino', 'Un jour, je lirai devant tout le village. Même pas peur ! Enfin… un peu.', 'fierte', 2),
]

// ─── Une phrase : ce qui est écrit, ce que Lino dit, et le mot qu'il change ───────────────────────────────
export interface Phrase { mots: string[]; faux: number | null; juste: string; lu: string }
export function lirePhrase(t: string): Phrase {
  const m = /\[([^|\]]+)\|([^\]]+)\]/.exec(t)
  const juste = t.replace(/\[([^|\]]+)\|[^\]]+\]/, '$1'), lu = t.replace(/\[[^|\]]+\|([^\]]+)\]/, '$1')
  // Le point d'exclamation reste avec son mot (il ne se touche pas tout seul).
  const mots = juste.replace(/ ([!?:;])/g, '\u00a0$1').split(' ')
  return { mots, faux: m ? t.slice(0, m.index).split(' ').length - 1 : null, juste, lu }
}
/** Tout ce que Lino lit à voix haute (pour enregistrer sa voix). */
export const LECTURES: Replique[] = HISTOIRES.flatMap((h) => h.phrases.map(lirePhrase).flatMap((p) => [...new Set([p.lu, p.juste])].map((t) => d('lino', t, 'curiosite'))))
