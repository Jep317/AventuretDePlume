import { getState } from '../state/store'

/**
 * Effets sonores courts et doux, synthétisés (aucun fichier à charger).
 * Désactivables séparément de la voix.
 */
let ctx: AudioContext | null = null
function ac() {
  if (!ctx) {
    const C = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
    if (!C) return null
    ctx = new C()
  }
  if (ctx.state === 'suspended') void ctx.resume()
  return ctx
}

function tone(freq: number, start: number, dur: number, type: OscillatorType = 'sine', gain = 0.18) {
  const c = ac()
  if (!c) return
  const { volume } = getState().settings
  const o = c.createOscillator()
  const g = c.createGain()
  o.type = type
  o.frequency.value = freq
  const t = c.currentTime + start
  g.gain.setValueAtTime(0, t)
  g.gain.linearRampToValueAtTime(gain * volume, t + 0.02)
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
  o.connect(g).connect(c.destination)
  o.start(t)
  o.stop(t + dur + 0.05)
}

/** Note qui glisse d'une hauteur à une autre (cris des compagnons). */
function glide(from: number, to: number, start: number, dur: number, type: OscillatorType = 'sine', gain = 0.12) {
  const c = ac()
  if (!c) return
  const { volume } = getState().settings
  const o = c.createOscillator()
  const g = c.createGain()
  o.type = type
  const t = c.currentTime + start
  o.frequency.setValueAtTime(from, t)
  o.frequency.exponentialRampToValueAtTime(to, t + dur)
  g.gain.setValueAtTime(0, t)
  g.gain.linearRampToValueAtTime(gain * volume, t + 0.03)
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
  o.connect(g).connect(c.destination)
  o.start(t)
  o.stop(t + dur + 0.05)
}

/** Un souffle de bruit filtré : croquer, pouffer, éclabousser. */
function souffle(start: number, dur: number, freq: number, gain = 0.15) {
  const c = ac()
  if (!c) return
  const { volume } = getState().settings
  const b = c.createBuffer(1, Math.ceil(c.sampleRate * dur), c.sampleRate)
  const d = b.getChannelData(0)
  for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length)
  const s = c.createBufferSource()
  s.buffer = b
  const f = c.createBiquadFilter()
  f.type = 'bandpass'
  f.frequency.value = freq
  f.Q.value = 0.8
  const g = c.createGain()
  g.gain.value = gain * volume
  s.connect(f).connect(g).connect(c.destination)
  s.start(c.currentTime + start)
}

/**
 * Petit cri de chaque compagnon (court, doux, moins d'une demi-seconde),
 * joué avant ses saluts et ses grandes joies. Clé = id du compagnon.
 */
const CRIES: Record<string, () => void> = {
  // Chouette : « hou-hou »
  owl: () => {
    glide(560, 450, 0, 0.22, 'sine', 0.16)
    glide(560, 430, 0.28, 0.3, 'sine', 0.16)
  },
  // Dragon : petit souffle qui monte, puis une étincelle
  dragon: () => {
    glide(220, 420, 0, 0.25, 'sawtooth', 0.04)
    glide(900, 1800, 0.2, 0.15, 'triangle', 0.08)
  },
  // Robot : « bip-bip »
  robot: () => {
    tone(880, 0, 0.08, 'square', 0.05)
    tone(1175, 0.13, 0.1, 'square', 0.05)
  },
  // Tricératops : « boum boum » de grosses pattes
  dino: () => {
    glide(200, 120, 0, 0.18, 'triangle', 0.22)
    glide(180, 110, 0.22, 0.2, 'triangle', 0.22)
  },
  // Renarde : petit jappement
  fox: () => {
    glide(700, 1150, 0, 0.12, 'triangle', 0.1)
    glide(760, 1200, 0.17, 0.12, 'triangle', 0.1)
  },
  // Rouge-gorge : « cui-cui-cui »
  robin: () => [0, 0.1, 0.2].forEach((t) => glide(2200, 2900, t, 0.07, 'sine', 0.06)),
  // Lapin : « boïng »
  rabbit: () => {
    glide(260, 720, 0, 0.16, 'sine', 0.14)
    glide(720, 420, 0.16, 0.18, 'sine', 0.1)
  },
  // Licorne : petite pluie d'étincelles
  unicorn: () => [1319, 1568, 1976, 2637].forEach((f, i) => tone(f, i * 0.07, 0.22, 'sine', 0.07)),
}

/** Joue le cri du compagnon. Renvoie true s'il a été joué (effets activés). */
export function cry(who: string): boolean {
  const play = CRIES[who]
  if (!play || !getState().settings.sfx) return false
  try {
    play()
    return true
  } catch {
    return false
  }
}

const SOUNDS = {
  tap: () => tone(660, 0, 0.08, 'sine', 0.08),
  success: () => {
    tone(784, 0, 0.18)
    tone(988, 0.1, 0.18)
    tone(1319, 0.2, 0.35)
  },
  error: () => {
    tone(392, 0, 0.18, 'triangle', 0.12)
    tone(330, 0.12, 0.28, 'triangle', 0.12)
  },
  gem: () => {
    tone(1568, 0, 0.12, 'sine', 0.1)
    tone(2093, 0.07, 0.2, 'sine', 0.1)
  },
  chest: () => [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, i * 0.08, 0.3, 'sine', 0.12)),
  fanfare: () => [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(f, i * 0.12, 0.35, 'triangle', 0.12)),
  // Bruitages de dessin animé (la maison en 3D)
  boing: () => { glide(180, 620, 0, 0.14, 'sine', 0.16); glide(620, 300, 0.14, 0.2, 'sine', 0.1) },
  bonk: () => { glide(420, 130, 0, 0.12, 'triangle', 0.22); tone(980, 0.02, 0.16, 'sine', 0.05) },
  pop: () => glide(500, 1500, 0, 0.07, 'sine', 0.16),
  croc: () => souffle(0, 0.07, 2600, 0.2),
  glou: () => { glide(420, 190, 0, 0.13, 'sine', 0.16); glide(330, 150, 0.15, 0.13, 'sine', 0.14) },
  rot: () => { for (let i = 0; i < 9; i++) glide(105 + (i % 3) * 16, 70, i * 0.055, 0.07, 'sawtooth', 0.09) },
  pouf: () => souffle(0, 0.3, 700, 0.22),
  vent: () => souffle(0, 0.4, 1500, 0.1),
  plouf: () => { souffle(0, 0.35, 1100, 0.2); glide(700, 180, 0, 0.2, 'sine', 0.12) },
  feu: () => souffle(0, 0.7, 500, 0.3),
  sifflet: () => glide(1700, 260, 0, 0.75, 'sine', 0.08),
  monte: () => glide(260, 1700, 0, 0.7, 'sine', 0.08),
  scratch: () => { souffle(0, 0.08, 3000, 0.12); souffle(0.12, 0.08, 2400, 0.12) },
  splat: () => { souffle(0, 0.12, 900, 0.26); glide(300, 90, 0, 0.14, 'sine', 0.18) },
  bip: () => { tone(880, 0, 0.07, 'square', 0.04); tone(1175, 0.1, 0.07, 'square', 0.04); tone(1568, 0.2, 0.1, 'square', 0.04) },
  ronfle: () => { souffle(0, 0.55, 260, 0.14); glide(900, 1250, 0.7, 0.3, 'sine', 0.02) },
}

export type Sfx = keyof typeof SOUNDS

export function sfx(name: Sfx) {
  if (!getState().settings.sfx) return
  try {
    SOUNDS[name]()
  } catch {
    /* audio indisponible */
  }
}

/** À appeler lors d'un premier geste utilisateur (iOS / Chrome exigent une interaction). */
export function unlockAudio() {
  ac()
  try {
    const u = new SpeechSynthesisUtterance(' ')
    u.volume = 0
    window.speechSynthesis?.speak(u)
  } catch {
    /* rien */
  }
}
