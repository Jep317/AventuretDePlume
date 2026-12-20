import { describe, expect, it } from 'vitest'
import { AVENTURE } from '../histoire'
import { compareLetters, cutSyllables, cutText, isWord } from './aides'

const coupe = (mot: string) => cutSyllables(mot).join('-')

describe('aide « découper » : les syllabes écrites', () => {
  it('les prénoms des enveloppes et des cases', () => {
    expect(['Mila', 'Milo', 'Hector', 'Lucie', 'Lucien', 'Rosalie', 'Augustin', 'Firmin', 'Barnabé', 'Margot'].map(coupe)).toEqual([
      'Mi-la',
      'Mi-lo',
      'Hec-tor',
      'Lu-cie',
      'Lu-cien',
      'Ro-sa-lie',
      'Au-gus-tin',
      'Fir-min',
      'Bar-na-bé',
      'Mar-got',
    ])
  })

  it('les règles de l’école : consonnes qui vont ensemble, consonnes doubles, voyelles voisines', () => {
    expect(['table', 'arbre', 'branche', 'montagne', 'ville', 'simple', 'lettre', 'chouette', 'bateau', 'cahier', 'enfant', 'quatre', 'spectre'].map(coupe)).toEqual([
      'ta-ble',
      'ar-bre',
      'bran-che',
      'mon-ta-gne',
      'vil-le',
      'sim-ple',
      'let-tre',
      'chouet-te',
      'ba-teau',
      'ca-hier',
      'en-fant',
      'qua-tre',
      'spec-tre',
    ])
  })

  it('les voyelles qui ne se disent pas ensemble se séparent', () => {
    expect(['océan', 'poète', 'Noël', 'géant', 'maïs'].map(coupe)).toEqual(['o-cé-an', 'po-è-te', 'No-ël', 'gé-ant', 'ma-ïs'])
  })

  it('un mot d’une syllabe, ou sans voyelle, reste entier ; rien ne se perd', () => {
    expect(coupe('banc')).toBe('banc')
    expect(coupe('rue')).toBe('rue')
    expect(coupe('Mr')).toBe('Mr')
    for (const mot of ['Augustin', 'théâtre', 'œuf', 'aujourd', 'Élise']) expect(cutSyllables(mot).join('')).toBe(mot)
  })

  it('un mot mal coupé par les règles se donne tout coupé, sans changer son écriture', () => {
    expect(cutSyllables('Pays')).toEqual(['Pays'])
    expect(cutSyllables('Pays', { pays: ['pa', 'ys'] })).toEqual(['Pa', 'ys'])
    // Une exception qui ne redonne pas le mot est ignorée.
    expect(cutSyllables('Pays', { pays: ['pé', 'i'] })).toEqual(['Pays'])
  })

  it('un texte : les mots sont coupés, le reste est gardé tel quel', () => {
    const morceaux = cutText('Lucien Loir, 4 rue de Mirabou')
    expect(morceaux.map((m) => m.syllabes?.join('-') ?? m.autre)).toEqual(['Lu-cien', ' ', 'Loir', ', 4 ', 'rue', ' ', 'de', ' ', 'Mi-ra-bou'])
    expect(morceaux.map((m) => m.syllabes?.join('') ?? m.autre).join('')).toBe('Lucien Loir, 4 rue de Mirabou')
  })

  it('tous les textes à lire de l’histoire se découpent sans rien perdre', () => {
    const textes = AVENTURE.defis.flatMap((d) => Object.values(d.versions).flatMap((v) => [v?.texte, ...Object.values(v?.parObjet ?? {})])).filter((t): t is string => !!t)
    expect(textes.length).toBeGreaterThan(10)
    for (const t of textes) expect(cutText(t).map((m) => m.syllabes?.join('') ?? m.autre).join('')).toBe(t)
  })
})

describe('aide « comparer » : deux mots lettre sous lettre', () => {
  const differents = (a: string, b: string) => {
    const r = compareLetters(a, b)
    return [r.a.filter((x) => x.autre).map((x) => x.c).join(''), r.b.filter((x) => x.autre).map((x) => x.c).join('')]
  }

  it('Mila et Milo : une seule lettre change', () => {
    expect(differents('Mila', 'Milo')).toEqual(['a', 'o'])
  })

  it('Lucie et Lucien : la lettre en plus est repérée', () => {
    expect(differents('Lucie', 'Lucien')).toEqual(['', 'n'])
  })

  it('une majuscule ne fait pas une différence, un accent si', () => {
    expect(differents('mila', 'Mila')).toEqual(['', ''])
    expect(differents('pré', 'pre')).toEqual(['é', 'e'])
  })

  it('deux mots sans rapport : tout diffère', () => {
    expect(differents('Mila', 'Hector')).toEqual(['Mila', 'Hector'])
  })

  it('un seul mot, ou non', () => {
    expect(isWord('Lucien')).toBe(true)
    expect(isWord('Lucien Loir')).toBe(false)
    expect(isWord('')).toBe(false)
  })
})
