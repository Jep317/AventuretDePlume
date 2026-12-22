// Ce qui se met entre la caméra et la scène est caché tant qu'il gêne, MAIS SEULEMENT ce qu'on a désigné, lieu par
// lieu (Jérémie, 21/12 23 h 44 : « attention avec ta règle d'effacer tout décor entre Plume et moi, ça casse beaucoup
// de choses ; il faut mieux gérer ça au cas par cas quand ça gêne vraiment, comme les maisons dans la rue »).
// Avant, tout objet du décor de 40 cm à 25 m pouvait disparaître : le poteau de la place, le filet du quai, la
// boulangerie vue de sa propre rue s'effaçaient dès que la caméra tournait. Maintenant la page donne la LISTE des
// objets qui ont le droit de s'effacer (dans un fichier de décor : `"cache": true`, voir decor.ts, cachables()).
// Est caché un objet de la liste qui contient la caméra, ou que traverse la ligne de la caméra à ce qu'elle regarde
// (Plume, le point visé), sans contenir ce point lui-même.
import { Box3, Ray, Vector3, type Object3D } from 'three'

export class Masque {
  private boites: { o: Object3D; b: Box3 }[] = []
  private caches = new Set<Object3D>()
  private ray = new Ray()

  /** Les SEULS objets qui peuvent s'effacer quand ils gênent (liste explicite, au cas par cas). */
  preparer(objets: Object3D[]): void {
    this.liberer()
    this.boites = []
    for (const o of objets) {
      o.updateMatrixWorld(true)
      const b = new Box3().setFromObject(o)
      if (!b.isEmpty()) this.boites.push({ o, b })
    }
  }

  /** Rend visible tout ce qui avait été caché. */
  liberer(): void {
    for (const o of this.caches) o.visible = true
    this.caches.clear()
  }

  /** À chaque image : `oeil` la caméra, `cibles` ce qui doit se voir. */
  image(oeil: Vector3, cibles: Vector3[]): void {
    const p = new Vector3()
    for (const { o, b } of this.boites) {
      let gene = false
      for (const c of cibles) {
        if (b.containsPoint(c)) continue
        if (b.containsPoint(oeil)) { gene = true; break }
        const d = oeil.distanceTo(c)
        this.ray.origin.copy(oeil)
        this.ray.direction.copy(c).sub(oeil).normalize()
        if (this.ray.intersectBox(b, p) && oeil.distanceTo(p) < d - 0.3) { gene = true; break }
      }
      if (gene && !this.caches.has(o)) { if (!o.visible) continue; o.visible = false; this.caches.add(o) }
      else if (!gene && this.caches.has(o)) { o.visible = true; this.caches.delete(o) }
    }
  }
}
