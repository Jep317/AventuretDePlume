// La hutte et le barrage des castors (lot PD du pont, tableau T3 et la réconciliation à venir au lot PF) :
// le décor (scene/hutte.decor.json, objets hutte_*), la souche où se déroule le vieux plan (scene/hutte.json),
// l'eau qui coule (src/eau.ts) et les cinq états du barrage des fiches (src/barrage.ts), la passerelle des
// castors. Plume est là pour l'échelle ; Firmin et les castors viendront du lot PB (« Places » montre où).
// Aucun texte n'est peint : les étiquettes des fagots et le texte du vieux plan viennent des fiches (pont.ts).
import { CircleGeometry, Color, Fog, Group, Mesh, MeshBasicMaterial, Vector3, type DirectionalLight } from 'three'
import { indexOf } from '../../../src/adventure/noyau/etat'
import { AVENTURE } from '../../../src/adventure/histoire'
import andika from '../../../node_modules/@fontsource/andika/files/andika-latin-400-normal.woff2?inline'
import { Barrage, ETATS_BARRAGE, type EtatBarrage } from './barrage'
import { Camera } from './camera'
import { ajouter, animer, lire, placer } from './decor'
import { Eau } from './eau'
import { solDetaille } from './hutte-monde'
import { plaque, poser as poserPlaque } from './etiquette'
import { octets, rendu } from './rendu'
import { Tableau, type DefTableau, type Ressources } from './tableau'
import './page.css'

const GLB = import.meta.glob(['../modele/plume/plume.glb', '../modele/objets/{hutte,vieux_plan,village_arbre,place_papillon}.glb', '../modele/objets/hutte_*.glb'], { query: '?inline', import: 'default', eager: true }) as Record<string, string>
const PNG = import.meta.glob(['../modele/plume/plume.png', '../modele/objets/{hutte,vieux_plan,village_arbre,place_papillon}.png', '../modele/objets/hutte_*.png'], { query: '?inline', import: 'default', eager: true }) as Record<string, string>
const FICHES = import.meta.glob(['../modele/plume/plume.json', '../modele/objets/{hutte,vieux_plan,village_arbre,place_papillon}.json', '../modele/objets/hutte_*.json'], { import: 'default', eager: true }) as Record<string, unknown>
const DECOR = lire((await import('../scene/hutte.decor.json')).default)
const DEF = ajouter((await import('../scene/hutte.json')).default as unknown as DefTableau, DECOR)
const res: Ressources = { glb: async (c) => octets(GLB['../modele/' + c]), fiche: async (c) => FICHES['../modele/' + c] }
const $ = <T extends HTMLElement>(s: string) => document.querySelector<T>(s)!
const params = new URLSearchParams(location.hash.slice(1))

const f = new FontFace('Andika', octets(andika))
await f.load()
;(document.fonts as unknown as { add(f: FontFace): void }).add(f)

// ─── Dehors : un ciel clair, le lointain dans la brume, un soleil qui couvre tout le lieu ─────────
const R = rendu($<HTMLCanvasElement>('#vue'), true)
R.monde.background = new Color('#CFE7F3')
R.monde.fog = new Fog('#CFE7F3', 22, 85)
R.camera.far = 140
R.camera.updateProjectionMatrix()
R.orbit.maxDistance = 30
R.monde.traverse((o) => {
  const l = o as DirectionalLight
  if (l.isDirectionalLight && l.castShadow) {
    l.position.set(-7, 10, 6)
    Object.assign(l.shadow.camera, { left: -10, right: 10, top: 10, bottom: -10, near: 1, far: 40 })
    l.shadow.camera.updateProjectionMatrix()
  }
})
const T = await Tableau.monter(DEF, res)
const poses = placer(T, DECOR)
await R.habiller(T, (c) => PNG['../modele/' + c])
const cam = new Camera(R)
const plume = T.persos.get('plume')!
const barrage = new Barrage(T, R.monde)
R.monde.add(solDetaille())       // les petits détails du sol (charte, README § 9), comme dans les pages jouables
// La petite cascade du fond, qui tombe du rocher dans le lac (hutte_lointain) : elle suit le niveau du lac.
const cascade = new Eau([new Vector3()], { genre: 'chute', largeur: 1.1, travers: new Vector3(1, 0, 0), vitesse: 1.8, motif: 0.9 })
const pied = new Eau([new Vector3()], { genre: 'ecume', largeur: 1.4, travers: new Vector3(1, 0, 0) })
R.monde.add(cascade.mesh, pied.mesh)
function poserCascade(): void {
  const n = barrage.niveauLac
  cascade.poser([new Vector3(1.4, 2.45, -19.2), new Vector3(1.4, 2.4, -18.75), new Vector3(1.4, 1.2, -18.45), new Vector3(1.4, n, -18.2)])
  pied.poser([new Vector3(1.4, n + 0.01, -18.3), new Vector3(1.4, n + 0.01, -17.0)])
}

// ─── Les écritures : elles viennent des fiches (pont.ts), jamais de l'atelier ─────────────────────
// Les fagots : le défi liste-des-fagots dit les six fagots par leur identifiant (« saule-1 ») ; l'étiquette porte le bois.
const DEFIS = indexOf(AVENTURE).defis
const fagots = DEFIS.get('liste-des-fagots')!.attendu as { parmi: string[] }
for (const id of fagots.parmi) {
  const o = T.meubles.get(`fagot.${id}`)
  const e = o?.fiche.etiquettes?.find((x) => x.nom === 'nom')
  if (o && e) o.racine.add(poserPlaque(plaque(R.renderer, id.replace(/-\d+$/, ''), 'Andika', e.largeur, e.hauteur, '#2A1E14', null), e))
}
// Le vieux plan : le texte du défi vieux-plan (P1, P3 ou P5), en lettres d'imprimerie, sous le dessin.
const plan = T.objets.get('plan')!
const defiPlan = DEFIS.get('vieux-plan')!
const VERSIONS = (['P1', 'P3', 'P5'] as const).filter((v) => defiPlan.versions[v]?.texte)
let version = Math.max(0, VERSIONS.indexOf((params.get('version') ?? 'P1') as 'P1'))
let ecrit: Mesh | null = null
function ecrire(): void {
  if (ecrit) plan.racine.remove(ecrit)
  const e = plan.fiche.etiquettes!.find((x) => x.nom === 'texte')!
  ecrit = poserPlaque(plaque(R.renderer, defiPlan.versions[VERSIONS[version]]!.texte!, 'Andika', e.largeur, e.hauteur, '#4A2E18', null, 5), e)
  plan.racine.add(ecrit)
  $('#texte').textContent = `Texte ${VERSIONS[version]}`
}
ecrire()

// ─── Les places (déclarées par les berges, hutte_rive.py) : Firmin et les castors viendront du lot PB ──
const places = new Group()
places.visible = false
R.monde.add(places)
const COULEURS: Record<string, string> = { plume: '#2F6FD0', firmin: '#D0462F', plan: '#E0A030' }
const rive = [...T.meubles.values()].find((o) => o.fiche.id === 'hutte_rive')!
for (const [nom, pl] of Object.entries(rive.fiche.places ?? {})) {
  const m = new Mesh(new CircleGeometry(0.22, 24), new MeshBasicMaterial({ color: COULEURS[nom] ?? '#888', transparent: true, opacity: 0.6, depthWrite: false }))
  m.rotation.x = -Math.PI / 2
  m.position.set(pl.en[0], 0.02, pl.en[1])
  places.add(m)
}

// ─── Les états : ceux du barrage (fiches), la passerelle ──────────────────────────────────────────
const NOMS_ETATS: Record<EtatBarrage, string> = { ouvert: 'Ouvert', 'cran-1': '1 cran', 'cran-2': '2 crans', ferme: 'Fermé', 'avec-passe': 'Avec passe', 'bas-avec-passe': 'Bas, passe' }
$('#etats').innerHTML = ETATS_BARRAGE.map((e) => `<button data-etat="${e}">${NOMS_ETATS[e]}</button>`).join('')
const passerelle = T.meubles.get('passerelle')!
function etat(e: EtatBarrage): void {
  barrage.montrer(e)
  poserCascade()
  document.querySelectorAll<HTMLButtonElement>('[data-etat]').forEach((b) => b.classList.toggle('actif', b.dataset.etat === e))
}
function voirPasserelle(oui: boolean): void {
  passerelle.racine.visible = oui
  $<HTMLButtonElement>('[data-voir="passerelle"]').classList.toggle('actif', oui)
}

// ─── Les caméras ─────────────────────────────────────────────────────────────
const VUES: Record<string, [number[], string, number?]> = {
  large: [[-2.6, 3.3, 8.4, 0.6, -0.5, -3.8], 'La hutte et le barrage des castors, vus de la rive ouest', 50],
  barrage: [[-1.6, 1.0, 1.2, 0.2, -0.45, -2.6], 'Le barrage : le seuil de pierres, les pieux, les crans de fagots, la chute', 50],
  fagots: [[-3.75, 1.0, 1.75, -4.45, 0.25, 0.1], 'Le tas de six fagots : seule l\'étiquette dit leur bois', 45],
  plan: [[-4.55, 1.25, -0.55, -5.05, 0.42, -1.45], 'La souche où l\'on déroule le vieux plan du moulin', 45],
  hutte: [[0.6, 1.4, -1.6, 3.4, 0.1, -6.9], 'La hutte des castors, au milieu de leur lac', 50],
  passerelle: [[-4.2, 1.6, 7.6, 0.2, -0.3, 3.2], 'La passerelle des castors, un peu en aval', 50],
  loin: [[-1.2, 2.2, 1.0, 3.0, 1.6, -30], 'En amont : le lac, la cascade, les collines, la montagne au loin', 55],
}
function cadrer(nom: string): void {
  const [v, quoi, fov] = VUES[nom] ?? VUES.large
  cam.ouvrir(fov ?? 45)
  R.cadrer(v)
  $('#quoi').textContent = quoi
  document.querySelectorAll<HTMLButtonElement>('[data-vue]').forEach((x) => x.classList.toggle('actif', x.dataset.vue === nom))
}

// ─── La nature vit : libellules au ras de l'eau (elles filent, s'arrêtent, repartent), papillons sur les fleurs ──
function vivre(t: number): void {
  for (const [i, p] of poses.entries()) {
    const id = p.d.id ?? '', o = p.o, [x, z] = p.d.en, ph = i * 1.37
    if (id.startsWith('libellule.')) {
      const eau = z < -2.6 ? barrage.niveauLac : barrage.niveauAval
      // un vol par à-coups : la phase avance vite, puis presque pas (la libellule fait du surplace)
      const u = t * 0.5 + ph, a = (Math.floor(u) + Math.min(1, (u % 1) * 2.5)) * 1.9
      o.position.set(x + Math.cos(a) * 0.9, eau + (p.d.y ?? 0.3) + Math.sin(t * 3.1 + ph) * 0.03, z + Math.sin(a * 1.3) * 0.7)
      o.racine.rotation.set(0, -a - Math.PI / 2, 0)
      o.racine.scale.set(1, 1, 0.35 + 0.65 * Math.abs(Math.sin(t * 40 + ph)))
    } else if (id.startsWith('papillon.')) {
      const a = t * 0.7 + ph
      o.position.set(x + Math.cos(a) * 0.5, (p.d.y ?? 0.6) + Math.sin(t * 2.3 + ph) * 0.12, z + Math.sin(a * 1.3) * 0.4)
      o.racine.rotation.set(0, -a - Math.PI / 2, 0)
      o.racine.scale.set(1, 1, 0.25 + 0.75 * Math.abs(Math.sin(t * 14 + ph)))
    }
  }
}

function poser(t: number): void {
  plume.mouvoir(t)
  plume.poserPieds()
  plume.racine.updateMatrixWorld(true)
  animer(poses, t)
  vivre(t)
  barrage.couler(t)
  cascade.couler(t)
  pied.couler(t)
}

document.querySelectorAll<HTMLButtonElement>('[data-vue]').forEach((b) => (b.onclick = () => cadrer(b.dataset.vue!)))
document.querySelectorAll<HTMLButtonElement>('[data-etat]').forEach((b) => (b.onclick = () => etat(b.dataset.etat as EtatBarrage)))
$<HTMLButtonElement>('[data-voir="passerelle"]').onclick = () => voirPasserelle(!passerelle.racine.visible)
$<HTMLButtonElement>('[data-voir="plume"]').classList.add('actif')
$<HTMLButtonElement>('[data-voir="plume"]').onclick = (e) => { plume.racine.visible = !plume.racine.visible; (e.target as HTMLElement).classList.toggle('actif', plume.racine.visible) }
$<HTMLButtonElement>('[data-voir="places"]').onclick = (e) => { places.visible = !places.visible; (e.target as HTMLElement).classList.toggle('actif', places.visible) }
$('#texte').onclick = () => { version = (version + 1) % VERSIONS.length; ecrire() }
$('#chiffres').onclick = () => { $('#mesures').hidden = !$('#mesures').hidden }
type FicheO = { nom: string; mesures: { triangles: number; glb: number; png: number }; controle: { erreurs: unknown[] } }
const noms = ['hutte_souche', 'vieux_plan', ...new Set(DECOR.map((d) => d.objet))]
const lignes = noms.map((id) => { const fi = FICHES[`../modele/objets/${id}.json`] as FicheO; return [fi, fi.mesures.glb + fi.mesures.png] as const })
$('#mesures').innerHTML = `
  <p><b>La hutte et le barrage des castors</b></p>
  <table><tr><th>Objet</th><th>Triangles</th><th>Poids</th><th>Fabrication</th></tr>
  ${lignes.map(([fi, o]) => `<tr><td>${fi.nom}</td><td>${fi.mesures.triangles}</td><td>${Math.round(o / 1024)} ko</td><td>${fi.controle.erreurs.length ? 'à reprendre' : 'propre'}</td></tr>`).join('')}</table>
  <p>Places : <span style="color:#2F6FD0">Plume</span> près des fagots, <span style="color:#D0462F">Firmin</span> au bout du barrage, <span style="color:#E0A030">le plan</span> devant la souche. Les étiquettes des fagots et le texte du plan viennent des fiches.</p>`

etat((params.get('etat') as EtatBarrage) ?? 'ouvert')
voirPasserelle(params.get('passerelle') === '1')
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
  camera(px: number, py: number, pz: number, tx: number, ty: number, tz: number) { R.cadrer([px, py, pz, tx, ty, tz]); R.renderer.render(R.monde, R.camera) },
  option(o: string, on: boolean) { if (o === 'places') places.visible = on; if (o === 'passerelle') voirPasserelle(on); if (o === 'plume') plume.racine.visible = on },
  etat,
  barrage,
  regler() {},
}
