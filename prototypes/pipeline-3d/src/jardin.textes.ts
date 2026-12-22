// Le jardin des mots (jeu annexe 6) : tout ce qui se dit et ce qui s'écrit. PROPOSÉ, à relire en jeu par Jérémie. Aucune
// réplique ne dit le mot avant que l'enfant l'ait écrit. Enregistré par outils/voix/repliques.ts.
import type { Emotion } from '../../../src/adventure/noyau/emotions'
import type { MotObjet } from './mots-objets'

export interface Replique { qui: string; texte: string; emotion: Emotion }
const d = (qui: string, texte: string, nom: Emotion['nom'], force: Emotion['force'] = 1, nuance?: string): Replique => ({ qui, texte, emotion: { nom, force, ...(nuance ? { nuance } : {}) } })
const c = (texte: string, nom: Emotion['nom'], force: Emotion['force'] = 1, nuance?: string) => d('capitaine', texte, nom, force, nuance)

export const PROPOSER = [
  c('Regarde ce que j’ai retrouvé, au fond de ma malle… Un sachet de graines.', 'surprise', 1, 'lent, intrigué'),
  c('De drôles de graines : elles poussent selon le mot qu’on leur écrit.', 'curiosite', 1, 'confidence'),
  c('Il y a un vieux jardin, sur le chemin du moulin. On va les essayer ?', 'joie'),
]
export const REPROPOSER = [c('Notre jardin pousse, sur le chemin du moulin. On va le voir ?', 'tendresse')]
export const PLUS_TARD = c('Les graines savent attendre. Moi aussi.', 'calme')
export const ARRIVER = c('Nous voilà au vieux jardin, juste avant le moulin. Choisis une graine, et écris son mot sur l’étiquette.', 'joie')
export const REVENIR = c('Ah, te revoilà. Regarde comme ça a poussé !', 'joie')
export const CHOISIR = c('Que veux-tu faire pousser ?', 'curiosite')
/** La suite, dite après la première plante. */
export const ARROSER = c('Touche une plante pour l’arroser. Elle grandira.', 'calme')
export const RELANCE = c('Plante une graine, ou touche une plante pour l’arroser.', 'calme')
export const RELANCE_PLEIN = c('Touche une plante. Si tu veux, on met une autre graine à sa place.', 'calme')
export const A_BU = c('Elle a bien bu. Cette nuit, elle poussera encore.', 'calme')
export const GRANDE = c('Celle-là est grande. Elle n’a plus soif.', 'fierte')
export const PLEIN = c('Le jardin est plein ! On dirait une petite forêt de mots.', 'fierte', 2)
export const AU_REVOIR = c('Les plantes grandissent la nuit. Reviens les voir.', 'tendresse')

/** Ce que dit le Capitaine quand le mot a poussé. */
export const POUSSE: Record<MotObjet, Replique> = {
  fleur: c('Une seule petite graine… et tout un bouquet !', 'surprise', 2),
  cheval: c('Un cheval tout en feuilles ! Celui-là ne mangera pas mes salades.', 'joie', 2),
  eau: c('Une petite mare… Enfin un peu de mer dans ce jardin.', 'tendresse'),
  ballon: c('Un arbre à ballons ! Ne le secoue pas, il pourrait s’envoler.', 'joie', 2),
  bateau: c('Un bateau qui pousse ! En cent ans de mer, je n’avais jamais vu ça.', 'surprise', 2),
  âne: c('Un âne tout vert. Il a déjà l’air têtu.', 'joie'),
  vacances: c('Un palmier, un parasol… Je sens déjà le sable sous mes pattes.', 'joie', 1, 'rêveur'),
  chien: c('Un chien qui ne bouge pas, et qui n’aboie pas. C’est le plus sage du village.', 'joie'),
  auto: c('Une auto avec des citrouilles pour rouler. Elle ne va pas vite. Comme moi.', 'joie', 1, 'il rit tout bas'),
  lunettes: c('Un arbre à lunettes ! J’en cueillerai une paire, pour lire mon courrier.', 'joie', 2),
  cadeau: c('Un cadeau avec un ruban de fleurs. Celui-là, on ne l’ouvre pas : on l’arrose.', 'tendresse'),
  téléphone: c('Un arbre à téléphones… S’il sonne, c’est sûrement pour toi.', 'surprise'),
  lit: c('Un lit de fleurs ! Ne le dis pas à Lucien.', 'joie', 1, 'chuchoté'),
}

/** Ce qui s'écrit. */
export const ECRIT = {
  choisir: 'Choisis ce qui va pousser.', ecrire: 'Écris le mot sur l’étiquette.',
  planter: '🌱 Planter une graine', bateau: '⛵ Le petit bateau', revenir: '◀ Revenir', arroser: '💧 Arroser', changer: '🌱 Une autre graine ici', laisser: 'Laisser',
}
