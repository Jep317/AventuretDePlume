import type { Etat, Recompense } from './noyau/types'

/**
 * Sauvegarde de l'aventure pendant l'essai.
 *
 * Elle est TOTALEMENT ISOLÉE de la progression normale :
 * - elle a sa propre clé de stockage ; le jeu habituel ne la lit pas et n'y écrit pas ;
 * - ce fichier n'importe rien de `src/state/store.ts` (un test le vérifie) ;
 * - les gemmes et les objets gagnés pendant l'essai restent ici (`gains`) ;
 * - l'effacer ne touche à rien d'autre.
 * L'aventure ne fait que LIRE les étoiles, que l'écran lui passe en paramètre.
 *
 * Une partie par compagnon : chaque partie est un monde entièrement indépendant.
 * Seul le registre des récompenses est commun à toutes les parties.
 */
export const ADVENTURE_TRIAL_KEY = 'plume.aventure.essai'
export const ADVENTURE_SAVE_VERSION = 1

/** Le stockage du navigateur, ou un faux pour les tests. */
export interface Stockage {
  getItem(key: string): string | null
  setItem(key: string, value: string): void
  removeItem(key: string): void
}

export interface Registre {
  /** Récompenses données une seule fois, toutes parties confondues. */
  versees: string[]
  /** Récompenses rejouables : nombre de versements par jour réel (« 2026-12-19 »). */
  parJour: Record<string, { jour: string; fois: number }>
}

export interface Gains {
  gemmes: number
  coffres: number
  objets: string[]
}

export interface SauvegardeAventure {
  version: number
  /** Une partie par compagnon (clé : identifiant du compagnon). */
  parties: Record<string, Etat>
  registre: Registre
  /** Ce que l'essai a rapporté : gardé ici, jamais versé dans le jeu habituel. */
  gains: Gains
  /** Parties illisibles mises de côté telles quelles, pour ne rien détruire. */
  ecartees: unknown[]
}

export function emptyAdventure(): SauvegardeAventure {
  return { version: ADVENTURE_SAVE_VERSION, parties: {}, registre: { versees: [], parJour: {} }, gains: { gemmes: 0, coffres: 0, objets: [] }, ecartees: [] }
}

const isRecord = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v)
const strings = (v: unknown): string[] => (Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : [])
const count = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) && v > 0 ? Math.floor(v) : 0)
const isValue = (v: unknown) => typeof v === 'string' || typeof v === 'number' || typeof v === 'boolean'

/** Vérifie une partie. Rend `null` si elle est illisible (elle sera mise de côté, pas effacée). */
export function sanitizeGame(raw: unknown): Etat | null {
  if (!isRecord(raw)) return null
  const r = raw
  if (typeof r.compagnon !== 'string' || typeof r.lieu !== 'string' || typeof r.moment !== 'string') return null
  if (typeof r.jour !== 'number' || !Number.isInteger(r.jour) || r.jour < 1) return null
  if (!isRecord(r.faits) || !Object.values(r.faits).every(isValue)) return null
  if (!Array.isArray(r.journal)) return null
  type Ligne = Etat['journal'][number]
  const isEntry = (e: unknown): e is Ligne =>
    isRecord(e) && typeof e.jour === 'number' && typeof e.moment === 'string' && typeof e.source === 'string' &&
    Array.isArray(e.evenements) && Array.isArray(e.change) &&
    e.evenements.every((x) => isRecord(x) && typeof x.id === 'string') && e.change.every(isRecord)
  const journal: Etat['journal'] = []
  for (const e of r.journal) {
    if (!isEntry(e)) return null
    journal.push({ ...e, n: journal.length + 1 })
  }
  const numbers = (v: unknown) => (isRecord(v) ? Object.fromEntries(Object.entries(v).filter(([, x]) => typeof x === 'number')) : {}) as Record<string, number>
  // Un moment commencé : on reprend au même pas. Sa ligne de journal en attente est gardée ; illisible, elle repart vide.
  const c = r.enCours
  const enCours: Etat['enCours'] =
    isRecord(c) && typeof c.moment === 'string'
      ? {
          moment: c.moment,
          pas: count(c.pas),
          aides: count(c.aides),
          entree: isEntry(c.entree) ? { ...c.entree, n: journal.length + 1 } : { n: journal.length + 1, jour: r.jour, moment: r.moment, source: c.moment, evenements: [], change: [] },
          engage: c.engage === true,
          ...(isRecord(c.auto) && typeof c.auto.avant === 'string' ? { auto: { avant: c.auto.avant, sansEffet: strings(c.auto.sansEffet) } } : {}),
        }
      : null
  return {
    compagnon: r.compagnon,
    graine: typeof r.graine === 'number' ? r.graine : 1,
    jour: r.jour,
    moment: r.moment,
    lieu: r.lieu,
    faits: r.faits as Etat['faits'],
    depuis: numbers(r.depuis),
    sait: strings(r.sait),
    sacoche: strings(r.sacoche),
    mains: strings(r.mains),
    avec: typeof r.avec === 'string' ? r.avec : null,
    joues: numbers(r.joues),
    journal,
    textes: isRecord(r.textes) ? (Object.fromEntries(Object.entries(r.textes).filter(([, x]) => typeof x === 'string')) as Record<string, string>) : {},
    melanges: isRecord(r.melanges) ? Object.fromEntries(Object.entries(r.melanges).map(([k, v]) => [k, strings(v)])) : {},
    enCours,
  }
}

/** Vérifie et complète une sauvegarde d'aventure. Ne lève jamais d'erreur : au pire, elle repart vide. */
export function sanitizeAdventure(raw: unknown): SauvegardeAventure {
  const out = emptyAdventure()
  if (!isRecord(raw)) {
    if (raw !== null && raw !== undefined) out.ecartees.push(raw)
    return out
  }
  if (Array.isArray(raw.ecartees)) out.ecartees.push(...raw.ecartees)
  if (isRecord(raw.parties)) {
    for (const [id, p] of Object.entries(raw.parties)) {
      const game = sanitizeGame(p)
      if (game && game.compagnon === id) out.parties[id] = game
      else out.ecartees.push(p)
    }
  }
  if (isRecord(raw.registre)) {
    out.registre.versees = [...new Set(strings(raw.registre.versees))]
    if (isRecord(raw.registre.parJour)) {
      for (const [id, v] of Object.entries(raw.registre.parJour)) if (isRecord(v) && typeof v.jour === 'string') out.registre.parJour[id] = { jour: v.jour, fois: count(v.fois) }
    }
  }
  if (isRecord(raw.gains)) out.gains = { gemmes: count(raw.gains.gemmes), coffres: count(raw.gains.coffres), objets: [...new Set(strings(raw.gains.objets))] }
  return out
}

export function loadAdventure(storage: Stockage): SauvegardeAventure {
  try {
    const text = storage.getItem(ADVENTURE_TRIAL_KEY)
    if (!text) return emptyAdventure()
    let raw: unknown
    try {
      raw = JSON.parse(text)
    } catch {
      // Texte illisible : gardé de côté tel quel.
      return { ...emptyAdventure(), ecartees: [text] }
    }
    return sanitizeAdventure(raw)
  } catch {
    return emptyAdventure()
  }
}

/** Écrit la sauvegarde d'essai. Rend `false` si le stockage a refusé (plein, navigation privée). */
export function saveAdventure(storage: Stockage, data: SauvegardeAventure): boolean {
  try {
    storage.setItem(ADVENTURE_TRIAL_KEY, JSON.stringify({ ...data, version: ADVENTURE_SAVE_VERSION }))
    return true
  } catch {
    return false
  }
}

/** Efface l'essai, et rien d'autre. */
export function resetAdventure(storage: Stockage) {
  storage.removeItem(ADVENTURE_TRIAL_KEY)
}

/**
 * Verse les récompenses écrites par une action.
 * - `uneFois` : une seule fois, toutes parties confondues ;
 * - sinon : plafonnée par jour RÉEL (dormir dans le jeu ne rouvre pas la récompense).
 * Rend la sauvegarde mise à jour et ce qui a vraiment été versé.
 */
export function payRewards(data: SauvegardeAventure, recompenses: Recompense[], jourReel: string): { data: SauvegardeAventure; versees: Recompense[] } {
  const next = structuredClone(data)
  const versees: Recompense[] = []
  for (const r of recompenses) {
    if (r.uneFois) {
      if (next.registre.versees.includes(r.id)) continue
      next.registre.versees.push(r.id)
    } else {
      const seen = next.registre.parJour[r.id]
      const fois = seen && seen.jour === jourReel ? seen.fois : 0
      if (fois >= (r.parJourReel ?? 0)) continue
      next.registre.parJour[r.id] = { jour: jourReel, fois: fois + 1 }
    }
    next.gains.gemmes += r.gemmes ?? 0
    next.gains.coffres += r.coffres ?? 0
    for (const o of r.objets ?? []) if (!next.gains.objets.includes(o)) next.gains.objets.push(o)
    versees.push(r)
  }
  return { data: next, versees }
}

/** Récompenses écrites dans le journal depuis la ligne `depuis` (celles de la dernière action). */
export function rewardsSince(etat: Etat, depuis: number): string[] {
  const out: string[] = []
  for (const e of etat.journal.slice(depuis)) for (const c of e.change) if ('recompense' in c) out.push(c.recompense)
  return out
}
