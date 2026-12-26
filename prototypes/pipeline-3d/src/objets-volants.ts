// De petits objets de l'atelier que la page pose, fait passer de l'un à l'autre et fait manger (jeux annexes 1 et 28, lot
// JA1) : une gourmandise saute du plateau vers le client, de Plume vers un habitant, et disparaît en trois bouchées.
//   - `chargerObjets` : les modèles, une fois ; `neuf(nom)` en rend une copie (même peau, même image) ;
//   - `Volants` : ce qui bouge, à l'horloge de la page (`image(dt)`).
import { Group, Mesh, MeshStandardMaterial, Vector3, type Object3D } from 'three'
import type { Rendu } from './rendu'
import { Tableau, type Ressources } from './tableau'

export async function chargerObjets(R: Rendu, res: Ressources, png: (chemin: string) => string, noms: readonly string[]): Promise<(nom: string) => Group> {
  const T = await Tableau.monter({ nom: 'objets', meubles: [], objets: noms.map((n) => ({ id: n, objet: n, en: [0, 0] as [number, number] })), personnages: [], jeu: 0 }, res)
  await R.habiller(T, png)
  for (const o of T.objets.values()) o.racine.removeFromParent()
  return (nom) => {
    const o = T.objets.get(nom)
    if (!o) throw new Error(`L'objet « ${nom} » n'est pas chargé`)
    const g = o.racine.clone(true) as Group
    g.position.set(0, 0, 0)
    return g
  }
}
/** Change la couleur d'une copie (une sauce blanche devient du miel). */
export function teinter(o: Object3D, couleur: string): void {
  o.traverse((x) => { const m = x as Mesh; if (m.isMesh) { m.material = (m.material as MeshStandardMaterial).clone(); (m.material as MeshStandardMaterial).color.set(couleur) } })
}

export class Volants {
  private enCours: { t: number; duree: number; faire: (u: number) => void; tenir: () => void }[] = []
  /** `faire(u)`, de 0 à 1, en `duree` secondes de la page. */
  animer(duree: number, faire: (u: number) => void): Promise<void> {
    faire(0)
    return new Promise((tenir) => this.enCours.push({ t: 0, duree, faire, tenir }))
  }
  /** Un petit saut en cloche jusqu'à `vers` (repère du parent). */
  voler(o: Object3D, vers: Vector3, duree = 0.55, haut = 0.22, taille = o.scale.x): Promise<void> {
    const de = o.position.clone(), s0 = o.scale.x
    return this.animer(duree, (u) => {
      const k = u * u * (3 - 2 * u)
      o.position.lerpVectors(de, vers, k)
      o.position.y += haut * 4 * u * (1 - u)
      o.scale.setScalar(s0 + (taille - s0) * k)
    })
  }
  /** Trois bouchées, puis plus rien. */
  async manger(o: Object3D): Promise<void> {
    const s0 = o.scale.x
    await this.animer(1.5, (u) => { const b = Math.min(3, Math.floor(u * 3.6)), k = [1, 0.74, 0.46, 0][b]; o.scale.setScalar(Math.max(1e-4, s0 * k)) })
    o.removeFromParent()
  }
  image(dt: number): void {
    for (const a of this.enCours) { a.t += dt; a.faire(Math.min(1, a.t / a.duree)) }
    const finis = this.enCours.filter((a) => a.t >= a.duree)
    this.enCours = this.enCours.filter((a) => a.t < a.duree)
    for (const a of finis) a.tenir()
  }
}
