import { describe, expect, it } from 'vitest'
import { GARDIENS } from '../../../src/adventure/histoire/gardiens'
import { annexes, disponible, jeuDe, PAGE_DES_GARDIENS_LUE } from './annexes'
import { aColler, clochetteLue, estPhotos, JEU as PHOTOS, melees } from './photos-capitaine'
import * as P from './photos-capitaine.textes'
import { ajouter, estJournaux, ordre, prochain } from './reporter'
import * as T from './reporter.textes'

const sansNoms = (o: unknown) => JSON.stringify(o)
describe('la gazette de Margot', () => {
  it('trois titres différents par image, celui de Margot s’exclame, les autres non', () => {
    for (const n of T.NUMEROS) {
      expect(new Set(Object.values(T.TITRES[n])).size).toBe(3)
      expect(T.TITRES[n].margot).toMatch(/^[A-Z]+ ! .* !$/)
      expect(T.TITRES[n].vrai + T.TITRES[n].faux).not.toContain('!')
    }
  })
  it('le vrai titre change de place d’un numéro à l’autre', () => {
    for (let fois = 0; fois < 4; fois++) for (const n of T.NUMEROS) expect([...ordre(n, fois)].sort()).toEqual([...T.CHOIX].sort())
    const places = T.NUMEROS.map((n, i) => ordre(n, i).indexOf('vrai'))
    for (let i = 1; i < places.length; i++) expect(places[i]).not.toBe(places[i - 1])
  })
  it('un numéro après l’autre, puis le plus ancien se refait', () => {
    let l = [] as ReturnType<typeof ajouter>
    for (const n of T.NUMEROS) { expect(prochain(l)).toBe(n); l = ajouter(l, { id: n, premier: 'vrai' }) }
    expect(prochain(l)).toBe('banc')
    l = ajouter(l, { id: 'banc', premier: 'margot' })
    expect(l.length).toBe(4)
    expect(l.at(-1)).toEqual({ id: 'banc', premier: 'margot' })
  })
  it('une trace abîmée ne compte pas', () => {
    expect(estJournaux([{ id: 'banc', premier: 'faux' }])).toBe(true)
    expect(estJournaux([{ id: 'lune', premier: 'faux' }])).toBe(false)
    expect(estJournaux({ id: 'banc' })).toBe(false)
  })
})
describe('l’album du Capitaine', () => {
  it('six photos en deux tours, trois légendes différentes chacune, la bonne partout possible', () => {
    expect(P.TOURS.flat().sort()).toEqual([...P.PHOTOS].sort())
    for (const p of P.PHOTOS) {
      expect(new Set(P.LEGENDES[p]).size).toBe(3)
      expect(melees(p, 0).find((x) => x.id === p)!.texte).toBe(P.LEGENDES[p][0])
    }
    expect(new Set(P.PHOTOS.map((p) => melees(p, 0).findIndex((x) => x.id === p))).size).toBeGreaterThan(1)
  })
  it('les noms des gardiens viennent de l’histoire ; ni violet, ni tunnel, ni qui écrit', () => {
    const tout = sansNoms(P)
    for (const g of GARDIENS) expect(tout).toContain(g.nom)
    expect(tout.toLowerCase()).not.toMatch(/violet|tunnel|galerie|terrier|écri[tv]|encre/)
  })
  it('on reprend où on s’est arrêté ; après deux tours, un tour entier', () => {
    expect(aColler({ collees: [], tour: 0 })).toEqual(['victor', 'olga', 'fanal'])
    expect(aColler({ collees: ['victor'], tour: 0 })).toEqual(['olga', 'fanal'])
    expect(aColler({ collees: ['victor', 'olga', 'fanal'], tour: 1 })).toEqual(['berenice', 'capitaine', 'fete'])
    expect(aColler({ collees: [...P.PHOTOS], tour: 2 })).toEqual(['victor', 'olga', 'fanal'])
    expect(estPhotos({ collees: ['lune'], tour: 0 })).toBe(false)
  })
  it('l’album attend la page des gardiens ; la clochette lue se retrouve', () => {
    expect(jeuDe(PHOTOS).apres).toBe(PAGE_DES_GARDIENS_LUE)
    expect(disponible(PHOTOS)).toBe(false)
    annexes.voir(PAGE_DES_GARDIENS_LUE)
    expect(disponible(PHOTOS)).toBe(true)
    expect(clochetteLue()).toBe(false)
    annexes.noter(PHOTOS, { collees: ['olga'], tour: 0 })
    expect(clochetteLue()).toBe(true)
  })
})
