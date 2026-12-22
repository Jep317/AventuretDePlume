// Ce qui se met entre la caméra et la scène est caché tant qu'il gêne, MAIS SEULEMENT ce qu'on a désigné, lieu par
// lieu (Jérémie, 21/12 23 h 44 : « attention avec ta règle d'effacer tout décor entre Plume et moi, ça casse beaucoup
// de choses ; il faut mieux gérer ça au cas par cas quand ça gêne vraiment, comme les maisons dans la rue »).
// Avant, tout objet du décor de 40 cm à 25 m pouvait disparaître : le poteau de la place, le filet du quai, la
// boulangerie vue de sa propre rue s'effaçaient dès que la caméra tournait. Maintenant la page donne la LISTE des
// objets qui ont le droit de s'effacer (dans un fichier de décor : `"cache": true`, voir decor.ts, cachables()).
// Est caché un objet de la liste qui contient la caméra, ou que traverse la ligne de la caméra à ce qu'elle regarde
// (Plume, le point visé), sans contenir ce point lui-même.
// Des objets donnés ENSEMBLE (une rangée de maisons) s'effacent ensemble dès que l'un d'eux gêne : sinon la voisine,
// que la ligne ne coupe pas, bouche quand même un bord de l'image (Jérémie, 22/12, la rue).
import { Box3, Ray, Vector3, type Object3D } from 'three'

export class Masque {
  private groupes: { o: Object3D; b: Box3 }[][] = []
  private caches = new Set<Object3D>()
  private ray = new Ray()

  /** Les SEULS objets qui peuvent s'effacer quand ils gênent (liste explicite, au cas par cas) ; une liste dans la
   *  liste : ceux-là s'effacent ensemble. */
  preparer(objets: (Object3D | Object3D[])[]): void {
    this.liberer()
    this.groupes = objets.map((x) => (Array.isArray(x) ? x : [x]).flatMap((o) => {
      o.updateMatrixWorld(true)
      const b = new Box3().setFromObject(o)
      return b.isEmpty() ? [] : [{ o, b }]
    }))
  }

  /** Rend visible tout ce qui avait été caché. */
  liberer(): void {
    for (const o of this.caches) o.visible = true
    this.caches.clear()
  }

  /** À chaque image : `oeil` la caméra, `cibles` ce qui doit se voir. */
  image(oeil: Vector3, cibles: Vector3[]): void {
    for (const groupe of this.groupes) {
      const gene = groupe.some(({ b }) => this.gene(b, oeil, cibles))
      for (const { o } of groupe) {
        if (gene && !this.caches.has(o)) { if (!o.visible) continue; o.visible = false; this.caches.add(o) }
        else if (!gene && this.caches.has(o)) { o.visible = true; this.caches.delete(o) }
      }
    }
  }

  private gene(b: Box3, oeil: Vector3, cibles: Vector3[]): boolean {
    const p = new Vector3()
    for (const c of cibles) {
      if (b.containsPoint(c)) continue
      if (b.containsPoint(oeil)) return true
      this.ray.origin.copy(oeil)
      this.ray.direction.copy(c).sub(oeil).normalize()
      if (this.ray.intersectBox(b, p) && oeil.distanceTo(p) < oeil.distanceTo(c) - 0.3) return true
    }
    return false
  }
}
