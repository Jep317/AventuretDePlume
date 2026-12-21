// Ce qui se met entre la caméra et la scène (un mur, une maison du village voisin) est caché tant qu'il gêne
// (Jérémie, 21/12 : « Il faut les masquer selon les caméras pour que ça soit utilisable »). Commun aux lieux dehors.
// On travaille par objet du décor (une maison, un arbre), avec sa boîte : est caché ce qui contient la caméra, ou ce
// que traverse la ligne de la caméra à ce qu'elle regarde (Plume, le point visé), sans contenir ce point lui-même.
// Les grandes choses (le sol, les reliefs, plus de 25 m) et les petites (moins de 40 cm) ne sont jamais cachées.
import { Box3, Ray, Vector3, type Object3D } from 'three'

export class Masque {
  private boites: { o: Object3D; b: Box3 }[] = []
  private caches = new Set<Object3D>()
  private ray = new Ray()

  /** Les objets qui peuvent gêner : `racines` (les groupes des décors visibles), sauf `garder`. */
  preparer(racines: Object3D[], garder: (o: Object3D) => boolean = () => false): void {
    this.liberer()
    this.boites = []
    for (const r of racines) {
      r.updateMatrixWorld(true)
      for (const o of r.children) {
        if (garder(o)) continue
        const b = new Box3().setFromObject(o)
        if (b.isEmpty()) continue
        const s = b.getSize(new Vector3())
        if (Math.max(s.x, s.y, s.z) > 25 || Math.max(s.x, s.y, s.z) < 0.4) continue
        this.boites.push({ o, b })
      }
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
