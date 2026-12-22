// La pause (22/12, Jérémie : « un moyen discret mais possible de mettre pause sur les dialogues et cinématiques »).
// Toucher l'image (téléphone) ou bouger la souris (ordinateur) fait apparaître un petit bouton II en bas à droite, qui
// s'efface tout seul. II fige TOUT, le gros ▶ repart au même endroit.
//   - Rien à faire dans les pages : ce fichier est rangé par vite.config.ts dans l'en-tête de chaque page, avant son programme.
//     Il tient l'horloge de la page : performance.now, requestAnimationFrame, setTimeout, setInterval, les sons, la
//     synthèse de la voix et les animations de style s'arrêtent ensemble, puis repartent sans que le temps ait passé.
//   - Les cadres (jouer → nuit → qg…) : le bouton est à la page du dessus (le « chef »), qui fige tous ses cadres. Un
//     cadre qui arrive pendant la pause naît figé.
//   - Le toucher qui fait apparaître II n'est jamais retenu : il fait aussi ce qu'il faisait (coup d'ailes, farce…). Le
//     toucher sur II ou sur ▶, lui, n'arrive jamais au jeu.
//   - Pas de II quand un écran attend déjà un bouton (« Monter à bord », « Reprendre »), ni sur un banc d'essai (#barre).
// Une page peut lire l'heure par Date.now : ce serait la vraie heure, qui ne s'arrête pas. Toujours performance.now.

interface Pause { fige: boolean; figer(): void; repartir(): void; montrer(): void }
type Fenetre = Window & typeof globalThis & { plumePause?: Pause }

const ici = window as Fenetre
const vrai = {
  now: performance.now.bind(performance),
  image: requestAnimationFrame.bind(window), sansImage: cancelAnimationFrame.bind(window),
  delai: setTimeout.bind(window) as (f: () => void, ms?: number) => number, sansDelai: clearTimeout.bind(window),
  tic: setInterval.bind(window) as (f: () => void, ms?: number) => number, sansTic: clearInterval.bind(window),
  jouer: HTMLMediaElement.prototype.play, taire: HTMLMediaElement.prototype.pause,
}
let fige = false
let arret = 0                    // l'heure de la page au moment de la pause
let retard = 0                   // tout le temps passé en pause
const heure = () => (fige ? arret : vrai.now() - retard)
performance.now = heure

// ─── Les images ───
const images = new Map<number, { f: FrameRequestCallback; vrai: number }>()
const demander = (id: number | null, f: FrameRequestCallback): number => {
  const n = vrai.image((t) => {
    if (fige) return             // gardée : redemandée à la reprise
    images.delete(cle)
    f(Math.max(arret, t - retard))
  })
  const cle = id ?? n
  images.set(cle, { f, vrai: n })
  return cle
}
window.requestAnimationFrame = (f) => demander(null, f)
window.cancelAnimationFrame = (id) => { const i = images.get(id); images.delete(id); vrai.sansImage(i?.vrai ?? id) }
/** Redessine l'image figée (l'écran a tourné, le plein écran a changé : la toile s'est vidée), sans que le temps avance. */
const redessiner = (): void => {
  if (!fige) return
  const a = [...images.values()]
  images.clear()
  for (const i of a) { vrai.sansImage(i.vrai); try { i.f(arret) } catch (e) { reportError(e) } }
}
addEventListener('resize', () => { if (fige) vrai.delai(redessiner, 60) })

// ─── Les minuteries ─── (le numéro rendu à la page reste le même après une reprise)
interface Minuterie { f: () => void; ms: number; fin: number; vrai: number; repete: boolean }
const minuteries = new Map<number, Minuterie>()
const armer = (m: Minuterie, cle?: number): number => {
  const id = m.repete ? vrai.tic(m.f, m.ms) : vrai.delai(() => { minuteries.delete(c); m.f() }, Math.max(0, m.fin - heure()))
  const c = cle ?? id
  m.vrai = id
  minuteries.set(c, m)
  return c
}
const poser = (repete: boolean) => (f: TimerHandler, ms = 0, ...a: unknown[]): number => {
  const m: Minuterie = { f: () => { if (typeof f === 'function') f(...a) }, ms, fin: heure() + ms, vrai: 0, repete }
  if (!fige) return armer(m)
  const c = vrai.delai(() => {})   // un numéro que rien d'autre n'a ; armée à la reprise
  minuteries.set(c, m)
  return c
}
const oter = (id?: number): void => {
  const m = minuteries.get(id!)
  minuteries.delete(id!)
  vrai.sansDelai(m?.vrai ?? id)
}
window.setTimeout = poser(false) as typeof setTimeout
window.setInterval = poser(true) as typeof setInterval
window.clearTimeout = window.clearInterval = oter as typeof clearTimeout

// ─── Les sons (voix enregistrées) ───
const joues = new Set<HTMLMediaElement>()
interface Suspendu { el: HTMLMediaElement; suites: { ok: () => void; ko: (e: unknown) => void }[] }
const suspendus = new Map<HTMLMediaElement, Suspendu>()
const suspendre = (el: HTMLMediaElement): Suspendu => {
  let s = suspendus.get(el)
  if (!s) suspendus.set(el, (s = { el, suites: [] }))
  return s
}
const plusTard = (el: HTMLMediaElement) => new Promise<void>((ok, ko) => suspendre(el).suites.push({ ok, ko }))
HTMLMediaElement.prototype.play = function () {
  if (fige) return plusTard(this)
  for (const e of joues) if (e.paused || e.ended) joues.delete(e)
  joues.add(this)
  // Coupé par la pause avant d'être parti : ce n'est pas un échec, il partira à la reprise.
  return vrai.jouer.call(this).catch((e: unknown) => { if (suspendus.has(this)) return plusTard(this); throw e })
}
HTMLMediaElement.prototype.pause = function () { suspendus.delete(this); vrai.taire.call(this) }

// ─── Les petits bruits (farces, écho) ───
const bruits = new Set<AudioContext>()
let bruitsArretes: AudioContext[] = []
if (window.AudioContext) {
  window.AudioContext = class extends window.AudioContext {
    constructor(o?: AudioContextOptions) { super(o); bruits.add(this) }
  }
}

// ─── La voix du navigateur ─── (sur Android, sa propre pause ne marche pas : on coupe, puis on redit depuis le mot
// où elle en était si le navigateur le dit, sinon depuis le début de la phrase)
const synthese = 'speechSynthesis' in window ? speechSynthesis : null
let phrase: { u: SpeechSynthesisUtterance; ou: number } | null = null
let aRedire: SpeechSynthesisUtterance | null = null
if (synthese) {
  const dire = synthese.speak.bind(synthese), couper = synthese.cancel.bind(synthese)
  synthese.speak = (u) => {
    if (fige) { aRedire = u; return }
    const p = (phrase = { u, ou: 0 })
    u.addEventListener('boundary', (e) => { p.ou = e.charIndex })
    u.addEventListener('end', () => { if (phrase === p) phrase = null })
    dire(u)
  }
  synthese.cancel = () => { phrase = null; aRedire = null; couper() }
}
const figerPhrase = (): void => {
  if (!synthese || !phrase) return
  const { u, ou } = phrase
  const r = new SpeechSynthesisUtterance(u.text.slice(ou))
  r.lang = u.lang; r.pitch = u.pitch; r.rate = u.rate; r.volume = u.volume; r.voice = u.voice
  r.onend = u.onend; r.onerror = u.onerror
  u.onend = u.onerror = null     // la coupure n'est pas la fin de la réplique
  synthese.cancel()
  aRedire = r
}

// ─── Figer, repartir (cette page seule) ───
let styles: Animation[] = []
function figerIci(): void {
  if (fige) return
  arret = heure()
  fige = true
  for (const m of minuteries.values()) vrai.sansDelai(m.vrai)
  for (const el of joues) if (!el.paused && !el.ended) { suspendre(el); vrai.taire.call(el) }
  bruitsArretes = [...bruits].filter((c) => c.state === 'running')
  for (const c of bruitsArretes) void c.suspend()
  figerPhrase()
  styles = document.getAnimations().filter((a) => a.playState === 'running' && !boite?.contains((a.effect as KeyframeEffect | null)?.target ?? null))
  for (const a of styles) a.pause()
}
function repartirIci(): void {
  if (!fige) return
  retard = vrai.now() - arret
  fige = false
  for (const [c, m] of [...minuteries]) armer(m, c)
  for (const [c, i] of [...images]) { vrai.sansImage(i.vrai); demander(c, i.f) }
  const sons = [...suspendus.values()]
  suspendus.clear()
  for (const { el, suites } of sons) {
    // Arrêté pile sur sa dernière note : le relancer le rejouerait depuis le début ; il est fini.
    if (el.duration && el.currentTime >= el.duration - 0.03) { el.dispatchEvent(new Event('ended')); for (const s of suites) s.ok(); continue }
    el.play().then(() => { for (const s of suites) s.ok() }, (e) => { for (const s of suites) s.ko(e) })
  }
  for (const c of bruitsArretes) void c.resume()
  if (aRedire) { const u = aRedire; aRedire = null; synthese!.speak(u) }
  for (const a of styles) a.play()
}
/** Les cadres de cette page (un cadre d'un autre site ne nous regarde pas) ; chacun s'occupe des siens. */
const cadres = (f: (p: Pause) => void): void => {
  for (let i = 0; i < frames.length; i++) { try { const p = (frames[i] as Fenetre).plumePause; if (p) f(p) } catch { /* autre site */ } }
}

// ─── Le bouton (la page du dessus seulement) ───
let boite: HTMLElement | null = null
let deux: HTMLButtonElement, voile: HTMLElement, reprise: HTMLButtonElement
let cache = 0
let foyer: HTMLElement | null = null
function fabriquer(): void {
  boite = document.createElement('div')
  boite.id = 'pause'
  boite.innerHTML = `<style>
    #pause button { position: fixed; padding: 0; border: 0; cursor: pointer; touch-action: manipulation; -webkit-tap-highlight-color: transparent; background: rgba(255, 250, 240, 0.78); box-shadow: 0 2px 8px rgba(40, 25, 10, 0.25); }
    #pause svg { display: block; margin: auto; fill: #4a3210; }
    #pause-ii { right: max(12px, env(safe-area-inset-right)); bottom: max(12px, env(safe-area-inset-bottom)); width: 48px; height: 48px; border-radius: 24px; z-index: 2147483000; opacity: 0; visibility: hidden; transition: opacity 0.35s, visibility 0.35s; }
    #pause-ii.vu { opacity: 1; visibility: visible; }
    #pause-voile { position: fixed; inset: 0; z-index: 2147483001; background: rgba(20, 24, 40, 0.38); touch-action: none; }
    #pause #pause-reprise { left: 50%; top: 50%; width: 116px; height: 116px; margin: -58px 0 0 -58px; border-radius: 58px; background: #f2c443; box-shadow: 0 4px 0 #c99a1e, 0 8px 18px rgba(0, 0, 0, 0.3); }
    /* La maison et le plein écran servent aussi en pause : ils passent au-dessus du voile ; les autres boutons du jeu attendent. */
    .en-pause #outils { z-index: 2147483002 !important; }
    .en-pause #outils > :not(#maison, #plein) { visibility: hidden; }
  </style>
  <button id="pause-ii" title="Pause" aria-label="Pause"><svg width="20" height="20" viewBox="0 0 20 20"><rect x="3" y="2" width="5" height="16" rx="1.5"/><rect x="12" y="2" width="5" height="16" rx="1.5"/></svg></button>
  <div id="pause-voile" hidden><button id="pause-reprise" title="Continuer" aria-label="Continuer"><svg width="56" height="56" viewBox="0 0 20 20"><path d="M6 3.2v13.6a1 1 0 0 0 1.5.9l10.6-6.8a1 1 0 0 0 0-1.8L7.5 2.3A1 1 0 0 0 6 3.2z"/></svg></button></div>`
  // Dans `#tout` (jouer.html) : il se couche avec le tableau quand le téléphone reste debout (sinon II tombait sur « J'ai lu »).
  ;(document.querySelector('#tout') ?? document.body).append(boite)
  deux = boite.querySelector('#pause-ii')!
  voile = boite.querySelector('#pause-voile')!
  reprise = boite.querySelector('#pause-reprise')!
  // Rien de ce qui touche ces boutons n'arrive au jeu ; et le cadre garde le clavier (preventDefault).
  for (const t of ['pointerdown', 'pointerup', 'pointermove', 'mousedown', 'click'] as const)
    boite.addEventListener(t, (e) => { e.stopPropagation(); if (t === 'mousedown') e.preventDefault() })
  deux.onclick = () => {
    foyer = document.activeElement as HTMLElement | null
    moi.figer()
    deux.classList.remove('vu')
    voile.hidden = false
    document.documentElement.classList.add('en-pause')
    reprise.focus({ preventScroll: true })
  }
  reprise.onclick = () => {
    voile.hidden = true
    document.documentElement.classList.remove('en-pause')
    foyer?.focus({ preventScroll: true })
    moi.repartir()
  }
}
/** Un écran attend déjà un bouton, ou c'est un banc d'essai : rien à mettre en pause. */
const visible = (e: Element) => e.getClientRects().length > 0
const occupe = () => Array.from(document.querySelectorAll('#carte button, #barre')).some(visible)

const moi: Pause = {
  get fige() { return fige },
  figer() { figerIci(); cadres((p) => p.figer()) },
  repartir() { repartirIci(); cadres((p) => p.repartir()) },
  montrer() {
    if (fige || occupe()) return
    if (!boite) fabriquer()
    deux.classList.add('vu')
    vrai.sansDelai(cache)
    const cacher = (): void => { if (deux.matches(':hover') && matchMedia('(hover: hover)').matches) cache = vrai.delai(cacher, 1000); else deux.classList.remove('vu') }
    cache = vrai.delai(cacher, 2800)
  },
}
ici.plumePause = moi

let chef = ici
try { while (chef.parent !== chef && (chef.parent as Fenetre).plumePause) chef = chef.parent as Fenetre } catch { /* le dessus est un autre site */ }
if (chef.plumePause!.fige) figerIci()
const montrer = (e: PointerEvent): void => { if (e.type === 'pointerdown' || e.pointerType === 'mouse') chef.plumePause!.montrer() }
addEventListener('pointerdown', montrer, true)
addEventListener('pointermove', montrer, true)
// En pause, le clavier ne joue pas non plus (sauf sur ▶, la maison et le plein écran : espace ou entrée).
for (const t of ['keydown', 'keyup'] as const) addEventListener(t, (e) => { if (fige && !boite?.contains(e.target as Node) && !(e.target as Element).closest?.('#maison, #plein')) { e.stopImmediatePropagation(); e.preventDefault() } }, true)

export {}
