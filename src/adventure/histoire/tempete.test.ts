import { describe, expect, it } from 'vitest'
import { begin, listActions, play, start, step, waiting } from '../noyau/actions'
import { newGame, viewValue } from '../noyau/etat'
import { randomOf } from '../noyau/hasard'
import { search } from '../noyau/explorer'
import type { Action, Contexte, Etat } from '../noyau/types'
import { AVENTURE as h } from './index'
import { SUITES, TEMPETE } from './tempete'

/**
 * La nuit de tempête (lot TM, 21/12) : l'alerte ramène Plume à la poste ; les portraits sur le plan ; trois veilles ;
 * le matin, chaque poste protégé ou abîmé, figé, avec sa suite. On ne peut pas tout sauver ; rien ne bloque la suite.
 * Les réconciliations personnalisées selon la voie du pont (Q4).
 */
const ctx: Contexte = { compagnon: 'owl', portes: [], outils: [] }
const jusqua = (e: Etat) => { while (waiting(h, e, ctx) && !['geste', 'choix'].includes(waiting(h, e, ctx)!.pas.t)) e = step(h, e, ctx); return e }
const propose = (e: Etat, m: string) => listActions(h, e, ctx).some((a) => a.type === 'jouer' && a.moment === m)
const jouer = (e: Etat, moment: string) => {
  const a = listActions(h, e, ctx).find((x) => x.type === 'jouer' && x.moment === moment)
  if (!a) throw new Error(`pas proposé : ${moment} (${listActions(h, e, ctx).map((x) => (x.type === 'jouer' ? x.moment : x.type)).join(', ')})`)
  return jusqua(begin(h, e, ctx, a))
}
const aller = (e: Etat, ...vers: string[]) => { for (const v of vers) e = jusqua(begin(h, e, ctx, { type: 'aller', vers: v })); return e }
const geste = (e: Etat, issue: string) => jusqua(step(h, e, ctx, issue))
const placer = (e: Etat, aide: string, poste: string) => geste(jouer(e, `placer.${aide}`), poste)
const veille = (e: Etat, poste: string) => geste(jouer(geste(jouer(e, 'partir-en-veille'), poste), `veille.${poste}`), 'fait')
const avec = (e: Etat, faits: Etat['faits'], sait: string[] = []): Etat => ({ ...structuredClone(e), faits: { ...e.faits, ...faits }, sait: [...e.sait, ...sait] })

function auPont(): Etat {
  let e = start(h, newGame(h, 'owl', 7), ctx)
  for (const a of search(h, ctx, { depuis: e, but: (x) => x.faits.prologue === 'fini', jourMax: 2 })!) e = play(h, e, ctx, a)
  if (e.lieu !== 'village.place') e = play(h, e, ctx, { type: 'aller', vers: 'village.place' })
  // Les deux appels, puis la dispute entendue de près (revu 21/12) : les voies s'ouvrent.
  return jouer(aller(e, 'riviere.rive-ouest'), 'la-dispute')
}
/** Le soir à la halte, le baromètre lu : Plume est rentrée à la poste, la nuit commence. */
function laNuit(e: Etat): Etat {
  if (e.lieu !== 'riviere.rive-est') e = aller(e, 'riviere.rive-est')
  while (e.moment !== 'soir') e = jusqua(play(h, e, ctx, { type: 'attendre', jusqua: 'soir' }))
  return geste(jouer(e, 'le-barometre'), 'tempete')
}
// Deux vraies parties : voie A (le pont d'Augustin) et voie « aucune » (par les grottes avec Mamie, la dispute reste ouverte).
const base = auPont()
let parLePont = jouer(base, 'lire-la-notice')
for (let i = 0; i < 5; i++) parLePont = geste(jouer(geste(jouer(parLePont, 'prendre-une-planche'), 'prise'), 'poser-une-planche'), 'bonne')
const NUIT_A = laNuit(parLePont)
const NUIT_GROTTES = laNuit(geste(jouer(aller(geste(jouer(aller(base, 'grottes.entree'), 'entree-des-grottes'), 'trois'), 'grottes.galerie'), 'la-galerie'), 'sortie'))
/** Les quatre voies du pont, la nuit (B et la passe posées à la main sur la partie par les grottes). */
const NUITS: Record<string, Etat> = {
  aucune: NUIT_GROTTES,
  augustin: NUIT_A,
  firmin: avec(NUIT_GROTTES, { 'riviere.voie': 'firmin', barrage: 'ferme', passerelle: true }),
  partagee: avec(NUIT_GROTTES, { 'riviere.voie': 'partagee', barrage: 'avec-passe', 'voisins.reconcilies': true }),
}
const resultats = (e: Etat) => Object.fromEntries(TEMPETE.POSTES.map((p) => [p, viewValue(h, e, ctx, `tempete.resultat.${p}`)]))
const bilans = (e: Etat) => Object.fromEntries(TEMPETE.POSTES.map((p) => [p, e.faits[`tempete.bilan.${p}`]]))

describe('la nuit de tempête : de l’alerte au matin', () => {
  it('l’alerte ramène Plume à la poste ; le quartier général s’ouvre ; on pose les portraits', () => {
    const e = NUIT_A
    expect([e.lieu, e.moment, e.faits['tempete.commencee']]).toEqual(['village.poste', 'soir', true])
    expect(e.joues['le-quartier-general']).toBe(1)
    expect(propose(e, 'placer.capitaine')).toBe(true)
    expect(propose(e, 'partir-en-veille')).toBe(true)
    const f = placer(e, 'capitaine', 'port')
    expect(f.faits['tempete.place.capitaine']).toBe('port')
    expect(placer(f, 'capitaine', 'reprendre').faits['tempete.place.capitaine']).toBe('aucun')
  })

  it('trois veilles : Plume va à un lieu proche, fait sa tâche, revient ; puis la nuit finit, le matin fige tout', () => {
    let e = NUIT_A
    e = placer(placer(e, 'capitaine', 'port'), 'rosalie', 'boulangerie')
    e = veille(e, 'port')
    expect([e.lieu, e.faits['tempete.veilles'], e.faits['tempete.plume-a-aide.port']]).toEqual(['village.poste', 1, true])
    // Entre deux veilles, on peut encore déplacer les portraits.
    e = placer(e, 'hector', 'remise')
    e = veille(veille(e, 'boulangerie'), 'riviere')
    // Après la troisième veille, la nuit finit toute seule : on dort, le matin fige les bilans.
    expect([e.jour, e.moment, e.faits['tempete.passee']]).toEqual([NUIT_A.jour + 1, 'matin', true])
    expect(bilans(e)).toMatchObject({ port: 'protege', boulangerie: 'abime', remise: 'abime', alpage: 'abime' })
    expect(Object.values(bilans(e)).every((v) => v !== 'aucun')).toBe(true)
    expect(propose(e, 'partir-en-veille') || propose(e, 'placer.hector')).toBe(false)
    // Au port, la scène « parce que » du bateau resté au ponton.
    const port = aller(e, 'village.place', 'port.quai', 'port.ponton')
    expect(port.joues['matin.port.protege']).toBe(1)
    expect(port.joues['matin.remise.abime']).toBe(1)
  })

  it('si l’on dort avant la fin des veilles, le matin fige quand même la nuit telle qu’elle est', () => {
    const e = play(h, placer(NUIT_A, 'ecureuils', 'alpage'), ctx, { type: 'dormir' })
    expect(e.faits['tempete.passee']).toBe(true)
    expect(bilans(e).alpage).toBe('abime')
  })
})

describe('la règle : on ne peut pas tout sauver, chaque issue a sa suite', () => {
  it('il faut plus de monde que l’équipe et les trois veilles de Plume', () => {
    const besoin = Object.values(TEMPETE.MAINS).reduce((a, b) => a + b, 0)
    expect(besoin).toBeGreaterThan(Object.keys(TEMPETE.AIDES).length + 3)
  })

  it('aucune répartition ne protège tout ; une bonne en protège cinq', () => {
    const hasard = randomOf(42)
    const choix = ['aucun', ...TEMPETE.POSTES]
    for (const nuit of Object.values(NUITS)) for (let n = 0; n < 300; n++) {
      const faits: Etat['faits'] = {}
      for (const a of Object.keys(TEMPETE.AIDES)) faits[`tempete.place.${a}`] = choix[Math.floor(hasard() * choix.length)]
      for (const p of Object.keys(TEMPETE.POSTES_DE_PLUME)) faits[`tempete.plume-a-aide.${p}`] = hasard() < 0.7
      expect(Object.values(resultats(avec(nuit, faits))).every((v) => v === 'protege')).toBe(false)
    }
    // Tout le monde envoyé, Plume au port, à la boulangerie et à la rivière : il manque une paire de pattes à l'alpage.
    const bonne = avec(NUIT_A, {
      'tempete.place.capitaine': 'port',
      'tempete.place.rosalie': 'boulangerie', 'tempete.place.augustin': 'boulangerie',
      'tempete.place.firmin': 'riviere', 'tempete.place.castors': 'riviere',
      'tempete.place.hector': 'remise', 'tempete.place.ondine': 'remise',
      'tempete.place.lola': 'observatoire', 'tempete.place.perle': 'observatoire',
      'tempete.place.ecureuils': 'alpage',
      'tempete.plume-a-aide.port': true, 'tempete.plume-a-aide.boulangerie': true, 'tempete.plume-a-aide.riviere': true,
    })
    expect(resultats(bonne)).toEqual({ port: 'protege', remise: 'protege', boulangerie: 'protege', riviere: 'protege', alpage: 'abime', observatoire: 'protege' })
  })

  it('deux fâchés au même poste : sans Plume, ça casse ; avec elle, ils travaillent ensemble', () => {
    const riviere = { 'tempete.place.augustin': 'riviere', 'tempete.place.firmin': 'riviere', 'tempete.place.castors': 'riviere' }
    expect(resultats(avec(NUIT_GROTTES, riviere)).riviere).toBe('abime')
    expect(resultats(avec(NUIT_GROTTES, { ...riviere, 'tempete.plume-a-aide.riviere': true })).riviere).toBe('protege')
    // Après la passe, ils ne sont plus fâchés.
    expect(resultats(avec(NUITS.partagee, riviere)).riviere).toBe('protege')
    // Ondine et Perle, pas encore réconciliées.
    expect(resultats(avec(NUIT_A, { 'tempete.place.ondine': 'port', 'tempete.place.perle': 'port' })).port).toBe('abime')
  })

  it('chaque poste a deux suites différentes, apprises au matin', () => {
    for (const [p, [protege, abime]] of Object.entries(SUITES)) expect(protege, p).not.toBe(abime)
    const matin = play(h, NUIT_A, ctx, { type: 'dormir' })
    // Personne nulle part : tout est abîmé, chaque suite « abîmé » est apprise, aucune suite « protégé ».
    for (const [p, [protege, abime]] of Object.entries(SUITES)) {
      expect(matin.sait, p).toContain(abime)
      expect(matin.sait, p).not.toContain(protege)
    }
  })

  it('qui vient : Augustin, fâché avec Plume en voie B, vient si Lola le lui demande ; Firmin, en voie A, si Brindille le demande', () => {
    expect(propose(NUITS.firmin, 'placer.augustin')).toBe(false)
    expect(propose(placer(NUITS.firmin, 'lola', 'riviere'), 'placer.augustin')).toBe(true)
    expect(propose(NUIT_A, 'placer.firmin')).toBe(false)
    expect(propose(placer(NUIT_A, 'castors', 'riviere'), 'placer.firmin')).toBe(true)
    expect(propose(NUIT_GROTTES, 'placer.firmin') && propose(NUIT_GROTTES, 'placer.augustin')).toBe(true)
  })
})

describe('aucune nuit ne bloque la suite', () => {
  /** Joue la nuit au hasard, comme un enfant : portraits, veilles, parfois dormir avant la fin. */
  function auHasard(depart: Etat, graine: number): Etat {
    const hasard = randomOf(graine)
    let e = depart
    for (let garde = 0; garde < 400 && !e.faits['tempete.passee']; garde++) {
      const w = waiting(h, e, ctx)
      if (w) {
        const r = w.pas.t === 'geste' || w.pas.t === 'choix' ? w.reponses[Math.floor(hasard() * w.reponses.length)] : undefined
        e = step(h, e, ctx, r)
        continue
      }
      const nuit = listActions(h, e, ctx).filter((a) => a.type === 'jouer' && /^(placer|partir-en-veille|veille)/.test(a.moment))
      const a: Action = hasard() < 0.02 || !nuit.length ? { type: 'dormir' } : nuit[Math.floor(hasard() * nuit.length)]
      e = begin(h, e, ctx, a.type === 'jouer' ? { ...a, branches: [] } : a)
    }
    while (waiting(h, e, ctx)) e = step(h, e, ctx)
    return e
  }
  for (const [voie, nuit] of Object.entries(NUITS)) {
    it(`voie « ${voie} » : 60 nuits au hasard finissent toutes au matin, chaque poste figé, et l’on peut repartir`, () => {
      const vus = new Set<string>()
      for (let g = 1; g <= 60; g++) {
        const e = auHasard(nuit, g)
        expect(e.faits['tempete.passee']).toBe(true)
        expect(waiting(h, e, ctx)).toBeNull()
        for (const [p, v] of Object.entries(bilans(e))) { expect(v, p).not.toBe('aucun'); vus.add(`${p}.${v}`) }
        expect(listActions(h, e, ctx).some((a) => a.type === 'aller')).toBe(true)
      }
      // Les nuits ne se ressemblent pas : des postes protégés, d'autres abîmés.
      expect(vus.size).toBeGreaterThan(6)
    })
  }
})

describe('les réconciliations, selon les choix d’avant (Q4)', () => {
  const ensemble = { 'tempete.place.augustin': 'riviere', 'tempete.place.firmin': 'riviere', 'tempete.place.castors': 'riviere', 'tempete.plume-a-aide.riviere': true }
  const auMatin = (e: Etat) => play(h, e, ctx, { type: 'dormir' })

  it('dispute ouverte, sans le vieux plan : un exercice en plus (deux mots, trois dessins), puis les poutres partagées sans chenal', () => {
    let e = auMatin(avec(NUIT_GROTTES, ensemble))
    expect(e.faits['tempete.voisins-ensemble']).toBe(true)
    e = aller(e, 'village.place', 'riviere.rive-ouest')
    expect(e.joues['voisins-apres-la-tempete']).toBe(1)
    e = jouer(e, 'les-deux-mots')
    e = geste(e, 'grand-barrage')
    expect(e.faits['riviere.voie']).toBe('aucune')
    e = geste(e, 'barrage-bas-avec-passe')
    expect([e.faits['riviere.voie'], e.faits['voisins.reconcilies'], e.faits['riviere.sans-chenal'], e.faits['pont.etat']]).toEqual(['partagee', true, true, 'repare'])
  })

  it('dispute ouverte, avec le vieux plan : Plume leur montre la passe (le moment du pont)', () => {
    let e = aller(auMatin(avec(NUIT_GROTTES, ensemble, ['passe-a-eau'])), 'village.place', 'riviere.rive-ouest')
    expect(e.joues['voisins-apres-la-tempete']).toBe(1)
    expect(propose(e, 'les-deux-mots')).toBe(false)
    e = geste(jouer(e, 'proposer-la-passe'), 'une-passe')
    expect([e.faits['riviere.voie'], e.faits['riviere.sans-chenal']]).toEqual(['partagee', false])
  })

  it('pas ensemble cette nuit : la dispute reste ouverte, rien ne change', () => {
    const e = aller(auMatin(NUIT_GROTTES), 'village.place', 'riviere.rive-ouest')
    expect([e.joues['voisins-apres-la-tempete'], e.faits['riviere.voie']]).toEqual([undefined, 'aucune'])
  })

  it('voie A : la hutte inondée, Brindille convainc Augustin (germe de la hutte perchée)', () => {
    const e = aller(auMatin(NUIT_A), 'village.place', 'riviere.rive-ouest', 'riviere.hutte')
    expect(e.sait).toContain('germe.hutte-perchee')
    // La hutte protégée : pas de germe cette nuit-là.
    const f = aller(auMatin(avec(NUIT_A, { 'tempete.place.firmin': 'riviere', 'tempete.place.castors': 'riviere', 'tempete.place.ondine': 'riviere' })), 'village.place', 'riviere.rive-ouest', 'riviere.hutte')
    expect(f.sait).not.toContain('germe.hutte-perchee')
  })

  it('voie B : Lola et Augustin venus au barrage de Firmin (germe du moulin à vent) ; la passe : ils chantent', () => {
    const b = aller(auMatin(avec(NUITS.firmin, { 'tempete.place.lola': 'riviere', 'tempete.place.augustin': 'riviere' })), 'village.place', 'riviere.rive-ouest', 'riviere.hutte')
    expect(b.sait).toContain('germe.moulin-a-vent')
    const p = aller(auMatin(avec(NUITS.partagee, { 'tempete.place.augustin': 'riviere', 'tempete.place.firmin': 'riviere' })), 'village.place', 'riviere.rive-ouest', 'riviere.hutte')
    expect(p.joues['ils-chantent']).toBe(1)
  })
})
