import { CircleGeometry, DoubleSide, Group, Mesh, MeshStandardMaterial, type Object3D } from 'three'
import type { Choice, Deco } from '../../house/catalog'
import { F, Modele, hasard, melange } from '../modeler'
import { VERTS, barriere, buisson, champignon, coeur, fleur, fleurs, toitTuiles } from '../nature'
import { BASSIN, COUPE, ETAGE, FOND, MEUBLES, canard } from './meubles'

/**
 * Le dehors de la maison des compagnons : murs, toit, jardin. La maison ouverte (decor.ts) ET la maison de la carte
 * (trois/ile.ts) sont faites avec : ce qu'on change ici change des deux côtés.
 */
/** Le potager magique et le buisson des cachettes. */
export const POTAGER = { x: 4.75, z: 1.7 }
export const BUISSON = { x: 5.9, z: 0.2 }
/** Demi-largeur de la maison. */
export const L = 3.37
/** Les fenêtres (x, y du milieu) : au fond des pièces dans la maison ouverte, à la même place sur la façade. */
/** Les fenêtres s'alignent d'un étage à l'autre, de part et d'autre de la porte. */
export const TRAVEE = 1.85
export const FENETRES: { x: number; y: number; rideau: string; petite?: boolean }[] = [
  { x: -TRAVEE, y: ETAGE + 1.12, rideau: '#f7a8bd' },
  { x: TRAVEE, y: ETAGE + 1.12, rideau: '#8fd3c1' },
  { x: -TRAVEE, y: 1.24, rideau: '#ffd98a', petite: true },
  { x: TRAVEE, y: 1.24, rideau: '#ef8a7a', petite: true },
]
/** Une dalle du chemin : la même devant la maison et jusqu'au ponton sur la carte. */
export const PAS = 0.43
export const DALLES = 9
export const dalle = (m: Modele, r: number) => m.add(F.cylindre(0.2 + r * 0.03, 0.06, 0.185, 10), '#cdbfae', { p: [0, 0.012, 0], s: [1.45, 1, 0.82], haut: '#e8ddcf' })
export const detour = (i: number) => 0.05 + Math.sin(i * 0.9) * 0.14

/** Les murs de côté et les poutres ; `coupe` : le poteau du milieu, quand la maison est ouverte. */
export function murs(ch: Choice, coupe = true): Group {
  const { main, dark, light } = ch.color
  const m = new Modele()
  m.paire((s) => {
    for (let i = 0; i < 22; i++) m.add(F.boite(0.13, 0.196, COUPE - FOND + 0.16, 0.018), i % 2 ? main : melange(main, light, 0.4), { p: [s * (L + 0.075), 0.09 + i * 0.192, (COUPE + FOND) / 2], haut: light })
    m.add(F.boite(0.2, 2 * ETAGE + 0.05, 0.14, 0.03), dark, { p: [s * (L + 0.08), ETAGE, COUPE + 0.02], haut: main })
    // jardinière et lierre au coin
    m.add(F.boite(0.18, 0.18, 0.7, 0.03), '#b5713f', { p: [s * (L + 0.24), 0.95, 0.1] })
    for (let i = 0; i < 5; i++) m.add(F.boule(0.085, 10), ['#f28ab2', '#ffd23f', '#ef6b6b', '#ffffff', '#b79cf0'][i], { p: [s * (L + 0.25), 1.1, -0.16 + i * 0.13] })
  })
  m.add(F.boite(2 * L + 0.3, 0.11, 0.1, 0.03), dark, { p: [0, ETAGE - 0.085, COUPE + 0.02], haut: main }).add(F.boite(2 * L + 0.3, 0.11, 0.1, 0.03), dark, { p: [0, 2 * ETAGE - 0.05, COUPE + 0.02], haut: main })
  if (coupe) m.add(F.boite(0.17, 2 * ETAGE, 0.06, 0.02), main, { p: [0, ETAGE, COUPE + 0.01], haut: light })
  return m.fini()
}

export function toit(ch: Choice): Group {
  const { main, dark, light } = ch.color
  const y = 2 * ETAGE - 0.02, H = 1.75, l = 2 * L + 0.9, z = (COUPE + FOND) / 2 - 0.05, p = COUPE - FOND + 0.3
  const m = new Modele().dans([0, 0, z])
  if (ch.model.id === 'chaume') {
    const pente = Math.atan2(H, l / 2), long = Math.hypot(H, l / 2)
    m.paire((s) => {
      for (let i = 0; i < 5; i++) m.add(F.boite(long / 5 + 0.2, 0.24, p + 0.06, 0.1), i % 2 ? main : melange(main, dark, 0.35), { p: [s * (l / 2) * (1 - (i + 0.5) / 5), y + H * ((i + 0.5) / 5) + 0.06, 0], r: [0, 0, -s * (pente - 0.05)], haut: light, m: 'laine' })
    })
    m.add(F.cylindre(0.17, p + 0.12, 0.17, 14), dark, { p: [0, y + H + 0.1, 0], r: [Math.PI / 2, 0, 0], haut: main, m: 'laine' })
  } else toitTuiles(m, l, H, p, y, main, dark, ch.model.id === 'ardoise' ? 13 : 9)
  // la charpente, le fond du grenier et sa lucarne ronde
  m.add(F.planche((s) => s.moveTo(-L, 0).lineTo(L, 0).lineTo(0, H - 0.1).closePath(), 0.03, 0.002), '#e6c79c', { p: [0, y + 0.02, -p / 2 + 0.16] })
  for (let i = -5; i <= 5; i++) { const x = i * 0.56, h = (H - 0.12) * (1 - Math.abs(x) / L); if (h > 0.1) m.add(F.boite(0.03, h, 0.02, 0.004), '#c79f6e', { p: [x, y + 0.02 + h / 2, -p / 2 + 0.21] }) }
  m.add(F.cylindre(0.3, 0.05, 0.3, 32), '#fffaf0', { p: [0, y + 0.88, -p / 2 + 0.23], r: [Math.PI / 2, 0, 0] }).add(F.cylindre(0.24, 0.06, 0.24, 32), '#bfe9fb', { p: [0, y + 0.88, -p / 2 + 0.232], r: [Math.PI / 2, 0, 0], m: 'lumiere' }).add(F.boite(0.03, 0.48, 0.03, 0.01), '#fffaf0', { p: [0, y + 0.88, -p / 2 + 0.265] }).add(F.boite(0.48, 0.03, 0.03, 0.01), '#fffaf0', { p: [0, y + 0.88, -p / 2 + 0.265] })
  m.paire((s) => m.add(F.boite(Math.hypot(H, L) - 0.1, 0.09, 0.12, 0.02), '#a8703f', { p: [(s * L) / 2, y + H / 2 - 0.07, p / 2 - 0.2], r: [0, 0, -s * Math.atan2(H, L)] }))
  // la cheminée du toit
  m.add(F.boite(0.42, 1.1, 0.42, 0.03), '#b98a74', { p: [-1.35, y + H * 0.78, -0.45], haut: '#d6ab92' }).add(F.boite(0.54, 0.1, 0.54, 0.03), '#8f6552', { p: [-1.35, y + H * 0.78 + 0.58, -0.45] })
  // une girouette
  m.add(F.cylindre(0.015, 0.5, 0.015, 6), '#5b5570', { p: [0, y + H + 0.35, 0.3] })
  coeur(m, [0, y + H + 0.62, 0.28], 0.09, '#ef6b6b')
  return m.fini()
}

/** Le chemin, les barrières, les buissons, le potager vide, la lanterne. */
export function jardin(): Group {
  const m = new Modele()
  // le chemin de pierres jusqu'à la maison
  const r = hasard(4)
  for (let i = 0; i < DALLES; i++) dalle(m.dans([detour(i), 0, 1.5 + i * PAS], [0, r() * 3, 0]), r())
  m.dans([0, 0, COUPE + 0.16]).add(F.boite(1.1, 0.1, 0.3, 0.03), '#b9aa9a', { p: [0.05, -0.02, 0], haut: '#d6cabc' })
  // barrière blanche au fond et sur les côtés
  for (const [x, z, a] of [[-6.7, 1.2, 1.35], [-6.5, -0.2, 1.7], [6.9, 1.6, -1.35], [6.7, 0.1, -1.7], [4.35, -1.35, 0], [5.6, -1.35, 0]]) barriere(m.dans([x, 0, z], [0, a, 0], 1.5), 3, '#fff6e6')
  // buissons, champignons, fleurs contre la maison
  buisson(m.dans([BUISSON.x, -0.03, BUISSON.z], [0, 0, 0], 2.6), VERTS.pre, 3, '#f28ab2')
  buisson(m.dans([-3.85, 0, -0.7], [0, 0, 0], 1.7), VERTS.fonce, 5, '#ffd23f')
  buisson(m.dans([3.9, 0, -0.9], [0, 0, 0], 1.6), VERTS.pre, 7, '#ffffff')
  champignon(m.dans([-4.65, 0, 1.05], [0, 0, 0], 1.3))
  champignon(m.dans([-4.4, 0, 1.2], [0, 0, 0.12], 0.85), '#f0a04a')
  for (const [x, z, g] of [[-3.7, 3.4, 1], [-5.4, 2.2, 2], [3.75, 3.6, 3], [6.1, 2.9, 4], [0.9, 3.9, 5], [-1.0, 4.1, 6], [3.8, 0.4, 7], [-3.75, 0.7, 8]]) fleurs(m.dans([x, 0, z], [0, 0, 0], 1.5), ['#ffffff', '#ffd23f', '#f28ab2', '#b79cf0', '#ef6b6b'].slice(g % 3), g, 6)
  // le potager magique
  m.dans([POTAGER.x, 0, POTAGER.z]).add(F.cylindre(0.6, 0.12, 0.52, 30), '#7a4e2e', { p: [0, 0.03, 0], s: [1.2, 1, 0.8], haut: '#96633c' })
  for (let i = 0; i < 18; i++) { const a = (i / 18) * 6.283; m.add(F.boite(0.07, 0.22, 0.06, 0.025), i % 2 ? '#e2b47e' : '#f0cfa4', { p: [Math.cos(a) * 0.72, 0.09, Math.sin(a) * 0.48] }) }
  m.dans([POTAGER.x - 0.95, 0, POTAGER.z + 0.1]).add(F.cylindre(0.025, 0.5, 0.025, 8), '#a8703f', { p: [0, 0.25, 0] }).add(F.boite(0.36, 0.2, 0.04, 0.03), '#fff3d6', { p: [0, 0.48, 0.02] })
  coeur(m, [0, 0.48, 0.045], 0.05, '#7cc35a')
  // la boîte aux lettres, au bord du chemin
  m.dans([-0.78, 0, 3.1]).add(F.boite(0.07, 0.62, 0.07, 0.02), '#8a5a35', { p: [0, 0.31, 0] }).add(F.boite(0.3, 0.26, 0.38, 0.09), '#ef6b6b', { p: [0, 0.72, 0], haut: '#ff9a8c' }).add(F.boite(0.18, 0.03, 0.02, 0.008), '#8f3a34', { p: [0, 0.76, 0.19] })
  // la lanterne du jardin
  m.dans([-5.9, 0, 2.9]).add(F.cylindre(0.03, 1.1, 0.025, 8), '#5b5570', { p: [0, 0.55, 0] }).add(F.boule(0.1, 14), '#ffe08a', { p: [0, 1.18, 0], m: 'lumiere' }).add(F.cone(0.13, 0.1, 12), '#5b5570', { p: [0, 1.3, 0] })
  return m.dans([0, 0, 0]).fini()
}

/** Le parterre qu'on arrose : la terre, et ses fleurs à part (elles bougent). */
export function parterre(): { socle: Group; fleurs: Group } {
  const p = new Modele()
  p.add(F.boite(1.5, 0.1, 0.5, 0.05), '#7a4e2e', { haut: '#96633c' })
  for (let i = 0; i < 9; i++) p.add(F.boule(0.09, 10), '#c9bcae', { p: [-0.76 + i * 0.19, 0.03, 0.28], haut: '#eae0d4' })
  const socle = p.fini()
  socle.position.set(-2.95, 0.02, 2.85)
  const q = new Modele()
  const c = ['#ef6b6b', '#ffd23f', '#f28ab2', '#b79cf0', '#ffffff', '#f39c4a']
  for (let i = 0; i < 14; i++) fleur(q.dans([-0.66 + (i % 7) * 0.22, 0, i < 7 ? -0.09 : 0.11], [0, 0, 0], 2.1), [0, 0, 0], 0.12 + ((i * 7) % 5) * 0.012, c[(i * 5) % 6])
  const rang = q.dans([0, 0, 0]).fini()
  rang.position.set(-2.95, 0.06, 2.85)
  return { socle, fleurs: rang }
}

export function eauDuBassin(): Mesh {
  const o = new Mesh(new CircleGeometry(0.93, 40).rotateX(-Math.PI / 2), new MeshStandardMaterial({ color: '#4fb6d8', roughness: 0.08, metalness: 0.1, transparent: true, opacity: 0.88 }))
  o.scale.z = 0.74
  o.position.set(BASSIN.x, 0.055, BASSIN.z)
  o.receiveShadow = true
  return o
}
export function jetDEau(): Mesh {
  const o = new Mesh(F.tour([[0.012, 0], [0.02, 0.2], [0.07, 0.3], [0.2, 0.27], [0.27, 0.02], [0.28, -0.12]], 24), new MeshStandardMaterial({ color: '#d5f3ff', transparent: true, opacity: 0.55, roughness: 0.1, side: DoubleSide, depthWrite: false }))
  o.position.set(BASSIN.x, 0.7, BASSIN.z)
  return o
}

/** Ce qui pousse au potager (étape 1 à 4 ; 4 : à récolter). */
export function plante(etape: number, genre?: string): Group {
  const m = new Modele()
  m.add(F.boule(0.13, 14), '#6b4226', { s: [1.3, 0.5, 1] })
  const feuille = (x: number, y: number, a: number, k = 1) => m.add(F.planche((s) => { s.moveTo(0, 0); s.quadraticCurveTo(-0.09, 0.12, 0, 0.27); s.quadraticCurveTo(0.09, 0.12, 0, 0) }, 0.012, 0.006), '#5fae52', { p: [x, y, 0], r: [0, 0, a], s: k, haut: '#9fdc78' })
  if (etape === 2 || etape === 3) {
    const h = etape === 2 ? 0.22 : 0.5
    m.add(F.tuyau([[0, 0, 0], [0.03, h / 2, 0], [0, h, 0]], 0.022, 10), '#4e9a4a')
    for (let i = 0; i < etape * 2; i++) feuille(0, h * (0.45 + i * 0.14), (i % 2 ? 1 : -1) * 1.0, 0.8 + etape * 0.15)
    if (etape === 3) m.add(F.boule(0.09, 14), '#9ccb6e', { p: [0, h + 0.06, 0], s: [1, 1.3, 1], haut: '#ffd0e0' })
  }
  if (etape >= 4) {
    if (genre === 'citrouille') {
      for (let i = 0; i < 9; i++) { const a = (i / 9) * 6.283; m.add(F.boule(0.3, 18), i % 2 ? '#ef8f35' : '#f7a94e', { p: [Math.cos(a) * 0.17, 0.3, Math.sin(a) * 0.17], s: [0.75, 1, 0.75], haut: '#ffc87a', m: 'brillant' }) }
      m.add(F.tuyau([[0, 0.55, 0], [0.02, 0.7, 0], [0.12, 0.76, 0]], 0.04, 8), '#5a8a3c')
      feuille(0.05, 0.6, -1.3, 1.4)
    } else if (genre === 'fraisier') {
      for (let i = 0; i < 11; i++) { const a = i * 0.57; m.add(F.boule(0.17, 12), '#5fa85a', { p: [Math.cos(a) * 0.32, 0.12 + (i % 3) * 0.07, Math.sin(a) * 0.22], haut: '#9ccb63' }) }
      for (let i = 0; i < 9; i++) {
        const a = i * 0.7, x = Math.cos(a) * 0.4, z = 0.1 + Math.abs(Math.sin(a)) * 0.27, y = 0.12 + (i % 3) * 0.11
        m.add(F.tour([[0, -0.11], [0.05, -0.05], [0.075, 0.03], [0.05, 0.065], [0, 0.07]], 16), '#ee3f50', { p: [x, y, z], m: 'brillant', haut: '#ff7a7a' }).add(F.cone(0.06, 0.03, 6), '#4e9a4a', { p: [x, y + 0.08, z] })
      }
    } else {
      const arc = genre === 'arc'
      m.add(F.tuyau([[0, 0, 0], [0.06, 0.6, 0], [-0.03, 1.15, 0.04]], 0.04, 16), '#4e9a4a')
      for (let i = 0; i < 4; i++) feuille(0, 0.25 + i * 0.2, (i % 2 ? 1 : -1) * 1.05, 1.5)
      const n = arc ? 7 : 16, c = arc ? ['#EE6B6B', '#F39C4A', '#F7C948', '#7CC35A', '#6FA8E8', '#8f73d6', '#F28AB2'] : ['#ffd23f', '#f7b928']
      for (let i = 0; i < n; i++) { const a = (i / n) * 6.283; m.add(F.boule(0.13, 14), c[i % c.length], { p: [-0.03 + Math.sin(a) * 0.27, 1.25 + Math.cos(a) * 0.27, 0.06], r: [0, 0, -a], s: [arc ? 0.95 : 0.5, 1.35, 0.3], haut: melange(c[i % c.length], '#ffffff', 0.4) }) }
      m.add(F.boule(0.19, 20), arc ? '#fff6d8' : '#8a5426', { p: [-0.03, 1.25, 0.09], s: [1, 1, 0.45], haut: arc ? '#ffffff' : '#b0733c' })
    }
  }
  return m.fini()
}

/**
 * La façade fermée, posée devant la coupe : soubassement de pierre, bardage en bas, crépi et colombages à l'étage,
 * volets, jardinières, porte sous son auvent. Les fenêtres sont celles des pièces.
 */
function facade(mur: Choice, couv: Choice): Group {
  const { main, dark, light } = mur.color
  const m = new Modele()
  const f = COUPE + 0.02
  const crepi = melange('#fff4dc', light, 0.12)
  const planches = (y: number, n: number, large: (i: number) => number) => {
    for (let i = 0; i < n; i++) if (large(i) > 0.2) m.add(F.boite(large(i), 0.2, 0.06, 0.02), i % 2 ? main : melange(main, light, 0.4), { p: [0, y + 0.1 + i * 0.196, COUPE - 0.02], haut: light })
  }
  // le rez-de-chaussée : des planches sur un soubassement de pierres
  planches(0.1, 10, () => 2 * L)
  const r = hasard(8)
  for (let j = 0; j < 2; j++) for (let x = -L + 0.02; x < L - 0.08;) {
    const l = Math.min(L - x, 0.26 + r() * 0.2)
    m.add(F.boite(l - 0.025, 0.165, 0.12, 0.05), melange('#a99a8c', '#e4dacd', r()), { p: [x + l / 2, 0.09 + j * 0.17, f + 0.01], haut: '#ddd2c4' })
    x += l
  }
  // l'étage : crépi clair et colombages
  const poutre = (x: number, y: number, l: number, h: number, a = 0) => m.add(F.boite(l, h, 0.07, 0.025), dark, { p: [x, y, f + 0.02], r: [0, 0, a], haut: main })
  m.add(F.boite(2 * L, ETAGE, 0.06, 0.02), melange(crepi, '#d9a873', 0.15), { p: [0, 1.5 * ETAGE, COUPE - 0.02], haut: crepi })
  for (const x of [-0.62, 0.62]) poutre(x, 1.5 * ETAGE, 0.13, ETAGE)
  m.paire((s) => {
    poutre(s * 3.02, ETAGE + 0.42, 0.11, 0.95, s * -0.75)
    poutre(s * 3.02, 2 * ETAGE - 0.42, 0.11, 0.95, s * 0.75)
  })
  poutre(0, ETAGE + 0.62, 1.24, 0.11)
  // un grand cœur sculpté entre les deux fenêtres de l'étage
  coeur(m, [0, ETAGE + 1.25, f + 0.0], 0.27, '#f0628f')
  // le pignon : fond plein, planches, lucarne ronde du grenier
  const y0 = 2 * ETAGE, H = 1.62
  m.add(F.planche((s) => s.moveTo(-L, 0).lineTo(L, 0).lineTo(0, H + 0.02).closePath(), 0.05, 0.004), main, { p: [0, y0 - 0.02, COUPE - 0.06] })
  planches(y0, 8, (i) => 2 * L * (1 - (i + 0.8) / 8))
  const lu = y0 + 0.74
  m.add(F.cylindre(0.44, 0.1, 0.44, 32), '#fffaf0', { p: [0, lu, f], r: [Math.PI / 2, 0, 0] }).add(F.cylindre(0.33, 0.12, 0.33, 32), '#a5dcf0', { p: [0, lu, f + 0.004], r: [Math.PI / 2, 0, 0], m: 'brillant' })
  m.add(F.boite(0.05, 0.66, 0.04, 0.01), '#fffaf0', { p: [0, lu, f + 0.07] }).add(F.boite(0.66, 0.05, 0.04, 0.01), '#fffaf0', { p: [0, lu, f + 0.07] })
  // les fenêtres, un peu plus grandes que dedans pour se lire de loin
  for (const { x, y, rideau, petite } of FENETRES) {
    const l = petite ? 0.92 : 1.06, h = petite ? 0.94 : 1.06
    m.add(F.boite(l + 0.18, h + 0.18, 0.1, 0.035), '#ffffff', { p: [x, y, f + 0.01] }).add(F.boite(l, h, 0.1, 0.01), '#8fd0ea', { p: [x, y, f + 0.024], haut: '#e4f7ff', m: 'brillant' })
    m.paire((s) => {
      m.add(F.boite(l * 0.2, h, 0.03, 0.012), rideau, { p: [x + s * l * 0.4, y, f + 0.075], haut: melange(rideau, '#ffffff', 0.3) })
      // les volets : un cadre, des lames, un petit cœur
      const X = x + s * (l / 2 + 0.31)
      m.add(F.boite(0.38, h + 0.14, 0.08, 0.025), '#238f9c', { p: [X, y, f + 0.03], haut: '#2fb3c2' })
      for (let i = 0; i < 6; i++) m.add(F.boite(0.27, 0.07, 0.04, 0.015), '#5fd0db', { p: [X, y - h / 2 + 0.1 + i * 0.12, f + 0.08] })
      coeur(m, [X, y + h / 2 - 0.12, f + 0.07], 0.075, '#fffaf0')
    })
    m.add(F.boite(0.06, h, 0.04, 0.01), '#ffffff', { p: [x, y, f + 0.09] }).add(F.boite(l, 0.06, 0.04, 0.01), '#ffffff', { p: [x, y, f + 0.09] })
    m.add(F.boite(l + 0.22, 0.2, 0.3, 0.04), '#b5713f', { p: [x, y - h / 2 - 0.17, f + 0.16], haut: '#d08a52' })
    for (let i = 0; i < 12; i++) m.add(F.boule(i % 2 ? 0.1 : 0.085, 8), i % 2 ? ['#f28ab2', '#ffd23f', '#ef6b6b', '#ffffff', '#b79cf0', '#f28ab2'][(i - 1) / 2] : '#6db655', { p: [x + (i - 5.5) * l * 0.092, y - h / 2 - (i % 2 ? 0.0 : 0.05), f + (i % 2 ? 0.2 : 0.14)] })
  }
  // la porte ronde et son cœur, sous un auvent de la couleur du toit
  const arche = (R: number, h: number, e: number) => F.planche((s) => { s.moveTo(-R, 0).lineTo(R, 0).lineTo(R, h); s.absarc(0, h, R, 0, Math.PI, false); s.closePath() }, e, 0.015)
  m.add(arche(0.52, 0.92, 0.1), '#7b4d2c', { p: [0, 0.04, f] }).add(arche(0.42, 0.92, 0.13), '#c98f55', { p: [0, 0.04, f + 0.01], haut: '#e2b27c' })
  for (const x of [-0.2, 0, 0.2]) m.add(F.boite(0.02, 1.15, 0.02, 0.005), '#a5703f', { p: [x, 0.65, f + 0.16] })
  m.add(F.boule(0.055, 10), '#ffd23f', { p: [0.29, 0.66, f + 0.2], m: 'brillant' })
  coeur(m, [0, 0.96, f + 0.15], 0.17, '#f0628f')
  const T = couv.color
  m.paire((s) => {
    for (let i = 0; i < 3; i++) m.add(F.boite(0.26, 0.07, 0.5, 0.025), i % 2 ? T.main : melange(T.main, T.dark, 0.28), { p: [s * (0.12 + i * 0.2), 1.93 - i * 0.085, f + 0.22], r: [0, 0, -s * 0.42], haut: T.light })
    m.add(F.boite(0.07, 0.42, 0.07, 0.02), '#8a5a35', { p: [s * 0.62, 1.52, f + 0.16], r: [0.7, 0, 0] })
    // une lanterne et un pot de fleurs de chaque côté
    m.add(F.boule(0.085, 12), '#ffe08a', { p: [s * 0.68, 1.2, f + 0.12], m: 'lumiere' }).add(F.cone(0.11, 0.09, 10), '#5b5570', { p: [s * 0.68, 1.31, f + 0.12] })
    m.add(F.cylindre(0.13, 0.24, 0.17, 16), '#d9703f', { p: [s * 0.72, 0.13, f + 0.28], haut: '#f39c6a' })
    for (let i = 0; i < 7; i++) m.add(F.boule(0.09, 8), i % 2 ? (s > 0 ? '#f28ab2' : '#ffd23f') : '#6db655', { p: [s * 0.72 + Math.cos(i * 0.9) * 0.11, 0.33 + (i % 2) * 0.06, f + 0.28 + Math.sin(i * 0.9) * 0.1] })
  })
  m.add(F.boite(0.13, 0.08, 0.52, 0.03), T.dark, { p: [0, 1.99, f + 0.22] })
  // des massifs au pied du mur
  for (const [x, g, c] of [[-2.95, 3, '#ffffff'], [-1.85, 4, '#f28ab2'], [1.85, 5, '#ffd23f'], [2.95, 6, '#ffffff']] as const) buisson(m.dans([x, -0.02, COUPE + 0.3], [0, g, 0], 0.95), VERTS.pre, g, c)
  return m.dans([0, 0, 0]).fini()
}

/** Ce qu'on voit de la maison depuis la carte : fermée, avec les achats du dehors et le potager comme il est. */
export function maisonDeLaCarte(deco: Deco, pousse: number, genre?: string): Group {
  const G = new Group()
  const massif = parterre()
  G.add(murs(deco.walls, false), facade(deco.walls, deco.roof), toit(deco.roof), jardin(), massif.socle, massif.fleurs, eauDuBassin())
  for (const id of ['tree', 'swing', 'pond'] as const) {
    const o = MEUBLES[id]!(deco[id])
    if (id === 'swing') o.rotation.x = -0.28 // en plein élan : elle se détache de l'arbre
    G.add(o)
  }
  if (deco.pond.model.id === 'fontaine') G.add(jetDEau())
  if (deco.pond.model.id === 'canards') for (let i = 0; i < 3; i++) {
    const c: Object3D = canard(i ? deco.pond.color.main : deco.pond.color.light)
    c.scale.setScalar(i ? 1 : 1.35)
    c.position.set(BASSIN.x + 0.42 - i * 0.42, 0.06, BASSIN.z + (i % 2 ? 0.2 : -0.12))
    c.rotation.y = 1.2
    G.add(c)
  }
  if (pousse) {
    const p = plante(pousse, genre)
    p.position.set(POTAGER.x, 0.09, POTAGER.z)
    G.add(p)
  }
  return G
}
