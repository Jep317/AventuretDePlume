import { listActions, play, start } from './actions'
import { newGame } from './etat'
import type { Action, Contexte, Etat, Histoire } from './types'

/**
 * Parcours de toutes les parties possibles d'une petite histoire.
 * Sert aux mini-fiches d'épreuve et au vérificateur : aucune impasse,
 * un but toujours atteignable, des issues vraiment différentes.
 */

/** Ce qui distingue deux états pour la suite du jeu (l'ordre du journal ne compte pas). */
export function stateKey(e: Etat): string {
  const events: Record<string, number> = {}
  const today: Record<string, number> = {}
  const history: string[] = []
  for (const j of e.journal) {
    for (const ev of j.evenements) {
      const k = ev.id + (ev.avec ? JSON.stringify(Object.entries(ev.avec).sort()) : '')
      events[k] = (events[k] ?? 0) + 1
      if (j.jour === e.jour) today[k] = (today[k] ?? 0) + 1
    }
    for (const c of j.change) if ('fait' in c) history.push(`${c.fait}:${String(c.a)}@${j.jour}`)
  }
  const sorted = (o: Record<string, unknown>) => Object.entries(o).sort(([a], [b]) => (a < b ? -1 : 1))
  return JSON.stringify([
    e.jour, e.moment, e.lieu, e.avec,
    sorted(e.faits), sorted(e.depuis), [...e.sait].sort(), [...e.sacoche].sort(), [...e.mains].sort(),
    sorted(e.joues), sorted(events), sorted(today), history,
  ])
}

export interface Exploration {
  depart: string
  etats: Map<string, Etat>
  /** Pour chaque état : les états suivants et l'action qui y mène. */
  suites: Map<string, { vers: string; action: Action }[]>
  /** Le parcours a été coupé par la limite : les conclusions ne valent rien. */
  coupe: boolean
}

export interface Options {
  compagnon?: string
  graine?: number
  /** On n'explore pas au-delà de ce jour (dormir sans fin ferait un parcours infini). */
  jourMax: number
  limite?: number
  /** Actions laissées de côté (par exemple les mauvaises issues, qui ne changent rien). */
  garder?: (a: Action, etat: Etat) => boolean
}

export function explore(h: Histoire, ctx: Contexte, o: Options): Exploration {
  const first = start(h, newGame(h, o.compagnon ?? ctx.compagnon, o.graine ?? 1), ctx)
  const depart = stateKey(first)
  const etats = new Map<string, Etat>([[depart, first]])
  const suites = new Map<string, { vers: string; action: Action }[]>()
  const todo = [depart]
  const limite = o.limite ?? 200_000
  let coupe = false
  while (todo.length) {
    const k = todo.pop() as string
    const e = etats.get(k) as Etat
    const out: { vers: string; action: Action }[] = []
    for (const a of listActions(h, e, ctx)) {
      if (o.garder && !o.garder(a, e)) continue
      const n = play(h, e, ctx, a)
      if (n.jour > o.jourMax) continue
      const nk = stateKey(n)
      out.push({ vers: nk, action: a })
      if (!etats.has(nk)) {
        if (etats.size >= limite) {
          coupe = true
          continue
        }
        etats.set(nk, n)
        todo.push(nk)
      }
    }
    suites.set(k, out)
  }
  return { depart, etats, suites, coupe }
}

/** États d'où l'on peut encore atteindre un état qui satisfait `but`. */
export function canReach(x: Exploration, but: (e: Etat) => boolean): Set<string> {
  const back = new Map<string, string[]>()
  for (const [k, out] of x.suites) for (const s of out) back.set(s.vers, [...(back.get(s.vers) ?? []), k])
  const ok = new Set<string>()
  const todo: string[] = []
  for (const [k, e] of x.etats) if (but(e)) { ok.add(k); todo.push(k) }
  while (todo.length) {
    for (const p of back.get(todo.pop() as string) ?? []) if (!ok.has(p)) { ok.add(p); todo.push(p) }
  }
  return ok
}

/** États (jusqu'au jour donné) d'où `but` n'est plus atteignable : il ne doit pas y en avoir. */
export function deadEnds(x: Exploration, but: (e: Etat) => boolean, jusquAuJour: number): Etat[] {
  const ok = canReach(x, but)
  return [...x.etats].filter(([k, e]) => e.jour <= jusquAuJour && !ok.has(k)).map(([, e]) => e)
}

/** États finals distincts selon une projection (par exemple les faits qui décrivent une issue). */
export function outcomes<T>(x: Exploration, quand: (e: Etat) => boolean, lire: (e: Etat) => T): Set<string> {
  const out = new Set<string>()
  for (const e of x.etats.values()) if (quand(e)) out.add(JSON.stringify(lire(e)))
  return out
}
