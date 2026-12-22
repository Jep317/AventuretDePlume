import { beforeEach, describe, expect, it, vi } from 'vitest'

/** Un localStorage de poche, posé avant de lire le magasin (il lit la sauvegarde en se chargeant). */
const box = new Map<string, string>()
vi.stubGlobal('localStorage', { getItem: (k: string) => box.get(k) ?? null, setItem: (k: string, v: string) => box.set(k, v), removeItem: (k: string) => box.delete(k) })
const { defaultSave, getState, openChest, buyItem, sanitize, setState, wear } = await import('./store')
const { receiveAdventureGifts } = await import('./adventureGifts')
const { ALL_KEYS, itemName } = await import('../data/wardrobe')
const CAP = 'casquette:marine'
const registry = (r: unknown) => box.set('plume.aventure.annexes.essai', typeof r === 'string' ? r : JSON.stringify(r))

describe('la casquette de Barnabé au vestiaire', () => {
  beforeEach(() => { box.clear(); setState(() => ({ ...defaultSave(), gems: 40, owned: ['hat:violet'], equipped: ['hat:violet'] })) })

  it('entre au vestiaire quand l’aventure l’a donnée, une fois, sans rien changer d’autre', () => {
    receiveAdventureGifts()
    expect(getState().owned).toEqual(['hat:violet'])
    registry({ vus: ['recu:casquette'] })
    const before = getState()
    receiveAdventureGifts()
    receiveAdventureGifts()
    expect(getState()).toEqual({ ...before, owned: ['hat:violet', CAP] })
    wear(CAP)
    expect(getState().equipped).toEqual([CAP])
    expect(sanitize(JSON.parse(JSON.stringify(getState()))).owned).toContain(CAP)
    expect(itemName(CAP)).toBe('la casquette de Barnabé')
  })
  it('un registre illisible ne casse rien', () => {
    for (const r of ['{', '[]', 'null', { vus: 3 }]) { registry(r); expect(receiveAdventureGifts).not.toThrow() }
    expect(getState().owned).toEqual(['hat:violet'])
  })
  it('ne s’achète pas et ne sort pas d’un coffre', () => {
    expect(buyItem(CAP).ok).toBe(false)
    setState((s) => ({ ...s, owned: ALL_KEYS.filter((k) => k !== CAP), pendingChests: 20, chestsOpened: 0 }))
    for (let i = 0; i < 20; i++) openChest()
    expect(getState().owned).not.toContain(CAP)
  })
})
