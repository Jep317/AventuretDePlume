/**
 * Émotions et caractères : ce que ressent celui qui parle, et qui il est.
 *
 * Une réplique porte une émotion (son nom, sa force, une nuance libre pour le jeu d'acteur). Un personnage porte une
 * fiche de caractère. Le moteur ne s'en sert pas pour décider : ce sont des indications pour l'écran (visages,
 * gestes) et pour les voix fabriquées à l'avance. Tout est facultatif : une réplique sans émotion se dit « calme ».
 */

/** Les émotions, peu nombreuses pour que visages, gestes et voix puissent toutes les jouer. */
export const EMOTIONS = [
  'calme', // neutre, posé : une consigne, une information
  'joie', // content, soulagé, reconnaissant
  'enthousiasme', // joie qui déborde : hourra, idée géniale, hâte
  'fierte', // content de soi ou d'un autre, digne
  'tendresse', // douceur, affection, consolation
  'surprise', // étonnement, découverte (bonne ou mauvaise)
  'curiosite', // envie de savoir, intrigue, question
  'malice', // taquinerie, farce, clin d'œil
  'inquietude', // souci, doute, hésitation
  'peur', // crainte, alarme
  'tristesse', // peine, regret, nostalgie
  'colere', // fâché, bougon (force 1), indigné, dispute
  'gene', // embarras, timidité, honte légère
  'determination', // décidé, courageux, « on y va »
] as const
export type NomEmotion = (typeof EMOTIONS)[number]

/** 1 : à peine (un ton), 2 : net (on le voit au visage), 3 : fort (tout le corps, la voix monte). */
export type Force = 1 | 2 | 3

export interface Emotion {
  nom: NomEmotion
  force: Force
  /** Indication de jeu libre, pour la voix et le visage : « bougon qui cache sa joie », « chuchoté ». */
  nuance?: string
}

/** Débit de parole habituel du personnage. */
export type Debit = 'lent' | 'pose' | 'vif' | 'rapide'

/** La fiche de caractère d'un personnage (proposée, à relire avant d'en tirer des répliques). */
export interface Caractere {
  /** Identifiant du personnage (celui des répliques), qu'il soit ou non déclaré dans les personnages. */
  id: string
  /** Trois à cinq traits, du plus visible au plus caché. */
  traits: string[]
  /** Sa façon de parler : longueur des phrases, vocabulaire, adresse. */
  parle: string
  /** Petites manies de langage ou de corps, réutilisables par les répliques et les gestes. */
  tics?: string[]
  /** Ce qui le rend drôle (ou ce qui le fait rire). */
  humour?: string
  /** Ce qui le rend joyeux. */
  joie: string
  /** Ce qui le rend triste. */
  tristesse: string
  /** Ce qui lui fait peur. */
  peur?: string
  /** Ce qui le fâche. */
  colere?: string
  /** Ce qu'il porte en lui sans le dire (blessure, rêve, secret) : guide l'écriture, jamais dit tel quel. */
  fond?: string
  /** Son humeur quand il ne parle pas : le visage au repos. */
  repos: Emotion
  /** Sa voix : timbre, débit, et combien elle montre ses émotions (1 retenue, 3 très expressive). */
  voix: { timbre: string; debit: Debit; expressivite: Force }
  /** Son corps : postures et gestes de caractère. */
  corps?: string
}

const CALME: Emotion = { nom: 'calme', force: 1 }

/** Émotions qui montent dans la voix (débit, hauteur) ; les autres la posent. */
const VIVES: ReadonlySet<NomEmotion> = new Set(['joie', 'enthousiasme', 'surprise', 'malice', 'peur', 'colere'])

/**
 * Point de départ des réglages d'une voix fabriquée (Chatterbox : `exaggeration`, `cfg_weight`). `exaggeration`
 * monte avec l'expressivité du personnage et la force d'une émotion vive ; `cfgWeight` descend pour un débit lent
 * (et un peu quand l'émotion est forte, pour garder un rythme naturel). À ajuster à l'oreille.
 */
export function reglageVoix(c: Pick<Caractere, 'voix'> | undefined, e: Emotion = CALME): { exaggeration: number; cfgWeight: number } {
  const expr = c?.voix.expressivite ?? 2
  const vive = VIVES.has(e.nom)
  const base = 0.35 + 0.08 * expr
  const exaggeration = base + (e.nom === 'calme' ? 0 : (vive ? 0.12 : 0.05) * e.force)
  const debit = { lent: 0.3, pose: 0.45, vif: 0.55, rapide: 0.6 }[c?.voix.debit ?? 'pose']
  const cfgWeight = debit - Math.max(0, exaggeration - 0.6) * 0.3
  const r = (x: number, min: number, max: number) => Math.round(Math.min(max, Math.max(min, x)) * 100) / 100
  return { exaggeration: r(exaggeration, 0.25, 1), cfgWeight: r(cfgWeight, 0.2, 0.7) }
}

/** Les quatre expressions de visage des pages 3D (valeurs de 0 à 1). */
export type Visage = Partial<Record<'content' | 'triste' | 'fache' | 'surpris', number>>

const VISAGES: Record<NomEmotion, Visage> = {
  calme: {},
  joie: { content: 1 },
  enthousiasme: { content: 1, surpris: 0.4 },
  fierte: { content: 0.7 },
  tendresse: { content: 0.6 },
  surprise: { surpris: 1 },
  curiosite: { surpris: 0.5, content: 0.2 },
  malice: { content: 0.7, fache: 0.15 },
  inquietude: { triste: 0.5, surpris: 0.2 },
  peur: { surpris: 0.8, triste: 0.5 },
  tristesse: { triste: 1 },
  colere: { fache: 1 },
  gene: { triste: 0.3, content: 0.3 },
  determination: { fache: 0.3, content: 0.3 },
}

/** Point de départ du visage pour une émotion : l'expression de base, dosée par la force (1 : 0,35 ; 2 : 0,65 ; 3 : 1). */
export function visageDe(e: Emotion = CALME): Visage {
  const k = [0, 0.35, 0.65, 1][e.force]
  return Object.fromEntries(Object.entries(VISAGES[e.nom]).map(([n, v]) => [n, Math.round(v * k * 100) / 100]))
}
