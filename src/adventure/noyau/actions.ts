import { carryLimit, evalCondition, factValue, indexOf } from './etat'
import { freezeText } from './textes'
import type { Action, Changement, Contexte, Effet, Entree, Etat, Histoire, Moment, Pas } from './types'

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
        const next = structuredClone(draft)
        applyEffects(h, next, ctx, o.effets, newEntry(next, m.id))
        walk(next, i + 1, [...branches, o.id])
      }
      return
    }
    out.push({ branches, inacheve: false })
  }
  walk(structuredClone(etat), 0, [])
  return out
}

/** Joue un moment en suivant les branches données. Modifie `etat`. */
function run(h: Histoire, etat: Etat, ctx: Contexte, m: Moment, branches: string[]) {
  const entree = newEntry(etat, m.id)
  let b = 0
  let fini = true
  for (const p of m.pas as Pas[]) {
    if (p.t === 'effets') applyEffects(h, etat, ctx, p.effets, entree)
    // Un texte montré garde sa version : il ne changera plus.
    if (p.t === 'defi') freezeText(h, etat, p.defi, ctx.version ?? 'P1')
    if (p.t === 'geste' && p.defi) freezeText(h, etat, p.defi, ctx.version ?? 'P1', p.objet)
    if (p.t !== 'geste' && p.t !== 'choix') continue
    const options = p.t === 'geste' ? p.issues : p.options
    const o = options.find((x) => x.id === branches[b])
    if (!o || (o.si && !evalCondition(h, etat, ctx, o.si))) throw new Error(`Branche impossible dans ${m.id} : ${branches[b]}`)
    b++
    applyEffects(h, etat, ctx, o.effets, entree)
    if ('aide' in o && o.aide) {
      fini = false
      break
    }
  }
  if (fini) etat.joues[m.id] = (etat.joues[m.id] ?? 0) + 1
  closeEntry(etat, entree)
}

/** Ce qu'un moment automatique peut changer (sans le compte de ses parties). */
const worldOf = (e: Etat) => JSON.stringify([e.jour, e.moment, e.lieu, e.avec, e.faits, e.sait, e.sacoche, e.mains, e.journal.length])

/** Joue les moments automatiques tant qu'il y en a (une arrivée, une scène qui montre une conséquence). */
function settle(h: Histoire, etat: Etat, ctx: Contexte) {
  // Un moment automatique répétable qui ne change rien tournerait sans fin : il n'est joué qu'une fois par action.
  const sansEffet = new Set<string>()
  for (let garde = 0; garde < 100; garde++) {
    const m = h.moments.find((x) => x.auto && !sansEffet.has(x.id) && rightTime(h, etat, x) && eligible(h, etat, ctx, x))
    if (!m) return
    const avant = worldOf(etat)
    run(h, etat, ctx, m, [])
    if (worldOf(etat) === avant) sansEffet.add(m.id)
  }
  throw new Error('Moments automatiques en boucle')
}

/** Ce que l'enfant peut faire maintenant. */
export function listActions(h: Histoire, etat: Etat, ctx: Contexte): Action[] {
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

/** Applique une action. Ne modifie pas `etat` : rend l'état suivant. */
export function play(h: Histoire, etat: Etat, ctx: Contexte, action: Action): Etat {
  const next = structuredClone(etat)
  if (action.type === 'jouer') {
    const m = indexOf(h).moments.get(action.moment)
    if (!m) throw new Error(`Moment inconnu : ${action.moment}`)
    if (!eligible(h, next, ctx, m) || !rightTime(h, next, m)) throw new Error(`Moment pas jouable : ${m.id}`)
    run(h, next, ctx, m, action.branches)
  } else if (action.type === 'aller') {
    const s = indexOf(h).lieux.get(next.lieu)?.sorties.find((x) => x.vers === action.vers)
    if (!s || (s.si && !evalCondition(h, next, ctx, s.si))) throw new Error(`Sortie fermée : ${next.lieu} → ${action.vers}`)
    next.lieu = action.vers
  } else if (action.type === 'dormir') {
    sleep(h, next)
  } else {
    waitUntil(h, next, action.jusqua)
  }
  settle(h, next, ctx)
  return next
}

/** Une partie neuve peut déjà avoir des moments automatiques à jouer. */
export function start(h: Histoire, etat: Etat, ctx: Contexte): Etat {
  const next = structuredClone(etat)
  settle(h, next, ctx)
  return next
}

/** Effets d'un moment appliqués de force depuis un état (pour vérifier une garantie). */
export function forceMoment(h: Histoire, etat: Etat, ctx: Contexte, id: string): Etat {
  const m = indexOf(h).moments.get(id)
  if (!m) throw new Error(`Moment inconnu : ${id}`)
  const next = structuredClone(etat)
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
