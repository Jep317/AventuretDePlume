import { describe, expect, it } from 'vitest'
import { COMPANIONS } from '../../data/companions'
import { ITEMS } from '../../data/wardrobe'
import { listActions, open, play, start, waiting } from '../noyau/actions'
import { newGame, repairGame } from '../noyau/etat'
import { canReach, companionClasses, deadEnds, explore, routes, stateKey, summaryOf } from '../noyau/explorer'
import { playByStep, playOn, wander } from '../noyau/robot'
import { upToTranche } from '../noyau/tranche'
import type { Action, Contexte, Etat } from '../noyau/types'
import { verify } from '../noyau/verificateur'
import { sanitizeGame } from '../sauvegarde'
import { AVENTURE } from './index'
import { LETTRES } from './monde'

/**
 * Le robot-joueur sur le prologue seul (la première tranche livrée).
 * Promesse de l'étape 3 : le prologue se termine avec chaque compagnon et
 * chaque choix de 5 lettres parmi 8, sans impasse.
 */
const h = upToTranche(AVENTURE, 1)
const COMPAGNONS = COMPANIONS.map((c) => c.id)
const ctxOf = (compagnon: string): Contexte => ({ compagnon, portes: [], outils: [] })
const fini = (e: Etat) => e.faits.prologue === 'fini'
/** Au soir du prologue, il ne reste qu'à trouver l'auberge : y dormir mène au lendemain, que le parcours n'explore pas quand
 *  c'est déjà son dernier jour. Un test à part vérifie que de là, la porte de l'auberge s'ouvre toujours. */
const auSoir = (e: Etat) => fini(e) || !!e.joues['fin-du-prologue']
const LES_HUIT = [...Object.keys(LETTRES), 'lettre-recette', 'lettre.l7', 'lettre.l8'].filter((x, i, a) => a.indexOf(x) === i).sort()
const livrees = (e: Etat) => [...new Set(e.journal.flatMap((x) => x.evenements).filter((x) => x.id === 'lettre.livree').map((x) => x.avec?.lettre ?? ''))].sort()

/** Tous les choix de `n` éléments parmi une liste. */
function choix<T>(liste: T[], n: number): T[][] {
  if (n === 0) return [[]]
  if (liste.length < n) return []
  const [premier, ...reste] = liste
  return [...choix(reste, n - 1).map((c) => [premier, ...c]), ...choix(reste, n)]
}

// Le parcours complet est long à calculer : il est fait une fois, pour tous les tests du fichier.
const JOURS = 2
const groupes = companionClasses(h, COMPAGNONS)
const temoin = groupes[0][0]
const parcours = explore(h, ctxOf(temoin), { compagnon: temoin, jourMax: JOURS, limite: 600_000 })
const chemins = routes(parcours)

describe('le prologue seul : ce qui est livré en premier se suffit', () => {
  it('le vérificateur passe sur la première tranche prise seule', () => {
    const jeu = { compagnons: COMPAGNONS, vestiaire: ITEMS.map((i) => i.id) }
    expect(verify(h, { ...jeu, entiere: AVENTURE }).erreurs).toEqual([])
    // Sans dire que la suite existe, le début seul parle de faits que personne n'écrit encore (le pont réparé, la passerelle).
    expect(verify(h, jeu).erreurs.length).toBeGreaterThan(0)
  })

  it('huit lettres à porter', () => {
    expect(LES_HUIT).toEqual(['lettre-recette', 'lettre.l1', 'lettre.l2', 'lettre.l3', 'lettre.l4', 'lettre.l5', 'lettre.l7', 'lettre.l8'])
  })

  it('dans le prologue, aucun compagnon ne change ce qui est possible : un seul parcours vaut pour tous', () => {
    expect(groupes).toEqual([COMPAGNONS])
    // Dans toute l'aventure, Gribouille (porter lourd) fait une différence. Pistache (éclairer) n'en fait plus depuis le
    // lot RM (21/12) : seule Mamie Bérénice guide dans la galerie, le compagnon qui éclaire viendra plus tard.
    // Boulon (redresser une roue) en fait une dans l'horloge détraquée (lot HM, 24/12).
    expect(companionClasses(AVENTURE, COMPAGNONS).map((g) => g.length).sort()).toEqual([1, 1, COMPAGNONS.length - 2])
  })
})

describe('robot-joueur : parcours complet du prologue, deux jours, mauvaises réponses comprises', () => {
  it('le parcours est entier', () => {
    expect(parcours.coupe).toBe(false)
    expect(parcours.etats.size).toBeGreaterThan(100_000)
  })

  it('aucune impasse : de partout, même après une nuit, le prologue peut encore se finir', () => {
    expect(deadEnds(parcours, auSoir, JOURS)).toHaveLength(0)
  })

  it('le soir, sur la place, la porte de l’auberge finit toujours le prologue', () => {
    const ctx = ctxOf(temoin)
    const soirs = [...parcours.etats.values()].filter((e) => auSoir(e) && !fini(e) && !e.enCours && e.lieu === 'village.place')
    expect(soirs.length).toBeGreaterThan(0)
    expect(soirs.filter((e) => !listActions(h, e, ctx).some((a) => a.type === 'jouer' && a.moment === 'a-l-auberge'))).toHaveLength(0)
    expect(fini(play(h, soirs[0], ctx, { type: 'jouer', moment: 'a-l-auberge', branches: ['trouvee'] }))).toBe(true)
  })

  it('le prologue se finit avec chaque choix de 5 lettres parmi 8, et aussi avec 6, 7 ou 8 lettres', () => {
    const fins = new Set<string>()
    for (const e of parcours.etats.values()) if (fini(e)) fins.add(livrees(e).join(' '))
    const attendues = [5, 6, 7, 8].flatMap((n) => choix(LES_HUIT, n)).map((c) => c.join(' '))
    expect(attendues).toHaveLength(56 + 28 + 8 + 1)
    expect([...fins].sort()).toEqual(attendues.sort())
  })

  it('jamais moins de 5 lettres livrées à la fin du prologue', () => {
    for (const e of parcours.etats.values()) if (fini(e)) expect(livrees(e).length).toBeGreaterThanOrEqual(5)
  })
})

describe('robot-joueur : chaque compagnon, chaque choix de 5 lettres, joué comme à l’écran', () => {
  const cinq = choix(LES_HUIT, 5)
  const routesDe = cinq.map((c) => ({ lettres: c, actions: chemins.vers((e) => fini(e) && livrees(e).join(' ') === c.join(' ')) }))

  it('un chemin existe pour chacun des 56 choix', () => {
    expect(routesDe.filter((r) => !r.actions).map((r) => r.lettres)).toEqual([])
  })

  for (const compagnon of COMPAGNONS) {
    it(`${compagnon} : les 56 parties se finissent, pas à pas comme d’un seul trait`, () => {
      const ctx = ctxOf(compagnon)
      for (const r of routesDe) {
        let trait = start(h, newGame(h, compagnon, 1), ctx)
        let pas = open(h, newGame(h, compagnon, 1), ctx)
        // L'arrivée se lance toute seule : à l'écran, l'enfant la suit jusqu'au bout.
        expect(waiting(h, pas, ctx)?.moment.id).toBe('arrivee')
        pas = playOn(h, pas, ctx)
        for (const a of r.actions ?? []) {
          trait = play(h, trait, ctx, a)
          pas = playByStep(h, pas, ctx, a)
        }
        expect(fini(pas)).toBe(true)
        expect(livrees(pas)).toEqual(r.lettres)
        expect(pas).toEqual(trait)
      }
    })
  }
})

describe('robot-joueur : au hasard, comme un enfant qui touche à tout', () => {
  const resume = summaryOf(h)
  const encoreFinissable = canReach(parcours, auSoir)

  it('jamais coincé, toujours une partie saine, et le prologue reste finissable après chaque coup', () => {
    let momentsQuittes = 0
    let aides = 0
    for (const [i, compagnon] of COMPAGNONS.entries()) {
      const ctx = ctxOf(compagnon)
      for (let graine = 1; graine <= 3; graine++) {
        let coups = 0
        wander(h, ctx, {
          compagnon,
          graine: graine + 10 * i,
          coups: 400,
          jourMax: JOURS,
          voir: (e, coup) => {
            coups++
            if (coup.type === 'quitter') momentsQuittes++
            const w = waiting(h, e, ctx)
            if (w?.aides) aides++
            // Jamais coincé : il y a toujours quelque chose à faire.
            if (w && (w.pas.t === 'geste' || w.pas.t === 'choix')) expect(w.reponses.length).toBeGreaterThan(0)
            if (!w) expect(listActions(h, e, ctx).length).toBeGreaterThan(0)
            // La partie s'enregistre et se relit à l'identique, à n'importe quel coup.
            if (coups % 7 === 0) {
              const relue = sanitizeGame(JSON.parse(JSON.stringify(e))) as Etat
              expect(repairGame(h, relue)).toEqual({ etat: e, corrections: [] })
            }
            // Entre deux moments, la partie est une des situations du parcours complet, d'où le prologue se finit encore.
            if (!w && e.jour <= JOURS) expect(encoreFinissable.has(stateKey(e, resume))).toBe(true)
          },
        })
        expect(coups).toBe(400)
      }
    }
    // Le robot a vraiment essayé de se tromper et de partir en plein moment.
    expect(momentsQuittes).toBeGreaterThan(20)
    expect(aides).toBeGreaterThan(20)
  })
})

describe('robot-joueur : la version des textes ne change pas l’histoire', () => {
  it('une même partie jouée en version courte, moyenne ou longue donne le même monde', () => {
    const route = chemins.vers((e) => fini(e) && livrees(e).length === 8) as Action[]
    const mondes = (['P1', 'P3', 'P5'] as const).map((version) => {
      const ctx: Contexte = { ...ctxOf('owl'), version }
      let e = start(h, newGame(h, 'owl', 1), ctx)
      for (const a of route) e = play(h, e, ctx, a)
      return e
    })
    expect(new Set(mondes.map((e) => stateKey(e))).size).toBe(1)
    expect(mondes[0].textes).not.toEqual(mondes[2].textes)
  })
})
