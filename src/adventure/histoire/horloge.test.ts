import { describe, expect, it } from 'vitest'
import { begin, listActions, play, step, waiting } from '../noyau/actions'
import { issueForValue, issueInOrder, type Geste } from '../noyau/gestes'
import { factValue, hasCapacity, viewValue } from '../noyau/etat'
import type { Contexte, Etat } from '../noyau/types'
import { finishMoment } from '../noyau/robot'
import { MOMENTS_FETE } from './fete'
import { avancerLaFete } from './fete-partie'
import { BUTS_HORLOGE, butDeLHorloge, DEFIS_HORLOGE, FACONS, GESTES_DE_LA_NOTICE, MOMENTS_HORLOGE, type Facon } from './horloge'
import { allerA, contexte, suivreLesButs } from './horloge-joueur'
import { AVENTURE as h } from './index'
import avant from './parties-types/horloge/avant-l-horloge-2026-12-24.json'

/**
 * Le chapitre « L'horloge détraquée » (lot HM, 24/12) : l'heure vraie le matin, les quatre façons d'avoir la roue selon
 * la voie de la rivière et la mascotte, les trois gestes dans l'ordre, la mise à l'heure l'après-midi, l'heure de la fête.
 * On part de vraies parties, toutes à la poste après la journée « Là-haut ».
 */
const PARTIES = avant.parties as unknown as Record<string, Etat>
/** La mascotte qui a joué chaque voie (parties-types-horloge.test.ts dit comment). */
const VOIES = { 'voie A (barrage ouvert)': 'owl', 'voie B (barrage fermé)': 'dino', 'la passe': 'fox', 'par les grottes': 'dragon', 'Boulon, voie B': 'robot' }

const jusqua = (e: Etat, ctx: Contexte) => { while (waiting(h, e, ctx) && !['geste', 'choix'].includes(waiting(h, e, ctx)!.pas.t)) e = step(h, e, ctx); return e }
const moments = (e: Etat, ctx: Contexte) => [...new Set(listActions(h, e, ctx).flatMap((a) => (a.type === 'jouer' ? [a.moment] : [])))]
const jouer = (e: Etat, ctx: Contexte, moment: string) => jusqua(begin(h, e, ctx, { type: 'jouer', moment, branches: [] }), ctx)
const repondre = (e: Etat, ctx: Contexte, issue: string) => jusqua(step(h, e, ctx, issue), ctx)
const depart = (c: string) => structuredClone(PARTIES[c])
const jusquAuBut = (c: string, but: string, facon: Facon = 'commande') => {
  const ctx = contexte(c)
  return { ctx, e: suivreLesButs(depart(c), ctx, facon, { arret: (x) => butDeLHorloge(h, x, ctx)?.id === but }) }
}
/** Les boutons que Hector propose. */
const boutons = (c: string) => {
  const { ctx, e } = jusquAuBut(c, 'qui-a-une-roue')
  return listActions(h, allerA(e, ctx, 'village.gare'), ctx).flatMap((a) => (a.type === 'jouer' && a.moment === 'qui-a-une-roue' ? a.branches : []))
}

describe('l’horloge : le chapitre se joue de bout en bout, en suivant seulement les buts dits', () => {
  for (const [voie, c] of Object.entries(VOIES)) {
    for (const facon of FACONS) {
      const ctx = contexte(c)
      // Augustin n'a une roue libre que si les castors ont fermé le barrage ; seul Boulon redresse la vieille roue.
      const possible = facon === 'augustin' ? viewValue(h, PARTIES[c], ctx, 'roue-de-rechange') === 'libre' : facon === 'boulon' ? c === 'robot' : true
      if (!possible) continue
      it(`${voie}, la roue : ${facon}`, () => {
        const suivis: string[] = []
        const e = suivreLesButs(depart(c), ctx, facon, { suivis })
        expect(e.joues['la-reponse-d-anatole']).toBe(1)
        expect(e.faits['fete.heure']).toBe(true)
        expect(e.faits['horloge.roue']).toBe({ augustin: 'augustin', ecureuils: 'bois', commande: 'achetee', boulon: 'boulon' }[facon])
        // La roue en bois retarde : les autres non.
        expect(e.faits['horloge.etat']).toBe(facon === 'ecureuils' ? 'lente' : 'juste')
        expect(viewValue(h, e, ctx, 'horloge.cadran')).toBe(facon === 'ecureuils' ? 'lente' : 'juste')
        expect([e.lieu, e.moment]).toEqual(['village.gare', 'apres-midi'])
        // Rien ne traîne dans la sacoche.
        expect(e.sacoche).not.toContain('roue-d-horloge')
        expect(e.sacoche).not.toContain('notice-recopiee')
        expect(suivis).toContain('remonter')
      })
    }
  }

  it('au plus une nuit : commencée le matin, la journée suffit, train de 4 heures compris', () => {
    const e = suivreLesButs(depart('dino'), contexte('dino'), 'commande')
    expect(e.jour).toBe(PARTIES.dino.jour)
  })
})

describe('l’horloge : les façons proposées par Hector', () => {
  it('Augustin seulement si sa roue de rechange est libre ; Boulon seulement si c’est lui qui joue', () => {
    expect(boutons('owl')).toEqual(['ecureuils', 'commande'])
    expect(boutons('dragon')).toEqual(['ecureuils', 'commande'])
    expect(boutons('dino')).toEqual(['augustin', 'ecureuils', 'commande'])
    expect(boutons('robot')).toEqual(['augustin', 'ecureuils', 'commande', 'boulon'])
  })

  it('le choix ne ferme rien : on dit Augustin, on passe chez les écureuils, la roue est à nous', () => {
    const { ctx, e } = jusquAuBut('dino', 'chez-augustin', 'augustin')
    let x = allerA(e, ctx, 'riviere.berge-aux-saules')
    x = repondre(jouer(x, ctx, 'les-roues-des-ecureuils'), ctx, 'douze-dents')
    expect(x.faits['horloge.roue']).toBe('bois')
    // Et Augustin ne propose plus la sienne.
    expect(moments(allerA(x, ctx, 'riviere.rive-ouest'), ctx)).not.toContain('la-roue-d-augustin')
  })

  it('une fois la roue commandée, on ne la cherche plus ailleurs ; elle n’arrive qu’avec le train', () => {
    const { ctx, e } = jusquAuBut('robot', 'les-colis')
    expect(e.moment).toBe('matin')
    expect(moments(e, ctx)).toEqual([])
    expect(moments(allerA(e, ctx, 'village.tour-de-l-horloge'), ctx)).not.toContain('boulon-redresse-la-roue')
    // Le jeu propose d'attendre, avec le nom du train.
    const attente = listActions(h, e, ctx).find((a) => a.type === 'attendre')
    expect(attente).toMatchObject({ type: 'attendre', jusqua: 'train-de-4-heures' })
    expect(moments(play(h, e, ctx, attente!), ctx)).toContain('les-trois-colis')
  })

  it('sans Boulon, la vieille roue ne propose rien', () => {
    expect(hasCapacity(h, PARTIES.robot, contexte('robot'), 'redresser-une-roue')).toBe(true)
    const { ctx, e } = jusquAuBut('owl', 'qui-a-une-roue')
    expect(moments(allerA(e, ctx, 'village.tour-de-l-horloge'), ctx)).toEqual([])
  })
})

describe('l’horloge : lire pour réussir', () => {
  const geste = (e: Etat, ctx: Contexte) => waiting(h, e, ctx)!.pas as Geste
  it('la montre d’Hector avance : 10 heures recopiées, ou 11 heures, c’est l’aide ; 9 heures ouvre la tour', () => {
    const { ctx, e } = jusquAuBut('dino', 'heure-vraie')
    expect(listActions(h, e, ctx)).not.toContainEqual({ type: 'aller', vers: 'village.tour-de-l-horloge' })
    const x = jouer(e, ctx, 'l-heure-vraie')
    for (const faux of ['10:00', '11:00', '12:45']) expect(issueForValue(h, geste(x, ctx), faux)).toBe('autre-heure')
    const aide = repondre(x, ctx, 'autre-heure')
    expect(aide.faits['heure.vraie']).not.toBe(true)
    expect(waiting(h, aide, ctx)).toMatchObject({ moment: { id: 'l-heure-vraie' }, aides: 1 })
    expect(issueForValue(h, geste(aide, ctx), '09:00')).toBe('neuf-heures')
    const juste = repondre(aide, ctx, 'neuf-heures')
    expect(listActions(h, juste, ctx)).toContainEqual({ type: 'aller', vers: 'village.tour-de-l-horloge' })
  })

  it('les trois gestes de la notice, dans l’ordre seulement ; ce qui est fait reste fait', () => {
    const { ctx, e } = jusquAuBut('robot', 'remonter', 'boulon')
    let x = allerA(e, ctx, 'village.tour-de-l-horloge')
    GESTES_DE_LA_NOTICE.forEach((bon, rang) => {
      x = jouer(x, ctx, 'remonter-l-horloge')
      const autres = GESTES_DE_LA_NOTICE.filter((g) => g !== bon)
      for (const g of autres) expect(issueInOrder(h, x, geste(x, ctx), g)).toBe('pas-encore')
      x = repondre(x, ctx, 'pas-encore')
      expect(x.faits['horloge.remontage'] ?? 0).toBe(rang)
      x = repondre(x, ctx, issueInOrder(h, x, geste(x, ctx), bon))
      expect(x.faits['horloge.remontage']).toBe(rang + 1)
    })
    expect(x.joues['tic-tac']).toBe(1)
    expect(moments(x, ctx)).not.toContain('remonter-l-horloge')
  })

  it('l’après-midi, la montre dit 5 heures : 5 heures et 9 heures sont l’aide, 4 heures répare l’horloge', () => {
    const { ctx, e } = jusquAuBut('dino', 'a-l-heure', 'augustin')
    const x = jouer(allerA(e, ctx, 'village.tour-de-l-horloge'), ctx, 'mettre-l-horloge-a-l-heure')
    for (const faux of ['17:00', '18:00', '09:00']) expect(issueForValue(h, geste(x, ctx), faux)).toBe('autre-heure')
    expect(issueForValue(h, geste(x, ctx), '16:00')).toBe('quatre-heures')
    expect(factValue(h, repondre(x, ctx, 'autre-heure'), 'horloge.etat')).toBe('arretee')
  })

  it('la notice recopiée se relit loin de la tour, jusqu’à la fin', () => {
    const { ctx, e } = jusquAuBut('dino', 'chez-les-ecureuils', 'ecureuils')
    expect(e.sacoche).toContain('notice-recopiee')
    expect(h.objets.find((o) => o.id === 'notice-recopiee')?.defi).toBe('notice-de-l-horloge')
    // Une mauvaise roue ne se garde pas.
    const x = repondre(jouer(allerA(e, ctx, 'riviere.berge-aux-saules'), ctx, 'les-roues-des-ecureuils'), ctx, 'dix-dents')
    expect([factValue(h, x, 'horloge.roue'), x.sacoche.includes('roue-d-horloge')]).toEqual(['aucune', false])
  })

  it('aucune voix ne souffle une réponse : ni « douze », ni le prix, ni l’heure avant qu’elle soit trouvée', () => {
    const dits = MOMENTS_HORLOGE.flatMap((m) => m.pas.flatMap((p) => (p.t === 'dit' ? [{ m: m.id, x: p.texte }] : p.t === 'geste' ? p.issues.flatMap((i) => (i.dit ? [{ m: m.id, x: i.dit.texte }] : [])) : [])))
    dits.push(...BUTS_HORLOGE.map((b) => ({ m: `but ${b.id}`, x: b.dit.texte })))
    expect(dits.filter((d) => /douze|quatre heures|cinq heures|huit heures|manivelle|vélo/i.test(d.x))).toEqual([])
    // « Neuf heures ! » est dit après la réussite.
    expect(dits.filter((d) => /neuf heures/i.test(d.x)).map((d) => d.x)).toEqual(['Neuf heures ! Voilà l’heure vraie. Merci bien, Plume.'])
  })

  it('les textes à lire tiennent les trois niveaux, et la notice a les trois gestes', () => {
    for (const d of DEFIS_HORLOGE) expect(Object.keys(d.versions)).toEqual(['P1', 'P3', 'P5'])
    expect(DEFIS_HORLOGE.find((d) => d.id === 'notice-de-l-horloge')?.versions?.P1?.texte?.split('\n')).toHaveLength(1 + GESTES_DE_LA_NOTICE.length)
  })
})

describe('l’horloge : le temps de la journée ne piège jamais', () => {
  it('arrivé le soir : Hector dit que c’est pour demain matin, et l’on peut dormir', () => {
    const ctx = contexte('owl')
    expect(PARTIES.owl.moment).toBe('soir')
    let e = allerA(jusqua(depart('owl'), ctx), ctx, 'village.gare')
    expect(butDeLHorloge(h, e, ctx)?.id).toBe('demain-matin')
    expect(moments(e, ctx)).toEqual(['l-heure-demain-matin'])
    e = play(h, e, ctx, { type: 'jouer', moment: 'l-heure-demain-matin', branches: ['dormir'] })
    expect(e.moment).toBe('matin')
    expect(butDeLHorloge(h, e, ctx)?.id).toBe('parler-a-hector')
  })

  it('horloge remontée le matin : on la met à l’heure l’après-midi, et le but le dit', () => {
    const { ctx, e } = jusquAuBut('robot', 'cet-apres-midi', 'boulon')
    expect(e.moment).toBe('matin')
    const x = allerA(e, ctx, 'village.tour-de-l-horloge')
    expect(moments(x, ctx)).toEqual([])
    expect(listActions(h, x, ctx).some((a) => a.type === 'attendre')).toBe(true)
  })
})

describe('l’horloge laissée : le chapitre est facultatif', () => {
  it('la gare n’ouvre qu’après la journée là-haut', () => {
    const e = { ...depart('dino'), lieu: 'village.rue-de-mirabou' }
    const tot = { ...e, journal: e.journal.filter((x) => !x.evenements.some((v) => v.id === 'la-haut.fini')) }
    const gare = (x: Etat) => listActions(h, x, contexte('dino')).some((a) => a.type === 'aller' && a.vers === 'village.gare')
    expect([gare(tot), gare(e)]).toEqual([false, true])
  })

  it('rien, hors du chapitre et de la fête, ne dépend de l’horloge', () => {
    // Le mystère (lot EM) ne dit « l'horloge ne marche plus » et ne propose d'aller la voir que tant qu'elle est arrêtée.
    const EN_PARLENT = ['trois-pistes', 'enquete-ou-horloge']
    const autres = h.moments.filter((m) => !MOMENTS_HORLOGE.includes(m) && !MOMENTS_FETE.includes(m))
    expect(autres.filter((m) => /"(fait|vue|mettre|ajouter)":"(horloge\.[a-z-]+|heure\.vraie|fete\.heure)"/.test(JSON.stringify([m.si, m.quand, m.pas]))).map((m) => m.id)).toEqual(EN_PARLENT)
  })

  for (const but of ['parler-a-hector', 'la-notice', 'qui-a-une-roue', 'les-colis', 'remonter', 'a-l-heure']) {
    it(`quittée au but « ${but} », une nuit passe, elle se reprend et se finit`, () => {
      const { ctx, e } = jusquAuBut('dragon', but)
      const loin = play(h, allerA(e, ctx, 'port.quai'), ctx, { type: 'dormir' })
      expect(factValue(h, loin, 'horloge.etat')).toBe('arretee')
      expect(suivreLesButs(loin, ctx, 'commande').faits['fete.heure']).toBe(true)
    })
  }

  it('partir préparer la fête sans réparer se retient ; réparée, rien ne s’écrit', () => {
    const ctx = contexte('dino')
    /** La fête commencée au matin, à la poste ; Barnabé demande une fois si l'on part quand même. */
    const commencer = (e: Etat) => {
      let x = avancerLaFete(h, { ...e, lieu: 'village.poste', moment: 'matin', faits: { ...e.faits, 'guet.fait': true } }, ctx, (y) => y.faits['fete.etape'] === 'preparatifs')
      x = finishMoment(h, x, ctx)
      return x
    }
    expect(factValue(h, commencer(depart('dino')), 'horloge.laissee')).toBe(true)
    expect(factValue(h, commencer(suivreLesButs(depart('dino'), ctx, 'augustin')), 'horloge.laissee')).toBe(false)
  })

  it('réparée après la fête : le chapitre finit au pain doré, sans la réponse d’Anatole', () => {
    const apres = depart('dino')
    const e = suivreLesButs({ ...apres, faits: { ...apres.faits, 'horloge.laissee': true, 'fete.faite': true } }, contexte('dino'), 'ecureuils')
    expect([e.faits['horloge.etat'], e.joues['mirabou-a-l-heure'], e.joues['la-reponse-d-anatole']]).toEqual(['lente', 1, undefined])
  })
})
