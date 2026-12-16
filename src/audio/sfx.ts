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
