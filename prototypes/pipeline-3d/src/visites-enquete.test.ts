import { describe, expect, it } from 'vitest'
import { AVENTURE } from '../../../src/adventure/histoire'
import { DEFIS_MYSTERE } from '../../../src/adventure/histoire/mystere'
import { motPresDe, nu } from './toucher-mot'

describe('toucher un mot de la page', () => {
  const mots = [{ mot: 'Victor,', x: 0, y: 0, l: 0.04, h: 0.01 }, { mot: ':', x: 0.03, y: 0, l: 0.002, h: 0.01 }, { mot: 'Olga', x: 0.06, y: 0, l: 0.03, h: 0.01 }]
  it('le mot le plus proche, sans la ponctuation seule ; rien trop loin', () => {
    expect(motPresDe(mots, 0.01, 0.002)?.mot).toBe('Victor,')
    expect(motPresDe(mots, 0.042, 0)?.mot).toBe('Olga')
    expect(motPresDe(mots, 0.01, 0.05)).toBeNull()
  })
  it('un mot se compare sans majuscule ni ponctuation', () => {
    expect(nu('Bérénice.')).toBe('bérénice')
    expect(nu('!')).toBe('')
  })
})
describe('les visites de l’enquête', () => {
  it('chaque mot attendu est écrit dans les trois longueurs, une seule fois, et mène à une issue du geste', () => {
    for (const [id, moment] of [['carnet-de-rosalie', 'chez-rosalie'], ['page-des-gardiens', 'la-page-des-gardiens']]) {
      const d = DEFIS_MYSTERE.find((x) => x.id === id)!, m = AVENTURE.moments.find((x) => x.id === moment)!
      const g = m.pas.find((p) => p.t === 'geste')
      if (g?.t !== 'geste' || d.attendu.type !== 'un') throw new Error(id)
      expect(d.mots!.length).toBe(d.attendu.parmi.length)
      expect(g.issues.map((x) => x.id).sort()).toEqual([...d.attendu.parmi].sort())
      for (const v of ['P1', 'P3', 'P5'] as const) for (const mot of d.mots!) expect(d.versions[v]!.texte!.split(/\s+/).filter((x) => nu(x) === nu(mot)), `${id} ${v} ${mot}`).toHaveLength(1)
    }
  })
})
