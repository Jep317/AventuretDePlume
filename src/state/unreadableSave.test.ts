import { afterEach, describe, expect, it, vi } from 'vitest'
import { defaultSave, readSaveFile } from './store'

const KEY = 'plume.save'
const ASIDE = 'plume.save.illisible'

/** Ouvre le jeu avec ce contenu dans le navigateur ; `full` : la mémoire refuse la mise de côté. */
async function open(entries: Record<string, string>, full = false) {
  const m = new Map(Object.entries(entries))
  vi.stubGlobal('localStorage', {
    getItem: (k: string) => m.get(k) ?? null,
    setItem: (k: string, v: string) => {
      if (full && k === ASIDE) throw new Error('mémoire pleine')
      m.set(k, v)
    },
  })
  vi.spyOn(console, 'warn').mockImplementation(() => {})
  vi.resetModules()
  return { m, store: await import('./store') }
}
afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

const good = JSON.stringify({ ...defaultSave(), gems: 500 })
const cut = good.slice(0, -20)

describe('sauvegarde illisible', () => {
  it('est mise de côté telle quelle avant que la nouvelle partie s’enregistre', async () => {
    const { m, store } = await open({ [KEY]: cut })
    store.markIntroSeen()
    expect(JSON.parse(m.get(KEY)!).seenIntro).toBe(true)
    expect(store.unreadableSaves()).toEqual([cut])
  })

  it('garde aussi celle qui se lit mais contient un mot abîmé', async () => {
    const bad = JSON.stringify({ ...JSON.parse(good), dictees: [{ id: 'x', words: [{ id: 1 }] }] })
    const { store } = await open({ [KEY]: bad })
    expect(store.unreadableSaves()).toEqual([bad])
  })

  it('n’est gardée qu’une fois, et n’efface pas une plus ancienne', async () => {
    const { store } = await open({ [KEY]: cut, [ASIDE]: JSON.stringify(['ancienne', cut]) })
    expect(store.unreadableSaves()).toEqual(['ancienne', cut])
  })

  it('est gardée même si la liste des copies est elle-même abîmée', async () => {
    const { store } = await open({ [KEY]: cut, [ASIDE]: '["ancienne' })
    expect(store.unreadableSaves()).toEqual(['["ancienne', cut])
  })

  it('n’est jamais écrasée si elle n’a pas pu être mise de côté, sauf choix du parent', async () => {
    const { m, store } = await open({ [KEY]: cut }, true)
    store.markIntroSeen()
    expect(m.get(KEY)).toBe(cut)
    store.replaceAll(readSaveFile(good))
    expect(JSON.parse(m.get(KEY)!).gems).toBe(500)
  })

  it('une bonne sauvegarde se charge sans rien mettre de côté', async () => {
    const { m, store } = await open({ [KEY]: good })
    expect(store.getState().gems).toBe(500)
    expect(m.has(ASIDE)).toBe(false)
  })
})

describe('import d’un fichier', () => {
  it('accepte un export du jeu, même de la première version', () => {
    expect(readSaveFile(good).gems).toBe(500)
    const { version: _v, companion: _c, companions: _cs, hearts: _h, ...old } = defaultSave()
    expect(readSaveFile(JSON.stringify({ ...old, version: 1, gems: 7, owned: ['hat'] }))).toMatchObject({ gems: 7, owned: ['hat:violet'], companion: 'owl' })
  })

  it.each(['{}', '[]', 'null', '3', '{"version":1,"parties":{}}'])('refuse un autre fichier : %s', (t) => {
    expect(() => readSaveFile(t)).toThrow('n’est pas une sauvegarde')
  })

  it('refuse un fichier abîmé', () => {
    expect(() => readSaveFile(cut)).toThrow('abîmé')
  })
})
