import { readdirSync, readFileSync } from 'node:fs'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { DEFAULT_DICTEES } from '../../../src/data/dictees'
import { dicteesDuParent } from '../../../src/adventure/socle/dictees-du-parent'

/** Ouvre une page neuve avec cette sauvegarde du jeu. */
const ouvrir = (sauvegarde: unknown) => {
  vi.resetModules()
  vi.stubGlobal('localStorage', { getItem: (k: string) => (k === 'plume.save' ? (typeof sauvegarde === 'string' ? sauvegarde : JSON.stringify(sauvegarde)) : null) })
}
const mot = (id: string, text: string, plus = {}) => ({ id, text, ...plus })
beforeEach(() => vi.resetModules())
afterEach(() => vi.unstubAllGlobals())

describe('les réglages du parent, suivis par l’aventure', () => {
  it('le volume et le clavier ; sans réglage, ou illisibles, ceux d’avant', async () => {
    ouvrir({ settings: { volume: 0.25, layout: 'azerty' } })
    let r = await import('./reglages-parent')
    expect([r.volumeDuParent(), r.clavierAzerty()]).toEqual([0.25, true])
    ouvrir({ settings: { volume: 0 } })
    r = await import('./reglages-parent')
    expect(r.volumeDuParent()).toBe(0)
    for (const s of ['{abîmée', 'null', {}, { settings: null }, { settings: { volume: 'fort', layout: 3 } }]) {
      ouvrir(s)
      r = await import('./reglages-parent')
      expect([r.volumeDuParent(), r.clavierAzerty()]).toEqual([1, false])
    }
  })
  it('la longueur des textes : tout seul d’après les dictées réussies, ou celle du parent', async () => {
    const save = (n: number, textes: string) => ({ dictees: Array.from({ length: 22 }, (_, i) => ({ id: `d${i}` })), progress: Object.fromEntries(Array.from({ length: n }, (_, i) => [`d${i}`, { bestStars: 2 }])), settings: { textes } })
    for (const [s, attendue] of [[{}, 'P1'], ['{abîmée', 'P1'], [save(11, 'auto'), 'P1'], [save(12, 'auto'), 'P3'], [save(22, 'auto'), 'P5'], [save(22, 'P1'), 'P1'], [save(0, 'P5'), 'P5']] as const) {
      ouvrir(s)
      expect((await import('./page')).VERSION).toBe(attendue)
    }
  })
  it('une partie fabriquée par une page garde la longueur montrée : son contexte porte `version`', () => {
    const sans = readdirSync(__dirname).filter((f) => f.endsWith('.ts') && !f.endsWith('.test.ts') && /outils: \[\] \}/.test(readFileSync(`${__dirname}/${f}`, 'utf8')))
    expect(sans).toEqual([])
  })
  it('aucun son fabriqué ne va droit aux haut-parleurs : il passe par `sortie`', () => {
    const droit = readdirSync(__dirname).filter((f) => f.endsWith('.ts') && !f.startsWith('reglages-parent') && /\.destination\b/.test(readFileSync(`${__dirname}/${f}`, 'utf8')))
    expect(droit).toEqual([])
  })
})

describe('les dictées du parent', () => {
  it('garde ses changements, ajoute celles qui manquent, laisse celles qu’il a retirées', () => {
    expect(dicteesDuParent(null)).toBe(DEFAULT_DICTEES)
    expect(dicteesDuParent({ dictees: 'x' })).toBe(DEFAULT_DICTEES)
    const d = dicteesDuParent({ dictees: [null, { id: 'd1', words: [mot('a', 'girafe'), null, mot('b', ' ')] }, { id: 'sans-mots' }], removedDefaults: ['d2'] })
    expect(d[0].words.map((w) => w.text)).toEqual(['girafe'])
    expect(d.map((x) => x.id)).toEqual(['d1', ...DEFAULT_DICTEES.map((x) => x.id).filter((x) => x !== 'd1' && x !== 'd2')])
  })
  it('ses indices et sa prononciation servent ; un mot retiré reste écrit par une scène faite pour lui', async () => {
    const sans = DEFAULT_DICTEES.map((d) => ({ ...d, words: d.words.filter((w) => w.text !== 'ballon').map((w) => (w.text === 'chanter' ? { ...w, say: 'chan-ter', hints: [{ text: 'Mon indice' }] } : w)) }))
    ouvrir({ dictees: [...sans, { id: 'parent', number: 99, title: 'À nous', words: [mot('g', 'girafe')] }] })
    const { motAEcrire, motsPossibles } = await import('./ecrire')
    expect(motAEcrire('chanter')).toMatchObject({ say: 'chan-ter', hints: [{ text: 'Mon indice' }] })
    expect(motAEcrire('girafe').id).toBe('g')
    expect(motsPossibles()).toContain('girafe')
    expect(motsPossibles()).not.toContain('ballon')
    expect(motAEcrire('ballon').hints?.length).toBeGreaterThan(0)
  })
  it('le courrier : un colis pour sa dictée ; aucun pour une dictée sans mot d’un seul tenant', async () => {
    ouvrir({ dictees: [{ id: 'parent', words: [mot('g', 'girafe')] }, { id: 'groupes', words: [mot('t', 'tout à coup')] }] })
    const { courrierPour, dictablesPour } = await import('../../../src/adventure/courrier/jeu')
    const sauvegarde = { progress: { parent: { bestStars: 2 }, groupes: { bestStars: 3 } } }
    expect(courrierPour(sauvegarde, 1).filter((x) => x.startsWith('colis-'))).toEqual(['colis-parent'])
    expect(dictablesPour(sauvegarde, 1)).toEqual(['girafe'])
  })
})
