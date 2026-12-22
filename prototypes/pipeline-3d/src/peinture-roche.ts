// Peindre sur la roche : des dessins à l'ocre, au charbon et à la craie, posés sur la paroi d'une salle des grottes. Sorti
// de la salle peinte (le passage de Pistache) au deuxième usage : la salle des cristaux (celui de Paillette).
import { BufferAttribute, CanvasTexture, DoubleSide, Mesh, MeshStandardMaterial, PlaneGeometry, Raycaster, SRGBColorSpace, Vector3 } from 'three'

export const bruitDe = (i: number, j: number) => { const v = Math.sin(i * 91.7 + j * 47.3) * 43758.5453; return v - Math.floor(v) }

// ─── Les dessins, à l'ocre, au charbon et à la craie ─────────────────────────────────────────────────────────────
export const OCRE = '#C4622D', ROUGE = '#9E3322', CHARBON = '#2A211B', CRAIE = '#F1E4C8', JAUNE = '#E9B04A'
export type Dessin = (g: CanvasRenderingContext2D) => void
/** Un trait de pinceau : épais, un peu tremblé (deux passes décalées). */
export function trait(g: CanvasRenderingContext2D, d: string, couleur: string, e = 12): void {
  const p = new Path2D(d)
  g.strokeStyle = couleur; g.lineCap = g.lineJoin = 'round'
  g.globalAlpha = 0.9; g.lineWidth = e; g.stroke(p)
  g.save(); g.translate(3, 2); g.globalAlpha = 0.35; g.lineWidth = e * 1.35; g.stroke(p); g.restore()
  g.globalAlpha = 1
}
export function tache(g: CanvasRenderingContext2D, d: string, couleur: string): void { g.globalAlpha = 0.92; g.fillStyle = couleur; g.fill(new Path2D(d)); g.globalAlpha = 1 }
export function main(g: CanvasRenderingContext2D, x: number, y: number, s: number, a: number, couleur: string): void {
  g.save(); g.translate(x, y); g.rotate(a); g.scale(s, s)
  tache(g, 'M-24 0a24 26 0 1 0 48 0a24 26 0 1 0 -48 0z', couleur)
  for (const [x1, y1] of [[-34, -14], [-20, -52], [0, -60], [20, -52]]) trait(g, `M${x1 * 0.45} -8L${x1} ${y1}`, couleur, 13)
  g.restore()
}
function image(dessin: Dessin): CanvasTexture {
  const c = document.createElement('canvas')
  c.width = 1024; c.height = 512
  const g = c.getContext('2d')!
  dessin(g)
  // la pierre mange un peu la peinture : de petits trous
  g.globalCompositeOperation = 'destination-out'
  for (let i = 0; i < 900; i++) { g.globalAlpha = 0.25 + bruitDe(i, 7) * 0.5; g.beginPath(); g.arc(bruitDe(i, 5) * 1024, bruitDe(i, 6) * 512, 0.8 + bruitDe(i, 8) * 2.4, 0, 7); g.fill() }
  const t = new CanvasTexture(c)
  t.colorSpace = SRGBColorSpace
  t.anisotropy = 4
  return t
}
/** Une image peinte SUR la roche : une grille dont chaque point est posé sur la paroi, vue depuis `oeil` (repère de la salle). */
export function peindre(roche: Mesh, dessin: Dessin, oeil: Vector3, centre: Vector3, l: number, h: number): Mesh {
  const geo = new PlaneGeometry(l, h, 40, 20), pos = geo.getAttribute('position') as BufferAttribute
  const d = centre.clone().sub(oeil).setY(0).normalize(), droite = new Vector3().crossVectors(d, new Vector3(0, 1, 0)), r = new Raycaster()
  for (let i = 0; i < pos.count; i++) {
    const p = centre.clone().addScaledVector(droite, pos.getX(i)).setY(centre.y + pos.getY(i))
    const de = p.clone().addScaledVector(d, -p.clone().sub(oeil).dot(d))          // des rayons parallèles : le dessin ne se déforme pas
    r.set(de, d)
    const t = r.intersectObject(roche, false)[0]
    if (t) p.copy(t.point)
    p.addScaledVector(d, -0.025)
    pos.setXYZ(i, p.x, p.y, p.z)
  }
  geo.computeVertexNormals()
  const m = new Mesh(geo, new MeshStandardMaterial({ map: image(dessin), transparent: true, depthWrite: false, roughness: 0.95, side: DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }))
  m.receiveShadow = true
  return m
}
