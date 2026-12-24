import { describe, expect, it } from 'vitest'
import { begin, listActions, play, start, step, waiting } from '../noyau/actions'
import { newGame } from '../noyau/etat'
import { search } from '../noyau/explorer'
import type { Contexte, Etat } from '../noyau/types'
import { AVENTURE as h } from './index'
import { TABLEAU } from './montagne'

/**
 * Le chapitre « Là-haut » (lot MM, 22/12) : la 2e lettre violette et le tableau d'enquête au matin d'après la tempête ;
 * la forêt et la montagne ouvertes ; alpage et observatoire dans l'ordre qu'on veut ; Chevrette des deux façons ;
 * Anatole seulement le soir ; aucune voie du pont ne bloque.
 */
const ctx: Contexte = { compagnon: 'owl', portes: [], outils: [] }
const jusqua = (e: Etat) => { while (waiting(h, e, ctx) && !['geste', 'choix'].includes(waiting(h, e, ctx)!.pas.t)) e = step(h, e, ctx); return e }
const propose = (e: Etat, m: string) => listActions(h, e, ctx).some((a) => a.type === 'jouer' && a.moment === m)
const jouer = (e: Etat, moment: string) => {
  const a = listActions(h, e, ctx).find((x) => x.type === 'jouer' && x.moment === moment)
  if (!a) throw new Error(`pas proposé : ${moment} à ${e.lieu} (${e.moment}) (${listActions(h, e, ctx).map((x) => (x.type === 'jouer' ? x.moment : x.type === 'aller' ? `→${x.vers}` : x.type)).join(', ')})`)
  return jusqua(begin(h, e, ctx, a))
}
const aller = (e: Etat, ...vers: string[]) => { for (const v of vers) e = jusqua(begin(h, e, ctx, { type: 'aller', vers: v })); return e }
const geste = (e: Etat, issue: string) => jusqua(step(h, e, ctx, issue))
const faire = (e: Etat, moment: string, issue: string) => geste(jouer(e, moment), issue)
const attendreLeSoir = (e: Etat) => { while (e.moment !== 'soir') e = jusqua(play(h, e, ctx, { type: 'attendre', jusqua: e.moment === 'matin' ? 'apres-midi' : 'soir' })); return e }
const avec = (e: Etat, faits: Etat['faits']): Etat => ({ ...structuredClone(e), faits: { ...e.faits, ...faits } })

// ─── Une vraie partie jusqu'au matin d'après la tempête (comme tempete.test.ts) ───
function auPont(): Etat {
  let e = start(h, newGame(h, 'owl', 7), ctx)
  for (const a of search(h, ctx, { depuis: e, but: (x) => x.faits.prologue === 'fini', jourMax: 2 })!) e = play(h, e, ctx, a)
  if (e.lieu !== 'village.place') e = play(h, e, ctx, { type: 'aller', vers: 'village.place' })
  return aller(e, 'riviere.rive-ouest')
}
function laNuit(e: Etat): Etat {
  if (e.lieu !== 'riviere.rive-est') e = aller(e, 'riviere.rive-est')
  e = attendreLeSoir(e)
  return geste(geste(faire(e, 'le-barometre', 'tempete'), 'envoyee'), 'ondine')
}
// (personne n'est posé à la boulangerie : le volet est trop haut)
const veille = (e: Etat, poste: string) => faire(faire(e, 'partir-en-veille', poste), `veille.${poste}`, poste === 'boulangerie' ? 'trop-haut' : 'fait')
/** La nuit. Depuis le lot CR3 (22/12), Margot ne prévient que Gisèle ou le professeur : `haut` pose à la main les deux
 *  bilans protégés et leurs suites (comme une partie d'avant le 22/12, où des aides montaient) ; sinon personne n'est
 *  prévenu (abîmés). */
function leMatin(nuit: Etat, haut: boolean): Etat {
  const e = veille(veille(veille(nuit, 'port'), 'boulangerie'), 'riviere')
  if (!haut) return e
  const suites: Record<string, string> = { 'piste.chevrette': 'chevres.a-l-abri', 'eclats.guirlande': 'lumiere.rose' }
  return { ...avec(e, { 'tempete.bilan.alpage': 'protege', 'tempete.bilan.observatoire': 'protege' }), sait: e.sait.map((x) => suites[x] ?? x) }
}

const base = auPont()
let parLePont = jouer(jouer(base, 'la-dispute'), 'lire-la-notice')
for (let i = 0; i < 5; i++) parLePont = geste(jouer(geste(jouer(parLePont, 'prendre-une-planche'), 'prise'), 'poser-une-planche'), 'bonne')
const NUIT_A = laNuit(parLePont)
const NUIT_GROTTES = laNuit(geste(jouer(aller(geste(jouer(aller(base, 'grottes.entree'), 'entree-des-grottes'), 'trois'), 'grottes.galerie'), 'la-galerie'), 'sortie'))
const MATIN_A = leMatin(NUIT_A, true)
const MATIN_A_ABIME = leMatin(NUIT_A, false)
const MATIN_GROTTES = leMatin(NUIT_GROTTES, true)

/** Du matin à la halte : la lettre lue, puis le chemin de la voie jouée. */
function versLaHalte(matin: Etat): Etat {
  let e = faire(matin, 'lire-la-lettre-violette', 'lue')
  e = aller(e, 'village.place', 'riviere.rive-ouest')
  if (e.faits['pont.etat'] === 'repare') return aller(e, 'riviere.rive-est')
  // Par les grottes : la corde-guide est posée, on repasse seule par la galerie jusqu'à la lisière.
  return aller(e, 'grottes.entree', 'grottes.galerie', 'foret.lisiere', 'riviere.rive-est')
}
const alpage = (e: Etat) => {
  e = faire(e, 'livrer.gisele', 'donnee')
  e = faire(e, 'mot-de-gisele', 'lu')
  // Jérémie (22/12) : le retour attend la pomme de Lucie ; l'enfant guidé la pose.
  return e.sacoche.includes('pomme') ? faire(e, 'la-pomme-de-chevrette', 'posee') : e
}
const observatoire = (e: Etat) => {
  e = attendreLeSoir(e)
  e = faire(e, 'reveiller-anatole', 'sept-heures')
  e = faire(e, 'livrer.anatole', 'donnee')
  return faire(e, 'au-telescope', 'regarde')
}

describe('Là-haut : le matin d’après, la 2e lettre violette et le tableau d’enquête', () => {
  it('au réveil, à la poste : la lettre par terre, puis le tableau et le but dit', () => {
    let e = MATIN_A
    expect([e.lieu, e.moment, e.faits['tempete.passee']]).toEqual(['village.poste', 'matin', true])
    expect(e.joues['deuxieme-lettre-violette']).toBe(1)
    expect(propose(e, 'lire-la-lettre-violette')).toBe(true)
    e = faire(e, 'lire-la-lettre-violette', 'lue')
    expect(e.sacoche).toContain('lettre-violette-2')
    expect([e.joues['le-tableau-d-enquete'], e.faits['enquete.ouverte']]).toEqual([1, true])
    // Les indices du prologue se posent tout de suite ; une mauvaise case = Barnabé pose la question (aide), rien ne change.
    expect(propose(e, 'au-tableau.encre-violette')).toBe(true)
    const mauvaise = geste(jouer(e, 'au-tableau.porte-fermee'), 'qui')
    expect(waiting(h, mauvaise, ctx)?.moment.id).toBe('au-tableau.porte-fermee')
    expect(mauvaise.faits['enquete.pose.porte-fermee']).toBe(false)
    // Le but de la journée (MO3) ne vient qu'une fois la lettre épinglée (lot JL0).
    expect(e.joues['en-route-pour-la-haut']).toBeUndefined()
    e = faire(e, 'au-tableau.porte-fermee', 'comment')
    expect(e.faits['enquete.pose.porte-fermee']).toBe(true)
    expect(e.joues['en-route-pour-la-haut']).toBe(1)
  })

  it('la forêt et la montagne sont fermées avant la tempête, ouvertes après', () => {
    const sorties = (e: Etat) => listActions(h, e, ctx).flatMap((a) => (a.type === 'aller' ? [a.vers] : []))
    expect(sorties(aller(parLePont, 'riviere.rive-est'))).not.toContain('montagne.observatoire')
    const halte = versLaHalte(MATIN_A)
    expect(sorties(halte)).toContain('montagne.observatoire')
    expect(sorties(aller(halte, 'foret.lisiere'))).toContain('foret.murmures')
  })
})

describe('Là-haut : la journée, dans l’ordre qu’on veut', () => {
  it('alpage d’abord : la forêt, le poème, Gisèle ; puis l’observatoire le soir ; le retour et le tableau', () => {
    let e = versLaHalte(MATIN_A)
    expect(e.joues['la-halte-apres-la-tempete']).toBe(1)
    // Deux boutons écrits.
    const w = waiting(h, jouer(e, 'deux-chemins'), ctx)
    expect(w?.pas.t === 'choix' && w.pas.options.map((o) => o.bouton)).toEqual(['Vers l’alpage', 'Vers l’observatoire'])
    e = geste(jouer(e, 'deux-chemins'), 'alpage')
    expect([e.lieu, e.joues['dans-les-murmures']]).toEqual(['foret.murmures', 1])
    e = faire(e, 'poeme-bleu', 'ramasse')
    expect(e.sait).toContain('indice.poeme-bleu')
    e = aller(e, 'montagne.alpage')
    e = alpage(e)
    expect(e.sacoche).toEqual(expect.arrayContaining(['mot-de-gisele', 'lettre.anatole']))
    expect(e.sacoche).not.toContain('lettre.gisele')
    expect([e.faits['fete.invite.gisele'], e.faits['gisele.promet-le-lait']]).toEqual([true, true])
    // Par le sentier de crête jusqu'à l'observatoire ; le réveil seulement le soir.
    e = aller(e, 'montagne.observatoire')
    e = observatoire(e)
    // Le retour : Plume redescend ; le soir même, Barnabé attend devant le tableau.
    expect([e.lieu, e.moment, e.joues['retour-de-la-montagne'], e.joues['de-retour-a-la-poste']]).toEqual(['village.poste', 'soir', 1, 1])
    expect(e.sait).toEqual(expect.arrayContaining(['lanterne.vue-de-pres', 'indice.berenice-etoiles', 'indice.laine-violette', 'indice.lettres-attachees']))
    expect(e.faits['fete.lumiere']).toBe('rose')
    for (const i of ['poeme-bleu', 'laine-violette', 'lettres-attachees', 'berenice-etoiles']) {
      expect(e.joues['bruit-sous-le-plancher']).toBeUndefined()
      e = faire(e, `au-tableau.${i}`, TABLEAU[`indice.${i}`].question)
    }
    // Tout ce qu'elle rapporte est au tableau : le bruit sous le plancher, puis on dort.
    expect([e.joues['bruit-sous-le-plancher'], e.moment]).toEqual([1, 'matin'])
    // Le mot de Gisèle porté à Rosalie.
    e = faire(aller(e, 'village.place', 'village.boulangerie'), 'mot-pour-rosalie', 'donne')
    expect(e.faits['rosalie.a-le-mot-de-gisele']).toBe(true)
  })

  it('la balançoire des écureuils : ils servent de poids la première fois, ensuite c’est leur sac ; ou le sentier', () => {
    const foret = geste(jouer(versLaHalte(MATIN_A), 'deux-chemins'), 'alpage')
    const w = waiting(h, jouer(foret, 'monter-a-l-alpage'), ctx)
    expect(w?.pas.t === 'choix' && w.pas.options.map((o) => o.bouton)).toEqual(['Monter en balançoire', 'Monter en balançoire', 'Prendre le sentier'])      // (avec eux, ou avec leur sac : une seule est ouverte)
    const pied = faire(foret, 'monter-a-l-alpage', 'sentier')
    expect([pied.lieu, pied.faits['balancoire.connue'] ?? false]).toEqual(['montagne.alpage', false])
    let e = faire(foret, 'monter-a-l-alpage', 'balancoire')
    expect([e.lieu, e.faits['balancoire.connue'], e.joues['a-l-alpage']]).toEqual(['montagne.alpage', true, 1])
    e = faire(aller(e, 'foret.murmures'), 'monter-a-l-alpage', 'balancoire-du-sac')
    expect([e.lieu, e.faits['montee.facon']]).toEqual(['montagne.alpage', 'sac'])
  })

  it('par la crête, dans les deux sens : planer ou marcher (boutons écrits), on arrive pareil', () => {
    let e = aller(geste(jouer(versLaHalte(MATIN_A), 'deux-chemins'), 'alpage'), 'montagne.alpage')
    const w = waiting(h, jouer(e, 'par-la-crete.alpage'), ctx)
    expect(w?.pas.t === 'choix' && w.pas.options.map((o) => o.bouton)).toEqual(['Planer avec le vent', 'Prendre le sentier'])
    e = faire(e, 'par-la-crete.alpage', 'planer')
    expect([e.lieu, e.faits['crete.facon'], e.joues['a-l-observatoire']]).toEqual(['montagne.observatoire', 'vent', 1])
    e = faire(e, 'par-la-crete.observatoire', 'sentier')
    expect([e.lieu, e.faits['crete.facon']]).toEqual(['montagne.alpage', 'sentier'])
  })

  it('observatoire d’abord, le jour : Anatole dort, Plume propose Gisèle ; on ne peut pas le réveiller avant le soir', () => {
    let e = geste(jouer(versLaHalte(MATIN_A), 'deux-chemins'), 'observatoire')
    expect([e.lieu, e.moment, e.joues['a-l-observatoire']]).toEqual(['montagne.observatoire', 'matin', 1])
    // Le réveil attend le soir : le jeu propose d'attendre, il ne le joue pas.
    expect(propose(e, 'livrer.anatole')).toBe(false)
    // L'alpage par le sentier de crête, puis l'observatoire le soir.
    e = alpage(aller(e, 'montagne.alpage'))
    e = observatoire(aller(e, 'montagne.observatoire'))
    expect([e.lieu, e.joues['retour-de-la-montagne']]).toEqual(['village.poste', 1])
  })

  it('l’observatoire seul, le soir, puis l’alpage le lendemain : la journée finit quand même', () => {
    let e = observatoire(geste(jouer(versLaHalte(MATIN_A), 'deux-chemins'), 'observatoire'))
    expect(e.joues['retour-de-la-montagne']).toBeUndefined()
    expect(e.sacoche).toContain('lettre.gisele')
    e = jusqua(play(h, e, ctx, { type: 'dormir' }))
    e = alpage(aller(e, 'montagne.alpage'))
    expect([e.lieu, e.joues['retour-de-la-montagne'], e.joues['de-retour-a-la-poste']]).toEqual(['village.poste', 1, 1])
  })

  it('le réveil mal réglé : une aide, le réveil reste muet, rien ne change', () => {
    const e = attendreLeSoir(geste(jouer(versLaHalte(MATIN_A), 'deux-chemins'), 'observatoire'))
    const f = geste(jouer(e, 'reveiller-anatole'), 'autre-heure')
    expect(waiting(h, f, ctx)?.moment.id).toBe('reveiller-anatole')
    expect(f.joues['anatole-se-reveille']).toBeUndefined()
  })
})

describe('Là-haut : Chevrette des deux façons, les miroirs des deux façons', () => {
  const aLAlpage = (matin: Etat) => aller(geste(jouer(versLaHalte(matin), 'deux-chemins'), 'alpage'), 'montagne.alpage')
  it('à l’abri : la pomme, et Chevrette donne sa clochette', () => {
    const e = faire(aLAlpage(MATIN_A), 'la-pomme-de-chevrette', 'posee')
    expect([e.faits.chevrette, e.sacoche.includes('clochette-de-chevrette'), e.sacoche.includes('pomme')]).toEqual(['clochette', true, false])
  })
  it('échappée : la pomme la fait descendre, elle remonte (au sommet pour la fête) ; les miroirs fêlés font la guirlande', () => {
    let e = aLAlpage(MATIN_A_ABIME)
    expect(e.faits['tempete.bilan.alpage']).toBe('abime')
    e = faire(e, 'la-pomme-de-chevrette', 'posee')
    expect([e.faits.chevrette, e.sacoche.includes('clochette-de-chevrette')]).toEqual(['au-sommet', false])
    e = observatoire(aller(alpage(e), 'montagne.observatoire'))
    expect(e.faits['fete.lumiere']).toBe('guirlande')
  })
})

describe('Là-haut : le retour attend la pomme de Chevrette (Jérémie, 22/12)', () => {
  it('observatoire d’abord, puis Gisèle : avec la pomme, Plume le dit et on ne rentre qu’après Chevrette', () => {
    let e = geste(jouer(versLaHalte(MATIN_A), 'deux-chemins'), 'observatoire')
    e = observatoire(e)
    e = aller(e, 'montagne.alpage')
    e = faire(faire(e, 'livrer.gisele', 'donnee'), 'mot-de-gisele', 'lu')
    expect(e.sacoche.includes('pomme')).toBe(true)
    expect(e.joues['retour-de-la-montagne']).toBeUndefined()
    expect(e.joues['la-pomme-pas-oubliee']).toBe(1)
    e = faire(e, 'la-pomme-de-chevrette', 'posee')
    expect(e.joues['retour-de-la-montagne']).toBe(1)
  })
})

describe('Là-haut : Plume dit d’où vient la pomme de Lucie et pour qui elle est (Jérémie, 24/12)', () => {
  const chezGisele = () => aller(geste(jouer(versLaHalte(MATIN_A), 'deux-chemins'), 'alpage'), 'montagne.alpage')
  const lettre = (e: Etat) => faire(faire(e, 'livrer.gisele', 'donnee'), 'mot-de-gisele', 'lu')
  it('le mot de Gisèle lu, la pomme encore là : elle le dit une fois', () => {
    expect(lettre(chezGisele()).joues['la-pomme-de-lucie']).toBe(1)
  })
  it('pomme déjà donnée, ou jamais reçue : elle n’en parle pas, et la journée finit', () => {
    expect(lettre(faire(chezGisele(), 'la-pomme-de-chevrette', 'posee')).joues['la-pomme-de-lucie']).toBeUndefined()
    const e = chezGisele(), sans = lettre({ ...e, sacoche: e.sacoche.filter((o) => o !== 'pomme') })
    expect(sans.joues['la-pomme-de-lucie']).toBeUndefined()
    expect(observatoire(aller(sans, 'montagne.observatoire')).joues['retour-de-la-montagne']).toBe(1)
  })
  it('oubliée jusqu’à l’observatoire : elle dit d’y retourner, puis, à l’alpage, où la poser', () => {
    let e = observatoire(aller(lettre(chezGisele()), 'montagne.observatoire'))
    expect([e.joues['la-pomme-pas-oubliee.ailleurs'], e.joues['la-pomme-pas-oubliee']]).toEqual([1, undefined])
    e = aller(e, 'montagne.alpage')
    expect(e.joues['la-pomme-pas-oubliee']).toBe(1)
    expect(faire(e, 'la-pomme-de-chevrette', 'posee').joues['retour-de-la-montagne']).toBe(1)
  })
})

describe('Là-haut : aucune voie du pont ne bloque', () => {
  const finir = (matin: Etat) => observatoire(aller(alpage(aller(geste(jouer(versLaHalte(matin), 'deux-chemins'), 'alpage'), 'montagne.alpage')), 'montagne.observatoire'))
  it('voie A (le pont d’Augustin)', () => expect(finir(MATIN_A).joues['retour-de-la-montagne']).toBe(1))
  it('par les grottes avec Mamie (la dispute reste ouverte) : les indices des grottes vont au tableau', () => {
    let e = finir(MATIN_GROTTES)
    expect(e.joues['retour-de-la-montagne']).toBe(1)
    e = faire(e, 'au-tableau.tache-violette', 'comment')
    expect(e.faits['enquete.pose.tache-violette']).toBe(true)
  })
  it('voie B : l’île du lac et son fanal se voient de la forêt', () => {
    const e = aller(avec(versLaHalte(MATIN_A), { 'riviere.voie': 'firmin' }), 'foret.lisiere', 'foret.murmures')
    expect(e.joues['dans-les-murmures']).toBe(1)
    expect(e.journal.at(-1)?.evenements.map((x) => x.id)).toContain('pepin.entrevu')
  })
})
