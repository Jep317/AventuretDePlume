// Le pont en promenade (pont.html#promenade&voie=…) : la partie ouverte en ligne est finie, l'enfant y retourne tant qu'il veut
// (Jérémie, 26/12 : « il doit pouvoir se balader au pont tranquille »). La page fabrique une partie où SA voie est faite, par le
// moteur ; le radeau, le grenier, les grottes et le train restent à faire ou à refaire. Rien n'en est gardé : la partie de
// l'histoire attend à la halte.
import { play, waiting } from '../../../src/adventure/noyau/actions'
import { PONT_TROIS_VOIES } from '../../../src/adventure/histoire/pont'
import { issueAt, type Geste } from '../../../src/adventure/noyau/gestes'
import type { Contexte, Etat, Histoire } from '../../../src/adventure/noyau/types'
import { reconcilier } from './apres-tempete'
import { depart, faire } from './rive-est-depart'

/** `auPont` : la rive juste découverte. `voie` : le fait « riviere.voie » de l'enfant ; sans voie, les deux voisins attendent encore. */
export function partieDePromenade(h: Histoire, c: Contexte, auPont: Etat, voie: string | null): Etat {
  const auMoulin = (e: Etat) => (e.lieu === 'riviere.rive-ouest' ? e : play(h, e, c, { type: 'aller', vers: 'riviere.rive-ouest' }))
  if (voie === 'augustin') return auMoulin(depart(h, c, 'pont', auPont).etat)
  if (voie === 'firmin') return auMoulin(depart(h, c, 'passerelle', auPont).etat)
  if (voie !== 'partagee') return auPont
  // La passe : le vieux plan recollé au grenier, la dispute, puis le chantier à trois.
  let e = faire(h, c, play(h, auPont, c, { type: 'aller', vers: 'riviere.grenier' }), 'au-grenier')
  for (const [morceau, debut] of Object.entries(PONT_TROIS_VOIES.MORCEAUX)) e = faire(h, c, e, `recoller.${morceau.slice(8)}`, (x) => issueAt(h, waiting(h, x, c)!.pas as Geste, debut))
  return auMoulin(reconcilier(h, c, faire(h, c, auMoulin(e), 'la-dispute')))
}
/** Ce que la page a posé pendant la voie faite (le reste du point de reprise, src/pont-reprise.ts). */
export const resteDePromenade = (voie: string, planches: string[]): Record<string, unknown> =>
  ({ ou: 'rive', posees: voie === 'augustin' ? planches : [], fagots: voie === 'firmin' ? ['saule-1', 'saule-2', 'saule-3'] : [], butDit: true })
