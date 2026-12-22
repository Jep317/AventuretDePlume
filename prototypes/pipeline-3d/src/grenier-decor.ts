// Le grenier du moulin, page d'essai du décor (lot T1 du pont en trois voies, 21/12) : on regarde le lieu, sans geste.
// Le décor (scene/grenier.decor.json), la lumière et la lueur de l'enveloppe (src/grenier-monde.ts, que la page de jeu
// du lot J1 reprend). Plume et Lola à leurs places, pour l'échelle. « Mots » écrit les débuts et fins de mots
// proposés par le moteur (lot M, recopiés ici : la page de jeu les lira dans les fiches) ; « Plan recollé » pose les six morceaux dans le cadre.
import andika from '../../../node_modules/@fontsource/andika/files/andika-latin-400-normal.woff2?inline'
import { Camera } from './camera'
import { ajouter, lire, placer } from './decor'
import { monterFarcesGrenier } from './grenier-farces'
import { monterGrenier } from './grenier-monde'
import { ecrire, type Style } from './lire'
import { octets, rendu } from './rendu'
import { Tableau, type DefTableau, type Ressources } from './tableau'
import { Raycaster, Vector2, Vector3, type Mesh } from 'three'
import './page.css'

const GLB = import.meta.glob(['../modele/{plume,lola}/{plume,lola}.glb', '../modele/objets/{grenier*,quai_tonneau,chaise}.glb'], { query: '?inline', import: 'default', eager: true }) as Record<string, string>
const PNG = import.meta.glob(['../modele/{plume,lola}/{plume,lola}.png', '../modele/objets/{grenier*,quai_tonneau,chaise}.png'], { query: '?inline', import: 'default', eager: true }) as Record<string, string>
const FICHES = import.meta.glob(['../modele/{plume,lola}/{plume,lola}.json', '../modele/objets/{grenier*,quai_tonneau,chaise}.json'], { import: 'default', eager: true }) as Record<string, unknown>
import FICHIER from '../scene/grenier.decor.json'
const DECOR = lire(FICHIER)
const res: Ressources = { glb: async (c) => octets(GLB['../modele/' + c]), fiche: async (c) => FICHES['../modele/' + c] }
const $ = <T extends HTMLElement>(s: string) => document.querySelector<T>(s)!
const params = new URLSearchParams(location.hash.slice(1))

const police = new FontFace('Andika', octets(andika))
await police.load()
;(document.fonts as unknown as { add(f: FontFace): void }).add(police)

const R = rendu($<HTMLCanvasElement>('#vue'), true)
type Place = { en: [number, number]; lacet: number }
const PLACES = (FICHES['../modele/objets/grenier.json'] as { places: Record<string, Place> }).places
const def = ajouter({ nom: 'grenier', meubles: [], objets: [], jeu: 0.002, personnages: [
  { id: 'plume', modele: 'plume', en: PLACES.plume.en, lacet: PLACES.plume.lacet },
  { id: 'lola', modele: 'lola', en: PLACES.lola.en, lacet: PLACES.lola.lacet },
] } as unknown as DefTableau, DECOR)
const T = await Tableau.monter(def, res)
await R.habiller(T, (c) => PNG['../modele/' + c])
placer(T, DECOR)
const M = (id: string) => T.meubles.get(id)
const monde = monterGrenier(R, M)
const farces = monterFarcesGrenier(M, R.monde)
const cam = new Camera(R)

// ─── Les vues ────────────────────────────────────────────────────────────────────────────────────
const VUES: Record<string, [number[], string, number?]> = {
  large: [[0.5, 1.12, 2.0, -0.35, 0.35, -0.8], 'Le grenier du moulin : la charpente, la lucarne à gauche, l\'œil-de-bœuf au fond, la table basse et le cadre du vieux plan', 55],
  table: [[0.85, 0.95, 0.6, -0.1, 0.25, -0.3], 'La table : le cadre à six cases, l\'enveloppe violette à l\'encre brillante, les morceaux tombés par terre', 50],
  cadre: [[-0.1, 0.95, 0.15, -0.1, 0.3, -0.27], 'Le cadre vu d\'au-dessus : six cases ; sur la bande de chaque case, le début d\'un mot ; sur chaque morceau, la fin d\'un mot', 45],
  morceau: [[-0.75, 0.45, 0.35, -0.92, 0.0, 0.05], 'Un morceau du plan : sa part du dessin, ses bords déchirés, la fin d\'un mot sur son bord gauche', 40],
  lucarne: [[0.35, 0.85, -0.05, -1.4, 0.65, -0.6], 'La lucarne d\'où Lola se penche ; dehors, la colline', 50],
  cachette: [[-0.1, 0.95, -0.35, 0.25, 1.3, -1.55], 'L\'entrait du fond, où Lola a trouvé l\'enveloppe coincée dans les poutres', 50],
}
function cadrer(nom: string): void {
  const [v, quoi, fov] = VUES[nom] ?? VUES.large
  cam.ouvrir(fov ?? 50)
  R.cadrer(v)
  $('#quoi').textContent = quoi
  document.querySelectorAll<HTMLButtonElement>('[data-vue]').forEach((x) => x.classList.toggle('actif', x.dataset.vue === nom))
}
document.querySelectorAll<HTMLButtonElement>('[data-vue]').forEach((b) => (b.onclick = () => cadrer(b.dataset.vue!)))

// ─── Les mots d'exemple (PAS ceux des fiches) et le plan recollé ───────────────────────────────────
// Les mots proposés par le moteur (lot M : débuts sur les bandes du cadre, fins sur les morceaux ; à relire par Jérémie).
const DEBUTS = ['mou', 'ri', 'pas', 'bar', 'grot', 'che']
const FINS = ['lin', 'viere', 'se', 'rage', 'tes', 'min']
const EXEMPLE: [string, string, string][] = [
  ...DEBUTS.map((t, i) => ['cadre', `place.${i + 1}`, t] as [string, string, string]),
  ...FINS.map((t, i) => [`morceau.${i + 1}`, 'fin', t] as [string, string, string]),
]
const PAPIER: Style = { matiere: 'papier', ecriture: 'imprimerie' }
const BOIS: Style = { matiere: 'bois', ecriture: 'imprimerie' }
let mots: Mesh[] = []
function voirMots(on: boolean): void {
  for (const m of mots) m.removeFromParent()
  mots = on ? EXEMPLE.map(([id, nom, texte]) => ecrire(R.renderer, M(id)!, nom, texte, id === 'cadre' ? BOIS : PAPIER, 1)) : []
  $('#mots').classList.toggle('actif', on)
}
const departs = new Map<string, { p: Vector3; lacet: number }>()
for (let k = 1; k <= 6; k++) { const o = M(`morceau.${k}`)!; departs.set(o.id, { p: o.position.clone(), lacet: o.racine.rotation.y }) }
let pose = false
function recoller(on: boolean): void {
  pose = on
  const cadre = M('cadre')!
  cadre.racine.updateMatrixWorld(true)
  for (let k = 1; k <= 6; k++) {
    const o = M(`morceau.${k}`)!
    if (on) {
      const p = cadre.fiche.prises.find((x) => x.nom === `place.${k}`)!
      o.position.copy(cadre.racine.localToWorld(new Vector3(...(p.centre as [number, number, number]))))
      o.racine.rotation.y = cadre.racine.rotation.y
    } else {
      const d = departs.get(o.id)!
      o.position.copy(d.p)
      o.racine.rotation.y = d.lacet
    }
  }
  $('#pose').classList.toggle('actif', on)
}
$('#mots').onclick = () => voirMots(mots.length === 0)
$('#pose').onclick = () => recoller(!pose)
$<HTMLButtonElement>('[data-voir="persos"]').classList.add('actif')
$<HTMLButtonElement>('[data-voir="persos"]').onclick = (e) => {
  const on = !T.persos.get('plume')!.racine.visible
  for (const p of T.persos.values()) p.racine.visible = on
  ;(e.target as HTMLElement).classList.toggle('actif', on)
}
$('#chiffres').onclick = () => { $('#mesures').hidden = !$('#mesures').hidden }
type FicheO = { nom: string; mesures: { triangles: number; glb: number; png: number }; controle: { erreurs: unknown[] } }
const noms = [...new Set(DECOR.map((d) => d.objet))]
const lignes = noms.map((id) => { const fi = FICHES[`../modele/objets/${id}.json`] as FicheO; return [fi, fi.mesures.glb + fi.mesures.png] as const })
$('#mesures').innerHTML = `<p><b>Le grenier du moulin</b></p>
  <table><tr><th>Objet</th><th>Triangles</th><th>Poids</th><th>Fabrication</th></tr>
  ${lignes.map(([fi, o]) => `<tr><td>${fi.nom}</td><td>${fi.mesures.triangles}</td><td>${Math.round(o / 1024)} ko</td><td>${fi.controle.erreurs.length ? 'à reprendre' : 'propre'}</td></tr>`).join('')}</table>
  <p>Aucun mot n'est peint : débuts et fins de mots sont des étiquettes vierges remplies par le jeu (ici, les mots proposés par le moteur, à relire).</p>`

// ─── La boucle ───────────────────────────────────────────────────────────────────────────────────
let avant = 0
function poser(t: number): void {
  for (const p of T.persos.values()) { p.mouvoir(t); p.poserPieds(); p.racine.updateMatrixWorld(true) }
  monde.image(t)
  farces.image(t, Math.min(0.2, Math.max(0, t - avant)))
  avant = t
}
// Toucher le bric-à-brac : chaque chose fait sa farce (src/grenier-farces.ts) ; à la souris, elle s'éclaire un peu.
const rayon = new Raycaster()
const canvas = $<HTMLCanvasElement>('#vue')
const versRayon = (e: PointerEvent) => { const r = canvas.getBoundingClientRect(); rayon.setFromCamera(new Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1), R.camera) }
canvas.addEventListener('pointermove', (e) => { if (e.pointerType !== 'mouse') return; versRayon(e); canvas.style.cursor = farces.survoler(rayon) ? 'pointer' : '' })
canvas.addEventListener('pointerup', (e) => { versRayon(e); const f = farces.toucher(rayon); if (f) $('#quoi').textContent = `Pour le plaisir : ${f}` })
cadrer(params.get('vue') ?? 'large')
if (params.has('mots')) voirMots(true)
const debut = performance.now()
R.renderer.setAnimationLoop(() => {
  const t = Math.max(0, (performance.now() - debut) / 1000)
  poser(t)
  R.renderer.render(R.monde, R.camera)
})

declare global { interface Window { essai: unknown } }
window.essai = {
  voir(x: number, v: string) { R.renderer.setAnimationLoop(null); cadrer(v || 'large'); for (let i = 0; i < 40; i++) monde.image(x); poser(x); R.renderer.render(R.monde, R.camera) },
  camera(px: number, py: number, pz: number, tx: number, ty: number, tz: number) { R.cadrer([px, py, pz, tx, ty, tz]); R.renderer.render(R.monde, R.camera) },
  option(o: string, on: boolean) { if (o === 'mots') voirMots(on); if (o === 'pose') recoller(on); if (o === 'persos') for (const p of T.persos.values()) p.racine.visible = on },
  regler() {},
  /** Les farces : joue celle-ci, puis avance l'horloge de `x` secondes (image figée, pour les vues de contrôle). */
  farce(nom: string, x: number, v: string) { R.renderer.setAnimationLoop(null); cadrer(v || 'large'); for (let i = 0; i < 40; i++) poser(0); farces.jouer(nom); for (let t = 0; t <= x; t += 1 / 30) poser(t); R.renderer.render(R.monde, R.camera) },
  noms: () => farces.noms,
  milieu: (nom: string) => farces.milieu(nom).toArray(),
}
