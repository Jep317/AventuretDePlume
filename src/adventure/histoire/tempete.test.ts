import { describe, expect, it } from 'vitest'
import { begin, listActions, play, start, step, waiting } from '../noyau/actions'
import { newGame, viewValue } from '../noyau/etat'
import { randomOf } from '../noyau/hasard'
import { search } from '../noyau/explorer'
import type { Action, Contexte, Etat } from '../noyau/types'
import { CHANTIER_A_TROIS } from './chantier'
import { AVENTURE as h } from './index'
import { lieuDeLaNouvelle, SUITES, TEMPETE } from './tempete'

/**
 * La nuit de tempête (lot TM, 21/12) : l'alerte ramène Plume à la poste ; les portraits sur le plan ; trois veilles ;
 * le matin, chaque poste protégé ou abîmé, figé, avec sa suite. Nuit simplifiée (lot CR3, 22/12) : cinq aides, trois lieux
 * qu'on peut tous sauver ; là-haut, Margot ne prévient que Gisèle ou le professeur. Rien ne bloque la suite.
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
const construire = (e: Etat): Etat => {
  for (const p of CHANTIER_A_TROIS) {
    if (e.lieu !== p.lieu) e = aller(e, p.lieu)
    e = jouer(e, p.plan)
    for (const { bon } of p.etapes) e = jusqua(step(h, jouer(e, `chantier.${bon}`), ctx, bon))
  }
  return e
}
const placer = (e: Etat, aide: string, poste: string) => geste(jouer(e, `placer.${aide}`), poste)
/** La boulangerie : le volet touché (Hector l'attrape, ou c'est trop haut), puis le crochet si quelqu'un tient le volet. */
const auVolet = (e: Etat) => (e.faits['tempete.place.hector'] === 'boulangerie' ? geste(geste(e, 'attrape'), 'fait') : geste(e, 'trop-haut'))
const veille = (e: Etat, poste: string) => { const la = jouer(geste(jouer(e, 'partir-en-veille'), poste), `veille.${poste}`); return poste === 'boulangerie' ? auVolet(la) : geste(la, 'fait') }
const avec = (e: Etat, faits: Etat['faits'], sait: string[] = []): Etat => ({ ...structuredClone(e), faits: { ...e.faits, ...faits }, sait: [...e.sait, ...sait] })

function auPont(): Etat {
  let e = start(h, newGame(h, 'owl', 7), ctx)
  for (const a of search(h, ctx, { depuis: e, but: (x) => x.faits.prologue === 'fini', jourMax: 2 })!) e = play(h, e, ctx, a)
  if (e.lieu !== 'village.place') e = play(h, e, ctx, { type: 'aller', vers: 'village.place' })
  // Les deux appels, puis la dispute entendue de près (revu 21/12) : les voies s'ouvrent.
  return jouer(aller(e, 'riviere.rive-ouest'), 'la-dispute')
}
/** Le soir à la halte, le baromètre lu : Plume est rentrée à la poste, la nuit commence. */
function laNuit(e: Etat, mot = 'ondine'): Etat {
  if (e.lieu !== 'riviere.rive-est') e = aller(e, 'riviere.rive-est')
  while (e.moment !== 'soir') e = jusqua(play(h, e, ctx, { type: 'attendre', jusqua: 'soir' }))
  return geste(geste(geste(jouer(e, 'le-barometre'), 'tempete'), 'envoyee'), mot)
}
// Deux vraies parties : voie A (le pont d'Augustin) et voie « aucune » (par les grottes avec Mamie, la dispute reste ouverte).
const base = auPont()
let parLePont = jouer(base, 'lire-la-notice')
for (let i = 0; i < 5; i++) parLePont = geste(jouer(geste(jouer(parLePont, 'prendre-une-planche'), 'prise'), 'poser-une-planche'), 'bonne')
const NUIT_A = laNuit(parLePont)
const PAR_LES_GROTTES = geste(jouer(aller(geste(jouer(aller(base, 'grottes.entree'), 'entree-des-grottes'), 'trois'), 'grottes.galerie'), 'la-galerie'), 'sortie')
const NUIT_GROTTES = laNuit(PAR_LES_GROTTES)
/** Les quatre voies du pont, la nuit (B et la passe posées à la main sur la partie par les grottes). */
const NUITS: Record<string, Etat> = {
  aucune: NUIT_GROTTES,
  augustin: NUIT_A,
  firmin: avec(NUIT_GROTTES, { 'riviere.voie': 'firmin', barrage: 'ferme', passerelle: true }),
  partagee: avec(NUIT_GROTTES, { 'riviere.voie': 'partagee', barrage: 'avec-passe', 'voisins.reconcilies': true }),
}
const resultats = (e: Etat) => Object.fromEntries(TEMPETE.POSTES.map((p) => [p, viewValue(h, e, ctx, `tempete.resultat.${p}`)]))
const bilans = (e: Etat) => Object.fromEntries(TEMPETE.POSTES.map((p) => [p, e.faits[`tempete.bilan.${p}`]]))

/** Chacun là où son mot l'envoie. */
const BIEN_PLACES = Object.fromEntries(Object.entries(TEMPETE.AIDES).map(([a, x]) => [`tempete.place.${a}`, x.lieu]))
const PLUME_PARTOUT = Object.fromEntries(TEMPETE.LIEUX.map((p) => [`tempete.plume-a-aide.${p}`, true]))
const nouvelle = (e: Etat) => viewValue(h, e, ctx, 'tempete.nouvelle')

describe('la nuit de tempête : de l’alerte au matin', () => {
  it('l’alerte ramène Plume à la poste ; Bérénice vient s’abriter ; on pose les cinq portraits', () => {
    const e = NUIT_A
    expect([e.lieu, e.moment, e.faits['tempete.commencee']]).toEqual(['village.poste', 'soir', true])
    expect(e.joues['le-quartier-general']).toBe(1)
    expect(Object.keys(TEMPETE.AIDES)).toEqual(['capitaine', 'hector', 'berenice', 'augustin', 'firmin'])
    for (const a of Object.keys(TEMPETE.AIDES)) expect(propose(e, `placer.${a}`), a).toBe(true)
    expect(propose(e, 'partir-en-veille')).toBe(true)
    const f = placer(e, 'capitaine', 'port')
    expect(f.faits['tempete.place.capitaine']).toBe('port')
    expect(placer(f, 'capitaine', 'reprendre').faits['tempete.place.capitaine']).toBe('aucun')
    // Le plan n'a que les trois lieux où Plume va : on ne pose personne à l'alpage ni à l'observatoire.
    expect(waiting(h, jouer(e, 'placer.hector'), ctx)!.reponses).toEqual(['port', 'boulangerie', 'riviere'])
  })

  it('Bérénice se présente si on ne l’a jamais vue ; les fâchés du pont viennent quand même, et le disent', () => {
    const qg = (depart: Etat) => {
      // Rejoue l'arrivée à la poste pas à pas, et garde ce qui est dit.
      let e = depart
      const vus: string[] = []
      while (waiting(h, e, ctx) && !['geste', 'choix'].includes(waiting(h, e, ctx)!.pas.t)) { const p = waiting(h, e, ctx)!.pas; if (p.t === 'dit') vus.push(p.cle ?? p.texte); e = step(h, e, ctx) }
      return vus
    }
    const soir = (e: Etat) => { let x = e.lieu !== 'riviere.rive-est' ? aller(e, 'riviere.rive-est') : e; while (x.moment !== 'soir') x = jusqua(play(h, x, ctx, { type: 'attendre', jusqua: 'soir' })); return x }
    const barometre = (e: Etat) => step(h, geste(geste(jouer(soir(e), 'le-barometre'), 'tempete'), 'envoyee'), ctx, 'ondine')
    // Voie A, par le pont : Bérénice jamais vue (N19), Firmin boude (N23).
    const a = qg(barometre(parLePont))
    expect(a).toEqual(expect.arrayContaining(['N1', 'N18', 'N19', 'N21', 'N22', 'N23', 'N1b', 'N1c', 'N1d', 'N2']))
    expect(a).not.toContain('N20')
    expect(a).not.toContain('N24')
    // Par les grottes : Mamie est déjà venue (N20), personne n'est fâché avec Plume.
    const g = qg(barometre(PAR_LES_GROTTES))
    expect(g).toContain('N20')
    expect(g.some((c) => ['N19', 'N23', 'N24'].includes(c))).toBe(false)
  })

  it('trois veilles : Plume va à un lieu proche, fait sa tâche, revient ; puis la nuit finit, le matin fige tout', () => {
    let e = NUIT_A
    e = placer(placer(e, 'capitaine', 'port'), 'hector', 'boulangerie')
    e = geste(jouer(geste(jouer(e, 'partir-en-veille'), 'port'), 'veille.port'), 'fait')
    // De retour à la poste après la première veille : Margot demande qui prévenir là-haut (deux boutons).
    expect([e.lieu, e.faits['tempete.veilles'], e.faits['tempete.plume-a-aide.port']]).toEqual(['village.poste', 1, true])
    expect(propose(NUIT_A, 'prevenir-la-haut')).toBe(false)
    e = jouer(e, 'prevenir-la-haut')
    expect(waiting(h, e, ctx)?.reponses).toEqual(['alpage', 'observatoire'])
    e = geste(e, 'alpage')
    expect(propose(e, 'prevenir-la-haut')).toBe(false)
    expect(e.faits['tempete.prevenu']).toBe('alpage')
    // Entre deux veilles, on peut encore déplacer les portraits.
    e = placer(e, 'hector', 'riviere')
    e = veille(veille(e, 'boulangerie'), 'riviere')
    // Après la troisième veille, la nuit finit toute seule : on dort, le matin fige les bilans.
    expect([e.jour, e.moment, e.faits['tempete.passee']]).toEqual([NUIT_A.jour + 1, 'matin', true])
    expect(bilans(e)).toEqual({ port: 'protege', remise: 'protege', boulangerie: 'abime', riviere: 'abime', alpage: 'protege', observatoire: 'abime' })
    expect(propose(e, 'partir-en-veille') || propose(e, 'placer.hector')).toBe(false)
    // Au port, la scène « parce que » du bateau resté au ponton ; la remise suit le port.
    const port = aller(e, 'village.place', 'port.quai', 'port.ponton')
    expect(port.joues['matin.port.protege']).toBe(1)
    expect(port.joues['matin.remise.protege']).toBe(1)
  })

  it('au matin, les loutres reparlent de la traversée selon celle qui a conduit ; rien sans le bateau', () => {
    const matin = (faits: Etat['faits']) => {
      let e: Etat = { ...NUIT_A, faits: { ...NUIT_A.faits, ...faits } }
      for (const p of ['port', 'boulangerie', 'riviere']) e = veille(e, p)
      const { joues } = aller(e, 'village.place', 'port.quai', 'port.ponton')
      return Object.keys(joues).filter((m) => m.startsWith('matin.loutres'))
    }
    expect(matin({ 'perle.a-vu-ondine-naviguer': true })).toEqual(['matin.loutres.ondine'])
    expect(matin({ 'perle.a-conduit-plume': true })).toEqual(['matin.loutres.perle'])
    expect(matin({})).toEqual([])
  })

  it('le mot de l’hirondelle arrivé tout droit chez Margot : elle a prévenu l’alpage ET l’observatoire, et le dit au matin', () => {
    let e = laNuit(parLePont, 'margot')
    e = veille(e, 'port')
    expect(propose(e, 'prevenir-la-haut')).toBe(false)
    e = jouer(e, 'tous-prevenus-la-haut')
    expect(propose(e, 'tous-prevenus-la-haut')).toBe(false)
    e = veille(veille(e, 'boulangerie'), 'riviere')
    expect(bilans(e)).toMatchObject({ alpage: 'protege', observatoire: 'protege' })
    expect(e.joues['matin.mot-bien-envoye']).toBe(1)
    // Passé par quelqu'un d'autre : Margot demande qui prévenir, comme avant ; rien de tel au matin.
    for (const mot of ['ondine', 'rosalie']) {
      const f = veille(laNuit(parLePont, mot), 'port')
      expect([propose(f, 'prevenir-la-haut'), propose(f, 'tous-prevenus-la-haut')]).toEqual([true, false])
    }
  })

  it('si l’on dort avant la fin des veilles, le matin fige quand même la nuit telle qu’elle est', () => {
    const e = play(h, placer(NUIT_A, 'capitaine', 'port'), ctx, { type: 'dormir' })
    expect(e.faits['tempete.passee']).toBe(true)
    expect(Object.values(bilans(e)).every((v) => v === 'abime')).toBe(true)
  })

  it('le matin : la gazette de Margot sur la place (une image à toucher), puis Hector et l’horloge', () => {
    let e = aller(play(h, NUIT_A, ctx, { type: 'dormir' }), 'village.place')
    e = jouer(e, 'gazette-2')
    expect(waiting(h, e, ctx)!.reponses).toEqual(['horloge', 'moulin', 'bateau'])
    e = geste(e, 'moulin')
    expect(e.joues['gazette-2']).toBeUndefined()
    e = geste(e, 'horloge')
    expect(e.joues['gazette-2']).toBe(1)
  })
})

describe('la règle : trois lieux qu’on peut tous sauver, et là-haut un seul', () => {
  it('il faut tout le monde : cinq aides et les trois veilles de Plume, pas une paire d’ailes de trop', () => {
    const besoin = Object.values(TEMPETE.MAINS).reduce((a, b) => a + b, 0)
    expect(besoin).toBe(Object.keys(TEMPETE.AIDES).length + 3)
  })

  it('chacun là où son mot l’envoie, et Plume partout : les trois lieux sont sauvés (la remise suit le port)', () => {
    for (const nuit of Object.values(NUITS)) {
      const e = avec(nuit, { ...BIEN_PLACES, ...PLUME_PARTOUT })
      expect(resultats(e)).toMatchObject({ port: 'protege', remise: 'protege', boulangerie: 'protege', riviere: 'protege' })
    }
    // Sans Plume quelque part, ce lieu-là ne tient pas.
    expect(resultats(avec(NUIT_A, { ...BIEN_PLACES, ...PLUME_PARTOUT, 'tempete.plume-a-aide.boulangerie': false })).boulangerie).toBe('abime')
  })

  it('il faut lire : sans quelqu’un qui sait faire, un lieu ne tient pas, même avec du monde', () => {
    // Le Capitaine à la boulangerie, Hector au port : personne ne sait faire les nœuds au port, personne n'atteint le volet.
    const e = avec(NUIT_A, { ...BIEN_PLACES, ...PLUME_PARTOUT, 'tempete.place.capitaine': 'boulangerie', 'tempete.place.hector': 'port' })
    expect(resultats(e)).toMatchObject({ port: 'abime', remise: 'abime', boulangerie: 'abime', riviere: 'protege' })
    // Sans Bérénice, mais avec Hector et du monde, le volet tient.
    const sansElle = avec(NUIT_A, { ...BIEN_PLACES, ...PLUME_PARTOUT, 'tempete.place.berenice': 'aucun', 'tempete.place.capitaine': 'boulangerie' })
    expect(resultats(sansElle).boulangerie).toBe('protege')
    // Tout le monde au même endroit : un seul lieu tient.
    const tous = avec(NUIT_A, { ...Object.fromEntries(Object.keys(TEMPETE.AIDES).map((a) => [`tempete.place.${a}`, 'riviere'])), ...PLUME_PARTOUT })
    expect(resultats(tous)).toMatchObject({ port: 'abime', boulangerie: 'abime', riviere: 'protege' })
  })

  it('là-haut, sans mot arrivé tout droit, Margot ne prévient que l’un des deux : jamais l’alpage ET l’observatoire', () => {
    const hasard = randomOf(42)
    const choix = ['aucun', ...TEMPETE.LIEUX]
    for (const nuit of Object.values(NUITS)) for (let n = 0; n < 200; n++) {
      const faits: Etat['faits'] = { 'tempete.prevenu': ['aucun', 'alpage', 'observatoire'][Math.floor(hasard() * 3)] }
      for (const a of Object.keys(TEMPETE.AIDES)) faits[`tempete.place.${a}`] = choix[Math.floor(hasard() * choix.length)]
      for (const p of TEMPETE.LIEUX) faits[`tempete.plume-a-aide.${p}`] = hasard() < 0.7
      expect(Object.values(resultats(avec(nuit, faits))).every((v) => v === 'protege')).toBe(false)
    }
    expect(resultats(avec(NUIT_A, { 'tempete.prevenu': 'observatoire' }))).toMatchObject({ alpage: 'abime', observatoire: 'protege' })
  })

  it('deux fâchés au même poste : sans Plume, ça casse ; avec elle, ils travaillent ensemble', () => {
    const riviere = { 'tempete.place.augustin': 'riviere', 'tempete.place.firmin': 'riviere' }
    expect(resultats(avec(NUIT_GROTTES, riviere)).riviere).toBe('abime')
    expect(resultats(avec(NUIT_GROTTES, { ...riviere, 'tempete.plume-a-aide.riviere': true })).riviere).toBe('protege')
    // Après la passe, ils ne sont plus fâchés ; mais il faut toujours être trois.
    expect(resultats(avec(NUITS.partagee, { ...riviere, 'tempete.place.hector': 'riviere' })).riviere).toBe('protege')
  })

  it('les messages de Margot : là où il manque Plume, ou l’équipe d’abord ; jamais deux fois le même lieu', () => {
    const allee = (...ps: string[]) => Object.fromEntries(ps.map((p) => [`tempete.plume-a-aide.${p}`, true]))
    const suite = (faits: Etat['faits']) => [0, 1, 2].reduce<string[]>((l) => [...l, String(nouvelle(avec(NUIT_A, { ...faits, ...allee(...l) })))], [])
    // Bien placés (les deux voisins fâchés ensemble à la rivière) ou personne : les trois lieux, chacun une fois.
    expect(suite(BIEN_PLACES)).toEqual(['riviere', 'port', 'boulangerie'])
    expect(suite({})).toEqual(['riviere', 'port', 'boulangerie'])
    expect(nouvelle(avec(NUIT_A, { ...BIEN_PLACES, ...allee('riviere', 'port', 'boulangerie') }))).toBe('tout-tient')
    // Une équipe qui ne convient pas : ce lieu passe d'abord, il reste une veille pour en changer.
    expect(suite({ ...BIEN_PLACES, 'tempete.place.berenice': 'port' })[0]).toBe('boulangerie')
    expect(suite({ ...BIEN_PLACES, 'tempete.place.capitaine': 'boulangerie', 'tempete.place.hector': 'port' })[0]).toBe('port')
    // Un seul message est montré à la fois, celui de la vue ; il dit où aller.
    const w = jouer(avec(NUIT_A, BIEN_PLACES), 'partir-en-veille')
    expect(Object.keys(w.textes).filter((t) => t.startsWith('nouvelle.'))).toEqual(['nouvelle.riviere'])
    expect(['riviere', 'port', 'boulangerie', 'tout-tient'].map(lieuDeLaNouvelle)).toEqual(['riviere', 'port', 'boulangerie', null])
  })

  it('changer l’équipe : proposé seulement là où Plume est allée sans que cela suffise ; un mauvais départ se rattrape', () => {
    let e = NUIT_A
    for (const [a, p] of [['capitaine', 'boulangerie'], ['hector', 'port'], ['berenice', 'boulangerie'], ['augustin', 'riviere'], ['firmin', 'riviere']]) e = placer(e, a, p)
    expect(propose(e, 'changer-l-equipe')).toBe(false)
    e = veille(e, 'port')
    expect(viewValue(h, e, ctx, 'tempete.manque')).toBe('port')
    e = geste(jouer(e, 'changer-l-equipe'), 'changer')
    e = placer(placer(e, 'capitaine', 'port'), 'hector', 'boulangerie')
    expect(propose(e, 'changer-l-equipe')).toBe(false)
    e = veille(veille(e, 'riviere'), 'boulangerie')
    expect(bilans(e)).toMatchObject({ port: 'protege', boulangerie: 'protege', riviere: 'protege' })
    // Bien placés dès le départ : jamais proposé.
    let b = avec(NUIT_A, BIEN_PLACES)
    for (const p of ['riviere', 'port']) { b = veille(b, p); expect(propose(b, 'changer-l-equipe'), p).toBe(false) }
  })

  it('sur place : chacun à sa place dit sa réplique ; ailleurs, une seule réplique pour tous ; seule, Plume le dit', () => {
    const surPlace = (faits: Etat['faits'], poste: string) => {
      let e = begin(h, geste(jouer(avec(NUITS.partagee, faits), 'partir-en-veille'), poste), ctx, { type: 'jouer', moment: `veille.${poste}`, branches: [] })
      const dits: string[] = []
      while (waiting(h, e, ctx)!.pas.t !== 'geste') { const p = waiting(h, e, ctx)!.pas; if (p.t === 'dit') dits.push(`${p.qui} : ${p.texte}`); e = step(h, e, ctx) }
      return dits
    }
    expect(surPlace(BIEN_PLACES, 'boulangerie')).toEqual(['mamie-berenice : Écoute… Ça grince, là-haut !', 'hector : Moi, j’attrape tout ! Touche le volet qui claque.'])
    const melange = surPlace({ ...BIEN_PLACES, 'tempete.place.capitaine': 'riviere', 'tempete.place.hector': 'riviere' }, 'riviere')
    expect(melange).toEqual(['augustin : Un, deux, trois… Tirez !', 'firmin : Cette branche ? En une minute, c’est réglé !', 'capitaine : Je ne sais pas trop faire ça… Mais je reste avec toi.',
      'plume : Il fait trop noir ! On ne voit plus la branche.', 'plume : Touche ma lanterne : je la lève bien haut !'])
    expect(surPlace({}, 'port')).toEqual(['plume : Il n’y a personne… Alors je fais de mon mieux !', 'plume : Ondine a écrit comment faire le nœud. Lis bien, dans l’ordre !'])
  })

  it('le nœud d’Ondine se lit : trop ou pas assez de tours, une réplique renvoie au mot sans dire combien, et l’on reste au port', () => {
    let e = jouer(geste(jouer(NUIT_A, 'partir-en-veille'), 'port'), 'veille.port')
    const pas = waiting(h, e, ctx)!.pas
    if (pas.t !== 'geste') throw new Error('un geste était attendu')
    for (const id of ['trop', 'trop-peu', 'trop']) {
      const texte = pas.issues.find((o) => o.id === id)!.dit!.texte
      expect(texte).toMatch(/mot d’Ondine.*depuis le début/)
      expect(texte).not.toMatch(/deux|\b2\b|trop|assez/)
      e = geste(e, id)
      expect([e.lieu, waiting(h, e, ctx)?.pas.t, e.faits['tempete.veilles']]).toEqual(['port.ponton', 'geste', 0])
    }
    expect(geste(e, 'fait').lieu).toBe('village.poste')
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

  it('les textes à lire ne sont jamais dits : appels, mots des aides, nouvelles, nœud, gazette', () => {
    const ids = h.defis.map((d) => d.id)
    for (const id of ['appel.port', 'appel.boulangerie', 'appel.riviere', 'mot.capitaine', 'mot.berenice', 'noeud-d-ondine', 'nouvelle.riviere', 'nouvelle.tout-tient', 'gazette-2']) expect(ids, id).toContain(id)
    // Les appels sont montrés dès le quartier général ; le mot d'un aide, quand on prend son portrait.
    expect(Object.keys(NUIT_A.textes)).toEqual(expect.arrayContaining(['appel.port', 'appel.boulangerie', 'appel.riviere']))
    expect(jouer(NUIT_A, 'placer.firmin').textes['mot.firmin']).toBeDefined()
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
  const ensemble = { 'tempete.place.augustin': 'riviere', 'tempete.place.firmin': 'riviere', 'tempete.plume-a-aide.riviere': true }
  const auMatin = (e: Etat) => play(h, e, ctx, { type: 'dormir' })

  it('dispute ouverte, sans le vieux plan : un exercice en plus (deux mots, trois dessins), puis les poutres partagées sans chenal', () => {
    let e = auMatin(avec(NUIT_GROTTES, ensemble))
    expect(e.faits['tempete.voisins-ensemble']).toBe(true)
    e = aller(e, 'village.place', 'riviere.rive-ouest')
    expect(e.joues['voisins-apres-la-tempete']).toBe(1)
    e = jouer(e, 'les-deux-mots')
    e = geste(e, 'grand-barrage')
    expect(e.faits['riviere.voie']).toBe('aucune')
    e = construire(geste(e, 'barrage-bas-avec-passe'))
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
    const f = aller(auMatin(avec(NUIT_A, { 'tempete.place.firmin': 'riviere', 'tempete.place.augustin': 'riviere', 'tempete.plume-a-aide.riviere': true })), 'village.place', 'riviere.rive-ouest', 'riviere.hutte')
    expect(f.sait).not.toContain('germe.hutte-perchee')
  })

  it('voie B : Augustin venu au barrage de Firmin (germe du moulin à vent) ; la passe : ils chantent', () => {
    const b = aller(auMatin(avec(NUITS.firmin, { 'tempete.place.augustin': 'riviere' })), 'village.place', 'riviere.rive-ouest', 'riviere.hutte')
    expect(b.sait).toContain('germe.moulin-a-vent')
    const p = aller(auMatin(avec(NUITS.partagee, { 'tempete.place.augustin': 'riviere', 'tempete.place.firmin': 'riviere' })), 'village.place', 'riviere.rive-ouest', 'riviere.hutte')
    expect(p.joues['ils-chantent']).toBe(1)
  })
})
