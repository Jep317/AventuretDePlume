import { describe, expect, it } from 'vitest'
import { Plateau, estGouter, PLATEAU_MAX } from './gouter'
import { clientsDuGouter, prixDe } from './gouter-commandes'
import { CADEAUX, GOURMANDISES, GOUTERS, GOUTS, LISTE, MONNAIE, MONNAIE_VINGT, SERVI } from './gouter.textes'
import { ecrit, estMenu, etiquettesDuJour, lireMenu } from './ardoise'
import { HECTOR, MILO } from './ardoise.textes'
import { Phrase } from './etiquettes-phrase'

describe('le goûter', () => {
  it('chaque goûter se sert : le plateau suffit, les prix se paient, chacun a sa réplique', () => {
    for (let fois = 0; fois < 60; fois++) for (const c of clientsDuGouter(fois)) {
      const p = new Plateau(c.veut)
      for (const q of LISTE) for (let k = 0; k < (c.veut[q] ?? 0); k++) expect(p.poser(q)).toBe(true)
      expect(p.poses.length).toBeLessThan(PLATEAU_MAX)          // une place de reste : on peut se tromper
      expect(p.valider()).toBe('juste')
      expect(prixDe(c.veut)).toBeLessThan(c.donne ?? 20)
      expect(SERVI[c.qui]).toBeTruthy()
      if (c.donne) expect((c.donne > 10 ? MONNAIE_VINGT : MONNAIE)[c.qui]).toBeTruthy()
    }
  })
  it('à force de rejouer, les billets changent et les calculs montent', () => {
    const vus = new Set<string>()
    for (let fois = GOUTERS.length; fois < 60; fois++) {
      const l = clientsDuGouter(fois), aise = fois >= 2 * GOUTERS.length
      expect(clientsDuGouter(fois)).toEqual(l)
      expect(new Set(l.map((c) => c.qui)).size).toBe(3)
      expect(new Set(l.map((c) => prixDe(c.veut))).size).toBe(3)
      expect(l.map((c) => c.donne)).toEqual([undefined, aise ? 20 : undefined, 20])
      for (const c of l) { expect(prixDe(c.veut)).toBeGreaterThanOrEqual(aise ? 10 : 7); expect(prixDe(c.veut)).toBeLessThanOrEqual(aise ? 19 : 12) }
      vus.add(l.map((c) => c.billet).join('|'))
    }
    expect(vus.size).toBe(60 - GOUTERS.length)
  })
  it('un billet dit exactement ce que le client veut', () => {
    const N: Record<string, number> = { un: 1, une: 1, deux: 2, trois: 3 }
    for (let fois = GOUTERS.length; fois < 60; fois++) for (const { billet, veut } of clientsDuGouter(fois)) {
      const lu: Record<string, number> = {}, fois2 = billet.includes('la même chose') ? 2 : 1
      for (const [, n, mot] of billet.toLowerCase().matchAll(/(une?|deux|trois) ([a-zé]+)/g)) {
        const g = LISTE.find((q) => (n.startsWith('un') ? GOURMANDISES[q].nom : GOURMANDISES[q].plusieurs) === mot)
        expect(g, billet).toBeTruthy()
        lu[g!] = N[n] * fois2
      }
      expect(lu, billet).toEqual(veut)
    }
  })
  it('les aides montent, puis ce qui est bon reste et l’enfant finit', () => {
    const p = new Plateau({ brioche: 2, sable: 1 })
    expect(p.valider()).toBe('vide')
    p.poser('brioche'); p.poser('tarte')
    expect(p.valider()).toBe('relire')
    expect(p.valider()).toBe('autre')
    p.poser('brioche'); p.poser('brioche')
    expect(p.valider()).toBe('garde')
    expect(p.poses).toEqual(['brioche', 'brioche'])
    p.poser('sable')
    expect(p.valider()).toBe('juste')
  })
  it('dit ce qui est en trop ou ce qui manque', () => {
    const p = new Plateau({ chou: 2 })
    p.poser('chou'); p.valider()
    expect(p.valider()).toBe('manque')
    const q = new Plateau({ chou: 1 })
    q.poser('chou'); q.poser('chou'); q.valider()
    expect(q.valider()).toBe('trop')
  })
  it('chacun a un péché mignon à lui, que l’indice ne nomme pas', () => {
    expect(new Set(Object.values(GOUTS).map((g) => g.aime)).size).toBe(LISTE.length)
    for (const [qui, g] of Object.entries(GOUTS)) {
      expect(g.indice.toLowerCase()).not.toContain(GOURMANDISES[g.aime].nom)
      expect(CADEAUX[qui].bien).toHaveLength(2)
    }
  })
  it('une trace abîmée ne compte pas', () => {
    expect(estGouter({ panier: ['tarte'], offerts: { tarte: 2 }, trouves: [] })).toBe(true)
    expect(estGouter({ panier: ['pizza'], offerts: {}, trouves: [] })).toBe(false)
    expect(estGouter('tarte')).toBe(false)
  })
})
describe('l’ardoise', () => {
  it('à chaque fois, douze menus possibles, tous lisibles et servis', () => {
    for (let fois = 0; fois < 12; fois++) {
      const { etiquettes, bonnes } = etiquettesDuJour(fois)
      expect(new Set(etiquettes).size).toBe(7)
      expect(bonnes).toHaveLength(12)
      expect(() => new Phrase(etiquettes, bonnes)).not.toThrow()
      for (const b of bonnes) {
        const m = lireMenu(b, 1)
        expect(estMenu(m)).toBe(true)
        expect(ecrit(m)).toBe(b.join(' '))
        expect(HECTOR[m.garni] && MILO[m.sauce]).toBeTruthy()
      }
    }
  })
  it('une trace abîmée ne compte pas', () => { expect(estMenu({ base: 'pizza', garni: 'nuages', sauce: 'miel', jour: 1 })).toBe(false) })
})
