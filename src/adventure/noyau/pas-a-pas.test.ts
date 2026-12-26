import { describe, expect, it } from 'vitest'
import { petiteHistoire } from '../epreuves/petite-histoire'
import { sanitizeGame } from '../sauvegarde'
import { begin, leave, listActions, open, play, start, step, waiting } from './actions'
import { newGame, repairGame } from './etat'
import { playByStep, wander } from './robot'
import type { Action, Contexte, Etat, Histoire } from './types'

const ctx: Contexte = { compagnon: 'plain', portes: [], outils: [] }
const jouer = (moment: string, branches: string[] = []): Action => ({ type: 'jouer', moment, branches })

/** La petite histoire, avec un moment à plusieurs pas et une scène qui montre sa conséquence. */
function histoire(): Histoire {
  const h = petiteHistoire()
  h.moments.push(
    {
      id: 'conte',
      tranche: 1,
      lieu: 'a',
      fois: 'une',
      si: { possede: 'cle' },
      pas: [
        { t: 'temps', montre: 'X arrive' },
        { t: 'dit', qui: 'x', texte: 'Bonjour.' },
        { t: 'dit', qui: 'x', texte: 'Encore toi.', si: { joue: 'ouvrir' } },
        {
          t: 'geste',
          geste: 'toucher',
          sur: 'porte-el',
          issues: [
            { id: 'bon', effets: [{ mettre: 'aide-x', a: true }, { evenement: 'x.aide' }] },
            { id: 'rate', aide: true },
          ],
        },
        { t: 'dit', qui: 'x', texte: 'Merci.' },
        { t: 'effets', effets: [{ ajouter: 'compteur', de: 1 }] },
      ],
    },
    {
      id: 'x-remercie',
      tranche: 1,
      lieu: 'a',
      fois: 'une',
      auto: true,
      scene: true,
      si: { fait: 'aide-x' },
      pas: [
        { t: 'dit', qui: 'x', texte: 'Je reviens, parce que tu m’as aidé.', parceQue: true },
        { t: 'effets', effets: [{ evenement: 'x.revient' }] },
      ],
    },
  )
  return h
}

const partie = (h: Histoire): Etat => open(h, newGame(h, 'plain', 7), ctx)
const rang = (h: Histoire, e: Etat) => waiting(h, e, ctx)?.rang

describe('pas à pas : un moment se déroule un pas après l’autre', () => {
  it('entrer dans un moment s’arrête à son premier pas, sans rien changer au monde', () => {
    const h = histoire()
    const avant = partie(h)
    const e = begin(h, avant, ctx, jouer('conte'))
    const w = waiting(h, e, ctx)
    expect([w?.moment.id, w?.rang, w?.pas.t, w?.reponses, w?.quittable]).toEqual(['conte', 0, 'temps', [], true])
    expect({ ...e, enCours: null }).toEqual(avant)
    // Tant que le moment est en cours, rien d'autre n'est proposé.
    expect(listActions(h, e, ctx)).toEqual([])
    expect(() => begin(h, e, ctx, { type: 'dormir' })).toThrow(/en cours/)
  })

  it('une réplique sous condition est sautée, un geste attend sa réponse', () => {
    const h = histoire()
    let e = begin(h, partie(h), ctx, jouer('conte'))
    e = step(h, e, ctx)
    expect(rang(h, e)).toBe(1)
    e = step(h, e, ctx)
    // « Encore toi. » n'est dit que si la porte a déjà été ouverte.
    expect(rang(h, e)).toBe(3)
    expect(waiting(h, e, ctx)?.reponses).toEqual(['bon', 'rate'])
    expect(() => step(h, e, ctx)).toThrow(/Branche impossible/)
    expect(() => step(h, e, ctx, 'nimporte')).toThrow(/Branche impossible/)
  })

  it('une aide laisse l’enfant au même geste, et compte les aides données', () => {
    const h = histoire()
    let e = begin(h, partie(h), ctx, jouer('conte'))
    e = step(h, step(h, e, ctx), ctx)
    const avant = e
    e = step(h, e, ctx, 'rate')
    e = step(h, e, ctx, 'rate')
    expect([rang(h, e), waiting(h, e, ctx)?.aides, waiting(h, e, ctx)?.quittable]).toEqual([3, 2, true])
    expect({ ...e, enCours: avant.enCours }).toEqual(avant)
    e = step(h, e, ctx, 'bon')
    expect(waiting(h, e, ctx)?.aides).toBe(0)
  })

  it('la ligne de journal n’entre qu’à la fin du moment, en une seule fois', () => {
    const h = histoire()
    let e = begin(h, partie(h), ctx, jouer('conte'))
    e = step(h, step(h, step(h, e, ctx), ctx), ctx, 'bon')
    // Le geste a changé le monde : le moment est engagé, il ne se quitte plus.
    expect([rang(h, e), e.faits['aide-x'], e.joues.conte, e.journal.length]).toEqual([4, true, undefined, 1])
    expect(waiting(h, e, ctx)?.quittable).toBe(false)
    expect(() => leave(h, e, ctx)).toThrow()
    e = step(h, e, ctx)
    expect([e.joues.conte, e.faits.compteur]).toEqual([1, 1])
    const ligne = e.journal[1]
    expect([ligne.source, ligne.evenements.map((x) => x.id), ligne.change.length]).toEqual(['conte', ['x.aide'], 2])
  })

  it('quitter avant la fin ne laisse aucune trace : le moment se rejoue depuis le début', () => {
    const h = histoire()
    const avant = partie(h)
    let e = step(h, begin(h, avant, ctx, jouer('conte')), ctx)
    e = leave(h, e, ctx)
    expect(e).toEqual(avant)
    expect(listActions(h, e, ctx)).toContainEqual(jouer('conte', ['bon']))
    expect(() => leave(h, e, ctx)).toThrow()
    expect(() => step(h, e, ctx)).toThrow(/Aucun moment/)
  })

  it('ne modifie jamais l’état reçu', () => {
    const h = histoire()
    const e = step(h, begin(h, partie(h), ctx, jouer('conte')), ctx)
    const copie = structuredClone(e)
    step(h, e, ctx)
    leave(h, e, ctx)
    expect(e).toEqual(copie)
  })
})

describe('pas à pas : les moments qui se lancent tout seuls', () => {
  it('la scène qui montre une conséquence se lance à la fin du moment, et se suit jusqu’au bout', () => {
    const h = histoire()
    let e = begin(h, partie(h), ctx, jouer('conte'))
    e = step(h, step(h, step(h, step(h, e, ctx), ctx), ctx, 'bon'), ctx)
    const w = waiting(h, e, ctx)
    expect([w?.moment.id, w?.pas.t, w?.quittable]).toEqual(['x-remercie', 'dit', false])
    expect(() => leave(h, e, ctx)).toThrow()
    e = step(h, e, ctx)
    expect(waiting(h, e, ctx)).toBeNull()
    expect(e.journal.map((x) => x.source)).toEqual(['arrivee', 'conte', 'x-remercie'])
  })

  it('un moment automatique sans rien à montrer se joue sans arrêter l’enfant', () => {
    const h = histoire()
    const e = partie(h)
    expect(e.enCours).toBeNull()
    expect(e.joues.arrivee).toBe(1)
  })

  it('un moment automatique répétable qui ne change rien n’est montré qu’une fois par action', () => {
    const h = histoire()
    h.moments.push({ id: 'echo', tranche: 1, lieu: 'a', fois: 'repetable', auto: true, pas: [{ t: 'dit', qui: 'x', texte: 'Coucou.' }] })
    let e = partie(h)
    expect(waiting(h, e, ctx)?.moment.id).toBe('echo')
    e = step(h, e, ctx)
    expect(e.enCours).toBeNull()
    expect(e.joues.echo).toBe(1)
    e = begin(h, e, ctx, { type: 'dormir' })
    expect(waiting(h, e, ctx)?.moment.id).toBe('echo')
    expect(step(h, e, ctx).joues.echo).toBe(2)
  })

  it('rouvrir une partie ne relance rien si un moment est déjà en cours', () => {
    const h = histoire()
    const e = step(h, begin(h, partie(h), ctx, jouer('conte')), ctx)
    expect(open(h, e, ctx)).toEqual(e)
  })
})

describe('pas à pas : même résultat que d’un seul trait', () => {
  const suite: Action[] = [jouer('conte', ['rate']), jouer('ouvrir', ['rate']), jouer('conte', ['bon']), jouer('ouvrir', ['bon']), { type: 'aller', vers: 'b' }, jouer('fermer-vanne'), { type: 'attendre', jusqua: 'cloche' }, jouer('compter'), { type: 'dormir' }, { type: 'aller', vers: 'a' }]

  it('une suite d’actions donne exactement la même partie, journal compris', () => {
    const h = histoire()
    let trait = start(h, newGame(h, 'plain', 7), ctx)
    let pas = partie(h)
    for (const a of suite) {
      trait = play(h, trait, ctx, a)
      pas = playByStep(h, pas, ctx, a)
      expect(pas).toEqual(trait)
    }
    expect(trait.journal.map((x) => x.source)).toEqual(['arrivee', 'conte', 'x-remercie', 'ouvrir', 'fermer-vanne', 'compter'])
  })

  it('le robot au hasard ne reste jamais coincé et retombe toujours sur une partie saine', () => {
    const h = histoire()
    for (let graine = 1; graine <= 20; graine++) {
      let coups = 0
      wander(h, ctx, {
        graine,
        coups: 60,
        jourMax: 3,
        voir: (e) => {
          coups++
          const w = waiting(h, e, ctx)
          if (w && (w.pas.t === 'geste' || w.pas.t === 'choix')) expect(w.reponses.length).toBeGreaterThan(0)
          if (!w) expect(listActions(h, e, ctx).length).toBeGreaterThan(0)
        },
      })
      expect(coups).toBe(60)
    }
  })
})

describe('pas à pas : fermer le jeu en plein moment', () => {
  it('la partie enregistrée en plein moment reprend au même pas, et finit pareil', () => {
    const h = histoire()
    let e = begin(h, partie(h), ctx, jouer('conte'))
    e = step(h, step(h, step(h, e, ctx), ctx), ctx, 'rate')
    const relue = sanitizeGame(JSON.parse(JSON.stringify(e))) as Etat
    expect(relue).toEqual(e)
    expect(repairGame(h, relue)).toEqual({ etat: e, corrections: [] })
    const fin = (x: Etat) => step(h, step(h, step(h, x, ctx, 'bon'), ctx), ctx)
    expect(fin(relue)).toEqual(fin(e))
  })

  it('après un geste qui a changé le monde, ce qui est déjà écrit n’est pas perdu', () => {
    const h = histoire()
    let e = begin(h, partie(h), ctx, jouer('conte'))
    e = step(h, step(h, step(h, e, ctx), ctx), ctx, 'bon')
    const relue = sanitizeGame(JSON.parse(JSON.stringify(e))) as Etat
    expect(relue.enCours?.entree.evenements.map((x) => x.id)).toEqual(['x.aide'])
    expect(step(h, relue, ctx).journal[1].evenements.map((x) => x.id)).toEqual(['x.aide'])
  })

  it('un moment en cours qui a raccourci depuis s’arrête, et ce qu’il avait écrit entre au journal', () => {
    const h = histoire()
    let e = begin(h, partie(h), ctx, jouer('conte'))
    e = step(h, step(h, step(h, e, ctx), ctx), ctx, 'bon')
    const court = histoire()
    const conte = court.moments.find((m) => m.id === 'conte')
    if (conte) conte.pas = conte.pas.slice(0, 4)
    const r = repairGame(court, e)
    expect(r.corrections).toHaveLength(1)
    expect(r.etat.enCours).toBeNull()
    expect(r.etat.journal.map((x) => x.source)).toEqual(['arrivee', 'conte'])
    // La partie repart : la scène qui suit se lance comme d'habitude.
    expect(waiting(court, open(court, r.etat, ctx), ctx)?.moment.id).toBe('x-remercie')
  })

  it('une ancienne sauvegarde sans ligne en attente se relit quand même', () => {
    const h = histoire()
    const e = begin(h, partie(h), ctx, jouer('conte'))
    const ancienne = { ...JSON.parse(JSON.stringify(e)), enCours: { moment: 'conte', pas: 1, aides: 0 } }
    const relue = sanitizeGame(ancienne) as Etat
    expect(relue.enCours).toMatchObject({ moment: 'conte', pas: 1, engage: false, entree: { source: 'conte', evenements: [], change: [] } })
    expect(rang(h, step(h, relue, ctx))).toBe(3)
  })
})
