import { describe, expect, it } from 'vitest'
import { begin, leave, listActions, play, start, step, waiting } from '../noyau/actions'
import { newGame } from '../noyau/etat'
import { issueAt, type Geste } from '../noyau/gestes'
import { search } from '../noyau/explorer'
import { wordToDictate } from '../noyau/textes'
import type { Contexte, Etat } from '../noyau/types'
import { AVENTURE as h } from './index'
import { RIVE_EST } from './rive-est'

/** La rive est, la première fois (lot RM, 21/12) : toutes les arrivées mènent à la halte ; longue-vue, poteau,
 *  baromètre et alerte de Margot ; C, D, E laissent la dispute ouverte. */
const ctxDe = (compagnon: string): Contexte => ({ compagnon, portes: [], outils: [] })
const ctx = ctxDe('owl')
const jusqua = (e: Etat) => { while (waiting(h, e, ctx) && !['geste', 'choix'].includes(waiting(h, e, ctx)!.pas.t)) e = step(h, e, ctx); return e }
const propose = (e: Etat, m: string) => listActions(h, e, ctx).some((a) => a.type === 'jouer' && a.moment === m)
const jouer = (e: Etat, moment: string) => {
  const a = listActions(h, e, ctx).find((x) => x.type === 'jouer' && x.moment === moment)
  if (!a) throw new Error(`pas proposé : ${moment} (${listActions(h, e, ctx).map((x) => (x.type === 'jouer' ? x.moment : x.type)).join(', ')})`)
  return jusqua(begin(h, e, ctx, a))
}
const aller = (e: Etat, ...vers: string[]) => { for (const v of vers) e = jusqua(begin(h, e, ctx, { type: 'aller', vers: v })); return e }
const geste = (e: Etat, issue: string) => jusqua(step(h, e, ctx, issue))
const viser = (e: Etat, caseVisee: string) => geste(e, issueAt(h, waiting(h, e, ctx)!.pas as Geste, caseVisee))
const evenements = (e: Etat, id: string) => e.journal.flatMap((j) => j.evenements).filter((v) => v.id === id).length

function auPont(): Etat {
  let e = start(h, newGame(h, 'owl', 7), ctx)
  for (const a of search(h, ctx, { depuis: e, but: (x) => x.faits.prologue === 'fini', jourMax: 2 })!) e = play(h, e, ctx, a)
  if (e.lieu !== 'village.place') e = play(h, e, ctx, { type: 'aller', vers: 'village.place' })
  // Les deux appels, puis la dispute entendue de près (revu 21/12) : les voies s'ouvrent.
  return jouer(aller(e, 'riviere.rive-ouest'), 'la-dispute')
}
function reparer(e: Etat): Etat {
  e = jouer(e, 'lire-la-notice')
  for (let i = 0; i < 5; i++) {
    e = geste(jouer(e, 'prendre-une-planche'), 'prise')
    e = geste(jouer(e, 'poser-une-planche'), 'bonne')
  }
  return e
}
/** Par les grottes, avec Mamie : la lisière, puis la halte. */
function parLesGrottes(e: Etat): Etat {
  e = geste(jouer(aller(e, 'grottes.entree'), 'entree-des-grottes'), 'trois')
  return geste(jouer(aller(e, 'grottes.galerie'), 'la-galerie'), 'sortie')
}
function aLaHalte(): Etat {
  const e = reparer(auPont())
  return e.lieu === 'riviere.rive-est' ? e : aller(e, 'riviere.rive-est')
}

describe('la rive est : toutes les arrivées mènent à la halte', () => {
  it('par le pont : la halte, le butoir, les deux lettres de la rive est', () => {
    const e = aLaHalte()
    expect(e.lieu).toBe('riviere.rive-est')
    expect(e.sacoche).toEqual(expect.arrayContaining(['lettre.gisele', 'lettre.anatole']))
    expect(evenements(e, 'halte.atteinte')).toBe(1)
    expect(evenements(e, 'riviere.traversee')).toBe(1)
  })

  it('Barnabé donne les deux lettres à la fin du prologue ; une partie d’avant les reçoit à la halte, une seule fois', () => {
    const deux = (e: Etat) => e.sacoche.filter((o) => o in RIVE_EST.ADRESSES).sort()
    expect(deux(auPont())).toEqual(['lettre.anatole', 'lettre.gisele'])
    expect(deux(aLaHalte())).toEqual(['lettre.anatole', 'lettre.gisele'])
    const ancienne = auPont()
    ancienne.sacoche = ancienne.sacoche.filter((o) => !(o in RIVE_EST.ADRESSES))
    expect(deux(parLesGrottes(ancienne))).toEqual(['lettre.anatole', 'lettre.gisele'])
  }, 20000)

  it('par les grottes : de la lisière, le sentier mène à la halte ; la dispute reste ouverte', () => {
    let e = parLesGrottes(auPont())
    expect([e.lieu, e.faits['riviere.voie']]).toEqual(['riviere.rive-est', 'aucune'])
    // Une seule fois : la deuxième fois, on reste à la lisière.
    e = aller(e, 'foret.lisiere')
    expect(e.lieu).toBe('foret.lisiere')
    e = aller(e, 'grottes.galerie', 'grottes.entree', 'riviere.rive-ouest')
    // A, B et le grenier restent jouables.
    expect([propose(e, 'lire-la-notice'), listActions(h, e, ctx).some((a) => a.type === 'aller' && a.vers === 'riviere.hutte')]).toEqual([true, true])
    e = aller(e, 'riviere.hutte')
    expect(propose(e, 'chez-firmin')).toBe(true)
  })

  it('par la passerelle (voie B) : le chemin de berge relie la hutte à la halte', () => {
    const hutte = h.lieux.find((l) => l.id === 'riviere.hutte')!
    expect(hutte.sorties).toContainEqual({ vers: 'riviere.rive-est', si: { fait: 'passerelle' }, par: 'passerelle' })
  })
})

describe('la halte : la longue-vue, le poteau, le baromètre', () => {
  it('la longue-vue montre la Grande Lanterne fendue (le fanal de l’île seulement en voie B)', () => {
    const e = geste(jouer(aLaHalte(), 'regarder-au-loin'), 'regarde')
    expect(e.sait).toContain('lanterne.fendue')
    expect(e.sait).not.toContain('piste.fanal-de-l-ile')
    // En voie B (le lac du barrage), on aperçoit l'île et son vieux fanal (la voie est posée à la main ici).
    const b = aLaHalte()
    const f = geste(jouer({ ...b, faits: { ...b.faits, 'riviere.voie': 'firmin' } }, 'regarder-au-loin'), 'regarde')
    expect(f.sait).toContain('piste.fanal-de-l-ile')
  })

  it('le poteau : lire l’adresse, toucher le bon bras ; un autre bras mène à l’aide', () => {
    let e = jouer(aLaHalte(), 'poteau-de-l-est')
    e = jouer(e, 'adresse.gisele')
    e = viser(e, 'observatoire')
    expect(e.sait).not.toContain('chemin.alpage')
    e = viser(e, RIVE_EST.ADRESSES['lettre.gisele'])
    expect(e.sait).toContain('chemin.alpage')
    e = viser(jouer(e, 'adresse.anatole'), 'observatoire')
    expect(evenements(e, 'adresses.trouvees')).toBe(1)
    // On ne monte pas encore : les lettres restent dans la sacoche.
    expect(e.sacoche).toContain('lettre.anatole')
  })

  it('le baromètre : seulement le soir ; l’aiguille sur « tempête », Plume prévient Margot', () => {
    let e = aLaHalte()
    expect(propose(e, 'le-barometre')).toBe(false)
    while (e.moment !== 'soir') e = play(h, e, ctx, { type: 'attendre', jusqua: 'soir' })
    e = jouer(e, 'le-barometre')
    e = viser(e, 'pluie')
    expect(evenements(e, 'tempete.annoncee')).toBe(0)
    e = viser(e, 'tempete')
    // Margot est au village : rien n'est annoncé tant que l'enfant n'a pas envoyé l'hirondelle.
    expect(evenements(e, 'tempete.annoncee')).toBe(0)
    e = viser(e, 'envoyee')
    // Le mot : « dehors » à écrire (même si sa dictée n'est pas encore réussie), puis à qui ; Margot l'apprend toujours.
    expect(wordToDictate(h, e, { ...ctx, dictables: [] }, 'mot-de-l-hirondelle')).toBe('dehors')
    expect(waiting(h, e, ctx)!.reponses).toEqual(['ondine', 'margot', 'rosalie'])
    expect(evenements(e, 'tempete.annoncee')).toBe(0)
    for (const qui of ['margot', 'ondine', 'rosalie']) {
      const f = geste(e, qui)
      expect([evenements(f, 'tempete.annoncee'), f.faits['plume.a-prevenu-margot'], f.faits['tempete.mot']]).toEqual([1, true, qui])
    }
  })

  it('si Plume n’est pas sur la rive est le soir, Margot annonce elle-même la tempête', () => {
    let e = aller(aLaHalte(), 'riviere.rive-ouest')
    while (e.moment !== 'soir') e = jusqua(play(h, e, ctx, { type: 'attendre', jusqua: 'soir' }))
    expect(evenements(e, 'tempete.annoncee')).toBe(1)
    expect(e.faits['plume.a-prevenu-margot']).toBeFalsy()
    // Lot TM : Plume rentre aussitôt à la poste pour la nuit de tempête ; le baromètre ne se rejoue plus.
    expect(e.lieu).toBe('village.poste')
    expect(propose({ ...e, lieu: 'riviere.rive-est' }, 'le-barometre')).toBe(false)
  })
})

describe('les grottes : sans Mamie, Plume n’ose pas entrer', () => {
  it('même avec Pistache qui éclaire, la galerie ne s’ouvre qu’avec Mamie (le compagnon viendra plus tard)', () => {
    const c = ctxDe('dragon')
    let e = start(h, newGame(h, 'dragon', 7), c)
    for (const a of search(h, c, { depuis: e, but: (x) => x.faits.prologue === 'fini', jourMax: 2 })!) e = play(h, e, c, a)
    if (e.lieu !== 'village.place') e = play(h, e, c, { type: 'aller', vers: 'village.place' })
    e = play(h, play(h, e, c, { type: 'aller', vers: 'riviere.rive-ouest' }), c, { type: 'aller', vers: 'grottes.entree' })
    while (waiting(h, e, c)) e = step(h, e, c)
    expect(listActions(h, e, c).some((a) => a.type === 'aller' && a.vers === 'grottes.galerie')).toBe(false)
    // La cloche reste là : rien ne bloque.
    expect(listActions(h, e, c).some((a) => a.type === 'jouer' && a.moment === 'entree-des-grottes')).toBe(true)
  })

  it('quitter le seuil ne ferme rien', () => {
    let e = aller(auPont(), 'grottes.entree')
    e = jouer(e, 'entree-des-grottes')
    e = jusqua(leave(h, e, ctx))
    expect(propose(e, 'entree-des-grottes')).toBe(true)
  })
})
