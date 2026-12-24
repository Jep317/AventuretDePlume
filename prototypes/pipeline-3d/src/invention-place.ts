// L'invention préférée de l'enfant (jeu annexe 3, src/machine.ts), installée sur la place du village : elle y vit, sur un
// petit rond de bois, et fait un bruit quand on la touche. Rien ne la désigne et rien n'en dépend. La page (tournee.ts) la
// monte avec la place ; sans préférée, il n'y a rien.
import { CylinderGeometry, Group, TorusGeometry, type Raycaster } from 'three'
import { lisse, mat, pose } from './coin-formes'
import { jouerSon, type Son } from './farces'
import { Invention } from './invention'
import { preferee } from './machine'

/** À gauche, entre le banc et le chemin du port (repère de la place) : personne n'y passe, aucun rond doré n'est derrière. */
export const EN = [-3.55, 0.4] as const
const TAILLE = 0.72

export class InventionDeLaPlace {
  readonly groupe = new Group()
  private readonly invention: Invention | null
  private parle = false
  constructor(private readonly son: (s: Son) => void = jouerSon) {
    const p = preferee()
    // Elle ne fait du bruit que touchée : la place a déjà ses sons.
    this.invention = p && new Invention(p, (s) => { if (this.parle) { this.parle = false; this.son(s) } })
    if (!this.invention) return
    this.groupe.position.set(EN[0], 0, EN[1])
    this.groupe.rotation.y = 0.35
    pose(this.groupe, new CylinderGeometry(0.46, 0.5, 0.09, 22), mat('bois', 1.6), 0, 0.045, 0)
    pose(this.groupe, new TorusGeometry(0.43, 0.018, 6, 28), lisse('#E9BE3E'), 0, 0.09, 0).rotation.x = Math.PI / 2
    this.invention.groupe.position.y = 0.09
    this.invention.groupe.scale.setScalar(TAILLE)
    this.groupe.add(this.invention.groupe)
  }
  /** Le doigt dessus : elle se fait entendre. */
  toucher(rayon: Raycaster): boolean {
    if (!this.invention || !rayon.intersectObject(this.groupe, true).length) return false
    this.parle = true
    return true
  }
  image(dt: number): void { this.invention?.image(dt) }
  /** Pour le robot : la phrase installée. */
  get phrase(): string | null { return this.invention ? String(this.invention.phrase) : null }
}
