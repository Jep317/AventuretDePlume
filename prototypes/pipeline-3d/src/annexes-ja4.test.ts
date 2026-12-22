import { describe, expect, it } from 'vitest'
import { choixDuJour, estCartes, melanger } from './carte-postale'
import * as C from './carte-postale.textes'
import { motAEcrire } from './ecrire'
import { Phrase } from './etiquettes-phrase'
import { MASCOTTES } from './heros'
import { aRendre, estTrouves, Recherche } from './objets-trouves'
import * as T from './objets-trouves.textes'

describe('les objets trouvés', () => {
  it('chacun a son objet, deux annonces qui ne le nomment pas, un merci', () => {
    const objets = Object.values(T.PERDUS).map((p) => p.objet)
    expect(new Set(objets).size).toBe(objets.length)
    expect(T.TOURS.flat().sort()).toEqual(Object.keys(T.PERDUS).sort())
    for (const [qui, p] of Object.entries(T.PERDUS)) {
      expect(T.SUR_L_ETAGERE).toContain(p.objet)
      for (const a of p.annonces) expect(a.toLowerCase()).not.toMatch(/chaussette|lunette|hélice|montre|collier|moufle|toupie|réveil/)
      expect(T.MERCIS[qui].qui).toBe(qui)
      expect(T.NOM[qui]).toBeTruthy()
    }
  })
  it('les aides montent, et l’enfant finit toujours', () => {
    const r = new Recherche('montre')
    expect(r.essayer('reveil')).toBe('relire')
    expect(r.ecartes).toEqual([])
    expect(r.essayer('reveil')).toBe('relire')          // la même erreur ne compte pas deux fois
    expect(r.essayer('toupie')).toBe('tout')
    expect(r.essayer('moufles')).toBe('ecarte')
    expect(r.ecartes).toEqual(['reveil', 'toupie', 'moufles'])
    expect(r.essayer('montre')).toBe('juste')
  })
  it('on rend tour par tour, on reprend où on s’est arrêté', () => {
    expect(aRendre([])).toEqual(['lucien', 'mila', 'milo'])
    expect(aRendre(['lucien'])).toEqual(['mila', 'milo'])
    expect(aRendre(['lucien', 'mila', 'milo'])).toEqual(['hector', 'lucie'])
    expect(aRendre(Object.keys(T.PERDUS))).toEqual([])
  })
  it('une trace abîmée ne compte pas', () => {
    expect(estTrouves({ rendus: ['mila'], tour: 1 })).toBe(true)
    expect(estTrouves({ rendus: ['barnabe'], tour: 1 })).toBe(false)
    expect(estTrouves({ rendus: [] })).toBe(false)
  })
})
describe('la carte postale', () => {
  it('chaque mascotte est un ami', () => expect(Object.keys(C.AMIS).sort()).toEqual(Object.keys(MASCOTTES).sort()))
  it('les mots écrits sont ceux des dictées, et ne se lisent pas ailleurs sur la carte', () => {
    for (const i of Object.values(C.IMAGES)) for (const [k, t] of i.trous.entries()) {
      const mot = C.motDe(t)
      expect(() => motAEcrire(mot)).not.toThrow()
      const autour = [i.legende, ...i.phrase, t.replace(C.MOT, ' '), ...i.trous.slice(0, k)].join(' ').toLowerCase().replace(C.MOT, '$1')
      expect(autour.split(/[^a-zà-ÿœ]+/)).not.toContain(mot)
    }
  })
  it('la phrase est mélangée, et se remet dans l’ordre', () => {
    for (const i of Object.values(C.IMAGES)) for (let fois = 0; fois < 3; fois++) {
      const m = melanger(i.phrase, fois)
      expect([...m].sort()).toEqual([...i.phrase].sort())
      expect(m[0]).not.toBe(i.phrase[0])
      expect(() => new Phrase(m, [[...i.phrase]])).not.toThrow()
    }
  })
  it('trois amis et trois images différents à chaque fois, jamais soi-même ; tous viennent', () => {
    for (const h of ['plume', 'rubis']) {
      const vus = new Set<string>()
      for (let f = 0; f < 7; f++) {
        const j = choixDuJour(f, h)
        expect(new Set(j.amis).size).toBe(3)
        expect(new Set(j.images).size).toBe(3)
        expect(j.amis).not.toContain(h)
        for (const x of [...j.amis, ...j.images]) vus.add(x)
      }
      expect(vus.size).toBe((h === 'plume' ? 7 : 6) + 4)
    }
  })
  it('une trace abîmée ne compte pas', () => {
    expect(estCartes({ cartes: [{ a: 'rubis', image: 'phare', recu: false }] })).toBe(true)
    expect(estCartes({ cartes: [{ a: 'rubis', image: 'lune', recu: false }] })).toBe(false)
    expect(estCartes([])).toBe(false)
  })
})
