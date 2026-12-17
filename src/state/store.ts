import { useSyncExternalStore } from 'react'
import { DEFAULT_DICTEES } from '../data/dictees'
import { byOrder } from '../map/activities'
import { BADGES, CHEST_GEMS, GEMS_BLUE_STAR, GEMS_PER_DICTATION_PART, GEMS_PER_STAR } from '../data/rewards'
import { earnsBlueStar, plainText } from '../engine/dictation'
import { ALL_KEYS, COLOR_PRICE, ITEMS, keyOf, normalizeKey, onePerSlot, parseKey } from '../data/wardrobe'
import type { Dictee, DicteeProgress, HistoryEntry, Outcome, WordStats } from '../engine/types'
import { GAUGE_ERROR, GAUGE_GAIN, GEMS_FOR, MASTERY_DELTA, MASTERY_MAX, clamp, emptyStats } from '../engine/scoring'

/**
 * Sauvegarde persistante (localStorage). Une seule clé, un format versionné,
 * exportable / importable en JSON depuis l'espace parent.
 */
export const SAVE_KEY = 'plume.save'
export const SAVE_VERSION = 2

export interface Settings {
  volume: number // 0..1, voix et effets
  sfx: boolean // effets sonores (la voix reste active)
  voiceURI: string | null
  rate: number // vitesse de la voix
  sayContext: boolean // dire une phrase d'exemple après le mot
  layout: 'abc' | 'azerty'
  showBubbles: boolean // afficher le texte des bulles (la voix dit toujours tout)
  sayLetters: boolean // dire le nom de la lettre touchée
  micOn: boolean // lecture à voix haute : Plume écoute avec le micro
  micId: string | null // micro choisi (null : celui du système)
  readingExact: boolean // lecture : mot exact (true) ou indulgence du jeu en plus de celle du micro
  pronThreshold: number // Pronunciada : score minimal (0 à 1) pour accepter un mot ; 0,5 = seuil de sa documentation
  pronGoogle: boolean // Pronunciada, phrases : reconnaissance du navigateur en plus, pour signaler mots ajoutés / désordre au parent
  pronCompare: boolean // Pronunciada : refuser si une erreur proche (lettre muette, b/v…) obtient une meilleure note
  engine: 'web' | 'pronunciada' // moteur d'écoute des mots : reconnaissance du navigateur, ou Pronunciada (expérimental)
}

export interface SaveData {
  version: number
  dictees: Dictee[]
  progress: Record<string, DicteeProgress>
  gems: number
  pendingChests: number
  chestsOpened: number
  /** Objets gagnés, une clé « id:couleur » par couleur (version 1 : « hat », « scarf »…). */
  owned: string[]
  /** Objets portés (clés « id:couleur »), un par emplacement. */
  equipped: string[]
  badges: string[]
  totals: { solved: number; perfects: number }
  settings: Settings
  seenIntro: boolean
  /** Dictées fournies avec le jeu que le parent a supprimées (à ne pas réajouter). */
  removedDefaults: string[]
}

export function defaultSave(): SaveData {
  return {
    version: SAVE_VERSION,
    dictees: structuredClone(DEFAULT_DICTEES),
    progress: {},
    gems: 0,
    pendingChests: 0,
    chestsOpened: 0,
    owned: [],
    equipped: [],
    badges: [],
    totals: { solved: 0, perfects: 0 },
    settings: {
      volume: 0.9,
      sfx: true,
      voiceURI: null,
      rate: 0.9,
      sayContext: true,
      layout: 'abc',
      showBubbles: true,
      sayLetters: true,
      micOn: true,
      micId: null,
      readingExact: true,
      engine: 'web',
      pronThreshold: 0.5,
      pronCompare: true,
      pronGoogle: true,
    },
    seenIntro: false,
    removedDefaults: [],
  }
}

export function emptyProgress(): DicteeProgress {
  return { gauge: 0, challengeUnlocked: false, bestStars: 0, challengesDone: 0, words: {} }
}

/** Vérifie et complète des données importées ou chargées (tolérant aux versions futures/anciennes). */
const looseText = (t: string) =>
  t
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[’‘]/g, "'")
    .replace(/\s+/g, ' ')
    .trim()
const sameText = (a: string, b: string) => looseText(a) === looseText(b)

export function sanitize(raw: unknown): SaveData {
  const base = defaultSave()
  if (!raw || typeof raw !== 'object') throw new Error('Données invalides')
  const r = raw as Partial<SaveData>
  if (r.dictees !== undefined && !Array.isArray(r.dictees)) throw new Error('Liste de dictées invalide')
  const dictees: Dictee[] = (r.dictees ?? base.dictees).map((d) => {
    if (!d || typeof d.id !== 'string' || !Array.isArray(d.words)) throw new Error('Dictée invalide')
    return {
      ...d,
      number: Number(d.number) || 0,
      title: String(d.title ?? ''),
      words: d.words.map((w) => {
        if (!w || typeof w.id !== 'string' || typeof w.text !== 'string') throw new Error('Mot invalide')
        return { ...w, hints: Array.isArray(w.hints) ? w.hints.filter((h) => h && typeof h.text === 'string') : [] }
      }),
    }
  })
  // Nouvelles dictées fournies dans une mise à jour du jeu : on les ajoute à une sauvegarde existante.
  const removed = Array.isArray(r.removedDefaults) ? r.removedDefaults : []
  for (const d of DEFAULT_DICTEES) {
    if (!dictees.some((x) => x.id === d.id) && !removed.includes(d.id)) dictees.push(structuredClone(d))
  }
  // Place sur la carte des dictées fournies : toujours celle du jeu (île, type, branche).
  for (const d of dictees) {
    const def = DEFAULT_DICTEES.find((x) => x.id === d.id)
    if (def) Object.assign(d, { island: def.island, kind: def.kind, branchOf: def.branchOf })
    // Dictée complète ajoutée dans une mise à jour : le texte gagne ses crochets s'il n'a pas été modifié.
    if (def?.text && typeof d.text === 'string' && !d.text.includes('[') && def.text.includes('[') && sameText(d.text, plainText(def.text)))
      d.text = def.text
    // Indices enrichis dans une mise à jour : on les reprend si ceux de la sauvegarde n'ont pas été modifiés
    // (ils sont tous encore présents dans la nouvelle version du jeu).
    if (def)
      for (const w of d.words) {
        const dw = def.words.find((x) => x.id === w.id && x.text === w.text)
        const had = w.hints ?? []
        if (dw?.hints && dw.hints.length > had.length && had.every((h) => dw.hints!.some((n) => n.text === h.text)))
          w.hints = structuredClone(dw.hints)
      }
    for (const k of ['island', 'kind', 'branchOf'] as const) if (d[k] === undefined) delete d[k]
  }
  dictees.sort(byOrder)
  // Vestiaire : les anciennes clés (« hat ») deviennent « hat:violet » (couleur d'origine).
  const owned = [...new Set((Array.isArray(r.owned) ? r.owned : []).map(normalizeKey).filter((k): k is string => !!k))]
  const equipped = onePerSlot(
    (Array.isArray(r.equipped) ? r.equipped : []).map(normalizeKey).filter((k): k is string => !!k && owned.includes(k)),
  )
  return {
    ...base,
    ...r,
    version: SAVE_VERSION,
    dictees,
    progress: typeof r.progress === 'object' && r.progress ? r.progress : {},
    gems: Math.max(0, Number(r.gems) || 0),
    pendingChests: Math.max(0, Number(r.pendingChests) || 0),
    owned,
    equipped,
    badges: Array.isArray(r.badges) ? r.badges : [],
    removedDefaults: removed,
    totals: { ...base.totals, ...(r.totals ?? {}) },
    settings: { ...base.settings, ...(r.settings ?? {}) },
  }
}

function load(): SaveData {
  try {
    const s = localStorage.getItem(SAVE_KEY)
    if (s) return sanitize(JSON.parse(s))
  } catch (e) {
    console.warn('Sauvegarde illisible, nouvelle partie', e)
  }
  return defaultSave()
}

// ─── Store minimal ─────────────────────────────────────────────────
let state: SaveData = load()
const listeners = new Set<() => void>()

function persist() {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(state))
  } catch (e) {
    console.warn('Impossible d’enregistrer', e)
  }
}

export function getState() {
  return state
}

export function setState(fn: (s: SaveData) => SaveData) {
  state = fn(state)
  persist()
  listeners.forEach((l) => l())
}

export function useSave<T>(sel: (s: SaveData) => T): T {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l)
      return () => listeners.delete(l)
    },
    () => sel(state),
  )
}

const EMPTY_PROGRESS: DicteeProgress = Object.freeze(emptyProgress()) as DicteeProgress

/** Progression d'une dictée (objet stable si absente : indispensable pour les sélecteurs React). */
export function progressOf(s: SaveData, dicteeId: string): DicteeProgress {
  return s.progress[dicteeId] ?? EMPTY_PROGRESS
}

export function statsOf(p: DicteeProgress, wordId: string): WordStats {
  return p.words[wordId] ?? emptyStats()
}

// ─── Actions de jeu ────────────────────────────────────────────────
export interface Gains {
  gems: number
  badges: string[]
  gaugeFilled: boolean
  /** La jauge vient d'atteindre 100 (à chaque tour d'entraînement, pas seulement le premier). */
  gaugeReached?: boolean
  chest: boolean
}

function awardBadges(s: SaveData, ids: string[]): { s: SaveData; newBadges: string[] } {
  const newBadges = ids.filter((id) => !s.badges.includes(id) && BADGES.some((b) => b.id === id))
  return { s: newBadges.length ? { ...s, badges: [...s.badges, ...newBadges] } : s, newBadges }
}

function updateWord(p: DicteeProgress, wordId: string, entry: HistoryEntry): DicteeProgress {
  const w = statsOf(p, wordId)
  const success = entry.outcome !== 'failed'
  const nw: WordStats = {
    mastery: clamp(w.mastery + MASTERY_DELTA[entry.outcome], 0, MASTERY_MAX),
    attempts: w.attempts + 1,
    successes: w.successes + (success ? 1 : 0),
    perfects: w.perfects + (entry.outcome === 'perfect' ? 1 : 0),
    errors: w.errors + entry.errors,
    history: [...w.history, entry].slice(-30),
  }
  return { ...p, words: { ...p.words, [wordId]: nw } }
}

/** Une validation fausse en entraînement : petite baisse de la jauge (jamais sous 0). */
export function recordTrainingError(dicteeId: string) {
  setState((s) => {
    const p = progressOf(s, dicteeId)
    return { ...s, progress: { ...s.progress, [dicteeId]: { ...p, gauge: clamp(p.gauge + GAUGE_ERROR, 0, 100) } } }
  })
}

/** Refaire l'entraînement : la jauge repart de zéro (le défi reste ouvert). */
export function resetGauge(dicteeId: string) {
  setState((s) => {
    const p = progressOf(s, dicteeId)
    if (p.gauge === 0) return s
    return { ...s, progress: { ...s.progress, [dicteeId]: { ...p, gauge: 0 } } }
  })
}

export function recordTrainingWord(dicteeId: string, wordId: string, outcome: Outcome, errors: number, wrong?: string): Gains {
  let gains: Gains = { gems: 0, badges: [], gaugeFilled: false, chest: false }
  setState((s0) => {
    const p0 = progressOf(s0, dicteeId)
    let p = updateWord(p0, wordId, { t: Date.now(), mode: 'training', outcome, errors, wrong })
    const gauge = clamp(p.gauge + GAUGE_GAIN[outcome], 0, 100)
    const gaugeFilled = gauge >= 100 && !p.challengeUnlocked
    const gaugeReached = gauge >= 100 && p.gauge < 100
    p = { ...p, gauge, challengeUnlocked: p.challengeUnlocked || gauge >= 100 }
    const gems = GEMS_FOR[outcome]
    const totals = { solved: s0.totals.solved + 1, perfects: s0.totals.perfects + (outcome === 'perfect' ? 1 : 0) }
    let s: SaveData = {
      ...s0,
      progress: { ...s0.progress, [dicteeId]: p },
      gems: s0.gems + gems,
      totals,
      pendingChests: s0.pendingChests + (gaugeFilled ? 1 : 0),
    }
    const b: string[] = ['first-word']
    if (totals.perfects >= 5) b.push('perfect-5')
    if (errors >= 3 && outcome !== 'revealed') b.push('persevere')
    if (gaugeFilled) b.push('gauge-full')
    if (totals.solved >= 30) b.push('words-30')
    const r = awardBadges(s, b)
    s = r.s
    gains = { gems, badges: r.newBadges, gaugeFilled, gaugeReached, chest: gaugeFilled }
    return s
  })
  return gains
}

export function recordChallengeWord(dicteeId: string, wordId: string, outcome: Outcome, errors: number, wrong?: string) {
  setState((s) => {
    const p = updateWord(progressOf(s, dicteeId), wordId, { t: Date.now(), mode: 'challenge', outcome, errors, wrong })
    return { ...s, progress: { ...s.progress, [dicteeId]: p } }
  })
}

export function recordChallengeEnd(dicteeId: string, stars: number): Gains & { newBest: boolean } {
  let gains: Gains & { newBest: boolean } = { gems: 0, badges: [], gaugeFilled: false, chest: true, newBest: false }
  setState((s0) => {
    const p = progressOf(s0, dicteeId)
    const newBest = stars > p.bestStars
    const gems = stars * GEMS_PER_STAR
    let s: SaveData = {
      ...s0,
      gems: s0.gems + gems,
      pendingChests: s0.pendingChests + 1,
      progress: { ...s0.progress, [dicteeId]: { ...p, bestStars: Math.max(p.bestStars, stars), challengesDone: p.challengesDone + 1 } },
    }
    const b = ['challenge']
    if (stars === 3) b.push('three-stars')
    const r = awardBadges(s, b)
    s = r.s
    gains = { gems, badges: r.newBadges, gaugeFilled: false, chest: true, newBest }
    return s
  })
  return gains
}

/** Fin d'une dictée complète : gemmes pour chaque morceau juste, étoile bleue si tout est juste. */
export function recordDictationEnd(dicteeId: string, results: boolean[]): Gains & { blue: boolean; firstBlue: boolean } {
  let gains: Gains & { blue: boolean; firstBlue: boolean } = {
    gems: 0,
    badges: [],
    gaugeFilled: false,
    chest: false,
    blue: false,
    firstBlue: false,
  }
  setState((s0) => {
    const p = progressOf(s0, dicteeId)
    const blue = earnsBlueStar(results)
    const firstBlue = blue && !p.blueStar
    const gems = results.filter(Boolean).length * GEMS_PER_DICTATION_PART + (blue ? GEMS_BLUE_STAR : 0)
    let s: SaveData = {
      ...s0,
      gems: s0.gems + gems,
      pendingChests: s0.pendingChests + (firstBlue ? 1 : 0),
      progress: { ...s0.progress, [dicteeId]: { ...p, blueStar: p.blueStar || blue, dictationsDone: (p.dictationsDone ?? 0) + 1 } },
    }
    const r = awardBadges(s, blue ? ['blue-star'] : [])
    s = r.s
    gains = { gems, badges: r.newBadges, gaugeFilled: false, chest: firstBlue, blue, firstBlue }
    return s
  })
  return gains
}

/**
 * Fin d'une lecture à voix haute : étoiles (selon l'aide de Plume), gemmes,
 * et un coffre la première fois que la lecture est terminée.
 */
export function recordReadingEnd(id: string, stars: number): Gains & { newBest: boolean } {
  let gains: Gains & { newBest: boolean } = { gems: 0, badges: [], gaugeFilled: false, chest: false, newBest: false }
  setState((s0) => {
    const p = progressOf(s0, id)
    const first = p.challengesDone === 0
    const gems = stars * GEMS_PER_STAR
    let s: SaveData = {
      ...s0,
      gems: s0.gems + gems,
      pendingChests: s0.pendingChests + (first ? 1 : 0),
      progress: { ...s0.progress, [id]: { ...p, bestStars: Math.max(p.bestStars, stars), challengesDone: p.challengesDone + 1 } },
    }
    const r = awardBadges(s, ['reader'])
    s = r.s
    gains = { gems, badges: r.newBadges, gaugeFilled: false, chest: first, newBest: stars > p.bestStars }
    return s
  })
  return gains
}

export type ChestContent = { kind: 'item'; key: string } | { kind: 'gems'; amount: number }

/** Badges du vestiaire : tous les objets, ou toutes les couleurs d'un objet. */
function wardrobeBadges(owned: string[]): string[] {
  const b: string[] = []
  if (ITEMS.every((i) => i.colors.some((c) => owned.includes(keyOf(i.id, c))))) b.push('collector')
  if (ITEMS.some((i) => i.colors.every((c) => owned.includes(keyOf(i.id, c))))) b.push('rainbow')
  return b
}

const pick = <T>(a: T[]) => a[Math.floor(Math.random() * a.length)]

/** Ajoute un objet gagné et le met tout de suite à Plume (à la place de celui du même emplacement). */
function gain(s: SaveData, key: string): SaveData {
  return { ...s, owned: [...s.owned, key], equipped: onePerSlot([...s.equipped, key]) }
}

export function openChest(): { content: ChestContent; badges: string[] } | null {
  let result: { content: ChestContent; badges: string[] } | null = null
  setState((s0) => {
    if (s0.pendingChests <= 0) return s0
    const missing = ALL_KEYS.filter((k) => !s0.owned.includes(k))
    // Le premier coffre contient toujours un objet, ensuite sept fois sur dix.
    const giveItem = missing.length > 0 && (s0.chestsOpened === 0 || Math.random() < 0.7)
    let s: SaveData = { ...s0, pendingChests: s0.pendingChests - 1, chestsOpened: s0.chestsOpened + 1 }
    let content: ChestContent
    if (giveItem) {
      const has = (id: string) => s0.owned.some((k) => k.startsWith(id + ':'))
      const newItems = ITEMS.filter((i) => !has(i.id))
      const newColors = missing.filter((k) => has(parseKey(k)!.item.id))
      // Une fois sur deux une nouvelle couleur d'un objet déjà gagné, sinon un nouvel objet.
      const key =
        newColors.length && (!newItems.length || Math.random() < 0.5)
          ? pick(newColors)
          : (() => {
              const it = pick(newItems)
              return keyOf(it.id, it.colors[0])
            })()
      content = { kind: 'item', key }
      s = gain(s, key)
    } else {
      const amount = CHEST_GEMS.min + Math.floor(Math.random() * (CHEST_GEMS.max - CHEST_GEMS.min + 1))
      content = { kind: 'gems', amount }
      s = { ...s, gems: s.gems + amount }
    }
    const r = awardBadges(s, wardrobeBadges(s.owned))
    result = { content, badges: r.newBadges }
    return r.s
  })
  return result
}

/** Prix d'un objet dans une couleur : prix de l'objet, ou d'une couleur en plus s'il est déjà gagné. */
export function priceOf(owned: string[], key: string): number {
  const p = parseKey(key)!
  return owned.some((k) => k.startsWith(p.item.id + ':')) ? COLOR_PRICE : p.item.price
}

export function buyItem(key: string): { ok: boolean; badges: string[] } {
  let res = { ok: false, badges: [] as string[] }
  setState((s0) => {
    const price = priceOf(s0.owned, key)
    if (s0.owned.includes(key) || s0.gems < price) return s0
    const s = gain({ ...s0, gems: s0.gems - price }, key)
    const r = awardBadges(s, wardrobeBadges(s.owned))
    res = { ok: true, badges: r.newBadges }
    return r.s
  })
  return res
}

/** Met un objet gagné à Plume (remplace celui du même emplacement). */
export function wear(key: string) {
  setState((s) => (s.owned.includes(key) ? { ...s, equipped: onePerSlot([...s.equipped, key]) } : s))
}

/** Enlève l'objet porté (toutes couleurs). */
export function takeOff(itemId: string) {
  setState((s) => ({ ...s, equipped: s.equipped.filter((k) => !k.startsWith(itemId + ':')) }))
}

export function updateSettings(patch: Partial<Settings>) {
  setState((s) => ({ ...s, settings: { ...s.settings, ...patch } }))
}

// ─── Espace parent ─────────────────────────────────────────────────
export function saveDictee(d: Dictee) {
  setState((s) => {
    const exists = s.dictees.some((x) => x.id === d.id)
    const dictees = exists ? s.dictees.map((x) => (x.id === d.id ? d : x)) : [...s.dictees, d]
    return { ...s, dictees: dictees.sort(byOrder) }
  })
}

export function deleteDictee(id: string) {
  setState((s) => {
    const progress = { ...s.progress }
    delete progress[id]
    const isDefault = DEFAULT_DICTEES.some((d) => d.id === id)
    return {
      ...s,
      dictees: s.dictees.filter((d) => d.id !== id),
      progress,
      removedDefaults: isDefault ? [...new Set([...(s.removedDefaults ?? []), id])] : s.removedDefaults,
    }
  })
}

export function resetDictee(id: string) {
  setState((s) => {
    const progress = { ...s.progress }
    delete progress[id]
    return { ...s, progress }
  })
}

export function resetAll(keepDictees: boolean) {
  setState((s) => {
    const fresh = defaultSave()
    return keepDictees ? { ...fresh, dictees: s.dictees, settings: s.settings } : fresh
  })
}

export function replaceAll(data: SaveData) {
  setState(() => data)
}

export function markIntroSeen() {
  setState((s) => (s.seenIntro ? s : { ...s, seenIntro: true }))
}
