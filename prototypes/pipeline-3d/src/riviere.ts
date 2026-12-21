// La rive ouest et le pont du moulin (lot PC du pont, 21/12) : d'abord une MAQUETTE du pont et de la voie du
// petit train, à montrer à Jérémie avant le reste du décor (il veut un visuel cohérent pont + train).
// Un seul pont pour le train et les piétons : piles et culées de pierre, travées de bois ; la crue a emporté le
// milieu (rails tordus qui pendent jusqu'à l'eau). Réparé planche par planche (5 emplacements, ouest → est),
// puis la voie et les garde-corps neufs. Le train s'arrête avant le pont cassé ; il traverse le pont réparé.
// Relief (Jérémie, 21/12 13 h 19 : « trop plat ») : terrain, rivière qui serpente et coule, collines, montagne et
// mer au loin (src/relief.ts commun, src/riviere-relief.ts propre au lieu) ; l'eau : src/eau.ts (commun, lot PD).
// Passage des piétons surélevé à côté de la voie (Jérémie, 13 h 21), relié à un chemin sur chaque rive.
import { Color, CylinderGeometry, Fog, Group, Mesh, MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry, SphereGeometry, Vector3, type Object3D } from 'three'
import { Camera } from './camera'
import { ajouter, animer, lire, placer, type Pose } from './decor'
import { Eau, coulerTout } from './eau'
import { bosquet, rochers, semer, terrain } from './relief'
import { centre, EAU, hauteur, largeur, MER, niveau, RAPIDES, SOMMET, SOURCE_Z, surChemin, teinte, VOIE_Z } from './riviere-relief'
import { octets, rendu } from './rendu'
import { Tableau, type DefTableau, type Ressources } from './tableau'
import './page.css'

const GLB = import.meta.glob(['../modele/plume/plume.glb', '../modele/objets/{arbre_sapin,riviere_village,pont,pont_planche,pont_repare,pont_casse,voie_ferree,petit_train,moulin,moulin_roue,village_arbre}.glb'], { query: '?inline', import: 'default', eager: true }) as Record<string, string>
const PNG = import.meta.glob(['../modele/plume/plume.png', '../modele/objets/{arbre_sapin,riviere_village,pont,pont_planche,pont_repare,pont_casse,voie_ferree,petit_train,moulin,moulin_roue,village_arbre}.png'], { query: '?inline', import: 'default', eager: true }) as Record<string, string>
const FICHES = import.meta.glob(['../modele/plume/plume.json', '../modele/objets/{arbre_sapin,riviere_village,pont,pont_planche,pont_repare,pont_casse,voie_ferree,petit_train,moulin,moulin_roue,village_arbre}.json'], { import: 'default', eager: true }) as Record<string, unknown>
const FICHIER = (await import('../scene/riviere-ouest.decor.json')).default
const DECOR = lire(FICHIER)
const res: Ressources = { glb: async (c) => octets(GLB['../modele/' + c]), fiche: async (c) => FICHES['../modele/' + c] }
const $ = <T extends HTMLElement>(s: string) => document.querySelector<T>(s)!
const params = new URLSearchParams(location.hash.slice(1))

const RAIL = 0.16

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

// ─── Le terrain, de près et au loin, et la mer ──────────────────────────────────────────────────
R.monde.add(terrain(hauteur, teinte, { x0: -36, x1: 36, z0: -42, z1: 30, pas: 0.5 }))
R.monde.add(terrain(hauteur, teinte, { x0: -300, x1: 300, z0: -300, z1: 160, pas: 5, trou: [-35, 35, -41, 29] }))
const mer = new Mesh(new PlaneGeometry(1400, 1400), new MeshStandardMaterial({ color: '#4E9CC2', roughness: 0.35 }))
mer.rotation.x = -Math.PI / 2
mer.position.set(0, MER - 0.02, 0)
R.monde.add(mer)

// ─── La rivière : une nappe qui coule, un rapide en amont, l'écume derrière les piles et au rapide ─
// le niveau de l'eau, jamais au-dessus du terrain des berges (en montagne, la rivière est encaissée)
const nv = (z: number) => Math.min(niveau(z), hauteur(centre(z) + largeur(z) / 2 + 2.5, z) - 0.6, hauteur(centre(z) - largeur(z) / 2 - 2.5, z) - 0.6)
const ligne = (z0: number, z1: number, pas = 0.5) => { const p: Vector3[] = []; for (let z = z0; z <= z1; z += pas) p.push(new Vector3(centre(z), nv(z), z)); return p }
const pts = ligne(SOURCE_Z + 1, 75, 0.25)
const eaux = [new Eau(pts, { largeur: pts.map((p) => largeur(p.z) + 0.8), vitesse: 0.5, motif: 1.6 })]
// L'écume de chaque rapide : sur la marche et juste en aval ; plus large et plus vive en montagne (cascades).
for (const [zr, h] of RAPIDES) {
  const s = zr < 0 ? 1 : -1                                    // vers l'aval
  const ecume = ligne(Math.min(zr - 0.9 * s, zr + (1.6 + h) * s), Math.max(zr - 0.9 * s, zr + (1.6 + h) * s), 0.2).map((p) => p.setY(p.y + 0.02))
  eaux.push(new Eau(ecume, { genre: 'ecume', largeur: ecume.map((p) => largeur(p.z) * 0.92), vitesse: 0.9 + h * 0.4, motif: 0.6 }))
  // la marche elle-même : de l'eau vive, blanche et rapide, qui passe par-dessus
  const marche = ligne(Math.min(zr - 0.8 * s, zr + 0.8 * s), Math.max(zr - 0.8 * s, zr + 0.8 * s), 0.1).map((p) => p.setY(p.y + 0.015))
  if (s > 0) marche.reverse()
  eaux.push(new Eau(marche.reverse(), { genre: 'chute', largeur: marche.map((p) => largeur(p.z) * 0.96), vitesse: 1.2 + h * 0.3, motif: 0.5, couleur: '#9CCFE3', opacite: 0.9 }))
}
for (const x of [-1.75, 1.75]) {
  const sillage = [0, 1, 2, 3, 4, 5].map((k) => new Vector3(x + Math.sin(k * 0.8) * 0.15, EAU + 0.012, 1.55 + k * 0.55))
  eaux.push(new Eau(sillage, { genre: 'ecume', largeur: [0.75, 0.9, 1.0, 0.9, 0.7, 0.4], vitesse: 0.55, motif: 0.7 }))
  eaux.push(new Eau([new Vector3(x, EAU + 0.012, -1.95), new Vector3(x, EAU + 0.012, -1.55)], { genre: 'ecume', largeur: 1.1, vitesse: 0.3, motif: 0.5 }))
}
for (const e of eaux) R.monde.add(e.mesh)

// ─── Rochers, arbres, forêts lointaines, la lanterne du Grand Sapin ───────────────────────────────
const dansRiviere = (x: number, z: number, m = 0) => Math.abs(x - centre(z)) < largeur(z) / 2 + m
const auxRapides: [number, number, number][] = RAPIDES.flatMap(([zr, h], i) => [-0.38, -0.1, 0.2, 0.42].map((f, j) => [centre(zr) + f * largeur(zr) + ((i + j) % 3 - 1) * 0.2, zr + ((j % 2) - 0.5) * 0.8, (0.28 + 0.12 * h) * (j % 2 ? 1 : 0.8)] as [number, number, number]))
const source: [number, number, number][] = [[-2.5, 0, 1.6], [2.2, -1, 1.8], [0.4, -2.8, 2.2], [-1.2, -1.8, 1.2], [3.5, 1.5, 1.0]].map(([dx, dz, r]) => [centre(SOURCE_Z + 2) + dx, SOURCE_Z + 1 + dz, r])
R.monde.add(rochers([
  ...auxRapides, ...source,
  [4.1, 6.5, 0.45], [-4.0, 9.0, 0.5], [5.4, 13, 0.6], [-6.5, -9.5, 0.8], [-7.5, -11, 0.6], [8.5, -6, 0.7], [9.5, 3.8, 0.5],
  ...semer(30, -30, 30, -40, 28, (x, z) => !dansRiviere(x, z, 1.5) && Math.abs(z - VOIE_Z) > 2.5 && !surChemin(x, z, 0.8) && Math.hypot(x, z) > 9, 5).map(([x, z], i) => [x, z, 0.3 + (i % 5) * 0.15] as [number, number, number]),
], hauteur))
const loin = semer(700, -280, 280, -280, 120, (x, z) => { const y = hauteur(x, z); return y > 3 && y < 30 && Math.hypot(x, z) > 40 && Math.abs(z - VOIE_Z) > 4 && (x - z) % 7 > 2 }, 9)
R.monde.add(bosquet(loin.map(([x, z], i) => [x, z, 1.6 + (i % 7) * 0.25]), hauteur))

/** Les arbres proches : copies des deux modèles du décor, posées sur le terrain. */
const arbres = new Group()
R.monde.add(arbres)
function planter(modele: Object3D, liste: [number, number][], e0: number, e1: number): void {
  liste.forEach(([x, z], i) => {
    const c = modele.clone()
    c.position.set(x, hauteur(x, z) - 0.05, z)
    c.rotation.y = i * 2.4
    c.scale.setScalar(e0 + ((i * 37) % 10) / 10 * (e1 - e0))
    arbres.add(c)
  })
}
const libre = (x: number, z: number) => !dansRiviere(x, z, 1.2) && Math.abs(z - VOIE_Z) > 2.2 && !surChemin(x, z, 1.2) && !(x > -11 && x < -3 && z > -7.5 && z < 1.5) && !(Math.abs(x) < 9 && Math.abs(z) < 3) && !(x > -18 && x < 9 && z > 2 && z < 18) && !(x > -41 && x < -22 && z > -6 && z < 19)
planter(M('modele.sapin').racine, semer(70, 4, 34, -40, 26, (x, z) => libre(x, z) && hauteur(x, z) > 0.8, 3), 0.9, 1.6)
planter(M('modele.sapin').racine, semer(30, -34, -6, -40, -8, libre, 4), 0.9, 1.5)
planter(M('modele.arbre').racine, semer(26, -34, 34, -30, 28, (x, z) => libre(x, z) && hauteur(x, z) < 2.5, 6), 0.75, 1.1)
M('modele.sapin').racine.visible = M('modele.arbre').racine.visible = false

const tour = new Group()
tour.position.set(SOMMET.x, hauteur(SOMMET.x, SOMMET.z) - 1, SOMMET.z)
tour.add(new Mesh(new CylinderGeometry(1.4, 2.0, 7, 8), new MeshStandardMaterial({ color: '#E8E1D2', flatShading: true })))
tour.children[0].position.y = 3.5
const feu = new Mesh(new SphereGeometry(1.3, 12, 8), new MeshBasicMaterial({ color: '#FFD86B' }))
feu.position.y = 8
tour.add(feu)
R.monde.add(tour)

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
train.o.position.z = VOIE_Z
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
  large: [[-13.5, 6.2, 13.5, 1.5, -0.8, -3.5], 'La rive ouest : le pont du moulin, le moulin et sa roue, la rivière qui descend vers la mer, la rive est boisée, la montagne au loin', 55],
  pont: [[-4.6, 1.5, 6.2, 0.2, -0.3, 0.2], 'Le pont de près : la voie côté amont, le passage des piétons surélevé côté aval, les cinq emplacements des planches', 45],
  aval: [[0.4, 0.4, 13.5, 0.0, -0.4, -1.0], 'Le pont vu de l\'aval, depuis l\'eau : les piles, l\'écume, les rails qui pendent', 45],
  est: [[9.0, 2.6, 6.0, -3.0, -0.4, -1.6], 'Depuis la rive est : le chemin qui arrive au passage, le pont, le moulin, la voie qui vient de la gare', 50],
  village: [[4.0, 2.4, 3.2, -28, 1.2, 3.5], 'Au bout du chemin, d\'où l\'on vient : Mirabou, ses toits et la tour de la gare', 50],
  amont: [[8, 4, -5, -1, -1, -24], 'La rivière en amont : elle serpente et descend par des rapides depuis la montagne', 50],
  loin: [[-26, 42, 62, 12, 0, -70], 'L\'île vue de haut : la rivière du moulin entre ses collines, la montagne du Grand Sapin et sa lanterne, la mer', 50],
  train: [[-11.5, 1.7, 4.0, -7.0, 0.6, -0.4], 'Le petit train sur la rive ouest, à l\'échelle de Plume', 45],
}
const NOMS_VUES: Record<string, string> = { large: 'Plan large', pont: 'Pont', aval: 'D\'aval', est: 'Rive est', village: 'Vers Mirabou', amont: 'Rapides', loin: 'Vue de haut', train: 'Train' }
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
  coulerTout(eaux, t)
  feu.scale.setScalar(1 + 0.12 * Math.sin(t * 2.3) * Math.sin(t * 0.7))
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
