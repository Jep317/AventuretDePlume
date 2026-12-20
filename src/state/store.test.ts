import { describe, expect, it } from 'vitest'
import { defaultSave, gainFromChest, sanitize } from './store'
import { ITEMS, keyOf } from '../data/wardrobe'

describe('sauvegarde', () => {
  it('ignore les anciens réglages du micro de lecture et garde les autres', () => {
    const base = defaultSave()
    const old = {
      ...base,
      settings: { ...base.settings, micOn: false, volume: 0.4, engine: 'web', readingExact: false, pronThreshold: 0.8, pronCompare: false, pronGoogle: false },
      progress: { 'lec-p26-1a': { gauge: 0, challengeUnlocked: false, bestStars: 2, challengesDone: 1, words: {} } },
    }
    const s = sanitize(JSON.parse(JSON.stringify(old)))
    expect(s.settings).toEqual({ ...base.settings, micOn: false, volume: 0.4 })
    expect(s.progress['lec-p26-1a'].bestStars).toBe(2)
  })

  it('ajoute les nouvelles dictées fournies à une ancienne sauvegarde, sauf celles supprimées', () => {
    const old = { ...defaultSave(), dictees: defaultSave().dictees.filter((d) => d.id === 'd7'), removedDefaults: ['d3'] }
    const s = sanitize(JSON.parse(JSON.stringify(old)))
    expect(s.dictees.map((d) => d.id)).toEqual(['d1', 'd2', 'd4', 'd5', 'd6', 'd7', 'd7-plus', 'd8', 'd9', 'd10'])
  })

  it('migre une sauvegarde d’avant l’archipel : progression gardée, liste en plus ajoutée en branche', () => {
    const base = defaultSave()
    const old = {
      ...base,
      dictees: base.dictees.filter((d) => !d.branchOf).map(({ island, kind, branchOf, ...d }) => d),
      progress: { d7: { gauge: 40, challengeUnlocked: false, bestStars: 2, challengesDone: 1, words: {} } },
      gems: 12,
    }
    const s = sanitize(JSON.parse(JSON.stringify(old)))
    expect(s.progress.d7.bestStars).toBe(2)
    expect(s.gems).toBe(12)
    expect(s.dictees.find((d) => d.id === 'd7-plus')).toMatchObject({ id: 'd7-plus', kind: 'liste', branchOf: 'd7' })
    expect(s.dictees.find((d) => d.id === 'd7')?.kind).toBeUndefined()
  })

  it('ajoute les crochets de la dictée complète à un texte non modifié, garde un texte modifié', () => {
    const base = defaultSave()
    const old = {
      ...base,
      dictees: base.dictees.map((d) =>
        d.id === 'd3'
          ? { ...d, text: 'Un garçon arrive à l\u2019école avec son ballon. Eléna a un livre sur la nature. Alors, elle le montre à Naël. Nélya a une belle robe avec des fleurs.' }
          : d.id === 'd4'
            ? { ...d, text: 'Mon texte à moi.' }
            : d,
      ),
    }
    const s = sanitize(JSON.parse(JSON.stringify(old)))
    expect(s.dictees.find((d) => d.id === 'd3')?.text).toContain('[Un garçon arrive]')
    expect(s.dictees.find((d) => d.id === 'd4')?.text).toBe('Mon texte à moi.')
  })
})

describe('objet trouvé dans un coffre', () => {
  const [a, b] = ITEMS.filter((i) => i.slot === ITEMS[0].slot)
  const other = ITEMS.find((i) => i.slot !== a.slot)!

  it('met d’office le premier objet d’une famille', () => {
    const r = gainFromChest(defaultSave(), keyOf(a.id, a.colors[0]))
    expect(r.equipped).toBe(true)
    expect(r.s.equipped).toEqual([keyOf(a.id, a.colors[0])])
  })

  it('ne met pas d’office un deuxième objet ou une autre couleur de la même famille', () => {
    const s0 = { ...defaultSave(), owned: [keyOf(a.id, a.colors[0])], equipped: [] as string[] }
    for (const key of [keyOf(b.id, b.colors[0]), keyOf(a.id, a.colors[1])]) {
      const r = gainFromChest(s0, key)
      expect(r.equipped).toBe(false)
      expect(r.s.owned).toContain(key)
      expect(r.s.equipped).toEqual([])
    }
  })

  it('le premier objet d’une autre famille est mis sans enlever le reste', () => {
    const s0 = { ...defaultSave(), owned: [keyOf(a.id, a.colors[0])], equipped: [keyOf(a.id, a.colors[0])] }
    const r = gainFromChest(s0, keyOf(other.id, other.colors[0]))
    expect(r.equipped).toBe(true)
    expect(r.s.equipped).toEqual([keyOf(a.id, a.colors[0]), keyOf(other.id, other.colors[0])])
  })
})
