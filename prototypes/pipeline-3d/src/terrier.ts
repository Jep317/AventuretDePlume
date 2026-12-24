// Le passage de Roussette (src/passages.ts) : de petites traces qui filent sous les fougères de la forêt des Murmures, et
// au bout un terrier où quelqu'un range ses trésors. Le décor seulement ; qui parle et quand est dans passage-piste.ts.
//   - `monterPiste` : dans la forêt, vue par tout le monde ; les fougères cachent l'entrée, elles s'écartent ;
//   - `monterTerrier` : une petite chambre ronde sous la terre, à part.
import { BackSide, BoxGeometry, BufferAttribute, BufferGeometry, CatmullRomCurve3, CircleGeometry, Color, ConeGeometry, CylinderGeometry, Group, LatheGeometry, Mesh, MeshBasicMaterial, MeshStandardMaterial, PointLight, SphereGeometry, TorusGeometry, TubeGeometry, Vector2, Vector3, type Material, type Object3D, Raycaster } from 'three'
import { cheminDoux } from './chemins'
import { alea, bloc, Don, lisse, mat, pose } from './coin-formes'
import { Lueur } from './lueur'
import { hexton, nappe, ton } from './matieres'
import { PISTE, TRACES } from './murmures-relief'
import type { ObjetLieu } from './navigation'
import { etiquettes, type Coin } from './passage-coin'
import { bruit, doux, terrain, type Hauteur } from './relief'
import type { Objet } from './tableau'

const V = (x: number, y: number, z: number) => new Vector3(x, y, z)
/** Une racine : un tube qui suit ces points. */
const racineDe = (ou: Group, points: Vector3[], r: number, m: Material) => pose(ou, new TubeGeometry(new CatmullRomCurve3(points), 14, r, 6), m, 0, 0, 0)

/** Une grande fougère : des frondes qui montent et retombent, leurs folioles de plus en plus petites. (Celle du modèle
 *  commun est basse et étalée : elle ne cache rien.) `haut` : la hauteur d'une fronde. */
function fronde(haut: number, penche: number): BufferGeometry {
  const pts: number[] = [], N = 13, axe = (u: number) => V(0, haut * Math.sin(u * 1.75) / Math.sin(1.57), penche * u * u)
  for (let i = 1; i < N; i++) {
    const u = i / N, a = axe(u), b = axe(u + 0.75 / N), l = haut * 0.34 * Math.sin(Math.PI * Math.min(1, u * 0.86 + 0.12))
    for (const s of [-1, 1]) { const bout = V(s * l, (a.y + b.y) / 2 - l * 0.12, (a.z + b.z) / 2 + l * 0.25); for (const q of s < 0 ? [a, b, bout] : [b, a, bout]) pts.push(q.x, q.y, q.z) }
    const c = axe(u - 1 / N), e = 0.008
    for (const q of [V(-e, c.y, c.z), V(e, c.y, c.z), V(0, a.y, a.z)]) pts.push(q.x, q.y, q.z)
  }
  const g = new BufferGeometry()
  g.setAttribute('position', new BufferAttribute(new Float32Array(pts), 3))
  g.computeVertexNormals()
  return g
}
const FRONDES = [fronde(0.95, 0.34), fronde(0.78, 0.5), fronde(0.58, 0.62)], VERTS = [lisse(hexton('feuillage', 2.6)), lisse(hexton('herbe', 1.5)), lisse(hexton('herbe', 2.1))]
function fougere(e: number, n: number): Group {
  const g = new Group()
  for (let i = 0; i < 13; i++) {
    const f = pose(g, FRONDES[i % 3], VERTS[(i + n) % 3], 0, 0, 0)
    f.rotation.y = i * 2.4 + n
    f.scale.setScalar(e * (0.85 + 0.3 * alea(i, n)))
  }
  return g
}

// ─── La piste, dans la forêt ─────────────────────────────────────────────────────────────────────────────────────
export interface Piste {
  objet: ObjetLieu
  /** 0 : les fougères cachent l'entrée ; 1 : elles sont écartées. */
  ecarter(u: number): void
  image(t: number): void
}
export function monterPiste(monde: Object3D, h: Hauteur): Piste {
  const groupe = new Group()
  groupe.name = 'piste'
  monde.add(groupe)
  // La butte de terre sous de vieilles racines, et le trou rond.
  const butte = new Group(), y0 = h(PISTE.x, PISTE.z + 0.75)
  butte.position.set(PISTE.x, y0, PISTE.z)
  groupe.add(butte)
  const terre = [0.8, 1.2].map((k) => mat('terre', k)), mousse = mat('feuillage', 1.6), bois = mat('bois', 1.4)
  for (const [x, y, z, r, n] of [[-0.75, 0.2, 0.05, 0.62, 1], [0.78, 0.22, 0.0, 0.6, 2], [0, 0.95, -0.2, 0.68, 3], [-0.6, 0.72, -0.2, 0.52, 4], [0.62, 0.75, -0.22, 0.52, 5], [0, 0.4, -0.75, 0.9, 6]]) {
    pose(butte, bloc(r, n, 2), terre[n % 2], x, y, z)
    if (y > 0.6) pose(butte, bloc(r * 0.9, n + 4, 2), mousse, x, y + r * 0.34, z - 0.08).scale.y = 0.6
  }
  const noir = new Mesh(new CircleGeometry(0.46, 28), new MeshBasicMaterial({ color: '#1E140D' }))
  noir.position.set(0, 0.42, 0.52)
  butte.add(noir)
  for (const [r, z, k] of [[0.47, 0.5, 0], [0.55, 0.42, 1]]) { const a = pose(butte, new TorusGeometry(r, 0.075, 7, 22), k ? terre[0] : bois, 0, 0.42, z); a.rotation.z = 0.4 }
  for (const s of [-1, 1]) racineDe(butte, [V(s * 0.1, 1.2, 0.35), V(s * 0.45, 1.0, 0.55), V(s * 0.68, 0.5, 0.62), V(s * 0.85, -0.05, 0.8)], 0.05, bois)

  // Les traces : une patte à gauche, une patte à droite, de plus en plus près des fougères.
  const chemin = new CatmullRomCurve3(TRACES.map(([x, z]) => V(x, 0, z))), brun = new MeshStandardMaterial({ color: hexton('terre', 0.3), roughness: 1 })
  const pas = Math.round(chemin.getLength() / 0.24)
  for (let i = 0; i < pas; i++) {
    const p = chemin.getPointAt((i + 0.4) / pas), d = chemin.getTangentAt((i + 0.4) / pas), s = i % 2 ? 1 : -1
    const x = p.x - d.z * 0.09 * s, z = p.z + d.x * 0.09 * s, trace = new Group()
    trace.position.set(x, h(x, z) + 0.03, z)
    // Couchée sur la pente, dans le sens de la marche.
    trace.lookAt(x + (h(x - 0.15, z) - h(x + 0.15, z)) / 0.3, h(x, z) + 1.03, z + (h(x, z - 0.15) - h(x, z + 0.15)) / 0.3)
    const patte = new Group()
    const local = trace.worldToLocal(V(x + d.x, h(x, z) + 0.03, z + d.z))
    patte.rotation.z = Math.atan2(local.y, local.x) - Math.PI / 2
    const rond = (r: number, a: number, b: number, e = 1) => { const m = new Mesh(new CircleGeometry(r, 12), brun); m.position.set(a, b, 0); m.scale.y = e; m.receiveShadow = true; patte.add(m) }
    rond(0.05, 0, 0, 0.85)
    for (const [a, b] of [[-0.05, 0.055], [-0.018, 0.08], [0.018, 0.08], [0.05, 0.055]]) rond(0.019, a, b, 1.3)
    trace.add(patte)
    groupe.add(trace)
  }

  // Les fougères : quatre devant le trou, qui s'écartent ; les autres bordent la piste (aucune à droite : c'est là que part la balançoire des écureuils).
  const planter = (x: number, z: number, e: number, a: number) => {
    const pied = new Group(), f = fougere(e, Math.abs(Math.round(a)))
    pied.position.set(x, h(x, z) - 0.03, z)
    pied.add(f)
    groupe.add(pied)
    return pied
  }
  const devant = ([[-0.52, 0.9, -1], [-0.16, 1.08, -1], [0.2, 1.05, 1], [0.56, 0.88, 1]] as const).map(([x, z, s], i) => ({ o: planter(PISTE.x + x, PISTE.z + z, 1.1 - 0.12 * (i % 2), i * 3), s, x: PISTE.x + x }))
  for (const [x, z, e] of [[-1.35, 0.75, 1.0], [-1.35, 1.75, 0.8], [0.95, 1.6, 0.85], [-2.05, 2.7, 0.65], [0.0, 2.75, 0.6], [-1.3, -0.5, 1.1], [1.4, -0.6, 1.05], [-2.2, 1.3, 0.75]]) planter(PISTE.x + x, PISTE.z + z, e, x * 7)
  let ouvert = 0
  const racine = new Group()
  racine.position.set(PISTE.x - 0.1, h(PISTE.x, PISTE.z + 1.1), PISTE.z + 1.1)
  groupe.add(racine)
  return {
    objet: { racine, zones: { tout: { centre: [0, 0.45, 0], demi: [0.95, 0.55, 0.6] } } },
    ecarter(u) { ouvert = u },
    image(t) {
      for (const [i, f] of devant.entries()) {
        f.o.position.x = f.x + f.s * 0.42 * ouvert
        f.o.rotation.z = -f.s * 0.75 * ouvert + 0.03 * Math.sin(t * 1.3 + i * 1.7) + (ouvert > 0 && ouvert < 1 ? 0.09 * Math.sin(t * 21 + i) : 0)
      }
    },
  }
}

// ─── Le terrier ──────────────────────────────────────────────────────────────────────────────────────────────────
export const OBJETS_TERRIER = ['bouton', 'bille', 'noisette'] as const
export const BON_TRESOR = 'bouton'
const RX = 3.1, RY = 2.45, RZ = 4.1
/** Le sol de terre battue, un peu creux au milieu. */
export const solTerrier = (x: number, z: number): number => 0.25 * doux(1.4, 3.2, Math.hypot(x, z * 0.8)) + (bruit(x + 5, z, 1.3) - 0.5) * 0.08

export function monterTerrier(): Coin {
  const groupe = new Group(), h = solTerrier
  groupe.name = 'terrier'
  // La chambre : une voûte de terre à facettes, plus claire près de la lumière.
  const voute = new SphereGeometry(1, 40, 26).toNonIndexed(), P = voute.attributes.position, C = new Float32Array(P.count * 3), c = new Color()
  for (let i = 0; i < P.count; i++) {
    const x = P.getX(i), y = P.getY(i), z = P.getZ(i), k = 1 + 0.07 * Math.sin(x * 7 + y * 4) * Math.cos(z * 6 - y * 3)
    P.setXYZ(i, x * RX * k, y * RY * k, z * RZ * k)
  }
  for (let i = 0; i < P.count; i += 3) {
    c.copy(nappe('terre', alea(i, 1) * 0.5 + 0.25, 1.1, 2.1))
    if (P.getY(i) > 1.7) c.lerp(ton('terre', 0.6), 0.45)
    for (let j = 0; j < 3; j++) C.set([c.r, c.g, c.b], (i + j) * 3)
  }
  voute.setAttribute('color', new BufferAttribute(C, 3))
  voute.computeVertexNormals()
  const mur = new Mesh(voute, new MeshStandardMaterial({ vertexColors: true, roughness: 1, side: BackSide, flatShading: true }))
  groupe.add(mur)
  // Le tapis de mousse sous le lit : posé comme un chemin (un bord doux), un peu ondulé.
  const Z = { x0: -3.3, x1: 3.3, z0: -4.2, z1: 4.2, pas: 0.3 }
  const mousseLa = (x: number, z: number) => Math.hypot(x - 1.7, z + 0.7) < 0.98 + 0.06 * Math.sin(Math.atan2(z + 0.7, x - 1.7) * 5)
  const sol = cheminDoux(terrain(h, (_x, _y, _z, _p, b) => nappe('terre', b, 1.9, 2.6), Z), mousseLa, [ton('herbe', 1.3), ton('herbe', 1.6)], Z, 0.05)
  groupe.add(sol)

  // Des racines qui descendent, des pierres prises dans la terre.
  const bois = [0.9, 1.5].map((k) => mat('bois', k)), pierre = mat('pierre', 1.8)
  for (let i = 0; i < 11; i++) {
    const a = -Math.PI * (0.04 + 0.92 * ((i + alea(i, 1) * 0.6) / 11)), l = 0.7 + alea(i, 2) * 0.9
    const q = (t: number) => { const e = 1.35 - t * l * 0.75; return V(Math.cos(a + 0.12 * Math.sin(t * 4 + i)) * RX * Math.sin(Math.min(1.5, 1.7 - e)) * 0.95, Math.cos(1.7 - e) * RY * 0.95 + 0.1, Math.sin(a) * RZ * Math.sin(Math.min(1.5, 1.7 - e)) * 0.95) }
    racineDe(groupe, [0, 0.3, 0.6, 1].map(q), 0.028 + 0.03 * alea(i, 3), bois[i % 2])
  }
  for (const [x, y, z, r] of [[-2.55, 0.35, -1.6, 0.34], [2.5, 0.3, -2.0, 0.3], [-2.75, 0.3, 0.3, 0.26], [2.75, 0.25, 0.9, 0.28], [1.9, 0.2, -2.75, 0.24]]) pose(groupe, bloc(r, x * 3, 1), pierre, x, y, z)

  // ─── Les étagères et leurs trésors, au fond ───
  const planche = mat('planche', 1.9), etagere = (x: number, y: number, z: number, l: number, a: number) => {
    const g = new Group()
    g.position.set(x, y, z); g.rotation.y = a
    pose(g, new BoxGeometry(l, 0.05, 0.3), planche, 0, 0, 0)
    for (const s of [-1, 1]) pose(g, new CylinderGeometry(0.025, 0.03, 0.26, 6), bois[0], s * (l / 2 - 0.12), -0.12, -0.02).rotation.x = 0.5
    groupe.add(g)
    return (f: (o: Group) => void, dx: number, ry = 0) => { const o = new Group(); o.position.set(dx, 0.025, 0.02); o.rotation.y = ry; f(o); g.add(o) }
  }
  const G1 = etagere(-1.85, 1.2, -2.15, 1.05, 0.72), G2 = etagere(-1.95, 0.68, -2.0, 1.15, 0.76), D1 = etagere(1.8, 1.22, -2.3, 1.05, -0.68), D2 = etagere(1.95, 0.7, -2.1, 1.1, -0.74)
  G1(coquillage, -0.33, 0.4); G1((o) => bobine(o, hexton('toit', 1.8)), 0); G1(pigne, 0.33)
  G2(cle, -0.36); G2((o) => bobine(o, hexton('eau', 2)), 0.02); G2(de, 0.36)
  D1(pigne, -0.34); D1(cuillere, 0.02); D1(coquillage, 0.35, -0.5)
  D2(pot, -0.32); D2(de, 0.05); D2((o) => bobine(o, hexton('fleur', 1)), 0.36)

  // Le lit de mousse et de feuilles, et son oreiller.
  const lit = pose(groupe, bloc(0.7, 9, 2), mat('herbe', 1.7), 1.75, 0.12, -0.75)
  lit.scale.set(1.05, 0.3, 0.8)
  lit.updateMatrixWorld(true)
  const versLit = new Raycaster(), surLit = (x: number, z: number) => { versLit.set(V(x, 2, z), V(0, -1, 0)); return versLit.intersectObject(lit)[0] }
  const feuilles = [lisse(hexton('toit', 2.2)), lisse(hexton('fleur', 1)), lisse(hexton('terre', 2.4))]
  for (let i = 0; i < 26; i++) {
    const a = alea(i, 1) * 6.28, r = Math.sqrt(alea(i, 2)) * 0.62, dansLeLit = i < 17
    const x = dansLeLit ? 1.75 + Math.cos(a) * r : -2.2 + alea(i, 5) * 4, z = dansLeLit ? -0.75 + Math.sin(a) * r * 0.75 : 1.2 + alea(i, 6) * 1.4
    // Chaque feuille se couche sur la facette du lit qu'elle touche (sinon la mousse la traverse).
    const t = dansLeLit ? surLit(x, z) : undefined
    const f = pose(groupe, new CircleGeometry(dansLeLit ? 0.055 : 0.07, 5), feuilles[i % 3], x, t ? t.point.y + 0.012 : h(x, z) + 0.02, z)
    if (t) { f.quaternion.setFromUnitVectors(V(0, 0, 1), t.face!.normal.clone().divide(lit.scale).normalize()); f.rotateZ(a) }
    else f.rotation.set(-Math.PI / 2 + (alea(i, 3) - 0.5) * 0.5, 0, a)
    f.scale.y = 1.6
  }

  // ─── Le petit mot sur l'écorce, et devant lui la souche avec les trois trésors ───
  const TABLE = V(-0.1, 0.42, -1.35)
  pose(groupe, new CylinderGeometry(0.66, 0.74, 0.42, 14), bois[1], TABLE.x, 0.2, TABLE.z).scale.z = 0.62
  pose(groupe, new CylinderGeometry(0.63, 0.63, 0.02, 24), mat('planche', 2.7), TABLE.x, TABLE.y, TABLE.z).scale.z = 0.62
  for (const r of [0.5, 0.36, 0.2]) { const a = new Mesh(new TorusGeometry(r, 0.006, 4, 32), planche); a.rotation.x = -Math.PI / 2; a.scale.y = 0.62; a.position.set(TABLE.x, TABLE.y + 0.011, TABLE.z); groupe.add(a) }
  const panneau = new Group()
  panneau.position.set(TABLE.x, 1.2, -2.05)
  groupe.add(panneau)
  for (const s of [-1, 1]) pose(panneau, new CylinderGeometry(0.035, 0.045, 1.55, 7), bois[0], s * 0.56, -0.45, -0.06).rotation.z = s * 0.03
  pose(panneau, new BoxGeometry(1.34, 0.62, 0.04), mat('bouleau', 2.6), 0, 0, 0)
  // (l'écorce de bouleau se reconnaît à ses traits, sur les bords seulement : rien derrière les mots)
  for (let i = 0; i < 12; i++) { const s = i % 2 ? 1 : -1; pose(panneau, new BoxGeometry(0.05 + alea(i, 1) * 0.05, 0.012, 0.006), mat('bouleau', 0.3), s * 0.615, -0.27 + i * 0.048, 0.021) }
  const ecrit = { id: 'mot-terrier', racine: panneau, echelle: 1, fiche: { etiquettes: etiquettes([0, 0, 0.022], 1.14, 0.54) } } as unknown as Objet

  const choses = new Map<string, Group>(), objets: Record<string, ObjetLieu> = {}
  OBJETS_TERRIER.forEach((id, i) => {
    const g = new Group(), o = new Group()
    g.position.set(TABLE.x + (i - 1) * 0.43, TABLE.y + 0.01, TABLE.z + 0.06)
    // Chacun a le même petit coussin de mousse.
    pose(g, new SphereGeometry(0.15, 16, 8), mat('herbe', 1.5), 0, 0.01, 0).scale.y = 0.3
    o.position.y = 0.05
    if (id === 'bouton') bouton(o)
    else if (id === 'bille') bille(o)
    else noisette(o)
    g.add(o)
    groupe.add(g)
    choses.set(id, o)
    objets[id] = { racine: g, zones: { tout: { centre: [0, 0.14, 0], demi: [0.2, 0.18, 0.17] } } }
  })

  // ─── La lumière : un bocal de lucioles au plafond ; elles en sortent et dansent quand le trésor est trouvé ───
  const bocal = new Group()
  bocal.position.set(0.55, 1.62, -0.9)
  groupe.add(bocal)
  pose(bocal, new CylinderGeometry(0.008, 0.008, 0.8, 5), bois[0], 0, 0.55, 0)
  const verre = new Mesh(new LatheGeometry([[0.001, -0.14], [0.1, -0.14], [0.13, -0.08], [0.13, 0.06], [0.09, 0.12], [0.09, 0.15]].map(([x, y]) => new Vector2(x, y)), 18), new MeshStandardMaterial({ color: '#DDEFF0', transparent: true, opacity: 0.28, roughness: 0.15, depthWrite: false }))
  bocal.add(verre)
  pose(bocal, new CylinderGeometry(0.1, 0.1, 0.035, 16), bois[1], 0, 0.165, 0)
  const lumiere = new PointLight('#FFD694', 7, 9, 1.4)
  lumiere.position.set(0.35, 1.45, 0.35)
  groupe.add(lumiere)
  const lucioles = Array.from({ length: 12 }, (_, i) => { const l = new Lueur('#FFE08A', 0.13); l.o.add(new Mesh(new SphereGeometry(0.012, 6, 5), new MeshBasicMaterial({ color: '#FFF6CF' }))); groupe.add(l.o); return { l, i } })

  const don = new Don()
  let fete = false, dehors = 0
  const auSol = (x: number, z: number) => V(x, h(x, z), z)
  return {
    groupe, objets, ecrit, dehors: false,
    style: { matiere: 'bois', ecriture: 'imprimerie' },
    vues: { large: [-0.75, 1.5, 3.0, 0.05, 0.78, -1.5], choix: [0.15, 1.3, 1.15, -0.1, 0.8, -1.5] },
    places: { entree: auSol(0.3, 1.9), milieu: auSol(0.3, 0.45), devant: auSol(-1.15, -0.75), regard: TABLE },
    donner: (id, a) => don.vers(choses.get(id)!, a),
    feter() { fete = true },
    image(t, dt) {
      dehors += ((fete ? 1 : 0) - dehors) * Math.min(1, dt * 0.9)
      lumiere.intensity = 7 + 4 * dehors + 0.25 * Math.sin(t * 2.1)
      for (const { l, i } of lucioles) {
        const a = t * (0.5 + 0.05 * i) + i * 2.4, dans = V(0.55 + Math.cos(a) * 0.06, 1.6 + 0.06 * Math.sin(a * 1.7), -0.9 + Math.sin(a) * 0.06)
        const libre = V(Math.cos(a * 1.4) * (0.7 + 0.1 * i), 1.25 + 0.4 * Math.sin(a * 1.1 + i), -0.9 + Math.sin(a * 1.4) * 0.8)
        l.o.position.copy(dans).lerp(libre, dehors)
        l.battre(t + i, dt)
      }
      don.image(dt)
    },
  }
}

// Les trois trésors, de la même taille.
function bouton(o: Object3D): void {
  const rouge = new MeshStandardMaterial({ color: hexton('toit', 2), roughness: 0.45 }), g = new Group()
  pose(g, new CylinderGeometry(0.1, 0.1, 0.025, 28), rouge, 0, 0, 0)
  pose(g, new TorusGeometry(0.092, 0.016, 8, 28), rouge, 0, 0.012, 0).rotation.x = Math.PI / 2
  for (const [x, z] of [[-0.027, -0.027], [0.027, -0.027], [-0.027, 0.027], [0.027, 0.027]]) pose(g, new CylinderGeometry(0.013, 0.013, 0.004, 10), lisse('#5A2119'), x, 0.0135, z)
  g.rotation.x = 1.15                                                         // debout, un peu couché : on voit ses trous
  g.position.y = 0.09
  o.add(g)
}
function bille(o: Object3D): void {
  pose(o, new SphereGeometry(0.095, 24, 18), new MeshStandardMaterial({ color: hexton('eau', 1.8), roughness: 0.12 }), 0, 0.09, 0)
  const ruban = pose(o, new TorusGeometry(0.084, 0.017, 6, 28), new MeshStandardMaterial({ color: '#F4F7F5', roughness: 0.2 }), 0, 0.09, 0)
  ruban.rotation.set(0.5, 0.5, 0)
}
function noisette(o: Object3D): void {
  const s = pose(o, new SphereGeometry(0.088, 18, 14), lisse('#A9713C'), 0, 0.085, 0)
  s.scale.set(1, 1.08, 1)
  pose(o, new ConeGeometry(0.03, 0.05, 10), lisse('#A9713C'), 0, 0.19, 0)
  const vert = lisse(hexton('herbe', 1.7))
  for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI * 2, f = pose(o, new ConeGeometry(0.036, 0.1, 5), vert, Math.cos(a) * 0.075, 0.055, Math.sin(a) * 0.075); f.rotation.set(Math.sin(a) * 0.35, 0, -Math.cos(a) * 0.35) }
}
// Ce qui dort sur les étagères.
function bobine(o: Object3D, couleur: string): void {
  const b = mat('planche', 2.6)
  for (const y of [0.015, 0.185]) pose(o, new CylinderGeometry(0.075, 0.075, 0.03, 16), b, 0, y, 0)
  pose(o, new CylinderGeometry(0.06, 0.06, 0.14, 16), lisse(couleur), 0, 0.1, 0)
}
function pigne(o: Object3D): void {
  const m = mat('bois', 2)
  for (let k = 0; k < 6; k++) pose(o, new ConeGeometry(0.095 - k * 0.013, 0.07, 8), m, 0, 0.045 + k * 0.034, 0).rotation.y = k * 0.4
}
function coquillage(o: Object3D): void {
  const m = lisse('#F0D9BE')
  for (let k = 0; k < 7; k++) { const a = (k / 6 - 0.5) * 1.9, r = pose(o, new ConeGeometry(0.026, 0.2, 7), m, Math.sin(a) * 0.075, 0.03 + Math.cos(a) * 0.1, 0); r.rotation.z = Math.PI - a }
}
function de(o: Object3D): void {
  const m = new MeshStandardMaterial({ color: '#B9C0C2', roughness: 0.35, metalness: 0.4 })
  pose(o, new CylinderGeometry(0.05, 0.068, 0.12, 16), m, 0, 0.06, 0)
  pose(o, new SphereGeometry(0.05, 16, 8, 0, 6.3, 0, 1.57), m, 0, 0.12, 0).scale.y = 0.5
}
function cle(o: Object3D): void {
  const m = new MeshStandardMaterial({ color: '#C79A45', roughness: 0.42, metalness: 0.35 })
  pose(o, new TorusGeometry(0.05, 0.014, 7, 18), m, 0, 0.26, -0.08)
  pose(o, new CylinderGeometry(0.012, 0.012, 0.2, 8), m, 0, 0.11, -0.08)
  for (const y of [0.02, 0.06]) pose(o, new BoxGeometry(0.05, 0.018, 0.012), m, 0.03, y, -0.08)
}
function cuillere(o: Object3D): void {
  const m = new MeshStandardMaterial({ color: '#C3C9CB', roughness: 0.3, metalness: 0.45 })
  pose(o, new CylinderGeometry(0.01, 0.014, 0.24, 7), m, 0, 0.12, -0.1)
  pose(o, new SphereGeometry(0.05, 14, 10), m, 0, 0.29, -0.1).scale.set(0.85, 1.25, 0.35)
}
function pot(o: Object3D): void {
  pose(o, new CylinderGeometry(0.085, 0.06, 0.13, 16), mat('toit', 1.6), 0, 0.065, 0)
  for (let k = 0; k < 6; k++) pose(o, new SphereGeometry(0.028, 8, 6), lisse(hexton('toit', 1 + (k % 2))), Math.cos(k * 1.05) * 0.045, 0.14, Math.sin(k * 1.05) * 0.045)
}
