// La boîte à souhaits (jeu annexe 13, lot JA6) : tout ce qui se lit et tout ce qui se dit. PROPOSÉ, à relire en jeu par
// Jérémie. Un souhait ne nomme jamais la chose à construire : l'enfant lit, choisit, puis trouve ce que c'est.
import type { Emotion } from '../../../src/adventure/noyau/emotions'
import type { Replique } from './gouter.textes'
const d = (qui: string, texte: string, nom: Emotion['nom'], force: Emotion['force'] = 1): Replique => ({ qui, texte, emotion: { nom, force } })

export const CONSTRUCTIONS = ['balancoire', 'kiosque', 'table'] as const
export type Construction = (typeof CONSTRUCTIONS)[number]
/** Qui a écrit le souhait, et ce qu'on y lit. */
export const SOUHAITS: Record<Construction, { de: string; signe: string; texte: string }> = {
  balancoire: { de: 'mila', signe: 'Mila', texte: 'Je voudrais monter vers le ciel, redescendre, et recommencer.' },
  kiosque: { de: 'lucie', signe: 'Lucie', texte: 'Je voudrais chanter dehors, même quand il pleut.' },
  table: { de: 'rosalie', signe: 'Rosalie', texte: 'Je voudrais que tout le village mange ma soupe, côte à côte.' },
}
/** Le nom de l'image (dit au lecteur d'écran). */
export const NOM: Record<Construction, string> = { balancoire: 'une balançoire', kiosque: 'un kiosque', table: 'une grande table' }

export const PROPOSER = [
  d('lucie', 'Tu as vu la boîte rouge ? Chacun y glisse son souhait.', 'joie'),
  d('lucie', 'Il reste un peu de place ici, et beaucoup de planches. Tu nous aides à choisir ?', 'joie'),
]
export const REPROPOSER = [d('lucie', 'Il y a d’autres souhaits dans la boîte. On change ?', 'joie')]
export const PLUS_TARD = d('lucie', 'D’accord. Les souhaits savent attendre.', 'calme')
export const LIRE = d('lucie', 'Lis les trois souhaits. Un seul tient sur la place.', 'calme')
export const QUOI = d('lucie', 'Alors, qu’est-ce qu’on construit ?', 'curiosite')
export const RELIRE = d('lucie', 'Hum, je ne crois pas. On relit le souhait ?', 'calme')
export const AU_TRAVAIL = d('lucie', 'C’est ça ! Tout le monde au travail !', 'enthousiasme', 2)
/** La surprise : ce que dit Lucie devant la chose construite. */
export const VOILA: Record<Construction, Replique> = {
  balancoire: d('lucie', 'Oh ! Quand je monte, je vois le toit de la poste !', 'joie', 2),
  kiosque: d('lucie', 'La, la, la ! Même la pluie viendra m’écouter.', 'joie', 2),
  table: d('lucie', 'Il y a de la place pour tout le monde. Même pour Hector, qui garde ses coudes sur la table.', 'joie', 2),
}
export const AUTRES = d('lucie', 'Je garde les autres souhaits dans la boîte. Merci !', 'joie')
export const ECRITEAU = 'SOUHAITS'
