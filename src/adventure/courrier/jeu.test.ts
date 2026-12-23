import { describe, expect, it } from 'vitest'
import { DEFAULT_DICTEES } from '../../data/dictees'
import { begin, listActions, open, play, start, step, waiting } from '../noyau/actions'
import { newGame } from '../noyau/etat'
import { screenProblems } from '../noyau/scene'
import type { Contexte, Etat } from '../noyau/types'
import { mayBeSpoken } from '../noyau/voix'
import { verifyMail } from '../socle/courrier'
import { BUREAU, COURRIER_DU_JEU, courrierPour, courrierRecu, colisDuJour, colisSansEtiquette, dictablesPour, estColis, jourDeLaSemaine, jourPasse, jusquAuCourrier, premierCourrier, semaineProchaine, HISTOIRE_DU_COURRIER as H, estPetitMot, journeeFinie, lettresEnMain, motsFaitsAujourdhui } from './jeu'
import * as TEXTES from './jeu.textes'
import { DICTEES } from './colis.textes'
import { envoiOf, mailId, mailProblems, mailStatus } from './fiches'
import { LETTRES_DU_JOUR } from './lettres'

const brouillon = import.meta.glob<string>('../../../outils/aventure/lettres-brouillon.json', { query: '?raw', import: 'default', eager: true })
const chemin: Record<string, string[]> = {
  barnabe: [], mila: ['village.place', 'village.rue-de-mirabou'], milo: ['village.place', 'village.rue-de-mirabou'], hector: ['village.place', 'village.rue-de-mirabou'],
  capitaine: ['village.place', 'port.quai', 'port.bout-du-quai'], perle: ['village.place', 'port.quai', 'port.ponton'], margot: ['village.place', 'port.quai'],
}
const routes: Record<string, string[]> = { 'village.poste': [], 'village.place': ['village.place'], 'village.rue-de-mirabou': ['village.place', 'village.rue-de-mirabou'], 'village.boulangerie': ['village.place', 'village.boulangerie'], 'port.quai': ['village.place', 'port.quai'], 'port.bout-du-quai': ['village.place', 'port.quai', 'port.bout-du-quai'], 'port.ponton': ['village.place', 'port.quai', 'port.ponton'] }
const parId = (id: string) => COURRIER_DU_JEU.find((c) => mailId(c) === id)!
const A_PORTER = COURRIER_DU_JEU.flatMap((c) => (c.sorte === 'a-porter' ? [c] : []))
const PETITS_MOTS = COURRIER_DU_JEU.flatMap((c) => (c.sorte === 'petit-mot' ? [c] : []))

describe('le courrier du jour joué dans le village', () => {
  it('les 38 lettres sont, mot pour mot, celles que Jérémie a validées', () => {
    const lettres = (JSON.parse(Object.values(brouillon)[0]) as { lettres: { id: string; texte: string; dictees: string[]; mots: unknown[] }[] }).lettres
    expect(LETTRES_DU_JOUR).toEqual(lettres.map(({ id, texte, dictees, mots }) => ({ id, texte, dictees, mots })))
    expect(verifyMail(LETTRES_DU_JOUR, DEFAULT_DICTEES)).toEqual([])
  })

  it('ce qu’elles demandent existe dans le village, et chaque lettre jouée a sa réponse', () => {
    expect(mailProblems(H, COURRIER_DU_JEU, BUREAU)).toEqual([])
    expect(screenProblems(H)).toEqual([])
    expect(Object.keys(TEXTES.MERCI).sort()).toEqual(A_PORTER.map(mailId).sort())
    for (const c of A_PORTER) expect(TEXTES.MERCI[mailId(c)].qui).toBe(c.pour)
    expect(Object.keys(TEXTES.FAIT).sort()).toEqual(PETITS_MOTS.map(mailId).sort())
    for (const c of PETITS_MOTS) expect(H.moments.find((m) => m.id === `suivre.${mailId(c)}`)!.pas.some((p) => p.t === 'a-ecrire')).toBe(false)
  })

  it('aucune réplique ne lit une lettre à la place de l’enfant', () => {
    const dans = (x: unknown): { texte: string }[] => (x && typeof x === 'object' ? ('texte' in x ? [x as { texte: string }] : Object.values(x).flatMap(dans)) : [])
    const dits = dans(TEXTES)
    expect(dits.length).toBeGreaterThan(20)
    for (const d of dits) expect(mayBeSpoken(H, d.texte), d.texte).toBe(true)
  })

  it('un petit mot qui dit une heure ne se fait qu’à cette heure, et la bonne personne répond aussi le reste du temps', () => {
    const avecHeure = PETITS_MOTS.filter((c) => c.quand)
    expect(avecHeure).toHaveLength(20)
    for (const c of avecHeure) {
      // Le mot lui-même dit l'heure : l'enfant la lit, personne ne la lui dit.
      expect(c.lettre.texte).toMatch({ soir: /\bsoir\b/, matin: /\bmatin\b/, 'apres-midi': /près le repas|quinze heures/ }[c.quand![0]]!)
      if (c.jour) expect(c.lettre.texte.toLowerCase()).toContain(c.jour)
      const p = H.personnages.find((x) => x.id === c.sur)
      if (!p) continue
      expect(p.ou?.[c.quand![0]]).toBe(c.ou)
      expect(TEXTES.TROP_TOT[mailId(c)].qui).toBe(c.sur)
      expect(TEXTES.TROP_TOT[mailId(c)].texte).not.toMatch(/soir|matin|mardi|repas/)
      const la = H.moments.filter((m) => m.pas.some((x) => x.t === 'geste' && x.sur === c.sur && x.defi === `courrier.${mailId(c)}`)).flatMap((m) => m.lieu)
      for (const l of Object.values(p.ou ?? {})) expect(la).toContain(l)
    }
  })

  it('sans étoile, une journée pleine ; avec toutes les étoiles, tout le courrier arrive et se remet', () => {
    expect(courrierPour({}, 1).sort()).toEqual(['d1-1', 'd1-2', 'd1-3', 'd2-1', 'd2-2', 'd2-3', 'd3-1', 'd3-2', 'd3-3', 'm-123-1'])
    for (const faux of [null, 'x', { progress: 3 }, { progress: { d1: null, d2: { bestStars: 'a', words: null } } }]) expect(courrierPour(faux, 1)).toHaveLength(10)
    const progress = Object.fromEntries(DEFAULT_DICTEES.map((d) => [d.id, { bestStars: 3, words: {} }]))
    const ctx: Contexte = { compagnon: 'owl', portes: [], outils: [], arrivages: courrierPour({ progress }, 1), dictables: dictablesPour({ progress }, 1) }
    expect(ctx.arrivages).toHaveLength(COURRIER_DU_JEU.length)
    let e: Etat = open(H, start(H, newGame(H, 'owl', 1), ctx), ctx)
    const jouer = (moment: string) => { const a = listActions(H, e, ctx).find((x) => x.type === 'jouer' && x.moment === moment); expect(a, moment).toBeDefined(); e = play(H, e, ctx, a!) }
    const enTout = COURRIER_DU_JEU.length
    for (let tour = 1; tour <= 25 && mailStatus(COURRIER_DU_JEU, e.journal).faits.length < enTout; tour++) {
      expect(e.lieu).toBe('village.poste')
      expect(journeeFinie(e)).toBe(false)
      jouer('courrier.du-jour')
      const recus = lettresEnMain(e), dates = recus.filter((l) => (parId(l.slice(9)) as { jour?: string }).jour)
      expect(recus.length).toBeLessThanOrEqual(3)
      // La première journée se finit le jour même ; un mot du mardi arrive un lundi.
      if (e.jour === 1) { expect(recus).toHaveLength(2); expect(colisSansEtiquette(e)).toHaveLength(1); expect(dates).toEqual([]) }
      if (dates.length) expect(jourDeLaSemaine(e)).toBe('lundi')
      // Comme l'enfant : les lettres et les mots du matin d'abord, puis il attend le soir.
      const duSoir = (cle: string) => { const c = parId(cle.slice('courrier.'.length)); return c.sorte === 'petit-mot' && !!c.quand?.includes('soir') }
      const jourDit = (cle: string) => (parId(cle.slice(9)) as { jour?: string }).jour
      for (const cle of lettresEnMain(e).sort((a, b) => +!!jourDit(a) - +!!jourDit(b) || +duSoir(a) - +duSoir(b))) {
        const id = cle.slice('courrier.'.length), c = parId(id), mot = c.sorte === 'petit-mot', route = mot ? routes[c.ou] : chemin[(c as { pour: string }).pour]
        expect(estPetitMot(cle)).toBe(mot)
        for (const vers of route) e = play(H, e, ctx, { type: 'aller', vers })
        if (jourDit(cle) && jourDeLaSemaine(e) !== jourDit(cle)) {
          // Le bon endroit, mais la veille : rien ne se passe, même le soir venu.
          if (e.moment !== 'soir') e = play(H, e, ctx, { type: 'attendre', jusqua: 'soir' })
          jouer(`suivre.${id}`)
          expect(e.sacoche).toContain(cle)
          expect(jourPasse(e)).toBe(false)
          e = play(H, e, ctx, { type: 'dormir' })
          expect(jourDeLaSemaine(e)).toBe('mardi')
        }
        if (c.sorte === 'petit-mot' && duSoir(cle) && !c.quand!.includes(e.moment)) {
          // En plein jour (« après le repas », lui, vaut dès l'après-midi de l'horloge), le mot reste : la bonne personne (ici ou là où elle est) renvoie au mot.
          expect(H.moments.filter((m) => [`suivre.${id}`, `chercher.${id}.${(c as { sur: string }).sur}`].includes(m.id)).flatMap((m) => m.pas).every((p) => p.t !== 'a-ecrire')).toBe(true)
          const tot = listActions(H, e, ctx).find((x) => x.type === 'jouer' && x.moment === `suivre.${id}`)
          if (tot) e = play(H, e, ctx, tot)
          expect(e.sacoche).toContain(cle)
          e = play(H, e, ctx, { type: 'attendre', jusqua: 'soir' })
          expect(e.moment).toBe('soir')
        }
        // Quinze heures : l'horloge du ponton fait venir l'après-midi (dans la page, une fois les aiguilles à la bonne heure).
        if (id === 'd7-1') { if (e.moment === 'matin') e = play(H, e, ctx, { type: 'attendre', jusqua: 'apres-midi' }) }
        // La mauvaise personne ne change rien.
        const refus = listActions(H, e, ctx).find((x) => x.type === 'jouer' && x.moment.startsWith(`${mot ? 'chercher' : 'refuser'}.${id}.`))
        // (À la poste pour Barnabé, sur les caisses du quai : il n'y a là rien d'autre à toucher ; ce qui se lit, c'est où et quand.)
        if (mot && !['m-123-1', 'd10-1'].includes(id)) expect(refus, `un leurre au même endroit : ${id}`).toBeDefined()
        if (refus) { e = play(H, e, ctx, refus); expect(e.sacoche).toContain(cle) }
        jouer(`${mot ? 'suivre' : 'porter'}.${id}`)
        if (mot) expect(motsFaitsAujourdhui(e)).toContain(cle)
        expect(e.sacoche).not.toContain(cle)
        for (const vers of [...route.slice(0, -1).reverse(), 'village.poste']) if (route.length) e = play(H, e, ctx, { type: 'aller', vers })
      }
      expect(lettresEnMain(e)).toEqual([])
      // À la poste, le colis du jour : un au plus tant qu'il reste des lettres.
      const colis = colisSansEtiquette(e)
      expect(recus.length + colis.length).toBeLessThanOrEqual(3)
      if (recus.length > 1) expect(colis.length).toBeLessThanOrEqual(1)
      if (colis.length) expect(journeeFinie(e)).toBe(false)
      for (const id of colis) jouer(`etiqueter.${id}`)
      if (colis.length) expect(colisDuJour(e).map((c) => c.id)).toEqual(colis)
      e = jusquAuCourrier(e, ctx)
    }
    expect(mailStatus(COURRIER_DU_JEU, e.journal).faits.sort()).toEqual(COURRIER_DU_JEU.map((c) => envoiOf(c).id).sort())
    expect(listActions(H, e, ctx).some((a) => a.type === 'jouer')).toBe(false)
  })

  it('un colis par dictée à deux étoiles : le mot vient de cette dictée, et il attend le lendemain', () => {
    const une = { progress: { d1: { bestStars: 1 }, d2: { bestStars: 2, words: Object.fromEntries(DEFAULT_DICTEES[1].words.map((w) => [w.id, { mastery: w.text === 'rue' ? 1 : 4 }])) } } }
    const recu = courrierPour(une, 1)
    expect(recu.filter(estColis)).toEqual(['colis-d2'])
    expect(estColis(recu.filter((id) => !['d1-1', 'd1-3', 'm-123-1'].includes(id))[2])).toBe(true)
    // Les lettres déjà reçues ne laissent pas les colis se suivre.
    const toutes = { progress: Object.fromEntries(DEFAULT_DICTEES.map((d) => [d.id, { bestStars: 3 }])) }
    const suite = courrierPour(toutes, 1, courrierPour(toutes, 1).filter((id) => !estColis(id)).slice(0, 20))
    suite.slice(0, 20).forEach((id, i) => { if (estColis(id)) expect(suite.slice(i + 1, i + 3).some(estColis)).toBe(false) })

    const ctx: Contexte = { compagnon: 'owl', portes: [], outils: [], arrivages: ['colis-d2'], dictables: dictablesPour(une, 1) }
    // Chaque mot qu'il peut dicter a sa phrase à enregistrer.
    for (const m of dictablesPour(null, 1, true)) { const w = DEFAULT_DICTEES.flatMap((d) => d.words).find((x) => x.text.trim() === m)!; expect(DICTEES.map((d) => d.texte)).toContain(`Écris : ${w.say ?? w.text}.`) }
    let e = open(H, start(H, newGame(H, 'owl', 1), ctx), ctx)
    // Un jour sans lettre : Barnabé parle du colis, pas des lettres.
    e = begin(H, e, ctx, { type: 'jouer', moment: 'courrier.du-jour', branches: [] })
    const dits: string[] = []
    for (let w = waiting(H, e, ctx); w; w = waiting(H, e, ctx)) { if (w.pas.t === 'dit') dits.push(w.pas.texte); e = step(H, e, ctx) }
    expect(dits).toEqual([TEXTES.DU_JOUR_AVANT[0].texte, TEXTES.COLIS.la.texte])
    e = jusquAuCourrier(e, ctx)
    expect([e.jour, colisSansEtiquette(e), courrierRecu(e)]).toEqual([2, ['colis-d2'], ['colis-d2']])
    e = play(H, e, ctx, { type: 'jouer', moment: 'etiqueter.colis-d2', branches: [] })
    expect(colisDuJour(e)).toEqual([{ id: 'colis-d2', mot: 'rue' }])
  })

  it('un mot du mardi manqué revient à sa veille, et les jours sans courrier passent d’un coup', () => {
    const ctx: Contexte = { compagnon: 'owl', portes: [], outils: [], arrivages: ['d1-1'] }
    let e = premierCourrier(open(H, start(H, newGame(H, 'owl', 1), ctx), ctx), ctx)
    expect([e.jour, jourDeLaSemaine(e)]).toEqual([8, 'lundi'])
    e = play(H, e, ctx, listActions(H, e, ctx).find((x) => x.type === 'jouer' && x.moment === 'courrier.du-jour')!)
    expect(lettresEnMain(e)).toEqual(['courrier.d1-1'])
    e = play(H, play(H, e, ctx, { type: 'dormir' }), ctx, { type: 'dormir' })
    expect([jourDeLaSemaine(e), jourPasse(e)]).toEqual(['mercredi', true])
    e = semaineProchaine(e, ctx)
    expect([e.jour, jourDeLaSemaine(e), jourPasse(e), e.moment]).toEqual([15, 'lundi', false, 'matin'])
    expect(lettresEnMain(e)).toEqual(['courrier.d1-1'])
  })
})
