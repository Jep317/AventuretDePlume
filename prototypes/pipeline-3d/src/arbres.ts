// Les arbres de l'île, fabriqués par la page (22/12, Jérémie : « propose une amélioration graphique pour les arbres ou
// plusieurs choix »). Jérémie a choisi les NOUEUX, partout (22/12) : tous les lieux s'en servent (remplacerArbre, varier,
// jeunesArbres, et les forêts lointaines `bosquet` de relief.ts). La page arbres.html garde la comparaison des quatre.
//
// Quatre styles, chacun pour les quatre essences (feuillu, sapin, saule, bouleau) :
//   - 'grappes'  : le feuillage en grappes au bout de branches visibles, une ombre douce dedans et dessous ;
//   - 'noueux'   : troncs tordus à racines, branches qui fourchent, feuillage en plateaux qui laissent voir le bois ;
//                  sapins en étoiles d'aiguilles qui retombent ;
//   - 'pinceau'  : peu de grosses masses douces, fort dégradé ombre → lumière, chaque arbre sa teinte (palette mêlée) ;
//   - 'facettes' : formes taillées à grandes facettes, sapins à étages irréguliers aux bords dentelés.
// Tous : les couleurs viennent de la palette (src/matieres.ts) ; une fausse ombre peinte aux sommets (dessous et cœur
// plus sombres, dessus et bord plus clairs) donne le volume sans texture ; le vent est fait par le dessin (ventArbres) :
// l'arbre se balance d'autant plus qu'on monte, les feuilles frissonnent ; zéro image, zéro modèle à charger.
// Chaque essence = quelques variantes, chacune UNE forme répétée (InstancedMesh) : une forêt coûte quelques appels.
import { Box3, BufferAttribute, BufferGeometry, Color, ConeGeometry, CylinderGeometry, Group, IcosahedronGeometry, InstancedMesh, Matrix4, Mesh, MeshStandardMaterial, Quaternion, Vector3, type Object3D } from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { ton, type Famille } from './matieres'
import type { Hauteur } from './relief'

export type StyleArbre = 'grappes' | 'noueux' | 'pinceau' | 'facettes'
export type Essence = 'feuillu' | 'sapin' | 'saule' | 'bouleau'
export const STYLES: StyleArbre[] = ['grappes', 'noueux', 'pinceau', 'facettes']
export const ESSENCES: Essence[] = ['feuillu', 'sapin', 'saule', 'bouleau']

// ─── Hasard déterministe ─────────────────────────────────────────────────────────────────────────
function tirage(graine: number): () => number {
  let a = (graine * 2654435761) >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = Math.imul(a ^ (a >>> 15), a | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
function hasard(x: number, z: number, k: number): number {
  let n = (Math.round(x * 97) * 374761393 + Math.round(z * 89) * 668265263 + k * 2147483647) | 0
  n = Math.imul(n ^ (n >>> 13), 1274126177)
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296
}

// ─── Pièces : une géométrie, une peinture par sommet, une souplesse au vent ──────────────────────
/** Couleur d'un sommet (position dans l'arbre). */
type Peinture = (p: Vector3) => Color
/** [balancement, frisson] d'un sommet : 0 au pied ; le frisson est pour les feuilles. */
type Souplesse = (p: Vector3) => [number, number]

function finir(g: BufferGeometry, peindre: Peinture, souple: Souplesse): BufferGeometry {
  const p = g.index ? g.toNonIndexed() : g
  if (p.attributes.uv) p.deleteAttribute('uv')
  if (p.attributes.normal) p.deleteAttribute('normal')
  const n = p.attributes.position.count, col = new Float32Array(n * 3), vent = new Float32Array(n * 2), v = new Vector3()
  for (let i = 0; i < n; i++) {
    v.fromBufferAttribute(p.attributes.position, i)
    const c = peindre(v), s = souple(v)
    col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b
    vent[i * 2] = s[0]; vent[i * 2 + 1] = s[1]
  }
  p.setAttribute('color', new BufferAttribute(col, 3))
  p.setAttribute('vent', new BufferAttribute(vent, 2))
  return p
}
const Y = new Vector3(0, 1, 0)
/** Une tige (tronc, branche, racine, rameau) de a à b, rayons r0 → r1. */
function tige(a: Vector3, b: Vector3, r0: number, r1: number, cotes = 6, etages = 1): BufferGeometry {
  const d = b.clone().sub(a), L = d.length()
  const g = new CylinderGeometry(r1, r0, L, cotes, etages, false)
  g.translate(0, L / 2, 0)
  g.applyMatrix4(new Matrix4().compose(a, new Quaternion().setFromUnitVectors(Y, d.normalize()), new Vector3(1, 1, 1)))
  return g
}
/** Une boule bosselée (facettes), écrasée selon s ; `bosse` : de combien les sommets s'écartent (0 lisse). */
function boule(c: Vector3, s: Vector3, finesse: number, bosse: number, graine: number): BufferGeometry {
  const g = new IcosahedronGeometry(1, finesse)
  const P = g.attributes.position as BufferAttribute, v = new Vector3()
  for (let i = 0; i < P.count; i++) {
    v.fromBufferAttribute(P, i)
    // la bosse dépend de la position (pas de l'indice) : les faces voisines restent jointes
    const k = 1 + bosse * (hasard(v.x * 7 + graine, v.z * 7 + v.y * 3, 3) - 0.5) * 2
    P.setXYZ(i, v.x * s.x * k + c.x, v.y * s.y * k + c.y, v.z * s.z * k + c.z)
  }
  return g
}
/** Un cône (étage de sapin) de base r à hauteur y0, pointe à y0 + h ; `dents` : bord irrégulier ; `tombe` : bord qui retombe. */
function etage(x: number, y0: number, z: number, r: number, h: number, cotes: number, dents: number, tombe: number, graine: number): BufferGeometry {
  const g = new ConeGeometry(r, h, cotes, 1, false)
  g.translate(0, h / 2, 0)
  const P = g.attributes.position as BufferAttribute, v = new Vector3()
  for (let i = 0; i < P.count; i++) {
    v.fromBufferAttribute(P, i)
    if (v.y < h * 0.01) {
      const a = Math.atan2(v.z, v.x), k = 1 + dents * (hasard(Math.round(a * 100), graine, 5) - 0.5) * 2
      v.x *= k; v.z *= k; v.y -= tombe * r * (0.6 + hasard(Math.round(a * 100), graine, 6) * 0.8)
    }
    P.setXYZ(i, v.x + x, v.y + y0, v.z + z)
  }
  return g
}

// ─── Couleurs ────────────────────────────────────────────────────────────────────────────────────
/** Un ton de feuillage, éventuellement mêlé d'une autre famille (teintes variées : plus jaune, plus bleu). */
function teinteF(fam: Famille, k: number, autre?: Famille, m = 0): Color {
  const c = ton(fam, k)
  return autre && m > 0 ? c.lerp(ton(autre, k), m) : c
}
/** La fausse ombre d'une couronne : centre c, rayon R ; dessous et cœur sombres, dessus et bord clairs. */
function ombrer(c: Vector3, R: number, base: number, force: number, fam: Famille, autre?: Famille, m = 0, bruit = 0.15): (p: Vector3, d?: number) => Color {
  return (p, d = 0) => {
    const ny = Math.max(-1, Math.min(1, (p.y - c.y) / R))
    const hors = Math.min(1.3, Math.hypot(p.x - c.x, p.z - c.z) / R)
    const k = base + d + force * (0.9 * ny + 0.5 * (hors - 0.55)) + bruit * (hasard(p.x * 13, p.z * 13 + p.y * 7, 9) - 0.5)
    return teinteF(fam, k, autre, m)
  }
}
const bois = (k: number): Peinture => (p) => ton('bois', k + 0.25 * Math.min(1, Math.max(0, p.y / 3)))
/** L'écorce du bouleau : blanche, des bandes sombres tirées de la hauteur. */
const ecorceBouleau = (graine: number): Peinture => (p) => {
  // des marques sombres en travers, sur une partie du tour seulement (les lenticelles), plus nombreuses au pied
  const bande = Math.floor(p.y * 4), u = hasard(bande, graine, 4), cote = Math.cos(Math.atan2(p.z, p.x) - u * 6.283)
  const sombre = (u > 0.45 || p.y < 0.5) && cote > 0.2
  return sombre ? ton('bouleau', 0.35 + 0.4 * hasard(bande, graine, 5)) : ton('bouleau', 2 + 0.6 * hasard(bande, graine, 6))
}

// ─── Réglages de chaque style ────────────────────────────────────────────────────────────────────
interface Reglage {
  /** couronne : 'grappes' (grappes de petites boules), 'plateaux' (boules plates), 'masses' (grosses boules lisses), 'taille' (facettes) */
  couronne: 'grappes' | 'plateaux' | 'masses' | 'taille'
  finesse: number; bosse: number
  /** force de la fausse ombre (en tons de la rampe) */
  ombre: number
  racines: number; tordu: number; fourche: boolean
  /** teintes variées d'un arbre à l'autre (0 : toutes pareilles) */
  varie: number
  sapin: 'cones' | 'etoiles' | 'doux' | 'dents'
}
const REGLAGES: Record<StyleArbre, Reglage> = {
  grappes: { couronne: 'grappes', finesse: 0, bosse: 0.18, ombre: 1.1, racines: 0, tordu: 0.15, fourche: false, varie: 0.25, sapin: 'cones' },
  noueux: { couronne: 'plateaux', finesse: 0, bosse: 0.25, ombre: 1.0, racines: 5, tordu: 0.55, fourche: true, varie: 0.2, sapin: 'etoiles' },
  pinceau: { couronne: 'masses', finesse: 1, bosse: 0.12, ombre: 1.7, racines: 2, tordu: 0.2, fourche: false, varie: 1, sapin: 'doux' },
  facettes: { couronne: 'taille', finesse: 0, bosse: 0.22, ombre: 1.3, racines: 3, tordu: 0.3, fourche: false, varie: 0.4, sapin: 'dents' },
}
/** Les teintes que peut prendre un arbre du style (famille de base, famille mêlée, part mêlée, ton de base). */
function teintes(R: Reglage, r: () => number, essence: Essence): [Famille, Famille | undefined, number, number] {
  if (essence === 'bouleau') return ['feuillage', 'herbe', 0.5 + R.varie * 0.3 * r(), 1.9 + R.varie * 0.4 * r()]
  if (essence === 'saule') return ['feuillage', 'herbe', 0.55 + R.varie * 0.25 * r(), 2.0]
  const u = r() * R.varie
  // de rares arbres plus bleus (sapin) ou plus jaunes (herbe), la plupart au feuillage ordinaire
  return u > 0.66 ? ['feuillage', 'herbe', 0.55, 1.45] : u > 0.4 ? ['feuillage', 'sapin', 0.4, 1.45] : ['feuillage', 'herbe', u * 0.4, 1.3 + u * 0.5]
}

// ─── Les essences ────────────────────────────────────────────────────────────────────────────────
/** Le tronc (un peu tordu), ses racines, et ses branches maîtresses vers des bouts ; rend les bouts. */
function charpente(R: Reglage, r: () => number, parts: BufferGeometry[], H: number, ray: number, nb: number, etale: number, peindre: Peinture, monte = 0.6): Vector3[] {
  const souple: Souplesse = (p) => [Math.pow(Math.max(0, p.y) / (H * 1.6), 2), 0]
  // le tronc en trois tronçons qui dévient un peu
  let a = new Vector3(0, -0.15, 0)
  const pas = [0.45, 0.35, 0.2]
  const dx = (r() - 0.5) * R.tordu, dz = (r() - 0.5) * R.tordu
  for (let i = 0; i < 3; i++) {
    const b = a.clone().add(new Vector3(dx * (i === 1 ? -0.6 : 1) * H * 0.18, H * pas[i], dz * (i === 2 ? -0.8 : 1) * H * 0.18))
    parts.push(finir(tige(a, b, ray * (1 - i * 0.22), ray * (1 - (i + 1) * 0.22), 7, Math.max(1, Math.round(H * pas[i] * 4))), peindre, souple))
    a = b
  }
  const haut = a
  for (let i = 0; i < R.racines; i++) {
    const ang = (i / R.racines) * 6.283 + r() * 0.6, l = ray * (2.6 + r() * 1.6)
    parts.push(finir(tige(new Vector3(0, ray * 1.8, 0), new Vector3(Math.cos(ang) * l, -0.08, Math.sin(ang) * l), ray * 0.55, ray * 0.15, 5), peindre, () => [0, 0]))
  }
  const bouts: Vector3[] = [haut.clone().add(new Vector3(0, H * 0.18, 0))]
  for (let i = 0; i < nb; i++) {
    const ang = (i / nb) * 6.283 + r() * 0.8, depart = H * (0.55 + r() * 0.35)
    const o = new Vector3(haut.x * depart / H, depart, haut.z * depart / H)
    const fin = o.clone().add(new Vector3(Math.cos(ang) * etale * (0.7 + r() * 0.5), etale * (monte + r() * 0.4), Math.sin(ang) * etale * (0.7 + r() * 0.5)))
    parts.push(finir(tige(o, fin, ray * 0.5, ray * 0.22, 5), peindre, souple))
    if (R.fourche) {
      // deux rameaux qui repartent du bout
      for (const s of [-1, 1]) {
        const f2 = fin.clone().add(new Vector3(Math.cos(ang + s * 0.8) * etale * 0.45, etale * 0.3, Math.sin(ang + s * 0.8) * etale * 0.45))
        parts.push(finir(tige(fin, f2, ray * 0.22, ray * 0.1, 4), peindre, souple))
        bouts.push(f2)
      }
    } else bouts.push(fin)
  }
  return bouts
}

/** La couronne : des touffes autour des bouts, peintes d'une ombre commune à toute la couronne. */
function couronne(R: Reglage, r: () => number, parts: BufferGeometry[], bouts: Vector3[], taille: number, H: number, fam: [Famille, Famille | undefined, number, number], graine: number): void {
  const c = bouts.reduce((s, b) => s.add(b), new Vector3()).multiplyScalar(1 / bouts.length)
  const Rc = Math.max(...bouts.map((b) => b.distanceTo(c))) + taille
  const [f, autre, m, base] = fam
  const ombre = ombrer(c, Rc, base, R.ombre, f, autre, m)
  let decal = 0
  const peindre: Peinture = (p) => ombre(p, decal)
  const souple: Souplesse = (p) => [Math.pow(Math.max(0, p.y) / (H * 1.6), 2), 0.5 + 0.5 * Math.min(1, Math.hypot(p.x - c.x, p.z - c.z) / Rc)]
  bouts.forEach((b, i) => {
    const g = graine * 31 + i * 7
    decal = (r() - 0.5) * 0.35
    if (R.couronne === 'grappes') {
      const n = 4 + Math.floor(r() * 2)
      for (let k = 0; k < n; k++) {
        const t = taille * (0.45 + r() * 0.35)
        decal = (r() - 0.5) * 0.3
        const o = b.clone().add(new Vector3((r() - 0.5) * taille * 1.1, (r() - 0.3) * taille * 0.8, (r() - 0.5) * taille * 1.1))
        parts.push(finir(boule(o, new Vector3(t, t * 0.85, t), R.finesse, R.bosse, g + k), peindre, souple))
      }
    } else if (R.couronne === 'plateaux') {
      for (let k = 0; k < 3; k++) {
        const t = taille * (0.85 - k * 0.2 + r() * 0.25)
        decal = k * 0.25 + (r() - 0.5) * 0.2
        const o = b.clone().add(new Vector3((r() - 0.5) * taille * 0.5, k * taille * 0.38, (r() - 0.5) * taille * 0.5))
        parts.push(finir(boule(o, new Vector3(t, t * 0.55, t * 0.9), R.finesse, R.bosse, g + k), peindre, souple))
      }
    } else if (R.couronne === 'masses') {
      const t = taille * (i === 0 ? 1.35 : 1.05 + r() * 0.25)
      parts.push(finir(boule(b.clone().add(new Vector3(0, taille * 0.15, 0)), new Vector3(t, t * 0.9, t), R.finesse, R.bosse, g), peindre, souple))
    } else {
      const t = taille * (i === 0 ? 1.15 : 0.8 + r() * 0.3)
      parts.push(finir(boule(b.clone().add(new Vector3(0, taille * 0.1, 0)), new Vector3(t, t * (0.75 + r() * 0.25), t * (0.85 + r() * 0.3)), 0, R.bosse, g), peindre, souple))
      const t2 = t * 0.6
      decal += 0.3
      parts.push(finir(boule(b.clone().add(new Vector3((r() - 0.5) * t, t * 0.55, (r() - 0.5) * t)), new Vector3(t2, t2 * 0.8, t2), 0, R.bosse, g + 3), peindre, souple))
    }
  })
}

function feuillu(R: Reglage, graine: number): BufferGeometry {
  const r = tirage(graine), parts: BufferGeometry[] = []
  const H = 2.0 + r() * 0.6
  const nb = R.couronne === 'masses' ? 3 : R.couronne === 'taille' ? 3 : R.fourche ? 4 : 5
  const bouts = charpente(R, r, parts, H, 0.16, nb, R.couronne === 'plateaux' ? 1.0 : 0.85, bois(1.3), R.couronne === 'plateaux' ? 0.55 : 0.6)
  couronne(R, r, parts, bouts, R.couronne === 'grappes' ? 0.75 : R.couronne === 'plateaux' ? 0.7 : 0.85, H, teintes(R, r, 'feuillu'), graine)
  return mergeGeometries(parts)
}

function bouleau(R: Reglage, graine: number): BufferGeometry {
  const r = tirage(graine), parts: BufferGeometry[] = []
  const H = 3.4 + r() * 0.8
  const R2 = { ...R, racines: Math.min(R.racines, 2), fourche: false, tordu: R.tordu * 0.5 }
  const bouts = charpente(R2, r, parts, H, 0.1, 4, 0.55, ecorceBouleau(graine), 0.9)
  // un bouleau : couronne haute et légère, plus claire
  const plus = bouts.map((b) => b.clone().add(new Vector3(0, -0.6 - r() * 0.4, 0)))
  couronne({ ...R, couronne: R.couronne === 'plateaux' ? 'grappes' : R.couronne }, r, parts, [...bouts, ...plus.slice(0, 2)], R.couronne === 'masses' ? 0.6 : 0.5, H, teintes(R, r, 'bouleau'), graine)
  return mergeGeometries(parts)
}

function saule(R: Reglage, graine: number): BufferGeometry {
  const r = tirage(graine), parts: BufferGeometry[] = []
  const H = 2.1 + r() * 0.4
  const bouts = charpente({ ...R, tordu: R.tordu + 0.35, racines: Math.max(R.racines, 2) }, r, parts, H, 0.22, 5, 1.1, bois(1.1), 0.5)
  const fam = teintes(R, r, 'saule')
  const c = bouts.reduce((s, b) => s.add(b), new Vector3()).multiplyScalar(1 / bouts.length)
  couronne({ ...R, couronne: R.couronne === 'plateaux' ? 'masses' : R.couronne }, r, parts, bouts, 0.7, H, fam, graine)
  // les rideaux qui pendent, tout autour, presque jusqu'au sol
  const peindre = ombrer(c, 2, fam[3] + 0.3, R.ombre * 0.6, fam[0], fam[1], fam[2])
  const n = R.couronne === 'masses' ? 12 : 22
  for (let i = 0; i < n; i++) {
    const a = (i / n) * 6.283 + r() * 0.2, rr = 1.1 + r() * 0.5
    const p = new Vector3(c.x + Math.cos(a) * rr, c.y + 0.1, c.z + Math.sin(a) * rr)
    const L = 1.5 + r() * 0.9
    const souple: Souplesse = (q) => [0.2 + (p.y - q.y) / L * 0.8, 1]
    if (R.couronne === 'masses') parts.push(finir(boule(p.clone().add(new Vector3(0, -L / 2, 0)), new Vector3(0.22, L / 2, 0.16), 1, 0.1, i), peindre, souple))
    else parts.push(finir(tige(p, p.clone().add(new Vector3(Math.cos(a) * 0.15, -L, Math.sin(a) * 0.15)), R.couronne === 'taille' ? 0.13 : 0.09, 0.03, R.couronne === 'taille' ? 3 : 4), peindre, souple))
  }
  return mergeGeometries(parts)
}

function sapin(R: Reglage, graine: number): BufferGeometry {
  const r = tirage(graine), parts: BufferGeometry[] = []
  const H = 3.2 + r() * 0.9, tronc = bois(1.1)
  parts.push(finir(tige(new Vector3(0, -0.15, 0), new Vector3(0, H * 0.9, 0), 0.13, 0.04, 6), tronc, (p) => [Math.pow(Math.max(0, p.y) / (H * 1.5), 2), 0]))
  for (let i = 0; i < Math.min(R.racines, 3); i++) {
    const a = i * 2.1 + r()
    parts.push(finir(tige(new Vector3(0, 0.25, 0), new Vector3(Math.cos(a) * 0.45, -0.06, Math.sin(a) * 0.45), 0.08, 0.03, 4), tronc, () => [0, 0]))
  }
  const c = new Vector3(0, H * 0.5, 0)
  const [base, m, autre]: [number, number, Famille] = R.varie > 0.5 ? [1.1 + r() * 0.6, r() * 0.35, 'feuillage'] : [1.2 + r() * 0.2, 0, 'feuillage']
  const peindre = ombrer(c, H * 0.55, base, R.ombre * 0.9, 'sapin', autre, m, 0.12)
  const souple: Souplesse = (p) => [Math.pow(Math.max(0, p.y) / (H * 1.5), 2), 0.25 * Math.min(1, Math.hypot(p.x, p.z))]
  const n = R.sapin === 'dents' ? 5 + Math.floor(r() * 3) : R.sapin === 'doux' ? 6 : R.sapin === 'etoiles' ? 6 : 5
  for (let i = 0; i < n; i++) {
    const u = i / n, y0 = 0.4 + u * H * 0.78, rr = (1.05 - u * 0.78) * (0.9 + r() * 0.25), h = H * (0.42 - u * 0.12)
    const dx = (r() - 0.5) * 0.12, dz = (r() - 0.5) * 0.12
    if (R.sapin === 'cones') parts.push(finir(etage(dx, y0, dz, rr, h, 9, 0.08, 0.05, graine + i), peindre, souple))
    else if (R.sapin === 'dents') {
      const e = etage(0, 0, 0, rr * (0.85 + r() * 0.35), h * (0.85 + r() * 0.3), 6, 0.45, 0.3, graine + i)
      e.rotateZ((r() - 0.5) * 0.08); e.rotateX((r() - 0.5) * 0.08)
      e.translate(dx, y0 + (r() - 0.5) * 0.2, dz * 2)
      parts.push(finir(e, peindre, souple))
    }
    else if (R.sapin === 'doux') {
      parts.push(finir(boule(new Vector3(dx, y0 + h * 0.15, dz), new Vector3(rr * 1.05, h * 0.3, rr * 1.05), 1, 0.15, graine + i), peindre, souple))
      if (i === n - 1) parts.push(finir(etage(dx, y0 + h * 0.4, dz, rr * 0.55, h * 1.1, 8, 0, 0, graine), peindre, souple))
    } else {
      // étoiles : des branches d'aiguilles qui partent du tronc et retombent, un petit cône au milieu
      const k = 9 - Math.floor(u * 4)
      for (let j = 0; j < k; j++) {
        const a = (j / k) * 6.283 + i * 0.5 + r() * 0.3, l = rr * (0.85 + r() * 0.3)
        const o = new Vector3(0, y0 + h * 0.35, 0), b = new Vector3(Math.cos(a) * l, y0 + h * 0.05 - l * 0.25, Math.sin(a) * l)
        const g = new ConeGeometry(0.22 + rr * 0.2, l * 1.15, 4)
        g.rotateZ(-Math.PI / 2); g.scale(1, 0.45, 1)
        g.translate(l * 0.55, 0, 0)
        const d = b.clone().sub(o)
        g.applyMatrix4(new Matrix4().compose(o, new Quaternion().setFromUnitVectors(new Vector3(1, 0, 0), d.normalize()), new Vector3(1, 1, 1)))
        parts.push(finir(g, peindre, souple))
      }
      parts.push(finir(etage(0, y0 + h * 0.05, 0, rr * 0.55, h * 0.9, 7, 0.2, 0.1, graine), peindre, souple))
    }
  }
  return mergeGeometries(parts)
}

const FABRIQUE: Record<Essence, (R: Reglage, graine: number) => BufferGeometry> = { feuillu, sapin, saule, bouleau }

// ─── Le vent ─────────────────────────────────────────────────────────────────────────────────────
const VENT = { temps: { value: 0 }, force: { value: 1 } }
/** Le vent à l'instant t (force 0 : immobile ; 1 : brise ; 3 : tempête). */
export function ventArbres(t: number, force = 1): void { VENT.temps.value = t; VENT.force.value = force }

function matiere(): MeshStandardMaterial {
  const m = new MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.92 })
  m.onBeforeCompile = (s) => {
    s.uniforms.uTemps = VENT.temps
    s.uniforms.uVent = VENT.force
    s.vertexShader = 'attribute vec2 vent;\nuniform float uTemps;\nuniform float uVent;\n' + s.vertexShader.replace('#include <project_vertex>', `
      vec4 mvPosition = vec4( transformed, 1.0 );
      vec2 ph = vec2(0.0);
      float ech = 1.0;
      #ifdef USE_INSTANCING
        #ifndef ARBRE_SEUL
        mvPosition = instanceMatrix * mvPosition;
        #endif
        ph = vec2(instanceMatrix[3][0], instanceMatrix[3][2]);
        #ifndef ARBRE_SEUL
        ech = length(instanceMatrix[1].xyz);
        #endif
      #else
        ph = vec2(modelMatrix[3][0], modelMatrix[3][2]);
      #endif
      float p = ph.x * 0.37 + ph.y * 0.23;
      float b = vent.x * uVent * ech;
      // le vent vient de l'ouest (+x) : l'arbre penche un peu, se balance, des rafales passent
      float rafale = 0.5 + 0.5 * sin(uTemps * 0.45 - ph.x * 0.08);
      mvPosition.x += b * (0.10 + 0.16 * rafale) * (0.6 + 0.4 * sin(uTemps * 1.3 + p));
      mvPosition.z += b * 0.06 * sin(uTemps * 1.05 + p * 1.7);
      float f = vent.y * uVent * (0.6 + rafale);
      mvPosition.xyz += vec3(sin(uTemps * 7.0 + position.y * 5.0 + p), sin(uTemps * 8.3 + position.x * 6.0), cos(uTemps * 6.1 + position.z * 5.0 + p)) * f * 0.03 * ech;
      // Des arbres posés un par un, dessinés ensemble (src/regrouper.ts) : le vent d'abord, leur place ensuite, comme seuls.
      #if defined( USE_INSTANCING ) && defined( ARBRE_SEUL )
        mvPosition = instanceMatrix * mvPosition;
      #endif
      mvPosition = modelViewMatrix * mvPosition;
      gl_Position = projectionMatrix * mvPosition;`)
  }
  m.userData.vent = m.onBeforeCompile          // src/regrouper.ts : ce dessin sait se répéter, tant qu'une page ne l'a pas remplacé (meteo.ts, echo.ts)
  return m
}

// ─── La forêt ────────────────────────────────────────────────────────────────────────────────────
const CACHE = new Map<string, BufferGeometry[]>()
/** Les variantes d'une essence dans un style (toujours les mêmes). */
export function variantes(style: StyleArbre, essence: Essence, n = 4): BufferGeometry[] {
  const cle = `${style}:${essence}:${n}`
  let v = CACHE.get(cle)
  if (!v) {
    v = Array.from({ length: n }, (_, i) => { const g = FABRIQUE[essence](REGLAGES[style], 11 + i * 17 + ESSENCES.indexOf(essence) * 101); g.computeVertexNormals(); return g })
    CACHE.set(cle, v)
  }
  return v
}
/** Des arbres posés sur le terrain : [essence, x, z, échelle] ; la variante et le lacet sont tirés de la position. */
export function foret(style: StyleArbre, liste: [Essence, number, number, number][], h: Hauteur, ombre = true): Group {
  const g = new Group()
  const mat = matiere()
  const M = new Matrix4(), q = new Quaternion(), c = new Color()
  for (const e of ESSENCES) {
    const ici = liste.filter((x) => x[0] === e)
    if (!ici.length) continue
    const vs = variantes(style, e)
    vs.forEach((geo, k) => {
      const mes = ici.filter(([, x, z]) => Math.floor(hasard(x, z, 21) * vs.length) === k)
      if (!mes.length) return
      const m = new InstancedMesh(geo, mat, mes.length)
      mes.forEach(([, x, z, s], i) => {
        q.setFromAxisAngle(Y, hasard(x, z, 1) * 6.283)
        const sy = s * (0.9 + hasard(x, z, 2) * 0.2)
        M.compose(new Vector3(x, h(x, z) - 0.05, z), q, new Vector3(s, sy, s))
        m.setMatrixAt(i, M)
        m.setColorAt(i, c.setScalar(0.93 + hasard(x, z, 3) * 0.14))
      })
      m.userData.arbre = e
      m.castShadow = ombre
      m.receiveShadow = true
      g.add(m)
    })
  }
  return g
}
/** Le nombre de triangles d'un arbre de chaque essence (moyenne des variantes), pour juger du poids. */
export function triangles(style: StyleArbre): Record<Essence, number> {
  const o = {} as Record<Essence, number>
  for (const e of ESSENCES) { const v = variantes(style, e); o[e] = Math.round(v.reduce((s, g) => s + g.attributes.position.count / 3, 0) / v.length) }
  return o
}

// ─── Les jeunes arbres et le grand tilleul de la rue ────────────────────────────────────────────────
/** Un jeune arbre noueux (≈ 2 m), léger : on en sème des centaines. */
function jeune(essence: 'feuillu' | 'sapin' | 'bouleau', graine: number): BufferGeometry {
  const r = tirage(graine), parts: BufferGeometry[] = [], H = essence === 'bouleau' ? 1.5 : 1.15
  const souple: Souplesse = (p) => [Math.pow(Math.max(0, p.y) / 2.2, 2), 0.3]
  const ecorce = essence === 'bouleau' ? ecorceBouleau(graine) : bois(1.3)
  if (essence === 'sapin') {
    parts.push(finir(tige(new Vector3(0, -0.1, 0), new Vector3(0, 1.7, 0), 0.06, 0.02, 5), ecorce, souple))
    const peindre = ombrer(new Vector3(0, 1.1, 0), 1.1, 1.3, 0.9, 'sapin', 'feuillage', 0, 0.12)
    for (let i = 0; i < 4; i++) parts.push(finir(etage((r() - 0.5) * 0.06, 0.35 + i * 0.4, (r() - 0.5) * 0.06, 0.62 - i * 0.13, 0.62, 8, 0.3, 0.3, graine + i), peindre, souple))
    return mergeGeometries(parts)
  }
  const coude = new Vector3((r() - 0.5) * 0.3, H * 0.55, (r() - 0.5) * 0.3), haut = new Vector3(-coude.x * 0.4, H, -coude.z * 0.4)
  parts.push(finir(tige(new Vector3(0, -0.1, 0), coude, 0.07, 0.05, 5), ecorce, souple), finir(tige(coude, haut, 0.05, 0.03, 5), ecorce, souple))
  const etale = essence === 'bouleau' ? 0.28 : 0.42, bouts = [haut.clone().add(new Vector3(0, 0.25, 0))]
  for (let i = 0; i < 3; i++) {
    const a = i * 2.094 + r() * 0.8, o = coude.clone().lerp(haut, 0.3 + r() * 0.6)
    const b = o.clone().add(new Vector3(Math.cos(a) * etale, 0.25 + r() * 0.25, Math.sin(a) * etale))
    parts.push(finir(tige(o, b, 0.03, 0.015, 4), ecorce, souple))
    bouts.push(b)
  }
  couronne({ ...REGLAGES.noueux, couronne: 'plateaux' }, r, parts, bouts, essence === 'bouleau' ? 0.28 : 0.36, H, teintes(REGLAGES.noueux, r, essence), graine)
  return mergeGeometries(parts)
}
let jeunes: BufferGeometry[] | undefined
/** De jeunes arbres semés en [x, z, taille] (≈ 2 m pour une taille 1) : deux feuillus, un sapin, un bouleau. */
export function jeunesArbres(liste: [number, number, number][], h: Hauteur): Group {
  jeunes ??= [jeune('feuillu', 5), jeune('feuillu', 23), jeune('sapin', 41), jeune('bouleau', 59)].map((g) => { g.computeVertexNormals(); return g })
  repetee ??= matiere()
  const g = new Group(), M = new Matrix4(), q = new Quaternion()
  jeunes.forEach((geo, k) => {
    const ici = liste.filter(([x, z]) => Math.floor(hasard(x, z, 13) * 4) === k)
    if (!ici.length) return
    const m = new InstancedMesh(geo, repetee, ici.length)
    ici.forEach(([x, z, t], i) => {
      const v = t * (0.85 + hasard(x, z, 7) * 0.35)
      m.setMatrixAt(i, M.compose(new Vector3(x, h(x, z) - 0.05, z), q.setFromAxisAngle(Y, hasard(x, z, 1) * 6.283), new Vector3(v, t * (0.85 + hasard(x, z, 8) * 0.4), v)))
    })
    m.userData.arbre = 'jeune'
    m.castShadow = m.receiveShadow = true
    m.onBeforeRender = () => { VENT.temps.value = performance.now() / 1000 }
    g.add(m)
  })
  return g
}
/** Le grand tilleul de la rue : l'atelier garde son banc, sa branche basse et la fourche où la lettre est coincée
 *  (rue_tilleul.py) ; le tronc et le feuillage noueux sont faits ici, au-dessus de la fourche pour qu'on voie la lettre. */
function tilleul(): BufferGeometry {
  const r = tirage(7), parts: BufferGeometry[] = [], H = 3.0, R = REGLAGES.noueux, ecorce = bois(1.3)
  const souple: Souplesse = (p) => [Math.pow(Math.max(0, p.y - 2.4) / 5, 2), 0]          // rien ne bouge jusqu'à la fourche
  const pts = [new Vector3(0, -0.1, 0), new Vector3(-0.05, 1.0, 0.03), new Vector3(0.03, 1.9, 0), new Vector3(-0.04, H, -0.05)], ray = [0.27, 0.21, 0.18, 0.13]
  for (let i = 0; i < 3; i++) parts.push(finir(tige(pts[i], pts[i + 1], ray[i], ray[i + 1], 8, 3), ecorce, souple))
  for (let i = 0; i < 5; i++) { const a = i * 1.257 + 0.3; parts.push(finir(tige(new Vector3(0, 0.4, 0), new Vector3(Math.cos(a) * 0.5, -0.06, Math.sin(a) * 0.5), 0.13, 0.05, 5), ecorce, () => [0, 0])) }
  const bouts = [new Vector3(0, H + 1.1, 0)]
  for (let i = 0; i < 6; i++) {
    const a = i * 1.047 + r() * 0.4, o = new Vector3(0, 2.45 + r() * 0.5, 0), l = 0.95 + r() * 0.3
    const b = o.clone().add(new Vector3(Math.cos(a) * l, 0.75 + r() * 0.35, Math.sin(a) * l))
    parts.push(finir(tige(o, b, 0.085, 0.045, 5), ecorce, souple))
    for (const s of [-1, 1]) { const c = b.clone().add(new Vector3(Math.cos(a + s * 0.8) * 0.4, 0.35, Math.sin(a + s * 0.8) * 0.4)); parts.push(finir(tige(b, c, 0.045, 0.02, 4), ecorce, souple)); bouts.push(c) }
  }
  couronne(R, r, parts, bouts, 0.72, H, ['feuillage', 'herbe', 0.35, 1.5], 7)
  return mergeGeometries(parts)
}

// ─── Les arbres de tous les lieux (Jérémie, 22/12 1 h 24 : « B noueux. Merge ça ») ───────────────────
/** Le style retenu pour toute l'île. */
export const STYLE: StyleArbre = 'noueux'
/** Les modèles d'arbres de l'atelier que la page remplace par les arbres fabriqués (essence). rue_tilleul garde
 *  de l'atelier son banc et la fourche qui porte la lettre : l'arbre s'y ajoute (tilleul). */
const REMPLACES: Record<string, Essence> = { arbre_sapin: 'sapin', hutte_sapin: 'sapin', village_arbre: 'feuillu', hutte_saule: 'saule', hutte_bouleau: 'bouleau', lisiere_chene: 'feuillu', murmures_grand_arbre: 'feuillu' }
/** Les objets de l'atelier qui portent des arbres au milieu d'autre chose (maisons, muret) : ils y sont plantés ici
 *  [x, pied, z, hauteur], l'atelier n'en dessine plus. */
const PLANTES: Record<string, [number, number, number, number][]> = {
  village_fond: [-12.58, -8.48, -6.5, -2.59, -0.16, 3.54, 5.88, 9.52, 12.07].map((x, i) => [x, 1.35 + 0.4 * Math.cos(x / 5), -6.8, 1.9 + (i % 3) * 0.2]),
  riviere_village: [[-3.6, 0, 0.5, 2.4], [0.2, 0, 8.6, 2.3], [-4, 0, 12.8, 2.5], [4.5, 0, 5.6, 2.3]],
  train_village: [[-3.6, 0, 0.5, 2.4], [0.2, 0, 8.6, 2.3], [-4, 0, 12.8, 2.5], [4.5, 0, 5.6, 2.3]],
  ile_reliefs: [[-28.66, 1.8, 3.07, 2.40], [-27.19, 1.8, 2.71, 2.75], [-19.42, 1.94, 3.12, 3.10], [-18.6, 1.94, 2.61, 2.40], [-15.32, 2.79, 3.5, 2.75], [-12.16, 2.79, 2.49, 3.10], [-7.35, 2.61, 2.52, 2.40], [-6.13, 2.61, 2.6, 2.75], [-0.77, 3.5, 3.0, 3.10], [2.03, 3.5, 3.35, 2.40], [6.8, 2.35, 3.34, 2.75], [4.77, 2.35, 2.35, 3.10], [11.95, 3.39, 2.56, 2.40], [11.62, 3.39, 3.56, 2.75], [18.81, 2.61, 3.2, 3.10], [22.98, 2.61, 2.34, 2.40], [26.96, 3.3, 3.39, 2.75], [27.97, 3.3, 3.58, 3.10]],
  boulangerie_rue: [[-6.6, 0, 1.6, 2.9]],
}
let partagee: MeshStandardMaterial | undefined
/** La matière des arbres RÉPÉTÉS (InstancedMesh), à part de celle des arbres seuls : partagée par les deux, une forêt se
 *  dessinait parfois comme un arbre seul, à l'origine du lieu (un arbre au milieu du ponton, 22/12). */
let repetee: MeshStandardMaterial | undefined
const hauteurDe = (g: BufferGeometry) => { g.computeBoundingBox(); return g.boundingBox!.max.y }
/** Remplace le contenu d'un modèle d'arbre de l'atelier (glb chargé) par un arbre du style retenu, à la même
 *  hauteur, ou y plante les siens (PLANTES) ; rend faux si `nom` n'est pas un arbre. Appelé par Tableau.monter pour chaque meuble. */
export function remplacerArbre(modele: Group, nom: string): boolean {
  if (nom === 'rue_tilleul') {
    const g = tilleul()
    g.computeVertexNormals()
    modele.add(arbre(g, 'tilleul'))
    return true
  }
  for (const [x, y, z, h] of PLANTES[nom] ?? []) {
    const g = variantes(STYLE, 'feuillu')[Math.floor(hasard(x, z, 21) * 4)], m = arbre(g, 'feuillu')
    m.position.set(x, y, z)
    m.rotation.y = hasard(x, z, 5) * 6.28
    m.scale.setScalar(h / hauteurDe(g))
    m.userData.seme = true          // pour separerArbres : un arbre de fond, qui peut céder sa place
    modele.add(m)
  }
  const e = REMPLACES[nom]
  if (!e) return false
  const h = new Box3().setFromObject(modele).max.y
  modele.clear()
  const geo = variantes(STYLE, e)[0]
  const m = arbre(geo, e)
  m.scale.setScalar(h > 0.5 ? h / hauteurDe(geo) : 1)
  modele.add(m)
  return true
}
function arbre(geo: BufferGeometry, e: Essence | 'tilleul'): Mesh {
  partagee ??= matiere()
  const m = new Mesh(geo, partagee)
  m.userData.arbre = e
  m.castShadow = true
  m.receiveShadow = true
  m.onBeforeRender = () => { VENT.temps.value = performance.now() / 1000 }
  return m
}
/** Après avoir posé une copie d'un modèle d'arbre (les forêts des pages) : une des variantes, tirée de sa place,
 *  pour que deux arbres voisins ne soient pas pareils. Sans effet sur les autres objets. */
export function varier(o: Object3D): void {
  o.updateMatrixWorld(true)
  o.traverse((x) => {
    const e = x.userData.arbre as Essence | 'tilleul' | undefined
    if (!e || e === 'tilleul') return
    const v = variantes(STYLE, e), p = new Vector3().setFromMatrixPosition(x.matrixWorld)
    const g = v[Math.floor(hasard(p.x, p.z, 21) * v.length)]
    const m = x as Mesh
    m.scale.multiplyScalar(hauteurDe(m.geometry) / hauteurDe(g))
    m.geometry = g
  })
}

// ─── Aucun arbre dans un autre (Jérémie, 22/12 : « collision des arbres ») ──────────────────────────────
// Les forêts sont semées au hasard, sorte par sorte, sans regarder les voisins. Une fois un lieu monté, separerArbres
// relit TOUS ses arbres (décor, forêts, jeunes arbres, lointain) d'après leur forme réelle : le plus gros garde sa
// place ; celui qui entre dans un voisin rapetisse un peu, et s'il ne tient toujours pas il est retiré. Rien ne bouge
// de place : les chemins, les vues et les ruisseaux que le semis garde libres le restent.
const TRANCHES = 24, DIRECTIONS = 16
/** Largeur d'une forme, par tranche de hauteur et par direction (jusqu'où elle va de ce côté, depuis le tronc). */
interface Silhouette { bas: number; haut: number; large: Float32Array; portee: number }
const SILHOUETTES = new WeakMap<BufferGeometry, Silhouette>()
function silhouette(g: BufferGeometry): Silhouette {
  let s = SILHOUETTES.get(g)
  if (s) return s
  const P = g.attributes.position, I = g.index, n = I ? I.count : P.count, t = [new Vector3(), new Vector3(), new Vector3()]
  let bas = Infinity, haut = -Infinity
  for (let i = 0; i < P.count; i++) { bas = Math.min(bas, P.getY(i)); haut = Math.max(haut, P.getY(i)) }
  s = { bas, haut, large: new Float32Array(TRANCHES * DIRECTIONS).fill(-Infinity), portee: 0 }
  const N = 6                                            // chaque triangle est lu en 28 points : une longue aiguille traverse des tranches
  for (let i = 0; i < n; i += 3) {
    t.forEach((v, k) => v.fromBufferAttribute(P, I ? I.getX(i + k) : i + k))
    for (let a = 0; a <= N; a++) for (let b = 0; a + b <= N; b++) {
      const u = a / N, w = b / N, r = 1 - u - w
      const x = t[0].x * u + t[1].x * w + t[2].x * r, y = t[0].y * u + t[1].y * w + t[2].y * r, z = t[0].z * u + t[1].z * w + t[2].z * r
      const k = Math.min(TRANCHES - 1, Math.floor(((y - bas) / (haut - bas)) * TRANCHES)) * DIRECTIONS
      for (let d = 0; d < DIRECTIONS; d++) {
        const l = x * Math.cos((d / DIRECTIONS) * 2 * Math.PI) + z * Math.sin((d / DIRECTIONS) * 2 * Math.PI)
        if (l > s.large[k + d]) s.large[k + d] = l
      }
      s.portee = Math.max(s.portee, Math.hypot(x, z))
    }
  }
  SILHOUETTES.set(g, s)
  return s
}
interface Pied { x: number; y: number; z: number; lacet: number; ex: number; ey: number; s: Silhouette; k: number }
/** Jusqu'où va l'arbre à la hauteur y (monde), du côté de l'angle a. */
function largeurA(p: Pied, y: number, a: number): number {
  const u = ((y - p.y) / (p.ey * p.k) - p.s.bas) / (p.s.haut - p.s.bas)
  if (u < 0 || u >= 1) return -Infinity
  const d = (((a - p.lacet) / (2 * Math.PI)) * DIRECTIONS % DIRECTIONS + DIRECTIONS) % DIRECTIONS, i = Math.floor(d)
  const t = Math.floor(u * TRANCHES) * DIRECTIONS
  return Math.max(p.s.large[t + i], p.s.large[t + ((i + 1) % DIRECTIONS)]) * p.ex * p.k
}
function seTouchent(p: Pied, q: Pied, jeu: number): boolean {
  const D = Math.hypot(q.x - p.x, q.z - p.z), a = Math.atan2(q.z - p.z, q.x - p.x)
  const y0 = Math.max(p.y + p.s.bas * p.ey * p.k, q.y + q.s.bas * q.ey * q.k), y1 = Math.min(p.y + p.s.haut * p.ey * p.k, q.y + q.s.haut * q.ey * q.k)
  for (let y = y0 + 0.02; y < y1; y += 0.1) if (largeurA(p, y, a) + largeurA(q, y, a + Math.PI) + jeu > D) return true
  return false
}
/** Écarte les arbres d'un lieu (à appeler une fois, quand tout y est planté). Un arbre POSÉ à la main dans le décor
 *  (scene/*.decor.json) garde sa place et n'est jamais retiré ; les saules et le tilleul, où l'on joue, ne changent pas.
 *  `jeu` : l'air laissé entre deux feuillages (m). Rend ce qui a été fait, pour les essais. */
export function separerArbres(lieu: Object3D, jeu = 0.06): { arbres: number; reduits: number; retires: number } {
  lieu.updateWorldMatrix(true, true)
  type Arbre = Pied & { o: Mesh; i: number; rang: number; garde: boolean }
  const tous: Arbre[] = [], M = new Matrix4(), X = new Vector3()
  const lire = (o: Mesh, i: number, m: Matrix4, rang: number) => {
    const e = m.elements, ex = Math.hypot(e[0], e[1], e[2])
    if (ex < 1e-4) return
    // l'angle est compté de x vers z : une rotation de +a autour de y tourne donc de -a
    tous.push({ o, i, rang, garde: true, x: e[12], y: e[13], z: e[14], lacet: Math.atan2(e[2], e[0]), ex, ey: X.setFromMatrixColumn(m, 1).length(), s: silhouette(o.geometry), k: 1 })
  }
  const parcourir = (o: Object3D, pose: boolean): void => {
    if (o !== lieu && !o.visible) return
    // les copies d'un « modele.* » du décor sont des arbres semés ; tout autre objet du décor est posé à la main
    const nom = (o.userData.sonde as { nom?: string } | undefined)?.nom
    if (nom) pose = !nom.includes('modele.')
    const genre = o.userData.arbre as string | undefined
    if (genre && (o as InstancedMesh).isInstancedMesh) {
      const m = o as InstancedMesh
      for (let i = 0; i < m.count; i++) { m.getMatrixAt(i, M); lire(m, i, M.premultiply(m.matrixWorld), genre === 'lointain' ? 4 : genre === 'jeune' ? 3 : 2) }
    } else if (genre) lire(o as Mesh, -1, o.matrixWorld, genre === 'saule' || genre === 'tilleul' ? 0 : pose && !o.userData.seme ? 1 : 2)
    for (const c of o.children) parcourir(c, pose)
  }
  parcourir(lieu, false)
  const taille = (p: Pied) => p.s.portee * p.ex
  tous.sort((a, b) => a.rang - b.rang || taille(b) - taille(a))
  const gardes: Arbre[] = []
  let reduits = 0, retires = 0
  for (const p of tous) {
    const voisins = gardes.filter((q) => { const r = taille(p) + taille(q) * q.k + jeu, x = p.x - q.x, z = p.z - q.z; return x * x + z * z < r * r })
    if (p.rang > 0) while (p.k > 0.66 && voisins.some((q) => seTouchent(p, q, jeu))) p.k -= 0.08
    if (p.k <= 0.66 && p.rang > 1) { p.garde = false; retires++; continue }
    if (p.k < 1) reduits++
    gardes.push(p)
  }
  // appliquer : un arbre seul change d'échelle ou s'en va ; une forêt répétée resserre sa liste
  const forets = new Map<InstancedMesh, Arbre[]>(), c = new Color()
  for (const p of tous) {
    if (p.i >= 0) { const m = p.o as InstancedMesh; forets.set(m, [...(forets.get(m) ?? []), p]) }
    else if (!p.garde) p.o.removeFromParent()
    else p.o.scale.multiplyScalar(p.k)
  }
  for (const [m, l] of forets) {
    let n = 0
    for (const p of l.sort((a, b) => a.i - b.i)) {
      if (!p.garde) continue
      m.getMatrixAt(p.i, M)
      m.setMatrixAt(n, M.scale(X.setScalar(p.k)))
      if (m.instanceColor) { m.getColorAt(p.i, c); m.setColorAt(n, c) }
      n++
    }
    m.count = n
    m.instanceMatrix.needsUpdate = true
    if (m.instanceColor) m.instanceColor.needsUpdate = true
    m.computeBoundingSphere()
  }
  return { arbres: tous.length, reduits, retires }
}
