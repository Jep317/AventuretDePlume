import { describe, expect, it } from 'vitest'
import { voicedSeconds } from './voicing'

const R = 16000
const voice = (sec: number, f = 150) =>
  Float32Array.from({ length: R * sec }, (_, i) => 0.3 * (Math.sin((2 * Math.PI * f * i) / R) + 0.5 * Math.sin((4 * Math.PI * f * i) / R)))
// Frappe au clavier : clics brefs (bruit décroissant) toutes les 120 ms.
const keys = (sec: number) => {
  let seed = 7
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647) * 2 - 1
  return Float32Array.from({ length: R * sec }, (_, i) => {
    const t = i % Math.round(R * 0.12)
    return t < 400 ? 0.6 * rnd() * Math.exp(-t / 80) : 0.002 * rnd()
  })
}

describe('voix ou bruit', () => {
  it('une voix est reconnue', () => {
    expect(voicedSeconds(voice(0.5))).toBeGreaterThan(0.4)
  })
  it('le clavier et le silence ne comptent pas', () => {
    expect(voicedSeconds(keys(2))).toBeLessThan(0.03)
    expect(voicedSeconds(new Float32Array(R))).toBe(0)
  })
})
