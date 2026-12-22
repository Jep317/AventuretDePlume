// La petite collection « mot → objet 3D » (lot JA5) : un mot des dictées, l'objet qu'il fait apparaître. Elle sert au
// jardin des mots (l'objet pousse : un cheval de feuilles, un arbre à ballons), aux rêves de Lucien (l'objet vrai, dans sa
// bulle) et aux images à choisir avant d'écrire. Tout est fabriqué dans la page, sans modèle de l'atelier : un objet est UN
// maillage de facettes peintes (couleurs par sommet), un seul appel de dessin, aucun octet à télécharger.
//   - objetDuMot(mot)            : l'objet vrai ; objetDuMot(mot, 'plante') : ce qui pousse quand on plante le mot ;
//   - image(mot)                 : son image (une photo prise une fois, sur fond transparent), pour une carte à toucher.
// Repère : posé au sol (y = 0), environ 1 unité de haut, vu de face depuis +z. Jamais de violet (réservé à l'histoire).
// Un mot de plus : une entrée dans OBJETS (`vrai`, et `plante` si les feuilles posées sur l'objet vrai ne suffisent pas).
import {
  AmbientLight, BoxGeometry, BufferAttribute, BufferGeometry, CatmullRomCurve3, Color, ConeGeometry, CylinderGeometry, DirectionalLight, Euler,
  ExtrudeGeometry, Group, IcosahedronGeometry, Matrix4, Mesh, MeshStandardMaterial, OctahedronGeometry, PerspectiveCamera, Quaternion, Scene, Shape,
  SphereGeometry, TorusGeometry, TubeGeometry, Vector3, WebGLRenderer, Box3, Triangle,
} from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { ton } from './matieres'

export const MOTS = ['fleur', 'cheval', 'eau', 'ballon', 'bateau', 'âne', 'vacances', 'chien', 'auto', 'lunettes', 'cadeau', 'téléphone', 'lit'] as const
export type MotObjet = (typeof MOTS)[number]
export type Genre = 'vrai' | 'plante'
export const estMot = (x: unknown): x is MotObjet => (MOTS as readonly unknown[]).includes(x)

type G = BufferGeometry
type V3 = [number, number, number]
type Teinte = string | Color
const ROUGE = '#C8483C', JAUNE = '#E9BE3E', BLEU = '#4E8FB8', CREME = '#F3E6C8', ORANGE = '#E08A3C', ROSE = '#E59AA6', NOIR = '#3A332E', BLANC = '#FBF7EC'
const FL = (k: number) => ton('feuillage', k), BO = (k: number) => ton('bois', k)

function hasard(graine: number): () => number {
  let s = graine >>> 0
  return () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296)
}

// ─── Les pièces ──────────────────────────────────────────────────────────────────────────────────────────────────
/** Une pièce : une forme de three, étirée, tournée, posée, d'une seule couleur. */
function p(g: G, c: Teinte, en: V3 = [0, 0, 0], e: V3 | number = 1, r: V3 = [0, 0, 0]): G {
  const q = g.index ? g.toNonIndexed() : g
  for (const a of Object.keys(q.attributes)) if (a !== 'position') q.deleteAttribute(a)
  const s = typeof e === 'number' ? [e, e, e] : e
  q.applyMatrix4(new Matrix4().compose(new Vector3(...en), new Quaternion().setFromEuler(new Euler(...r)), new Vector3(...(s as V3))))
  const k = new Color(c), n = q.attributes.position.count, col = new Float32Array(n * 3)
  for (let i = 0; i < n; i++) col.set([k.r, k.g, k.b], i * 3)
  q.setAttribute('color', new BufferAttribute(col, 3))
  return q
}
const boule = (d = 1) => new IcosahedronGeometry(1, d)
const cyl = (r0: number, r1: number, h: number, n = 8) => new CylinderGeometry(r1, r0, h, n)
const cone = (r: number, h: number, n = 8) => new ConeGeometry(r, h, n)
const boite = (x: number, y: number, z: number) => new BoxGeometry(x, y, z)
const anneau = (r: number, t: number, n = 14) => new TorusGeometry(r, t, 5, n)
const tube = (pts: V3[], r: number, n = 8) => new TubeGeometry(new CatmullRomCurve3(pts.map((x) => new Vector3(...x))), n, r, 5)
/** Une plaque découpée, d'épaisseur `ep`, dans le plan de face. */
function decoupe(pts: [number, number][], ep: number): G {
  const s = new Shape()
  pts.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y)))
  const g = new ExtrudeGeometry(s, { depth: ep, bevelEnabled: false })
  g.translate(0, 0, -ep / 2)
  return g
}
const unir = (l: G[]) => mergeGeometries(l)
/** Déplace tout un petit objet (une fleur, un fruit). */
function bouger(l: G[], en: V3, e = 1, r: V3 = [0, 0, 0]): G[] {
  const M = new Matrix4().compose(new Vector3(...en), new Quaternion().setFromEuler(new Euler(...r)), new Vector3(e, e, e))
  for (const g of l) g.applyMatrix4(M)
  return l
}

// ─── Ce qui pousse ───────────────────────────────────────────────────────────────────────────────────────────────
/** Un buisson taillé : la forme repeinte en feuillage, couverte de petites feuilles semées sur sa surface ; ce que
 *  `garder` montre (les yeux, un ruban) reste comme il est. */
function tailler(forme: G[], n = 420, graine = 3, taille = 0.045): G {
  const base = unir(forme), P = base.attributes.position, C = base.attributes.color as BufferAttribute, r = hasard(graine)
  const t = new Triangle(), aires: number[] = []
  let total = 0
  for (let i = 0; i < P.count; i += 3) {
    t.setFromAttributeAndIndices(P, i, i + 1, i + 2)
    aires.push((total += t.getArea()))
    const c = FL(0.5 + r() * 0.8)
    for (let k = 0; k < 3; k++) C.setXYZ(i + k, c.r, c.g, c.b)
  }
  const feuilles: G[] = [], N = new Vector3(), Z = new Vector3(0, 0, 1), q = new Quaternion()
  for (let i = 0; i < n; i++) {
    const v = r() * total
    let a = 0, b = aires.length - 1
    while (a < b) { const m = (a + b) >> 1; if (aires[m] < v) a = m + 1; else b = m }
    t.setFromAttributeAndIndices(P, a * 3, a * 3 + 1, a * 3 + 2)
    let u = r(), w = r()
    if (u + w > 1) { u = 1 - u; w = 1 - w }
    const o = t.a.clone().addScaledVector(t.b.clone().sub(t.a), u).addScaledVector(t.c.clone().sub(t.a), w)
    t.getNormal(N)
    N.x += (r() - 0.5) * 0.9; N.y += 0.35 + (r() - 0.5) * 0.6; N.z += (r() - 0.5) * 0.9
    q.setFromUnitVectors(Z, N.normalize())
    const f = p(new OctahedronGeometry(1, 0), FL(1 + r() * 1.9), [0, 0, 0], [taille * 0.62, taille * 0.4, taille * (0.9 + r() * 0.7)])
    f.applyQuaternion(q)
    f.translate(o.x, o.y, o.z)
    feuilles.push(f)
  }
  return unir([base, ...feuilles])
}
/** Une fleur ouverte : des pétales autour d'un cœur, tournée vers le haut et un peu vers nous. */
function corolle(c: Teinte, en: V3, r: number, penche = 0.7, n = 6, coeur: Teinte = JAUNE): G[] {
  const l: G[] = [p(boule(0), coeur, [0, r * 0.16, 0], [r * 0.36, r * 0.24, r * 0.36])]
  for (let i = 0; i < n; i++) {
    const a = (i / n) * 6.283
    l.push(p(boule(0), c, [Math.cos(a) * r * 0.62, 0.02 * r, Math.sin(a) * r * 0.62], [r * 0.46, r * 0.13, r * 0.3], [0, -a, 0]))
  }
  return bouger(l, en, 1, [penche, 0, 0])
}
/** Une fleur sur sa tige, avec deux feuilles. */
function tigee(c: Teinte, x: number, z: number, h: number, r: number, penche = 0.6): G[] {
  return [
    p(tube([[x, 0, z], [x + h * 0.05, h * 0.5, z], [x, h, z + 0.02]], 0.014 + r * 0.03, 5), FL(1.4)),
    p(boule(0), FL(2), [x + 0.07 * h + 0.03, h * 0.35, z], [0.09 * h + 0.03, 0.02, 0.045], [0, 0.4, 0.5]),
    p(boule(0), FL(1.7), [x - 0.07 * h - 0.03, h * 0.5, z], [0.09 * h + 0.03, 0.02, 0.045], [0, -0.4, -0.5]),
    ...corolle(c, [x, h, z + 0.02], r, penche),
  ]
}
/** Un petit arbre tordu, et ce qui pend à ses branches : [x, y, z] de l'attache. */
const ATTACHES: V3[] = [[-0.36, 0.68, 0.2], [0.38, 0.72, 0.16], [0.02, 0.62, 0.36], [-0.2, 0.86, 0.34], [0.24, 0.94, 0.3]]
function arbreA(fruit: (i: number) => G[], attaches = ATTACHES): G {
  const l: G[] = [
    p(tube([[0.03, 0, 0], [-0.05, 0.22, 0.02], [0.05, 0.45, 0], [0, 0.72, 0]], 0.06, 8), BO(1.2)),
    p(tube([[0.02, 0.4, 0], [-0.2, 0.55, 0.04], [-0.34, 0.76, 0.06]], 0.028, 6), BO(1.4)),
    p(tube([[0.03, 0.45, 0], [0.22, 0.6, 0.04], [0.36, 0.8, 0.04]], 0.026, 6), BO(1.4)),
    p(cone(0.13, 0.14, 7), BO(0.9), [0.02, 0.05, 0]),
  ]
  const houppes: [V3, number][] = [[[0, 0.98, -0.02], 0.27], [[-0.32, 0.86, 0], 0.2], [[0.34, 0.9, 0], 0.2], [[0.14, 1.14, -0.02], 0.18], [[-0.16, 1.1, -0.04], 0.18]]
  l.push(tailler(houppes.map(([o, r]) => p(boule(1), FL(1), o, [r * 1.15, r * 0.82, r])), 300, 9, 0.05))
  attaches.forEach((a, i) => l.push(...bouger(fruit(i), a)))
  return unir(l)
}

// ─── Les bêtes à quatre pattes : le cheval, l'âne, le chien ───────────────────────────────────────────────────────
interface Bete { corps: V3; haut: number; pattes: number; cou: number; coul: V3; tete: V3; museau: number; oreille: [number, number, number]; robe: Teinte; clair: Teinte; criniere?: Teinte; queue: 'crins' | 'pinceau' | 'chien'; tombantes?: boolean }
const BETES: Record<'cheval' | 'âne' | 'chien', Bete> = {
  cheval: { corps: [0.36, 0.19, 0.17], haut: 0.56, pattes: 0.042, cou: 0.42, coul: [0.5, 1.02, 0], tete: [0.17, 0.095, 0.085], museau: 0.65, oreille: [0.03, 0.1, 0.05], robe: '#A9693F', clair: '#C98F60', criniere: '#5A3524', queue: 'crins' },
  âne: { corps: [0.31, 0.19, 0.17], haut: 0.46, pattes: 0.04, cou: 0.28, coul: [0.42, 0.8, 0], tete: [0.18, 0.11, 0.1], museau: 0.62, oreille: [0.04, 0.24, 0.07], robe: '#9C958C', clair: '#E4DCCD', criniere: '#5C544C', queue: 'pinceau' },
  chien: { corps: [0.27, 0.15, 0.14], haut: 0.34, pattes: 0.038, cou: 0.2, coul: [0.33, 0.62, 0], tete: [0.15, 0.135, 0.13], museau: 0.3, oreille: [0.045, 0.13, 0.12], robe: '#D9A860', clair: '#F6E9CF', queue: 'chien', tombantes: true },
}
function quadrupede(b: Bete): { corps: G[]; traits: G[] } {
  const [L, H, E] = b.corps, y = b.haut, [tx, ty] = b.coul, corps: G[] = [], traits: G[] = []
  corps.push(p(boule(2), b.robe, [0, y, 0], [L, H, E]), p(boule(1), b.robe, [L * 0.62, y + H * 0.12, 0], [L * 0.45, H * 0.95, E * 0.92]), p(boule(1), b.robe, [-L * 0.62, y + H * 0.06, 0], [L * 0.48, H, E * 0.98]))
  for (const [x, z, a] of [[L * 0.66, E * 0.55, 0.05], [L * 0.5, -E * 0.55, -0.06], [-L * 0.62, E * 0.58, -0.05], [-L * 0.8, -E * 0.55, 0.06]] as const) {
    corps.push(p(cyl(b.pattes, b.pattes * 1.7, y, 7), b.robe, [x, y / 2, z], 1, [0, 0, a]))
    traits.push(p(cyl(b.pattes * 1.25, b.pattes * 1.05, 0.06, 7), b.queue === 'chien' ? b.clair : NOIR, [x + (a * y) / 2, 0.03, z]))
  }
  // Le cou, du poitrail à la nuque ; la tête, le museau clair, les naseaux, les yeux, les oreilles.
  const o = new Vector3(L * 0.72, y + H * 0.3, 0), t = new Vector3(tx - 0.04, ty, 0), d = t.clone().sub(o), m = o.clone().addScaledVector(d, 0.5)
  corps.push(p(cyl(E * 0.78, b.tete[1] * 0.85, d.length() * 1.1, 8), b.robe, [m.x, m.y, 0], 1, [0, 0, Math.atan2(d.y, d.x) - Math.PI / 2]))
  const [tl, th, te] = b.tete, inc = b.queue === 'chien' ? -0.08 : -0.5
  const T = (x: number, yy: number, z: number): V3 => [tx + x * Math.cos(inc) - yy * Math.sin(inc), ty + x * Math.sin(inc) + yy * Math.cos(inc), z]
  corps.push(p(boule(2), b.robe, T(tl * 0.35, 0, 0), [tl, th, te], [0, 0, inc]))
  const mx = tl * (0.55 + b.museau)
  traits.push(p(boule(1), b.clair, T(mx, -th * 0.18, 0), [tl * 0.46, th * 0.68, te * 0.8], [0, 0, inc]))
  if (b.queue === 'chien') traits.push(p(boule(1), NOIR, T(mx + tl * 0.42, th * 0.12, 0), [0.032, 0.026, 0.034]))
  else for (const z of [-1, 1]) traits.push(p(boule(0), NOIR, T(mx + tl * 0.3, 0, z * te * 0.42), 0.013))
  for (const z of [-1, 1]) {
    traits.push(p(boule(1), NOIR, T(tl * 0.55, th * 0.32, z * te * 0.86), [0.024, 0.03, 0.014]), p(boule(0), BLANC, T(tl * 0.6, th * 0.42, z * te * 0.97), 0.008))
    const [ol, oh, oz] = b.oreille
    if (b.tombantes) corps.push(p(boule(1), '#A87436', T(-tl * 0.1, th * 0.1, z * (te + 0.01)), [ol * 1.3, oh, ol * 0.6], [0, 0, 0.25]))
    else corps.push(p(cone(ol, oh, 6), b.robe, T(-tl * 0.12, th * 0.85 + oh * 0.35, z * oz), [1, 1, 0.6], [z * 0.2, 0, inc + 0.55]))
  }
  if (b.criniere) {
    for (let i = 0; i < 7; i++) { const k = i / 6; corps.push(p(boule(0), b.criniere, [o.x + d.x * k - 0.075 - 0.02 * k, o.y + d.y * k + 0.09, 0], [0.062, 0.075, 0.034], [0, 0, 0.5])) }
    corps.push(p(boule(0), b.criniere, T(tl * 0.05, th * 0.98, 0), [0.07, 0.035, 0.035], [0, 0, inc]))
  }
  if (b.queue === 'crins') corps.push(p(tube([[-L * 0.95, y + H * 0.5, 0], [-L * 1.22, y + H * 0.4, 0], [-L * 1.32, y - H * 0.5, 0], [-L * 1.25, y - H * 1.4, 0]], 0.045, 8), b.criniere!))
  if (b.queue === 'pinceau') corps.push(p(tube([[-L * 0.95, y + H * 0.4, 0], [-L * 1.2, y, 0], [-L * 1.22, y - H * 0.8, 0]], 0.016, 6), b.robe), p(boule(1), b.criniere!, [-L * 1.22, y - H, 0], [0.032, 0.07, 0.032]))
  if (b.queue === 'chien') corps.push(p(tube([[-L * 0.9, y + H * 0.4, 0], [-L * 1.2, y + H * 1.2, 0], [-L * 1.15, y + H * 2.1, 0]], 0.034, 6), b.robe), p(boule(1), b.clair, [-L * 1.15, y + H * 2.2, 0], [0.04, 0.05, 0.04]))
  return { corps, traits }
}
const bete = (nom: 'cheval' | 'âne' | 'chien') => {
  const { corps, traits } = quadrupede(BETES[nom])
  if (nom === 'chien') traits.push(p(anneau(0.105, 0.018), ROUGE, [0.25, 0.51, 0], 1, [0, Math.PI / 2, 0.5]), p(boule(0), JAUNE, [0.33, 0.44, 0], 0.024))
  return unir([...corps, ...traits])
}
/** Le buisson taillé en forme de bête : les yeux sont deux baies, quelques fleurs dans la crinière. */
const beteVerte = (nom: 'cheval' | 'âne' | 'chien') => {
  const b = BETES[nom], { corps } = quadrupede({ ...b, pattes: b.pattes * 1.25, oreille: [b.oreille[0] * 1.5, b.oreille[1] * 1.15, b.oreille[2]] })
  const [tx, ty] = b.coul, l: G[] = [tailler([...corps, p(boule(1), FL(1), [tx + b.tete[0] * (0.55 + b.museau), ty - b.tete[0] * (nom === 'chien' ? 0.15 : 0.62), 0], [b.tete[0] * 0.5, b.tete[1] * 0.72, b.tete[2] * 0.85])], 620, 5, 0.04)]
  const inc = nom === 'chien' ? -0.08 : -0.5, c = Math.cos(inc), s = Math.sin(inc)
  for (const z of [-1, 1]) l.push(p(boule(1), NOIR, [tx + b.tete[0] * 0.55 * c - b.tete[1] * 0.35 * s, ty + b.tete[0] * 0.55 * s + b.tete[1] * 0.35 * c, z * (b.tete[2] + 0.012)], 0.026))
  const [L, H] = b.corps
  ;[[L * 0.5, b.haut + H * 0.9, 0.09, ROSE], [L * 0.05, b.haut + H * 1.02, 0.05, JAUNE], [-L * 0.5, b.haut + H * 0.95, 0.08, BLANC], [L * 0.2, b.haut + H * 0.6, b.corps[2] * 0.95, ROSE], [-L * 0.55, b.haut + H * 0.45, b.corps[2] * 1.0, JAUNE]].forEach(([x, y, z, k]) => l.push(...corolle(k as string, [x as number, y as number, z as number], 0.055, (z as number) > 0.1 ? 1.2 : 0.4, 5, k === JAUNE ? ORANGE : JAUNE)))
  l.push(p(cyl(L * 1.0, L * 0.94, 0.05, 12), ton('terre', 1.2), [0, 0.015, 0], [1, 1, 0.62]))
  return unir(l)
}

// ─── Les objets ──────────────────────────────────────────────────────────────────────────────────────────────────
function ballonGonfle(c: Teinte, en: V3, r: number, fil: V3): G[] {
  return [p(boule(2), c, en, [r, r * 1.18, r]), p(cone(r * 0.18, r * 0.24, 6), c, [en[0], en[1] - r * 1.24, en[2]]),
    p(boule(1), BLANC, [en[0] - r * 0.42, en[1] + r * 0.52, en[2] + r * 0.66], [r * 0.13, r * 0.2, r * 0.07], [0.4, -0.3, 0.5]),
    p(tube([[en[0], en[1] - r * 1.3, en[2]], [(en[0] + fil[0]) / 2 + 0.03, (en[1] - r + fil[1]) / 2, (en[2] + fil[2]) / 2], fil], 0.006, 6), CREME)]
}
const BALLONS: [string, V3, number][] = [[ROUGE, [0, 1.0, 0.02], 0.21], [JAUNE, [-0.3, 0.82, 0.05], 0.18], [BLEU, [0.3, 0.8, 0.05], 0.18]]
const verres = (c: Teinte, e = 1): G[] => {
  const l: G[] = []
  for (const x of [-1, 1]) l.push(p(anneau(0.2, 0.032, 18), c, [x * 0.25, 0, 0]), p(cyl(0.19, 0.19, 0.012, 16), '#BFDDE6', [x * 0.25, 0, 0], 1, [Math.PI / 2, 0, 0]), p(boite(0.08, 0.02, 0.016), BLANC, [x * 0.25 - 0.05, 0.07, 0.008], 1, [0, 0, 0.6]),
    p(tube([[x * 0.44, 0.05, 0], [x * 0.47, 0.06, -0.12], [x * 0.46, 0.05, -0.38], [x * 0.45, -0.07, -0.5]], 0.022, 8), c))
  l.push(p(tube([[-0.07, 0.05, 0.01], [0, 0.1, 0.02], [0.07, 0.05, 0.01]], 0.026, 6), c))
  return bouger(l, [0, 0, 0], e)
}
const combine = (c: Teinte, e = 1): G[] => bouger([
  p(tube([[-0.3, 0.02, 0], [-0.18, 0.1, 0], [0, 0.13, 0], [0.18, 0.1, 0], [0.3, 0.02, 0]], 0.05, 10), c),
  p(cyl(0.1, 0.075, 0.09, 10), c, [-0.3, -0.01, 0]), p(cyl(0.1, 0.075, 0.09, 10), c, [0.3, -0.01, 0]),
  p(cyl(0.08, 0.08, 0.02, 10), NOIR, [-0.3, -0.06, 0]), p(cyl(0.08, 0.08, 0.02, 10), NOIR, [0.3, -0.06, 0]),
], [0, 0, 0], e)
function coque(c: Teinte, bord: Teinte): G[] {
  // Une coque ronde : des tranches de plus en plus larges, la proue et la poupe relevées.
  const g = new SphereGeometry(1, 14, 7, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), P = g.attributes.position
  for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i); P.setXYZ(i, x * (1 + 0.12 * (1 + y)), Math.max(y, -0.72) + (1 + Math.min(0, y)) * x * x * 0.32, P.getZ(i) * (1 - 0.25 * Math.max(0, x) ** 3)) }
  const lisse = tube(Array.from({ length: 17 }, (_, i): V3 => { const a = (i / 16) * 6.283, x = Math.cos(a); return [x * 0.5 * 1.12, 0.3 + x * x * 0.096, Math.sin(a) * 0.23 * (1 - 0.25 * Math.max(0, x) ** 3)] }), 0.022, 32)
  return [p(g, c, [0, 0.3, 0], [0.5, 0.3, 0.23]), p(lisse, bord), p(cyl(1, 1, 0.02, 14), BO(2.4), [0, 0.28, 0], [0.5, 1, 0.2])]
}
function palmier(h: number, x = 0): G[] {
  const l: G[] = [p(tube([[x - 0.06, 0, 0], [x + 0.06, h * 0.4, 0], [x + 0.04, h * 0.75, 0], [x - 0.04, h, 0]], 0.045, 9), BO(2))]
  for (let i = 1; i < 7; i++) l.push(p(anneau(0.048, 0.012, 7), BO(1.2), [x + 0.07 * Math.sin((i / 7) * 3) - 0.03 * (i / 7), (h * i) / 7, 0], 1, [Math.PI / 2, 0, 0]))
  for (let i = 0; i < 7; i++) {
    const a = i * 0.898 + 0.2, c = Math.cos(a), s = Math.sin(a), o: V3 = [x - 0.04, h, 0]
    for (let k = 0; k < 4; k++) { const r = 0.08 + k * 0.1, y = 0.08 - k * k * 0.035; l.push(p(boule(0), FL(1.2 + ((i + k) % 3) * 0.5), [o[0] + c * r, o[1] + y, s * r], [0.1, 0.028, 0.105 - k * 0.018], [0, -a, 0.35 - k * 0.34])) }
  }
  for (const [dx, dz] of [[0.05, 0.05], [-0.07, 0.04], [0, -0.06]]) l.push(p(boule(1), BO(0.9), [x - 0.04 + dx, h - 0.05, dz], 0.045))
  return l
}
function parasol(x: number, z: number, h: number, r: number): G[] {
  const l: G[] = [p(cyl(0.012, 0.012, h, 6), BLANC, [0, h / 2, 0])]
  for (let i = 0; i < 8; i++) l.push(p(new ConeGeometry(r, r * 0.5, 2, 1, true, (i * Math.PI) / 4, Math.PI / 4), i % 2 ? BLANC : ROUGE, [0, h, 0]))
  l.push(p(boule(0), JAUNE, [0, h + r * 0.27, 0], 0.025))
  return bouger(l, [x, 0, z], 1, [0.12, 0, -0.18])
}
function roue(x: number, y: number, z: number, r: number, c: Teinte, moyeu: Teinte): G[] {
  return [p(cyl(r, r, 0.09, 14), c, [x, y, z], 1, [Math.PI / 2, 0, 0]), p(cyl(r * 0.5, r * 0.5, 0.1, 10), moyeu, [x, y, z], 1, [Math.PI / 2, 0, 0])]
}
/** Une citrouille couchée sur la tranche : la roue de l'auto qui pousse. */
const citrouille = (x: number, y: number, z: number, r: number): G[] => [...Array.from({ length: 8 }, (_, i) => { const a = (i / 8) * 6.283; return p(boule(1), i % 2 ? ORANGE : '#CF7430', [x + Math.cos(a) * r * 0.48, y + Math.sin(a) * r * 0.48, z], [r * 0.5, r * 0.5, 0.06]) }), p(cyl(0.02, 0.014, 0.05, 5), FL(0.8), [x, y, z + 0.075], 1, [Math.PI / 2, 0, 0])]
const CARROSSERIE: [number, number][] = [[-0.52, 0.16], [-0.54, 0.36], [-0.46, 0.44], [-0.3, 0.47], [-0.2, 0.7], [-0.1, 0.75], [0.12, 0.75], [0.2, 0.7], [0.32, 0.47], [0.5, 0.42], [0.55, 0.34], [0.54, 0.16]]
const VITRES: [number, number][][] = [[[-0.22, 0.49], [-0.14, 0.68], [-0.01, 0.68], [-0.01, 0.49]], [[0.03, 0.49], [0.03, 0.68], [0.14, 0.68], [0.23, 0.49]]]
function bois_de_lit(c: Teinte, tetiere: Teinte): G[] {
  const arrondi = (h: number): [number, number][] => [[-0.32, 0.05], [-0.32, h - 0.1], [-0.2, h - 0.02], [0, h], [0.2, h - 0.02], [0.32, h - 0.1], [0.32, 0.05]]
  return [p(decoupe(arrondi(0.86), 0.06), tetiere, [-0.52, 0, 0], 1, [0, Math.PI / 2, 0]), p(decoupe(arrondi(0.55), 0.06), tetiere, [0.52, 0, 0], 1, [0, Math.PI / 2, 0]), p(boite(1.02, 0.12, 0.58), c, [0, 0.24, 0])]
}
const NOEUD = (c: Teinte, y: number): G[] => [p(anneau(0.11, 0.035, 10), c, [-0.12, y, 0], [1, 0.7, 1], [0.2, 0.3, 0.35]), p(anneau(0.11, 0.035, 10), c, [0.12, y, 0], [1, 0.7, 1], [0.2, -0.3, -0.35]), p(boule(1), c, [0, y - 0.03, 0.01], 0.055)]

const OBJETS: Record<MotObjet, Record<Genre, () => G>> = {
  fleur: {
    vrai: () => unir([...tigee(ROUGE, 0, 0, 0.78, 0.34, 0.95), p(boule(0), FL(1.8), [0.2, 0.2, 0.05], [0.2, 0.03, 0.09], [0, 0.3, 0.6]), p(boule(0), FL(1.4), [-0.2, 0.26, 0.05], [0.2, 0.03, 0.09], [0, -0.3, -0.6])]),
    plante: () => {
      const l: G[] = [tailler([p(boule(1), FL(1), [0, 0.1, 0], [0.5, 0.16, 0.36])], 160, 4, 0.05)], c = [ROUGE, JAUNE, BLANC, ROSE, ORANGE, BLEU]
      ;[[0, 0, 0.72, 0.17], [-0.24, 0.08, 0.54, 0.14], [0.25, 0.06, 0.58, 0.14], [-0.4, 0.14, 0.36, 0.11], [0.42, 0.14, 0.38, 0.11], [0.1, 0.22, 0.4, 0.12], [-0.13, 0.25, 0.33, 0.11], [0.28, 0.28, 0.25, 0.09]].forEach(([x, z, h, r], i) => l.push(...tigee(c[i % 6], x, z, h, r, 0.75)))
      return unir(l)
    },
  },
  eau: {
    // Une grosse goutte qui sourit au soleil, et sa flaque.
    vrai: () => {
      const g = new SphereGeometry(1, 14, 12), P = g.attributes.position
      for (let i = 0; i < P.count; i++) { const y = P.getY(i), k = Math.sin(Math.acos(Math.min(1, Math.max(-1, y))) / 2) ** 1.7 * 1.25; P.setXYZ(i, P.getX(i) * k, y > 0 ? y * 1.45 : y * 0.9, P.getZ(i) * k) }
      return unir([p(g, '#5BA7C9', [0, 0.4, 0], [0.36, 0.42, 0.36]), p(boule(1), BLANC, [-0.17, 0.42, 0.23], [0.04, 0.085, 0.02], [0.1, -0.6, -0.25]), p(boule(1), BLANC, [-0.2, 0.27, 0.24], [0.026, 0.03, 0.016]),
        p(cyl(0.46, 0.44, 0.03, 16), '#7DB8D2', [0, 0.015, 0], [1, 1, 0.65]), p(cyl(0.34, 0.33, 0.035, 14), '#A9D6E8', [0.02, 0.018, 0.02], [1, 1, 0.6])])
    },
    plante: () => {
      const r = hasard(8), l: G[] = [p(cyl(0.6, 0.56, 0.05, 18), ton('eau', 1.2), [0, 0.045, 0], [1, 1, 0.72]), p(cyl(0.4, 0.38, 0.052, 16), ton('eau', 2), [-0.04, 0.047, 0.02], [1, 1, 0.66])]
      for (let i = 0; i < 20; i++) { const a = (i / 20) * 6.283, k = 0.07 + r() * 0.05; l.push(p(new IcosahedronGeometry(1, 0), ton('pierre', 1 + r() * 1.6), [Math.cos(a) * 0.62, 0.045, Math.sin(a) * 0.45], [k * 1.2, k * 0.8, k], [r(), r() * 6, 0])) }
      for (const [x, z, k] of [[-0.2, 0.12, 0.13], [0.22, 0.16, 0.11], [0.05, -0.12, 0.1]]) l.push(p(new CylinderGeometry(k, k, 0.012, 9, 1, false, 0.3, 5.7), FL(1.9), [x, 0.08, z]))
      l.push(...corolle(ROSE, [-0.2, 0.11, 0.12], 0.1, 0.25, 7), ...corolle(BLANC, [0.22, 0.1, 0.16], 0.075, 0.25, 7))
      for (let i = 0; i < 8; i++) { const x = 0.28 + r() * 0.24, z = -0.3 + r() * 0.14, h = 0.42 + r() * 0.36; l.push(p(tube([[x, 0, z], [x, h * 0.6, z], [x + (r() - 0.5) * 0.12, h, z]], 0.01, 5), FL(1.2 + r()))); if (i % 2) l.push(p(cyl(0.024, 0.024, 0.12, 6), BO(0.8), [x + 0.01, h, z])) }
      // Un petit jet d'eau, au milieu.
      for (let i = 0; i < 7; i++) { const a = i * 0.9, k = i / 6; l.push(p(boule(0), '#CDE9F3', [-0.02 + Math.cos(a) * 0.1 * k, 0.16 + (1 - k) * 0.3, -0.02 + Math.sin(a) * 0.08 * k], [0.022, 0.034, 0.022])) }
      return unir(l)
    },
  },
  cheval: { vrai: () => bete('cheval'), plante: () => beteVerte('cheval') },
  âne: { vrai: () => bete('âne'), plante: () => beteVerte('âne') },
  chien: { vrai: () => bete('chien'), plante: () => beteVerte('chien') },
  ballon: {
    vrai: () => unir([...BALLONS.flatMap(([c, o, r]) => ballonGonfle(c, o, r, [0, 0.12, 0.02])), p(cyl(0.07, 0.05, 0.12, 8), BO(1.6), [0, 0.06, 0.02])]),
    // Les ballons sont des fruits légers : ils tirent vers le haut, au bout de leur tige.
    plante: () => arbreA((i) => ballonGonfle([ROUGE, JAUNE, BLEU, ORANGE, ROSE][i], [0, 0.3, 0], 0.125, [0, 0, 0]), [[-0.42, 1.02, 0.1], [0.44, 1.04, 0.1], [0, 1.12, 0.14], [-0.2, 0.82, 0.24], [0.22, 0.84, 0.24]]),
  },
  bateau: {
    vrai: () => unir([...coque(ROUGE, CREME), p(cyl(0.022, 0.016, 0.86, 7), BO(1.6), [0.02, 0.7, 0]), p(decoupe([[0.05, 0.02], [0.44, 0.06], [0.05, 0.7]], 0.014), BLANC, [0, 0.4, 0]), p(decoupe([[-0.01, 0.06], [-0.34, 0.1], [-0.01, 0.58]], 0.014), JAUNE, [0, 0.4, 0]), p(decoupe([[0.02, 0], [0.18, 0.05], [0.02, 0.1]], 0.012), ROUGE, [0, 1.06, 0])]),
    // Une coque de feuilles, un mât qui a gardé ses branches, des voiles en pétales.
    plante: () => unir([tailler(coque(FL(1), FL(2)).slice(0, 2), 330, 6, 0.045), p(cyl(1, 1, 0.03, 14), ton('terre', 1.4), [0, 0.3, 0], [0.48, 1, 0.19]), p(tube([[0.02, 0.28, 0], [0, 0.7, 0], [0.03, 1.14, 0]], 0.024, 7), BO(1.4)),
      p(decoupe([[0.06, 0.02], [0.28, -0.02], [0.44, 0.1], [0.36, 0.34], [0.05, 0.72]], 0.02), '#F6E3DF', [0, 0.42, 0]), p(decoupe([[-0.02, 0.08], [-0.2, 0.03], [-0.35, 0.14], [-0.24, 0.34], [-0.02, 0.6]], 0.02), ROSE, [0, 0.42, 0]),
      ...corolle(JAUNE, [0.03, 1.15, 0], 0.09, 1, 5, ORANGE), ...[[-0.3, 0.36, 0.2], [-0.05, 0.31, 0.24], [0.22, 0.33, 0.22]].flatMap((o, i) => corolle([ROUGE, BLANC, ROUGE][i], o as V3, 0.06, 1.2, 5))]),
  },
  vacances: {
    vrai: () => unir([p(boule(2), ton('sable', 2.2), [0, 0.0, 0], [0.62, 0.13, 0.42]), p(cyl(0.74, 0.72, 0.03, 20), ton('eau', 2), [0, 0.012, 0], [1, 1, 0.68]), ...bouger(palmier(0.86), [-0.2, 0.08, -0.05]), ...parasol(0.24, 0.02, 0.52, 0.27), p(boite(0.3, 0.016, 0.15), BLEU, [0.2, 0.125, 0.17], 1, [0.2, 0.2, -0.12]), p(boule(1), ROUGE, [-0.08, 0.17, 0.24], 0.055), p(boule(1), BLANC, [-0.07, 0.18, 0.26], 0.043)]),
    plante: () => unir([...palmier(0.98, -0.12), ...parasol(0.3, 0.14, 0.44, 0.23), p(cyl(0.5, 0.44, 0.05, 14), ton('sable', 2), [0.05, 0.02, 0.05], [1, 1, 0.7]), ...tigee(JAUNE, -0.34, 0.2, 0.24, 0.08), ...tigee(ORANGE, 0.04, 0.27, 0.2, 0.07)]),
  },
  auto: {
    vrai: () => unir([p(decoupe(CARROSSERIE, 0.42), JAUNE), ...VITRES.map((v) => p(decoupe(v, 0.44), '#CFE6EC')), ...[-0.31, 0.32].flatMap((x) => [...roue(x, 0.15, 0.2, 0.15, NOIR, CREME), ...roue(x, 0.15, -0.2, 0.15, NOIR, CREME)]), p(boule(1), BLANC, [0.53, 0.33, 0.13], [0.03, 0.05, 0.05]), p(boule(1), BLANC, [0.53, 0.33, -0.13], [0.03, 0.05, 0.05]), p(boite(0.09, 0.022, 0.43), CREME, [0.52, 0.21, 0]), p(boite(0.06, 0.018, 0.43), CREME, [-0.52, 0.21, 0]), p(boite(0.09, 0.02, 0.02), NOIR, [0.08, 0.42, 0.215])]),
    plante: () => unir([tailler([p(decoupe(CARROSSERIE, 0.4), FL(1))], 520, 12, 0.045), ...VITRES.flatMap((v) => [p(decoupe(v, 0.46), '#BCD9D6')]), ...[-0.31, 0.32].flatMap((x) => [...citrouille(x, 0.16, 0.22, 0.16), ...citrouille(x, 0.16, -0.22, 0.16)]), ...corolle(JAUNE, [0.56, 0.33, 0.13], 0.075, 0, 7, ORANGE), ...corolle(BLANC, [0.42, 0.45, 0.12], 0.06, 0.8, 5), ...corolle(ROSE, [-0.1, 0.42, 0.22], 0.06, 1.4, 5), ...corolle(ROSE, [0.0, 0.78, 0.1], 0.07, 0.7, 5)]),
  },
  lunettes: {
    vrai: () => unir(bouger(verres(ROUGE), [0, 0.45, 0.18], 1.05, [0.08, 0, 0])),
    plante: () => arbreA((i) => [...bouger(verres([ROUGE, BLEU, JAUNE, ORANGE, ROUGE][i], 0.44), [0, -0.09, 0], 1, [0, ((i % 3) - 1) * 0.25, ((i % 2) - 0.5) * 0.2]), p(cyl(0.006, 0.006, 0.08, 4), FL(1), [0, -0.01, 0])]),
  },
  cadeau: {
    vrai: () => unir([p(boite(0.7, 0.5, 0.6), BLEU, [0, 0.25, 0]), p(boite(0.76, 0.14, 0.66), '#6BA6CB', [0, 0.55, 0]), p(boite(0.13, 0.64, 0.67), JAUNE, [0, 0.315, 0]), p(boite(0.77, 0.145, 0.13), JAUNE, [0, 0.552, 0]), p(boite(0.71, 0.49, 0.13), JAUNE, [0, 0.25, 0]), ...bouger(NOEUD(JAUNE, 0.72), [0, 0, 0], 1.02)]),
    // Une haie carrée ; le ruban est une guirlande de fleurs.
    plante: () => {
      const l: G[] = [tailler([p(boite(0.68, 0.5, 0.56), FL(1), [0, 0.26, 0]), p(boite(0.75, 0.13, 0.63), FL(1), [0, 0.56, 0])], 480, 21, 0.048)]
      for (let i = 0; i < 6; i++) l.push(...corolle(i % 2 ? ROUGE : ROSE, [0, 0.08 + i * 0.1, 0.33], 0.062, 1.5, 5))
      for (let i = 0; i < 7; i++) if (i !== 3) l.push(...corolle(i % 2 ? ROSE : ROUGE, [-0.33 + i * 0.11, 0.65, 0.1], 0.06, 0.5, 5))
      l.push(...corolle(JAUNE, [-0.12, 0.74, 0.06], 0.15, 0.9, 7, ORANGE), ...corolle(JAUNE, [0.12, 0.74, 0.06], 0.15, 0.9, 7, ORANGE))
      return unir(l)
    },
  },
  téléphone: {
    // Le vieux téléphone du salon, avec son cadran.
    vrai: () => unir([p(decoupe([[-0.38, 0], [-0.36, 0.1], [-0.2, 0.44], [0.2, 0.44], [0.36, 0.1], [0.38, 0]], 0.4), ROUGE), p(cyl(0.17, 0.17, 0.03, 16), CREME, [0, 0.22, 0.21], 1, [Math.PI / 2, 0, 0]), p(cyl(0.065, 0.065, 0.04, 10), ROUGE, [0, 0.22, 0.216], 1, [Math.PI / 2, 0, 0]),
      ...Array.from({ length: 9 }, (_, i) => p(cyl(0.021, 0.021, 0.036, 7), NOIR, [Math.cos(i * 0.6 + 0.6) * 0.115, 0.22 + Math.sin(i * 0.6 + 0.6) * 0.115, 0.216], 1, [Math.PI / 2, 0, 0])),
      p(boite(0.08, 0.09, 0.24), ROUGE, [-0.13, 0.48, 0]), p(boite(0.08, 0.09, 0.24), ROUGE, [0.13, 0.48, 0]), ...bouger(combine(ROUGE, 1.25), [0, 0.56, 0]),
      p(tube(Array.from({ length: 40 }, (_, i): V3 => [-0.4 - 0.1 * Math.sin((i / 39) * 3.14) + 0.03 * Math.cos(i * 1.6), 0.46 - (i / 39) * 0.42, 0.03 * Math.sin(i * 1.6)]), 0.009, 90), NOIR)]),
    plante: () => arbreA((i) => [...bouger(combine([ROUGE, JAUNE, BLEU, CREME, ORANGE][i], 0.42), [0, -0.17, 0], 1, [0, ((i % 3) - 1) * 0.4, ((i % 2) - 0.5) * 0.5]), p(tube(Array.from({ length: 16 }, (_, k): V3 => [0.016 * Math.cos(k * 1.6), -0.12 + k * 0.009, 0.016 * Math.sin(k * 1.6)]), 0.005, 32), FL(1.2))]),
  },
  lit: {
    vrai: () => unir([...bois_de_lit(BO(1.8), BO(1.4)), p(boite(1.0, 0.14, 0.56), BLANC, [0, 0.36, 0]), p(boite(0.68, 0.17, 0.62), BLEU, [0.16, 0.36, 0]), p(boite(0.12, 0.185, 0.63), CREME, [-0.17, 0.362, 0]), ...[0.02, 0.2, 0.38].flatMap((x) => [p(boule(0), JAUNE, [x, 0.45, 0.15], [0.03, 0.012, 0.03]), p(boule(0), JAUNE, [x + 0.08, 0.45, -0.1], [0.03, 0.012, 0.03]), p(boule(0), JAUNE, [x + 0.04, 0.34, 0.31], [0.03, 0.03, 0.012])]), p(boule(1), BLANC, [-0.36, 0.47, 0], [0.11, 0.07, 0.22])]),
    // Le lit de verdure : une tête de haie, un oreiller de mousse, un couvre-lit tout en fleurs.
    plante: () => {
      const r = hasard(31), l: G[] = [tailler([...bois_de_lit(FL(1), FL(1)), p(boite(1.0, 0.13, 0.56), FL(1), [0, 0.35, 0])], 520, 17, 0.045), p(boule(1), '#EDE7CF', [-0.34, 0.46, 0], [0.12, 0.08, 0.23])]
      for (let i = 0; i < 5; i++) for (let k = 0; k < 4; k++) l.push(...corolle([ROUGE, JAUNE, BLANC, ROSE][(i + k * 3) % 4], [-0.12 + i * 0.13 + (r() - 0.5) * 0.03, 0.44, -0.2 + k * 0.14], 0.062, 0.25, 5, (i + k * 3) % 4 === 1 ? ORANGE : JAUNE))
      return unir(l)
    },
  },
}

const FORMES = new Map<string, G>()
const MATIERE = new MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.85 })
/** L'objet du mot : un maillage neuf (la forme, elle, n'est fabriquée qu'une fois). */
export function objetDuMot(mot: MotObjet, genre: Genre = 'vrai'): Mesh {
  const cle = `${genre}|${mot}`
  let g = FORMES.get(cle)
  if (!g) { g = OBJETS[mot][genre](); g.computeVertexNormals(); FORMES.set(cle, g) }
  const m = new Mesh(g, MATIERE)
  m.name = `mot.${mot}`
  m.castShadow = m.receiveShadow = true
  return m
}

// ─── L'image d'un mot (une carte à toucher) ──────────────────────────────────────────────────────────────────────
const IMAGES = new Map<string, string>()
/** Les images demandées, photographiées ensemble par un petit rendu à part, qui est rendu aussitôt après (un téléphone n'en
 *  supporte pas beaucoup). Gardées ensuite. */
export function images(mots: readonly MotObjet[], genre: Genre = 'vrai', cote = 320): string[] {
  const manque = mots.filter((m) => !IMAGES.has(`${genre}|${m}`))
  if (manque.length) {
    const R = new WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true })
    R.setSize(cote, cote, false)
    const s = new Scene(), cam = new PerspectiveCamera(26, 1, 0.1, 20), jour = new DirectionalLight('#FFF3DC', 2.6)
    jour.position.set(-2, 4, 3.5)
    s.add(new AmbientLight('#DCE9F2', 1.7), jour)
    for (const m of manque) {
      const o = new Group()
      o.add(objetDuMot(m, genre))
      o.rotation.y = -0.38
      s.add(o)
      o.updateMatrixWorld(true)
      const b = new Box3().setFromObject(o), c = b.getCenter(new Vector3()), t = b.getSize(new Vector3())
      const d = Math.max(t.x, t.y * 1.05) / 2 / Math.tan((13 * Math.PI) / 180) + t.z * 0.4
      cam.position.set(c.x, c.y + d * 0.26, c.z + d * 1.06)
      cam.lookAt(c)
      R.render(s, cam)
      IMAGES.set(`${genre}|${m}`, R.domElement.toDataURL('image/png'))
      s.remove(o)
    }
    R.dispose()
    R.forceContextLoss()
  }
  return mots.map((m) => IMAGES.get(`${genre}|${m}`)!)
}
