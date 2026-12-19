import { describe, expect, it } from 'vitest'
import { isVoice, voicing } from './voicing'

const R = 16000
// Voix : hauteur qui glisse doucement (150 → 180 Hz), avec une harmonique.
const voice = (sec: number) => {
  let ph = 0
  return Float32Array.from({ length: R * sec }, (_, i) => {
    ph += (2 * Math.PI * (150 + (30 * i) / (R * sec))) / R
    return 0.3 * (Math.sin(ph) + 0.4 * Math.sin(2 * ph))
  })
}
let seed = 7
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647) * 2 - 1
const keys = (sec: number) =>
  Float32Array.from({ length: R * sec }, (_, i) => {
    const t = i % 1900
    return t < 400 ? 0.6 * rnd() * Math.exp(-t / 80) : 0.002 * rnd()
  })
const ringing = (f: number, tau: number) =>
  Float32Array.from({ length: R * 2 }, (_, i) => {
    const t = i % 1900
    return 0.5 * Math.sin((2 * Math.PI * f * t) / R) * Math.exp(-t / tau) + 0.002 * rnd()
  })

describe('voix ou bruit', () => {
  it('une voix est reconnue', () => {
    expect(isVoice(voicing(voice(0.5)))).toBe(true)
  })
  it('le clavier et le silence ne comptent pas', () => {
    expect(isVoice(voicing(keys(2)))).toBe(false)
    expect(isVoice(voicing(ringing(300, 400)))).toBe(false)
    expect(voicing(ringing(300, 400)).total).toBeGreaterThan(0.3) // le total seul se laissait tromper
    expect(isVoice(voicing(new Float32Array(R)))).toBe(false)
  })
})
