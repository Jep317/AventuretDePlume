import { Vector3 } from 'three'
import { describe, expect, it } from 'vitest'
import { Sauts, saut } from './dauphin'

describe('le dauphin', () => {
  it('sort de l’eau, monte, et replonge le nez en bas', () => {
    expect([saut(0).haut, saut(0.5).haut, saut(1).haut]).toEqual([0, 1, 0])
    expect(saut(0.1).nez).toBeGreaterThan(0)
    expect(saut(0.9).nez).toBeLessThan(0)
  })
  it('fait tous ses sauts, puis s’en va : un rond d’écume à la sortie et à la plongée', async () => {
    let bruits = 0
    const s = new Sauts({ chemins: [[new Vector3(), new Vector3(1, 0, 0)], [new Vector3(2, 0, 0), new Vector3(3, 0, 0)]], niveau: () => 0, haut: 1, duree: 1, pause: 0.5, eclabousse: () => bruits++ })
    let fini = false
    void s.jouer().then(() => (fini = true))
    s.image(0.5)
    expect(s.dehors).toBe(true)
    for (let i = 0; i < 40; i++) s.image(0.1)
    await Promise.resolve()
    expect([fini, s.dehors, bruits]).toEqual([true, false, 4])
  })
})
