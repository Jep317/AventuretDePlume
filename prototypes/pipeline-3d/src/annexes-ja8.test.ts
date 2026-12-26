// Les règles des deux jeux du lot JA8 (la machine à inventions, la chanson de Pépin), sans écran.
import { describe, expect, it } from 'vitest'
import { DUOS, COUPLETS, SECONDS } from './chanson.textes'
import { Rime, versDe } from './chanson'
import { depart, Essai } from './machine'
import { COMMANDES, ecrire, ROULEAUX, type Phrase } from './machine.textes'

describe('la machine à inventions', () => {
  it('216 phrases, et chaque commande a la sienne sans dire son nom', () => {
    expect(ROULEAUX.map((l) => l.length)).toEqual([6, 6, 6])
    expect(ecrire([0, 0, 4])).toMatch(/^Un.*\.$/)
    for (const r of [0, 1, 2]) expect(new Set(COMMANDES.map((c) => c.bonne[r])).size).toBe(6)
    for (const c of COMMANDES) {
      const mot = ROULEAUX[0][c.bonne[0]].texte.split(' ').at(-1)!.toLowerCase()
      expect(c.lignes.join(' ').toLowerCase().split(/[^a-zà-ÿ]+/)).not.toContain(mot)
    }
  })
  it('au départ d’une commande, aucun rouleau n’est déjà juste', () => {
    for (let n = 0; n < 12; n++) for (const c of COMMANDES) depart(n, c.bonne).forEach((k, r) => expect(k).not.toBe(c.bonne[r]))
  })
  it('les aides ne donnent jamais la réponse entière', () => {
    for (const c of COMMANDES) {
      const e = new Essai(c.bonne, [...depart(0, c.bonne)] as Phrase)
      expect(e.tirer().type).toBe('autre')
      expect(e.tirer()).toEqual({ type: 'question', rouleau: 0 })
      for (let i = 0; i < 12; i++) expect(e.tirer().type).not.toBe('juste')
      expect(e.faux).toHaveLength(1)
      const r = e.faux[0]
      expect(e.restent[r].length).toBeGreaterThanOrEqual(2)
      expect(e.restent[r]).toContain(c.bonne[r])
      while (e.phrase[r] !== c.bonne[r]) e.tourner(r, 1)
      expect(e.tirer().type).toBe('juste')
    }
  })
})
describe('la chanson de Pépin', () => {
  it('deux mots riment, deux ne riment pas, jamais rangés pareil', () => {
    for (const c of COUPLETS) {
      expect(c.mots).toHaveLength(4)
      expect(c.riment).toHaveLength(2)
      for (const m of c.riment) expect(c.mots).toContain(m)
    }
    expect(new Set(COUPLETS.map((c) => c.mots.map((m) => c.riment.includes(m)).join())).size).toBeGreaterThan(2)
    expect(SECONDS).toHaveLength(8)
    expect(DUOS).toHaveLength(16)
    expect(versDe(COUPLETS.map((c) => c.riment[0]))).toHaveLength(8)
  })
  it('les aides : on relit, on écoute, puis un mot faux s’en va ; les deux rimes restent', () => {
    COUPLETS.forEach((c, k) => {
      const r = new Rime(k), faux = c.mots.filter((m) => !c.riment.includes(m))
      expect([faux[0], faux[1], faux[0], faux[1]].map((m) => r.essayer(m))).toEqual(['faux', 'ecoute', 'moins', 'moins'])
      expect([...r.partis].sort()).toEqual([...faux].sort())
      for (const m of c.riment) expect(r.essayer(m)).toBe('juste')
    })
  })
})
