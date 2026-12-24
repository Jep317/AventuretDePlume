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
// LE PAS FIN (24/12, « on trouve encore énormément de collisions ») : un robot joue 4 à 8 fois trop vite et la page, qui
// dessine sans carte graphique, ne montrait qu'une image par seconde de jeu : un petit saut passait entre deux. Avec
// `window.__SONDE_FIN` (outils/relecture/collisions.cjs), le jeu avance de 0,1 s par image et rien n'est dessiné, sauf
// les films : dix images par seconde de JEU, plus vite qu'avant.
//
// Une chose MINCE (planche, panneau : moins de 3 cm) ne peut pas cacher 1,5 cm de peau : on y mesure de combien le
// membre ressort des DEUX côtés (transpercer, src/solides.ts).
//
// Mise en route : `#sonde` dans l'adresse, ou `window.__SONDE = true` avant le chargement (outils/sonde.cjs le fait
// pour les robots). `window.sonde.rapport()` rend le relevé ; si la page a `window.__sondeEcrire` (le robot), le
// relevé lui est envoyé à chaque nouveauté.
import { BackSide, Box3, Matrix4, Mesh, Raycaster, Vector3, type BufferGeometry, type Object3D, type PerspectiveCamera, type Scene, type SkinnedMesh, type WebGLRenderer } from 'three'
import { FROLEMENT, GROSSE, epaisseur, morceaux, opaque, profondeur, transpercer, type Morceau } from './solides'
import { Ecarts, type Proximite } from './ecart'
import { Films } from './sonde-film'
export { FROLEMENT, GROSSE, morceaux, profondeur }

interface Solide { mesh: Mesh; nom: string; genre: string; morceaux: Morceau[]; creux: Object3D | null }
export interface Traversee {
  qui: string; dans: string; genre: string; os: string
  /** Profondeur la plus grande (m), quand (s de jeu depuis le début de la page), où (monde), dans quel moment de la page. */
  max: number; quand: number; ou: [number, number, number]; moment: string
  /** Le même moment, en clair : la page, le lieu, l'étape (la page de relecture range d'après eux). */
  etat: EtatPage
  /** Nombre d'images où elle se voit (au-dessus du frôlement), sa durée en secondes de jeu, la première et la dernière. */
  images: number; duree: number; debut: number; fin: number
  /** L'objet bougeait pendant ce temps : le personnage le porte ou le pousse, il est normal que sa main y touche. */
  porte?: boolean
  /** Images où elle était à l'écran, et la plus grande profondeur alors. */
  aLEcran: number; maxEcran: number
  /** Le nom de son film (window.__sondeVoir), s'il y en a un. */
  photo?: string
}
export interface EtatPage { page: string; lieu: string; etape: string; moment: string }

// ─── La scène : qui est un personnage, qui est solide ──────────────────────────────────────────────────────
const nomDe = (o: Object3D | null): { nom: string; genre: string } | null => {
  for (; o; o = o.parent) if (o.userData?.sonde) return o.userData.sonde as { nom: string; genre: string }
  return null
}
/** Une cachette (`userData.creux`, en mètres : le grand sac du guet) : modelée pleine, elle est creuse pour qui y est entré
 *  par le haut, c'est-à-dire dont l'axe du corps est à moins de `creux` du sien. De côté, elle reste solide. */
const creuxDe = (o: Object3D | null): Object3D | null => { for (; o; o = o.parent) if (o.userData?.creux) return o; return null }
const visible = (o: Object3D | null): boolean => { for (; o; o = o.parent) if (!o.visible) return false; return true }
/** Une forme fabriquée par la page n'a pas de fiche : le nom du groupe où elle est rangée, sinon « forme de la page ». */
const nomDePage = (o: Object3D | null): string => { for (; o; o = o.parent) if (o.name) return o.name; return 'forme de la page' }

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
    if (mc.length) solides.push({ mesh: m, nom: n?.nom ?? nomDePage(m), genre: n?.genre ?? 'page', morceaux: mc, creux: creuxDe(m) })
  })
  return { peaux, solides }
}

// ─── Où en est la page ─────────────────────────────────────────────────────────────────────────────────────
const API = ['arrivee', 'tri', 'tournee', 'pont', 'riveEst', 'rive', 'grottes', 'bateau', 'nuit', 'montagne', 'train', 'annexePage', 'preparatifs', 'feteSommet', 'horloge', 'guet', 'essai', 'berge', 'chantier', 'halte', 'ponton', 'grenier', 'tempete', 'jouer']
/** Le moment de la page : ce que dit son état (lieu, étape, moment) ; une page ouverte dans une autre demande à celle-ci. */
function etatDePage(): EtatPage {
  const page = (location.pathname.split('/').pop() ?? '').replace('.html', '')
  const r: EtatPage = { page, lieu: '', etape: '', moment: '' }
  const fenetres: Window[] = [window]
  try { if (window.parent !== window && window.parent.document) fenetres.push(window.parent) } catch { /* une autre adresse */ }
  for (const f of fenetres) for (const k of API) {
    try {
      const e = (f as unknown as Record<string, { etat?: () => Record<string, any> }>)[k]?.etat?.()
      if (!e) continue
      r.lieu ||= String(e.lieu ?? e.ici ?? '')
      r.etape ||= String(e.etape ?? e.vue ?? '')
      r.moment ||= String(e.enCours?.moment ?? e.enCours ?? e.moment ?? '')
      if (r.lieu) return r
    } catch { /* la page n'est pas prête */ }
  }
  return r
}
const enMots = (e: EtatPage) => [e.page, e.lieu, e.moment, e.etape].filter(Boolean).join(' · ')
/** Le fondu au noir, une page endormie derrière une autre : l'enfant ne voit rien de ce qui s'y passe. */
function rideau(): boolean {
  const f = document.querySelector<HTMLElement>('#fondu')
  if (f && Number(getComputedStyle(f).opacity) > 0.6) return true
  try { const c = window.frameElement as HTMLElement | null; if (c && (c.classList.contains('dort') || c.hidden || getComputedStyle(c).opacity === '0')) return true } catch { /* une autre adresse */ }
  return !!document.documentElement.dataset.dort
}

export interface Rapport { page: string; id: number; images: number; points: number; secondes: number; traversees: Traversee[]; proximites: Proximite[]; lieux: Record<string, { etat: EtatPage; secondes: number }> }
export interface Sonde { rapport(): Rapport; arreter(): void }

/** Ce que la sonde sait d'une peau : où étaient ses os la dernière fois, ses arêtes, l'os de chaque point. */
interface Suivi { os: Float32Array; t: number; avant: number }
const aretesDe = new WeakMap<BufferGeometry, Uint32Array>()
function aretes(g: BufferGeometry): Uint32Array {
  let r = aretesDe.get(g)
  if (r) return r
  const idx = g.index!.array, n = g.attributes.position.count, vues = new Set<number>()
  for (let i = 0; i < idx.length; i += 3) for (const [a, b] of [[0, 1], [1, 2], [2, 0]]) {
    const u = idx[i + a], v = idx[i + b]
    vues.add(u < v ? u * n + v : v * n + u)
  }
  r = new Uint32Array(vues.size * 2)
  let k = 0
  for (const x of vues) { r[k++] = Math.floor(x / n); r[k++] = x % n }
  aretesDe.set(g, r)
  return r
}
const servisDe = new WeakMap<BufferGeometry, Uint8Array>()
/** Les points de la peau qui servent à une face : d'un bras seul (src/patte.ts), le reste du corps n'existe pas. */
function servis(g: BufferGeometry): Uint8Array {
  let r = servisDe.get(g)
  if (!r) { r = new Uint8Array(g.attributes.position.count).fill(g.index ? 0 : 1); if (g.index) for (const i of g.index.array) r[i] = 1; servisDe.set(g, r) }
  return r
}
const osDes = new WeakMap<BufferGeometry, Uint16Array>()
/** L'os qui porte le plus chaque point : pour dire « la main », « le pied », « la queue ». */
function osDe(m: SkinnedMesh): Uint16Array {
  let r = osDes.get(m.geometry)
  if (r) return r
  const si = m.geometry.attributes.skinIndex, sw = m.geometry.attributes.skinWeight
  r = new Uint16Array(si.count)
  for (let i = 0; i < si.count; i++) { let k = 0; for (let j = 1; j < 4; j++) if (sw.getComponent(i, j) > sw.getComponent(i, k)) k = j; r[i] = si.getComponent(i, k) }
  osDes.set(m.geometry, r)
  return r
}
/** Dans un grand décor d'un seul tenant (une pièce, un quai), deux traversées à plus de 60 cm l'une de l'autre sont deux défauts. */
const LOIN = 0.6

/** Branche la sonde sur une scène : elle relit la peau à chaque image (pas : une image sur `pas`). */
export function sonder(monde: Scene, vue?: { renderer: WebGLRenderer; camera: PerspectiveCamera }, pas = 1): Sonde {
  const W0 = window as unknown as { __SONDE?: unknown; __SONDE_PART?: number; __SONDE_FIN?: { vite: number }; __SONDE_DEJA?: { cle: string; ou: number[]; max: number }[]; __sondeEcrire?: (s: string) => void; __sondeVoir?: (cle: string, image: string) => void }
  const fin = W0.__SONDE_FIN, vite = fin?.vite ?? 1
  // Le pas fin ne dessine pas : l'image réelle ne sert qu'aux films, et une fois sur quarante aux robots qui regardent l'écran.
  const dessiner = vue && vue.renderer.render.bind(vue.renderer)
  if (fin && vue && dessiner) {
    let n = 0
    vue.renderer.render = (s, c) => { if (vue.renderer.getRenderTarget() || s !== monde || !(n++ % 40)) dessiner(s, c); else { s.updateMatrixWorld(); if (!c.parent) c.updateMatrixWorld() } }
  }
  const debut = performance.now(), reel = Date.now()
  const liste = new Map<string, Traversee[]>()
  let images = 0, points = 0, tour = 0, envoi = 0, change = false, vivant = true, n = 0
  const p = new Vector3(), loc = new Vector3(), inv = new Matrix4(), boite = new Box3(), mb = new Box3(), lb = new Box3()
  const ecrire = W0.__sondeEcrire, voir = W0.__sondeVoir
  const ndc = new Vector3(), oeil = new Vector3()
  const dansLeChamp = (ou: Vector3) => { if (!vue) return true; ndc.copy(ou).project(vue.camera); return ndc.z > -1 && ndc.z < 1 && Math.abs(ndc.x) < 1 && Math.abs(ndc.y) < 1 }
  // À l'écran : dans le champ de la caméra ET pas caché par autre chose (un mur, une maison, le corps du personnage
  // lui-même : une queue enfoncée derrière lui ne se voit pas). Le rayon de la caméra au point ne compte pas le solide
  // où le point est entré, ni ce qui est à moins de 10 cm du point (la peau qui y entre). Plusieurs points de la peau
  // enfoncée sont essayés : il suffit que l'un se voie.
  const rayon = new Raycaster()
  const seVoit = (ou: Vector3, dans: Object3D, pire: number): boolean => {
    if (!vue) return true
    if (!dansLeChamp(ou)) return false
    vue.camera.getWorldPosition(oeil)
    const d = oeil.distanceTo(ou)
    rayon.set(oeil, ou.clone().sub(oeil).normalize())
    rayon.far = d - 0.1
    rayon.camera = vue.camera          // les images toujours face à la caméra (bulles, pictos) en ont besoin
    // Le solide lui-même cache le point quand sa surface, sur le rayon, est bien plus loin du point que la profondeur :
    // une queue enfouie au fond d'une maison ne se voit pas ; une main 3 cm dans un plateau vu de dessus, si.
    return !rayon.intersectObject(monde, true).some((h) => (h.object !== dans || h.distance < d - pire - 0.05) && (h.object as Mesh).isMesh && visible(h.object) && opaque((h.object as Mesh).material))
  }
  // Le film d'une traversée vue : la seconde d'avant, la seconde d'après (src/sonde-film.ts).
  const films = voir && vue && dessiner ? new Films(monde, vue.renderer, vue.camera, dessiner, voir) : null
  // Une traversée déjà filmée par une autre voie, aussi grosse et au même endroit, ne l'est pas deux fois.
  const deja = W0.__SONDE_DEJA ?? [], filmee = (cle: string, ou: number[], max: number) => deja.some((x) => x.cle === cle && x.max > max - 0.01 && Math.hypot(x.ou[0] - ou[0], x.ou[1] - ou[1], x.ou[2] - ou[2]) < LOIN)
  const ecarts = new Ecarts()
  const ecartsSeuls = W0.__SONDE === 'ecarts'
  let dernierEcart = -1
  const id = Date.now()
  const lieux: Rapport['lieux'] = {}
  const rapport = (): Rapport => ({ page: location.pathname.split('/').pop() ?? '', id, images, points, secondes: Math.round((performance.now() - debut) * vite / 100) / 10, traversees: [...liste.values()].flat().sort((a, b) => b.max - a.max), proximites: [...ecarts.liste.values()].sort((a, b) => b.dedans - a.dedans || (a.vide ?? 1) - (b.vide ?? 1)), lieux })
  // SONDE_PART=0.3 (outils/sonde.cjs) : la sonde ne prend que cette part du temps. Moins d'images relues, mais les longs
  // robots (la nuit, « Là-haut ») gardent leur allure au lieu de dépasser leurs délais.
  const part = W0.__SONDE_PART || 1
  let reprendre = 0
  const image = () => {
    if (!vivant) return
    requestAnimationFrame(image)
    if (++tour % pas || performance.now() < reprendre || document.documentElement.dataset.dort) return
    const t0 = performance.now()
    relever()
    if (part < 1) reprendre = performance.now() + (performance.now() - t0) * (1 / part - 1)
  }
  const suivis = new WeakMap<Object3D, Suivi>()
  /** Où était l'objet au premier contact. */
  const places = new WeakMap<Traversee, Vector3>()
  /** Cette peau a-t-elle bougé depuis la dernière fois (un os de plus de 8 mm) ? Sinon, une demi-seconde de repos. */
  const aBouge = (m: SkinnedMesh, t: number): Suivi | null => {
    const b = m.skeleton.bones
    let s = suivis.get(m)
    if (!s) suivis.set(m, (s = { os: new Float32Array(b.length * 3).fill(1e6), t: -1, avant: -1 }))
    let bouge = t - s.t >= 0.5
    for (let i = 0; i < b.length && !bouge; i++) { const e = b[i].matrixWorld.elements; bouge = Math.hypot(e[12] - s.os[3 * i], e[13] - s.os[3 * i + 1], e[14] - s.os[3 * i + 2]) > 0.008 }
    if (!bouge) return null
    for (let i = 0; i < b.length; i++) { const e = b[i].matrixWorld.elements; s.os[3 * i] = e[12]; s.os[3 * i + 1] = e[13]; s.os[3 * i + 2] = e[14] }
    s.avant = s.t; s.t = t
    return s
  }
  let tAvant = 0
  const relever = () => {
    const t = (performance.now() - debut) / 1000 * vite
    monde.updateMatrixWorld()
    if (ecartsSeuls && t - dernierEcart < 0.25) return
    const { peaux, solides } = relire(monde, ecartsSeuls)
    if (!peaux.length) return
    images++
    films?.noter(t)
    const etat = etatDePage(), cache = rideau()
    const ici = (lieux[`${etat.page}|${etat.lieu}|${etat.etape}`] ??= { etat, secondes: 0 })
    ici.secondes += Math.min(1, t - tAvant); tAvant = t
    if (t - dernierEcart >= 0.25) {
      dernierEcart = t
      if (ecarts.relever(peaux, t, () => enMots(etat), (ou) => !cache && dansLeChamp(ou), (pr, ou) => { if (!filmee(`${pr.a}|${pr.b}|${etat.lieu}`, pr.ou, pr.maxEcran!)) { pr.photo ??= `${id}-${++n}`; films?.demander(pr.photo, t, ou, pr.maxEcran!) } }, etat)) change = true
    }
    if (!ecartsSeuls) for (const { mesh, qui } of peaux) {
      const s = aBouge(mesh, t)
      if (!s) continue
      const pos = mesh.geometry.attributes.position
      // Les points de la peau, replacés (os et formes) : une fois pour tous les solides.
      const W = new Float32Array(pos.count * 3)
      boite.makeEmpty()
      for (let i = 0; i < pos.count; i++) {
        mesh.getVertexPosition(i, p).applyMatrix4(mesh.matrixWorld)
        W[3 * i] = p.x; W[3 * i + 1] = p.y; W[3 * i + 2] = p.z
        boite.expandByPoint(p)
      }
      points += pos.count
      const sert = servis(mesh.geometry), axe = new Vector3().setFromMatrixPosition((mesh.parent ?? mesh).matrixWorld), la = new Vector3()
      for (const so of solides) {
        if (so.creux && Math.hypot(la.setFromMatrixPosition(so.creux.matrixWorld).x - axe.x, la.z - axe.z) < so.creux.userData.creux) continue
        mb.setFromObject(so.mesh)
        if (!mb.intersectsBox(boite)) continue
        inv.copy(so.mesh.matrixWorld).invert()
        const echelle = so.mesh.matrixWorld.getMaxScaleOnAxis()
        // Seulement les morceaux qui touchent la boîte du personnage (une forêt d'un seul maillage en a des centaines).
        lb.copy(boite).applyMatrix4(inv)
        const pres = so.morceaux.filter((m) => m.box.intersectsBox(lb))
        if (!pres.length) continue
        const dedans: [number, number][] = []
        let pire = 0, ip = -1
        for (let i = 0; i < pos.count; i++) {
          p.set(W[3 * i], W[3 * i + 1], W[3 * i + 2])
          if (!sert[i] || !mb.containsPoint(p)) continue
          loc.copy(p).applyMatrix4(inv)
          let d = 0
          for (const m of pres) d = Math.max(d, profondeur(loc, m) * echelle)
          if (d >= FROLEMENT) dedans.push([d, i])
          if (d > pire) { pire = d; ip = i }
        }
        const minces = pres.filter((m) => epaisseur(m) * echelle < 2 * GROSSE)
        if (minces.length && pire < GROSSE && mesh.geometry.index) {
          const r = transpercer(minces, W, aretes(mesh.geometry), osDe(mesh), inv, echelle)
          if (r && r.d > pire) { pire = r.d; ip = r.i; dedans.push([r.d, r.i]) }
        }
        if (pire < FROLEMENT) continue
        const point = (i: number) => new Vector3(W[3 * i], W[3 * i + 1], W[3 * i + 2])
        const pt = point(ip), ou = pt.toArray().map((x) => Math.round(x * 100) / 100) as [number, number, number]
        const cle = `${qui}|${so.nom}|${etat.lieu}`
        let l = liste.get(cle)
        if (!l) liste.set(cle, (l = []))
        const grand = so.genre === 'decor' || so.genre === 'page'
        let tr = l.find((x) => !grand || Math.hypot(x.ou[0] - ou[0], x.ou[1] - ou[1], x.ou[2] - ou[2]) < LOIN)
        if (!tr) { l.push((tr = { qui, dans: so.nom, genre: so.genre, os: '?', max: 0, quand: t, ou, moment: enMots(etat), etat, images: 0, duree: 0, debut: t, fin: -9, aLEcran: 0, maxEcran: 0 })); change = true }
        if (so.genre === 'objet' && !tr.porte) {
          const la = new Vector3().setFromMatrixPosition(so.mesh.matrixWorld), avant = places.get(tr) ?? la
          places.set(tr, avant)
          tr.porte = avant.distanceTo(la) > 0.03
        }
        let ecran = false
        if (pire >= GROSSE && !cache) {
          dedans.sort((a, b) => b[0] - a[0])
          const essais = [0, 0.15, 0.35, 0.6, 0.9].map((x) => dedans[Math.floor(x * dedans.length)]).filter((x, i, a) => a.indexOf(x) === i)
          const vu = essais.find(([d, i]) => seVoit(point(i), so.mesh, d))
          if (vu) {
            ecran = true
            if (pire > tr.maxEcran + 0.005 && !filmee(cle, ou, pire)) { tr.photo ??= `${id}-${++n}`; films?.demander(tr.photo, t, point(vu[1]), pire) }
          }
        }
        if (ecran) { tr.aLEcran++; tr.maxEcran = Math.max(tr.maxEcran, pire) }
        tr.images++
        // Déjà là au relevé d'avant de cette peau : elle a duré depuis.
        tr.duree += tr.fin === s.avant ? t - tr.fin : 0.1
        tr.fin = t
        if (pire > tr.max) {
          if (tr.max < GROSSE && pire >= GROSSE) change = true
          Object.assign(tr, { max: pire, quand: t, os: mesh.skeleton.bones[osDe(mesh)[ip]]?.name ?? '?', moment: enMots(etat), etat, ...(grand ? {} : { ou }) })
        }
      }
    }
    films?.tourner(t)
    if (ecrire && (change || Date.now() - envoi > 3000)) { ecrire(JSON.stringify({ ...rapport(), reel: Math.round((Date.now() - reel) / 100) / 10 })); envoi = Date.now(); change = false }
  }
  // Après le chargement de la page : relire toutes les formes ne doit pas retarder son ouverture.
  if (document.readyState === 'complete') requestAnimationFrame(image)
  else addEventListener('load', () => requestAnimationFrame(image), { once: true })
  const S: Sonde = { rapport, arreter: () => { vivant = false; ecrire?.(JSON.stringify(rapport())) } }
  ;(window as unknown as { sonde: Sonde }).sonde = S
  return S
}

