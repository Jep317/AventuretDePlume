// Les petits détails de la nature (21/12, Jérémie aux grottes : « le secret, c'est peut-être juste de rajouter plein de
// petits détails : des petits buissons de formes différentes, des petits amas de cailloux […] tout en texture, ce
// n'est pas très pertinent ni très réussi »). La charte des matières (README § 9) le disait : le détail vient de la
// FORME. Ici, des formes variées, petites et nombreuses, semées sur un terrain (relief.ts) :
//   - arbustes(liste, h)     : cinq sortes de petits buissons (boule, touffe haute, coussin bas, buisson fleuri, genêt) ;
//   - amas(liste, h)         : des tas de 3 à 8 cailloux de tailles et de formes différentes, parfois moussus ;
//   - arbrisseaux(liste, h)  : de jeunes arbres détaillés (tronc, branches, plusieurs touffes) et de jeunes sapins ;
//   - boisMort(liste, h)     : des branches tombées et des bûches couchées ;
//   - fleurettes(liste, h)   : de petites taches de fleurs sauvages dans l'herbe.
// Chaque sorte est UNE forme répétée (InstancedMesh) : des centaines d'éléments coûtent quelques appels de dessin.
// Sur un terrain à grand pas, donner surMaillage(h, zone) (relief.ts) au lieu de h. Les couleurs viennent de la palette (src/matieres.ts). Une entrée de liste : [x, z, taille] ; la forme exacte
// (sorte, rotation, couleur) est tirée de la position : la même liste redonne la même image.
import { BufferAttribute, BufferGeometry, Color, ConeGeometry, CylinderGeometry, DodecahedronGeometry, Group, IcosahedronGeometry, InstancedMesh, Matrix4, MeshStandardMaterial, Object3D, Quaternion, Vector3 } from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { ton, type Famille } from './matieres'
import type { Hauteur } from './relief'

type Liste = [number, number, number][]
/** Un nombre de 0 à 1, toujours le même pour (x, z, k). */
function hasard(x: number, z: number, k: number): number {
  let n = (Math.round(x * 97) * 374761393 + Math.round(z * 89) * 668265263 + k * 2147483647) | 0
  n = Math.imul(n ^ (n >>> 13), 1274126177)
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296
}

// ─── Fabriquer une forme à plusieurs couleurs ────────────────────────────────────────────────────
/** Une pièce : une géométrie de three, déplacée, teintée d'une seule couleur. */
function piece(g: BufferGeometry, c: Color, [x, y, z]: number[] = [0, 0, 0], [sx, sy, sz]: number[] = [1, 1, 1], ry = 0, rz = 0): BufferGeometry {
  const p = g.index ? g.toNonIndexed() : g
  p.deleteAttribute('uv')
  p.scale(sx, sy, sz); p.rotateZ(rz); p.rotateY(ry); p.translate(x, y, z)
  const n = p.attributes.position.count, col = new Float32Array(n * 3)
  for (let i = 0; i < n; i++) col.set([c.r, c.g, c.b], i * 3)
  p.setAttribute('color', new BufferAttribute(col, 3))
  return p
}
const boule = (r = 1) => new IcosahedronGeometry(r, 0)
const caillou = (r = 1) => new DodecahedronGeometry(r, 0)
const tige = (r0: number, r1: number, h: number) => { const g = new CylinderGeometry(r1, r0, h, 5); g.translate(0, h / 2, 0); return g }
const cone = (r: number, h: number, n = 6) => { const g = new ConeGeometry(r, h, n); g.translate(0, h / 2, 0); return g }

/** Des copies d'une forme posées sur le terrain ; `pose(i, [x, z, t])` rend [enfoncement, échelle x, y, z]. */
function semis(forme: BufferGeometry, liste: Liste, h: Hauteur, pose: (e: [number, number, number]) => [number, number, number, number], ombre = true): InstancedMesh {
  forme.computeVertexNormals()
  const m = new InstancedMesh(forme, new MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.9 }), Math.max(1, liste.length))
  m.count = liste.length
  const M = new Matrix4(), q = new Quaternion(), Y = new Vector3(0, 1, 0), c = new Color()
  liste.forEach((e, i) => {
    const [x, z] = e, [bas, sx, sy, sz] = pose(e)
    // sur une pente, le côté bas flotterait : on enfonce d'autant (la moitié de la largeur fois la pente)
    const pente = Math.hypot(h(x + 0.3, z) - h(x - 0.3, z), h(x, z + 0.3) - h(x, z - 0.3)) / 0.6
    q.setFromAxisAngle(Y, hasard(x, z, 1) * 6.283)
    M.compose(new Vector3(x, h(x, z) - bas - Math.min(pente, 1.2) * 0.3 * Math.max(sx, sz), z), q, new Vector3(sx, sy, sz))
    m.setMatrixAt(i, M)
    m.setColorAt(i, c.setScalar(0.9 + hasard(x, z, 2) * 0.2))     // un peu plus clair ou plus sombre (blanc = la couleur de la forme)
  })
  m.castShadow = ombre
  m.receiveShadow = true
  return m
}
/** Répartit une liste entre n sortes, selon la position. */
function trier(liste: Liste, n: number, k = 7): Liste[] {
  const out: Liste[] = Array.from({ length: n }, () => [])
  for (const e of liste) out[Math.min(n - 1, Math.floor(hasard(e[0], e[1], k) * n))].push(e)
  return out
}

// ─── Arbustes ────────────────────────────────────────────────────────────────────────────────────
function sortesArbustes(): BufferGeometry[] {
  const F = (k: number) => ton('feuillage', k), H = (k: number) => ton('herbe', k), B = (k: number) => ton('bois', k)
  // 1. une boule faite de 4 à 5 touffes inégales
  const a = mergeGeometries([
    piece(boule(), F(1.2), [0, 0.32, 0], [0.42, 0.34, 0.4]), piece(boule(), F(1.8), [0.25, 0.42, 0.1], [0.26, 0.24, 0.26]),
    piece(boule(), F(1.0), [-0.24, 0.25, 0.12], [0.28, 0.24, 0.3]), piece(boule(), F(2.2), [0.05, 0.55, -0.15], [0.22, 0.2, 0.22]),
    piece(boule(), F(1.5), [0.1, 0.2, -0.3], [0.24, 0.2, 0.22]),
  ])
  // 2. une touffe haute et étroite (des pointes qui montent)
  const pointes = [0, 1, 2, 3, 4, 5, 6].map((i) => piece(cone(0.12, 0.7 + (i % 3) * 0.2, 5), F(1 + (i % 3) * 0.5), [Math.cos(i * 2.4) * 0.12, 0, Math.sin(i * 2.4) * 0.12], [1, 1, 1], 0, ((i % 3) - 1) * 0.25))
  const b = mergeGeometries([...pointes, piece(boule(), F(0.8), [0, 0.12, 0], [0.25, 0.15, 0.25])])
  // 3. un coussin bas et large, posé comme une mousse
  const c = mergeGeometries([
    piece(boule(), H(1.2), [0, 0.08, 0], [0.55, 0.16, 0.45]), piece(boule(), H(1.8), [0.3, 0.12, 0.15], [0.3, 0.13, 0.28]),
    piece(boule(), H(0.9), [-0.3, 0.1, -0.12], [0.32, 0.12, 0.3]),
  ])
  // 4. un buisson à fleurs (églantier) : des touffes et des points de couleur
  const fl = [0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => { const a = i * 2.1, r = 0.3 + (i % 3) * 0.06; return piece(boule(0.05), ton('fleur', i % 2 ? 2 : 3), [Math.cos(a) * r, 0.3 + (i % 4) * 0.08, Math.sin(a) * r]) })
  const d = mergeGeometries([piece(boule(), F(1.4), [0, 0.3, 0], [0.38, 0.3, 0.36]), piece(boule(), F(2), [0.2, 0.42, 0.1], [0.22, 0.2, 0.22]), ...fl])
  // 5. un genêt : des tiges fines vert sombre, un peu de jaune au bout
  const g = mergeGeometries([0, 1, 2, 3, 4, 5, 6, 7].flatMap((i) => {
    const rz = ((i % 4) - 1.5) * 0.28, ry = i * 0.8, l = 0.6 + (i % 3) * 0.15
    return [piece(tige(0.018, 0.01, l), H(0.6), [0, 0, 0], [1, 1, 1], ry, rz), piece(boule(0.035), ton('fleur', 1), [-Math.sin(rz) * l * Math.cos(ry), Math.cos(rz) * l, Math.sin(rz) * l * Math.sin(ry)])]
  }).concat([piece(tige(0.04, 0.03, 0.12), B(1), [0, 0, 0])]))
  return [a, b, c, d, g]
}
/** Cinq sortes de petits buissons ; taille ≈ 1 pour un buisson à hauteur de genou de Plume. */
export function arbustes(liste: Liste, h: Hauteur): Group {
  const g = new Group(), sortes = sortesArbustes(), parts = trier(liste, sortes.length)
  sortes.forEach((s, k) => g.add(semis(s, parts[k], h, ([x, z, t]) => { const v = 0.8 + hasard(x, z, 3) * 0.5; return [0.04 * t, t * v, t * (0.8 + hasard(x, z, 4) * 0.5), t * v] })))
  return g
}

// ─── Amas de cailloux ────────────────────────────────────────────────────────────────────────────
function sortesAmas(): BufferGeometry[] {
  const P = (k: number) => ton('pierre', k), mousse = ton('herbe', 0.9)
  const tas = (n: number, graine: number, moussu: boolean) => {
    const parts: BufferGeometry[] = []
    for (let i = 0; i < n; i++) {
      const a = hasard(i, graine, 1) * 6.28, d = i === 0 ? 0 : 0.18 + hasard(i, graine, 2) * 0.35
      const r = i === 0 ? 0.3 : 0.07 + hasard(i, graine, 3) * 0.17
      const forme = i % 3 === 1 ? boule(1) : caillou(1)
      parts.push(piece(forme, P(1 + hasard(i, graine, 4) * 1.4), [Math.cos(a) * d, r * 0.45, Math.sin(a) * d], [r * (1 + hasard(i, graine, 5) * 0.6), r * (0.55 + hasard(i, graine, 6) * 0.4), r], hasard(i, graine, 7) * 6))
      if (moussu && i === 0) parts.push(piece(boule(1), mousse, [0.04, r * 0.85, -0.02], [r * 0.75, r * 0.2, r * 0.7]))
    }
    return mergeGeometries(parts)
  }
  // des tas de trois, cinq, huit pierres ; deux avec de la mousse sur la plus grosse ; un éboulis plat
  const eboulis = mergeGeometries([0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((i) => piece(caillou(1), P(1.2 + hasard(i, 9, 1) * 1.3), [(hasard(i, 9, 2) - 0.5) * 1.1, 0.03, (hasard(i, 9, 3) - 0.5) * 0.7], [0.08 + hasard(i, 9, 4) * 0.1, 0.05, 0.07 + hasard(i, 9, 5) * 0.08], i)))
  return [tas(3, 1, false), tas(5, 2, true), tas(8, 3, false), tas(4, 4, true), eboulis]
}
/** Des tas de cailloux variés ; taille ≈ 1 pour un tas dont la plus grosse pierre arrive au genou de Plume. */
export function amas(liste: Liste, h: Hauteur): Group {
  const g = new Group(), sortes = sortesAmas(), parts = trier(liste, sortes.length, 11)
  sortes.forEach((s, k) => g.add(semis(s, parts[k], h, ([x, z, t]) => [0.05 * t, t * (0.85 + hasard(x, z, 5) * 0.3), t, t * (0.85 + hasard(x, z, 6) * 0.3)])))
  return g
}

// ─── Jeunes arbres ───────────────────────────────────────────────────────────────────────────────
function sortesArbrisseaux(): BufferGeometry[] {
  const F = (k: number) => ton('feuillage', k), B = (k: number) => ton('bois', k), S = (k: number) => ton('sapin', k)
  // un jeune feuillu : tronc, deux branches, six touffes à des hauteurs différentes
  const feuillu = (graine: number) => {
    const parts = [piece(tige(0.06, 0.035, 1.3), B(1.4))]
    for (let i = 0; i < 2; i++) parts.push(piece(tige(0.025, 0.015, 0.5), B(1.2), [0, 0.8 + i * 0.2, 0], [1, 1, 1], i * 3.1 + graine, 0.8))
    for (let i = 0; i < 6; i++) {
      const a = i * 1.9 + graine, d = i === 0 ? 0 : 0.28, y = 1.35 + (i === 0 ? 0.15 : hasard(i, graine, 1) * 0.35 - 0.1)
      const r = i === 0 ? 0.45 : 0.25 + hasard(i, graine, 2) * 0.12
      parts.push(piece(boule(), F(1 + hasard(i, graine, 3) * 1.3), [Math.cos(a) * d, y, Math.sin(a) * d], [r, r * 0.85, r]))
    }
    return mergeGeometries(parts)
  }
  // un jeune sapin : quatre étages qui s'écartent, un peu de travers
  const sapin = mergeGeometries([piece(tige(0.05, 0.04, 0.4), B(1)), ...[0, 1, 2, 3].map((i) => piece(cone(0.55 - i * 0.11, 0.75 - i * 0.08, 7), S(1 + i * 0.4), [0.02 * i, 0.3 + i * 0.38, 0], [1, 1, 1], i * 0.5))])
  // un arbre mince en fuseau (comme un peuplier, un cyprès)
  const fuseau = mergeGeometries([piece(tige(0.05, 0.03, 0.6), B(1.2)), piece(boule(), F(0.9), [0, 1.3, 0], [0.32, 0.9, 0.32]), piece(boule(), F(1.6), [0.08, 1.75, 0.05], [0.22, 0.5, 0.22])])
  return [feuillu(0), feuillu(2.3), sapin, fuseau]
}
/** De jeunes arbres détaillés (≈ 2 m pour une taille 1) : deux feuillus, un sapin, un arbre en fuseau. */
export function arbrisseaux(liste: Liste, h: Hauteur): Group {
  const g = new Group(), sortes = sortesArbrisseaux(), parts = trier(liste, sortes.length, 13)
  sortes.forEach((s, k) => g.add(semis(s, parts[k], h, ([x, z, t]) => { const v = t * (0.85 + hasard(x, z, 7) * 0.35); return [0.05, v, t * (0.85 + hasard(x, z, 8) * 0.4), v] })))
  return g
}

// ─── Bois mort ───────────────────────────────────────────────────────────────────────────────────
function sortesBois(): BufferGeometry[] {
  const B = (k: number) => ton('bois', k), cerne = ton('planche', 2.6), mousse = ton('herbe', 1)
  const buche = (l: number) => { const g = new CylinderGeometry(0.11, 0.12, l, 7); g.rotateZ(Math.PI / 2); g.translate(0, 0.1, 0); return g }
  const bout = (x: number) => { const g = new CylinderGeometry(0.1, 0.1, 0.01, 7); g.rotateZ(Math.PI / 2); g.translate(x, 0.1, 0); return g }
  const tronc = mergeGeometries([piece(buche(1.2), B(1.3)), piece(bout(0.6), cerne), piece(bout(-0.6), cerne), piece(boule(), mousse, [0.1, 0.2, 0], [0.3, 0.05, 0.09]),
    piece(tige(0.03, 0.015, 0.4), B(1), [0.25, 0.15, 0], [1, 1, 1], 0.5, -0.9)])
  const branche = mergeGeometries([piece(tige(0.03, 0.012, 1.1), B(1.6), [0, 0.03, 0], [1, 1, 1], 0, Math.PI / 2 - 0.05),
    piece(tige(0.015, 0.008, 0.4), B(1.4), [-0.35, 0.03, 0], [1, 1, 1], 0.7, 1.2), piece(tige(0.015, 0.008, 0.35), B(1.8), [-0.65, 0.03, 0], [1, 1, 1], -0.8, 1.1)])
  const fagot = mergeGeometries([0, 1, 2, 3, 4].map((i) => piece(tige(0.02, 0.012, 0.8 + (i % 2) * 0.2), B(1 + (i % 3) * 0.4), [-0.4, 0.03 + (i % 2) * 0.03, (i - 2) * 0.04], [1, 1, 1], (i - 2) * 0.12, Math.PI / 2)))
  return [tronc, branche, fagot]
}
/** Des branches tombées, des bûches couchées (moussues), de petits tas de brindilles. */
export function boisMort(liste: Liste, h: Hauteur): Group {
  const g = new Group(), sortes = sortesBois(), parts = trier(liste, sortes.length, 17)
  sortes.forEach((s, k) => g.add(semis(s, parts[k], h, ([, , t]) => [0.04 * t, t, t, t])))
  return g
}

// ─── Fleurettes ──────────────────────────────────────────────────────────────────────────────────
/** De petites taches de fleurs sauvages (une dizaine de points sur des tiges courtes) ; trois couleurs de la palette. */
export function fleurettes(liste: Liste, h: Hauteur, couleurs: number[] = [2, 1, 3]): Group {
  const g = new Group(), parts = trier(liste, couleurs.length, 19)
  couleurs.forEach((k, j) => {
    const pts = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].flatMap((i) => {
      const a = i * 2.39, d = 0.05 + (i % 5) * 0.045, y = 0.08 + (i % 3) * 0.03
      return [piece(tige(0.004, 0.003, y), ton('herbe', 1.3), [Math.cos(a) * d, 0, Math.sin(a) * d]), piece(boule(0.022), ton('fleur', k), [Math.cos(a) * d, y, Math.sin(a) * d])]
    })
    g.add(semis(mergeGeometries(pts), parts[j], h, ([, , t]) => [0.01, t, t, t], false))
  })
  return g
}

/** Pour les pages qui veulent tout d'un coup : un groupe qui contient chaque sorte demandée. */
export function nature(o: { arbustes?: Liste; amas?: Liste; arbrisseaux?: Liste; bois?: Liste; fleurettes?: Liste }, h: Hauteur): Object3D {
  const g = new Group()
  if (o.arbustes?.length) g.add(arbustes(o.arbustes, h))
  if (o.amas?.length) g.add(amas(o.amas, h))
  if (o.arbrisseaux?.length) g.add(arbrisseaux(o.arbrisseaux, h))
  if (o.bois?.length) g.add(boisMort(o.bois, h))
  if (o.fleurettes?.length) g.add(fleurettes(o.fleurettes, h))
  return g
}
export type { Famille }
