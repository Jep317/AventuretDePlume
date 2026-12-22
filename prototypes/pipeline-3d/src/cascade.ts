// Le passage de Gribouille (src/passages.ts) : le gros rocher derrière le moulin, qui bouche un sentier, et la petite
// cascade où il mène. Le décor seulement ; qui parle et quand est dans passage-rocher.ts.
//   - `monterRocher` : sur la rive du moulin (la page du pont), vu par tout le monde ; il roule quand Gribouille pousse ;
//   - `monterCascade` : une clairière à part, au creux des rochers.
import { BoxGeometry, BufferAttribute, BufferGeometry, CanvasTexture, Color, CylinderGeometry, DodecahedronGeometry, DoubleSide, ExtrudeGeometry, Group, Mesh, MeshBasicMaterial, MeshStandardMaterial, RingGeometry, Shape, ShapeGeometry, SphereGeometry, SRGBColorSpace, Vector3, type Material } from 'three'
import { foret } from './arbres'
import { nature } from './details'
import { coulerTout, Eau } from './eau'
import { hexton, nappe, pente, type Famille } from './matieres'
import type { ObjetLieu } from './navigation'
import { etiquettes, type Coin } from './passage-coin'
import { bruit, doux, rochers, semer, terrain, touffes, type Hauteur } from './relief'
import { ROCHER } from './riviere-relief'
import type { Objet } from './tableau'

const alea = (i: number, j: number) => { const v = Math.sin(i * 73.1 + j * 31.7) * 43758.5453; return v - Math.floor(v) }
const mat = (f: Famille, k: number) => new MeshStandardMaterial({ color: hexton(f, k), roughness: 0.92, flatShading: true })
const lisse = (c: string) => new MeshStandardMaterial({ color: c, roughness: 0.75, side: DoubleSide })
function pose(ou: Group, g: BufferGeometry, m: Material, x: number, y: number, z: number): Mesh {
  const o = new Mesh(g, m)
  o.position.set(x, y, z)
  o.castShadow = o.receiveShadow = true
  ou.add(o)
  return o
}
/** Un bloc de pierre à facettes, un peu cabossé (le même pour le même numéro). */
function bloc(r: number, n: number, detail = 1): BufferGeometry {
  const g = new DodecahedronGeometry(r, detail), P = g.attributes.position
  // Les coins partagés bougent ensemble (la bosse dépend de la place, pas du rang) : pas de trou entre les facettes.
  for (let i = 0; i < P.count; i++) {
    const x = P.getX(i) / r, y = P.getY(i) / r, z = P.getZ(i) / r
    const k = 0.9 + 0.16 * Math.sin(x * 3.1 + n) * Math.cos(y * 2.7 - n) + 0.08 * Math.sin(z * 5.3 + n * 2)
    P.setXYZ(i, P.getX(i) * k, P.getY(i) * k, P.getZ(i) * k)
  }
  g.computeVertexNormals()
  return g
}

// ─── Le rocher, derrière le moulin ───────────────────────────────────────────────────────────────────────────────
export interface Rocher {
  groupe: Group
  objet: ObjetLieu
  /** 0 : il bouche le sentier ; 1 : il a roulé à côté. */
  pousser(u: number): void
  /** Un point du lieu (monde) : [de côté (+ : à droite, vu de face), en avant]. */
  point(x: number, z: number): Vector3
  /** Où se tient celui qui pousse quand le rocher en est à u : tout contre lui, à sa gauche. */
  contre(u: number): Vector3
}
const RAYON = 0.62, ROULE = 1.25
export function monterRocher(ou: Group, h: Hauteur): Rocher {
  const groupe = new Group()
  groupe.name = 'gros-rocher'
  groupe.position.set(ROCHER.x, h(ROCHER.x, ROCHER.z), ROCHER.z)
  groupe.rotation.y = ROCHER.lacet
  ou.add(groupe)
  groupe.updateMatrixWorld(true)
  const point = (x: number, z: number) => { const p = groupe.localToWorld(new Vector3(x, 0, z)); p.y = h(p.x, p.z); return p }
  const bas = (x: number, z: number) => point(x, z).y - groupe.position.y
  // Une butte de rochers moussus, fendue au milieu ; un linteau de lierre par-dessus la fente.
  const pierre = [0.7, 1.0, 1.3].map((k) => mat('pierre', k)), mousse = mat('feuillage', 1.6), lierre = [1.2, 1.8, 2.3].map((k) => mat('feuillage', k))
  const B: [number, number, number, number, number][] = [
    [-0.95, 0.35, -0.55, 0.62, 1], [-0.85, 1.05, -0.75, 0.48, 2], [-1.55, 0.2, -0.75, 0.55, 3], [-1.45, 0.75, -1.05, 0.5, 4],
    [0.95, 0.35, -0.6, 0.6, 5], [0.88, 1.02, -0.8, 0.5, 6], [1.6, 0.22, -0.85, 0.58, 7], [1.45, 0.8, -1.1, 0.48, 8],
    [0, 1.62, -0.95, 0.5, 9], [-0.5, 1.5, -1.0, 0.45, 10], [0.52, 1.48, -1.0, 0.45, 11], [-2.05, 0.05, -0.6, 0.35, 12], [2.1, 0.05, -0.7, 0.33, 13],
  ]
  for (const [x, y, z, r, n] of B) {
    const o = pose(groupe, bloc(r, n), pierre[n % 3], x, y + bas(x, z), z)
    o.rotation.y = n * 1.3
    if (y > 0.7 || n % 2) { const m = pose(groupe, bloc(r * 0.78, n + 3), mousse, x, y + bas(x, z) + r * 0.42, z - 0.05); m.scale.y = 0.5 }
  }
  // Le lierre qui pend au-dessus de l'entrée.
  for (let i = 0; i < 15; i++) {
    const x = -0.62 + i * 0.089, l = 0.12 + alea(i, 2) * 0.22
    const f = pose(groupe, new DodecahedronGeometry(0.075, 0), lierre[i % 3], x, 1.42 - l * 0.5 - Math.abs(x) * 0.25, -0.5 + alea(i, 4) * 0.08)
    f.scale.set(0.8, 1.2 + l * 3, 0.6)
  }
  // Ce qu'on voit par la fente : le sentier qui s'en va vers la lumière, et un bout d'eau blanche.
  const porte = new Shape()
  porte.moveTo(-0.62, 0); porte.lineTo(0.62, 0); porte.lineTo(0.62, 0.95); porte.quadraticCurveTo(0.5, 1.5, 0, 1.52); porte.quadraticCurveTo(-0.5, 1.5, -0.62, 0.95)
  const G = new ShapeGeometry(porte, 12), P = G.attributes.position, UV = new Float32Array(P.count * 2)
  for (let i = 0; i < P.count; i++) { UV[i * 2] = P.getX(i) / 1.24 + 0.5; UV[i * 2 + 1] = P.getY(i) / 1.52 }
  G.setAttribute('uv', new BufferAttribute(UV, 2))
  const fente = new Mesh(G, new MeshBasicMaterial({ map: sousBois() }))
  fente.position.set(0, bas(0, -0.72) - 0.03, -0.72)
  groupe.add(fente)

  // Le gros rocher rond, devant.
  const boule = new Group()
  const corps = pose(boule, bloc(RAYON, 21, 2), mat('pierre', 2.9), 0, 0, 0)
  corps.scale.set(1.04, 1.06, 0.96)
  for (const [x, y, z, r] of [[-0.12, 0.47, 0.16, 0.2], [0.2, 0.44, -0.12, 0.17], [0.4, 0.1, 0.33, 0.12]]) pose(boule, bloc(r, 5), mousse, x, y, z).scale.y = 0.55
  groupe.add(boule)
  const pousser = (u: number) => {
    const x = u * ROULE, z = -0.08 + 0.3 * Math.sin(u * Math.PI * 0.5)          // il passe devant la butte
    boule.position.set(x, bas(x, z) + RAYON * 0.93, z)
    boule.rotation.z = -x / RAYON
  }
  pousser(0)
  return {
    groupe, point, pousser, objet: { racine: groupe, zones: { tout: { centre: [0, 0.55, 0.05], demi: [0.62, 0.6, 0.6] } } },
    contre: (u) => point(u * ROULE - RAYON - 0.36, -0.08 + 0.3 * Math.sin(u * Math.PI * 0.5)),
  }
}
function toile(l: number, h: number, dessin: (g: CanvasRenderingContext2D) => void): CanvasTexture {
  const c = document.createElement('canvas')
  c.width = l; c.height = h
  dessin(c.getContext('2d')!)
  const t = new CanvasTexture(c)
  t.colorSpace = SRGBColorSpace
  return t
}
const sousBois = () => toile(256, 314, (g) => {
  const d = g.createRadialGradient(128, 118, 12, 128, 140, 190)
  d.addColorStop(0, '#EAF6DC'); d.addColorStop(0.28, hexton('herbe', 3)); d.addColorStop(0.62, hexton('feuillage', 1)); d.addColorStop(1, '#16261A')
  g.fillStyle = d; g.fillRect(0, 0, 256, 314)
  g.fillStyle = '#F2FAFC'; g.fillRect(118, 82, 22, 58)
  g.fillStyle = hexton('eau', 3); for (const x of [122, 129, 135]) g.fillRect(x, 82, 2, 58)
  g.fillStyle = hexton('terre', 2.6); g.beginPath(); g.moveTo(40, 314); g.quadraticCurveTo(150, 220, 116, 150); g.lineTo(132, 150); g.quadraticCurveTo(196, 220, 212, 314); g.fill()
  for (let i = 0; i < 46; i++) { const s = i % 2 ? 1 : -1, y = 40 + alea(i, 1) * 274, x = 128 + s * (70 + (y - 40) * 0.12 + alea(i, 2) * 58); g.fillStyle = hexton('feuillage', alea(i, 3) * 2); g.beginPath(); g.ellipse(x, y, 20, 9, s * 0.7, 0, 7); g.fill() }
})



// ─── La clairière de la petite cascade ───────────────────────────────────────────────────────────────────────────
export const OBJETS_CASCADE = ['fleur', 'feuille', 'plume'] as const
export const BON_OBJET = 'fleur'
const BASSIN = { x: 1.15, z: -2.0, rx: 1.45, rz: 1.0 }, NIVEAU = -0.14, HAUT = 2.75
/** Le ruisseau sort du bassin et file devant, à droite. */
const RUISSEAU: [number, number][] = [[1.7, -1.5], [2.3, -0.8], [2.55, 0.1], [2.45, 1.1], [2.9, 2.2], [3.7, 3.4], [4.6, 4.6]]
function auRuisseau(x: number, z: number): number {
  let d = Infinity
  for (let i = 1; i < RUISSEAU.length; i++) {
    const [ax, az] = RUISSEAU[i - 1], [bx, bz] = RUISSEAU[i], dx = bx - ax, dz = bz - az
    const t = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)))
    d = Math.min(d, Math.hypot(x - ax - t * dx, z - az - t * dz))
  }
  return d
}
const auBassin = (x: number, z: number) => Math.hypot((x - BASSIN.x) / BASSIN.rx, (z - BASSIN.z) / BASSIN.rz)
/** La clairière : plate et basse au milieu, la falaise au fond, des talus boisés autour. */
export function solCascade(x: number, z: number): number {
  let y = (bruit(x + 9, z, 2.4) - 0.5) * 0.12
  y += 2.9 * doux(-2.75, -3.45, z) + 1.5 * doux(-4, -9, z)
  y += 1.9 * doux(2.7, 6, -x) + 1.6 * doux(3.4, 6.5, x) + (bruit(x, z, 5) - 0.5) * 1.1 * doux(3, 6, Math.hypot(x, z))
  y += 0.5 * doux(5, 9, z)
  y -= 0.42 * (1 - doux(0.82, 1.1, auBassin(x, z)))
  y -= 0.32 * (1 - doux(0.22, 0.5, auRuisseau(x, z))) * doux(-2.6, -2.2, z)
  return y
}
export function monterCascade(): Coin {
  const groupe = new Group()
  groupe.name = 'petite-cascade'
  const h = solCascade
  groupe.add(terrain(h, (x, y, z, p, b) => {
    if (auBassin(x, z) < 1.12 || auRuisseau(x, z) < 0.42) return y < NIVEAU ? nappe('pierre', b, 0.4, 1.2) : nappe('pierre', b, 1.6, 2.4)
    if (z < -2.6 && z > -3.7 && p > 0.8) return nappe('pierre', b, 1.0, 2.0)
    // Le petit chemin de terre, de l'entrée jusqu'au panneau.
    if (Math.abs(x - (0.2 - 0.75 * doux(3.6, -0.6, z))) < 0.32 + 0.05 * Math.sin(z * 4) && z > -0.7) return nappe('terre', b, 2.2, 2.8)
    return pente(bruit(x + 40, z - 13, 5) * 0.7 + b * 0.3, p, [0.85, 1.15, 1.2, 1.6])
  }, { x0: -13, x1: 13, z0: -13, z1: 9, pas: 0.3 }))

  // ─── L'eau : elle arrive sur la falaise, tombe, tourne dans le bassin et s'en va ───
  const F = (x: number, y: number, z: number) => new Vector3(x, y, z)
  const eaux = [
    new Eau([F(BASSIN.x + 0.3, HAUT + 0.1, -7), F(BASSIN.x, HAUT + 0.05, -4.4), F(BASSIN.x, HAUT, -3.3)], { genre: 'nappe', largeur: [0.7, 0.9, 1.0], vitesse: 0.8, motif: 0.8 }),
    new Eau([F(BASSIN.x, HAUT, -3.3), F(BASSIN.x, HAUT - 0.12, -2.98), F(BASSIN.x, 1.5, -2.78), F(BASSIN.x, NIVEAU, -2.72)], { genre: 'chute', largeur: [0.95, 0.9, 1.0, 1.15], vitesse: 1.9, motif: 0.7, travers: F(1, 0, 0) }),
    new Eau([F(BASSIN.x, NIVEAU, BASSIN.z - 1.05), F(BASSIN.x, NIVEAU, BASSIN.z), F(BASSIN.x, NIVEAU, BASSIN.z + 1.05)], { genre: 'nappe', largeur: [1.8, 3.1, 1.6], couleur: '#7CC0D6', clair: '#D8F0F7', vitesse: 0.25, motif: 1.0, travers: F(-1, 0, 0) }),
    new Eau(RUISSEAU.map(([x, z]) => F(x, NIVEAU + 0.012, z)), { genre: 'nappe', largeur: 0.75, couleur: '#6DB2CC', clair: '#D8F0F7', vitesse: 0.6, motif: 0.7 }),
    new Eau([F(BASSIN.x, NIVEAU + 0.02, -2.78), F(BASSIN.x, NIVEAU + 0.02, -2.3), F(BASSIN.x + 0.1, NIVEAU + 0.02, -1.8)], { genre: 'ecume', largeur: [1.4, 1.7, 1.2], vitesse: 0.4, motif: 0.5, travers: F(-1, 0, 0) }),
  ]
  for (const e of eaux) groupe.add(e.mesh)

  // ─── La falaise : de gros blocs de chaque côté de la chute ; des rochers au bord de l'eau ───
  const pierre = [1.2, 1.6, 2.0].map((k) => mat('pierre', k)), mousse = mat('feuillage', 1.8)
  let n = 0
  for (let x = -4.8; x < 5.2; x += 0.72) for (let e = 0; e < 4; e++) {
    n++
    // Des blocs de tailles bien différentes, jamais en rangs ; plus étroits au bord de la chute, qui reste dégagée.
    const r = 0.36 + alea(n, 1) ** 2 * 0.55, y = -0.05 + e * 0.78 + alea(n, 2) * 0.55, z = -3.0 - e * 0.12 - alea(n, 3) * 0.3
    const X = x + (alea(n, 4) - 0.5) * 0.55
    if (Math.abs(X - BASSIN.x) < 0.42 + r * 0.9) continue
    const o = pose(groupe, bloc(r, n), pierre[Math.floor(alea(n, 8) * 3)], X, y, z)
    o.rotation.y = n
    o.scale.set(1.15, 0.75 + alea(n, 5) * 0.6, 0.9)
    if (e === 3 || alea(n, 6) > 0.72) { const m = pose(groupe, bloc(r * 0.85, n + 1), mousse, X, y + r * 0.5 * o.scale.y, z + 0.03); m.scale.y = 0.42 }
  }
  groupe.add(rochers([[-0.55, -2.35, 0.26], [-0.2, -1.55, 0.17], [2.75, -2.3, 0.34], [2.95, -1.4, 0.2], [0.55, -0.9, 0.13], [1.75, -0.5, 0.15], [3.1, 0.3, 0.24], [1.95, 1.3, 0.14], [3.3, 1.7, 0.2], [-3.4, 0.2, 0.4], [-3.0, -1.9, 0.5]], h, hexton('pierre', 2.1)))

  // ─── La verdure ───
  const libre = (x: number, z: number) => auBassin(x, z) > 1.25 && auRuisseau(x, z) > 0.5 && !(z < -2.5 && z > -3.7)
  const jeu = (x: number, z: number) => x > -2.6 && x < 1.9 && z > -2.3 && z < 6
  const T = (l: [number, number][], f: (i: number) => number): [number, number, number][] => l.map(([x, z], i) => [x, z, f(i)])
  groupe.add(touffes(T(semer(420, -8, 8, -8, 6, (x, z) => libre(x, z) && !(Math.abs(x + 0.5) < 1.6 && z > -1.9 && z < 0.3), 3), (i) => 0.55 + (i % 5) * 0.12), h, [hexton('herbe', 1.6), hexton('herbe', 2.1), hexton('herbe', 1.3), hexton('herbe', 2.5)]))
  groupe.add(nature({
    arbustes: T(semer(34, -8, 8, -8, 5, (x, z) => libre(x, z) && !jeu(x, z), 5), (i) => 0.55 + (i % 4) * 0.15),
    arbrisseaux: T(semer(8, -8, 8, -8, 3, (x, z) => libre(x, z) && !jeu(x, z) && Math.abs(x) > 3.2, 6), (i) => 0.8 + (i % 3) * 0.2),
    amas: T(semer(7, -5, 6, -2.4, 4, (x, z) => libre(x, z) && !jeu(x, z), 8), (i) => 0.5 + (i % 3) * 0.15),
    fleurettes: T(semer(16, -4, 5, -2, 4, (x, z) => libre(x, z) && !(Math.abs(x + 0.5) < 1.9 && z < 0.6), 9), (i) => 0.8 + (i % 3) * 0.15),
  }, h))
  groupe.add(foret('noueux', [['feuillu', -4.4, -3.9, 0.9], ['sapin', -2.2, -5.2, 1.1], ['feuillu', 4.3, -4.6, 1.0], ['sapin', 2.9, -6.4, 1.2], ['bouleau', -5.4, -0.6, 0.9], ['feuillu', 6.2, -1.2, 0.9], ['sapin', -0.6, -7.2, 1.3], ['sapin', -7.2, -4.2, 1.3], ['bouleau', 5.6, 2.2, 0.85], ['sapin', 7.8, -5.0, 1.3], ['feuillu', -7.4, 1.6, 1.0]], h))

  // ─── Le panneau de bois, et devant lui une pierre plate avec les trois trésors ───
  const TABLE = new Vector3(-0.72, 0.36, -1.12), bois = [1.6, 2.1].map((k) => mat('bois', k)), planche = mat('planche', 2.3)
  const table = pose(groupe, bloc(0.5, 31, 2), mat('pierre', 2.5), TABLE.x, 0.17, TABLE.z)
  table.scale.set(1.55, 0.36, 0.72)
  pose(groupe, new CylinderGeometry(0.74, 0.78, 0.06, 9), mat('pierre', 2.7), TABLE.x, TABLE.y - 0.03, TABLE.z).scale.z = 0.46
  const panneau = new Group()
  panneau.position.set(TABLE.x, 1.12, -1.78)
  groupe.add(panneau)
  for (const x of [-0.5, 0.5]) pose(panneau, new CylinderGeometry(0.05, 0.06, 1.65, 7), bois[0], x, -0.42, -0.06)
  // (une seule planche : entre deux, le joint passait dans les mots)
  pose(panneau, new BoxGeometry(1.32, 0.6, 0.05), planche, 0, 0, 0)
  for (const y of [-0.32, 0.32]) pose(panneau, new BoxGeometry(1.4, 0.06, 0.08), bois[1], 0, y, 0)
  const ecrit = { id: 'panneau-cascade', racine: panneau, echelle: 1, fiche: { etiquettes: etiquettes([0, 0, 0.028], 1.16, 0.54) } } as unknown as Objet

  const choses = new Map<string, Group>(), objets: Record<string, ObjetLieu> = {}
  OBJETS_CASCADE.forEach((id, i) => {
    const g = new Group()
    g.position.set(TABLE.x + (i - 1) * 0.47, TABLE.y, TABLE.z + 0.05)
    // Chacun est piqué dans le même galet.
    const galet = pose(g, bloc(0.075, 4), pierre[1], 0, 0.02, 0)
    galet.scale.y = 0.6
    const o = new Group()
    o.position.y = 0.04
    if (id === 'fleur') fleur(o)
    else if (id === 'feuille') feuille(o)
    else plumeSeule(o)
    g.add(o)
    groupe.add(g)
    choses.set(id, o)
    objets[id] = { racine: g, zones: { tout: { centre: [0, 0.2, 0.02], demi: [0.2, 0.22, 0.14] } } }
  })

  // ─── Trois papillons ; l'arc-en-ciel, quand la fleur est trouvée ───
  const aile = new Shape()
  aile.moveTo(0, 0); aile.quadraticCurveTo(0.05, 0.09, 0.09, 0.06); aile.quadraticCurveTo(0.1, 0.01, 0.05, -0.005); aile.quadraticCurveTo(0.075, -0.06, 0.035, -0.06); aile.quadraticCurveTo(0.005, -0.04, 0, 0)
  const papillons = [1, 2, 3].map((k, i) => {
    const p = new Group(), m = lisse(hexton('fleur', k))
    const ailes = [1, -1].map((s) => { const a = new Mesh(new ShapeGeometry(aile), m); a.scale.x = s; p.add(a); return a })
    pose(p, new CylinderGeometry(0.006, 0.004, 0.09, 5), mat('bois', 0), 0, 0, 0)
    groupe.add(p)
    return { p, ailes, i }
  })
  const arc = new Group(), bandes = ['#E4574A', '#F2963C', '#F7D54A', '#69B85A', '#4C9AD0', '#4B63B0'].map((c, i) => {
    const m = new MeshBasicMaterial({ color: new Color(c), transparent: true, opacity: 0, depthWrite: false, side: DoubleSide })
    arc.add(new Mesh(new RingGeometry(1.62 - i * 0.075, 1.70 - i * 0.075, 48, 1, 0.12, Math.PI - 0.24), m))
    return m
  })
  arc.position.set(BASSIN.x + 0.45, 0.25, -2.3)
  arc.visible = false
  groupe.add(arc)
  // Des gouttes qui sautent au pied de la chute.
  const gouttes = Array.from({ length: 16 }, (_, i) => { const o = new Mesh(new SphereGeometry(0.018, 6, 5), new MeshBasicMaterial({ color: '#EAF6FB' })); groupe.add(o); return { o, i } })

  let fete = false, force = 0
  let don: { o: Group; t: number; de: Vector3; a: Vector3 } | null = null
  const auSol = (x: number, z: number) => new Vector3(x, h(x, z), z)
  return {
    groupe, objets, ecrit, dehors: true,
    style: { matiere: 'bois', ecriture: 'imprimerie' },
    vues: { large: [-1.3, 1.95, 4.6, 0.35, 0.95, -1.8], choix: [-0.35, 1.25, 1.55, -0.62, 0.72, -1.3] },
    places: { entree: auSol(0.2, 2.6), milieu: auSol(-0.1, 0.95), devant: auSol(-1.75, -0.55), regard: TABLE },
    donner(id, a) { const o = choses.get(id)!; don = { o, t: 0, de: o.position.clone(), a: o.parent!.worldToLocal(a.clone()) } },
    feter() { fete = true },
    image(t, dt) {
      coulerTout(eaux, t)
      force += ((fete ? 1 : 0) - force) * Math.min(1, dt * 1.1)
      arc.visible = force > 0.01
      for (const m of bandes) m.opacity = 0.62 * force
      for (const { o, i } of gouttes) {
        const k = (t * (0.9 + alea(i, 1) * 0.5) + alea(i, 2)) % 1, a = alea(i, 3) * Math.PI
        o.position.set(BASSIN.x + Math.cos(a) * (0.35 + k * 0.4), NIVEAU + 0.02 + Math.sin(k * Math.PI) * (0.16 + alea(i, 4) * 0.22), -2.68 + Math.sin(a) * k * 0.45)
      }
      for (const { p, ailes, i } of papillons) {
        const a = t * (0.35 + i * 0.09) + i * 2.1, c = [[-2.1, 0.5], [0.9, 0.2], [2.3, -0.9]][i]
        const x = c[0] + Math.cos(a) * 0.7, z = c[1] + Math.sin(a * 1.3) * 0.5
        p.position.set(x, Math.max(h(x, z), 0) + 0.75 + 0.2 * Math.sin(a * 2.7), z)
        p.rotation.set(-0.9, -a, 0)
        for (const [j, l] of ailes.entries()) l.rotation.y = (j ? -1 : 1) * (0.5 + 0.7 * Math.sin(t * 17 + i))
      }
      if (don) {
        don.t += dt
        const k = Math.min(1, don.t / 1.3), s = k * k * (3 - 2 * k)
        don.o.position.copy(don.de).lerp(don.a, s)
        don.o.position.y += Math.sin(s * Math.PI) * 0.25
        don.o.rotation.y += dt * 4
        don.o.scale.setScalar(k > 0.85 ? Math.max(0.01, (1 - k) / 0.15) : 1)
        if (k >= 1) { don.o.visible = false; don = null }
      }
    },
  }
}
// Les trois trésors, de la même taille : une fleur sans feuilles, une feuille, une plume d'oiseau.
const tige = (o: Group, l: number, c: string) => pose(o, new CylinderGeometry(0.008, 0.01, l, 6), lisse(c), 0, l / 2, 0)
function fleur(o: Group): void {
  tige(o, 0.24, hexton('herbe', 1))
  const p = new Shape()
  p.moveTo(0, 0); p.quadraticCurveTo(0.055, 0.05, 0.036, 0.105); p.quadraticCurveTo(0, 0.13, -0.036, 0.105); p.quadraticCurveTo(-0.055, 0.05, 0, 0)
  const tete = new Group()
  tete.position.set(0, 0.26, 0.01)
  for (let i = 0; i < 6; i++) { const m = pose(tete, new ExtrudeGeometry(p, { depth: 0.006, bevelEnabled: true, bevelSize: 0.004, bevelThickness: 0.004, bevelSegments: 1 }), lisse(hexton('fleur', 0)), 0, 0, 0); m.rotation.z = (i / 6) * Math.PI * 2; m.rotation.x = 0 }
  pose(tete, new SphereGeometry(0.036, 14, 10), lisse(hexton('fleur', 1)), 0, 0, 0.012).scale.z = 0.6
  o.add(tete)
}
function feuille(o: Group): void {
  tige(o, 0.12, hexton('herbe', 0))
  const p = new Shape()
  p.moveTo(0, 0); p.quadraticCurveTo(0.14, 0.07, 0.085, 0.19); p.quadraticCurveTo(0.05, 0.25, 0, 0.3); p.quadraticCurveTo(-0.05, 0.25, -0.085, 0.19); p.quadraticCurveTo(-0.14, 0.07, 0, 0)
  pose(o, new ExtrudeGeometry(p, { depth: 0.006, bevelEnabled: false }), lisse(hexton('herbe', 1.6)), 0, 0.08, 0)
  const nervure = lisse(hexton('herbe', 3))
  pose(o, new BoxGeometry(0.007, 0.26, 0.004), nervure, 0, 0.22, 0.008)
  for (let i = 0; i < 3; i++) for (const s of [-1, 1]) { const m = pose(o, new BoxGeometry(0.005, 0.075, 0.004), nervure, s * 0.03, 0.17 + i * 0.055, 0.008); m.rotation.z = -s * 0.95 }
}
function plumeSeule(o: Group): void {
  tige(o, 0.1, hexton('neige', 1))
  const p = new Shape()
  p.moveTo(0, 0); p.quadraticCurveTo(0.075, 0.03, 0.065, 0.17); p.quadraticCurveTo(0.05, 0.29, 0.0, 0.33); p.quadraticCurveTo(-0.05, 0.25, -0.055, 0.15); p.lineTo(-0.025, 0.135); p.lineTo(-0.058, 0.11); p.quadraticCurveTo(-0.055, 0.03, 0, 0)
  const m = pose(o, new ExtrudeGeometry(p, { depth: 0.006, bevelEnabled: false }), lisse(hexton('eau', 2.4)), 0, 0.06, 0)
  const c = pose(o, new BoxGeometry(0.007, 0.32, 0.004), lisse(hexton('neige', 3)), 0, 0.2, 0.008)
  m.rotation.z = c.rotation.z = -0.12
}
