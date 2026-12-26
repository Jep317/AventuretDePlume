import { describe, expect, it } from 'vitest'
import { begin, listActions, open, play, step, waiting } from '../noyau/actions'
import { evalCondition, repairGame } from '../noyau/etat'
import { finishMoment, wander } from '../noyau/robot'
import type { Contexte, Etat } from '../noyau/types'
import { mayBeSpoken } from '../noyau/voix'
import { sanitizeAdventure } from '../sauvegarde'
import { AVENTURE as h } from './index'
import { avancerLaFete } from './fete-partie'
import { BUTS_MYSTERE, COLLE_A_BERENICE, DEFIS_MYSTERE, MOMENTS_MYSTERE, TABLEAU_MYSTERE } from './mystere'
import avant from './parties-types/mystere/avant-le-mystere-2026-12-24.json'

/**
 * Le chapitre « Qui écrit en violet ? » (lot EM, 24/12). Les départs sont de vraies parties, enregistrées au soir de
 * « Là-haut » : owl (le pont d'Augustin, jamais passée par les grottes, le poème bleu en poche), dragon (par les grottes avec
 * Mamie, sans le poème bleu), robot (la voie de Firmin, et les grottes ; ses indices ne sont pas encore au tableau).
 */
const parties = sanitizeAdventure(structuredClone(avant)).parties
type Qui = 'owl' | 'dragon' | 'robot'
const TROIS: Qui[] = ['owl', 'dragon', 'robot']
const ctxDe = (e: Etat): Contexte => ({ compagnon: e.compagnon, portes: [], outils: [] })

/** Ce qui a été dit, dans l'ordre (les clés). */
let dits: string[] = []
const entendu = (cle: string) => dits.includes(cle)
const jusqua = (e: Etat): Etat => {
  for (;;) {
    const w = waiting(h, e, ctxDe(e))
    if (!w || ['geste', 'choix'].includes(w.pas.t)) return e
    if (w.pas.t === 'dit' && w.pas.cle) dits.push(w.pas.cle)
    e = step(h, e, ctxDe(e))
  }
}
const noms = (e: Etat) => listActions(h, e, ctxDe(e)).map((a) => (a.type === 'jouer' ? a.moment : a.type === 'aller' ? `→${a.vers}` : a.type))
const jouer = (e: Etat, moment: string) => {
  const a = listActions(h, e, ctxDe(e)).find((x) => x.type === 'jouer' && x.moment === moment)
  if (!a) throw new Error(`pas proposé : ${moment} à ${e.lieu} (${e.moment}) : ${noms(e).join(', ')}`)
  return jusqua(begin(h, e, ctxDe(e), a))
}
const geste = (e: Etat, issue: string) => jusqua(step(h, e, ctxDe(e), issue))
const faire = (e: Etat, moment: string, ...issues: string[]) => issues.reduce(geste, jouer(e, moment))
const aller = (e: Etat, ...vers: string[]) => { for (const v of vers) if (e.lieu !== v) e = jusqua(begin(h, e, ctxDe(e), { type: 'aller', vers: v })); return e }
const attendre = (e: Etat, quand: string) => jusqua(play(h, e, ctxDe(e), { type: 'attendre', jusqua: quand }))
const soir = (e: Etat) => { while (e.moment !== 'soir') e = attendre(e, e.moment === 'matin' ? 'apres-midi' : 'soir'); return e }
const matin = (e: Etat) => (e.moment === 'matin' ? e : jusqua(play(h, e, ctxDe(e), { type: 'dormir' })))

/** Au matin de l'enquête, à la poste. */
const auMatin = (qui: Qui): Etat => {
  let e = parties[qui]
  e = jusqua(open(h, repairGame(h, e).etat, ctxDe(e)))
  while (!e.joues['trois-pistes']) {
    const m = noms(e).find((x) => x.startsWith('au-tableau.'))!
    e = finishMoment(h, jouer(e, m), ctxDe(e))
  }
  return e
}
const MATINS = Object.fromEntries(TROIS.map((q) => [q, auMatin(q)])) as Record<Qui, Etat>

const aLaPoste = (e: Etat): Etat => (e.lieu === 'port.bout-du-quai' ? aller(e, 'port.quai', 'village.place', 'village.poste') : e.lieu === 'village.poste' ? e : aller(e, 'village.place', 'village.poste'))
const PISTES = {
  meuble: (e: Etat) => faire(e, 'pousser-le-meuble', 'pousse', 'pousse', 'pousse'),
  rosalie: (e: Etat) => aLaPoste(faire(faire(aller(e, 'village.place', 'village.boulangerie'), 'chez-rosalie', 'mures'), 'comparer.rosalie', 'pas-la-meme')),
  capitaine: (e: Etat) => aLaPoste(faire(aller(e, 'village.place', 'port.quai', 'port.bout-du-quai'), 'la-page-des-gardiens', 'berenice')),
}
const guet = (e: Etat, cachette = 'comptoir') => faire(faire(faire(faire(e, 'guetter-ce-soir', 'guetter'), 'se-cacher', cachette), 'eteindre-la-lampe', 'eteinte'), 'lire-la-troisieme-lettre', 'lue')
const deviner = (e: Etat, a = 'berenice-etoiles', b = 'patte-violette') => faire(faire(jouer(e, 'deviner.berenice'), 'un-indice-pour-berenice', a), 'un-indice-pour-berenice', b)
const descendre = (e: Etat) => faire(aller(e, 'village.sous-la-poste', 'grottes.terrier'), 'le-brouillon', 'lu')

describe('1. Le matin à la poste : trois questions, trois pistes', () => {
  it('la nuit passe, puis Barnabé pose les trois questions et fait remarquer la deuxième lettre', () => {
    for (const q of TROIS) {
      const e = MATINS[q]
      expect([e.lieu, e.moment, e.joues['trois-pistes'], waiting(h, e, ctxDe(e))]).toEqual(['village.poste', 'matin', 1, null])
      expect(e.sait).toContain('indice.merci-pour-la-nuit')
      for (const m of ['piste.qui', 'piste.comment', 'piste.pourquoi', 'pousser-le-meuble', 'comparer.gisele']) expect(noms(e)).toContain(m)
    }
    expect(noms(MATINS.owl)).toContain('comparer.poeme')
    expect(noms(MATINS.dragon)).not.toContain('comparer.poeme') // le poème bleu n'a jamais été ramassé
  })

  it('chaque question du tableau dit toujours exactement une chose, à chaque étape', () => {
    let e = MATINS.owl
    const voir = () => {
      for (const p of ['piste.qui', 'piste.comment', 'piste.pourquoi']) { dits = []; jouer(e, p); expect(dits, `${p} ${JSON.stringify(e.joues)}`).toHaveLength(1) }
    }
    voir()
    e = faire(faire(e, 'comparer.gisele', 'pas-la-meme'), 'comparer.poeme', 'pas-la-meme'); voir()
    e = PISTES.rosalie(e); voir()
    e = PISTES.meuble(e); voir()
    e = PISTES.capitaine(e); voir()
    e = guet(e); voir()
  })

  it('les nouveaux indices s’épinglent sous la bonne question', () => {
    let e = PISTES.capitaine(PISTES.meuble(MATINS.owl))
    for (const i of ['merci-pour-la-nuit', 'terre-fraiche', 'regle-des-gardiens', 'derniere-gardienne']) {
      e = faire(e, `au-tableau.${i}`, TABLEAU_MYSTERE[`indice.${i}`].question)
      expect(e.faits[`enquete.pose.${i}`]).toBe(true)
    }
  })
})

describe('2 à 5. Les trois pistes, dans l’ordre qu’on veut', () => {
  const noms3 = Object.keys(PISTES) as (keyof typeof PISTES)[]
  const ordres = noms3.flatMap((a) => noms3.filter((b) => b !== a).map((b) => [a, b, noms3.find((c) => c !== a && c !== b)!]))
  for (const ordre of ordres) it(ordre.join(', '), () => {
    const e = ordre.reduce((x, p) => PISTES[p](x), MATINS.robot)
    expect([e.faits['meuble.pousse'], e.faits['rosalie.tarte-offerte']]).toEqual([true, true])
    expect(e.sait).toEqual(expect.arrayContaining(['indice.terre-fraiche', 'indice.rosalie-ecartee', 'indice.regle-des-gardiens', 'indice.derniere-gardienne']))
    expect(e.jour).toBe(MATINS.robot.jour)
  })

  it('le meuble se pousse en trois fois, et s’arrêter au milieu ne change rien', () => {
    const e = geste(geste(jouer(MATINS.owl, 'pousser-le-meuble'), 'pousse'), 'pousse')
    expect([e.faits['meuble.pousse'], waiting(h, e, ctxDe(e))?.quittable]).toEqual([false, true])
  })

  it('comparer : l’autre réponse mène à une aide, sans rien changer ; et deux lettres violettes ont la même écriture', () => {
    const e = faire(MATINS.owl, 'comparer.gisele', 'la-meme')
    expect([waiting(h, e, ctxDe(e))?.moment.id, waiting(h, e, ctxDe(e))?.aides]).toEqual(['comparer.gisele', 1])
    expect(e.sait).not.toContain('indice.gisele-ecartee')
    expect(geste(e, 'pas-la-meme').sait).toContain('indice.gisele-ecartee')
    expect(faire(MATINS.owl, 'comparer.lettres-violettes', 'la-meme').joues['comparer.lettres-violettes']).toBe(1)
  })

  it('le carnet et l’album : un autre mot mène à une aide', () => {
    for (const [lieux, m, faux] of [[['village.place', 'village.boulangerie'], 'chez-rosalie', ['tarte', 'pattes']], [['village.place', 'port.quai', 'port.bout-du-quai'], 'la-page-des-gardiens', ['blaireau', 'olga']]] as const) {
      const e = faire(aller(MATINS.owl, ...lieux), m, ...faux)
      expect([waiting(h, e, ctxDe(e))?.moment.id, waiting(h, e, ctxDe(e))?.aides]).toEqual([m, 2])
    }
  })
})

describe('6. La nuit de guet', () => {
  it('seulement après le meuble ; aucune autre piste n’est demandée', () => {
    expect(noms(MATINS.owl)).not.toContain('guetter-ce-soir')
    expect(noms(PISTES.capitaine(PISTES.rosalie(MATINS.owl)))).not.toContain('guetter-ce-soir')
    const e = faire(PISTES.meuble(MATINS.owl), 'guetter-ce-soir', 'guetter')
    expect([e.moment, noms(e).includes('se-cacher')]).toEqual(['soir', true])
  })

  it('« Continuer l’enquête » ne coûte rien, et on peut guetter plus tard ou le lendemain', () => {
    let e = faire(PISTES.meuble(MATINS.owl), 'guetter-ce-soir', 'continuer')
    expect([e.moment, noms(e).includes('guetter-ce-soir')]).toEqual(['matin', true])
    // Décidé, puis endormie quand même : la cachette attend le soir suivant (le jeu propose d'attendre).
    e = matin(faire(e, 'guetter-ce-soir', 'guetter'))
    expect(noms(e)).not.toContain('se-cacher')
    expect(noms(soir(e))).toContain('se-cacher')
  })

  for (const cachette of ['sac', 'comptoir', 'porte']) it(`cachette « ${cachette} » : la patte, la lettre, la planche ouverte, puis le matin`, () => {
    const debut = PISTES.meuble(MATINS.owl)
    const e = guet(debut, cachette)
    expect([e.faits['guet.cachette'], e.faits['guet.fait'], e.faits['trappe.ouverte'], e.moment, e.jour]).toEqual([cachette, true, true, 'matin', debut.jour + 1])
    expect(e.sacoche).toContain('lettre-violette-3')
    // La fête et l'horloge s'ouvrent « dès le lendemain du guet ».
    expect(evalCondition(h, e, ctxDe(e), { fait: 'guet.fait', depuisNuits: 1 })).toBe(true)
    expect(noms(e)).not.toContain('→village.sous-la-poste')
  })

  it('la clochette n’est reconnue que si Mamie a guidé Plume dans les grottes', () => {
    dits = []
    expect(guet(PISTES.meuble(MATINS.dragon)).sait).toContain('indice.clochette')
    expect([entendu('MY19'), entendu('MY20')]).toEqual([true, false])
    dits = []
    expect(guet(PISTES.meuble(MATINS.owl)).sait).not.toContain('indice.clochette')
    expect([entendu('MY19'), entendu('MY20')]).toEqual([false, true])
  })
})

const GUETTE = Object.fromEntries(TROIS.map((q) => [q, guet(PISTES.meuble(MATINS[q]))])) as Record<Qui, Etat>

describe('7. Deviner', () => {
  it('avant le guet, un portrait répond « pas si vite »', () => {
    expect(noms(MATINS.owl).filter((m) => m.startsWith('deviner.'))).toEqual([])
    expect(faire(MATINS.owl, 'pas-encore-de-nom').faits).toEqual(MATINS.owl.faits)
  })

  for (const [qui, compare] of [['gisele', 'gisele'], ['flute', 'poeme'], ['rosalie', 'rosalie']] as const) it(`un autre nom (${qui}) : une scène, son papier à relire, et rien de perdu`, () => {
    const e = jouer(GUETTE.owl, `deviner.${qui}`)
    expect([e.faits[`enquete.propose.${qui}`], e.faits['mystere.devine'], e.jour]).toEqual([true, false, GUETTE.owl.jour])
    expect([e.sait, e.sacoche]).toEqual([GUETTE.owl.sait, GUETTE.owl.sacoche])
    const relu = qui === 'rosalie' ? PISTES.rosalie(e) : faire(e, `comparer.${compare}`, 'pas-la-meme')
    expect(noms(relu)).toContain(`relire.${qui}`)
    expect(noms(relu)).not.toContain(`deviner.${qui}`)
    expect(deviner(relu).faits['mystere.devine']).toBe(true)
  })

  it('le joueur de flûte sans son poème : Barnabé envoie dans la forêt', () => {
    dits = []; jouer(GUETTE.dragon, 'deviner.flute')
    expect([entendu('MY27'), entendu('MY27a')]).toEqual([false, true])
  })

  it('Bérénice : deux indices différents qui parlent d’elle ; un autre indice mène à une aide', () => {
    let e = jouer(GUETTE.owl, 'deviner.berenice')
    e = jouer(e, 'un-indice-pour-berenice')
    // Seulement ce que l'enfant sait déjà.
    expect(waiting(h, e, ctxDe(e))!.reponses.every((i) => e.sait.includes(`indice.${i}`))).toBe(true)
    e = geste(e, 'laine-violette')
    expect([waiting(h, e, ctxDe(e))?.aides, e.faits['devine.premier']]).toEqual([1, 'aucun'])
    e = geste(e, 'merci-pour-la-nuit')
    expect([e.faits['devine.premier'], e.faits['mystere.devine']]).toEqual(['merci-pour-la-nuit', false])
    e = jouer(e, 'un-indice-pour-berenice')
    expect(waiting(h, e, ctxDe(e))!.reponses).not.toContain('merci-pour-la-nuit')
    e = geste(e, 'grosses-lettres')
    expect([e.faits['mystere.devine'], noms(e).includes('→village.sous-la-poste')]).toEqual([true, true])
  })

  it('il y a toujours au moins trois indices qui collent, même sans avoir cherché', () => {
    for (const q of TROIS) expect(COLLE_A_BERENICE.filter((i) => GUETTE[q].sait.includes(`indice.${i}`)).length).toBeGreaterThanOrEqual(3)
  })

  it('l’enquête peut se laisser pour l’horloge, puis se reprendre', () => {
    let e = faire(GUETTE.owl, 'enquete-ou-horloge', 'horloge')
    expect([e.faits['enquete.laissee'], e.lieu]).toEqual([true, 'village.place'])
    e = deviner(aller(matin(soir(e)), 'village.poste'))
    expect([e.faits['enquete.laissee'], e.faits['mystere.devine']]).toEqual([false, true])
  })
})

describe('8 et 9. Sous la poste, le secret, le passage', () => {
  it('« pourquoi » avant : Plume le dit ; après : Mamie le raconte, et l’enfant finit avec les mêmes indices', () => {
    dits = []
    const apres = descendre(deviner(GUETTE.owl))
    expect([entendu('MY36'), entendu('MY37')]).toEqual([false, true])
    dits = []
    const avantLe = descendre(deviner(PISTES.capitaine(GUETTE.owl)))
    expect([entendu('MY36'), entendu('MY37')]).toEqual([true, false])
    for (const e of [apres, avantLe]) {
      expect([e.faits['mystere.resolu'], e.faits['passage.terrier']]).toEqual([true, true])
      expect(e.sait).toEqual(expect.arrayContaining(['indice.regle-des-gardiens', 'indice.derniere-gardienne', 'indice.encre-de-mure']))
    }
  })

  it('le secret : Barnabé le sait, Margot non, et rien n’en est public', () => {
    let e = aller(descendre(deviner(GUETTE.owl)), 'village.sous-la-poste', 'village.poste')
    expect([e.faits['secret.barnabe'], e.faits['secret.garde']]).toEqual([true, false])
    dits = []
    e = faire(e, 'c-est-un-secret', 'secret')
    expect([e.faits['secret.garde'], entendu('MY48')]).toEqual([true, true])
    const debut = MATINS.owl.journal.length
    expect(e.journal.slice(debut).flatMap((x) => x.evenements).filter((x) => x.public)).toEqual([])
  })

  it('le passage mène de la poste à la rive est, dans les deux sens, même sans la corde des grottes', () => {
    const e = descendre(deviner(GUETTE.owl))
    expect(e.faits['galerie.corde-guide']).toBe('absente')
    const la = aller(e, 'grottes.galerie')
    expect(noms(la)).not.toContain('la-galerie')
    const rive = aller(la, 'foret.lisiere', 'riviere.rive-est')
    expect(aller(rive, 'foret.lisiere', 'grottes.galerie', 'grottes.terrier', 'village.sous-la-poste', 'village.poste').lieu).toBe('village.poste')
  })
})

describe('Pépin, le deuxième auteur', () => {
  const aLaFlute = (e: Etat) => faire(aller(e, 'village.place', 'riviere.rive-ouest', 'riviere.rive-est', 'foret.lisiere', 'foret.murmures'), 'poser-le-poeme', 'pose')
  const auVillage = (e: Etat) => aller(e, 'foret.lisiere', 'riviere.rive-est', 'riviere.rive-ouest', 'village.place')

  for (const [facon, bouton, objet, invite] of [['sans-nom', 'sans-nom', 'poeme-bleu', false], ['signe', 'signer', 'poeme-signe', true]] as const) it(`le poème ${facon}, sans avoir résolu les lettres violettes`, () => {
    let e = aLaFlute(MATINS.owl)
    expect([e.faits['pepin.rencontre'], e.sait.includes('indice.poeme-ecarte'), noms(e).includes('le-tronc-creux')]).toEqual([true, true, false])
    e = faire(e, 'poeme-de-pepin', bouton)
    expect([e.faits['pepin.poeme'], e.sacoche.filter((o) => o.startsWith('poeme-'))]).toEqual([facon, [objet]])
    // Le jour à la boulangerie, le soir sur la place.
    const jour = faire(aller(auVillage(e), 'village.boulangerie'), `porter-le-poeme.${facon}`, 'donne')
    const nuit = faire(soir(auVillage(e)), `porter-le-poeme.${facon}`, 'donne')
    for (const x of [jour, nuit]) expect([x.faits['fete.invite.pepin'], x.sacoche.includes(objet)]).toEqual([invite, false])
  })

  it('déjà rencontré : Barnabé ne demande plus qui a écrit le poème, et la flûte est écartée', () => {
    let e = faire(aLaFlute(MATINS.owl), 'poeme-de-pepin', 'signer')
    e = guet(PISTES.meuble(aller(auVillage(e), 'village.poste')))
    expect(noms(e)).toContain('relire.flute')
    dits = []
    faire(aller(descendre(deviner(e)), 'village.sous-la-poste', 'village.poste'), 'c-est-un-secret', 'secret')
    expect(entendu('MY48')).toBe(false)
  })

  it('le poème jamais ramassé : il est toujours sur le sentier, et mène à Pépin', () => {
    let e = descendre(deviner(GUETTE.dragon))
    e = aller(e, 'grottes.galerie', 'foret.lisiere', 'foret.murmures')
    e = faire(e, 'poeme-bleu', 'ramasse')
    expect(noms(e)).toContain('poser-le-poeme')
  })
})

/** Finit l'enquête depuis n'importe où, comme un enfant guidé. */
function finir(e: Etat): Etat {
  const fin = (x: Etat) => finishMoment(h, x, ctxDe(x))
  const j = (x: Etat, m: string) => fin(jouer(x, m))
  e = fin(e)
  for (let garde = 0; e.lieu !== 'village.poste' && !e.faits['mystere.resolu']; garde++) {
    if (garde > 12) throw new Error(`pas de chemin vers la poste depuis ${e.lieu}`)
    // Le plus court chemin de lieux ouverts vers la poste (largeur d'abord).
    const vus = new Map<string, string | null>([[e.lieu, null]]), file = [e]
    while (file.length && !vus.has('village.poste')) { const x = file.shift()!; for (const a of listActions(h, x, ctxDe(x))) if (a.type === 'aller' && !vus.has(a.vers)) { vus.set(a.vers, x.lieu); file.push({ ...x, lieu: a.vers }) } }
    let pas = 'village.poste'
    while (vus.get(pas) !== e.lieu) pas = vus.get(pas)!
    e = fin(aller(e, pas))
  }
  while (!e.joues['trois-pistes']) e = j(e, noms(e).find((x) => x.startsWith('au-tableau.'))!)
  if (!e.faits['meuble.pousse']) e = j(e, 'pousser-le-meuble')
  if (!e.faits['guet.fait']) {
    if (!e.faits['guet.prevu']) e = j(e, 'guetter-ce-soir')
    if (!e.joues['eteindre-la-lampe']) { e = fin(soir(e)); if (!e.joues['se-cacher']) e = j(e, 'se-cacher'); e = j(e, 'eteindre-la-lampe') }
    if (!e.joues['lire-la-troisieme-lettre']) e = j(e, 'lire-la-troisieme-lettre')
  }
  if (!e.faits['devine.portrait']) e = j(e, 'deviner.berenice')
  while (!e.faits['mystere.devine']) e = j(e, 'un-indice-pour-berenice')
  if (!e.faits['mystere.resolu']) { e = fin(aller(e, 'village.sous-la-poste', 'grottes.terrier')); if (!e.joues['le-brouillon']) e = j(e, 'le-brouillon') }
  return e
}

describe('aucune voie du pont n’est bloquée, et l’enfant qui touche à tout ne se coince jamais', () => {
  for (const q of TROIS) it(`${q} : finit l’enquête`, () => { expect(finir(MATINS[q]).faits['mystere.resolu']).toBe(true) })

  for (const q of TROIS) it(`${q} : au hasard, toujours quelque chose à faire, et l’enquête encore finissable`, () => {
    const vus = new Set<string>()
    for (const graine of [1, 2]) {
      let n = 0
      const e = wander(h, ctxDe(MATINS[q]), {
        depuis: MATINS[q], graine, coups: 500, jourMax: MATINS[q].jour + 4,
        voir: (x) => {
          const w = waiting(h, x, ctxDe(x))
          if (w && ['geste', 'choix'].includes(w.pas.t)) expect(w.reponses.length).toBeGreaterThan(0)
          if (!w) expect(listActions(h, x, ctxDe(x)).length).toBeGreaterThan(0)
          if (!w && ++n % 60 === 0) expect(finir(x).faits['mystere.resolu']).toBe(true)
        },
      })
      for (const m of Object.keys(e.joues)) vus.add(m)
    }
    expect([...vus].filter((m) => MOMENTS_MYSTERE.some((x) => x.id === m)).length).toBeGreaterThan(8)
  }, 60000)
})

describe('du mystère à la fête, dans la même partie', () => {
  const apresLaFete = (e: Etat) => jusqua(avancerLaFete(h, e, ctxDe(e), (x) => x.faits['fete.faite'] === true && !x.enCours))
  const ENQUETE = MOMENTS_MYSTERE.map((m) => m.id).filter((id) => /^(comparer|deviner|relire)\.|^(un-indice-pour-berenice|enquete-ou-horloge|le-dire-a-barnabe|margot-veut-savoir|c-est-un-secret|et-celui-la)$/.test(id))
  const plusDEnquete = (fin: Etat) => {
    expect(fin.lieu).toBe('village.poste')
    expect(noms(fin).filter((n) => ENQUETE.includes(n) || n === '→village.sous-la-poste')).toEqual([])
    expect(BUTS_MYSTERE.find((b) => b.lieu === fin.lieu && evalCondition(h, fin, ctxDe(fin), b.si))).toBeUndefined()
  }
  it('sans avoir deviné : la fête se finit, Mamie se dévoile, et l’on ne cherche plus personne', () => {
    plusDEnquete(apresLaFete(matin(guet(PISTES.meuble(MATINS.owl)))))
  })
  it('deviné mais jamais descendu : la fête se finit, et le tunnel ne rejoue pas un secret déjà dit', () => {
    plusDEnquete(apresLaFete(deviner(matin(guet(PISTES.meuble(MATINS.owl))))))
  })
  it('mystère fini : après la fête, le passage vers les grottes reste ouvert', () => {
    const fin = apresLaFete(aller(descendre(deviner(matin(guet(PISTES.meuble(MATINS.owl))))), 'village.sous-la-poste', 'village.poste'))
    expect(fin.faits['mystere.resolu']).toBe(true)
    expect(noms(fin)).toContain('→village.sous-la-poste')
  })
})

describe('guider : les buts, et ce qui se dit', () => {
  const but = (e: Etat) => BUTS_MYSTERE.find((b) => b.lieu === e.lieu && evalCondition(h, e, ctxDe(e), b.si))
  it('à chaque étape, là où l’enfant est, un but ; et un but qui montre un chemin montre un chemin ouvert', () => {
    const voir = (e: Etat, cle?: string) => {
      const b = but(e)
      expect(b, `aucun but à ${e.lieu}`).toBeDefined()
      if (cle) expect(b!.dit.cle).toBe(cle)
      if (b!.vers) expect(noms(e), b!.dit.cle).toContain(`→${b!.vers}`)
      return e
    }
    voir(MATINS.owl, 'MB7')
    voir(aller(MATINS.owl, 'village.place'), 'MB15')
    voir(aller(MATINS.owl, 'village.place', 'village.boulangerie'), 'MB4')
    voir(aller(MATINS.owl, 'village.place', 'port.quai', 'port.bout-du-quai'), 'MB6')
    let e = voir(PISTES.meuble(MATINS.owl), 'MB11')
    e = voir(faire(e, 'guetter-ce-soir', 'guetter'), 'MB8')
    e = voir(faire(e, 'se-cacher', 'sac'), 'MB9')
    e = voir(faire(e, 'eteindre-la-lampe', 'eteinte'), 'MB10')
    e = voir(faire(e, 'lire-la-troisieme-lettre', 'lue'), 'MB13')
    voir(aller(e, 'village.place'), 'MB16.village.place')
    e = voir(jouer(e, 'deviner.berenice'), 'MB12')
    e = voir(faire(faire(e, 'un-indice-pour-berenice', 'berenice-etoiles'), 'un-indice-pour-berenice', 'patte-violette'), 'MB14')
    e = voir(aller(e, 'village.sous-la-poste'), 'MB17')
    e = voir(aller(e, 'grottes.terrier'), 'MB18')
    e = voir(faire(e, 'le-brouillon', 'lu'), 'MB19.grottes.terrier')
    e = voir(aller(e, 'village.sous-la-poste', 'village.poste'), 'MB20')
    e = voir(faire(e, 'c-est-un-secret', 'secret'), 'MB21.village.poste')
    for (const v of ['village.sous-la-poste', 'grottes.terrier', 'grottes.galerie', 'foret.lisiere', 'foret.murmures']) e = voir(aller(e, v))
    e = voir(faire(e, 'poser-le-poeme', 'pose'), 'MB2')
    e = voir(faire(e, 'poeme-de-pepin', 'signer'))
    for (const v of ['foret.lisiere', 'grottes.galerie', 'grottes.terrier', 'village.sous-la-poste', 'village.poste', 'village.place']) e = voir(aller(e, v))
    voir(soir(e), 'MB24')
    voir(aller(e, 'village.boulangerie'), 'MB1')
  })

  it('chaque but a sa clé, et aucun ne dit un texte à lire', () => {
    const cles = BUTS_MYSTERE.map((b) => b.dit.cle)
    expect(new Set(cles).size).toBe(cles.length)
    for (const b of BUTS_MYSTERE) expect(mayBeSpoken(h, b.dit.texte), b.dit.texte).toBe(true)
  })

  it('jamais « faux », et personne n’est accusé', () => {
    const textes = MOMENTS_MYSTERE.flatMap((m) => m.pas.flatMap((p) => (p.t === 'dit' ? [p.texte] : p.t === 'geste' ? p.issues.flatMap((i) => (i.dit ? [i.dit.texte] : [])) : [])))
    expect(textes.filter((t) => /\bfaux\b|coupable|menteu|tromp/i.test(t))).toEqual([])
  })

  it('les trois longueurs portent les mêmes noms et les mêmes mots qui comptent', () => {
    for (const d of DEFIS_MYSTERE) for (const v of Object.values(d.versions)) for (const c of d.constantes!) expect(v!.texte!.toLowerCase()).toContain(c.toLowerCase())
  })
})
