import { describe, expect, it } from 'vitest'
import { petiteHistoire } from '../epreuves/petite-histoire'
import { play, start } from './actions'
import { newGame } from './etat'
import { chooseVersion, textKey, textToShow } from './textes'
import type { Contexte, Defi, Histoire } from './types'

const pancarte: Defi = {
  id: 'pancarte',
  tranche: 1,
  but: 'lire la pancarte',
  attendu: { type: 'accompagne' },
  consigne: 'imprimerie',
  reponse: 'aucune',
  versions: { P1: { texte: 'Court.' }, P3: { texte: 'Un peu plus long.' }, P5: { aEcrire: 'version longue' } },
}
const etiquettes: Defi = {
  id: 'etiquettes',
  tranche: 1,
  but: 'lire une étiquette par objet',
  attendu: { type: 'par-objet', reponses: { cle: 'a', bloc: 'b' } },
  consigne: 'attachee',
  reponse: 'etiquette-imprimerie',
  versions: { P1: { parObjet: { cle: 'Clé', bloc: 'Bloc' } }, P3: { parObjet: { cle: 'La grande clé' }, aEcrire: 'le bloc' } },
}

function histoire(): Histoire {
  const h = petiteHistoire()
  h.defis.push(pancarte, etiquettes)
  h.moments.push({ id: 'lire', tranche: 1, lieu: 'a', fois: 'repetable', pas: [{ t: 'defi', defi: 'pancarte' }] })
  for (const objet of ['cle', 'bloc']) {
    h.moments.push({ id: `ranger-${objet}`, tranche: 1, lieu: 'a', fois: 'repetable', pas: [{ t: 'geste', geste: 'glisser', sur: 'porte-el', objet, defi: 'etiquettes', issues: [{ id: 'range' }] }] })
  }
  return h
}
const ctx = (version?: 'P1' | 'P3' | 'P5'): Contexte => ({ compagnon: 'plain', portes: [], outils: [], version })

describe('textes : la version qui va avec le palier', () => {
  it('prend la version demandée quand elle est écrite', () => {
    expect(chooseVersion(pancarte, 'P1')).toBe('P1')
    expect(chooseVersion(pancarte, 'P3')).toBe('P3')
  })

  it('une version pas encore écrite est remplacée par la plus proche, d’abord plus courte', () => {
    expect(chooseVersion(pancarte, 'P5')).toBe('P3')
    expect(chooseVersion({ ...pancarte, versions: { P5: { texte: 'Long.' } } }, 'P1')).toBe('P5')
    expect(chooseVersion({ ...pancarte, versions: {} }, 'P3')).toBeNull()
  })

  it('un texte par objet : chaque objet a sa propre version', () => {
    expect(chooseVersion(etiquettes, 'P3', 'cle')).toBe('P3')
    expect(chooseVersion(etiquettes, 'P3', 'bloc')).toBe('P1')
    expect([textKey(etiquettes, 'cle'), textKey(pancarte, 'cle'), textKey(pancarte)]).toEqual(['etiquettes/cle', 'pancarte', 'pancarte'])
  })
})

describe('textes : un texte montré ne change plus', () => {
  it('la version montrée est gardée dans la partie, même si le palier monte ensuite', () => {
    const h = histoire()
    let e = start(h, newGame(h, 'plain', 1), ctx())
    expect(e.textes).toEqual({})
    expect(textToShow(h, e, 'pancarte', 'P3')).toEqual({ version: 'P3', texte: 'Un peu plus long.' })
    e = play(h, e, ctx('P1'), { type: 'jouer', moment: 'lire', branches: [] })
    expect(e.textes).toEqual({ pancarte: 'P1' })
    e = play(h, e, ctx('P3'), { type: 'jouer', moment: 'lire', branches: [] })
    expect(e.textes).toEqual({ pancarte: 'P1' })
    expect(textToShow(h, e, 'pancarte', 'P3')).toEqual({ version: 'P1', texte: 'Court.' })
  })

  it('sans palier donné, c’est la version courte', () => {
    const h = histoire()
    const e = play(h, start(h, newGame(h, 'plain', 1), ctx()), ctx(), { type: 'jouer', moment: 'lire', branches: [] })
    expect(e.textes.pancarte).toBe('P1')
  })

  it('chaque objet garde la version de son propre texte', () => {
    const h = histoire()
    let e = start(h, newGame(h, 'plain', 1), ctx())
    e = play(h, e, ctx('P3'), { type: 'jouer', moment: 'ranger-cle', branches: ['range'] })
    e = play(h, e, ctx('P3'), { type: 'jouer', moment: 'ranger-bloc', branches: ['range'] })
    expect(e.textes).toEqual({ 'etiquettes/cle': 'P3', 'etiquettes/bloc': 'P1' })
    expect(textToShow(h, e, 'etiquettes', 'P1', 'cle')).toEqual({ version: 'P3', texte: 'La grande clé' })
  })

  it('si le texte gardé a disparu des fiches, on reprend la version la plus proche', () => {
    const h = histoire()
    const e = { ...start(h, newGame(h, 'plain', 1), ctx()), textes: { pancarte: 'P5' } }
    expect(textToShow(h, e, 'pancarte', 'P1')).toEqual({ version: 'P1', texte: 'Court.' })
  })
})
