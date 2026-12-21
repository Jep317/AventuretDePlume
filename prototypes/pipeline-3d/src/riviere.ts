// La rive ouest et le pont du moulin (lot PC du pont, 21/12) : d'abord une MAQUETTE du pont et de la voie du
// petit train, à montrer à Jérémie avant le reste du décor (il veut un visuel cohérent pont + train).
// Un seul pont pour le train et les piétons : piles et culées de pierre, travées de bois ; la crue a emporté le
// milieu (rails tordus qui pendent jusqu'à l'eau). Réparé planche par planche (5 emplacements, ouest → est),
// puis la voie et les garde-corps neufs. Le train s'arrête avant le pont cassé ; il traverse le pont réparé.
// L'eau est provisoire (un plan dont les rides défilent) : elle passera sur le module commun d'eau qui coule
// quand il sera prêt (fil de la hutte et du barrage).
import { CanvasTexture, Color, Fog, Mesh, MeshStandardMaterial, PlaneGeometry, RepeatWrapping, SRGBColorSpace } from 'three'
import { Camera } from './camera'
import { ajouter, animer, lire, placer, type Pose } from './decor'
import { octets, rendu } from './rendu'
import { Tableau, type DefTableau, type Ressources } from './tableau'
import './page.css'

const GLB = import.meta.glob(['../modele/plume/plume.glb', '../modele/objets/{riviere_berges,pont,pont_planche,pont_repare,pont_casse,voie_ferree,petit_train,moulin,moulin_roue,village_arbre}.glb'], { query: '?inline', import: 'default', eager: true }) as Record<string, string>
const PNG = import.meta.glob(['../modele/plume/plume.png', '../modele/objets/{riviere_berges,pont,pont_planche,pont_repare,pont_casse,voie_ferree,petit_train,moulin,moulin_roue,village_arbre}.png'], { query: '?inline', import: 'default', eager: true }) as Record<string, string>
const FICHES = import.meta.glob(['../modele/plume/plume.json', '../modele/objets/{riviere_berges,pont,pont_planche,pont_repare,pont_casse,voie_ferree,petit_train,moulin,moulin_roue,village_arbre}.json'], { import: 'default', eager: true }) as Record<string, unknown>
const FICHIER = (await import('../scene/riviere-ouest.decor.json')).default
const DECOR = lire(FICHIER)
const res: Ressources = { glb: async (c) => octets(GLB['../modele/' + c]), fiche: async (c) => FICHES['../modele/' + c] }
const $ = <T extends HTMLElement>(s: string) => document.querySelector<T>(s)!
const params = new URLSearchParams(location.hash.slice(1))

const EAU = -1.6, RAIL = 0.16

// ─── Dehors ──────────────────────────────────────────────────────────────────────────────────────
const R = rendu($<HTMLCanvasElement>('#vue'), true)
R.monde.background = new Color('#CFE7F3')
R.monde.fog = new Fog('#CFE7F3', 22, 60)
R.camera.far = 90
R.camera.updateProjectionMatrix()
R.orbit.maxDistance = 30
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

// ─── L'eau (provisoire) : des rides claires qui descendent la rivière ─────────────────────────────
const toile = document.createElement('canvas')
toile.width = toile.height = 256
{
  const g = toile.getContext('2d')!
  g.fillStyle = '#4C8FA8'
  g.fillRect(0, 0, 256, 256)
  for (let k = 0; k < 70; k++) {
    const x = (k * 97) % 256, y = (k * 57) % 256, l = 18 + ((k * 13) % 30)
    g.strokeStyle = k % 3 ? 'rgba(190,225,238,0.55)' : 'rgba(40,100,125,0.5)'
    g.lineWidth = 2
    g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + l / 2, y + 5, x + l, y); g.stroke()
  }
}
const ondes = new CanvasTexture(toile)
ondes.colorSpace = SRGBColorSpace
ondes.wrapS = ondes.wrapT = RepeatWrapping
ondes.repeat.set(3, 14)
const eau = new Mesh(new PlaneGeometry(8.2, 46), new MeshStandardMaterial({ map: ondes, roughness: 0.25, metalness: 0.05, transparent: true, opacity: 0.93 }))
eau.rotation.x = -Math.PI / 2
eau.position.set(0, EAU, -7)
eau.receiveShadow = true
R.monde.add(eau)

// ─── Les états du pont (ceux de pont.ts) ─────────────────────────────────────────────────────────
const ETATS = ['emporte', 'planches-1', 'planches-2', 'planches-3', 'planches-4', 'planches-5', 'repare'] as const
type Etat = (typeof ETATS)[number]
const NOMS_ETATS: Record<Etat, string> = { emporte: 'Emporté', 'planches-1': '1', 'planches-2': '2', 'planches-3': '3', 'planches-4': '4', 'planches-5': '5', repare: 'Réparé' }
let etat: Etat = 'emporte'
function mettre(e: Etat): void {
  etat = e
  const n = e === 'emporte' ? 0 : e === 'repare' ? 5 : Number(e.slice(9))
  for (let i = 1; i <= 5; i++) { M(`planche.${i}`).racine.visible = i <= n; M(`pile.${i}`).racine.visible = i > 5 - n ? false : true }
  M('casse').racine.visible = e !== 'repare'
  M('repare').racine.visible = e === 'repare'
  document.querySelectorAll<HTMLButtonElement>('[data-etat]').forEach((b) => b.classList.toggle('actif', b.dataset.etat === e))
  $('#quoi').textContent = e === 'emporte' ? 'Le pont emporté par la crue : les rails tordus pendent jusqu\'à l\'eau. Le train ne peut pas passer.'
    : e === 'repare' ? 'Le pont réparé : cinq planches neuves, la voie remise, des garde-corps neufs. Le train passe.'
    : `${n} planche${n > 1 ? 's' : ''} posée${n > 1 ? 's' : ''} sur 5 (d'ouest en est).`
  train.depart = horloge
}
$('#etats').innerHTML = ETATS.map((e) => `<button data-etat="${e}">${NOMS_ETATS[e]}</button>`).join('')
document.querySelectorAll<HTMLButtonElement>('[data-etat]').forEach((b) => (b.onclick = () => mettre(b.dataset.etat as Etat)))

// ─── Le petit train : de la gare (ouest) vers la halte (est) ; il s'arrête avant le pont s'il est cassé ──
const train = { o: M('train'), depart: 0, roule: false }
const ARRET = -7.4                         // le nez de la loco à 2 m du pont cassé
function rouler(t: number): void {
  const o = train.o
  if (!train.roule) { o.position.x = ARRET - 1.1; o.position.y = RAIL; return }
  const k = t - train.depart
  let x: number
  if (etat === 'repare') x = -16 + ((k * 1.6) % 36)               // il traverse, puis repart de la gare
  else x = Math.min(ARRET - 1.1, -16 + k * 1.6 - 0.0 * k)         // il vient, freine, s'arrête
  if (etat !== 'repare' && x > ARRET - 2.6) x = ARRET - 1.1 - Math.max(0, 1.5 - (k * 1.6 - (ARRET - 1.1 + 16 - 1.5))) ** 2 / 3
  o.position.x = x
  o.position.y = RAIL + (etat === 'repare' && Math.abs(x) < 6 ? 0.004 * Math.sin(t * 20) : 0)
}

// ─── Les vues ────────────────────────────────────────────────────────────────────────────────────
const VUES: Record<string, [number[], string, number?]> = {
  large: [[-8.6, 3.4, 9.6, 1.0, -0.6, -1.2], 'La rive ouest : le pont du moulin, le moulin et sa roue, la rive est et la forêt', 50],
  pont: [[-4.2, 1.6, 5.6, 0.2, -0.2, 0.0], 'Le pont de près : les piles de pierre, le milieu emporté, les cinq emplacements', 45],
  aval: [[0.6, 0.6, 11.5, 0.0, -0.2, -0.5], 'Le pont vu de l\'aval, depuis l\'eau : les arches, les rails qui pendent', 45],
  est: [[8.0, 2.0, 5.2, -3.0, -0.2, -1.6], 'Depuis la rive est : le pont, le moulin, la voie qui vient de la gare', 50],
  train: [[-10.5, 1.6, 4.2, -7.0, 0.6, 0.0], 'Le petit train sur la rive ouest, à l\'échelle de Plume', 45],
}
const NOMS_VUES: Record<string, string> = { large: 'Plan large', pont: 'Pont', aval: 'D\'aval', est: 'Rive est', train: 'Train' }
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
  ondes.offset.y = -t * 0.12
  M('roue').racine.rotation.x = -t * 0.55          // la roue : l'eau la pousse vers l'aval
  rouler(t)
}
mettre((params.get('etat') as Etat) ?? 'emporte')
cadrer(params.get('vue') ?? 'large')
const debut = performance.now()
let avant = 0
R.renderer.setAnimationLoop(() => {
  const t = Math.max(0, (performance.now() - debut) / 1000)
  cam.image(Math.min(0.1, t - avant))
  avant = t
  poser(t)
  R.renderer.render(R.monde, R.camera)
})

declare global { interface Window { essai: unknown } }
window.essai = {
  voir(x: number, v: string) { R.renderer.setAnimationLoop(null); const [e, w] = (v || 'emporte:large').split(':'); mettre(e as Etat); cadrer(w ?? 'large'); cam.image(10); poser(x); R.renderer.render(R.monde, R.camera) },
  camera(px: number, py: number, pz: number, tx: number, ty: number, tz: number) { R.cadrer([px, py, pz, tx, ty, tz]); R.renderer.render(R.monde, R.camera) },
  option(o: string, on: boolean) { if (o === 'train') { train.roule = on; train.depart = 0 } },
  regler() {},
}
