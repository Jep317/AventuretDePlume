// Les réglages que le parent a faits dans le jeu (sauvegarde `plume.save`, lue sans jamais y écrire) et que l'aventure
// suit : le volume, l'ordre des touches et la longueur des textes à lire. Ses dictées : src/adventure/socle/dictees-du-parent.ts.
import { textVersion } from '../../../src/adventure/socle/palier'
import { sauvegardeDuJeu } from './heros'

const reglages = (): { volume?: unknown; layout?: unknown } => (sauvegardeDuJeu() as { settings?: object | null }).settings ?? {}

/** De 0 à 1 ; 1 si le jeu n'a rien réglé ici. */
export function volumeDuParent(): number {
  const v = reglages().volume
  return typeof v === 'number' && v >= 0 && v <= 1 ? v : 1
}
export const clavierAzerty = (): boolean => reglages().layout === 'azerty'

/** Courte (P1), moyenne (P3) ou longue (P5) : d'après les dictées réussies, sauf si le parent a choisi. */
export const longueurDesTextes = () => textVersion(sauvegardeDuJeu())

const sorties = new WeakMap<AudioContext, GainNode>()
/** Où brancher tout son fabriqué dans la page, à la place de `ctx.destination` : la sortie, au volume du parent. */
export function sortie(ctx: AudioContext): GainNode {
  let g = sorties.get(ctx)
  if (!g) {
    sorties.set(ctx, (g = ctx.createGain()))
    g.gain.value = volumeDuParent()
    g.connect(ctx.destination)
  }
  return g
}
