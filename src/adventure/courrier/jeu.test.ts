import { describe, expect, it } from 'vitest'
import { DEFAULT_DICTEES } from '../../data/dictees'
import { listActions, open, play, start } from '../noyau/actions'
import { newGame } from '../noyau/etat'
import { screenProblems } from '../noyau/scene'
import type { Contexte, Etat } from '../noyau/types'
import { mayBeSpoken } from '../noyau/voix'
import { verifyMail } from '../socle/courrier'
import { BUREAU, COURRIER_DU_JEU, courrierPour, HISTOIRE_DU_COURRIER as H, journeeFinie, lettresEnMain } from './jeu'
import * as TEXTES from './jeu.textes'
import { envoiOf, mailId, mailProblems, mailStatus } from './fiches'
import { LETTRES_DU_JOUR } from './lettres'

const brouillon = import.meta.glob<string>('../../../outils/aventure/lettres-brouillon.json', { query: '?raw', import: 'default', eager: true })
const chemin: Record<string, string[]> = {
  barnabe: [], mila: ['village.place', 'village.rue-de-mirabou'], milo: ['village.place', 'village.rue-de-mirabou'], hector: ['village.place', 'village.rue-de-mirabou'],
  capitaine: ['village.place', 'port.quai', 'port.bout-du-quai'],
}
const pour = (id: string) => COURRIER_DU_JEU.find((c) => mailId(c) === id)! as { pour: string }

describe('le courrier du jour joué dans le village', () => {
  it('les 38 lettres sont, mot pour mot, celles que Jérémie a validées', () => {
    const lettres = (JSON.parse(Object.values(brouillon)[0]) as { lettres: { id: string; texte: string; dictees: string[]; mots: unknown[] }[] }).lettres
    expect(LETTRES_DU_JOUR).toEqual(lettres.map(({ id, texte, dictees, mots }) => ({ id, texte, dictees, mots })))
    expect(verifyMail(LETTRES_DU_JOUR, DEFAULT_DICTEES)).toEqual([])
  })

  it('ce qu’elles demandent existe dans le village, et chaque lettre jouée a sa réponse', () => {
    expect(mailProblems(H, COURRIER_DU_JEU, BUREAU)).toEqual([])
    expect(screenProblems(H)).toEqual([])
    expect(Object.keys(TEXTES.MERCI).sort()).toEqual(COURRIER_DU_JEU.map(mailId).sort())
    for (const c of COURRIER_DU_JEU) expect(TEXTES.MERCI[mailId(c)].qui).toBe((c as { pour: string }).pour)
  })

  it('aucune réplique ne lit une lettre à la place de l’enfant', () => {
    const dits = Object.values(TEXTES).flatMap((x) => ('qui' in x ? [x] : Object.values(x))) as { texte: string }[]
    expect(dits.length).toBeGreaterThan(20)
    for (const d of dits) expect(mayBeSpoken(H, d.texte), d.texte).toBe(true)
  })

  it('sans étoile, une journée pleine ; avec toutes les étoiles, tout le courrier arrive et se remet', () => {
    expect(courrierPour({}, 1).sort()).toEqual(['d1-2', 'd2-2', 'd3-2'])
    for (const faux of [null, 'x', { progress: 3 }, { progress: { d1: null, d2: { bestStars: 'a', words: null } } }]) expect(courrierPour(faux, 1)).toHaveLength(3)
    const progress = Object.fromEntries(DEFAULT_DICTEES.map((d) => [d.id, { bestStars: 3, words: {} }]))
    const ctx: Contexte = { compagnon: 'owl', portes: [], outils: [], arrivages: courrierPour({ progress }, 1) }
    expect(ctx.arrivages).toHaveLength(COURRIER_DU_JEU.length)
    let e: Etat = open(H, start(H, newGame(H, 'owl', 1), ctx), ctx)
    const jouer = (moment: string) => { const a = listActions(H, e, ctx).find((x) => x.type === 'jouer' && x.moment === moment); expect(a, moment).toBeDefined(); e = play(H, e, ctx, a!) }
    for (let jour = 1; jour <= 3; jour++) {
      expect(e.lieu).toBe('village.poste')
      expect(journeeFinie(e)).toBe(false)
      jouer('courrier.du-jour')
      expect(lettresEnMain(e)).toHaveLength(3)
      for (const cle of lettresEnMain(e)) {
        const id = cle.slice('courrier.'.length), route = chemin[pour(id).pour]
        for (const vers of route) e = play(H, e, ctx, { type: 'aller', vers })
        // La mauvaise personne ne change rien.
        const refus = listActions(H, e, ctx).find((x) => x.type === 'jouer' && x.moment.startsWith(`refuser.${id}.`))
        if (refus) { e = play(H, e, ctx, refus); expect(e.sacoche).toContain(cle) }
        jouer(`porter.${id}`)
        expect(e.sacoche).not.toContain(cle)
        for (const vers of [...route.slice(0, -1).reverse(), 'village.poste']) if (route.length) e = play(H, e, ctx, { type: 'aller', vers })
      }
      expect(journeeFinie(e)).toBe(true)
      e = play(H, e, ctx, { type: 'dormir' })
    }
    expect(mailStatus(COURRIER_DU_JEU, e.journal).faits.sort()).toEqual(COURRIER_DU_JEU.map((c) => envoiOf(c).id).sort())
    expect(listActions(H, e, ctx).some((a) => a.type === 'jouer')).toBe(false)
  })
})
