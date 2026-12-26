import { useSyncExternalStore } from 'react'
import type { ReglageTextes } from '../adventure/socle/palier'
import { DEFAULT_DICTEES } from '../data/dictees'
import { byOrder } from '../map/activities'
import { BADGES, CHEST_GEMS, GEMS_BLUE_STAR, GEMS_FIRST_STEPS, GEMS_PER_DICTATION_PART, GEMS_PER_STAR, HEARTS_BLUE_STAR, HEARTS_CHALLENGE, HEARTS_MAX, HEARTS_READING, HEARTS_TRAINING, READING_GEMS } from '../data/rewards'
import { earnsBlueStar, plainText } from '../engine/dictation'
import { ALL_KEYS, COLOR_PRICE, SHARED_ITEMS, WINNABLE, fits, keyOf, normalizeKey, onePerSlot, parseKey } from '../data/wardrobe'
import { COMPANION_BY_ID, COMPANION_COLOR_PRICE, DEFAULT_COMPANION, baseColor, colorKey, isCompanion, isCompanionColor, type CompanionId } from '../data/companions'
import { FURNITURE_BY_ID, houseKey, housePrice, isHouseKey, ownsHouse, type FurnitureId } from '../house/catalog'
import type { Dictee, DicteeProgress, HistoryEntry, Outcome, WordStats } from '../engine/types'
import { GAUGE_ERROR, GAUGE_GAIN, GEMS_FOR, MASTERY_DELTA, MASTERY_MAX, clamp, emptyStats } from '../engine/scoring'

/**
 * Sauvegarde persistante (localStorage). Une seule clé, un format versionné,
 * exportable / importable en JSON depuis l'espace parent.
 */
export const SAVE_KEY = 'plume.save'
export const SAVE_VERSION = 2
/** Copie d'une sauvegarde que le jeu n'a pas su lire, telle quelle (récupérable dans l'espace parent). */
export const UNREADABLE_KEY = 'plume.save.illisible'

export interface Settings {
  volume: number // 0..1, voix et effets
  sfx: boolean // effets sonores (la voix reste active)
  voiceURI: string | null
  rate: number // vitesse de la voix
  sayContext: boolean // dire une phrase d'exemple après le mot
  layout: 'abc' | 'azerty'
  textes: ReglageTextes // longueur des textes à lire dans l'aventure
  showBubbles: boolean // afficher le texte des bulles (la voix dit toujours tout)
  sayLetters: boolean // dire le nom de la lettre touchée
  micOn: boolean // lecture à voix haute : Plume écoute avec le micro
  micId: string | null // micro choisi (null : celui du système)
}

/**
 * Anciens réglages du micro de lecture (essais du 17 au 20/12) : moteur au choix, seuil, erreurs proches,
 * reconnaissance du navigateur, indulgence. Tout est fixe depuis (Pronunciada, 65 %, tout activé) :
 * ils sont retirés au chargement d'une ancienne sauvegarde.
 */
const OLD_SETTINGS = ['engine', 'readingExact', 'pronThreshold', 'pronCompare', 'pronGoogle']

export interface SaveData {
  version: number
  dictees: Dictee[]
  progress: Record<string, DicteeProgress>
  gems: number
  pendingChests: number
  chestsOpened: number
  /** Objets gagnés, une clé « id:couleur » par couleur (version 1 : « hat », « scarf »…). */
  owned: string[]
  /** Objets portés par le compagnon choisi (clés « id:couleur »), un par emplacement. */
  equipped: string[]
  /** Compagnon choisi (Plume la chouette au départ). */
  companion: CompanionId
  /** Compagnons achetés (la chouette est toujours là). */
  companions: CompanionId[]
  /** Tenue gardée de côté par chaque compagnon qui n'est pas choisi. */
  outfits: Partial<Record<CompanionId, string[]>>
  /** Couleurs de compagnon achetées (« dragon:bleu ») ; la couleur d'origine est toujours là. */
  companionColors: string[]
  /** Couleur choisie pour chaque compagnon (absente = couleur d'origine). */
  colorOf: Partial<Record<CompanionId, string>>
  badges: string[]
  totals: { solved: number; perfects: number }
  settings: Settings
  seenIntro: boolean
  /** Dictées fournies avec le jeu que le parent a supprimées (à ne pas réajouter). */
  removedDefaults: string[]
  /** Cœurs de la maison des compagnons (0 à HEARTS_MAX). */
  hearts: number
  /** Maison : activité de chaque compagnon à la dernière visite (pour en changer). */
  houseLast: Record<string, string>
  /** Objets de maison achetés : « meuble:modèle:couleur ». */
  houseOwned: string[]
  /** Modèle choisi pour chaque meuble : meuble → « modèle:couleur » (absent = celui d'origine). */
  houseChosen: Record<string, string>
  /** Nombre de visites de la maison (le jardin pousse d'un cran par visite). */
  houseVisits: number
  /** Plante du jardin magique : espèce et visite où elle a été semée. */
  garden: { kind: string; planted: number } | null
  harvests: number
  /** Photos de groupe (12 au plus) : places des compagnons, nuit, décor du moment. */
  photos: HousePhoto[]
}

export interface HousePhoto {
  t: number
  places: Record<string, string>
  night: boolean
  deco: Record<string, string>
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
    companion: DEFAULT_COMPANION,
    companions: [DEFAULT_COMPANION],
    outfits: {},
    companionColors: [],
    colorOf: {},
    badges: [],
    totals: { solved: 0, perfects: 0 },
    settings: {
      volume: 0.9,
      sfx: true,
      voiceURI: null,
      rate: 0.9,
      sayContext: true,
      layout: 'abc',
      textes: 'auto',
      showBubbles: true,
      sayLetters: true,
      micOn: true,
      micId: null,
    },
    seenIntro: false,
    removedDefaults: [],
    hearts: 0,
    houseLast: {},
    houseOwned: [],
    houseChosen: {},
    houseVisits: 0,
    garden: null,
    harvests: 0,
    photos: [],
  }
}

export function emptyProgress(): DicteeProgress {
  return { gauge: 0, challengeUnlocked: false, bestStars: 0, challengesDone: 0, words: {} }
}

/** Texte comparé sans tenir compte des accents, des apostrophes ni des espaces. */
const looseText = (t: string) =>
  t
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[’‘]/g, "'")
    .replace(/\s+/g, ' ')
    .trim()
const sameText = (a: string, b: string) => looseText(a) === looseText(b)

/** Vérifie et complète des données importées ou chargées (tolérant aux versions futures/anciennes). */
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
        // Mot marqué « déjà au pluriel » dans une mise à jour : repris tant que le parent n'a pas choisi (false = décoché).
        if (dw?.plural && w.plural === undefined) w.plural = true
      }
    for (const k of ['island', 'kind', 'branchOf'] as const) if (d[k] === undefined) delete d[k]
  }
  dictees.sort(byOrder)
  // Vestiaire : les anciennes clés (« hat ») deviennent « hat:violet » (couleur d'origine).
  const owned = [...new Set((Array.isArray(r.owned) ? r.owned : []).map(normalizeKey).filter((k): k is string => !!k))]
  // Compagnons (ajoutés le 19/12) : une ancienne sauvegarde garde Plume, avec sa tenue.
  const companions = [...new Set([DEFAULT_COMPANION, ...(Array.isArray(r.companions) ? r.companions.filter(isCompanion) : [])])]
  const companion = isCompanion(r.companion) && companions.includes(r.companion) ? r.companion : DEFAULT_COMPANION
  const outfitOf = (who: CompanionId, keys: unknown) =>
    onePerSlot(
      (Array.isArray(keys) ? keys : [])
        .map(normalizeKey)
        .filter((k): k is string => !!k && owned.includes(k) && fits(parseKey(k)!.item, who)),
    )
  const equipped = outfitOf(companion, r.equipped)
  const rawOutfits = (r.outfits && typeof r.outfits === 'object' ? r.outfits : {}) as Record<string, unknown>
  const outfits: SaveData['outfits'] = {}
  for (const who of companions) if (who !== companion && rawOutfits[who]) outfits[who] = outfitOf(who, rawOutfits[who])
  // Couleurs des compagnons (ajoutées le 19/12).
  const companionColors = [
    ...new Set(
      (Array.isArray(r.companionColors) ? r.companionColors : []).filter((k): k is string => {
        if (typeof k !== 'string') return false
        const [who, c] = k.split(':')
        return isCompanion(who) && isCompanionColor(who, c) && c !== baseColor(who)
      }),
    ),
  ]
  const rawColorOf = (r.colorOf && typeof r.colorOf === 'object' ? r.colorOf : {}) as Record<string, unknown>
  const colorOf: SaveData['colorOf'] = {}
  for (const who of companions) {
    const c = rawColorOf[who]
    if (typeof c === 'string' && companionColors.includes(colorKey(who, c))) colorOf[who] = c
  }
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
    companion,
    companions,
    outfits,
    companionColors,
    colorOf,
    badges: Array.isArray(r.badges) ? r.badges : [],
    removedDefaults: removed,
    hearts: clamp(Math.floor(Number(r.hearts) || 0), 0, HEARTS_MAX),
    houseOwned: Array.isArray(r.houseOwned) ? [...new Set((r.houseOwned as unknown[]).filter(isHouseKey))] : [],
    houseChosen: cleanChosen(r.houseChosen, Array.isArray(r.houseOwned) ? (r.houseOwned as unknown[]).filter(isHouseKey) : []),
    houseVisits: Math.max(0, Math.floor(Number(r.houseVisits) || 0)),
    garden:
      r.garden && typeof r.garden === 'object' && typeof (r.garden as { kind?: unknown }).kind === 'string'
        ? { kind: (r.garden as { kind: string }).kind, planted: Math.max(0, Number((r.garden as { planted?: unknown }).planted) || 0) }
        : null,
    harvests: Math.max(0, Math.floor(Number(r.harvests) || 0)),
    photos: Array.isArray(r.photos)
      ? (r.photos as HousePhoto[])
          .filter((p) => p && typeof p === 'object' && typeof p.places === 'object' && p.places)
          .map((p) => ({ t: Number(p.t) || 0, places: p.places, night: !!p.night, deco: typeof p.deco === 'object' && p.deco ? p.deco : {} }))
          .slice(-12)
      : [],
    houseLast: typeof r.houseLast === 'object' && r.houseLast && !Array.isArray(r.houseLast) ? (r.houseLast as Record<string, string>) : {},
    totals: { ...base.totals, ...(r.totals ?? {}) },
    settings: Object.fromEntries(
      Object.entries({ ...base.settings, ...(r.settings ?? {}) }).filter(([k]) => !OLD_SETTINGS.includes(k)),
    ) as unknown as Settings,
  }
}

/**
 * Lit un fichier choisi par le parent. `sanitize` complète tout ce qui manque : sans ce contrôle, un fichier
 * étranger au jeu passerait pour une partie neuve et remplacerait la vraie.
 */
export function readSaveFile(text: string): SaveData {
  let raw: unknown
  try {
    raw = JSON.parse(text)
  } catch {
    throw new Error('ce fichier est abîmé ou n’est pas une sauvegarde.')
  }
  const r = raw as Partial<SaveData> | null
  // Présents dans tous les exports depuis la première version du jeu.
  if (!r || typeof r !== 'object' || typeof r.version !== 'number' || typeof r.gems !== 'number' || !Array.isArray(r.dictees))
    throw new Error('ce fichier n’est pas une sauvegarde des aventures de Plume.')
  return sanitize(r)
}

/** Faux quand l'ancienne sauvegarde, illisible, n'a pas pu être mise de côté : on n'écrit alors rien par-dessus. */
let canPersist = true

function load(): SaveData {
  let text: string | null = null
  try {
    text = localStorage.getItem(SAVE_KEY)
    if (text) return sanitize(JSON.parse(text))
  } catch (e) {
    console.warn('Sauvegarde illisible, nouvelle partie', e)
    if (text) canPersist = setAside(text)
  }
  return defaultSave()
}

/** Garde une sauvegarde illisible à part, à la suite de celles déjà gardées. Renvoie false si le navigateur refuse. */
function setAside(text: string): boolean {
  try {
    const kept = unreadableSaves()
    if (!kept.includes(text)) localStorage.setItem(UNREADABLE_KEY, JSON.stringify([...kept, text]))
    return true
  } catch (e) {
    console.warn('Impossible de mettre la sauvegarde de côté', e)
    return false
  }
}

/** Les sauvegardes illisibles mises de côté, telles qu'elles étaient (la plus ancienne d'abord). */
export function unreadableSaves(): string[] {
  let text: string | null = null
  try {
    text = localStorage.getItem(UNREADABLE_KEY)
    const list: unknown = JSON.parse(text ?? '[]')
    if (Array.isArray(list)) return list.filter((x): x is string => typeof x === 'string')
  } catch {
    /* liste elle-même abîmée : gardée en entier, comme une seule copie */
  }
  return text ? [text] : []
}

// ─── Store minimal ─────────────────────────────────────────────────
let state: SaveData = load()
const listeners = new Set<() => void>()

function persist() {
  if (!canPersist) return
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(state))
  } catch (e) {
    console.warn('Impossible d’enregistrer', e)
  }
}

/**
 * L'aventure en 3D est une autre page, qui change les gemmes de la sauvegarde (prototypes/pipeline-3d/src/annexes.ts).
 * Le jeu relit donc la sauvegarde quand le navigateur le ressort tel quel (bouton retour) ou qu'un autre onglet l'a
 * écrite : sinon sa copie en mémoire effacerait ce que l'enfant vient de gagner.
 */
function reread() {
  state = load()
  listeners.forEach((l) => l())
}
if (typeof window !== 'undefined' && window.addEventListener) {
  window.addEventListener('pageshow', (e) => {
    if (e.persisted) reread()
  })
  window.addEventListener('storage', (e) => {
    if (e.key === SAVE_KEY && e.newValue) reread()
  })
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
  /** Cœurs réellement ajoutés (0 si la réserve est pleine). */
  hearts?: number
  /** Cœurs mérités mais pas ajoutés car la réserve est pleine. */
  heartsFull?: boolean
}

/** Ajoute des cœurs sans dépasser la réserve. */
function addHearts(s: SaveData, n: number): { s: SaveData; hearts: number; heartsFull: boolean } {
  const hearts = Math.max(0, Math.min(n, HEARTS_MAX - s.hearts))
  return { s: hearts ? { ...s, hearts: s.hearts + hearts } : s, hearts, heartsFull: n > 0 && hearts < n }
}

/** Garde seulement les choix valides et possédés. */
function cleanChosen(raw: unknown, owned: string[]): Record<string, string> {
  const out: Record<string, string> = {}
  if (!raw || typeof raw !== 'object') return out
  for (const [f, v] of Object.entries(raw as Record<string, unknown>)) {
    const furn = FURNITURE_BY_ID[f as FurnitureId]
    if (!furn || typeof v !== 'string') continue
    const [m, c] = v.split(':')
    if (ownsHouse(owned, furn, m, c)) out[f] = v
  }
  return out
}

/** Acheter un objet de maison (et le mettre). Renvoie false s'il manque des gemmes. */
export function buyHouseItem(f: FurnitureId, model: string, color: string): boolean {
  let ok = false
  setState((s) => {
    const furn = FURNITURE_BY_ID[f]
    const m = furn?.models.find((x) => x.id === model)
    const c = m?.colors.find((x) => x.id === color)
    if (!furn || !m || !c) return s
    const price = housePrice(s.houseOwned, furn, m, c)
    if (s.gems < price) return s
    ok = true
    const owned = price > 0 ? [...s.houseOwned, houseKey(f, model, color)] : s.houseOwned
    return { ...s, gems: s.gems - price, houseOwned: owned, houseChosen: { ...s.houseChosen, [f]: `${model}:${color}` } }
  })
  return ok
}

/** Mettre un objet de maison déjà possédé. */
export function chooseHouseItem(f: FurnitureId, model: string, color: string) {
  setState((s) => {
    const furn = FURNITURE_BY_ID[f]
    if (!furn || !ownsHouse(s.houseOwned, furn, model, color)) return s
    return { ...s, houseChosen: { ...s.houseChosen, [f]: `${model}:${color}` } }
  })
}

/** Nouvelle visite de la maison : renvoie son numéro. */
export function startHouseVisit(): number {
  let n = 0
  setState((s) => {
    n = s.houseVisits + 1
    return { ...s, houseVisits: n }
  })
  return n
}

export function plantSeed(kind: string) {
  setState((s) => (s.garden ? s : { ...s, garden: { kind, planted: s.houseVisits } }))
}

export function harvest() {
  setState((s) => (s.garden ? { ...s, garden: null, harvests: s.harvests + 1 } : s))
}

export function addPhoto(p: HousePhoto) {
  setState((s) => ({ ...s, photos: [...s.photos, p].slice(-12) }))
}

/** Une action dans la maison : 1 cœur. Renvoie false s'il n'y en a plus. */
export function spendHeart(): boolean {
  let ok = false
  setState((s) => {
    if (s.hearts <= 0) return s
    ok = true
    return { ...s, hearts: s.hearts - 1 }
  })
  return ok
}

export function setHouseLast(places: Record<string, string>) {
  setState((s) => ({ ...s, houseLast: places }))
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
    const h = addHearts(s, gaugeReached ? HEARTS_TRAINING : 0)
    s = h.s
    gains = { gems, badges: r.newBadges, gaugeFilled, gaugeReached, chest: gaugeFilled, hearts: h.hearts, heartsFull: h.heartsFull }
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
    const h = addHearts(s, HEARTS_CHALLENGE)
    s = h.s
    gains = { gems, badges: r.newBadges, gaugeFilled: false, chest: true, newBest, hearts: h.hearts, heartsFull: h.heartsFull }
    return s
  })
  return gains
}

/** Fin d'un premier pas : quelques gemmes à chaque fois, pas de cœur ni de coffre. */
export function recordFirstStepsEnd(): Gains {
  setState((s0) => ({ ...s0, gems: s0.gems + GEMS_FIRST_STEPS }))
  return { gems: GEMS_FIRST_STEPS, badges: [], gaugeFilled: false, chest: false }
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
    const h = addHearts(s, blue ? HEARTS_BLUE_STAR : 0)
    s = h.s
    gains = { gems, badges: r.newBadges, gaugeFilled: false, chest: firstBlue, blue, firstBlue, hearts: h.hearts, heartsFull: h.heartsFull }
    return s
  })
  return gains
}

/**
 * Fin d'une lecture à voix haute : étoiles (selon l'aide de Plume), gemmes,
 * cœurs de la maison (HEARTS_READING)
 * et un coffre la première fois que la lecture est terminée.
 */
export function recordReadingEnd(id: string, stars: number): Gains & { newBest: boolean } {
  let gains: Gains & { newBest: boolean } = { gems: 0, badges: [], gaugeFilled: false, chest: false, newBest: false }
  setState((s0) => {
    const p = progressOf(s0, id)
    const first = p.challengesDone === 0
    const gems = READING_GEMS[Math.max(0, Math.min(3, stars))]
    let s: SaveData = {
      ...s0,
      gems: s0.gems + gems,
      pendingChests: s0.pendingChests + (first ? 1 : 0),
      progress: { ...s0.progress, [id]: { ...p, bestStars: Math.max(p.bestStars, stars), challengesDone: p.challengesDone + 1 } },
    }
    const h = addHearts(s, HEARTS_READING)
    const r = awardBadges(h.s, ['reader'])
    s = r.s
    gains = { gems, badges: r.newBadges, gaugeFilled: false, chest: first, newBest: stars > p.bestStars, hearts: h.hearts, heartsFull: h.heartsFull }
    return s
  })
  return gains
}

/** Objet d'un coffre : `equipped` dit s'il a été mis à Plume d'office (premier de sa famille). */
export type ChestContent = { kind: 'item'; key: string; equipped: boolean } | { kind: 'gems'; amount: number }

/** Badges du vestiaire : tous les objets, ou toutes les couleurs d'un objet. */
function wardrobeBadges(owned: string[]): string[] {
  const b: string[] = []
  if (SHARED_ITEMS.every((i) => i.colors.some((c) => owned.includes(keyOf(i.id, c))))) b.push('collector')
  if (WINNABLE.some((i) => i.colors.every((c) => owned.includes(keyOf(i.id, c))))) b.push('rainbow')
  return b
}

const pick = <T>(a: T[]) => a[Math.floor(Math.random() * a.length)]

/** L'objet va-t-il au compagnon choisi ? (un objet réservé au dragon ne se met pas à la chouette) */
export function fitsCurrent(s: SaveData, key: string) {
  const p = parseKey(key)
  return !!p && fits(p.item, s.companion)
}

/** Ajoute un objet gagné et le met tout de suite au compagnon (à la place de celui du même emplacement). */
function gain(s: SaveData, key: string): SaveData {
  const owned = [...s.owned, key]
  return fitsCurrent(s, key) ? { ...s, owned, equipped: onePerSlot([...s.equipped, key]) } : { ...s, owned }
}

/**
 * Objet trouvé dans un coffre : le premier objet d'une famille (chapeaux,
 * lunettes…) est mis à Plume tout de suite pour le montrer ; les suivants
 * rejoignent seulement le vestiaire, l'enfant choisit de les mettre ou non.
 */
export function gainFromChest(s: SaveData, key: string): { s: SaveData; equipped: boolean } {
  const slot = parseKey(key)?.item.slot
  const firstOfFamily = !s.owned.some((k) => parseKey(k)?.item.slot === slot)
  if (firstOfFamily && fitsCurrent(s, key)) return { s: gain(s, key), equipped: true }
  return { s: { ...s, owned: [...s.owned, key] }, equipped: false }
}

export function openChest(): { content: ChestContent; badges: string[] } | null {
  let result: { content: ChestContent; badges: string[] } | null = null
  setState((s0) => {
    if (s0.pendingChests <= 0) return s0
    // Seulement des objets qui vont à un compagnon déjà acheté.
    const usable = (k: string) => {
      const item = parseKey(k)!.item
      return !item.gift && (!item.only || s0.companions.includes(item.only))
    }
    const missing = ALL_KEYS.filter((k) => !s0.owned.includes(k) && usable(k))
    // Le premier coffre contient toujours un objet, ensuite sept fois sur dix.
    const giveItem = missing.length > 0 && (s0.chestsOpened === 0 || Math.random() < 0.7)
    let s: SaveData = { ...s0, pendingChests: s0.pendingChests - 1, chestsOpened: s0.chestsOpened + 1 }
    let content: ChestContent
    if (giveItem) {
      const has = (id: string) => s0.owned.some((k) => k.startsWith(id + ':'))
      const newItems = WINNABLE.filter((i) => !has(i.id) && (!i.only || s0.companions.includes(i.only)))
      const newColors = missing.filter((k) => has(parseKey(k)!.item.id))
      // Une fois sur deux une nouvelle couleur d'un objet déjà gagné, sinon un nouvel objet.
      const key =
        newColors.length && (!newItems.length || Math.random() < 0.5)
          ? pick(newColors)
          : (() => {
              const it = pick(newItems)
              return keyOf(it.id, it.colors[0])
            })()
      const g = gainFromChest(s, key)
      s = g.s
      content = { kind: 'item', key, equipped: g.equipped }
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
    if (s0.owned.includes(key) || s0.gems < price || parseKey(key)?.item.gift) return s0
    const s = gain({ ...s0, gems: s0.gems - price }, key)
    const r = awardBadges(s, wardrobeBadges(s.owned))
    res = { ok: true, badges: r.newBadges }
    return r.s
  })
  return res
}

/** Un cadeau de l'aventure entre au vestiaire (une fois ; rien d'autre ne change dans la sauvegarde). */
export function receiveGift(key: string) {
  setState((s) => (s.owned.includes(key) || !parseKey(key)?.item.gift ? s : { ...s, owned: [...s.owned, key] }))
}

/** Met un objet gagné au compagnon (remplace celui du même emplacement). */
export function wear(key: string) {
  setState((s) => (s.owned.includes(key) && fitsCurrent(s, key) ? { ...s, equipped: onePerSlot([...s.equipped, key]) } : s))
}

// ─── Compagnons ────────────────────────────────────────────────────
/** Change de compagnon : chacun garde sa propre tenue. */
export function chooseCompanion(id: CompanionId) {
  setState((s) => {
    if (s.companion === id || !s.companions.includes(id)) return s
    const outfits = { ...s.outfits, [s.companion]: s.equipped }
    const equipped = outfits[id] ?? []
    delete outfits[id]
    return { ...s, companion: id, equipped, outfits }
  })
}

/** Le compagnon a-t-il cette couleur ? (la couleur d'origine est toujours à lui) */
export function hasCompanionColor(s: SaveData, who: CompanionId, color: string) {
  return color === baseColor(who) || s.companionColors.includes(colorKey(who, color))
}

/** Met une couleur déjà achetée au compagnon. */
export function chooseCompanionColor(who: CompanionId, color: string) {
  setState((s) => {
    if (!hasCompanionColor(s, who, color)) return s
    const colorOf = { ...s.colorOf }
    if (color === baseColor(who)) delete colorOf[who]
    else colorOf[who] = color
    return { ...s, colorOf }
  })
}

/** Achète une couleur de compagnon (15 gemmes) et la lui met tout de suite. */
export function buyCompanionColor(who: CompanionId, color: string): boolean {
  let ok = false
  setState((s) => {
    if (!s.companions.includes(who) || !isCompanionColor(who, color) || hasCompanionColor(s, who, color) || s.gems < COMPANION_COLOR_PRICE)
      return s
    ok = true
    return { ...s, gems: s.gems - COMPANION_COLOR_PRICE, companionColors: [...s.companionColors, colorKey(who, color)] }
  })
  if (ok) chooseCompanionColor(who, color)
  return ok
}

/** Achète un compagnon avec des gemmes et le choisit tout de suite. */
export function buyCompanion(id: CompanionId): boolean {
  let ok = false
  setState((s) => {
    const price = COMPANION_BY_ID[id].price
    if (s.companions.includes(id) || s.gems < price) return s
    ok = true
    return { ...s, gems: s.gems - price, companions: [...s.companions, id] }
  })
  if (ok) chooseCompanion(id)
  return ok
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
  canPersist = true // choix du parent, confirmé
  setState((s) => {
    const fresh = defaultSave()
    return keepDictees ? { ...fresh, dictees: s.dictees, settings: s.settings } : fresh
  })
}

export function replaceAll(data: SaveData) {
  canPersist = true // choix du parent, confirmé
  setState(() => data)
}

export function markIntroSeen() {
  setState((s) => (s.seenIntro ? s : { ...s, seenIntro: true }))
}
