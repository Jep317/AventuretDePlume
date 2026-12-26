// La partie que la page de l'horloge détraquée fabrique pour commencer (lot JH1) : une des parties-types du moteur (« Là-haut »
// est fini, Plume est à la poste), menée jusqu'à la rue de Mirabou, le matin. Dans le jeu, les vrais choix de l'enfant sont
// reposés dessus (src/souvenirs.ts).
import PARTIES from '../../../src/adventure/histoire/parties-types/horloge/avant-l-horloge-2026-12-24.json'
import { begin, listActions, play } from '../../../src/adventure/noyau/actions'
import { repairGame } from '../../../src/adventure/noyau/etat'
import type { Contexte, Etat } from '../../../src/adventure/noyau/types'
import { sanitizeGame } from '../../../src/adventure/sauvegarde'
import { COMPAGNONS, HEROS } from './heros'
import { VERSION } from './page'
import { cheminVers, filer, H, type VoieNuit } from './nuit-partie'

/** La mascotte de la partie : Boulon sait redresser la roue. */
export const ctx: Contexte = { compagnon: COMPAGNONS[HEROS] ?? 'owl', portes: [], outils: [], version: VERSION }

/** Va jusqu'à `lieu` sans rien montrer du chemin (les lieux traversés se jouent tout seuls). */
export function mener(e: Etat, lieu: string): Etat {
  for (const a of cheminVers(e, lieu, ctx)) e = filer(begin(H, e, ctx, a), ctx)
  return e
}
/** La partie-type qui a joué chaque voie de la rivière : le barrage, le pont et la roue de rechange d'Augustin en dépendent. */
const PARTIE_DE_LA_VOIE: Record<VoieNuit, string> = { A: 'owl', B: 'dino', passe: 'fox', aucune: 'dragon' }
/** Dans l'histoire enchaînée : la partie-type de la voie que l'enfant a prise, avec SA mascotte. */
export const partieDeLaVoie = (voie: VoieNuit): string => PARTIE_DE_LA_VOIE[voie]
/** `de` : la partie-type (owl, robot, dino, fox, dragon) ; `moment` : pour essayer d'arriver trop tard ; `depuis` « roue » : l'heure vraie
 *  est trouvée, Plume est à la gare ; « tour » : elle a aussi la roue (celle d'Augustin s'il peut la donner, sinon celle en bois). */
export function partieDeLHorloge(de: string | null, moment: string | null, depuis: string | null = null): Etat {
  const l = PARTIES.parties as Record<string, unknown>
  const lue = sanitizeGame(l[de ?? ctx.compagnon ?? 'owl'] ?? l.owl)
  if (!lue) throw new Error('la partie-type de l’horloge ne se lit pas')
  let e = repairGame(H, { ...lue, compagnon: ctx.compagnon! }).etat
  while (e.moment !== 'matin') e = filer(play(H, e, ctx, { type: 'dormir' }), ctx)
  e = mener(e, 'village.rue-de-mirabou')
  const jouer = (moment: string, ...branches: string[]): void => { e = filer(play(H, e, ctx, { type: 'jouer', moment, branches }), ctx) }
  if (depuis === 'roue' || depuis === 'tour') {
    e = mener(e, 'village.gare')
    jouer('hector-et-l-heure')
    jouer('les-deux-montres', 'montre-d-hector')
    jouer('l-heure-vraie', 'neuf-heures')
  }
  if (depuis === 'tour') {
    e = mener(e, 'village.tour-de-l-horloge')
    jouer('lire-la-notice-de-l-horloge', 'lue')
    e = mener(e, 'riviere.rive-ouest')
    if (listActions(H, e, ctx).some((a) => a.type === 'jouer' && a.moment === 'la-roue-d-augustin')) jouer('la-roue-d-augustin', 'prise')
    else {
      e = mener(e, 'riviere.berge-aux-saules')
      jouer('les-roues-des-ecureuils', 'douze-dents')
    }
    e = mener(e, 'village.gare')
  }
  if (moment && moment !== 'matin') e = filer(play(H, e, ctx, { type: 'attendre', jusqua: moment }), ctx)
  return e
}
