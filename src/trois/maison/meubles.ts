import { Group, Mesh, MeshStandardMaterial, PlaneGeometry, type Object3D } from 'three'
import type { Choice, FurnitureId } from '../../house/catalog'
import { F, Modele, hasard, melange, type V3 } from '../modeler'
import { VERTS, arbreRond, coeur, rocher, roseau, sapin } from '../nature'
import { patchwork } from './textures'

/**
 * Les meubles de la boutique (house/catalog.ts), un modelé par modèle. Chacun est posé à sa place dans la maison ;
 * le repère : x vers la droite, y vers le haut, z vers nous. Rez-de-chaussée à y = 0, étage à y = ETAGE.
 */
export const ETAGE = 2.1
export const HP = 1.95
/** Fond des pièces et bord de la coupe. */
export const FOND = -1.25
export const COUPE = 1.05
/** Le lit : dessus du matelas. La couette s'accroche dessus (le dormeur est dessous). */
export const LIT = { x: -2.45, z: -0.5, h: 0.42, l: 1.6, p: 0.95 }
export const CANAPE = { x: -2.45, z: -0.62, h: 0.37 }
export const FAUTEUIL = { x: -0.78, z: -0.62, h: 0.32 }
export const TABLE = { x: 1.2, z: 0.12, h: 0.5 }
export const FEU = { x: -0.8, z: -0.98 }
export const FOURNEAU = { x: 2.92, z: -0.88, h: 0.66 }
export const PIVOT: V3 = [-4.3, 2.62, 0.5]
export const BASSIN = { x: 2.55, z: 2.75 }
export const ARBRE = { x: -5.35, z: -0.2 }

type Faire = (ch: Choice) => Group
const G = (...o: Object3D[]) => {
  const g = new Group()
  g.add(...o)
  return g
}
const pieds = (m: Modele, l: number, p: number, h: number, c: string, r = 0.035) => {
  for (const x of [-1, 1]) for (const z of [-1, 1]) m.add(F.cylindre(r * 0.8, h, r, 10), c, { p: [x * l, h / 2, z * p] })
}

const lit: Faire = ({ model, color }) => {
  const m = new Modele()
  const { l, p, h } = LIT
  m.dans([LIT.x, ETAGE, LIT.z])
  const bois = model.id === 'bois' ? '#c98f55' : color.main
  const clair = melange(bois, '#ffffff', 0.3)
  if (model.id === 'bateau') {
    // une coque, une proue, un mât avec sa voile
    m.add(F.planche((s) => { s.moveTo(-l / 2 - 0.05, 0.05); s.bezierCurveTo(-l / 2, -0.02, l / 2 - 0.1, -0.02, l / 2 + 0.05, 0.05); s.lineTo(l / 2 + 0.22, 0.52); s.quadraticCurveTo(0, 0.34, -l / 2 - 0.12, 0.5); s.closePath() }, p, 0.02), bois, { p: [0, 0.02, -p / 2], haut: clair })
    m.add(F.planche((s) => { s.moveTo(-l / 2 - 0.13, 0); s.quadraticCurveTo(0, -0.15, l / 2 + 0.23, 0.02); s.lineTo(l / 2 + 0.23, 0.06); s.quadraticCurveTo(0, -0.1, -l / 2 - 0.13, 0.05) }, 0.03, 0.01), '#fffaf0', { p: [0, 0.5, p / 2 + 0.01] })
    m.add(F.cylindre(0.025, 1.3, 0.02), '#a8703f', { p: [l / 2 + 0.05, 0.95, -p / 2 + 0.1] })
    m.add(F.planche((s) => { s.moveTo(0, 0); s.quadraticCurveTo(-0.28, 0.1, -0.62, 0.02); s.quadraticCurveTo(-0.3, 0.45, 0, 0.8); s.closePath() }, 0.01, 0.005), '#fffaf0', { p: [l / 2 + 0.03, 0.72, -p / 2 + 0.1] })
    coeur(m, [l / 2 - 0.17, 1.02, -p / 2 + 0.125], 0.06, color.main)
    for (const x of [-0.5, 0, 0.5]) m.add(F.anneau(0.07, 0.02), '#fffaf0', { p: [x, 0.25, p / 2 + 0.03] })
  } else {
    m.add(F.boite(l + 0.08, 0.16, p + 0.04, 0.04), bois, { p: [0, 0.2, 0], haut: clair })
    pieds(m, l / 2 - 0.02, p / 2 - 0.05, 0.16, melange(bois, '#4a2c18', 0.3))
    const tete = (x: number, H: number) => {
      m.add(F.boite(0.09, H, p + 0.1, 0.045), bois, { p: [x, H / 2 + 0.06, 0], haut: clair })
      m.paire((s) => m.add(F.boule(0.07, 14), clair, { p: [x, H + 0.08, s * (p / 2 + 0.02)] }))
    }
    tete(-l / 2 - 0.06, 0.88)
    tete(l / 2 + 0.06, 0.52)
    if (model.id === 'cabane') {
      for (const x of [-l / 2, l / 2]) for (const s of [1, -1]) {
        m.add(F.boite(0.06, 1.15, 0.06, 0.02), bois, { p: [x, 0.75, s * p / 2] })
        m.add(F.boite(0.06, 0.62, 0.06, 0.02), clair, { p: [x, 1.45, s * p / 4], r: [s * -0.95, 0, 0] })
      }
      m.add(F.boite(l + 0.16, 0.06, 0.06, 0.02), bois, { p: [0, 1.63, 0] })
      m.paire((s) => m.add(F.boite(l + 0.06, 0.05, 0.05, 0.02), bois, { p: [0, 1.3, (s * p) / 2] }))
      const coul = ['#ef6b6b', '#ffd23f', '#7cc35a', '#6fa8e8', '#b79cf0', '#f28ab2']
      for (let i = 0; i < 12; i++) m.add(F.boule(0.032, 10), coul[i % 6], { p: [-l / 2 + 0.07 + i * 0.132, 1.24 - 0.05 * Math.sin((i / 11) * Math.PI * 3) ** 2, p / 2 + 0.03], m: 'lumiere' })
    }
  }
  m.add(F.boite(l, 0.16, p - 0.04, 0.07), '#fffaf2', { p: [0, h - 0.07, 0], m: 'laine' })
  m.add(F.boite(0.4, 0.15, p * 0.72, 0.07), '#ffffff', { p: [-l / 2 + 0.24, h + 0.06, 0], r: [0, 0, 0.12], m: 'laine', pied: 0.12 })
  return G(m.fini())
}
/** La couette : dessous plate, ou bombée sur le dormeur ; elle respire (geometrie remodelée par la scène). */
export function couette(ch: Choice): Mesh {
  const c = ch.model.id === 'bois' ? ch.color : { ...ch.color }
  const g = new PlaneGeometry(1.16, 1.32, 26, 26).rotateX(-Math.PI / 2)
  const m = new Mesh(g, new MeshStandardMaterial({ map: patchwork(c.main, c.dark, c.light), roughness: 1, side: 2 }))
  m.position.set(LIT.x + 0.22, ETAGE + LIT.h, LIT.z)
  m.castShadow = m.receiveShadow = true
  return m
}
/** `bosse` : la hauteur du dormeur (0 : lit vide) ; `souffle` : la respiration. */
export function gonfler(q: Mesh, bosse: number, t: number): void {
  const p = q.geometry.attributes.position
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), u = i % 27, v = Math.floor(i / 27)
    const z0 = -0.66 + (v / 26) * 1.32
    const bord = Math.abs(z0) - 0.46
    const corps = Math.exp(-((z0 * 2.6) ** 2)) * (1 - 0.45 * Math.min(1, Math.max(0, (x + 0.1) / 0.6))) * Math.min(1, (0.6 - x) * 4)
    let y = 0.045 + 0.012 * Math.sin(u * 1.3) * Math.cos(v * 1.1) + bosse * corps * (1 + 0.07 * Math.sin(t * 1.7))
    if (bord > 0) y -= bord * 1.5 // elle retombe sur les côtés
    p.setXYZ(i, x, y, bord > 0 ? Math.sign(z0) * (0.52 + bord * 0.1 + 0.012 * Math.sin(u * 1.1)) : z0)
  }
  p.needsUpdate = true
  q.geometry.computeVertexNormals()
}

const fauteuil: Faire = ({ model, color }) => {
  const m = new Modele().dans([FAUTEUIL.x, ETAGE, FAUTEUIL.z], [0, -0.35, 0])
  const { main, dark, light } = color
  const o = { m: 'laine' as const }
  if (model.id === 'pouf') {
    m.add(F.boule(0.44, 26), main, { p: [0, 0.2, 0.02], s: [1, 0.62, 0.95], haut: light, pied: 0.25, ...o })
    m.add(F.boule(0.34, 24), main, { p: [0, 0.42, -0.24], s: [1.05, 0.9, 0.6], haut: light, pied: 0.2, ...o })
    for (let i = 0; i < 6; i++) m.add(F.tuyau([[0, 0.72, -0.24], [Math.cos(i * 1.05) * 0.3, 0.5, -0.24 + Math.sin(i * 1.05) * 0.16], [Math.cos(i * 1.05) * 0.41, 0.22, Math.sin(i * 1.05) * 0.38]], 0.008, 12), dark)
    return G(m.fini())
  }
  pieds(m, 0.3, 0.25, 0.1, '#8a5a35')
  m.add(F.boite(0.78, 0.2, 0.66, 0.08), dark, { p: [0, 0.18, 0], ...o })
  m.add(F.boite(0.5, 0.13, 0.56, 0.06), light, { p: [0, FAUTEUIL.h - 0.05, 0.06], ...o })
  m.add(F.boite(0.72, 0.78, 0.18, 0.09), main, { p: [0, 0.62, -0.28], r: [-0.12, 0, 0], haut: light, pied: 0.15, ...o })
  m.paire((s) => {
    m.add(F.boite(0.16, 0.34, 0.62, 0.08), main, { p: [s * 0.33, 0.36, 0.02], haut: light, ...o })
    m.add(F.boite(0.13, 0.42, 0.26, 0.06), main, { p: [s * 0.35, 0.78, -0.2], r: [0, s * -0.35, 0], haut: light, ...o })
  })
  for (const [x, y] of [[-0.14, 0.72], [0.14, 0.72], [0, 0.88], [0, 0.58]]) m.add(F.boule(0.022, 8), dark, { p: [x, y, -0.19 - (y - 0.62) * 0.1] })
  return G(m.fini())
}
const canape: Faire = ({ model, color }) => {
  const m = new Modele().dans([CANAPE.x, 0, CANAPE.z])
  const { main, dark, light } = color
  const o = { m: 'laine' as const }
  if (model.id === 'nuage') {
    const r = hasard(3)
    m.add(F.boite(1.3, 0.24, 0.66, 0.12), melange(main, '#c8d4e6', 0.2), { p: [0, 0.2, 0], ...o })
    for (let i = 0; i < 8; i++) m.add(F.boule(0.24 + r() * 0.06, 20), main, { p: [-0.7 + i * 0.2, 0.62 + 0.1 * Math.sin(i * 1.9), -0.27], haut: light, pied: 0.14, ...o })
    m.paire((s) => { for (const [x, y, z, k] of [[0.72, 0.36, 0.02, 0.21], [0.76, 0.2, 0.2, 0.18], [0.72, 0.46, -0.16, 0.2]]) m.add(F.boule(k, 18), main, { p: [s * x, y, z], haut: light, pied: 0.14, ...o }) })
    for (const x of [-0.4, 0, 0.4]) m.add(F.boule(0.26, 20), light, { p: [x, 0.25, 0.08], s: [1, 0.5, 1.1], ...o })
    return G(m.fini())
  }
  if (model.id === 'banquette') {
    pieds(m, 0.7, 0.26, 0.26, '#a8703f', 0.045)
    m.add(F.boite(1.56, 0.07, 0.64, 0.025), '#c98f55', { p: [0, 0.25, 0], haut: '#e2b47e' })
    for (let i = 0; i < 9; i++) m.add(F.cylindre(0.022, 0.5, 0.022, 8), '#d9a468', { p: [-0.68 + i * 0.17, 0.52, -0.3] })
    m.add(F.boite(1.6, 0.1, 0.07, 0.035), '#c98f55', { p: [0, 0.8, -0.3], haut: '#e2b47e' })
    m.paire((s) => m.add(F.boite(0.07, 0.06, 0.6, 0.025), '#c98f55', { p: [s * 0.77, 0.5, 0] }).add(F.cylindre(0.03, 0.26, 0.03, 8), '#d9a468', { p: [s * 0.77, 0.37, 0.24] }))
    m.add(F.boite(1.44, 0.11, 0.56, 0.05), main, { p: [0, 0.33, 0.02], haut: light, ...o })
  } else {
    pieds(m, 0.68, 0.26, 0.1, '#8a5a35')
    m.add(F.boite(1.66, 0.22, 0.74, 0.09), dark, { p: [0, 0.18, 0], ...o })
    m.add(F.boite(1.6, 0.56, 0.24, 0.11), main, { p: [0, 0.55, -0.28], r: [-0.1, 0, 0], haut: light, pied: 0.15, ...o })
    m.paire((s) => {
      m.add(F.boite(0.22, 0.4, 0.74, 0.1), main, { p: [s * 0.78, 0.36, 0], haut: light, ...o })
      m.add(F.boite(0.66, 0.14, 0.58, 0.06), light, { p: [s * 0.335, CANAPE.h - 0.06, 0.05], ...o })
    })
  }
  m.add(F.boite(0.32, 0.3, 0.12, 0.06), '#ffd98a', { p: [-0.5, 0.56, -0.08], r: [-0.25, 0.1, 0.2], haut: '#fff0c4', ...o })
  m.add(F.boite(0.3, 0.28, 0.12, 0.06), melange(main, '#f28ab2', 0.6), { p: [0.53, 0.55, -0.08], r: [-0.25, -0.15, -0.25], haut: '#ffe3ee', ...o })
  return G(m.fini())
}
const cheminee: Faire = ({ model, color }) => {
  const m = new Modele().dans([FEU.x, 0, FEU.z])
  const { main, dark, light } = color
  if (model.id === 'poele') {
    m.add(F.boite(0.78, 0.05, 0.62, 0.02), '#8a7f78', { p: [0, 0.03, 0.05] })
    for (const [x, z] of [[-0.2, 0.15], [0.2, 0.15], [-0.2, -0.12], [0.2, -0.12]]) m.add(F.cylindre(0.025, 0.16, 0.04, 8), dark, { p: [x, 0.12, z] })
    m.add(F.boite(0.62, 0.66, 0.46, 0.1), main, { p: [0, 0.52, 0], haut: light, m: 'brillant' })
    m.add(F.boite(0.7, 0.06, 0.52, 0.03), dark, { p: [0, 0.88, 0], m: 'brillant' })
    m.add(F.cylindre(0.08, 1.05, 0.08, 16), dark, { p: [0, 1.42, -0.08], m: 'brillant' }).add(F.anneau(0.085, 0.015), light, { p: [0, 1.2, -0.08], r: [Math.PI / 2, 0, 0] })
    m.add(F.boite(0.44, 0.36, 0.03, 0.03), '#2b1c1c', { p: [0, 0.5, 0.225] })
    m.add(F.anneau(0.02, 0.01), '#ffd23f', { p: [0.25, 0.5, 0.26], m: 'metal' })
  } else {
    const r = hasard(5)
    const pierre = model.id === 'pierre'
    m.add(F.boite(1.12, 0.08, 0.7, 0.03), dark, { p: [0, 0.04, 0.1], haut: main })
    m.add(F.boite(1.0, 1.95, 0.34, 0.02), dark, { p: [0, 0.975, -0.1] })
    // les pierres, une à une
    for (let j = 0; j < 14; j++) {
      const y = 0.15 + j * 0.135
      let x = -0.49
      while (x < 0.46) {
        const l = Math.min(0.5 - x, pierre ? 0.14 + r() * 0.13 : 0.19)
        const X = x + l / 2
        if (l > 0.05 && !(y < 0.72 && Math.abs(X) < 0.29)) m.add(F.boite(l - 0.014, 0.121, 0.09 + (pierre ? r() * 0.035 : 0), pierre ? 0.035 : 0.014), melange(main, r() < 0.5 ? dark : light, r() * 0.6), { p: [X, y, 0.085] })
        x += l + (j % 2 && x < -0.48 && !pierre ? -0.09 : 0)
      }
    }
    m.add(F.boite(0.6, 0.62, 0.05, 0.02), '#2b1c1c', { p: [0, 0.4, 0.05] })
    m.add(F.boite(1.2, 0.08, 0.36, 0.03), '#a8703f', { p: [0, 0.83, 0.06], haut: '#c98f55' })
  }
  // les bûches
  for (const [x, a] of [[-0.06, 0.25], [0.07, -0.3]]) m.add(F.cylindre(0.045, 0.36, 0.045, 10), '#7a4e2e', { p: [x * 1.4, 0.15 + (model.id === 'poele' ? 0.24 : 0), 0.14], r: [0, a, Math.PI / 2], haut: '#a0693f' })
  if (model.id !== 'poele') {
    // sur la tablette : horloge, bougeoir, cadre
    m.add(F.tour([[0.07, 0], [0.085, 0.03], [0.05, 0.06]], 16), '#c98f55', { p: [0, 0.87, 0.1] }).add(F.cylindre(0.085, 0.05, 0.085, 24), '#fffaf0', { p: [0, 0.99, 0.1], r: [Math.PI / 2, 0, 0] }).add(F.anneau(0.088, 0.016), '#ffd23f', { p: [0, 0.99, 0.12], m: 'metal' })
    m.add(F.boite(0.01, 0.055, 0.01, 0.003), '#333', { p: [0, 1.01, 0.13] }).add(F.boite(0.04, 0.01, 0.01, 0.003), '#333', { p: [0.018, 0.99, 0.13] })
    m.paire((s) => m.add(F.cylindre(0.022, 0.12, 0.022, 10), '#fff3d6', { p: [s * 0.36, 0.95, 0.1] }).add(F.cylindre(0.05, 0.02, 0.05, 14), '#ffd23f', { p: [s * 0.36, 0.88, 0.1], m: 'metal' }).add(F.boule(0.018, 8), '#ffd98a', { p: [s * 0.36, 1.03, 0.1], s: [1, 1.7, 1], m: 'lumiere' }))
  }
  return G(m.fini())
}
const table: Faire = ({ model, color }) => {
  const m = new Modele().dans([TABLE.x, 0, TABLE.z])
  const h = TABLE.h
  if (model.id === 'ronde') {
    m.add(F.tour([[0.24, 0], [0.22, 0.04], [0.06, 0.09], [0.05, h - 0.08], [0.16, h - 0.04]], 24), color.dark, { haut: color.main })
    m.add(F.cylindre(0.5, 0.05, 0.5, 40), color.main, { p: [0, h - 0.02, 0], s: [1.15, 1, 0.75], haut: color.light })
  } else {
    pieds(m, 0.44, 0.24, h - 0.05, '#a8703f', 0.04)
    m.add(F.boite(1.1, 0.05, 0.68, 0.02), '#c98f55', { p: [0, h - 0.03, 0] })
    m.add(F.boite(1.14, 0.03, 0.72, 0.014), color.main, { p: [0, h, 0], haut: color.main, m: 'laine' })
    for (let i = 0; i < 10; i++) m.add(F.boite(0.114, 0.17, 0.018, 0.008), i % 2 ? '#fffaf0' : color.main, { p: [-0.513 + i * 0.114, h - 0.075, 0.36], m: 'laine' })
    for (let j = 0; j < 6; j++) m.paire((s) => m.add(F.boite(0.018, 0.17, 0.12, 0.008), j % 2 ? '#fffaf0' : color.main, { p: [s * 0.57, h - 0.075, -0.3 + j * 0.12], m: 'laine' }))
  }
  // un vase de marguerites
  m.add(F.tour([[0.05, 0], [0.075, 0.05], [0.045, 0.12], [0.055, 0.15]], 18), '#6fa8e8', { p: [0.4, h + 0.02, -0.12], m: 'brillant', haut: '#b4d6f8' })
  for (let i = 0; i < 5; i++) {
    const a = i * 1.3
    m.add(F.cylindre(0.006, 0.16, 0.006, 5), '#5a9a45', { p: [0.4 + Math.cos(a) * 0.04, h + 0.23, -0.12 + Math.sin(a) * 0.04], r: [Math.sin(a) * 0.4, 0, -Math.cos(a) * 0.4] })
    m.add(F.boule(0.04, 10), ['#ffffff', '#ffd23f', '#f28ab2'][i % 3], { p: [0.4 + Math.cos(a) * 0.08, h + 0.31, -0.12 + Math.sin(a) * 0.08], s: [1, 0.6, 1] }).add(F.boule(0.016, 8), '#f59a2a', { p: [0.4 + Math.cos(a) * 0.085, h + 0.33, -0.1 + Math.sin(a) * 0.08] })
  }
  return G(m.fini())
}
const fourneau: Faire = ({ model, color }) => {
  const m = new Modele().dans([FOURNEAU.x, 0, FOURNEAU.z])
  const { main, dark, light } = color
  const h = FOURNEAU.h
  const o = { m: 'brillant' as const }
  if (model.id === 'four') {
    for (const [x, z] of [[-0.25, 0.2], [0.25, 0.2], [-0.25, -0.2], [0.25, -0.2]]) m.add(F.cylindre(0.03, 0.14, 0.045, 8), dark, { p: [x, 0.07, z] })
    m.add(F.boite(0.72, h - 0.16, 0.6, 0.06), main, { p: [0, 0.1 + (h - 0.12) / 2, 0], haut: light, ...o })
    m.add(F.cylindre(0.075, 1.3, 0.075, 16), dark, { p: [0.2, h + 0.64, -0.2], ...o })
    m.add(F.boite(0.34, 0.24, 0.03, 0.03), dark, { p: [-0.12, 0.32, 0.3] }).add(F.boite(0.26, 0.14, 0.02, 0.02), '#ff9a3d', { p: [-0.12, 0.31, 0.312], m: 'lumiere' })
    m.add(F.boite(0.16, 0.24, 0.03, 0.03), dark, { p: [0.21, 0.32, 0.3] })
  } else {
    m.add(F.boite(0.74, h - 0.04, 0.6, 0.07), main, { p: [0, (h - 0.02) / 2, 0], haut: light, ...o })
    m.add(F.boite(0.54, 0.3, 0.04, 0.04), dark, { p: [0, 0.27, 0.3], ...o }).add(F.boite(0.42, 0.18, 0.02, 0.02), '#ffc36b', { p: [0, 0.27, 0.325], m: 'lumiere' })
    m.add(F.cylindre(0.014, 0.5, 0.014, 8), '#e6e9ee', { p: [0, 0.46, 0.35], r: [0, 0, Math.PI / 2], m: 'metal' })
    for (let i = 0; i < 4; i++) m.add(F.cylindre(0.032, 0.03, 0.028, 14), '#fffaf0', { p: [-0.24 + i * 0.16, h - 0.09, 0.31], r: [Math.PI / 2, 0, 0] })
    m.add(F.boite(0.74, 0.26, 0.05, 0.03), main, { p: [0, h + 0.13, -0.28], haut: light, ...o })
  }
  m.add(F.boite(0.78, 0.04, 0.64, 0.02), '#5b5b66', { p: [0, h, 0], m: 'metal' })
  // la marmite qui mijote, une poêle
  m.add(F.tour([[0.12, 0], [0.17, 0.04], [0.17, 0.2], [0.185, 0.21], [0.185, 0.235], [0.155, 0.235], [0.15, 0.17]], 26), '#e4564f', { p: [-0.18, h + 0.02, 0.05], m: 'brillant', haut: '#ff8c7c' })
  m.add(F.cylindre(0.15, 0.02, 0.15, 24), '#f0a04a', { p: [-0.18, h + 0.2, 0.05] })
  m.paire((s) => m.add(F.anneau(0.035, 0.012), '#a9322c', { p: [-0.18 + s * 0.2, h + 0.17, 0.05], r: [Math.PI / 2, 0, 0] }))
  m.add(F.cylindre(0.13, 0.03, 0.15, 20), '#3f3f4a', { p: [0.2, h + 0.035, -0.06], m: 'metal' }).add(F.boite(0.03, 0.02, 0.24, 0.01), '#6b4a37', { p: [0.24, h + 0.06, 0.16], r: [0, 0.2, 0] })
  return G(m.fini())
}
const arbre: Faire = ({ model, color }) => {
  const m = new Modele()
  const { x, z } = ARBRE
  m.dans([x, 0, z])
  const tronc = () => {
    m.add(F.tuyau([[0, -0.1, 0], [0.06, 0.8, 0.02], [-0.03, 1.7, 0], [0.05, 2.6, 0]], 0.2, 20), '#7a5640', { haut: '#a27c5a' })
    for (let i = 0; i < 6; i++) m.add(F.tuyau([[0, 0.35, 0], [Math.cos(i * 1.05) * 0.28, 0.08, Math.sin(i * 1.05) * 0.28], [Math.cos(i * 1.05) * 0.5, -0.04, Math.sin(i * 1.05) * 0.5]], 0.07, 8), '#6b4a37')
    m.add(F.tuyau([[0, 2.1, 0], [0.55, 2.55, 0.35], [1.35, 2.72, 0.7]], 0.09, 16), '#86604a', { haut: '#a27c5a' })
    // un trou de hibou, une petite porte
    m.add(F.cylindre(0.12, 0.04, 0.12, 20), '#3d2a20', { p: [0.03, 1.25, 0.19], r: [Math.PI / 2, 0, 0] }).add(F.anneau(0.125, 0.025), '#a27c5a', { p: [0.03, 1.25, 0.2] })
  }
  if (model.id === 'sapin') {
    const noel = color.id === 'noel'
    sapin(m.dans([x, -0.05, z], [0, 0, 0], 3.6), VERTS.sapin, 3)
    m.dans([x, 0, z])
    m.add(F.tuyau([[0, 2.1, 0], [0.55, 2.5, 0.35], [1.35, 2.72, 0.7]], 0.08, 16), '#7a5640')
    if (noel) {
      const c = ['#ef5350', '#ffd23f', '#6fa8e8', '#f28ab2', '#ffffff']
      for (let i = 0; i < 46; i++) {
        const u = i / 46, a = i * 0.72, R = 1.02 * (1 - u) + 0.14
        m.add(F.boule(i % 3 ? 0.075 : 0.045, 12), c[i % 5], { p: [Math.cos(a) * R, 0.85 + u * 2.5, Math.sin(a) * R], m: i % 3 ? 'brillant' : 'lumiere' })
      }
      m.add(F.planche((s) => { for (let k = 0; k < 10; k++) { const r = k % 2 ? 0.1 : 0.24, a = (k * Math.PI) / 5 - Math.PI / 2; if (k) s.lineTo(Math.cos(a) * r, -Math.sin(a) * r); else s.moveTo(Math.cos(a) * r, -Math.sin(a) * r) } s.closePath() }, 0.05, 0.02), '#ffd23f', { p: [0, 3.65, 0], m: 'lumiere' })
    }
    return G(m.fini())
  }
  tronc()
  const V = model.id === 'cerisier' ? (color.id === 'blanc' ? { ombre: '#d9c3d0', vif: '#f6e9f0', clair: '#ffffff' } : VERTS.cerisier) : VERTS.pre
  arbreRond(m.dans([x, 1.0, z], [0, 0.4, 0], 3.3), V, 5, model.id === 'pommier' ? color.main : undefined)
  arbreRond(m.dans([x + 0.75, 1.95, z + 0.1], [0, 1, 0], 1.5), V, 6, model.id === 'pommier' ? color.main : undefined)
  arbreRond(m.dans([x - 0.8, 1.75, z + 0.1], [0, 2, 0], 1.6), V, 7, model.id === 'pommier' ? color.main : undefined)
  return G(m.fini())
}
/** La balançoire : un groupe qui tourne autour de sa branche (PIVOT). Siège à 0,42 du sol. */
export const SIEGE = -2.14
const balancoire: Faire = ({ model, color }) => {
  const m = new Modele()
  const { main, dark, light } = color
  const corde = (x: number, z = 0) => m.add(F.cylindre(0.014, -SIEGE, 0.014, 6), '#d9bf8f', { p: [x, SIEGE / 2, z] })
  if (model.id === 'pneu') {
    m.add(F.anneau(0.32, 0.12), main, { p: [0, SIEGE - 0.02, 0], r: [Math.PI / 2, 0, 0], haut: light })
    for (const a of [0.5, 2.6, 4.7]) m.add(F.tuyau([[Math.cos(a) * 0.32, SIEGE + 0.1, Math.sin(a) * 0.32], [Math.cos(a) * 0.12, SIEGE / 2, Math.sin(a) * 0.12], [0, 0, 0]], 0.014, 8), '#d9bf8f')
  } else if (model.id === 'nacelle') {
    m.add(F.tour([[0.05, 0], [0.26, 0.03], [0.36, 0.14], [0.38, 0.22], [0.35, 0.22], [0.3, 0.1], [0.05, 0.05]], 26), main, { p: [0, SIEGE - 0.08, 0], haut: light })
    m.add(F.boule(0.28, 20), light === '#E8BE84' ? '#ef6b6b' : '#fffaf0', { p: [0, SIEGE + 0.0, 0], s: [1, 0.3, 1], m: 'laine' })
    for (let i = 0; i < 4; i++) { const a = i * 1.571 + 0.78; m.add(F.tuyau([[Math.cos(a) * 0.37, SIEGE + 0.12, Math.sin(a) * 0.37], [Math.cos(a) * 0.3, SIEGE + 0.9, Math.sin(a) * 0.3], [0, 0, 0]], 0.014, 10), '#d9bf8f') }
  } else {
    m.add(F.boite(0.66, 0.05, 0.3, 0.02), main, { p: [0, SIEGE - 0.02, 0], haut: light })
    corde(-0.29)
    corde(0.29)
    m.paire((s) => m.add(F.boule(0.03, 10), dark, { p: [s * 0.29, SIEGE - 0.05, 0] }))
  }
  const g = G(m.fini())
  g.position.set(...PIVOT)
  g.rotation.order = 'YXZ'
  g.rotation.y = 0.75
  return g
}
const bassin: Faire = ({ model, color }) => {
  const m = new Modele().dans([BASSIN.x, 0, BASSIN.z])
  const c = model.id === 'canards' ? '#bba894' : color.main
  const r = hasard(9)
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2
    m.add(F.boule(0.12, 12), melange(c, i % 2 ? '#ffffff' : '#6d6258', 0.18 + r() * 0.15), { p: [Math.cos(a) * 0.98, 0.05, Math.sin(a) * 0.72], s: [1.15, 0.8, 1], haut: melange(c, '#ffffff', 0.5) })
  }
  for (const [x, z, g] of [[-0.75, -0.55, 1], [0.85, -0.5, 2]]) roseau(m.dans([BASSIN.x + x, 0, BASSIN.z + z], [0, 0, 0], 1.7), g)
  rocher(m.dans([BASSIN.x + 1.05, 0, BASSIN.z + 0.25], [0, 1, 0], 1.3), 4)
  m.dans([BASSIN.x, 0.05, BASSIN.z])
  if (model.id === 'fontaine') {
    m.add(F.tour([[0.2, 0], [0.16, 0.05], [0.07, 0.1], [0.06, 0.3], [0.3, 0.38], [0.32, 0.44], [0.28, 0.43], [0.06, 0.39], [0.05, 0.56], [0.14, 0.6], [0.15, 0.64], [0.02, 0.63]], 28), c, { haut: melange(c, '#ffffff', 0.5) })
    m.add(F.cylindre(0.28, 0.02, 0.28, 24), '#8fdcf2', { p: [0, 0.42, 0], m: 'brillant' })
  } else {
    for (const [x, z, k] of [[-0.45, 0.2, 0.17], [-0.2, 0.42, 0.12], [0.42, -0.22, 0.16], [0.62, 0.12, 0.11]]) m.add(F.cylindre(k, 0.015, k, 18), '#5fae52', { p: [x, 0.03, z], haut: '#8fd07e' })
    for (const [x, z] of [[-0.45, 0.2], [0.42, -0.22]]) for (let i = 0; i < 7; i++) m.add(F.boule(0.04, 8), '#f6a7c6', { p: [x + Math.cos(i * 0.9) * 0.045, 0.07, z + Math.sin(i * 0.9) * 0.045], s: [0.7, 1.3, 0.7], haut: '#ffffff' })
  }
  return G(m.fini())
}
/** Un canard en plastique du bassin. */
export function canard(c: string): Group {
  const m = new Modele()
  m.add(F.boule(0.13, 18), c, { p: [0, 0.07, 0], s: [0.9, 0.7, 1.25], m: 'brillant' }).add(F.boule(0.085, 16), c, { p: [0, 0.2, 0.1], m: 'brillant' }).add(F.cone(0.035, 0.07, 10), '#f59a2a', { p: [0, 0.19, 0.2], r: [1.57, 0, 0] })
  m.paire((s) => m.add(F.boule(0.013, 8), '#222', { p: [s * 0.045, 0.23, 0.17] }).add(F.boule(0.07, 10), c, { p: [s * 0.1, 0.09, -0.02], s: [0.4, 0.7, 1.2] }))
  m.add(F.cone(0.05, 0.09, 8), c, { p: [0, 0.12, -0.16], r: [-0.9, 0, 0] })
  return m.fini()
}

export const MEUBLES: Partial<Record<FurnitureId, Faire>> = { bed: lit, armchair: fauteuil, sofa: canape, fireplace: cheminee, table, stove: fourneau, tree: arbre, swing: balancoire, pond: bassin }
