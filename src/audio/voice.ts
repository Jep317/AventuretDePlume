import { useSyncExternalStore } from 'react'
import { line, type LineId } from '../data/dialogues'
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

// ─── Lecture ───────────────────────────────────────────────────────
let token = 0
let currentAudio: HTMLAudioElement | null = null
let lastSpoken: (() => Promise<void>) | null = null

export function stopSpeaking() {
  token++
  synth?.cancel()
  currentAudio?.pause()
  currentAudio = null
  setSpeaking(false)
  if (advising) adviceEnd = performance.now()
  advising = false
}

/**
 * Conseil de Plume pendant la lecture : elle parle SANS couper le micro (isSpeaking reste faux),
 * pour que l'enfant puisse relire par-dessus. Le jeu arrête le conseil si la relecture est bonne.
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
    if (my === token) await sayOne(text, my)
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

function sayOne(text: string, my: number, rateFactor = 1): Promise<void> {
  return new Promise((resolve) => {
    if (!synth || my !== token || !text.trim()) return resolve()
    const { volume, rate } = getState().settings
    const u = new SpeechSynthesisUtterance(text)
    const v = pickVoice()
    if (v) u.voice = v
    u.lang = v?.lang ?? 'fr-FR'
    u.volume = volume
    u.rate = Math.max(0.4, Math.min(1.5, rate * rateFactor))
    u.pitch = 1.1
    let done = false
    const finish = () => {
      if (done) return
      done = true
      resolve()
    }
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

type Part = { text: string; rate?: number; audio?: string } | { pause: number }

let chain: Promise<void> = Promise.resolve()

/** Joue une suite de paroles. `queue` : attend la fin de ce qui est en cours au lieu de l'interrompre. */
function run(parts: Part[], queue = false): Promise<void> {
  let my: number
  if (!queue) {
    stopSpeaking()
    my = ++token
  } else my = token
  const job = async () => {
    if (my !== token) return
    setSpeaking(true)
    for (const p of parts) {
      if (my !== token) return
      if ('pause' in p) await wait(p.pause)
      else if (p.audio) await playAudio(p.audio, my)
      else await sayOne(p.text, my, p.rate)
    }
    if (my === token) setSpeaking(false)
  }
  // Petite attente : Chrome ignore parfois un speak() juste après cancel().
  chain = (queue ? chain : wait(60)).then(job)
  return chain
}

function remember(parts: Part[], queue = false) {
  lastSpoken = () => run(parts)
  return run(parts, queue)
}

/** Fait parler Plume avec une réplique centralisée. Renvoie le texte (pour la bulle). */
export function say(id: LineId, vars?: Record<string, string | number>, opts: { queue?: boolean } = {}): string {
  const text = line(id, vars)
  const rec = RECORDINGS[id]
  void remember([{ text, audio: rec }], opts.queue)
  return text
}

/** Fait parler Plume avec un texte libre (indices, noms de badges…). */
export function sayText(text: string, speech?: string, opts: { queue?: boolean } = {}) {
  void remember([{ text: speech ?? text }], opts.queue)
  return text
}

export function sayParts(parts: Part[]) {
  void remember(parts)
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
