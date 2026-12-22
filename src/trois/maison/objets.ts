import { Group, Sprite, SpriteMaterial } from 'three'
import type { CompanionId } from '../../data/companions'
import { vignette } from '../effets'
import { F, Modele, melange } from '../modeler'
import { feuillage } from '../nature'

/** Les petits objets que les mascottes tiennent, mangent, lancent. Taille réelle dans la maison. */
const fait = (f: (m: Modele) => void): Group => {
  const m = new Modele()
  f(m)
  return m.fini()
}
export const O = {
  balle: () => fait((m) => {
    m.add(F.boule(0.15, 24), '#ef5350', { m: 'brillant' })
    for (const r of [0, 1.05, 2.1]) m.add(F.anneau(0.149, 0.014), '#fffaf0', { r: [0, r, 0], m: 'brillant' })
    m.add(F.anneau(0.149, 0.018), '#ffd23f', { r: [Math.PI / 2, 0, 0], m: 'brillant' })
  }),
  livre: (c = '#8f73d6') => fait((m) => {
    for (const s of [1, -1]) {
      m.add(F.boite(0.21, 0.27, 0.018, 0.006), c, { p: [s * 0.1, 0, 0], r: [0, s * -0.32, 0] })
      m.add(F.boite(0.195, 0.25, 0.022, 0.006), '#fffaf0', { p: [s * 0.1, 0, -0.018], r: [0, s * -0.32, 0] })
    }
    m.add(F.boule(0.035, 10), '#ffd23f', { p: [0.1, 0.02, 0.03], s: [1, 1, 0.3] })
  }),
  tasse: () => fait((m) => {
    m.add(F.tour([[0.05, 0], [0.065, 0.02], [0.068, 0.12], [0.06, 0.12], [0.058, 0.04]], 20), '#ef6b6b', { m: 'brillant', haut: '#ff9a8c' }).add(F.cylindre(0.058, 0.01, 0.058, 20), '#7a4a2c', { p: [0, 0.105, 0] })
    m.add(F.anneau(0.034, 0.012), '#ef6b6b', { p: [0.085, 0.06, 0], m: 'brillant' })
    for (const [x, z] of [[-0.015, 0.012], [0.02, -0.01]]) m.add(F.boite(0.028, 0.02, 0.028, 0.008), '#ffffff', { p: [x, 0.118, z] })
  }),
  louche: () => fait((m) => { m.add(F.cylindre(0.012, 0.42, 0.012, 8), '#c98f55', { p: [0, 0.02, 0] }).add(F.boule(0.055, 14), '#a8703f', { p: [0, -0.2, 0], s: [1, 0.6, 1] }) }),
  arrosoir: () => fait((m) => {
    m.add(F.cylindre(0.11, 0.2, 0.1, 22), '#4aa8d8', { m: 'brillant', haut: '#8fd0f0' }).add(F.anneau(0.09, 0.014, Math.PI), '#2f86b5', { p: [0, 0.1, 0], m: 'brillant' })
    m.add(F.cylindre(0.03, 0.26, 0.02, 10), '#4aa8d8', { p: [0, 0.03, 0.2], r: [0.9, 0, 0], m: 'brillant' }).add(F.cylindre(0.03, 0.04, 0.055, 14), '#ffd23f', { p: [0, 0.12, 0.31], r: [0.9, 0, 0], m: 'metal' })
  }),
  anneau: () => fait((m) => { m.add(F.anneau(0.075, 0.012), '#f28ab2', { p: [0, 0.2, 0], m: 'brillant' }).add(F.cylindre(0.01, 0.2, 0.01, 8), '#f28ab2', { p: [0, 0.03, 0], m: 'brillant' }) }),
  guimauve: () => fait((m) => { m.add(F.cylindre(0.009, 0.7, 0.009, 6), '#a8703f', { p: [0, 0.05, 0.3], r: [1.35, 0, 0] }).add(F.cylindre(0.05, 0.08, 0.05, 16), '#fff6ee', { p: [0, 0.13, 0.64], r: [1.35, 0, 0], haut: '#ffc9d8' }) }),
  biscuit: () => fait((m) => {
    m.add(F.cylindre(0.12, 0.035, 0.12, 24), '#d9a15a', { r: [Math.PI / 2, 0, 0], haut: '#e8bd80' })
    for (let i = 0; i < 6; i++) m.add(F.boule(0.022, 8), '#5a3422', { p: [Math.cos(i * 1.4) * 0.03 * (i % 3 + 0.6), Math.sin(i * 1.4) * 0.03 * (i % 3 + 0.6), 0.02] })
  }),
  cube: (i: number) => fait((m) => {
    const c = ['#ef6b6b', '#6fa8e8', '#ffd23f', '#7cc35a', '#b79cf0', '#f39c4a'][i % 6]
    m.add(F.boite(0.2, 0.2, 0.2, 0.025), c, { haut: melange(c, '#ffffff', 0.3) }).add(F.boite(0.13, 0.13, 0.206, 0.01), '#fff8e8').add(F.boule(0.036, 12), c, { p: [0, 0, 0.1], s: [1, 1, 0.3] })
  }),
  buche: () => fait((m) => { m.add(F.cylindre(0.06, 0.42, 0.06, 12), '#7a4e2e', { r: [0, 0, Math.PI / 2] }).add(F.cylindre(0.05, 0.43, 0.05, 12), '#e2b47e', { r: [0, 0, Math.PI / 2] }) }),
  carotte: (k = 1) => fait((m) => {
    m.add(F.tour([[0, -0.3], [0.05, -0.16], [0.085, 0.05], [0.07, 0.13], [0, 0.14]].map(([x, y]) => [x * k, y * k]) as [number, number][], 18), '#ff8a2e', { m: 'brillant', haut: '#ffb35c' })
    for (let i = 0; i < 5; i++) m.add(F.tuyau([[0, 0.12 * k, 0], [Math.cos(i * 1.3) * 0.05 * k, 0.25 * k, Math.sin(i * 1.3) * 0.05 * k], [Math.cos(i * 1.3) * 0.11 * k, 0.34 * k, Math.sin(i * 1.3) * 0.11 * k]], 0.016 * k, 8), '#5fae52')
  }),
  coquillage: () => fait((m) => {
    for (let i = 0; i < 7; i++) m.add(F.boule(0.05, 12), i % 2 ? '#ffd3e2' : '#f7a8bd', { p: [Math.sin((i - 3) * 0.32) * 0.1, Math.cos((i - 3) * 0.32) * 0.1 - 0.05, 0], r: [0, 0, -(i - 3) * 0.32], s: [0.45, 1.5, 0.5], m: 'brillant' })
    m.add(F.boite(0.07, 0.05, 0.04, 0.015), '#f28ab2', { p: [0, -0.09, 0] })
  }),
  micro: () => fait((m) => { m.add(F.cylindre(0.022, 0.2, 0.03, 12), '#4a4a55', {}).add(F.boule(0.055, 16), '#d5dde6', { p: [0, 0.13, 0], m: 'metal' }) }),
  prise: () => fait((m) => { m.add(F.boite(0.14, 0.18, 0.1, 0.03), '#ffd23f', { m: 'brillant' }).add(F.boite(0.02, 0.09, 0.02, 0.004), '#d5dde6', { p: [-0.035, 0.12, 0], m: 'metal' }).add(F.boite(0.02, 0.09, 0.02, 0.004), '#d5dde6', { p: [0.035, 0.12, 0], m: 'metal' }) }),
  gateau: () => fait((m) => {
    m.add(F.cylindre(0.62, 0.05, 0.55, 40), '#ffffff', { p: [0, 0.03, 0], m: 'brillant' })
    for (const [r, y, c, k] of [[0.5, 0.2, '#f7a8bd', '#fff6ee'], [0.37, 0.48, '#fff0c4', '#f28ab2'], [0.24, 0.74, '#cbb2f5', '#ffffff']] as const) {
      m.add(F.cylindre(r, 0.27, r, 40), c, { p: [0, y, 0], haut: melange(c, '#ffffff', 0.4) })
      for (let i = 0; i < 16; i++) { const a = (i / 16) * 6.283; m.add(F.boule(r * 0.14, 10), k, { p: [Math.cos(a) * r * 0.97, y + 0.13, Math.sin(a) * r * 0.97], s: [1, 0.9 + (i % 3) * 0.35, 1] }) }
    }
    for (let i = 0; i < 5; i++) { const a = i * 1.257; m.add(F.cylindre(0.014, 0.15, 0.014, 8), ['#ef6b6b', '#6fa8e8', '#ffd23f', '#7cc35a', '#b79cf0'][i], { p: [Math.cos(a) * 0.14, 0.95, Math.sin(a) * 0.14] }).add(F.boule(0.022, 8), '#ffd98a', { p: [Math.cos(a) * 0.14, 1.055, Math.sin(a) * 0.14], s: [1, 1.7, 1], m: 'lumiere' }) }
    m.add(F.boule(0.07, 14), '#ef3f50', { p: [0, 0.93, 0], m: 'brillant' })
  }),
  suie: () => fait((m) => { m.add(F.boule(0.1, 10), '#3a3540', {}) }),
}
/** Une bulle de savon (rayon `r`), toujours tournée vers nous. */
export function bulle(r: number): Group {
  const g = new Group()
  const b = new Sprite(new SpriteMaterial({ map: vignette('bulle'), transparent: true, depthWrite: false, toneMapped: false }))
  b.scale.setScalar(r * 2.45)
  b.renderOrder = 4
  g.add(b)
  return g
}

/** Le plat préféré de chacun. */
export const PLAT: Record<CompanionId, () => Group> = {
  owl: () => fait((m) => {
    m.add(F.planche((s) => s.moveTo(-0.16, 0).lineTo(0.18, 0).lineTo(0.18, 0.16).lineTo(-0.16, 0.16).closePath(), 0.17, 0.012), '#e8b877', { p: [0, -0.08, -0.08], haut: '#f7d8a4' }).add(F.boite(0.36, 0.03, 0.2, 0.012), '#fff6ee', { p: [0.01, 0.0, 0] }).add(F.boite(0.37, 0.05, 0.21, 0.02), '#8a5432', { p: [0.01, 0.1, 0] })
    for (const x of [-0.08, 0.1]) m.add(F.boule(0.035, 10), '#b98450', { p: [x, 0.145, 0], s: [1, 0.8, 1] })
  }),
  dragon: () => fait((m) => { for (let i = 0; i < 4; i++) m.add(F.boule(0.1, 16), i % 2 ? '#5fae52' : '#74c463', { p: [Math.cos(i * 1.57) * 0.05, 0, Math.sin(i * 1.57) * 0.05], s: [0.9, 1.35, 0.9], m: 'brillant' }); m.add(F.cylindre(0.018, 0.09, 0.024, 8), '#3f7a3a', { p: [0, 0.16, 0] }) }),
  robot: () => fait((m) => { m.add(F.cylindre(0.1, 0.2, 0.1, 22), '#e4564f', { m: 'metal' }).add(F.cone(0.1, 0.1, 22), '#ffd23f', { p: [0, 0.15, 0], m: 'metal' }).add(F.tuyau([[0, 0.18, 0], [0.04, 0.27, 0], [0.16, 0.3, 0]], 0.014, 10), '#ffd23f', { m: 'metal' }).add(F.boule(0.028, 10), '#3a3540', { p: [0.18, 0.28, 0], s: [0.8, 1.3, 0.8], m: 'brillant' }) }),
  dino: () => fait((m) => { for (let i = 0; i < 6; i++) { const a = (i - 2.5) * 0.34; m.add(F.tuyau([[0, -0.14, 0], [Math.sin(a) * 0.16, 0.06, 0.02], [Math.sin(a) * 0.3, 0.14, 0.06]], 0.013, 10), '#4f9440'); for (let j = 1; j < 6; j++) m.add(F.boule(0.035, 8), '#7dbd4f', { p: [Math.sin(a) * 0.055 * j, -0.12 + j * 0.05, 0.02], s: [1.4, 0.6, 0.4], r: [0, 0, j % 2 ? 0.7 : -0.7] }) } }),
  fox: () => fait((m) => { m.add(F.boule(0.13, 22), '#ef4a4a', { s: [1.05, 0.95, 1.05], m: 'brillant', haut: '#ff8a6a' }).add(F.cylindre(0.01, 0.09, 0.012, 6), '#7a4e2e', { p: [0, 0.14, 0] }).add(feuillage(2), '#5fae52', { p: [0.05, 0.16, 0], s: [0.055, 0.015, 0.03] }) }),
  robin: () => fait((m) => { for (let i = 0; i < 9; i++) m.add(F.boule(0.05, 12), i % 3 ? '#5b6fd0' : '#7d63c9', { p: [Math.cos(i * 0.7) * 0.075 * (i < 8 ? 1 : 0), (i % 3) * 0.05 - 0.05, Math.sin(i * 0.7) * 0.075], m: 'brillant', haut: '#aab6f7' }); m.add(feuillage(1), '#5fae52', { p: [0, 0.12, 0], s: [0.09, 0.02, 0.04] }) }),
  rabbit: () => O.carotte(1),
  unicorn: () => fait((m) => { for (const [x, y, k] of [[-0.07, 0, 1], [0.08, 0.01, 0.9], [0, 0.09, 1.1]]) m.add(F.tour([[0, -0.1], [0.05, -0.045], [0.075, 0.03], [0.045, 0.06], [0, 0.065]], 18), '#ee3f50', { p: [x, y, 0], s: k, m: 'brillant', haut: '#ff7a7a' }).add(F.cone(0.055, 0.03, 6), '#4e9a4a', { p: [x, y + 0.08 * k, 0] }) }),
}
