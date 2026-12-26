import type { Condition, Histoire, Lieu, Temps } from '../noyau/types'

/**
 * Briques communes aux mini-fiches d'épreuve. Ces fiches ne racontent rien :
 * elles portent chacune la vraie difficulté d'une mécanique future, pour
 * prouver que le format des fiches sait la dire.
 */
export const TEMPS: Temps = {
  moments: ['matin', 'apres-midi', 'soir'],
  boutons: { matin: 'Attendre le matin', 'apres-midi': 'Attendre l’après-midi', soir: 'Attendre le soir' },
  boutonDormir: 'Dormir jusqu’à demain matin',
  reperes: [],
  jours: ['lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi', 'dimanche'],
}

/** Une histoire vide, à compléter. */
export function base(id: string, lieux: Lieu[]): Histoire {
  return {
    id,
    depart: { lieu: lieux[0].id, jour: 1, moment: 'matin' },
    temps: structuredClone(TEMPS),
    portage: { max: 1 },
    faits: [],
    vues: [],
    lieux,
    elements: [],
    personnages: [],
    objets: [],
    connaissances: [],
    capacites: [],
    recompenses: [],
    melanges: [],
    moments: [],
    defis: [],
    garanties: [],
  }
}

/** Un lieu relié à d'autres dans les deux sens (sans condition). */
export const lieu = (id: string, ...vers: string[]): Lieu => ({ id, region: 'epreuve', tranche: 1, sorties: vers.map((v) => ({ vers: v })) })

/** Toutes les paires d'une liste. */
export function paires<T>(xs: T[]): [T, T][] {
  const out: [T, T][] = []
  for (let i = 0; i < xs.length; i++) for (let j = i + 1; j < xs.length; j++) out.push([xs[i], xs[j]])
  return out
}

/** « Au moins deux de ces faits valent `v` ». */
export const auMoinsDeux = (faits: string[], v: string): Condition => ({ un: paires(faits).map(([a, b]) => ({ tous: [{ fait: a, vaut: v }, { fait: b, vaut: v }] })) })

/** « Au moins un de ces faits vaut `v` ». */
export const auMoinsUn = (faits: string[], v: string): Condition => ({ un: faits.map((f) => ({ fait: f, vaut: v })) })
