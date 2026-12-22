// Les jeux annexes de là-haut (lot JA2, 22/12), prêtés à la page de la montée (montagne.ts) : les étoiles d'Anatole à
// l'observatoire, les panneaux de Chevrette à l'alpage puis à l'observatoire. La page garde le moteur et la voix ; chaque jeu garde ses règles (etoiles.ts) ; ici, les gestes que
// les pages des lieux prêtent aux jeux, et quand chacun se propose. L'histoire ne sait rien de ces jeux.
import { annexes, SANS_ANNEXES } from './annexes'
import { JEU as ETOILES, jouerEtoiles } from './etoiles'
import type { Dire } from './panneau'
import { ALPAGE, jouerPanneaux, JEU as PANNEAUX, melange, OBSERVATOIRE, remarque, remarquer, type Ancres } from './panneaux'
import type { Scene } from './pilote'
import { peutProposer } from './proposer'

/** Ce que la page du lieu sait faire pour les jeux (montagne-observatoire.ts, montagne-alpage.ts). */
interface SceneAnnexes extends Scene {
  rejoindre(): Promise<void>
  ciel(oui: boolean): Promise<void>
  constellations(mots: string[], neuve: string | null): Promise<void>
  /** Les pancartes : les montrer toutes, où elles sont à l'écran, ce qui y est écrit. */
  pancartes(oui: boolean): Promise<void>
  ancres(): Promise<Ancres> | Ancres
  ecrirePancartes(textes: Record<string, string>): void
  rire?(): Promise<void>
}
export interface OuEnEstOn {
  lieu: string
  joue(moment: string): boolean
}

/** Les jeux qu'on peut aller chercher ici, en touchant (`annexe:<id>`). */
export function annexesIci(o: OuEnEstOn): string[] {
  const ids: string[] = []
  if (o.lieu === 'montagne.observatoire' && o.joue('au-telescope')) ids.push(ETOILES)
  if (melange(o.lieu) && (o.lieu === OBSERVATOIRE || (o.lieu === ALPAGE && o.joue('mot-de-gisele')))) ids.push(PANNEAUX)
  return ids
}
/** Celui qu'un habitant propose de lui-même, une seule fois : l'histoire du lieu est finie, rien n'est en cours. */
export const annexeProposee = (o: OuEnEstOn): string | null => (SANS_ANNEXES ? null : annexesIci(o).find(peutProposer) ?? null)
/** Ce que Plume remarque en passant, une seule fois (Chevrette a recommencé ailleurs) ; rien ne s'arrête pour ça. */
export async function remarquerIci(lieu: string, dire: Dire): Promise<void> {
  const r = SANS_ANNEXES ? null : remarque(lieu)
  if (!r) return
  remarquer()
  await dire(r.qui, r.texte)
}

export async function jouerLaHaut(jeu: string, lieu: string, scene: Scene, dire: Dire, taire: () => void): Promise<void> {
  const s = scene as SceneAnnexes
  if (jeu === ETOILES) await jouerEtoiles({ dire, taire, approcher: () => s.rejoindre(), lever: () => s.ciel(true), montrer: (mots, neuve) => s.constellations(mots, neuve), revenir: () => s.ciel(false) })
  if (jeu === PANNEAUX) await jouerPanneaux(lieu, { dire, taire, approcher: () => (lieu === ALPAGE ? s.rejoindre() : Promise.resolve()), montrer: () => s.pancartes(true), ancres: async () => s.ancres(), ecrire: (t) => s.ecrirePancartes(t), rire: async () => { await s.rire?.() }, revenir: () => s.pancartes(false) })
}

/** Pour essayer un jeu sans rejouer la journée (`#annexe=…`) : où, et ce que la page du lieu doit montrer. */
export const ESSAIS: Record<string, { jeu: string; lieu: string; reglage: Record<string, unknown> }> = {
  [PANNEAUX]: { jeu: PANNEAUX, lieu: ALPAGE, reglage: { bilan: 'protege' } },
  'panneaux-observatoire': { jeu: PANNEAUX, lieu: OBSERVATOIRE, reglage: { moment: 'jour', bilan: 'protege', reveille: true } },
  [ETOILES]: { jeu: ETOILES, lieu: 'montagne.observatoire', reglage: { moment: 'soir', bilan: 'protege', reveille: true } },
}
export const registre = () => annexes.lire()
