import { ECRITURES, neededFor, type Decoupage } from './ecritures'
import { SOURCES, type Source } from './sources'

/**
 * Le socle : ce que l'enfant sait lire, d'après ce qu'il a réussi.
 *
 * - dictée ou liste bonus : 1 étoile, ses écritures sont VUES ; 2 étoiles,
 *   elles sont ACQUISES ;
 * - exercice de lecture ajouté avant la mise en ligne de l'île de la lecture :
 *   ses écritures sont INTÉGRÉES (elles comptent, sans avoir été observées) ;
 *   avec 2 étoiles sur l'île, elles deviennent acquises et observées ;
 * - une écriture ajoutée à la main par le parent est acquise.
 *
 * Seules les écritures acquises ou intégrées comptent pour lire seul un mot
 * qui sert à agir. Une écriture vue permet seulement à Plume de moins aider.
 * Le socle ne retire jamais rien : il se recalcule à partir des étoiles, qui
 * ne baissent pas.
 */
export type EtatEcriture = 'acquise' | 'integree' | 'vue' | 'absente'

export interface Observations {
  /** Meilleur nombre d'étoiles (0 à 3) par dictée ou exercice de lecture. Lu, jamais modifié. */
  etoiles: Record<string, number>
  /** Écritures que le parent déclare connues (l'enfant les lit déjà à l'école). */
  ajouts?: string[]
}

export interface LigneSocle {
  ecriture: string
  etat: EtatEcriture
  /** La source qui donne cet état (une dictée, un exercice de lecture, ou « parent »). */
  source: string | null
  /** L'enfant a montré qu'il la connaît (étoiles), ou c'est une supposition (cahier, parent). */
  observee: boolean
}

export type Socle = Map<string, LigneSocle>

const RANG: Record<EtatEcriture, number> = { absente: 0, vue: 1, integree: 2, acquise: 3 }

/** Toutes les écritures d'une source. */
export const writingsOf = (s: Source): string[] => [...new Set(Object.values(s.mots).flatMap(neededFor))]

/** Ce qu'une source apporte, d'après ses étoiles. */
function stateFrom(s: Source, etoiles: number): { etat: EtatEcriture; observee: boolean } {
  if (etoiles >= 2) return { etat: 'acquise', observee: true }
  if (s.type === 'lecture' && s.integree) return { etat: 'integree', observee: false }
  if (etoiles >= 1) return { etat: 'vue', observee: true }
  return { etat: 'absente', observee: false }
}

export function buildSocle(obs: Observations, sources: Source[] = SOURCES): Socle {
  const socle: Socle = new Map(ECRITURES.map((x) => [x.id, { ecriture: x.id, etat: 'absente', source: null, observee: false }]))
  const raise = (ecriture: string, etat: EtatEcriture, source: string, observee: boolean) => {
    const ligne = socle.get(ecriture)
    // La première source qui donne le meilleur état est gardée (les sources sont dans l'ordre de l'année).
    if (ligne && RANG[etat] > RANG[ligne.etat]) socle.set(ecriture, { ecriture, etat, source, observee })
  }
  for (const s of sources) {
    const { etat, observee } = stateFrom(s, obs.etoiles[s.id] ?? 0)
    if (etat !== 'absente') for (const x of writingsOf(s)) raise(x, etat, s.id, observee)
  }
  for (const x of obs.ajouts ?? []) raise(x, 'acquise', 'parent', false)
  return socle
}

/** L'écriture compte-t-elle pour lire seul un mot qui sert à agir ? */
export const counts = (socle: Socle, ecriture: string) => {
  const etat = socle.get(ecriture)?.etat
  return etat === 'acquise' || etat === 'integree'
}

export interface Lisibilite {
  /** L'enfant peut déchiffrer le mot seul. Sinon, Plume le lit avec lui. */
  seul: boolean
  /** Écritures qui manquent encore. */
  manquent: string[]
  /** Parmi elles, celles qui sont déjà vues (1 étoile) : Plume aide moins. */
  vues: string[]
}

export function readability(decoupage: Decoupage, socle: Socle): Lisibilite {
  const manquent = neededFor(decoupage).filter((x) => !counts(socle, x))
  return { seul: manquent.length === 0, manquent, vues: manquent.filter((x) => socle.get(x)?.etat === 'vue') }
}

// ─── Le seuil d'un mot ──────────────────────────────────────────────
/**
 * Le seuil minimal du socle d'un mot : le premier moment de l'année où toutes
 * ses écritures sont acquises. Il ne dépend pas de l'enfant : il sert à écrire
 * les textes et à contrôler les fiches.
 */
export interface Seuil {
  /** Première dictée (dans l'ordre de l'année) après laquelle tout le mot est acquis. `null` : jamais par les dictées. */
  dictee: string | null
  /** Les dernières écritures nécessaires : celles que cette dictée est la première à apporter (ou qu'aucune dictée n'apporte). */
  dernieres: string[]
  /** Les autres dictées qui apportent aussi ces dernières écritures. */
  aussi: string[]
  /** Premier exercice de lecture qui apporte ces dernières écritures. `null` : rien dans le cahier. */
  lecture: string | null
  /** Écritures qu'aucune source n'apporte : le mot est dit par un personnage ou lu avec Plume. */
  jamais: string[]
}

export function thresholdOf(decoupage: Decoupage, sources: Source[] = SOURCES): Seuil {
  const besoin = neededFor(decoupage)
  const dictees = sources.filter((s) => s.type !== 'lecture').map((s) => ({ id: s.id, a: new Set(writingsOf(s)) }))
  const lectures = sources.filter((s) => s.type === 'lecture').map((s) => ({ id: s.id, a: new Set(writingsOf(s)) }))
  const premiere = (x: string) => dictees.findIndex((d) => d.a.has(x))
  const rangs = besoin.map(premiere)
  const horsDictees = besoin.filter((_, i) => rangs[i] < 0)
  const n = Math.max(...rangs)
  const dernieres = horsDictees.length ? horsDictees : besoin.filter((_, i) => rangs[i] === n)
  const toutes = (a: Set<string>) => dernieres.every((x) => a.has(x))
  return {
    dictee: horsDictees.length || n < 0 ? null : dictees[n].id,
    dernieres,
    aussi: horsDictees.length ? [] : dictees.filter((d, i) => i !== n && toutes(d.a)).map((d) => d.id),
    lecture: lectures.find((l) => toutes(l.a))?.id ?? null,
    jamais: besoin.filter((x, i) => rangs[i] < 0 && !lectures.some((l) => l.a.has(x))),
  }
}

/** Les écritures qu'une source est la première à apporter, dans l'ordre des sources. */
export function newWritings(sources: Source[] = SOURCES): Map<string, string[]> {
  const vues = new Set<string>()
  const out = new Map<string, string[]>()
  for (const s of sources) {
    const nouvelles = writingsOf(s).filter((x) => !vues.has(x))
    nouvelles.forEach((x) => vues.add(x))
    out.set(s.id, nouvelles)
  }
  return out
}
