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
// Et l'ÉCART entre deux personnages arrêtés (src/ecart.ts) : trop près l'un de l'autre, la paire est listée aussi.
// `window.__SONDE = 'ecarts'` (ECARTS=1 pour un robot) : l'écart seul, sans les traversées ; presque gratuit, il suit
// même les pages trop lourdes pour la sonde entière.
//
// Mise en route : `#sonde` dans l'adresse, ou `window.__SONDE = true` avant le chargement (outils/sonde.cjs le fait
// pour les robots). `window.sonde.rapport()` rend le relevé ; si la page a `window.__sondeEcrire` (le robot), le
// relevé lui est envoyé à chaque nouveauté.
import { BackSide, Box3, Matrix4, Mesh, MeshBasicMaterial, Raycaster, SphereGeometry, Vector3, type Object3D, type Scene, type SkinnedMesh, type WebGLRenderer, type Camera } from 'three'
import { FROLEMENT, GROSSE, morceaux, opaque, profondeur, type Morceau } from './solides'
import { Ecarts, type Proximite } from './ecart'
export { FROLEMENT, GROSSE, morceaux, profondeur }

/** Le rond rouge posé sur le pire point d'une grosse traversée, le temps que le robot prenne l'image. */
const ROND = new MeshBasicMaterial({ color: '#FF2020', transparent: true, opacity: 0.75, depthTest: false })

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

// ─── La scène : qui est un personnage, qui est solide ──────────────────────────────────────────────────────
const nomDe = (o: Object3D | null): { nom: string; genre: string } | null => {
  for (; o; o = o.parent) if (o.userData?.sonde) return o.userData.sonde as { nom: string; genre: string }
  return null
}
const visible = (o: Object3D | null): boolean => { for (; o; o = o.parent) if (!o.visible) return false; return true }

function relire(monde: Scene, peauxSeules = false): { peaux: { mesh: SkinnedMesh; qui: string }[]; solides: Solide[] } {
  const peaux: { mesh: SkinnedMesh; qui: string }[] = []
  const solides: Solide[] = []
  monde.traverse((o) => {
    const m = o as Mesh
    if (!m.isMesh || !visible(m)) return
    const n = nomDe(m)
    if ((m as SkinnedMesh).isSkinnedMesh) { peaux.push({ mesh: m as SkinnedMesh, qui: n?.genre === 'perso' ? n.nom : m.name || '?' }); return }
    if (peauxSeules || n?.genre === 'perso') return          // ce que porte un personnage (béret, moustaches) bouge avec lui
    if (!opaque(m.material)) return           // zones à toucher, lueurs, reflets
    if ([m.material].flat().every((x) => x.side === BackSide)) return          // la voûte du ciel, vue du dedans : on y est, on ne la traverse pas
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

export interface Sonde { rapport(): { page: string; id: number; images: number; points: number; secondes: number; traversees: Traversee[]; proximites: Proximite[] }; arreter(): void }

/** Branche la sonde sur une scène : elle relit la peau à chaque image (pas : une image sur `pas`). */
export function sonder(monde: Scene, vue?: { renderer: WebGLRenderer; camera: Camera }, pas = 1): Sonde {
  const debut = performance.now()
  const liste = new Map<string, Traversee>()
  let images = 0, points = 0, tour = 0, envoi = 0, change = false, vivant = true
  const p = new Vector3(), loc = new Vector3(), inv = new Matrix4(), boite = new Box3(), mb = new Box3(), lb = new Box3()
  const ecrire = (window as unknown as { __sondeEcrire?: (s: string) => void }).__sondeEcrire
  // Une image de chaque grosse traversée à son pire, prise DANS l'image même (pas un instant plus tard : le
  // personnage aurait bougé), avec un rond rouge sur le point ; seulement si le point est à l'écran.
  const voir = (window as unknown as { __sondeVoir?: (cle: string, image: string) => void }).__sondeVoir
  const vus = new Map<string, number>()
  const ndc = new Vector3()
  // À l'écran : dans le champ de la caméra ET pas caché par autre chose (un mur, une maison, le corps du personnage
  // lui-même : une queue enfoncée derrière lui ne se voit pas). Le rayon de la caméra au point ne compte pas le solide
  // où le point est entré, ni ce qui est à moins de 10 cm du point (la peau qui y entre).
  const rayon = new Raycaster()
  const dernier = new Map<string, number>()
  const aLEcran = (ou: Vector3, dans: Object3D, cle: string, t: number, pire: number): boolean => {
    if (!vue) return true
    ndc.copy(ou).project(vue.camera)
    if (!(ndc.z > -1 && ndc.z < 1 && Math.abs(ndc.x) < 1 && Math.abs(ndc.y) < 1)) return false
    if (t - (dernier.get(cle) ?? -1) < 0.25) return vuDernier.get(cle) ?? true
    dernier.set(cle, t)
    const oeil = vue.camera.getWorldPosition(new Vector3())
    const d = oeil.distanceTo(ou)
    rayon.set(oeil, ou.clone().sub(oeil).normalize())
    rayon.far = d - 0.1
    rayon.camera = vue.camera          // les images toujours face à la caméra (bulles, pictos) en ont besoin
    // Le solide lui-même cache le point quand sa surface, sur le rayon, est bien plus loin du point que la profondeur :
    // une queue enfouie au fond d'une maison ne se voit pas ; une main 3 cm dans un plateau vu de dessus, si.
    const vu = !rayon.intersectObject(monde, true).some((h) => (h.object !== dans || h.distance < d - pire - 0.05) && (h.object as Mesh).isMesh && visible(h.object) && opaque((h.object as Mesh).material))
    vuDernier.set(cle, vu)
    return vu
  }
  const vuDernier = new Map<string, boolean>()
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
  // L'image d'une paire trop proche, telle que l'enfant la voit (sans rond : le défaut est le voisinage entier).
  const montrerPaire = (cle: string) => {
    if (!voir || !vue) return
    vue.renderer.render(monde, vue.camera)
    voir(cle, vue.renderer.domElement.toDataURL('image/jpeg', 0.7))
  }
  const ecarts = new Ecarts()
  const ecartsSeuls = (window as unknown as { __SONDE?: unknown }).__SONDE === 'ecarts'
  let dernierEcart = -1
  const dansLeChamp = (ou: Vector3) => { if (!vue) return true; ndc.copy(ou).project(vue.camera); return ndc.z > -1 && ndc.z < 1 && Math.abs(ndc.x) < 1 && Math.abs(ndc.y) < 1 }
  const id = Date.now()
  const rapport = () => ({ page: location.pathname.split('/').pop() ?? '', id, images, points, secondes: Math.round((performance.now() - debut) / 100) / 10, traversees: [...liste.values()].sort((a, b) => b.max - a.max), proximites: [...ecarts.liste.values()].sort((a, b) => b.dedans - a.dedans || (a.vide ?? 1) - (b.vide ?? 1)) })
  // SONDE_PART=0.3 (outils/sonde.cjs) : la sonde ne prend que cette part du temps. Moins d'images relues, mais les longs
  // robots (la nuit, « Là-haut ») gardent leur allure au lieu de dépasser leurs délais.
  const part = (window as unknown as { __SONDE_PART?: number }).__SONDE_PART || 1
  let reprendre = 0
  const image = () => {
    if (!vivant) return
    requestAnimationFrame(image)
    if (++tour % pas || performance.now() < reprendre) return
    const t0 = performance.now()
    relever()
    if (part < 1) reprendre = performance.now() + (performance.now() - t0) * (1 / part - 1)
  }
  const relever = () => {
    const t = (performance.now() - debut) / 1000
    monde.updateMatrixWorld()
    if (ecartsSeuls && t - dernierEcart < 0.25) return
    const { peaux, solides } = relire(monde, ecartsSeuls)
    if (!peaux.length) return
    images++
    if (t - dernierEcart >= 0.25) {
      dernierEcart = t
      if (ecarts.relever(peaux, t, moment, dansLeChamp, montrerPaire)) change = true
    }
    let ici = ''
    if (!ecartsSeuls) for (const { mesh, qui } of peaux) {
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
        // Seulement les morceaux qui touchent la boîte du personnage (une forêt d'un seul maillage en a des centaines).
        lb.copy(boite).applyMatrix4(inv)
        const pres = s.morceaux.filter((m) => m.box.intersectsBox(lb))
        if (!pres.length) continue
        let pire = 0, ip = -1
        for (let i = 0; i < pos.count; i++) {
          p.set(W[3 * i], W[3 * i + 1], W[3 * i + 2])
          if (!mb.containsPoint(p)) continue
          loc.copy(p).applyMatrix4(inv)
          for (const m of pres) {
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
        const ecran = pire >= GROSSE && aLEcran(pt, s.mesh, cle, t, pire)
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
  // Après le chargement de la page : relire toutes les formes ne doit pas retarder son ouverture.
  if (document.readyState === 'complete') requestAnimationFrame(image)
  else addEventListener('load', () => requestAnimationFrame(image), { once: true })
  const S: Sonde = { rapport, arreter: () => { vivant = false; ecrire?.(JSON.stringify(rapport())) } }
  ;(window as unknown as { sonde: Sonde }).sonde = S
  return S
}

