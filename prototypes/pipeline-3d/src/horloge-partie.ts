// La partie que la page de l'horloge détraquée fabrique pour commencer (lot JH1) : une des parties-types du moteur (« Là-haut »
// est fini, Plume est à la poste), menée jusqu'à la rue de Mirabou, le matin. Dans le jeu, les vrais choix de l'enfant sont
// reposés dessus (src/souvenirs.ts).
import PARTIES from '../../../src/adventure/histoire/parties-types/horloge/avant-l-horloge-2026-12-24.json'
import { begin, play } from '../../../src/adventure/noyau/actions'
import { repairGame } from '../../../src/adventure/noyau/etat'
import type { Contexte, Etat } from '../../../src/adventure/noyau/types'
import { sanitizeGame } from '../../../src/adventure/sauvegarde'
import { COMPAGNONS, HEROS } from './heros'
import { cheminVers, filer, H } from './nuit-partie'

/** La mascotte de la partie : Boulon sait redresser la roue. */
export const ctx: Contexte = { compagnon: COMPAGNONS[HEROS] ?? 'owl', portes: [], outils: [] }

/** Va jusqu'à `lieu` sans rien montrer du chemin (les lieux traversés se jouent tout seuls). */
export function mener(e: Etat, lieu: string): Etat {
  for (const a of cheminVers(e, lieu, ctx)) e = filer(begin(H, e, ctx, a), ctx)
  return e
}
/** `de` : la partie-type (owl, robot, dino, fox, dragon) ; `moment` : pour essayer d'arriver trop tard ; `depuis` « roue » : l'heure vraie
 *  est trouvée, Plume est à la gare. */
export function partieDeLHorloge(de: string | null, moment: string | null, depuis: string | null = null): Etat {
  const l = PARTIES.parties as Record<string, unknown>
  const lue = sanitizeGame(l[de ?? ctx.compagnon ?? 'owl'] ?? l.owl)
  if (!lue) throw new Error('la partie-type de l’horloge ne se lit pas')
  let e = repairGame(H, { ...lue, compagnon: ctx.compagnon! }).etat
  while (e.moment !== 'matin') e = filer(play(H, e, ctx, { type: 'dormir' }), ctx)
  e = mener(e, 'village.rue-de-mirabou')
  if (depuis === 'roue') {
    e = mener(e, 'village.gare')
    for (const [m, ...branches] of [['hector-et-l-heure'], ['les-deux-montres', 'montre-d-hector'], ['l-heure-vraie', 'neuf-heures']]) e = filer(play(H, e, ctx, { type: 'jouer', moment: m, branches }), ctx)
  }
  if (moment && moment !== 'matin') e = filer(play(H, e, ctx, { type: 'attendre', jusqua: moment }), ctx)
  return e
}
