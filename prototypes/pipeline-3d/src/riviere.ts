// La rive ouest et le pont du moulin (lot PC du pont, 21/12) : d'abord une MAQUETTE du pont et de la voie du
// petit train, à montrer à Jérémie avant le reste du décor (il veut un visuel cohérent pont + train).
// Un seul pont pour le train et les piétons : piles et culées de pierre, travées de bois ; la crue a emporté le
// milieu (rails tordus qui pendent jusqu'à l'eau). Réparé planche par planche (5 emplacements, ouest → est),
// puis la voie et les garde-corps neufs. Le train s'arrête avant le pont cassé ; il traverse le pont réparé.
// Relief (Jérémie, 21/12 13 h 19 : « trop plat ») : terrain, rivière qui serpente et coule, collines, montagne et
// mer au loin (src/relief.ts commun, src/riviere-relief.ts propre au lieu) ; l'eau : src/eau.ts (commun, lot PD).
// Passage des piétons surélevé à côté de la voie (Jérémie, 13 h 21), relié à un chemin sur chaque rive.
import { Color, Fog } from 'three'
import { Camera } from './camera'
import { ajouter, animer, lire, placer, type Pose } from './decor'
import { monterRiviere } from './riviere-monde'
import { hauteur, niveau } from './riviere-relief'
import { garderAuDessus } from './relief'
import { octets, rendu } from './rendu'
import { Tableau, type DefTableau, type Ressources } from './tableau'
import './page.css'

const GLB = import.meta.glob(['../modele/plume/plume.glb', '../modele/objets/{arbre_sapin,riviere_village,pont,pont_planche,pont_ratelier,poteau_notice,pont_repare,pont_casse,voie_ferree,petit_train,moulin,moulin_roue,village_arbre,pont_poutres,pont_poutre,pont_pietons,moulin_lucarne_battant}.glb'], { query: '?inline', import: 'default', eager: true }) as Record<string, string>
const PNG = import.meta.glob(['../modele/plume/plume.png', '../modele/objets/{arbre_sapin,riviere_village,pont,pont_planche,pont_ratelier,poteau_notice,pont_repare,pont_casse,voie_ferree,petit_train,moulin,moulin_roue,village_arbre,pont_poutres,pont_poutre,pont_pietons,moulin_lucarne_battant}.png'], { query: '?inline', import: 'default', eager: true }) as Record<string, string>
const FICHES = import.meta.glob(['../modele/plume/plume.json', '../modele/objets/{arbre_sapin,riviere_village,pont,pont_planche,pont_ratelier,poteau_notice,pont_repare,pont_casse,voie_ferree,petit_train,moulin,moulin_roue,village_arbre,pont_poutres,pont_poutre,pont_pietons,moulin_lucarne_battant}.json'], { import: 'default', eager: true }) as Record<string, unknown>
const FICHIER = (await import('../scene/riviere-ouest.decor.json')).default
const DECOR = lire(FICHIER)
const res: Ressources = { glb: async (c) => octets(GLB['../modele/' + c]), fiche: async (c) => FICHES['../modele/' + c] }
const $ = <T extends HTMLElement>(s: string) => document.querySelector<T>(s)!
const params = new URLSearchParams(location.hash.slice(1))

// ─── Dehors ──────────────────────────────────────────────────────────────────────────────────────
const R = rendu($<HTMLCanvasElement>('#vue'), true)
R.monde.background = new Color('#CFE7F3')
R.monde.fog = new Fog('#CFE7F3', 30, 330)
R.camera.far = 700
R.camera.updateProjectionMatrix()
R.orbit.maxDistance = 160
R.monde.traverse((o) => {
  const l = o as unknown as { isDirectionalLight?: boolean; castShadow?: boolean; position: { set(...a: number[]): void }; shadow: { camera: Record<string, number> & { updateProjectionMatrix(): void } } }
  if (l.isDirectionalLight && l.castShadow) {
    l.position.set(-5, 10, 7)
    Object.assign(l.shadow.camera, { left: -12, right: 12, top: 9, bottom: -9, near: 1, far: 35 })
    l.shadow.camera.updateProjectionMatrix()
  }
})
const cam = new Camera(R)

const def = ajouter({ nom: 'riviere-ouest', meubles: [], objets: [], personnages: [{ id: 'plume', modele: 'plume', en: [-6.3, 1.1], lacet: 1.45 }], jeu: 0.002 } as unknown as DefTableau, DECOR)
const T = await Tableau.monter(def, res)
await R.habiller(T, (c) => PNG['../modele/' + c])
const poses: Pose[] = placer(T, DECOR)
const plume = T.persos.get('plume')!
const M = (id: string) => T.meubles.get(id)!

const monde = monterRiviere(R, M)
const train = monde.train

// ─── Les états du pont (ceux de pont.ts) ─────────────────────────────────────────────────────────
const ETATS = ['emporte', 'planches-1', 'planches-2', 'planches-3', 'planches-4', 'planches-5', 'repare', 'pietons'] as const
type Etat = (typeof ETATS)[number]
const NOMS_ETATS: Record<Etat, string> = { emporte: 'Emporté', 'planches-1': '1', 'planches-2': '2', 'planches-3': '3', 'planches-4': '4', 'planches-5': '5', repare: 'Réparé', pietons: 'Piétons' }
let etat: Etat = 'emporte'
function mettre(e: Etat): void {
  etat = e
  const n = e === 'emporte' || e === 'pietons' ? 0 : e === 'repare' ? 5 : Number(e.slice(9))
  monde.pietons = e === 'pietons'
  for (let i = 1; i <= 5; i++) M(`planche.${i}`).racine.visible = i <= n
  M('casse').racine.visible = e !== 'repare'
  M('repare').racine.visible = e === 'repare'
  document.querySelectorAll<HTMLButtonElement>('[data-etat]').forEach((b) => b.classList.toggle('actif', b.dataset.etat === e))
  $('#quoi').textContent = e === 'emporte' ? 'Le pont emporté par la crue : les rails tordus pendent jusqu\'à l\'eau. Le train ne peut pas passer.'
    : e === 'pietons' ? 'Voie partagée : une grosse poutre du tas borde le passage d\'une pile à l\'autre, des rondins taillés comblent le trou, une main courante de corde ; les rails pendent toujours, le train ne passe pas.'
    : e === 'repare' ? 'Le pont réparé : cinq planches neuves, la voie remise, des garde-corps neufs. Le train passe.'
    : `${n} planche${n > 1 ? 's' : ''} posée${n > 1 ? 's' : ''} sur 5 (d'ouest en est).`
  monde.repare = e === 'repare'
  train.depart = horloge
}
$('#etats').innerHTML = ETATS.map((e) => `<button data-etat="${e}">${NOMS_ETATS[e]}</button>`).join('')
document.querySelectorAll<HTMLButtonElement>('[data-etat]').forEach((b) => (b.onclick = () => mettre(b.dataset.etat as Etat)))

// ─── Les vues ────────────────────────────────────────────────────────────────────────────────────
const VUES: Record<string, [number[], string, number?]> = {
  large: [[-13.5, 6.2, 13.5, 1.5, -0.8, -3.5], 'La rive ouest : le pont du moulin, le moulin et sa roue, la rivière qui descend vers la mer, la rive est boisée, la montagne au loin', 55],
  pont: [[-4.6, 1.5, 6.2, 0.2, -0.3, 0.2], 'Le pont de près : la voie côté amont, le passage des piétons surélevé côté aval, les cinq emplacements des planches', 45],
  aval: [[0.4, 0.4, 13.5, 0.0, -0.4, -1.0], 'Le pont vu de l\'aval, depuis l\'eau : les piles, l\'écume, les rails qui pendent', 45],
  est: [[9.0, 2.6, 6.0, -3.0, -0.4, -1.6], 'Depuis la rive est : le chemin qui arrive au passage, le pont, le moulin, la voie qui vient de la gare', 50],
  village: [[4.0, 2.4, 3.2, -28, 1.2, 3.5], 'Au bout du chemin, d\'où l\'on vient : Mirabou, ses toits et la tour de la gare', 50],
  amont: [[8, 4, -5, -1, -1, -24], 'La rivière en amont : elle serpente et descend par des rapides depuis la montagne', 50],
  loin: [[-26, 42, 62, 12, 0, -70], 'L\'île vue de haut : la rivière du moulin entre ses collines, la montagne du Grand Sapin et sa lanterne, la mer', 50],
  train: [[-11.5, 1.7, 4.0, -7.0, 0.6, -0.4], 'Le petit train sur la rive ouest, à l\'échelle de Plume', 45],
  poutres: [[-8.6, 1.9, 7.4, -4.9, -0.6, 3.1], 'Les grosses poutres du vieux pont échouées sur la berge : Augustin tire le bout haut, Firmin le bout bas, dans l\'eau', 45],
  lucarne: [[-6.0, 2.4, 1.6, -7.0, 2.95, -3.0], 'La lucarne du grenier du moulin : ses battants s\'ouvrent, une petite lueur violette au fond, Lola peut s\'y pencher', 40],
}
const NOMS_VUES: Record<string, string> = { large: 'Plan large', pont: 'Pont', aval: 'D\'aval', est: 'Rive est', village: 'Vers Mirabou', amont: 'Rapides', loin: 'Vue de haut', train: 'Train', poutres: 'Poutres', lucarne: 'Lucarne' }
$('#vues').innerHTML = Object.keys(VUES).map((k) => `<button data-vue="${k}" title="${VUES[k][1]}">${NOMS_VUES[k]}</button>`).join('')
function cadrer(nom: string): void {
  const [v, , fov] = VUES[nom] ?? VUES.large
  cam.ouvrir(null)
  R.camera.fov = fov ?? 50
  R.camera.updateProjectionMatrix()
  cam.poser(v)
  document.querySelectorAll<HTMLButtonElement>('[data-vue]').forEach((x) => x.classList.toggle('actif', x.dataset.vue === nom))
}
document.querySelectorAll<HTMLButtonElement>('[data-vue]').forEach((b) => (b.onclick = () => cadrer(b.dataset.vue!)))

$('#train').onclick = (e) => { train.roule = !train.roule; train.depart = horloge; (e.target as HTMLElement).classList.toggle('actif', train.roule) }
$('#lucarne').onclick = (e) => { const on = monde.lucarne < 0.5; monde.lucarne = on ? 1 : 0; monde.lueur = on; (e.target as HTMLElement).classList.toggle('actif', on) }
$('#tirer').onclick = (e) => { const on = monde.poutres.augustin === 0; monde.poutres = on ? { augustin: -0.3, firmin: 0.3 } : { augustin: 0, firmin: 0 }; (e.target as HTMLElement).classList.toggle('actif', on) }
$('#plume').classList.add('actif')
$('#plume').onclick = (e) => { plume.racine.visible = !plume.racine.visible; (e.target as HTMLElement).classList.toggle('actif', plume.racine.visible) }
$('#chiffres').onclick = () => { $('#mesures').hidden = !$('#mesures').hidden }
type FicheO = { nom: string; mesures: { triangles: number; glb: number; png: number }; controle: { erreurs: unknown[] } }
const noms = [...new Set(DECOR.map((d) => d.objet))]
$('#mesures').innerHTML = `<p><b>Maquette du pont du moulin</b></p><table><tr><th>Objet</th><th>Triangles</th><th>Poids</th><th>Fabrication</th></tr>
  ${noms.map((id) => { const fi = FICHES[`../modele/objets/${id}.json`] as FicheO; return `<tr><td>${fi.nom}</td><td>${fi.mesures.triangles}</td><td>${Math.round((fi.mesures.glb + fi.mesures.png) / 1024)} ko</td><td>${fi.controle.erreurs.length ? 'à reprendre' : 'propre'}</td></tr>` }).join('')}</table>
  <p>Les numéros des planches (à la craie, écriture attachée) viendront des fiches : leurs étiquettes sont vierges.</p>`

// ─── La boucle ───────────────────────────────────────────────────────────────────────────────────
let horloge = 0
function poser(t: number): void {
  horloge = t
  plume.mouvoir(t)
  plume.poserPieds()
  plume.racine.updateMatrixWorld(true)
  animer(poses, t)
  monde.image(t)
}
mettre((params.get('etat') as Etat) ?? 'emporte')
cadrer(params.get('vue') ?? 'large')
const debut = performance.now()
let avant = 0
R.renderer.setAnimationLoop(() => {
  const t = Math.max(0, (performance.now() - debut) / 1000)
  cam.image(Math.min(0.1, t - avant))
  avant = t
  garderAuDessus(R.camera.position, (x, z) => Math.max(hauteur(x, z), niveau(z)))
  poser(t)
  R.renderer.render(R.monde, R.camera)
})

declare global { interface Window { essai: unknown } }
window.essai = {
  voir(x: number, v: string) { R.renderer.setAnimationLoop(null); const [e, w] = (v || 'emporte:large').split(':'); mettre(e as Etat); cadrer(w ?? 'large'); cam.image(10); poser(x); R.renderer.render(R.monde, R.camera) },
  camera(px: number, py: number, pz: number, tx: number, ty: number, tz: number) { R.cadrer([px, py, pz, tx, ty, tz]); R.renderer.render(R.monde, R.camera) },
  option(o: string, on: boolean) {
    if (o === 'train') { train.roule = on; train.depart = 0 }
    if (o === 'lucarne') { monde.lucarne = on ? 1 : 0; monde.lueur = on }
    if (o === 'tirer') monde.poutres = on ? { augustin: -0.3, firmin: 0.3 } : { augustin: 0, firmin: 0 }
  },
  regler() {},
}
