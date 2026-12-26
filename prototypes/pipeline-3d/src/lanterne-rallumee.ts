// La Grande Lanterne une fois rallumée (lot JF4, 24/12) : partout où on la voit de loin, la lumière que l'enfant a choisie
// remplace la lueur du cristal fendu. Lu dans les souvenirs de la partie (src/souvenirs.ts) : rien avant la fête.
// Dans l'adresse, pour les essais : `#lanterne=miroir` ou `#lanterne=lentille,lucioles`.
import type { Color } from 'three'
import { lumieresDeLaLanterne } from '../../../src/adventure/histoire/fete'
import { couleurDeLanterne, LUMIERES, type Lumiere } from './fete-objets'
import { souvenirs } from './souvenirs'

export const lumieresEcrites = (v: string | null): Lumiere[] => (v ?? '').split(',').filter((x): x is Lumiere => Object.hasOwn(LUMIERES, x)).slice(0, 2)

/** La couleur de la Lanterne pour cette partie ; null : elle n'est pas encore rallumée. */
export function lanterneRallumee(): Color | null {
  const voulue = typeof location === 'undefined' ? [] : lumieresEcrites(new URLSearchParams(location.hash.slice(1)).get('lanterne'))
  const l = voulue.length ? voulue : lumieresDeLaLanterne(souvenirs.lire().faits)
  return l.length ? couleurDeLanterne(l) : null
}
