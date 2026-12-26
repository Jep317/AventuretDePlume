import { describe, expect, it } from 'vitest'
import { carries, isOpen, mailOfTheDay, readingOf, sureness, verifyMail, waitingMail, type LettreDuJour } from './courrier'
import type { DicteeDuJeu } from './dictables'
import { buildSocle } from './socle'
import { SOURCES } from './sources'

// Des lettres d'essai : elles ne servent qu'aux tests, aucune n'entre dans le jeu.
const dictees: DicteeDuJeu[] = [
  { id: 'd1', words: [{ id: 'il-y-a', text: 'il y a' }, { id: 'repas', text: 'repas' }, { id: 'mardi', text: 'mardi' }, { id: 'ane', text: 'âne' }, { id: 'avec', text: 'avec' }] },
  { id: 'd2', words: [{ id: 'rue', text: 'rue' }, { id: 'jour', text: 'jour' }, { id: 'tout-a-coup', text: 'tout à coup' }] },
  { id: 'd3', words: [{ id: 'ballon', text: 'ballon' }, { id: 'fleur', text: 'fleur' }] },
]
const lettre = (id: string, texte: string, ...mots: string[]): LettreDuJour => {
  const m = mots.map((x) => ({ dictee: x.split('/')[0], mot: x.split('/')[1] }))
  return { id, dictees: [...new Set(m.map((x) => x.dictee))], mots: m, texte }
}
const L = [
  lettre('d1-a', 'Mardi, il y a un repas.', 'd1/mardi', 'd1/il-y-a', 'd1/repas'),
  lettre('d1-b', 'Viens avec ton âne.', 'd1/avec', 'd1/ane'),
  lettre('d2-a', 'Un jour, dans la rue…', 'd2/jour', 'd2/rue'),
  lettre('d3-a', 'Le ballon est sur la fleur.', 'd3/ballon', 'd3/fleur'),
  lettre('m-12', 'Mardi, tout à coup, l’âne est dans la rue.', 'd1/mardi', 'd1/ane', 'd2/tout-a-coup', 'd2/rue'),
  lettre('m-123', 'Il y a un ballon dans la rue.', 'd1/il-y-a', 'd3/ballon', 'd2/rue'),
]
const ids = (x: LettreDuJour[]) => x.map((l) => l.id)

describe('courrier du jour : les lettres ouvertes par les étoiles', () => {
  it('une lettre s’ouvre quand sa dictée a une étoile', () => {
    expect(ids(L.filter((l) => isOpen(l, {})))).toEqual([])
    expect(ids(L.filter((l) => isOpen(l, { d1: 1 })))).toEqual(['d1-a', 'd1-b'])
    expect(ids(L.filter((l) => isOpen(l, { d1: 3, d2: 0, d3: 1 })))).toEqual(['d1-a', 'd1-b', 'd3-a'])
  })

  it('une lettre mêlée attend que toutes ses dictées aient une étoile', () => {
    expect(ids(L.filter((l) => isOpen(l, { d1: 2, d2: 1 })))).toEqual(['d1-a', 'd1-b', 'd2-a', 'm-12'])
    expect(ids(L.filter((l) => isOpen(l, { d1: 1, d2: 1, d3: 1 })))).toEqual(ids(L))
  })

  it('une lettre sans dictée ne s’ouvre jamais', () => {
    expect(isOpen({ id: 'x', dictees: [], mots: [], texte: 'Bonjour.' }, { d1: 3 })).toBe(false)
  })
})

describe('courrier du jour : ce qui arrive aujourd’hui', () => {
  const toutes = { d1: 2, d2: 2, d3: 2 }

  it('les mots les moins sûrs d’abord', () => {
    const surete = { d1: { mardi: 5, 'il-y-a': 5, repas: 5, avec: 4, ane: 4 }, d2: { jour: 1, rue: 3, 'tout-a-coup': 3 }, d3: { ballon: 2, fleur: 2 } }
    expect(sureness(L[2], surete)).toEqual({ min: 1, moyenne: 2 })
    // d2-a (jour : 1), puis d3-a et m-123 (ballon : 2 ; la moyenne départage), puis m-12 (3), d1-b (4), d1-a (5).
    expect(ids(waitingMail(L, { etoiles: toutes, surete }))).toEqual(['d2-a', 'd3-a', 'm-123', 'm-12', 'd1-b', 'd1-a'])
    expect(ids(mailOfTheDay(L, { etoiles: toutes, surete }))).toEqual(['d2-a', 'd3-a', 'm-123'])
    expect(ids(mailOfTheDay(L, { etoiles: toutes, surete }, 2))).toEqual(['d2-a', 'd3-a'])
  })

  it('une lettre reçue ne revient pas ; quand tout est reçu, il n’y a plus de courrier', () => {
    const surete = { d2: { jour: 0 } }
    const jour1 = ids(mailOfTheDay(L, { etoiles: toutes, surete, graine: 7 }))
    const jour2 = ids(mailOfTheDay(L, { etoiles: toutes, surete, graine: 7, recues: jour1 }))
    expect(jour1).toHaveLength(3)
    expect(jour2).toHaveLength(3)
    expect(new Set([...jour1, ...jour2]).size).toBe(6)
    expect(mailOfTheDay(L, { etoiles: toutes, surete, graine: 7, recues: [...jour1, ...jour2] })).toEqual([])
  })

  it('à sûreté égale, l’ordre est tiré d’après la partie : le même à chaque ouverture, pas le même d’une partie à l’autre', () => {
    const ordre = (graine: number) => ids(waitingMail(L, { etoiles: toutes, graine })).join(' ')
    expect(ordre(3)).toBe(ordre(3))
    expect(new Set([1, 2, 3, 4, 5, 6, 7, 8].map(ordre)).size).toBeGreaterThan(1)
  })

  it('une dictée qui gagne sa première étoile apporte ses lettres, sans toucher à l’ordre des autres', () => {
    const avant = ids(waitingMail(L, { etoiles: { d1: 1 }, graine: 5 }))
    const apres = ids(waitingMail(L, { etoiles: { d1: 1, d3: 1 }, graine: 5 }))
    expect(avant.sort()).toEqual(['d1-a', 'd1-b'])
    expect(apres.sort()).toEqual(['d1-a', 'd1-b', 'd3-a'])
  })

  it('rien n’est modifié : ni la liste des lettres, ni les étoiles', () => {
    const copie = JSON.stringify(L)
    mailOfTheDay(L, { etoiles: toutes, graine: 1 })
    expect(JSON.stringify(L)).toBe(copie)
  })
})

describe('courrier du jour : une lettre bien faite', () => {
  it('les lettres d’essai passent le contrôle', () => {
    expect(verifyMail(L, dictees)).toEqual([])
  })

  it('un mot de dictée se retrouve dans le texte tel qu’il s’écrit : majuscule, élision, plusieurs mots', () => {
    expect(carries('Mardi, il y a un repas.', 'mardi')).toBe(true)
    expect(carries('L’âne est là.', 'âne')).toBe(true)
    expect(carries('Tout à coup, il pleut.', 'tout à coup')).toBe(true)
    expect(carries('Il y a un bal.', 'ballon')).toBe(false)
    expect(carries('Les ballons sont là.', 'ballon')).toBe(false)
    expect(carries('Tout est à lui, d’un coup.', 'tout à coup')).toBe(false)
  })

  it('chaque défaut est nommé', () => {
    const fautes: LettreDuJour[] = [
      lettre('d1-a', 'Mardi.', 'd1/mardi'),
      lettre('d1-a', 'Mardi.', 'd1/mardi'),
      { id: 'vide', dictees: ['d1'], mots: [{ dictee: 'd1', mot: 'mardi' }], texte: ' ' },
      { id: 'inconnue', dictees: ['d9'], mots: [{ dictee: 'd9', mot: 'x' }], texte: 'Bonjour.' },
      { id: 'sans-mot', dictees: ['d1', 'd2'], mots: [{ dictee: 'd1', mot: 'mardi' }], texte: 'Mardi.' },
      { id: 'pas-la', dictees: ['d1'], mots: [{ dictee: 'd1', mot: 'repas' }], texte: 'Mardi.' },
      { id: 'ailleurs', dictees: ['d1'], mots: [{ dictee: 'd1', mot: 'mardi' }, { dictee: 'd2', mot: 'rue' }], texte: 'Mardi, dans la rue.' },
      { id: 'trop', dictees: ['d1', 'd2', 'd3', 'd4'], mots: [], texte: 'Bonjour.' },
    ]
    const quoi = verifyMail(fautes, dictees).map((p) => `${p.ou} : ${p.quoi}`)
    expect(quoi).toContain('lettre d1-a : identifiant déjà pris par une autre lettre')
    expect(quoi).toContain('lettre vide : texte vide')
    expect(quoi).toContain('lettre inconnue : dictée inconnue : d9')
    expect(quoi).toContain('lettre sans-mot : aucun mot de la dictée d2')
    expect(quoi).toContain('lettre pas-la : « repas » n’est pas écrit dans le texte')
    expect(quoi).toContain('lettre ailleurs : le mot rue vient de d2, qui n’est pas une dictée de la lettre')
    expect(quoi).toContain('lettre trop : une lettre porte les mots d’une à trois dictées (ici 4)')
  })
})

describe('courrier du jour : ce que l’enfant peut lire seul, d’après le socle', () => {
  const lexique = Object.assign({}, ...SOURCES.map((s) => s.mots)) as Record<string, string>
  const lire = (texte: string, etoiles: Record<string, number>, petits: string[] = []) =>
    Object.fromEntries(readingOf(texte, lexique, buildSocle({ etoiles }), petits).map((m) => [m.mot, m.lecture]))

  it('les mots d’une dictée réussie à deux étoiles se lisent seuls', () => {
    const r = lire('Mardi, un âne avec le repas.', { d1: 2 }, ['un', 'le'])
    expect(r).toEqual({ mardi: 'seul', un: 'petit-mot', âne: 'seul', avec: 'seul', le: 'petit-mot', repas: 'seul' })
  })

  it('avant les deux étoiles, un mot dont l’écriture vient de sa dictée se lit avec Plume, et ce qui manque est nommé', () => {
    // Un mot de dictée que le cahier de lecture ne suffit pas à faire lire : il existe, et il devient lisible seul avec les deux étoiles de sa dictée.
    // Sans les fiches sons de l'école (21/12), qui couvrent toutes les écritures des dictées en lecture.
    const sansFiches = SOURCES.filter((x) => !x.id.startsWith('fs-'))
    const sans = buildSocle({ etoiles: {} }, sansFiches)
    const cas = SOURCES.filter((x) => x.type === 'dictee').flatMap((x) => Object.keys(x.mots).filter((m) => !/[\s'’-]/.test(m)).map((mot) => ({ source: x.id, mot })))
      .find((c) => readingOf(c.mot, lexique, sans)[0]?.lecture === 'avec-aide')
    expect(cas).toBeDefined()
    if (!cas) return
    const avant = readingOf(cas.mot, lexique, sans)[0]
    expect(avant.manquent.length).toBeGreaterThan(0)
    expect(readingOf(cas.mot, lexique, buildSocle({ etoiles: { [cas.source]: 1 } }, sansFiches))[0].lecture).toBe('avec-aide')
    const toutes = Object.fromEntries(sansFiches.map((x) => [x.id, 2]))
    expect(readingOf(cas.mot, lexique, buildSocle({ etoiles: toutes }, sansFiches))[0].lecture).toBe('seul')
  })

  it('un mot qui n’a pas de découpage est signalé : il reste à découper à la main', () => {
    expect(lire('Un hippopotame.', { d1: 2 }, ['un'])).toEqual({ un: 'petit-mot', hippopotame: 'sans-decoupage' })
  })

  it('les mots appris à plusieurs se lisent d’un bloc', () => {
    const r = lire('Tout à coup, il y a un âne. Il y a tout !', { d1: 2, d2: 2 }, ['un'])
    expect(r).toEqual({ 'tout à coup': 'seul', 'il y a': 'seul', un: 'petit-mot', âne: 'seul', tout: 'sans-decoupage' })
  })

  it('une élision se lit en deux temps, et chaque mot n’est rendu qu’une fois', () => {
    const r = readingOf('L’âne, l’âne !', lexique, buildSocle({ etoiles: { d1: 2 } }), ['le'])
    expect(r.map((m) => `${m.mot} ${m.lecture}`)).toEqual(["l' petit-mot", 'âne seul'])
  })
})
