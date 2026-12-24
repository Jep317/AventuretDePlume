// La forêt des Murmures (lot MF du chapitre « Là-haut », 22/12), en décor seulement : le lieu foret.murmures, la montée
// de la lisière vers l'alpage. Le décor : scene/murmures.decor.json (objets murmures_*), le relief :
// src/murmures-relief.ts, le monde (commun avec la page jouable de la montée, lot JLM) : src/murmures-monde.ts. Plume
// est là pour l'échelle ; Pépin viendra du fil des personnages (place « pepin.cache » au bout creux du tronc). Aucun
// texte n'est peint : l'étiquette du papier bleu est vierge ; « Écrit d'essai » y pose le poème PROPOSÉ par la
// préparation (montagne/preparation.md § 7), pas encore relu.
import andika from '../../../node_modules/@fontsource/andika/files/andika-latin-400-normal.woff2?inline'
import { BoxGeometry, Mesh, MeshBasicMaterial } from 'three'
import LIEU from '../scene/murmures.lieu.json'
import { Camera } from './camera'
import { ecrire, vueDePres } from './lire'
import { BUTTE, CHEMIN, ILE, PASSERELLE, hautChemin, distLigne } from './murmures-relief'
import { DECOR, YEUX, monterMurmures } from './murmures-monde'
import { octets, rendu } from './rendu'
import type { Ressources } from './tableau'
import './page.css'

const GLB = import.meta.glob(['../modele/plume/plume.glb', '../modele/objets/{murmures_*,halte_lanterne,lisiere_chene,arbre_sapin,village_arbre,hutte_bouleau,hutte_fougere,hutte_buisson,hutte_souche,place_papillon,qg_poeme_bleu,terrier_plume_oie}.glb'], { query: '?inline', import: 'default', eager: true }) as Record<string, string>
const PNG = import.meta.glob(['../modele/plume/plume.png', '../modele/objets/{murmures_*,halte_lanterne,lisiere_chene,arbre_sapin,village_arbre,hutte_bouleau,hutte_fougere,hutte_buisson,hutte_souche,place_papillon,qg_poeme_bleu,terrier_plume_oie}.png'], { query: '?inline', import: 'default', eager: true }) as Record<string, string>
const FICHES = import.meta.glob(['../modele/plume/plume.json', '../modele/objets/{murmures_*,halte_lanterne,lisiere_chene,arbre_sapin,village_arbre,hutte_bouleau,hutte_fougere,hutte_buisson,hutte_souche,place_papillon,qg_poeme_bleu,terrier_plume_oie}.json'], { import: 'default', eager: true }) as Record<string, unknown>
const res: Ressources = { glb: async (c) => octets(GLB['../modele/' + c]), fiche: async (c) => FICHES['../modele/' + c] }
const $ = <T extends HTMLElement>(s: string) => document.querySelector<T>(s)!
const params = new URLSearchParams(location.hash.slice(1))

const police = new FontFace('Andika', octets(andika))
await police.load()
;(document.fonts as unknown as { add(f: FontFace): void }).add(police)

const R = rendu($<HTMLCanvasElement>('#vue'), true)
const cam = new Camera(R)
const W = await monterMurmures(R, res, (c) => PNG['../modele/' + c])
const { M } = W
const plume = W.T.persos.get('plume')!

// ─── L'écrit : l'étiquette du papier bleu ; « Écrit d'essai » y pose le poème PROPOSÉ (non relu) ───
const POEME = 'Ton pain est doux comme la lune. Je pense à toi.'   // la note de musique est dessinée sur le papier
let ecrit: Mesh | null = null
function voirEcrit(oui: boolean): void {
  ecrit?.removeFromParent(); ecrit = null
  if (oui) ecrit = ecrire(R.renderer, M('poeme'), 'texte', POEME, { matiere: 'pierre', ecriture: 'imprimerie' }, 4)
  $('#ecrit').classList.toggle('actif', oui)
}

// ─── Les vues ─────────────────────────────────────────────────────────────────────────────────────
const y = W.sol
const tronc = M('tronc').position, poeme = M('poeme').position, lanterne = M('lanterne').position
const ile = { x: ILE.x, z: ILE.z }
const sPass = distLigne(PASSERELLE.x, PASSERELLE.z, CHEMIN)[1], yPass = hautChemin(sPass)
const VUES: Record<string, [number[], string, number?]> = {
  large: [[YEUX.bas.x, YEUX.bas.y, YEUX.bas.z, -0.5, 7.5, -14], 'La forêt des Murmures : le sentier monte en lacets entre les grands arbres, le ruisseau descend en cascades à droite, la cabane des écureuils au loin à gauche, la montagne au-dessus', 55],
  bas: [[1.2, y(1.5, 13) + 1.7, 15.5, 0.5, y(0, 3) + 1.2, 2], 'En bas : le sentier arrive de la lisière et commence à monter', 55],
  tronc: [[tronc.x - 3.4, tronc.y + 1.5, tronc.z + 1.9, tronc.x + 0.3, tronc.y + 0.4, tronc.z], 'Le tronc creux au bord du sentier (la cachette de Pépin) et le papier bleu tombé par terre', 50],
  poeme: [[poeme.x - 0.35, poeme.y + 0.75, poeme.z + 0.45, poeme.x, poeme.y, poeme.z], 'Le papier bleu : le poème (étiquette vierge ; « Écrit d\'essai » pose le texte proposé)', 45],
  cascades: [[5.6, y(5.4, -9.6) + 1.6, -8.2, 9.6, y(9.6, -14) + 0.6, -14.5], 'Le ruisseau descend en petites cascades, de vasque en vasque', 55],
  cabane: [[YEUX.lacet.x, YEUX.lacet.y + 0.3, YEUX.lacet.z, BUTTE.x, y(BUTTE.x, BUTTE.z) + 5.5, BUTTE.z], 'De l\'autre côté du ravin, la cabane des écureuils dans son grand arbre', 40],
  lac: [[YEUX.lacet.x, YEUX.lacet.y + 0.2, YEUX.lacet.z, ile.x, -27, ile.z], 'Du lacet de gauche, loin en bas : le lac du barrage (voie B : l\'île et son vieux fanal éteint)', 30],
  haut: [[5.2, y(4.2, -24.8) + 1.9, -23.6, 15.5, yPass + 1.4, -36], 'En haut : la passerelle de rondins sur le ruisseau, puis le sentier sort vers l\'alpage', 55],
  montagne: [[YEUX.bas.x, YEUX.bas.y, YEUX.bas.z, lanterne.x, lanterne.y + 4, lanterne.z], 'Au-dessus des arbres : la montagne du Grand Sapin et la Grande Lanterne', 30],
}
const NOMS: Record<string, string> = { large: 'Le lieu', bas: 'En bas', tronc: 'Tronc creux', poeme: 'Papier bleu', cascades: 'Cascades', cabane: 'Cabane', lac: 'Le lac', haut: 'En haut', montagne: 'Montagne' }
$('#vues').innerHTML = Object.keys(VUES).map((v) => `<button data-vue="${v}">${NOMS[v]}</button>`).join('')
document.querySelectorAll<HTMLButtonElement>('[data-vue]').forEach((b) => (b.onclick = () => cadrer(b.dataset.vue!)))
function cadrer(nom: string): void {
  const [v, quoi, fov] = VUES[nom] ?? VUES.large
  cam.ouvrir(fov ?? 50)
  R.cadrer(nom === 'poeme' ? vueDePres(M('poeme'), 'texte', R.camera, 1.6) : v)
  $('#quoi').textContent = quoi
  document.querySelectorAll<HTMLButtonElement>('[data-vue]').forEach((x) => x.classList.toggle('actif', x.dataset.vue === nom))
}

// ─── Les états ───────────────────────────────────────────────────────────────────────────────────
let habitee = params.get('habitee') !== '0', voieB = params.get('voieb') === '1'
function etats(): void {
  W.habitee(habitee); W.voieB(voieB)
  $('#habitee').classList.toggle('actif', habitee); $('#voieb').classList.toggle('actif', voieB)
}
$('#habitee').onclick = () => { habitee = !habitee; etats() }
$('#voieb').onclick = () => { voieB = !voieB; etats(); if (voieB) cadrer('lac') }
$('#ecrit').onclick = () => voirEcrit(!ecrit)
// Les zones à toucher pour sortir (scene/murmures.lieu.json) : en bas vers la lisière, en haut vers l'alpage.
const zones = LIEU.touchables.flatMap((t) => t.zones.map((z) => { const m = new Mesh(new BoxGeometry(...(z.taille as [number, number, number])), new MeshBasicMaterial({ color: '#FFFFFF', transparent: true, opacity: 0.45, depthTest: false })); m.position.set(...(z.centre as [number, number, number])); m.visible = false; R.monde.add(m); return m }))
$('#zones').onclick = () => { const v = !zones[0].visible; zones.forEach((m) => (m.visible = v)); $('#zones').classList.toggle('actif', v) }
$('#plume').onclick = () => { plume.racine.visible = !plume.racine.visible; $('#plume').classList.toggle('actif', plume.racine.visible) }
$('#chiffres').onclick = () => { $('#mesures').hidden = !$('#mesures').hidden }
type FicheO = { nom: string; mesures: { triangles: number; glb: number; png: number }; controle: { erreurs: unknown[] } }
const noms = [...new Set(DECOR.map((d) => d.objet))]
$('#mesures').innerHTML = `<p><b>La forêt des Murmures</b></p>
  <table><tr><th>Objet</th><th>Triangles</th><th>Poids</th><th>Fabrication</th></tr>
  ${noms.map((id) => { const fi = FICHES[`../modele/objets/${id}.json`] as FicheO; return `<tr><td>${fi.nom}</td><td>${fi.mesures.triangles}</td><td>${Math.round((fi.mesures.glb + fi.mesures.png) / 1024)} ko</td><td>${fi.controle.erreurs.length ? 'à reprendre' : 'propre'}</td></tr>` }).join('')}</table>
  <p>Le terrain, le ruisseau, le lac et le sous-bois sont tirés par la page. Le poème vient des fiches (étiquette vierge).</p>`

let avant = 0
function poser(t: number): void {
  const dt = Math.min(0.1, Math.max(0, t - avant)); avant = t
  plume.mouvoir(t)
  plume.poserPieds()
  W.image(t, dt || 1 / 60)
  cam.image(dt)
}
etats()
cadrer(params.get('vue') ?? 'large')
const debut = performance.now()
R.renderer.setAnimationLoop(() => {
  poser(Math.max(0, (performance.now() - debut) / 1000))
  R.renderer.render(R.monde, R.camera)
})

// Pour les captures (outils/vues.cjs) et le robot.
declare global { interface Window { essai: unknown } }
window.essai = {
  voir(x: number, vue: string) { R.renderer.setAnimationLoop(null); if (vue) cadrer(vue); poser(x); R.renderer.render(R.monde, R.camera) },
  etat(e: string, oui: boolean) { if (e === 'habitee') habitee = oui; if (e === 'voieb') voieB = oui; if (e === 'ecrit') voirEcrit(oui); etats() },
  camera(px: number, py: number, pz: number, tx: number, ty: number, tz: number) { R.cadrer([px, py, pz, tx, ty, tz]); R.renderer.render(R.monde, R.camera) },
  option(o: string, on: boolean) { if (o === 'plume') plume.racine.visible = on },
  regler() {},
}
