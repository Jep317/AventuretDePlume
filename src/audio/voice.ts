import { COMPANION_BY_ID } from '../data/companions'
import { useSyncExternalStore } from 'react'
import { CRY_LINES, line as pickLine, type LineId } from '../data/dialogues'
import { cry } from './sfx'
import type { Word } from '../engine/types'
import { getState } from '../state/store'

/**
 * Voix de Plume.
 * Par défaut : synthèse vocale du navigateur (Web Speech API) en français.
 * Pour utiliser des enregistrements : renseigner RECORDINGS (identifiant de
 * réplique → URL d'un fichier audio) ou le champ `audio` d'un mot.
 * L'enregistrement est alors joué à la place de la synthèse.
 */
export const RECORDINGS: Partial<Record<LineId, string>> = {}

const synth: SpeechSynthesis | undefined = typeof window !== 'undefined' ? window.speechSynthesis : undefined

let voices: SpeechSynthesisVoice[] = []
const voiceListeners = new Set<() => void>()
function refreshVoices() {
  voices = synth?.getVoices() ?? []
  voiceListeners.forEach((l) => l())
}
if (synth) {
  refreshVoices()
  synth.addEventListener?.('voiceschanged', refreshVoices)
  // Certains navigateurs chargent les voix tardivement sans prévenir.
  setTimeout(refreshVoices, 500)
  setTimeout(refreshVoices, 2000)
}

export const speechSupported = !!synth

export function frenchVoices(): SpeechSynthesisVoice[] {
  return voices.filter((v) => v.lang.toLowerCase().replace('_', '-').startsWith('fr'))
}

export function useFrenchVoices() {
  return useSyncExternalStore(
    (l) => {
      voiceListeners.add(l)
      return () => voiceListeners.delete(l)
    },
    () => voices,
  ).filter((v) => v.lang.toLowerCase().replace('_', '-').startsWith('fr'))
}

/** Classement des voix : français de France, voix « naturelles » ou Google en premier. */
function score(v: SpeechSynthesisVoice) {
  const lang = v.lang.toLowerCase().replace('_', '-')
  let s = 0
  if (lang === 'fr-fr') s += 10
  if (/natural|neural|online|premium|enhanced/i.test(v.name)) s += 6
  if (/google/i.test(v.name)) s += 4
  if (/am[ée]lie|audrey|thomas|denise|julie|hortense|marie|eloise|vivienne/i.test(v.name)) s += 2
  if (v.localService) s += 1
  return s
}

export function pickVoice(): SpeechSynthesisVoice | null {
  const fr = frenchVoices()
  const wanted = getState().settings.voiceURI
  if (wanted) {
    const v = fr.find((x) => x.voiceURI === wanted)
    if (v) return v
  }
  return fr.sort((a, b) => score(b) - score(a))[0] ?? null
}

// ─── Indicateur « Plume parle » ────────────────────────────────────
let speaking = false
const speakListeners = new Set<() => void>()
function setSpeaking(v: boolean) {
  if (speaking === v) return
  speaking = v
  speakListeners.forEach((l) => l())
}
/** Être prévenu quand Plume commence ou arrête de parler (le micro se met en pause pendant ce temps). */
export function onSpeakingChange(l: (speaking: boolean) => void) {
  const f = () => l(speaking)
  speakListeners.add(f)
  return () => {
    speakListeners.delete(f)
  }
}
export const isSpeaking = () => speaking

export function useSpeaking() {
  return useSyncExternalStore(
    (l) => {
      speakListeners.add(l)
      return () => speakListeners.delete(l)
    },
    () => speaking,
  )
}

// ─── Ce que Plume dit, et quand (micro de lecture) ─────────────────
/**
 * Le micro de lecture peut rester ouvert pendant que Plume parle (l'enfant n'attend pas la fin de
 * la consigne), à condition de ne jamais prendre la voix de Plume pour celle de l'enfant. Il lui faut
 * donc savoir quand elle parle, ce qu'elle dit, et si elle dit l'élément à lire lui-même.
 */
export interface VoiceSpan {
  /** Début et fin (performance.now) ; fin = Infinity tant qu'elle parle. */
  start: number
  end: number
  /** Plume lit l'élément à lire (haut-parleur) : sa voix dit exactement ce qui est attendu. */
  model: boolean
  text: string
}
const spans: VoiceSpan[] = []
let openSpan: VoiceSpan | null = null
let lastVoiceEnd = -Infinity
function beginSpan(text: string, model: boolean) {
  endSpan()
  openSpan = { start: performance.now(), end: Infinity, model, text }
  spans.push(openSpan)
  if (spans.length > 12) spans.shift()
}
function endSpan() {
  if (!openSpan) return
  openSpan.end = lastVoiceEnd = performance.now()
  openSpan = null
}
/** Plume est en train de parler (consigne, rappel, conseil ou lecture de l'élément). */
export const voiceActive = () => !!openSpan
/** Fin de sa dernière parole (performance.now ; -Infinity si elle n'a encore rien dit). */
export const voiceEndedAt = () => lastVoiceEnd
/** … et elle lit l'élément à lire. */
export const voiceModel = () => !!openSpan?.model
/** Reste du son après la fin d'une parole (ms) : retard du haut-parleur, résonance de la pièce. */
export const VOICE_TAIL_MS = 300
/**
 * La voix de Plume peut-elle encore s'entendre ? Vrai pendant qu'elle parle et un instant après ;
 * et tant que le navigateur dit parler encore (une voix lente peut dépasser la durée prévue).
 */
export function voiceAudible(now = performance.now()) {
  return !!openSpan || now < lastVoiceEnd + VOICE_TAIL_MS || (!!synth?.speaking && now < lastVoiceEnd + 3000)
}
/** Ce que Plume a dit entre `from` et `to` (un morceau du micro) : rien, une parole, l'élément à lire. */
export function voiceOverlap(from: number, to = performance.now()): { any: boolean; model: boolean; text: string } {
  const hit = spans.filter((s) => s.start < to && s.end > from)
  return { any: hit.length > 0, model: hit.some((s) => s.model), text: hit.map((s) => s.text).join(' ') }
}

/** Début et fin réels de chaque parole (le son sort du haut-parleur), pour repérer si le micro l'entend. */
export type UtteranceEvent = { type: 'start' | 'end'; at: number }
const uttListeners = new Set<(e: UtteranceEvent) => void>()
export function onUtterance(l: (e: UtteranceEvent) => void) {
  uttListeners.add(l)
  return () => {
    uttListeners.delete(l)
  }
}
const emitUtt = (type: 'start' | 'end') => uttListeners.forEach((l) => l({ type, at: performance.now() }))

// ─── Lecture ───────────────────────────────────────────────────────
let token = 0
let currentAudio: HTMLAudioElement | null = null
let lastSpoken: (() => Promise<void>) | null = null

/** Fin de la parole en cours (synthèse) : appelée aussi quand on coupe Plume. */
let finishCurrent: (() => void) | null = null

export function stopSpeaking() {
  token++
  synth?.cancel()
  finishCurrent?.()
  currentAudio?.pause()
  currentAudio = null
  setSpeaking(false)
  endSpan()
  if (advising) adviceEnd = performance.now()
  advising = false
}

/**
 * Conseil de Plume pendant la lecture : `isSpeaking` reste faux. C'est le micro de lecture qui décide
 * (voiceAudible, audio/echo.ts) : il reste ouvert si l'appareil n'entend pas la voix de Plume, pour que
 * l'enfant puisse relire par-dessus. Le jeu arrête le conseil si la relecture est bonne.
 */
let advising = false
let adviceToken = -1
/** Fin du dernier conseil (performance.now) ; Infinity pendant qu'il est dit. */
let adviceEnd = -Infinity
export const isAdvising = () => advising
export const adviceEndedAt = () => (advising ? Infinity : adviceEnd)
export function sayAdvice(text: string) {
  stopSpeaking()
  const my = ++token
  adviceToken = my
  advising = true
  adviceEnd = Infinity
  lastSpoken = () => run([{ text }])
  const job = async () => {
    if (my === token) {
      beginSpan(text, false)
      await sayOne(text, my)
    }
    if (my === token) endSpan()
    if (adviceToken === my) {
      advising = false
      adviceEnd = performance.now()
    }
  }
  chain = wait(60).then(job)
  return text
}
/** Arrête le conseil en cours (seulement s'il s'agit bien d'un conseil). */
export function stopAdvice() {
  if (!advising) return
  stopSpeaking()
  adviceEnd = performance.now()
}

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms))

function playAudio(url: string, my: number): Promise<void> {
  return new Promise((resolve) => {
    if (my !== token) return resolve()
    const a = new Audio(url)
    a.volume = getState().settings.volume
    currentAudio = a
    a.onended = a.onerror = () => resolve()
    a.play().catch(() => resolve())
  })
}

export let keepAlive: SpeechSynthesisUtterance | null = null

function sayOne(text: string, my: number, rateFactor = 1, pitch = 1.1): Promise<void> {
  return new Promise((resolve) => {
    if (!synth || my !== token || !text.trim()) return resolve()
    const { volume, rate } = getState().settings
    const u = new SpeechSynthesisUtterance(text)
    const v = pickVoice()
    if (v) u.voice = v
    u.lang = v?.lang ?? 'fr-FR'
    u.volume = volume
    u.rate = Math.max(0.4, Math.min(1.5, rate * rateFactor))
    u.pitch = Math.max(0, Math.min(2, pitch))
    let done = false
    let started = false
    const finish = () => {
      if (done) return
      done = true
      if (finishCurrent === finish) finishCurrent = null
      if (started) emitUtt('end')
      resolve()
    }
    u.onstart = () => {
      if (done || started) return
      started = true
      emitUtt('start')
    }
    finishCurrent = finish
    u.onend = finish
    u.onerror = finish
    // Sécurité : certains navigateurs n'envoient jamais « onend ».
    const est = 1500 + (text.length * 90) / u.rate
    setTimeout(finish, est)
    // Garder une référence : sinon Chrome peut libérer l'énoncé et ne jamais signaler sa fin.
    keepAlive = u
    synth.speak(u)
  })
}

type Part = { text: string; rate?: number; pitch?: number; audio?: string } | { pause: number }

let chain: Promise<void> = Promise.resolve()

/** Joue une suite de paroles. `queue` : attend la fin de ce qui est en cours au lieu de l'interrompre. */
function run(parts: Part[], queue = false, model = false): Promise<void> {
  let my: number
  if (!queue) {
    stopSpeaking()
    my = ++token
  } else my = token
  const job = async () => {
    if (my !== token) return
    setSpeaking(true)
    beginSpan(parts.map((p) => ('text' in p ? p.text : '')).join(' '), model)
    for (const p of parts) {
      if (my !== token) return
      if ('pause' in p) await wait(p.pause)
      else if (p.audio) await playAudio(p.audio, my)
      else await sayOne(p.text, my, p.rate, p.pitch)
    }
    if (my === token) {
      setSpeaking(false)
      endSpan()
    }
  }
  // Petite attente : Chrome ignore parfois un speak() juste après cancel().
  chain = (queue ? chain : wait(60)).then(job)
  return chain
}

function remember(parts: Part[], queue = false, model = false) {
  lastSpoken = () => run(parts, false, model)
  return run(parts, queue, model)
}

/** Le compagnon choisi (Plume par défaut). */
function current() {
  return COMPANION_BY_ID[getState().companion] ?? COMPANION_BY_ID.owl
}

/** Une réplique dite par le compagnon choisi : ses variantes, son nom, ses accords. */
export function line(id: LineId, vars?: Record<string, string | number>): string {
  const who = current()
  return pickLine(id, { name: who.name, kind: who.kind, ...vars }, who.id, who.g)
}

/** Fait parler Plume avec une réplique centralisée. Renvoie le texte (pour la bulle). */
export function say(id: LineId, vars?: Record<string, string | number>, opts: { queue?: boolean } = {}): string {
  // Le compagnon choisi dit son nom et accorde ses répliques (enregistrements : seulement pour Plume).
  const who = current()
  const text = line(id, vars)
  const rec = who.id === 'owl' ? RECORDINGS[id] : undefined
  // Petit cri du compagnon avant certaines répliques (saluts, grandes joies).
  const withCry = !opts.queue && CRY_LINES.has(id) && cry(who.id)
  void remember(withCry ? [{ pause: 550 }, { text, audio: rec }] : [{ text, audio: rec }], opts.queue)
  return text
}

/** Fait parler Plume avec un texte libre (indices, noms de badges…). */
export function sayText(text: string, speech?: string, opts: { queue?: boolean } = {}) {
  void remember([{ text: speech ?? text }], opts.queue)
  return text
}

/** `model` : Plume lit l'élément à lire lui-même (le micro de lecture n'écoute alors jamais). */
export function sayParts(parts: Part[], opts: { model?: boolean } = {}) {
  void remember(parts, false, opts.model)
}

/** Fait parler un personnage avec sa propre voix : hauteur (0 à 2) et vitesse relative. */
export function sayAs(text: string, voix: { pitch?: number; rate?: number } = {}) {
  void remember([{ text, rate: voix.rate, pitch: voix.pitch }])
}

/** Prononce un mot de dictée (avec sa phrase d'exemple si activé). */
export function sayWord(word: Word, opts: { slow?: boolean; intro?: string } = {}) {
  const spoken = word.say ?? word.text
  const parts: Part[] = []
  if (opts.intro) parts.push({ text: opts.intro }, { pause: 250 })
  const r = opts.slow ? 0.6 : 0.85
  parts.push({ text: spoken, rate: r, audio: word.audio })
  if (getState().settings.sayContext && word.sentence && !opts.slow) {
    parts.push({ pause: 450 }, { text: word.sentence }, { pause: 450 }, { text: spoken, rate: r, audio: word.audio })
  }
  // Mot déjà au pluriel dans la liste : on le dit à chaque écoute (ce n'est pas un indice, c'est le mot demandé).
  if (word.plural) parts.push({ pause: 350 }, { text: line('plural') })
  void remember(parts)
}

/** Réécouter la dernière consigne. */
export function repeatLast() {
  if (lastSpoken) void lastSpoken()
}

export function setLast(fn: () => void) {
  lastSpoken = async () => fn()
}

const LETTER_NAMES: Record<string, string> = {
  a: 'a',
  e: 'e',
  é: 'é',
  è: 'è',
  ê: 'e accent circonflexe',
  ë: 'e tréma',
  à: 'a accent grave',
  â: 'a accent circonflexe',
  ç: 'c cédille',
  ù: 'u accent grave',
  û: 'u accent circonflexe',
  î: 'i accent circonflexe',
  ï: 'i tréma',
  ô: 'o accent circonflexe',
  œ: 'o e collés',
  "'": 'apostrophe',
  '-': 'trait d’union',
  ' ': 'espace',
  y: 'i grec',
  w: 'double v',
}

/**
 * Nom à prononcer pour une lettre. Toujours en minuscule : certaines voix
 * (Android notamment) lisent une capitale seule « I majuscule ».
 */
export function letterName(c: string): string {
  const k = c.toLowerCase()
  return LETTER_NAMES[k] ?? k
}

/** Dit le nom d'une lettre touchée (sans remplacer la dernière consigne à réécouter). */
export function sayLetter(c: string) {
  if (!getState().settings.sayLetters) return
  const saved = lastSpoken
  void run([{ text: letterName(c), rate: 1.1 }])
  lastSpoken = saved
}
