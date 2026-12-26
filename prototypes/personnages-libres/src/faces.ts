// Les expressions : quelques visages de base, que la scène enchaîne et mélange.
import { clamp, hash, lerp, pulse, ramp } from './mathx'
import type { Face } from './rig'

const f = (lid: number, lidLow: number, browH: number, browA: number, mouth: number, smile: number, blush: number): Face => ({ lidL: lid, lidR: lid, lidLow, browH, browA, mouth, smile, blush })

export const FACES = {
  endormi: f(1, 0.1, -0.2, 0.25, 0.03, 0.4, 0.5),
  somnolent: f(0.6, 0.1, -0.35, 0.35, 0, 0, 0.4),
  baille: f(1, 0.5, 0.5, 0.7, 1, -0.2, 0.6),
  calme: f(0.08, 0, 0, 0, 0, 0.35, 0.35),
  content: f(0.12, 0.5, 0.35, 0.15, 0.12, 1, 0.9),
  ravi: f(1, 0.7, 0.3, 0.2, 0.08, 1, 1),
  effort: f(0.28, 0.35, -0.5, -0.6, 0.12, -0.3, 0.6),
  applique: f(0.25, 0.15, -0.35, -0.3, 0.05, 0.05, 0.35),
  songeur: f(0.1, 0, 0.55, 0.4, 0.04, 0.15, 0.35),
  surpris: f(0, 0, 1, 0.25, 0.4, 0.2, 0.5),
  ecoute: f(0.08, 0.15, 0.3, 0.1, 0, 0.55, 0.5),
  demande: f(0.03, 0, 0.75, 0.55, 0.1, 0.2, 0.45),
  fier: f(0.3, 0.45, 0.2, -0.1, 0.05, 0.9, 0.8),
  lit: f(0.2, 0.05, 0.3, 0.2, 0.05, 0.4, 0.5),
} satisfies Record<string, Face>

export type FaceKey = [number, Face]

/** Le visage à l'instant t : il tient une expression, puis glisse vers la suivante juste avant son heure. */
export function faceAt(t: number, keys: FaceKey[], out: Face, speed = 0.45): Face {
  let a = keys[0][1]
  let b = a
  let k = 0
  for (let i = 1; i < keys.length; i++) {
    if (t < keys[i][0]) {
      a = keys[i - 1][1]
      b = keys[i][1]
      const t0 = keys[i - 1][0]
      const t1 = keys[i][0]
      k = ramp(t, t1 - Math.min(speed, t1 - t0), t1)
      break
    }
    a = b = keys[i][1]
  }
  for (const key of Object.keys(out) as (keyof Face)[]) out[key] = lerp(a[key], b[key], k)
  return out
}

/** Un clignement de temps en temps, à des instants irréguliers mais toujours les mêmes. */
export function blink(t: number, seed: number): number {
  const period = 3.1
  const n = Math.floor(t / period)
  const t0 = (n + 0.25 + 0.5 * hash(n * 7.3 + seed)) * period
  return pulse(t, t0, t0 + 0.06, t0 + 0.09, t0 + 0.18)
}

/** La bouche qui parle : des ouvertures irrégulières tant que `on` vaut 1. */
export function talk(t: number, on: number): number {
  if (on <= 0) return 0
  const a = Math.max(0, Math.sin(t * 15.5)) * (0.55 + 0.45 * Math.sin(t * 4.3 + 1))
  return clamp(on) * (0.12 + 0.5 * a)
}
