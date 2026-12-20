import { AVENTURE } from '../histoire'
import { listActions, open, play, start } from '../noyau/actions'
import { newGame, repairGame } from '../noyau/etat'
import { upToTranche } from '../noyau/tranche'
import type { Contexte, Etat, Recompense } from '../noyau/types'
import { loadAdventure, payRewards, rewardsSince, saveAdventure, type SauvegardeAventure, type Stockage } from '../sauvegarde'
import { readingLevel, versionOf, type ReglagePalier } from '../socle/palier'

/**
 * La partie d'essai telle que l'écran la tient : la sauvegarde d'essai (clé à
 * part), la partie du compagnon choisi, et ce que le jeu habituel apporte en
 * lecture seule (le compagnon, les étoiles des dictées).
 * L'écran ne décide rien : il passe par ici pour ouvrir, avancer et enregistrer.
 */

/** Ce qui est livré à l'essai : le début de l'histoire seulement. */
export const HISTOIRE = upToTranche(AVENTURE, 1)

export interface Seance {
  data: SauvegardeAventure
  etat: Etat
  ctx: Contexte
  /** Ce que la dernière action a rapporté (pour le dire à l'écran). */
  gagne: Recompense[]
  /** `false` : le navigateur a refusé d'enregistrer (la partie continue en mémoire). */
  enregistre: boolean
}

export interface Joueur {
  compagnon: string
  /** Étoiles des dictées du jeu habituel (lues, jamais écrites). */
  etoiles: Record<string, number>
  reglage?: ReglagePalier
}

export const contextOf = (j: Joueur): Contexte => ({
  compagnon: j.compagnon,
  // Le vestiaire (ce qui est porté, les outils) sera lu à l'étape 7 : rien n'en dépend dans le début de l'histoire.
  portes: [],
  outils: [],
  version: versionOf(readingLevel(j.etoiles, j.reglage ?? 'auto')),
})

/** Ouvre la partie du compagnon : celle de l'essai si elle existe (réparée sans rien retirer), sinon une neuve. */
export function openSession(storage: Stockage, j: Joueur, graine: number): Seance {
  const data = loadAdventure(storage)
  const ctx = contextOf(j)
  const gardee = data.parties[j.compagnon]
  const depart = gardee ? repairGame(HISTOIRE, gardee).etat : newGame(HISTOIRE, j.compagnon, graine)
  return keep(storage, { data, etat: depart, ctx, gagne: [], enregistre: true }, open(HISTOIRE, depart, ctx), '')
}

/**
 * Garde l'état suivant : verse dans l'essai les récompenses que l'action vient
 * d'écrire, puis enregistre. `jourReel` : la date du jour (« 2026-12-20 »).
 */
export function keep(storage: Stockage, s: Seance, suivant: Etat, jourReel: string): Seance {
  const ids = rewardsSince(suivant, s.etat.journal.length)
  const { data: paye, versees } = payRewards(s.data, HISTOIRE.recompenses.filter((r) => ids.includes(r.id)), jourReel)
  const data = { ...paye, parties: { ...paye.parties, [s.ctx.compagnon]: suivant } }
  return { data, etat: suivant, ctx: s.ctx, gagne: versees, enregistre: saveAdventure(storage, data) }
}

/** Recommence la partie de ce compagnon. Les autres parties et ce qui a déjà été gagné restent. */
export function restartSession(storage: Stockage, s: Seance, graine: number): Seance {
  const neuve = newGame(HISTOIRE, s.ctx.compagnon, graine)
  const vide: Seance = { ...s, etat: neuve, gagne: [] }
  return keep(storage, vide, open(HISTOIRE, neuve, s.ctx), '')
}

/**
 * Pour un essai : une partie neuve menée tout droit jusqu'à un lieu (l'arrivée
 * jouée d'un trait, puis le chemin le plus court). Rend la séance telle quelle
 * si le lieu ne s'atteint pas à pied.
 */
export function jumpTo(storage: Stockage, s: Seance, graine: number, lieu: string): Seance {
  const depart = start(HISTOIRE, newGame(HISTOIRE, s.ctx.compagnon, graine), s.ctx)
  const vus = new Set([depart.lieu])
  let front = [depart]
  while (front.length) {
    const suite: Etat[] = []
    for (const e of front) {
      if (e.lieu === lieu) return keep(storage, { ...s, etat: e, gagne: [] }, open(HISTOIRE, e, s.ctx), '')
      for (const a of listActions(HISTOIRE, e, s.ctx)) {
        if (a.type !== 'aller' || vus.has(a.vers)) continue
        vus.add(a.vers)
        suite.push(play(HISTOIRE, e, s.ctx, a))
      }
    }
    front = suite
  }
  return s
}
