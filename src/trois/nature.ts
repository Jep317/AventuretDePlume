import { BufferGeometry, SphereGeometry, Vector3 } from 'three'
import { F, Modele, bruit, hasard, melange, type V3 } from './modeler'

/**
 * Arbres, rochers, fleurs et petites constructions, modelés en unités libres (un arbre rond mesure 1 de haut) :
 * la carte les sème, le jardin de la maison les pose.
 */

/** Une boule de feuillage : bosselée, sombre dessous, claire dessus. */
export function feuillage(g = 1): BufferGeometry {
  const b = new SphereGeometry(1, 14, 10)
  const p = b.attributes.position
  const v = new Vector3()
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i)
    const k = 1 + 0.1 * bruit(v.x * 3 + g, v.y * 3 + v.z * 3, g)
    p.setXYZ(i, v.x * k, v.y * k * 0.92, v.z * k)
  }
  b.computeVertexNormals()
  return b
}
export interface Verts { ombre: string; vif: string; clair: string }
export const VERTS: Record<string, Verts> = {
  pre: { ombre: '#4f9440', vif: '#7dbd4f', clair: '#b5df72' },
  fonce: { ombre: '#2f7a4c', vif: '#55a861', clair: '#8fd07e' },
  sapin: { ombre: '#24664f', vif: '#3f8f66', clair: '#74bd84' },
  cerisier: { ombre: '#cf6f9b', vif: '#f2a0c0', clair: '#ffd3e2' },
  lilas: { ombre: '#7f62b8', vif: '#aa8de0', clair: '#d8c6f7' },
  or: { ombre: '#cf8a2a', vif: '#f0b945', clair: '#ffe08a' },
}
const boules = (m: Modele, L: [number, number, number, number][], c: Verts, g: number) => {
  const bas = Math.min(...L.map((b) => b[1] - b[3])), haut = Math.max(...L.map((b) => b[1] + b[3]))
  L.forEach(([x, y, z, r], i) => {
    const u = (y - bas) / (haut - bas)
    m.add(feuillage(g + i * 3), melange(c.ombre, c.vif, u * 0.7), { p: [x, y, z], s: r, haut: melange(c.vif, c.clair, 0.35 + u * 0.65) })
  })
}

export function arbreRond(m: Modele, c = VERTS.pre, g = 1, fruits?: string): void {
  const r = hasard(g)
  m.add(F.tuyau([[0, -0.03, 0], [0.02, 0.2, 0], [-0.01, 0.45, 0]], 0.055, 8), '#7a5640', { haut: '#a07a58' })
  m.add(F.cone(0.11, 0.14, 8), '#6b4a37', { p: [0, 0.05, 0] })
  const L: [number, number, number, number][] = [[0, 0.62, 0, 0.27], [-0.2, 0.5, 0.06, 0.19], [0.21, 0.52, 0.04, 0.2], [0.02, 0.48, 0.18, 0.18], [0.04, 0.84, -0.02, 0.18], [-0.13, 0.75, 0.06, 0.17], [0.15, 0.74, 0.07, 0.17]]
  boules(m, L.map(([x, y, z, k]) => [x + (r() - 0.5) * 0.06, y + (r() - 0.5) * 0.05, z, k * (0.92 + r() * 0.16)]), c, g)
  if (fruits) for (let i = 0; i < 9; i++) {
    const a = r() * 6.28, h = 0.42 + r() * 0.42
    m.add(F.boule(0.042, 10), fruits, { p: [Math.cos(a) * 0.29 * (1.15 - Math.abs(h - 0.6)), h, 0.1 + Math.abs(Math.sin(a)) * 0.24], m: 'brillant' })
  }
}
export function peuplier(m: Modele, c = VERTS.fonce, g = 1): void {
  m.add(F.cylindre(0.05, 0.4, 0.035, 8), '#80604a', { p: [0, 0.17, 0] })
  boules(m, [[0, 0.42, 0, 0.17], [0.02, 0.66, 0.02, 0.18], [-0.01, 0.9, 0, 0.15], [0, 1.1, 0, 0.1], [0.08, 0.52, 0.08, 0.12], [-0.08, 0.76, 0.07, 0.12]], c, g)
}
export function sapin(m: Modele, c = VERTS.sapin, g = 1, neige = false): void {
  m.add(F.cylindre(0.05, 0.3, 0.045, 8), '#6b4a37', { p: [0, 0.1, 0] })
  for (let i = 0; i < 4; i++) {
    const r = 0.31 - i * 0.062, y = 0.33 + i * 0.2
    m.add(jupe(r, 0.3, g + i), melange(c.ombre, c.vif, i / 4), { p: [0, y, 0], r: [0, i, 0], haut: neige ? '#ffffff' : melange(c.vif, c.clair, 0.3 + i / 5) })
  }
}
/** Un étage de sapin, au bord dentelé. */
function jupe(r: number, h: number, g: number): BufferGeometry {
  const b = F.cone(r, h, 18)
  const p = b.attributes.position
  for (let i = 0; i < p.count; i++) if (p.getY(i) < 0) {
    const x = p.getX(i), z = p.getZ(i), l = Math.hypot(x, z)
    if (l > r * 0.5) {
      const a = Math.atan2(z, x)
      const k = 1 + 0.12 * Math.sin(a * 6 + g)
      p.setXYZ(i, x * k, p.getY(i) - 0.035 * Math.sin(a * 6 + g), z * k)
    }
  }
  b.computeVertexNormals()
  return b
}
export function buisson(m: Modele, c = VERTS.pre, g = 1, fleur?: string): void {
  const r = hasard(g)
  boules(m, [[-0.17, 0.1, 0, 0.16], [0.02, 0.16, 0, 0.2], [0.2, 0.1, 0.02, 0.15], [0.05, 0.08, 0.12, 0.13]], c, g)
  if (fleur) for (let i = 0; i < 8; i++) m.add(F.boule(0.032, 8), fleur, { p: [(r() - 0.5) * 0.5, 0.14 + r() * 0.17, 0.12 + r() * 0.08], haut: '#ffffff' })
}
export function rocher(m: Modele, g = 1, c = '#9aa0a8'): void {
  const r = hasard(g)
  for (let i = 0; i < 3; i++) {
    const b = new SphereGeometry(1, 8, 6)
    const p = b.attributes.position
    for (let j = 0; j < p.count; j++) {
      const k = 1 + 0.22 * bruit(p.getX(j) * 2 + i * 5, p.getY(j) * 2 + p.getZ(j) * 2, g)
      p.setXYZ(j, p.getX(j) * k, p.getY(j) * k * 0.75, p.getZ(j) * k)
    }
    b.computeVertexNormals()
    m.add(b, melange(c, '#5d6470', 0.35), { p: [(i - 1) * 0.16 + r() * 0.05, 0.05, (r() - 0.5) * 0.14], s: 0.1 + r() * 0.09, haut: melange(c, '#ffffff', 0.35) })
  }
}
/** Une touffe de fleurs. */
export function fleurs(m: Modele, couleurs: string[], g = 1, n = 6, large = 0.24): void {
  const r = hasard(g)
  for (let i = 0; i < n; i++) {
    const x = (r() - 0.5) * 2 * large, z = (r() - 0.5) * 1.2 * large, h = 0.1 + r() * 0.08
    fleur(m, [x, 0, z], h, couleurs[i % couleurs.length])
  }
}
export function fleur(m: Modele, p: V3, h: number, c: string): void {
  m.add(F.cylindre(0.007, h, 0.006, 5), '#5a9a45', { p: [p[0], p[1] + h / 2, p[2]] })
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2
    m.add(F.boule(0.022, 7), c, { p: [p[0] + Math.cos(a) * 0.024, p[1] + h + Math.sin(a) * 0.017, p[2] + Math.sin(a) * 0.018], haut: melange(c, '#ffffff', 0.4) })
  }
  m.add(F.boule(0.016, 7), '#ffd23f', { p: [p[0], p[1] + h + 0.012, p[2] + 0.006] })
}
export function roseau(m: Modele, g = 1): void {
  const r = hasard(g)
  for (let i = 0; i < 6; i++) {
    const x = (r() - 0.5) * 0.24, h = 0.3 + r() * 0.2, d = (r() - 0.5) * 0.1
    m.add(F.tuyau([[x, 0, 0], [x + d * 0.4, h * 0.6, 0], [x + d, h, 0]], 0.009, 6), '#5d9a48', { haut: '#9ccb63' })
    if (i % 2) m.add(F.cylindre(0.02, 0.1, 0.02, 8), '#8a5a35', { p: [x + d, h, 0] })
  }
}
export function barriere(m: Modele, n: number, c = '#d9b27c'): void {
  for (let i = 0; i <= n; i++) m.add(F.boite(0.05, 0.3, 0.05, 0.015), melange(c, '#8a5f3a', 0.25), { p: [(i - n / 2) * 0.26, 0.15, 0], haut: melange(c, '#ffffff', 0.25) })
  for (const y of [0.11, 0.22]) m.add(F.boite(n * 0.26, 0.035, 0.025, 0.01), c, { p: [0, y, 0.02] })
}
export function champignon(m: Modele, c = '#e4564f'): void {
  m.add(F.tour([[0.05, 0], [0.04, 0.08], [0.045, 0.16]], 12), '#fff3df', {})
  m.add(new SphereGeometry(0.13, 16, 8, 0, 7, 0, Math.PI / 2), c, { p: [0, 0.14, 0], m: 'brillant' })
  for (const [x, y, z] of [[0.05, 0.24, 0.05], [-0.06, 0.23, 0.06], [0, 0.265, -0.02], [0.02, 0.2, 0.11]]) m.add(F.boule(0.02, 8), '#ffffff', { p: [x, y, z] })
}

/** Un toit à deux pentes, en rangs de tuiles qui se chevauchent (pignon de face). */
export function toitTuiles(m: Modele, l: number, h: number, p: number, y: number, c: string, sombre: string, rangs = 7): void {
  const pente = Math.atan2(h, l / 2), long = Math.hypot(h, l / 2)
  for (const s of [1, -1]) for (let i = 0; i < rangs; i++) {
    const u = (i + 0.5) / rangs
    m.add(F.boite(long / rangs + 0.02 * l, 0.045 * l, p, 0.012 * l), i % 2 ? c : melange(c, sombre, 0.28), {
      p: [s * (l / 2) * (1 - u), y + h * u + 0.012 * l, 0], r: [0, 0, -s * (pente - 0.06)], haut: melange(c, '#ffffff', 0.12),
    })
  }
  m.add(F.cylindre(Math.min(0.17, 0.035 * l), p * 1.03, Math.min(0.17, 0.035 * l), 14), sombre, { p: [0, y + h + 0.03 * l, 0], r: [Math.PI / 2, 0, 0] })
}
export interface Maisonnette { l?: number; h?: number; p?: number; mur?: string; toit?: string; toitSombre?: string; volets?: string; cheminee?: boolean; coeur?: boolean; etage?: boolean }
/** Une petite maison vue de face : crépi, colombages, fenêtres fleuries. Largeur 1. */
export function maisonnette(m: Modele, o: Maisonnette = {}): void {
  const { l = 1, h = 0.7, p = 0.7, mur = '#fdeccb', toit = '#e0693f', toitSombre = '#a9432a', volets = '#2fb3c2' } = o
  const f = p / 2
  m.add(F.boite(l, h, p, 0.03), melange(mur, '#d9a873', 0.25), { p: [0, h / 2, 0], haut: mur })
  m.add(F.boite(l + 0.05, 0.1, p + 0.05, 0.03), '#a99a8c', { p: [0, 0.04, 0], haut: '#d3c7b8' })
  const H = l * 0.52
  // le pignon
  m.add(F.planche((s) => s.moveTo(-l / 2, 0).lineTo(l / 2, 0).lineTo(0, H).closePath(), p - 0.04, 0.005), mur, { p: [0, h - 0.01, -f + 0.02] })
  for (const [x, y, w, k, a] of [[0, h, l, 0.05, 0], [-l / 2 + 0.03, h / 2, 0.05, h, 0], [l / 2 - 0.03, h / 2, 0.05, h, 0]] as const) m.add(F.boite(w, k, 0.03, 0.01), '#a9764c', { p: [x, y, f + 0.005], r: [0, 0, a] })
  toitTuiles(m, l * 1.22, H * 1.2, p + 0.2, h - H * 0.13, toit, toitSombre)
  // porte ronde
  m.add(F.planche((s) => { s.moveTo(-0.11, 0).lineTo(0.11, 0).lineTo(0.11, 0.2); s.absarc(0, 0.2, 0.11, 0, Math.PI, false); s.closePath() }, 0.02, 0.012), '#7b4d2c', { p: [0, 0.07, f] })
  m.add(F.planche((s) => { s.moveTo(-0.09, 0).lineTo(0.09, 0).lineTo(0.09, 0.2); s.absarc(0, 0.2, 0.09, 0, Math.PI, false); s.closePath() }, 0.03, 0.006), '#c98f55', { p: [0, 0.07, f + 0.005], haut: '#e2b27c' })
  m.add(F.boule(0.014, 8), '#ffd23f', { p: [0.055, 0.2, f + 0.05], m: 'brillant' })
  m.add(F.boite(0.34, 0.05, 0.16, 0.02), '#cfc3b4', { p: [0, 0.03, f + 0.08] })
  const fen = (x: number, y: number, t: number) => {
    m.add(F.boite(t + 0.05, t + 0.05, 0.03, 0.015), '#ffffff', { p: [x, y, f + 0.01] })
    m.add(F.boite(t, t, 0.03, 0.01), '#8fd0ea', { p: [x, y, f + 0.018], haut: '#e4f7ff', m: 'brillant' })
    m.add(F.boite(0.018, t, 0.03, 0.005), '#ffffff', { p: [x, y, f + 0.024] }).add(F.boite(t, 0.018, 0.03, 0.005), '#ffffff', { p: [x, y, f + 0.024] })
    for (const s of [1, -1]) m.add(F.boite(t * 0.42, t + 0.05, 0.025, 0.01), volets, { p: [x + s * (t * 0.5 + t * 0.21 + 0.035), y, f + 0.012] })
    m.add(F.boite(t + 0.1, 0.05, 0.08, 0.015), '#b5713f', { p: [x, y - t / 2 - 0.045, f + 0.05] })
    for (let i = 0; i < 5; i++) m.add(F.boule(0.026, 8), ['#f28ab2', '#ffd23f', '#ef6b6b', '#ffffff', '#b79cf0'][i], { p: [x + (i - 2) * t * 0.24, y - t / 2 - 0.005, f + 0.06] })
  }
  fen(-l * 0.31, h * 0.56, 0.14)
  fen(l * 0.31, h * 0.56, 0.14)
  m.add(F.cylindre(0.085, 0.03, 0.085, 20), '#ffffff', { p: [0, h + H * 0.38, f], r: [Math.PI / 2, 0, 0] })
  m.add(F.cylindre(0.065, 0.04, 0.065, 20), '#a5dcf0', { p: [0, h + H * 0.38, f + 0.003], r: [Math.PI / 2, 0, 0], m: 'brillant' })
  if (o.cheminee !== false) {
    m.add(F.boite(0.13, 0.36, 0.13, 0.02), '#b98a74', { p: [l * 0.3, h + H * 0.78, -0.05], haut: '#d6ab92' })
    m.add(F.boite(0.17, 0.05, 0.17, 0.015), '#8f6552', { p: [l * 0.3, h + H * 0.78 + 0.19, -0.05] })
  }
  if (o.coeur) coeur(m, [0, 0.33, f + 0.045], 0.05, '#f0628f')
}
export function coeur(m: Modele, p: V3, r: number, c: string): void {
  m.add(F.planche((s) => { s.moveTo(0, -1); s.bezierCurveTo(-1.7, 0.1, -0.95, 1.3, 0, 0.55); s.bezierCurveTo(0.95, 1.3, 1.7, 0.1, 0, -1) }, 0.4, 0.12), c, { p, s: r, m: 'brillant' })
}
export function moulin(m: Modele): void {
  m.add(F.tour([[0.24, 0], [0.22, 0.1], [0.16, 0.7], [0.15, 0.74]], 20), '#e9d3ae', { haut: '#fff6e3' })
  m.add(F.cone(0.2, 0.24, 20), '#d9603a', { p: [0, 0.85, 0], haut: '#f08a5c' })
  m.add(F.planche((s) => { s.moveTo(-0.06, 0).lineTo(0.06, 0).lineTo(0.06, 0.13); s.absarc(0, 0.13, 0.06, 0, Math.PI, false) }, 0.03, 0.005), '#9a663c', { p: [0, 0, 0.215] })
  m.add(F.boite(0.09, 0.09, 0.03, 0.01), '#8fd0ea', { p: [0, 0.4, 0.195] })
  m.add(F.boule(0.04, 10), '#8a5a35', { p: [0, 0.72, 0.21] })
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2 + 0.4
    m.add(F.boite(0.03, 0.44, 0.015, 0.005), '#8a5a35', { p: [Math.sin(a) * 0.22, 0.72 + Math.cos(a) * 0.22, 0.23], r: [0, 0, -a] })
    m.add(F.boite(0.12, 0.33, 0.01, 0.005), '#fffaf0', { p: [Math.sin(a) * 0.27 + Math.cos(a) * 0.05, 0.72 + Math.cos(a) * 0.27 - Math.sin(a) * 0.05, 0.236], r: [0, 0, -a] })
  }
}
export function pileLivres(m: Modele, g = 1): void {
  const c = ['#ef6b6b', '#4aa8d8', '#f7c948', '#8f73d6', '#6cbf6a']
  const r = hasard(g)
  let y = 0
  for (let i = 0; i < 4; i++) {
    const l = 0.62 - i * 0.06, a = (r() - 0.5) * 0.4
    m.add(F.boite(l, 0.13, 0.42, 0.02), c[(i + g) % 5], { p: [0, y + 0.065, 0], r: [0, a, 0] })
    m.add(F.boite(l - 0.01, 0.09, 0.4, 0.01), '#fff8e6', { p: [Math.cos(a) * 0.02, y + 0.065, 0.02], r: [0, a, 0] })
    y += 0.13
  }
}
export function livreOuvert(m: Modele, c = '#8f73d6'): void {
  m.add(F.boite(0.9, 0.03, 0.62, 0.012), c, { p: [0, 0.03, 0] })
  for (const s of [1, -1]) {
    m.add(F.planche((k) => { k.moveTo(0, 0); k.bezierCurveTo(0.12, 0.13, 0.28, 0.1, 0.42, 0.03); k.lineTo(0.42, 0); k.closePath() }, 0.56, 0.004), '#fffaf0', { p: [0, 0.045, -0.28], s: [s, 1, 1] })
    for (let i = 0; i < 4; i++) m.add(F.boite(0.27, 0.006, 0.02, 0.002), '#c9b0e8', { p: [s * 0.23, 0.128 - 0.004, -0.16 + i * 0.1], r: [0, 0, -s * 0.12] })
  }
}
export function lanterne(m: Modele, c = '#ffd98a'): void {
  m.add(F.cylindre(0.02, 0.6, 0.018, 8), '#5b5570', { p: [0, 0.3, 0] })
  m.add(F.tuyau([[0, 0.58, 0], [0.04, 0.66, 0], [0.12, 0.64, 0]], 0.014, 8), '#5b5570')
  m.add(F.boule(0.06, 12), c, { p: [0.12, 0.55, 0], m: 'lumiere' })
  m.add(F.cone(0.06, 0.04, 10), '#5b5570', { p: [0.12, 0.62, 0] })
}
