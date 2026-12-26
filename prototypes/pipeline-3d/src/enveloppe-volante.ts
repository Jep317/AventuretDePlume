// L'enveloppe volante (24/12, Jérémie : « Ça marche pour les non oiseaux ? ») : de quoi planer sans ailes. Une grande
// enveloppe « par avion » se déplie au-dessus du dos et porte celui qui s'y tient par quatre cordes. Au sol, elle
// est rangée : on ne la voit pas. La même pour tous : elle s'accroche aux ancres de la fiche (« dos »), sans pièce taillée.
//   const e = new EnveloppeVolante(perso) ; e.ouverte = 0 à 1 ; e.image(t, dt) après la pose ; e.bout('L') : où finit
//   la voile (filets de vent) ; e.enlever().
import { BufferAttribute, BufferGeometry, CanvasTexture, CylinderGeometry, DoubleSide, Group, Mesh, MeshStandardMaterial, SRGBColorSpace, Vector3 } from 'three'
import type { Personnage } from './personnage'

/** Dépliée : demi-largeur, longueur du rectangle, longueur du rabat (en pointe, devant), hauteur au-dessus du dos (m). */
const L = 1, P = 0.92, RABAT = 0.42, HAUT = 0.62
/** Combien les bouts retombent. */
const CREUX = 0.2
const NX = 24, NY = 12

/** L'enveloppe ouverte, vue de dessus : papier crème, bord rouge et bleu, timbre au cœur, plis du dos et rabat. */
function papier(): CanvasTexture {
  const c = document.createElement('canvas')
  c.width = 512
  const ech = c.width / (2 * L), rabat = RABAT * ech, bas = P * ech
  c.height = Math.round(rabat + bas)
  const g = c.getContext('2d')!, W = c.width, H = c.height
  g.fillStyle = '#FFF4DA'; g.fillRect(0, 0, W, H)
  // le rabat : la doublure bleue de l'enveloppe
  g.fillStyle = '#7FB6DE'; g.fillRect(0, 0, W, rabat)
  g.fillStyle = '#A9D0EC'
  for (let y = 0; y < rabat; y += 26) for (let x = (y / 26) % 2 ? 13 : 0; x < W; x += 26) { g.beginPath(); g.arc(x, y, 5, 0, 7); g.fill() }
  // les plis
  g.strokeStyle = '#DCC99F'; g.lineWidth = 5
  g.beginPath(); g.moveTo(0, H); g.lineTo(W / 2, rabat + bas * 0.42); g.lineTo(W, H); g.stroke()
  // le bord « par avion » : des biais rouges et bleus, sur trois côtés
  const b = 26, biais = (x: number, y: number, dx: number, dy: number, n: number) => {
    for (let i = 0; i < n; i++) {
      g.fillStyle = i % 2 ? '#2F6FB5' : '#D8463C'
      const u = i * 40, [ax, ay] = [x + dx * u, y + dy * u], [px, py] = [dy ? b : 0, dx ? b : 0]
      g.beginPath(); g.moveTo(ax, ay); g.lineTo(ax + dx * 24, ay + dy * 24); g.lineTo(ax + dx * 34 + px, ay + dy * 34 + py); g.lineTo(ax + dx * 10 + px, ay + dy * 10 + py); g.fill()
    }
  }
  biais(0, rabat, 0, 1, 9); biais(W - b, rabat, 0, 1, 9); biais(0, H - b, 1, 0, 14); biais(0, rabat, 1, 0, 14)
  // le timbre
  g.save(); g.translate(W * 0.8, rabat + bas * 0.3)
  g.fillStyle = '#FFFFFF'; g.fillRect(-36, -40, 72, 80)
  g.fillStyle = '#F2B632'; g.fillRect(-29, -33, 58, 66)
  g.fillStyle = '#D8463C'; g.beginPath(); g.moveTo(0, 20); g.bezierCurveTo(-42, -8, -16, -34, 0, -13); g.bezierCurveTo(16, -34, 42, -8, 0, 20); g.fill()
  g.restore()
  const t = new CanvasTexture(c)
  t.colorSpace = SRGBColorSpace
  t.anisotropy = 4
  return t
}
/** Un point de la voile : u de -1 à 1 (gauche, droite), v de 0 (bas) à 1 (haut du rabat). */
function point(u: number, v: number, vent: number): [number, number, number] {
  const long = P + RABAT * (1 - Math.abs(u)), y = v * long - P / 2
  // les bouts retombent, le milieu gonfle ; le bord de fuite bat un peu
  return [u * L * (1 - 0.05 * u * u), y, CREUX * u * u - 0.07 * Math.sin(Math.PI * v) + 0.025 * (1 - v) * Math.sin(vent + 5 * u)]
}

const HAUT_Y = new Vector3(0, 1, 0)
export class EnveloppeVolante {
  /** Dépliée (1) ou rangée (0) : la page le règle à chaque image. */
  ouverte = 0
  private readonly voile = new Group()
  private readonly pos: BufferAttribute
  private readonly geo = new BufferGeometry()
  private readonly cordes: { m: Mesh; cote: 'L' | 'R'; u: number; v: number }[] = []
  private readonly dos: Vector3
  private readonly e: number

  constructor(readonly b: Personnage) {
    const dos = b.fiche.ancres.dos
    if (!dos?.centre) throw new Error(`${b.fiche.nom} n'a pas d'ancre « dos ».`)
    this.dos = new Vector3().fromArray(dos.centre)
    this.e = b.fiche.taille / 0.9
    const uv = new Float32Array((NX + 1) * (NY + 1) * 2), ix: number[] = []
    this.pos = new BufferAttribute(new Float32Array((NX + 1) * (NY + 1) * 3), 3)
    for (let j = 0; j <= NY; j++) for (let i = 0; i <= NX; i++) {
      const u = (2 * i) / NX - 1, n = j * (NX + 1) + i, [, y] = point(u, j / NY, 0)
      uv.set([(u + 1) / 2, (y + P / 2) / (P + RABAT)], n * 2)
      if (i < NX && j < NY) ix.push(n, n + NX + 1, n + 1, n + 1, n + NX + 1, n + NX + 2)
    }
    this.geo.setAttribute('position', this.pos)
    this.geo.setAttribute('uv', new BufferAttribute(uv, 2))
    this.geo.setIndex(ix)
    this.gonfler(0)
    const m = new Mesh(this.geo, new MeshStandardMaterial({ map: papier(), side: DoubleSide, roughness: 0.85 }))
    m.castShadow = true
    this.voile.add(m)
    b.racine.add(this.voile)
    const fil = new MeshStandardMaterial({ color: '#8A5A34', roughness: 0.9 }), brin = new CylinderGeometry(0.009, 0.009, 1, 6)
    for (const cote of ['L', 'R'] as const) for (const v of [0.25, 0.75]) {
      const c = new Mesh(brin, fil)
      b.racine.add(c)
      this.cordes.push({ m: c, cote, u: cote === 'L' ? 0.62 : -0.62, v })
    }
    this.image(0)
  }
  private gonfler(vent: number): void {
    for (let j = 0; j <= NY; j++) for (let i = 0; i <= NX; i++) this.pos.setXYZ(j * (NX + 1) + i, ...point((2 * i) / NX - 1, j / NY, vent))
    this.pos.needsUpdate = true
    this.geo.computeVertexNormals()
  }
  /** Le bout de la voile, d'un côté (monde) : là où l'air file. */
  bout(cote: 'L' | 'R'): Vector3 {
    return this.voile.localToWorld(new Vector3(...point(cote === 'L' ? 1 : -1, 0.1, 0)))
  }
  /** Après la pose du personnage : les cordes partent de ses mains. */
  image(t: number): void {
    const k = this.ouverte, e = this.e
    this.gonfler(t * 9)
    this.voile.scale.setScalar(e * Math.max(k, 0.001))
    this.voile.visible = k > 0.02
    this.voile.position.set(0, this.dos.y + 0.02 * e * k, this.dos.z - e * (0.07 + (HAUT - 0.07) * k))
    this.voile.updateMatrixWorld(true)
    for (const c of this.cordes) {
      c.m.visible = k > 0.35
      if (!c.m.visible) continue
      const main = this.b.position('hand' + c.cote), a = new Vector3(...point(c.u, c.v, t * 9)).multiply(this.voile.scale).add(this.voile.position)
      const d = a.clone().sub(main)
      c.m.position.copy(main).addScaledVector(d, 0.5)
      c.m.scale.set(1, d.length(), 1)
      c.m.quaternion.setFromUnitVectors(HAUT_Y, d.normalize())
    }
  }
  enlever(): void {
    this.voile.removeFromParent()
    this.geo.dispose()
    const m = (this.voile.children[0] as Mesh).material as MeshStandardMaterial
    m.map?.dispose(); m.dispose()
    this.cordes.forEach((c, i) => { c.m.removeFromParent(); if (!i) { c.m.geometry.dispose(); (c.m.material as MeshStandardMaterial).dispose() } })
  }
}
