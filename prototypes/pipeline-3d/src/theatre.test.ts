import { describe, expect, it } from 'vitest'
import { motAEcrire } from './ecrire'
import { CAHIER_VIDE as vide, DICTEES, estCahier, FINS, HEROS, LIEUX, memePiece, morceaux, MOTS_A_ECRIRE, NARRATION, nue, PAGES_DU_CAHIER, phrases, PROBLEMES, ranger, sousTitre, titre, trous, type Cahier, type Piece } from './theatre.textes'

const TOUTES: Piece[] = HEROS.flatMap((h) => LIEUX.flatMap((o) => PROBLEMES.flatMap((p) => FINS.map((f) => ({ hero: h.id, ou: o.id, probleme: p.id, fin: f.id })))))

describe('le petit théâtre : le texte', () => {
  it('54 pièces, quatre phrases, quatre mots à écrire, tous des dictées et tous enregistrés', () => {
    expect(TOUTES).toHaveLength(54)
    for (const p of TOUTES) for (const fois of [0, 1]) {
      const t = trous(p, fois)
      expect(t).toHaveLength(4)
      expect(t.some((x) => x.mot === (fois ? 'alors' : 'tout à coup'))).toBe(true)
      for (const x of t) { expect(motAEcrire(x.mot).text).toBe(x.mot); expect(MOTS_A_ECRIRE).toContain(x.mot) }
    }
    for (const m of MOTS_A_ECRIRE) expect(DICTEES.some((x) => x.texte === `Écris : ${motAEcrire(m).say ?? m}.`)).toBe(true)
  })
  it('un mot ne se lit nulle part avant d’être écrit : ni sur les cartes, ni dans le texte à trous', () => {
    const cartes = [...HEROS, ...LIEUX, ...PROBLEMES, ...FINS].map((c) => c.texte.toLowerCase()).join(' ')
    const contient = (t: string, m: string) => new RegExp(`(^|[^\\p{L}])${m}([^\\p{L}]|$)`, 'u').test(t)
    for (const m of MOTS_A_ECRIRE) expect(contient(cartes, m)).toBe(false)
    for (const p of TOUTES) for (const fois of [0, 1]) trous(p, fois).forEach((x, k) => {
      const vu = [0, 1, 2, 3].filter((i) => i <= x.phrase).flatMap((i) => morceaux(p, fois, k, i)).filter((y) => y.etat === 'texte' || y.etat === 'fait').map((y) => y.texte.toLowerCase()).join(' ')
      expect(contient(vu, x.mot)).toBe(false)
    })
  })
  it('les morceaux redonnent la phrase ; elle accorde « elle » avec Margot', () => {
    for (const p of TOUTES) phrases(p).forEach((t, i) => expect(morceaux(p, 0, 9, i).map((x) => x.texte).join('')).toBe(nue(t)))
    expect(nue(phrases({ hero: 'margot', ou: 'mer', probleme: 'soleil', fin: 'dodo' })[1])).toBe('Elle a très chaud.')
  })
  it('les voix à enregistrer sont en nombre fini', () => {
    expect(NARRATION).toHaveLength(18)
    expect(new Set(TOUTES.map((p) => titre(p) + sousTitre(p))).size).toBe(54)
  })
})
describe('le cahier', () => {
  it('garde chaque pièce une fois, les neuf dernières, et toujours la préférée', () => {
    let c = ranger(vide, TOUTES[0])
    c = { ...c, preferee: 0 }
    for (const p of TOUTES) c = ranger(c, p)
    expect(c.pieces).toHaveLength(PAGES_DU_CAHIER)
    expect(memePiece(c.pieces[c.preferee], TOUTES[0])).toBe(true)
    expect(memePiece(c.pieces.at(-1)!, TOUTES.at(-1)!)).toBe(true)
    expect(estCahier(JSON.parse(JSON.stringify(c)))).toBe(true)
  })
  it('refuse une trace mal formée', () => {
    for (const x of [null, 3, [], {}, { ...vide, preferee: 0 }, { ...vide, pieces: [{ hero: 'hector' }] }, { ...vide, brouillon: [{ piece: TOUTES[0] }] }]) expect(estCahier(x as never)).toBe(false)
    expect(estCahier(vide)).toBe(true)
  })
})
