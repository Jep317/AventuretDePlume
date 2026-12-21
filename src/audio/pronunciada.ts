import { useSyncExternalStore } from 'react'
import { getState } from '../state/store'
import { onUtterance, voiceAudible, voiceModel } from './voice'
import { echo, echoState } from './echo'
import type { Listener, MicState } from './listen'
import TARGETS from '../data/pronunciada-targets.json'
import { piegesOf } from '../data/lectures'
import { Segmenter, type SegmentInfo } from './segmenter'
import { confused, type ConfuseOptions } from './confusions'
import { soundOutside, sustained, voicedTime } from './voicing'
import { findFault, fmtLlr, gains, LIMITS, type Fault } from './decide'

export { fmtLlr }

/**
 * Moteur expérimental Pronunciada (https://github.com/moglearn/pronunciada, Apache 2.0 ;
 * modèle ZIPA, CC BY 4.0, Zhu et al.). Il ne transcrit pas : il évalue la prononciation
 * d'un enregistrement par rapport au mot attendu, entièrement dans le navigateur.
 *
 * - Le paquet navigateur (WebAssembly, 13 Mo) est chargé depuis jsDelivr, seulement quand
 *   le micro de lecture est allumé. Le modèle (52 Mo) et le fichier du français sont téléchargés une fois
 *   depuis le dépôt Hugging Face du projet, puis gardés par le navigateur.
 * - La prononciation attendue de chaque mot est préparée à l'avance avec le paquet Python
 *   officiel (scripts/pronunciada-targets.py), comme le demande sa documentation.
 * - Décision : le `prob` du mot (probabilité qu'un correcteur accepte la prononciation),
 *   au seuil PASS_PROB (0,65, plus exigeant que le 0,5 de la documentation, SCORES.md), à la sévérité
 *   par défaut, puis comparaison aux erreurs proches (decide.ts), toujours active.
 */
export const PRONUNCIADA_VERSION = '1.4.0'
const PKG = `https://cdn.jsdelivr.net/npm/pronunciada@${PRONUNCIADA_VERSION}/index.mjs`
/**
 * Seuil d'acceptation d'un mot : prob ≥ 0,65 (choix de Jérémie, 20/12, après ses essais ; la documentation
 * conseille 0,5). Fixe : plus de réglage parent.
 */
export const PASS_PROB = 0.65
/** Banc d'essai seulement (bench/run.ts) : autre seuil, ou sans comparaison aux erreurs proches. */
export const benchTuning: { pass?: number; compare?: boolean } = {}
export const passProb = () => benchTuning.pass ?? PASS_PROB
/** Comparaison aux erreurs proches : toujours active dans le jeu (choix de Jérémie, 20/12). */
export const comparing = () => benchTuning.compare ?? true

export interface PhoneScore {
  ipa: string
  prob: number
  /** Indice « son présent plutôt qu'absent » (log-vraisemblance). */
  llr_del?: number
  /** Indice « ce son plutôt que le meilleur autre son » (0 = c'est bien lui, très négatif = un autre). */
  llr_sub?: number
  start?: number
  end?: number
}
export interface WordScore {
  text: string
  prob: number
  omitted?: boolean
  /** Début et fin du mot dans l'enregistrement (secondes). */
  start?: number
  end?: number
  phones?: PhoneScore[]
}
export interface SentenceScore {
  prob: number
  words: WordScore[]
}
interface Scorer {
  score(samples: Float32Array, target: object): SentenceScore
}
interface Pkg {
  createScorer(o: { lang: string; onProgress?: (p: { url: string; loaded: number; total: number }) => void }): Promise<Scorer>
  to16k(b: AudioBuffer): Promise<Float32Array>
}

const targets = (TARGETS as { targets: Record<string, object> }).targets
/** Cibles en plus pour le banc d'essai (phrases de vraies voix) : jamais dans le jeu. */
const extraTargets = new Map<string, object>()
export const addBenchTargets = (more: Record<string, object>) => Object.entries(more).forEach(([k, v]) => extraTargets.set(k, v))
export const targetOf = (word: string): object | undefined => targets[word] ?? extraTargets.get(word)

/** Page servie dans l'aperçu claude.ai : micro et téléchargements extérieurs y sont refusés. */
const inArtifact = typeof window !== 'undefined' && !!(window as unknown as { claude?: { use?: unknown } }).claude?.use

export const pronunciadaSupported =
  typeof window !== 'undefined' &&
  !inArtifact &&
  typeof WebAssembly === 'object' &&
  !!navigator.mediaDevices?.getUserMedia &&
  typeof AudioContext !== 'undefined'

// ─── Chargement (une seule fois, état partagé) ─────────────────────
export type EngineStatus =
  | { state: 'idle' }
  | { state: 'loading'; percent: number }
  | { state: 'ready' }
  | { state: 'error'; message: string }

let status: EngineStatus = { state: 'idle' }
const statusListeners = new Set<() => void>()
function setStatus(s: EngineStatus) {
  status = s
  statusListeners.forEach((l) => l())
}
export function usePronunciadaStatus() {
  return useSyncExternalStore(
    (l) => {
      statusListeners.add(l)
      return () => statusListeners.delete(l)
    },
    () => status,
  )
}

let pkg: Pkg | null = null
/** Seulement pour les tests navigateur (window.__pronMainThread) : modèle sur la page même. */
let mainScorer: Scorer | null = null
/**
 * Fils d'analyse prêts. Un deuxième est ouvert en plus sur les appareils qui ont assez de cœurs :
 * les deux analyses d'un mot (mot exact, mot avec confusions) tournent alors en même temps.
 */
const pool: { w: Worker; load: number }[] = []
let ready = false
let loading: Promise<boolean> | null = null
let lastMs = 0
/** Durée de la dernière analyse (ms), pour régler le rythme et l'afficher au parent. */
export const lastAnalysisMs = () => lastMs
/** Nombre de fils d'analyse prêts (affiché au parent). */
export const analysisThreads = () => (mainScorer ? 1 : pool.length)

/**
 * Le modèle tourne dans un « worker » (un fil à part) : une analyse ne bloque ni l'écran
 * ni l'écoute du micro, ce qui permet d'analyser une phrase pendant que l'enfant la lit.
 */
const WORKER_CODE = `
let scorer = null
onmessage = async (e) => {
  const m = e.data
  try {
    if (m.type === 'load') {
      const P = await import(m.url)
      scorer = await P.createScorer({ lang: 'fr', onProgress: (p) => postMessage({ type: 'progress', url: p.url, loaded: p.loaded, total: p.total }) })
      postMessage({ type: 'ready' })
    } else if (m.type === 'score') {
      const t0 = performance.now()
      const out = m.targets.map((t) => scorer.score(m.samples, t))
      postMessage({ type: 'result', id: m.id, out, ms: performance.now() - t0 })
    }
  } catch (err) {
    postMessage({ type: m.type === 'load' ? 'load-error' : 'error', id: m.id, message: String((err && err.message) || err) })
  }
}`

let nextId = 1
const waiting = new Map<number, { ok: (r: SentenceScore[]) => void; ko: (e: Error) => void }>()

/** Ouvre un fil d'analyse et y charge le modèle (gardé par le navigateur après le premier téléchargement). */
function openWorker(onProgress?: (p: { url: string; loaded: number; total: number }) => void): Promise<Worker> {
  const url = URL.createObjectURL(new Blob([WORKER_CODE], { type: 'text/javascript' }))
  const w = new Worker(url, { type: 'module' })
  return new Promise<Worker>((resolve, reject) => {
    w.onerror = (e) => {
      w.terminate()
      reject(new Error(e.message || 'worker'))
    }
    w.onmessage = (e) => {
      const m = e.data
      if (m.type === 'progress') onProgress?.(m)
      else if (m.type === 'ready') resolve(w)
      else if (m.type === 'load-error') {
        w.terminate()
        reject(new Error(m.message))
      } else if (m.type === 'result' || m.type === 'error') {
        const p = waiting.get(m.id)
        waiting.delete(m.id)
        if (m.type === 'result') p?.ok(m.out)
        else p?.ko(new Error(m.message))
      }
    }
    w.postMessage({ type: 'load', url: PKG })
  })
}

/** Charge Pronunciada (sans effet si c'est déjà fait ou en cours). */
export function loadPronunciada(): Promise<boolean> {
  if (!pronunciadaSupported) {
    setStatus({ state: 'error', message: 'Ce navigateur ne permet pas d’utiliser Pronunciada ici.' })
    return Promise.resolve(false)
  }
  if (loading) return loading
  const progress = new Map<string, [number, number]>()
  const onProgress = ({ url, loaded, total }: { url: string; loaded: number; total: number }) => {
    progress.set(url, [loaded, total || 0])
    let l = 0
    let t = 0
    progress.forEach(([a, b]) => {
      l += a
      t += b
    })
    if (t > 0) setStatus({ state: 'loading', percent: Math.min(99, Math.round((100 * l) / t)) })
  }
  setStatus({ state: 'loading', percent: 0 })
  const fail = (e: unknown) => {
    loading = null
    pool.splice(0).forEach((x) => x.w.terminate())
    const msg = e instanceof Error ? e.message : String(e)
    setStatus({ state: 'error', message: `Pronunciada n’a pas pu se charger (${msg}).` })
    return false
  }
  loading = (async () => {
    try {
      // Sur la page : seulement la conversion du son en 16 kHz (le modèle n'y est pas chargé).
      pkg = (await import(/* @vite-ignore */ PKG)) as Pkg
      const flags = window as unknown as { __pronMainThread?: boolean; __pronOneThread?: boolean }
      if (flags.__pronMainThread) {
        mainScorer = await pkg.createScorer({ lang: 'fr', onProgress })
      } else {
        pool.push({ w: await openWorker(onProgress), load: 0 })
        // Deuxième fil en arrière-plan (le modèle vient du cache) : sans lui, tout marche, moins vite.
        if (!flags.__pronOneThread && (navigator.hardwareConcurrency ?? 2) >= 4)
          void openWorker()
            .then((w) => pool.push({ w, load: 0 }))
            .catch(() => {})
      }
      ready = true
      setStatus({ state: 'ready' })
      return true
    } catch (e) {
      return fail(e)
    }
  })()
  return loading
}

export const pronunciadaReady = () => ready

/**
 * Banc d'essai (Node, dossier bench/) : le modèle est fourni de l'extérieur, sans navigateur.
 * Toute la décision du jeu (scoreWord, phrases) tourne alors telle quelle sur des enregistrements.
 */
let benchScore: ((samples: Float32Array, targets: object[]) => SentenceScore[] | Promise<SentenceScore[]>) | null = null
export function useBenchScorer(score: typeof benchScore) {
  benchScore = score
  ready = !!score
}

/**
 * Note un enregistrement (mono 16 kHz) par rapport à une ou plusieurs cibles. Avec deux fils
 * d'analyse, les cibles sont partagées entre eux et notées en même temps.
 */
export function scoreAll(samples: Float32Array, targets: object[]): Promise<SentenceScore[]> {
  if (!ready) return Promise.reject(new Error('Pronunciada n’est pas chargé'))
  if (benchScore) return Promise.resolve(benchScore(samples, targets))
  const t0 = performance.now()
  if (mainScorer) {
    const out = targets.map((t) => mainScorer!.score(samples, t))
    lastMs = Math.round(performance.now() - t0)
    return Promise.resolve(out)
  }
  const send = (slot: (typeof pool)[number], part: object[]) =>
    new Promise<SentenceScore[]>((ok, ko) => {
      const id = nextId++
      slot.load += part.length
      const done = () => (slot.load -= part.length)
      waiting.set(id, { ok: (r) => (done(), ok(r)), ko: (e) => (done(), ko(e)) })
      slot.w.postMessage({ type: 'score', id, samples, targets: part })
    })
  // Chaque cible va au fil le moins chargé.
  const parts = pool.map(() => [] as number[])
  const loads = pool.map((x) => x.load)
  targets.forEach((_, k) => {
    const j = loads.indexOf(Math.min(...loads))
    parts[j].push(k)
    loads[j]++
  })
  return Promise.all(parts.map((idx, j) => (idx.length ? send(pool[j], idx.map((k) => targets[k])) : Promise.resolve([])))).then((rs) => {
    const out: SentenceScore[] = new Array(targets.length)
    parts.forEach((idx, j) => idx.forEach((k, n) => (out[k] = rs[j][n])))
    lastMs = Math.round(performance.now() - t0)
    return out
  })
}

export interface WordVerdict {
  ok: boolean
  /** prob du mot, 0 à 1 (affiché pour l'adulte). */
  prob: number
  omitted: boolean
  /** Détail par son attendu : note, et écart « confusion contre son attendu » (voir decide.ts). */
  phones: { ipa: string; prob: number; gain?: number; del?: number; other?: number; versus?: string }[]
  /** Erreur trouvée (le mot est alors refusé) : son oublié, confondu, lettre muette prononcée, mot piège. */
  fault?: Fault
  /** Mot piège reconnu à la place (autre mot de la paire : « boule » lu pour « poule »). */
  trap?: string
  /** Indice de la lettre muette (son ajouté), même quand le mot est accepté. */
  extra?: number
  /** Note du son de la lettre muette quand il est obligatoire (0 à 1). */
  extraForced?: number
  /** Mesures contre le bruit : durée du mot reconnu, son net en dehors du mot, plus long son tenu (s). */
  sound?: { word: number; outside: number; held: number }
}

/** Résumé lisible pour l'adulte : note, détail par son, décision et erreur éventuelle. */
export function verdictText(v: WordVerdict, word: string): string {
  const sons = v.phones.map((p) => `${p.ipa} ${Math.round(p.prob * 100)}${p.gain === undefined ? '' : p.versus ? (p.gain >= -2.5 ? ` (contre ${p.versus} ${fmtLlr(p.gain)})` : '') : p.gain >= 1 ? ` (écart ${fmtLlr(p.gain)})` : ''}`).join(' · ')
  const why = v.omitted ? 'mot non entendu' : v.fault ? `refusé : ${v.fault.label}` : v.ok ? 'accepté' : 'refusé (sous le seuil)'
  const extra = v.extra !== undefined && !v.fault ? ` · lettre muette ${fmtLlr(v.extra)}` : ''
  return `« ${word} » ${Math.round(v.prob * 100)} % [${sons}] → ${why}${extra}`
}

// ─── Erreurs proches ───────────────────────────────────────────────
/**
 * La version navigateur de Pronunciada note les sons attendus, mais ne dit pas quel son a été dit
 * à la place, et un son en trop (« loupe » pour « loup ») ne fait presque pas baisser la note.
 * Le même enregistrement est donc noté deux fois : contre le mot exact, et contre le mot « avec
 * confusions » (confusions.ts). La comparaison des deux (decide.ts) dit si un son a été confondu,
 * oublié, ou si la lettre muette a été prononcée.
 */
export type Phone = { ipa: string; nucleus?: boolean; alts?: unknown[]; tense?: null; length?: null }
export type TWord = { text: string; char_span?: [number, number]; syllables: { phones: Phone[] }[] }
export type Target = { text: string; words: TWord[] }

const plain = (w: string) =>
  w
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/^.*[’']/, '') // « d’Idrissa » -> « idrissa »

/** Cible faite de ces mots (texte et positions recalculés). */
export function buildTarget(base: object, words: TWord[]): Target {
  let at = 0
  const ws = words.map((w) => {
    const span: [number, number] = [at, at + w.text.length]
    at += w.text.length + 1
    return { ...w, char_span: span }
  })
  return { ...(base as Target), text: ws.map((w) => w.text).join(' '), words: ws }
}


const phonesOf = (w: TWord) => w.syllables.flatMap((sy) => sy.phones)

/** Mots pièges d'un mot (PIEGES + autre mot de sa paire), avec leur prononciation. */
export function trapsOf(text: string): { label: string; word: TWord }[] {
  const out: { label: string; word: TWord }[] = []
  for (const p of piegesOf(plain(text))) {
    const pw = (targetOf(p) as Target | undefined)?.words?.[0]
    if (pw) out.push({ label: p, word: pw })
  }
  return out
}

/**
 * Le mot « avec confusions » et ses pièges : ceux de même longueur (poule / boule) sont jugés son
 * par son dans la même analyse ; les autres (trou / trois) ont besoin d'une analyse à eux.
 */
export function confuseWord(text: string, w: TWord, opts: ConfuseOptions = {}) {
  const traps = trapsOf(text)
  const n = phonesOf(w).length
  const same = traps.filter((t) => phonesOf(t.word).length === n)
  const other = traps.filter((t) => phonesOf(t.word).length !== n)
  return { cf: confused(w, { ...opts, traps: same.map((t) => t.word) }), same, other }
}

/** Le piège de même longueur qui diffère du mot à la place du son en cause (« boule » si /p/ est confondu). */
export function trapAt(w: TWord, same: { label: string; word: TWord }[], slot: number | undefined): string | undefined {
  if (slot === undefined) return undefined
  const exp = phonesOf(w)[slot]?.ipa
  return same.find((t) => phonesOf(t.word)[slot]?.ipa !== exp)?.label
}

/** Son tenu minimal (s, à moins de 9 dB du plus fort) : en dessous, clic ou choc plutôt qu'une voix. */
export const MIN_HELD = 0.055
/** Son net en dehors du mot reconnu : au-delà (s), le morceau contient surtout autre chose. */
export const MAX_OUTSIDE = 0.7
/**
 * Mot très bien noté : le garde-fou « bruit sec » est desserré (0,025 s au lieu de 0,055 s). Deux
 * vraies voix sur 90 ont un son tenu très court (« frite » 0,03 s, « important » 0,05 s) avec une note
 * de 98-99 % ; les bruits qui ressemblent à un mot plafonnent vers 80-87 %.
 */
export const SURE_PROB = 0.9
export const MIN_HELD_SURE = 0.025
/**
 * Mot très bien noté : on tolère plus de son autour (2 s). Jérémie (20/12) : « ballon » lu à 97 %
 * refusé pour 1,34 s de son hors du mot (bruit de fond, voix autour). Les bruits qui ressemblent
 * à un mot plafonnent vers 80-87 %, sous SURE_PROB : pour eux la limite reste 0,7 s.
 */
export const MAX_OUTSIDE_SURE = 2
export function noiseFault(m: { word: number; outside: number; held: number }, phones: number, prob = 0): string | null {
  const s = (x: number) => x.toFixed(2).replace('.', ',')
  if (m.held < (prob < SURE_PROB ? MIN_HELD : MIN_HELD_SURE)) return `bruit sec, pas de voix tenue (${s(m.held)} s)`
  if (m.outside > Math.max(prob < SURE_PROB ? MAX_OUTSIDE : MAX_OUTSIDE_SURE, 1.5 * m.word)) return `autre chose dans le morceau (${s(m.outside)} s de son hors du mot)`
  if (m.word > 0.9 * phones + 0.5) return `mot bien trop long (${s(m.word)} s)`
  return null
}

/** Un piège de longueur différente gagne s'il obtient nettement une meilleure note que le mot. */
export const TRAP_MARGIN = 0.03
/** Voix chantée (voicing.ts, voicedTime) sous laquelle un morceau de mot est un bruit. */
export const MIN_VOICED_TIME = 0.12

/**
 * Le morceau sans ses silences : 0,1 s gardé avant la voix, 0,25 s après. Un mot court est noté
 * par Pronunciada après six phrases d'élan : chaque dixième de seconde en moins compte six fois.
 */
export function trimSilence(x: Float32Array, rate = 16000): Float32Array {
  const F = Math.round(rate * 0.02)
  const e: number[] = []
  for (let i = 0; i + F <= x.length; i += F) {
    let s = 0
    for (let k = 0; k < F; k++) s += x[i + k] * x[i + k]
    e.push(Math.sqrt(s / F))
  }
  if (!e.length) return x
  const top = Math.max(...e)
  // Voix : au-dessus de 4 % du niveau le plus fort (-28 dB), et d'un plancher absolu.
  const thr = Math.max(top * 0.04, 0.002)
  let a = e.findIndex((v) => v > thr)
  if (a < 0) return x
  let b = e.length - 1
  while (b > a && e[b] <= thr) b--
  a = Math.max(0, a * F - Math.round(rate * 0.1))
  const end = Math.min(x.length, (b + 1) * F + Math.round(rate * 0.25))
  return a === 0 && end === x.length ? x : x.slice(a, end)
}

/**
 * Évalue un enregistrement (mono 16 kHz) par rapport au mot attendu : deux analyses du même son
 * (mot exact, mot avec confusions), en même temps quand l'appareil a deux fils d'analyse.
 * Décision : note du mot au seuil (comme le conseille la documentation), puis erreurs (decide.ts).
 */
/** Le mot « avec confusions » où le son de la lettre muette (les `n` derniers sons) n'est plus facultatif. */
function withExtraForced(w: TWord, n: number): TWord {
  const c = structuredClone(w)
  const ph = c.syllables[c.syllables.length - 1].phones
  for (const p of ph.slice(-n)) p.alts = ((p.alts ?? []) as [string, number][]).filter((a) => a[0] !== '')
  return c
}

/**
 * `retry` : le même mot vient d'être refusé (consonnes qui claquent plus tolérées, voir decide.ts).
 */
export async function scoreWord(samples: Float32Array, word: string, opts: { retry?: boolean } = {}): Promise<WordVerdict | null> {
  const t = targetOf(word) as Target | undefined
  if (!ready || !t) return null
  const w = t.words[0]
  const x = trimSilence(samples)
  // Grincement, toux, souffle : presque pas de voix chantée. Ni analysé, ni validé, ni compté comme essai raté.
  const voiced = voicedTime(x)
  if (voiced < MIN_VOICED_TIME)
    return { ok: false, prob: 0, omitted: false, phones: [], fault: { kind: 'bruit', label: `pas de voix (${voiced.toFixed(2).replace('.', ',')} s de voix chantée)`, llr: 0 } }
  const cmp = comparing()
  const { cf, same, other } = confuseWord(word, w, { contrast: true })
  // Lettre muette, 2e regard : le mot avec ce son obligatoire (le son facultatif de B le voit mal sur une
  // voix d'enfant : « bras » dit « brasse » donnait +0,1). Dernière cible, pour garder l'ordre des autres.
  const forced = cmp && cf.extra ? buildTarget(t, [withExtraForced(cf.word, cf.extra)]) : undefined
  const more = cmp ? [buildTarget(t, [cf.word]), ...other.map((o) => buildTarget(t, [{ ...structuredClone(o.word), text: w.text }])), ...(forced ? [forced] : [])] : []
  let rs: SentenceScore[]
  if (analysisThreads() >= 2 || !more.length) rs = await scoreAll(x, [t, ...more])
  else {
    // Un seul fil d'analyse : le mot exact d'abord ; sous le seuil, inutile de chercher plus loin.
    rs = await scoreAll(x, [t])
    const first = rs[0]?.words[0]
    if (first && !first.omitted && first.prob >= passProb()) rs.push(...(await scoreAll(x, more)))
  }
  const a = rs[0]?.words[0]
  if (!a) return null
  const omitted = !!a.omitted
  const v: WordVerdict = {
    ok: !omitted && a.prob >= passProb(),
    prob: a.prob,
    omitted,
    phones: (a.phones ?? []).map((p) => ({ ipa: p.ipa, prob: p.prob, del: p.llr_del })),
  }
  const b = cmp ? rs[1]?.words[0] : undefined
  if (b) {
    const g = gains(a, b)
    v.phones.forEach((p, i) => ((p.gain = g[i]), (p.other = b.phones?.[i]?.llr_sub), cf.contrast[i] && (p.versus = cf.confusions[i][0])))
    const ex = b.phones?.[v.phones.length]?.llr_del
    if (cf.extra && typeof ex === 'number') v.extra = ex
    const fw = forced ? rs[more.length]?.words[0] : undefined
    const fp = fw?.phones?.[v.phones.length]?.prob
    if (fw && !fw.omitted && typeof fp === 'number') v.extraForced = fp
  }
  // Bruit ou autre chose : pas de son tenu (clavier, chocs), ou beaucoup de son en dehors du mot reconnu.
  if (!omitted && typeof a.start === 'number' && typeof a.end === 'number') {
    v.sound = { word: a.end - a.start, outside: soundOutside(x, a.start, a.end), held: sustained(x)[1] }
    const why = noiseFault(v.sound, v.phones.length, v.prob)
    if (v.ok && why) {
      v.fault = { kind: 'bruit', label: why, llr: 0 }
      v.ok = false
      return v
    }
  }
  if (!cmp) return v
  // Le mot de la paire est-il mieux reconnu ? (rappel « regarde bien », même si le mot est sous le seuil)
  let fault = omitted ? null : findFault(a, b, cf, LIMITS.word, { retry: opts.retry })
  if (!fault && !omitted && v.extraForced !== undefined && v.extraForced >= LIMITS.word.extraForced)
    fault = { kind: 'ajout', label: `${cf.extraLabels[0]} prononcé (${Math.round(v.extraForced * 100)} % quand on le cherche)`, llr: v.extraForced }
  if (fault) {
    const trap = fault.kind === 'confusion' ? trapAt(w, same, fault.slot) : undefined
    if (trap) v.trap = trap
    if (v.ok) v.fault = trap ? { ...fault, kind: 'piege', label: `plus proche de « ${trap} » (${fault.label})` } : fault
  }
  other.forEach((o, j) => {
    const ow = rs[2 + j]?.words[0]
    if (!ow || ow.omitted || ow.prob <= a.prob + TRAP_MARGIN || ow.prob < passProb()) return
    v.trap ??= o.label
    if (v.ok && !v.fault) v.fault = { kind: 'piege', label: `plus proche de « ${o.label} » (${Math.round(ow.prob * 100)} %)`, llr: ow.prob - a.prob }
  })
  if (v.fault) v.ok = false
  return v
}

// ─── Enregistrement mot par mot ────────────────────────────────────
/**
 * Écoute le micro et découpe ce que dit l'enfant en morceaux (un morceau = de la voix
 * entre deux silences), passés à `onSegment` en mono 16 kHz. Pendant que Plume parle, rien n'est
 * enregistré si le micro entend sa voix (micWaitsForPlume). Les morceaux trop courts (bruit) sont ignorés.
 */
export interface ListenOptions {
  /** Silence (s) qui termine un morceau : court pour un mot, plus long pour une phrase. */
  endSilence?: number
  /** Durée maximale d'un morceau (s). */
  maxSec?: number
  /** Appelé pendant la lecture avec tout le morceau en cours (analyse progressive d'une phrase). */
  onPartial?: (samples16k: Float32Array) => void
  /** Intervalle minimal entre deux appels de onPartial (s). */
  partialEvery?: number
  /** Une voix commence (nouveau morceau). */
  onStart?: () => void
}

/**
 * Diagnostic du micro pour l'adulte (téléphone : « rien n'est traité ») : ce que reçoit
 * vraiment le jeu. Niveau = volume du son reçu, seuil = niveau à dépasser pour une voix.
 */
export const micDiag = { state: '', frames: 0, level: 0, peak: 0, thr: 0, segments: 0, short: 0, zero: 0 }
const ECHO_TEXT = { unknown: 'pas encore mesuré', yes: 'oui (il attend qu’elle ait fini)', no: 'non (il reste ouvert)' }

/**
 * Le micro attend-il que Plume se taise ? Oui si elle lit l'élément à lire, ou si le micro entend sa
 * voix (ou qu'on ne le sait pas encore) : voir echo.ts. Sinon il reste ouvert pendant qu'elle parle.
 */
/** Dernier micro ouvert : s'il change, la mesure de l'écho est à refaire. */
let lastMic: string | undefined
export const micWaitsForPlume = () => voiceAudible() && (voiceModel() || echoState() !== 'no')
export function micDiagText(): string {
  const d = micDiag
  if (!d.frames) return `micro : aucun son reçu${d.state ? ` (audio ${d.state})` : ''}`
  const f = (x: number) => x.toFixed(3).replace('.', ',')
  return `micro : niveau ${f(d.level)} (max ${f(d.peak)}, seuil ${f(d.thr)}) · morceaux ${d.segments}${d.short ? `, trop courts ${d.short}` : ''}${
    d.zero > 20 && d.peak === 0 ? ' · son muet (micro pris par une autre appli ?)' : ''
  } · le micro entend Plume : ${ECHO_TEXT[echoState()]}`
}

/** Le découpage garde un peu de son d'avant la voix (PRE_FRAMES de segmenter.ts, environ 0,17 s). */
const SEG_LEAD_MS = 200
/** Début et fin du son d'un morceau (performance.now), pour savoir si Plume parlait pendant ce temps. */
export interface SegmentTimes {
  startAt: number
  endAt: number
}

export function listenPronunciada(
  onSegment: (samples16k: Float32Array, info: SegmentInfo, times: SegmentTimes) => void,
  onState: (s: MicState) => void,
  opts: ListenOptions = {},
): Listener {
  let active = true
  let enabled = true
  let stream: MediaStream | null = null
  let ctx: AudioContext | null = null
  let node: ScriptProcessorNode | null = null
  let seg: Segmenter | null = null
  let segStart = 0
  /** Dernier instant où le micro attendait Plume : un morceau ne contient aucun son d'avant. */
  let waitedUntil = 0
  // Début et fin de chaque parole de Plume : sert à mesurer si le micro l'entend (echo.ts).
  const unsubVoice = onUtterance((e) => (e.type === 'start' ? echo.utterStart(e.at) : echo.utterEnd(e.at)))

  async function start() {
    if (!active || !enabled || ctx) return
    onState('starting')
    try {
      const id = getState().settings.micId
      stream = await navigator.mediaDevices.getUserMedia({
        audio: { ...(id ? { deviceId: { exact: id } } : {}), echoCancellation: true, noiseSuppression: true, channelCount: 1 },
      })
    } catch (e) {
      onState((e as { name?: string })?.name === 'NotAllowedError' ? 'denied' : 'unsupported')
      return
    }
    if (!active || !enabled) return stopAudio()
    // Autre micro que la dernière fois : la mesure de l'écho est à refaire.
    const micNow = stream.getAudioTracks()[0]?.getSettings?.().deviceId ?? ''
    if (lastMic !== undefined && lastMic !== micNow) echo.reset()
    lastMic = micNow
    ctx = new AudioContext()
    const src = ctx.createMediaStreamSource(stream)
    node = ctx.createScriptProcessor(2048, 1, 1)
    const rate = ctx.sampleRate
    micDiag.state = ctx.state
    // Le téléphone peut couper l'audio de la page (appel, autre appli) : on le signale.
    ctx.onstatechange = () => {
      if (!ctx) return
      micDiag.state = ctx.state
      if (ctx.state === 'suspended' && active && enabled) onState('tap')
    }
    // Détection de la voix (niveau au-dessus du bruit de fond) : voir segmenter.ts.
    seg = new Segmenter(rate, opts, {
      segment: (frames, info) => {
        micDiag.segments++
        // Heures prises ici : la conversion du son est asynchrone, un autre morceau peut commencer entre-temps.
        const times = { startAt: Math.max(segStart - SEG_LEAD_MS, waitedUntil), endAt: performance.now() }
        void emit(frames, rate, (x) => onSegment(x, info, times))
      },
      partial: opts.onPartial ? (frames) => void emit(frames, rate, opts.onPartial!) : undefined,
      start: () => {
        segStart = performance.now()
        opts.onStart?.()
      },
      short: () => void micDiag.short++,
    })
    node.onaudioprocess = (e) => {
      const x = new Float32Array(e.inputBuffer.getChannelData(0))
      micDiag.frames++
      if (!seg) return
      let sum = 0
      for (let i = 0; i < x.length; i++) sum += x[i] * x[i]
      const rms = Math.sqrt(sum / x.length)
      const thr = seg.threshold()
      micDiag.level = rms
      micDiag.thr = thr
      if (rms > micDiag.peak) micDiag.peak = rms
      if (rms === 0) micDiag.zero++
      echo.frame(performance.now(), rms, thr)
      // Plume parle et le micro l'entend (ou elle lit l'élément) : ce qui est en cours est jeté.
      if (micWaitsForPlume()) {
        waitedUntil = performance.now()
        seg.reset()
      } else seg.push(x)
    }
    src.connect(node)
    node.connect(ctx.destination)
    if (ctx.state === 'suspended') await ctx.resume().catch(() => {})
    onState(ctx.state === 'running' ? 'listening' : 'tap')
  }

  async function emit(segment: Float32Array[], rate: number, to: (x: Float32Array) => void) {
    if (!pkg || !ctx) return
    const len = segment.reduce((n, f) => n + f.length, 0)
    const buf = ctx.createBuffer(1, len, rate)
    const ch = buf.getChannelData(0)
    let o = 0
    for (const f of segment) {
      ch.set(f, o)
      o += f.length
    }
    to(await pkg.to16k(buf))
  }

  function stopAudio() {
    node?.disconnect()
    node = null
    void ctx?.close().catch(() => {})
    ctx = null
    stream?.getTracks().forEach((t) => t.stop())
    stream = null
    seg = null
  }

  void start()
  return {
    stop() {
      active = false
      unsubVoice()
      stopAudio()
    },
    setEnabled(on) {
      enabled = on
      if (on) void start()
      else {
        stopAudio()
        onState('off')
      }
    },
    tap() {
      // Certains navigateurs n'ouvrent le son qu'après un toucher.
      if (ctx?.state === 'suspended') void ctx.resume().then(() => onState('listening'))
      else void start()
    },
  }
}
