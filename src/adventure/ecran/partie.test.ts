import { describe, expect, it } from 'vitest'
import { begin, step, waiting } from '../noyau/actions'
import { ADVENTURE_TRIAL_KEY, type Stockage } from '../sauvegarde'
import { contextOf, HISTOIRE, jumpTo, keep, openSession, restartSession } from './partie'

const fakeStorage = (): Stockage & { data: Map<string, string> } => {
  const data = new Map<string, string>()
  return { data, getItem: (k) => data.get(k) ?? null, setItem: (k, v) => void data.set(k, v), removeItem: (k) => void data.delete(k) }
}

const joueur = { compagnon: 'owl', etoiles: {} }

describe('la partie d’essai tenue par l’écran', () => {
  it('ne livre que le début de l’histoire', () => {
    expect(HISTOIRE.moments.every((m) => m.tranche === 1)).toBe(true)
    expect(HISTOIRE.moments.some((m) => m.id === 'arrivee')).toBe(true)
  })

  it('une partie neuve s’ouvre sur l’arrivée, et s’enregistre sous la clé de l’essai seulement', () => {
    const st = fakeStorage()
    const s = openSession(st, joueur, 7)
    expect(waiting(HISTOIRE, s.etat, s.ctx)?.moment.id).toBe('arrivee')
    expect(s.enregistre).toBe(true)
    expect([...st.data.keys()]).toEqual([ADVENTURE_TRIAL_KEY])
  })

  it('sans étoile, les textes sont les plus courts ; le réglage du parent l’emporte', () => {
    expect(contextOf(joueur).version).toBe('P1')
    expect(contextOf({ ...joueur, reglage: 3 }).version).toBe('P3')
    expect(contextOf({ ...joueur, reglage: 5 }).version).toBe('P5')
  })

  it('la partie se reprend là où elle a été laissée, au milieu d’un moment', () => {
    const st = fakeStorage()
    let s = openSession(st, joueur, 7)
    s = keep(st, s, step(HISTOIRE, s.etat, s.ctx), '2026-12-20')
    s = keep(st, s, step(HISTOIRE, s.etat, s.ctx), '2026-12-20')
    const rang = waiting(HISTOIRE, s.etat, s.ctx)?.rang
    const repris = openSession(st, joueur, 99)
    expect(waiting(HISTOIRE, repris.etat, repris.ctx)?.rang).toBe(rang)
    expect(repris.etat.graine).toBe(7)
  })

  it('chaque compagnon a sa partie ; recommencer l’une ne touche pas l’autre', () => {
    const st = fakeStorage()
    let hibou = openSession(st, joueur, 1)
    while (waiting(HISTOIRE, hibou.etat, hibou.ctx)) hibou = keep(st, hibou, step(HISTOIRE, hibou.etat, hibou.ctx), '2026-12-20')
    hibou = keep(st, hibou, begin(HISTOIRE, hibou.etat, hibou.ctx, { type: 'aller', vers: 'village.place' }), '2026-12-20')
    const dragon = openSession(st, { compagnon: 'dragon', etoiles: {} }, 2)
    expect(dragon.etat.lieu).toBe('port.quai')
    const neuf = restartSession(st, dragon, 3)
    expect(neuf.data.parties.owl.lieu).toBe('village.place')
    expect(openSession(st, joueur, 5).etat.lieu).toBe('village.place')
  })

  it('un stockage qui refuse n’arrête pas la partie', () => {
    const st = fakeStorage()
    st.setItem = () => {
      throw new Error('plein')
    }
    const s = openSession(st, joueur, 7)
    expect(s.enregistre).toBe(false)
    expect(waiting(HISTOIRE, s.etat, s.ctx)?.moment.id).toBe('arrivee')
  })

  it('pour essayer un tableau, une partie neuve va tout droit à la poste, l’arrivée déjà vécue', () => {
    const st = fakeStorage()
    const s = jumpTo(st, openSession(st, joueur, 7), 8, 'village.poste')
    expect(s.etat.lieu).toBe('village.poste')
    expect(s.etat.joues.arrivee).toBe(1)
    expect(waiting(HISTOIRE, s.etat, s.ctx)).toBeNull()
    expect(openSession(st, joueur, 9).etat.lieu).toBe('village.poste')
    expect(jumpTo(st, s, 8, 'nulle.part')).toBe(s)
  })
})
