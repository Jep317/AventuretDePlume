import { beforeEach, describe, expect, it, vi } from 'vitest'

const calls: { text: string; words: string[] }[][] = []
let fake: (t: { text: string; words: { text: string }[] }, j: number) => { prob: number; words: object[] } = () => ({ prob: 0, words: [] })
vi.mock('./pronunciada', async (orig) => {
  const m = await orig<typeof import('./pronunciada')>()
  return {
    ...m,
    scoreAll: async (_s: Float32Array, ts: { text: string; words: { text: string }[] }[]) => {
      calls.push(ts.map((t) => ({ text: t.text, words: t.words.map((w) => w.text) })))
      return ts.map((t, j) => fake(t, j))
    },
  }
})
const { chooseRange, pickRange, heardPrefix, orderCheck, scoreFinal, sentenceParts, sentenceTarget, isName } = await import('./sentence')

const S = 'J’ai dégusté une gaufre au sucre et trois gros bonbons.'
const T = 'Le frère de Tara adore les fruits.'
const word = (text: string, prob: number, extra: object = {}) => ({
  text,
  prob,
  omitted: false,
  start: 0,
  end: 0.1,
  phones: [{ ipa: 'a', prob }],
  ...extra,
})

beforeEach(() => {
  calls.length = 0
})

describe('phrases Pronunciada', () => {
  it('découpe la phrase sans perdre la ponctuation', () => {
    expect(
      sentenceParts(S)
        .map((p) => p.text)
        .join(''),
    ).toBe(S)
    expect(sentenceParts(S).filter((p) => p.word !== undefined).length).toBe(10)
  })
  it('prénom reconnu', () => {
    const t = sentenceTarget(T)!
    expect(isName(t, 3)).toBe(true)
    expect(isName(t, 0)).toBe(false)
  })
  it('mots allumés seulement à la suite et finis depuis un instant', () => {
    const t = sentenceTarget(S)!
    const r = {
      prob: 0.5,
      words: [word('a', 0.9, { end: 0.3 }), word('b', 0.9, { end: 0.8 }), word('c', 0.2, { end: 1 }), word('d', 0.9, { end: 1.2 })],
    }
    expect(heardPrefix(t, 0, r, 2)).toBe(2)
    expect(heardPrefix(t, 0, r, 1.0)).toBe(1) // « b » vient de finir
  })
  it('mot faux au milieu : à relire, la suite reste validée ; mots non lus sans verdict', async () => {
    fake = (t, j) =>
      j === 0 && calls.length === 1
        ? {
            prob: 0.5,
            words: t.words.map((w, k) => (k === 2 ? word(w.text, 0.2) : k > 5 ? word(w.text, 0.1, { omitted: true }) : word(w.text, 0.9))),
          }
        : { prob: 0.5, words: t.words.map((w) => word(w.text, 0.1)) }
    const vs = await scoreFinal(S, 0, new Float32Array(16000))
    expect(vs.map((v) => v.ok)).toEqual([true, true, false, true, true, true])
    // une seule analyse groupée de plus pour toutes les variantes (un envoi)
    expect(calls.length).toBe(2)
    expect(calls[1].length).toBeLessThanOrEqual(6)
  })
  // Deuxième envoi = la phrase « avec confusions » : le son facultatif ajouté à `text` est entendu (indice 4).
  const heardExtra = (text: string, timing: (w: string, k: number) => object = () => ({})) => {
    fake = (t) => ({
      prob: 0.9,
      words: t.words.map((w, k) =>
        calls.length === 2 && w.text === text
          ? word(w.text, 0.9, {
              ...timing(w.text, k),
              phones: [
                { ipa: 'a', prob: 0.9 },
                { ipa: 's', prob: 0.8, llr_del: 4 },
              ],
            })
          : word(w.text, 0.9, timing(w.text, k)),
      ),
    })
  }
  const sounds = (t: unknown, text: string) =>
    (t as { words: { text: string; syllables: { phones: { ipa: string; alts: [string, number][] }[] }[] }[] }).words
      .find((w) => w.text === text)!
      .syllables.flatMap((sy) => sy.phones)
  it('lettre muette prononcée dans la phrase : refusée, en une seule analyse de plus', async () => {
    heardExtra('trois')
    const vs = await scoreFinal(S, 0, new Float32Array(16000))
    expect(vs[7].ok).toBe(false)
    expect(vs[7].fault?.kind).toBe('ajout')
    expect(vs[7].fault?.label).toContain('s de « trois »')
    expect(vs.filter((v) => !v.ok).length).toBe(1)
    expect(calls.length).toBe(2)
    // la phrase avec confusions, plus le piège « trou » de « trois » (longueur différente)
    expect(calls[1].length).toBe(2)
  })
  it('liaison facultative refusée (« lit une »), obligatoire acceptée (« les étoiles »)', async () => {
    const L = 'Le soir, maman me lit une histoire sous les étoiles.'
    heardExtra('lit')
    let vs = await scoreFinal(L, 0, new Float32Array(16000))
    expect(vs.find((v) => v.text === 'lit')?.fault?.label).toContain('t de « lit »')
    calls.length = 0
    heardExtra('les')
    vs = await scoreFinal(L, 0, new Float32Array(16000))
    expect(vs.every((v) => v.ok)).toBe(true)
  })
  it('« les » relu seul : liaison retirée de la cible, et refusée si elle est dite', async () => {
    const L = 'Le soir, maman me lit une histoire sous les étoiles.'
    const seen: string[] = []
    fake = (t) => {
      seen.push(
        sounds(t, 'les')
          .map((p) => p.ipa)
          .join(''),
      )
      return {
        prob: 0.9,
        words: t.words.map((w) =>
          word(w.text, 0.9, {
            phones: [
              { ipa: 'l', prob: 0.9 },
              { ipa: 'e', prob: 0.9 },
              ...(calls.length === 2 ? [{ ipa: 's', prob: 0.8, llr_del: 4 }] : []),
            ],
          }),
        ),
      }
    }
    const vs = await scoreFinal(L, 8, new Float32Array(16000), 9)
    // mot exact sans la liaison, puis le même avec un s (ou z) facultatif
    expect(seen).toEqual(['le', 'les'])
    expect(vs[0].ok).toBe(false)
  })
  it('liaison seulement si le mot suivant est dit juste après', async () => {
    const B = 'Au zoo, j’ai vu beaucoup de beaux animaux.'
    const run = async (gap: number) => {
      calls.length = 0
      heardExtra('beaux', (w, k) => ({ start: k, end: k + 1 - (w === 'beaux' ? gap : 0) }))
      const vs = await scoreFinal(B, 0, new Float32Array(16000))
      return vs.find((v) => v.text === 'beaux')!.ok
    }
    expect(await run(0)).toBe(true)
    expect(await run(0.6)).toBe(false)
  })
  it('lettre muette pas jugée devant le même son (« trois sacs ») ni pour « est »', async () => {
    const E = 'Le livre d’Idrissa est près de la fenêtre.'
    heardExtra('est')
    const vs = await scoreFinal(E, 0, new Float32Array(16000))
    expect(vs.every((v) => v.ok)).toBe(true)
  })
  it('suite de la phrase seulement', async () => {
    fake = (t) => ({ prob: 0.9, words: t.words.map((w) => word(w.text, 0.9)) })
    await scoreFinal(S, 7, new Float32Array(16000))
    expect(calls[0][0].words).toEqual(['trois', 'gros', 'bonbons'])
  })
  it('navigateur : mots ajoutés et désordre', () => {
    expect(orderCheck('le chat dort', 'le chat dort')).toEqual({ extra: [], swapped: [] })
    expect(orderCheck('le chat dort', 'le gros chat dort').extra).toEqual(['gros'])
    expect(orderCheck('le chat dort', 'le dort chat').swapped.length).toBe(1)
  })
})

describe('partie cherchée', () => {
  const M = 'Le soir, maman me lit une histoire sous les étoiles.'
  const okBut = (...miss: number[]) => new Set([0, 1, 2, 3, 4, 5, 6, 7, 8, 9].filter((k) => !miss.includes(k)))
  it('le navigateur indique le mot relu', () => {
    expect(chooseRange(M, okBut(2, 6), 'histoire')).toEqual([[6, 7]])
    expect(chooseRange(M, okBut(2, 6), 'maman')).toEqual([[2, 3]])
  })
  it('sans indice', () => {
    expect(chooseRange(M, okBut(6), '')).toEqual([[6, 7]])
    expect(chooseRange(M, okBut(2, 6), '')).toEqual([
      [2, 3],
      [6, 7],
      [2, 10],
    ])
    expect(chooseRange(M, new Set(), 'blabla')).toEqual([
      [0, 10],
      [0, 1],
    ])
  })
})

describe('mots voisins relus avec', () => {
  it('« dans le » : on cherche les deux', () => {
    const B = 'Mon ballon est dans le jardin de Colin, à côté du sapin.'
    const ok = new Set([0, 1, 2, 4, 5, 6, 7, 8, 9, 10])
    expect(chooseRange(B, ok, 'dans le')).toEqual([[3, 5]])
  })
})

describe('premier mot relu seul', () => {
  const D = 'Dimanche, ils ont campé dans un joli champ.'
  it('« Dimanche » entendu : on essaie aussi le mot seul', () => {
    expect(chooseRange(D, new Set(), 'dimanche')).toEqual([
      [0, 1],
      [0, 2],
      [0, 8],
    ])
  })
  it('homophone écrit par le navigateur : « chant » compte pour « champ »', () => {
    const ok = new Set([0, 1, 2, 3, 4])
    expect(chooseRange(D, ok, 'un joli chant')).toEqual([[5, 8]])
    expect(orderCheck(D, 'dimanche ils ont campé dans un joli chant').extra).toEqual([])
  })
  it('« Dimanche » seul gagne contre toute la phrase', async () => {
    fake = (t) => ({
      prob: 0.5,
      words: t.words.map((w) => word(w.text, t.words.length === 1 ? 0.9 : 0.15, { omitted: t.words.length > 1 && w.text !== 'Dimanche' })),
    })
    const r = await pickRange(D, chooseRange(D, new Set(), 'dimanche'), new Float32Array(16000))
    expect(r.range).toEqual([0, 1])
  })
})

describe('sans indice du navigateur', () => {
  it('« dans » relu seul : la bonne partie est choisie, une seule analyse groupée', async () => {
    const B = 'Mon ballon est dans le jardin de Colin, à côté du sapin.'
    const ok = new Set([0, 1, 2, 4, 5, 6, 7, 8, 9, 10])
    const ranges = chooseRange(B, ok, '')
    fake = (t) => ({
      prob: 0.5,
      words: t.words.map((w) => word(w.text, w.text === 'dans' && t.words.length === 1 ? 0.8 : 0.1, { omitted: w.text !== 'dans' })),
    })
    const r = await pickRange(B, ranges, new Float32Array(16000))
    expect(r.range).toEqual([3, 4])
    expect(calls.length).toBe(1)
  })
})
