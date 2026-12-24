// La poste devenue quartier général, la nuit de la tempête (lot TP, 21/12) : page d'essai du décor, sans moteur.
// La poste du tri (scene/tri.json : Barnabé assis la patte plâtrée, le casier) et son décor (poste.decor.json), plus la
// couche de la nuit (scene/qg.decor.json, états « nuit » et « matin ») : le grand plan de l'île au mur de gauche, les
// portraits des aides pendus à leurs crochets, la porte fermée, dehors la nuit. La lumière de la nuit, la pluie derrière
// la fenêtre, les éclairs et les battants qui battent sont joués ici (la météo commune du lot TA pourra les reprendre).
//   - Poser un portrait : on touche un portrait, puis un lieu du plan (ou sa case pour le raccrocher). Rien ne brille
//     d'avance ; à la souris, ce qu'on survole s'éclaire un peu (règle de Jérémie, 21/12).
//   - Lire de près : un mot d'aide (bande de liège) ou un petit mot d'appel (src/lire.ts).
//   - Margot entre par la fenêtre (les battants s'ouvrent dans un coup de vent), reste en l'air, repart.
//   - Les farces de la nuit (lot F5, src/qg-farces.ts) : bougie, parapluie, chapeau, volet, seau sous la fuite ; pour le
//     plaisir, seulement quand l'enfant a la main (pilotée : entre deux veilles), jamais pendant une réplique, une
//     lecture, un portrait tenu ni quand Margot est là. L'utile (portraits, plan, porte) est cherché d'abord.
// Rien ne décide ici qui va où : ce sera le moteur (lot TM) ; la page dit seulement où chaque portrait est posé.
import { boucheEnCours } from './bouche'
import { tonner } from './ambiance'
import andika from '../../../node_modules/@fontsource/andika/files/andika-latin-400-normal.woff2?inline'
import {
  AdditiveBlending, BoxGeometry, BufferAttribute, BufferGeometry, CircleGeometry, Color, DirectionalLight, LineBasicMaterial, LineSegments,
  Mesh, MeshBasicMaterial, MeshStandardMaterial, PointLight, Raycaster, Vector2, Vector3, type Object3D,
} from 'three'
import { Camera } from './camera'
import { ajouter, animer, lire, montrer, placer } from './decor'
import { poser as poserEtiquette } from './etiquette'
import { ecrire, Lecture, type Style } from './lire'
import { octets, rendu } from './rendu'
import { Tableau, type DefTableau, type Objet, type Ressources } from './tableau'
import { Vivant, vivre } from './vie'
import { EnVol } from './voler'
import { aLEcran, PILOTEE, piloter } from './pilote'
import { farcesOuvertes, lireFarces, monterFarces } from './farces'
import { ANIMS_NUIT } from './qg-farces'
import TRI from '../scene/tri.json'
import POSTE from '../scene/poste.decor.json'
import QG from '../scene/qg.decor.json'
import TEXTES from '../scene/qg.textes.json'
import './page.css'
import './gestes-pont.css'

const GLB = import.meta.glob(['../modele/{barnabe,plume,margot,berenice}/{barnabe,plume,margot,berenice}.glb', '../modele/barnabe/platre.glb', '../modele/objets/{casier_tri,poste}.glb', '../modele/objets/{poste,qg}_*.glb'], { query: '?inline', import: 'default', eager: true }) as Record<string, string>
const PNG = import.meta.glob(['../modele/{barnabe,plume,margot}/{barnabe,plume,margot}.png', '../modele/berenice/berenice_nuit.png', '../modele/barnabe/platre.png', '../modele/objets/{casier_tri,poste}.png', '../modele/objets/{poste,qg}_*.png'], { query: '?inline', import: 'default', eager: true }) as Record<string, string>
const FICHES = import.meta.glob(['../modele/{barnabe,plume,margot,berenice}/{barnabe,plume,margot,berenice}.json', '../modele/barnabe/platre.json', '../modele/objets/{casier_tri,poste}.json', '../modele/objets/{poste,qg}_*.json'], { import: 'default', eager: true }) as Record<string, unknown>
const PORTRAITS = import.meta.glob('../modele/portraits/*.png', { query: '?inline', import: 'default', eager: true }) as Record<string, string>
const res: Ressources = { glb: async (c) => octets(GLB['../modele/' + c]), fiche: async (c) => FICHES['../modele/' + c] }
const $ = <T extends HTMLElement>(s: string) => document.querySelector<T>(s)!
const params = new URLSearchParams(location.hash.slice(1))

const police = new FontFace('Andika', octets(andika))
await police.load()
;(document.fonts as unknown as { add(f: FontFace): void }).add(police)

// ─── Le lieu : la poste du tri, son décor, la couche de la nuit ──────────────────────────────────────────────────────
const DECOR = [...lire(POSTE), ...lire(QG)]
const base = { ...(TRI as unknown as DefTableau), objets: [] }
delete (base as { geste?: unknown }).geste
// Plume devant le grand plan ; Margot dehors (elle entre par la fenêtre).
base.personnages = [
  ...base.personnages.filter((p) => p.id !== 'plume'),
  { id: 'plume', modele: 'plume', en: [-1.1, 1.58], lacet: -2.62 },
  { id: 'margot', modele: 'margot', en: [-3, -0.35], lacet: 1.57 },
  // Bérénice vient s'abriter (lot CR3) : sur le seuil d'abord, puis au chaud près de la bougie.
  { id: 'berenice', modele: 'berenice', en: [1.3, 0.02], lacet: -1.5708 },
]
const DEF = ajouter(base, DECOR)
const R = rendu($<HTMLCanvasElement>('#vue'))
const T = await Tableau.monter(DEF, res)
const poses = placer(T, DECOR)
// Cette nuit-là, Bérénice ne porte pas son châle violet (la 2e lettre violette garde son mystère) : outils/peau-de-nuit.py.
await R.habiller(T, (c) => PNG['../modele/' + (c === 'berenice/berenice.png' ? 'berenice/berenice_nuit.png' : c)])
const cam = new Camera(R)
const M = (id: string) => T.meubles.get(id)!
const plan = M('plan')
const barnabe = T.persos.get('barnabe')!, plume = T.persos.get('plume')!, margot = T.persos.get('margot')!, berenice = T.persos.get('berenice')!
berenice.racine.visible = false

// ─── Les vues ────────────────────────────────────────────────────────────────────────────────────────────────────────
const VUES: Record<string, [number[], string, number?]> = {
  large: [[1.25, 1.3, 2.15, -0.85, 0.85, 0.15], 'La poste, quartier général : Barnabé, le grand plan au mur, la fenêtre', 56],
  plan: [[-0.42, 1.05, 1.1, -1.6, 0.82, 0.85], 'Le grand plan de l\'île : on touche un portrait, puis un lieu', 62],
  mots: [[-0.95, 0.52, 0.85, -1.6, 0.46, 0.85], 'La bande de liège : les portraits à leurs crochets, le mot de chaque aide dessous', 56],
  fenetre: [[-0.2, 1.2, 1.05, -1.7, 1.1, -0.4], 'La fenêtre : dehors, la nuit', 50],
  barnabe: [[0.45, 1.0, 1.55, -0.6, 0.6, 0.3], 'Barnabé dans son fauteuil, la patte plâtrée', 42],
  porte: [[-0.35, 1.3, 1.15, 1.8, 1.0, 0.0], 'La porte de la poste : on part dans la nuit', 56],
  seuil: [[-0.25, 0.95, 0.95, 1.4, 0.3, 0.0], 'Le seuil : quelqu\'un entre', 40],
}
let vueCourante = 'large'
function cadrer(nom: string): void {
  const [v, quoi, fov] = VUES[nom] ?? VUES.large
  vueCourante = nom
  cam.ouvrir(fov ?? 50)
  cam.poser(v, true)
  $('#quoi').textContent = quoi
  document.querySelectorAll<HTMLButtonElement>('[data-vue]').forEach((x) => x.classList.toggle('actif', x.dataset.vue === nom))
}
document.querySelectorAll<HTMLButtonElement>('[data-vue]').forEach((b) => (b.onclick = () => cadrer(b.dataset.vue!)))
R.orbit.maxDistance = 9

// ─── Les écrits : noms des lieux, mots des aides, petits mots d'appel (textes proposés, à relire) ────────────────────
const PAPIER: Style = { matiere: 'papier', ecriture: 'imprimerie' }
// Les mots et les appels se lisent sur le grand plan de la page du moteur (lot CR3) ; ici, du papier blanc, jamais « à écrire ».
const AECRIRE = ''
const textes: Record<string, string> = {}
for (const [id, nom] of Object.entries(TEXTES.lieux)) textes[`lieu.${id}`] = nom
for (let k = 1; k <= 12; k++) textes[`mot.${k}`] = AECRIRE
for (let k = 1; k <= 3; k++) textes[`appel.${k}`] = AECRIRE
for (const [nom, texte] of Object.entries(textes)) ecrire(R.renderer, plan, nom, texte, PAPIER, nom.startsWith('lieu') ? 1 : 2)
const lecture = new Lecture(cam, { boite: $('#lecture-pres'), texte: $('#ecrit') })

// ─── Les portraits : le visage de chaque aide (modele/portraits, outils/portraits.cjs) sur son médaillon ────────────
interface Pion { k: number; id: string; nom: string; o: Objet; lieu: string | null; de: Vector3; vers: Vector3; t: number; echelle: [number, number] }
const accroche = (k: number) => plan.fiche.accroches!.find((a) => a.nom === `crochet.${k}`)!
const pions: Pion[] = []
for (const a of TEXTES.aides) {
  const o = M(`pion.${a.case}`)
  const e = o.fiche.etiquettes!.find((x) => x.nom === 'visage')!
  const tex = await R.image(PORTRAITS[`../modele/portraits/${a.id}.png`])
  tex.flipY = true
  tex.needsUpdate = true
  const visage = new Mesh(new CircleGeometry(e.largeur / 2, 40), new MeshStandardMaterial({ map: tex, roughness: 0.7 }))
  o.racine.add(poserEtiquette(visage, e, 0.0008))
  visage.receiveShadow = true
  const p = o.position.clone()
  pions.push({ k: a.case, id: a.id, nom: a.nom, o, lieu: null, de: p.clone(), vers: p.clone(), t: 1, echelle: [1, 1] })
}
// Le 12e crochet n'existe pas (le dernier mot est sans portrait) ; un crochet sans aide (le modèle n'a pas de portrait) reste vide.
for (const p of poses) if (p.d.id?.startsWith('pion.') && !pions.some((x) => `pion.${x.k}` === p.d.id)) p.o.racine.visible = false

/** Où le portrait se pose sur un lieu (repère du plan) : autour du rond du lieu, au-dessus de son nom. */
const zoneLieu = (id: string) => plan.fiche.zones![`lieu.${id}`]
const AUTOUR: [number, number][] = [[0, 0.035], [-0.05, 0.035], [0.05, 0.035], [-0.025, 0.08], [0.025, 0.08], [-0.075, 0.08], [0.075, 0.08]]
function placeSur(lieu: string, rang: number): Vector3 {
  const z = zoneLieu(lieu)
  const [dx, dy] = AUTOUR[rang % AUTOUR.length]
  return new Vector3(z.centre[0] + dx, z.centre[1] - 0.01 + dy, 0.026 + 0.003 * rang)
}
function ranger(): void {
  // Les portraits d'un même lieu, dans l'ordre où ils sont arrivés.
  const parLieu = new Map<string, Pion[]>()
  for (const p of pions) if (p.lieu) parLieu.set(p.lieu, [...(parLieu.get(p.lieu) ?? []), p])
  for (const p of pions) {
    const cible = p.lieu ? placeSur(p.lieu, parLieu.get(p.lieu)!.indexOf(p)) : new Vector3(...accroche(p.k).centre)
    if (cible.distanceTo(p.vers) < 1e-4) continue
    p.de.copy(p.o.position)
    p.vers.copy(cible)
    p.echelle = [p.o.racine.scale.x, p.lieu ? 0.7 : 1]
    p.t = 0
  }
}
function deplacer(p: Pion, dt: number, t: number): void {
  if (p.t < 1) {
    p.t = Math.min(1, p.t + dt / 0.7)
    const u = p.t * p.t * (3 - 2 * p.t)
    p.o.position.lerpVectors(p.de, p.vers, u)
    p.o.position.z += Math.sin(Math.PI * u) * 0.07               // il quitte le mur en arc, et s'y repose
    p.o.racine.scale.setScalar(p.echelle[0] + (p.echelle[1] - p.echelle[0]) * u)
  }
  // Le portrait qu'on a pris se soulève un peu et se balance : on sait qu'on le tient (ce n'est pas une réponse).
  const pris = choisi === p
  p.o.racine.rotation.z = pris ? Math.sin(t * 6) * 0.12 : 0
  p.o.position.z = p.t < 1 ? p.o.position.z : p.vers.z + (pris ? 0.025 : 0)
}

// ─── Les farces de la nuit (lot F5) : déclarées dans qg.decor.json, animées par src/qg-farces.ts ─────────────────────
// La flamme de la bougie brille d'elle-même (un matériau sans lumière : le survol des farces ne l'éteint pas).
M('bougie.flamme').racine.traverse((m) => { const x = m as Mesh; if (x.isMesh) x.material = new MeshBasicMaterial({ map: (x.material as MeshStandardMaterial).map, color: '#FFE2A0' }) })
let ventFarces = 0
const farces = monterFarces((id) => T.meubles.get(id), R.monde, lireFarces(QG), { anims: ANIMS_NUIT, vent: () => ventFarces })
/** La page du moteur dit quand l'enfant a la main (entre deux veilles) ; la page d'essai, toujours. */
let mainLibre = !PILOTEE
let quiParle: string | null = null
const farcesLibres = () => farcesOuvertes({ parle: !!quiParle, defi: !$('#lecture-pres').hidden, geste: !!choisi, ailleurs: !mainLibre || margotLa })

// ─── Ce qui se touche : les portraits, les lieux, les cases, les mots ────────────────────────────────────────────────
interface Cible { nom: string; zone: Mesh; lueur: Mesh }
const cibles: Cible[] = Object.entries(plan.fiche.zones!).map(([nom, z]) => {
  const g = new BoxGeometry(2 * z.demi[0], 2 * z.demi[1], 2 * z.demi[2])
  const zone = new Mesh(g, new MeshBasicMaterial({ visible: false }))
  const lueur = new Mesh(g, new MeshBasicMaterial({ color: '#FFD36B', transparent: true, opacity: 0.16, blending: AdditiveBlending, depthWrite: false }))
  zone.position.set(...z.centre)
  lueur.position.copy(zone.position)
  lueur.visible = false
  plan.racine.add(zone, lueur)
  return { nom, zone, lueur }
})
let choisi: Pion | null = null
const rayon = new Raycaster()
const canvas = $<HTMLCanvasElement>('#vue')
function versRayon(x: number, y: number): void {
  const r = canvas.getBoundingClientRect()
  rayon.setFromCamera(new Vector2(((x - r.left) / r.width) * 2 - 1, -((y - r.top) / r.height) * 2 + 1), R.camera)
}
function sous(): { pion?: Pion; cible?: Cible } | null {
  if (!plan.racine.visible || !$('#lecture-pres').hidden) return null
  const p = pions.find((x) => x === pionTouche())
  if (p) return { pion: p }
  const c = rayon.intersectObjects(cibles.map((x) => x.zone), false)[0]
  return c ? { cible: cibles.find((x) => x.zone === c.object)! } : null
}
function pionTouche(): Pion | undefined {
  const h = rayon.intersectObjects(pions.map((p) => p.o.racine), true)[0]
  if (!h) return undefined
  let o: Object3D | null = h.object
  while (o && !pions.some((p) => p.o.racine === o)) o = o.parent
  return pions.find((p) => p.o.racine === o)
}
let survole: Object3D | null = null
let porteSurvolee = false
function survoler(): void {
  const s = sous()
  for (const c of cibles) c.lueur.visible = !!s?.cible && s.cible === c && (choisi ? !c.nom.startsWith('mot') && !c.nom.startsWith('appel') : !c.nom.startsWith('lieu') && !c.nom.startsWith('case'))
  const o = s?.pion?.o.racine ?? null
  if (o !== survole) {
    for (const p of pions) p.o.racine.traverse((m) => { const mat = (m as Mesh).material as MeshStandardMaterial | undefined; if (mat?.emissive) mat.emissive.set(p.o.racine === o ? '#3A2A10' : '#000000') })
    survole = o
  }
  const surPorte = !s && !choisi && porteTouchee()
  if (surPorte !== porteSurvolee) {
    porteSurvolee = surPorte
    porte.racine.traverse((m) => { const mat = (m as Mesh).material as MeshStandardMaterial | undefined; if (mat?.emissive) mat.emissive.set(surPorte ? '#2A1E0C' : '#000000') })
  }
  // Une farce, seulement si rien d'utile n'est sous la souris.
  const farce = !s && !surPorte && farcesLibres() && farces.survoler(rayon)
  if (!farce) farces.survoler(null)
  canvas.style.cursor = (s && (s.pion || cibles.some((c) => c.lueur.visible))) || surPorte || farce ? 'pointer' : ''
}
/** Ce que fait un toucher : rend un nom pour le journal (et le robot). */
const porte = M('porte')
const porteTouchee = () => PILOTEE && porte.racine.visible && rayon.intersectObject(porte.racine, true).length > 0 && !rayon.intersectObjects([plan.racine, ...pions.map((p) => p.o.racine)], true).length
async function toucher(): Promise<string> {
  if (!choisi && porteTouchee() && $('#lecture-pres').hidden) { window.scene?.surPorte?.(); return 'porte' }
  // Pilotée (lot CR3) : le plan du mur ne se joue plus ici ; le toucher ouvre le grand plan à lire de la page du moteur.
  if (PILOTEE) { if (plan.racine.visible && rayon.intersectObject(plan.racine, true).length) { window.scene?.surPlan?.(); return 'plan' } return 'rien' }
  const s = sous()
  if (!s) { choisi = null; return 'rien' }
  // Un portrait tenu, touché sur un portrait déjà posé : il rejoint ce lieu (les portraits d'un lieu couvrent son rond).
  if (s.pion && choisi && choisi !== s.pion && s.pion.lieu) { const p = choisi; choisi = null; return poserPion(p, s.pion.lieu) }
  if (s.pion) { choisi = choisi === s.pion ? null : s.pion; return choisi ? `pris ${s.pion.id}` : `lâché ${s.pion.id}` }
  const n = s.cible!.nom
  if (n.startsWith('mot.') || n.startsWith('appel.')) {
    if (choisi) return 'rien'
    await lecture.approcher(plan, n, textes[n], PAPIER)
    return `lu ${n}`
  }
  if (!choisi) return 'rien'
  const p = choisi
  choisi = null
  return poserPion(p, n.startsWith('lieu.') ? n.slice(5) : null)
}
/** Poser un portrait sur un lieu (null : le raccrocher). Pilotée par la nuit (nuit.html), la page demande au moteur :
 *  c'est lui qui dit où chacun est (il rappelle `regler`) ; refusé, le portrait reste où il était. */
function poserPion(p: Pion, lieu: string | null): string {
  if (PILOTEE && window.scene?.surPlacer) {
    if (!window.scene.surPlacer(p.id, lieu)) { ranger(); return `refusé ${p.id}` }
  } else { p.lieu = lieu; ranger() }
  return lieu ? `posé ${p.id} sur ${lieu}` : `raccroché ${p.id}`
}
let journal: string[] = []
canvas.addEventListener('pointermove', (e) => { if (e.pointerType !== 'mouse') return; versRayon(e.clientX, e.clientY); survoler() })
// Un toucher = appuyer puis lever au même endroit, sur l'image (un glissé pour tourner la vue, ou un bouton levé
// au-dessus de l'image, n'est pas un toucher : lot TJ, un portrait « lu » en revenant de la veille).
let appuiCanvas: { x: number; y: number } | null = null
canvas.addEventListener('pointerdown', (e) => { appuiCanvas = { x: e.clientX, y: e.clientY } })
canvas.addEventListener('pointerup', async (e) => {
  const a = appuiCanvas
  appuiCanvas = null
  if (!a || Math.hypot(e.clientX - a.x, e.clientY - a.y) > 12) return
  versRayon(e.clientX, e.clientY)
  const libre = farcesLibres()                 // avant le toucher : un portrait tenu (un geste) n'ouvre pas les farces
  let quoi = await toucher()
  if (quoi === 'rien' && libre) { const fa = farces.toucher(rayon); if (fa) quoi = `farce : ${fa}` }
  journal.push(quoi)
  if (quoi !== 'rien' && !quoi.startsWith('farce')) $('#quoi').textContent = quoi.startsWith('pris') ? `${pions.find((p) => quoi.endsWith(p.id))!.nom} : où va-t-il ?` : VUES[vueCourante][1]
})
$('#j-ai-lu').onclick = () => void lecture.revenir()
$('#rendre').onclick = () => { for (const p of pions) p.lieu = null; choisi = null; ranger() }

// ─── La nuit : lumière des lampes, dehors sombre, pluie, éclairs, battants qui battent ───────────────────────────────
type Lum = { intensity: number; color: Color; groundColor?: Color; position: Vector3; castShadow: boolean; isDirectionalLight?: boolean; isHemisphereLight?: boolean; isAmbientLight?: boolean }
const lumieres = R.monde.children.filter((o) => (o as DirectionalLight).isLight) as unknown as Lum[]
const jour = lumieres.map((l) => ({ l, i: l.intensity, c: l.color.clone(), g: l.groundColor?.clone(), p: l.position.clone() }))
const soleil = lumieres.find((l) => l.isDirectionalLight && l.castShadow)!
const suspension = new PointLight('#FFC98A', 0, 6, 1.2)
suspension.position.set(0.05, 1.5, -0.15)
const bureau = new PointLight('#FFB86B', 0, 2.6, 1.4)
bureau.position.set(-1.0, 1.05, -0.95)
const eclair = new DirectionalLight('#C9D8FF', 0)
eclair.position.set(-4, 2.2, -0.4)
R.monde.add(suspension, bureau, eclair)
const dehors = M('dehors')
const pluie = (() => {
  const n = 320, pos = new Float32Array(n * 6)
  const g = new BufferGeometry()
  g.setAttribute('position', new BufferAttribute(pos, 3))
  const l = new LineSegments(g, new LineBasicMaterial({ color: '#9FB4D8', transparent: true, opacity: 0.6 }))
  const gouttes = Array.from({ length: n }, (_, i) => ({ x: -2.42 + ((i * 37) % 70) / 100, y: ((i * 53) % 220) / 100, z: -1.25 + ((i * 71) % 190) / 100 }))
  return { l, image(dt: number, vent: number) {
    gouttes.forEach((d, i) => {
      d.y -= dt * 4.5
      d.z += dt * vent * 1.5
      if (d.y < 0) { d.y += 2.2; d.z = -1.25 + ((i * 71 + Math.floor(performance.now())) % 190) / 100 }
      pos.set([d.x, d.y, d.z, d.x, d.y + 0.09, d.z - 0.03 * vent], i * 6)
    })
    g.attributes.position.needsUpdate = true
  } }
})()
R.monde.add(pluie.l)
let estNuit = false, eclairA = -1, prochainEclair = 4
function nuit(on: boolean): void {
  estNuit = on
  montrer(poses, on ? 'nuit' : 'jour')
  pluie.l.visible = on
  for (const j of jour) { j.l.intensity = j.i; j.l.color.copy(j.c); if (j.g) j.l.groundColor!.copy(j.g); j.l.position.copy(j.p) }
  if (on) {
    for (const j of jour) {
      if (j.l.isHemisphereLight) { j.l.intensity = 0.32; j.l.color.set('#7083B0'); j.l.groundColor!.set('#3A2C22') }
      else if (j.l.isAmbientLight) j.l.intensity = 0.1
      else if (j.l === soleil) { j.l.intensity = 0.9; j.l.color.set('#FFC27A'); j.l.position.set(0.6, 3.4, 0.9) }
      else j.l.intensity = 0.12
    }
  }
  suspension.intensity = on ? 2.2 : 0
  bureau.intensity = on ? 0.9 : 0
  R.monde.background = new Color(on ? '#141A28' : '#E9D9BE')
  $('#nuit').classList.toggle('actif', on)
}
$('#nuit').onclick = () => nuit(!estNuit)
$('#eclair').onclick = () => { eclairA = horloge }
const matDehors = (dehors.racine.getObjectByProperty('isMesh', true) as Mesh | undefined)?.material as MeshStandardMaterial | undefined
function eclairer(t: number): void {
  if (estNuit && t > prochainEclair) { eclairA = t; tonner(true); prochainEclair = t + 7 + ((t * 7.3) % 6) }
  const a = t - eclairA
  // Deux coups brefs, le second plus fort.
  const k = eclairA < 0 ? 0 : a < 0.08 ? 0.6 : a < 0.16 ? 0 : a < 0.3 ? 1 : a < 0.6 ? Math.max(0, 1 - (a - 0.3) / 0.3) * 0.5 : 0
  eclair.intensity = estNuit ? k * 2.6 : 0
  if (matDehors) { matDehors.emissive.set('#9FB8FF'); matDehors.emissiveIntensity = estNuit ? k * 0.9 : 0 }
}

// Les battants : le vent les fait battre un peu la nuit ; ils s'ouvrent grand quand Margot entre.
const battants = ['fenetre.g', 'fenetre.d'].map((id) => poses.find((p) => p.d.id === id)!)
let ouverture = 0, ouvrirVers = 0
function battre(t: number, dt: number): void {
  ouverture += (ouvrirVers - ouverture) * Math.min(1, dt * (ouvrirVers > ouverture ? 7 : 2.5))
  const rafale = estNuit ? Math.max(0, Math.sin(t * 0.55)) ** 3 : 0
  battants.forEach((b, i) => {
    const a = Math.min(1.25, ouverture + rafale * (0.06 + 0.05 * Math.sin(t * 9 + i * 2)))
    b.o.racine.rotation.y = (b.d.lacet ?? 0) + (i === 0 ? a : -a)
  })
}

// ─── Margot entre par la fenêtre ─────────────────────────────────────────────────────────────────────────────────────
const v = (x: number, y: number, z: number) => new Vector3(x, y, z)
const vieMargot = new Vivant(margot, { graine: 11, repertoire: [], calme: 99 })
const vol = new EnVol(margot, vieMargot)
// La fenêtre est étroite : elle la passe les ailes repliées (voler.ts, passages ; comme à la double porte du jour).
vol.passages = [{ centre: v(-1.62, 0.88, -0.35), rayon: 0.6, couche: 0.85 }]
// L'ouverture est plus basse qu'elle (0,85 à 1,45 m ; elle fait 90 cm) : elle la passe allongée, puis elle plane entre deux poutres (z -0,35 et 0,25 ; dessous à 1,80 m), sous le plafond (sonde, 23/12 : l'œil dans la poutre).
const DEHORS = v(-2.4, 0.88, -0.35), FENETRE = [v(-1.95, 0.88, -0.35), v(-1.3, 0.88, -0.35)], EN_L_AIR = v(-0.46, 0.88, -0.17)
const entrer = () => vol.vers([DEHORS, ...FENETRE, EN_L_AIR], 1.2)
const sortir = (vitesse: number) => vol.vers([margot.racine.position.clone(), ...[...FENETRE].reverse(), DEHORS], vitesse)
margot.racine.visible = false
let margotLa = false
async function margotEntre(): Promise<void> {
  if (margotLa) return
  margotLa = true
  margot.racine.visible = true
  margot.racine.position.copy(DEHORS)
  ouvrirVers = 1.15
  await entrer()
  await new Promise((r) => setTimeout(r, 2600))          // le temps de sa nouvelle (dite par la page de jeu, lot TJ)
  await sortir(1.6)
  vol.poser()
  margot.racine.visible = false
  ouvrirVers = 0
  margotLa = false
}
$('#margot').onclick = () => void margotEntre()

// ─── Vivre ────────────────────────────────────────────────────────────────────────────────────────────────────────────
const viePlume = new Vivant(plume, { graine: 3 }), vieBarnabe = new Vivant(barnabe, { graine: 5, repertoire: [], calme: 99 })
const vieBerenice = new Vivant(berenice, { graine: 17, repertoire: [], calme: 99 })
/** Où est Bérénice : sur le seuil (elle vient d'entrer) ou au chaud dans la pièce. */
let bereniceOu: 'seuil' | 'chaud' | null = null
function placerBerenice(ou: 'seuil' | 'chaud' | null): void {
  bereniceOu = ou
  berenice.racine.visible = !!ou
  if (!ou) return
  const [x, z, lacet] = ou === 'seuil' ? [1.24, 0.05, -1.25] : [0.5, -0.12, 0.45]
  berenice.racine.position.set(x, 0, z)
  berenice.racine.rotation.y = lacet
  berenice.racine.updateMatrixWorld(true)
}
const centrePlan = () => plan.racine.localToWorld(new Vector3(-0.1, 0.95, 0.05))
let horloge = 0
function poser(t: number, dt: number): void {
  horloge = t
  const regard = margot.racine.visible ? margot.racine.position.clone() : choisi ? choisi.o.racine.getWorldPosition(new Vector3()) : centrePlan()
  viePlume.image(dt)
  vivre(plume, viePlume, { t, regard, humeur: estNuit ? { triste: 0.1 } : {} })
  vieBarnabe.image(dt)
  vivre(barnabe, vieBarnabe, { t, regard: quiParle === 'berenice' && berenice.racine.visible ? berenice.versMonde(berenice.position('head')) : regard, humeur: { triste: 0.15 } })
  if (berenice.racine.visible) {
    vieBerenice.image(dt)
    vivre(berenice, vieBerenice, { t, regard: barnabe.versMonde(barnabe.position('head')), humeur: { content: 0.3 }, bouche: quiParle === 'berenice' ? boucheEnCours() : 0 })
  }
  if (margot.racine.visible) {
    vieMargot.image(dt)
    vol.image(dt)
    margot.racine.updateMatrixWorld(true)
    vivre(margot, vieMargot, { t, regard: barnabe.versMonde(barnabe.position('head')), humeur: { content: 0.4 } })
  }
  for (const p of pions) deplacer(p, dt, t)
  animer(poses, t)
  // Le vent des farces : les rafales de la nuit ; quand Margot est là, le volet est poussé grand ouvert (hors de son chemin).
  const ventVise = margotLa || margot.racine.visible ? 1 : estNuit ? Math.max(0, Math.sin(t * 0.55)) ** 3 : 0
  ventFarces += (ventVise - ventFarces) * Math.min(1, dt * 3)
  farces.image(t, dt)
  battre(t, dt)
  if (estNuit) pluie.image(dt, Math.max(0, Math.sin(t * 0.55)) * 0.8 + 0.3)
  eclairer(t)
  cam.image(dt)
}

$('#chiffres').onclick = () => { $('#mesures').hidden = !$('#mesures').hidden }
type FicheO = { nom: string; mesures: { triangles: number; glb: number; png: number }; controle: { erreurs: unknown[] } }
const noms = [...new Set(lire(QG).map((d) => d.objet)), 'poste_fenetre_battant', 'poste']
const lignes = noms.map((id) => { const fi = FICHES[`../modele/objets/${id}.json`] as FicheO; return [fi, fi.mesures.glb + fi.mesures.png] as const })
const kPortraits = Object.values(PORTRAITS).reduce((s, u) => s + u.length * 0.75, 0) / 1024
$('#mesures').innerHTML = `<p><b>La poste, quartier général de la nuit</b></p>
  <table><tr><th>Objet</th><th>Triangles</th><th>Poids</th><th>Fabrication</th></tr>
  ${lignes.map(([fi, o]) => `<tr><td>${fi.nom}</td><td>${fi.mesures.triangles}</td><td>${Math.round(o / 1024)} ko</td><td>${fi.controle.erreurs.length ? 'à reprendre' : 'propre'}</td></tr>`).join('')}
  <tr><td>${Object.keys(PORTRAITS).length} portraits</td><td></td><td>${Math.round(kPortraits)} ko</td><td></td></tr></table>
  <p>Aucun mot n'est peint : les noms des lieux sont proposés (à relire), les mots des aides et les appels se lisent dans la page de la nuit.</p>`

nuit(!params.has('jour'))
cadrer(params.get('vue') ?? 'large')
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

// ─── Pour le robot (outils/jouer-qg.cjs) et les captures (outils/vues.cjs) ───────────────────────────────────────────
/** Où est, à l'écran (pixels de la page), une chose : « pion.<aide> » ou une zone du plan (« lieu.port », « mot.3 »). */
function ecran(nom: string): [number, number] | null {
  const p = nom.startsWith('pion.') ? pions.find((x) => x.id === nom.slice(5))?.o.racine.localToWorld(new Vector3(0, 0.012, 0))
    : cibles.find((c) => c.nom === nom)?.zone.getWorldPosition(new Vector3())
  if (!p) return null
  const s = p.project(R.camera)
  const r = canvas.getBoundingClientRect()
  return [r.left + ((s.x + 1) / 2) * r.width, r.top + ((1 - s.y) / 2) * r.height]
}
declare global { interface Window { essai: unknown } }
window.essai = {
  /** Avance l'image de `s` secondes (horloge figée en `x` : pas d'éclair), sans rendre (pour les captures des farces). */
  avancer(s: number, x = 3) { R.renderer.setAnimationLoop(null); for (let i = 0; i < Math.round(s * 30); i++) poser(x, 1 / 30) },
  voir(x: number, vue: string) { R.renderer.setAnimationLoop(null); if (vue) cadrer(vue); for (let i = 0; i < 30; i++) poser(x, 1 / 30); R.renderer.render(R.monde, R.camera) },
  camera(px: number, py: number, pz: number, tx: number, ty: number, tz: number) { R.cadrer([px, py, pz, tx, ty, tz]); R.renderer.render(R.monde, R.camera) },
  option(o: string, on: boolean) { if (o === 'nuit') nuit(on); if (o === 'margot') { margot.racine.visible = on; margot.racine.position.copy(EN_L_AIR); vol.planer() } if (o === 'ouvert') ouvrirVers = ouverture = on ? 1.15 : 0 },
  regler() {},
  cadrer,
  ecran,
  margot: () => margotEntre(),
  etat: () => ({ nuit: estNuit, choisi: choisi?.id ?? null, lieux: Object.fromEntries(pions.map((p) => [p.id, p.lieu])), immobiles: pions.every((p) => p.t >= 1), lecture: !$('#lecture-pres').hidden, margot: margotLa, ouverture, journal }),
  visibles: () => poses.filter((p) => p.o.racine.visible).map((p) => p.d.id ?? p.d.objet),
  /** Les farces (lot F5, outils/farces-robot.cjs) : noms, jouées, ouvertes ; où toucher chacune ; les choses utiles et leur place. */
  farces: () => ({ noms: farces.noms, jouees: farces.jouees(), ouvertes: farcesLibres() }),
  ouFarce: (nom: string) => { const p = farces.milieu(nom).project(R.camera); if (Math.abs(p.x) > 0.95 || Math.abs(p.y) > 0.95 || p.z > 1) return null; const r = canvas.getBoundingClientRect(); return { x: r.left + ((p.x + 1) / 2) * r.width, y: r.top + ((1 - p.y) / 2) * r.height } },
  poses: () => Object.fromEntries(([['porte', porte.racine], ['plan', plan.racine], ...pions.map((p) => [`pion.${p.id}`, p.o.racine])] as [string, Object3D][]).map(([n, o]) => [n, o.getWorldPosition(new Vector3()).toArray().map((x) => x.toFixed(3)).join()])),
  jouerFarce: (nom: string) => farces.jouer(nom),
}

// ─── La nuit jouée (lot TJ) : la page pilotée par nuit.html, qui tient le moteur ─────────────────────────────────────
// Le moteur dit qui vient (les portraits présents), où chacun est posé, la nuit ou le matin ; la page montre, et lui
// demande avant de poser un portrait (poserPion). La porte se touche pour partir en veille. Margot entre par la fenêtre
// quand le moteur l'annonce (sa réplique est dite par la page du moteur), laisse son message et repart avant qu'on le lise.
async function margotArrive(): Promise<void> {
  if (margotLa) return
  margotLa = true
  margot.racine.visible = true
  margot.racine.position.copy(DEHORS)
  ouvrirVers = 1.15
  await entrer()
  ouvrirVers = 0.15
}
const VITE_P = params.has('vite') ? 0.15 : 1
const pause = (s: number) => new Promise<void>((ok) => setTimeout(ok, s * 1000 * VITE_P))
if (PILOTEE) {
  // Un petit rond posé sur l'image : regarder la porte (le plan se rouvre par le bouton de la page du moteur, ou en le touchant).
  // Le coin bas droit reste libre pour II (src/pause.ts) ; 🗺️ est à gauche de ce rond (src/nuit.css).
  const vues = document.createElement('div')
  vues.className = 'vues-pilote'
  vues.innerHTML = '<button data-v="porte" aria-label="La porte">🚪</button>'
  Object.assign(vues.style, { position: 'fixed', right: 'calc(max(12px, env(safe-area-inset-right)) + 60px)', bottom: 'max(12px, env(safe-area-inset-bottom))', display: 'flex', gap: '8px', zIndex: '6' })
  vues.querySelectorAll<HTMLButtonElement>('button').forEach((b) => {
    Object.assign(b.style, { width: '56px', height: '56px', borderRadius: '28px', border: '0', fontSize: '26px', background: 'rgba(255,250,240,.9)', boxShadow: '0 2px 8px rgba(40,25,10,.25)', cursor: 'pointer', padding: '0' })
    b.onclick = () => cadrer(vueCourante === 'porte' ? 'large' : b.dataset.v!)
  })
  document.body.append(vues)
  // Les portraits ne sont plus au mur : ils sont dans la bande du grand plan.
  for (const p of pions) p.o.racine.visible = false
  async function margotRepart(): Promise<void> {
    if (!margotLa) return
    ouvrirVers = 1.15
    await sortir(1.2)
    vol.poser()
    margot.racine.visible = false
    ouvrirVers = 0
    margotLa = false
  }
  piloter({
    async regler(e) {
      if (e.margot === 'part') return margotRepart()
      if (typeof e.moment === 'string') {
        const matin = e.moment === 'matin'
        if (estNuit === matin) nuit(!matin)
        if (matin) montrer(poses, 'matin')
        for (const p of pions) p.o.racine.visible = false
      }
      // Margot n'est plus là (on revient d'une veille) : sans attendre son vol.
      if (e.margot === false && margotLa) { vol.poser(); margot.racine.visible = false; ouvrirVers = 0; margotLa = false }
      if (typeof e.berenice === 'boolean' && e.berenice !== berenice.racine.visible) placerBerenice(e.berenice ? 'chaud' : null)
      if (typeof e.vue === 'string') cadrer(e.vue)
    },
    async temps(montre) {
      if (montre.startsWith('à la poste, la lampe')) { cadrer('large'); await pause(2.4) }
      else if (montre.startsWith('on frappe')) { cadrer('porte'); await pause(1.6) }
      else if (montre.startsWith('la porte s’ouvre')) { placerBerenice('seuil'); cadrer('seuil'); await pause(2.2) }
      else if (montre.startsWith('Mila et Milo')) { placerBerenice('chaud'); cadrer('large'); await pause(2.6) }
      else if (montre.startsWith('sur la porte, un mot des loirs')) await pause(1.8)
      else if (montre.startsWith('Margot entre par la fenêtre')) { cadrer('large'); await margotArrive(); await pause(0.6) }
      else if (montre.startsWith('Margot laisse son message')) await margotRepart()
      else if (montre.startsWith('le vent faiblit')) { placerBerenice('chaud'); cadrer('large'); await margotArrive(); await pause(0.6) }
      else if (montre.startsWith('Bérénice sort')) { placerBerenice('seuil'); cadrer('seuil'); await pause(2); placerBerenice(null); await pause(0.6); cadrer('large') }
      else if (montre.startsWith('au matin')) { cadrer('large'); await pause(2.4) }
      else await pause(1.4)
    },
    parle(qui) {
      quiParle = qui
      // Celui qui parle est à l'image (Jérémie, 22/12 : Barnabé parlait hors du cadre). Firmin et Augustin ne sont pas
      // dans la pièce : on les entend derrière la porte.
      // Quand l'enfant a la main (une relance), il regarde où il veut : l'image ne bouge pas.
      if (mainLibre) { if (qui === 'plume') void viePlume.jouer('oui', 0.7); return }
      if (qui === 'firmin' || qui === 'augustin') { if (vueCourante !== 'porte') cadrer('porte') }
      else if (qui === 'berenice' && bereniceOu === 'seuil') { if (vueCourante !== 'seuil') cadrer('seuil') }
      else if (qui && vueCourante !== 'large') cadrer('large')
      if (qui === 'plume') void viePlume.jouer('oui', 0.7) },
    farces(on) { mainLibre = on; if (!on) farces.survoler(null) },
    etat: () => ({ ...(window.essai as { etat(): Record<string, unknown> }).etat(), berenice: berenice.racine.visible, vue: vueCourante }),
    ecran: (nom) => nom === 'porte' ? aLEcran(porte.racine.localToWorld(new Vector3(0, 1.0, 0)), R.camera, canvas) : nom === 'plan' ? aLEcran(plan.racine.localToWorld(new Vector3(0, 0.95, 0.03)), R.camera, canvas) : ecran(nom),
  })
}
