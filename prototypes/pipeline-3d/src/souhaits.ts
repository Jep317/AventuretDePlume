// Jeu annexe 13, la boîte à souhaits (la place du village, lot JA6). Trois souhaits d'habitants : l'enfant les lit, en
// choisit un, trouve ce qu'il faut construire (le souhait ne le nomme pas), et le village le construit. Aucun choix de
// souhait n'est faux ; une image qui n'est pas la bonne renvoie au souhait, sans rien perdre.
// Trace (`souhaits`) : ce qui est construit ; la place le garde, et les habitants s'y installent (src/souhaits-place.ts).
import { annexes, type Trace } from './annexes'
import { gagnerTimbre } from './album'
import { choisirCarte } from './cartes'
import { choisirImage } from './gazette'
import { insecable } from './etiquette'
import { element, type Dire } from './panneau'
import { proposer } from './proposer'
import * as T from './souhaits.textes'
import { CONSTRUCTIONS, NOM, SOUHAITS, type Construction } from './souhaits.textes'
import type { Replique } from './gouter.textes'

export const JEU = 'souhaits'
export const estConstruction = (t: Trace): t is Construction => (CONSTRUCTIONS as readonly Trace[]).includes(t)
export const construit = (): Construction | null => annexes.trace(JEU, estConstruction)
/** Les images, dans un ordre qui change d'une fois à l'autre (jamais celui des cartes). */
export const ordre = (fois: number): Construction[] => [1, 2, 3].map((i) => CONSTRUCTIONS[(i + (fois % 2)) % 3])

export interface HoteSouhaits {
  dire: Dire
  taire(): void
  approcher(): Promise<void>
  lireEnsemble(texte: string): void
  images: Record<Construction, string>
  /** Le noir, les marteaux, et la chose est là ; Lucie s'y installe. */
  construire(c: Construction): Promise<void>
}
export async function jouerSouhaits(h: HoteSouhaits): Promise<boolean> {
  const dit = (r: Replique) => Promise.resolve(h.dire(r.qui, r.texte))
  const fois = annexes.lire().reussis[JEU] ?? 0
  if (!(await proposer({ jeu: JEU, qui: 'lucie', repliques: (fois ? T.REPROPOSER : T.PROPOSER).map((r) => r.texte), dire: h.dire, taire: () => h.taire(), oui: 'J’ouvre la boîte !', approcher: () => h.approcher() }))) { await dit(T.PLUS_TARD); return false }
  let c: Construction | null = null
  while (!c) {
    void dit(T.LIRE)
    const carte = await choisirCarte({
      titre: 'Quel souhait choisis-tu ?', prendre: 'Ce souhait-là !', classe: 'mots', classeCarte: 'mot-doux', lireEnsemble: h.lireEnsemble,
      cartes: CONSTRUCTIONS.map((id) => ({ id, texte: SOUHAITS[id].texte })),
      orner: (x, b) => b.append(element('span', 'signature', SOUHAITS[x.id].signe)),
    })
    h.taire()
    if (!carte) { await dit(T.PLUS_TARD); return false }
    const question = () => { h.taire(); void dit(T.QUOI) }
    question()
    const vu = await choisirImage({ question: insecable(`« ${SOUHAITS[carte.id].texte} »`), reentendre: question, images: ordre(fois).map((id) => ({ id, nom: NOM[id], url: h.images[id] })) })
    h.taire()
    if (vu === carte.id) c = carte.id
    else await dit(T.RELIRE)
  }
  await dit(T.AU_TRAVAIL)
  annexes.noter(JEU, c)
  await h.construire(c)
  await dit(T.VOILA[c])
  await dit(T.AUTRES)
  await gagnerTimbre(JEU, h.dire)
  return true
}
