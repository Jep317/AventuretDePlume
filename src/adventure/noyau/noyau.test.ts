import { describe, expect, it } from 'vitest'
import { listActions, play, start, waitLabel } from './actions'
import { evalCondition, hasCapacity, newGame, repairGame, viewValue, visibleState } from './etat'
import { deadEnds, explore } from './explorer'
import { shuffle } from './hasard'
import { petiteHistoire } from '../epreuves/petite-histoire'
import type { Action, Contexte, Etat } from './types'

const ctx: Contexte = { compagnon: 'plain', portes: [], outils: [] }
const jouer = (moment: string, branches: string[] = []): Action => ({ type: 'jouer', moment, branches })

function partie(h = petiteHistoire(), c = ctx): Etat {
  return start(h, newGame(h, c.compagnon, 7), c)
}

describe('noyau : départ et moments automatiques', () => {
  it('joue l’arrivée toute seule, une seule fois', () => {
    const h = petiteHistoire()
    const e = partie(h)
    expect(e.joues.arrivee).toBe(1)
    expect(e.sacoche).toEqual(['cle'])
    expect(e.journal).toHaveLength(1)
    expect(e.journal[0].evenements.map((x) => x.id)).toEqual(['arrive'])
    const e2 = play(h, e, ctx, { type: 'dormir' })
    expect(e2.joues.arrivee).toBe(1)
  })

  it('un moment automatique répétable qui ne change rien ne tourne pas sans fin', () => {
    const h = petiteHistoire()
    h.moments.push({ id: 'echo', tranche: 1, lieu: 'a', fois: 'repetable', auto: true, pas: [{ t: 'dit', qui: 'x', texte: 'Coucou.' }] })
    const e = partie(h)
    expect(e.joues.echo).toBe(1)
    expect(play(h, e, ctx, { type: 'dormir' }).joues.echo).toBe(2)
  })

  it('ne modifie jamais l’état reçu', () => {
    const h = petiteHistoire()
    const e = partie(h)
    const copie = structuredClone(e)
    play(h, e, ctx, jouer('ouvrir', ['bon']))
    expect(e).toEqual(copie)
  })
})

describe('noyau : gestes, issues et aides', () => {
  it('propose les deux issues, et l’aide ne termine pas le moment', () => {
    const h = petiteHistoire()
    const e = partie(h)
    const offres = listActions(h, e, ctx).filter((a) => a.type === 'jouer')
    expect(offres).toEqual([jouer('ouvrir', ['bon']), jouer('ouvrir', ['rate'])])
    const rate = play(h, e, ctx, jouer('ouvrir', ['rate']))
    expect(rate.joues.ouvrir).toBeUndefined()
    expect(rate.faits.porte).toBe('fermee')
  })

  it('une issue qui n’existe pas est refusée', () => {
    const h = petiteHistoire()
    expect(() => play(h, partie(h), ctx, jouer('ouvrir', ['nimporte']))).toThrow()
  })

  it('note dans le journal ce qui a changé, figé', () => {
    const h = petiteHistoire()
    const e = play(h, partie(h), ctx, jouer('ouvrir', ['bon']))
    const ligne = e.journal[e.journal.length - 1]
    expect(ligne.source).toBe('ouvrir')
    expect(ligne.change).toEqual([{ fait: 'porte', de: 'fermee', a: 'ouverte' }, { recompense: 'r1' }])
    expect(ligne.evenements).toEqual([{ id: 'porte.ouverte' }])
  })
})

describe('noyau : faits définitifs et sorties', () => {
  it('une sortie fermée n’est pas proposée et ne se force pas', () => {
    const h = petiteHistoire()
    const e = partie(h)
    expect(listActions(h, e, ctx).some((a) => a.type === 'aller')).toBe(false)
    expect(() => play(h, e, ctx, { type: 'aller', vers: 'b' })).toThrow()
  })

  it('un passage ouvert ne se referme jamais', () => {
    const h = petiteHistoire()
    // Une fiche fautive (le vérificateur la refuse) : le noyau ignore quand même l'effet.
    h.moments.push({ id: 'refermer', tranche: 1, lieu: 'b', fois: 'repetable', si: { fait: 'porte', vaut: 'ouverte' }, pas: [{ t: 'effets', effets: [{ mettre: 'porte', a: 'fermee' }] }] })
    let e = play(h, partie(h), ctx, jouer('ouvrir', ['bon']))
    e = play(h, e, ctx, { type: 'aller', vers: 'b' })
    e = play(h, e, ctx, jouer('refermer'))
    expect(e.faits.porte).toBe('ouverte')
    expect(visibleState(h, e, ctx, 'porte-el')).toBe('ouverte')
  })
})

describe('noyau : le temps', () => {
  it('attendre mène au prochain moment, et le bouton le nomme', () => {
    const h = petiteHistoire()
    const e = partie(h)
    const attente = listActions(h, e, ctx).find((a) => a.type === 'attendre')
    expect(attente).toEqual({ type: 'attendre', jusqua: 'midi' })
    expect(waitLabel(h, attente as Action)).toBe('Attendre midi')
    const soir = play(h, e, ctx, { type: 'attendre', jusqua: 'soir' })
    expect([soir.jour, soir.moment]).toEqual([1, 'soir'])
  })

  it('un repère déjà passé est attendu au lendemain, sans refus', () => {
    const h = petiteHistoire()
    let e = play(h, partie(h), ctx, jouer('ouvrir', ['bon']))
    e = play(h, e, ctx, { type: 'aller', vers: 'b' })
    e = play(h, e, ctx, { type: 'attendre', jusqua: 'soir' })
    const offre = listActions(h, e, ctx).find((a) => a.type === 'attendre' && a.jusqua === 'cloche')
    expect(offre).toBeDefined()
    expect(waitLabel(h, offre as Action)).toBe('Attendre la cloche')
    e = play(h, e, ctx, offre as Action)
    expect([e.jour, e.moment]).toEqual([2, 'midi'])
  })

  it('dormir mène au matin du lendemain ; dormir est toujours possible', () => {
    const h = petiteHistoire()
    const e = play(h, partie(h), ctx, { type: 'attendre', jusqua: 'midi' })
    expect(listActions(h, e, ctx).some((a) => a.type === 'dormir')).toBe(true)
    const d = play(h, e, ctx, { type: 'dormir' })
    expect([d.jour, d.moment]).toEqual([2, 'matin'])
  })

  it('une récompense plafonnée par jour du jeu se rouvre après une nuit', () => {
    const h = petiteHistoire()
    let e = play(h, partie(h), ctx, jouer('ouvrir', ['bon']))
    e = play(h, e, ctx, { type: 'aller', vers: 'b' })
    e = play(h, e, ctx, { type: 'attendre', jusqua: 'cloche' })
    for (let i = 0; i < 10; i++) {
      const a = listActions(h, e, ctx).find((x) => x.type === 'jouer' && x.moment === 'compter')
      if (a) e = play(h, e, ctx, a)
    }
    expect(e.faits.compteur).toBe(1)
    e = play(h, e, ctx, { type: 'dormir' })
    e = play(h, e, ctx, { type: 'attendre', jusqua: 'cloche' })
    e = play(h, e, ctx, jouer('compter'))
    expect(e.faits.compteur).toBe(2)
  })
})

describe('noyau : vues recalculées', () => {
  it('la vue suit les faits et la nuit passée, sans être enregistrée', () => {
    const h = petiteHistoire()
    let e = play(h, partie(h), ctx, jouer('ouvrir', ['bon']))
    e = play(h, e, ctx, { type: 'aller', vers: 'b' })
    e = play(h, e, ctx, jouer('fermer-vanne'))
    expect(viewValue(h, e, ctx, 'roue')).toBe('normale')
    e = play(h, e, ctx, { type: 'dormir' })
    expect(viewValue(h, e, ctx, 'roue')).toBe('lente')
    expect(viewValue(h, e, ctx, 'pain')).toBe('rare')
    expect(JSON.stringify(e)).not.toContain('lente')
  })

  it('« a duré » se souvient d’une valeur passée', () => {
    const h = petiteHistoire()
    let e = play(h, partie(h), ctx, jouer('ouvrir', ['bon']))
    e = play(h, e, ctx, { type: 'aller', vers: 'b' })
    e = play(h, e, ctx, jouer('fermer-vanne'))
    expect(evalCondition(h, e, ctx, { aDure: 'vanne', vaut: 'fermee', nuits: 1 })).toBe(false)
    e = play(h, e, ctx, { type: 'dormir' })
    expect(evalCondition(h, e, ctx, { aDure: 'vanne', vaut: 'fermee', nuits: 1 })).toBe(true)
    expect(evalCondition(h, e, ctx, { aDure: 'vanne', vaut: 'ouverte', nuits: 0 })).toBe(true)
  })
})

describe('noyau : capacités et portage', () => {
  it('une capacité vient du compagnon, de la tenue portée ou d’un outil', () => {
    const h = petiteHistoire()
    const e = partie(h)
    expect(hasCapacity(h, e, ctx, 'fort')).toBe(false)
    expect(hasCapacity(h, e, { ...ctx, compagnon: 'costaud' }, 'fort')).toBe(true)
    expect(hasCapacity(h, e, { ...ctx, portes: ['sac'] }, 'fort')).toBe(true)
    expect(hasCapacity(h, e, { ...ctx, outils: ['lampe'] }, 'voir')).toBe(true)
  })

  it('on porte un objet encombrant, deux avec la capacité', () => {
    const h = petiteHistoire()
    const aller = (c: Contexte) => {
      let e = play(h, start(h, newGame(h, c.compagnon, 1), c), c, jouer('ouvrir', ['bon']))
      e = play(h, e, c, { type: 'aller', vers: 'b' })
      return play(h, e, c, jouer('soulever'))
    }
    expect(aller(ctx).mains).toEqual(['bloc'])
    expect(aller({ ...ctx, compagnon: 'costaud' }).mains).toEqual(['bloc', 'bloc2'])
  })
})

describe('noyau : hasard déterminé par la partie', () => {
  it('même graine, même mélange ; graines différentes, mélanges différents', () => {
    const items = ['p', 'q', 'r', 's', 't']
    expect(shuffle(items, 7, 'tas')).toEqual(shuffle(items, 7, 'tas'))
    const vus = new Set(Array.from({ length: 20 }, (_, g) => shuffle(items, g, 'tas').join('')))
    expect(vus.size).toBeGreaterThan(5)
    expect(shuffle(items, 7, 'tas').sort()).toEqual(items)
  })

  it('le mélange est tiré une fois, au début de la partie', () => {
    const h = petiteHistoire()
    const e = partie(h)
    expect(e.melanges.tas).toEqual(shuffle(['p', 'q', 'r', 's', 't'], 7, 'tas'))
    const d = play(h, e, ctx, { type: 'dormir' })
    expect(d.melanges.tas).toEqual(e.melanges.tas)
  })
})

describe('noyau : parcours de toutes les parties', () => {
  it('aucune impasse : la porte reste toujours atteignable', () => {
    const h = petiteHistoire()
    const x = explore(h, ctx, { jourMax: 3 })
    expect(x.coupe).toBe(false)
    expect(deadEnds(x, (e) => e.faits.porte === 'ouverte', 2)).toEqual([])
  })

  it('repère une impasse quand le seul geste utile disparaît', () => {
    const h = petiteHistoire()
    // La clé est reprise avant qu'on ait pu ouvrir : plus rien n'ouvre la porte.
    h.moments.push({ id: 'voleur', tranche: 1, lieu: 'a', fois: 'une', pas: [{ t: 'effets', effets: [{ retirer: 'cle' }] }] })
    const x = explore(h, ctx, { jourMax: 2 })
    expect(deadEnds(x, (e) => e.faits.porte === 'ouverte', 1).length).toBeGreaterThan(0)
  })
})

describe('noyau : une partie rechargée après un changement des fiches', () => {
  it('une partie saine n’est pas touchée', () => {
    const h = petiteHistoire()
    const e = play(h, partie(h), ctx, jouer('ouvrir', ['bon']))
    expect(repairGame(h, e)).toEqual({ etat: e, corrections: [] })
  })

  it('un lieu disparu ne laisse pas l’enfant coincé : retour au départ, le passé est gardé', () => {
    const h = petiteHistoire()
    const e = { ...play(h, partie(h), ctx, jouer('ouvrir', ['bon'])), lieu: 'cave', moment: 'aube', avec: 'fantome', enCours: { moment: 'ouvrir', pas: 0, aides: 1, entree: { n: 9, jour: 1, moment: 'matin', source: 'ouvrir', evenements: [], change: [] }, engage: false } }
    expect(listActions(h, e, ctx).filter((a) => a.type === 'aller')).toEqual([])
    const r = repairGame(h, e)
    expect([r.etat.lieu, r.etat.moment, r.etat.avec, r.etat.enCours]).toEqual(['a', 'matin', null, null])
    expect(r.corrections).toHaveLength(3)
    expect(r.etat.journal).toEqual(e.journal)
    expect(r.etat.faits.porte).toBe('ouverte')
    expect(listActions(h, r.etat, ctx)).toContainEqual({ type: 'aller', vers: 'b' })
  })

  it('un fait et un mélange ajoutés depuis sont complétés, d’après la graine de la partie', () => {
    const h = petiteHistoire()
    const e = partie(h)
    h.faits.push({ id: 'lampe', valeurs: 'oui-non', depart: false })
    h.melanges.push({ id: 'boites', elements: ['x', 'y', 'z'] })
    h.melanges[0].elements.push('u')
    const r = repairGame(h, e).etat
    expect(r.faits.lampe).toBe(false)
    expect(r.melanges.boites).toEqual(shuffle(['x', 'y', 'z'], 7, 'boites'))
    expect([...r.melanges.tas].sort()).toEqual(['p', 'q', 'r', 's', 't', 'u'])
    expect(repairGame(h, r).etat.melanges).toEqual(r.melanges)
  })

  it('un objet qui n’existe plus est retiré, les autres restent', () => {
    const h = petiteHistoire()
    const e = { ...partie(h), sacoche: ['cle', 'vieux-truc'], mains: ['bloc', 'machin'] }
    const r = repairGame(h, e)
    expect([r.etat.sacoche, r.etat.mains]).toEqual([['cle'], ['bloc']])
    expect(r.corrections).toHaveLength(2)
  })
})
