import { describe, expect, it } from 'vitest'
import { defaultSave, sanitize } from './store'

describe('sauvegarde', () => {
  it('ajoute les nouvelles dictées fournies à une ancienne sauvegarde, sauf celles supprimées', () => {
    const old = { ...defaultSave(), dictees: defaultSave().dictees.filter((d) => d.id === 'd7'), removedDefaults: ['d3'] }
    const s = sanitize(JSON.parse(JSON.stringify(old)))
    expect(s.dictees.map((d) => d.id)).toEqual(['d1', 'd2', 'd4', 'd5', 'd6', 'd7'])
  })
})
