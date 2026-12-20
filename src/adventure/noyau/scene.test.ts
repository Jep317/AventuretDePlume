import { describe, expect, it } from 'vitest'
import { petiteHistoire } from '../epreuves/petite-histoire'
import { begin, open, play } from './actions'
import { newGame } from './etat'
import { anchorOf, sceneOf, screenProblems } from './scene'
import type { Contexte, Histoire, Moment } from './types'
import { AIDES, aidAfter, mayBeSpoken, readingTexts, speechOf } from './voix'

const ctx: Contexte = { compagnon: 'plain', portes: [], outils: [] }
const partie = (h: Histoire) => open(h, newGame(h, 'plain', 7), ctx)
const moment = (h: Histoire, id: string) => h.moments.find((m) => m.id === id) as Moment

describe('la scène : ce que l’écran montre quand l’enfant a la main', () => {
  it('le lieu, ses éléments dans leur état visible, les sorties ouvertes, les boutons d’attente', () => {
    const h = petiteHistoire()
    const s = sceneOf(h, partie(h), ctx)
    expect([s.lieu, s.jour, s.nomDuJour, s.moment]).toEqual(['a', 1, 'un', 'matin'])
    expect(s.elements).toEqual([{ id: 'porte-el', etat: 'fermee', cases: [] }])
    // La porte est fermée : pas de sortie à montrer.
    expect(s.sorties).toEqual([])
    expect(s.moments).toEqual([{ id: 'ouvrir', ancre: 'porte-el' }])
    expect(s.attentes.map((a) => a.bouton)).toEqual(['Attendre midi', 'Dormir'])
    expect(s.sacoche).toEqual(['cle'])
  })

  it('la scène suit le monde : la porte ouverte, la sortie apparaît', () => {
    const h = petiteHistoire()
    const s = sceneOf(h, play(h, partie(h), ctx, { type: 'jouer', moment: 'ouvrir', branches: ['bon'] }), ctx)
    expect(s.elements[0].etat).toBe('ouverte')
    expect(s.sorties).toEqual([{ vers: 'b' }])
    expect(s.moments).toEqual([])
  })

  it('pendant un moment, plus rien d’autre n’est proposé', () => {
    const h = petiteHistoire()
    const s = sceneOf(h, begin(h, partie(h), ctx, { type: 'jouer', moment: 'ouvrir', branches: [] }), ctx)
    expect([s.moments, s.sorties, s.attentes]).toEqual([[], [], []])
  })

  it('un moment commence par ce que l’enfant touche : son ancre, la cible du premier geste, ou celui qui parle', () => {
    const h = petiteHistoire()
    h.personnages[0].ou = { matin: 'a', midi: 'a', soir: 'a' }
    h.moments.push({ id: 'causer', tranche: 1, lieu: 'a', fois: 'une', pas: [{ t: 'dit', qui: 'x', texte: 'Bonjour.' }] })
    expect(anchorOf(h, moment(h, 'ouvrir'))).toBe('porte-el')
    expect(anchorOf(h, moment(h, 'causer'))).toBe('x')
    expect(anchorOf(h, { ...moment(h, 'causer'), ancre: 'porte-el' })).toBe('porte-el')
    expect(anchorOf(h, moment(h, 'compter'))).toBeNull()
    expect(sceneOf(h, partie(h), ctx).personnages).toEqual(['x'])
  })

  it('signale un moment sans rien à toucher, ou dont l’ancre n’est pas dans son lieu', () => {
    const h = petiteHistoire()
    expect(screenProblems(h).map((p) => p.ou)).toEqual(['moment compter', 'moment fermer-vanne', 'moment soulever'])
    moment(h, 'compter').ancre = 'porte-el'
    moment(h, 'fermer-vanne').ancre = 'fantome'
    expect(screenProblems(h).map((p) => p.quoi)).toEqual(['l’ancre porte-el n’est pas dans b', 'ancre inconnue : fantome', 'rien à toucher pour commencer ce moment (il lui faut une ancre)'])
  })
})

describe('la voix : les répliques, jamais un texte à lire', () => {
  const h = petiteHistoire()
  h.defis.push({
    id: 'mot',
    tranche: 1,
    but: 'lire',
    attendu: { type: 'accompagne' },
    consigne: 'imprimerie',
    reponse: 'aucune',
    versions: { P1: { texte: 'La clé ouvre la porte du jardin. Prends la clé.' }, P3: { parObjet: { cle: 'Xavier' } } },
  })

  it('retient chaque texte à lire, entier et par phrase d’au moins cinq mots', () => {
    expect(readingTexts(h)).toEqual(['la cle ouvre la porte du jardin prends la cle', 'la cle ouvre la porte du jardin'])
  })

  it('refuse une réplique qui contient une phrase à lire, quels que soient les accents et la ponctuation', () => {
    expect(mayBeSpoken(h, 'Écoute : la clé ouvre la porte du jardin !')).toBe(false)
    expect(mayBeSpoken(h, 'La clé ? Elle ouvre une porte.')).toBe(true)
    // Un seul mot (un prénom sur une étiquette) peut être dit par un personnage.
    expect(mayBeSpoken(h, 'Celle-ci est pour Xavier.')).toBe(true)
    expect(() => speechOf(h, { t: 'dit', qui: 'x', texte: 'La clé ouvre la porte du jardin.' })).toThrow(/ne lit pas/)
  })

  it('ne dit rien pour un texte à lire, et dit la réplique d’un personnage', () => {
    expect(speechOf(h, { t: 'defi', defi: 'mot' })).toBeNull()
    expect(speechOf(h, { t: 'temps', montre: 'X arrive' })).toBeNull()
    expect(speechOf(h, { t: 'dit', qui: 'x', texte: 'Bonjour.' })).toEqual({ qui: 'x', texte: 'Bonjour.' })
  })

  it('l’échelle d’aides est toujours la même, et seule la dernière lit le texte avec l’enfant', () => {
    expect(AIDES).toEqual(['situer', 'comparer', 'decouper', 'lire-ensemble'])
    expect([0, 1, 2, 3, 4, 9].map(aidAfter)).toEqual([null, 'situer', 'comparer', 'decouper', 'lire-ensemble', 'lire-ensemble'])
    expect(mayBeSpoken(h, 'La clé ouvre la porte du jardin.', aidAfter(4) === 'lire-ensemble')).toBe(true)
  })
})
