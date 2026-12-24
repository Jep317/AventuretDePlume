// Le souterrain de Mamie Bérénice (lot ED2, chapitre du mystère), page d'essai du décor : on regarde les deux lieux, sans
// geste. Le tunnel (scene/sous-la-poste.decor.json) et le terrier (scene/terrier.decor.json), montés par
// src/souterrain-monde.ts, que la page de jeu (lot JE4) reprendra. Plume et Mamie sont là pour l'échelle. La porte se voit aussi
// du côté des grottes : grottes.html, bouton « Porte ouverte ».
import andika from '../../../node_modules/@fontsource/andika/files/andika-latin-400-normal.woff2?inline'
import { DirectionalLight } from 'three'
import { Camera } from './camera'
import { ajouter, lire, placer } from './decor'
import { GARDIENS } from '../../../src/adventure/histoire/gardiens'
import { octets, rendu } from './rendu'
import { Tableau, type DefTableau, type Objet, type Ressources } from './tableau'
import { le_long } from './grottes-relief'
import { monterTerrier, monterTunnel } from './souterrain-monde'
import { TUNNEL_JEU } from './souterrain-relief'
import FICHIER_TERRIER from '../scene/terrier.decor.json'
import FICHIER_TUNNEL from '../scene/sous-la-poste.decor.json'
import LIEU_TERRIER from '../scene/terrier.lieu.json'
import LIEU_TUNNEL from '../scene/sous-la-poste.lieu.json'
import './page.css'

const GLB = import.meta.glob(['../modele/{plume,berenice}/{plume,berenice}.glb', '../modele/objets/terrier_*.glb', '../modele/objets/grottes_porte_*.glb', '../modele/objets/{grenier_lanterne,poste_boule_papier,nature_champignon_luisant}.glb'], { query: '?inline', import: 'default', eager: true }) as Record<string, string>
const PNG = import.meta.glob(['../modele/{plume,berenice}/{plume,berenice}.png', '../modele/objets/terrier_*.png', '../modele/objets/grottes_porte_*.png', '../modele/objets/{grenier_lanterne,poste_boule_papier,nature_champignon_luisant}.png'], { query: '?inline', import: 'default', eager: true }) as Record<string, string>
const FICHES = import.meta.glob(['../modele/{plume,berenice}/{plume,berenice}.json', '../modele/objets/terrier_*.json', '../modele/objets/grottes_porte_*.json', '../modele/objets/{grenier_lanterne,poste_boule_papier,nature_champignon_luisant}.json'], { import: 'default', eager: true }) as Record<string, unknown>
const D_TUNNEL = lire(FICHIER_TUNNEL), D_TERRIER = lire(FICHIER_TERRIER), DECOR = [...D_TUNNEL, ...D_TERRIER]
const res: Ressources = { glb: async (c) => octets(GLB['../modele/' + c]), fiche: async (c) => FICHES['../modele/' + c] }
const $ = <T extends HTMLElement>(s: string) => document.querySelector<T>(s)!

const police = new FontFace('Andika', octets(andika))
await police.load()
;(document.fonts as unknown as { add(f: FontFace): void }).add(police)

const R = rendu($<HTMLCanvasElement>('#vue'), true)
R.orbit.maxDistance = 12
R.monde.traverse((o) => {
  const l = o as DirectionalLight
  if (l.isDirectionalLight && l.castShadow) {
    l.position.set(1.5, 7, 4)
    Object.assign(l.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4, near: 1, far: 20 })
    l.shadow.camera.updateProjectionMatrix()
  }
})
const def = ajouter({ nom: 'terrier', meubles: [], objets: [], jeu: 0.002, personnages: [{ id: 'plume', modele: 'plume', en: [0, 0], lacet: 0 }, { id: 'berenice', modele: 'berenice', en: [0, 0], lacet: 0 }] } as unknown as DefTableau, DECOR)
const T = await Tableau.monter(def, res)
placer(T, DECOR)
await R.habiller(T, (c) => PNG['../modele/' + c])
const M = (id: string): Objet => { const o = T.meubles.get(id); if (!o) throw new Error(`pas de meuble « ${id} »`); return o }
const plume = T.persos.get('plume')!, mamie = T.persos.get('berenice')!
const tunnel = monterTunnel(R, M, plume.racine), terrier = monterTerrier(R, M, D_TERRIER)
R.monde.add(tunnel.groupe, terrier.groupe)
// Texte accepté par Jérémie (chapitre 1, « Brouillon de Mamie ») : dans le jeu il viendra des fiches (défi brouillon-de-mamie).
terrier.brouillon('Viens à Mirabou. On a besoin de toi.')
const cam = new Camera(R)

type Lieu = 'tunnel' | 'terrier'
const long = (u0: number, u1: number, h = 1.0, d = 0, hv = 0.6): number[] => {
  const a = le_long(TUNNEL_JEU, u0), b = le_long(TUNNEL_JEU, u1), o = a.p.clone().addScaledVector(a.droite, d)
  return [o.x, o.y + h, o.z, b.p.x, b.p.y + hv, b.p.z]
}
/** Une vue : la caméra, ce qu'on voit, l'angle, et où est Plume (sa part du tunnel, ou sa place). */
const VUES: Record<Lieu, Record<string, { nom: string; vue: number[]; quoi: string; fov: number; u?: number; face?: boolean }>> = {
  tunnel: {
    large: { nom: 'Le lieu', vue: LIEU_TUNNEL.vue, quoi: LIEU_TUNNEL.titre, fov: LIEU_TUNNEL.fov, u: 0.24 },
    marches: { nom: 'Les marches', vue: [0.35, 0.85, -2.3, -0.02, 0.72, 0.1], quoi: 'On vient de descendre : les trois marches de terre, la planche de la poste au-dessus', fov: 58, u: 0.13, face: true },
    corde: { nom: 'La corde', vue: long(0.34, 0.52, 0.85, 0.35, 0.5), quoi: 'La corde-guide le long de la paroi, tachée de violet', fov: 55, u: 0.52 },
    bout: { nom: 'Au bout', vue: long(0.66, 0.9, 1.0, 0, 0.6), quoi: 'Le tunnel tourne : la lueur du terrier', fov: 58, u: 0.8 },
  },
  terrier: {
    large: { nom: 'Le lieu', vue: LIEU_TERRIER.vue, quoi: LIEU_TERRIER.titre, fov: LIEU_TERRIER.fov },
    table: { nom: 'La table', vue: [0.03, 1.12, 0.66, 0.07, 0.32, -0.4], quoi: "Les grandes feuilles, la plume d'oie et l'encre de mûre", fov: 42 },
    brouillon: { nom: 'Le brouillon', vue: [0.02, 0.86, -0.08, 0, 0.33, -0.21], quoi: 'Le brouillon, lu de près', fov: 42 },
    etagere: { nom: "L'étagère", vue: [-0.25, 1.0, -0.35, -0.44, 0.66, -1.86], quoi: 'La vieille lanterne et la clochette des gardiens, les bocaux de mûres', fov: 48 },
    portraits: { nom: 'Les portraits', vue: [0.35, 1.2, -0.75, 0.62, 1.16, -1.8], quoi: `${GARDIENS[0].nom} et ${GARDIENS[1].nom}, les deux premiers gardiens`, fov: 48 },
    porte: { nom: 'La porte', vue: [-0.3, 0.95, 0.75, -2.1, 0.62, -0.95], quoi: 'La vieille porte de bois : derrière, la galerie des grottes', fov: 48 },
    tunnel: { nom: 'Le tunnel', vue: [0.3, 1.0, 1.1, 2.05, 0.6, -0.9], quoi: 'Le départ du tunnel vers la poste', fov: 50 },
  },
}
let ici: Lieu = 'terrier', assise = true
function aller(l: Lieu): void {
  ici = l
  tunnel.entrer(false); terrier.entrer(false)
  const W = l === 'tunnel' ? tunnel : terrier
  W.entrer(true)
  W.groupe.add(plume.racine, mamie.racine)
  mamie.racine.visible = l === 'terrier' && assise
  $('#vues').innerHTML = Object.entries(VUES[l]).map(([id, v]) => `<button data-vue="${id}">${v.nom}</button>`).join('')
  document.querySelectorAll<HTMLButtonElement>('[data-vue]').forEach((b) => (b.onclick = () => cadrer(b.dataset.vue!)))
  $('#etats').innerHTML = l === 'tunnel'
    ? '<button data-etat="fermee">Planche fermée</button><button data-etat="soulevee">Soulevée</button><button data-etat="ouverte">Ouverte</button>'
    : '<button data-etat="porte-0">Porte fermée</button><button data-etat="porte-1">Porte ouverte</button>'
  document.querySelectorAll<HTMLButtonElement>('[data-etat]').forEach((b) => (b.onclick = () => etat(b.dataset.etat!)))
  document.querySelectorAll<HTMLButtonElement>('[data-lieu]').forEach((b) => b.classList.toggle('actif', b.dataset.lieu === l))
  etat(l === 'tunnel' ? 'ouverte' : 'porte-0', true)
  cadrer('large')
}
function cadrer(nom: string): void {
  const v = VUES[ici][nom] ?? VUES[ici].large
  if (ici === 'tunnel') { const a = le_long(TUNNEL_JEU, v.u!); plume.racine.position.copy(a.p); plume.racine.rotation.y = Math.atan2(a.t.x, a.t.z) + (v.face ? Math.PI : 0) }
  else {
    const [x, z, l] = LIEU_TERRIER.plume
    plume.racine.position.set(x, terrier.sol(x, z), z); plume.racine.rotation.y = l
    const f = M('fauteuil').racine
    mamie.racine.position.copy(f.position); mamie.racine.rotation.y = f.rotation.y
  }
  plume.racine.visible = $('[data-voir="plume"]').classList.contains('actif') && !['brouillon', 'table', 'marches', 'porte', 'etagere', 'portraits'].includes(nom)
  cam.ouvrir(v.fov)
  R.cadrer(nom === 'large' && ici === 'terrier' && innerWidth < innerHeight ? LIEU_TERRIER.vueEtroite : v.vue)
  $('#quoi').textContent = v.quoi
  document.querySelectorAll<HTMLButtonElement>('[data-vue]').forEach((x) => x.classList.toggle('actif', x.dataset.vue === nom))
}
const PLANCHE: Record<string, number> = { fermee: 0, soulevee: 0.25, ouverte: 1 }
function etat(e: string, net = false): void {
  if (e in PLANCHE) tunnel.planche(PLANCHE[e], net)
  else if (e.startsWith('porte-')) terrier.porte.ouvrir(Number(e.slice(6)), net)
  document.querySelectorAll<HTMLButtonElement>('[data-etat]').forEach((x) => x.classList.toggle('actif', x.dataset.etat === e))
}

const SIEGE = M('fauteuil').fiche.places!.assis as { assise?: number }
let avant = 0
function poser(t: number): void {
  const dt = Math.min(0.1, Math.max(0, t - avant)); avant = t
  plume.mouvoir(t); plume.poserPieds(); plume.racine.updateMatrixWorld(true)
  if (mamie.racine.visible) { mamie.mouvoir(t + 1); mamie.asseoir({ hauteur: SIEGE.assise!, dos: 0.1 }); mamie.poserPieds(); mamie.racine.updateMatrixWorld(true) }
  ;(ici === 'tunnel' ? tunnel : terrier).image(t, dt || 1 / 60)
  cam.image(dt)
}

document.querySelectorAll<HTMLButtonElement>('[data-lieu]').forEach((b) => (b.onclick = () => aller(b.dataset.lieu as Lieu)))
for (const [qui, p] of [['plume', plume], ['berenice', mamie]] as const) {
  const b = $<HTMLButtonElement>(`[data-voir="${qui}"]`)
  b.classList.add('actif')
  b.onclick = () => { b.classList.toggle('actif'); const oui = b.classList.contains('actif'); if (qui === 'berenice') assise = oui; p.racine.visible = oui && (qui === 'plume' || ici === 'terrier') }
}
$('#chiffres').onclick = () => { $('#mesures').hidden = !$('#mesures').hidden }
type FicheO = { nom: string; mesures: { triangles: number; glb: number; png: number }; controle: { erreurs: unknown[] } }
const lignes = [...new Set(DECOR.map((d) => d.objet))].map((id) => FICHES[`../modele/objets/${id}.json`] as FicheO)
$('#mesures').innerHTML = `<p><b>Le tunnel et le terrier</b></p><table><tr><th>Objet</th><th>Triangles</th><th>Poids</th><th>Fabrication</th></tr>
  ${lignes.map((f) => `<tr><td>${f.nom}</td><td>${f.mesures.triangles}</td><td>${Math.round((f.mesures.glb + f.mesures.png) / 1024)} ko</td><td>${f.controle.erreurs.length ? 'à reprendre' : 'propre'}</td></tr>`).join('')}</table>`

aller(new URLSearchParams(location.hash.slice(1)).get('lieu') === 'tunnel' ? 'tunnel' : 'terrier')
declare global { interface Window { essai: unknown } }
window.essai = {
  voir(x: number, vue: string) { R.renderer.setAnimationLoop(null); if (vue) cadrer(vue); poser(x); R.renderer.render(R.monde, R.camera) },
  aller, etat,
  compter: () => ({ ...R.renderer.info.render }),
  camera(px: number, py: number, pz: number, tx: number, ty: number, tz: number) { R.cadrer([px, py, pz, tx, ty, tz]); R.renderer.render(R.monde, R.camera) },
  option(o: string, on: boolean) { if (o === 'plume') plume.racine.visible = on },
}
if (!location.hash.includes('pause')) R.renderer.setAnimationLoop((ms) => { poser(ms / 1000); R.orbit.update(); R.renderer.render(R.monde, R.camera) })
