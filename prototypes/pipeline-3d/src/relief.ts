// Le relief d'un lieu en plein air (lot PC du pont, 21/12). Demande de Jérémie : « pas toujours de grandes
// plaines plates » ; on est sur une île : des niveaux différents au premier plan et derrière, entre les rives,
// des collines, des montagnes et la mer visibles au loin. Le terrain n'est pas fabriqué par l'atelier (trop
// grand, une seule forme) : la page le tire d'une fonction hauteur(x, z) et d'une fonction de teinte, en
// facettes (même style que les arbres et les objets). Communs :
//   - terrain(f, zone)  : un maillage en relief, couleurs par sommet, ombres reçues ;
//   - bruit(x, z)       : un bruit doux et déterministe (0 à 1) pour les bosses et les taches ;
//   - rochers(liste)    : des rochers posés sur le terrain (une seule forme répétée), à facettes ou lisses ;
//   - bosquet(liste)    : une forêt lointaine de sapins simples (une seule forme répétée), pour les pentes au loin.
// Un lieu garde sa forme dans son propre fichier (src/riviere-relief.ts pour la rive ouest).
import { BufferAttribute, BufferGeometry, CatmullRomCurve3, Color, ConeGeometry, DodecahedronGeometry, DoubleSide, IcosahedronGeometry, InstancedMesh, Matrix4, Mesh, MeshStandardMaterial, Quaternion, Vector3 } from 'three'
import { mergeGeometries, mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

export type Hauteur = (x: number, z: number) => number
/** La couleur d'un point : sa position, sa pente (0 plat, 1 à 45°, plus raide au-delà) et un bruit (0 à 1). */
type Teinte = (x: number, y: number, z: number, pente: number, n: number) => string | Color
export interface Zone { x0: number; x1: number; z0: number; z1: number; pas: number; /** sous ce cadre, le terrain s'enfonce (un terrain plus fin le couvre) */ trou?: [number, number, number, number]; /** lisse à la lumière : pas de facettes visibles (un sol vu de près, en pente) */ lisse?: boolean | ((x: number, z: number) => boolean) }

// ─── Le bruit ────────────────────────────────────────────────────────────────────────────────────
function h2(i: number, j: number): number {
  let n = (i * 374761393 + j * 668265263) | 0
  n = Math.imul(n ^ (n >>> 13), 1274126177)
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296
}
function valeur(x: number, z: number): number {
  const i = Math.floor(x), j = Math.floor(z), u = x - i, v = z - j
  const s = (t: number) => t * t * (3 - 2 * t)
  const a = h2(i, j), b = h2(i + 1, j), c = h2(i, j + 1), d = h2(i + 1, j + 1)
  return a + (b - a) * s(u) + (c - a) * s(v) + (a - b - c + d) * s(u) * s(v)
}
/** Un bruit doux (trois octaves), de 0 à 1 ; `echelle` : la taille des bosses en mètres. */
export function bruit(x: number, z: number, echelle = 6): number {
  const p = x / echelle, q = z / echelle
  return (valeur(p, q) * 0.57 + valeur(p * 2.1 + 17, q * 2.1 + 5) * 0.29 + valeur(p * 4.3 + 3, q * 4.3 + 31) * 0.14)
}
/** De 0 à 1 entre a et b, en douceur. */
export const doux = (a: number, b: number, x: number): number => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t) }

// ─── Le terrain ──────────────────────────────────────────────────────────────────────────────────
/** L'herbe d'un même pré n'est jamais tout à fait la même : de grandes plages plus jaunes ou plus bleues (11 m), d'autres un peu
 *  plus claires ou plus sombres (4,5 m). Seul le vert bouge ; la terre, la pierre, le sable et la neige restent tels quels. */
export function varierHerbe(c: Color, x: number, z: number): Color {
  const vert = Math.min(1, Math.max(0, (c.g - Math.max(c.r, c.b)) / (0.25 * c.g + 1e-6)))
  if (!vert) return c
  const chaud = (bruit(x + 71, z - 29, 11) - 0.5) * 2 * vert, clair = 1 + (bruit(x - 13, z + 57, 4.5) - 0.5) * 0.45 * vert
  return c.setRGB(c.r * (1 + 0.45 * chaud) * clair, c.g * (1 + 0.08 * chaud) * clair, c.b * (1 - 0.3 * chaud) * clair)
}
/** Un terrain en relief sur une grille, en facettes. La couleur se demande au milieu de chaque triangle ; chaque sommet prend la
 *  moyenne des triangles qui le touchent : deux matières voisines se fondent au lieu de se couper en dents de scie, et les
 *  facettes ne se lisent plus que par la lumière. Ce qui ne se mélange pas : une paroi raide (sur
 *  ses grands triangles, l'herbe du haut coulerait en traînées) et le noir (le fond d'un trou). */
export function terrain(h: Hauteur, teinte: Teinte, z: Zone): Mesh {
  const nx = Math.round((z.x1 - z.x0) / z.pas), nz = Math.round((z.z1 - z.z0) / z.pas)
  const H = (x: number, zz: number) => {
    const y = h(x, zz)
    const t = z.trou
    return t && x > t[0] && x < t[1] && zz > t[2] && zz < t[3] ? y - 6 : y
  }
  const ys = new Float32Array((nx + 1) * (nz + 1))
  for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) ys[j * (nx + 1) + i] = H(z.x0 + i * z.pas, z.z0 + j * z.pas)
  const pos = new Float32Array(nx * nz * 6 * 3), col = new Float32Array(nx * nz * 6 * 3)
  const c = new Color(), somme = new Float32Array((nx + 1) * (nz + 1) * 4), coins = new Uint32Array(nx * nz * 6), seul = new Float32Array(nx * nz * 6)
  let k = 0
  const tri = (a: number[], b: number[], d: number[]) => {
    const mx = (a[0] + b[0] + d[0]) / 3, my = (a[1] + b[1] + d[1]) / 3, mz = (a[2] + b[2] + d[2]) / 3
    // la pente du triangle : sa normale
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = d[0] - a[0], vy = d[1] - a[1], vz = d[2] - a[2]
    const nX = uy * vz - uz * vy, nY = uz * vx - ux * vz, nZ = ux * vy - uy * vx
    const pente = Math.hypot(nX, nZ) / Math.max(1e-6, Math.abs(nY))
    const t = teinte(mx, my, mz, pente, bruit(mx, mz, 2.5))
    varierHerbe(c.set(t as Color), mx, mz)
    const garde = c.r + c.g + c.b < 0.02 ? 1 : doux(1.1, 1.9, pente), w = 1 - garde          // la part de sa couleur qu'il garde pour lui
    for (const p of [a, b, d]) {
      pos.set([p[0], p[1], p[2]], k * 3)
      col.set([c.r, c.g, c.b], k * 3)
      const s = p[3]
      seul[k] = garde
      coins[k++] = s
      somme[s * 4] += c.r * w; somme[s * 4 + 1] += c.g * w; somme[s * 4 + 2] += c.b * w; somme[s * 4 + 3] += w
    }
  }
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    const P = (ii: number, jj: number) => [z.x0 + ii * z.pas, ys[jj * (nx + 1) + ii], z.z0 + jj * z.pas, jj * (nx + 1) + ii]
    const a = P(i, j), b = P(i + 1, j), d = P(i, j + 1), e = P(i + 1, j + 1)
    if ((i + j) % 2) { tri(a, d, b); tri(b, d, e) } else { tri(a, d, e); tri(a, e, b) }
  }
  coins.forEach((s, i) => { if (seul[i] < 1) for (let v = 0; v < 3; v++) col[i * 3 + v] = col[i * 3 + v] * seul[i] + (somme[s * 4 + v] / somme[s * 4 + 3]) * (1 - seul[i]) })
  const g = new BufferGeometry()
  g.setAttribute('position', new BufferAttribute(pos, 3))
  g.setAttribute('color', new BufferAttribute(col, 3))
  const lisse = z.lisse
  if (lisse) {
    // un sol lisse à la lumière (27/12, la pente au-dessus des grottes : « on voit des triangles ») : chaque sommet prend la
    // pente du terrain autour de lui, la lumière glisse d'un triangle à l'autre au lieu de changer à chaque facette
    const nor = new Float32Array(nx * nz * 6 * 3), Y = (i: number, j: number) => ys[Math.min(nz, Math.max(0, j)) * (nx + 1) + Math.min(nx, Math.max(0, i))]
    coins.forEach((s, i) => {
      const ii = s % (nx + 1), jj = (s - ii) / (nx + 1)
      const dx = Y(ii - 1, jj) - Y(ii + 1, jj), dz = Y(ii, jj - 1) - Y(ii, jj + 1), l = Math.hypot(dx, 2 * z.pas, dz)
      nor.set([dx / l, 2 * z.pas / l, dz / l], i * 3)
    })
    // lisse par endroits : ailleurs, les trois sommets d'un triangle gardent sa normale (les facettes d'avant)
    if (typeof lisse === 'function') {
      const p = (i: number) => new Vector3().fromArray(pos, i * 3)
      for (let i = 0; i < coins.length; i += 3) if (!lisse(pos[i * 3], pos[i * 3 + 2])) { const a = p(i), n = p(i + 1).sub(a).cross(p(i + 2).sub(a)).normalize(); for (let v = 0; v < 3; v++) nor.set([n.x, n.y, n.z], (i + v) * 3) }
    }
    g.setAttribute('normal', new BufferAttribute(nor, 3))
  } else g.computeVertexNormals()
  const m = new Mesh(g, new MeshStandardMaterial({ vertexColors: true, flatShading: !z.lisse, roughness: 0.95 }))
  m.receiveShadow = true
  return m
}

/** Le terrain qui monte derrière une façade de roche (src/roche.ts, `affleurement`), à ajouter à la hauteur du sol : une façade est la
 *  coupe d'une pente, pas une bosse. `ou` : le pied de l'ouverture et son lacet ; `l` : sa demi-largeur (le sol reste à plat dans
 *  la gorge, sur `gorge` mètres) ; `L`, `H` : la demi-largeur et la hauteur de la roche ; `cote` : de combien la pente s'étale sur
 *  les côtés ; `loin` : où elle se perd derrière [de, à]. Raide sous la roche, en pente d'herbe sur les côtés. */
export function talus(x: number, z: number, ou: { x: number; z: number; lacet: number }, o: { l: number; gorge: number; L: number; H: number; cote: number; loin: [number, number] }): number {
  const dx = x - ou.x, dz = z - ou.z, c = Math.cos(ou.lacet), s = Math.sin(ou.lacet), a = Math.abs(dx * c - dz * s), d = -(dx * s + dz * c)
  if (d < 0 || d > o.loin[1] || a > o.L + o.cote) return 0
  const large = doux(0.6 * o.L, 1.3 * o.L, a)
  return o.H * doux(0.25 + 0.3 * large, 1.3 + 1.6 * large, d) * (1 - doux(o.L * 0.8, o.L + o.cote, a)) * (1 - doux(o.loin[0], o.loin[1], d)) * Math.max(doux(o.l + 0.15, o.l + 0.6, a), doux(o.gorge, o.gorge + 0.9, d))
}

/** La hauteur du terrain TEL QU'IL EST DESSINÉ par terrain(h, …, zone) : sur un grand pas, le maillage s'écarte de h
 *  (jusqu'à un mètre et plus sur les pentes du lointain) ; ce qui y est posé doit suivre les triangles, pas h. */
export function surMaillage(h: Hauteur, z: Zone): Hauteur {
  return (x, zz) => {
    const fx = (x - z.x0) / z.pas, fz = (zz - z.z0) / z.pas, i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j
    const H = (ii: number, jj: number) => h(z.x0 + ii * z.pas, z.z0 + jj * z.pas)
    const a = H(i, j), b = H(i + 1, j), d = H(i, j + 1), e = H(i + 1, j + 1)
    if ((i + j) % 2) return u + v <= 1 ? a + (b - a) * u + (d - a) * v : e + (d - e) * (1 - u) + (b - e) * (1 - v)
    return v >= u ? a + (e - d) * u + (d - a) * v : a + (b - a) * u + (e - b) * v
  }
}

// ─── Un sentier, le lit d'un ruisseau : une bande à bords lisses ─────────────────────────────────
/** La même ligne [x, z], arrondie, un point tous les `pas` mètres. */
export function adoucir(ligne: [number, number][], pas = 0.5): [number, number][] {
  const c = new CatmullRomCurve3(ligne.map(([x, z]) => new Vector3(x, 0, z)), false, 'centripetal')
  return c.getSpacedPoints(Math.max(1, Math.round(c.getLength() / pas))).map((p) => [p.x, p.z])
}
/** Une bande de sol le long d'une ligne arrondie, posée sur le terrain dessiné (`sol` : surMaillage). Peint dans les triangles
 *  du terrain, un sentier oblique fait des marches d'escalier ; ici ses bords sont lisses, à peine irréguliers. */
export function bande(ligne: [number, number][], demi: number, sol: Hauteur, couleur: (b: number, bord: number) => Color): Mesh {
  const l = adoucir(ligne, 0.25), V = [-1, -0.6, 0, 0.6, 1], pos: number[] = [], col: number[] = [], index: number[] = []
  l.forEach(([x, z], i) => {
    const a = l[Math.max(0, i - 1)], b = l[Math.min(l.length - 1, i + 1)], n = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1
    const nx = -(b[1] - a[1]) / n, nz = (b[0] - a[0]) / n
    V.forEach((v, k) => {
      const r = v * demi * (0.8 + 0.45 * bruit(x + v * 9, z - v * 9, 1.6)), px = x + nx * r, pz = z + nz * r
      pos.push(px, sol(px, pz) + (Math.abs(v) === 1 ? -0.01 : 0.05), pz)
      const c = couleur(bruit(px, pz, 2.5), Math.abs(v))
      col.push(c.r, c.g, c.b)
      if (i && k) { const q = i * V.length + k; index.push(q - V.length - 1, q - V.length, q - 1, q - 1, q - V.length, q) }
    })
  })
  const g = new BufferGeometry()
  g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3))
  g.setAttribute('color', new BufferAttribute(new Float32Array(col), 3))
  g.setIndex(index)
  g.computeVertexNormals()
  const m = new Mesh(g, new MeshStandardMaterial({ vertexColors: true, roughness: 0.95, side: DoubleSide }))
  m.receiveShadow = true
  return m
}

// La couleur est portée par chaque copie (setColorAt) ; le matériau reste blanc, sinon elle compte deux fois
// (couleur × couleur : rochers et sapins lointains presque noirs ; trouvé par la charte des matières, 21/12).
// ─── Rochers et forêts lointaines ────────────────────────────────────────────────────────────────
/** La forme d'un rocher lisse : une boule taillée par quelques plans, aux arêtes arrondies (pas de facettes à la lumière),
 *  plus sombre vers le pied ; `graine` : une autre taille. Un caillou (`fin` = 0) n'a que vingt triangles : à sa taille, on ne les voit pas. */
export function blocLisse(fin: number, graine = 0): BufferGeometry {
  const brut = new IcosahedronGeometry(1, fin)
  brut.deleteAttribute('uv')
  brut.deleteAttribute('normal')
  const g = mergeVertices(brut), P = g.attributes.position, c = new Float32Array(P.count * 3)
  const plans = Array.from({ length: 9 }, (_, i) => ({ n: new Vector3(h2(i, 21 + 40 * graine) - 0.5, h2(i, 22 + 40 * graine) - 0.35, h2(i, 23 + 40 * graine) - 0.5).normalize(), d: 0.62 + h2(i, 24 + 40 * graine) * 0.3 }))
  const v = new Vector3()
  for (let i = 0; i < P.count; i++) {
    v.fromBufferAttribute(P, i).normalize()
    let inv = 1                                   // 1 / rayon : le plan le plus proche gagne, en douceur (arête arrondie)
    for (const p of plans) inv += Math.max(0, v.dot(p.n) / p.d - 1) ** 2 * 6
    const r = 1 / Math.sqrt(inv) * (1 + (valeur(v.x * 2.3 + v.y * 1.7, v.z * 2.3 - v.y) - 0.5) * 0.12)
    P.setXYZ(i, v.x * r, v.y * r, v.z * r)
    c.fill(0.8 + 0.2 * doux(-0.5, 0.6, v.y), i * 3, i * 3 + 3)
  }
  g.setAttribute('color', new BufferAttribute(c, 3))
  g.computeVertexNormals()
  return g
}

/** Des rochers posés sur le terrain, en [x, z, rayon] : une seule forme répétée. `lisse` (26/12, entrée des grottes) : des
 *  blocs sans facettes visibles, au lieu des rochers à facettes. */
export function rochers(liste: [number, number, number][], h: Hauteur, couleur = '#9A948A', lisse = false): InstancedMesh {
  if (lisse) {
    const gros = liste.filter((r) => r[2] >= 0.15), petits = liste.filter((r) => r[2] < 0.15)
    if (gros.length && petits.length) {          // deux finesses : les gros portent les petits (un seul objet rendu à la page)
      const m = poserRochers(gros, h, couleur, new InstancedMesh(blocLisse(2), new MeshStandardMaterial({ color: '#FFFFFF', vertexColors: true, roughness: 0.9 }), gros.length))
      m.add(poserRochers(petits, h, couleur, new InstancedMesh(blocLisse(0), new MeshStandardMaterial({ color: '#FFFFFF', vertexColors: true, roughness: 0.9 }), petits.length)))
      return m
    }
    return poserRochers(liste, h, couleur, new InstancedMesh(blocLisse(gros.length ? 2 : 0), new MeshStandardMaterial({ color: '#FFFFFF', vertexColors: true, roughness: 0.9 }), liste.length))
  }
  return poserRochers(liste, h, couleur, new InstancedMesh(new DodecahedronGeometry(1, 0), new MeshStandardMaterial({ color: '#FFFFFF', flatShading: true, roughness: 0.9 }), liste.length))
}
function poserRochers(liste: [number, number, number][], h: Hauteur, couleur: string, m: InstancedMesh): InstancedMesh {
  const q = new Quaternion(), M = new Matrix4()
  liste.forEach(([x, z, r], i) => {
    q.setFromAxisAngle(new Vector3(h2(i, 3) - 0.5, 1, h2(i, 7) - 0.5).normalize(), h2(i, 11) * 6.28)
    M.compose(new Vector3(x, h(x, z) + r * 0.25, z), q, new Vector3(r * (0.9 + h2(i, 5) * 0.5), r * (0.6 + h2(i, 9) * 0.3), r))
    m.setMatrixAt(i, M)
    m.setColorAt(i, new Color(couleur).multiplyScalar(0.85 + h2(i, 13) * 0.3))
  })
  m.castShadow = m.receiveShadow = true
  return m
}

/** Une forêt lointaine : des sapins simples (un cône) en [x, z, taille], posés sur le terrain. */
export function bosquet(liste: [number, number, number][], h: Hauteur, couleur = '#2F6B3E'): InstancedMesh {
  // la silhouette des sapins noueux (src/arbres.ts) vue de loin : trois étages aux bords inégaux qui retombent
  const g = mergeGeometries([0, 1, 2].map((e) => {
    const c = new ConeGeometry(0.5 - e * 0.12, 0.5, 7, 1, true), P = c.attributes.position
    c.translate(0, 0.35 + e * 0.23, 0)
    for (let i = 8; i < P.count; i++) {
      const k = 0.72 + h2(i % 7, e + 5) * 0.5
      P.setXYZ(i, P.getX(i) * k, P.getY(i) - h2(i % 7, e + 9) * 0.12, P.getZ(i) * k)
    }
    return c
  }))
  const m = new InstancedMesh(g, new MeshStandardMaterial({ color: '#FFFFFF', flatShading: true, roughness: 0.9 }), liste.length)
  m.userData.arbre = 'lointain'          // un arbre pour separerArbres (src/arbres.ts)
  const M = new Matrix4(), q = new Quaternion()
  liste.forEach(([x, z, t], i) => {
    M.compose(new Vector3(x, h(x, z) - 0.2 * t, z), q, new Vector3(t, t * (1.8 + h2(i, 2) * 0.8), t))
    m.setMatrixAt(i, M)
    m.setColorAt(i, new Color(couleur).multiplyScalar(0.8 + h2(i, 4) * 0.45))
  })
  return m
}

/** Des points tirés au hasard (déterministe) dans un cadre, gardés si `garder(x, z)` le veut. */
export function semer(n: number, x0: number, x1: number, z0: number, z1: number, garder: (x: number, z: number) => boolean, graine = 1): [number, number][] {
  const out: [number, number][] = []
  for (let i = 0; out.length < n && i < n * 20; i++) {
    const x = x0 + h2(i, graine) * (x1 - x0), z = z0 + h2(graine, i + 1000) * (z1 - z0)
    if (garder(x, z)) out.push([x, z])
  }
  return out
}

/** La caméra ne passe jamais sous le sol ni sous l'eau (`sol(x, z)` : la hauteur à ne pas franchir) : sinon, en
 *  tournant la vue au doigt, on voit le dessous du terrain et la mer plate (berge aux saules, 21/12, retour de Jérémie). */
export function garderAuDessus(p: Vector3, sol: Hauteur, marge = 0.35): void {
  const y = sol(p.x, p.z) + marge
  if (p.y < y) p.y = y
}

/** Des touffes d'herbe haute (quelques brins en cônes fins, une seule forme répétée) en [x, z, taille], posées sur le
 *  terrain. Né aux grottes (lot RG, « plus de détails, objets naturels ») : à semer dans tout lieu en plein air. */
export function touffes(liste: [number, number, number][], h: Hauteur, couleurs = ['#6E9E45', '#86B455', '#5C8A3C', '#9DBA5A']): InstancedMesh {
  const brins: BufferGeometry[] = []
  for (let k = 0; k < 6; k++) {
    const g = new ConeGeometry(0.012, 0.22 + (k % 3) * 0.06, 3)
    g.translate(0, 0.11 + (k % 3) * 0.03, 0)
    g.rotateZ(((k % 3) - 1) * 0.35)
    g.rotateY(k * 1.05)
    g.translate(Math.cos(k * 1.9) * 0.03, 0, Math.sin(k * 1.9) * 0.03)
    brins.push(g.index ? g.toNonIndexed() : g)
  }
  const n = brins.reduce((s, g) => s + g.attributes.position.count, 0)
  const pos = new Float32Array(n * 3)
  let o = 0
  for (const g of brins) { pos.set(g.attributes.position.array as Float32Array, o); o += g.attributes.position.array.length }
  const geo = new BufferGeometry()
  geo.setAttribute('position', new BufferAttribute(pos, 3))
  geo.computeVertexNormals()
  const m = new InstancedMesh(geo, new MeshStandardMaterial({ color: '#FFFFFF', flatShading: true, roughness: 0.95 }), liste.length)
  const M = new Matrix4(), q = new Quaternion(), Y = new Vector3(0, 1, 0)
  liste.forEach(([x, z, t], i) => {
    q.setFromAxisAngle(Y, h2(i, 21) * 6.28)
    M.compose(new Vector3(x, h(x, z) - 0.02, z), q, new Vector3(t, t * (0.8 + h2(i, 23) * 0.6), t))
    m.setMatrixAt(i, M)
    m.setColorAt(i, new Color(couleurs[i % couleurs.length]).multiplyScalar(0.85 + h2(i, 25) * 0.3))
  })
  m.receiveShadow = true
  return m
}
