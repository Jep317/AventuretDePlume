import { describe, expect, it } from 'vitest'
import { Annexes, assainir, BourseDuJeu, CLE_ANNEXES, GEMMES_DE_DEPART, JEUX, PAGES, type Stock, type Trace } from './annexes'

const memoire = (contenu?: string): Stock & { m: Map<string, string> } => {
  const m = new Map<string, string>(contenu === undefined ? [] : [[CLE_ANNEXES, contenu]])
  return { m, getItem: (k) => m.get(k) ?? null, setItem: (k, v) => void m.set(k, v), removeItem: (k) => void m.delete(k) }
}
const estTexte = (t: Trace): t is string => typeof t === 'string'

describe('le catalogue des jeux annexes', () => {
  it('compte les 28 jeux, chacun une fois, tous sur une page de l’album', () => {
    expect(JEUX.map((j) => j.numero).sort((a, b) => a - b)).toEqual(Array.from({ length: 28 }, (_, i) => i + 1))
    expect(new Set(JEUX.map((j) => j.id)).size).toBe(28)
    for (const p of PAGES) expect(JEUX.filter((j) => j.page === p.id).length).toBeGreaterThan(0)
    expect(JEUX.every((j) => PAGES.some((p) => p.id === j.page))).toBe(true)
  })
})

describe('le registre des jeux annexes', () => {
  it('passe d’une page à l’autre : timbre une seule fois, traces, gemmes, vus', () => {
    const s = memoire()
    const a = new Annexes(s)
    expect(a.reussir('mot-doux')).toBe(true)
    expect(a.reussir('mot-doux')).toBe(false)
    a.noter('couleur', 'bleu')
    a.gagner(5)
    a.voir('album')
    const b = new Annexes(s)
    expect(b.timbres()).toEqual(['mot-doux'])
    expect(b.lire().reussis['mot-doux']).toBe(2)
    expect(b.trace('couleur', estTexte)).toBe('bleu')
    expect(b.gemmes()).toBe(GEMMES_DE_DEPART + 5)
    expect(b.vu('album')).toBe(true)
  })
  it('deux pages ouvertes ne s’effacent pas l’une l’autre', () => {
    const s = memoire()
    const a = new Annexes(s), b = new Annexes(s)
    a.reussir('mot-doux')
    b.reussir('theatre')
    a.voir('x')
    expect(b.timbres()).toEqual(['mot-doux', 'theatre'])
  })
  it('une seule bourse avec le jeu : ses gemmes changent, rien d’autre de sa sauvegarde', () => {
    const s = memoire(), a = new Annexes(s, new BourseDuJeu(s))
    expect(a.gemmes()).toBe(GEMMES_DE_DEPART)                      // pas encore de partie du jeu : la bourse d'essai
    const save = { version: 2, gems: 7, owned: ['beanie:bleu'], progress: { d1: { bestStars: 2 } } }
    s.setItem('plume.save', JSON.stringify(save))
    expect(a.gemmes()).toBe(7)
    expect(a.gagner(20)).toBe(27)
    expect(a.depenser(28)).toBe(false)
    expect(a.depenser(5)).toBe(true)
    expect(JSON.parse(s.getItem('plume.save')!)).toEqual({ ...save, gems: 22 })
    expect(a.lire().gemmes).toBe(GEMMES_DE_DEPART)
    s.setItem('plume.save', '{abîmée')
    a.gagner(1)
    expect(s.getItem('plume.save')).toBe('{abîmée')
  })
  it('ne dépense pas ce qu’on n’a pas, et refuse un nombre qui n’a pas de sens', () => {
    const a = new Annexes(memoire())
    expect(a.depenser(GEMMES_DE_DEPART + 1)).toBe(false)
    expect(a.gemmes()).toBe(GEMMES_DE_DEPART)
    expect(a.depenser(GEMMES_DE_DEPART)).toBe(true)
    expect(a.gemmes()).toBe(0)
    expect(() => a.gagner(-3)).toThrow()
    expect(() => a.depenser(1.5)).toThrow()
  })
  it('résiste à un contenu illisible, et garde ce qui se lit encore', () => {
    for (const x of ['', '{', 'null', '[]', '"a"', '12']) expect(new Annexes(memoire(x)).timbres()).toEqual([])
    const r = assainir({ reussis: { 'mot-doux': 2, inconnu: 3, theatre: -1 }, timbres: ['mot-doux', 'mot-doux', 7, 'inconnu'], traces: { bon: { a: [1, 'b'] }, vide: null }, gemmes: 'beaucoup', vus: ['x', 3] })
    expect(r).toEqual({ version: 1, reussis: { 'mot-doux': 2 }, timbres: ['mot-doux'], traces: { bon: { a: [1, 'b'] } }, gemmes: GEMMES_DE_DEPART, vus: ['x'] })
  })
  it('une trace de la mauvaise forme vaut « pas de trace »', () => {
    const a = new Annexes(memoire())
    a.noter('couleur', 12)
    expect(a.trace('couleur', estTexte)).toBeNull()
  })
  it('vit le temps de la page si le navigateur refuse de garder', () => {
    const plein: Stock = { getItem: () => null, setItem: () => { throw new Error('plein') }, removeItem: () => {} }
    for (const s of [plein, null]) {
      const a = new Annexes(s)
      expect(a.reussir('mot-doux')).toBe(true)
      expect(a.reussir('mot-doux')).toBe(false)
      expect(a.timbres()).toEqual(['mot-doux'])
    }
  })
})
