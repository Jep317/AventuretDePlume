// Ce qui reste d'une maison effacée devant la caméra (Jérémie, 22/12 : la rangée d'en face de la rue laissait une
// pelouse vide ; « le bas des maisons », choisi sur image). La maison est COUPÉE à hauteur de genou, comme une maison
// de poupée ouverte : ses vrais murs peints et sa porte jusqu'à la coupe, l'épaisseur des murs en pierre, un plancher.
// Les triangles sont vraiment coupés (pas un plan de coupe du rendu) : un rayon (le doigt, src/cadrage.ts) ne touche
// que ce qui se voit. Pour une maison de `_village.facade` : origine au pied du milieu du mur de devant, corps vers -z.
import { BoxGeometry, BufferGeometry, Float32BufferAttribute, Group, Matrix4, Mesh, MeshStandardMaterial, Vector3, type Object3D } from 'three'

const PIERRE = new MeshStandardMaterial({ color: '#B5A992', roughness: 1 })
const PLANCHES = ['#94795B', '#8A7054', '#9C8163'].map((color) => new MeshStandardMaterial({ color, roughness: 1 }))
const MUR = 0.13            // l'épaisseur des murs, vue sur la coupe

/** Un sommet : position (3), normale (3), image (2). */
type Sommet = number[]
const entre = (a: Sommet, b: Sommet, y: number): Sommet => { const k = (y - a[1]) / (b[1] - a[1]); return a.map((v, i) => v + (b[i] - v) * k) }

/** La géométrie de `m`, dans le repère `versMaison`, sans ce qui dépasse de `haut`. */
function couper(m: Mesh, versMaison: Matrix4, haut: number): BufferGeometry {
  const g = m.geometry, P = g.getAttribute('position'), N = g.getAttribute('normal'), U = g.getAttribute('uv'), I = g.index
  const p = new Vector3(), n = new Vector3()
  const lire = (k: number): Sommet => {
    p.fromBufferAttribute(P, k).applyMatrix4(versMaison)
    n.fromBufferAttribute(N, k).transformDirection(versMaison)
    return [p.x, p.y, p.z, n.x, n.y, n.z, U ? U.getX(k) : 0, U ? U.getY(k) : 0]
  }
  const garde: Sommet[] = []
  for (let t = 0, fin = I ? I.count : P.count; t < fin; t += 3) {
    const tri = [0, 1, 2].map((k) => lire(I ? I.getX(t + k) : t + k)), reste: Sommet[] = []
    tri.forEach((a, k) => {
      const b = tri[(k + 1) % 3]
      if (a[1] <= haut) reste.push(a)
      if (a[1] <= haut !== b[1] <= haut) reste.push(entre(a, b, haut))
    })
    for (let k = 2; k < reste.length; k++) garde.push(reste[0], reste[k - 1], reste[k])
  }
  const r = new BufferGeometry()
  r.setAttribute('position', new Float32BufferAttribute(garde.flatMap((s) => s.slice(0, 3)), 3))
  r.setAttribute('normal', new Float32BufferAttribute(garde.flatMap((s) => s.slice(3, 6)), 3))
  r.setAttribute('uv', new Float32BufferAttribute(garde.flatMap((s) => s.slice(6, 8)), 2))
  return r
}

/** Le bas d'une maison, coupée à `haut` mètres de son pied ; à poser à sa place (même parent, même pose). */
export function basDeMaison(maison: Object3D, haut: number): Group {
  const bas = new Group()
  bas.name = 'bas:' + maison.name
  bas.position.copy(maison.position)
  bas.quaternion.copy(maison.quaternion)
  bas.scale.copy(maison.scale)
  maison.updateMatrixWorld(true)
  const inverse = maison.matrixWorld.clone().invert()
  let x = 0, fond = 0
  maison.traverse((o) => {
    const m = o as Mesh
    if (!m.isMesh) return
    const g = couper(m, new Matrix4().multiplyMatrices(inverse, m.matrixWorld), haut)
    if (!g.getAttribute('position').count) return
    g.computeBoundingBox()
    x = Math.max(x, g.boundingBox!.max.x)
    fond = Math.min(fond, g.boundingBox!.min.z)
    const c = new Mesh(g, m.material)
    c.receiveShadow = true
    bas.add(c)
  })
  const boite = (larg: number, h: number, prof: number, cx: number, cy: number, cz: number, mat: MeshStandardMaterial) => {
    const b = new Mesh(new BoxGeometry(larg, h, prof), mat)
    b.position.set(cx, cy, cz)
    b.receiveShadow = true
    bas.add(b)
  }
  // Les murs, un cheveu en retrait des murs peints (sinon les deux surfaces se disputent l'image).
  const r = 0.01, w = 2 * (x - r), d = -fond - 2 * r, zc = fond / 2
  for (const z of [-r - MUR / 2, fond + r + MUR / 2]) boite(w, haut, MUR, 0, haut / 2, z, PIERRE)
  for (const s of [-1, 1]) boite(MUR, haut, d - 2 * MUR, s * (x - r - MUR / 2), haut / 2, zc, PIERRE)
  // Le plancher : des lames le long de la maison, de trois bruns voisins.
  const lames = 6, l = (d - 2 * MUR) / lames
  for (let k = 0; k < lames; k++) boite(w - 2 * MUR, 0.05, l, 0, 0.045, fond + r + MUR + l * (k + 0.5), PLANCHES[(k * 2) % 3 === 0 ? 0 : k % 3])
  return bas
}
