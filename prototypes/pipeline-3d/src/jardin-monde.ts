// Le jardin des mots (jeu annexe 6), le lieu : au bord du chemin du moulin, un carré de terre abandonné, sa clôture de branches, le
// petit ruisseau qui descend de la colline et le longe (on y lance le bateau de papier, jeu 23). Le relief, l'eau et les
// plantes, la remise sont faits ici, dans la page ; le banc du Capitaine, le tonneau et l'arrosoir viennent de
// l'atelier (scene/jardin.decor.json). Le sol où l'on marche est à y = 0 ; autour, tout monte ou descend.
import { BoxGeometry, BufferGeometry, CatmullRomCurve3, Color, CylinderGeometry, DodecahedronGeometry, Group, Mesh, MeshStandardMaterial, Object3D, SphereGeometry, Vector3, type WebGLRenderer } from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { foret, STYLE, ventArbres, type Essence } from './arbres'
import { nature } from './details'
import { coulerTout, Eau } from './eau'
import { plaque } from './etiquette'
import { hexton, lointain, nappe, pente, ton } from './matieres'
import { objetDuMot, type MotObjet } from './mots-objets'
import type { ObjetLieu } from './navigation'
import { petitPont, TRACE } from './ruisseau'
import { bosquet, bruit, doux, rochers, semer, surMaillage, terrain, touffes, type Hauteur, type Zone } from './relief'

/** Les six places à planter [x, z] : trois devant, trois derrière sur une petite terrasse tenue par un muret (on les voit
 *  au-dessus de celles de devant) ; Plume passe entre les deux rangs, en bas. */
export const TERRASSE = 0.62
export const PLACES: [number, number][] = [[0.7, 0.05], [-0.75, 0.1], [2.08, 0.0], [-0.12, -1.85], [1.6, -1.9], [-1.88, -1.8]]
/** Où Plume lance le bateau, et le morceau du ruisseau (0 à 1) où il part et où on le perd de vue. */
export const RIVE: [number, number] = [2.86, 0.75], DEPART = 0.652, PERDU = 0.974
/** L'arrosoir, près du tonneau. */
export const ARROSOIR: [number, number] = [-2.35, -0.72]

// ─── Le ruisseau : [x, niveau de l'eau, z], de la colline vers la rivière ─────────────────────────────────────────
const LIT = new CatmullRomCurve3(([[-5.5, 3.1, -18.5], [-3.2, 2.25, -15], [-2.2, 1.6, -11.5], [-0.8, 0.9, -8.6], [0.9, 0.38, -6.4], [2.5, -0.02, -4.7], [3.45, -0.2, -2.9], [3.75, -0.25, -1.0], [3.7, -0.29, 0.8], [4.0, -0.33, 2.6], [5.0, -0.4, 4.6], [6.8, -0.5, 6.8], [9.5, -0.7, 9.5]] as const).map((p) => new Vector3(...p)), false, 'centripetal')
const FIL = LIT.getPoints(165)
/** Un point du ruisseau (u de 0 à 1 le long du fil de l'eau) et son sens. */
export const ruisseau = (u: number) => { const p = LIT.getPointAt(Math.min(1, u)), t = LIT.getTangentAt(Math.min(1, u)); return { p, cap: Math.atan2(t.x, t.z) } }
function pres(x: number, z: number): { d: number; y: number } {
  let d = Infinity, y = 0
  for (const p of FIL) { const k = (p.x - x) ** 2 + (p.z - z) ** 2; if (k < d) { d = k; y = p.y } }
  return { d: Math.sqrt(d), y }
}
const LARGE = 0.62                                    // la demi-largeur de l'eau
/** Le jardin lui-même est plat (Plume y sautille) ; tout le reste a du relief. */
export const auSol = (i: number) => (PLACES[i][1] < -1.2 ? TERRASSE : 0)
const terrasse = (x: number, z: number) => TERRASSE * doux(-1.14, -1.24, z) * doux(-2.75, -2.6, x) * (1 - doux(2.35, 2.6, x))
const plat = (x: number, z: number) => (1 - doux(0, 1.6, Math.max(-4.6 - x, x - 2.7, -3.2 - z, z - 3.1)))
const collines = (x: number, z: number) => doux(-3, -17, z) * 2.7 + doux(5, 15, x) * 3.4 + doux(-6, -16, x) * 2.6 - doux(3, 9, z) * 0.6 + (bruit(x, z, 5) - 0.5) * 1.1
export const h: Hauteur = (x, z) => {
  const base = collines(x, z) * (1 - plat(x, z)) + terrasse(x, z) * plat(x, z)
  const { d, y } = pres(x, z)
  if (d > 3) return base
  // La berge : du fond du ruisseau au terrain, avec une petite marche d'herbe.
  const fond = y - 0.22 + 0.1 * bruit(x, z, 0.8), bord = Math.max(base, y + 0.07)
  return fond + (bord - fond) * doux(LARGE * 0.8, LARGE * 1.5, d) + (base - bord) * doux(LARGE * 1.5, 3, d)
}
const loin: Hauteur = (x, z) => {
  const r = Math.hypot(x - 21, z + 62), m = 25 * Math.max(0, 1 - r / 27) ** 1.25 + 15 * Math.max(0, 1 - Math.hypot(x - 2, z + 70) / 24) ** 1.2
  return collines(x, z) * (1 - doux(14, 40, -z)) + doux(-12, -45, z) * 4.5 + doux(12, 40, Math.abs(x)) * 5 + (bruit(x, z, 14) - 0.5) * 4 * doux(10, 24, Math.hypot(x, z)) + m * (0.86 + 0.28 * bruit(x, z, 7))
}
const PRES: Zone = { x0: -11, x1: 13, z0: -17, z1: 9, pas: 0.4 }, LOIN: Zone = { x0: -75, x1: 75, z0: -99, z1: 12, pas: 3, trou: [-9.5, 11.5, -15.5, 12] }

const matiere = () => new MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.92 })
function peinte(g: BufferGeometry, c: Color): BufferGeometry {
  const q = g.index ? g.toNonIndexed() : g
  q.deleteAttribute('uv')
  const n = q.attributes.position.count, k = new Float32Array(n * 3)
  for (let i = 0; i < n; i++) k.set([c.r, c.g, c.b], i * 3)
  q.setAttribute('color', new (q.attributes.position.constructor as new (a: Float32Array, n: number) => BufferGeometry['attributes']['position'])(k, 3))
  return q
}
function mailler(l: BufferGeometry[]): Mesh {
  const g = mergeGeometries(l)
  g.computeVertexNormals()
  const m = new Mesh(g, matiere())
  m.castShadow = m.receiveShadow = true
  return m
}
/** Une butte de terre et sa couronne de galets. */
function parcelle(k: number): Mesh {
  const l = [peinte(new SphereGeometry(0.56, 14, 6, 0, 6.283, 0, 1.2).scale(1, 0.16, 0.86).translate(0, -0.05, 0), ton('terre', 0.9))]
  for (let i = 0; i < 15; i++) {
    const a = (i / 15) * 6.283 + k, r = 0.055 + 0.03 * bruit(i * 3, k * 7, 1)
    l.push(peinte(new DodecahedronGeometry(r, 0).scale(1.25, 0.8, 1).rotateY(i).translate(Math.cos(a) * 0.58, 0.015, Math.sin(a) * 0.5), ton('pierre', 1.2 + 1.5 * bruit(i * 5, k, 1))))
  }
  // Les sillons, tant que rien n'y pousse.
  for (const z of [-0.2, 0, 0.2]) l.push(peinte(new CylinderGeometry(0.045, 0.045, 0.7 - Math.abs(z), 5).rotateZ(Math.PI / 2).scale(1, 0.6, 1).translate(0, 0.035, z), ton('terre', 1.4)))
  return mailler(l)
}
/** Une clôture de branches le long de ces points. */
function cloture(pts: [number, number][], h: Hauteur): Mesh {
  const l: BufferGeometry[] = [], v = pts.map(([x, z]) => new Vector3(x, h(x, z), z))
  let n = 0
  for (let i = 1; i < v.length; i++) {
    const a = v[i - 1], b = v[i], d = b.clone().sub(a), L = d.length(), cap = Math.atan2(d.x, d.z), nb = Math.max(1, Math.round(L / 0.34))
    for (let k = 0; k < nb; k++) {
      const p = a.clone().lerp(b, k / nb), H = 0.52 + 0.14 * bruit(n * 9, 3, 1)
      l.push(peinte(new CylinderGeometry(0.022, 0.03, H, 5).translate(0, H / 2 - 0.06, 0).rotateZ((bruit(n * 5, 8, 1) - 0.5) * 0.22).translate(p.x, h(p.x, p.z), p.z), ton('bois', 1.4 + (n++ % 3) * 0.5)))
    }
    for (const y of [0.17, 0.39]) l.push(peinte(new CylinderGeometry(0.02, 0.024, L + 0.1, 5).rotateX(Math.PI / 2 - Math.asin(-d.y / L) * -1).rotateY(cap).translate((a.x + b.x) / 2, (a.y + b.y) / 2 + y, (a.z + b.z) / 2), ton('bois', 2)))
  }
  return mailler(l)
}
/** La remise aux outils : une petite cabane de planches, un toit à deux pentes, une porte et un carreau. Origine au milieu de sa façade. */
function remise(): Group {
  const g = new Group(), LX = 1.0, P = 1.5, H = 1.55, F = 0.75, l: BufferGeometry[] = []
  // Les planches, une à une ; le pignon les suit.
  for (let i = 0; i < 10; i++) {
    const x = -LX + 0.1 + i * 0.2, haut = H + F * (1 - Math.abs(x) / LX), c = ton('planche', 1.1 + 0.9 * bruit(i * 7, 3, 1))
    for (const z of [0, -P]) l.push(peinte(new BoxGeometry(0.192, haut, 0.05).translate(x, haut / 2, z), c))
  }
  for (const s of [-1, 1]) for (let i = 0; i < 7; i++) l.push(peinte(new BoxGeometry(0.05, H, P / 7 - 0.008).translate(s * LX, H / 2, -(i + 0.5) * P / 7), ton('planche', 1.0 + 0.9 * bruit(i * 5, s * 4 + 9, 1))))
  const pente = Math.atan2(F, LX), L = Math.hypot(LX, F) + 0.22
  for (const s of [-1, 1]) for (let k = 0; k < 5; k++) l.push(peinte(new BoxGeometry(L / 5 + 0.05, 0.05, P + 0.36).rotateZ(s * 0.07).translate(s * (k + 0.5) * L / 5, 0.045, 0).rotateZ(-s * pente).translate(0, H + F, -P / 2), ton('bois', 1.0 + 0.7 * (k % 2) + 0.3 * bruit(k * 3, s + 5, 1))))
  // La porte (vers la droite) et ses deux traverses, le carreau à gauche.
  l.push(peinte(new BoxGeometry(0.74, 1.3, 0.05).translate(0.38, 0.65, 0.02), ton('bois', 1.2)), peinte(new BoxGeometry(0.62, 1.22, 0.05).translate(0.38, 0.62, 0.035), new Color('#6E9270')))
  for (const y of [0.26, 0.98]) l.push(peinte(new BoxGeometry(0.58, 0.075, 0.03).translate(0.38, y, 0.07), new Color('#5B7C5E')))
  l.push(peinte(new SphereGeometry(0.032, 8, 6).translate(0.16, 0.64, 0.08), new Color('#D8B25A')))
  l.push(peinte(new BoxGeometry(0.5, 0.5, 0.05).translate(-0.48, 1.0, 0.02), ton('bois', 1.2)), peinte(new BoxGeometry(0.39, 0.39, 0.05).translate(-0.48, 1.0, 0.032), new Color('#A9CBD8')))
  l.push(peinte(new BoxGeometry(0.035, 0.39, 0.06).translate(-0.48, 1.0, 0.036), ton('bois', 1.8)), peinte(new BoxGeometry(0.39, 0.035, 0.06).translate(-0.48, 1.0, 0.036), ton('bois', 1.8)))
  g.add(mailler(l))
  return g
}

/** Le muret de la terrasse, en pierres sèches. */
function muret(): Mesh {
  const pierres: BufferGeometry[] = []
  for (let rang = 0; rang < 2; rang++) for (let x = -2.62 + rang * 0.1; x < 2.4; ) {
    const l = 0.2 + 0.16 * bruit(x * 7, rang * 9, 1), k = bruit(x * 11, rang * 5 + 2, 1)
    pierres.push(peinte(new DodecahedronGeometry(1, 0).scale(l * 0.62, 0.135, 0.13).rotateY((k - 0.5) * 0.3).translate(x + l / 2, 0.09 + rang * 0.2, -1.13 - rang * 0.03 + (k - 0.5) * 0.05), ton('pierre', 1.1 + k * 1.7)))
    x += l * 0.94
  }
  return mailler(pierres)
}
/** Les clôtures et la remise, à la place d'honneur ; plus de maison : on est sorti du village. */
function bati(sol: Hauteur): Object3D[] {
  const cabane = remise()
  cabane.position.set(-4.0, sol(-4.0, -2.3), -2.3)
  cabane.rotation.y = 0.52
  return [cloture([[-2.6, -3.0], [-1.2, -3.1], [0.4, -3.0], [1.9, -2.95], [2.55, -2.2], [2.62, -0.9], [2.62, -0.2]], sol), cloture([[2.75, 1.75], [2.7, 2.6], [2.4, 3.4]], sol), cabane]
}
/** Tout ce que le jardin a de construit, posé sur un autre sol (la carte à survoler, src/survol-code.ts). */
export function batiDuJardin(sol: Hauteur): Group {
  const g = new Group(), mur = muret()
  mur.position.y = sol(0, -1.13)
  g.add(...bati(sol), mur, ...PLACES.map(([x, z], i) => { const p = parcelle(i); p.position.set(x, sol(x, z), z); return p }))
  return g
}

export interface JardinMonde {
  groupe: Group
  /** Ce qui se touche : « place:0 » … « place:5 », « ruisseau ». */
  objets: Record<string, ObjetLieu>
  /** La plante d'une place (rien : la terre nue), à cette taille ; rend ce qui grandit. */
  planter(i: number, mot: MotObjet | null, taille?: number): Object3D | null
  image(t: number): void
}
export function monterJardin(renderer: WebGLRenderer): JardinMonde {
  const g = new Group(), objets: Record<string, ObjetLieu> = {}
  g.name = 'jardin'
  const hp = surMaillage(h, PRES), hl = surMaillage(loin, LOIN)
  g.add(terrain(h, (x, y, z, p, n) => {
    const { d, y: eau } = pres(x, z)
    if (d < LARGE * 1.25 && y < eau + 0.05) return nappe('terre', n, 0.6, 1.6)
    // Un sentier de terre battue, de la remise aux places et au ruisseau.
    const s = Math.min(Math.abs(z - 0.98 - 0.12 * Math.sin(x * 1.7)) + Math.max(0, -3.4 - x, x - 3.0) * 2, Math.abs(z + 0.86 - 0.05 * Math.sin(x * 2)) + Math.max(0, -3.2 - x, x - 2.4) * 2)
    return pente(n, p).lerp(nappe('terre', n, 1.6, 2.4), 0.85 * (1 - doux(0.12, 0.4, s)))
  }, PRES), terrain(loin, (x, y, z, p, n) => {
    const neige = doux(13.5, 17, y + 3 * (n - 0.5))
    return lointain(pente(n, p, [0.75, 1.0, 1.05, 1.4]).lerp(ton('pierre', 1.6), doux(6, 10, y)).lerp(ton('neige', 2.4), neige), Math.hypot(x, z + 5), 25, 95)
  }, LOIN))

  const eaux = [new Eau(FIL, { largeur: FIL.map((_, i) => LARGE * 2 * (0.86 + 0.22 * Math.sin(i * 0.31))), vitesse: 0.75, motif: 1.1, couleur: hexton('eau', 1.6), clair: '#D7EDF4' })]
  // Deux petites chutes dans la pente : de l'écume là où l'eau tombe.
  for (const a of [44, 64, 82]) eaux.push(new Eau(FIL.slice(a, a + 6).map((p) => p.clone().setY(p.y + 0.015)), { largeur: LARGE * 1.5, genre: 'ecume', vitesse: 0.9, motif: 0.8, opacite: 0.7 }))
  // Plus haut, on le voit venir de la colline des grottes (le tracé commun, ruisseau.ts ; le jardin est en [-14, 20] sur l'île).
  const amont = new CatmullRomCurve3(TRACE.filter(([, z]) => z < 4).map(([x, z]) => new Vector3(x + 14, 0, z - 20)), false, 'centripetal').getSpacedPoints(75).filter((p) => p.z < -16.9)
  eaux.push(new Eau(amont.map((p) => p.setY(hl(p.x, p.z) + 0.1 + 0.12 * doux(-17, -20, p.z))), { largeur: 1.5, vitesse: 0.75, motif: 1.1, couleur: hexton('eau', 1.6), clair: '#D7EDF4' }))
  // Le petit pont du chemin du moulin, au fond.
  g.add(petitPont(new Vector3(-4.0, pres(-4.0, -16).y + 0.42, -16), 1.95, 2.6, 1.5))
  g.add(...eaux.map((e) => e.mesh))

  // ─── Ce qui pousse là de soi-même ────────────────────────────────────────────────────────────────────────────
  const horsJeu = (x: number, z: number) => plat(x, z) < 0.35 && pres(x, z).d > 1.05 && !(x < -2.2 && x > -9 && z < -1 && z > -7.5)
  const rive = (x: number, z: number) => { const { d } = pres(x, z); return d > 0.78 && d < 1.5 && !(Math.hypot(x - RIVE[0], z - RIVE[1]) < 1.1) }
  const T = (l: [number, number][], f: (i: number) => number): [number, number, number][] => l.map(([x, z], i) => [x, z, f(i)])
  const arbres: [Essence, number, number, number][] = [
    ['saule', 5.6, -2.6, 0.92], ['feuillu', -6.8, 1.6, 0.9], ['bouleau', 6.6, -6.2, 0.95], ['bouleau', 7.4, -5.2, 0.8], ['feuillu', 3.9, -9.8, 0.9], ['sapin', -5.6, -11.5, 1.05], ['sapin', -7.3, -10.4, 0.9], ['feuillu', 9.6, -1.4, 1], ['sapin', 6.4, -12.6, 1.0], ['sapin', 1.9, -14.4, 0.8], ['feuillu', -3.9, -9.2, 0.85],
  ]
  g.add(foret(STYLE, arbres, hp))
  g.add(nature({
    arbustes: T(semer(26, -10, 12, -14, 6, horsJeu, 3), (i) => 0.7 + (i % 4) * 0.22), amas: T(semer(20, 0, 7, -12, 6, rive, 5), (i) => 0.55 + (i % 3) * 0.25),
    fleurettes: [...T(semer(46, -9, 11, -11, 6, horsJeu, 7), (i) => 1.1 + (i % 3) * 0.4), ...T(semer(16, -4.2, 2.6, -3.0, 3.0, (x, z) => PLACES.every(([a, b]) => Math.hypot(a - x, b - z) > 0.95) && Math.abs(z - 0.98) > 0.4 && Math.abs(z + 0.95) > 0.45, 11), () => 1.1)],
    bois: T(semer(5, -8, 9, -12, 4, horsJeu, 13), () => 0.9),
  }, hp))
  g.add(touffes([...T(semer(190, -10, 12, -14, 7, horsJeu, 17), (i) => 0.8 + (i % 4) * 0.25), ...T(semer(110, 0, 7, -11, 6, rive, 19), (i) => 0.9 + (i % 3) * 0.35), ...T(semer(46, -4.4, 2.7, -3, 3.1, (x, z) => PLACES.every(([a, b]) => Math.hypot(a - x, b - z) > 0.75) && Math.abs(z - 0.98) > 0.34 && Math.abs(z + 0.95) > 0.42, 23), (i) => 0.45 + (i % 3) * 0.12)], hp, [hexton('herbe', 1.8), hexton('herbe', 2.4), hexton('herbe', 1.4), hexton('herbe', 2.8)]))
  g.add(rochers([[1.5, -7.6, 0.5], [-0.2, -9.6, 0.6], [4.5, -4.1, 0.34], [2.0, -4.0, 0.3], [4.85, 0.2, 0.3], [-1.5, -12.6, 0.8], [2.8, -7.6, 0.42]], hp, hexton('pierre', 1.7)))
  g.add(bosquet(semer(150, -60, 60, -66, -27, (x, z) => bruit(x, z, 11) > 0.47 && loin(x, z) < 12, 29).map(([x, z], i) => [x, z, 1.5 + (i % 5) * 0.3]), hl, hexton('sapin', 1.4)))
  g.add(...bati(h))

  // ─── Les places à planter ────────────────────────────────────────────────────────────────────────────────────
  const plantes: ({ o: Object3D; panneau: Object3D } | null)[] = PLACES.map(() => null)
  PLACES.forEach(([x, z], i) => {
    const p = new Group()
    p.position.set(x, auSol(i), z)
    p.add(parcelle(i))
    g.add(p)
    objets[`place:${i}`] = { racine: p }
  })
  g.add(muret())
  // Un caillou plat au bord de l'eau, là où l'on s'accroupit pour lancer un bateau ; toucher l'eau, c'est lui et la rive.
  const bord = new Group()
  bord.position.set(3.45, 0, 0.75)
  const dalle = mailler([peinte(new DodecahedronGeometry(0.3, 0).scale(1, 0.24, 0.8).translate(-0.32, -0.04, 0), ton('pierre', 2.2)), peinte(new DodecahedronGeometry(0.2, 0).scale(1, 0.4, 1).translate(-0.2, -0.13, 0.52), ton('pierre', 1.6))])
  bord.add(dalle)
  g.add(bord)
  objets.ruisseau = { racine: bord }

  return {
    groupe: g, objets,
    planter(i, mot, taille = 1) {
      plantes[i]?.o.removeFromParent()
      plantes[i]?.panneau.removeFromParent()
      plantes[i] = null
      if (!mot) return null
      const ici = objets[`place:${i}`].racine, o = objetDuMot(mot, 'plante')
      o.position.y = 0.04
      o.rotation.y = -0.3 + 0.12 * (i % 3)
      o.scale.setScalar(taille)
      // L'étiquette de bois : le mot que l'enfant a écrit.
      const panneau = new Group(), l = 0.24 + 0.032 * mot.length, e = plaque(renderer, mot, 'Andika', l, 0.165, '#3B2A1A', '#F3E6C8')
      e.position.set(0, 0.25, 0.018)
      panneau.add(mailler([peinte(new BoxGeometry(l + 0.045, 0.205, 0.024).translate(0, 0.25, 0), ton('planche', 1.2)), peinte(new BoxGeometry(0.045, 0.26, 0.03).translate(0, 0.1, -0.012), ton('bois', 1.6))]), e)
      panneau.position.set(0.4, 0, 0.55)
      panneau.rotation.set(-0.16, -0.06, 0.03 * (i % 2 ? 1 : -1))
      ici.add(o, panneau)
      plantes[i] = { o, panneau }
      return o
    },
    image(t) {
      coulerTout(eaux, t)
      ventArbres(t)
      plantes.forEach((p, i) => { if (p) p.o.rotation.z = 0.022 * Math.sin(t * 1.3 + i * 1.7) })
    },
  }
}

/** La flèche du jardin, accrochée au poteau des directions de la place, sous le bras du moulin : c'est le même chemin. Origine : l'axe du poteau. */
export function pancarteJardin(renderer: WebGLRenderer): Group {
  const g = new Group(), vert = new Color('#4E7F46')
  const fleche = new Vector3(0, 0, 0)
  g.add(mailler([
    peinte(new BoxGeometry(0.62, 0.2, 0.035).translate(fleche.x, fleche.y, 0.03), vert), peinte(new CylinderGeometry(0.142, 0.142, 0.035, 3).rotateX(Math.PI / 2).rotateZ(-Math.PI / 2).scale(0.8, 1, 1).translate(0.36, fleche.y, 0.03), vert),
    ...[0, 1, 2, 3, 4].map((i) => peinte(new SphereGeometry(0.026, 6, 4).translate(-0.245 + 0.036 * Math.cos(i * 1.257), fleche.y + 0.036 * Math.sin(i * 1.257), 0.052), ton('fleur', 2))), peinte(new SphereGeometry(0.02, 6, 4).translate(-0.245, fleche.y, 0.066), ton('fleur', 1)),
  ]))
  const p = plaque(renderer, 'JARDIN', 'Andika', 0.46, 0.17, '#FFF6E5', null)
  p.position.set(0.05, fleche.y, 0.0485)
  g.add(p)
  for (const o of g.children) o.position.x += 0.36
  return g
}
