import { listActions, waitLabel } from './actions'
import { dayName, indexOf, visibleState } from './etat'
import type { Action, Case, Contexte, Etat, Histoire, Moment } from './types'

/**
 * Ce que l'écran montre quand l'enfant a la main : le lieu, ce qui s'y trouve,
 * qui est là, ce qu'il peut toucher, où il peut aller. L'écran ne décide rien :
 * il dessine cette scène et renvoie au moteur ce que l'enfant a touché.
 */
export interface Scene {
  lieu: string
  jour: number
  nomDuJour: string
  moment: string
  /** Les éléments du lieu, chacun dans son état visible. */
  elements: { id: string; etat: string; cases: Case[] }[]
  /** Les personnages présents (d'après leur fiche), et celui qui accompagne l'héroïne. */
  personnages: string[]
  /** Les moments que l'enfant peut commencer, avec ce qu'il touche pour cela (`null` : rien de précis dans le lieu). */
  moments: { id: string; ancre: string | null }[]
  sorties: { vers: string; par?: string }[]
  /** Les boutons d'attente, chacun avec son libellé qui nomme le moment visé. */
  attentes: { action: Action; bouton: string }[]
  sacoche: string[]
  mains: string[]
}

/** Ce que l'enfant touche pour commencer un moment. */
export function anchorOf(h: Histoire, m: Moment): string | null {
  if (m.ancre) return m.ancre
  for (const p of m.pas) if (p.t === 'geste') return p.sur
  for (const p of m.pas) if (p.t === 'dit' && indexOf(h).personnages.get(p.qui)?.ou) return p.qui
  return null
}

export function sceneOf(h: Histoire, etat: Etat, ctx: Contexte): Scene {
  const ix = indexOf(h)
  const actions = listActions(h, etat, ctx)
  const moments = [...new Set(actions.flatMap((a) => (a.type === 'jouer' ? [a.moment] : [])))]
  const ici = h.personnages.filter((p) => p.ou?.[etat.moment] === etat.lieu).map((p) => p.id)
  return {
    lieu: etat.lieu,
    jour: etat.jour,
    nomDuJour: dayName(h, etat.jour),
    moment: etat.moment,
    elements: h.elements.filter((e) => e.lieu === etat.lieu).map((e) => ({ id: e.id, etat: visibleState(h, etat, ctx, e.id), cases: e.cases ?? [] })),
    personnages: etat.avec && !ici.includes(etat.avec) ? [...ici, etat.avec] : ici,
    moments: moments.map((id) => ({ id, ancre: anchorOf(h, ix.moments.get(id) as Moment) })),
    sorties: (ix.lieux.get(etat.lieu)?.sorties ?? []).filter((s) => actions.some((a) => a.type === 'aller' && a.vers === s.vers)).map((s) => ({ vers: s.vers, ...(s.par ? { par: s.par } : {}) })),
    attentes: actions.filter((a) => a.type === 'attendre' || a.type === 'dormir').map((action) => ({ action, bouton: waitLabel(h, action) })),
    sacoche: [...etat.sacoche],
    mains: [...etat.mains],
  }
}

/**
 * Ce qui manque aux fiches pour être montrées à l'écran : chaque moment que
 * l'enfant choisit doit commencer quelque part, par quelque chose à toucher
 * qui se trouve bien dans le lieu du moment.
 */
export function screenProblems(h: Histoire): { ou: string; quoi: string }[] {
  const out: { ou: string; quoi: string }[] = []
  for (const m of h.moments) {
    if (m.auto) continue
    const ou = `moment ${m.id}`
    const ancre = anchorOf(h, m)
    if (!ancre) {
      out.push({ ou, quoi: 'rien à toucher pour commencer ce moment (il lui faut une ancre)' })
      continue
    }
    const element = h.elements.find((e) => e.id === ancre)
    const personne = h.personnages.find((x) => x.id === ancre)
    if (!element && !personne) out.push({ ou, quoi: `ancre inconnue : ${ancre}` })
    for (const l of m.lieu === undefined ? [] : Array.isArray(m.lieu) ? m.lieu : [m.lieu]) {
      if (element && element.lieu !== l) out.push({ ou, quoi: `l\u2019ancre ${ancre} n\u2019est pas dans ${l}` })
      if (!element && personne?.ou && !Object.values(personne.ou).includes(l)) out.push({ ou, quoi: `l\u2019ancre ${ancre} ne vient jamais dans ${l}` })
    }
  }
  return out
}
