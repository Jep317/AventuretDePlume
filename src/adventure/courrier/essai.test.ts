import { describe, expect, it } from 'vitest'
import { COMPANIONS } from '../../data/companions'
import { DEFAULT_DICTEES } from '../../data/dictees'
import { ITEMS } from '../../data/wardrobe'
import { AVENTURE } from '../histoire'
import { listActions, open, play, start } from '../noyau/actions'
import { newGame } from '../noyau/etat'
import { search } from '../noyau/explorer'
import { playByStep, playOn, wander } from '../noyau/robot'
import { screenProblems } from '../noyau/scene'
import { upToTranche } from '../noyau/tranche'
import type { Contexte, Etat } from '../noyau/types'
import { verify } from '../noyau/verificateur'
import { verifyMail } from '../socle/courrier'
import { dictableWords } from '../socle/dictables'
import { BUREAU_D_ESSAI, COURRIER_D_ESSAI, withTrialMail } from './essai'
import { DU_JOUR, envoiOf, mailId, mailProblems, mailStatus, waitingIds } from './fiches'

/**
 * Le courrier d'essai dans le vrai village (la première tranche livrée) : les
 * fiches fabriquées tiennent avec celles du prologue, tout le courrier se
 * fait, et le prologue se finit toujours.
 */
const debut = upToTranche(AVENTURE, 1)
const h = withTrialMail(debut)
const jeu = { compagnons: COMPANIONS.map((c) => c.id), vestiaire: ITEMS.map((i) => i.id) }
const ctx: Contexte = { compagnon: 'owl', portes: [], outils: [] }
const faits = (e: Etat) => mailStatus(COURRIER_D_ESSAI, e.journal).faits

const brouillon = import.meta.glob<string>('../../../outils/aventure/lettres-brouillon.json', { query: '?raw', import: 'default', eager: true })

describe('le courrier d’essai dans le vrai village', () => {
  it('les lettres d’essai sont, mot pour mot, des lettres du document à relire', () => {
    const lettres = (JSON.parse(Object.values(brouillon)[0]) as { lettres: { id: string; texte: string; dictees: string[]; mots: unknown[] }[] }).lettres
    for (const c of COURRIER_D_ESSAI) {
      if (c.sorte === 'colis') continue
      const source = lettres.find((l) => l.id === c.lettre.id)
      expect(source, c.lettre.id).toBeDefined()
      expect(c.lettre).toEqual({ id: source?.id, texte: source?.texte, dictees: source?.dictees, mots: source?.mots })
    }
  })

  it('l’aventure elle-même ne contient aucun courrier du jour', () => {
    expect(AVENTURE.arrivages ?? []).toEqual([])
    expect(AVENTURE.moments.some((m) => m.id === DU_JOUR)).toBe(false)
  })

  it('les lettres et les colis sont bien faits, et ce qu’ils demandent existe dans le village', () => {
    expect(verifyMail(COURRIER_D_ESSAI.map(envoiOf), DEFAULT_DICTEES)).toEqual([])
    expect(mailProblems(debut, COURRIER_D_ESSAI, BUREAU_D_ESSAI)).toEqual([])
  })

  it('le vérificateur ne trouve aucune erreur, et l’écran sait par où commencer chaque moment', () => {
    expect(verify(h, { ...jeu, entiere: withTrialMail(AVENTURE) }).erreurs).toEqual([])
    expect(verify(withTrialMail(AVENTURE), jeu).erreurs).toEqual([])
    expect(screenProblems(h)).toEqual([])
  })

  it('en trois jours, les sept courriers peuvent être faits, pas à pas comme d’un seul trait', () => {
    const depart = start(h, newGame(h, 'owl', 1), ctx)
    const chemin = search(h, ctx, { depuis: depart, jourMax: 3, but: (e) => faits(e).length === COURRIER_D_ESSAI.length, limite: 200_000 })
    expect(chemin).not.toBeNull()
    // L'arrivée au port se déroule d'abord à l'écran.
    let pas = playOn(h, open(h, newGame(h, 'owl', 1), ctx), ctx)
    let trait = depart
    for (const a of chemin ?? []) {
      pas = playByStep(h, pas, ctx, a)
      trait = play(h, trait, ctx, a)
    }
    expect(pas).toEqual(trait)
    expect([...faits(pas)].sort()).toEqual(COURRIER_D_ESSAI.map(mailId).sort())
  }, 60_000) // le village réuni est plus grand : la recherche prend une dizaine de secondes

  it('avec le courrier en plus, le prologue se finit toujours', () => {
    const depart = start(h, newGame(h, 'owl', 1), ctx)
    // Le deuxième soir, puis l'auberge, qui fait dormir : la fin s'ouvre sur le troisième matin.
    const chemin = search(h, ctx, { depuis: depart, jourMax: 2, but: (e) => !!e.joues['fin-du-prologue'] })
    expect(chemin).not.toBeNull()
    const soir = (chemin ?? []).reduce((e, a) => play(h, e, ctx, a), depart)
    expect(search(h, ctx, { depuis: soir, jourMax: 3, but: (e) => e.faits.prologue === 'fini' })).not.toBeNull()
  })

  it('un enfant qui a deux étoiles aux trois premières dictées reçoit tout ; avec une étoile, pas les colis', () => {
    const deux = waitingIds(COURRIER_D_ESSAI, { etoiles: { d1: 2, d2: 2, d3: 2 } })
    expect([...deux].sort()).toEqual(COURRIER_D_ESSAI.map(mailId).sort())
    const une = waitingIds(COURRIER_D_ESSAI, { etoiles: { d1: 1, d2: 1, d3: 1 } })
    expect([...une].sort()).toEqual(['d1-1', 'd1-2', 'd2-3', 'd3-1', 'd3-2'])
    expect(waitingIds(COURRIER_D_ESSAI, { etoiles: { d1: 1 } }).sort()).toEqual(['d1-1', 'd1-2'])
  })

  it('un enfant qui touche à tout dans le village ne se coince jamais', () => {
    const etoiles = { d1: 2, d2: 2, d3: 1 }
    const enfant: Contexte = { ...ctx, arrivages: waitingIds(COURRIER_D_ESSAI, { etoiles, graine: 3 }), dictables: dictableWords(DEFAULT_DICTEES, etoiles, {}, 3) }
    for (let graine = 1; graine <= 8; graine++) {
      wander(h, enfant, {
        graine,
        coups: 400,
        jourMax: 3,
        voir: (e) => {
          if (!e.enCours) expect(listActions(h, e, enfant).length).toBeGreaterThan(0)
          // Le colis de la dictée 3 n'existe pas, et celui d'une dictée à une étoile n'arrive pas.
          expect(mailStatus(COURRIER_D_ESSAI, e.journal).arrives.every((id) => enfant.arrivages?.includes(id))).toBe(true)
        },
      })
    }
  })
})
