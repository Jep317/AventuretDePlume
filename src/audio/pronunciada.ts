import { useSyncExternalStore } from 'react'
import { getState } from '../state/store'
import { isSpeaking } from './voice'
import type { Listener, MicState } from './listen'
import TARGETS from '../data/pronunciada-targets.json'
import { piegesOf } from '../data/lectures'

/**
 * Moteur expérimental Pronunciada (https://github.com/moglearn/pronunciada, Apache 2.0 ;
 * modèle ZIPA, CC BY 4.0, Zhu et al.). Il ne transcrit pas : il évalue la prononciation
 * d'un enregistrement par rapport au mot attendu, entièrement dans le navigateur.
 *
 * - Le paquet navigateur (WebAssembly, 13 Mo) est chargé depuis jsDelivr, seulement quand
 *   ce moteur est choisi. Le modèle (52 Mo) et le fichier du français sont téléchargés une fois
 *   depuis le dépôt Hugging Face du projet, puis gardés par le navigateur.
 * - La prononciation attendue de chaque mot est préparée à l'avance avec le paquet Python
 *   officiel (scripts/pronunciada-targets.py), comme le demande sa documentation.
 * - Décision : le `prob` du mot (probabilité qu'un correcteur accepte la prononciation),
 *   au seuil 0,5 et à la sévérité par défaut, comme le recommande la documentation (SCORES.md).
 *   Aucune tolérance n'est ajoutée par le jeu.
 */
export const PRONUNCIADA_VERSION = '1.4.0'
const PKG = `https://cdn.jsdelivr.net/npm/pronunciada@${PRONUNCIADA_VERSION}/index.mjs`
/** Seuil de la documentation : un mot est marqué faux quand son prob est sous 0,5 (réglable par le parent). */
export const PASS_PROB = 0.5
export const passProb = () => {
  const t = Number(getState().settings.pronThreshold)
  return Number.isFinite(t) && t > 0 && t < 1 ? t : PASS_PROB
}

interface WordScore {
  text: string
  prob: number
  omitted?: boolean
}
interface Scorer {
  score(samples: Float32Array, target: object): { prob: number; words: WordScore[] }
}
interface Pkg {
  createScorer(o: { lang: string; onProgress?: (p: { url: string; loaded: number; total: number }) => void }): Promise<Scorer>
  to16k(b: AudioBuffer): Promise<Float32Array>
}

const targets = (TARGETS as { targets: Record<string, object> }).targets
export const targetOf = (word: string): object | undefined => targets[word]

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
let scorer: Scorer | null = null
let loading: Promise<Scorer | null> | null = null

/** Charge Pronunciada (sans effet si c'est déjà fait ou en cours). */
export function loadPronunciada(): Promise<Scorer | null> {
  if (!pronunciadaSupported) {
    setStatus({ state: 'error', message: 'Ce navigateur ne permet pas d’utiliser Pronunciada ici.' })
    return Promise.resolve(null)
  }
  if (loading) return loading
  const progress = new Map<string, [number, number]>()
  setStatus({ state: 'loading', percent: 0 })
  loading = (async () => {
    try {
      pkg = (await import(/* @vite-ignore */ PKG)) as Pkg
      scorer = await pkg.createScorer({
        lang: 'fr',
        onProgress: ({ url, loaded, total }) => {
          progress.set(url, [loaded, total || 0])
          let l = 0
          let t = 0
          progress.forEach(([a, b]) => {
            l += a
            t += b
          })
          if (t > 0) setStatus({ state: 'loading', percent: Math.min(99, Math.round((100 * l) / t)) })
        },
      })
      setStatus({ state: 'ready' })
      return scorer
    } catch (e) {
      loading = null
      const msg = e instanceof Error ? e.message : String(e)
      setStatus({ state: 'error', message: `Pronunciada n’a pas pu se charger (${msg}).` })
      return null
    }
  })()
  return loading
}

export interface WordVerdict {
  ok: boolean
  /** prob du mot, 0 à 1 (affiché pour l'adulte). */
  prob: number
  omitted: boolean
  /** Détail par son attendu (prob de chaque son). */
  phones: { ipa: string; prob: number }[]
  /** Erreur proche qui explique mieux l'enregistrement que le mot attendu (le mot est alors refusé). */
  /** Erreur proche jugée plus probable ; `heard` = note du son ajouté (lettre muette prononcée). */
  rival?: { label: string; prob: number; heard?: number }
}

/** Résumé lisible pour l'adulte : note, détail par son, décision et erreur proche éventuelle. */
export function verdictText(v: WordVerdict, word: string): string {
  const sons = v.phones.map((p) => `${p.ipa} ${Math.round(p.prob * 100)}`).join(' · ')
  const why = v.omitted
    ? 'mot non entendu'
    : v.rival
      ? v.rival.heard !== undefined
        ? `refusé : « ${v.rival.label} » (son ajouté entendu à ${Math.round(v.rival.heard * 100)} %)`
        : `refusé : « ${v.rival.label} » obtient ${Math.round(v.rival.prob * 100)} %`
      : v.ok
        ? 'accepté'
        : 'refusé (sous le seuil)'
  return `« ${word} » ${Math.round(v.prob * 100)} % [${sons}] → ${why}`
}

// ─── Erreurs proches ───────────────────────────────────────────────
/**
 * La version navigateur de Pronunciada note les sons attendus, mais ne dit pas quel son a été dit
 * à la place, et un son en trop (« loupe » pour « loup ») ne fait presque pas baisser la note.
 * On fait donc noter le même enregistrement par rapport à des erreurs proches, construites à partir
 * de la prononciation attendue : lettre muette finale prononcée, et consonnes souvent confondues.
 * Si une erreur obtient une meilleure note que le mot attendu, le mot est refusé.
 */
type Phone = { ipa: string; nucleus?: boolean; alts?: unknown[]; tense?: null; length?: null }
type Target = { text: string; words: { text: string; syllables: { phones: Phone[] }[] }[] }

/**
 * Consonnes que les jeunes lecteurs confondent (dans les deux sens). Liste courte exprès :
 * chaque erreur testée relance le modèle (~1,5 s), d'où aussi le plafond MAX_RIVALS.
 */
const SWAPS: Record<string, string[]> = {
  b: ['v', 'p', 'd'],
  v: ['b', 'f'],
  p: ['b'],
  d: ['b', 't'],
  f: ['v'],
  t: ['d'],
}
const MAX_RIVALS = 4
/** Son d'une lettre muette finale si l'enfant la prononce. */
const SILENT: Record<string, string> = { s: 's', x: 's', z: 'z', t: 't', d: 'd', p: 'p', g: 'g' }

const phoneOf = (ipa: string): Phone => ({ ipa, nucleus: false, alts: [], tense: null, length: null })

export function rivalsOf(word: string, target: object): { label: string; target: object; silent?: boolean }[] {
  const t = target as Target
  const w = t.words?.[0]
  if (!w) return []
  const out: { label: string; target: object; silent?: boolean }[] = []
  const all = w.syllables.flatMap((sy, si) => sy.phones.map((ph, pi) => ({ ph, si, pi })))
  // Lettre muette finale prononcée
  const last = word
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .slice(-1)
  const extra = SILENT[last]
  if (extra && all.length && all[all.length - 1].ph.ipa !== extra) {
    const c = structuredClone(t)
    c.words[0].syllables[c.words[0].syllables.length - 1].phones.push(phoneOf(extra))
    out.push({ label: `${word} avec le ${last} prononcé`, target: c, silent: true })
  }
  // Mots pièges (PIEGES + autre mot de la paire) : toujours testés.
  for (const p of piegesOf(word)) {
    const pt = targetOf(p)
    if (pt) out.push({ label: p, target: pt })
  }
  const keep = Math.max(out.length, MAX_RIVALS)
  // Consonnes confondues
  for (const { ph, si, pi } of all)
    for (const to of SWAPS[ph.ipa] ?? []) {
      const c = structuredClone(t)
      c.words[0].syllables[si].phones[pi] = { ...phoneOf(to), nucleus: ph.nucleus }
      out.push({ label: `/${ph.ipa}/ dit /${to}/`, target: c })
    }
  return out.slice(0, keep)
}

const comparing = () => getState().settings.pronCompare !== false

/** Évalue un enregistrement (mono 16 kHz) par rapport au mot attendu. */
export function scoreWord(samples: Float32Array, word: string): WordVerdict | null {
  const t = targetOf(word)
  if (!scorer || !t) return null
  const r = scorer.score(samples, t)
  const w = r.words[0] as WordScore & { phones?: { ipa: string; prob: number }[] }
  if (!w) return null
  const omitted = !!w.omitted
  const v: WordVerdict = {
    ok: !omitted && w.prob >= passProb(),
    prob: w.prob,
    omitted,
    phones: (w.phones ?? []).map((p) => ({ ipa: p.ipa, prob: p.prob })),
  }
  // Erreurs proches : seulement si le mot passe (inutile de noter le reste).
  if (v.ok && comparing())
    for (const rv of rivalsOf(word, t)) {
      const rw = scorer.score(samples, rv.target).words[0] as (WordScore & { phones?: { prob: number }[] }) | undefined
      if (!rw || rw.omitted) continue
      if (rw.prob > w.prob) {
        v.rival = { label: rv.label, prob: rw.prob }
        break // une erreur plus probable suffit à refuser
      }
      // Lettre muette : la note globale bouge peu pour un son de plus, on regarde
      // directement si ce son ajouté a été entendu.
      const added = rv.silent ? rw.phones?.[rw.phones.length - 1]?.prob : undefined
      if (added !== undefined && added >= passProb()) {
        v.rival = { label: rv.label, prob: rw.prob, heard: added }
        break
      }
    }
  if (v.rival) v.ok = false
  return v
}

// ─── Enregistrement mot par mot ────────────────────────────────────
/**
 * Écoute le micro et découpe ce que dit l'enfant en morceaux (un morceau = de la voix
 * entre deux silences), passés à `onSegment` en mono 16 kHz. Rien n'est enregistré
 * pendant que Plume parle. Les morceaux trop courts (bruit) sont ignorés.
 */
export function listenPronunciada(onSegment: (samples16k: Float32Array) => void, onState: (s: MicState) => void): Listener {
  let active = true
  let enabled = true
  let stream: MediaStream | null = null
  let ctx: AudioContext | null = null
  let node: ScriptProcessorNode | null = null

  // Détection de la voix : niveau d'énergie au-dessus du bruit de fond.
  const FRAME = 2048
  let noise = 0.01
  let speaking = false
  let frames: Float32Array[] = []
  const pre: Float32Array[] = []
  let quiet = 0
  let voiced = 0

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
    ctx = new AudioContext()
    const src = ctx.createMediaStreamSource(stream)
    node = ctx.createScriptProcessor(FRAME, 1, 1)
    const rate = ctx.sampleRate
    const frameSec = FRAME / rate
    node.onaudioprocess = (e) => {
      const x = new Float32Array(e.inputBuffer.getChannelData(0))
      if (isSpeaking()) {
        speaking = false
        frames = []
        pre.length = 0
        return
      }
      let sum = 0
      for (let i = 0; i < x.length; i++) sum += x[i] * x[i]
      const rms = Math.sqrt(sum / x.length)
      const thr = Math.max(0.012, noise * 3)
      if (!speaking) {
        noise = noise * 0.95 + Math.min(rms, 0.05) * 0.05
        pre.push(x)
        if (pre.length > 4) pre.shift()
        if (rms > thr) {
          speaking = true
          frames = [...pre]
          quiet = 0
          voiced = 1
        }
        return
      }
      frames.push(x)
      if (rms > thr) {
        voiced++
        quiet = 0
      } else quiet++
      const long = frames.length * frameSec > 4
      if (quiet * frameSec > 0.6 || long) {
        const segment = frames
        speaking = false
        frames = []
        pre.length = 0
        if (voiced * frameSec >= 0.15) void emit(segment, rate)
      }
    }
    src.connect(node)
    node.connect(ctx.destination)
    if (ctx.state === 'suspended') await ctx.resume().catch(() => {})
    onState(ctx.state === 'running' ? 'listening' : 'tap')
  }

  async function emit(segment: Float32Array[], rate: number) {
    if (!pkg || !ctx) return
    const len = segment.reduce((n, f) => n + f.length, 0)
    const buf = ctx.createBuffer(1, len, rate)
    const ch = buf.getChannelData(0)
    let o = 0
    for (const f of segment) {
      ch.set(f, o)
      o += f.length
    }
    onSegment(await pkg.to16k(buf))
  }

  function stopAudio() {
    node?.disconnect()
    node = null
    void ctx?.close().catch(() => {})
    ctx = null
    stream?.getTracks().forEach((t) => t.stop())
    stream = null
    speaking = false
    frames = []
  }

  void start()
  return {
    stop() {
      active = false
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
