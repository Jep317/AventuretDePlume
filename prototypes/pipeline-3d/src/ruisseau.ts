// Le ruisseau du jardin des mots, d'un bout à l'autre (choix de Jérémie, 23/12 : l'eau vient de la colline des grottes).
// Il sort des rochers à droite de la bouche des grottes, descend la colline à gauche du moulin, passe sous la voie (un petit pont de pierre, atelier/objets/voie_pont.py) et le
// chemin du village, longe le jardin et se jette dans la rivière. Un seul tracé, lu par l'entrée des grottes
// (grottes-relief.ts), la rive du moulin (riviere-relief.ts), le jardin (jardin-monde.ts) et l'île (ile-plan.ts).
import { BoxGeometry, BufferAttribute, CatmullRomCurve3, CylinderGeometry, Mesh, MeshStandardMaterial, Vector3, type BufferGeometry, type Color } from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { ton } from './matieres'

/** Le tracé, de la source à la rivière : [x, z, niveau de l'eau sur l'île, niveau sur la rive du moulin], en mètres dans
 *  le repère de l'île (celui de la rive du moulin). */
export const TRACE: [number, number, number, number][] = [
  [-17.4, -27.3, 15.9, 6.6], [-16.3, -25.4, 14.2, 6.3], [-14.6, -23, 12.6, 5.5], [-14.2, -20.5, 11, 4.5], [-14.2, -17, 8.9, 3.2],
  [-15.5, -12.5, 7.7, 0.9], [-17.2, -9, 6.5, -0.4], [-18.6, -5, 5.8, -0.9], [-19.4, -1.5, 5.2, -1.4], [-19.5, 1.5, 5.17, -1.43],
  [-18.4, 3.5, 5.15, -1.46], [-17, 6.5, 5.13, -1.5], [-16.2, 8.5, 5.11, -1.53], [-14.8, 11.4, 5.09, -1.57], [-13.1, 13.6, 5.07, -1.6],
  [-11.5, 15.3, 5.05, -1.65], [-10.6, 17.1, 5.02, -1.7], [-10.2, 19, 4.98, -1.8], [-10.3, 20.8, 4.9, -1.9], [-10, 22.6, 4.3, -2.1],
  [-9, 24.6, 3.4, -2.4], [-7.2, 26.8, 2.2, -2.7], [-4.5, 29.5, 1.1, -3.1], [-1.5, 31, 0.9, -3.4],
]
/** La largeur de l'eau, à cette distance (m) de la source : un filet qui grossit. */
export const largeurEau = (s: number, pleine: number): number => pleine * Math.min(1, 0.45 + s / 22)

/** Un ruisseau dans un relief : le terrain se creuse sous lui, l'eau y coule à son niveau. */
export interface Lit {
  /** La distance au fil de l'eau, et le niveau de l'eau à cet endroit (Infinity au loin). */
  pres(x: number, z: number): [number, number]
  /** La hauteur du terrain, creusé là où passe l'eau. */
  creuser(x: number, z: number, y: number): number
  /** Le fil de l'eau, un point tous les `pas` mètres ; `sol` : le terrain tel qu'il est DESSINÉ (l'eau ne passe jamais dessous). */
  fil(pas: number, sol?: (x: number, z: number) => number): Vector3[]
}
/** `points` : [x, niveau de l'eau, z], de la source au bout ; `demi` : la demi-largeur du fond ; `raide` : la pente des
 *  berges ; `ouverts` : combien de points, au bout, restent sans talus (là où il se jette dans la rivière). À flanc de
 *  colline, la rive du bas serait sous l'eau : un petit talus la relève. */
export function lit(points: [number, number, number][], demi: number, raide: number, { profond = 0.3, ouverts = 0 } = {}): Lit {
  const PORTEE = 5, x0 = Math.min(...points.map((p) => p[0])) - PORTEE, x1 = Math.max(...points.map((p) => p[0])) + PORTEE
  const z0 = Math.min(...points.map((p) => p[2])) - PORTEE, z1 = Math.max(...points.map((p) => p[2])) + PORTEE
  const auPlusPres = (x: number, z: number): [number, number, number] => {
    if (x < x0 || x > x1 || z < z0 || z > z1) return [Infinity, 0, 0]
    let d = Infinity, y = 0, n = 0
    for (let i = 0; i < points.length - 1; i++) {
      const a = points[i], b = points[i + 1], dx = b[0] - a[0], dz = b[2] - a[2]
      const t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[2]) * dz) / (dx * dx + dz * dz))), e = Math.hypot(x - a[0] - t * dx, z - a[2] - t * dz)
      if (e < d) { d = e; y = a[1] + (b[1] - a[1]) * t; n = i }
    }
    return [d, y, n]
  }
  const pres = (x: number, z: number): [number, number] => { const [d, y] = auPlusPres(x, z); return [d, y] }
  const bord = demi + profond / raide
  return {
    pres,
    creuser(x, z, y) {
      const [d, eau, n] = auPlusPres(x, z)
      if (d > PORTEE) return y
      const talus = d > bord && n < points.length - 1 - ouverts ? eau + 0.12 - Math.max(0, d - bord - 0.5) * 0.6 : -Infinity
      return Math.min(Math.max(y, talus), eau - profond + Math.max(0, d - demi) * raide)
    },
    fil(pas, sol) {
      const c = new CatmullRomCurve3(points.map(([x, , z]) => new Vector3(x, 0, z)), false, 'centripetal')
      return c.getSpacedPoints(Math.round(c.getLength() / pas)).map((p) => p.setY(Math.max(pres(p.x, p.z)[1], sol ? sol(p.x, p.z) + 0.04 : -Infinity)))
    },
  }
}

/** Un petit pont de planches et ses deux mains courantes, au-dessus de l'eau : le milieu, le sens de la marche, la longueur et la largeur. */
export function petitPont(milieu: Vector3, cap: number, long: number, large: number, rampe = true): Mesh {
  const l: BufferGeometry[] = [], n = Math.round(long / 0.23), sx = Math.sin(cap), cz = Math.cos(cap)
  const ajouter = (g: BufferGeometry, c: Color) => {
    const q = g.toNonIndexed(), k = new Float32Array(q.attributes.position.count * 3)
    for (let i = 0; i < k.length; i += 3) k.set([c.r, c.g, c.b], i)
    q.deleteAttribute('uv')
    l.push(q.setAttribute('color', new BufferAttribute(k, 3)))
  }
  const en = (g: BufferGeometry, u: number, v: number, y: number) => g.translate(milieu.x + sx * u + cz * v, milieu.y + y, milieu.z + cz * u - sx * v)
  for (let k = 0; k < n; k++) { const u = (k - (n - 1) / 2) * 0.23; ajouter(en(new BoxGeometry(large, 0.08, 0.2).rotateY(cap), u, 0, 0.1 * Math.cos(u * Math.PI / long)), ton('planche', 1.4 + (k % 3) * 0.3)) }
  if (rampe) for (const s of [-1, 1]) {
    const v = s * (large / 2 - 0.04)
    for (const u of [-long * 0.42, 0, long * 0.42]) ajouter(en(new CylinderGeometry(0.045, 0.05, 0.75, 6), u, v, 0.34), ton('bois', 1.6))
    ajouter(en(new CylinderGeometry(0.03, 0.03, long * 0.92, 6).rotateX(Math.PI / 2).rotateY(cap), 0, v, 0.68), ton('bois', 1.6))
  }
  const g = mergeGeometries(l)
  g.computeVertexNormals()
  const m = new Mesh(g, new MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.92 }))
  m.castShadow = m.receiveShadow = true
  return m
}
