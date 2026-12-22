// Le passage de Boulon (src/passages.ts) : la vieille machine du bout du quai. Tout le monde la voit et en parle ; Boulon
// s'y branche, une trappe s'ouvre sur l'atelier du vieux phare. Qui dit quoi et quand ; le décor est dans
// atelier-phare.ts, le déroulé du coin dans passage-coin.ts, la page (tournee.ts) prête ses gestes.
import { Vector3 } from 'three'
import { BON_OBJET, monterAtelier, OBJETS_ATELIER, type Machine } from './atelier-phare'
import { visiterLeCoin, type Coin, type PageCoin } from './passage-coin'
import { veutOuvrir } from './passage-jeu'
import { aLeSouvenir, saitOuvrir } from './passages'
import { MACHINE, TABLEAU_NOIR } from './passages.textes'

export interface PageMachine extends PageCoin {
  machine: Machine
  /** Le héros tend la main (0 à 1) ; où est sa main (monde). */
  tendre(u: number): void
  main(): Vector3
  /** Le héros descend dans la trappe (ou en remonte : `y` vers 0). */
  descendre(y: number, duree: number): Promise<void>
}
/** Devant la machine ; à côté de la trappe ; la vue sur les deux. */
export const PLACES = { regarder: new Vector3(-2.5, 0, 0.85), brancher: new Vector3(-2.64, 0, 0.4) }
export const VUE_MACHINE = [-3.55, 1.3, 3.0, -3.02, 0.4, 0.15]
let atelier: Coin | null = null

export async function laVieilleMachine(p: PageMachine, long: boolean): Promise<void> {
  const m = p.machine, deja = aLeSouvenir()
  void p.vue(VUE_MACHINE, 1.6)
  await p.aller([PLACES.regarder], m.groupe.position)
  if (saitOuvrir('machine') && deja) { await p.dire(MACHINE.encore, 'joie'); return }
  await p.dire(MACHINE.vu, 'pencher')
  if (!saitOuvrir('machine')) {
    await p.dire(MACHINE.attend)
    p.noter('le passage reste fermé')
    return
  }
  await p.dire(MACHINE.demande)
  if (!(await veutOuvrir(p, { objets: ['machine'], faire: 'Me brancher à la machine', continuer: 'Rester sur le quai', relance: MACHINE.relance }))) {
    p.noter('le passage : une autre fois')
    return
  }
  await p.aller([PLACES.brancher], m.prise())
  const dit = p.dire(MACHINE.pret)
  p.tendre(1)
  await p.attendre(0.5)
  m.brancher(() => p.main())
  p.son('bzz')
  await p.attendre(0.9)
  m.allumer(true)
  p.son('grince')
  p.noter('le passage s’ouvre')
  await dit
  await p.attendre(0.7)
  m.ouvrirTrappe(true)
  p.son('toc')
  await p.attendre(0.8)
  m.brancher(null)
  p.tendre(0)
  p.geste('joie')
  await p.dire(MACHINE.ouverte)
  await p.dire(MACHINE.va)
  await p.aller([m.trappe.clone()], m.trappe.clone().add(new Vector3(0, 0, 1)))
  await p.descendre(-0.75, 0.8)
  await visiterLeCoin(p, (atelier ??= monterAtelier()), { textes: MACHINE, texte: long ? TABLEAU_NOIR.long : TABLEAU_NOIR.court, objets: OBJETS_ATELIER, bon: BON_OBJET, bouton: '📜 Le tableau' })
  // De retour sur le quai, à côté de la trappe qui se referme ; la machine, elle, reste réveillée.
  m.ouvrirTrappe(false)
  p.son('toc')
  await p.attendre(0.6)
  await p.dire(MACHINE.fin)
}
