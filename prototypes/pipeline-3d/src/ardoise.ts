// Jeu annexe 28, l'ardoise du jour (l'auberge de la place, lot JA1). Hector et Milo attendent à la table de l'auberge :
// l'ardoise est vide, et Suzette, l'aubergiste, ne sait pas écrire (Barnabé le faisait pour elle). L'enfant compose le menu avec trois étiquettes ; aucun choix
// n'est faux, seul l'ordre de la phrase compte. Le menu s'écrit à la craie, le plat arrive vraiment, ils le goûtent.
// Trace (`ardoise`) : { base, garni, sauce, jour } ; elle reste écrite, et le plat reste sur la table.
import { annexes, type Trace } from './annexes'
import { gagnerTimbre } from './album'
import { composerPhrase } from './etiquettes-phrase'
import type { Dire } from './panneau'
import { proposer } from './proposer'
import * as T from './ardoise.textes'
import { BASES, GARNIS, SAUCES, type Base, type Garni, type Sauce } from './ardoise.textes'
import type { Replique } from './gouter.textes'

export const JEU = 'ardoise'
export type Menu = { base: Base; garni: Garni; sauce: Sauce; jour: number }
export const estMenu = (t: Trace): t is Menu => {
  const x = t as Partial<Menu> | null
  return !!x && typeof x === 'object' && !Array.isArray(x) && `${x.base}` in BASES && `${x.garni}` in GARNIS && `${x.sauce}` in SAUCES && typeof x.jour === 'number'
}
export const menuDuJour = (): Menu | null => annexes.trace(JEU, estMenu)
export const ecrit = (m: Menu): string => `${BASES[m.base]} ${GARNIS[m.garni]} ${SAUCES[m.sauce]}`

const cles = <K extends string>(o: Record<K, string>) => Object.keys(o) as K[]
const tourner = <X>(l: X[], de: number, n: number) => Array.from({ length: n }, (_, i) => l[(de + i) % l.length])
/** Sept étiquettes mélangées (toujours pareil pour une même fois) : deux plats, trois choses à y mettre, deux sauces ; et
 *  toutes les phrases bien rangées. D'une fois à l'autre, tout tourne. */
export function etiquettesDuJour(fois: number): { etiquettes: string[]; bonnes: string[][] } {
  const b = tourner(cles(BASES), fois * 2, 2).map((k) => BASES[k]), g = tourner(cles(GARNIS), fois * 3, 3).map((k) => GARNIS[k]), s = tourner(cles(SAUCES), fois, 2).map((k) => SAUCES[k])
  return {
    etiquettes: [g[0], b[0], s[0], g[1], s[1], b[1], g[2]],
    bonnes: b.flatMap((x) => g.flatMap((y) => s.map((z) => [x, y, z]))),
  }
}
export function lireMenu([b, g, s]: string[], jour: number): Menu {
  const cle = <K extends string>(o: Record<K, string>, t: string) => cles(o).find((k) => o[k] === t)!
  return { base: cle(BASES, b), garni: cle(GARNIS, g), sauce: cle(SAUCES, s), jour }
}

export interface HoteArdoise {
  dire: Dire
  taire(): void
  approcher(): Promise<void>
  jour: number
  /** Le menu s'écrit sur l'ardoise, qu'on voit de près. */
  ecrire(m: Menu): Promise<void>
  /** Le plat arrive sur la table. */
  servir(m: Menu): Promise<void>
  /** `qui` goûte. */
  gouter(qui: 'hector' | 'milo'): Promise<void>
}
export async function jouerArdoise(h: HoteArdoise): Promise<boolean> {
  const dit = (r: Replique) => Promise.resolve(h.dire(r.qui, r.texte))
  const fois = annexes.lire().reussis[JEU] ?? 0
  const demande = fois ? T.REPROPOSER : T.PROPOSER
  // Hector dit que l'ardoise est vide, Suzette dit pourquoi et demande.
  const venir = h.approcher()
  for (const r of demande.slice(0, -1)) await dit(r)
  await venir
  if (!(await proposer({ jeu: JEU, qui: 'suzette', repliques: [demande.at(-1)!.texte], dire: h.dire, taire: () => h.taire(), oui: 'J’invente le menu !' }))) { await dit(T.PLUS_TARD); return false }
  void dit(T.INVENTER)
  const phrase = await composerPhrase({ titre: 'Invente le menu du jour.', ...etiquettesDuJour(fois), dire: h.dire })
  h.taire()
  if (!phrase) { await dit(T.PLUS_TARD); return false }
  const m = lireMenu(phrase, h.jour)
  annexes.noter(JEU, m)
  await h.ecrire(m)
  for (const r of T.ECRIT) await dit(r)
  const plat = h.servir(m)
  await dit(T.A_TABLE)
  await plat
  await h.gouter('hector')
  await dit(T.HECTOR[m.garni])
  await h.gouter('milo')
  await dit(T.MILO[m.sauce])
  await dit(T.MERCI)
  await dit(T.MERCI_DE_SUZETTE)
  await gagnerTimbre(JEU, h.dire)
  return true
}
