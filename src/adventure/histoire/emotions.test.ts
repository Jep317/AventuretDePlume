import { describe, expect, it } from 'vitest'
import { EMOTIONS, reglageVoix, visageDe, type Emotion } from '../noyau/emotions'
import { QUI_CASE, type Moment } from '../noyau/types'
import { speechOf } from '../noyau/voix'
import { AVENTURE } from './index'
import { PAROLES_PONT } from './pont'
import { ARRIVEES_PROLOGUE } from './prologue'

/** Toutes les répliques des fiches : pas `dit` et répliques des issues de gestes. */
function repliques(moments: Moment[]): { ou: string; qui: string; texte: string; emotion?: Emotion }[] {
  return moments.flatMap((m) =>
    m.pas.flatMap((p) => {
      if (p.t === 'dit') return [{ ou: m.id, ...p }]
      if (p.t === 'geste') return p.issues.flatMap((i) => (i.dit ? [{ ou: `${m.id}/${i.id}`, ...i.dit }] : []))
      return []
    }),
  )
}

const toutes = repliques(AVENTURE.moments)
const caracteres = new Map((AVENTURE.caracteres ?? []).map((c) => [c.id, c]))

describe('émotions et caractères', () => {
  it('trouve bien les répliques', () => {
    expect(toutes.length).toBeGreaterThan(100)
  })

  it('chaque réplique du prologue, du pont, de la rive est et de la tempête porte une émotion valide', () => {
    const sans = toutes.filter((r) => !r.emotion).map((r) => `${r.ou} : ${r.texte}`)
    expect(sans).toEqual([])
    for (const r of toutes) {
      expect(EMOTIONS).toContain(r.emotion!.nom)
      expect([1, 2, 3]).toContain(r.emotion!.force)
    }
  })

  it('les répliques dites hors des moments (arrivées, pont) en portent une aussi', () => {
    for (const a of ARRIVEES_PROLOGUE) expect(a.dit.emotion).toBeDefined()
    for (const d of [PAROLES_PONT.arrivee, PAROLES_PONT.prendre, ...PAROLES_PONT.repare]) expect(d.emotion).toBeDefined()
    expect(Object.keys(PAROLES_PONT.ton).sort()).toEqual(['enfants', 'plusQueDeux', 'toc'])
  })

  it('chaque personnage qui parle a une fiche de caractère complète', () => {
    const parlent = new Set([...toutes.map((r) => r.qui), ...PAROLES_PONT.repare.map((d) => d.qui)].filter((q) => q !== QUI_CASE))
    expect([...parlent].filter((q) => !caracteres.has(q))).toEqual([])
    for (const c of caracteres.values()) {
      expect(c.traits.length, c.id).toBeGreaterThanOrEqual(3)
      expect(c.parle && c.joie && c.tristesse, c.id).toBeTruthy()
      expect(EMOTIONS).toContain(c.repos.nom)
    }
  })

  it('les habitants des boîtes aux lettres (QUI_CASE) et les déclarés ont une fiche', () => {
    for (const p of AVENTURE.personnages) expect(caracteres.has(p.id), p.id).toBe(true)
  })

  it('les fiches de caractère ont des identifiants uniques', () => {
    expect(caracteres.size).toBe(AVENTURE.caracteres!.length)
  })

  it('la voix reçoit l’émotion de la réplique', () => {
    const p = AVENTURE.moments.find((m) => m.id === 'la-sacoche')!.pas.find((x) => x.t === 'dit' && x.cle === 'B6')!
    expect(speechOf(AVENTURE, p)?.emotion).toMatchObject({ nom: 'tristesse', force: 3 })
  })

  it('les réglages de voix et de visage restent dans leurs bornes', () => {
    for (const c of caracteres.values())
      for (const nom of EMOTIONS)
        for (const force of [1, 2, 3] as const) {
          const v = reglageVoix(c, { nom, force })
          expect(v.exaggeration).toBeGreaterThanOrEqual(0.25)
          expect(v.exaggeration).toBeLessThanOrEqual(1)
          expect(v.cfgWeight).toBeGreaterThanOrEqual(0.2)
          expect(v.cfgWeight).toBeLessThanOrEqual(0.7)
          for (const x of Object.values(visageDe({ nom, force }))) expect(x).toBeLessThanOrEqual(1)
        }
    // Un personnage lent et retenu parle plus posément qu'une bavarde très expressive.
    const lent = reglageVoix(caracteres.get('capitaine'), { nom: 'joie', force: 2 })
    const vive = reglageVoix(caracteres.get('margot'), { nom: 'joie', force: 2 })
    expect(lent.exaggeration).toBeLessThan(vive.exaggeration)
    expect(lent.cfgWeight).toBeLessThan(vive.cfgWeight)
  })
})
