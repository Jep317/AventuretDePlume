// Le passage de Gribouille (src/passages.ts) : le gros rocher derrière le moulin. Tout le monde le voit et en parle ;
// Gribouille le pousse avec ses cornes et trouve la petite cascade. Le décor est dans cascade.ts, le déroulé du coin
// dans passage-coin.ts, la page (pont.ts) prête ses gestes.
import { BON_OBJET, monterCascade, OBJETS_CASCADE, type Rocher } from './cascade'
import { visiterLeCoin, type Coin, type PageCoin } from './passage-coin'
import { veutOuvrir } from './passage-jeu'
import { aLeSouvenir, saitOuvrir } from './passages'
import { PANNEAU_CASCADE, ROCHER } from './passages.textes'

export interface PageRocher extends PageCoin {
  rocher: Rocher
  /** Dans le noir : le héros devant le rocher, la vue sur lui (`null` : là d'où il venait). */
  devant(oui: boolean): Promise<void>
  /** Le héros baisse la tête (0 à 1). */
  cornes(u: number): void
  /** Le héros pousse : le rocher va de `de` à `a`, et lui avec. */
  pousser(de: number, a: number, duree: number): Promise<void>
}
/** Le rocher a déjà été poussé (le souvenir est gagné) : il reste sur le côté. */
export const rocherPousse = (): boolean => saitOuvrir('rocher') && aLeSouvenir()
let cascade: Coin | null = null

export async function leGrosRocher(p: PageRocher, long: boolean, appeler: boolean): Promise<void> {
  if (appeler) await p.dire(ROCHER.appel)
  await p.devant(true)
  const milieu = p.rocher.point(0, 0)
  if (rocherPousse()) { await p.dire(ROCHER.encore, 'joie'); return p.devant(false) }
  if (!saitOuvrir('rocher')) {
    await p.dire(ROCHER.vu, 'hausser')
    await p.dire(ROCHER.attend)
    p.noter('le passage reste fermé')
    return p.devant(false)
  }
  await p.dire(ROCHER.demande)
  if (!(await veutOuvrir(p, { objets: ['rocher#tout'], faire: 'Pousser le rocher', continuer: 'Continuer mon chemin', relance: ROCHER.relance }))) {
    p.noter('le passage : une autre fois')
    return p.devant(false)
  }
  await p.aller([p.rocher.contre(0)], milieu)
  const dit = p.dire(ROCHER.pret)
  p.cornes(1)
  await p.attendre(0.7)
  // Trois poussées : il bouge un peu, un peu plus, puis il roule.
  for (const [de, a, d] of [[0, 0.1, 0.5], [0.1, 0.28, 0.6], [0.28, 1, 1.5]]) {
    p.son(a === 1 ? 'roule' : 'grince')
    if (a === 1) p.noter('le passage s’ouvre')
    await p.pousser(de, a, d)
    await p.attendre(0.25)
  }
  p.son('pouf')
  p.cornes(0)
  await dit
  p.geste('joie')
  await p.dire(ROCHER.ouverte)
  await p.aller([p.rocher.point(0, 0.75), p.rocher.point(0, -0.1)])
  await visiterLeCoin(p, (cascade ??= monterCascade()), { textes: ROCHER, texte: long ? PANNEAU_CASCADE.long : PANNEAU_CASCADE.court, objets: OBJETS_CASCADE, bon: BON_OBJET, bouton: '📜 Le panneau' })
  await p.dire(ROCHER.fin)
  await p.devant(false)
}
