import { describe, expect, it } from 'vitest'
import { COULEUR_FLAMME, couleurDeLanterne, LUMIERES } from './fete-objets'
import { Color } from 'three'

describe('la couleur de la Grande Lanterne', () => {
  it('une lumière garde sa couleur ; sans choix, la flamme', () => {
    expect(couleurDeLanterne(['miroir']).getHex()).toBe(new Color(LUMIERES.miroir.couleur).getHex())
    expect(couleurDeLanterne([]).getHex()).toBe(new Color(COULEUR_FLAMME).getHex())
  })
  it('deux lumières se mêlent, dans n’importe quel ordre, et aucune paire ne ressemble à une lumière seule', () => {
    const noms = Object.keys(LUMIERES) as (keyof typeof LUMIERES)[]
    const seules = noms.map((n) => couleurDeLanterne([n]))
    for (const a of noms) for (const b of noms) if (a < b) {
      const c = couleurDeLanterne([a, b])
      expect(c.getHex()).toBe(couleurDeLanterne([b, a]).getHex())
      for (const s of seules) expect(Math.abs(c.r - s.r) + Math.abs(c.g - s.g) + Math.abs(c.b - s.b)).toBeGreaterThan(0.2)
    }
  })
  it('la même lumière deux fois compte une fois', () => {
    expect(couleurDeLanterne(['lucioles', 'lucioles']).getHex()).toBe(couleurDeLanterne(['lucioles']).getHex())
  })
})
