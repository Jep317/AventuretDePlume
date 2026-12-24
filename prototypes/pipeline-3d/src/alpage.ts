// L'alpage de Gisèle (lot MA du chapitre « Là-haut », 22/12), page d'essai du décor : le lieu montagne.alpage, sans
// geste ni moteur, et SANS les bêtes de Gisèle (des brebis, choix de Jérémie le 22/12). Le décor :
// scene/alpage.decor.json, le relief : src/alpage-relief.ts, le monde (eau, prés, nuages, lanterne) : src/alpage-monde.ts,
// que la page jouable (lot JLM) reprendra telle quelle. Plume est là pour l'échelle. Aucun texte n'est peint : la
// plaque de la ferme et le panneau du sommet sont des étiquettes vierges (les fiches les rempliront, après relecture).
// Deux matins : « Bêtes à l'abri » (étable fermée, enclos debout) et « Enclos abîmé » (étable ouverte, clôture couchée).
import { BoxGeometry, BufferGeometry, Group, Line, LineBasicMaterial, Mesh, MeshBasicMaterial, Vector3 } from 'three'
import { Camera } from './camera'
import { CHEMIN, SENTIER, hauteur } from './alpage-relief'
import { DECOR, ETATS, monterAlpage, type EtatAlpage } from './alpage-monde'
import { octets, rendu } from './rendu'
import type { Ressources } from './tableau'
import LIEU from '../scene/alpage.lieu.json'
import './page.css'

const GLB = import.meta.glob(['../modele/plume/plume.glb', '../modele/objets/{alpage_*,halte_{lanterne,observatoire},tempete_branche,tempete_debris,arbre_sapin,village_arbre,hutte_buisson,hutte_fougere,hutte_fleurs,hutte_bouleau,hutte_souche,quai_nuage,place_papillon}.glb'], { query: '?inline', import: 'default', eager: true }) as Record<string, string>
const PNG = import.meta.glob(['../modele/plume/plume.png', '../modele/objets/{alpage_*,halte_{lanterne,observatoire},tempete_branche,tempete_debris,arbre_sapin,village_arbre,hutte_buisson,hutte_fougere,hutte_fleurs,hutte_bouleau,hutte_souche,quai_nuage,place_papillon}.png'], { query: '?inline', import: 'default', eager: true }) as Record<string, string>
const FICHES = import.meta.glob(['../modele/plume/plume.json', '../modele/objets/{alpage_*,halte_{lanterne,observatoire},tempete_branche,tempete_debris,arbre_sapin,village_arbre,hutte_buisson,hutte_fougere,hutte_fleurs,hutte_bouleau,hutte_souche,quai_nuage,place_papillon}.json'], { import: 'default', eager: true }) as Record<string, unknown>
const res: Ressources = { glb: async (c) => octets(GLB['../modele/' + c]), fiche: async (c) => FICHES['../modele/' + c] }
const $ = <T extends HTMLElement>(s: string) => document.querySelector<T>(s)!
const params = new URLSearchParams(location.hash.slice(1))

const R = rendu($<HTMLCanvasElement>('#vue'), true)
const cam = new Camera(R)
R.orbit.maxPolarAngle = 1.9          // la vue du sommet regarde vers le haut (sinon l'orbite relève la caméra)
const W = await monterAlpage(R, res, (c) => PNG['../modele/' + c])
const { M } = W
const plume = W.T.persos.get('plume')!
{ const [x, z, l] = LIEU.plume; plume.racine.position.set(x, hauteur(x, z), z); plume.racine.rotation.y = l }

// ─── Les deux matins ─────────────────────────────────────────────────────────────────────────────
const NOMS_ETATS: Record<EtatAlpage, string> = { 'matin-protege': 'Bêtes à l\'abri', 'matin-abime': 'Enclos abîmé' }
function mettre(e: EtatAlpage): void {
  W.etat(e)
  document.querySelectorAll<HTMLButtonElement>('[data-etat]').forEach((b) => b.classList.toggle('actif', b.dataset.etat === e))
}
$('#etats').innerHTML = ETATS.map((e) => `<button data-etat="${e}">${NOMS_ETATS[e]}</button>`).join('')
document.querySelectorAll<HTMLButtonElement>('[data-etat]').forEach((b) => (b.onclick = () => mettre(b.dataset.etat as EtatAlpage)))

// ─── Les vues ────────────────────────────────────────────────────────────────────────────────────
const lanterne = M('lanterne').position
const VUES: Record<string, [number[], string, number?]> = {
  large: [LIEU.vue, LIEU.titre, LIEU.fov],
  ferme: [[-1.2, 1.7, 3.6, -4.6, 1.3, -3.4], 'La ferme de Gisèle : la porte, le banc et le panier à laine, les bidons à lait, l\'étable et sa grande porte, la pile de bûches', 50],
  abreuvoir: [[0.4, 2.3, 2.6, 0.9, 0.5, -3.2], 'L\'abreuvoir : la rigole prend l\'eau du ruisseau, plus haut dans la pente, et remplit le bac où boivent les brebis ; le trop-plein retourne au ruisseau', 50],
  enclos: [[1.2, 3.2, 2.6, 6.6, 0.9, -6.6], 'L\'enclos sur sa terrasse, tenue par le muret de pierres sèches ; la cabane-abri, l\'auge', 50],
  rochers: [[12.4, 3.4, -7.0, 8.2, 2.8, -14.0], 'Les gros rochers de Chevrette, étagés ; au pied, les pierres plates (on pose la pomme sur l\'une d\'elles)', 52],
  sentier: [[-0.6, 2.6, -2.0, -1.8, 9.0, -36], 'Le sentier du sommet monte en lacets et se perd dans les nuages ; le panneau à son pied', 50],
  sommet: [[0.5, 1.8, 3.0, 0.5 + (lanterne.x - 0.5) * 0.4, 1.8 + (lanterne.y + 1 - 1.8) * 0.4, 3.0 + (lanterne.z - 3.0) * 0.4], 'Au-dessus des nuages, la montagne du Grand Sapin et la Grande Lanterne au cristal fendu', 30],
  foret: [[0.5, 15, -5, -6, -9, 40], 'En bas, le chemin de la forêt des Murmures descend dans les sapins ; la mer au loin', 55],
  loin: [[34, 26, 34, 2, 1, -8], 'L\'alpage vu de haut : la cour, l\'enclos, les rochers, le ruisseau, la forêt en bas, la montagne au nord', 50],
}
const NOMS_VUES: Record<string, string> = { large: 'L\'alpage', ferme: 'Ferme', abreuvoir: 'Abreuvoir', enclos: 'Enclos', rochers: 'Rochers', sentier: 'Sentier', sommet: 'Sommet', foret: 'Vers la forêt', loin: 'De haut' }
$('#vues').innerHTML = Object.keys(VUES).map((k) => `<button data-vue="${k}" title="${VUES[k][1]}">${NOMS_VUES[k]}</button>`).join('')
function cadrer(nom: string): void {
  const [v, quoi, fov] = VUES[nom] ?? VUES.large
  R.camera.fov = fov ?? 50
  R.camera.updateProjectionMatrix()
  cam.poser(v)
  $('#quoi').textContent = quoi
  document.querySelectorAll<HTMLButtonElement>('[data-vue]').forEach((x) => x.classList.toggle('actif', x.dataset.vue === nom))
}
document.querySelectorAll<HTMLButtonElement>('[data-vue]').forEach((b) => (b.onclick = () => cadrer(b.dataset.vue!)))

// ─── Ce qui se touchera (scene/alpage.lieu.json) : zones, chemins, où Plume attend ────────────────────
const lieux = new Group()
lieux.visible = params.get('zones') === '1'
R.monde.add(lieux)
for (const t of LIEU.touchables as { zones?: { centre: number[]; taille: number[] }[]; chemin?: number[][] }[]) {
  for (const z of t.zones ?? []) {
    const m = new Mesh(new BoxGeometry(z.taille[0], 0.12, z.taille[2]), new MeshBasicMaterial({ color: '#2F6FD0', transparent: true, opacity: 0.45, depthWrite: false }))
    m.position.set(z.centre[0], hauteur(z.centre[0], z.centre[2]) + 0.04, z.centre[2])
    lieux.add(m)
  }
  if (t.chemin) lieux.add(new Line(new BufferGeometry().setFromPoints(t.chemin.map(([x, z]) => new Vector3(x, hauteur(x, z) + 0.12, z))), new LineBasicMaterial({ color: '#2F6FD0' })))
}
for (const lig of [SENTIER, CHEMIN]) lieux.add(new Line(new BufferGeometry().setFromPoints(lig.map(([x, z]) => new Vector3(x, hauteur(x, z) + 0.15, z))), new LineBasicMaterial({ color: '#D0462F' })))

// ─── Les boutons ─────────────────────────────────────────────────────────────────────────────────
$('#plume').classList.add('actif')
$('#plume').onclick = (e) => { plume.racine.visible = !plume.racine.visible; (e.target as HTMLElement).classList.toggle('actif', plume.racine.visible) }
$('#zones').classList.toggle('actif', lieux.visible)
$('#zones').onclick = (e) => { lieux.visible = !lieux.visible; (e.target as HTMLElement).classList.toggle('actif', lieux.visible) }
$('#chiffres').onclick = () => { $('#mesures').hidden = !$('#mesures').hidden }
type FicheO = { nom: string; mesures: { triangles: number; glb: number; png: number }; controle: { erreurs: unknown[] } }
const noms = [...new Set(DECOR.filter((d) => !d.id?.startsWith('modele.') && !d.id?.startsWith('papillon')).map((d) => d.objet))]
$('#mesures').innerHTML = `<p><b>L'alpage de Gisèle</b></p><table><tr><th>Objet</th><th>Triangles</th><th>Poids</th><th>Fabrication</th></tr>
  ${noms.map((id) => { const fi = FICHES[`../modele/objets/${id}.json`] as FicheO; return `<tr><td>${fi.nom}</td><td>${fi.mesures.triangles}</td><td>${Math.round((fi.mesures.glb + fi.mesures.png) / 1024)} ko</td><td>${fi.controle.erreurs.length ? 'à reprendre' : 'propre'}</td></tr>` }).join('')}</table>
  <p>Sans les bêtes de Gisèle (des brebis : à venir). Les écrits (plaque de la ferme, panneau du sommet) sont des étiquettes vierges.</p>`

// ─── La boucle ───────────────────────────────────────────────────────────────────────────────────
function poser(t: number, dt = 0): void {
  W.image(t, dt)
  plume.mouvoir(t)
  plume.poserPieds()
  plume.racine.updateMatrixWorld(true)
}
mettre((params.get('etat') as EtatAlpage) ?? 'matin-protege')
cadrer(params.get('vue') ?? 'large')
const debut = performance.now()
let avant = 0
R.renderer.setAnimationLoop(() => {
  const t = Math.max(0, (performance.now() - debut) / 1000), dt = Math.min(0.1, t - avant)
  avant = t
  cam.image(dt)
  poser(t, dt)
  R.renderer.render(R.monde, R.camera)
})

// Pour les captures (outils/vues.cjs) : « voir(t, vue) », vue = une vue de VUES, ou « etat:vue » (« matin-abime:enclos »).
declare global { interface Window { essai: unknown } }
window.essai = {
  voir(x: number, v: string) {
    R.renderer.setAnimationLoop(null)
    let [a, b] = (v || 'large').split(':')
    if ((ETATS as readonly string[]).includes(a)) { mettre(a as EtatAlpage); a = b ?? 'large' }
    cadrer(a)
    cam.image(10)
    poser(x, 0)
    R.renderer.render(R.monde, R.camera)
  },
  camera(px: number, py: number, pz: number, tx: number, ty: number, tz: number) { R.orbit.maxDistance = 1e4; R.cadrer([px, py, pz, tx, ty, tz]); R.renderer.render(R.monde, R.camera) },
  option(o: string, on: boolean) { if (o === 'plume') plume.racine.visible = on; if (o === 'zones') lieux.visible = on },
  vue: () => cam.vue(),
  regler() {},
}
