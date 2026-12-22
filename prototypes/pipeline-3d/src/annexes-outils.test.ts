import { describe, expect, it } from 'vitest'
import { PHRASES_ECRIRE } from './annexes.textes'
import { motAEcrire, motsPossibles } from './ecrire'
import { Phrase } from './etiquettes-phrase'
import { enSacs, Somme } from './payer'

describe('écrire un mot : seulement ceux des dictées', () => {
  it('trouve un mot avec ses indices, même en majuscule, et refuse les autres', () => {
    expect(motAEcrire('chez').text).toBe('chez')
    expect(motAEcrire('Tout à coup').text).toBe('tout à coup')
    expect(motAEcrire('chanter').hints?.length).toBeGreaterThan(0)
    expect(() => motAEcrire('boulangerie')).toThrow(/dictées/)
  })
  it('propose des mots qui s’écrivent tous', () => {
    const mots = motsPossibles()
    expect(mots.length).toBeGreaterThan(40)
    for (const m of mots) expect(motAEcrire(m).text).toBe(m)
  })
  it('les phrases de Plume n’ont pas de blanc à remplir', () => {
    expect(PHRASES_ECRIRE).toHaveLength(13)
    for (const p of PHRASES_ECRIRE) expect(p.texte).not.toMatch(/[{}]/)
  })
})

describe('composer une phrase', () => {
  const E = ['le bateau', 'dort', 'Ce matin,', 'le chat', 'sur']
  const B = [['Ce matin,', 'le chat', 'dort', 'sur', 'le bateau']]
  const mettre = (f: Phrase, t: string[]) => t.forEach((x) => f.poser(E.indexOf(x)))
  it('pose à la première place libre, rend, et accepte la phrase juste', () => {
    const f = new Phrase(E, B)
    mettre(f, ['Ce matin,', 'dort', 'le chat'])
    f.retirer(1)
    f.retirer(2)
    mettre(f, ['le chat', 'dort'])
    expect(f.valider()).toBe('incomplete')
    mettre(f, ['sur', 'le bateau'])
    expect(f.valider()).toBe('juste')
  })
  it('aide de plus en plus, et l’enfant finit toujours', () => {
    const f = new Phrase(E, B)
    const faux = ['Ce matin,', 'le chat', 'sur', 'dort', 'le bateau']
    mettre(f, faux)
    expect(f.valider()).toBe('relire')
    expect(f.pleine).toBe(true)
    expect(f.valider()).toBe('debut')
    expect(f.textes()).toEqual(['Ce matin,', 'le chat', '', '', ''])
    expect(f.retirer(0)).toBe(false)
    mettre(f, ['sur', 'dort', 'le bateau'])
    expect(f.valider()).toBe('une-de-plus')
    expect(f.textes()[2]).toBe('dort')
    mettre(f, ['le bateau', 'sur'])
    expect(f.valider()).toBe('une-de-plus')
    mettre(f, ['le bateau'])
    expect(f.valider()).toBe('juste')
  })
  it('des étiquettes en trop, deux pareilles, plusieurs ordres, une phrase libre', () => {
    const f = new Phrase(['a', 'b', 'a', 'x'], [['a', 'b', 'a'], ['b', 'a', 'a']])
    ;[2, 1, 0].forEach((i) => f.poser(i))
    expect(f.valider()).toBe('juste')
    const g = new Phrase(['a', 'b', 'c'], [], 2)
    ;[2, 0, 1].forEach((i) => g.poser(i))
    expect(g.textes()).toEqual(['c', 'a'])
    expect(g.valider()).toBe('juste')
    expect(() => new Phrase(['a'], [['b']])).toThrow()
  })
})

describe('payer', () => {
  it('le moins de sacs possible', () => { expect(enSacs(18)).toEqual([10, 5, 2, 1]) })
  it('trop, pas assez, le total après deux erreurs, et l’enfant finit toujours', () => {
    for (let cible = 1; cible <= 40; cible++) {
      const s = new Somme(cible)
      expect(s.valider()).toBe('vide')
      s.poser(10); s.poser(10); s.poser(10); s.poser(10); s.poser(1)
      expect(s.valider()).toBe('trop')
      expect(s.totalMontre).toBe(false)
      s.valider()
      expect(s.totalMontre).toBe(true)
      for (let tours = 0; s.valider() !== 'juste'; tours++) {
        expect(tours).toBeLessThan(12)
        expect(s.total).toBeLessThanOrEqual(cible)
        if (!s.poses.length) s.poser(1)
        else if (s.total < cible) s.poser(enSacs(cible - s.total)[0])
      }
    }
  })
})
