import { describe, expect, it } from 'vitest'
import { speechOf } from '../noyau/voix'
import type { Pas } from '../noyau/types'
import { AVENTURE } from './index'
import { MOMENTS_MYSTERE } from './mystere'

/**
 * Les répliques du prologue vivant (M1 à M10, R5 à R12), validées par Jérémie le 21/12 : elles sont dans les
 * fiches, à leur place, avec leur repère (`cle`) pour la mise en scène des pages 3D.
 */
const moment = (id: string) => AVENTURE.moments.find((m) => m.id === id)!
const cles = (pas: Pas[]) => pas.flatMap((p) => (p.t === 'dit' && p.cle ? [p.cle] : []))
const parCle = (id: string, cle: string) => moment(id).pas.find((p) => p.t === 'dit' && p.cle === cle) as Extract<Pas, { t: 'dit' }>

describe('prologue vivant : les répliques validées', () => {
  it("l'arrivée : le dialogue en mer, l'accostage, puis le quai, dans l'ordre", () => {
    expect(cles(moment('arrivee').pas)).toEqual(['M1', 'M2', 'M3', 'M4', 'M5', 'M6', 'M7', 'M7a', 'M8', 'M9', 'M10', 'R5', 'R6', 'R7', 'R8', 'R8a', 'R8b'])
    const types = moment('arrivee').pas.map((p) => (p.t === 'dit' ? p.cle ?? p.qui : p.t))
    // Le défi de la lettre vient juste après la consigne de lecture, Margot répond après la lecture, Plume part ensuite ;
    // un coup de vent emporte des lettres, Margot les suit (elle ne fera que passer à la poste, avec son mot).
    expect(types.slice(types.indexOf('R6'))).toEqual(['R6', 'temps', 'R7', 'defi', 'margot', 'R8', 'temps', 'R8a', 'temps', 'R8b', 'effets'])
    expect(parCle('arrivee', 'R8a').qui).toBe('margot')
    expect(parCle('arrivee', 'R8b').qui).toBe('plume')
  })
  it('qui parle : Ondine mène le bateau, Plume répond', () => {
    expect(['M1', 'M3', 'M5', 'M8', 'M9'].map((c) => parCle('arrivee', c).qui)).toEqual(['ondine', 'ondine', 'ondine', 'ondine', 'ondine'])
    expect(['M2', 'M4', 'M6', 'M7', 'M10', 'R5', 'R6', 'R7', 'R8'].every((c) => parCle('arrivee', c).qui === 'plume')).toBe(true)
    expect(AVENTURE.personnages.some((p) => p.id === 'ondine')).toBe(true)
  })
  it('la poste : R9 en entrant, R10 juste avant de toucher la sacoche', () => {
    const p = moment('la-sacoche').pas
    expect(cles(p)).toEqual(['R9', 'B1', 'PB1', 'B2', 'B3', 'PB2', 'B4', 'B5', 'B6', 'PB3', 'B7', 'PB4', 'B8a', 'B8b', 'B9', 'R10'])
    expect(p[0]).toMatchObject({ t: 'dit', cle: 'R9' })
    const r10 = p.findIndex((x) => x.t === 'dit' && x.cle === 'R10')
    expect(p[r10 + 1].t).toBe('geste')
  })
  it('la poste : Barnabé dit sa blessure et sa peine, et ne dit pas qui a écrit la lettre', () => {
    const p = moment('la-sacoche').pas
    for (const c of ['B1', 'B2', 'B3', 'B4', 'B5', 'B6', 'B7', 'B8a', 'B8b', 'B9']) expect(parCle('la-sacoche', c).qui).toBe('barnabe')
    for (const c of ['PB1', 'PB2', 'PB3', 'PB4']) expect(parCle('la-sacoche', c).qui).toBe('plume')
    for (const x of p) if (x.t === 'dit') expect(speechOf(AVENTURE, x)).not.toBeNull()
    // L'autrice reste secrète : aucun nom de l'enquête n'est dit à la poste.
    expect(p.some((x) => x.t === 'dit' && /bérénice|mamie|taupe/i.test(x.texte))).toBe(false)
  })
  it('le tri : R11 à la première lettre seulement, ensuite l’enveloppe est à lire (R11b, sans le prénom) ; R12 à chaque bonne case', () => {
    expect(cles(moment('trier.l1').pas)).toEqual(['R11'])
    expect(['trier.l2', 'trier.l3'].map((id) => cles(moment(id).pas))).toEqual([['R11b'], ['R11b']])
    for (const id of ['trier.l2', 'trier.l3']) expect(moment(id).pas.some((p) => p.t === 'dit' && /Mila|Lucien|Hector/.test(p.texte))).toBe(false)
    for (const id of ['trier.l1', 'trier.l2', 'trier.l3']) {
      const g = moment(id).pas.find((x) => x.t === 'geste') as Extract<Pas, { t: 'geste' }>
      expect(g.issues.find((i) => i.id === 'bonne-case')?.dit).toMatchObject({ qui: 'plume', cle: 'R12' })
    }
  })
  it('les consignes (ce que l’enfant doit faire) sont marquées : R7, R10, R11, R11b, et V2, V18c, C1 dans la tournée, GZ1, GZ2 (la gazette) et P0 sur la place le matin, P2 et PN1 au pont, CF1 et CF2 chez Firmin, G1 et G2 au grenier et pour la passe, CT1b et CT2b au chantier à trois, BL1 et BL2 au bateau des loutres, RE2, RE4, RE5a, RE6a et RE6e à la halte, N2, N63, N3, NO1 (le nœud), VB1 à VB3, LA2, N28, N61a, N62, NR3, NR4 et NR4a pendant la tempête, et celles du chapitre « Là-haut » (MO) et de l’horloge (HO) ; celles de la fête (FE) sont dans fete.test.ts', () => {
    // Le mystère (MY) a les siennes, vérifiées par ses buts dans mystere.test.ts.
    const consignes = AVENTURE.moments.filter((m) => !MOMENTS_MYSTERE.includes(m)).flatMap((m) => m.pas.flatMap((p) => (p.t === 'dit' && p.consigne && !p.cle?.startsWith('FE') ? [p.cle] : [])))
    expect(consignes).toEqual(['R7', 'R10', 'R11', 'R11b', 'R11b', 'V2', 'V18c', 'C1', 'GZ1', 'GZ2', 'P0', 'P2', 'G1', 'PN1', 'CF1', 'CF2', 'G2', 'BL1', 'BL2', 'CT1b', 'CT2b', 'RE2', 'RE4', 'RE5a', 'RE6a', 'RE6e', 'N2', 'N63.port', 'N63.boulangerie', 'N63.riviere', 'N3', 'NO1', 'VB1', 'VB2', 'VB3', 'LA2', 'N28', 'N61a', 'N62', 'NR3', 'NR4', 'NR4a', 'MO1a', 'MO2a', 'MO3', 'MO17', 'BA2', 'BA3', 'MO18', 'MO19', 'MO20', 'MO33', 'MO30', 'MO31', 'MO30', 'MO31', 'MO10', 'MO21', 'MO22', 'MO22a', 'MO23', 'MO24', 'MO25', 'MO29', 'MO16a', 'MO16b', 'MO26',
      // L'horloge détraquée (lot HM, 24/12).
      'HO2', 'HO6', 'HO7', 'HO8', 'HO10', 'HO11', 'HO13', 'HO14', 'HO16', 'HO17a', 'HO17b', 'HO17c', 'HO17d', 'HO20a', 'HO19', 'HO20b', 'HO22', 'HO23', 'HO24', 'HO20c', 'HO26', 'HO28', 'HO30', 'HO31', 'HO32', 'HO39'])
  })
  it('la voix peut toutes les dire, et personne ne dit le nom de l’île avant la lecture de la lettre', () => {
    const p = moment('arrivee').pas
    for (const x of p) if (x.t === 'dit') expect(speechOf(AVENTURE, x)).not.toBeNull()
    const avant = p.slice(0, p.findIndex((x) => x.t === 'defi'))
    expect(avant.some((x) => x.t === 'dit' && /mirabou/i.test(x.texte))).toBe(false)
  })
})
