// L'observatoire du professeur Anatole (lot MO du chapitre « Là-haut », 22/12), page d'essai du décor, sans moteur :
// le lieu montagne.observatoire, le jour et le soir, les trois états des miroirs, Anatole au lit ou non, et les trois
// gestes communs qui s'y jouent : attendre le soir au banc (src/attendre.ts, lot MG), regarder au loin à la grande
// lunette (src/regarder.ts), tourner les aiguilles du réveil (src/aiguilles.ts). Le monde : src/observatoire-monde.ts
// (que la page jouable de la montée, lot JLM, reprend). Aucun texte n'est peint : « Écrits d'essai » pose sur la porte
// le mot PROPOSÉ par la préparation (plume-montagne-prepa), pas encore relu ni dans les fiches (lot MM).
import andika from '../../../node_modules/@fontsource/andika/files/andika-latin-400-normal.woff2?inline'
import attachee from '../../../node_modules/@fontsource/playwrite-fr-trad/files/playwrite-fr-trad-latin-400-normal.woff2?inline'
import { BoxGeometry, BufferGeometry, Group, Line, LineBasicMaterial, Mesh, MeshBasicMaterial, Vector3, type PerspectiveCamera } from 'three'
import { Aiguilles } from './aiguilles'
import { attendreAuBanc } from './attendre'
import { Camera } from './camera'
import { ecrire } from './lire'
import { DECOR, monterObservatoire, type Cible, type EtatMiroirs } from './observatoire-monde'
import { hauteur } from './observatoire-relief'
import { LongueVue, viser } from './regarder'
import { octets, rendu } from './rendu'
import type { Ressources } from './tableau'
import LIEU from '../scene/observatoire.lieu.json'
import './page.css'
import './halte.css'

const GLB = import.meta.glob(['../modele/{plume,anatole}/{plume,anatole}.glb', '../modele/objets/{observatoire_*,ponton_aiguille_*,place_banc,place_papillon,quai_reverbere,halte_lanterne,arbre_sapin,village_arbre,hutte_buisson,hutte_fougere,hutte_fleurs,hutte_bouleau,hutte_souche}.glb'], { query: '?inline', import: 'default', eager: true }) as Record<string, string>
const PNG = import.meta.glob(['../modele/{plume,anatole}/{plume,anatole}.png', '../modele/objets/{observatoire_*,ponton_aiguille_*,place_banc,place_papillon,quai_reverbere,halte_lanterne,arbre_sapin,village_arbre,hutte_buisson,hutte_fougere,hutte_fleurs,hutte_bouleau,hutte_souche}.png'], { query: '?inline', import: 'default', eager: true }) as Record<string, string>
const FICHES = import.meta.glob(['../modele/{plume,anatole}/{plume,anatole}.json', '../modele/objets/{observatoire_*,ponton_aiguille_*,place_banc,place_papillon,quai_reverbere,halte_lanterne,arbre_sapin,village_arbre,hutte_buisson,hutte_fougere,hutte_fleurs,hutte_bouleau,hutte_souche}.json'], { import: 'default', eager: true }) as Record<string, unknown>
const res: Ressources = { glb: async (c) => octets(GLB['../modele/' + c]), fiche: async (c) => FICHES['../modele/' + c] }
const $ = <T extends HTMLElement>(s: string) => document.querySelector<T>(s)!
const params = new URLSearchParams(location.hash.slice(1))

for (const [nom, url] of [['Andika', andika], ['Playwrite FR Trad', attachee]] as const) {
  const f = new FontFace(nom, octets(url))
  await f.load()
  ;(document.fonts as unknown as { add(f: FontFace): void }).add(f)
}

// ─── Le monde (commun avec la montée jouable : observatoire-monde.ts) ──────────────────────────────
const R = rendu($<HTMLCanvasElement>('#vue'), true)
const cam = new Camera(R)
const W = await monterObservatoire(R, res, (c) => PNG['../modele/' + c])
const { M, ciel } = W
const plume = W.T.persos.get('plume')!
let horloge = 0
const attentes: [number, () => void][] = []
const attendre = (s: number) => new Promise<void>((r) => attentes.push([horloge + s, r]))

// ─── Les écrits : étiquettes vierges ; « Écrits d'essai » pose le mot PROPOSÉ (non relu) ; les chiffres du réveil ──
const MOT_PORTE = 'Je dors le jour. Réveille-moi à 7 heures du soir.'
let ecrits: Mesh[] = []
function voirEcrits(oui: boolean): void {
  for (const m of ecrits.splice(0)) m.parent?.remove(m)
  if (oui) ecrits = [ecrire(R.renderer, M('tour'), 'porte.mot', MOT_PORTE, { matiere: 'papier', ecriture: 'attachee' }, 3)]
  $('#ecrits').classList.toggle('actif', oui)
}
const A = new Aiguilles(M('reveil'), M('reveil.heures'), M('reveil.minutes'), { pas: 30 })
A.chiffres()
A.regler(3 * 60 + 40)                       // arrêté pendant la tempête
const hhmm = (m: number) => `${Math.floor(m / 60) || 12} h ${String(Math.round(m % 60)).padStart(2, '0')}`
A.quandTourne = (m, fini) => { $('#quoi').textContent = `Le réveil : ${hhmm(m)}${fini ? ' (lâché)' : ''}` }

// ─── Les états : ciel, miroirs, Anatole ──────────────────────────────────────────────────────────
function mettreCiel(u: number): void {
  ciel.mettre(u)
  document.querySelectorAll<HTMLButtonElement>('[data-ciel]').forEach((b) => b.classList.toggle('actif', Number(b.dataset.ciel) === u))
}
function miroirs(e: EtatMiroirs): void {
  W.miroirs(e)
  document.querySelectorAll<HTMLButtonElement>('[data-miroirs]').forEach((b) => b.classList.toggle('actif', b.dataset.miroirs === e))
}
let auLit = params.get('anatole') !== '0'
function couche(oui: boolean): void { auLit = oui; W.couche(oui); $('#anatole').classList.toggle('actif', oui) }

// ─── Les vues ────────────────────────────────────────────────────────────────────────────────────
const t0 = M('tour').position, m0 = M('maison').position, l0 = M('lunette').position, b0 = M('banc').position
const VUES: Record<string, [number[], string, number?]> = {
  large: [LIEU.vue, 'L\'observatoire du professeur Anatole, sur sa colline en face de la montagne : la tour et son dôme, la maison de la chambre, la lunette, les grands miroirs ; l\'escalier monte de la halte', LIEU.fov],
  terrasse: [[2.4, 1.6, 6.2, -0.8, 1.2, -2.6], 'La terrasse : la porte et son mot, la fenêtre de la chambre, le banc à gauche, la lunette et les miroirs à droite', 50],
  porte: [[0.15, 0.95, -0.25, -0.05, 0.86, -1.6], 'Le mot punaisé sur la porte (le texte viendra des fiches)', 45],
  fenetre: [[m0.x + 0.45, 0.95, m0.z + 2.25, m0.x - 0.05, 0.62, m0.z - 0.7], 'Par la fenêtre : la chambre, Anatole qui dort sous son édredon ; le réveil sur le rebord', 45],
  reveil: [[m0.x + 0.42, 0.72, m0.z + 1.62, m0.x + 0.42, 0.62, m0.z + 1.25], 'Le réveil à aiguilles, sur le rebord de la fenêtre : il s\'est arrêté pendant la tempête', 40],
  lunette: [[l0.x + 1.4, 1.3, l0.z + 2.2, l0.x - 0.6, 1.1, l0.z - 2.4], 'La grande lunette, tournée vers la Grande Lanterne ; la marche pour y mettre l\'œil', 45],
  miroirs: [[1.0, 1.4, 6.0, 4.6, 0.7, 0.6], 'Les trois grands miroirs du professeur (couverts, intacts, ou fêlés : éclats dans l\'herbe)', 45],
  banc: [[b0.x + 1.4, 1.3, b0.z + 2.6, b0.x - 0.5, 0.6, b0.z - 0.4], 'Le banc, face au couchant : on y attend le soir', 50],
  vallee: [[-7.6, 1.0, 6.5, -20, -11, -3], 'À l\'ouest : la falaise, la source qui tombe en cascades, la rivière tout en bas', 50],
  escalier: [[6.8, 0.4, 10.6, 1.2, -0.6, 4.2], 'L\'escalier de pierre qui monte de la halte, sur la croupe', 50],
  montagne: [[-1.5, 1.4, 6.5, 24, 40, -73], 'La montagne du Grand Sapin et, au sommet, la Grande Lanterne', 50],
  loin: [[34, 26, 52, -2, -4, -2], 'L\'observatoire vu de haut : la colline, la vallée à l\'ouest, la halte en bas, la mer au sud', 50],
}
const NOMS_VUES: Record<string, string> = { large: 'L\'observatoire', terrasse: 'Terrasse', porte: 'Porte', fenetre: 'Fenêtre', reveil: 'Réveil', lunette: 'Lunette', miroirs: 'Miroirs', banc: 'Banc', vallee: 'Vallée', escalier: 'Escalier', montagne: 'Montagne', loin: 'De haut' }
$('#vues').innerHTML = Object.keys(VUES).map((k) => `<button data-vue="${k}" title="${VUES[k][1]}">${NOMS_VUES[k]}</button>`).join('')
function cadrer(nom: string): void {
  const [v, quoi, fov] = VUES[nom] ?? VUES.large
  R.camera.fov = fov ?? 50
  R.camera.updateProjectionMatrix()
  cam.poser(v)
  $('#quoi').textContent = quoi
  document.querySelectorAll<HTMLButtonElement>('[data-vue]').forEach((x) => x.classList.toggle('actif', x.dataset.vue === nom))
}
let occupe = false
document.querySelectorAll<HTMLButtonElement>('[data-vue]').forEach((b) => (b.onclick = () => { if (!occupe) { arreterTourner(); cadrer(b.dataset.vue!) } }))

// ─── Plume se déplace (petits sauts sur la terrasse plate) ──────────────────────────────────────
let trajet: { de: Vector3; a: Vector3; t: number; d: number; fin: () => void } | null = null
function allerA(x: number, z: number, lacet: number): Promise<void> {
  const a = new Vector3(x, hauteur(x, z), z), de = plume.racine.position.clone()
  plume.racine.rotation.y = Math.atan2(a.x - de.x, a.z - de.z)
  return new Promise((fin) => (trajet = { de, a, t: 0, d: Math.max(0.3, de.distanceTo(a) / 1.4), fin: () => { plume.racine.rotation.y = lacet; fin() } }))
}
const PLUME = LIEU.plume as [number, number, number]
function poserPlume([x, z, l]: number[]): void { plume.asseoir(null); plume.racine.position.set(x, hauteur(x, z), z); plume.racine.rotation.y = l }

// ─── Les gestes ──────────────────────────────────────────────────────────────────────────────────
// Attendre le soir (geste commun) : au banc, Plume s'assoit, le ciel tourne, le volet du dôme s'ouvre, la chambre s'allume.
async function attendreLeSoir(): Promise<void> {
  if (occupe) return
  occupe = true
  arreterTourner()
  $('#attendre').classList.add('actif')
  const banc = M('banc').racine, l = banc.rotation.y
  const devant = new Vector3(Math.sin(l), 0, Math.cos(l))
  cadrer('banc')
  await attendreAuBanc({
    plume, ciel, assise: 0.316, pause: attendre, duree: 3.5,
    aller: async () => { await allerA(banc.position.x + devant.x * 0.55, banc.position.z + devant.z * 0.55, l); await allerA(banc.position.x + devant.x * 0.03, banc.position.z + devant.z * 0.03, l) },
  })
  document.querySelectorAll<HTMLButtonElement>('[data-ciel]').forEach((b) => b.classList.toggle('actif', Number(b.dataset.ciel) === 1))
  $('#attendre').classList.remove('actif')
  occupe = false
}
// Regarder à la lunette (geste commun « regarder au loin ») : la Grande Lanterne, de tout près.
const lv = new LongueVue(cam, $('#voile'))
const QUOI: Record<Cible, string> = {
  lanterne: 'À la grande lunette : la Grande Lanterne, de tout près ; son cristal est fendu',
}
async function regarderAuLoin(): Promise<void> {
  if (occupe) return
  occupe = true
  arreterTourner()
  $('#regarder').classList.add('actif')
  const p = M('lunette').position
  await allerA(p.x, p.z + 0.62, Math.PI)
  plume.racine.position.y = p.y + 0.16
  const c = W.cible('lanterne')
  viser(W.tube, c.p)
  $('#quoi').textContent = QUOI.lanterne
  await lv.regarder(W.oculaire(), c.p, c.champ)
  await attendre(3.2)
  await lv.revenir()
  viser(W.tube, W.cible('lanterne').p)
  $('#quoi').textContent = ''
  $('#regarder').classList.remove('actif')
  occupe = false
}
// Régler le réveil (geste commun « tourner les aiguilles ») : la grande aiguille au doigt ou à la souris.
let lacher: (() => void) | null = null
function arreterTourner(): void { lacher?.(); lacher = null; $('#tourner').classList.remove('actif') }
function tourner(): void {
  if (occupe) return
  if (lacher) { arreterTourner(); return }
  cadrer('reveil')
  lacher = A.saisir($('#vue'), R.camera as PerspectiveCamera, R.orbit)
  $('#tourner').classList.add('actif')
  $('#quoi').textContent = 'Tourne la grande aiguille au doigt ou à la souris : la petite suit'
}

// ─── Ce qui se touchera (scene/observatoire.lieu.json) : zones, chemin, où Plume attend ───────────────
const lieux = new Group()
lieux.visible = params.get('zones') === '1'
R.monde.add(lieux)
for (const t of LIEU.touchables as { zones?: { centre: number[]; taille: number[] }[]; chemin?: number[][]; objets?: string[] }[]) {
  for (const z of t.zones ?? []) {
    const m = new Mesh(new BoxGeometry(z.taille[0], 0.12, z.taille[2]), new MeshBasicMaterial({ color: '#2F6FD0', transparent: true, opacity: 0.45, depthWrite: false }))
    m.position.set(z.centre[0], hauteur(z.centre[0], z.centre[2]) + 0.04, z.centre[2])
    lieux.add(m)
  }
  for (const nom of t.objets ?? []) {
    const [id, zone] = nom.split('#'), o = M(id)
    const zz = zone ? o.fiche.zones?.[zone] : undefined
    const m = new Mesh(new BoxGeometry(...(zz ? zz.demi.map((v) => v * 2) as [number, number, number] : [0.9, 0.9, 0.6])), new MeshBasicMaterial({ color: '#D0462F', transparent: true, opacity: 0.35, depthWrite: false }))
    if (zz) m.position.set(...zz.centre)
    else m.position.y = 0.45
    o.racine.add(m)
    lieux.userData[nom] = m
  }
  if (t.chemin) lieux.add(new Line(new BufferGeometry().setFromPoints(t.chemin.map(([x, z]) => new Vector3(x, hauteur(x, z) + 0.12, z))), new LineBasicMaterial({ color: '#2F6FD0' })))
}
function voirZones(oui: boolean): void {
  lieux.visible = oui
  for (const m of Object.values(lieux.userData) as Mesh[]) m.visible = oui
  $('#zones').classList.toggle('actif', oui)
}

// ─── Les boutons ─────────────────────────────────────────────────────────────────────────────────
$('#plier').onclick = () => $('#barre').classList.toggle('plie')
document.querySelectorAll<HTMLButtonElement>('[data-ciel]').forEach((b) => (b.onclick = () => { if (!occupe) mettreCiel(Number(b.dataset.ciel)) }))
document.querySelectorAll<HTMLButtonElement>('[data-miroirs]').forEach((b) => (b.onclick = () => miroirs(b.dataset.miroirs as EtatMiroirs)))
$('#anatole').onclick = () => couche(!auLit)
$('#attendre').onclick = () => void attendreLeSoir()
$('#regarder').onclick = () => void regarderAuLoin()
$('#tourner').onclick = () => tourner()
$('#ecrits').onclick = () => voirEcrits(!ecrits.length)
$('#zones').onclick = () => voirZones(!lieux.visible)
$('#plume').classList.add('actif')
$('#plume').onclick = (e) => { plume.racine.visible = !plume.racine.visible; (e.target as HTMLElement).classList.toggle('actif', plume.racine.visible) }
$('#chiffres').onclick = () => { $('#mesures').hidden = !$('#mesures').hidden }
type FicheO = { nom: string; mesures: { triangles: number; glb: number; png: number }; controle: { erreurs: unknown[] } }
const noms = [...new Set(DECOR.map((d) => d.objet))].filter((n) => n.startsWith('observatoire_'))
$('#mesures').innerHTML = `<p><b>L'observatoire du professeur Anatole</b></p><table><tr><th>Objet</th><th>Triangles</th><th>Poids</th><th>Fabrication</th></tr>
  ${noms.map((id) => { const fi = FICHES[`../modele/objets/${id}.json`] as FicheO; return `<tr><td>${fi.nom}</td><td>${fi.mesures.triangles}</td><td>${Math.round((fi.mesures.glb + fi.mesures.png) / 1024)} ko</td><td>${fi.controle.erreurs.length ? 'à reprendre' : 'propre'}</td></tr>` }).join('')}</table>
  <p>Le reste vient de la halte, du ponton (les aiguilles du réveil), de la place (banc, papillons), du quai (réverbère) et de la hutte (arbres, buissons). Le mot de la porte est une étiquette vierge : « Écrits d'essai » y pose le mot proposé, pas encore relu. Les chiffres du réveil sont écrits par le jeu.</p>`

// ─── La boucle ───────────────────────────────────────────────────────────────────────────────────
function poser(t: number, dt = 0): void {
  W.image(t, dt)
  if (trajet) {
    trajet.t += dt
    const k = Math.min(1, trajet.t / trajet.d)
    plume.racine.position.lerpVectors(trajet.de, trajet.a, k)
    plume.racine.position.y += Math.abs(Math.sin(k * Math.PI * Math.max(1, Math.round(trajet.d * 3)))) * 0.06
    if (k >= 1) { const f = trajet.fin; trajet = null; f() }
  }
  plume.mouvoir(t)
  plume.poserPieds()
  plume.racine.updateMatrixWorld(true)
}
viser(W.tube, W.cible('lanterne').p)
poserPlume(PLUME)
mettreCiel(Number(params.get('ciel') ?? 0))
miroirs((params.get('miroirs') as EtatMiroirs) ?? 'intacts')
couche(auLit)
voirEcrits(params.get('ecrits') !== '0')
voirZones(lieux.visible)
cadrer(params.get('vue') ?? 'large')
const debut = performance.now()
let avant = 0
R.renderer.setAnimationLoop(() => {
  const t = Math.max(0, (performance.now() - debut) / 1000), dt = Math.min(0.1, t - avant)
  avant = horloge = t
  for (const a of attentes.splice(0)) if (a[0] <= t) a[1](); else attentes.push(a)
  cam.image(dt)
  lv.image(dt)
  A.image(t)
  poser(t, dt)
  R.renderer.render(R.monde, R.camera)
})

// Pour les captures et le robot (outils/jouer-observatoire.cjs) : « voir(t, vue) », vue = une vue de VUES, ou
// « soir:vue », ou « lv:<cible> » (dans la lunette, voile compris).
declare global { interface Window { essai: unknown } }
window.essai = {
  voir(x: number, v: string) {
    R.renderer.setAnimationLoop(null)
    let [a, b] = (v || 'large').split(':')
    if (a === 'soir' || a === 'jour') { ciel.mettre(a === 'soir' ? 1 : 0); a = b ?? 'large' }
    if (a === 'lv') {
      const c = W.cible((b ?? 'lanterne') as Cible)
      viser(W.tube, c.p)
      const o = W.oculaire(), d = c.p.clone().sub(o).normalize(), p = o.addScaledVector(d, -0.25)
      R.orbit.maxPolarAngle = Math.PI - 0.01; R.orbit.maxDistance = 1e5
      R.cadrer([p.x, p.y, p.z, c.p.x, c.p.y, c.p.z])
      R.camera.fov = lv.angleDe(p, c.p, c.champ)
      R.camera.updateProjectionMatrix()
      $('#voile').hidden = false; $('#voile').classList.add('ouvert'); $('#voile').style.transition = 'none'
      $('#quoi').textContent = QUOI[(b ?? 'lanterne') as Cible]
    } else cadrer(a)
    poser(x, 0)
    R.renderer.render(R.monde, R.camera)
  },
  camera(px: number, py: number, pz: number, tx: number, ty: number, tz: number) { R.orbit.maxDistance = 1e4; R.cadrer([px, py, pz, tx, ty, tz]); R.renderer.render(R.monde, R.camera) },
  option(o: string, on: boolean | string) {
    if (o === 'plume') plume.racine.visible = !!on
    if (o === 'ecrits') voirEcrits(!!on)
    if (o === 'zones') voirZones(!!on)
    if (o === 'anatole') couche(!!on)
    if (o === 'miroirs') miroirs(on as EtatMiroirs)
  },
  /** Les gestes joués en entier (pour le robot) ; vrai à la fin. */
  attendre: () => attendreLeSoir().then(() => true),
  regarder: () => regarderAuLoin().then(() => true),
  /** Le réveil : une heure mise d'un coup (comme si l'enfant avait tourné), et ce qu'il montre. */
  reveil(m: number) { A.regler(m); return A.valeur() },
  etat: () => ({ soir: ciel.u, volet: M('volet').racine.rotation.x, assise: !!plume.assise, voile: $('#voile').classList.contains('ouvert'), ecrits: ecrits.length, fov: R.camera.fov, plume: plume.racine.position.toArray(), anatole: auLit }),
  vue: () => cam.vue(),
}
