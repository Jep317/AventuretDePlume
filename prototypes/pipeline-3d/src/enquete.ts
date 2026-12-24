// Le tableau d'enquête de la poste (lot MQ, chapitre « Là-haut », 22/12) : page d'essai du décor, sans moteur.
// La poste du tri (scene/tri.json : Barnabé assis, plâtré) et son décor, la couche du quartier général au matin
// (scene/qg.decor.json, état « matin » : le grand plan, sans les portraits, les aides sont rentrés chez eux) et la couche
// de l'enquête (scene/enquete.decor.json) : le tableau à trois cases au mur de gauche, le vieux meuble, la deuxième
// lettre violette par terre devant lui, les autres papiers sur la tablette du tableau.
//   - Lire un papier : on le touche, il vient en grand (src/lire.ts) ; « J'ai lu » : on le tient (il se soulève et se
//     balance un peu : on sait qu'on le tient, ce n'est pas une réponse).
//   - L'épingler : un papier tenu, on touche une case ; il y va en arc, à la première place libre. La tablette le
//     reprend ; toucher ailleurs le lâche là où il était. Rien ne brille d'avance ; à la souris, ce qu'on survole
//     s'éclaire un peu (règle de Jérémie, 21/12).
// Rien ne décide ici quelle case est la bonne : ce sera le moteur (lot MM, le tableau d'enquête en données) ; la page dit
// seulement où chaque papier est épinglé.
import { ECRITURE_DE_BERENICE, ENCRE_DE_BERENICE } from '../../../src/adventure/histoire/gardiens'
import andika from '../../../node_modules/@fontsource/andika/files/andika-latin-400-normal.woff2?inline'
import attachee from '../../../node_modules/@fontsource/playwrite-fr-trad/files/playwrite-fr-trad-latin-400-normal.woff2?inline'
import { AdditiveBlending, Box3, BoxGeometry, Color, Mesh, MeshBasicMaterial, MeshStandardMaterial, Matrix4, PointLight, Quaternion, Raycaster, Vector2, Vector3, type Object3D } from 'three'
import { Camera } from './camera'
import { ajouter, animer, lire, montrer, orienter, placer } from './decor'
import { ecrire, Lecture, type Style } from './lire'
import { octets, rendu } from './rendu'
import { Tableau, type DefTableau, type Objet, type Ressources } from './tableau'
import { Vivant, vivre } from './vie'
import { aLEcran, PILOTEE, piloter } from './pilote'
import TRI from '../scene/tri.json'
import POSTE from '../scene/poste.decor.json'
import QG from '../scene/qg.decor.json'
import ENQUETE from '../scene/enquete.decor.json'
import TEXTES from '../scene/enquete.textes.json'
import './page.css'
import './gestes-pont.css'

const GLB = import.meta.glob(['../modele/{barnabe,plume}/{barnabe,plume}.glb', '../modele/barnabe/platre.glb', '../modele/objets/{casier_tri,poste,qg_plan,lettre_violette}.glb', '../modele/objets/poste_*.glb', '../modele/objets/qg_{enquete,vieux_meuble,poeme_bleu,mot_attache,carte_indice}.glb'], { query: '?inline', import: 'default', eager: true }) as Record<string, string>
const PNG = import.meta.glob(['../modele/{barnabe,plume}/{barnabe,plume}.png', '../modele/barnabe/platre.png', '../modele/objets/{casier_tri,poste,qg_plan,lettre_violette}.png', '../modele/objets/poste_*.png', '../modele/objets/qg_{enquete,vieux_meuble,poeme_bleu,mot_attache,carte_indice}.png'], { query: '?inline', import: 'default', eager: true }) as Record<string, string>
const FICHES = import.meta.glob(['../modele/{barnabe,plume}/{barnabe,plume}.json', '../modele/barnabe/platre.json', '../modele/objets/{casier_tri,poste,qg_plan,lettre_violette}.json', '../modele/objets/poste_*.json', '../modele/objets/qg_{enquete,vieux_meuble,poeme_bleu,mot_attache,carte_indice}.json'], { import: 'default', eager: true }) as Record<string, unknown>
const res: Ressources = { glb: async (c) => octets(GLB['../modele/' + c]), fiche: async (c) => FICHES['../modele/' + c] }
const $ = <T extends HTMLElement>(s: string) => document.querySelector<T>(s)!
const params = new URLSearchParams(location.hash.slice(1))

for (const [nom, f] of [['Andika', andika], ['Playwrite FR Trad', attachee]] as const) {
  const police = new FontFace(nom, octets(f))
  await police.load()
  ;(document.fonts as unknown as { add(f: FontFace): void }).add(police)
}

// ─── Le lieu : la poste du tri, son décor, le quartier général au matin, l'enquête ───────────────────────────────────
// Du quartier général, seul le grand plan (les portraits sont rentrés avec les aides ; la porte et la nuit sont de la nuit).
const DU_QG = lire(QG).filter((d) => d.id === 'plan')
const DECOR = [...lire(POSTE), ...DU_QG, ...lire(ENQUETE)]
const base = { ...(TRI as unknown as DefTableau), objets: [] }
delete (base as { geste?: unknown }).geste
// Plume devant le tableau, tournée vers lui (pas devant la lettre).
base.personnages = [...base.personnages.filter((p) => p.id !== 'plume'), { id: 'plume', modele: 'plume', en: [-1.0, 1.45], lacet: -0.86 }]
const DEF = ajouter(base, DECOR)
const R = rendu($<HTMLCanvasElement>('#vue'))
const T = await Tableau.monter(DEF, res)
const poses = placer(T, DECOR)
montrer(poses, 'matin')
await R.habiller(T, (c) => PNG['../modele/' + c])
const cam = new Camera(R)
const M = (id: string) => T.meubles.get(id)!
const tableau = M('enquete')
const barnabe = T.persos.get('barnabe')!, plume = T.persos.get('plume')!

// ─── Les vues ────────────────────────────────────────────────────────────────────────────────────────────────────────
const VUES: Record<string, [number[], string, number?]> = {
  large: [[1.25, 1.3, 2.15, -0.85, 0.85, 0.15], 'La poste, le matin : Barnabé, le grand plan au mur', 56],
  enquete: [[0.15, 1.35, 3.0, -1.55, 0.7, 1.7], 'Le tableau d\'enquête, le vieux meuble, une lettre par terre', 50],
  tableau: [[-0.5, 1.15, 2.3, -1.6, 1.08, 1.97], 'Le tableau : on lit un papier, puis on touche une case', 52],
  soir: [[1.35, 1.45, 3.0, -1.0, 0.85, 1.15], 'Le soir : Barnabé et Plume devant le tableau', 54],
  meuble: [[-0.1, 1.2, 3.0, -1.25, 0.25, 2.0], 'Le vieux meuble : une lettre violette par terre', 44],
}
let vueCourante = 'enquete'
function cadrer(nom: string): void {
  const [v, quoi, fov] = VUES[nom] ?? VUES.enquete
  vueCourante = nom
  cam.ouvrir(fov ?? 50)
  cam.poser(v, true)
  $('#quoi').textContent = quoi
  document.querySelectorAll<HTMLButtonElement>('[data-vue]').forEach((x) => x.classList.toggle('actif', x.dataset.vue === nom))
}
document.querySelectorAll<HTMLButtonElement>('[data-vue]').forEach((b) => (b.onclick = () => cadrer(b.dataset.vue!)))
R.orbit.maxDistance = 9
R.orbit.minDistance = 0.12                              // lire de près : le papier remplit l'écran

// ─── Les écrits : titres des cases (proposés), papiers (à écrire) ────────────────────────────────────────────────────
const CARTON: Style = { matiere: 'papier', ecriture: 'imprimerie' }
for (const [k, t] of Object.entries(TEXTES.cases)) ecrire(R.renderer, tableau, `enquete.${k}`, t, CARTON, 1)
const lecture = new Lecture(cam, { boite: $('#lecture-pres'), texte: $('#ecrit') })

// ─── Les papiers ─────────────────────────────────────────────────────────────────────────────────────────────────────
type Case = keyof typeof TEXTES.cases
const CASES = Object.keys(TEXTES.cases) as Case[]
const PLACES = 3, TABLETTE = 4
interface Papier { id: string; o: Objet; demi: number; style: Style; texte: string; ou: string; de: { p: Vector3; q: Quaternion }; t: number }
const accroche = (nom: string) => tableau.fiche.accroches!.find((a) => a.nom === nom)!
/** La demi-hauteur d'un papier couché (son étendue en z, dans son propre repère, sans sa taille). */
function demiHauteur(o: Objet): number {
  o.racine.updateMatrixWorld(true)
  const inv = o.racine.matrixWorld.clone().invert(), b = new Box3()
  o.racine.traverse((m) => {
    const g = (m as Mesh).geometry
    if (!(m as Mesh).isMesh || !g) return
    g.computeBoundingBox()
    b.union(g.boundingBox!.clone().applyMatrix4(new Matrix4().multiplyMatrices(inv, m.matrixWorld)))
  })
  return (b.max.z - b.min.z) / 2
}
const papiers: Papier[] = TEXTES.papiers.map((x) => {
  const o = M(x.id)
  const style: Style = { matiere: 'papier', ecriture: x.ecriture as Style['ecriture'] }
  ecrire(R.renderer, o, 'texte', x.texte, style, 3)
  const d = poses.find((p) => p.d.id === x.id)!.d
  const demi = demiHauteur(o)
  return { id: x.id, o, demi, style, texte: x.texte, ou: d.accroche ?? 'sol', de: { p: o.position.clone(), q: o.tour.clone() }, t: 1 }
})
let tenu: Papier | null = null
/** Piloté (nuit.html) : le geste que le moteur attend de l'enfant ; hors de lui, rien ne se touche. */
let attendu: { sur: string; ok: (issue: string) => void } | null = null
/** Le soir : le papier que le moteur attend encore (une case ratée) ; les autres ne se prennent pas. */
let seul: string | null = null
const libre = (prefixe: string, n: number) => {
  for (let k = 1; k <= n; k++) if (!papiers.some((p) => p.ou === `${prefixe}.${k}`)) return `${prefixe}.${k}`
  return null
}
/** Envoie un papier à une accroche du tableau (en arc) ; il quitte le sol pour le tableau en gardant sa place à l'écran. */
function envoyer(p: Papier, ou: string): void {
  if (p.o.racine.parent !== tableau.racine) tableau.racine.attach(p.o.racine)
  p.de = { p: p.o.position.clone(), q: p.o.tour.clone() }
  p.ou = ou
  p.t = 0
}
/** Où va un papier : son accroche ; sur la tablette, l'accroche est le bas du papier (il s'y appuie), on le monte de
 *  sa demi-hauteur le long de « haut ». */
const cible = (p: Papier) => {
  const a = accroche(p.ou)
  const c = new Vector3(...a.centre)
  if (p.ou.startsWith('tablette.')) c.addScaledVector(new Vector3(...a.haut).normalize(), p.demi + 0.002)
  return { p: c, q: orienter(new Quaternion(), a) }
}
const balance = new Quaternion(), axeY = new Vector3(0, 1, 0)
function bouger(p: Papier, dt: number, t: number): void {
  if (p.ou === 'sol') {
    // Par terre : il ne bouge que tenu (il se soulève un peu au-dessus du plancher).
    const d = poses.find((x) => x.d.id === p.id)!.d
    p.o.position.set(d.en[0], tenu === p ? 0.03 : 0, d.en[1])
    p.o.racine.rotation.set(0, (d.lacet ?? 0) + (tenu === p ? Math.sin(t * 6) * 0.12 : 0), 0)
    return
  }
  const c = cible(p)
  if (p.t < 1) {
    p.t = Math.min(1, p.t + dt / 0.8)
    const u = p.t * p.t * (3 - 2 * p.t)
    p.o.position.lerpVectors(p.de.p, c.p, u)
    p.o.position.z += Math.sin(Math.PI * u) * 0.1                // il quitte le mur (ou le sol) en arc
    p.o.tour.slerpQuaternions(p.de.q, c.q, u)
    return
  }
  // Tenu : il se décolle un peu de sa place et se balance autour de sa normale.
  const n = new Vector3(0, 1, 0).applyQuaternion(c.q)
  p.o.position.copy(c.p).addScaledVector(n, tenu === p ? 0.02 : 0)
  p.o.tour.copy(c.q)
  if (tenu === p) p.o.tour.multiply(balance.setFromAxisAngle(axeY, Math.sin(t * 6) * 0.12))
}

// ─── Ce qui se touche : les papiers, les cases, la tablette ──────────────────────────────────────────────────────────
interface Zone { nom: string; zone: Mesh; lueur: Mesh }
const zones: Zone[] = Object.entries(tableau.fiche.zones!).map(([nom, z]) => {
  const g = new BoxGeometry(2 * z.demi[0], 2 * z.demi[1], 2 * z.demi[2])
  const zone = new Mesh(g, new MeshBasicMaterial({ visible: false }))
  const lueur = new Mesh(g, new MeshBasicMaterial({ color: '#FFD36B', transparent: true, opacity: 0.14, blending: AdditiveBlending, depthWrite: false }))
  zone.position.set(...z.centre)
  lueur.position.copy(zone.position)
  lueur.visible = false
  tableau.racine.add(zone, lueur)
  return { nom, zone, lueur }
})
const rayon = new Raycaster()
const canvas = $<HTMLCanvasElement>('#vue')
function versRayon(x: number, y: number): void {
  const r = canvas.getBoundingClientRect()
  rayon.setFromCamera(new Vector2(((x - r.left) / r.width) * 2 - 1, -((y - r.top) / r.height) * 2 + 1), R.camera)
}
function papierTouche(): Papier | undefined {
  // (le rayon touche aussi ce qui est caché : seulement les papiers qu'on voit)
  const h = rayon.intersectObjects(papiers.filter((p) => p.o.racine.visible).map((p) => p.o.racine), true)[0]
  if (!h) return undefined
  let o: Object3D | null = h.object
  while (o && !papiers.some((p) => p.o.racine === o)) o = o.parent
  return papiers.find((p) => p.o.racine === o)
}
function sous(): { papier?: Papier; zone?: Zone } | null {
  if (!$('#lecture-pres').hidden) return null
  const p = papierTouche()
  if (p) return { papier: p }
  const z = tableau.racine.visible ? rayon.intersectObjects(zones.map((x) => x.zone), false)[0] : undefined
  return z ? { zone: zones.find((x) => x.zone === z.object)! } : null
}
let survole: Object3D | null = null
function survoler(): void {
  const s = sous()
  // Une case ne s'éclaire que si l'on tient un papier (sinon, la toucher ne fait rien).
  for (const z of zones) z.lueur.visible = !!tenu && s?.zone === z
  const o = s?.papier?.o.racine ?? null
  if (o !== survole) {
    for (const p of papiers) p.o.racine.traverse((m) => { const mat = (m as Mesh).material as MeshStandardMaterial | undefined; if (mat?.emissive) mat.emissive.set(p.o.racine === o ? '#3A2A10' : '#000000') })
    survole = o
  }
  canvas.style.cursor = s?.papier || zones.some((z) => z.lueur.visible) ? 'pointer' : ''
}
/** Ce que fait un toucher : rend un nom pour le journal (et le robot). */
async function toucher(): Promise<string> {
  if (PILOTEE && !attendu) return 'rien'
  const s = sous()
  if (!s && PILOTEE) return 'rien'          // un toucher à côté coupe une réplique (src/passer.ts) : le papier tenu reste en main
  if (!s) { const lache = tenu; tenu = null; return lache ? `lâché ${lache.id}` : 'rien' }
  // Un papier tenu, touché sur un papier déjà épinglé (ou posé sur la tablette) : c'est cette case (ou la tablette)
  // qu'on vise ; les papiers couvrent leur case.
  if (s.papier && tenu && tenu !== s.papier) {
    const ou = s.papier.ou
    if (ou !== 'sol') return poserTenu(ou.startsWith('tablette.') ? 'tablette' : `case.${ou.split('.')[0]}`)
  }
  if (s.papier) {
    if (tenu === s.papier) { tenu = null; return `lâché ${s.papier.id}` }
    if (seul && s.papier.id !== seul) return 'rien'
    tenu = null
    await lecture.approcher(s.papier.o, 'texte', s.papier.texte, s.papier.style)
    lu = s.papier
    return `lu ${s.papier.id}`
  }
  if (!tenu) return 'rien'
  return poserTenu(s.zone!.nom)
}
/** Le papier tenu va dans la case `n` (« case.qui »…) ou sur la « tablette ». */
function poserTenu(n: string): string {
  const p = tenu!
  tenu = null
  if (n === 'tablette') {
    if (p.ou.startsWith('tablette.')) return `lâché ${p.id}`
    const ou = libre('tablette', TABLETTE)
    if (!ou) return `plein tablette`
    envoyer(p, ou)
    return `reposé ${p.id}`
  }
  const c = n.slice(5) as Case
  if (p.ou.startsWith(`${c}.`)) return `lâché ${p.id}`
  const ou = libre(c, PLACES)
  if (!ou) return `plein ${c}`
  envoyer(p, ou)
  // Piloté : la case touchée est l'issue du geste ; le moteur dit si c'est la bonne (sinon `regler` rend le papier).
  if (PILOTEE && attendu?.sur === 'tableau-d-enquete') { const a = attendu; attendu = null; a.ok(c) }
  if (PILOTEE && attendu?.sur === 'papiers') { const a = attendu; attendu = null; a.ok(`${p.id}:${c}`) }
  return `épinglé ${p.id} dans ${c}`
}
let lu: Papier | null = null
let journal: string[] = []
canvas.addEventListener('pointermove', (e) => { if (e.pointerType !== 'mouse') return; versRayon(e.clientX, e.clientY); survoler() })
let appui: { x: number; y: number } | null = null
canvas.addEventListener('pointerdown', (e) => { appui = { x: e.clientX, y: e.clientY } })
canvas.addEventListener('pointerup', async (e) => {
  const a = appui
  appui = null
  if (!a || Math.hypot(e.clientX - a.x, e.clientY - a.y) > 12) return
  versRayon(e.clientX, e.clientY)
  const quoi = await toucher()
  journal.push(quoi)
  if (e.pointerType === 'mouse') survoler()
  if (quoi !== 'rien') $('#quoi').textContent = VUES[vueCourante][1]
})
// « J'ai lu » : on revient, et l'on tient le papier qu'on vient de lire.
$('#j-ai-lu').onclick = async () => {
  await lecture.revenir()
  // Le soir, un papier déjà au tableau se relit, sans se reprendre.
  tenu = attendu?.sur === 'papiers' && lu && !lu.ou.startsWith('tablette.') ? null : lu
  lu = null
  // Piloté : la lettre par terre, lue, est ramassée (Plume la tient).
  if (PILOTEE && attendu?.sur === 'lettre-par-terre' && tenu?.id === 'lettre_violette_2') { const a = attendu; attendu = null; a.ok('lue') }
  journal.push(tenu ? `tenu ${tenu.id}` : 'revenu')
  if (tenu) $('#quoi').textContent = 'Dans quelle case ?'
  for (const z of zones) z.lueur.visible = false
}
$('#rendre').onclick = () => {
  tenu = null
  // Les papiers épinglés retournent sur la tablette ; la lettre violette, une fois ramassée, aussi.
  for (const p of papiers) if (!p.ou.startsWith('tablette.') && p.ou !== 'sol') envoyer(p, libre('tablette', TABLETTE)!)
}

// ─── Vivre ────────────────────────────────────────────────────────────────────────────────────────────────────────────
let apparait = 1
const viePlume = new Vivant(plume, { graine: 3 }), vieBarnabe = new Vivant(barnabe, { graine: 5, repertoire: [], calme: 99 })
const centreTableau = () => tableau.racine.localToWorld(new Vector3(0, 0.95, 0.05))
function poser(t: number, dt: number): void {
  const regard = tenu ? tenu.o.racine.getWorldPosition(new Vector3()) : centreTableau()
  viePlume.image(dt)
  vivre(plume, viePlume, { t, regard, humeur: {} })
  vieBarnabe.image(dt)
  vivre(barnabe, vieBarnabe, { t, regard, humeur: { triste: 0.1 } })
  for (const p of papiers) if (p.o.racine.visible) bouger(p, dt, t)
  if (apparait < 1) {
    // Barnabé accroche le tableau : il vient au mur en grandissant un peu, sans rebond qui attire l'œil.
    apparait = Math.min(1, apparait + dt / 0.7)
    tableau.racine.scale.setScalar(0.6 + 0.4 * apparait * apparait * (3 - 2 * apparait))
  }
  if (gratte > 0) {
    gratte = Math.max(0, gratte - dt)
    M('vieux_meuble').racine.rotation.z = gratte % 0.6 > 0.3 ? Math.sin(t * 70) * 0.008 : 0
  }
  animer(poses, t)
  cam.image(dt)
}

$('#chiffres').onclick = () => { $('#mesures').hidden = !$('#mesures').hidden }
type FicheO = { nom: string; mesures: { triangles: number; glb: number; png: number }; controle: { erreurs: unknown[] } }
const noms = [...new Set(lire(ENQUETE).map((d) => d.objet))]
const lignes = noms.map((id) => { const fi = FICHES[`../modele/objets/${id}.json`] as FicheO; return [fi, fi.mesures.glb + fi.mesures.png] as const })
$('#mesures').innerHTML = `<p><b>Le tableau d'enquête de la poste</b></p>
  <table><tr><th>Objet</th><th>Triangles</th><th>Poids</th><th>Fabrication</th></tr>
  ${lignes.map(([fi, o]) => `<tr><td>${fi.nom}</td><td>${fi.mesures.triangles}</td><td>${Math.round(o / 1024)} ko</td><td>${fi.controle.erreurs.length ? 'à reprendre' : 'propre'}</td></tr>`).join('')}</table>
  <p>Aucun mot n'est peint : les titres des cases sont proposés (à relire), les papiers sont « à écrire ».</p>`

cadrer(params.get('vue') ?? 'enquete')
let avant = performance.now()
const debut = avant
R.renderer.setAnimationLoop(() => {
  const now = performance.now()
  const t = Math.max(0, (now - debut) / 1000)
  const dt = Math.min(0.2, Math.max(0, (now - avant) / 1000))
  avant = now
  poser(t, dt)
  R.renderer.render(R.monde, R.camera)
})

// ─── Pour le robot (outils/jouer-enquete.cjs) et les captures (outils/vues.cjs) ──────────────────────────────────────
/** Où est, à l'écran (pixels de la page), une chose : « papier.<id> », une zone du tableau (« case.qui », « tablette »). */
function ecran(nom: string): [number, number] | null {
  const p = nom.startsWith('papier.') ? papiers.find((x) => x.id === nom.slice(7))?.o.racine.localToWorld(new Vector3(0, 0.002, 0))
    : zones.find((z) => z.nom === nom)?.zone.getWorldPosition(new Vector3())
  if (!p) return null
  const s = p.project(R.camera)
  const r = canvas.getBoundingClientRect()
  return [r.left + ((s.x + 1) / 2) * r.width, r.top + ((1 - s.y) / 2) * r.height]
}
declare global { interface Window { essai: unknown } }
window.essai = {
  voir(x: number, vue: string) { R.renderer.setAnimationLoop(null); if (vue) cadrer(vue); for (let i = 0; i < 30; i++) poser(x + i / 30, 1 / 30); R.renderer.render(R.monde, R.camera) },
  camera(px: number, py: number, pz: number, tx: number, ty: number, tz: number) { R.cadrer([px, py, pz, tx, ty, tz]); R.renderer.render(R.monde, R.camera) },
  option() {},
  regler() {},
  cadrer,
  ecran,
  etat: () => ({ tenu: tenu?.id ?? null, papiers: Object.fromEntries(papiers.map((p) => [p.id, p.ou])), immobiles: papiers.every((p) => p.t >= 1), lecture: !$('#lecture-pres').hidden, lueurs: zones.filter((z) => z.lueur.visible).length, journal }),
  visibles: () => poses.filter((p) => p.o.racine.visible).map((p) => p.d.id ?? p.d.objet),
}

// ─── Le soir (montagne.html : le retour de « Là-haut ») : les lampes de la poste, dehors la nuit (celles de qg.ts, sans la tempête) ───
type Lum = Object3D & { intensity: number; color: Color; groundColor?: Color; isLight?: boolean; isDirectionalLight?: boolean }
function soir(): void {
  for (const l of R.monde.children as Lum[]) {
    if (l.groundColor) { l.intensity = 0.5; l.color.set('#8C93B8'); l.groundColor.set('#4A382A') }
    else if (l.isDirectionalLight && l.castShadow) { l.intensity = 1.1; l.color.set('#FFC27A'); l.position.set(0.8, 3.2, 2.2) }
    else if (l.isLight) l.intensity *= 0.5
  }
  const lampe = new PointLight('#FFC98A', 2.4, 6, 1.2), bougie = new PointLight('#FFB86B', 1.2, 3, 1.4)
  lampe.position.set(0.05, 1.5, 0.6)
  bougie.position.set(-0.7, 1.3, 2.6)
  R.monde.add(lampe, bougie)
  R.monde.background = new Color('#1B2238')
}
/** Grat, grat, grat : trois petits grattements sous le plancher ; le vieux meuble tremble à peine à chaque fois. */
let gratte = 0
function gratter(): void {
  gratte = 1.8
  if (params.has('muet') || params.has('vite')) return
  try {
    const a = new AudioContext(), n = a.createBuffer(1, a.sampleRate * 1.8, a.sampleRate), d = n.getChannelData(0)
    for (let i = 0; i < d.length; i++) { const t = (i / a.sampleRate) % 0.6; d[i] = t < 0.3 ? (Math.random() * 2 - 1) * Math.sin((Math.PI * t) / 0.3) * (Math.sin(t * 190) > 0 ? 1 : 0.15) : 0 }
    const s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain()
    s.buffer = n; f.type = 'bandpass'; f.frequency.value = 900; g.gain.value = 0.5
    s.connect(f).connect(g).connect(a.destination)
    s.onended = () => void a.close()
    s.start()
  } catch { /* pas de son ici : le récit l'écrit */ }
}

// ─── Piloté par la page du moteur (nuit.html, lot JL0 : le matin à la poste) ─────────────────────────────────────────
// La page ne juge rien : `regler` montre ce que le moteur sait (le tableau accroché ou pas, la lettre par terre, ramassée
// ou épinglée, son texte) ; `geste` attend que l'enfant ramasse la lettre (la lire, « J'ai lu ») ou l'épingle (la case
// touchée est l'issue). Seule la deuxième lettre violette est là ce matin : les autres papiers viendront de la montagne.
if (PILOTEE) {
  const L = papiers.find((p) => p.id === 'lettre_violette_2')!
  for (const p of papiers) if (p !== L) { p.o.racine.visible = false; p.ou = 'cache' }
  tableau.racine.visible = false
  const VITE_P = params.has('vite') ? 0.15 : 1
  const pause = (s: number) => new Promise<void>((ok) => setTimeout(ok, s * 1000 * VITE_P))
  const versLaTablette = () => { if (L.ou === 'sol' || !L.ou.startsWith('tablette.')) envoyer(L, libre('tablette', TABLETTE)!) }
  // Le soir du retour de la montagne : ce que Plume rapporte attend sur la tablette ; l'enfant lit, puis choisit la case.
  let estSoir = false
  function reglerLeSoir(e: Record<string, unknown>): void {
    const nouveau = !estSoir
    if (nouveau) {
      estSoir = true
      soir()
      tableau.racine.visible = true
    }
    for (const x of e.papiers as { id: string; texte: string; ecriture: Style['ecriture']; epingle: Case | null }[]) {
      const p = papiers.find((y) => y.id === x.id)!
      if (!p.o.racine.visible || p === L) {
        p.o.racine.visible = true
        p.texte = x.texte
        p.style = { matiere: 'papier', ecriture: x.ecriture, ...(p === L && { encre: ENCRE_DE_BERENICE }) }
        ecrire(R.renderer, p.o, 'texte', p.texte, p.style, p === L ? 6 : 3)
      }
      if (x.epingle && !p.ou.startsWith(`${x.epingle}.`)) envoyer(p, libre(x.epingle, PLACES)!)
      else if (!x.epingle && !p.ou.startsWith('tablette.')) envoyer(p, libre('tablette', TABLETTE)!)
    }
    if (nouveau) for (const p of papiers) p.t = 1                     // déjà en place quand on arrive
    seul = (e.rendre as string | undefined) ?? null
    tenu = papiers.find((p) => p.id === seul) ?? null
  }
  piloter({
    regler(e) {
      if (e.papiers) return reglerLeSoir(e)
      if (typeof e.texte === 'string') {
        L.texte = e.texte
        L.style = { matiere: 'papier', ecriture: (e.ecriture as Style['ecriture']) ?? ECRITURE_DE_BERENICE, encre: ENCRE_DE_BERENICE }
        ecrire(R.renderer, L.o, 'texte', L.texte, L.style, 6)      // six lignes, comme la première lettre : de grosses lettres
      }
      if (e.tableau && !tableau.racine.visible) tableau.racine.visible = true
      const c = e.epinglee as Case | null | undefined
      if (c && !L.ou.startsWith(`${c}.`)) envoyer(L, libre(c, PLACES)!)
      else if (!c && e.lettre !== 'par-terre' && tableau.racine.visible && !L.ou.startsWith('tablette.')) {
        // Pas la bonne case (ou ramassée avant que le tableau soit là) : elle revient sur la tablette, Plume la tient encore.
        versLaTablette()
        if (e.rendre) tenu = L
      }
      if (typeof e.vue === 'string') cadrer(e.vue)
    },
    async temps(montre) {
      if (montre.startsWith('Barnabé attend')) { cadrer('soir'); await pause(1.6) }
      else if (montre.startsWith('grat')) { cadrer('meuble'); gratter(); await pause(2.4); cadrer('soir') }
      else if (montre.startsWith('sur le plancher')) { cadrer('meuble'); await pause(2.2) }
      else if (montre.startsWith('Barnabé accroche')) {
        cadrer('enquete')
        await pause(0.5)
        tableau.racine.visible = true
        apparait = 0
        await pause(1.0)
        if (L.ou === 'sol') versLaTablette()
        await pause(1.2)
      } else await pause(1.4)
    },
    geste(sur) {
      if (sur !== 'lettre-par-terre' && sur !== 'tableau-d-enquete' && sur !== 'papiers') return Promise.reject(new Error(`geste inconnu ici : ${sur}`))
      cadrer(sur === 'lettre-par-terre' ? 'meuble' : 'tableau')
      $('#quoi').textContent = ''
      return new Promise<string>((ok) => (attendu = { sur, ok }))
    },
    parle(qui) { if (qui === 'plume') void viePlume.jouer('oui', 0.7) },
    etat: () => ({ ...(window.essai as { etat(): object }).etat(), attendu: attendu?.sur ?? null, tableau: tableau.racine.visible }),
    ecran: (nom) => nom === 'tableau' ? aLEcran(centreTableau(), R.camera, canvas) : ecran(nom),
  })
}
