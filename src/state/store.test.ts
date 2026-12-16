import { describe, expect, it } from 'vitest'
import { defaultSave, sanitize } from './store'

describe('sauvegarde', () => {
  it('ajoute les nouvelles dictées fournies à une ancienne sauvegarde, sauf celles supprimées', () => {
    const old = { ...defaultSave(), dictees: defaultSave().dictees.filter((d) => d.id === 'd7'), removedDefaults: ['d3'] }
    const s = sanitize(JSON.parse(JSON.stringify(old)))
    expect(s.dictees.map((d) => d.id)).toEqual(['d1', 'd2', 'd4', 'd5', 'd6', 'd7', 'd7-plus'])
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
    expect(s.dictees.at(-1)).toMatchObject({ id: 'd7-plus', kind: 'liste', branchOf: 'd7' })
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
