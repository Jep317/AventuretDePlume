import { beforeEach, describe, expect, it, vi } from 'vitest'

/** Un localStorage de poche, posé avant de lire le magasin ; `refuse` : la clé que la mémoire pleine n'accepte pas. */
const box = new Map<string, string>()
let refuse = ''
vi.stubGlobal('localStorage', {
  get length() { return box.size },
  key: (i: number) => [...box.keys()][i] ?? null,
  getItem: (k: string) => box.get(k) ?? null,
  setItem: (k: string, v: string) => {
    if (k === refuse) throw new Error('mémoire pleine')
    box.set(k, v)
  },
  removeItem: (k: string) => box.delete(k),
})
const { defaultSave, getState, setState } = await import('./store')
const { adventureEntries, readFullSave, restartStory, restoreSave, startedStories, writeSaveFile } = await import('./saveFile')

const PLUME = 'plume.aventure.reprise.essai'
const PISTACHE = 'plume.aventure.annexes.essai.pistache'
const parts = { [PLUME]: '{"version":1,"tableau":{"page":"tri.html"}}', [PISTACHE]: '{"vus":["recu:casquette"]}' }
const put = (e: Record<string, string>) => Object.entries(e).forEach(([k, v]) => box.set(k, v))

beforeEach(() => {
  refuse = ''
  box.clear()
  setState(() => ({ ...defaultSave(), gems: 40 }))
})

describe('recommencer l’histoire', () => {
  it('ne remet au début que la mascotte choisie, et garde ses jeux', () => {
    const roussette = PLUME + '.roussette'
    put({ ...parts, [roussette]: '{"version":1}' })
    expect(startedStories()).toEqual([{ key: PLUME, name: 'Plume' }, { key: roussette, name: 'Roussette' }])
    restartStory(roussette)
    expect(startedStories()).toEqual([{ key: PLUME, name: 'Plume' }])
    expect(adventureEntries()).toEqual(parts)
  })
})

describe('le fichier de sauvegarde', () => {
  it('emporte sur un autre appareil la partie de chaque mascotte, et rien des autres clés', () => {
    put({ ...parts, 'plume-ambiance': 'non', 'plume.save.illisible': '["x"]' })
    const file = writeSaveFile(getState())
    box.clear()
    setState(() => defaultSave())
    restoreSave(readFullSave(file))
    expect(getState().gems).toBe(40)
    expect(adventureEntries()).toEqual(parts)
    expect(box.has('plume-ambiance')).toBe(false)
    expect(JSON.parse(box.get('plume.save')!)).not.toHaveProperty('aventure')
  })

  it('remplace les parties de l’appareil par celles du fichier', () => {
    put(parts)
    const file = writeSaveFile(getState())
    put({ [PLUME]: 'autre', 'plume.aventure.souvenirs.essai.boulon': '{}' })
    restoreSave(readFullSave(file))
    expect(adventureEntries()).toEqual(parts)
  })

  it('un ancien fichier, sans aventure, s’importe et laisse les parties de l’appareil', () => {
    const file = JSON.stringify({ ...defaultSave(), gems: 7 })
    expect(writeSaveFile(getState())).not.toContain('aventure"')
    put(parts)
    restoreSave(readFullSave(file))
    expect(getState().gems).toBe(7)
    expect(adventureEntries()).toEqual(parts)
  })

  it('ne prend dans le fichier que des clés de l’aventure', () => {
    const read = (aventure: unknown) => readFullSave(JSON.stringify({ ...defaultSave(), aventure })).adventure
    expect(read({ [PLUME]: 'a', 'plume.save': 'x', [PISTACHE]: 3 })).toEqual({ [PLUME]: 'a' })
    for (const bad of [null, 3, 'x', [], {}]) expect(read(bad)).toBeNull()
  })

  it('ne change rien si la mémoire est pleine', () => {
    put(parts)
    const file = JSON.stringify({ ...defaultSave(), gems: 7, aventure: { [PLUME]: 'neuf', 'plume.aventure.zz': 'gros' } })
    refuse = 'plume.aventure.zz'
    expect(() => restoreSave(readFullSave(file))).toThrow('Rien n’a été changé')
    expect(getState().gems).toBe(40)
    expect(adventureEntries()).toEqual(parts)
  })
})
