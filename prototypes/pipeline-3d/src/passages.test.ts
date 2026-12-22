import { describe, expect, it } from 'vitest'
import { PAGES } from './annexes'
import { MASCOTTES } from './heros'
import { PASSAGES } from './passages'

describe('les passages des mascottes', () => {
  it('chacun est à une vraie mascotte, avec un souvenir rangé sur une page de l’album', () => {
    for (const [qui, p] of Object.entries(PASSAGES)) {
      expect(qui in MASCOTTES).toBe(true)
      expect(PAGES.some((x) => x.id === p.souvenir.page)).toBe(true)
    }
    const ids = Object.values(PASSAGES).map((p) => p.id)
    expect(new Set(ids).size).toBe(ids.length)
  })
})
