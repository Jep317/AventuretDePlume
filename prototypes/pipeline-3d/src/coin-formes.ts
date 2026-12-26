// Les petites formes des coins cachés (cascade.ts, atelier-phare.ts, terrier.ts), faites dans le code : poser une pièce,
// un bloc de pierre, une image dessinée, l'objet choisi qui va vers les mains du héros.
import { BufferGeometry, CanvasTexture, DodecahedronGeometry, DoubleSide, Mesh, MeshStandardMaterial, SRGBColorSpace, Vector3, type Material, type Object3D } from 'three'
import { hexton, type Famille } from './matieres'

/** Un tirage entre 0 et 1, toujours le même pour les mêmes numéros. */
export const alea = (i: number, j: number) => { const v = Math.sin(i * 73.1 + j * 31.7) * 43758.5453; return v - Math.floor(v) }
export const mat = (f: Famille, k: number) => new MeshStandardMaterial({ color: hexton(f, k), roughness: 0.92, flatShading: true })
/** Une matière lisse, d'une couleur (vue des deux côtés). */
export const lisse = (c: string) => new MeshStandardMaterial({ color: c, roughness: 0.75, side: DoubleSide })
export function pose(ou: Object3D, g: BufferGeometry, m: Material, x: number, y: number, z: number): Mesh {
  const o = new Mesh(g, m)
  o.position.set(x, y, z)
  o.castShadow = o.receiveShadow = true
  ou.add(o)
  return o
}
/** Un bloc de pierre à facettes, un peu cabossé (le même pour le même numéro). */
export function bloc(r: number, n: number, detail = 1): BufferGeometry {
  const g = new DodecahedronGeometry(r, detail), P = g.attributes.position
  // Les coins partagés bougent ensemble (la bosse dépend de la place, pas du rang) : pas de trou entre les facettes.
  for (let i = 0; i < P.count; i++) {
    const x = P.getX(i) / r, y = P.getY(i) / r, z = P.getZ(i) / r
    const k = 0.9 + 0.16 * Math.sin(x * 3.1 + n) * Math.cos(y * 2.7 - n) + 0.08 * Math.sin(z * 5.3 + n * 2)
    P.setXYZ(i, P.getX(i) * k, P.getY(i) * k, P.getZ(i) * k)
  }
  g.computeVertexNormals()
  return g
}
/** Une image dessinée dans le code. */
export function toile(l: number, h: number, dessin: (g: CanvasRenderingContext2D) => void): CanvasTexture {
  const c = document.createElement('canvas')
  c.width = l; c.height = h
  dessin(c.getContext('2d')!)
  const t = new CanvasTexture(c)
  t.colorSpace = SRGBColorSpace
  return t
}
/** L'objet choisi va vers les mains du héros, en tournant, et y disparaît. */
export class Don {
  private d: { o: Object3D; t: number; de: Vector3; a: Vector3 } | null = null
  /** `a` : un point du monde. */
  vers(o: Object3D, a: Vector3): void { this.d = { o, t: 0, de: o.position.clone(), a: o.parent!.worldToLocal(a.clone()) } }
  image(dt: number): void {
    const d = this.d
    if (!d) return
    d.t += dt
    const k = Math.min(1, d.t / 1.3), s = k * k * (3 - 2 * k)
    d.o.position.copy(d.de).lerp(d.a, s)
    d.o.position.y += Math.sin(s * Math.PI) * 0.25
    d.o.rotation.y += dt * 4
    d.o.scale.setScalar(k > 0.85 ? Math.max(0.01, (1 - k) / 0.15) : 1)
    if (k >= 1) { d.o.visible = false; this.d = null }
  }
}
