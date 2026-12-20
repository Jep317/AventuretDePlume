import { describe, expect, it } from 'vitest'
import { petiteHistoire } from '../epreuves/petite-histoire'
import { begin, listActions, play, start, step, waiting } from './actions'
import { newGame } from './etat'
import { chooseVersion, textKey, textToShow, wordToDictate } from './textes'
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

describe('textes : le mot dicté', () => {
  const etiquette = (id: string): Defi => ({ id, tranche: 1, but: 'écrire le mot dicté', attendu: { type: 'ecrire-mot-dicte' }, consigne: 'dite', reponse: 'ecrite', facultatif: true, versions: {} })
  const avecDictee = (): Histoire => {
    const h = histoire()
    h.defis.push(etiquette('etiquette-1'), etiquette('etiquette-2'))
    h.moments.push({ id: 'ecrire-1', tranche: 1, lieu: 'a', fois: 'une', pas: [{ t: 'defi', defi: 'etiquette-1' }] })
    h.moments.push({ id: 'ecrire-2', tranche: 1, lieu: 'a', fois: 'une', pas: [{ t: 'defi', defi: 'etiquette-2' }] })
    return h
  }
  const avec = (dictables?: string[]): Contexte => ({ ...ctx(), dictables })
  const proposes = (h: Histoire, e: ReturnType<typeof start>, c: Contexte) => listActions(h, e, c).flatMap((a) => (a.type === 'jouer' ? [a.moment] : []))

  it('le mot le moins sûr est dicté, et il est gardé dans la partie', () => {
    const h = avecDictee()
    const c = avec(['ballon', 'lune'])
    let e = start(h, newGame(h, 'plain', 1), c)
    expect(wordToDictate(h, e, c, 'etiquette-1')).toBe('ballon')
    e = begin(h, e, c, { type: 'jouer', moment: 'ecrire-1', branches: [] })
    expect(waiting(h, e, c)?.pas).toEqual({ t: 'defi', defi: 'etiquette-1' })
    expect(e.textes['etiquette-1']).toBe('ballon')
    // L'enfant a progressé entre-temps : le mot déjà dicté ne change pas.
    expect(wordToDictate(h, e, avec(['lune', 'ballon']), 'etiquette-1')).toBe('ballon')
  })

  it('un deuxième défi dicte un autre mot, tant qu’il en reste', () => {
    const h = avecDictee()
    const c = avec(['ballon', 'lune'])
    let e = begin(h, start(h, newGame(h, 'plain', 1), c), c, { type: 'jouer', moment: 'ecrire-1', branches: [] })
    e = step(h, e, c)
    expect(wordToDictate(h, e, c, 'etiquette-2')).toBe('lune')
    expect(wordToDictate(h, e, avec(['ballon']), 'etiquette-2')).toBe('ballon')
  })

  it('sans aucun mot à dicter, le moment n’est pas proposé', () => {
    const h = avecDictee()
    const e = start(h, newGame(h, 'plain', 1), avec([]))
    expect(proposes(h, e, avec([]))).not.toContain('ecrire-1')
    expect(proposes(h, e, avec(['ballon']))).toContain('ecrire-1')
  })

  it('quand on ne sait rien des mots de l’enfant (robot, vérificateur), le moment se joue et rien n’est gardé', () => {
    const h = avecDictee()
    const e0 = start(h, newGame(h, 'plain', 1), avec())
    expect(proposes(h, e0, avec())).toContain('ecrire-1')
    const e = play(h, e0, avec(), { type: 'jouer', moment: 'ecrire-1', branches: [] })
    expect(e.textes).toEqual({})
    expect(wordToDictate(h, e, avec(), 'etiquette-2')).toBeNull()
  })

  it('un défi qui n’est pas une dictée ne dicte rien', () => {
    const h = avecDictee()
    const c = avec(['ballon'])
    expect(wordToDictate(h, start(h, newGame(h, 'plain', 1), c), c, 'pancarte')).toBeNull()
  })
})
