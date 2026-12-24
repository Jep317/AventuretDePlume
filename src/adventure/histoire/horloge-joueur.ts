import { begin, listActions, play } from '../noyau/actions'
import { finishMoment } from '../noyau/robot'
import type { Contexte, Etat } from '../noyau/types'
import { butDeLHorloge, type Facon } from './horloge'
import { AVENTURE as h } from './index'

/**
 * Un enfant guidé, pour les tests du chapitre de l'horloge : à chaque pas il suit le but que dit Plume (BUTS_HORLOGE),
 * et rien d'autre. S'il arrive au bout, c'est que les buts suffisent.
 */
export const contexte = (compagnon: string): Contexte => ({ compagnon, portes: [], outils: [] })

/** Va à un lieu par les sorties ouvertes, au plus court. */
export function allerA(e: Etat, ctx: Contexte, but: string): Etat {
  const file = [e]
  const vus = new Set([e.lieu])
  for (let x = file.shift(); x; x = file.shift()) {
    if (x.lieu === but) return x
    for (const a of listActions(h, x, ctx)) {
      if (a.type !== 'aller' || vus.has(a.vers)) continue
      vus.add(a.vers)
      file.push(finishMoment(h, begin(h, x, ctx, a), ctx))
    }
  }
  throw new Error(`pas de chemin de ${e.lieu} à ${but}`)
}

const moments = (e: Etat, ctx: Contexte) => listActions(h, e, ctx).flatMap((a) => (a.type === 'jouer' ? [a.moment] : []))
/** Le moment qui répond à chaque but (les autres se jouent seuls en arrivant). */
const REPONSES: Record<string, string> = {
  'parler-a-hector': 'hector-et-l-heure',
  'deux-montres': 'les-deux-montres',
  'heure-vraie': 'l-heure-vraie',
  'la-notice': 'lire-la-notice-de-l-horloge',
  'qui-a-une-roue': 'qui-a-une-roue',
  'chez-augustin': 'la-roue-d-augustin',
  'chez-les-ecureuils': 'les-roues-des-ecureuils',
  'au-guichet': 'commander-une-roue',
  'la-vieille-roue': 'boulon-redresse-la-roue',
  'les-colis': 'les-trois-colis',
  remonter: 'remonter-l-horloge',
  'a-l-heure': 'mettre-l-horloge-a-l-heure',
}

/** Joue le chapitre jusqu'au bout (ou jusqu'à `arret`) en suivant les buts ; `suivis` reçoit chaque but suivi. */
export function suivreLesButs(depart: Etat, ctx: Contexte, facon: Facon, o: { arret?: (e: Etat) => boolean; suivis?: string[] } = {}): Etat {
  let e = finishMoment(h, depart, ctx)
  if (!e.joues['a-la-gare']) e = allerA(e, ctx, 'village.gare')
  for (let n = 0; n < 60; n++) {
    if (o.arret?.(e)) return e
    const but = butDeLHorloge(h, e, ctx)
    if (!but) return e
    if (o.suivis?.at(-1) !== but.id) o.suivis?.push(but.id)
    e = allerA(e, ctx, but.vers)
    // L'arrivée peut avoir joué la suite toute seule (la roue apportée dans la tour) : on redemande le but.
    if (butDeLHorloge(h, e, ctx)?.id !== but.id) continue
    const m = REPONSES[but.id]
    if (but.id === 'demain-matin') e = finishMoment(h, play(h, e, ctx, { type: 'dormir' }), ctx)
    else if (but.id === 'qui-a-une-roue') e = play(h, e, ctx, { type: 'jouer', moment: m, branches: [facon] })
    else if (m && moments(e, ctx).includes(m)) e = finishMoment(h, begin(h, e, ctx, { type: 'jouer', moment: m, branches: [] }), ctx)
    else {
      // Pas l'heure : le jeu propose d'attendre (ou de dormir, le soir).
      const a = listActions(h, e, ctx).find((x) => x.type === 'attendre') ?? { type: 'dormir' as const }
      e = finishMoment(h, begin(h, e, ctx, a), ctx)
    }
  }
  throw new Error(`le chapitre ne finit pas : ${butDeLHorloge(h, e, ctx)?.id} à ${e.lieu} (jour ${e.jour}, ${e.moment})`)
}
