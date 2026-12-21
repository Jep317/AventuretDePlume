import { shuffle } from './hasard'
import type { Arrivage, Capacite, Condition, Contexte, Defi, Element, Entree, Etat, FaitDef, Histoire, Lieu, Moment, Objet, Personnage, Recompense, Repere, Valeur, VueDef } from './types'

/** Accès rapide aux fiches par identifiant (calculé une fois par histoire). */
export interface Index {
  faits: Map<string, FaitDef>
  vues: Map<string, VueDef>
  lieux: Map<string, Lieu>
  elements: Map<string, Element>
  personnages: Map<string, Personnage>
  objets: Map<string, Objet>
  capacites: Map<string, Capacite>
  recompenses: Map<string, Recompense>
  moments: Map<string, Moment>
  defis: Map<string, Defi>
  reperes: Map<string, Repere>
}

const cache = new WeakMap<Histoire, Index>()
const byId = <T extends { id: string }>(list: T[]) => new Map(list.map((x) => [x.id, x]))

export function indexOf(h: Histoire): Index {
  let ix = cache.get(h)
  if (!ix) {
    ix = {
      faits: byId(h.faits),
      vues: byId(h.vues),
      lieux: byId(h.lieux),
      elements: byId(h.elements),
      personnages: byId(h.personnages),
      objets: byId(h.objets),
      capacites: byId(h.capacites),
      recompenses: byId(h.recompenses),
      moments: byId(h.moments),
      defis: byId(h.defis),
      reperes: byId(h.temps.reperes),
    }
    cache.set(h, ix)
  }
  return ix
}

/** Une partie neuve : le monde au départ, les mélanges tirés une fois pour toutes. */
export function newGame(h: Histoire, compagnon: string, graine: number): Etat {
  return {
    compagnon,
    graine,
    jour: h.depart.jour,
    moment: h.depart.moment,
    lieu: h.depart.lieu,
    faits: Object.fromEntries(h.faits.map((f) => [f.id, f.depart])),
    depuis: {},
    sait: [],
    sacoche: [],
    mains: [],
    avec: null,
    joues: {},
    journal: [],
    textes: {},
    melanges: Object.fromEntries(h.melanges.map((m) => [m.id, shuffle(m.elements, graine, m.id)])),
    enCours: null,
  }
}

/**
 * Copie d'une partie, prête à être modifiée. Les lignes du journal et les
 * mélanges sont partagés avec l'original : une fois écrits, ils ne changent
 * plus jamais (le passé est figé).
 */
export function cloneGame(e: Etat): Etat {
  const c = e.enCours
  return {
    ...e,
    faits: { ...e.faits },
    depuis: { ...e.depuis },
    sait: [...e.sait],
    sacoche: [...e.sacoche],
    mains: [...e.mains],
    joues: { ...e.joues },
    journal: [...e.journal],
    textes: { ...e.textes },
    enCours: c && { ...c, entree: { ...c.entree, evenements: [...c.entree.evenements], change: [...c.entree.change] }, ...(c.auto ? { auto: { avant: c.auto.avant, sansEffet: [...c.auto.sansEffet] } } : {}) },
  }
}

const sameSet = (a: string[], b: string[]) => a.length === b.length && [...a].sort().join('\n') === [...b].sort().join('\n')

/**
 * Remet une partie rechargée d'aplomb avec les fiches d'aujourd'hui. Les fiches
 * grandissent pendant l'année : une partie enregistrée avant ne doit jamais
 * laisser l'enfant coincé. Rien n'est retiré du journal ni des faits (le passé
 * reste figé) ; seul ce qui n'existe plus est remplacé par une valeur sûre.
 * Rend aussi la liste de ce qui a été corrigé (vide si la partie était saine).
 */
export function repairGame(h: Histoire, etat: Etat): { etat: Etat; corrections: string[] } {
  const ix = indexOf(h)
  const e = structuredClone(etat)
  const corrections: string[] = []
  // Un moment commencé qui s'arrête là : ce qu'il avait déjà écrit entre au journal (le passé est gardé).
  const stopMoment = () => {
    if (!e.enCours) return
    const { entree } = e.enCours
    if (entree.evenements.length || entree.change.length) e.journal.push({ ...entree, n: e.journal.length + 1 })
    e.enCours = null
  }
  if (!ix.lieux.has(e.lieu)) {
    corrections.push(`lieu inconnu : ${e.lieu}`)
    e.lieu = h.depart.lieu
    stopMoment()
  }
  if (!h.temps.moments.includes(e.moment)) {
    corrections.push(`moment de la journée inconnu : ${e.moment}`)
    e.moment = h.temps.moments[0]
  }
  if (e.avec !== null && !ix.personnages.has(e.avec)) {
    corrections.push(`personnage inconnu : ${e.avec}`)
    e.avec = null
  }
  for (const zone of ['sacoche', 'mains'] as const) {
    const connus = e[zone].filter((o) => ix.objets.has(o))
    if (connus.length !== e[zone].length) corrections.push(`objet inconnu retiré : ${e[zone].filter((o) => !ix.objets.has(o)).join(', ')}`)
    e[zone] = connus
  }
  // Un fait ajouté depuis prend sa valeur de départ ; un mélange ajouté ou changé est tiré d'après la graine de la partie.
  for (const f of h.faits) if (!(f.id in e.faits)) e.faits[f.id] = f.depart
  for (const m of h.melanges) {
    if (e.melanges[m.id] && sameSet(e.melanges[m.id], m.elements)) continue
    if (e.melanges[m.id]) corrections.push(`mélange retiré : ${m.id}`)
    e.melanges[m.id] = shuffle(m.elements, e.graine, m.id)
  }
  // Un moment commencé qui n'existe plus, ou qui a raccourci.
  if (e.enCours && (ix.moments.get(e.enCours.moment)?.pas.length ?? 0) <= e.enCours.pas) {
    corrections.push(`action commencée inconnue : ${e.enCours.moment}`)
    stopMoment()
  }
  return { etat: e, corrections }
}

/** Valeur d'un fait (celle de départ si la partie date d'avant son ajout). */
export function factValue(h: Histoire, etat: Etat, id: string): Valeur {
  if (id in etat.faits) return etat.faits[id]
  const def = indexOf(h).faits.get(id)
  if (!def) throw new Error(`Fait inconnu : ${id}`)
  return def.depart
}

/** Valeur d'une vue : recalculée à chaque fois, jamais enregistrée. */
export function viewValue(h: Histoire, etat: Etat, ctx: Contexte, id: string, pile: string[] = []): Valeur {
  const def = indexOf(h).vues.get(id)
  if (!def) throw new Error(`Vue inconnue : ${id}`)
  if (pile.includes(id)) throw new Error(`Vues en boucle : ${[...pile, id].join(' → ')}`)
  const next = [...pile, id]
  for (const r of def.regles) if (evalCondition(h, etat, ctx, r.si, next)) return r.vaut
  return def.defaut
}

/** Capacités du moment : l'héroïne, son compagnon, sa tenue, ses outils, qui l'accompagne. */
export function hasCapacity(h: Histoire, etat: Etat, ctx: Contexte, id: string): boolean {
  const def = indexOf(h).capacites.get(id)
  if (!def) throw new Error(`Capacité inconnue : ${id}`)
  return def.donnePar.some((s) => {
    if ('toujours' in s) return true
    if ('compagnon' in s) return s.compagnon === ctx.compagnon
    if ('porte' in s) return ctx.portes.includes(s.porte)
    if ('outil' in s) return ctx.outils.includes(s.outil) || etat.sacoche.includes(s.outil)
    return etat.avec === s.avec
  })
}

export function carryLimit(h: Histoire, etat: Etat, ctx: Contexte): number {
  const plus = h.portage.avec
  return plus && hasCapacity(h, etat, ctx, plus.capacite) ? plus.max : h.portage.max
}

/** Nombre d'événements de ce nom dans le journal. */
export function countEvents(etat: Etat, id: string, avec?: Record<string, string>, aujourdhui?: boolean): number {
  let n = 0
  for (const e of etat.journal) {
    if (aujourdhui && e.jour !== etat.jour) continue
    for (const ev of e.evenements) {
      if (ev.id !== id) continue
      if (avec && !Object.entries(avec).every(([k, v]) => ev.avec?.[k] === v)) continue
      n++
    }
  }
  return n
}

/** Le fait a-t-il gardé `vaut` pendant au moins `nuits` nuits, maintenant ou dans le passé ? */
export function hasLasted(h: Histoire, etat: Etat, id: string, vaut: Valeur, nuits: number): boolean {
  const def = indexOf(h).faits.get(id)
  if (!def) throw new Error(`Fait inconnu : ${id}`)
  let valeur = def.depart
  let debut = h.depart.jour
  for (const e of etat.journal) {
    for (const c of e.change) {
      if (!('fait' in c) || c.fait !== id) continue
      if (valeur === vaut && e.jour - debut >= nuits) return true
      valeur = c.a
      debut = e.jour
    }
  }
  return valeur === vaut && etat.jour - debut >= nuits
}

const matches = (v: Valeur, c: { vaut?: Valeur; parmi?: Valeur[] }) =>
  c.parmi ? c.parmi.includes(v) : v === (c.vaut === undefined ? true : c.vaut)

export function evalCondition(h: Histoire, etat: Etat, ctx: Contexte, c: Condition, pile: string[] = []): boolean {
  if ('tous' in c) return c.tous.every((x) => evalCondition(h, etat, ctx, x, pile))
  if ('un' in c) return c.un.some((x) => evalCondition(h, etat, ctx, x, pile))
  if ('non' in c) return !evalCondition(h, etat, ctx, c.non, pile)
  if ('fait' in c) {
    const v = factValue(h, etat, c.fait)
    if (c.min !== undefined || c.max !== undefined) {
      if (typeof v !== 'number') return false
      if (c.min !== undefined && v < c.min) return false
      if (c.max !== undefined && v > c.max) return false
      if ((c.vaut !== undefined || c.parmi) && !matches(v, c)) return false
    } else if (!matches(v, c)) return false
    if (c.depuisNuits !== undefined) return etat.jour - (etat.depuis[c.fait] ?? h.depart.jour) >= c.depuisNuits
    return true
  }
  if ('aDure' in c) return hasLasted(h, etat, c.aDure, c.vaut, c.nuits)
  if ('egaux' in c) return factValue(h, etat, c.egaux[0]) === factValue(h, etat, c.egaux[1])
  if ('vue' in c) return matches(viewValue(h, etat, ctx, c.vue, pile), c)
  if ('evenement' in c) {
    const n = countEvents(etat, c.evenement, c.avec, c.aujourdhui)
    if (c.egal !== undefined) return n === c.egal
    if (c.max !== undefined && n > c.max) return false
    return n >= (c.min ?? (c.max !== undefined ? 0 : 1))
  }
  if ('joue' in c) return (etat.joues[c.joue] ?? 0) > 0
  if ('sait' in c) return etat.sait.includes(c.sait)
  if ('possede' in c) return etat.sacoche.includes(c.possede)
  if ('porte' in c) return etat.mains.includes(c.porte)
  if ('mainsLibres' in c) return etat.mains.length < carryLimit(h, etat, ctx)
  if ('capacite' in c) return hasCapacity(h, etat, ctx, c.capacite)
  if ('avec' in c) return etat.avec === c.avec
  if ('present' in c) return indexOf(h).personnages.get(c.present)?.ou?.[etat.moment] === etat.lieu
  if ('lieu' in c) return etat.lieu === c.lieu
  if ('moment' in c) return c.moment.includes(etat.moment)
  if ('repere' in c) return indexOf(h).reperes.get(c.repere)?.moment === etat.moment
  if ('jour' in c) return c.jour.includes(dayName(h, etat.jour))
  if ('arrivage' in c) return pendingArrivals(h, etat, ctx).length > 0
  return etat.jour >= c.jourMin
}

// ─── Les arrivages ──────────────────────────────────────────────────
/** Nom de l'événement écrit à chaque arrivée ; il porte le nom de l'arrivage dans `quoi`. */
export const ARRIVAGE = 'arrivage'

/**
 * Les arrivages qui peuvent arriver maintenant, dans l'ordre : ceux qui
 * attendent l'enfant (tous, si on ne sait pas), moins ceux déjà arrivés dans
 * cette partie, moins ceux dont la condition n'est pas remplie. Ceux qui ont
 * une condition passent les premiers.
 * `ecrit` : la ligne de journal en cours d'écriture (ce qui vient d'arriver compte aussi).
 */
export function pendingArrivals(h: Histoire, etat: Etat, ctx: Contexte, ecrit?: Entree): Arrivage[] {
  const tous = h.arrivages ?? []
  if (!tous.length) return []
  const deja = new Set<string>()
  const noter = (e: Entree | undefined) => {
    for (const ev of e?.evenements ?? []) if (ev.id === ARRIVAGE && ev.avec?.quoi) deja.add(ev.avec.quoi)
  }
  etat.journal.forEach(noter)
  noter(etat.enCours?.entree)
  noter(ecrit)
  const parId = new Map(tous.map((a) => [a.id, a]))
  const ordre = ctx.arrivages ? [...new Set(ctx.arrivages)].flatMap((id) => parId.get(id) ?? []) : tous
  const prets = ordre.filter((a) => !deja.has(a.id) && (!a.si || evalCondition(h, etat, ctx, a.si)))
  // Celui qui ne peut arriver que dans certains cas passe devant ceux qui peuvent attendre : sinon il manquerait son tour.
  return [...prets.filter((a) => a.si), ...prets.filter((a) => !a.si)]
}

/** État visible d'un élément du décor : le premier dont la condition est vraie. */
export function visibleState(h: Histoire, etat: Etat, ctx: Contexte, element: string): string {
  const def = indexOf(h).elements.get(element)
  if (!def) throw new Error(`Élément inconnu : ${element}`)
  for (const e of def.etats) if (!e.si || evalCondition(h, etat, ctx, e.si)) return e.id
  return def.etats[def.etats.length - 1].id
}

/** Nom du jour en cours (« lundi »). */
export const dayName = (h: Histoire, jour: number) => h.temps.jours[(jour - 1) % h.temps.jours.length]
