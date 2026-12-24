// La halte de la rive est et la lisière de la forêt (lot RE de la rive est, 21/12), en décor seulement : le lieu
// riviere.rive-est (où Plume arrive la première fois, d'où qu'elle vienne) et, dans le même repère, foret.lisiere.
// Le décor : scene/halte.decor.json (objets halte_* et lisiere_*), le relief : src/halte-relief.ts, l'eau :
// src/eau.ts (la rivière en bas, le ruisseau de la clairière), le geste commun « regarder au loin » :
// src/regarder.ts (la longue-vue). Plume est là pour l'échelle. Aucun texte n'est peint : les étiquettes sont
// vierges ; « Écrits d'essai » y pose les mots PROPOSÉS par la préparation (plume-rive-est-prepa), pas encore
// dans les fiches ni relus (ils viendront du moteur, lot RM).
import andika from '../../../node_modules/@fontsource/andika/files/andika-latin-400-normal.woff2?inline'
import attachee from '../../../node_modules/@fontsource/playwrite-fr-trad/files/playwrite-fr-trad-latin-400-normal.woff2?inline'
import { BoxGeometry, BufferGeometry, Group, Line, LineBasicMaterial, Mesh, MeshBasicMaterial, Vector3 } from 'three'
import { Camera } from './camera'
import { ecrire, type Style } from './lire'
import { CHEMINS, hauteur } from './halte-relief'
import { DECOR, ETATS, monterHalte, type Cible, type EtatBarometre } from './halte-monde'
import { LongueVue, viser } from './regarder'
import { octets, rendu } from './rendu'
import type { Ressources } from './tableau'
import './page.css'
import './halte.css'

const GLB = import.meta.glob(['../modele/plume/plume.glb', '../modele/objets/{halte_*,murmures_rondins,lisiere_*,voie_ferree,petit_train,place_banc,hutte_fougere,hutte_buisson,hutte_fleurs,place_papillon,arbre_sapin,village_arbre}.glb', '../modele/objets/nature_{nid,hirondelle,hirondelle_aile,coccinelle,coccinelle_elytre_g,coccinelle_elytre_d,herisson,glands,gland,champignons}.glb'], { query: '?inline', import: 'default', eager: true }) as Record<string, string>
const PNG = import.meta.glob(['../modele/plume/plume.png', '../modele/objets/{halte_*,murmures_rondins,lisiere_*,voie_ferree,petit_train,place_banc,hutte_fougere,hutte_buisson,hutte_fleurs,place_papillon,arbre_sapin,village_arbre}.png', '../modele/objets/nature_{nid,hirondelle,hirondelle_aile,coccinelle,coccinelle_elytre_g,coccinelle_elytre_d,herisson,glands,gland,champignons}.png'], { query: '?inline', import: 'default', eager: true }) as Record<string, string>
const FICHES = import.meta.glob(['../modele/plume/plume.json', '../modele/objets/{halte_*,murmures_rondins,lisiere_*,voie_ferree,petit_train,place_banc,hutte_fougere,hutte_buisson,hutte_fleurs,place_papillon,arbre_sapin,village_arbre}.json', '../modele/objets/nature_{nid,hirondelle,hirondelle_aile,coccinelle,coccinelle_elytre_g,coccinelle_elytre_d,herisson,glands,gland,champignons}.json'], { import: 'default', eager: true }) as Record<string, unknown>
import LIEU_HALTE from '../scene/halte.lieu.json'
import LIEU_LISIERE from '../scene/lisiere.lieu.json'
const res: Ressources = { glb: async (c) => octets(GLB['../modele/' + c]), fiche: async (c) => FICHES['../modele/' + c] }
const $ = <T extends HTMLElement>(s: string) => document.querySelector<T>(s)!
const params = new URLSearchParams(location.hash.slice(1))

for (const [nom, url] of [['Andika', andika], ['Playwrite FR Trad', attachee]] as const) {
  const f = new FontFace(nom, octets(url))
  await f.load()
  ;(document.fonts as unknown as { add(f: FontFace): void }).add(f)
}

// ─── Le monde (commun avec la rive est jouable : halte-monde.ts) ───────────────────────────────────
const R = rendu($<HTMLCanvasElement>('#vue'), true)
const cam = new Camera(R)
const W = await monterHalte(R, res, (c) => PNG['../modele/' + c])
const { M } = W
const plume = W.T.persos.get('plume')!
const lanterne = M('lanterne')

// ─── Les écrits : étiquettes vierges ; « Écrits d'essai » y pose les mots PROPOSÉS (non relus) ──────
const ESSAI: [string, string, string, Style][] = [
  ['poteau', 'foret', 'forêt', { matiere: 'bois', ecriture: 'imprimerie' }],
  ['poteau', 'alpage', 'alpage', { matiere: 'bois', ecriture: 'imprimerie' }],
  ['poteau', 'montagne', 'montagne', { matiere: 'bois', ecriture: 'imprimerie' }],
  ['poteau', 'observatoire', 'observatoire', { matiere: 'bois', ecriture: 'imprimerie' }],
  ['station', 'mot.tempete', 'tempête', { matiere: 'pierre', ecriture: 'imprimerie' }],
  ['station', 'mot.pluie', 'pluie', { matiere: 'pierre', ecriture: 'imprimerie' }],
  ['station', 'mot.variable', 'variable', { matiere: 'pierre', ecriture: 'imprimerie' }],
  ['station', 'mot.beau', 'beau temps', { matiere: 'pierre', ecriture: 'imprimerie' }],
  ['station', 'mot', 'Si l\'aiguille montre « tempête », préviens Margot !', { matiere: 'papier', ecriture: 'attachee' }],
  ['butoir', 'panneau', 'Fin de la ligne. La suite, à pied !', { matiere: 'bois', ecriture: 'imprimerie' }],
]
const ecrits: Mesh[] = []
function voirEcrits(oui: boolean): void {
  for (const m of ecrits.splice(0)) m.parent?.remove(m)
  if (oui) for (const [id, nom, texte, s] of ESSAI) {
    const o = M(id)
    const noms = o.fiche.etiquettes!.map((e) => e.nom).filter((n, _, t) => n === nom || (n.startsWith(nom + '.') && !t.includes(nom)))
    for (const n of noms) ecrits.push(ecrire(R.renderer, o, n, texte, s, nom === 'mot' ? 4 : nom === 'panneau' ? 2 : 1))
  }
  $('#ecrits').classList.toggle('actif', oui)
}

// ─── Le baromètre : l'aiguille sur l'un des quatre mots (les états de la station) ─────────────────
type Etat = EtatBarometre
const NOMS_ETATS: Record<Etat, string> = { beau: 'Beau', variable: 'Variable', pluie: 'Pluie', tempete: 'Tempête' }
function mettre(e: Etat, toutDeSuite = false): void {
  W.barometre(e, toutDeSuite)
  document.querySelectorAll<HTMLButtonElement>('[data-etat]').forEach((b) => b.classList.toggle('actif', b.dataset.etat === e))
}
$('#etats').innerHTML = (Object.keys(NOMS_ETATS) as Etat[]).map((e) => `<button data-etat="${e}">${NOMS_ETATS[e]}</button>`).join('')
document.querySelectorAll<HTMLButtonElement>('[data-etat]').forEach((b) => (b.onclick = () => mettre(b.dataset.etat as Etat)))

// ─── La longue-vue (geste commun « regarder au loin ») ────────────────────────────────────────────
const lv = new LongueVue(cam, $('#voile'))
const tube = W.tube
const QUOI: Record<Cible, string> = {
  lanterne: 'À la longue-vue : la Grande Lanterne, tout là-haut ; son cristal est fendu, il brille mal',
  alpage: 'À la longue-vue : l\'alpage, son chalet et ses brebis',
  observatoire: 'À la longue-vue : l\'observatoire du professeur, sur sa colline',
}
const CIBLES = Object.fromEntries((Object.keys(QUOI) as Cible[]).map((k) => [k, [() => W.cible(k).p, W.cible(k).champ, QUOI[k]]])) as Record<string, [() => Vector3, number, string]>
const oculaire = () => W.oculaire()
const PLACE_LV: [number, number] = [0.35, -1.5]
let regardEnCours = false
async function regarderAuLoin(): Promise<void> {
  if (regardEnCours) return
  regardEnCours = true
  $('#regarder').classList.add('actif')
  plume.racine.position.set(PLACE_LV[0], 0.32, PLACE_LV[1])
  plume.racine.rotation.y = Math.PI
  let premier = true
  for (const nom of ['lanterne', 'alpage', 'observatoire']) {
    const [cible, champ, quoi] = CIBLES[nom]
    const c = cible()
    viser(tube, c)
    $('#quoi').textContent = quoi
    if (premier) await lv.regarder(oculaire(), c, champ)
    else await lv.balayer(c, champ)
    premier = false
    await attendre(2.6)
  }
  await lv.revenir()
  viser(tube, CIBLES.lanterne[0]())
  $('#quoi').textContent = ''
  $('#regarder').classList.remove('actif')
  regardEnCours = false
}
let horloge = 0
const attentes: [number, () => void][] = []
const attendre = (s: number) => new Promise<void>((r) => attentes.push([horloge + s, r]))

// ─── Les vues ────────────────────────────────────────────────────────────────────────────────────
const VUES: Record<string, [number[], string, number?]> = {
  large: [[-5.4, 2.4, 8.2, 2.2, 5.4, -10.0], 'La halte de la rive est : le quai, l\'abri, le butoir au bout des rails, le poteau à quatre bras, la longue-vue ; la montagne du Grand Sapin au fond', 55],
  quai: [[2.2, 1.3, 2.6, -1.8, 0.7, -2.0], 'Le quai de bois : l\'abri et son banc, la station du professeur, la longue-vue', 50],
  poteau: [[5.6, 1.5, 1.6, 2.6, 1.3, -2.6], 'Le poteau indicateur à quatre bras : la forêt, l\'alpage, la montagne, l\'observatoire (les noms viendront des fiches)', 45],
  station: [[-1.3, 0.95, -1.05, -1.3, 0.95, -2.3], 'La station du professeur : le baromètre à mots et, dessous, la boîte du mot', 45],
  longue: [[1.5, 1.0, -0.6, 0.2, 0.8, -3.4], 'La longue-vue, à la taille de Plume, tournée vers la montagne', 45],
  montagne: [[0.6, 1.0, 0.8, 0, 0, 0], 'Depuis la clairière : la montagne du Grand Sapin et, au sommet, la Grande Lanterne', 50],
  lisiere: [[10.2, 4.4, 3.6, 15.8, 3.0, -6.0], 'La lisière de la forêt : les grands chênes, la sortie du haut des grottes ; le chemin de la plage part à droite', 50],
  sortie: [[15.0, 3.6, -3.4, 15.3, 3.0, -6.6], 'La sortie du haut des grottes et son crochet de fer (la corde-guide y sera nouée)', 45],
  vallee: [[-6.5, 2.2, 3.5, -26, -5, 6], 'À l\'ouest : la voie descend vers le pont, le ruisseau passe sous la voie et tombe vers la vallée de la rivière', 50],
  loin: [[30, 30, 46, -2, 2, -14], 'La halte vue de haut : la clairière, la lisière, la vallée, la mer au sud, la montagne au nord', 50],
}
{ const v = VUES.montagne[0], l = lanterne.position; v.splice(3, 3, l.x * 0.6, l.y * 0.6, l.z * 0.6) }   // vers le sommet, un peu en dessous
const NOMS_VUES: Record<string, string> = { large: 'La halte', quai: 'Quai', poteau: 'Poteau', station: 'Baromètre', longue: 'Longue-vue', montagne: 'Montagne', lisiere: 'Lisière', sortie: 'Sortie des grottes', vallee: 'Vallée', loin: 'De haut' }
$('#vues').innerHTML = Object.keys(VUES).map((k) => `<button data-vue="${k}" title="${VUES[k][1]}">${NOMS_VUES[k]}</button>`).join('')
function cadrer(nom: string): void {
  const [v, quoi, fov] = VUES[nom] ?? VUES.large
  R.camera.fov = fov ?? 50
  R.camera.updateProjectionMatrix()
  cam.poser(v)
  $('#quoi').textContent = quoi
  document.querySelectorAll<HTMLButtonElement>('[data-vue]').forEach((x) => x.classList.toggle('actif', x.dataset.vue === nom))
}
document.querySelectorAll<HTMLButtonElement>('[data-vue]').forEach((b) => (b.onclick = () => { if (!regardEnCours) cadrer(b.dataset.vue!) }))

// ─── Ce qui se touchera (scene/halte.lieu.json, scene/lisiere.lieu.json) : zones, chemins, où Plume attend ──
const lieux = new Group()
lieux.visible = params.get('zones') === '1'
R.monde.add(lieux)
for (const [L, couleur] of [[LIEU_HALTE, '#2F6FD0'], [LIEU_LISIERE, '#D0462F']] as const) {
  for (const t of L.touchables as { zones?: { centre: number[]; taille: number[] }[]; chemin?: number[][] }[]) {
    for (const z of t.zones ?? []) {
      const m = new Mesh(new BoxGeometry(z.taille[0], 0.12, z.taille[2]), new MeshBasicMaterial({ color: couleur, transparent: true, opacity: 0.45, depthWrite: false }))
      m.position.set(z.centre[0], z.centre[1] + 0.04, z.centre[2])
      lieux.add(m)
    }
    if (t.chemin) lieux.add(new Line(new BufferGeometry().setFromPoints(t.chemin.map(([x, z]) => new Vector3(x, hauteur(x, z) + 0.12, z))), new LineBasicMaterial({ color: couleur })))
  }
  const [x, z] = L.plume
  const m = new Mesh(new BoxGeometry(0.3, 0.02, 0.3), new MeshBasicMaterial({ color: couleur }))
  m.position.set(x, hauteur(x, z) + 0.03, z)
  lieux.add(m)
}

// ─── Les boutons ─────────────────────────────────────────────────────────────────────────────────
const train = M('train').racine
train.visible = params.get('train') === '1'
$('#train').classList.toggle('actif', train.visible)
$('#train').onclick = (e) => { train.visible = !train.visible; (e.target as HTMLElement).classList.toggle('actif', train.visible) }
$('#plume').classList.add('actif')
$('#plume').onclick = (e) => { plume.racine.visible = !plume.racine.visible; (e.target as HTMLElement).classList.toggle('actif', plume.racine.visible) }
$('#ecrits').onclick = () => voirEcrits(!ecrits.length)
$('#zones').classList.toggle('actif', lieux.visible)
$('#zones').onclick = (e) => { lieux.visible = !lieux.visible; (e.target as HTMLElement).classList.toggle('actif', lieux.visible) }
$('#regarder').onclick = () => void regarderAuLoin()
$('#chiffres').onclick = () => { $('#mesures').hidden = !$('#mesures').hidden }
type FicheO = { nom: string; mesures: { triangles: number; glb: number; png: number }; controle: { erreurs: unknown[] } }
const noms = [...new Set(DECOR.map((d) => d.objet))]
$('#mesures').innerHTML = `<p><b>La halte de la rive est et la lisière</b></p><table><tr><th>Objet</th><th>Triangles</th><th>Poids</th><th>Fabrication</th></tr>
  ${noms.map((id) => { const fi = FICHES[`../modele/objets/${id}.json`] as FicheO; return `<tr><td>${fi.nom}</td><td>${fi.mesures.triangles}</td><td>${Math.round((fi.mesures.glb + fi.mesures.png) / 1024)} ko</td><td>${fi.controle.erreurs.length ? 'à reprendre' : 'propre'}</td></tr>` }).join('')}</table>
  <p>Les écrits (bras du poteau, mots du baromètre, mot du professeur, nom de la halte) sont des étiquettes vierges : « Écrits d'essai » y pose les mots proposés, pas encore relus.</p>`

// ─── La boucle ───────────────────────────────────────────────────────────────────────────────────
function poser(t: number, dt = 0): void {
  W.image(t, dt)
  plume.mouvoir(t)
  plume.poserPieds()
  plume.racine.updateMatrixWorld(true)
}
viser(tube, CIBLES.lanterne[0]())
mettre((params.get('etat') as Etat) ?? 'beau')
voirEcrits(params.get('ecrits') !== '0')
cadrer(params.get('vue') ?? 'large')
const debut = performance.now()
let avant = 0
R.renderer.setAnimationLoop(() => {
  const t = Math.max(0, (performance.now() - debut) / 1000), dt = Math.min(0.1, t - avant)
  avant = horloge = t
  for (const a of attentes.splice(0)) if (a[0] <= t) a[1](); else attentes.push(a)
  cam.image(dt)
  lv.image(dt)
  poser(t, dt)
  R.renderer.render(R.monde, R.camera)
})

// Pour les captures (outils/vues.cjs) : « voir(t, vue) », vue = une vue de VUES, ou « lv:<cible> » (dans la
// longue-vue, voile compris), ou « etat:vue » pour le baromètre (« tempete:station »).
declare global { interface Window { essai: unknown } }
window.essai = {
  voir(x: number, v: string) {
    R.renderer.setAnimationLoop(null)
    let [a, b] = (v || 'large').split(':')
    if (a in ETATS) { mettre(a as Etat, true); a = b ?? 'station' }
    if (a === 'lv') {
      const [cible, champ] = CIBLES[b ?? 'lanterne'], c = cible()
      viser(tube, c)
      const o = oculaire(), d = c.clone().sub(o).normalize(), p = o.addScaledVector(d, -0.25)
      R.orbit.maxPolarAngle = Math.PI - 0.01; R.orbit.maxDistance = 1e5
      R.cadrer([p.x, p.y, p.z, c.x, c.y, c.z])
      R.camera.fov = lv.angleDe(p, c, champ)
      R.camera.updateProjectionMatrix()
      $('#voile').hidden = false; $('#voile').classList.add('ouvert'); $('#voile').style.transition = 'none'
      $('#quoi').textContent = CIBLES[b ?? 'lanterne'][2]
    } else cadrer(a)
    poser(x, 0)
    R.renderer.render(R.monde, R.camera)
  },
  camera(px: number, py: number, pz: number, tx: number, ty: number, tz: number) { R.orbit.maxDistance = 1e4; R.cadrer([px, py, pz, tx, ty, tz]); R.renderer.render(R.monde, R.camera) },
  option(o: string, on: boolean) { if (o === 'train') train.visible = on; if (o === 'plume') plume.racine.visible = on; if (o === 'ecrits') voirEcrits(on); if (o === 'zones') lieux.visible = on },
  /** Le geste « regarder au loin » joué en entier (pour le robot) ; vrai à la fin. */
  regarder: () => regarderAuLoin().then(() => true),
  vue: () => cam.vue(),
  fov: () => R.camera.fov,
  voile: () => $('#voile').classList.contains('ouvert'),
  ecrits: () => ecrits.length,
  regler() {},
  CHEMINS,
}
