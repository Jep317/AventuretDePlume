// La sonde des traversées EN JEU (22/12, après « ta détection laisse passer de trop grosses collisions ») :
// pendant qu'une page jouable tourne (un robot la joue), elle relit à chaque image la peau de chaque personnage,
// point par point, contre la VRAIE forme de tout ce qui est solide dans la scène : meubles, décor, objets, et ce
// que la page fabrique elle-même. Le contrôle des tableaux (outils/controle.ts) ne jugeait que les volumes
// déclarés (`proxy`) et seulement les gestes rangés dans scene/*.json : le décor n'en a aucun et les pages
// jouables (marches, sauts, poses assises, livraisons) n'étaient jugées par personne. D'où les grosses traversées
// vues par Jérémie (table du grenier, vitrine, boîtes de la rue, banc du capitaine, porte et casier de la poste).
//
// Ce qui est SOLIDE : chaque morceau FERMÉ d'un maillage (toutes ses arêtes partagées par deux faces, une fois les
// points confondus soudés) ; un plan (tapis, eau, sol, affiche) n'a pas d'intérieur et n'est pas jugé. Un point est
// DEDANS quand deux rayons qui en partent traversent la surface du morceau un nombre impair de fois ; sa
// PROFONDEUR est sa distance à la surface la plus proche.
//
// Les seuils (README, « Les traversées en jeu ») : moins de 5 mm, rien ; de 5 mm à 1,5 cm, FRÔLEMENT (listé,
// toléré : une main qui effleure, un pied posé) ; 1,5 cm et plus, GROSSE traversée, même une seule image : la page
// est À REPRENDRE.
//
// Mise en route : `#sonde` dans l'adresse, ou `window.__SONDE = true` avant le chargement (outils/sonde.cjs le fait
// pour les robots). `window.sonde.rapport()` rend le relevé ; si la page a `window.__sondeEcrire` (le robot), le
// relevé lui est envoyé à chaque nouveauté.
import { Box3, Matrix4, Mesh, MeshBasicMaterial, SphereGeometry, Vector3, type BufferGeometry, type Material, type Object3D, type Scene, type SkinnedMesh, type WebGLRenderer, type Camera } from 'three'

/** Le rond rouge posé sur le pire point d'une grosse traversée, le temps que le robot prenne l'image. */
const ROND = new MeshBasicMaterial({ color: '#FF2020', transparent: true, opacity: 0.75, depthTest: false })

export const FROLEMENT = 0.005
export const GROSSE = 0.015

interface Morceau { box: Box3; tri: Float32Array; n: number }
interface Solide { mesh: Mesh; nom: string; genre: string; morceaux: Morceau[] }
export interface Traversee {
  qui: string; dans: string; genre: string; os: string
  /** Profondeur la plus grande (m), quand (s depuis le début de la page), où (monde), dans quel moment de la page. */
  max: number; quand: number; ou: [number, number, number]; moment: string
  /** Nombre d'images où elle se voit (au-dessus du frôlement), et la durée de la première à la dernière. */
  images: number; debut: number; fin: number
  /** Images où le pire point de la traversée était dans le champ de la caméra, et la plus grande profondeur alors. */
  aLEcran: number; maxEcran: number
}

const morceauxDe = new WeakMap<BufferGeometry, Morceau[]>()

/** Les morceaux fermés d'une géométrie, dans son propre repère. */
export function morceaux(g: BufferGeometry): Morceau[] {
  const deja = morceauxDe.get(g)
  if (deja) return deja
  const pos = g.attributes.position
  const n = pos.count
  const idx = g.index ? Array.from(g.index.array) : Array.from({ length: n }, (_, i) => i)
  // Souder les points confondus (Blender sépare les points à chaque arête vive).
  const cle = new Map<string, number>()
  const soude = new Int32Array(n)
  const q = (v: number) => Math.round(v * 1e5)
  for (let i = 0; i < n; i++) {
    const k = `${q(pos.getX(i))},${q(pos.getY(i))},${q(pos.getZ(i))}`
    let s = cle.get(k)
    if (s === undefined) cle.set(k, (s = cle.size))
    soude[i] = s
  }
  // Morceaux : triangles reliés par un point soudé.
  const parent = Int32Array.from({ length: cle.size }, (_, i) => i)
  const racine = (a: number): number => { while (parent[a] !== a) a = parent[a] = parent[parent[a]]; return a }
  const nt = Math.floor(idx.length / 3)
  for (let t = 0; t < nt; t++) {
    const a = racine(soude[idx[3 * t]])
    for (const k of [1, 2]) { const b = racine(soude[idx[3 * t + k]]); if (a !== b) parent[b] = a }
  }
  const groupes = new Map<number, number[]>()
  for (let t = 0; t < nt; t++) {
    const r = racine(soude[idx[3 * t]])
    let l = groupes.get(r)
    if (!l) groupes.set(r, (l = []))
    l.push(t)
  }
  const out: Morceau[] = []
  for (const tris of groupes.values()) {
    // Fermé : chaque arête (entre points soudés) est vue un nombre pair de fois, et au moins 4 faces.
    if (tris.length < 4) continue
    const ar = new Map<number, number>()
    const N = cle.size
    for (const t of tris) for (const [u, v] of [[0, 1], [1, 2], [2, 0]]) {
      const a = soude[idx[3 * t + u]], b = soude[idx[3 * t + v]]
      if (a === b) continue
      const k = a < b ? a * N + b : b * N + a
      ar.set(k, (ar.get(k) ?? 0) + 1)
    }
    let ferme = true
    for (const c of ar.values()) if (c % 2) { ferme = false; break }
    if (!ferme) continue
    const tri = new Float32Array(tris.length * 9)
    const box = new Box3()
    const v = new Vector3()
    tris.forEach((t, j) => {
      for (let k = 0; k < 3; k++) {
        v.fromBufferAttribute(pos, idx[3 * t + k])
        tri.set([v.x, v.y, v.z], j * 9 + k * 3)
        box.expandByPoint(v)
      }
    })
    // Un morceau sans épaisseur (feuille posée à plat, fermée par construction) ne peut pas cacher une peau.
    const s = box.getSize(v)
    if (Math.min(s.x, s.y, s.z) < 2 * FROLEMENT) continue
    out.push({ box, tri, n: tris.length })
  }
  morceauxDe.set(g, out)
  return out
}

// ─── Géométrie : rayon contre triangle, distance d'un point à un triangle ───────────────────────────────────
const e1 = new Vector3(), e2 = new Vector3(), pv = new Vector3(), tv = new Vector3(), qv = new Vector3()
function coupe(o: Vector3, d: Vector3, t: Float32Array, i: number): boolean {
  e1.set(t[i + 3] - t[i], t[i + 4] - t[i + 1], t[i + 5] - t[i + 2])
  e2.set(t[i + 6] - t[i], t[i + 7] - t[i + 1], t[i + 8] - t[i + 2])
  pv.crossVectors(d, e2)
  const det = e1.dot(pv)
  if (Math.abs(det) < 1e-12) return false
  const inv = 1 / det
  tv.set(o.x - t[i], o.y - t[i + 1], o.z - t[i + 2])
  const u = tv.dot(pv) * inv
  if (u < 0 || u > 1) return false
  qv.crossVectors(tv, e1)
  const v = d.dot(qv) * inv
  if (v < 0 || u + v > 1) return false
  return e2.dot(qv) * inv > 1e-7
}
// Deux directions sans rapport avec les axes du décor (pas de rayon qui file le long d'une arête).
const D1 = new Vector3(0.2113, 0.9201, 0.3297).normalize()
const D2 = new Vector3(-0.7071, -0.3536, 0.6124).normalize()
function dedans(p: Vector3, m: Morceau): boolean {
  let a = 0, b = 0
  for (let i = 0; i < m.n * 9; i += 9) { if (coupe(p, D1, m.tri, i)) a++; if (coupe(p, D2, m.tri, i)) b++ }
  return (a & 1) === 1 && (b & 1) === 1
}
const A = new Vector3(), B = new Vector3(), C = new Vector3(), ab = new Vector3(), ac = new Vector3(), ap = new Vector3(), bp = new Vector3(), cp = new Vector3(), pr = new Vector3()
function distTri(p: Vector3, t: Float32Array, i: number): number {
  // Ericson, « closest point on triangle ».
  A.set(t[i], t[i + 1], t[i + 2]); B.set(t[i + 3], t[i + 4], t[i + 5]); C.set(t[i + 6], t[i + 7], t[i + 8])
  ab.subVectors(B, A); ac.subVectors(C, A); ap.subVectors(p, A)
  const d1 = ab.dot(ap), d2 = ac.dot(ap)
  if (d1 <= 0 && d2 <= 0) return p.distanceTo(A)
  bp.subVectors(p, B)
  const d3 = ab.dot(bp), d4 = ac.dot(bp)
  if (d3 >= 0 && d4 <= d3) return p.distanceTo(B)
  const vc = d1 * d4 - d3 * d2
  if (vc <= 0 && d1 >= 0 && d3 <= 0) return p.distanceTo(pr.copy(A).addScaledVector(ab, d1 / (d1 - d3)))
  cp.subVectors(p, C)
  const d5 = ab.dot(cp), d6 = ac.dot(cp)
  if (d6 >= 0 && d5 <= d6) return p.distanceTo(C)
  const vb = d5 * d2 - d1 * d6
  if (vb <= 0 && d2 >= 0 && d6 <= 0) return p.distanceTo(pr.copy(A).addScaledVector(ac, d2 / (d2 - d6)))
  const va = d3 * d6 - d5 * d4
  if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) return p.distanceTo(pr.copy(B).addScaledVector(C.sub(B), (d4 - d3) / (d4 - d3 + (d5 - d6))))
  const den = 1 / (va + vb + vc)
  return p.distanceTo(pr.copy(A).addScaledVector(ab, vb * den).addScaledVector(ac, vc * den))
}
/** De combien le point (repère du morceau) est enfoncé dans le morceau : 0 s'il est dehors. */
export function profondeur(p: Vector3, m: Morceau): number {
  if (!m.box.containsPoint(p) || !dedans(p, m)) return 0
  let d = Infinity
  for (let i = 0; i < m.n * 9; i += 9) d = Math.min(d, distTri(p, m.tri, i))
  return d
}

// ─── La scène : qui est un personnage, qui est solide ──────────────────────────────────────────────────────
const nomDe = (o: Object3D | null): { nom: string; genre: string } | null => {
  for (; o; o = o.parent) if (o.userData?.sonde) return o.userData.sonde as { nom: string; genre: string }
  return null
}
const visible = (o: Object3D | null): boolean => { for (; o; o = o.parent) if (!o.visible) return false; return true }
const opaque = (m: Material | Material[]): boolean => [m].flat().every((x) => x.visible !== false && !(x.transparent && x.opacity < 0.9) && x.colorWrite !== false)

function relire(monde: Scene): { peaux: { mesh: SkinnedMesh; qui: string }[]; solides: Solide[] } {
  const peaux: { mesh: SkinnedMesh; qui: string }[] = []
  const solides: Solide[] = []
  monde.traverse((o) => {
    const m = o as Mesh
    if (!m.isMesh || !visible(m)) return
    const n = nomDe(m)
    if ((m as SkinnedMesh).isSkinnedMesh) { peaux.push({ mesh: m as SkinnedMesh, qui: n?.genre === 'perso' ? n.nom : m.name || '?' }); return }
    if (n?.genre === 'perso') return          // ce que porte un personnage (béret, moustaches) bouge avec lui
    if (!opaque(m.material)) return           // zones à toucher, lueurs, reflets
    if ((m as unknown as { isInstancedMesh?: boolean }).isInstancedMesh) return
    const mc = morceaux(m.geometry)
    if (mc.length) solides.push({ mesh: m, nom: n?.nom ?? (m.name || 'forme de la page'), genre: n?.genre ?? 'page', morceaux: mc })
  })
  return { peaux, solides }
}

/** Le moment de la page, pour situer une traversée : ce que dit l'état de la page (lieu, moment), sinon l'adresse. */
function moment(): string {
  for (const k of ['tournee', 'pont', 'arrivee', 'tri', 'berge', 'chantier', 'halte', 'ponton', 'grenier', 'tempete', 'jouer']) {
    try {
      const e = (window as unknown as Record<string, { etat?: () => Record<string, unknown> }>)[k]?.etat?.()
      if (e) return [k, e.lieu, e.moment, e.enCours, e.tableau, e.etape].filter((x) => x != null && x !== '').join(' · ')
    } catch { /* la page n'est pas prête */ }
  }
  return location.pathname.split('/').pop() ?? ''
}

export interface Sonde { rapport(): { page: string; id: number; images: number; points: number; secondes: number; traversees: Traversee[] }; arreter(): void }

/** Branche la sonde sur une scène : elle relit la peau à chaque image (pas : une image sur `pas`). */
export function sonder(monde: Scene, vue?: { renderer: WebGLRenderer; camera: Camera }, pas = 1): Sonde {
  const debut = performance.now()
  const liste = new Map<string, Traversee>()
  let images = 0, points = 0, tour = 0, envoi = 0, change = false, vivant = true
  const p = new Vector3(), loc = new Vector3(), inv = new Matrix4(), boite = new Box3(), mb = new Box3()
  const ecrire = (window as unknown as { __sondeEcrire?: (s: string) => void }).__sondeEcrire
  // Une image de chaque grosse traversée à son pire, prise DANS l'image même (pas un instant plus tard : le
  // personnage aurait bougé), avec un rond rouge sur le point ; seulement si le point est à l'écran.
  const voir = (window as unknown as { __sondeVoir?: (cle: string, image: string) => void }).__sondeVoir
  const vus = new Map<string, number>()
  const ndc = new Vector3()
  const aLEcran = (ou: Vector3): boolean => {
    if (!vue) return true
    ndc.copy(ou).project(vue.camera)
    return ndc.z > -1 && ndc.z < 1 && Math.abs(ndc.x) < 1 && Math.abs(ndc.y) < 1
  }
  const montrer = (cle: string, ou: Vector3, d: number) => {
    if (!voir || !vue || d < GROSSE || d < (vus.get(cle) ?? 0) + 0.01) return
    vus.set(cle, d)
    const r = new Mesh(new SphereGeometry(0.03, 12, 8), ROND)
    r.position.copy(ou)
    r.scale.setScalar(Math.max(1, ou.distanceTo(vue.camera.getWorldPosition(ndc)) / 2.5))          // visible de loin aussi
    r.renderOrder = 99
    monde.add(r)
    vue.renderer.render(monde, vue.camera)
    const image = vue.renderer.domElement.toDataURL('image/jpeg', 0.7)
    r.removeFromParent()
    voir(cle, image)
  }
  const id = Date.now()
  const rapport = () => ({ page: location.pathname.split('/').pop() ?? '', id, images, points, secondes: Math.round((performance.now() - debut) / 100) / 10, traversees: [...liste.values()].sort((a, b) => b.max - a.max) })
  const image = () => {
    if (!vivant) return
    requestAnimationFrame(image)
    if (++tour % pas) return
    const t = (performance.now() - debut) / 1000
    monde.updateMatrixWorld()
    const { peaux, solides } = relire(monde)
    if (!peaux.length) return
    images++
    let ici = ''
    for (const { mesh, qui } of peaux) {
      const pos = mesh.geometry.attributes.position
      const si = mesh.geometry.attributes.skinIndex, sw = mesh.geometry.attributes.skinWeight
      // Les points de la peau, replacés (os et formes) : une fois pour tous les solides.
      const W = new Float32Array(pos.count * 3)
      boite.makeEmpty()
      for (let i = 0; i < pos.count; i++) {
        mesh.getVertexPosition(i, p).applyMatrix4(mesh.matrixWorld)
        W[3 * i] = p.x; W[3 * i + 1] = p.y; W[3 * i + 2] = p.z
        boite.expandByPoint(p)
      }
      points += pos.count
      for (const s of solides) {
        mb.setFromObject(s.mesh)
        if (!mb.intersectsBox(boite)) continue
        inv.copy(s.mesh.matrixWorld).invert()
        const echelle = s.mesh.matrixWorld.getMaxScaleOnAxis()
        let pire = 0, ip = -1
        for (let i = 0; i < pos.count; i++) {
          p.set(W[3 * i], W[3 * i + 1], W[3 * i + 2])
          if (!mb.containsPoint(p)) continue
          loc.copy(p).applyMatrix4(inv)
          for (const m of s.morceaux) {
            const d = profondeur(loc, m) * echelle
            if (d > pire) { pire = d; ip = i }
          }
        }
        if (pire < FROLEMENT) continue
        // L'os qui porte le plus ce point : pour dire « la main », « le pied », « la queue ».
        let os = '?'
        if (si && sw) {
          let k = 0
          for (let j = 1; j < 4; j++) if (sw.getComponent(ip, j) > sw.getComponent(ip, k)) k = j
          os = mesh.skeleton.bones[si.getComponent(ip, k)]?.name ?? '?'
        }
        const cle = `${qui}|${s.nom}`
        const tr = liste.get(cle)
        ici ||= moment()
        const pt = new Vector3(W[3 * ip], W[3 * ip + 1], W[3 * ip + 2])
        const ecran = aLEcran(pt)
        if (ecran) montrer(cle, pt, pire)
        if (!tr) {
          liste.set(cle, { qui, dans: s.nom, genre: s.genre, os, max: pire, quand: t, ou: [W[3 * ip], W[3 * ip + 1], W[3 * ip + 2]].map((x) => Math.round(x * 100) / 100) as [number, number, number], moment: ici, images: 1, debut: t, fin: t, aLEcran: ecran ? 1 : 0, maxEcran: ecran ? pire : 0 })
          change = true
        } else {
          tr.images++
          if (ecran) { tr.aLEcran++; tr.maxEcran = Math.max(tr.maxEcran, pire) }
          tr.fin = t
          if (pire > tr.max) {
            if (tr.max < GROSSE && pire >= GROSSE) change = true
            Object.assign(tr, { max: pire, quand: t, os, moment: ici, ou: [W[3 * ip], W[3 * ip + 1], W[3 * ip + 2]].map((x) => Math.round(x * 100) / 100) })
          }
        }
      }
    }
    if (ecrire && (change || performance.now() - envoi > 3000)) { ecrire(JSON.stringify(rapport())); envoi = performance.now(); change = false }
  }
  requestAnimationFrame(image)
  const S: Sonde = { rapport, arreter: () => { vivant = false; ecrire?.(JSON.stringify(rapport())) } }
  ;(window as unknown as { sonde: Sonde }).sonde = S
  return S
}

