import { ARRIVAGE, carryLimit, cloneGame, evalCondition, factValue, indexOf, pendingArrivals } from './etat'
import { canDictate, freezeDictation, freezeText, freezeWhole } from './textes'
import { fingerprint } from './hasard'
import type { Action, Changement, Condition, Contexte, Effet, EnCours, Entree, Etat, Histoire, Moment, Pas } from './types'

/**
 * Le cœur du moteur : ce qui est possible dans un état, et ce qu'un geste change.
 * Tout passe par les fiches. Rien ici ne connaît l'histoire.
 */

// ─── Le temps ───────────────────────────────────────────────────────
/** Moment de la journée visé par une attente : un repère ou un moment de la journée. */
function targetMoment(h: Histoire, cible: string): string {
  const m = indexOf(h).reperes.get(cible)?.moment ?? cible
  if (!h.temps.moments.includes(m)) throw new Error(`Attente inconnue : ${cible}`)
  return m
}

/** Avance jusqu'au prochain moment visé : aujourd'hui s'il est à venir, sinon demain. Ne refuse jamais. */
function waitUntil(h: Histoire, etat: Etat, cible: string) {
  const but = h.temps.moments.indexOf(targetMoment(h, cible))
  const ici = h.temps.moments.indexOf(etat.moment)
  if (but === ici) return
  if (but < ici) etat.jour += 1
  etat.moment = h.temps.moments[but]
}

function sleep(h: Histoire, etat: Etat) {
  etat.jour += 1
  etat.moment = h.temps.moments[0]
}

// ─── Les effets ─────────────────────────────────────────────────────
function applyEffect(h: Histoire, etat: Etat, ctx: Contexte, e: Effet, entree: Entree) {
  const note = (c: Changement) => entree.change.push(c)
  if ('si' in e) {
    for (const x of evalCondition(h, etat, ctx, e.si) ? e.alors : (e.sinon ?? [])) applyEffect(h, etat, ctx, x, entree)
  } else if ('mettre' in e || 'ajouter' in e) {
    const id = 'mettre' in e ? e.mettre : e.ajouter
    const def = indexOf(h).faits.get(id)
    if (!def) throw new Error(`Fait inconnu : ${id}`)
    const avant = factValue(h, etat, id)
    const apres = 'mettre' in e ? e.a : (typeof avant === 'number' ? avant : 0) + e.de
    if (apres === avant) return
    // Un passage ouvert ne se referme pas : l'effet est ignoré plutôt que de défaire le monde.
    if (def.definitif?.includes(avant) && !def.definitif.includes(apres)) return
    etat.faits[id] = apres
    etat.depuis[id] = etat.jour
    note({ fait: id, de: avant, a: apres })
  } else if ('evenement' in e) {
    entree.evenements.push({ id: e.evenement, ...(e.avec ? { avec: e.avec } : {}), ...(e.public ? { public: true } : {}) })
  } else if ('apprendre' in e) {
    if (!etat.sait.includes(e.apprendre)) {
      etat.sait.push(e.apprendre)
      note({ sait: e.apprendre })
    }
  } else if ('donner' in e) {
    if (!etat.sacoche.includes(e.donner)) {
      etat.sacoche.push(e.donner)
      note({ donne: e.donner })
    }
  } else if ('retirer' in e) {
    if (etat.sacoche.includes(e.retirer)) {
      etat.sacoche = etat.sacoche.filter((x) => x !== e.retirer)
      note({ retire: e.retirer })
    }
  } else if ('prendre' in e) {
    if (etat.mains.length < carryLimit(h, etat, ctx)) etat.mains.push(e.prendre)
  } else if ('poser' in e) {
    const i = etat.mains.indexOf(e.poser)
    if (i >= 0) etat.mains.splice(i, 1)
  } else if ('recompense' in e) {
    note({ recompense: e.recompense })
  } else if ('aller' in e) {
    etat.lieu = e.aller
  } else if ('accompagne' in e) {
    etat.avec = e.accompagne
  } else if ('dormir' in e) {
    sleep(h, etat)
  } else if ('distribuer' in e) {
    // Les premiers qui attendent arrivent : chacun laisse sa trace au journal, et ne reviendra pas.
    for (const a of pendingArrivals(h, etat, ctx, entree).slice(0, Math.max(0, e.distribuer))) {
      entree.evenements.push({ id: ARRIVAGE, avec: { quoi: a.id } })
      for (const x of a.effets) applyEffect(h, etat, ctx, x, entree)
    }
  } else if ('figer' in e) {
    freezeWhole(h, etat, e.figer, ctx.version ?? 'P1')
  } else {
    waitUntil(h, etat, e.attendre)
  }
}

function applyEffects(h: Histoire, etat: Etat, ctx: Contexte, effets: Effet[] | undefined, entree: Entree) {
  for (const e of effets ?? []) applyEffect(h, etat, ctx, e, entree)
}

const newEntry = (etat: Etat, source: string): Entree => ({ n: etat.journal.length + 1, jour: etat.jour, moment: etat.moment, source, evenements: [], change: [] })

function closeEntry(etat: Etat, entree: Entree) {
  if (entree.evenements.length || entree.change.length) etat.journal.push(entree)
}

// ─── Les moments ────────────────────────────────────────────────────
const here = (m: Moment, lieu: string) => m.lieu === undefined || (Array.isArray(m.lieu) ? m.lieu.includes(lieu) : m.lieu === lieu)

function rightTime(h: Histoire, etat: Etat, m: Moment): boolean {
  if (!m.quand) return true
  if ('repere' in m.quand) return indexOf(h).reperes.get(m.quand.repere)?.moment === etat.moment
  return m.quand.moment.includes(etat.moment)
}

/** Le moment est-il jouable, à l'heure près ? */
function eligible(h: Histoire, etat: Etat, ctx: Contexte, m: Moment): boolean {
  if (m.fois === 'une' && (etat.joues[m.id] ?? 0) > 0) return false
  if (!here(m, etat.lieu)) return false
  if (!canDictate(h, etat, ctx, m)) return false
  return !m.si || evalCondition(h, etat, ctx, m.si)
}

interface Path {
  branches: string[]
  /** La dernière issue demande l'aide suivante : le moment n'est pas fini. */
  inacheve: boolean
}

/** Tous les chemins possibles dans un moment, selon les choix et les issues des gestes. */
function paths(h: Histoire, etat: Etat, ctx: Contexte, m: Moment): Path[] {
  const out: Path[] = []
  const walk = (draft: Etat, from: number, branches: string[]) => {
    const scratch = newEntry(draft, m.id)
    for (let i = from; i < m.pas.length; i++) {
      const p = m.pas[i]
      if (p.t === 'effets') applyEffects(h, draft, ctx, p.effets, scratch)
      if (p.t !== 'geste' && p.t !== 'choix') continue
      const options = p.t === 'geste' ? p.issues : p.options
      for (const o of options) {
        if (o.si && !evalCondition(h, draft, ctx, o.si)) continue
        if ('aide' in o && o.aide) {
          out.push({ branches: [...branches, o.id], inacheve: true })
          continue
        }
        const next = cloneGame(draft)
        applyEffects(h, next, ctx, o.effets, newEntry(next, m.id))
        walk(next, i + 1, [...branches, o.id])
      }
      return
    }
    out.push({ branches, inacheve: false })
  }
  walk(cloneGame(etat), 0, [])
  return out
}

// ─── Un moment, pas à pas ───────────────────────────────────────────
/** Ce qu'un moment peut changer dans le monde (sans le compte de ses parties). */
const worldOf = (e: Etat) => fingerprint(JSON.stringify([e.jour, e.moment, e.lieu, e.avec, e.faits, e.sait, e.sacoche, e.mains, e.journal.length]))

const cursor = (etat: Etat): EnCours => {
  if (!etat.enCours) throw new Error('Aucun moment en cours')
  return etat.enCours
}

const momentOf = (h: Histoire, id: string): Moment => {
  const m = indexOf(h).moments.get(id)
  if (!m) throw new Error(`Moment inconnu : ${id}`)
  return m
}

/** Un pas que l'écran montre (les effets se font sans rien montrer ; une réplique peut dépendre d'une condition). */
function shown(h: Histoire, etat: Etat, ctx: Contexte, p: Pas): boolean {
  if (p.t === 'effets') return false
  if ((p.t === 'temps' || p.t === 'dit' || p.t === 'defi' || p.t === 'geste') && p.si) return evalCondition(h, etat, ctx, p.si)
  return true
}

/** Effets d'un moment en cours : ils vont dans sa ligne de journal, et le moment est alors engagé. */
function applyInMoment(h: Histoire, etat: Etat, ctx: Contexte, effets: Effet[] | undefined) {
  const c = cursor(etat)
  if (!effets?.length) return
  c.engage = true
  applyEffects(h, etat, ctx, effets, c.entree)
}

/** Commence un moment : le curseur est posé avant son premier pas. */
function openMoment(etat: Etat, m: Moment, auto?: EnCours['auto']) {
  etat.enCours = { moment: m.id, pas: 0, aides: 0, entree: newEntry(etat, m.id), engage: false, ...(auto ? { auto } : {}) }
}

/**
 * Avance jusqu'au prochain pas à montrer, en appliquant les effets rencontrés.
 * Au bout du moment : il est compté comme joué, sa ligne entre au journal.
 * Rend `false` quand le moment est fini.
 */
function advance(h: Histoire, etat: Etat, ctx: Contexte, m: Moment): boolean {
  const c = cursor(etat)
  for (; c.pas < m.pas.length; c.pas++) {
    const p = m.pas[c.pas]
    if (p.t === 'effets') applyInMoment(h, etat, ctx, p.effets)
    if (!shown(h, etat, ctx, p)) continue
    // Un texte montré garde sa version : il ne changera plus.
    if (p.t === 'defi') {
      freezeText(h, etat, p.defi, ctx.version ?? 'P1')
      freezeDictation(h, etat, ctx, p.defi)
    }
    if (p.t === 'geste' && p.defi) freezeText(h, etat, p.defi, ctx.version ?? 'P1', p.objet)
    return true
  }
  etat.joues[m.id] = (etat.joues[m.id] ?? 0) + 1
  closeEntry(etat, c.entree)
  etat.enCours = null
  return false
}

/** `refus` : le geste ne pouvait rien faire avancer ici, le moment s'est arrêté sans rien changer. */
type Suite = 'suite' | 'aide' | 'fini' | 'refus'

/** Répond au pas en cours (l'issue d'un geste, l'option d'un choix, ou rien pour un pas seulement montré), puis avance. */
function answer(h: Histoire, etat: Etat, ctx: Contexte, m: Moment, reponse?: string): Suite {
  const c = cursor(etat)
  const p = m.pas[c.pas]
  if (p.t === 'geste' || p.t === 'choix') {
    const options: { id: string; si?: Condition; effets?: Effet[]; aide?: boolean }[] = p.t === 'geste' ? p.issues : p.options
    const o = options.find((x) => x.id === reponse)
    if (!o || (o.si && !evalCondition(h, etat, ctx, o.si))) throw new Error(`Branche impossible dans ${m.id} : ${reponse}`)
    applyInMoment(h, etat, ctx, o.effets)
    if (o.aide) {
      // Aucune issue possible ici ne fait avancer (ce n'est pas le bon endroit, pas la bonne personne,
      // pas le bon moment) : c'est un refus. Le moment s'arrête là, rien n'a changé, il reste à jouer.
      if (!c.engage && !m.auto && !options.some((x) => !x.aide && (!x.si || evalCondition(h, etat, ctx, x.si)))) {
        drop(etat)
        return 'refus'
      }
      // L'aide suivante : l'enfant reste au même geste, rien n'est perdu.
      c.aides += 1
      return 'aide'
    }
    c.aides = 0
  }
  c.pas += 1
  return advance(h, etat, ctx, m) ? 'suite' : 'fini'
}

/** Arrête un moment sans le finir : il n'est pas compté comme joué. */
function drop(etat: Etat) {
  closeEntry(etat, cursor(etat).entree)
  etat.enCours = null
}

/** Joue un moment d'un seul trait en suivant les branches données. Modifie `etat`. */
function run(h: Histoire, etat: Etat, ctx: Contexte, m: Moment, branches: string[]) {
  openMoment(etat, m)
  let b = 0
  let suite: Suite = advance(h, etat, ctx, m) ? 'suite' : 'fini'
  while (suite === 'suite') {
    const p = m.pas[cursor(etat).pas]
    suite = answer(h, etat, ctx, m, p.t === 'geste' || p.t === 'choix' ? branches[b++] : undefined)
  }
  // D'un seul trait, une aide demandée arrête le moment : il reste à jouer.
  if (suite === 'aide') drop(etat)
}

/**
 * Lance les moments automatiques tant qu'il y en a (une arrivée, une scène qui
 * montre une conséquence). `dUnTrait` : ils sont joués jusqu'au bout sans rien
 * montrer ; sinon le premier qui a quelque chose à montrer reste en cours, et
 * la suite viendra quand l'écran l'aura déroulé.
 */
function settle(h: Histoire, etat: Etat, ctx: Contexte, dUnTrait: boolean, deja: string[] = []) {
  // Un moment automatique répétable qui ne change rien tournerait sans fin : il n'est joué qu'une fois par action.
  const sansEffet = new Set(deja)
  for (let garde = 0; garde < 100; garde++) {
    const m = h.moments.find((x) => x.auto && !sansEffet.has(x.id) && rightTime(h, etat, x) && eligible(h, etat, ctx, x))
    if (!m) return
    const avant = worldOf(etat)
    openMoment(etat, m, { avant, sansEffet: [...sansEffet] })
    let suite: Suite = advance(h, etat, ctx, m) ? 'suite' : 'fini'
    while (dUnTrait && suite === 'suite') suite = answer(h, etat, ctx, m)
    if (suite !== 'fini') return
    if (worldOf(etat) === avant) sansEffet.add(m.id)
  }
  throw new Error('Moments automatiques en boucle')
}

/** Après la fin d'un moment déroulé pas à pas : les moments automatiques suivants. */
function afterMoment(h: Histoire, etat: Etat, ctx: Contexte, fini: EnCours) {
  const deja = [...(fini.auto?.sansEffet ?? [])]
  if (fini.auto && worldOf(etat) === fini.auto.avant) deja.push(fini.moment)
  settle(h, etat, ctx, false, deja)
}

/** Ce que l'enfant peut faire maintenant. */
export function listActions(h: Histoire, etat: Etat, ctx: Contexte): Action[] {
  // Un moment est en cours : l'enfant le déroule, ou le quitte (voir `waiting` et `leave`).
  if (etat.enCours) return []
  const out: Action[] = []
  const waits = new Set<string>()
  for (const m of h.moments) {
    if (m.auto || !eligible(h, etat, ctx, m)) continue
    if (!rightTime(h, etat, m)) {
      // Pas encore l'heure : le jeu propose d'attendre jusque-là, il ne refuse pas.
      if (m.quand) for (const cible of 'repere' in m.quand ? [m.quand.repere] : m.quand.moment) waits.add(cible)
      continue
    }
    for (const p of paths(h, etat, ctx, m)) out.push({ type: 'jouer', moment: m.id, branches: p.branches })
  }
  const lieu = indexOf(h).lieux.get(etat.lieu)
  for (const s of lieu?.sorties ?? []) if (!s.si || evalCondition(h, etat, ctx, s.si)) out.push({ type: 'aller', vers: s.vers })
  for (const cible of waits) out.push({ type: 'attendre', jusqua: cible })
  // Attendre le prochain moment de la journée, ou dormir : toujours possible.
  const i = h.temps.moments.indexOf(etat.moment)
  if (i < h.temps.moments.length - 1 && !waits.has(h.temps.moments[i + 1])) out.push({ type: 'attendre', jusqua: h.temps.moments[i + 1] })
  out.push({ type: 'dormir' })
  return out
}

/** Libellé du bouton d'attente : il nomme le moment visé. */
export function waitLabel(h: Histoire, a: Action): string {
  if (a.type === 'dormir') return h.temps.boutonDormir
  if (a.type !== 'attendre') return ''
  return indexOf(h).reperes.get(a.jusqua)?.bouton ?? h.temps.boutons[a.jusqua] ?? ''
}

/** Fait une action libre. Modifie `etat`. `dUnTrait` : le moment choisi est joué jusqu'au bout avec ses branches. */
function act(h: Histoire, etat: Etat, ctx: Contexte, action: Action, dUnTrait: boolean): boolean {
  if (etat.enCours) throw new Error(`Un moment est en cours : ${etat.enCours.moment}`)
  if (action.type === 'jouer') {
    const m = momentOf(h, action.moment)
    if (m.auto || !eligible(h, etat, ctx, m) || !rightTime(h, etat, m)) throw new Error(`Moment pas jouable : ${m.id}`)
    if (dUnTrait) run(h, etat, ctx, m, action.branches)
    else {
      openMoment(etat, m)
      if (advance(h, etat, ctx, m)) return false
    }
  } else if (action.type === 'aller') {
    const s = indexOf(h).lieux.get(etat.lieu)?.sorties.find((x) => x.vers === action.vers)
    if (!s || (s.si && !evalCondition(h, etat, ctx, s.si))) throw new Error(`Sortie fermée : ${etat.lieu} → ${action.vers}`)
    etat.lieu = action.vers
  } else if (action.type === 'dormir') {
    sleep(h, etat)
  } else {
    waitUntil(h, etat, action.jusqua)
  }
  return true
}

// ─── D'un seul trait (robot-joueur, vérification, tests) ────────────
/** Applique une action jusqu'au bout. Ne modifie pas `etat` : rend l'état suivant. */
export function play(h: Histoire, etat: Etat, ctx: Contexte, action: Action): Etat {
  const next = cloneGame(etat)
  act(h, next, ctx, action, true)
  settle(h, next, ctx, true)
  return next
}

/** Une partie neuve peut déjà avoir des moments automatiques à jouer. */
export function start(h: Histoire, etat: Etat, ctx: Contexte): Etat {
  const next = cloneGame(etat)
  settle(h, next, ctx, true)
  return next
}

// ─── Pas à pas (le jeu à l'écran) ───────────────────────────────────
/** Ce que l'écran doit montrer maintenant, quand un moment est en cours. */
export interface Attente {
  moment: Moment
  /** Rang du pas en cours dans le moment. */
  rang: number
  pas: Pas
  /** Pour un geste ou un choix : les issues possibles maintenant. Sinon : vide, il suffit de continuer. */
  reponses: string[]
  /** Aides déjà données pour ce geste. */
  aides: number
  /** L'enfant peut encore quitter le moment sans rien perdre. */
  quittable: boolean
}

export function waiting(h: Histoire, etat: Etat, ctx: Contexte): Attente | null {
  const c = etat.enCours
  if (!c) return null
  const m = momentOf(h, c.moment)
  const p = m.pas[c.pas]
  const options: { id: string; si?: Condition }[] = p.t === 'geste' ? p.issues : p.t === 'choix' ? p.options : []
  return {
    moment: m,
    rang: c.pas,
    pas: p,
    reponses: options.filter((o) => !o.si || evalCondition(h, etat, ctx, o.si)).map((o) => o.id),
    aides: c.aides,
    quittable: !m.auto && !c.engage,
  }
}

/**
 * Ouvre une partie à l'écran (neuve ou rechargée) : s'il n'y a rien en cours,
 * les moments automatiques se lancent ; le premier qui a quelque chose à
 * montrer attend l'enfant.
 */
export function open(h: Histoire, etat: Etat, ctx: Contexte): Etat {
  const next = cloneGame(etat)
  if (!next.enCours) settle(h, next, ctx, false)
  return next
}

/**
 * Commence une action libre. Un moment choisi s'arrête à son premier pas à
 * montrer (les branches de l'action ne servent pas : l'enfant répondra pas à pas).
 */
export function begin(h: Histoire, etat: Etat, ctx: Contexte, action: Action): Etat {
  const next = cloneGame(etat)
  if (act(h, next, ctx, action, false)) settle(h, next, ctx, false)
  return next
}

/** Passe au pas suivant du moment en cours, avec la réponse de l'enfant s'il y a un geste ou un choix. */
export function step(h: Histoire, etat: Etat, ctx: Contexte, reponse?: string): Etat {
  const next = cloneGame(etat)
  const c = cursor(next)
  if (answer(h, next, ctx, momentOf(h, c.moment), reponse) === 'fini') afterMoment(h, next, ctx, c)
  return next
}

/** Quitte le moment en cours sans le finir. Possible tant qu'il n'a rien changé ; il se rejouera depuis le début. */
export function leave(h: Histoire, etat: Etat, ctx: Contexte): Etat {
  if (!waiting(h, etat, ctx)?.quittable) throw new Error('Ce moment ne se quitte pas')
  const next = cloneGame(etat)
  drop(next)
  return next
}

/** Effets d'un moment appliqués de force depuis un état (pour vérifier une garantie). */
export function forceMoment(h: Histoire, etat: Etat, ctx: Contexte, id: string): Etat {
  const m = indexOf(h).moments.get(id)
  if (!m) throw new Error(`Moment inconnu : ${id}`)
  const next = cloneGame(etat)
  const entree = newEntry(next, m.id)
  for (const p of m.pas) {
    if (p.t === 'effets') applyEffects(h, next, ctx, p.effets, entree)
    if (p.t === 'geste') applyEffects(h, next, ctx, p.issues.find((o) => !o.aide)?.effets, entree)
    if (p.t === 'choix') applyEffects(h, next, ctx, p.options[0]?.effets, entree)
  }
  next.joues[m.id] = (next.joues[m.id] ?? 0) + 1
  closeEntry(next, entree)
  return next
}
