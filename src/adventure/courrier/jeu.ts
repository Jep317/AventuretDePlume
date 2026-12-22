import { DEFAULT_DICTEES } from '../../data/dictees'
import { AVENTURE } from '../histoire'
import { upToTranche } from '../noyau/tranche'
import type { Etat, Histoire } from '../noyau/types'
import type { DicteeDuJeu, Surete } from '../socle/dictables'
import { DISTRIBUE, waitingIds, withMail, type Bureau, type Courrier } from './fiches'
import { BILAN, DU_JOUR_APRES, DU_JOUR_AVANT, LIRE, MERCI, PLUS_RIEN, PORTER, REFUS, RENTRER } from './jeu.textes'
import { LETTRES_DU_JOUR } from './lettres'

/**
 * Le courrier du jour tel que l'enfant le joue : des journées à part dans le village, sans les moments de l'histoire.
 * L'histoire n'est donc jamais bloquée ni avancée par le courrier, et sa partie n'est pas touchée.
 *
 * Lot 1 : les lettres à porter dont le destinataire se trouve dans les lieux de la tournée. Attendent un prochain lot :
 * d8-2 (Perle) et d9-2 (Margot), qui n'y sont pas encore posées, les petits mots et les colis.
 */
const POUR: Record<string, string> = {
  'd1-2': 'barnabe', 'd2-2': 'capitaine', 'd3-2': 'milo', 'd4-2': 'hector', 'd5-2': 'mila', 'd6-2': 'barnabe', 'd7-2': 'capitaine', 'd7p-2': 'milo', 'd10-2': 'capitaine',
}
export const COURRIER_DU_JEU: Courrier[] = LETTRES_DU_JOUR.flatMap((lettre) => (POUR[lettre.id] ? [{ sorte: 'a-porter' as const, pour: POUR[lettre.id], lettre }] : []))
export const BUREAU: Bureau = { lieu: 'village.poste', ancre: 'barnabe', parJour: 3, tranche: 1 }

const village = upToTranche(AVENTURE, 1)
export const HISTOIRE_DU_COURRIER: Histoire = withMail(
  { ...village, depart: { ...village.depart, lieu: BUREAU.lieu }, moments: [], garanties: [] },
  COURRIER_DU_JEU, BUREAU, DEFAULT_DICTEES as readonly DicteeDuJeu[],
  { duJour: { avant: DU_JOUR_AVANT, apres: DU_JOUR_APRES }, merci: MERCI, refus: REFUS },
)
export const PAROLES_DU_COURRIER = { LIRE, PORTER, RENTRER, BILAN, PLUS_RIEN }

/** Les trois premières dictées donnent toujours leur courrier : la première journée est pleine pour tout le monde. */
const TOUJOURS = ['d1', 'd2', 'd3']

/** Le courrier qui attend cet enfant, d'après la sauvegarde du jeu (lue, jamais écrite, et relue avec méfiance). */
export function courrierPour(sauvegarde: unknown, graine: number): string[] {
  const etoiles: Record<string, number> = {}, surete: Surete = {}
  const progress = (sauvegarde as { progress?: unknown } | null)?.progress
  for (const [id, p] of Object.entries((progress ?? {}) as Record<string, { bestStars?: unknown; words?: Record<string, { mastery?: unknown }> } | null>)) {
    if (typeof p?.bestStars === 'number') etoiles[id] = p.bestStars
    surete[id] = Object.fromEntries(Object.entries(p?.words ?? {}).flatMap(([w, x]) => (typeof x?.mastery === 'number' ? [[w, x.mastery]] : [])))
  }
  for (const d of TOUJOURS) etoiles[d] = Math.max(1, etoiles[d] ?? 0)
  return waitingIds(COURRIER_DU_JEU, { etoiles, surete, graine })
}

/** Les lettres du courrier encore dans la sacoche. */
export const lettresEnMain = (e: Etat): string[] => e.sacoche.filter((o) => o.startsWith('courrier.'))
/** Le courrier de ce jour a-t-il été donné ? */
export const donneAujourdhui = (e: Etat): boolean => e.journal.some((x) => x.jour === e.jour && x.evenements.some((v) => v.id === DISTRIBUE))
/** La journée est finie : le courrier a été donné, et tout est remis. */
export const journeeFinie = (e: Etat): boolean => donneAujourdhui(e) && !lettresEnMain(e).length
