import { describe, expect, it } from 'vitest'
import { DEFAULT_DICTEES } from '../../data/dictees'
import { AVENTURE } from '../histoire/index'
import { MOTS_D_ACTION } from '../histoire/mots'
import { ECRITURES, ecritureOf, neededFor, parseSplit, plain, spelled } from './ecritures'
import { acquiredDictations, passedDictations, readingLevel, SEUILS_PALIER, startOf, textVersion, versionOf } from './palier'
import { buildSocle, counts, newWritings, readability, thresholdOf, writingsOf } from './socle'
import { SOURCES, sourceOf, type Source } from './sources'
import { verifyWords } from './verifier-mots'

/** Les sources du document du 19/12 : tout sauf les fiches sons de l'école (ajoutées le 21/12, testées à part). */
const DOCUMENT = SOURCES.filter((s) => !s.id.startsWith('fs-'))
const FICHES = SOURCES.filter((s) => s.id.startsWith('fs-'))
const dictees = SOURCES.filter((s) => s.type !== 'lecture')
const lectures = DOCUMENT.filter((s) => s.type === 'lecture')
const tri = (xs: string[]) => [...xs].sort()
const sonores = (xs: string[]) => tri(xs.filter((x) => !ecritureOf(x)?.muette))
const muettes = (xs: string[]) => tri(xs.filter((x) => ecritureOf(x)?.muette))

describe('socle : les découpages', () => {
  it('chaque découpage redonne exactement son mot', () => {
    const faux: string[] = []
    for (const s of SOURCES) for (const [mot, d] of Object.entries(s.mots)) if (spelled(d) !== plain(mot)) faux.push(`${s.id} ${mot} → ${spelled(d)}`)
    for (const [mot, d] of Object.entries(MOTS_D_ACTION)) if (spelled(d) !== plain(mot)) faux.push(`${mot} → ${spelled(d)}`)
    expect(faux).toEqual([])
  })

  it('une lettre grise s’écrit mais ne compte pas pour lire le mot', () => {
    expect(spelled('b an (c)')).toBe('banc')
    expect(neededFor('b an (c)')).toEqual(['b', 'an'])
    expect(parseSplit('b an (c)')[2]).toEqual({ ecriture: null, graphie: 'c' })
  })

  it('refuse une écriture qui n’est pas dans la table', () => {
    expect(() => parseSplit('b oin g')).toThrow(/Écriture inconnue : g/)
  })

  it('les identifiants d’écriture sont uniques et sans accent', () => {
    expect(new Set(ECRITURES.map((x) => x.id)).size).toBe(ECRITURES.length)
    for (const x of ECRITURES) expect(x.id).toMatch(/^[a-z]+(-[a-z]+)*$/)
  })

  it('un mot écrit dans deux sources y est découpé de la même façon', () => {
    const vus = new Map<string, string>()
    for (const [mot, d] of [...SOURCES.flatMap((s) => Object.entries(s.mots)), ...Object.entries(MOTS_D_ACTION)]) {
      expect(vus.get(plain(mot)) ?? d, mot).toBe(d)
      vus.set(plain(mot), d)
    }
  })
})

describe('socle : chaque dictée du jeu a sa ligne', () => {
  for (const d of DEFAULT_DICTEES) {
    it(`${d.id} : mêmes mots que dans le jeu`, () => {
      const s = sourceOf(d.id)
      expect(s, `ajouter la source ${d.id} dans socle/sources.ts`).toBeDefined()
      expect(tri(Object.keys(s?.mots ?? {}))).toEqual(tri(d.words.map((w) => w.text)))
      expect(s?.type).toBe(d.kind === 'liste' ? 'liste' : 'dictee')
    })
  }
  it('et aucune ligne ne parle d’une dictée qui n’existe pas', () => {
    expect(dictees.map((s) => s.id)).toEqual(DEFAULT_DICTEES.map((d) => d.id))
  })
})

describe('socle : le tableau « dictée par dictée » du document', () => {
  // Écritures nouvelles et lettres muettes nouvelles de chaque source, telles que le document les donne.
  const attendu: Record<string, [string[], string[]]> = {
    d1: [['a', 'a-circ', 'i', 'y', 'e', 'e-ouvert', 'l', 'r', 'p', 'm', 'd', 'n', 'v', 'c-k'], ['muet-s', 'muet-t', 'muet-e']],
    d2: [['u', 'ou', 'e-aigu', 'a-grave', 'er-final', 'eau', 't', 'j', 'b'], ['muet-p']],
    d3: [['o', 'on', 'eu', 'f', 'g-dur', 'c-cedille', 'll', 'rr'], []],
    d4: [['au'], []],
    d5: [['an', 'en', 'em', 'c-s-e'], []],
    d6: [['ch', 'ez-final', 'ien', 'nn'], ['muet-d']],
    d7: [['k', 'qu', 'in', 'z', 's'], []],
    'd7-plus': [['am', 'ss'], ['muet-x', 'muet-h']],
    d8: [['tt'], []],
    d9: [['e-grave', 'pp'], []],
    d10: [['ph', 'ier-final'], []],
  }
  const nouvelles = newWritings(dictees)
  for (const [id, [s, m]] of Object.entries(attendu)) {
    it(`${id} apporte ${s.join(', ')}${m.length ? ` ; muettes ${m.join(', ')}` : ''}`, () => {
      expect(sonores(nouvelles.get(id) ?? [])).toEqual(tri(s))
      expect(muettes(nouvelles.get(id) ?? [])).toEqual(tri(m))
    })
  }

  it('totaux des dictées seules : 52 écritures sonores et 7 lettres muettes', () => {
    const toutes = [...new Set(dictees.flatMap(writingsOf))]
    expect(sonores(toutes)).toHaveLength(52)
    expect(muettes(toutes)).toEqual(['muet-d', 'muet-e', 'muet-h', 'muet-p', 'muet-s', 'muet-t', 'muet-x'])
  })

  it('« h » est aussi apporté par les dictées 8 et 10, « am » par la dictée 9', () => {
    const qui = (x: string) => dictees.filter((s) => writingsOf(s).includes(x)).map((s) => s.id)
    expect(qui('muet-h')).toEqual(['d7-plus', 'd8', 'd10'])
    expect(qui('am')).toEqual(['d7-plus', 'd9'])
  })

  it('le cahier de lecture apporte 11 écritures que les dictées n’ont pas', () => {
    const desDictees = new Set(dictees.flatMap(writingsOf))
    const premiere = new Map<string, string>()
    for (const s of lectures) for (const x of writingsOf(s)) if (!desDictees.has(x) && !premiere.has(x)) premiere.set(x, s.id)
    expect(Object.fromEntries(premiere)).toEqual({
      'e-circ': 'l26-1a',
      oi: 'l26-1b',
      ai: 'l26-1b',
      ei: 'l26-1b',
      om: 'l26-1b',
      im: 'l26-1b',
      'et-final': 'l26-1b',
      ui: 'l26-1c',
      ment: 'l26-1c',
      eux: 'l27-4',
      'o-circ': 'l28-1b',
    })
  })

  it('les écritures absentes du document ne sont apportées par aucune source', () => {
    const toutes = new Set(DOCUMENT.flatMap(writingsOf))
    const absentes = ECRITURES.map((x) => x.id).filter((x) => !toutes.has(x))
    expect(tri(absentes)).toEqual(tri(['u-circ', 's-z', 'g-doux', 'c-s-i', 'muet-c', 'ain', 'ein', 'oin', 'un', 'gn', 'ill', 'oeu', 'mm']))
  })
})

describe('socle : vu ou acquis d’après les étoiles', () => {
  const sansCahier = dictees
  it('sans étoile, une dictée n’apporte rien', () => {
    const s = buildSocle({ etoiles: {} }, sansCahier)
    expect([...s.values()].every((l) => l.etat === 'absente' && l.source === null)).toBe(true)
  })

  it('1 étoile : ses écritures sont vues ; 2 ou 3 étoiles : acquises', () => {
    // « m » n'est que dans la dictée 1 parmi ces trois-là ; « a » est aussi
    // dans la dictée 4 (bateau), il est donc acquis par elle.
    const s = buildSocle({ etoiles: { d1: 1, d2: 2, d4: 3 } }, sansCahier)
    expect(s.get('m')).toEqual({ ecriture: 'm', etat: 'vue', source: 'd1', observee: true })
    expect(s.get('a')).toMatchObject({ etat: 'acquise', source: 'd4' })
    expect(s.get('ou')).toEqual({ ecriture: 'ou', etat: 'acquise', source: 'd2', observee: true })
    expect(s.get('au')?.etat).toBe('acquise')
    expect(s.get('on')?.etat).toBe('absente')
    expect([counts(s, 'm'), counts(s, 'ou')]).toEqual([false, true])
  })

  it('le meilleur état l’emporte, et sa source est gardée', () => {
    // « r » est vu par la dictée 1 et acquis par la dictée 2 (rue, jour).
    const s = buildSocle({ etoiles: { d1: 1, d2: 2 } }, sansCahier)
    expect(s.get('r')).toMatchObject({ etat: 'acquise', source: 'd2' })
    // « y » n'est que dans la dictée 1 : il reste vu.
    expect(s.get('y')).toMatchObject({ etat: 'vue', source: 'd1' })
  })

  it('la liste bonus est une source à part, avec ses propres étoiles', () => {
    const sans = buildSocle({ etoiles: { d7: 3 } }, sansCahier)
    expect([sans.get('ss')?.etat, sans.get('muet-x')?.etat]).toEqual(['absente', 'absente'])
    const avec = buildSocle({ etoiles: { 'd7-plus': 2 } }, sansCahier)
    expect(avec.get('ss')).toMatchObject({ etat: 'acquise', source: 'd7-plus' })
    expect(avec.get('qu')?.etat).toBe('absente')
  })

  it('un exercice de lecture du cahier est intégré, non observé, et compte déjà', () => {
    const s = buildSocle({ etoiles: {} }, DOCUMENT)
    expect(s.get('oi')).toEqual({ ecriture: 'oi', etat: 'integree', source: 'l26-1b', observee: false })
    expect(counts(s, 'oi')).toBe(true)
    expect(s.get('c-s-e')?.etat).toBe('absente')
  })

  it('quand l’île de la lecture donne 2 étoiles, l’écriture devient acquise et observée ; elle ne redescend jamais', () => {
    const une = buildSocle({ etoiles: { 'l26-1b': 1 } }, DOCUMENT)
    expect(une.get('oi')).toMatchObject({ etat: 'integree', observee: false })
    const deux = buildSocle({ etoiles: { 'l26-1b': 2 } }, DOCUMENT)
    expect(deux.get('oi')).toEqual({ ecriture: 'oi', etat: 'acquise', source: 'l26-1b', observee: true })
  })

  it('un exercice de lecture ajouté plus tard ne compte que par ses étoiles', () => {
    const nouveau: Source = { id: 'l30-1', type: 'lecture', nom: 'Lecture p. 30', mots: { peigne: 'p ei gn muet-e' } }
    const sources = [...DOCUMENT, nouveau]
    expect(buildSocle({ etoiles: {} }, sources).get('gn')?.etat).toBe('absente')
    expect(buildSocle({ etoiles: { 'l30-1': 1 } }, sources).get('gn')).toMatchObject({ etat: 'vue', observee: true })
    expect(buildSocle({ etoiles: { 'l30-1': 2 } }, sources).get('gn')?.etat).toBe('acquise')
  })

  it('le parent peut ajouter une écriture que l’enfant lit déjà', () => {
    const s = buildSocle({ etoiles: {}, ajouts: ['s-z'] })
    expect(s.get('s-z')).toEqual({ ecriture: 's-z', etat: 'acquise', source: 'parent', observee: false })
    expect(readability(MOTS_D_ACTION.Rosalie, buildSocle({ etoiles: { d3: 2 }, ajouts: ['s-z'] })).seul).toBe(true)
  })

  it('dit ce qui manque pour lire un mot seul, et ce qui est déjà vu', () => {
    const s = buildSocle({ etoiles: { d1: 2, d2: 2, d3: 2, d5: 1 } }, sansCahier)
    expect(readability(MOTS_D_ACTION.Mirabou, s)).toEqual({ seul: true, manquent: [], vues: [] })
    expect(readability(MOTS_D_ACTION.planches, s)).toEqual({ seul: false, manquent: ['an', 'ch'], vues: ['an'] })
  })
})

describe('socle : le tableau des seuils du document, mot par mot', () => {
  // [mots, seuil par les dictées, ce que le cahier apporte (undefined : colonne vide dans le document)]
  const tableau: [string[], string | null, string | null | undefined][] = [
    [['Mila', 'Lili', 'lac', 'midi', 'demie', 'Mets'], 'd1', undefined],
    [['Lulu', 'rue', 'arbre', 'Mirabou', 'bouleau', 'radeau', 'trou', 'mur', 'Tire', 'marée'], 'd2', undefined],
    [['Milo', 'Lola', 'Léo', 'Lino', 'port', 'fagots', 'corde', 'FEU'], 'd3', undefined],
    [['troncs'], 'd3', undefined],
    [['place'], 'd5', null],
    [['banc'], 'd5', 'l26-1b'],
    [['planches', 'cloche'], 'd6', 'l26-1b'],
    [['grand'], 'd6', 'l26-1c'],
    [['saule', 'sureau', 'sacs', 'sortie', 'salle', 'sous'], 'd7', 'l26-1a'],
    [['matin', 'Augustin', 'Firmin'], 'd7', 'l26-1b'],
    [['passe', 'basse', 'Pousse'], 'd7-plus', 'l27-3'],
    [['cristaux'], 'd7-plus', 'l26-1c'],
    [['haut', 'haute', 'heures', 'Hector'], 'd7-plus', 'l27-4'],
    [['Attache', 'lettre'], 'd8', 'l26-1c'],
    [['après'], 'd9', 'l26-1a'],
    [['forêt'], null, 'l26-1a'],
    [['Rosalie'], null, null],
    [['Lucie', 'Lucien'], null, null],
    // Pont en trois voies (21/12) : débuts de mots du plan déchiré, mots de position du plan du barrage.
    [['ri', 'pas'], 'd1', 'l26-1a'],
    [['bar', 'bas'], 'd2', 'l26-1a'],
    [['mou'], 'd2', 'l26-1b'],
    [['grot'], 'd3', 'l26-1a'],
    [['entre', 'devant'], 'd5', 'l26-1b'],
    [['che'], 'd6', 'l26-1b'],
    [['dessus'], 'd7-plus', 'l27-3'],
    // Rive est (lot RM, 21/12) : bras du poteau, mots du baromètre, le mot du professeur.
    [['variable'], 'd2', 'l26-1a'],
    [['beau'], 'd2', 'l26-1b'],
    [['Margot'], 'd3', 'l26-1a'],
    [['observatoire', 'tempête'], null, undefined],
    [['pluie'], null, 'l26-1c'],
    [['alpage', 'montagne'], null, null],
    // Nuit de tempête (lot TM, 21/12) : les deux mots d'Augustin et de Firmin.
    [['eau', 'coule'], 'd2', undefined],
    [['reste'], 'd7', undefined],
    // Chapitre « Là-haut » (lot MM, 22/12) : le mot de la porte d'Anatole (oi, comme observatoire).
    [['soir'], null, undefined],
    // Le chantier à trois (23/12) : la taille et le morceau, lus sur les deux plans.
    [['petite', 'petits'], 'd2', 'l26-1a'],
    [['poutre'], 'd2', 'l26-1b'],
    [['longue'], 'd3', 'l26-1b'],
    [['rondins'], 'd7', 'l26-1b'],
    [['grosse'], 'd7-plus', 'l27-3'],
    // « Qui écrit en violet ? » (lot EM, 24/12) : le carnet de Rosalie, la page des gardiens. « û » : aucune source.
    [['tarte'], 'd2', undefined],
    [['Victor', 'Olga'], 'd3', undefined],
    [['Bérénice'], 'd5', null],
    [['pattes'], 'd8', 'l26-1c'],
    [['mûres'], null, null],
    // L'horloge détraquée (lot HM, 24/12) : la notice, le mot d'Hector, le catalogue, les étiquettes des roues et des colis.
    [['roue', 'Tourne'], 'd2', 'l26-1b'],
    [['Ferme', 'porte', 'Roue de vélo'], 'd3', 'l26-1a'],
    [['manivelle', 'montre'], 'd3', 'l26-1b'],
    [['avance'], 'd5', null],
    [['dents'], 'd5', 'l26-1b'],
    [['douze', 'douze dents', 'Roue de moulin'], 'd7', 'l26-1b'],
    [['heure'], 'd7-plus', 'l27-4'],
    [['dix dents'], 'd7-plus', 'l26-1c'],
    [['huit dents'], null, 'l26-1c'],
    [['Pose', 'gemmes', 'Roue d’horloge'], null, null],
    // La fête (lot FM, 24/12) : les planches des trois carrefours.
    [['pont'], 'd3', 'l26-1b'],
    [['pot'], 'd3', 'l26-1a'],
    [['savons'], 'd7', 'l26-1a'],
    [['sapins', 'lapins'], 'd7', 'l26-1b'],
    [['poche'], 'd6', 'l26-1b'],
    [['clé'], 'd2', 'l26-1c'],
  ]

  it('le tableau couvre les 113 mots du lexique (110 mots d’action et 3 prénoms particuliers)', () => {
    expect(tri(tableau.flatMap(([mots]) => mots))).toEqual(tri(Object.keys(MOTS_D_ACTION)))
    expect(Object.keys(MOTS_D_ACTION)).toHaveLength(113)
  })

  for (const [mots, dictee, lecture] of tableau) {
    for (const mot of mots) {
      it(`${mot} : ${dictee ?? 'jamais par les dictées'}${lecture ? `, cahier ${lecture}` : ''}`, () => {
        const seuil = thresholdOf(MOTS_D_ACTION[mot], DOCUMENT)
        expect(seuil.dictee).toBe(dictee)
        if (lecture !== undefined) expect(seuil.lecture).toBe(lecture)
      })
    }
  }

  it('la dernière écriture nécessaire est celle du document', () => {
    const derniere = (mot: string) => thresholdOf(MOTS_D_ACTION[mot], DOCUMENT).dernieres
    expect(derniere('troncs')).toEqual(['on'])
    expect(derniere('place')).toEqual(['c-s-e'])
    expect(derniere('banc')).toEqual(['an'])
    expect(derniere('planches')).toEqual(['ch'])
    expect(derniere('grand')).toEqual(['muet-d'])
    expect(derniere('saule')).toEqual(['s'])
    expect(derniere('matin')).toEqual(['in'])
    expect(derniere('passe')).toEqual(['ss'])
    expect(derniere('cristaux')).toEqual(['muet-x'])
    expect(derniere('Attache')).toEqual(['tt'])
    expect(derniere('après')).toEqual(['e-grave'])
    expect(derniere('forêt')).toEqual(['e-circ'])
  })

  it('« h » : liste bonus de la dictée 7, ou dictée 8, ou dictée 10', () => {
    for (const mot of ['haut', 'haute', 'heures', 'Hector']) {
      const s = thresholdOf(MOTS_D_ACTION[mot], DOCUMENT)
      expect([s.dictee, ...s.aussi], mot).toEqual(['d7-plus', 'd8', 'd10'])
      expect(s.dernieres).toEqual(['muet-h'])
    }
  })

  it('Rosalie, Lucie et Lucien portent une écriture qu’aucune source n’apporte', () => {
    expect(thresholdOf(MOTS_D_ACTION.Rosalie, DOCUMENT).jamais).toEqual(['s-z'])
    expect(thresholdOf(MOTS_D_ACTION.Lucie, DOCUMENT).jamais).toEqual(['c-s-i'])
    expect(thresholdOf(MOTS_D_ACTION.Lucien, DOCUMENT).jamais).toEqual(['c-s-i'])
    expect(thresholdOf(MOTS_D_ACTION['forêt'], DOCUMENT).jamais).toEqual([])
  })
})

describe('socle : le bilan du document', () => {
  // Avec les trois prénoms : alpage et montagne (g doux, gn : aucune source du document), mûres (û), lus avec Plume.
  // L'horloge (24/12) : Pose (s entre deux voyelles), gemmes et horloge (g doux), que seules les fiches sons de l'école apportent.
  const prenoms = ['Rosalie', 'Lucie', 'Lucien', 'alpage', 'montagne', 'mûres', 'Pose', 'gemmes', 'Roue d’horloge']
  /** Le « c + e » de la dictée 5 (place, avance, Bérénice) : le cahier ne l'apporte pas. */
  const cDoux = ['place', 'avance', 'Bérénice']
  const seuls = (etoiles: Record<string, number>, sources = DOCUMENT) => {
    const s = buildSocle({ etoiles }, sources)
    return Object.keys(MOTS_D_ACTION).filter((m) => readability(MOTS_D_ACTION[m], s).seul)
  }
  const sauf = (...mots: string[]) => tri(Object.keys(MOTS_D_ACTION).filter((m) => !mots.includes(m)))

  it('aujourd’hui (cahier intégré, dictée 1 acquise) : tout se lit seul sauf « place », « avance », « Bérénice » et les trois prénoms', () => {
    expect(tri(seuls({ d1: 2 }))).toEqual(sauf(...cDoux, ...prenoms))
  })

  it('« place », « avance » et « Bérénice » attendent la dictée 5 acquise', () => {
    expect(tri(seuls({ d1: 2, d5: 1 }))).toEqual(sauf(...cDoux, ...prenoms))
    expect(tri(seuls({ d1: 2, d5: 2 }))).toEqual(sauf(...prenoms))
  })

  it('sans la dictée 1, il manque le « e + consonne » de Mets, Hector, lettre, observatoire, reste, Ferme et manivelle', () => {
    expect(tri(seuls({}))).toEqual(sauf(...cDoux, 'Mets', 'Hector', 'lettre', 'observatoire', 'reste', 'Ferme', 'manivelle', ...prenoms))
  })

  it('sans le cahier, les seuils vont de la dictée 1 à la dictée 9, et « forêt » ne se lit jamais seul', () => {
    const tout = Object.fromEntries(dictees.map((s) => [s.id, 3]))
    // Rive est (21/12) : observatoire (oi), tempête (ê) et pluie (ui) ne viennent aussi que du cahier. Là-haut (22/12) : soir (oi). L'horloge : huit (ui).
    expect(tri(seuls(tout, dictees))).toEqual(sauf('forêt', 'observatoire', 'tempête', 'pluie', 'soir', 'huit dents', ...prenoms))
    const rangs = new Set(Object.values(MOTS_D_ACTION).map((d) => thresholdOf(d).dictee))
    expect(rangs).toEqual(new Set(['d1', 'd2', 'd3', 'd5', 'd6', 'd7', 'd7-plus', 'd8', 'd9', null]))
  })

  it('avec une seule étoile partout, rien ne se lit seul sans le cahier (vu n’est pas acquis)', () => {
    expect(seuls(Object.fromEntries(dictees.map((s) => [s.id, 1])), dictees)).toEqual([])
  })
})

describe('palier de lecture : montée prudente', () => {
  const n = (k: number) => Object.fromEntries(Array.from({ length: k }, (_, i) => [`x${i}`, 2]))
  const fausses = (k: number): Source[] => Array.from({ length: k }, (_, i) => ({ id: `x${i}`, type: 'dictee', nom: '', mots: {} }))

  it('compte les dictées à 2 étoiles ou plus, pas la liste bonus ni la lecture', () => {
    expect(acquiredDictations({ d1: 3, d2: 2, d3: 1, 'd7-plus': 3, 'l26-1a': 3 })).toBe(2)
  })

  it('palier 2 à 5 dictées acquises, 3 à 12, 4 à 17, 5 à 22', () => {
    expect(SEUILS_PALIER).toEqual([[5, 22], [4, 17], [3, 12], [2, 5]])
    const palier = (k: number) => readingLevel(n(k), 'auto', fausses(30))
    expect([0, 4, 5, 11, 12, 16, 17, 21, 22, 30].map(palier)).toEqual([1, 1, 2, 2, 3, 3, 4, 4, 5, 5])
  })

  it('aujourd’hui, avec dix dictées à 2 étoiles : palier 2', () => {
    expect(readingLevel(Object.fromEntries(DEFAULT_DICTEES.map((d) => [d.id, 2])))).toBe(2)
  })

  it('le réglage de l’espace parent a le dernier mot', () => {
    expect(readingLevel({}, 4)).toBe(4)
    expect(readingLevel(n(30), 1, fausses(30))).toBe(1)
  })

  it('texte court aux paliers 1 et 2, moyen aux paliers 3 et 4, long au palier 5', () => {
    expect(([1, 2, 3, 4, 5] as const).map(versionOf)).toEqual(['P1', 'P1', 'P3', 'P3', 'P5'])
  })
})

describe('la longueur des textes de l’aventure, d’après la sauvegarde du jeu', () => {
  const partie = (n: number, textes?: unknown) => ({
    dictees: [...Array.from({ length: 25 }, (_, i) => ({ id: `x${i}` })), { id: 'liste', kind: 'liste' }],
    progress: { ...Object.fromEntries(Array.from({ length: n }, (_, i) => [`x${i}`, { bestStars: 2 }])), x24: { bestStars: 1 }, liste: { bestStars: 3 }, 'l26-1a': { bestStars: 3 } },
    ...(textes === undefined ? {} : { settings: { textes } }),
  })

  it('compte les dictées réussies, celles du parent comprises ; ni les listes, ni la lecture, ni une seule étoile', () => {
    expect(passedDictations(partie(7))).toBe(7)
  })

  it('monte toute seule : moyens à 12 dictées, longs à 22', () => {
    expect([startOf('P1'), startOf('P3'), startOf('P5')]).toEqual([0, 12, 22])
    expect([0, 11, 12, 21, 22].map((n) => textVersion(partie(n, 'auto')))).toEqual(['P1', 'P1', 'P3', 'P3', 'P5'])
  })

  it('le réglage du parent a le dernier mot, dans les deux sens', () => {
    expect(textVersion(partie(0, 'P5'))).toBe('P5')
    expect(textVersion(partie(24, 'P1'))).toBe('P1')
  })

  it('sauvegarde absente, ancienne ou abîmée : jamais d’erreur, textes courts', () => {
    for (const s of [{}, { settings: null }, partie(3), partie(3, 'géant'), { dictees: 'x', progress: null }, { dictees: [null, {}, { id: 'd1' }], progress: { d1: null } }]) expect(textVersion(s)).toBe('P1')
  })
})

describe('les mots d’action des fiches, contrôlés avec le socle', () => {
  it('le prologue et le pont passent', () => {
    expect(verifyWords(AVENTURE, MOTS_D_ACTION)).toEqual([])
  })

  it('chaque mot du lexique sert dans un défi', () => {
    const utilises = new Set(AVENTURE.defis.flatMap((d) => d.mots ?? []).map(plain))
    expect(Object.keys(MOTS_D_ACTION).filter((m) => !utilises.has(plain(m)))).toEqual([])
  })

  const abime = (f: (h: typeof AVENTURE, lexique: Record<string, string>) => void) => {
    const h = structuredClone(AVENTURE)
    const lexique = { ...MOTS_D_ACTION }
    f(h, lexique)
    return verifyWords(h, lexique).map((p) => `${p.ou} : ${p.quoi}`).join('\n')
  }
  const defi = (h: typeof AVENTURE, id: string) => h.defis.find((d) => d.id === id) as (typeof AVENTURE.defis)[number]

  it('refuse un mot d’action qui n’est pas découpé', () => {
    expect(abime((h) => defi(h, 'liste-des-fagots').mots?.push('chêne'))).toMatch(/« chêne » : mot d’action sans découpage/)
  })
  it('refuse une case à lire dont le nom n’est pas un mot d’action du défi', () => {
    expect(abime((h) => { const e = h.elements.find((x) => x.id === 'casier-de-tri'); if (e?.cases) e.cases[1] = { id: 'hector', etiquette: 'Gaspard' } })).toMatch(/« Gaspard » est à lire pour agir/)
  })
  it('refuse un découpage qui ne redonne pas son mot', () => {
    expect(abime((_, l) => { l.saule = 's o l muet-e' })).toMatch(/mot saule : le découpage donne « sole »/)
  })
  it('refuse un mot à déchiffrer seul qu’aucune source n’apporte', () => {
    expect(abime((h, l) => { l['cœur'] = 'c-k oeu r'; defi(h, 'nom-sur-enveloppe').mots?.push('cœur') })).toMatch(/« cœur » : aucune source n’apporte oeu/)
    expect(abime((h, l) => { l.peinture = 'p ein t u r muet-e'; defi(h, 'vieux-plan').mots?.push('peinture') })).toMatch(/« peinture » : aucune source n’apporte ein/)
  })
  it('refuse un mot lisible déclaré hors socle par erreur', () => {
    expect(abime((h) => { defi(h, 'plan-du-radeau').horsSocle = ['troncs'] })).toMatch(/« troncs » : lisible avec le socle/)
  })
})

describe('socle : les fiches sons de l’école (21/12, lecture seulement)', () => {
  it('huit fiches, intégrées sans étoiles : leurs mots sont lus en classe', () => {
    expect(FICHES.map((s) => s.id)).toEqual(['fs-a-i', 'fs-u-ou', 'fs-l-r', 'fs-o', 'fs-k', 'fs-an', 'fs-ch', 'fs-t-d'])
    expect(FICHES.every((s) => s.type === 'lecture' && s.integree)).toBe(true)
  })

  it('elles apportent en lecture des écritures que le document n’avait pas', () => {
    const avant = new Set(DOCUMENT.flatMap(writingsOf))
    const nouvelles = new Set(FICHES.flatMap(writingsOf).filter((x) => !avant.has(x)))
    expect(tri([...nouvelles])).toEqual(tri(['s-z', 'g-doux', 'c-s-i', 'muet-c', 'ain', 'oin', 'un', 'gn', 'ill', 'mm', 'ph', 'k', 'ier-final', 'ez-final']).filter((x) => !avant.has(x)))
    const toutes = new Set(SOURCES.flatMap(writingsOf))
    expect(tri(ECRITURES.map((x) => x.id).filter((x) => !toutes.has(x)))).toEqual(['ein', 'oeu', 'u-circ'])
  })

  it('aujourd’hui (cahier et fiches intégrés, dictée 1 acquise) : tous les mots d’action se lisent seuls, Rosalie, Lucie, Lucien, alpage, montagne et « place » compris ; « mûres » se lit avec Plume', () => {
    const s = buildSocle({ etoiles: { d1: 2 } })
    const seuls = Object.keys(MOTS_D_ACTION).filter((m) => readability(MOTS_D_ACTION[m], s).seul)
    expect(tri(seuls)).toEqual(tri(Object.keys(MOTS_D_ACTION).filter((m) => m !== 'mûres')))
  })

  it('les fiches ne touchent pas aux dictées à écrire', () => {
    expect(dictees.some((s) => s.id.startsWith('fs-'))).toBe(false)
  })
})
