// Le sentier du sommet (lot FD2, la montée de la fête), page d'essai du décor : le lieu montagne.sentier, sans geste ni
// moteur. Le monde (src/sentier-monde.ts) sera repris tel quel par la page jouable (lot JF2). Plume et Chevrette sont là
// pour l'échelle. Les planches sont vierges ; « Mots du panneau » y pose les mots acceptés par Jérémie le 24/12.
import andika from '../../../node_modules/@fontsource/andika/files/andika-latin-400-normal.woff2?inline'
import { BoxGeometry, BufferGeometry, Group, Line, LineBasicMaterial, Mesh, MeshBasicMaterial, Vector3 } from 'three'
import LIEU from '../scene/sentier.lieu.json'
import { Camera } from './camera'
import { octets, rendu } from './rendu'
import type { Carrefour } from './sentier-place'
import { monterSentier, PLANCHES, type Planche } from './sentier-monde'
import type { Ressources } from './tableau'
import './page.css'

const GLB = import.meta.glob(['../modele/{plume,chevrette}/{plume,chevrette}.glb', '../modele/objets/{sentier_*,grottes_cloche_bronze,halte_lanterne,arbre_sapin}.glb'], { query: '?inline', import: 'default', eager: true }) as Record<string, string>
const PNG = import.meta.glob(['../modele/{plume,chevrette}/{plume,chevrette}.png', '../modele/objets/{sentier_*,grottes_cloche_bronze,halte_lanterne,arbre_sapin}.png'], { query: '?inline', import: 'default', eager: true }) as Record<string, string>
const FICHES = import.meta.glob(['../modele/{plume,chevrette}/{plume,chevrette}.json', '../modele/objets/{sentier_*,grottes_cloche_bronze,halte_lanterne,arbre_sapin}.json'], { import: 'default', eager: true }) as Record<string, unknown>
const res: Ressources = { glb: async (c) => octets(GLB['../modele/' + c]), fiche: async (c) => FICHES['../modele/' + c] }
const $ = <T extends HTMLElement>(s: string) => document.querySelector<T>(s)!
const params = new URLSearchParams(location.hash.slice(1))

const police = new FontFace('Andika', octets(andika))
await police.load()
;(document.fonts as unknown as { add(f: FontFace): void }).add(police)

const R = rendu($<HTMLCanvasElement>('#vue'), true)
const cam = new Camera(R)
R.orbit.maxPolarAngle = 1.9
R.orbit.maxDistance = 200
const W = await monterSentier(R, res, (c) => PNG['../modele/' + c], [{ id: 'chevrette', modele: 'chevrette', en: [0, 0], lacet: 0 }])
const plume = W.T.persos.get('plume')!, chevrette = W.T.persos.get('chevrette')!
{ const p = W.perchoir('pont'); chevrette.racine.position.copy(p.en); chevrette.racine.rotation.y = p.lacet; chevrette.racine.visible = false }

const CARREFOURS = Object.keys(LIEU.carrefours) as Carrefour[]
/** Les mots des panneaux (chapitre 3, acceptés le 24/12) ; ici, le bon mot est à sa place et les autres au hasard. */
const MOTS: Record<Carrefour, Record<Planche, string>> = {
  rocher: { gauche: 'sapins', milieu: 'savons', droite: 'lapins' },
  pont: { gauche: 'port', milieu: 'pot', droite: 'pont' },
  cloche: { gauche: 'poche', milieu: 'cloche', droite: 'clé' },
}
let ecrit = false
function ecrire(oui: boolean): void {
  ecrit = oui
  for (const c of CARREFOURS) W.mots(c, oui ? MOTS[c] : null)
  $('#ecrit').classList.toggle('actif', oui)
}

const VUES: Record<string, { nom: string; vue: number[]; fov: number; quoi: string }> = {
  rocher: { nom: '1. Le gros rocher', ...LIEU.carrefours.rocher, quoi: 'Premier carrefour : le gros rocher et son chapeau de pierre ; trois chemins partent dans le brouillard' },
  sapins: { nom: 'Les sapins', vue: [-7.2, 1.7, 8.6, -5.6, 1.9, 0.6], fov: 55, quoi: 'Le chemin des sapins, une fois passé le tournant' },
  pont: { nom: '2. Deuxième carrefour', ...LIEU.carrefours.pont, quoi: 'Deuxième carrefour : le panneau où l\'on retrouve Chevrette' },
  passage: { nom: 'Le pont de pierre', vue: [1.4, 3.4, 11.2, 4.9, 0.2, 4.6], fov: 50, quoi: 'Le petit pont de pierre sur le torrent, assez large pour la charrette' },
  cloche: { nom: '3. Troisième carrefour', ...LIEU.carrefours.cloche, quoi: 'Troisième carrefour : le dernier avant le sommet' },
  portique: { nom: 'La cloche', vue: [0.6, 16.2, -14.0, -1.5, 16.1, -19.8], fov: 50, quoi: 'La cloche sous son portique ; le chemin des gardiens passe dessous, puis monte au sommet' },
  haut: { nom: 'De haut', vue: [34, 34, 26, 0, 4, -2], fov: 45, quoi: 'Tout le sentier vu de haut, brouillard levé : les trois carrefours, le torrent, les lacets jusqu\'au plateau' },
}
$('#vues').innerHTML = Object.entries(VUES).map(([k, v]) => `<button data-vue="${k}">${v.nom}</button>`).join('')
function cadrer(nom: string): void {
  const v = VUES[nom] ?? VUES.rocher
  cam.ouvrir(v.fov)
  R.cadrer(v.vue)
  $('#quoi').textContent = v.quoi
  const c = (LIEU.carrefours as unknown as Record<string, { plume: number[] }>)[nom]
  if (c) { const [x, z, l] = c.plume; plume.racine.position.set(x, W.sol(x, z), z); plume.racine.rotation.y = l }
  document.querySelectorAll<HTMLButtonElement>('[data-vue]').forEach((x) => x.classList.toggle('actif', x.dataset.vue === nom))
}
document.querySelectorAll<HTMLButtonElement>('[data-vue]').forEach((b) => (b.onclick = () => { cadrer(b.dataset.vue!); if (b.dataset.vue === 'haut') brouiller(0, 1.5) }))

const BROUILLARDS: [string, number][] = [['Brouillard', 1], ['À moitié levé', 0.5], ['Levé', 0]]
$('#brouillards').innerHTML = BROUILLARDS.map(([n, k]) => `<button data-brume="${k}">${n}</button>`).join('')
function brouiller(k: number, duree = 0): void {
  W.ciel.brouiller(k, duree)
  document.querySelectorAll<HTMLButtonElement>('[data-brume]').forEach((b) => b.classList.toggle('actif', Number(b.dataset.brume) === k))
}
document.querySelectorAll<HTMLButtonElement>('[data-brume]').forEach((b) => (b.onclick = () => brouiller(Number(b.dataset.brume), 1.5)))

const voirChevrette = (oui: boolean) => { chevrette.racine.visible = oui; $('#chevrette').classList.toggle('actif', oui) }
$('#ecrit').onclick = () => ecrire(!ecrit)
$('#chevrette').onclick = () => { voirChevrette(!chevrette.racine.visible); if (chevrette.racine.visible) cadrer('pont') }
$('#sonner').onclick = () => { cadrer('portique'); W.sonner() }
$('#plume').onclick = () => { plume.racine.visible = !plume.racine.visible; $('#plume').classList.toggle('actif', plume.racine.visible) }

// ─── Les places et les chemins de scene/sentier.lieu.json : la charrette en gris, les gens en bleu ───
const lieux = new Group()
lieux.visible = false
R.monde.add(lieux)
const cale = (x: number, z: number, l: number, t: [number, number, number], couleur: string) => {
  const m = new Mesh(new BoxGeometry(...t), new MeshBasicMaterial({ color: couleur, transparent: true, opacity: 0.5 }))
  m.position.set(x, W.sol(x, z) + t[1] / 2, z)
  m.rotation.y = l
  lieux.add(m)
}
for (const c of Object.values(LIEU.carrefours)) {
  const [x, z, l] = c.charrette
  cale(x, z, l, [1.9, 0.9, 1.24], '#6A6A6A')
  for (const [a, b, r] of [c.plume, c.devant, ...c.suite]) cale(a, b, r, [0.5, 0.9, 0.5], '#2F6FD0')
  for (const p of PLANCHES) lieux.add(new Line(new BufferGeometry().setFromPoints(c.chemins[p].map(([a, b]) => new Vector3(a, W.sol(a, b) + 0.2, b))), new LineBasicMaterial({ color: '#D0462F', fog: false })))
}
$('#zones').onclick = () => { lieux.visible = !lieux.visible; $('#zones').classList.toggle('actif', lieux.visible) }

let avant = 0
function poser(t: number, dt = Math.min(0.1, Math.max(0, t - avant))): void {
  avant = t
  for (const p of [plume, chevrette]) if (p.racine.visible) p.mouvoir(t)
  plume.poserPieds()
  W.image(t, dt)
  cam.image(dt)
}
brouiller(Number(params.get('brume') ?? 1))
ecrire(params.get('mots') !== '0')
cadrer(params.get('vue') ?? 'rocher')
const debut = performance.now()
R.renderer.setAnimationLoop(() => { poser(Math.max(0, (performance.now() - debut) / 1000)); R.renderer.render(R.monde, R.camera) })

// Pour les captures (outils/vues.cjs, « vue » ou « vue:brume ») et le robot (outils/jouer-sentier.cjs).
declare global { interface Window { essai: unknown } }
window.essai = {
  voir(x: number, v: string) {
    R.renderer.setAnimationLoop(null)
    const [a, k] = (v || 'rocher').split(':')
    if (k !== undefined) brouiller(Number(k))
    cadrer(a)
    poser(x)
    R.renderer.render(R.monde, R.camera)
  },
  camera(...v: number[]) { R.cadrer(v); R.renderer.render(R.monde, R.camera) },
  option(o: string, on: boolean) { if (o === 'chevrette') voirChevrette(on); if (o === 'mots') ecrire(on); if (o === 'zones') lieux.visible = on; if (o === 'plume') plume.racine.visible = on },
  brume: () => W.ciel.brume,
  dessin: () => ({ triangles: R.renderer.info.render.triangles, appels: R.renderer.info.render.calls }),
  /** La hauteur à l'écran (points) d'une planche, et si elle est entière dans l'image. */
  planche(c: Carrefour, p: Planche) {
    const o = W.M(`panneau.${c}`), e = o.fiche.etiquettes!.find((x) => x.nom === p)!, el = R.renderer.domElement
    o.racine.updateMatrixWorld(true); R.camera.updateMatrixWorld(true)
    const q = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => new Vector3(e.centre[0] + (a * e.largeur) / 2, e.centre[1] + (b * e.hauteur) / 2, e.centre[2]).applyMatrix4(o.racine.matrixWorld).project(R.camera)).map((v) => [((v.x + 1) / 2) * el.clientWidth, ((1 - v.y) / 2) * el.clientHeight])
    return { haut: q[1][1] - q[2][1], large: q[1][0] - q[0][0], dedans: q.every(([x, y]) => x > 0 && y > 0 && x < el.clientWidth && y < el.clientHeight) }
  },
  sonner: () => W.sonner(),
  cloche: () => W.M('cloche').racine.rotation.x,
  regler() {},
}
