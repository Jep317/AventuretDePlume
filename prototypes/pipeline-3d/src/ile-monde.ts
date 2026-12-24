// L'île entière, vue de loin (22/12) : la traversée en bateau la montre, la carte (ile.html) aussi. Le plan est dans
// ile-plan.ts, le relief dans ile-relief.ts ; les bâtiments sont les miniatures des vrais objets (outils/miniatures.ts).
// Le groupe rendu est à l'échelle du monde de la page (ECHELLE : 1 m de l'île = 20 cm), origine au pont du moulin,
// y = 0 au niveau de la mer. Vivant : la rivière et ses cascades coulent, l'écume respire au bord, le petit train
// va et vient entre le village de la côte et la gare, les cheminées fument, la Grande Lanterne brille mal.
import {
  CatmullRomCurve3,
  BoxGeometry, BufferAttribute, BufferGeometry, CanvasTexture, CircleGeometry, Color, CylinderGeometry, DoubleSide, Group, IcosahedronGeometry, InstancedMesh, Matrix4, Mesh, MeshStandardMaterial,
  NormalBlending, Quaternion, RingGeometry, Sprite, SpriteMaterial, Vector3,
} from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { chargeur } from './chargeur'
import { Eau, coulerTout } from './eau'
import { lueur } from './grande-lanterne'
import { lanterneRallumee } from './lanterne-rallumee'
import { hexton, nappe, ton } from './matieres'
import { bosquet, bruit, rochers, semer } from './relief'
import { BARQUES, BATIMENTS, CHEMINS, DIGUE, GROS, PAVES_CHEMINS, PHARE, RUISSEAUX, SENTIERS, VOIE, type Pose3 } from './ile-plan'
import { PONT } from './sentier-place'
import { auPort, bois, centre, EMBOUCHURE, hauteur, largeur, LITTORAL, niveau, penteEn, ruisseau, RUISSEAU_JARDIN, SOMMET, SOURCE_Z, surChemin, teinte, terre, voie, ZONE } from './ile-relief'
import { largeurEau } from './ruisseau'
import { RAPIDES } from './riviere-relief'

export const ECHELLE = 0.2
type T3 = [number, number, number]
const Y = new Vector3(0, 1, 0)

export interface Ile { groupe: Group; image(t: number): void }
/** Là où l'île s'efface : un décor à l'échelle 1 y pose son propre sol (le sommet de la fête, src/sommet-monde.ts). */
type Trou = (x: number, z: number) => boolean

/** Le terrain : la couleur est donnée aux points et se fond d'un triangle à l'autre (de loin, une plage ou un chemin
 *  coloriés par triangle ont des dents de scie) ; la lumière, elle, garde les facettes. Sans le fond de la mer. */
function terreSeule(trou: Trou): Mesh {
  const { x0, x1, z0, z1, pas } = ZONE, nx = Math.round((x1 - x0) / pas), nz = Math.round((z1 - z0) / pas), n = (nx + 1) * (nz + 1)
  const pos = new Float32Array(n * 3), col = new Float32Array(n * 3), index: number[] = []
  for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) {
    const x = x0 + i * pas, z = z0 + j * pas, y = hauteur(x, z), k = (j * (nx + 1) + i) * 3
    pos.set([x, y, z], k)
    if (y > -1.5) { const c = teinte(x, y, z, penteEn(x, z), bruit(x, z, 2.5)); col.set([c.r, c.g, c.b], k) }
  }
  const haut = (i: number) => pos[i * 3 + 1]
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    const a = j * (nx + 1) + i, b = a + 1, c = a + nx + 1, d = c + 1
    if (Math.max(haut(a), haut(b), haut(c), haut(d)) < -0.6 || trou(x0 + (i + 0.5) * pas, z0 + (j + 0.5) * pas)) continue
    if ((i + j) % 2) index.push(a, c, b, b, c, d); else index.push(a, c, d, a, d, b)
  }
  const g = new BufferGeometry()
  g.setAttribute('position', new BufferAttribute(pos, 3)).setAttribute('color', new BufferAttribute(col, 3)).setIndex(index)
  return new Mesh(g, new MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.95 }))
}

/** Un chemin : un ruban posé sur le sol, aux virages ronds (peint sur la grille du terrain, tous les 1,5 m, il aurait des dents). */
function chemin(points: readonly (readonly [number, number])[], pave: boolean, demi = pave ? 0.9 : 0.95, trou: Trou = () => false): Mesh {
  const c = new CatmullRomCurve3(points.map(([x, z]) => new Vector3(x, 0, z)), false, 'centripetal'), n = Math.round(c.getLength() / 0.5)
  // (sur le quai, déjà pavé, le ruban s'enfonce en trois mètres : la route s'y fond sans bout coupé)
  // en travers : le bord, trois points de sol, l'autre bord ; un chemin pavé a deux bordures claires
  const U = [-1, -0.82, 0, 0.82, 1], pos: number[] = [], col: number[] = [], index: number[] = []
  let i0 = 0      // le premier pas hors du quai
  while (i0 < n && auPort(c.getPointAt(i0 / n).x, c.getPointAt(i0 / n).z) === 1) i0++
  for (let i = 0; i <= n; i++) {
    const p = c.getPointAt(i / n), t = c.getTangentAt(i / n)
    for (const [k, u] of U.entries()) {
      const d = u * demi * (pave ? 1 : 0.88 + 0.24 * bruit(p.x + u * 9, p.z, 2)), x = p.x - t.z * d, z = p.z + t.x * d, b = bruit(x, z, 1.4)
      pos.push(x, hauteur(x, z) + (k === 0 || k === 4 ? 0.03 : 0.14) - (auPort(p.x, p.z) === 1 ? 0.2 * Math.min(1, Math.max(0, i0 - i) / 6) : 0), z)
      const q = pave ? (Math.abs(u) > 0.9 ? ton('pierre', 2.6) : nappe('pave', b, 1.9, 2.8)) : nappe('terre', b, 2.2, 2.8)
      col.push(q.r, q.g, q.b)
      if (i < n && k < 4 && !trou(p.x, p.z)) { const a = i * 5 + k; index.push(a, a + 1, a + 5, a + 1, a + 6, a + 5) }
    }
  }
  const g = new BufferGeometry()
  g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3)).setAttribute('color', new BufferAttribute(new Float32Array(col), 3)).setIndex(index)
  g.computeVertexNormals()
  return new Mesh(g, new MeshStandardMaterial({ vertexColors: true, roughness: 0.95, side: DoubleSide }))
}

/** Là où un chemin passe la voie ou un ruisseau : des planches en travers, d'un bord à l'autre (un passage à niveau, un petit pont). */
function planches(): InstancedMesh {
  const poses: Matrix4[] = [], q = new Quaternion(), UN = new Vector3(1, 1, 1)
  for (const [nom, l] of Object.entries(CHEMINS)) {
    const c = new CatmullRomCurve3(l.map(([x, z]) => new Vector3(x, 0, z)), false, 'centripetal'), demi = SENTIERS[nom] ?? 0.95, n = Math.round(c.getLength() / 0.26)
    const rails = (p: Vector3) => Math.abs(p.x) > 6.5 && voie(p.x, p.z)[0] < 0.95, eau = (p: Vector3) => ruisseau(p.x, p.z) < 1.45 && Math.hypot(p.x - 16, p.z) > 4 && Math.hypot(p.x - PONT.en[0], p.z - PONT.en[1]) > 4      // (le pont de la halte et le pont de pierre du sentier ont leur passage)
    const pts = c.getSpacedPoints(n)
    for (let i = 0; i <= n; ) {
      let j = i
      while (j <= n && (rails(pts[j]) || eau(pts[j]))) j++
      if (j - i > 2) {
        // le tablier va droit d'une rive à l'autre, au-dessus des rails ou de l'eau
        const surVoie = pts.slice(i, j).some(rails), bout = (k: number) => hauteur(pts[k].x, pts[k].z)
        const a = bout(Math.max(0, i - 2)), b = bout(Math.min(n, j + 1)), plancher = Math.max(...pts.slice(i, j).map((p) => hauteur(p.x, p.z))) + (surVoie ? 0.3 : 0.42)
        for (let k = i; k < j; k++) {
          const t = c.getTangentAt(k / n)
          q.setFromAxisAngle(Y, Math.atan2(t.x, t.z))
          poses.push(new Matrix4().compose(new Vector3(pts[k].x, Math.max(plancher, a + (b - a) * ((k - i) / (j - i)) + 0.16), pts[k].z), q, UN.clone().setX(demi * 2 + 0.3)))
        }
      }
      i = Math.max(j, i + 1)
    }
  }
  const m = new InstancedMesh(new BoxGeometry(1, 0.09, 0.22), new MeshStandardMaterial({ color: '#FFFFFF', roughness: 0.9 }), poses.length)
  poses.forEach((M, i) => { m.setMatrixAt(i, M); m.setColorAt(i, ton('planche', 1.5 + (i % 3) * 0.35)) })
  return m
}

/** L'eau claire autour de l'île : turquoise au bord, elle se fond dans le bleu du large. */
function hautsFonds(): Mesh {
  const pas = 4, x0 = ZONE.x0 - 24, x1 = ZONE.x1 + 24, z0 = ZONE.z0 - 24, z1 = ZONE.z1 + 28
  const nx = Math.round((x1 - x0) / pas), nz = Math.round((z1 - z0) / pas)
  const pos: number[] = [], col: number[] = [], index: number[] = [], d: number[] = []
  const c = new Color('#7FD3CE')
  for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) {
    const x = x0 + i * pas, z = z0 + j * pas, e = terre(x, z) + (bruit(x, z, 16) - 0.5) * 9
    d.push(e)
    const a = Math.max(0, Math.min(1, 1 + e / 24))
    pos.push(x, 0, z)
    col.push(c.r, c.g, c.b, 0.72 * a * a)
  }
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    const a = j * (nx + 1) + i, q = [a, a + 1, a + nx + 1, a + nx + 2]
    if (q.every((k) => d[k] < -24) || q.every((k) => d[k] > 9)) continue
    index.push(q[0], q[2], q[1], q[1], q[2], q[3])
  }
  const g = new BufferGeometry()
  g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3))
  g.setAttribute('color', new BufferAttribute(new Float32Array(col), 4))
  g.setIndex(index)
  g.computeVertexNormals()
  const m = new Mesh(g, new MeshStandardMaterial({ vertexColors: true, transparent: true, depthWrite: false, roughness: 0.5 }))
  m.position.y = 0.12
  return m
}

/** Un bois de feuillus vus de loin : la silhouette des arbres noueux (un tronc, trois plateaux de feuillage). */
function feuillus(liste: T3[]): InstancedMesh {
  const pieces = [[0, 1.0, 0, 0.62], [0.34, 1.35, 0.16, 0.5], [-0.28, 1.55, -0.14, 0.46]].map(([x, y, z, r]) => {
    const g = new IcosahedronGeometry(r, 0).scale(1, 0.62, 1).translate(x, y, z)
    const n = g.attributes.position.count, col = new Float32Array(n * 3)
    // la fausse ombre peinte des arbres noueux : le dessous sombre, le dessus clair
    for (let i = 0; i < n; i++) { const k = 0.5 + 0.55 * Math.max(0, Math.min(1, (g.attributes.position.getY(i) - 0.6) / 1.2)); col.set([k, k, k], i * 3) }
    g.setAttribute('color', new BufferAttribute(col, 3))
    return g
  })
  const tronc = new CylinderGeometry(0.07, 0.12, 1, 4, 1, true).toNonIndexed().translate(0, 0.45, 0)
  tronc.setAttribute('color', new BufferAttribute(new Float32Array(tronc.attributes.position.count * 3).fill(0.4), 3))
  const m = new InstancedMesh(mergeGeometries([...pieces, tronc]), new MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.95 }), liste.length)
  const M = new Matrix4(), q = new Quaternion()
  liste.forEach(([x, z, t], i) => {
    m.setMatrixAt(i, M.compose(new Vector3(x, hauteur(x, z) - 0.15, z), q.setFromAxisAngle(Y, i * 2.4), new Vector3(t, t * (0.9 + ((i * 7) % 5) * 0.07), t)))
    m.setColorAt(i, ton('feuillage', 2.1 + ((i * 13) % 9) / 9).lerp(ton('herbe', 2.4), ((i * 5) % 7) / 12))
  })
  return m
}

/** De la fumée : quelques bouffées rondes qui montent, grossissent et s'effacent. */
class Fumee {
  readonly groupe = new Group()
  private readonly b: Sprite[] = []
  private static carte: CanvasTexture | undefined
  constructor(readonly ou: Vector3, readonly taille: number, readonly phase: number, n = 4) {
    if (!Fumee.carte) {
      const c = document.createElement('canvas')
      c.width = c.height = 64
      const g = c.getContext('2d')!, d = g.createRadialGradient(32, 32, 4, 32, 32, 31)
      d.addColorStop(0, '#FFFFFFFF'); d.addColorStop(0.6, '#FFFFFFAA'); d.addColorStop(1, '#FFFFFF00')
      g.fillStyle = d
      g.fillRect(0, 0, 64, 64)
      Fumee.carte = new CanvasTexture(c)
    }
    for (let i = 0; i < n; i++) { const s = new Sprite(new SpriteMaterial({ map: Fumee.carte, transparent: true, depthWrite: false })); this.b.push(s); this.groupe.add(s) }
  }
  image(t: number, force = 1): void {
    this.b.forEach((s, i) => {
      const u = (t * 0.16 + this.phase + i / this.b.length) % 1
      s.position.set(this.ou.x + u * u * 4.5 * this.taille, this.ou.y + u * 5 * this.taille, this.ou.z)
      s.scale.setScalar(this.taille * (0.7 + 2.2 * u))
      s.material.opacity = 0.62 * force * Math.min(1, u * 6) * (1 - u)
    })
  }
}

/** Les formes d'un fichier de miniatures (outils/miniatures.ts), par nom d'objet ; `userData` : ses accroches. */
export async function lireFormes(glb: ArrayBuffer): Promise<Map<string, BufferGeometry>> {
  const formes = new Map<string, BufferGeometry>()
  const mini = await chargeur().parseAsync(glb, '')
  mini.scene.updateMatrixWorld(true)
  mini.scene.traverse((o) => {
    const m = o as Mesh
    if (!m.isMesh) return
    // en flottants : le modèle allégé pour la page range ses points en entiers, qu'on ne peut pas transformer sur place
    const g = new BufferGeometry(), P = m.geometry.attributes.position, C = m.geometry.attributes.color, v = new Vector3()
    const p = new Float32Array(P.count * 3), c = new Float32Array(P.count * 3)
    for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(m.matrixWorld).toArray(p, i * 3); c.set([C.getX(i), C.getY(i), C.getZ(i)], i * 3) }
    g.setAttribute('position', new BufferAttribute(p, 3)).setAttribute('color', new BufferAttribute(c, 3)).setIndex(m.geometry.index)
    g.userData = { ...o.userData }
    formes.set(o.name, g)
  })
  return formes
}

/** Monte l'île. `glb` : modele/ile/miniatures.glb. `nu` : là où aucun arbre ne pousse, en plus (la carte à survoler).
 *  `trou` : là où l'île laisse la place à un décor (ni sol, ni chemin, ni bâtiment, ni lueur de la Lanterne).
 *  Chaque bâtiment du plan porte dans `userData.plan` sa ligne du plan. */
export async function monterIle(glb: ArrayBuffer, nu: (x: number, z: number) => boolean = () => false, trou: Trou = () => false): Promise<Ile> {
  const groupe = new Group()
  groupe.name = 'ile'
  groupe.scale.setScalar(ECHELLE)
  groupe.add(terreSeule(trou), hautsFonds(), ...Object.entries(CHEMINS).map(([nom, l]) => { const m = chemin(l, PAVES_CHEMINS.has(nom), SENTIERS[nom], trou); m.userData.chemin = nom; return m }), planches())

  // ─── Les bâtiments ───
  const formes = await lireFormes(glb)
  const matiere = new MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.9 })
  const poser = (b: Pose3, y?: number): Mesh => {
    const g = formes.get(b.o)
    if (!g) throw new Error(`Miniature absente : ${b.o} (outils/miniatures.ts)`)
    g.computeBoundingBox()
    const m = new Mesh(g, matiere), k = (b.k ?? 1) * (/^pont|_pont$/.test(b.o) ? 1 : GROS), B = g.boundingBox!, l = b.lacet ?? 0
    // le pied au plus bas du sol sous le bâtiment : il est un peu enterré côté montagne, jamais en l'air côté mer
    let sol = Infinity
    for (const px of [B.min.x, B.max.x]) for (const pz of [B.min.z, B.max.z]) sol = Math.min(sol, hauteur(b.en[0] + (px * Math.cos(l) + pz * Math.sin(l)) * k * 0.7, b.en[1] + (pz * Math.cos(l) - px * Math.sin(l)) * k * 0.7))
    m.position.set(b.en[0], y ?? b.y ?? sol, b.en[1])
    m.rotation.y = l
    m.scale.setScalar(k)
    m.userData.plan = b
    groupe.add(m)
    return m
  }
  const AU_BORD: Record<string, number> = { quai: 1.1, quai_rive: 1.1, ponton_jetee: 1.2, plage_debarcadere: 1.1 }      // ce qui est au bord de l'eau : le dessus à cette hauteur
  const fumees: Fumee[] = []
  for (const b of BATIMENTS) {
    if (trou(...b.en)) continue
    const m = poser(b, AU_BORD[b.o])
    if (/maison_[ac]|auberge|boulangerie/.test(b.o) && fumees.length < 7 && Math.abs(b.en[0] * 7 + b.en[1]) % 3 < 1.9) {
      const f = new Fumee(new Vector3(b.en[0] + 0.6, m.position.y + formes.get(b.o)!.boundingBox!.max.y * m.scale.x, b.en[1] - 1), 1.1, fumees.length * 0.37)
      f.groupe.userData.plan = b
      fumees.push(f)
    }
  }
  for (const f of fumees) groupe.add(f.groupe)
  const roue = poser({ o: 'moulin_roue', en: [-8 + 2.8 * 1.2 * GROS, -3.6 - 1.3 * 1.2 * GROS], k: 1.2 }, niveau(-4) + 0.7)
  const barrage = poser({ o: 'hutte_barrage', en: [centre(-19), -19] }, niveau(-19) + 0.5)
  barrage.scale.x = (largeur(-19) + 1.5) / 7.2
  const barques = BARQUES.map((b) => poser(b, 1))

  // ─── La voie et le petit train (il ne passe pas le pont : il est emporté) ───
  const rail = new MeshStandardMaterial({ color: hexton('bois', 0.6), roughness: 0.9 })
  for (let i = 0; i < VOIE.length - 1; i++) {
    const [a, b] = [VOIE[i], VOIE[i + 1]].map(([x, z, y]) => new Vector3(x, y + 0.12, z))
    if (Math.abs((a.x + b.x) / 2) < 7) continue
    const g = new Mesh(new CylinderGeometry(0.42, 0.42, a.distanceTo(b), 4, 1), rail)
    g.position.copy(a).add(b).multiplyScalar(0.5)
    g.quaternion.setFromUnitVectors(Y, b.clone().sub(a).normalize())
    if (a.z === b.z) g.userData.voie = true          // là où les vrais rails du jeu sont posés (src/survol.ts)
    groupe.add(g)
  }
  const ligne = VOIE.slice(0, 6).map(([x, z, y]) => new Vector3(x, y + 0.45, z))
  const cumul = [0]
  for (let i = 1; i < ligne.length; i++) cumul.push(cumul[i - 1] + ligne[i].distanceTo(ligne[i - 1]))
  const total = cumul[cumul.length - 1]
  const train = ['train_loco', 'train_wagon', 'train_wagon'].map((o) => poser({ o, en: [0, 0], k: 1.35 }, 0))
  const vapeur = new Fumee(new Vector3(), 1.1, 0, 5)
  groupe.add(vapeur.groupe)
  const surLigne = (s: number): { p: Vector3; l: number } => {
    const d = Math.max(0, Math.min(total, s))
    let i = 0
    while (i < ligne.length - 2 && cumul[i + 1] < d) i++
    const v = ligne[i + 1].clone().sub(ligne[i])
    return { p: ligne[i].clone().addScaledVector(v, (d - cumul[i]) / (cumul[i + 1] - cumul[i])), l: Math.atan2(-v.z, v.x) }
  }
  const LONG = 4.6                                    // d'un wagon au suivant (m)
  function rouler(t: number): void {
    const A = 2 * LONG + 3, B = total - 4, T = 26, u = (t / T) % 2
    const v = u < 1 ? u : 2 - u, k = Math.min(1, Math.max(0, (v - 0.08) / 0.84)), s = A + (B - A) * k * k * (3 - 2 * k)
    train.forEach((m, i) => { const q = surLigne(s - i * LONG); m.position.copy(q.p); m.rotation.y = q.l })
    vapeur.ou.copy(train[0].position).add(new Vector3(1.2, 2.6, 0))
    vapeur.image(t * 2.2, k > 0 && k < 1 ? 1 : 0.35)
  }

  // ─── La rivière : de la source au large ; les cascades de la montagne ; l'écume ───
  const eaux: Eau[] = []
  const nv = (z: number) => niveau(z)
  const fil = (z0: number, z1: number, pas: number, dy = 0) => { const p: Vector3[] = []; for (let z = z0; z <= z1; z += pas) p.push(new Vector3(centre(z), nv(z) + dy, z)); return p }
  const BOUT = EMBOUCHURE + 5, lit = fil(SOURCE_Z, BOUT, 0.8)
  // (dans la mer, le courant finit en langue arrondie, pas en bord droit)
  const langue = (z: number) => Math.sqrt(Math.max(0.01, 1 - Math.max(0, (z - 55) / (BOUT - 55)) ** 2))
  eaux.push(new Eau(lit, { largeur: lit.map((p) => (largeur(p.z) + 0.8) * langue(p.z)), vitesse: 1.6, motif: 3.2, couleur: hexton('eau', 2.2), clair: '#D3EEF4' }))
  for (const [zr, h] of RAPIDES) {
    if (zr > 0) continue
    const marche = fil(zr - 1.1, zr + 1.3 + h * 0.4, 0.3, 0.12)
    eaux.push(new Eau(marche, { genre: 'chute', largeur: marche.map((p) => largeur(p.z) * (h > 1 ? 1.25 : 0.96)), vitesse: 2.4 + h, motif: 1.3, couleur: '#B9E1EE', opacite: 0.95 }))
    const pied = fil(zr + 1 + h * 0.3, zr + 2.6 + h * 0.8, 0.3, 0.16)
    eaux.push(new Eau(pied, { genre: 'ecume', largeur: pied.map((p) => largeur(p.z) * 1.1), vitesse: 1, motif: 1.4 }))
  }
  // les ruisseaux : ils suivent le sol creusé pour eux, et passent sous la voie (les petits ponts de pierre)
  for (const [nom, l] of Object.entries(RUISSEAUX)) {
    const jardin = nom === 'jardin'
    const courbe = new CatmullRomCurve3(l.map(([x, z]) => new Vector3(x, 0, z)), false, 'centripetal')
    const bouts: Vector3[][] = [[]]
    for (const q of courbe.getSpacedPoints(Math.round(courbe.getLength() / 0.7))) {
      if (Math.abs(q.x - centre(q.z)) < largeur(q.z) / 2) { if (bouts[bouts.length - 1].length) bouts.push([]); continue }
      bouts[bouts.length - 1].push(q.setY(jardin ? Math.max(RUISSEAU_JARDIN.pres(q.x, q.z)[1], hauteur(q.x, q.z)) + 0.05 : hauteur(q.x, q.z) + 0.3))
    }
    for (const b of bouts) if (b.length > 2) eaux.push(new Eau(b, { largeur: jardin && b === bouts[0] ? b.map((_, i) => largeurEau(i * 0.7, 1.5)) : 1.5, vitesse: 0.9, motif: 1.4, couleur: hexton('eau', 2.2), clair: '#D3EEF4' }))
  }
  // l'écume le long de la côte : une ligne blanche qui avance et recule
  const cote = [...LITTORAL, LITTORAL[0]].filter(([x, z]) => !(Math.abs(x - centre(62)) < 12 && z > 50)).map(([x, z]) => new Vector3(x, 0.2, z))
  const morceaux: Vector3[][] = [[]]
  for (const p of cote) { const m = morceaux[morceaux.length - 1], q = m[m.length - 1]; if (q && q.distanceTo(p) > 16) morceaux.push([p]); else m.push(p) }
  const ressac = morceaux.filter((m) => m.length > 2).map((m) => new Eau(m, { genre: 'ecume', largeur: 2.6, vitesse: 0.25, motif: 2.6, opacite: 0.8 }))
  const tourPhare = Array.from({ length: 19 }, (_, i) => new Vector3(PHARE.x + Math.cos(i / 9 * Math.PI) * PHARE.r, 0.2, PHARE.z + Math.sin(i / 9 * Math.PI) * PHARE.r))
  ressac.push(new Eau(tourPhare, { genre: 'ecume', largeur: 2.2, vitesse: 0.25, motif: 2.2, opacite: 0.8 }))
  eaux.push(...ressac)
  for (const e of eaux) groupe.add(e.mesh)

  // ─── La digue du phare : à demi sous l'eau, à marée haute on ne voit que des pierres ───
  const digue: T3[] = Array.from({ length: 19 }, (_, i) => { const u = i / 18, [a, b] = DIGUE; return [a[0] + (b[0] - a[0]) * u + Math.sin(i * 2.1) * 0.7, a[1] + (b[1] - a[1]) * u, 0.85 + (i % 3) * 0.2] })

  // ─── Les arbres et les rochers : rien sur l'eau, les chemins, la voie, ni dans les murs ───
  const occupe = (x: number, z: number, m: number) => BATIMENTS.some((b) => Math.hypot(b.en[0] - x, b.en[1] - z) < m + (b.o === 'quai' ? 9 : b.o === 'pont' ? 6 : b.o === 'alpage_ferme' ? 7 : 1.8))
  const devant = (x: number, z: number) => BATIMENTS.some((b) => z > b.en[1] && z < b.en[1] + 7 && Math.abs(x - b.en[0]) < 3)          // un arbre ne cache pas une façade
  const libre = (x: number, z: number, m = 1.6) => { const y = hauteur(x, z); return y > 2 && Math.abs(x - centre(z)) > largeur(z) / 2 + (z > SOURCE_Z ? 2 : 0) && voie(x, z)[0] > 3.2 && !surChemin(x, z, 1.1) && ruisseau(x, z) > 2.4 && !occupe(x, z, m) && !devant(x, z) && !nu(x, z) }
  const taille = (l: [number, number][], a: number, b: number): T3[] => l.map(([x, z], i) => [x, z, a + (((i * 37) % 11) / 11) * (b - a)])
  const est = (x: number, z: number) => x > 12 || z < -58
  const sapins = semer(1500, ZONE.x0, ZONE.x1, -170, 60, (x, z) => bois(x, z) > 0.35 + ((x * 13 + z * 7) % 1) * 0.3 && (est(x, z) || (x * 3 + z) % 5 < 1.5) && penteEn(x, z) < 1.25 && libre(x, z), 9)
  groupe.add(bosquet(taille(sapins, 1.7, 2.6), hauteur, hexton('sapin', 2.3)))
  const ronds = [
    ...semer(620, ZONE.x0, ZONE.x1, -120, 62, (x, z) => bois(x, z) > 0.3 && !est(x, z) && penteEn(x, z) < 1 && libre(x, z), 21),
    ...semer(130, 14, 130, -60, 56, (x, z) => bois(x, z) > 0.2 && hauteur(x, z) < 20 && penteEn(x, z) < 1 && libre(x, z), 22),
    ...semer(120, -125, 130, -60, 56, (x, z) => penteEn(x, z) < 0.7 && hauteur(x, z) < 24 && libre(x, z), 23),                         // des arbres seuls dans les prés
  ]
  groupe.add(feuillus(taille(ronds, 1.7, 2.7)))
  const pierres = semer(150, ZONE.x0, ZONE.x1, -60, 78, (x, z) => { const d = terre(x, z); return d > -4 && d < 3 && Math.abs(x - centre(z)) > 12 && !(x > -76 && x < -28 && z > 40) && Math.hypot(x - 47, z - 56) > 9 && bruit(x, z, 14) > 0.46 }, 31)
  const auxCascades: T3[] = RAPIDES.filter(([z]) => z < 0).flatMap(([z, h], i) => [-0.62, 0.6].map((f, j) => [centre(z) + f * largeur(z), z + (j - 0.5), 0.8 + 0.25 * h + (i % 3) * 0.1] as T3))
  groupe.add(rochers([...taille(pierres, 0.7, 2.3), ...digue, ...auxCascades], (x, z) => Math.max(-0.5, hauteur(x, z)), hexton('pierre', 1.9)))

  // ─── La Grande Lanterne : son cristal est fendu, la lueur hésite ───
  const feu = lanterneRallumee()              // après la fête : la lumière choisie, franche
  const halo = lueur(feu ? '#FFFFFF' : '#FFDC73')
  if (feu) halo.material.color.copy(feu)
  halo.position.set(SOMMET.x, hauteur(SOMMET.x, SOMMET.z) + 5.65 * 1.15 * GROS, SOMMET.z)
  // (sur le ciel clair, une lueur ajoutée au bleu ferait un rond blanc : celle-ci se pose dessus, dorée)
  Object.assign(halo.material, { fog: false, blending: NormalBlending })
  if (!trou(SOMMET.x, SOMMET.z)) groupe.add(halo)

  return {
    groupe,
    image(t: number) {
      coulerTout(eaux, t)
      ressac.forEach((e, i) => { e.mesh.position.y = 0.05 * Math.sin(t * 0.9 + i); (e.mesh.material as MeshStandardMaterial).opacity = 0.62 + 0.22 * Math.sin(t * 0.9 + i * 1.7) })
      for (const f of fumees) f.image(t)
      rouler(t)
      roue.rotation.x = -t * 0.9
      barques.forEach((b, i) => { b.rotation.z = 0.05 * Math.sin(t * 1.1 + i * 2); b.position.y = 1 + 0.08 * Math.sin(t * 1.3 + i) })
      const k = 0.5 + 0.2 * Math.sin(t * 1.3) + 0.14 * Math.sin(t * 4.7 + 1) * (Math.sin(t * 0.37) > 0.2 ? 1 : 0.2)
      halo.scale.setScalar(feu ? 26 + Math.sin(t * 1.1) : 13 + 8 * k)
      halo.material.opacity = feu ? 0.92 : Math.max(0.2, Math.min(0.85, k + 0.15))
    },
  }
}

/** La mer autour du bateau, jusqu'à l'horizon : claire près de nous, plus profonde au loin (la couleur se fond d'un
 *  anneau à l'autre, sans bord), avec des crêtes de vagues qui naissent et s'effacent. `avance` : le chemin fait (m). */
export function monterMer(): { groupe: Group; image(t: number, avance?: number): void } {
  const groupe = new Group()
  const RAYONS = [0, 6, 14, 26, 42, 70, 700], PROFONDEUR = [0, 0.08, 0.3, 0.6, 0.85, 1, 1], TOURS = 48
  // (les deux bleus de la mer du quai, atelier/objets/quai_mer.py : c'est la même mer)
  const pres = new Color('#4E9CC2'), loin = new Color('#3F8BB5')
  const eau = new RingGeometry(0, 1, TOURS, RAYONS.length - 1), p = eau.getAttribute('position'), col = new Float32Array(p.count * 3)
  for (let i = 0; i < p.count; i++) {
    const k = Math.floor(i / (TOURS + 1)), a = ((i % (TOURS + 1)) / TOURS) * Math.PI * 2
    p.setXYZ(i, Math.cos(a) * RAYONS[k], Math.sin(a) * RAYONS[k], 0)
    pres.clone().lerp(loin, PROFONDEUR[k]).toArray(col, i * 3)
  }
  eau.setAttribute('color', new BufferAttribute(col, 3))
  eau.rotateX(-Math.PI / 2)
  groupe.add(new Mesh(eau, new MeshStandardMaterial({ vertexColors: true, roughness: 0.7 })))
  const N = 320, PROFOND = 90
  const cretes = new InstancedMesh(new CircleGeometry(1, 6).rotateX(-Math.PI / 2), new MeshStandardMaterial({ color: '#A9D6E8', roughness: 0.8, transparent: true, opacity: 0.5, depthWrite: false }), N)
  cretes.frustumCulled = false
  const m = new Matrix4(), q = new Quaternion(), ou = new Vector3(), k = new Vector3()
  const hasard = (i: number, g: number) => { const v = Math.sin(i * 127.1 + g * 311.7) * 43758.5453; return v - Math.floor(v) }
  groupe.add(cretes)
  return {
    groupe,
    image(t: number, avance = 0) {
      for (let i = 0; i < N; i++) {
        const z = -((((hasard(i, 1) * PROFOND - avance) % PROFOND) + PROFOND) % PROFOND) + 20
        const vie = Math.sin(t * (0.5 + 0.4 * hasard(i, 2)) + hasard(i, 3) * 6.28), g = Math.max(0, 0.45 + 0.55 * vie)
        ou.set((hasard(i, 4) - 0.5) * 110, 0.012, z)
        k.set((0.35 + 0.5 * hasard(i, 5)) * g, 1, (0.07 + 0.07 * hasard(i, 6)) * g)
        cretes.setMatrixAt(i, m.compose(ou, q, k))
      }
      cretes.instanceMatrix.needsUpdate = true
    },
  }
}
