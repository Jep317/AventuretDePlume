import { describe, expect, it } from 'vitest'
import { base, lieu } from '../epreuves/commun'
import { begin, leave, listActions, open, play, start, step, waiting } from '../noyau/actions'
import { newGame, repairGame } from '../noyau/etat'
import { deadEnds, explore, routes } from '../noyau/explorer'
import { finishMoment, playByStep, wander } from '../noyau/robot'
import { screenProblems, sceneOf } from '../noyau/scene'
import { dictatedWord, textToShow } from '../noyau/textes'
import type { Action, Contexte, Etat, Histoire } from '../noyau/types'
import { verify } from '../noyau/verificateur'
import { sanitizeGame } from '../sauvegarde'
import { parcelOf, type LettreDuJour } from '../socle/courrier'
import type { DicteeDuJeu } from '../socle/dictables'
import { DISTRIBUE, DU_JOUR, FAIT, mailKey, mailProblems, mailStatus, waitingIds, withMail, type Bureau, type Courrier } from './fiches'

/**
 * Les trois sortes de courrier, jouées par le moteur dans un tout petit monde
 * d'essai (trois lieux, trois habitants). Les lettres ne servent qu'aux tests :
 * aucune n'est un texte du jeu.
 */
const DICTEES: DicteeDuJeu[] = [
  { id: 'd1', words: [{ id: 'chat', text: 'chat' }, { id: 'il-y-a', text: 'il y a' }, { id: 'lune', text: 'lune' }] },
  { id: 'd2', words: [{ id: 'rue', text: 'rue' }, { id: 'jour', text: 'jour' }] },
]

function monde(): Histoire {
  const h = base('courrier-essai', [lieu('bureau', 'cour'), lieu('cour', 'bureau', 'quai'), lieu('quai', 'cour')])
  h.personnages = [
    { id: 'chef', nom: 'Chef', espece: 'essai', ou: { matin: 'bureau', 'apres-midi': 'bureau', soir: 'bureau' } },
    { id: 'ana', nom: 'Ana', espece: 'essai', ou: { matin: 'cour', 'apres-midi': 'cour', soir: 'quai' } },
    { id: 'bob', nom: 'Bob', espece: 'essai', ou: { matin: 'quai', 'apres-midi': 'quai', soir: 'quai' } },
    { id: 'heroine', nom: 'Héroïne', espece: 'essai' },
  ]
  h.elements = [
    { id: 'puits', lieu: 'cour', etats: [{ id: 'puits' }] },
    { id: 'banc', lieu: 'cour', etats: [{ id: 'banc' }] },
    { id: 'bitte', lieu: 'quai', etats: [{ id: 'bitte' }] },
  ]
  return h
}

const lettre = (id: string, texte: string, ...mots: string[]): LettreDuJour => {
  const m = mots.map((x) => ({ dictee: x.split('/')[0], mot: x.split('/')[1] }))
  return { id, dictees: [...new Set(m.map((x) => x.dictee))], mots: m, texte }
}

const COURRIER: Courrier[] = [
  { sorte: 'a-porter', lettre: lettre('l-ana', 'Lettre d’essai : le chat est dans la cour.', 'd1/chat'), pour: 'ana' },
  { sorte: 'petit-mot', lettre: lettre('n-puits', 'Mot d’essai : la lune, le soir, au puits.', 'd1/lune'), ou: 'cour', sur: 'puits', quand: ['soir'], leurres: ['banc', 'bitte'] },
  { sorte: 'colis', colis: parcelOf('c-d1', DICTEES[0]) },
  { sorte: 'petit-mot', lettre: lettre('n-bob', 'Mot d’essai : mercredi, un jour, dans la rue du quai.', 'd2/jour', 'd2/rue'), ou: 'quai', sur: 'bob', jour: 'mercredi' },
  { sorte: 'a-porter', lettre: lettre('l-bob', 'Lettre d’essai : il y a une rue au quai.', 'd1/il-y-a', 'd2/rue'), pour: 'bob' },
]
const BUREAU: Bureau = { lieu: 'bureau', ancre: 'chef', parJour: 3, tranche: 1 }
const h = withMail(monde(), COURRIER, BUREAU, DICTEES)
const TOUS = COURRIER.map((c) => (c.sorte === 'colis' ? c.colis.id : c.lettre.id))

const ctx: Contexte = { compagnon: 'essai', portes: [], outils: [] }
const jouer = (moment: string, branches: string[] = []): Action => ({ type: 'jouer', moment, branches })
const aller = (vers: string): Action => ({ type: 'aller', vers })
const suite = (depart: Etat, actions: Action[], c: Contexte = ctx, histoire = h) => actions.reduce((e, a) => play(histoire, e, c, a), depart)
const neuve = (c: Contexte = ctx, histoire = h) => start(histoire, newGame(histoire, 'essai', 1), c)
const jouables = (e: Etat, c: Contexte = ctx, histoire = h) => [...new Set(listActions(histoire, e, c).flatMap((a) => (a.type === 'jouer' ? [a.moment] : [])))].sort()
const etat = (e: Etat) => mailStatus(COURRIER, e.journal)
const tousFaits = (e: Etat) => etat(e).faits.length === TOUS.length

describe('courrier : les fiches fabriquées sont justes', () => {
  it('ce que le courrier demande est possible dans le monde', () => {
    expect(mailProblems(monde(), COURRIER, BUREAU)).toEqual([])
  })

  it('le vérificateur du moteur n’y trouve aucune erreur, et l’écran sait par où commencer chaque moment', () => {
    expect(verify(h, { compagnons: ['essai'], vestiaire: [] }).erreurs).toEqual([])
    expect(screenProblems(h)).toEqual([])
  })

  it('aucune réplique n’est inventée : tout ce qu’un personnage dirait est listé « à écrire »', () => {
    const manques = verify(h, { compagnons: ['essai'], vestiaire: [] }).manques.map((m) => m.quoi)
    expect(manques).toContain('ce qu’on voit et ce que dit Chef en donnant le courrier du jour')
    expect(manques).toContain('ce que fait et dit Ana en recevant la lettre l-ana')
    expect(manques).toContain('ce que dit Bob quand une lettre n’est pas pour lui (la lettre revient dans la sacoche)')
    expect(manques).toContain('ce qui se passe quand Plume fait ce que demande le petit mot n-puits')
    expect(manques).toContain('ce que devient le colis c-d1 une fois l’étiquette écrite')
    // Aucune réplique dite dans les fiches fabriquées.
    const fiches = withMail(monde(), COURRIER, BUREAU, DICTEES).moments
    expect(fiches.flatMap((m) => m.pas).some((p) => p.t === 'dit' || p.t === 'temps')).toBe(false)
  })

  it('un courrier impossible est refusé avant d’entrer dans les fiches', () => {
    const faux: Courrier[] = [
      { sorte: 'a-porter', lettre: lettre('x1', 'Essai.', 'd1/chat'), pour: 'inconnu' },
      { sorte: 'a-porter', lettre: lettre('x2', 'Essai.', 'd1/chat'), pour: 'heroine' },
      { sorte: 'petit-mot', lettre: lettre('x3', 'Essai.', 'd1/chat'), ou: 'quai', sur: 'puits' },
      { sorte: 'petit-mot', lettre: lettre('x4', 'Essai.', 'd1/chat'), ou: 'cour', sur: 'ana', quand: ['soir'] },
      { sorte: 'petit-mot', lettre: lettre('x5', 'Essai.', 'd1/chat'), ou: 'cour', sur: 'puits', jour: 'jeudredi', leurres: ['puits'] },
      { sorte: 'colis', colis: { id: 'x5', dictees: ['d1'], mots: [] } },
    ]
    expect(mailProblems(monde(), faux, BUREAU).map((p) => `${p.ou} : ${p.quoi}`)).toEqual([
      'courrier x1 : destinataire inconnu : inconnu',
      'courrier x2 : heroine n’a pas de lieu où le trouver (dans ce qui est livré)',
      'courrier x3 : puits n’est pas dans quai',
      'courrier x4 : ana n’est jamais dans cour au moment que dit le mot',
      'courrier x5 : jour inconnu : jeudredi',
      'courrier x5 : la bonne réponse est aussi dans les leurres',
      'courrier x5 : identifiant déjà pris',
      'courrier x5 : aucun mot à dicter',
    ])
  })
})

describe('courrier : l’arrivée du jour', () => {
  it('au bureau, le courrier du jour donne les trois premiers qui attendent, une fois par jour', () => {
    const depart = neuve()
    expect(jouables(depart)).toEqual([DU_JOUR])
    const jour1 = play(h, depart, ctx, jouer(DU_JOUR))
    // n-bob dit « mercredi » : il n'arrive que la veille, il laisse sa place au suivant.
    expect(etat(jour1).arrives).toEqual(['l-ana', 'n-puits', 'c-d1'])
    expect(jour1.sacoche).toEqual([mailKey('l-ana'), mailKey('n-puits')])
    expect(jouables(jour1)).not.toContain(DU_JOUR)
    // Le lendemain (mardi, veille du mercredi) : le reste arrive.
    const jour2 = suite(jour1, [{ type: 'dormir' }, jouer(DU_JOUR)])
    expect(etat(jour2).arrives).toEqual(['l-ana', 'n-puits', 'c-d1', 'n-bob', 'l-bob'])
    // Tout est arrivé : il n'y a plus de courrier du jour.
    expect(jouables(play(h, jour2, ctx, { type: 'dormir' }))).not.toContain(DU_JOUR)
  })

  it('la veille de son jour, le mot daté passe devant ceux qui peuvent attendre', () => {
    // Rien reçu le lundi : le mardi, cinq courriers attendent et trois arrivent. Le mot du mercredi en fait partie.
    const mardi = suite(neuve(), [{ type: 'dormir' }, jouer(DU_JOUR)])
    expect(etat(mardi).arrives).toEqual(['n-bob', 'l-ana', 'n-puits'])
  })

  it('un mot qui dit un jour attend la veille de ce jour', () => {
    const seul = withMail(monde(), [COURRIER[3]], BUREAU, DICTEES)
    const lundi = neuve(ctx, seul)
    expect(jouables(lundi, ctx, seul)).toEqual([])
    const mardi = play(seul, lundi, ctx, { type: 'dormir' })
    expect(jouables(mardi, ctx, seul)).toEqual([DU_JOUR])
  })

  it('l’ordre vient de l’enfant : ce que ses étoiles n’ouvrent pas n’arrive pas', () => {
    // Une étoile à la dictée 1 seulement : la lettre et le mot de la dictée 1 ; ni le colis (deux étoiles), ni ce qui touche à la dictée 2.
    const enfant: Contexte = { ...ctx, arrivages: waitingIds(COURRIER, { etoiles: { d1: 1 }, surete: { d1: { chat: 4, lune: 1 } } }) }
    expect(enfant.arrivages).toEqual(['n-puits', 'l-ana'])
    const jour1 = play(h, neuve(enfant), enfant, jouer(DU_JOUR))
    expect(etat(jour1).arrives).toEqual(['n-puits', 'l-ana'])
    expect(jouables(play(h, jour1, enfant, { type: 'dormir' }), enfant)).not.toContain(DU_JOUR)
    // Aucune étoile : aucun courrier, le moment n'est pas proposé.
    const sans: Contexte = { ...ctx, arrivages: waitingIds(COURRIER, { etoiles: {} }) }
    expect(jouables(neuve(sans), sans)).toEqual([])
  })

  it('ce qui est arrivé ne revient pas, même si l’ordre change entre deux visites', () => {
    const avant: Contexte = { ...ctx, arrivages: ['l-ana', 'l-bob'] }
    const jour1 = play(h, neuve(avant), avant, jouer(DU_JOUR))
    const apres: Contexte = { ...ctx, arrivages: ['l-bob', 'l-ana', 'c-d1', 'l-ana'] }
    const jour2 = suite(jour1, [{ type: 'dormir' }, jouer(DU_JOUR)], apres)
    expect(etat(jour2).arrives).toEqual(['l-ana', 'l-bob', 'c-d1'])
  })
})

describe('courrier : la lettre à porter', () => {
  const recu = play(h, neuve(), ctx, jouer(DU_JOUR))

  it('elle se remet à son destinataire, là où il se trouve', () => {
    const cour = play(h, recu, ctx, aller('cour'))
    expect(jouables(cour)).toContain('porter.l-ana')
    const remise = play(h, cour, ctx, jouer('porter.l-ana', ['remise']))
    expect(remise.sacoche).not.toContain(mailKey('l-ana'))
    expect(etat(remise).faits).toEqual(['l-ana'])
    // Le soir, Ana est au quai : c'est là qu'on la trouve.
    const soir = suite(recu, [{ type: 'attendre', jusqua: 'soir' }, aller('cour')])
    expect(jouables(soir)).not.toContain('porter.l-ana')
    expect(jouables(play(h, soir, ctx, aller('quai')))).toContain('porter.l-ana')
  })

  it('un autre habitant la refuse : rien ne change, la lettre reste dans la sacoche', () => {
    const quai = suite(recu, [aller('cour'), aller('quai')])
    expect(jouables(quai)).toContain('refuser.l-ana.bob')
    // D'un seul trait.
    expect(play(h, quai, ctx, jouer('refuser.l-ana.bob', ['pas-pour-moi']))).toEqual(quai)
    // Pas à pas, comme à l'écran : après le refus, l'enfant a de nouveau la main.
    const devant = begin(h, quai, ctx, jouer('refuser.l-ana.bob'))
    expect(waiting(h, devant, ctx)?.reponses).toEqual(['pas-pour-moi'])
    const apres = step(h, devant, ctx, 'pas-pour-moi')
    expect(apres).toEqual(quai)
    expect(waiting(h, apres, ctx)).toBeNull()
    // Reprendre une partie enregistrée devant un refus ne coince pas non plus.
    expect(finishMoment(h, devant, ctx)).toEqual(quai)
    expect(leave(h, devant, ctx)).toEqual(quai)
  })

  it('devant un habitant, l’écran propose toutes les lettres tenues, la bonne comme les autres', () => {
    const tout = suite(recu, [{ type: 'dormir' }, jouer(DU_JOUR), aller('cour'), aller('quai')])
    const surBob = sceneOf(h, tout, ctx).moments.filter((m) => m.ancre === 'bob').map((m) => m.id).sort()
    // Bob est aussi celui que nomme le petit mot du mercredi.
    expect(surBob).toEqual(['porter.l-bob', 'refuser.l-ana.bob', 'suivre.n-bob'])
  })
})

describe('courrier : le petit mot', () => {
  const recu = play(h, neuve(), ctx, jouer(DU_JOUR))

  it('au bon endroit et au bon moment, le geste fait ce que le mot demande', () => {
    const soir = suite(recu, [{ type: 'attendre', jusqua: 'soir' }, aller('cour')])
    const fait = play(h, soir, ctx, jouer('suivre.n-puits', ['fait']))
    expect(etat(fait).faits).toEqual(['n-puits'])
    expect(fait.sacoche).not.toContain(mailKey('n-puits'))
  })

  it('au bon endroit mais pas au bon moment, rien ne se passe et le mot reste', () => {
    const matin = play(h, recu, ctx, aller('cour'))
    const devant = begin(h, matin, ctx, jouer('suivre.n-puits'))
    expect(waiting(h, devant, ctx)?.reponses).toEqual(['pas-maintenant'])
    expect(step(h, devant, ctx, 'pas-maintenant')).toEqual(matin)
    expect(() => play(h, matin, ctx, jouer('suivre.n-puits', ['fait']))).toThrow()
  })

  it('ailleurs, les leurres se touchent aussi : il ne suffit pas de toucher ce qui s’allume', () => {
    const cour = suite(recu, [{ type: 'attendre', jusqua: 'soir' }, aller('cour')])
    expect(jouables(cour)).toEqual(expect.arrayContaining(['suivre.n-puits', 'chercher.n-puits.banc']))
    expect(play(h, cour, ctx, jouer('chercher.n-puits.banc', ['rien-ici']))).toEqual(cour)
    const quai = play(h, cour, ctx, aller('quai'))
    expect(jouables(quai)).toContain('chercher.n-puits.bitte')
  })

  it('un mot qui dit un jour se fait ce jour-là, auprès de celui qu’il nomme', () => {
    const mardi = suite(recu, [{ type: 'dormir' }, jouer(DU_JOUR), aller('cour'), aller('quai')])
    const devant = begin(h, mardi, ctx, jouer('suivre.n-bob'))
    expect(waiting(h, devant, ctx)?.reponses).toEqual(['pas-maintenant'])
    const mercredi = suite(mardi, [{ type: 'dormir' }])
    expect(etat(play(h, mercredi, ctx, jouer('suivre.n-bob', ['fait']))).faits).toEqual(['n-bob'])
  })
})

describe('courrier : le colis', () => {
  const recu = play(h, neuve(), ctx, jouer(DU_JOUR))

  it('il reste au bureau, où l’étiquette s’écrit sous la dictée', () => {
    expect(recu.sacoche).not.toContain(mailKey('c-d1'))
    expect(jouables(recu)).toContain('etiqueter.c-d1')
    const fait = play(h, recu, ctx, jouer('etiqueter.c-d1'))
    expect(etat(fait).faits).toEqual(['c-d1'])
    expect(jouables(fait)).not.toContain('etiqueter.c-d1')
  })

  it('le mot dicté est un mot de ses dictées, le moins sûr d’abord, en un seul mot', () => {
    // « jour » est le moins sûr de l'enfant, mais il n'est pas dans la dictée du colis ; « il y a » ne tient pas en un mot.
    const enfant: Contexte = { ...ctx, dictables: ['jour', 'lune', 'chat', 'rue'] }
    const devant = begin(h, play(h, neuve(enfant), enfant, jouer(DU_JOUR)), enfant, jouer('etiqueter.c-d1'))
    expect(dictatedWord(h, devant, mailKey('c-d1'))).toBe('lune')
    // Le mot ne change plus, même si la sûreté des mots a changé entre-temps.
    const plusTard: Contexte = { ...ctx, dictables: ['chat', 'lune'] }
    expect(dictatedWord(h, begin(h, leave(h, devant, enfant), plusTard, jouer('etiqueter.c-d1')), mailKey('c-d1'))).toBe('lune')
  })

  it('sans aucun mot à dicter pour ce colis, l’étiquette n’est pas proposée', () => {
    const enfant: Contexte = { ...ctx, dictables: ['jour', 'rue'] }
    const jour1 = play(h, neuve(enfant), enfant, jouer(DU_JOUR))
    expect(jouables(jour1, enfant)).not.toContain('etiqueter.c-d1')
  })
})

describe('courrier : une lettre reçue ne change plus', () => {
  it('son texte est gardé en toutes lettres dès l’arrivée, même si la fiche est réécrite ensuite', () => {
    const recu = play(h, neuve(), ctx, jouer(DU_JOUR))
    const avant = textToShow(h, recu, mailKey('l-ana'), 'P1')?.texte
    expect(avant).toBe('Lettre d’essai : le chat est dans la cour.')
    const reecrit = COURRIER.map((c) => (c.sorte === 'a-porter' && c.lettre.id === 'l-ana' ? { ...c, lettre: { ...c.lettre, texte: 'Un autre texte.' } } : c))
    const h2 = withMail(monde(), reecrit, BUREAU, DICTEES)
    expect(textToShow(h2, recu, mailKey('l-ana'), 'P3')?.texte).toBe(avant)
    // Une lettre pas encore arrivée prend le nouveau texte.
    expect(textToShow(h2, neuve(ctx, h2), mailKey('l-ana'), 'P1')?.texte).toBe('Un autre texte.')
  })

  it('une partie enregistrée avec du courrier se relit telle quelle', () => {
    const partie = suite(neuve(), [jouer(DU_JOUR), aller('cour'), jouer('porter.l-ana', ['remise'])])
    const relue = sanitizeGame(JSON.parse(JSON.stringify(partie)))
    expect(relue).toEqual(partie)
    expect(repairGame(h, relue as Etat)).toEqual({ etat: partie, corrections: [] })
  })

  it('une lettre retirée des fiches ne coince pas la partie : elle sort de la sacoche, le reste continue', () => {
    const partie = play(h, neuve(), ctx, jouer(DU_JOUR))
    const h2 = withMail(monde(), COURRIER.slice(1), BUREAU, DICTEES)
    const { etat: reparee, corrections } = repairGame(h2, partie)
    expect(corrections).toEqual([`objet inconnu retiré : ${mailKey('l-ana')}`])
    expect(reparee.sacoche).toEqual([mailKey('n-puits')])
    expect(jouables(open(h2, reparee, ctx), ctx, h2)).toContain('etiqueter.c-d1')
  })
})

describe('courrier : le robot-joueur', () => {
  // Du lundi au jeudi : le mot du mercredi arrive mardi et se fait mercredi.
  const JOURS = 4
  const parcours = explore(h, ctx, { jourMax: JOURS, limite: 400_000 })

  it('le parcours complet est allé au bout', () => {
    expect(parcours.coupe).toBe(false)
  })

  it('aucune impasse : jusqu’au mardi soir, tout le courrier peut encore être fait avant jeudi', () => {
    expect(parcours.etats.size).toBeGreaterThan(1000)
    expect(deadEnds(parcours, tousFaits, 2)).toEqual([])
  })

  it('un enfant qui ne passe pas au bureau la veille reçoit le mot daté la semaine suivante : rien n’est perdu', () => {
    // Lundi : trois courriers. Mardi, pas de passage au bureau. Mercredi : le reste, sauf le mot du mercredi.
    const mercredi = suite(neuve(), [jouer(DU_JOUR), { type: 'dormir' }, { type: 'dormir' }, jouer(DU_JOUR)])
    expect(etat(mercredi).arrives).toEqual(['l-ana', 'n-puits', 'c-d1', 'l-bob'])
    // Du jeudi au lundi suivant : pas de courrier. Le mardi suivant, le mot arrive.
    let e = mercredi
    for (let n = 0; n < 5; n++) {
      e = play(h, e, ctx, { type: 'dormir' })
      expect(jouables(e)).not.toContain(DU_JOUR)
    }
    const mardi = suite(e, [{ type: 'dormir' }, jouer(DU_JOUR)])
    expect(mardi.jour).toBe(9)
    expect(etat(mardi).arrives).toContain('n-bob')
  })

  it('le chemin le plus court, joué pas à pas comme à l’écran, donne la même partie que d’un seul trait', () => {
    const chemin = routes(parcours).vers(tousFaits)
    expect(chemin).not.toBeNull()
    let pas = open(h, newGame(h, 'essai', 1), ctx)
    let trait = neuve()
    for (const a of chemin ?? []) {
      pas = playByStep(h, pas, ctx, a)
      trait = play(h, trait, ctx, a)
    }
    expect(tousFaits(pas)).toBe(true)
    expect(pas).toEqual(trait)
    // Une seule distribution par jour, et chaque courrier fait une seule fois.
    const evenements = pas.journal.flatMap((e) => e.evenements.map((ev) => `${e.jour}:${ev.id}`))
    expect(evenements.filter((x) => x.endsWith(DISTRIBUE))).toEqual([`1:${DISTRIBUE}`, `2:${DISTRIBUE}`])
    expect(evenements.filter((x) => x.endsWith(FAIT))).toHaveLength(TOUS.length)
  })

  it('un enfant qui touche à tout (refus, départs en plein moment) ne se coince jamais et ne perd rien', () => {
    for (let graine = 1; graine <= 25; graine++) {
      let avant = 0
      wander(h, ctx, {
        graine,
        coups: 300,
        jourMax: JOURS,
        voir: (e) => {
          // Le journal ne fait que grandir, et une lettre ne disparaît de la sacoche que si elle est faite.
          expect(e.journal.length).toBeGreaterThanOrEqual(avant)
          avant = e.journal.length
          const { arrives, faits } = etat(e)
          for (const id of arrives) {
            const colis = id === 'c-d1'
            const enCours = e.enCours?.entree.evenements.some((ev) => ev.id === FAIT && ev.avec?.courrier === id)
            if (!colis && !faits.includes(id) && !enCours) expect(e.sacoche).toContain(mailKey(id))
          }
          expect(new Set(faits).size).toBe(faits.length)
          if (!e.enCours) expect(listActions(h, e, ctx).length).toBeGreaterThan(0)
        },
      })
    }
  })
})

describe('le vérificateur : les règles nouvelles du courrier', () => {
  const jeu = { compagnons: ['essai'], vestiaire: [] }
  const erreurs = (change: (x: Histoire) => void) => {
    const x = structuredClone(h)
    change(x)
    return verify(x, jeu).erreurs.map((e) => e.quoi)
  }
  const momentDe = (x: Histoire, id: string) => x.moments.find((m) => m.id === id) as Histoire['moments'][number]

  it('un refus est le seul geste d’un moment répétable', () => {
    expect(erreurs((x) => { momentDe(x, 'refuser.l-ana.bob').fois = 'une' })).toContain('aucune issue ne fait avancer : un refus est le dernier pas d’un moment répétable, qui ne fait rien d’autre')
    expect(erreurs((x) => { momentDe(x, 'refuser.l-ana.bob').pas.push({ t: 'a-ecrire', quoi: 'jamais montré' }) })).toContain('aucune issue ne fait avancer : un refus est le dernier pas d’un moment répétable, qui ne fait rien d’autre')
  })

  it('seul le destinataire fait avancer une lettre à porter', () => {
    expect(
      erreurs((x) => {
        const p = momentDe(x, 'refuser.l-ana.bob').pas[0]
        if (p.t === 'geste') p.issues = [{ id: 'prise', effets: [{ retirer: mailKey('l-ana') }] }]
      }),
    ).toContain('bob n’est pas la bonne réponse du défi courrier.l-ana : il ne peut que refuser')
    expect(erreurs((x) => { x.moments = x.moments.filter((m) => m.id !== 'porter.l-ana') })).toContain('aucun geste ne permet de remettre à ana')
  })

  it('des arrivages sans personne pour les distribuer, un jour inconnu, un texte gardé d’un défi inconnu', () => {
    expect(erreurs((x) => { x.moments = x.moments.filter((m) => m.id !== DU_JOUR) })).toContain('aucun moment ne les distribue')
    expect(erreurs((x) => { (x.arrivages ?? [])[0].si = { jour: ['jeudredi'] } })).toContain('nom de jour inconnu : jeudredi')
    expect(erreurs((x) => { (x.arrivages ?? [])[0].effets.push({ figer: 'inconnu' }) })).toContain('défi inconnu : inconnu')
    expect(erreurs((x) => { (x.arrivages ?? [])[0].effets.push({ distribuer: 1 }) })).toContain('un arrivage ne distribue pas d’autres arrivages')
    expect(erreurs((x) => { x.objets[0].defi = 'inconnu' })).toContain('défi inconnu : inconnu')
  })

  it('une histoire sans arrivage ne peut ni en distribuer ni en attendre', () => {
    const x = monde()
    x.moments.push({ id: 'm', tranche: 1, lieu: 'bureau', fois: 'repetable', si: { arrivage: true }, pas: [{ t: 'effets', effets: [{ distribuer: 2 }] }] })
    const quoi = verify(x, jeu).erreurs.map((e) => e.quoi)
    expect(quoi).toContain('attend un arrivage, mais l’histoire n’en a aucun')
    expect(quoi).toContain('distribue des arrivages, mais l’histoire n’en a aucun')
  })
})
