// La tournée du village, côté DÉPLACEMENTS (lot N) : on va d'un lieu à l'autre en touchant l'image, jamais une
// fenêtre « Aller à… ». La poste (on touche la porte), la place comme carrefour (les bras du poteau indicateur, les
// portes, les chemins ; la porte de l'auberge pour dormir), le quai (le poteau vers le village, le bateau vers le
// ponton, le chemin vers le bout du quai), la rue et la boulangerie. Ce qui se touche brille, un doigt le montre après
// 6 s ; Plume y va en petits sauts, fondu, et arrive dans le lieu suivant, en plan large, par le bon côté.
// Le moteur de l'histoire (src/adventure) dit où l'on est et ce qui est ouvert (monde.ts : sorties) ; la page lui
// renvoie ce que l'enfant a touché. Ce qui touche à la navigation est commun (src/navigation.ts) ; chaque lieu est
// décrit par son fichier (scene/<lieu>.lieu.json : plan large, place de Plume, chemins) ; ce qui se touche vient de son
// décor quand il le dit (scene/place.decor.json, rue.decor.json : les sorties du lot H). Décors des lots A, B, H, I ;
// les habitants de la tournée ne sont pas encore là (lots F, G).
// « Le choix du soir » : le moteur va jusqu'au choix de la fin du prologue (à la poste) ; les deux options sont dans
// l'image (la porte pour se promener, la fenêtre et sa lune pour aller dormir).
import { Color, DirectionalLight, Fog, Group, Mesh, MeshStandardMaterial, CircleGeometry, Raycaster, Vector2, Vector3 } from 'three'
import { listActions, play, step, waiting } from '../../../src/adventure/noyau/actions'
import { indexOf } from '../../../src/adventure/noyau/etat'
import type { Action, Etat } from '../../../src/adventure/noyau/types'
import { mayBeSpoken } from '../../../src/adventure/noyau/voix'
import { HISTOIRE as H, jumpTo, jumpToMoment, openSession, type Seance } from '../../../src/adventure/ecran/partie'
import { Camera } from './camera'
import { ajouter as ajouterDecor, animer as animerDecor, lire as lireDecor, placer as placerDecor, sorties as sortiesDecor, type Pose } from './decor'
import { arrivee, depart, lireLieu, Navigation, rejoindre, type DeclLieu, type ObjetLieu, type Touchable } from './navigation'
import { octets, rendu } from './rendu'
import { Tableau, type DefTableau, type Ressources } from './tableau'
import { Personnage, Piece, type FichePiece } from './personnage'
import { Sautiller, Vivant, vivre } from './vie'
import { Voix } from './voix'
import './page.css'
import './tri.css'
import './arrivee.css'

const GLB = import.meta.glob(['../modele/barnabe/{barnabe,platre}.glb', '../modele/plume/{plume,sacoche}.glb', '../modele/objets/{casier_tri,poste,quai,caisses,bateau_loutres,boulangerie,lettre}.glb', '../modele/objets/{poste,quai,place,rue,village,boulangerie}_*.glb'], { query: '?inline', import: 'default', eager: true }) as Record<string, string>
const PNG = import.meta.glob(['../modele/barnabe/{barnabe,platre}.png', '../modele/plume/{plume,sacoche}.png', '../modele/objets/{casier_tri,poste,quai,caisses,bateau_loutres,boulangerie,lettre}.png', '../modele/objets/{poste,quai,place,rue,village,boulangerie}_*.png'], { query: '?inline', import: 'default', eager: true }) as Record<string, string>
const FICHES = import.meta.glob(['../modele/barnabe/{barnabe,platre}.json', '../modele/plume/{plume,sacoche}.json', '../modele/objets/{casier_tri,poste,quai,caisses,bateau_loutres,boulangerie,lettre}.json', '../modele/objets/{poste,quai,place,rue,village,boulangerie}_*.json'], { import: 'default', eager: true }) as Record<string, unknown>
const DECLS = import.meta.glob('../scene/*.lieu.json', { import: 'default', eager: true }) as Record<string, unknown>
const FICHIERS_DECOR = import.meta.glob('../scene/{place,rue,boulangerie,quai,poste}.decor.json', { import: 'default', eager: true }) as Record<string, unknown>
const fichierDecor = (nom: string) => FICHIERS_DECOR[`../scene/${nom}.decor.json`]
// Un lieu : son fichier (vue, place de Plume, chemins), et ce que son décor dit qui se touche (ses sorties, lot H).
const LIEUX = new Map(Object.values(DECLS).map((j) => { const d = lireLieu(j); return [d.lieu, d.decor ? rejoindre(d, sortiesDecor(fichierDecor(d.decor))) : d] as const }))
const res: Ressources = { glb: async (c) => octets(GLB['../modele/' + c]), fiche: async (c) => FICHES['../modele/' + c] }
const $ = <T extends HTMLElement>(s: string) => document.querySelector<T>(s)!
const signaler = (m: string) => { const q = document.querySelector('#vois') as HTMLElement | null; if (q) { q.hidden = false; q.textContent = 'Erreur : ' + m } }
addEventListener('error', (e) => signaler(e.message))
addEventListener('unhandledrejection', (e) => signaler(String((e.reason as Error)?.message ?? e.reason)))
const params = new URLSearchParams(location.hash.slice(1))
const VITE = params.has('vite') ? Number(params.get('vite')) || 8 : 1
const ix = indexOf(H)
const nomDe = (id: string) => ix.personnages.get(id)?.nom ?? id

// ─── Le rendu, Plume (qui va de lieu en lieu, sa sacoche en bandoulière) ─────────────────────────
const canvas = $<HTMLCanvasElement>('#vue')
const R = rendu(canvas, true)
const soleil = R.monde.children.find((o) => (o as DirectionalLight).isDirectionalLight && o.castShadow) as DirectionalLight
const TP = await Tableau.monter({ nom: 'Plume', meubles: [], objets: [], personnages: [{ id: 'plume', modele: 'plume', en: [0, 0] }], jeu: 0.002 }, res)
await R.habiller(TP, (c) => PNG['../modele/' + c])
const plume = TP.persos.get('plume')!
const sac = plume.porter(await Piece.lire(await res.glb('plume/sacoche.glb'), (await res.fiche('plume/sacoche.json')) as FichePiece))
sac.material = new MeshStandardMaterial({ map: await R.image(PNG['../modele/plume/sacoche.png']), roughness: 0.82 })
sac.castShadow = sac.receiveShadow = true
const viePlume = new Vivant(plume, { graine: 5 })

// ─── Les décors : montés la première fois qu'on y va, gardés ensuite ─────────────────────────────
interface Decor { groupe: Group; interieur: boolean; objet(nom: string): ObjetLieu | undefined; poses: Pose[]; barnabe?: { b: Personnage; vie: Vivant } }
const decors = new Map<string, Decor>()
const cleDe = (lieu: string) => (lieu.startsWith('port.') ? 'quai' : lieu.slice(lieu.indexOf('.') + 1).replace('rue-de-mirabou', 'rue'))

/** Range dans un groupe ce que `habiller` a mis dans la scène (les meubles, les personnages du décor). */
function ranger(T: Tableau, g: Group): void {
  for (const o of [...T.meubles.values(), ...T.objets.values()]) g.add(o.racine)
  for (const p of T.persos.values()) g.add(p.racine)
}
const parNom = (T: Tableau, poses: Pose[]) => (nom: string): ObjetLieu | undefined => { const o = T.meubles.get(nom) ?? poses.find((p) => p.d.objet === nom)?.o; return o && { racine: o.racine, zones: o.fiche.zones } }

async function monterDecor(cle: string): Promise<Decor> {
  const g = new Group()
  if (cle === 'poste') {
    // La pièce et son décor (lot B), Barnabé assis dans son fauteuil (scene/tri.json, sans la lettre ni Plume).
    const tri = (await import('../scene/tri.json')).default as unknown as DefTableau
    const DECOR = lireDecor((await import('../scene/poste.decor.json')).default)
    const def = ajouterDecor({ ...tri, objets: [], personnages: tri.personnages.filter((p) => p.id !== 'plume') }, DECOR)
    delete def.geste
    const T = await Tableau.monter(def, res)
    const poses = placerDecor(T, DECOR)
    await R.habiller(T, (c) => PNG['../modele/' + c])
    ranger(T, g)
    const plancher = new Mesh(new CircleGeometry(4, 48), new MeshStandardMaterial({ color: '#C9A274', roughness: 0.95 }))
    plancher.rotation.x = -Math.PI / 2
    plancher.position.y = -0.001
    plancher.receiveShadow = true
    g.add(plancher)
    const b = T.persos.get('barnabe')!
    return { groupe: g, interieur: true, objet: parNom(T, poses), poses, barnabe: { b, vie: new Vivant(b, { graine: 17, repertoire: [{ nom: 'hausser', poids: 0.4 }, { nom: 'etirer', poids: 0.35 }], calme: 9 }) } }
  }
  if (cle === 'quai') {
    // Le quai (scene/quai.json, sans la lettre ni Plume) et son décor (lot A), sans l'ouverture en mer.
    const quai = (await import('../scene/quai.json')).default as unknown as DefTableau
    const DECOR = lireDecor((await import('../scene/quai.decor.json')).default).filter((d) => d.scene !== 'mer')
    const T = await Tableau.monter(ajouterDecor({ ...quai, objets: [], personnages: [] }, DECOR), res)
    const poses = placerDecor(T, DECOR)
    await R.habiller(T, (c) => PNG['../modele/' + c])
    ranger(T, g)
    return { groupe: g, interieur: false, objet: parNom(T, poses), poses }
  }
  // Un lieu dehors décrit par son fichier de décor (la place, la rue : lot H) ; la boulangerie a aussi son tableau (lot I).
  const base = cle === 'boulangerie' ? ((await import('../scene/boulangerie.json')).default as unknown as DefTableau) : { nom: cle, meubles: [], objets: [], personnages: [], jeu: 0.002 }
  const DECOR = lireDecor(fichierDecor(cle))
  const T = await Tableau.monter(ajouterDecor({ ...base, objets: [], personnages: [] }, DECOR), res)
  const poses = placerDecor(T, DECOR)
  await R.habiller(T, (c) => PNG['../modele/' + c])
  ranger(T, g)
  return { groupe: g, interieur: false, objet: parNom(T, poses), poses }
}
async function decorDe(lieu: string): Promise<Decor> {
  const cle = cleDe(lieu)
  let d = decors.get(cle)
  if (!d) {
    d = await monterDecor(cle)
    d.groupe.visible = false
    R.monde.add(d.groupe)
    decors.set(cle, d)
  }
  return d
}

// ─── Dedans, dehors ──────────────────────────────────────────────────────────
const cam = new Camera(R)
const OMBRE_DEDANS = { left: -2.2, right: 2.2, top: 2.2, bottom: -1.2 }
const OMBRE_DEHORS = { left: -7, right: 7, top: 6, bottom: -6 }
function ambiance(d: Decor, decl: DeclLieu): void {
  R.monde.background = new Color(d.interieur ? '#E9D9BE' : '#CFE7F3')
  R.monde.fog = d.interieur ? null : new Fog('#CFE7F3', 22, 80)
  R.camera.far = d.interieur ? 40 : 150
  R.orbit.maxDistance = d.interieur ? 7 : 30
  Object.assign(soleil.shadow.camera, d.interieur ? OMBRE_DEDANS : OMBRE_DEHORS)
  soleil.shadow.camera.far = d.interieur ? 10 : 30
  soleil.position.set(...((d.interieur ? [-2.6, 3.2, 1.8] : [-5, 8, 4]) as [number, number, number]))
  soleil.shadow.camera.updateProjectionMatrix()
  cam.ouvrir(decl.angle ?? null)
  if (decl.angle === undefined) R.camera.fov = decl.fov ?? 32
  R.camera.updateProjectionMatrix()
}

// ─── Le temps de la page ─────────────────────────────────────────────────────
let horloge = 0
let attentes: { fin: number; tenir: () => void }[] = []
const attendre = (s: number) => new Promise<void>((tenir) => attentes.push({ fin: horloge + s, tenir }))
let partie = 0
class Abandon extends Error {}
const encore = (n: number) => { if (n !== partie) throw new Abandon() }

const voix = new Voix({
  reglages: { plume: { pitch: 1.1, rate: 1 }, barnabe: { pitch: 0.6, rate: 0.9 } },
  muet: params.has('muet'),
  permis: (texte, ensemble) => mayBeSpoken(H, texte, ensemble),
  rythme: (qui) => (qui === 'plume' ? plume : decors.get('poste')?.barnabe?.b)?.fiche.parole?.rythme ?? 1,
})

// ─── Plume : elle vit, elle sautille ─────────────────────────────────────────
let trajet: { s: Sautiller; t: number; tenir: () => void } | null = null
let lacet = 0
const tete = (b: Personnage) => b.versMonde(b.position('head'))
const sautiller = (points: Vector3[]) => new Promise<void>((tenir) => { trajet = { s: new Sautiller(points), t: 0, tenir } })
function poserPlume(p: Vector3, l: number): void {
  plume.racine.position.copy(p)
  lacet = l
}

// ─── Le moteur ───────────────────────────────────────────────────────────────
const memoire = new Map<string, string>()
const stock = { getItem: (k: string) => memoire.get(k) ?? null, setItem: (k: string, v: string) => void memoire.set(k, v), removeItem: (k: string) => void memoire.delete(k) }
let seance: Seance
let etat: Etat
const journal: string[] = []
function noter(s: string): void {
  journal.push(s)
  $('#journal').textContent = journal.slice(-16).join('\n')
}
function bulle(qui: string | null, texte = ''): void {
  $('#bulle').hidden = !qui
  if (!qui) return
  $('#qui').textContent = nomDe(qui) + ' : '
  $('#dit').textContent = texte
}

// ─── Ce qui se touche ────────────────────────────────────────────────────────
const nav = new Navigation()
R.monde.add(nav.groupe)
let ici: DeclLieu = LIEUX.get('village.poste')!
let decor: Decor | null = null
let pret = false
let calme = 0                 // depuis quand l'enfant ne fait rien (le doigt vient après 6 s)
let touche: ((t: Touchable) => void) | null = null

/** Ce que le moteur ouvre maintenant, dans ce lieu : sorties, dormir, options d'un choix en cours. */
function ouverts(): Set<string> {
  const w = waiting(H, etat, seance.ctx)
  if (w?.pas.t === 'choix') return new Set(w.reponses.map((r) => 'option:' + r))
  const out = new Set<string>()
  for (const a of listActions(H, etat, seance.ctx)) {
    if (a.type === 'aller') out.add(a.vers)
    if (a.type === 'dormir') out.add('dormir')
  }
  return out
}
/** L'enfant peut toucher : ce qui est ouvert brille. Tenu quand il a touché. */
function attendreToucher(): Promise<Touchable> {
  const o = ouverts()
  // Une sortie des fiches que le lieu ne montre pas encore : dite au journal (et au robot), pas inventée.
  // (Dormir est toujours permis, mais ne se montre que là où il y a un lit : l'auberge.)
  const manque = [...o].filter((v) => v !== 'dormir' && !ici.touchables.some((t) => t.vers === v))
  if (manque.length) noter(`pas encore dans l'image de ${ici.lieu} : ${manque.join(', ')}`)
  nav.montrer(ici, o, (n) => decor!.objet(n))
  voirTout()
  calme = horloge
  pret = true
  return new Promise((r) => (touche = r))
}

/**
 * Tout ce qui se touche doit être dans l'écran, au-dessus de la barre : sur un écran étroit ou bas, la caméra recule
 * doucement sur sa ligne de visée (au plus 2,5 fois) jusqu'à tout voir. Rien ne change si tout est déjà visible.
 */
function voirTout(): void {
  const v = cam.vue(), c0 = new Vector3(v[3], v[4], v[5]), p0 = new Vector3(v[0], v[1], v[2])
  const bas = canvas.getBoundingClientRect().bottom - $('#barre').offsetHeight - 12
  const dedans = () => nav.ouverts.every((t) => { const o = nav.ecran(t.vers, R.camera, canvas); return o && o.y < bas && o.x > 16 && o.x < innerWidth - 16 })
  if (dedans()) return
  // Reculer d'abord ; si cela ne suffit pas (un téléphone debout sur une place très large), viser aussi le milieu de
  // ce qui se touche (Plume peut alors sortir du cadre : c'est le chemin qu'il faut voir).
  const pts = nav.ouverts.map((t) => nav.milieu(t.vers)!).filter(Boolean)
  const mil = pts.reduce((a, b) => a.add(b), new Vector3()).divideScalar(Math.max(1, pts.length)).setY(c0.y)
  let vue: number[] | null = null
  for (const decale of [0, 1]) {
    const c = c0.clone().lerp(mil, decale), p = p0.clone().add(c.clone().sub(c0))
    for (let k = 1; k <= 2.5 && !vue; k += 0.1) {
      R.camera.position.copy(p).sub(c).multiplyScalar(k).add(c)
      R.camera.lookAt(c)
      R.camera.updateMatrixWorld()
      if (dedans()) { const q = R.camera.position; vue = [q.x, q.y, q.z, c.x, c.y, c.z, ...v.slice(6)] }
    }
    if (vue) break
  }
  R.camera.position.copy(p0)
  R.camera.lookAt(c0)
  R.camera.updateMatrixWorld()
  if (!vue) { const c = mil, p = p0.clone().add(mil.clone().sub(c0)).sub(c).multiplyScalar(2.5).add(c); vue = [p.x, p.y, p.z, c.x, c.y, c.z, ...v.slice(6)] }
  void cam.aller(vue, 1.2, { brute: true })
}

/** Arriver dans un lieu : le plan large, Plume entre par le côté d'où elle vient. */
async function arriver(n: number, lieu: string, depuis: string | null): Promise<void> {
  const decl = LIEUX.get(lieu)
  if (!decl) throw new Error(`Pas de fichier de lieu pour ${lieu} (scene/*.lieu.json)`)
  const d = await decorDe(lieu)
  encore(n)
  for (const x of decors.values()) x.groupe.visible = x === d
  decor = d
  ici = decl
  ambiance(d, decl)
  cam.libre = false
  cam.poser(innerWidth < innerHeight && decl.vueEtroite ? decl.vueEtroite : decl.vue)
  $('#quoi').textContent = decl.titre
  const chemin = arrivee(decl, depuis, d.interieur ? 1.6 : 2.4, d.interieur ? 0.36 : 0.45)
  const fin = chemin[chemin.length - 1]
  poserPlume(chemin[0], chemin.length > 1 ? Math.atan2(chemin[1].x - chemin[0].x, chemin[1].z - chemin[0].z) : decl.plume[2])
  const entree = chemin.length > 1 ? sautiller(chemin) : Promise.resolve()
  await fondu(0)
  await entree
  encore(n)
  poserPlume(fin, decl.plume[2])
  noter(`→ ${lieu} (jour ${etat.jour}, ${etat.moment})`)
}

/** Partir par une chose touchée : Plume y va en petits sauts, puis le noir. */
async function partir(n: number, t: Touchable): Promise<void> {
  nav.cacher(t.vers)
  const d = decor!
  const chemin = depart(t, plume.racine.position, d.interieur ? 0.36 : 0.45)
  const s = sautiller(chemin)
  // Le noir vient quand Plume est presque à la sortie (au plus 3 s de sauts : le reste se fait dans le noir).
  const duree = new Sautiller(chemin).duree
  await attendre(Math.max(0, Math.min(duree - 0.5, 3)))
  encore(n)
  await fondu(1)
  encore(n)
  trajet = null
  void s
  nav.cacher()
}

/** Une partie : on se promène tant qu'on veut (le moteur dit ce qui est ouvert). */
async function promenade(n: number, depart0: string | null): Promise<void> {
  await arriver(n, etat.lieu, depart0)
  for (;;) {
    encore(n)
    // Un moment en cours (le choix du soir) : ce qui n'est pas un choix se joue (bulle, voix) ; le choix est dans l'image.
    const w = waiting(H, etat, seance.ctx)
    if (w && w.pas.t !== 'choix') {
      const p = w.pas
      if (p.t === 'dit') {
        bulle(p.qui, p.texte)
        noter(`${nomDe(p.qui)} : ${p.texte}`)
        await voix.dire(p.qui, p.texte)
        encore(n)
        bulle(null)
      } else {
        noter(`(${p.t}) ${'montre' in p ? p.montre : 'quoi' in p ? p.quoi : ''}`)
        await attendre(1.2)
        encore(n)
      }
      etat = step(H, etat, seance.ctx)
      continue
    }
    const t = await attendreToucher()
    encore(n)
    pret = false
    touche = null
    const de = etat.lieu
    noter(`touché : ${t.vers}`)
    await partir(n, t)
    let depuis: string | null = de
    if (t.vers.startsWith('option:')) {
      // Le choix dans l'image : le moteur le reçoit ; « se promener » sort sur la place, « dormir » passe la nuit.
      const id = t.vers.slice(7)
      etat = step(H, etat, seance.ctx, id)
      noter(`choix : ${id} ; moteur : jour ${etat.jour}, ${etat.moment}, ${etat.lieu}`)
      if (id === 'dormir') { await attendre(1.5); depuis = 'village.place' }
      else etat = aller(etat, { type: 'aller', vers: 'village.place' })
    } else if (t.vers === 'dormir') {
      etat = aller(etat, { type: 'dormir' })
      await attendre(1.5)
      depuis = 'dormir'
    } else etat = aller(etat, { type: 'aller', vers: t.vers })
    encore(n)
    await arriver(n, etat.lieu, depuis)
  }
}
/** Une action libre jouée par le moteur ; ce qui se joue de soi-même en route est noté. */
function aller(e: Etat, a: Action): Etat {
  const avant = new Set(Object.keys(e.joues))
  const suite = play(H, e, seance.ctx, a)
  const joues = Object.keys(suite.joues).filter((m) => !avant.has(m))
  if (joues.length) noter(`le moteur a joué en route : ${joues.join(', ')}`)
  return suite
}

async function commencer(choix = false): Promise<void> {
  const n = ++partie
  voix.couper()
  for (const a of attentes) a.tenir()
  attentes = []
  memoire.clear()
  journal.length = 0
  const s0 = openSession(stock, { compagnon: 'owl', etoiles: {} }, 7)
  // La tournée commence à la poste, sacoche en bandoulière (le tri est fait) ; « le choix du soir » : à la fin du prologue.
  seance = choix ? jumpToMoment(stock, s0, 7, 'fin-du-prologue', 200000) : jumpTo(stock, s0, 7, 'village.poste')
  etat = seance.etat
  noter(choix ? 'partie menée jusqu\'au choix de la fin du prologue' : 'partie neuve : Plume est à la poste')
  bulle(null)
  nav.cacher()
  pret = false
  touche = null
  trajet = null
  $('#fondu').style.opacity = '1'
  noir = 1
  try {
    await promenade(n, null)
  } catch (e) {
    if (!(e instanceof Abandon)) throw e
  }
}

// ─── Le fondu au noir ────────────────────────────────────────────────────────
let noir = 1, noirVise = 1, noirTenir: (() => void) | null = null
function fondu(vers: number): Promise<void> {
  noirVise = vers
  return new Promise((r) => (noirTenir = r))
}

// ─── Toucher ─────────────────────────────────────────────────────────────────
const rayon = new Raycaster()
let appui: { x: number; y: number } | null = null
canvas.addEventListener('pointerdown', (e) => (appui = { x: e.clientX, y: e.clientY }))
canvas.addEventListener('pointerup', (e) => {
  if (!appui || Math.hypot(e.clientX - appui.x, e.clientY - appui.y) > 8 || !pret || !touche) return
  const r = canvas.getBoundingClientRect()
  rayon.setFromCamera(new Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1), R.camera)
  const t = nav.toucher(rayon)
  if (!t) return
  const f = touche
  touche = null
  pret = false
  f(t)
})
$('#recommencer').onclick = () => void commencer()
$('#choix-btn').onclick = () => void commencer(true)
$('#journal-btn').onclick = () => { $('#journal').hidden = !$('#journal').hidden }

// ─── L'image ─────────────────────────────────────────────────────────────────
const caler = () => { $('#journal').style.bottom = `${$('#barre').offsetHeight + 8}px` }
addEventListener('resize', caler)
caler()
function image(dt: number): void {
  horloge += dt
  const prets = attentes.filter((a) => horloge >= a.fin)
  attentes = attentes.filter((a) => horloge < a.fin)
  for (const a of prets) a.tenir()
  voix.image(dt)
  cam.image(dt)
  viePlume.image(dt)
  let accroupi = 0
  if (trajet) {
    trajet.t += dt
    const a = trajet.s.a(trajet.t)
    plume.racine.position.copy(a.pos)
    accroupi = a.accroupi
    lacet = a.lacet
    if (a.fini) { const f = trajet.tenir; trajet = null; f() }
  }
  plume.racine.rotation.y = lacet
  plume.racine.updateMatrixWorld(true)
  const b = decor?.barnabe
  // Plume regarde où elle va, ou la caméra ; Barnabé la suit des yeux.
  const devant = plume.racine.position.clone().add(new Vector3(Math.sin(lacet), 0.45, Math.cos(lacet)))
  const regardPlume = trajet ? devant : b ? tete(b.b) : R.camera.position
  vivre(plume, viePlume, { t: horloge, plus: accroupi > 0.001 ? [{ nom: 'accroupir', u: accroupi }] : [], regard: regardPlume, ecoute: !!voix.parle, humeur: { content: 0.6 }, bouche: voix.bouche('plume', plume.fiche.parole?.rythme, Personnage.parole) })
  if (b) {
    b.vie.image(dt)
    vivre(b.b, b.vie, { t: horloge, regard: tete(plume), ecoute: !!voix.parle, humeur: { triste: 0.15 }, bouche: voix.bouche('barnabe', b.b.fiche.parole?.rythme, Personnage.parole) })
  }
  if (decor) animerDecor(decor.poses, horloge)
  nav.image(horloge)
  // Le doigt : après 6 s sans rien, il tapote ce qui se touche, chaque chose à son tour.
  const d = $('#doigt')
  const vise = pret && horloge - calme >= 6 ? nav.doigt(horloge - calme - 6) : null
  const o = vise ? nav.ecran(vise, R.camera, canvas) : null
  if (o) {
    d.hidden = false
    d.style.left = `${o.x}px`
    d.style.top = `${o.y}px`
  } else if (!d.hidden) d.hidden = true
  noir += Math.sign(noirVise - noir) * Math.min(Math.abs(noirVise - noir), dt / 0.7)
  $('#fondu').style.opacity = String(noir)
  if (noirTenir && noir === noirVise) { const t = noirTenir; noirTenir = null; t() }
}
let avant = performance.now()
R.renderer.setAnimationLoop(() => {
  const now = performance.now()
  const dt = Math.min(Math.max((now - avant) / 1000, 0), 0.2)
  avant = now
  image(dt * VITE)
  R.renderer.render(R.monde, R.camera)
})
void commencer(params.has('choix'))

// Pour le robot (outils/jouer-tournee.cjs) : ce que la page montre, et où toucher à l'écran.
declare global { interface Window { tournee: unknown } }
window.tournee = {
  etat: () => ({ lieu: etat.lieu, decor: ici.lieu, pret, ouverts: nav.ouverts.map((t) => t.vers), fiches: [...ouverts()], doigt: !$('#doigt').hidden, noir, moment: etat.moment, jour: etat.jour, enCours: etat.enCours?.moment ?? null, bulle: $('#bulle').hidden ? null : $('#dit').textContent, journal: [...journal] }),
  ou: (vers: string) => nav.ecran(vers, R.camera, canvas),
  plume: () => { const p = plume.racine.position.clone().setY(0.3).project(R.camera); return { x: p.x, y: p.y } },
  figer: () => R.renderer.setAnimationLoop(null),
  lueurs: () => { let n = 0, v = 0; R.monde.traverse((o) => { const m = (o as Mesh).material as { blending?: number; opacity?: number } | undefined; if (m?.blending === 2) { n++; let p: typeof o | null = o, vis = true; while (p) { vis &&= p.visible; p = p.parent } if (vis) v++ } }); return { n, v } },
  avancer: (s: number, pas = 1 / 30) => { for (let t = 0; t < s; t += pas) image(pas); R.renderer.render(R.monde, R.camera) },
  rendre: () => R.renderer.render(R.monde, R.camera),

}
