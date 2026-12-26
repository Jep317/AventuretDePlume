import { evalCondition } from '../noyau/etat'
import type { Contexte, Etat, Histoire } from '../noyau/types'

/**
 * Le petit train, de gare en gare (demande de Jérémie, 22/12) : on le prend quand on veut, et il faut lire où il va.
 * Ce n'est pas un moment de l'histoire (on le reprend autant qu'on veut, rien ne s'y gagne ni ne s'y perd) : seulement
 * les gares, quand la voie y mène, et les mots à lire. Validé par Jérémie le 22/12 (« Oui c'est bien ça ») :
 * - le train s'ouvre une fois le pont cassé découvert, sauf pendant la nuit de tempête ;
 * - tant que la voie est coupée il s'arrête au moulin ; il ne passe la rivière que sur le pont d'Augustin (`train.roule`).
 * Les répliques et les mots des wagons sont PROPOSÉS, à relire en jeu.
 */
export type Gare = 'mirabou' | 'moulin' | 'rive-est'

/** De l'ouest à l'est, avec le lieu de l'histoire où l'on descend. */
export const GARES: { id: Gare; lieu: string; nom: string }[] = [
  { id: 'mirabou', lieu: 'village.place', nom: 'Mirabou' },
  { id: 'moulin', lieu: 'riviere.rive-ouest', nom: 'Le Moulin' },
  { id: 'rive-est', lieu: 'riviere.rive-est', nom: 'Rive est' },
]

/** Les wagons qui ne vont nulle part : un mot qui ressemble à celui du billet, et ce que le wagon transporte (la page le montre). */
export const WAGONS: Record<Gare, { mot: string; charge: string }[]> = {
  mirabou: [{ mot: 'Mirabelles', charge: 'mirabelles' }, { mot: 'Miroirs', charge: 'miroirs' }],
  moulin: [{ mot: 'Le Mouton', charge: 'mouton' }, { mot: 'Le Matin', charge: 'journaux' }],
  'rive-est': [{ mot: 'Rêves', charge: 'reves' }, { mot: 'Rivets', charge: 'rivets' }],
}

/** Les gares où le train va en ce moment (aucune : on ne peut pas le prendre). */
export function garesOuvertes(h: Histoire, e: Etat, c: Contexte): Gare[] {
  const vrai = (si: Parameters<typeof evalCondition>[3]) => evalCondition(h, e, c, si)
  if (!vrai({ evenement: 'pont.decouvert' })) return []
  if (e.faits['tempete.commencee'] && !e.faits['tempete.passee']) return []
  return vrai({ vue: 'train.roule', vaut: true }) ? ['mirabou', 'moulin', 'rive-est'] : ['mirabou', 'moulin']
}

export interface Wagon { mot: string; charge: string | null }

/** Les trois wagons d'un voyage, mélangés ; `charge` null : celui du billet. `alea` rend un nombre de 0 à 1. */
export function wagonsPour(vers: Gare, alea: () => number = Math.random): Wagon[] {
  const w: Wagon[] = [{ mot: GARES.find((g) => g.id === vers)!.nom, charge: null }, ...WAGONS[vers]]
  for (let i = w.length - 1; i > 0; i--) {
    const j = Math.floor(alea() * (i + 1))
    ;[w[i], w[j]] = [w[j], w[i]]
  }
  return w
}

/** Ce qui se dit au train. Aucune réplique ne dit le mot à lire : la voix ne donne jamais la réponse. */
export const REPLIQUES = {
  accueil: { qui: 'hector', texte: 'Bonjour Plume ! Choisis ton billet.' },
  /** La voie est coupée : pourquoi il n'y a qu'un billet. Acceptée par Jérémie le 26/12. */
  coupee: { qui: 'hector', texte: 'Le train ne passe pas encore la rivière. Il s’arrête juste avant !' },
  encore: { qui: 'hector', texte: 'Nous y voilà ! Tu descends, ou tu repars ?' },
  escale: { qui: 'hector', texte: 'Petit arrêt ! Quand tu veux repartir, choisis un billet.' },
  wagon: { qui: 'hector', texte: 'Un seul wagon va là où tu vas. Lis bien, et monte !' },
  relance: { qui: 'plume', texte: 'Je relis mon billet, puis je lis les wagons.' },
  depart: { qui: 'hector', texte: 'En voiture ! Attention au départ !' },
  sifflet: { qui: 'plume', texte: 'Si je touche l’image, le train siffle !' },
  mouton: { qui: 'plume', texte: 'Oh pardon, monsieur le mouton !' },
  journaux: { qui: 'plume', texte: 'Des journaux partout ! Il n’y a pas de place pour moi.' },
  mirabelles: { qui: 'plume', texte: 'Miam, des petites prunes ! Mais ce n’est pas mon wagon.' },
  miroirs: { qui: 'plume', texte: 'Tiens, je me vois ! Mais ce n’est pas mon wagon.' },
  reves: { qui: 'plume', texte: 'Chut… Ici, on dort. Ce n’est pas mon wagon.' },
  rivets: { qui: 'plume', texte: 'Aïe, c’est dur ! Ce n’est pas mon wagon.' },
} as const
