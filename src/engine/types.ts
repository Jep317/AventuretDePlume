// ─── Données pédagogiques ───────────────────────────────────────────
export interface Hint {
  /** Texte affiché dans la bulle de Plume. */
  text: string
  /** Variante pour la synthèse vocale (facultative, sinon `text`). */
  speech?: string
}

export interface Word {
  id: string
  /** Orthographe exacte attendue (minuscules, accents, apostrophes, traits d'union, espaces possibles). */
  text: string
  /** Phrase d'exemple prononcée après le mot pour lever les ambiguïtés (quand / camp…). */
  sentence?: string
  /** Indices orthographiques facultatifs, du plus léger au plus explicite. Ne jamais inventer : rédigés par l'adulte. */
  hints?: Hint[]
  /** Prononciation spécifique pour la synthèse vocale, si la lecture du mot seul est mauvaise. */
  say?: string
  /** URL d'un enregistrement audio du mot (remplace la synthèse vocale si présent). */
  audio?: string
  /**
   * Mot déjà au pluriel dans la liste (« parents », « tableaux ») : Plume le dit à l'oral
   * et un petit repère « plusieurs » s'affiche. `false` = décoché par le parent.
   */
  plural?: boolean
}

export interface Dictee {
  id: string
  number: number
  /** Ex. « Son [k] » */
  title: string
  /** Version orale du titre, ex. « le son keu ». */
  titleSpeech?: string
  words: Word[]
  /** Lieu de la carte (voir components/Places.tsx). Facultatif. */
  place?: string
  /** Île de l'archipel (voir map/islands.tsx). Par défaut : l'île des dictées. */
  island?: string
  /** Type d'activité : dictée numérotée (par défaut) ou liste de mots en plus. */
  kind?: 'dictee' | 'liste'
  /** Activité facultative rattachée à une autre : elle forme une branche depuis celle-ci. */
  branchOf?: string
  /**
   * Texte de la dictée complète. Entre crochets : ce que l'enfant écrit seul (surligné en gris sur la feuille).
   * S'il y a des crochets, la dictée complète (étoile bleue) est jouable après le défi.
   */
  text?: string
}

// ─── Progression ───────────────────────────────────────────────────
/** Comment un mot a été réussi. */
export type Outcome = 'perfect' | 'retry' | 'located' | 'hinted' | 'revealed' | 'failed'

export interface HistoryEntry {
  t: number
  mode: 'training' | 'challenge'
  outcome: Outcome
  errors: number
  /** Dernière réponse fausse, utile au parent. */
  wrong?: string
}

export interface WordStats {
  /** 0 à 5 */
  mastery: number
  attempts: number
  successes: number
  perfects: number
  errors: number
  history: HistoryEntry[]
}

export interface DicteeProgress {
  gauge: number // 0 à 100
  challengeUnlocked: boolean
  bestStars: number // 0 à 3
  challengesDone: number
  /** Étoile bleue gagnée à la dictée complète. */
  blueStar?: boolean
  /** Nombre de dictées complètes jouées jusqu'au bout. */
  dictationsDone?: number
  words: Record<string, WordStats>
}
