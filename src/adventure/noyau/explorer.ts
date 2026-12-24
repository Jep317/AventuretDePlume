import { listActions, play, start } from './actions'
import { newGame } from './etat'
import type { Action, Condition, Contexte, Effet, Entree, Etat, Histoire, Pas } from './types'

/**
 * Parcours de toutes les parties possibles d'une petite histoire.
 * Sert aux mini-fiches d'épreuve et au vérificateur : aucune impasse,
 * un but toujours atteignable, des issues vraiment différentes.
 */

/**
 * Ce qui, dans une partie, peut encore changer la suite, d'après les fiches.
 * - `cap` : au-delà de ce nombre, compter un événement de plus ne change plus
 *   aucune condition (sinon un moment répétable ferait un parcours sans fin) ;
 * - `dure` : faits cités par « a duré » (leur histoire compte) ;
 * - `nuits` : faits cités avec « depuis N nuits », et le plus grand N ;
 * - `duJour` : événements dont les fiches comptent ceux « d'aujourd'hui » ;
 * - `capacites` : capacités dont dépend ce qui est possible.
 */
export interface Resume {
  cap: number
  dure: Set<string>
  nuits: Map<string, number>
  duJour: Set<string>
  capacites: Set<string>
}

export function summaryOf(h: Histoire): Resume {
  const r: Resume = { cap: 1, dure: new Set(), nuits: new Map(), duJour: new Set(), capacites: new Set() }
  // Porter plus d'un objet encombrant ne compte que si les fiches font porter quelque chose.
  const portage = () => { if (h.portage.avec) r.capacites.add(h.portage.avec.capacite) }
  // `decor` : la condition ne fait que choisir un dessin. Ce qui s'est passé « aujourd'hui » n'y change rien à la suite.
  const visit = (c: Condition | undefined, decor = false) => {
    if (!c) return
    if ('tous' in c) c.tous.forEach((x) => visit(x, decor))
    else if ('un' in c) c.un.forEach((x) => visit(x, decor))
    else if ('non' in c) visit(c.non, decor)
    else if ('evenement' in c) {
      r.cap = Math.max(r.cap, c.min ?? 0, c.max ?? 0, c.egal ?? 0)
      if (c.aujourdhui && !decor) r.duJour.add(c.evenement)
    }
    else if ('capacite' in c) r.capacites.add(c.capacite)
    else if ('mainsLibres' in c) portage()
    else if ('aDure' in c) r.dure.add(c.aDure)
    else if ('fait' in c && c.depuisNuits !== undefined) r.nuits.set(c.fait, Math.max(r.nuits.get(c.fait) ?? 0, c.depuisNuits))
  }
  const visitEffets = (effets: Effet[] | undefined) => {
    for (const e of effets ?? []) {
      if ('si' in e) { visit(e.si); visitEffets(e.alors); visitEffets(e.sinon) }
      else if ('prendre' in e) portage()
    }
  }
  const visitPas = (p: Pas) => {
    if (p.t === 'temps' || p.t === 'dit') visit(p.si, true)
    if (p.t === 'effets') visitEffets(p.effets)
    if (p.t === 'geste') visit(p.si, true)
    if (p.t === 'geste') p.issues.forEach((o) => { visit(o.si); visitEffets(o.effets) })
    if (p.t === 'choix') p.options.forEach((o) => { visit(o.si); visitEffets(o.effets) })
  }
  for (const m of h.moments) { visit(m.si); m.pas.forEach(visitPas) }
  for (const v of h.vues) v.regles.forEach((x) => visit(x.si))
  for (const l of h.lieux) l.sorties.forEach((x) => visit(x.si))
  for (const e of h.elements) e.etats.forEach((x) => visit(x.si, true))
  r.cap += 1
  return r
}

/** Nom complet de chaque événement d'une ligne du journal (calculé une fois : une ligne écrite ne change plus). */
const eventNames = new WeakMap<Entree, string[]>()
function namesOf(j: Entree): string[] {
  let noms = eventNames.get(j)
  if (!noms) {
    noms = j.evenements.map((ev) => ev.id + (ev.avec ? JSON.stringify(Object.entries(ev.avec).sort()) : ''))
    eventNames.set(j, noms)
  }
  return noms
}

/**
 * Ce qui distingue deux états pour la suite du jeu (l'ordre du journal ne compte pas).
 * Sans résumé, tout compte. Avec un résumé : le nombre de parties d'un moment ne
 * compte pas (les conditions disent seulement « déjà joué »), les comptes
 * d'événements sont plafonnés, les événements du jour ne sont comptés à part que
 * si les fiches le demandent, et seules comptent les dates des faits dont les
 * fiches regardent la durée.
 */
export function stateKey(e: Etat, r?: Resume): string {
  const cap = r?.cap ?? Infinity
  const events: Record<string, number> = {}
  const today: Record<string, number> = {}
  const history: string[] = []
  for (const j of e.journal) {
    const noms = namesOf(j)
    for (let i = 0; i < noms.length; i++) {
      const k = noms[i]
      const n = events[k] ?? 0
      if (n < cap) events[k] = n + 1
      if (j.jour === e.jour && (!r || r.duJour.has(j.evenements[i].id))) today[k] = Math.min(cap, (today[k] ?? 0) + 1)
    }
    if (r && !r.dure.size) continue
    for (const c of j.change) {
      if (!('fait' in c) || (r && !r.dure.has(c.fait))) continue
      // Pour « a duré », seule compte la dernière valeur de chaque jour.
      const mark = `${c.fait}@${j.jour}:`
      const last = history.findLastIndex((x) => x.startsWith(mark))
      if (last >= 0) history.splice(last, 1)
      history.push(mark + String(c.a))
    }
  }
  const sorted = (o: Record<string, unknown>) => Object.keys(o).sort().map((k) => [k, o[k]])
  const depuis = r ? Object.fromEntries([...r.nuits].map(([f, n]) => [f, f in e.depuis ? Math.min(n, e.jour - e.depuis[f]) : 'jamais'])) : e.depuis
  const joues = r ? Object.keys(e.joues).filter((k) => e.joues[k] > 0).sort() : sorted(e.joues)
  return JSON.stringify([
    e.jour, e.moment, e.lieu, e.avec,
    sorted(e.faits), sorted(depuis), [...e.sait].sort(), [...e.sacoche].sort(), [...e.mains].sort(),
    joues, sorted(events), sorted(today), history,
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
  /** Partie d'où l'on part (par défaut : une partie neuve). */
  depuis?: Etat
}

export function explore(h: Histoire, ctx: Contexte, o: Options): Exploration {
  const first = start(h, o.depuis ?? newGame(h, o.compagnon ?? ctx.compagnon, o.graine ?? 1), ctx)
  const resume = summaryOf(h)
  const depart = stateKey(first, resume)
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
      const nk = stateKey(n, resume)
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

/**
 * Compagnons que rien ne distingue dans cette histoire : ils donnent exactement
 * les mêmes capacités, parmi celles dont dépend ce qui est possible. Un parcours
 * complet fait avec l'un vaut pour tous ceux de son groupe.
 */
export function companionClasses(h: Histoire, compagnons: string[]): string[][] {
  const utiles = summaryOf(h).capacites
  const groupes = new Map<string, string[]>()
  for (const c of compagnons) {
    const signature = h.capacites.filter((x) => utiles.has(x.id) && x.donnePar.some((s) => 'compagnon' in s && s.compagnon === c)).map((x) => x.id).sort().join(' ')
    groupes.set(signature, [...(groupes.get(signature) ?? []), c])
  }
  return [...groupes.values()]
}

/** Les plus courts chemins depuis le départ d'un parcours : `vers(but)` rend les actions qui mènent à l'état le plus proche qui satisfait `but`. */
export function routes(x: Exploration): { vers: (but: (e: Etat) => boolean) => Action[] | null } {
  const venu = new Map<string, { de: string; action: Action } | null>([[x.depart, null]])
  const file = [x.depart]
  for (let i = 0; i < file.length; i++) {
    for (const s of x.suites.get(file[i]) ?? []) {
      if (venu.has(s.vers)) continue
      venu.set(s.vers, { de: file[i], action: s.action })
      file.push(s.vers)
    }
  }
  return {
    vers: (but) => {
      // `file` est dans l'ordre des distances : le premier état trouvé est le plus proche.
      const k = file.find((id) => but(x.etats.get(id) as Etat))
      if (k === undefined) return null
      const out: Action[] = []
      for (let c = venu.get(k); c; c = venu.get(c.de)) out.unshift(c.action)
      return out
    },
  }
}

export interface Recherche {
  /** Partie d'où l'on part (aucun moment en cours). */
  depuis: Etat
  but: (e: Etat) => boolean
  /** On ne cherche pas au-delà de ce jour. */
  jourMax: number
  limite?: number
}

/**
 * Cherche un chemin vers `but` depuis une partie donnée, sans tout parcourir :
 * à chaque situation, on joue d'abord les moments possibles, puis on se déplace,
 * puis on attend. Rend les actions du chemin, ou `null` si le but n'a pas été
 * trouvé dans la limite. Les mauvaises réponses, qui ne changent rien, sont
 * laissées de côté.
 */
export function search(h: Histoire, ctx: Contexte, o: Recherche): Action[] | null {
  const resume = summaryOf(h)
  const vus = new Set<string>([stateKey(o.depuis, resume)])
  const limite = o.limite ?? 50_000
  const pile: { etat: Etat; chemin: Action[] }[] = [{ etat: o.depuis, chemin: [] }]
  while (pile.length) {
    const { etat, chemin } = pile.pop() as { etat: Etat; chemin: Action[] }
    if (o.but(etat)) return chemin
    // La dernière action empilée est essayée la première : les moments d'abord.
    for (const a of listActions(h, etat, ctx).reverse()) {
      const n = play(h, etat, ctx, a)
      if (n.jour > o.jourMax) continue
      const k = stateKey(n, resume)
      if (vus.has(k) || vus.size >= limite) continue
      vus.add(k)
      pile.push({ etat: n, chemin: [...chemin, a] })
    }
  }
  return null
}
