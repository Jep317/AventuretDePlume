// Les jeux annexes de là-haut (lot JA2, 22/12), prêtés à la page de la montée (montagne.ts) : les étoiles d'Anatole à
// l'observatoire. La page garde le moteur et la voix ; chaque jeu garde ses règles (etoiles.ts) ; ici, les gestes que
// les pages des lieux prêtent aux jeux, et quand chacun se propose. L'histoire ne sait rien de ces jeux.
import { annexes, SANS_ANNEXES } from './annexes'
import { JEU as ETOILES, jouerEtoiles } from './etoiles'
import type { Dire } from './panneau'
import type { Scene } from './pilote'
import { peutProposer } from './proposer'

/** Ce que la page du lieu sait faire pour les jeux (montagne-observatoire.ts). */
interface SceneAnnexes extends Scene {
  rejoindre(): Promise<void>
  ciel(oui: boolean): Promise<void>
  constellations(mots: string[], neuve: string | null): Promise<void>
}
export interface OuEnEstOn {
  lieu: string
  joue(moment: string): boolean
}

/** Les jeux qu'on peut aller chercher ici, en touchant (`annexe:<id>`). */
export function annexesIci(o: OuEnEstOn): string[] {
  const ids: string[] = []
  if (o.lieu === 'montagne.observatoire' && o.joue('au-telescope')) ids.push(ETOILES)
  return ids
}
/** Celui qu'un habitant propose de lui-même, une seule fois : l'histoire du lieu est finie, rien n'est en cours. */
export const annexeProposee = (o: OuEnEstOn): string | null => (SANS_ANNEXES ? null : annexesIci(o).find(peutProposer) ?? null)

export async function jouerLaHaut(jeu: string, scene: Scene, dire: Dire, taire: () => void): Promise<void> {
  const s = scene as SceneAnnexes
  if (jeu === ETOILES) await jouerEtoiles({ dire, taire, approcher: () => s.rejoindre(), lever: () => s.ciel(true), montrer: (mots, neuve) => s.constellations(mots, neuve), revenir: () => s.ciel(false) })
}

/** Pour essayer un jeu sans rejouer la journée (`#annexe=…`) : où, et ce que la page du lieu doit montrer. */
export const ESSAIS: Record<string, { lieu: string; reglage: Record<string, unknown> }> = {
  [ETOILES]: { lieu: 'montagne.observatoire', reglage: { moment: 'soir', bilan: 'protege', reveille: true } },
}
export const registre = () => annexes.lire()
