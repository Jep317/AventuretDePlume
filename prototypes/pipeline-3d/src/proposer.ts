// Proposer un jeu annexe (commun, lot JA0) : un habitant dit pourquoi il a besoin d'aide, deux boutons écrits répondent
// (« Je t'aide » / « Une autre fois »). Dire non ne coûte rien : on le retrouve en allant lui parler. Un habitant ne
// propose DE LUI-MÊME qu'une fois par jeu (le registre s'en souvient d'une page à l'autre) : l'histoire n'est pas
// coupée deux fois par la même question.
import { annexes, jeuDe, SANS_ANNEXES } from './annexes'
import { montrerBoutons } from './boutons'
import type { Dire } from './panneau'
import { DELAIS, relancer } from './relance'

export const OUI = 'Je t’aide !', NON = 'Une autre fois'

/** Entre deux jeux proposés, l'histoire respire : on ne passe pas d'un habitant qui demande à un autre (secondes). */
const REPIT = 180
let derniere = -Infinity
/** Un jeu annexe vient de finir (joué ou refusé) : le répit commence. */
export const respirer = () => { derniere = performance.now() / 1000 }

/** L'habitant peut-il proposer ce jeu de lui-même, maintenant ? (jamais réussi, jamais proposé, pas juste après un autre
 *  jeu, pas un robot). Le jeu reste là entre-temps : on peut toujours aller lui parler. */
export const peutProposer = (id: string) => !SANS_ANNEXES && performance.now() / 1000 - derniere > REPIT && !!jeuDe(id).pret && !annexes.aReussi(id) && !annexes.vu(`propose.${id}`)

export interface Proposition {
  jeu: string
  qui: string
  /** Ce qu'il dit : sa raison, puis sa question (dites l'une après l'autre). */
  repliques: string[]
  dire: Dire
  oui?: string
  non?: string
  /** Se taire quand l'enfant a répondu avant la fin de la question. */
  taire?: () => void
  /** Plume le rejoint et l'image va vers eux, pendant sa première réplique (il l'appelle de loin). */
  approcher?: () => Promise<void>
}
/** Pose la question ; vrai si l'enfant veut jouer. */
export async function proposer(o: Proposition): Promise<boolean> {
  annexes.voir(`propose.${jeuDe(o.jeu).id}`)
  const venir = o.approcher?.()
  for (const r of o.repliques.slice(0, -1)) await o.dire(o.qui, r)
  await venir
  const question = o.repliques.at(-1)!
  // Les boutons viennent avec la question : on peut répondre sans attendre la fin de la phrase.
  const reponse = montrerBoutons([{ id: 'annexe-oui', texte: o.oui ?? OUI }, { id: 'annexe-non', texte: o.non ?? NON }])
  let parle = true
  void Promise.resolve(o.dire(o.qui, question)).finally(() => { parle = false })
  relancer(reponse, [{ apres: DELAIS[0], dire: async () => { await o.dire(o.qui, question) } }], () => parle)
  const oui = (await reponse) === 'annexe-oui'
  if (parle) o.taire?.()
  return oui
}
