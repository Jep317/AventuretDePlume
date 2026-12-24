import { begin, leave, listActions, open, step, waiting } from './actions'
import { newGame } from './etat'
import { randomOf } from './hasard'
import type { Action, Contexte, Etat, Histoire } from './types'

/**
 * Le robot-joueur : il joue comme l'enfant à l'écran, pas à pas.
 * - `playByStep` suit une action donnée (une partie écrite d'avance, ou un chemin trouvé par le parcours complet),
 *   `playOn` finit ce qui est déjà en cours ;
 * - `wander` joue au hasard, mauvaises réponses et départs en plein moment compris.
 */

/** Une main posée sur l'écran : ce que le robot vient de faire. */
export type Coup = { type: 'action'; action: Action } | { type: 'suite'; reponse?: string } | { type: 'quitter' }

/**
 * Déroule jusqu'au bout ce qui est en cours à l'écran (le moment commencé, puis
 * les moments automatiques qui suivent), avec `reponses` pour les gestes et les
 * choix. `voir` reçoit chaque état traversé.
 */
export function playOn(h: Histoire, etat: Etat, ctx: Contexte, reponses: string[] = [], voir?: (e: Etat) => void): Etat {
  let e = etat
  const reste = [...reponses]
  for (;;) {
    voir?.(e)
    const w = waiting(h, e, ctx)
    if (!w) return e
    const demande = w.pas.t === 'geste' || w.pas.t === 'choix'
    e = step(h, e, ctx, demande ? reste.shift() : undefined)
    // Une aide demandée en dernière réponse : on s'arrête là, le moment reste à jouer.
    if (demande && !reste.length && e.enCours?.aides) {
      voir?.(e)
      e = leave(h, e, ctx)
    }
  }
}

/**
 * Finit ce qui est en cours à l'écran sans connaître les réponses : à chaque
 * geste ou choix, la première réponse possible qui fait avancer. Sert à
 * reprendre une partie enregistrée en plein moment. `arret` : s'arrête dès que c'est vrai (au tout début d'un moment
 * automatique, qu'une page veut montrer elle-même).
 */
export function finishMoment(h: Histoire, etat: Etat, ctx: Contexte, arret: (e: Etat) => boolean = () => false): Etat {
  let e = etat
  for (let garde = 0; garde < 1000; garde++) {
    const w = waiting(h, e, ctx)
    if (!w || arret(e)) return e
    const issues = w.pas.t === 'geste' ? w.pas.issues : []
    // Rien ne fait avancer ici (un refus) : la seule réponse possible arrête le moment sans rien changer.
    const avance = w.reponses.find((r) => !issues.find((o) => o.id === r)?.aide) ?? w.reponses[0]
    e = step(h, e, ctx, w.pas.t === 'geste' || w.pas.t === 'choix' ? avance : undefined)
  }
  throw new Error('Moment sans fin')
}

/** Joue une action comme à l'écran : le moment choisi est déroulé pas à pas, avec les branches de l'action pour réponses. */
export function playByStep(h: Histoire, etat: Etat, ctx: Contexte, action: Action, voir?: (e: Etat) => void): Etat {
  return playOn(h, begin(h, etat, ctx, action), ctx, action.type === 'jouer' ? action.branches : [], voir)
}

export interface Balade {
  compagnon?: string
  graine: number
  /** Nombre de mains posées sur l'écran. */
  coups: number
  /** Le robot ne dépasse pas ce jour. */
  jourMax: number
  /** État de départ (par défaut : une partie neuve). */
  depuis?: Etat
  /** Appelé après chaque coup : c'est là que les tests posent leurs contrôles. */
  voir?: (e: Etat, coup: Coup) => void
}

/**
 * Joue au hasard, comme un enfant qui touche à tout : il entre dans un moment,
 * se trompe, redemande, repart en plein milieu quand c'est permis, se promène,
 * attend. Même graine, même partie. S'arrête si plus rien n'est possible
 * (les tests refusent ce cas) et rend le dernier état.
 */
export function wander(h: Histoire, ctx: Contexte, o: Balade): Etat {
  const hasard = randomOf(o.graine)
  const choisir = <T>(liste: T[]): T => liste[Math.floor(hasard() * liste.length)]
  let e = o.depuis ?? open(h, newGame(h, o.compagnon ?? ctx.compagnon, o.graine), ctx)
  for (let n = 0; n < o.coups; n++) {
    const w = waiting(h, e, ctx)
    let coup: Coup
    if (w) {
      const demande = w.pas.t === 'geste' || w.pas.t === 'choix'
      // Une réponse peut faire dormir (« aller dormir ») : le robot ne dépasse pas le dernier jour, là non plus.
      const sages = w.reponses.filter((r) => step(h, e, ctx, r).jour <= o.jourMax)
      if (w.quittable && (hasard() < 0.1 || (demande && w.reponses.length > 0 && !sages.length))) coup = { type: 'quitter' }
      else if (demande && !w.reponses.length) return e
      else coup = { type: 'suite', ...(demande ? { reponse: choisir(sages.length ? sages : w.reponses) } : {}) }
    } else {
      // Le robot ne laisse pas passer plus de jours que prévu (dormir, ou attendre un moment déjà passé).
      const actions = listActions(h, e, ctx).filter((a) => a.type === 'jouer' || a.type === 'aller' || begin(h, e, ctx, a).jour <= o.jourMax)
      if (!actions.length) return e
      // Un moment à jouer plutôt qu'une promenade, deux fois sur trois : le robot avance dans l'histoire.
      const moments = actions.filter((a) => a.type === 'jouer')
      coup = { type: 'action', action: moments.length && hasard() < 0.66 ? choisir(moments) : choisir(actions) }
    }
    e = coup.type === 'quitter' ? leave(h, e, ctx) : coup.type === 'suite' ? step(h, e, ctx, coup.reponse) : begin(h, e, ctx, coup.action)
    o.voir?.(e, coup)
  }
  return e
}
