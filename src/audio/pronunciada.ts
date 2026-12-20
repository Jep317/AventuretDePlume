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
/** Seulement pour les tests navigateur (window.__pronMainThread) : modèle sur la page même. */
let mainScorer: Scorer | null = null
let worker: Worker | null = null
let ready = false
let loading: Promise<boolean> | null = null
let lastMs = 0
/** Durée de la dernière analyse (ms), pour régler le rythme et l'afficher au parent. */
export const lastAnalysisMs = () => lastMs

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
    worker?.terminate()
    worker = null
    const msg = e instanceof Error ? e.message : String(e)
    setStatus({ state: 'error', message: `Pronunciada n’a pas pu se charger (${msg}).` })
    return false
  }
  loading = (async () => {
    try {
      // Sur la page : seulement la conversion du son en 16 kHz (le modèle n'y est pas chargé).
      pkg = (await import(/* @vite-ignore */ PKG)) as Pkg
      if ((window as unknown as { __pronMainThread?: boolean }).__pronMainThread) {
        mainScorer = await pkg.createScorer({ lang: 'fr', onProgress })
      } else {
        const url = URL.createObjectURL(new Blob([WORKER_CODE], { type: 'text/javascript' }))
        const w = new Worker(url, { type: 'module' })
        worker = w
        await new Promise<void>((resolve, reject) => {
          w.onerror = (e) => reject(new Error(e.message || 'worker'))
          w.onmessage = (e) => {
            const m = e.data
            if (m.type === 'progress') onProgress(m)
            else if (m.type === 'ready') resolve()
            else if (m.type === 'load-error') reject(new Error(m.message))
            else if (m.type === 'result' || m.type === 'error') {
              const p = waiting.get(m.id)
              waiting.delete(m.id)
              if (m.type === 'result') {
                lastMs = Math.round(m.ms)
                p?.ok(m.out)
              } else p?.ko(new Error(m.message))
            }
          }
          w.postMessage({ type: 'load', url: PKG })
        })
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

/** Note un enregistrement (mono 16 kHz) par rapport à une ou plusieurs cibles, l'une après l'autre. */
export function scoreAll(samples: Float32Array, targets: object[]): Promise<SentenceScore[]> {
  if (!ready) return Promise.reject(new Error('Pronunciada n’est pas chargé'))
  if (mainScorer) {
    const t0 = performance.now()
    const out = targets.map((t) => mainScorer!.score(samples, t))
    lastMs = Math.round(performance.now() - t0)
    return Promise.resolve(out)
  }
  const id = nextId++
  return new Promise((ok, ko) => {
    waiting.set(id, { ok, ko })
    worker!.postMessage({ type: 'score', id, samples, targets })
  })
}

export interface WordVerdict {
  ok: boolean
  /** prob du mot, 0 à 1 (affiché pour l'adulte). */
  prob: number
  omitted: boolean
  /** Détail par son attendu (prob de chaque son). */
  phones: { ipa: string; prob: number }[]
  /** Erreur proche qui explique mieux l'enregistrement que le mot attendu (le mot est alors refusé). */
  /**
   * Erreur proche qui explique mieux l'enregistrement. `llr` (lettre muette) : indice que le son
   * ajouté est bien là (positif = entendu, négatif = absent), donné par Pronunciada (llr_del).
   */
  rival?: { label: string; prob: number; llr?: number; sub?: { exp: string; got: string; a: number; b: number }; fault?: boolean }
  /** Erreur de voyelle la plus proche, quand le mot est accepté (pour l'adulte, réglage de la marge). */
  nearVowel?: { label: string; exp: string; got: string; a: number; b: number }
}

/** Résumé lisible pour l'adulte : note, détail par son, décision et erreur proche éventuelle. */
export function verdictText(v: WordVerdict, word: string): string {
  const sons = v.phones.map((p) => `${p.ipa} ${Math.round(p.prob * 100)}`).join(' · ')
  const why = v.omitted
    ? 'mot non entendu'
    : v.rival
      ? v.rival.fault
        ? `refusé : ${v.rival.label}`
        : v.rival.llr !== undefined
          ? `refusé : « ${v.rival.label} » (son ajouté entendu, indice ${fmtLlr(v.rival.llr)})`
          : v.rival.sub
            ? `refusé : plus proche de « ${v.rival.label} » (/${v.rival.sub.exp}/ ${fmtLlr(v.rival.sub.a)} contre /${v.rival.sub.got}/ ${fmtLlr(v.rival.sub.b)})`
            : `refusé : « ${v.rival.label} » obtient ${Math.round(v.rival.prob * 100)} %`
      : v.ok
        ? 'accepté'
        : 'refusé (sous le seuil)'
  const near =
    v.ok && v.nearVowel
      ? ` · voyelle la plus proche : /${v.nearVowel.got}/ ${fmtLlr(v.nearVowel.b)} contre /${v.nearVowel.exp}/ ${fmtLlr(v.nearVowel.a)}`
      : ''
  return `« ${word} » ${Math.round(v.prob * 100)} % [${sons}] → ${why}${near}`
}

// ─── Son oublié ou voyelle changée ─────────────────────────────────
const VOWEL_IPA = new Set(['a', 'e', 'i', 'o', 'u', 'y', 'ɛ', 'ɔ', 'ə', 'ø', 'œ', 'ɑ', 'ɑ̃', 'ɛ̃', 'ɔ̃', 'œ̃'])
/**
 * Seuils réglés sur les bonnes lectures de Lingua Libre (120 enregistrements d'adultes) :
 * consonne présente : llr_del ≥ -0,9 ; voyelle : llr_sub ≥ -2,4, une fois -4,3 (é final des verbes : jusqu’à -4,9,
 * exclu). En dessous, avec de la marge : son oublié (« abrio ») ou voyelle changée (« grou »).
 */
export const MISSING_DEL = -3
export const VOWEL_SUB = -5
export function phoneFault(w: WordScore): { label: string; llr: number } | null {
  const ph = w.phones ?? []
  for (let i = 0; i < ph.length; i++) {
    const p = ph[i]
    const last = i === ph.length - 1
    if (!VOWEL_IPA.has(p.ipa) && typeof p.llr_del === 'number' && p.llr_del < MISSING_DEL)
      return { label: `son /${p.ipa}/ pas entendu (indice ${fmtLlr(p.llr_del)})`, llr: p.llr_del }
    if (VOWEL_IPA.has(p.ipa) && !(last && 'eɛə'.includes(p.ipa)) && typeof p.llr_sub === 'number' && p.llr_sub < VOWEL_SUB)
      return { label: `voyelle /${p.ipa}/ pas reconnue (indice ${fmtLlr(p.llr_sub)})`, llr: p.llr_sub }
  }
  return null
}

// ─── Erreurs proches ───────────────────────────────────────────────
/**
 * La version navigateur de Pronunciada note les sons attendus, mais ne dit pas quel son a été dit
 * à la place, et un son en trop (« loupe » pour « loup ») ne fait presque pas baisser la note.
 * On fait donc noter le même enregistrement par rapport à des erreurs proches, construites à partir
 * de la prononciation attendue : lettre muette finale prononcée, et consonnes souvent confondues.
 * Si une erreur obtient une meilleure note que le mot attendu, le mot est refusé.
 */
export type Phone = { ipa: string; nucleus?: boolean; alts?: unknown[]; tense?: null; length?: null }
export type TWord = { text: string; char_span?: [number, number]; syllables: { phones: Phone[] }[] }
export type Target = { text: string; words: TWord[] }

/**
 * Consonnes que les jeunes lecteurs confondent (dans les deux sens). Liste courte exprès :
 * chaque erreur testée relance le modèle, d'où aussi le plafond MAX_RIVALS.
 */
const SWAPS: Record<string, string[]> = {
  b: ['v', 'p', 'd'],
  v: ['b', 'f'],
  p: ['b'],
  d: ['b', 't'],
  f: ['v'],
  t: ['d'],
  // s entre deux voyelles lu « z » (boison pour boisson), et l'inverse.
  s: ['z'],
  z: ['s'],
  // Autres paires sourde/sonore et sons proches : c/g (gadeau), ch/j, m/b (bouche pour mouche), m/n.
  k: ['g'],
  g: ['k'],
  ʃ: ['ʒ'],
  ʒ: ['ʃ'],
  m: ['b', 'n'],
  n: ['m'],
}
/**
 * Voyelles confondues (lo ou lu pour loup) : mots seuls seulement, avec une marge plus grande
 * (des voyelles bien lues ressemblaient parfois à une autre, loup/chaud).
 */
const VOWEL_SWAPS: Record<string, string[]> = {
  u: ['o', 'y'],
  o: ['u'],
  y: ['u', 'i'],
  i: ['y'],
}
const MAX_RIVALS = 4
/** Son d'une lettre muette finale si l'enfant la prononce. */
const SILENT: Record<string, string> = { s: 's', x: 's', z: 'z', t: 't', d: 'd', p: 'p', g: 'g' }

const phoneOf = (ipa: string): Phone => ({ ipa, nucleus: false, alts: [], tense: null, length: null })
const plain = (w: string) =>
  w
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/^.*[’']/, '') // « d’Idrissa » -> « idrissa »

export type WordRival = { label: string; word: TWord; silent?: boolean; trap?: boolean }

/** Erreurs proches d'un mot : lettre muette prononcée, puis mots pièges, puis consonnes confondues. */
export function wordRivals(text: string, w: TWord, vowels = false): WordRival[] {
  const out: WordRival[] = []
  const all = w.syllables.flatMap((sy, si) => sy.phones.map((ph, pi) => ({ ph, si, pi })))
  const name = plain(text)
  const last = name.slice(-1)
  const extra = SILENT[last]
  if (extra && all.length && all[all.length - 1].ph.ipa !== extra) {
    const c = structuredClone(w)
    c.syllables[c.syllables.length - 1].phones.push(phoneOf(extra))
    out.push({ label: `${name} avec le ${last} prononcé`, word: c, silent: true })
  }
  // Verbe ou mot en « -er » lu « ère » (gronder → « grondère », premier → « première ») :
  // le /e/ final devient /ɛʁ/. Jugé comme une lettre muette prononcée (le /ʁ/ ajouté est-il là ?).
  if (!extra && name.endsWith('er') && all.length && all[all.length - 1].ph.ipa === 'e') {
    const c = structuredClone(w)
    const sy = c.syllables[c.syllables.length - 1]
    sy.phones[sy.phones.length - 1] = { ...sy.phones[sy.phones.length - 1], ipa: 'ɛ', alts: [] }
    sy.phones.push(phoneOf('ʁ'))
    out.push({ label: `${name} lu « ${name.slice(0, -2)}ère »`, word: c, silent: true })
  }
  // Mots pièges (PIEGES + autre mot de la paire) : toujours testés.
  for (const p of piegesOf(name)) {
    const pw = (targetOf(p) as Target | undefined)?.words?.[0]
    if (pw) out.push({ label: p, word: { ...structuredClone(pw), text: w.text }, trap: true })
  }
  const keep = Math.max(out.length, MAX_RIVALS)
  // Une erreur par son d'abord (bravo : b→v, v→b, o→ou), puis les suivantes.
  for (let rank = 0; rank < 3; rank++)
    for (const { ph, si, pi } of all) {
      const to = SWAPS[ph.ipa]?.[rank]
      if (!to) continue
      const c = structuredClone(w)
      c.syllables[si].phones[pi] = { ...phoneOf(to), nucleus: ph.nucleus }
      out.push({ label: `${name} : /${ph.ipa}/ dit /${to}/`, word: c })
    }
  const res = out.slice(0, keep)
  // Voyelles en plus (sans compter dans le plafond des consonnes) : une erreur par voyelle, 2 au plus.
  if (vowels) {
    let n = 0
    for (let rank = 0; rank < 2 && n < 2; rank++)
      for (const { ph, si, pi } of all) {
        const to = VOWEL_SWAPS[ph.ipa]?.[rank]
        if (!to || n >= 2) continue
        const c = structuredClone(w)
        c.syllables[si].phones[pi] = { ...ph, ipa: to, alts: [] }
        res.push({ label: `${name} : /${ph.ipa}/ dit /${to}/`, word: c })
        n++
      }
  }
  return res
}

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

export function rivalsOf(word: string, target: object): { label: string; target: object; silent?: boolean }[] {
  const t = target as Target
  const w = t.words?.[0]
  if (!w) return []
  return wordRivals(word, w, true).map((r) => ({ label: r.label, silent: r.silent, target: buildTarget(t, [r.word]) }))
}

export const comparing = () => getState().settings.pronCompare !== false

const ipas = (w: TWord) => w.syllables.flatMap((sy) => sy.phones.map((p) => p.ipa))

/**
 * Le mot dit ressemble-t-il plus à l'erreur qu'au mot attendu ?
 * Quand les deux ne diffèrent que par des sons (poule / boule), on compare l'indice
 * « ce son plutôt qu'un autre » (llr_sub) de ces sons-là : la note du mot entier ne voit
 * presque pas la différence entre /p/ et /b/ (réglé sur Lingua Libre : 30 erreurs sur 32
 * refusées, 30 bonnes lectures sur 32 acceptées, les 4 ratés venant de 2 enregistrements ambigus).
 * Sinon (trou / trois, longueurs différentes) : la note du mot.
 */
/** Écart minimal (llr) : sous ce seuil, trop proche pour refuser (chaud/seau à -2,2 contre -1,8). Erreurs réelles : écart ≥ 4. */
const SUB_MARGIN = 2
/** Voyelles : marge plus grande, à régler sur les essais de Jérémie (ligne grise « voyelle la plus proche »). */
export const VOWEL_MARGIN = 4
const isVowel = (ipa: string) => VOWEL_IPA.has(ipa)

/** Somme des llr_sub des sons qui diffèrent (mot attendu, erreur), si les deux mots ont la même longueur. */
export function subScores(exp: TWord, riv: TWord, main: WordScore, other: WordScore) {
  const a = ipas(exp)
  const b = ipas(riv)
  if (a.length !== b.length || main.phones?.length !== a.length || other.phones?.length !== b.length) return null
  const d = a.map((x, i) => (x !== b[i] ? i : -1)).filter((i) => i >= 0)
  const la = d.map((i) => main.phones![i].llr_sub)
  const lb = d.map((i) => other.phones![i].llr_sub)
  if (!d.length || ![...la, ...lb].every((x) => typeof x === 'number')) return null
  return {
    exp: d.map((i) => a[i]).join(''),
    got: d.map((i) => b[i]).join(''),
    a: la.reduce((x, y) => x! + y!, 0)!,
    b: lb.reduce((x, y) => x! + y!, 0)!,
    vowel: d.some((i) => isVowel(a[i])),
  }
}

export function rivalWins(
  exp: TWord,
  riv: TWord,
  main: WordScore,
  other: WordScore,
): false | { sub?: { exp: string; got: string; a: number; b: number } } {
  const sc = subScores(exp, riv, main, other)
  if (sc) {
    const { vowel, ...sub } = sc
    return sc.b > sc.a + (vowel ? VOWEL_MARGIN : SUB_MARGIN) ? { sub } : false
  }
  return other.prob > main.prob ? {} : false
}

export const fmtLlr = (x: number) => (x > 0 ? '+' : '') + x.toFixed(1).replace('.', ',')

/**
 * Seuils pour la lettre muette prononcée, réglés sur de vrais enregistrements (Lingua Libre :
 * loup/loupe, trop/trope, bras/brasse, gris) : indice du son ajouté (llr_del).
 * - « en tandem » (morceau répété, une analyse rapide) : ≥ 3 = entendu ; entre -1 et 3 = douteux,
 *   on vérifie avec une analyse du mot seul ;
 * - mot seul : ≥ -2 = entendu (bonnes lectures entre -9 et -3, erreurs entre -1 et +6).
 */
const SILENT_SURE = 3
const SILENT_DOUBT = -1
const SILENT_ALONE = -2
/** Seuil pour les phrases (même calcul qu'en tandem, sans vérification de plus). */
export const SILENT_SENTENCE = 1

/**
 * Le morceau répété n fois, séparé par de courts silences. Noté contre « mot, erreur 1, erreur 2… »,
 * chaque copie est comparée à une version différente en UNE analyse rapide : au-delà de 1,2 s de
 * voix, Pronunciada ne fait qu'un passage (~0,3 s sur PC) au lieu de six pour un mot court (~2 s).
 */
export function tandem(samples: Float32Array, n: number): Float32Array {
  const gap = Math.round(16000 * 0.35)
  const out = new Float32Array((samples.length + gap) * n)
  for (let i = 0; i < n; i++) out.set(samples, i * (samples.length + gap))
  return out
}

const lastLlr = (w: WordScore | undefined) => {
  const p = w?.phones?.[w.phones.length - 1]
  return typeof p?.llr_del === 'number' ? p.llr_del : undefined
}

/**
 * Évalue un enregistrement (mono 16 kHz) par rapport au mot attendu.
 * 1. le mot seul (décision au seuil, comme le conseille la documentation) ;
 * 2. s'il passe : toutes les erreurs proches en une analyse « tandem » ;
 * 3. lettre muette douteuse seulement : une analyse de plus pour trancher.
 */
export async function scoreWord(samples: Float32Array, word: string): Promise<WordVerdict | null> {
  const t = targetOf(word) as Target | undefined
  if (!ready || !t) return null
  const [r] = await scoreAll(samples, [t])
  const w = r.words[0]
  if (!w) return null
  const omitted = !!w.omitted
  const v: WordVerdict = {
    ok: !omitted && w.prob >= passProb(),
    prob: w.prob,
    omitted,
    phones: (w.phones ?? []).map((p) => ({ ipa: p.ipa, prob: p.prob })),
  }
  if (!v.ok || !comparing()) return v
  const fault = phoneFault(w)
  if (fault) {
    v.rival = { label: fault.label, prob: w.prob, fault: true }
    v.ok = false
    return v
  }
  const rivals = rivalsOf(word, t)
  if (!rivals.length) return v
  const words = [t.words[0], ...rivals.map((x) => (x.target as Target).words[0])]
  const [tr] = await scoreAll(tandem(samples, words.length), [buildTarget(t, words)])
  for (let j = 0; j < rivals.length && !v.rival; j++) {
    const rv = rivals[j]
    const rw = tr.words[j + 1]
    if (!rw || rw.omitted) continue
    if (rv.silent) {
      let llr = lastLlr(rw)
      if (llr === undefined || llr < SILENT_DOUBT) continue
      if (llr < SILENT_SURE) {
        // Douteux : on vérifie sur le mot seul (plus fiable, plus lent).
        const [alone] = await scoreAll(samples, [rv.target])
        llr = lastLlr(alone.words[0])
        if (llr === undefined || llr < SILENT_ALONE) continue
      }
      v.rival = { label: rv.label, prob: rw.prob, llr }
    } else {
      const rt = (rv.target as Target).words[0]
      const win = tr.words[0] && rivalWins(t.words[0], rt, tr.words[0], rw)
      if (win) v.rival = { label: rv.label, prob: rw.prob, ...win }
      else if (tr.words[0]) {
        // Pour régler la marge des voyelles : la plus proche des erreurs de voyelle, affichée à l'adulte.
        const sc = subScores(t.words[0], rt, tr.words[0], rw)
        if (sc?.vowel && (!v.nearVowel || sc.b - sc.a > v.nearVowel.b - v.nearVowel.a))
          v.nearVowel = { label: rv.label, exp: sc.exp, got: sc.got, a: sc.a, b: sc.b }
      }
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
export function micDiagText(): string {
  const d = micDiag
  if (!d.frames) return `micro : aucun son reçu${d.state ? ` (audio ${d.state})` : ''}`
  const f = (x: number) => x.toFixed(3).replace('.', ',')
  return `micro : niveau ${f(d.level)} (max ${f(d.peak)}, seuil ${f(d.thr)}) · morceaux ${d.segments}${d.short ? `, trop courts ${d.short}` : ''}${
    d.zero > 20 && d.peak === 0 ? ' · son muet (micro pris par une autre appli ?)' : ''
  }`
}

export function listenPronunciada(
  onSegment: (samples16k: Float32Array) => void,
  onState: (s: MicState) => void,
  opts: ListenOptions = {},
): Listener {
  const END = opts.endSilence ?? 0.6
  const MAX = opts.maxSec ?? 4
  const EVERY = opts.partialEvery ?? 1
  let lastPartial = 0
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
    micDiag.state = ctx.state
    // Le téléphone peut couper l'audio de la page (appel, autre appli) : on le signale.
    ctx.onstatechange = () => {
      if (!ctx) return
      micDiag.state = ctx.state
      if (ctx.state === 'suspended' && active && enabled) onState('tap')
    }
    node.onaudioprocess = (e) => {
      const x = new Float32Array(e.inputBuffer.getChannelData(0))
      micDiag.frames++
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
      micDiag.level = rms
      micDiag.thr = thr
      if (rms > micDiag.peak) micDiag.peak = rms
      if (rms === 0) micDiag.zero++
      if (!speaking) {
        noise = noise * 0.95 + Math.min(rms, 0.05) * 0.05
        pre.push(x)
        if (pre.length > 4) pre.shift()
        if (rms > thr) {
          speaking = true
          frames = [...pre]
          quiet = 0
          voiced = 1
          lastPartial = frames.length
          opts.onStart?.()
        }
        return
      }
      frames.push(x)
      if (rms > thr) {
        voiced++
        quiet = 0
      } else quiet++
      const long = frames.length * frameSec > MAX
      if (opts.onPartial && quiet === 0 && (frames.length - lastPartial) * frameSec >= EVERY) {
        lastPartial = frames.length
        void emit(frames.slice(), rate, opts.onPartial)
      }
      if (quiet * frameSec > END || long) {
        const segment = frames
        speaking = false
        frames = []
        pre.length = 0
        if (voiced * frameSec >= 0.15) {
          micDiag.segments++
          void emit(segment, rate)
        } else micDiag.short++
      }
    }
    src.connect(node)
    node.connect(ctx.destination)
    if (ctx.state === 'suspended') await ctx.resume().catch(() => {})
    onState(ctx.state === 'running' ? 'listening' : 'tap')
  }

  async function emit(segment: Float32Array[], rate: number, to = onSegment) {
    if (!pkg || !ctx) return
    const len = segment.reduce((n, f) => n + f.length, 0)
    const buf = ctx.createBuffer(1, len, rate)
    const ch = buf.getChannelData(0)
    let o = 0
    for (const f of segment) {
      ch.set(f, o)
      o += f.length
    }
    const x = await pkg.to16k(buf)
    // Pas de vraie voix (clavier, chocs, souffle) : rien n'est analysé.
    to(x)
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
