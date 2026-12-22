// Le petit coin caché derrière le passage d'une mascotte (src/passages.ts), pareil pour Boulon, Gribouille et Roussette :
// on y entre dans le noir, on découvre, on lit un écrit, on choisit parmi trois objets celui qu'il demande, on gagne le
// souvenir. Ici, le déroulé ; le décor (Coin) est à chaque passage, la page prête ses gestes (PageCoin).
import type { Group, Vector3 } from 'three'
import type { Vue } from './camera'
import type { Style } from './lire'
import type { ObjetLieu } from './navigation'
import type { Son } from './farces'
import type { Dire } from './panneau'
import { choisirEnLisant, type PageJeu } from './passage-jeu'
import { gagnerSouvenir } from './passages'
import type { Objet } from './tableau'

/** Les étiquettes de l'écrit du coin : les mots, et le cadre pour les lire de près (plus bas que les mots : la place des
 *  boutons, sous le texte, même au téléphone couché). */
export const etiquettes = (centre: [number, number, number], largeur: number, hauteur: number) => [
  { nom: 'mots', centre, largeur, hauteur, normale: [0, 0, 1] },
  { nom: 'pres', centre: [centre[0], centre[1] - hauteur * 0.14, centre[2]], largeur, hauteur: hauteur * 1.28, normale: [0, 0, 1] },
]
/** Un coin caché : un décor à part, monté seul (rien d'autre ne se voit quand on y est). */
export interface Coin {
  groupe: Group
  /** Ce qui se touche, par nom (l'objet d'un choix : son id). */
  objets: Record<string, ObjetLieu>
  /** Là où c'est écrit (ses `etiquettes`, plus haut). */
  ecrit: Objet
  style: Style
  dehors: boolean
  /** Le plan de l'arrivée ; celui où l'on choisit. */
  vues: { large: Vue; choix: Vue }
  /** Où l'on arrive, où l'on s'arrête pour regarder, où l'on se tient pour choisir (et ce qu'on regarde alors). */
  places: { entree: Vector3; milieu: Vector3; devant: Vector3; regard: Vector3 }
  /** L'objet choisi va vers `vers` (monde). */
  donner(id: string, vers: Vector3): void
  /** L'objet est trouvé : le lieu fait la fête, à sa façon. */
  feter(): void
  image(t: number, dt: number): void
}
export interface PageCoin extends PageJeu {
  /** Le héros va par ces points, puis regarde là. */
  aller(points: Vector3[], regard?: Vector3): Promise<void>
  vue(v: Vue, duree?: number): Promise<void>
  attendre(s: number): Promise<void>
  /** Lire de près ; tenu quand l'enfant a lu. */
  lire(o: Objet, texte: string, style: Style): Promise<void>
  /** Le noir, puis le coin (le héros à son entrée) ; le noir, puis le lieu d'où l'on vient. */
  /** (`texte` : ce qui y est écrit, peint avant qu'on arrive.) */
  entrer(c: Coin, texte: string): Promise<void>
  sortir(): Promise<void>
  /** Le héros fait un geste. */
  geste(nom: string): void
  son(nom: Son): void
  /** Juste devant le héros (monde), à hauteur de ses mains. */
  mains(): Vector3
  direPanneau: Dire
}
type Replique = { qui: string; texte: string }
export interface TextesCoin { oh: Replique; mots: Replique; consigne: Replique; relis: Replique; relanceObjets: Replique; trouve: Replique }

/** Tout ce qui se passe dans le coin, de l'entrée à la sortie : on en revient avec le souvenir. */
export async function visiterLeCoin(p: PageCoin, c: Coin, o: { textes: TextesCoin; texte: string; objets: readonly string[]; bon: string; bouton: string }): Promise<void> {
  await p.entrer(c, o.texte)
  p.noter('dans le coin caché')
  await p.aller([c.places.milieu])
  p.geste('sursauter')
  await p.dire(o.textes.oh)
  void p.vue(c.vues.choix, 1.8)
  await p.aller([c.places.devant], c.places.regard)
  await p.dire(o.textes.mots, 'pencher')
  const lire = () => p.lire(c.ecrit, o.texte, c.style)
  await lire()
  await p.dire(o.textes.consigne)
  await choisirEnLisant(p, { objets: o.objets.map((id) => ({ id, objet: id })), bon: o.bon, lire, relis: o.textes.relis, relance: o.textes.relanceObjets, bouton: o.bouton })
  p.son('scintille')
  c.donner(o.bon, p.mains())
  await p.attendre(1.1)
  c.feter()
  void p.vue(c.vues.large, 1.6)
  p.geste('joie')
  await p.dire(o.textes.trouve)
  await p.attendre(0.6)
  await gagnerSouvenir(p.direPanneau)
  p.noter('le souvenir est rapporté')
  await p.sortir()
}
