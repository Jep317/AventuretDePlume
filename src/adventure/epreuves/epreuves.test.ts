import { describe, expect, it } from 'vitest'
import { COMPANIONS } from '../../data/companions'
import { ITEMS } from '../../data/wardrobe'
import { listActions, play, start } from '../noyau/actions'
import { evalCondition, newGame, viewValue, visibleState } from '../noyau/etat'
import { deadEnds, explore } from '../noyau/explorer'
import type { Action, Contexte, Etat, Histoire } from '../noyau/types'
import { verify, type Jeu } from '../noyau/verificateur'
import { emptyAdventure, payRewards, rewardsSince } from '../sauvegarde'
import { fete, GATEAUX, INVITES, MUSIQUES } from './fete'
import { grottes } from './grottes'
import { BALANCIERS, horloge, ROUAGES } from './horloge'
import { CONCLUSIONS, FAUSSE_PISTE, INDICES, mystere } from './mystere'
import { sequence } from './sequence'
import { EQUIPE, POSTES, tempete } from './tempete'

const JEU: Jeu = { compagnons: COMPANIONS.map((c) => c.id), vestiaire: ITEMS.map((i) => i.id) }
const ctx: Contexte = { compagnon: 'owl', portes: [], outils: [] }
const jouer = (moment: string, ...branches: string[]): Action => ({ type: 'jouer', moment, branches })
const aller = (vers: string): Action => ({ type: 'aller', vers })
const debut = (h: Histoire, c = ctx) => start(h, newGame(h, c.compagnon, 1), c)
const run = (h: Histoire, e: Etat, actions: Action[], c = ctx) => actions.reduce((x, a) => play(h, x, c, a), e)
const offre = (h: Histoire, e: Etat, moment: string, c = ctx) => listActions(h, e, c).some((a) => a.type === 'jouer' && a.moment === moment)

/** Toutes les façons de choisir une valeur dans chaque liste. */
function produit<T>(listes: readonly (readonly T[])[]): T[][] {
  return listes.reduce<T[][]>((acc, l) => acc.flatMap((a) => l.map((x) => [...a, x])), [[]])
}
function permutations<T>(xs: readonly T[]): T[][] {
  if (xs.length <= 1) return [[...xs]]
  return xs.flatMap((x, i) => permutations([...xs.slice(0, i), ...xs.slice(i + 1)]).map((p) => [x, ...p]))
}

describe('mini-fiches d’épreuve : le vérificateur les accepte', () => {
  const toutes: [string, Histoire][] = [
    ['tempête', tempete()],
    ['mystère', mystere()],
    ['horloge', horloge()],
    ['grottes', grottes({ eclaire: 'dragon', fort: 'dino' }, { lampe: 'owlheadlamp', sac: 'bag' })],
    ['fête', fete()],
    ['séquence', sequence()],
  ]
  for (const [nom, h] of toutes) it(nom, () => expect(verify(h, JEU)).toEqual({ erreurs: [], manques: [] }))
})

describe('nuit de tempête : équipe et relations', () => {
  const h = tempete()
  const repartitions = produit(EQUIPE.map(() => POSTES))
  const nuit = (postes: string[]) => run(h, debut(h), [...EQUIPE.map((p, i) => jouer('placer', `${p}-${postes[i]}`)), jouer('la-nuit', 'lancer')])
  const bilan = (e: Etat) => [e.faits['bilan.digue'], e.faits['bilan.grenier'], e.faits['bilan.phare']].join(' ')
  const parfait = (e: Etat) => !/rompue|mouille|eteint/.test(bilan(e))
  const resultats = repartitions.map((r) => ({ r: r.join(','), e: nuit(r) }))

  it(`essaie les ${repartitions.length} répartitions : chacune passe la nuit et la suite reste ouverte`, () => {
    expect(repartitions).toHaveLength(81)
    for (const { e } of resultats) {
      expect(e.faits.tempete).toBe('passee')
      expect([e.jour, e.moment]).toEqual([2, 'matin'])
      expect(offre(h, e, 'le-lendemain')).toBe(true)
    }
  })

  it('plusieurs répartitions réussissent, de façons différentes', () => {
    const reussies = resultats.filter((x) => parfait(x.e))
    expect(reussies.length).toBeGreaterThan(1)
    expect(new Set(reussies.map((x) => bilan(x.e))).size).toBeGreaterThan(1)
  })

  it('A et B ensemble font échouer leur poste ; C et D ensemble font briller le phare', () => {
    expect(bilan(nuit(['digue', 'digue', 'grenier', 'phare']))).toBe('rompue sauve allume')
    expect(bilan(nuit(['digue', 'grenier', 'digue', 'phare']))).toBe('tenue sauve allume')
    expect(bilan(nuit(['digue', 'grenier', 'phare', 'phare']))).toBe('tenue sauve brillant')
    expect(bilan(nuit(['grenier', 'digue', 'phare', 'phare']))).toBe('rompue sauve brillant')
  })

  it('une mauvaise répartition laisse une trace avec sa raison, sans rien bloquer', () => {
    const e = nuit(['phare', 'phare', 'phare', 'phare'])
    expect(bilan(e)).toBe('rompue mouille eteint')
    const traces = e.journal.flatMap((j) => j.evenements).filter((x) => x.id === 'trace').map((x) => x.avec?.poste)
    expect(traces.sort()).toEqual(['digue', 'grenier', 'phare'])
    expect(run(h, e, [jouer('le-lendemain', 'continuer')]).joues['le-lendemain']).toBe(1)
  })

  it('le bilan est figé : il ne change plus après la nuit', () => {
    const e = nuit(['digue', 'digue', 'grenier', 'phare'])
    expect(offre(h, e, 'placer')).toBe(false)
    expect(bilan(run(h, e, [{ type: 'dormir' }, { type: 'dormir' }]))).toBe(bilan(e))
  })

  it('aucune impasse, quel que soit l’ordre des placements et des nuits', () => {
    const x = explore(h, ctx, { jourMax: 3 })
    expect(x.coupe).toBe(false)
    expect(deadEnds(x, (e) => (e.joues['le-lendemain'] ?? 0) > 0, 2)).toEqual([])
  })
})

describe('mystère : indices dans n’importe quel ordre', () => {
  const h = mystere()
  const lieuDe = (i: string) => h.moments.find((m) => m.id === `trouver.${i}`)?.lieu as string
  const trouver = (e: Etat, i: string) => {
    const loin = lieuDe(i) !== 'place'
    return run(h, e, [...(loin ? [aller(lieuDe(i))] : []), jouer(`trouver.${i}`, 'trouve'), ...(loin ? [aller('place')] : [])])
  }
  const conclusionsOuvertes = (e: Etat) => Object.keys(CONCLUSIONS).filter((c) => offre(h, e, `conclure.${c}`) || e.sait.includes(`conclusion.${c}`))
  const ordres = permutations(INDICES)

  it(`les ${ordres.length} ordres de découverte mènent aux mêmes conclusions`, () => {
    expect(ordres).toHaveLength(120)
    const finales = new Set<string>()
    for (const ordre of ordres) {
      let e = debut(h)
      const vus: string[] = []
      for (const i of ordre) {
        e = trouver(e, i)
        vus.push(i)
        // Ce qui est ouvert ne dépend que de ce qu'on sait, jamais de l'ordre.
        const attendu = Object.entries(CONCLUSIONS).filter(([, c]) => evalCondition(h, e, ctx, c)).map(([k]) => k)
        expect(conclusionsOuvertes(e)).toEqual(attendu)
      }
      for (const c of Object.keys(CONCLUSIONS)) e = run(h, e, [jouer(`conclure.${c}`, 'noter')])
      finales.add(e.sait.filter((s) => s.startsWith('conclusion.')).sort().join())
    }
    expect([...finales]).toEqual(['conclusion.comment,conclusion.pourquoi,conclusion.qui'])
  })

  it('une conclusion s’ouvre de deux façons différentes', () => {
    const par = (a: string, b: string) => conclusionsOuvertes(trouver(trouver(debut(h), a), b))
    expect(par('odeur', 'horaire')).toContain('comment')
    expect(par('empreinte', 'horaire')).toContain('comment')
    expect(par('encre', 'horaire')).not.toContain('comment')
  })

  it('la fausse piste ne ferme rien : le soupçon est levé par la bonne conclusion', () => {
    let e = trouver(debut(h), FAUSSE_PISTE)
    e = run(h, e, [jouer('soupconner', 'noter')])
    e = trouver(trouver(e, 'encre'), 'empreinte')
    e = run(h, e, [jouer('conclure.qui', 'noter')])
    expect(e.journal.some((j) => j.evenements.some((x) => x.id === 'soupcon.leve'))).toBe(true)
    const x = explore(h, ctx, { jourMax: 1 })
    expect(x.coupe).toBe(false)
    expect(deadEnds(x, (s) => Object.keys(CONCLUSIONS).every((c) => s.sait.includes(`conclusion.${c}`)), 1)).toEqual([])
  })
})

describe('horloge : un système qui se recalcule et dérive', () => {
  const h = horloge()
  const regler = (r: string, b: string) => [r !== 'rapide' ? jouer('rouage', r) : null, b !== 'court' ? jouer('balancier', b) : null].filter((a): a is Action => !!a)

  it('un réglage change l’effet de l’autre', () => {
    const marche = (r: string, b: string) => viewValue(h, run(h, debut(h), regler(r, b)), ctx, 'marche')
    const table = Object.fromEntries(produit([ROUAGES, BALANCIERS]).map(([r, b]) => [`${r}+${b}`, marche(r, b)]))
    expect(table).toEqual({ 'lent+court': 'juste', 'lent+long': 'retard', 'normal+court': 'avance', 'normal+long': 'juste', 'rapide+court': 'avance', 'rapide+long': 'avance' })
  })

  it('l’heure dérive avec les nuits quand la marche est fausse, pas quand elle est juste', () => {
    let faux = run(h, debut(h), [jouer('mettre-a-l-heure', 'tourne')])
    const cadran = (e: Etat) => [viewValue(h, e, ctx, 'cadran'), visibleState(h, e, ctx, 'aiguilles')].join(' ')
    expect(cadran(faux)).toBe('a-l-heure justes')
    faux = play(h, faux, ctx, { type: 'dormir' })
    expect(cadran(faux)).toBe('un-peu-faux decalees')
    faux = play(h, faux, ctx, { type: 'dormir' })
    expect(cadran(faux)).toBe('tres-faux folles')
    // Remettre à l'heure remet la dérive à zéro.
    expect(cadran(run(h, faux, [jouer('mettre-a-l-heure', 'tourne')]))).toBe('a-l-heure justes')
    let juste = run(h, debut(h), [...regler('normal', 'long'), jouer('mettre-a-l-heure', 'tourne')])
    for (let i = 0; i < 4; i++) juste = play(h, juste, ctx, { type: 'dormir' })
    expect(cadran(juste)).toBe('a-l-heure justes')
  })

  it('l’état affiché ne dépend que des réglages et des nuits, jamais du chemin', () => {
    const x = explore(h, ctx, { jourMax: 4 })
    expect(x.coupe).toBe(false)
    const parSituation = new Map<string, string>()
    for (const e of x.etats.values()) {
      const nuits = e.faits.aiguilles === 'jamais' ? -1 : Math.min(2, e.jour - (e.depuis.aiguilles ?? 1))
      const k = [e.faits.rouage, e.faits.balancier, nuits].join()
      const v = [viewValue(h, e, ctx, 'marche'), viewValue(h, e, ctx, 'cadran')].join()
      expect(parSituation.get(k) ?? v).toBe(v)
      parSituation.set(k, v)
    }
    expect(parSituation.size).toBeGreaterThan(10)
  })

  it('l’horloge se répare toujours, même après plusieurs jours', () => {
    const x = explore(h, ctx, { jourMax: 5 })
    expect(deadEnds(x, (e) => e.faits.reparee === true, 4)).toEqual([])
  })
})

describe('grottes : exploration avec capacités', () => {
  const h = grottes({ eclaire: 'dragon', fort: 'dino' }, { lampe: 'owlheadlamp', sac: 'bag' })
  for (const c of COMPANIONS) {
    it(`${c.name} atteint le fond sans rien acheter, et peut toujours ressortir`, () => {
      const cc: Contexte = { compagnon: c.id, portes: [], outils: [] }
      const x = explore(h, cc, { compagnon: c.id, jourMax: 1 })
      expect(x.coupe).toBe(false)
      expect(deadEnds(x, (e) => e.journal.some((j) => j.evenements.some((v) => v.id === 'fond.atteint')), 1)).toEqual([])
      expect(deadEnds(x, (e) => e.lieu === 'dehors', 1)).toEqual([])
    })
  }

  it('deux chemins : la lumière seule, ou l’outil seul', () => {
    const dragon: Contexte = { compagnon: 'dragon', portes: [], outils: [] }
    const parLumiere = run(h, debut(h, dragon), [aller('entree'), aller('salle'), aller('passage'), aller('fond')], dragon)
    expect(parLumiere.sacoche).toEqual([])
    const parOutil = run(h, debut(h), [aller('entree'), aller('salle'), jouer('trouver-la-pioche', 'trouve'), aller('eboulis'), aller('fond')])
    expect(parOutil.avec).toBe(null)
    expect(() => run(h, debut(h), [aller('entree'), aller('salle'), aller('passage')])).toThrow()
  })

  it('la corde nouée ouvre le passage sombre pour toujours, sans lumière ni guide', () => {
    let e = run(h, debut(h), [aller('entree'), jouer('appeler-le-guide', 'sonne'), aller('salle'), aller('passage'), aller('fond'), jouer('nouer-la-corde', 'nouer')])
    expect(e.avec).toBe(null)
    e = run(h, e, [aller('passage'), aller('salle'), aller('entree'), aller('dehors'), { type: 'dormir' }, aller('entree'), aller('salle'), aller('passage'), aller('fond')])
    expect(e.lieu).toBe('fond')
  })

  it('un accessoire acheté donne un raccourci, jamais un passage obligatoire', () => {
    const lampe: Contexte = { compagnon: 'owl', portes: ['owlheadlamp'], outils: [] }
    expect(run(h, debut(h, lampe), [aller('entree'), aller('salle'), aller('passage')], lampe).lieu).toBe('passage')
  })
})

describe('fête : conséquences de trois moments', () => {
  const h = fete()
  const combinaisons = produit<string | boolean>([MUSIQUES, GATEAUX, INVITES])
  const feter = ([m, g, i]: (string | boolean)[]) => {
    const actions: Action[] = []
    if (m !== 'aucune') actions.push(aller('kiosque'), jouer('musique', m as string), aller('place'))
    if (g) actions.push(aller('four'), jouer('gateau', 'cuire'), aller('place'))
    if (i !== 'personne') actions.push(aller('poste'), jouer('invitations', i as string), aller('place'))
    actions.push({ type: 'dormir' }, jouer('la-fete', 'commencer'))
    return run(h, debut(h), actions)
  }

  it(`les ${combinaisons.length} combinaisons, faites ou non, donnent toutes une fête`, () => {
    expect(combinaisons).toHaveLength(18)
    const souvenirs = new Set<string>()
    const compositions = new Set<string>()
    for (const c of combinaisons) {
      const e = feter(c)
      expect(e.faits.fete).toBe('faite')
      souvenirs.add(String(e.faits['souvenir.ambiance']))
      compositions.add([e.faits.musique, e.faits.gateau, e.faits.invites].join())
    }
    expect(compositions.size).toBe(18)
    expect([...souvenirs].sort()).toEqual(['calme', 'grandiose', 'joyeuse'])
  })

  it('après la fête, plus rien ne change ce qu’elle a été', () => {
    const e = feter(['fanfare', true, 'tout-le-monde'])
    expect(offre(h, run(h, e, [aller('kiosque')]), 'musique')).toBe(false)
    expect(e.faits['souvenir.ambiance']).toBe('grandiose')
  })

  it('aucune impasse : la fête reste toujours possible', () => {
    const x = explore(h, ctx, { jourMax: 3 })
    expect(x.coupe).toBe(false)
    expect(deadEnds(x, (e) => e.faits.fete === 'faite', 2)).toEqual([])
  })
})

describe('séquence rejouable : plafonnée par jour', () => {
  const h = sequence()

  it('rejouer dix fois le même jour ne donne pas plus ; dormir rouvre', () => {
    let e = run(h, debut(h), [aller('marche')])
    let faites = 0
    for (let i = 0; i < 10; i++) {
      if (offre(h, e, 'faire-les-courses')) {
        e = play(h, e, ctx, jouer('faire-les-courses', 'paye'))
        faites++
      }
    }
    expect(faites).toBe(1)
    expect(visibleState(h, e, ctx, 'etal')).toBe('servi')
    expect(offre(h, e, 'deja-servi')).toBe(true)
    e = play(h, e, ctx, { type: 'dormir' })
    expect(offre(h, e, 'faire-les-courses')).toBe(true)
  })

  it('la récompense reste plafonnée par jour réel, même si l’on dort dans le jeu', () => {
    let e = run(h, debut(h), [aller('marche')])
    let d = emptyAdventure()
    for (let jour = 0; jour < 5; jour++) {
      const n = e.journal.length
      e = run(h, e, [jouer('faire-les-courses', 'paye'), { type: 'dormir' }])
      const r = rewardsSince(e, n).map((id) => h.recompenses.find((x) => x.id === id)).filter((x) => !!x)
      d = payRewards(d, r, '2026-12-19').data
    }
    expect(d.gains.gemmes).toBe(2)
  })
})
