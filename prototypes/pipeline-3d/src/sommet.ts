// Le sommet de la fête (lot FD1, 24/12), page d'essai du décor, sans moteur : le lieu montagne.sommet dans ses états (brouillard,
// jour, soir, nuit, nuit allumée), les couleurs de la lumière, la porte, les emplacements de décoration. Le monde :
// src/sommet-monde.ts, que la page de la fête (lots JF) reprendra. La règle gravée est le texte PROPOSÉ du chapitre 3.
import andika from '../../../node_modules/@fontsource/andika/files/andika-latin-400-normal.woff2?inline'
import { Mesh, MeshBasicMaterial, SphereGeometry } from 'three'
import { Camera } from './camera'
import { ecrire } from './lire'
import { octets, rendu } from './rendu'
import { DECOR, monterSommet } from './sommet-monde'
import type { Ressources } from './tableau'
import LIEU from '../scene/sommet.lieu.json'
import MINIATURES from '../modele/ile/miniatures.glb?inline'
import './page.css'

const GLB = import.meta.glob(['../modele/plume/plume.glb', '../modele/objets/{sommet_*,place_banc,hutte_buisson,hutte_fleurs}.glb'], { query: '?inline', import: 'default', eager: true }) as Record<string, string>
const PNG = import.meta.glob(['../modele/plume/plume.png', '../modele/objets/{sommet_*,place_banc,hutte_buisson,hutte_fleurs}.png'], { query: '?inline', import: 'default', eager: true }) as Record<string, string>
const FICHES = import.meta.glob(['../modele/plume/plume.json', '../modele/objets/{sommet_*,place_banc,hutte_buisson,hutte_fleurs}.json'], { import: 'default', eager: true }) as Record<string, unknown>
const res: Ressources = { glb: async (c) => octets(GLB['../modele/' + c]), fiche: async (c) => FICHES['../modele/' + c] }
const $ = <T extends HTMLElement>(s: string) => document.querySelector<T>(s)!
const params = new URLSearchParams(location.hash.slice(1))

const police = new FontFace('Andika', octets(andika))
await police.load()
;(document.fonts as unknown as { add(f: FontFace): void }).add(police)

const R = rendu($<HTMLCanvasElement>('#vue'), true)
const cam = new Camera(R)
const W = await monterSommet(R, res, (c) => PNG['../modele/' + c], await octets(MINIATURES))
const plume = W.T.persos.get('plume')!
ecrire(R.renderer, W.M('lanterne'), 'regle', 'Allume-moi à la première étoile.', { matiere: 'pierre', ecriture: 'gravee' }, 3)

// ─── Les états : [nom, ciel, brouillard, fenêtres, lumière, ce qu'on voit] ───────────────────────────────────────
type Etat = [string, number, number, number, number, string]
const ETATS: Record<string, Etat> = {
  brouillard: ['Brouillard', 0, 1, 0, 0, 'On arrive : le brouillard cache tout'],
  jour: ['Jour', 0, 0, 0, 0, 'Le brouillard s’est levé : la Lanterne, les nuages en bas, la mer'],
  soir: ['Soir', 1, 0, 0.4, 0, 'Le soir : en bas, les fenêtres s’allument une à une'],
  nuit: ['Nuit', 2, 0, 1, 0, 'La nuit : la Lanterne hésite encore'],
  allumee: ['Nuit allumée', 2, 0, 1, 1, 'La Lanterne est rallumée'],
}
/** Les lumières que l'enfant peut choisir (chapitre 3) ; la page de la fête donnera les siennes. */
const LUMIERES: Record<string, [string, string[]]> = {
  blanche: ['Lentille', ['#FFF3D0']],
  rose: ['Miroir rose', ['#FF9C93']],
  verte: ['Lucioles', ['#C8F07A']],
  deux: ['Lentille et rose', ['#FFF3D0', '#FF9C93']],
}
let etat = 'jour', lumiere = 'blanche', ouverte = false
/** `duree` : le passage se voit (s) ; 0 : tout de suite. */
function mettre(e: string, duree = 0): void {
  etat = e
  const [, u, brume, f, l, quoi] = ETATS[e]
  if (duree) void W.ciel.vers(u, duree); else W.ciel.mettre(u)
  W.brouillard(brume, duree)
  W.fenetres(f)
  W.cristal(!l)
  W.allumer(l, LUMIERES[lumiere][1])
  $('#quoi').textContent = quoi
  marquer()
}
function marquer(): void {
  document.querySelectorAll<HTMLButtonElement>('[data-etat]').forEach((b) => b.classList.toggle('actif', b.dataset.etat === etat))
  document.querySelectorAll<HTMLButtonElement>('[data-lumiere]').forEach((b) => b.classList.toggle('actif', b.dataset.lumiere === lumiere))
}

// ─── Les vues ────────────────────────────────────────────────────────────────────────────────────
const VUES: Record<string, [string, number[], number, string]> = {
  large: ['Le sommet', LIEU.vue, LIEU.fov, LIEU.titre],
  ile: ['L’île en bas', [4.5, 5.5, -8.5, 14, -50, -80], 62, 'Toute l’île en bas : la forêt, le moulin, le village, le port, le phare'],
  lanterne: ['La Lanterne', [1.6, 3.4, 4.6, 0, 3.9, -3.4], 58, 'La Grande Lanterne, sa galerie et son cristal fendu'],
  cristal: ['Le cristal', [0.9, 6.6, 0.4, 0, 5.9, -3.4], 48, 'La cage : le cristal fendu, ou la lumière choisie à sa place'],
  porte: ['La porte', [0.55, 1.75, 1.2, 0.42, 1.3, -2.0], 55, 'La porte et la règle gravée (texte proposé)'],
  estrade: ['L’estrade', [1.7, 2.0, 4.3, 4.7, 0.8, -1.0], 52, 'L’estrade des musiciens'],
  table: ['La table', [-1.7, 2.2, 5.3, -4.1, 0.5, 1.4], 52, 'La grande table : dix places'],
  arrivee: ['L’arrivée', [1.8, 1.7, 1.9, -6.0, 0.3, -3.0], 55, 'Le sentier débouche sur le plateau'],
  dehors: ['De loin', [22, 16, 24, 0, -2, -4], 50, 'Le sommet au-dessus des nuages'],
}
function cadrer(nom: string): void {
  const [, v, fov, quoi] = VUES[nom] ?? VUES.large
  R.camera.fov = fov
  R.camera.updateProjectionMatrix()
  cam.poser(nom === 'large' && innerWidth < innerHeight ? LIEU.vueEtroite : v)
  $('#quoi').textContent = quoi
  document.querySelectorAll<HTMLButtonElement>('[data-vue]').forEach((x) => x.classList.toggle('actif', x.dataset.vue === nom))
}
$('#vues').innerHTML = Object.entries(VUES).map(([id, v]) => `<button data-vue="${id}">${v[0]}</button>`).join('')
$('#etats').innerHTML = Object.entries(ETATS).map(([id, e]) => `<button data-etat="${id}">${e[0]}</button>`).join('')
$('#lumieres').insertAdjacentHTML('beforeend', Object.entries(LUMIERES).map(([id, l]) => `<button data-lumiere="${id}">${l[0]}</button>`).join(''))
document.querySelectorAll<HTMLButtonElement>('[data-vue]').forEach((b) => (b.onclick = () => cadrer(b.dataset.vue!)))
document.querySelectorAll<HTMLButtonElement>('[data-etat]').forEach((b) => (b.onclick = () => mettre(b.dataset.etat!, 3)))
document.querySelectorAll<HTMLButtonElement>('[data-lumiere]').forEach((b) => (b.onclick = () => { lumiere = b.dataset.lumiere!; mettre('allumee', etat === 'allumee' ? 0 : 3) }))

// ─── La porte, les emplacements (une bille à chaque accroche), Plume, les mesures ──────────────────────────────────
function porte(oui: boolean): void { ouverte = oui; W.porte(oui ? 1 : 0); $('#porte').classList.toggle('actif', oui) }
const billes = W.emplacements().map((e) => {
  const b = new Mesh(new SphereGeometry(0.07, 10, 8), new MeshBasicMaterial({ color: '#E0503A' }))
  b.position.copy(e.p)
  b.visible = false
  R.monde.add(b)
  return b
})
function places(oui: boolean): void { for (const b of billes) b.visible = oui; $('#places').classList.toggle('actif', oui) }
$('#plier').onclick = () => $('#barre').classList.toggle('plie')
$('#porte').onclick = () => porte(!ouverte)
$('#places').onclick = () => places(!billes[0].visible)
$('#plume').classList.add('actif')
$('#plume').onclick = () => { plume.racine.visible = !plume.racine.visible; $('#plume').classList.toggle('actif', plume.racine.visible) }
$('#chiffres').onclick = () => { $('#mesures').hidden = !$('#mesures').hidden }
type FicheO = { nom: string; mesures: { triangles: number; glb: number; png: number }; controle: { erreurs: unknown[] } }
$('#mesures').innerHTML = `<p><b>Le sommet de la fête</b></p><table><tr><th>Objet</th><th>Triangles</th><th>Poids</th><th>Fabrication</th></tr>
  ${[...new Set(DECOR.map((d) => d.objet))].filter((n) => n.startsWith('sommet_')).map((id) => { const f = FICHES[`../modele/objets/${id}.json`] as FicheO; return `<tr><td>${f.nom}</td><td>${f.mesures.triangles}</td><td>${Math.round((f.mesures.glb + f.mesures.png) / 1024)} ko</td><td>${f.controle.erreurs.length ? 'à reprendre' : 'propre'}</td></tr>` }).join('')}</table>`

{ const [x, z, l] = LIEU.plume; plume.racine.position.set(x, W.sol(x, z), z); plume.racine.rotation.y = l }
let avant = 0
function poser(t: number, dt = Math.min(0.1, Math.max(0, t - avant))): void {
  avant = t
  W.image(t, dt)
  plume.mouvoir(t); plume.poserPieds(); plume.racine.updateMatrixWorld(true)
  cam.image(dt)
}
mettre(params.get('etat') ?? 'jour')
cadrer(params.get('vue') ?? 'large')
declare global { interface Window { essai: unknown } }
window.essai = {
  /** Une image fixe : l'état, la vue, l'instant. */
  voir(t: number, vue: string, e = etat, l = lumiere) { R.renderer.setAnimationLoop(null); lumiere = l; mettre(e); cadrer(vue); poser(t, 0); R.renderer.render(R.monde, R.camera) },
  porte, places, plume(oui: boolean) { plume.racine.visible = oui },
  camera(v: number[]) { R.orbit.maxDistance = 1e4; R.cadrer(v); R.renderer.render(R.monde, R.camera) },
  compte: () => { const l: [string, number][] = []; R.monde.traverseVisible((o) => { const m = o as Mesh & { count?: number }; if (m.isMesh) { const g = m.geometry; l.push([m.name || m.parent?.name || m.type, Math.round(((g.index ?? g.attributes.position).count / 3) * (m.count ?? 1))]) } }); return l.sort((a, b) => b[1] - a[1]).slice(0, 14) },
  etat: () => ({ etat, soir: W.ciel.u, brume: W.ciel.brume, cristal: W.M('cristal').racine.visible, porte: W.M('porte').racine.rotation.y, emplacements: W.emplacements().length, triangles: R.renderer.info.render.triangles, appels: R.renderer.info.render.calls }),
  sol: W.sol,
}
if (!location.hash.includes('pause')) R.renderer.setAnimationLoop((ms) => { poser(ms / 1000); R.orbit.update(); R.renderer.render(R.monde, R.camera) })
