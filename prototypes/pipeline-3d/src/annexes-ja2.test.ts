// Les règles des trois jeux du lot JA2 (étoiles, panneaux, pelotes), sans écran.
import { describe, expect, it } from 'vitest'
import { estEcharpe } from './echarpe'
import { auTrait, FIGURES, LARGE, HAUT, placesPieges } from './etoiles.figures'
import { PARAIT } from './etoiles.textes'
import { prochain } from './etoiles'
import { Rangement, textesDe } from './panneaux'
import { LIEUX, NOTES } from './panneaux.textes'
import { enSacs, Somme } from './payer'
import { COMMANDES, COULEURS } from './pelotes.textes'

describe('les étoiles', () => {
  it('une étoile par lettre, des pièges ailleurs, une réplique par figure', () => {
    for (const f of FIGURES) {
      expect(f.points).toHaveLength([...f.mot].length)
      const places = [...f.points, ...placesPieges(f)]
      for (const [x, y] of places) expect(x >= 0 && x <= LARGE && y >= 0 && y <= HAUT).toBe(true)
      for (const [x, y] of placesPieges(f)) {
        expect(auTrait(f, x, y)).toBeGreaterThanOrEqual(13)
        expect(Math.min(...f.points.map(([a, b]) => Math.hypot(a - x, b - y)))).toBeGreaterThan(20)
      }
      expect(PARAIT[f.mot]).toBeDefined()
    }
  })
  it('le prochain mot manque au ciel ; quand tout est trouvé, on recommence', () => {
    expect(prochain([], 0)).toBe(FIGURES[0])
    expect(prochain([FIGURES[0].mot], 1)).toBe(FIGURES[1])
    expect(prochain(FIGURES.map((f) => f.mot), 1)).toBe(FIGURES[1])
  })
})
describe('les pancartes', () => {
  it('mélangées, aucune n’est à sa place ; chaque nombre de fautes a sa phrase', () => {
    for (const [lieu, l] of Object.entries(LIEUX)) {
      const r = new Rangement(l.length)
      expect(r.fausses).toHaveLength(l.length)
      expect(new Set(Object.values(textesDe(lieu, r.ordre))).size).toBe(l.length)
      expect(NOTES.reste[l.length]).toBeDefined()
    }
  })
  it('des erreurs sans fin mènent au dernier échange, jamais à la réponse toute faite', () => {
    const r = new Rangement(4)
    const types = Array.from({ length: 6 }, () => r.valider().type)
    expect(types).toEqual(['reste', 'question', 'posee', 'posee', 'echange', 'echange'])
    expect(r.fausses).toHaveLength(2)
    expect(r.echanger(r.fausses[0], [...r.sures][0])).toBe(false)
    r.echanger(r.fausses[0], r.fausses[1])
    expect(r.valider().type).toBe('juste')
  })
})
describe('les pelotes', () => {
  it('chaque nombre se compose avec des paniers de dix et des pelotes, sur la table', () => {
    for (const c of COMMANDES.flat()) {
      const l = enSacs(c.n, [10, 1])
      expect(l.reduce((a, b) => a + b, 0)).toBe(c.n)
      expect(l.length).toBeLessThanOrEqual(20)
    }
  })
  it('l’arrangement garde les mêmes paquets', () => {
    const s = new Somme(15, [10, 1])
    for (let i = 0; i < 3; i++) { s.poses = [10, 10]; s.valider() }
    expect(s.poses).toEqual([10, 1])
  })
  it('une commande demande chaque couleur une fois, pas dans l’ordre de la caisse', () => {
    const caisse = COULEURS.map((c) => c.id)
    for (const c of COMMANDES) {
      expect(c.map((x) => x.couleur).sort()).toEqual([...caisse].sort())
      expect(c.map((x) => x.couleur)).not.toEqual(caisse)
    }
  })
  it('une couleur fausse se dit avant le compte ; à la troisième fois, seules les mauvaises pelotes s’en vont', () => {
    const s = new Somme(15, [10, 1], 'bleu')
    s.poser(1, 'rouge'); s.poser(10, 'bleu'); s.poser(1, 'jaune')
    expect([s.valider(), s.valider(), s.valider()]).toEqual(['variete', 'variete', 'variete-rangee'])
    expect(s.poses).toEqual([10])
    expect(s.erreurs).toBe(0)
    expect(s.valider()).toBe('pas-assez')
    s.poser(1, 'rouge'); s.retirer(1)
    for (let i = 0; i < 5; i++) s.poser(1, 'bleu')
    expect(s.valider()).toBe('juste')
  })
  it('une écharpe illisible vaut pas d’écharpe', () => {
    expect(estEcharpe({ pour: 'anatole', couleur: 'bleu', tricotee: true })).toBe(true)
    expect(estEcharpe({ pour: 'personne', couleur: 'bleu', tricotee: true })).toBe(false)
  })
})
