// Après ce pas, l'enfant a-t-il la main ? Si le moteur n'a plus que des paroles avant d'attendre un geste ou un choix, tout ce
// dialogue se dit pendant que l'enfant peut déjà toucher (src/voix.ts, `libre`) : il agit dès la première réplique.
import { step, waiting } from '../../../src/adventure/noyau/actions'

type H = Parameters<typeof waiting>[0]
type E = Parameters<typeof waiting>[1]
type C = Parameters<typeof waiting>[2]
/** `aPart` : une réplique que la page met en scène elle-même (le dialogue ne se dit pas d'un trait). */
export function mainApres(h: H, etat: E, ctx: C, aPart?: (texte: string, cle?: string) => boolean): boolean {
  let e = etat
  for (let k = 0; k < 12; k++) {
    e = step(h, e, ctx)
    const p = waiting(h, e, ctx)?.pas
    if (!p || e.lieu !== etat.lieu) return false
    if (p.t === 'geste' || p.t === 'choix') return true
    if (p.t !== 'dit' || aPart?.(p.texte, p.cle)) return false
  }
  return false
}
