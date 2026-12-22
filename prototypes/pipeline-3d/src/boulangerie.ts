// La boulangerie de Rosalie, vue de la rue (lot I de la tournée, tableau T4 à venir) : la maison
// (boulangerie.py) posée par scene/boulangerie.json avec la lettre sur le rebord de la fenêtre de la
// cuisine, et la rue autour (boulangerie_*.py et objets du quai réutilisés, scene/boulangerie.decor.json).
// Plume est là pour l'échelle ; Rosalie n'existe pas encore (lot G) : « Places » montre où elle se tiendra.
// Le nom de la boutique n'est pas peint : le bandeau est une étiquette vierge (« enseigne ») que le jeu remplira.
import { CircleGeometry, Color, Fog, Group, Mesh, MeshBasicMaterial, Vector3 } from 'three'
import { Camera } from './camera'
import { separerArbres } from './arbres'
import { ajouter, animer, lire, placer } from './decor'
import { octets, rendu } from './rendu'
import { Tableau, type DefTableau, type Ressources } from './tableau'
import './page.css'

const GLB = import.meta.glob(['../modele/plume/plume.glb', '../modele/objets/{boulangerie,lettre}.glb', '../modele/objets/{boulangerie,ile}_*.glb', '../modele/objets/quai_{pot_fleurs,reverbere,banc,tonneau,panier_poissons}.glb'], { query: '?inline', import: 'default', eager: true }) as Record<string, string>
const PNG = import.meta.glob(['../modele/plume/plume.png', '../modele/objets/{boulangerie,lettre}.png', '../modele/objets/{boulangerie,ile}_*.png', '../modele/objets/quai_{pot_fleurs,reverbere,banc,tonneau,panier_poissons}.png'], { query: '?inline', import: 'default', eager: true }) as Record<string, string>
const FICHES = import.meta.glob(['../modele/plume/plume.json', '../modele/objets/{boulangerie,lettre}.json', '../modele/objets/{boulangerie,ile}_*.json', '../modele/objets/quai_{pot_fleurs,reverbere,banc,tonneau,panier_poissons}.json'], { import: 'default', eager: true }) as Record<string, unknown>
const DECOR = lire((await import('../scene/boulangerie.decor.json')).default)
const DEF = ajouter((await import('../scene/boulangerie.json')).default as unknown as DefTableau, DECOR)
const res: Ressources = { glb: async (c) => octets(GLB['../modele/' + c]), fiche: async (c) => FICHES['../modele/' + c] }
const $ = <T extends HTMLElement>(s: string) => document.querySelector<T>(s)!
const params = new URLSearchParams(location.hash.slice(1))

// ─── Dehors : le ciel, un lointain doux ──────────────────────────────────────────────────────────
const R = rendu($<HTMLCanvasElement>('#vue'), true)
R.monde.background = new Color('#CFE7F3')
R.monde.fog = new Fog('#CFE7F3', 14, 45)
R.camera.far = 80
R.camera.updateProjectionMatrix()
R.orbit.maxDistance = 25
const T = await Tableau.monter(DEF, res)
const poses = placer(T, DECOR)
await R.habiller(T, (c) => PNG['../modele/' + c])
separerArbres(R.monde)          // aucun arbre dans un autre
const cam = new Camera(R)
const maison = T.meubles.get('boulangerie')!
const plume = T.persos.get('plume')!

// ─── Les places déclarées par la maison (Rosalie viendra avec le lot G) ─────────────────────────
const places = new Group()
places.visible = false
R.monde.add(places)
const COULEURS: Record<string, string> = { rosalie: '#D0462F', seuil: '#E0A030', plume: '#2F6FD0' }
for (const [nom, pl] of Object.entries(maison.fiche.places ?? {})) {
  const m = new Mesh(new CircleGeometry(0.2, 24), new MeshBasicMaterial({ color: COULEURS[nom] ?? '#888', transparent: true, opacity: 0.55, depthWrite: false }))
  m.rotation.x = -Math.PI / 2
  m.position.copy(new Vector3(pl.en[0], 0.02, pl.en[1]).applyQuaternion(maison.tour).add(maison.position))
  places.add(m)
}

// ─── Les caméras ─────────────────────────────────────────────────────────────
const VUES: Record<string, [number[], string, number?]> = {
  large: [[0.15, 1.45, 5.6, 0.05, 1.2, -0.2], 'La boulangerie de Rosalie, vue de la rue', 50],
  rue: [[3.6, 1.6, 6.2, -1.0, 1.1, -0.3], 'La rue : les maisons voisines, l\'étal, le réverbère', 55],
  vitrine: [[0.1, 1.25, 1.6, 0.0, 1.0, -1.1], 'La vitrine : les gâteaux, le comptoir, les pains, la place de Rosalie', 45],
  rebord: [[-1.75, 1.3, 1.35, -1.12, 0.8, 0.05], 'La fenêtre de la cuisine : la tarte qui refroidit, la lettre sur le rebord', 40],
  porte: [[1.9, 1.3, 2.4, 1.15, 1.0, 0.0], 'La porte vitrée, la clochette, l\'enseigne au pain', 45],
}
function cadrer(nom: string): void {
  const [v, quoi, fov] = VUES[nom] ?? VUES.large
  cam.ouvrir(fov ?? 40)
  R.cadrer(v)
  $('#quoi').textContent = quoi
  document.querySelectorAll<HTMLButtonElement>('[data-vue]').forEach((x) => x.classList.toggle('actif', x.dataset.vue === nom))
}

function poser(t: number): void {
  plume.mouvoir(t)
  plume.poserPieds()
  plume.racine.updateMatrixWorld(true)
  animer(poses, t)
}

document.querySelectorAll<HTMLButtonElement>('[data-vue]').forEach((b) => (b.onclick = () => cadrer(b.dataset.vue!)))
$<HTMLButtonElement>('[data-voir="plume"]').classList.add('actif')
$<HTMLButtonElement>('[data-voir="plume"]').onclick = (e) => { plume.racine.visible = !plume.racine.visible; (e.target as HTMLElement).classList.toggle('actif', plume.racine.visible) }
$<HTMLButtonElement>('[data-voir="places"]').onclick = (e) => { places.visible = !places.visible; (e.target as HTMLElement).classList.toggle('actif', places.visible) }
$('#chiffres').onclick = () => { $('#mesures').hidden = !$('#mesures').hidden }
type FicheO = { nom: string; mesures: { triangles: number; glb: number; png: number }; controle: { erreurs: unknown[] } }
const noms = ['boulangerie', 'lettre', ...new Set(DECOR.map((d) => d.objet))]
const lignes = noms.map((id) => { const fi = FICHES[`../modele/objets/${id}.json`] as FicheO; return [fi, fi.mesures.glb + fi.mesures.png] as const })
$('#mesures').innerHTML = `
  <p><b>La boulangerie de Rosalie</b> (vue de la rue)</p>
  <table><tr><th>Objet</th><th>Triangles</th><th>Poids</th><th>Fabrication</th></tr>
  ${lignes.map(([fi, o]) => `<tr><td>${fi.nom}</td><td>${fi.mesures.triangles}</td><td>${Math.round(o / 1024)} ko</td><td>${fi.controle.erreurs.length ? 'à reprendre' : 'propre'}</td></tr>`).join('')}</table>
  <p>Places : <span style="color:#D0462F">Rosalie</span> derrière le comptoir, <span style="color:#E0A030">le seuil</span> devant la porte, <span style="color:#2F6FD0">Plume</span> devant le rebord. Le bandeau au-dessus de la vitrine est vierge : le jeu y écrira le nom.</p>`

cadrer(params.get('vue') ?? 'large')
const debut = performance.now()
R.renderer.setAnimationLoop(() => {
  poser(Math.max(0, (performance.now() - debut) / 1000))
  R.renderer.render(R.monde, R.camera)
})

// Pour les captures (outils/vues.cjs).
declare global { interface Window { essai: unknown } }
window.essai = {
  voir(x: number, vue: string) { R.renderer.setAnimationLoop(null); if (vue) cadrer(vue); poser(x); R.renderer.render(R.monde, R.camera) },
  camera(px: number, py: number, pz: number, tx: number, ty: number, tz: number) { R.cadrer([px, py, pz, tx, ty, tz]); R.renderer.render(R.monde, R.camera) },
  option(o: string, on: boolean) { if (o === 'places') places.visible = on },
  regler() {},
}
