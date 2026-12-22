import { describe, expect, it } from 'vitest'
import { bateauLance, estBateau } from './bateau-papier'
import * as BATEAU from './bateau-papier.textes'
import { motAEcrire } from './ecrire'
import { neufsDabord, troisDe } from './image-mot'
import { aSoif, estJardin, taille, type Plante } from './jardin'
import * as JARDIN from './jardin.textes'
import { MOTS } from './mots-objets'
import { estReve } from './reves'
import * as REVES from './reves.textes'

const p = (x: Partial<Plante> = {}): Plante => ({ place: 0, mot: 'cheval', jour: 2, eau: 0, dernier: 0, ...x })

describe('la collection « mot → objet »', () => {
  it('ne fait écrire que des mots des dictées', () => { for (const m of MOTS) expect(motAEcrire(m).text).toBe(m) })
  it('a une réplique au jardin et un rêve de Lucien pour chaque mot', () => {
    expect(Object.keys(JARDIN.POUSSE).sort()).toEqual([...MOTS].sort())
    expect(Object.keys(REVES.RACONTE).sort()).toEqual([...MOTS].sort())
    expect([...REVES.REVES].sort()).toEqual([...MOTS].sort())
    for (const n of BATEAU.NOMS) expect(MOTS).toContain(n)
  })
  it('Lucien raconte de travers : il ne dit jamais le mot écrit', () => {
    for (const m of MOTS) expect(REVES.RACONTE[m].texte.toLowerCase()).not.toMatch(new RegExp(`(^|[^a-zà-ÿ])${m}s?([^a-zà-ÿ]|$)`))
  })
  it('montre trois images, les neuves d’abord, sans jamais en répéter une', () => {
    const l = neufsDabord(MOTS, [MOTS[0], MOTS[1]])
    expect(l.slice(-2).sort()).toEqual([MOTS[0], MOTS[1]].sort())
    for (let k = 0; k < 6; k++) expect(new Set(troisDe(l, k)).size).toBe(3)
  })
})

describe('le jardin', () => {
  it('une plante grandit la nuit et quand elle boit, jamais au-delà de 1, et ne rapetisse pas', () => {
    expect(taille(p(), 2)).toBeCloseTo(0.55)
    expect(taille(p(), 3)).toBeGreaterThan(taille(p(), 2))
    expect(taille(p({ eau: 1 }), 2)).toBeCloseTo(0.71)
    expect(taille(p({ eau: 5 }), 9)).toBe(1)
    expect(taille(p(), 1)).toBeCloseTo(0.55)
  })
  it('elle boit une fois par jour, et plus quand elle est grande', () => {
    expect(aSoif(p(), 2)).toBe(true)
    expect(aSoif(p({ eau: 1, dernier: 2 }), 2)).toBe(false)
    expect(aSoif(p({ eau: 1, dernier: 2 }), 3)).toBe(true)
    expect(aSoif(p({ eau: 3 }), 2)).toBe(false)
  })
})

describe('les traces', () => {
  it('reconnaissent leur forme et refusent le reste', () => {
    expect(estJardin([p()])).toBe(true)
    expect(estJardin([p({ place: 6 })])).toBe(false)
    expect(estJardin('x')).toBe(false)
    expect(estReve({ mot: 'lit', jour: 1, faits: ['lit'] })).toBe(true)
    expect(estReve({ mot: 'voisin', jour: 1, faits: [] })).toBe(false)
    expect(estBateau({ nom: 'eau', jour: 1, vus: ['pont'] })).toBe(true)
    expect(estBateau({ nom: '', jour: 1, vus: [] })).toBe(false)
    expect(bateauLance()).toBeNull()
  })
})
