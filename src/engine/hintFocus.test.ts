import { describe, expect, it } from 'vitest'
import { DEFAULT_DICTEES } from '../data/dictees'
import { HINT_FOCUS } from '../data/hintFocus'
import { chooseHint, focusOf, foundPositions, parseFocus } from './hintFocus'
import { askHelp, newAttempt, typeChar, validate } from './training'

const D = Object.fromEntries(DEFAULT_DICTEES.map((d) => [d.id, d]))
const word = (key: string) => {
  const [d, w] = key.split('/')
  return D[d].words.find((x) => x.id === w)!
}
const typed = (s: string, a = newAttempt()) => Array.from(s).reduce((x, c) => typeChar(x, c), a)
const A = (s: string) => Array.from(s)

describe('repères des indices', () => {
  it('chaque repère correspond au mot et à ses indices', () => {
    for (const [key, ats] of Object.entries(HINT_FOCUS)) {
      const w = word(key)
      expect(w, key).toBeTruthy()
      expect(ats.length, key).toBe(w.hints!.length)
      for (const at of ats) {
        const p = parseFocus(at)
        expect(p.text, key).toBe(w.text)
        expect(p.positions.length, key).toBeGreaterThan(0)
      }
      expect(focusOf(w).every((f) => f !== null), key).toBe(true)
    }
  })
  it('indices modifiés par le parent : plus de repères', () => {
    const w = { ...word('d7/quand'), hints: [{ text: 'Autre indice.' }, ...word('d7/quand').hints!.slice(1)] }
    expect(focusOf(w).every((f) => f === null)).toBe(true)
  })
})

describe('lettres trouvées', () => {
  it('aligne la réponse sur le mot', () => {
    expect([...foundPositions(A('beaucou'), 'beaucoup')]).toEqual([0, 1, 2, 3, 4, 5, 6])
    expect(foundPositions(A('fleure'), 'fleur').has(4)).toBe(false) // r suivi d'un e en trop
    expect(foundPositions(A('chantez'), 'chanter').has(6)).toBe(false)
    expect(foundPositions(A('chantez'), 'chanter').has(1)).toBe(true)
  })
})

describe("choix de l'indice", () => {
  it("donne l'indice sur ce qui manque", () => {
    expect(chooseHint(word('d2/beaucoup'), [], A('beaucou'))).toBe(2) // lettre muette p
    expect(chooseHint(word('d2/beaucoup'), [], A('bocoup'))).toBe(0) // eau
    expect(chooseHint(word('d2/beaucoup'), [], A('beaukoup'))).toBe(1) // c, puis ou
    expect(chooseHint(word('d6/chanter'), [], A('chanté'))).toBe(1) // er
    expect(chooseHint(word('d3/fleur'), [], A('fleure'))).toBe(2) // sans e après
    expect(chooseHint(word('d8/lunettes'), [], A('lunettes'.slice(0, 7)))).toBe(2)
  })
  it('garde les suites dans l\u2019ordre (lettre muette en 3 temps)', () => {
    const w = word('d7/quand')
    expect(chooseHint(w, [], A('quan'))).toBe(2)
    expect(chooseHint(w, [2], A('quant'))).toBe(3)
    expect(chooseHint(w, [2, 3], A('quans'))).toBe(4)
    // tout est donné sauf « qu » et « an » : la muette est trouvée, on revient à l'ordre
    expect(chooseHint(w, [2, 3, 4], A('kand'))).toBe(0)
    expect(chooseHint(w, [0, 1, 2, 3, 4], A('kand'))).toBe(null)
  })
  it('sans indice sur la partie fausse : ordre habituel', () => {
    expect(chooseHint(word('d3/ballon'), [], A('bellon'))).toBe(0)
    expect(chooseHint(word('d3/ballon'), [0], A('bellon'))).toBe(1)
  })
  it('dans le jeu : la 3e erreur donne l\u2019indice de la lettre muette', () => {
    const w = word('d2/beaucoup')
    let r = validate(typed('beaucou'), w)
    r = validate(typed('beaucou', { ...r.attempt, input: [] }), w)
    expect(r.feedback.type).toBe('locate')
    r = validate(typed('beaucout', r.attempt), w)
    expect(r.feedback).toMatchObject({ type: 'hint', hint: { text: 'Il y a une lettre muette à la fin du mot.' } })
    // l'enfant corrige la muette mais se trompe sur « eau »
    r = validate(typed('bocoup', { ...r.attempt, input: [], locked: 0 }), w)
    expect(r.feedback).toMatchObject({ type: 'hint', hint: { text: 'Le son [o] s\u2019écrit eau.' } })
  })
  it('« pendant » sans t : indice sur la lettre muette, pas sur les « en » / « an » (retour de Jérémie, 21/12)', () => {
    const w = word('d9/pendant')
    expect(chooseHint(w, [], A('pendan'))).toBe(2)
    expect(chooseHint(w, [2], A('pendan'))).toBe(3)
    expect(chooseHint(w, [], A('pandant'))).toBe(0)
    // dans le jeu : 3 fois « pendan »
    let r = validate(typed('pendan'), w)
    r = validate(typed('pendan', { ...r.attempt, input: [] }), w)
    expect(r.feedback.type).toBe('locate')
    r = validate(typed('', r.attempt), w)
    expect(r.feedback).toMatchObject({ type: 'hint', hint: { text: 'Il y a une lettre muette à la fin du mot.' } })
    // avec l'ampoule après une erreur
    const b = validate(typed('pendan'), w)
    expect(askHelp(b.attempt, w).feedback).toMatchObject({ type: 'hint', hint: { text: 'Il y a une lettre muette à la fin du mot.' } })
  })
  it('mots voisins : deux graphies d\u2019un son et une lettre muette oubliée', () => {
    const cas: [string, string][] = [
      ['d5/enfant', 'enfan'],
      ['d5/temps', 'tem'],
      ['d7/quand', 'quan'],
      ['d7-plus/devant', 'devan'],
      ['d8/dent', 'den'],
      ['d9/apres', 'aprè'],
    ]
    for (const [k, a] of cas) {
      const w = word(k)
      expect(w.hints![chooseHint(w, [], A(a))!].text, k).toMatch(/lettres? muettes?/)
    }
  })
})

describe('chaque mot à plusieurs sortes d\u2019indices a ses repères', () => {
  it('sinon l\u2019indice suit l\u2019ordre et peut viser des lettres déjà justes', () => {
    const seule = (t: string[]) =>
      t.length === 3 && /lettres? muettes?/.test(t[0]) && /muettes?|lettres/.test(t[1]) && /muettes?/.test(t[2])
    for (const d of DEFAULT_DICTEES)
      for (const w of d.words) {
        const t = (w.hints ?? []).map((h) => h.text)
        if (t.length < 2 || seule(t)) continue
        expect(HINT_FOCUS[`${d.id}/${w.id}`], `${d.id}/${w.id}`).toBeTruthy()
      }
  })
})
