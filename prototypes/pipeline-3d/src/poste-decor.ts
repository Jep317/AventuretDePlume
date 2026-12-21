// Le décor de la poste, enrichi d'après l'image 2D (lot B du prologue vivant) : la pièce (poste.py),
// et les objets posés autour du jeu (poste_*.py, placés par scene/poste.decor.json). Barnabé, Plume et
// le casier de tri sont à leur place du tableau du tri (scene/tri.json, rien n'y bouge) : on regarde
// le lieu, pas encore de geste. Le décor reste à 0,5 m au moins des personnages et de leurs gestes.
import { Vector3 } from 'three'
import { octets, rendu } from './rendu'
import { Tableau, type DefTableau, type Ressources } from './tableau'
import './page.css'

const GLB = import.meta.glob(['../modele/barnabe/barnabe.glb', '../modele/plume/plume.glb', '../modele/objets/{casier_tri,poste}.glb', '../modele/objets/poste_*.glb'], { query: '?inline', import: 'default', eager: true }) as Record<string, string>
const PNG = import.meta.glob(['../modele/barnabe/barnabe.png', '../modele/plume/plume.png', '../modele/objets/{casier_tri,poste}.png', '../modele/objets/poste_*.png'], { query: '?inline', import: 'default', eager: true }) as Record<string, string>
const FICHES = import.meta.glob(['../modele/barnabe/barnabe.json', '../modele/plume/plume.json', '../modele/objets/{casier_tri,poste}.json', '../modele/objets/poste_*.json'], { import: 'default', eager: true }) as Record<string, unknown>
const DEF = structuredClone((await import('../scene/tri.json')).default) as unknown as DefTableau
type Place = { objet: string; en: [number, number]; y?: number; lacet?: number }
const DECOR = (await import('../scene/poste.decor.json')).default as Place[]
const res: Ressources = { glb: async (c) => octets(GLB['../modele/' + c]), fiche: async (c) => FICHES['../modele/' + c] }
const $ = <T extends HTMLElement>(s: string) => document.querySelector<T>(s)!
const params = new URLSearchParams(location.hash.slice(1))

// Le décor rejoint les meubles avant le montage (à rendre commun au deuxième usage : lot D).
DEF.objets = []
delete (DEF as { geste?: unknown }).geste
DECOR.forEach((d, i) => DEF.meubles.push({ id: `decor${i}`, objet: d.objet, en: d.en, lacet: d.lacet }))

const R = rendu($<HTMLCanvasElement>('#vue'))
const T = await Tableau.monter(DEF, res)
DECOR.forEach((d, i) => { const m = T.meubles.get(`decor${i}`)!; m.position.y = d.y ?? 0; m.racine.updateMatrixWorld(true) })
await R.habiller(T, (c) => PNG['../modele/' + c])
const lampe = T.meubles.get(`decor${DECOR.findIndex((d) => d.objet === 'poste_suspension')}`)!

// ─── Les caméras ─────────────────────────────────────────────────────────────
// Le plan large regarde depuis la pièce, en grand angle, comme l'image 2D (sans voir les bords du décor).
const VUES: Record<string, [number[], string, number?]> = {
  large: [[0.1, 1.2, 2.75, 0.1, 0.85, -0.6], 'La poste du village, toute la pièce', 58],
  maison: [[0.1, 1.35, 5.6, 0.1, 0.8, -0.25], 'La poste comme une maison de poupée'],
  jeu: [[0.3, 1.1, 2.6, -0.05, 0.55, -0.15], 'La vue du tri, avec le décor autour'],
  bureau: [[-0.35, 1.35, -0.25, -1.05, 0.75, -1.1], 'Le bureau, les étagères, le fauteuil'],
  porte: [[0.55, 1.15, 0.75, 1.75, 0.7, -0.45], 'La porte ouverte sur le village, la patère, la plante'],
  fenetre: [[-0.55, 1.3, -0.75, -1.6, 0.95, -0.3], 'La fenêtre à rideaux'],
}
// L'ouverture est donnée pour un écran large (16/10) : sur un écran plus étroit (téléphone debout),
// on l'élargit pour garder la même largeur de pièce (au plus 90°).
let ouverture = 32
function ajuster(): void {
  const a = R.camera.aspect, l = 1.6
  R.camera.fov = a >= l ? ouverture : Math.min(90, 2 * Math.atan(Math.tan((ouverture * Math.PI) / 360) * l / a) * 180 / Math.PI)
  R.camera.updateProjectionMatrix()
}
addEventListener('resize', ajuster)
function cadrer(nom: string): void {
  const [v, quoi, fov] = VUES[nom] ?? VUES.large
  ouverture = fov ?? 32
  ajuster()
  R.cadrer(v)
  $('#quoi').textContent = quoi
  document.querySelectorAll<HTMLButtonElement>('[data-vue]').forEach((x) => x.classList.toggle('actif', x.dataset.vue === nom))
}

// ─── Le lieu vit un peu : ils respirent, la suspension se balance à peine ──────────────────────
const _h = new Vector3(0, 1.9, 0)
function poser(t: number): void {
  for (const p of T.persos.values()) { p.mouvoir(t); p.poserPieds(); p.racine.updateMatrixWorld(true) }
  const a = Math.sin(t * 0.8) * 0.02
  lampe.racine.rotation.z = a
  lampe.position.x = DECOR.find((d) => d.objet === 'poste_suspension')!.en[0] + _h.y * Math.sin(a)
  lampe.position.y = _h.y * (1 - Math.cos(a))
}

let tourne = false
document.querySelectorAll<HTMLButtonElement>('[data-vue]').forEach((b) => (b.onclick = () => cadrer(b.dataset.vue!)))
$<HTMLButtonElement>('[data-voir="persos"]').classList.add('actif')
$<HTMLButtonElement>('[data-voir="persos"]').onclick = (e) => {
  const on = !T.persos.get('plume')!.racine.visible
  for (const p of T.persos.values()) p.racine.visible = on
  ;(e.target as HTMLElement).classList.toggle('actif', on)
}
$('#tourne').onclick = (e) => { tourne = !tourne; (e.target as HTMLElement).classList.toggle('actif', tourne) }
$('#chiffres').onclick = () => { $('#mesures').hidden = !$('#mesures').hidden }
type FicheO = { nom: string; mesures: { triangles: number; glb: number; png: number }; controle: { erreurs: unknown[] } }
const noms = ['poste', ...new Set(DECOR.map((d) => d.objet))]
const lignes = noms.map((id) => { const fi = FICHES[`../modele/objets/${id}.json`] as FicheO; return [fi, fi.mesures.glb + fi.mesures.png] as const })
$('#mesures').innerHTML = `
  <p><b>Le décor de la poste</b> (d'après l'image 2D)</p>
  <table><tr><th>Objet</th><th>Triangles</th><th>Poids</th><th>Fabrication</th></tr>
  ${lignes.map(([fi, o]) => `<tr><td>${fi.nom}</td><td>${fi.mesures.triangles}</td><td>${Math.round(o / 1024)} ko</td><td>${fi.controle.erreurs.length ? 'à reprendre' : 'propre'}</td></tr>`).join('')}
  <tr><td><b>Total</b></td><td>${lignes.reduce((s, [fi]) => s + fi.mesures.triangles, 0)}</td><td>${Math.round(lignes.reduce((s, [, o]) => s + o, 0) / 1024)} ko</td><td></td></tr></table>
  <p>Aucun texte n'est écrit sur le décor. Barnabé, Plume et le casier sont à leur place du tri ; le décor reste à 0,5 m au moins de leurs gestes.</p>`

cadrer(params.get('vue') ?? 'large')
const debut = performance.now()
R.renderer.setAnimationLoop(() => {
  const t = Math.max(0, (performance.now() - debut) / 1000)     // jamais négatif (Android)
  poser(t)
  if (tourne) R.cadrer([0.1 + Math.sin(t * 0.25) * 1.6, 1.35, 5.4, 0.1, 0.8, -0.25])
  R.renderer.render(R.monde, R.camera)
})

// Pour les captures (outils/vues.cjs).
declare global { interface Window { essai: unknown } }
window.essai = {
  voir(x: number, vue: string) { R.renderer.setAnimationLoop(null); if (vue) cadrer(vue); poser(x); R.renderer.render(R.monde, R.camera) },
  camera(px: number, py: number, pz: number, tx: number, ty: number, tz: number) { R.cadrer([px, py, pz, tx, ty, tz]); R.renderer.render(R.monde, R.camera) },
  option() {},
  regler() {},
}
