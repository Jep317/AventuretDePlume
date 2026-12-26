import {
  BufferAttribute, BufferGeometry, CanvasTexture, Color, DirectionalLight, DoubleSide, Group, HemisphereLight, InstancedMesh, Matrix4, Mesh, MeshStandardMaterial, OrthographicCamera,
  Plane, Quaternion, Scene, SRGBColorSpace, Vector3,
} from 'three'
import { dalle } from './maison/dehors'
import { LAYERS, edgeAt } from '../map/scenery'
import { F, Modele, bruit, hasard } from './modeler'
import { TACTILE, cadrer, prendre } from './moteur'
import {
  VERTS, arbreRond, barriere, buisson, champignon, fleurs, lanterne, livreOuvert, maisonnette, moulin, peuplier, pileLivres, rocher, roseau, sapin, toitTuiles, type Verts,
} from './nature'

/**
 * Une île de la carte en vue oblique : un vrai relief (plage, talus, collines, montagne), des arbres et des
 * hameaux modelés, éclairés avec leurs ombres, dessinés UNE fois dans un canvas. La page défile donc sans 3D.
 *
 * Repère : x en px de la carte, y en px vers le bas (celui de map/layout.ts). Un point du plateau garde
 * exactement sa place à l'écran : les pastilles et les chemins n'ont pas à bouger.
 */
const S = Math.SQRT1_2
const C = Math.SQRT1_2
/** Hauteur du plateau où passent le chemin et les pastilles. */
const PLATEAU = 30
/** Débord du canvas autour de l'île (lagon, arbres du bord, ombres). */
export const BORD = 56

export interface ThemeIle {
  herbe: [string, string, string]
  chemin: [string, string]
  arbres: ((m: Modele, g: number) => void)[]
  fleurs: string[]
  scenes: ((m: Modele) => void)[]
}
export interface PlanIle {
  W: number
  H: number
  top: number
  bottom: number
  graine: number
  theme: ThemeIle
  /** Ronds plats (pastilles, panneau) : x, y, rayon ; `socle` : une dalle de pierre dessous. */
  plats: { x: number; y: number; r: number; socle?: boolean }[]
  /** `dalles` : des pierres posées dans l'herbe, comme devant la maison des compagnons, au lieu de la terre battue. */
  chemins: { pts: [number, number][]; petit: boolean; dalles?: boolean }[]
  scenes: { x: number; y: number; i: number }[]
  lisiere: { x: number; y: number; k: number; i: number }[]
  montagne?: { x: number; y: number }
  /** La maison des compagnons (île de Plume) : `k` px pour une unité de la maison, `cle` change avec elle. */
  maison?: { x: number; y: number; k: number; cle: string; faire: () => Group }
}

const lisse = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)))
  return t * t * (3 - 2 * t)
}

const mare = (m: Modele) => {
  m.add(F.cylindre(0.62, 0.05, 0.6, 36), '#c9b48a', { p: [0, 0.0, 0], s: [1, 1, 0.8] })
  m.add(F.cylindre(0.55, 0.06, 0.55, 36), '#4fb6d8', { p: [0, 0.004, 0], s: [1, 1, 0.8], m: 'brillant' })
  m.add(F.anneau(0.3, 0.008), '#d8f3fb', { p: [0.08, 0.036, 0.05], r: [Math.PI / 2, 0, 0], s: [1, 0.7, 1] })
  for (const [x, z, r] of [[-0.3, 0.14, 0.09], [-0.16, 0.26, 0.06], [0.33, -0.12, 0.08]]) m.add(F.cylindre(r, 0.012, r, 14), '#6db655', { p: [x, 0.04, z] })
  m.add(F.boule(0.035, 8), '#f6a7c6', { p: [-0.3, 0.07, 0.14], haut: '#ffffff' })
  // un canard
  m.add(F.boule(0.09, 14), '#ffffff', { p: [0.1, 0.08, 0.1], s: [1.25, 0.8, 0.9] }).add(F.boule(0.055, 12), '#ffffff', { p: [0.2, 0.18, 0.12] }).add(F.cone(0.025, 0.06, 8), '#f59a2a', { p: [0.265, 0.175, 0.13], r: [0, 0, -1.5] })
  m.add(F.boule(0.01, 6), '#222', { p: [0.225, 0.2, 0.165] })
  for (const [x, z, g] of [[-0.55, -0.2, 1], [0.52, -0.28, 2], [0.6, 0.12, 3]]) roseau(m.dans([x, 0, z]), g)
  for (const [x, z, g] of [[-0.5, 0.35, 4], [0.45, 0.4, 5]]) rocher(m.dans([x, 0, z], [0, g, 0], 0.7), g)
  m.dans([0, 0, 0])
}
const champ = (c: string[]) => (m: Modele) => {
  for (let j = 0; j < 4; j++) {
    m.dans([0, 0, 0]).add(F.boite(1.3, 0.06, 0.13, 0.03), '#8a6242', { p: [0, 0.015, (j - 1.5) * 0.24] })
    for (let i = 0; i < 9; i++) fleurs(m.dans([(i - 4) * 0.145, 0.03, (j - 1.5) * 0.24], [0, 0, 0], 1.7), [c[j % c.length]], i + j * 9, 2, 0.04)
  }
  m.dans([0, 0, 0])
}
const hameau = (m: Modele) => {
  maisonnette(m.dans([-0.28, 0, -0.1], [0, 0.25, 0], 0.62), { toit: '#e07a4a' })
  maisonnette(m.dans([0.38, 0, 0.12], [0, -0.3, 0], 0.5), { toit: '#4d9ac0', toitSombre: '#33708f', volets: '#f0a04a', mur: '#fff6e6' })
  buisson(m.dans([0.02, 0, 0.32], [0, 0, 0], 0.6), VERTS.pre, 3, '#f28ab2')
  barriere(m.dans([-0.42, 0, 0.38], [0, 0.1, 0], 0.7), 3)
  m.dans([0, 0, 0])
}
const verger = (m: Modele) => {
  arbreRond(m.dans([-0.36, 0, -0.1], [0, 0, 0], 0.72), VERTS.pre, 11, '#ee4f4f')
  arbreRond(m.dans([0.34, 0, -0.14], [0, 1, 0], 0.66), VERTS.pre, 12, '#ffb52e')
  arbreRond(m.dans([0, 0, 0.12], [0, 2, 0], 0.6), VERTS.fonce, 13, '#ee4f4f')
  barriere(m.dans([0, 0, 0.36]), 5)
  // un panier de pommes
  m.dans([0.5, 0, 0.2]).add(F.tour([[0.07, 0], [0.1, 0.1], [0.095, 0.1]], 14), '#c08a4e').add(F.anneau(0.09, 0.01, Math.PI), '#9a6a38', { p: [0, 0.1, 0] })
  for (let i = 0; i < 5; i++) m.add(F.boule(0.035, 9), '#ee4f4f', { p: [Math.cos(i * 1.3) * 0.045, 0.11, Math.sin(i * 1.3) * 0.045], m: 'brillant' })
  m.dans([0, 0, 0])
}
const colline = (m: Modele) => {
  moulin(m.dans([0, 0.1, -0.05], [0, 0.15, 0], 1.05))
  for (let i = 0; i < 5; i++) meule(m, -0.55 + i * 0.27, 0.32 + (i % 2) * 0.09, i)
  m.dans([0, 0, 0])
}
const meule = (m: Modele, x: number, z: number, g: number) => m.dans([x, 0, z], [0, g, 0]).add(F.cylindre(0.08, 0.13, 0.08, 16), '#e0b04a', { p: [0, 0.08, 0], r: [Math.PI / 2, 0, 0], haut: '#f7d987' })
const bosquet = (V: Verts, W: Verts) => (m: Modele) => {
  arbreRond(m.dans([0, 0, -0.18], [0, 0, 0], 0.95), V, 21)
  arbreRond(m.dans([-0.38, 0, 0.02], [0, 1, 0], 0.74), W, 22)
  peuplier(m.dans([0.36, 0, -0.06], [0, 0, 0], 0.7), W, 23)
  buisson(m.dans([0.2, 0, 0.24], [0, 0, 0], 0.8), V, 24, '#ffffff')
  champignon(m.dans([-0.1, 0, 0.28], [0, 0, 0], 0.55))
  champignon(m.dans([-0.24, 0, 0.32], [0, 0, 0.1], 0.38), '#f0a04a')
  m.dans([0, 0, 0])
}
const bibliotheque = (m: Modele) => {
  pileLivres(m.dans([-0.3, 0, -0.05], [0, 0.3, 0], 0.95), 1)
  livreOuvert(m.dans([0.36, 0.02, 0.15], [0.12, -0.3, 0], 0.72), '#ef6b6b')
  lanterne(m.dans([0.1, 0, -0.2]))
  fleurs(m.dans([-0.2, 0, 0.35]), ['#c9a8f5', '#f6a7c6'], 4)
  m.dans([0, 0, 0])
}
const cabane = (m: Modele) => {
  // une maison dont le toit est un livre retourné
  m.dans([0, 0, 0]).add(F.cylindre(0.34, 0.5, 0.3, 28), '#efe0fb', { p: [0, 0.25, 0], haut: '#ffffff' })
  toitTuiles(m, 0.95, 0.42, 0.75, 0.46, '#9b7fd9', '#6f55b0', 6)
  m.add(F.planche((s) => { s.moveTo(-0.09, 0).lineTo(0.09, 0).lineTo(0.09, 0.17); s.absarc(0, 0.17, 0.09, 0, Math.PI, false) }, 0.04, 0.008), '#c98f55', { p: [0, 0, 0.3] })
  m.add(F.cylindre(0.05, 0.04, 0.05, 16), '#ffe08a', { p: [0, 0.4, 0.31], r: [Math.PI / 2, 0, 0], m: 'lumiere' })
  lanterne(m.dans([-0.42, 0, 0.3], [0, 3.1, 0], 0.8))
  buisson(m.dans([0.42, 0, 0.26], [0, 0, 0], 0.75), VERTS.lilas, 6)
  m.dans([0, 0, 0])
}

export const THEMES: Record<string, ThemeIle> = {
  dictees: {
    herbe: ['#5fa648', '#86c558', '#b4df78'], chemin: ['#c79a62', '#f1d9a4'],
    arbres: [(m, g) => arbreRond(m, VERTS.pre, g), (m, g) => arbreRond(m, VERTS.fonce, g), (m, g) => sapin(m, VERTS.sapin, g), (m, g) => buisson(m, VERTS.pre, g, '#ffd23f'), (m, g) => peuplier(m, VERTS.fonce, g)],
    fleurs: ['#ffffff', '#ffd23f', '#f28ab2', '#ef6b6b'],
    scenes: [bosquet(VERTS.pre, VERTS.fonce), mare, champ(['#ef6b6b', '#ffd23f', '#f28ab2', '#b79cf0']), colline, verger, hameau],
  },
  lecture: {
    herbe: ['#7fa870', '#a6c98a', '#d0e3b0'], chemin: ['#a98fc0', '#f0e2f7'],
    arbres: [(m, g) => arbreRond(m, VERTS.cerisier, g), (m, g) => arbreRond(m, VERTS.lilas, g), (m, g) => arbreRond(m, VERTS.pre, g), (m, g) => buisson(m, VERTS.pre, g, '#c9a8f5'), (m, g) => arbreRond(m, VERTS.cerisier, g + 4)],
    fleurs: ['#c9a8f5', '#ffffff', '#f6a7c6', '#8f73d6'],
    scenes: [bibliotheque, bosquet(VERTS.cerisier, VERTS.lilas), mare, cabane, champ(['#8f73d6', '#c9a8f5', '#f6a7c6', '#ffffff']), hameau],
  },
}
THEMES.syllabes = { ...THEMES.dictees, herbe: ['#d9b56a', '#ecd08c', '#f8e6b4'] }
THEMES.home = { ...THEMES.dictees, scenes: [verger, mare, champ(['#ef6b6b', '#ffd23f', '#f28ab2', '#b79cf0'])] }

/** La terre s'arrête net au ras de l'eau. */
const RAS = [new Plane(new Vector3(0, 1, 0), 0)]

/** Rend la main à la page toutes les 12 ms : peindre une île d'un trait figeait un téléphone plusieurs secondes. */
function pauses(encore: () => boolean): () => Promise<void> {
  let t = performance.now()
  return async () => {
    if (performance.now() - t < 12) return
    await new Promise((r) => setTimeout(r, 0))
    if (!encore()) throw new Error('île quittée')
    t = performance.now()
  }
}

export async function peindreIle(canvas: HTMLCanvasElement, P: PlanIle, dpr = Math.min(2, devicePixelRatio || 1), encore: () => boolean = () => true): Promise<void> {
  const { W, H, theme } = P
  const souffler = pauses(encore)
  const r = hasard(Math.round(P.graine * 1000) + 3)
  const g = P.graine

  // ── Le relief ──────────────────────────────────────────────────────────────
  const loin = (x: number, y: number) => {
    const e = edgeAt(Math.min(P.bottom, Math.max(P.top, y)), P.top, P.bottom, LAYERS.shore, P.graine)
const dx = Math.min(x - (e.l / 100) * W, (e.r / 100) * W - x), dy = Math.min(y - P.top + 12, P.bottom + 12 - y)
    // au large d'un coin, la distance tourne autour de lui
    return (dx < 0 && dy < 0 ? -Math.hypot(dx, dy) : Math.min(dx, dy)) + 5 * bruit(x / 30, y / 30, g) + 15 * bruit(x / 75, y / 70, g + 5)
  }
  const libre = (x: number, y: number) => {
    let d = 1e9
    for (const p of P.plats) d = Math.min(d, Math.hypot(x - p.x, (y - p.y) * 1.25) - p.r)
    for (const s of P.scenes) d = Math.min(d, Math.hypot(x - s.x, (y - s.y) * 1.3) - 62)
    // la maison et tout son jardin (plus large que profond)
    if (P.maison) d = Math.min(d, Math.max(Math.abs(x - P.maison.x) - 6.4 * P.maison.k, Math.abs(y - P.maison.y - 0.4 * P.maison.k) - 3 * P.maison.k))
    return d
  }
  const surChemin = (x: number, y: number) => {
    let d = 1e9
    for (const c of P.chemins) for (const [a, b] of c.pts) d = Math.min(d, Math.hypot(x - a, y - b))
    return d
  }
  const haut = (x: number, y: number) => {
    const d = loin(x, y)
    if (d < 0) return Math.max(-14, d * 0.5)
    const plage = Math.min(d, 15) * 0.4
    let h = plage + lisse(13, 25, d) * (PLATEAU - 6)
    const pres = lisse(6, 60, Math.min(libre(x, y), surChemin(x, y) - 14)) * lisse(20, 48, d)
    h += pres * 46 * Math.max(0, 0.32 + bruit(x / 85, y / 70, g + 1) + 0.35 * bruit(x / 34, y / 30, g + 2))
    if (P.montagne) {
      const m = Math.hypot(x - P.montagne.x, (y - P.montagne.y) * 1.35)
      h += lisse(88, 8, m) * (118 + 26 * bruit(x / 17, y / 15, g)) * lisse(6, 34, d)
    }
    return h
  }
  const pasX = 6, pasY = 6
  const nx = Math.ceil((W + 2 * BORD) / pasX), ny = Math.ceil((H + 2 * BORD) / pasY)
  const Z = new Float32Array((nx + 1) * (ny + 1))
  const pos = new Float32Array(Z.length * 3), uv = new Float32Array(Z.length * 2)
  for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) {
    if (i % 24 === 0) await souffler()
    const k = j * (nx + 1) + i, x = -BORD + i * pasX, y = -BORD + j * pasY
    Z[k] = haut(x, y)
    pos.set([x, Z[k], y / S], k * 3)
    uv.set([(x + BORD) / (W + 2 * BORD), 1 - (y + BORD) / (H + 2 * BORD)], k * 2)
  }
  const idx: number[] = []
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const a = j * (nx + 1) + i, b = a + 1, c = a + nx + 1, d = c + 1
    if (Math.max(Z[a], Z[b], Z[c], Z[d]) > -13) idx.push(a, c, b, b, c, d)
  }
  const terrain = new BufferGeometry()
  terrain.setAttribute('position', new BufferAttribute(pos, 3))
  terrain.setAttribute('uv', new BufferAttribute(uv, 2))
  terrain.setIndex(idx)
  terrain.computeVertexNormals()

  // ── Sa peinture (vue de dessus) ────────────────────────────────────────────
  const N = terrain.attributes.normal
  const demi = 2
  const tw = Math.ceil((W + 2 * BORD) / demi), th = Math.ceil((H + 2 * BORD) / demi)
  const petit = document.createElement('canvas')
  petit.width = tw
  petit.height = th
  const pg = petit.getContext('2d')!
  const im = pg.createImageData(tw, th)
  const rgb = (c: string) => { const k = new Color(c).convertLinearToSRGB(); return [k.r * 255, k.g * 255, k.b * 255] }
  const [h0, h1, h2] = theme.herbe.map(rgb), sable = rgb('#f6e2ae'), mouille = rgb('#dcbf83'), roche = rgb('#b39a83'), roche2 = rgb('#8f7a6b'), pierre = rgb('#a7a9b4'), neige = [262, 264, 275]
  const c = [0, 0, 0]
  const vers = (d: number[], t: number) => { for (let k = 0; k < 3; k++) c[k] += (d[k] - c[k]) * t }
  await souffler()
  for (let j = 0; j < th; j++) for (let i = 0; i < tw; i++) {
    if (i % 64 === 0) await souffler()
    const gi = Math.min(nx, Math.round((i * demi) / pasX)), gj = Math.min(ny, Math.round((j * demi) / pasY))
    const k = gj * (nx + 1) + gi
    const x = i * demi - BORD, y = j * demi - BORD
    // hauteur et pente, en interpolant la grille
    const fx = Math.min(nx - 0.001, (i * demi) / pasX), fy = Math.min(ny - 0.001, (j * demi) / pasY)
    const a = Math.floor(fx), b = Math.floor(fy), u = fx - a, v = fy - b, q = b * (nx + 1) + a
    const z = (Z[q] * (1 - u) + Z[q + 1] * u) * (1 - v) + (Z[q + nx + 1] * (1 - u) + Z[q + nx + 2] * u) * v
    const pente = 1 - N.getY(k)
    const t = 0.5 + 0.3 * bruit(x / 46, y / 38, g) + 0.2 * bruit(x / 11, y / 9, g + 3)
    c[0] = h0[0]; c[1] = h0[1]; c[2] = h0[2]
    vers(h1, lisse(0.1, 0.5, t))
    vers(h2, lisse(0.5, 0.95, t) * 0.8 + lisse(PLATEAU + 4, PLATEAU + 44, z) * 0.35)
    if (z < PLATEAU - 4) {
      const strie = 0.5 + 0.5 * Math.sin(z * 0.9 + 3 * bruit(x / 18, y / 18, g))
      const R = roche.map((v0, n) => v0 + (roche2[n] - v0) * strie)
      vers(R, 1 - lisse(PLATEAU - 9, PLATEAU - 4, z + 3 * bruit(x / 7, y / 7, g)))
      vers(sable, 1 - lisse(6, 10, z))
      vers(mouille, 1 - lisse(0.4, 2.6, z))
    }
    if (z > PLATEAU + 40) {
      vers(pierre, lisse(PLATEAU + 40, PLATEAU + 62, z + pente * 24))
      vers(roche2, 0.35 * lisse(0.4, 0.75, pente + 0.2 * bruit(x / 9, y / 9, g)))
      vers(neige, lisse(PLATEAU + 76, PLATEAU + 88, z + 8 * bruit(x / 9, y / 9, g)))
    }
    im.data.set([c[0], c[1], c[2], 255], (j * tw + i) * 4)
  }
  pg.putImageData(im, 0, 0)
  const e = 1.5
  const toile = document.createElement('canvas')
  toile.width = Math.round((W + 2 * BORD) * e)
  toile.height = Math.round((H + 2 * BORD) * e)
  const T = toile.getContext('2d')!
  T.imageSmoothingQuality = 'high'
  T.drawImage(petit, 0, 0, toile.width, toile.height)
  T.setTransform(e, 0, 0, e, BORD * e, BORD * e)
  T.lineCap = T.lineJoin = 'round'
  // brins d'herbe
  for (let n = 0; n < (W * H) / 130; n++) {
    if (n % 40 === 0) await souffler()
    const x = r() * W, y = r() * H
    if (loin(x, y) < 30) continue
    T.strokeStyle = r() < 0.5 ? theme.herbe[2] : theme.herbe[0]
    T.globalAlpha = 0.35
    T.lineWidth = 1.3
    T.beginPath()
    T.moveTo(x, y)
    T.quadraticCurveTo(x + 1, y - 3, x + (r() - 0.5) * 5, y - 5 - r() * 4)
    T.stroke()
  }
  T.globalAlpha = 1
  const battus = P.chemins.filter((c) => !c.dalles)
  // le chemin : terre battue, bords usés, petits cailloux
  for (const [l, coul, al] of [[31, theme.herbe[0], 0.45], [25, theme.chemin[0], 1], [19, theme.chemin[1], 1]] as const) for (const ch of battus) {
    const k = ch.petit ? 0.72 : 1
    T.globalAlpha = al
    T.fillStyle = coul
    for (const [n, [x, y]] of ch.pts.entries()) {
      await souffler()
      const [x2, y2] = ch.pts[Math.min(n + 1, ch.pts.length - 1)]
      for (let q = 0; q < 6; q++) {
        const a = x + ((x2 - x) * q) / 6, b = y + ((y2 - y) * q) / 6
        T.beginPath()
        T.ellipse(a + 1.5 * bruit(a / 6, b / 6, 2), b, (l * k) / 2 + 1.6 * bruit(a / 5, b / 5, 5), (l * k) / 2.5 + 1.2 * bruit(a / 5, b / 5, 6), 0, 0, 7)
        T.fill()
      }
    }
  }
  T.globalAlpha = 1
  for (const ch of battus) for (const [x, y] of ch.pts) for (let q = 0; q < 3; q++) {
    T.fillStyle = r() < 0.5 ? theme.chemin[0] : '#ffffff'
    T.globalAlpha = 0.5
    T.beginPath()
    T.ellipse(x + (r() - 0.5) * 18, y + (r() - 0.5) * 14, 1.2 + r() * 1.2, 1 + r(), 0, 0, 7)
    T.fill()
  }
  const tex = new CanvasTexture(toile)
  tex.colorSpace = SRGBColorSpace
  tex.anisotropy = 4

  // ── La scène ───────────────────────────────────────────────────────────────
  const scene = new Scene()
  const sol = new Mesh(terrain, new MeshStandardMaterial({ map: tex, roughness: 1, side: DoubleSide }))
  sol.receiveShadow = sol.castShadow = true
  scene.add(sol)
  const poser = (o: Group, x: number, y: number, k: number, tour = 0) => {
    o.position.set(x, haut(x, y) - 0.5, y / S)
    o.scale.setScalar(k)
    o.rotation.y = tour
    scene.add(o)
  }
  const semis: { I: InstancedMesh; L: { y: number }[]; M: Matrix4[] }[] = []
  /** Sème la même forme à plusieurs endroits, en un seul dessin. */
  const semer = async (faire: (m: Modele) => void, L: { x: number; y: number; k: number; tour?: number }[]) => {
    if (!L.length) return
    await souffler()
    const m = new Modele()
    faire(m)
    const G = m.fini()
    const q = new Quaternion(), Y = new Vector3(0, 1, 0)
    for (const x of G.children as Mesh[]) {
      const I = new InstancedMesh(x.geometry, x.material, L.length)
      I.castShadow = I.receiveShadow = true
      I.frustumCulled = false
      const places = L.map((p) => new Matrix4().compose(new Vector3(p.x, haut(p.x, p.y) - 0.6, p.y / S), q.setFromAxisAngle(Y, p.tour ?? 0), new Vector3(p.k, p.k, p.k)))
      semis.push({ I, L, M: places })
      scene.add(I)
    }
  }
  // la lisière, puis des arbres dans les creux libres (en massifs, pas en rangs)
  const arbres: { x: number; y: number; k: number; tour: number }[][] = theme.arbres.flatMap(() => [[], []])
  const planter = (x: number, y: number, k: number, sorte: number) => arbres[(sorte % theme.arbres.length) * 2 + (r() < 0.5 ? 0 : 1)].push({ x, y, k: k * (0.85 + r() * 0.35), tour: r() * 6 })
  for (const b of P.lisiere) planter(b.x, b.y, 62 * b.k, Math.floor((bruit(b.x / 90, b.y / 90, g + 7) + 1) * 2.5))
  const pris: [number, number][] = P.lisiere.map((b) => [b.x, b.y])
  const loinDe = (x: number, y: number, d: number) => pris.every(([a, b]) => Math.hypot(a - x, (b - y) * 1.3) > d)
  const montagne = (x: number, y: number) => !!P.montagne && Math.hypot(x - P.montagne.x, y - P.montagne.y) < 58
  for (let n = 0; n < 700; n++) {
    if (n % 10 === 0) await souffler()
    const x = r() * W, y = P.top + r() * (P.bottom - P.top)
    // un arbre monte à l'écran : ce qu'il cache est au-dessus de son pied
    if (loin(x, y) < 28 || Math.min(libre(x, y), libre(x, y - 34)) < 12 || Math.min(surChemin(x, y), surChemin(x, y - 26), surChemin(x, y - 46)) < 26 || montagne(x, y) || !loinDe(x, y, 23)) continue
    if (bruit(x / 60, y / 60, g + 9) < -0.15) continue
    pris.push([x, y])
    planter(x, y, 50, Math.floor((bruit(x / 90, y / 90, g + 7) + 1) * 2.5))
  }
  for (const [n, L] of arbres.entries()) await semer((m) => theme.arbres[Math.floor(n / 2)](m, n + 1), L)
  // des fleurs, des rochers
  const touffes: { x: number; y: number; k: number }[][] = [[], [], []], cailloux: { x: number; y: number; k: number; tour: number }[] = []
  for (let n = 0; n < 900; n++) {
    if (n % 10 === 0) await souffler()
    const x = r() * W, y = P.top + r() * (P.bottom - P.top)
    const d = loin(x, y)
    if (libre(x, y) < 2 || surChemin(x, y) < 17 || !loinDe(x, y, 11) || montagne(x, y)) continue
    if (d > 26 && touffes[0].length + touffes[1].length + touffes[2].length < (W * H) / 11000) touffes[n % 3].push({ x, y, k: 96 })
    else if (d > 4 && d < 16 && cailloux.length < H / 26) cailloux.push({ x, y, k: 34 + r() * 26, tour: r() * 6 })
    else continue
    pris.push([x, y])
  }
  for (const [n, L] of touffes.entries()) await semer((m) => fleurs(m, [theme.fleurs[n % theme.fleurs.length], theme.fleurs[(n + 1) % theme.fleurs.length]], n + 1, 4, 0.13), L)
  await semer((m) => rocher(m, 3), cailloux)
  // les dalles sous les pastilles
  await semer((m) => {
    m.add(F.cylindre(0.5, 0.08, 0.48, 40), '#a99d92', { p: [0, 0.03, 0], haut: '#ddd4c8' })
    for (let i = 0; i < 22; i++) { const a = (i / 22) * 6.283; m.add(F.boite(0.13, 0.09, 0.1, 0.035), i % 2 ? '#cfc4b8' : '#bdb1a5', { p: [Math.cos(a) * 0.5, 0.05, Math.sin(a) * 0.5], r: [0, Math.PI / 2 - a, 0], haut: '#eee7dd' }) }
  }, P.plats.filter((p) => p.socle).map((p) => ({ x: p.x, y: p.y + 6, k: p.r * 2.25 })))
  // les petits tableaux à côté des étapes
  for (const s of P.scenes) {
    await souffler()
    const m = new Modele()
    theme.scenes[s.i % theme.scenes.length](m)
    poser(m.fini(), s.x, s.y + 16, Math.min(86, Math.max(66, W * 0.18)))
  }
  for (const ch of P.chemins) if (ch.dalles) for (const v of [0, 1, 2]) await semer((m) => dalle(m, v / 2), ch.pts.filter((_, n) => n % 3 === v).map(([x, y], n) => ({ x, y, k: P.maison?.k ?? 30, tour: n * 1.7 + v })))
  await souffler()
  if (P.maison) poser(P.maison.faire(), P.maison.x, P.maison.y, P.maison.k)

  // ── La lumière et le dessin, par bandes ────────────────────────────────────
  scene.add(new HemisphereLight('#f4fbff', '#c7a97c', 1.55))
  const soleil = new DirectionalLight('#fff0d2', 2.5)
  soleil.castShadow = true
  soleil.shadow.mapSize.setScalar(TACTILE ? 1024 : 2048)
  soleil.shadow.radius = 5
  soleil.shadow.bias = -0.0006
  soleil.shadow.normalBias = 1.2
  scene.add(soleil, soleil.target)
  const L = W + 2 * BORD, HT = H + 2 * BORD
  canvas.width = Math.round(L * dpr)
  canvas.height = Math.round(HT * dpr)
  // en mémoire ordinaire : un téléphone saturé vide les canvas de sa carte graphique
  const G = canvas.getContext('2d', { willReadFrequently: true })!
  await eau(G, L, HT, dpr, loin, souffler)
  const R = prendre()
  if (!R) throw new Error('moteur 3D perdu')
  // des bandes basses au téléphone, et une pause entre deux : un seul gros dessin lui fait couper la 3D
  const bande = Math.min(TACTILE ? 310 : 620, HT)
  try {
    const cam = new OrthographicCamera(-L / 2, L / 2, bande / 2, -bande / 2, 1, 6000)
    for (let y0 = -BORD; y0 < H + BORD; y0 += bande) {
      // le plateau tombe exactement sur les coordonnées de la carte
      const yc = y0 + bande / 2 + PLATEAU * -C
      const cible = new Vector3(W / 2, 0, yc / S)
      cam.position.copy(cible).add(new Vector3(0, S, C).multiplyScalar(3000))
      cam.lookAt(cible)
      const B = soleil.shadow.camera
      B.left = -L * 0.75; B.right = L * 0.75; B.top = bande * 0.95; B.bottom = -bande * 0.95; B.near = 10; B.far = 3000
      B.updateProjectionMatrix()
      soleil.target.position.copy(cible)
      soleil.position.copy(cible).add(new Vector3(-0.55, 1, 0.35).multiplyScalar(1300))
      // seulement ce qui se voit dans la bande (un arbre et son ombre débordent)
      for (const { I, L: places, M } of semis) {
        let n = 0
        places.forEach((p, i) => { if (p.y > y0 - 130 && p.y < y0 + bande + 190) I.setMatrixAt(n++, M[i]) })
        I.count = n
        I.visible = n > 0
        I.instanceMatrix.clearUpdateRanges()
        I.instanceMatrix.needsUpdate = true
      }
      if (y0 > -BORD) await new Promise((r) => setTimeout(r, TACTILE ? 60 : 0))
      if (!encore()) throw new Error('île quittée')
      cadrer(R, Math.round(L * dpr), Math.round(bande * dpr))
      R.clippingPlanes = RAS
      R.render(scene, cam)
      R.clippingPlanes = [] // les mascottes se dessinent entre deux bandes
      if (R.getContext().isContextLost()) throw new Error('moteur 3D perdu')
      const l = Math.round(L * dpr), h = Math.round(bande * dpr), T = R.domElement
      G.drawImage(T, 0, T.height - h, l, h, 0, Math.round((y0 + BORD) * dpr), l, h)
    }
  } finally {
    R.clippingPlanes = []
    for (const { I } of semis) I.dispose()
    R.setSize(1, 1, false) // la place de la grande image est rendue tout de suite
    soleil.dispose()
    scene.traverse((o) => (o as Mesh).geometry?.dispose())
    tex.dispose()
  }
}

/** Le lagon : turquoise au bord, des rubans d'écume qui suivent la côte, transparent au large. */
async function eau(G: CanvasRenderingContext2D, L: number, H: number, dpr: number, loin: (x: number, y: number) => number, souffler: () => Promise<void>): Promise<void> {
  const q = 2
  const w = Math.ceil(L / q), h = Math.ceil(H / q)
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  const g = c.getContext('2d')!
  const im = g.createImageData(w, h)
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    if (i % 64 === 0) await souffler()
    const x = i * q - BORD, y = j * q - BORD - PLATEAU * C
    const d = -loin(x, y)
    if (d < -14 || d > 58) continue
    const n = bruit(x / 22, y / 14, 3) * 5
    const a = 0.75 * (1 - lisse(4, 54, d + n))
    const f = Math.max(1 - Math.abs(d + n * 0.4 - 3) / 3.2, 0.7 * (1 - Math.abs(d + n - 17) / 1.8), 0)
    im.data.set([110 + 145 * f, 216 + 39 * f, 222 + 33 * f, 255 * Math.min(1, a + f)], (j * w + i) * 4)
  }
  g.putImageData(im, 0, 0)
  G.imageSmoothingQuality = 'high'
  G.drawImage(c, 0, 0, L * dpr, H * dpr)
}
