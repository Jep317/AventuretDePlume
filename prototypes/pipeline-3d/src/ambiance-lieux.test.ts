import { existsSync, readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { LIEUX_SONORES, sonDe } from './ambiance-lieux'
import { AVENTURE } from '../../../src/adventure/histoire'

const SONS = new URL('../apercus/prologue/sons/', import.meta.url)
const licences = readFileSync(new URL('LICENCES.md', SONS), 'utf8')
const noms = (cle: string) => { const s = sonDe(cle); return [...Object.keys(s.fond), ...(s.semis ?? []).flatMap((x) => x.noms)] }

describe('ce qu’on entend dans chaque lieu', () => {
  it('chaque son existe et son origine est écrite', () => {
    for (const cle of Object.keys(LIEUX_SONORES).flatMap((c) => [c, `${c.split('@')[0]}@soir`])) for (const n of noms(cle)) {
      expect(existsSync(new URL(`${n}.mp3`, SONS)), `${cle} : ${n}.mp3`).toBe(true)
      expect(licences, n).toContain(`\`${n}\``)
    }
  })
  it('chaque lieu où l’on joue dans l’histoire a un son', () => {
    const muets = AVENTURE.lieux.map((l) => l.id).filter((id) => !Object.keys(sonDe(id).fond).length)
    expect(muets).toEqual([])
  })
  it('le soir dehors, un grillon et plus de merle ; dedans, rien ne change', () => {
    expect(sonDe('village.place@soir').fond.grillon).toBeGreaterThan(0)
    expect(noms('village.place@soir').some((n) => n.startsWith('merle'))).toBe(false)
    expect(sonDe('village.poste@soir')).toEqual(sonDe('village.poste'))
  })
})
