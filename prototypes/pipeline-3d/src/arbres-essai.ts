// Essai des arbres (22/12, Jérémie : « propose une amélioration graphique pour les arbres ou plusieurs choix ») :
// le décor du pont du moulin (monterRiviere, commun), dont on change les arbres proches. « Aujourd'hui » : les modèles
// de l'atelier (arbre_sapin, village_arbre, hutte_saule, hutte_bouleau) ; A à D : les quatre styles de src/arbres.ts,
// plantés aux mêmes places. « Planche » : les cinq rangées côte à côte, chaque essence de près. AUCUN lieu n'est changé.
import { CircleGeometry, Color, DirectionalLight, Fog, Group, Mesh, MeshStandardMaterial, type Object3D } from 'three'
import { foret, STYLES, triangles, ventArbres, type Essence, type StyleArbre } from './arbres'
import { Camera } from './camera'
import { ajouter, lire, placer } from './decor'
import { ton } from './matieres'
import { monterRiviere } from './riviere-monde'
import { centre, hauteur, largeur, niveau, surChemin, VOIE_Z } from './riviere-relief'
import { garderAuDessus } from './relief'
import { octets, rendu } from './rendu'
import { Tableau, type DefTableau, type Ressources } from './tableau'
import './page.css'

const GLB = import.meta.glob(['../modele/objets/{arbre_sapin,riviere_village,pont,pont_planche,pont_ratelier,poteau_notice,pont_repare,pont_casse,voie_ferree,petit_train,moulin,moulin_roue,village_arbre,pont_poutres,pont_poutre,pont_pietons,moulin_lucarne_battant,hutte_saule,hutte_bouleau}.glb'], { query: '?inline', import: 'default', eager: true }) as Record<string, string>
const PNG = import.meta.glob(['../modele/objets/{arbre_sapin,riviere_village,pont,pont_planche,pont_ratelier,poteau_notice,pont_repare,pont_casse,voie_ferree,petit_train,moulin,moulin_roue,village_arbre,pont_poutres,pont_poutre,pont_pietons,moulin_lucarne_battant,hutte_saule,hutte_bouleau}.png'], { query: '?inline', import: 'default', eager: true }) as Record<string, string>
const FICHES = import.meta.glob(['../modele/objets/{arbre_sapin,riviere_village,pont,pont_planche,pont_ratelier,poteau_notice,pont_repare,pont_casse,voie_ferree,petit_train,moulin,moulin_roue,village_arbre,pont_poutres,pont_poutre,pont_pietons,moulin_lucarne_battant,hutte_saule,hutte_bouleau}.json'], { import: 'default', eager: true }) as Record<string, unknown>
const DECOR = [...lire((await import('../scene/riviere-ouest.decor.json')).default).filter((d) => d.id !== 'pietons' && !d.id?.startsWith('planche.')),
  ...lire({ lieu: 'essai', decor: [{ id: 'modele.saule', objet: 'hutte_saule', en: [0, -200] }, { id: 'modele.bouleau', objet: 'hutte_bouleau', en: [0, -200] }] } as never)]
const res: Ressources = { glb: async (c) => octets(GLB['../modele/' + c]), fiche: async (c) => FICHES['../modele/' + c] }
const $ = <T extends HTMLElement>(s: string) => document.querySelector<T>(s)!
const params = new URLSearchParams(location.hash.slice(1))

const R = rendu($<HTMLCanvasElement>('#vue'), true)
R.monde.background = new Color('#CFE7F3')
R.monde.fog = new Fog('#CFE7F3', 30, 330)
R.camera.far = 700
R.camera.updateProjectionMatrix()
R.orbit.maxDistance = 160
R.monde.traverse((o) => {
  const l = o as unknown as { isDirectionalLight?: boolean; castShadow?: boolean; position: { set(...a: number[]): void }; shadow: { camera: Record<string, number> & { updateProjectionMatrix(): void } } }
  if (l.isDirectionalLight && l.castShadow) {
    l.position.set(-5, 10, 7)
    Object.assign(l.shadow.camera, { left: -14, right: 14, top: 11, bottom: -11, near: 1, far: 40 })
    l.shadow.camera.updateProjectionMatrix()
  }
})
let soleil: DirectionalLight | undefined
R.monde.traverse((o) => { const l = o as DirectionalLight; if (l.isDirectionalLight && l.castShadow) soleil = l })
const cam = new Camera(R)
const def = ajouter({ nom: 'arbres', meubles: [], objets: [], personnages: [], jeu: 0.002 } as unknown as DefTableau, DECOR)
const T = await Tableau.monter(def, res)
await R.habiller(T, (c) => PNG['../modele/' + c])
placer(T, DECOR)
const M = (id: string) => T.meubles.get(id)!
const monde = monterRiviere(R, M)
for (const id of ['modele.saule', 'modele.bouleau']) M(id).racine.visible = false
M('casse').racine.visible = false
for (let i = 1; i <= 5; i++) M(`planche.${i}`)?.racine && (M(`planche.${i}`).racine.visible = true)

// ─── Les places : celles des arbres du pont, plus des saules au bord de l'eau et des bouquets de bouleaux ─────
type Place = [Essence, number, number, number]
const places: Place[] = [
  ...monde.arbres.sapins.map(([x, z, s]) => ['sapin', x, z, s] as Place),
  ...monde.arbres.feuillus.map(([x, z, s]) => ['feuillu', x, z, s] as Place),
]
const pris = (x: number, z: number) => places.some(([, a, b]) => Math.hypot(a - x, b - z) < 2.2)
const libre = (x: number, z: number) => !surChemin(x, z, 1.2) && Math.abs(z - VOIE_Z) > 2.5 && !(Math.abs(x) < 9 && Math.abs(z) < 3.5) && !pris(x, z)
for (let i = 0, z = 12; z <= 34; z += 3.2, i++) {
  if (i % 3 === 2) continue
  const s = i % 2 ? 1 : -1
  const x = centre(z) + s * (largeur(z) / 2 + 1.4 + ((z * 7) % 3) * 0.3)
  if (libre(x, z) && hauteur(x, z) > niveau(z) + 0.3) places.push(['saule', x, z, 0.95 + ((z * 13) % 4) * 0.08])
}
for (const [cx, cz] of [[12, -6], [16, 4], [-14, -12], [15, 12], [-9, 10]]) for (let k = 0; k < 4; k++) {
  const x = cx + Math.cos(k * 2.4 + cx) * (1 + k * 0.5), z = cz + Math.sin(k * 2.4 + cz) * (1 + k * 0.5)
  if (libre(x, z) && Math.abs(x - centre(z)) > largeur(z) / 2 + 1.5) places.push(['bouleau', x, z, 0.85 + k * 0.08])
}

// ─── Les arbres d'aujourd'hui (copies des modèles) aux places ajoutées ─────────────────────────────
const MODELE: Record<Essence, string> = { sapin: 'modele.sapin', feuillu: 'modele.arbre', saule: 'modele.saule', bouleau: 'modele.bouleau' }
function copies(liste: Place[], h: (x: number, z: number) => number): Group {
  const g = new Group()
  for (const [e, x, z, s] of liste) {
    const c = M(MODELE[e]).racine.clone()
    c.visible = true
    c.position.set(x, h(x, z) - 0.05, z)
    c.rotation.y = x * 3.1 + z
    c.scale.setScalar(s)
    g.add(c)
  }
  return g
}
const aujourdhui = new Group()
aujourdhui.add(monde.arbres.groupe)
aujourdhui.add(copies(places.filter(([e]) => e === 'saule' || e === 'bouleau'), hauteur))
R.monde.add(aujourdhui)

// ─── La planche : cinq rangées (aujourd'hui, A, B, C, D) des quatre essences, sur un pré à part ─────────
const PLANCHE = { x: 0, y: 200, z: 0 }
const sol = () => PLANCHE.y
const planche = new Group()
const pre = new Mesh(new CircleGeometry(40, 48), new MeshStandardMaterial({ color: ton('herbe', 1.6), roughness: 1 }))
pre.rotation.x = -Math.PI / 2
pre.position.set(PLANCHE.x, PLANCHE.y - 0.04, PLANCHE.z)
pre.receiveShadow = true
planche.add(pre)
const RANGS: ('aujourdhui' | StyleArbre)[] = ['aujourdhui', ...STYLES]
const ORDRE: Essence[] = ['sapin', 'feuillu', 'bouleau', 'saule']
const rangs = new Map<'aujourdhui' | StyleArbre, Group>()
RANGS.forEach((rang) => {
  const liste: Place[] = ORDRE.map((e, j) => [e, PLANCHE.x + (j - 1.5) * 4.6, PLANCHE.z, 1] as Place)
  const g = rang === 'aujourdhui' ? copies(liste, sol) : foret(rang, liste, sol)
  rangs.set(rang, g)
  planche.add(g)
})
planche.visible = false
R.monde.add(planche)

// ─── Choisir un style ─────────────────────────────────────────────────────────────────────────────
const NOMS: Record<'aujourdhui' | StyleArbre, [string, string]> = {
  aujourdhui: ['Aujourd\'hui', 'Les arbres d\'aujourd\'hui : sapins en trois cônes, feuillus en boules, saule et bouleau de la hutte.'],
  grappes: ['A Grappes', 'A, grappes : le feuillage en grappes au bout de branches qu\'on voit, une ombre douce dessous et au cœur.'],
  noueux: ['B Noueux', 'B, noueux : troncs tordus à racines, branches qui fourchent, feuillage en plateaux ; sapins en étoiles qui retombent.'],
  pinceau: ['C Pinceau', 'C, pinceau : peu de grosses masses douces, fort dégradé de l\'ombre à la lumière, chaque arbre sa teinte.'],
  facettes: ['D Facettes', 'D, facettes : formes taillées à grandes facettes, sapins à étages irréguliers aux bords dentelés.'],
}
const forets = new Map<StyleArbre, Group>()
let style: 'aujourdhui' | StyleArbre = 'aujourdhui'
function choisir(s: 'aujourdhui' | StyleArbre): void {
  style = s
  aujourdhui.visible = s === 'aujourdhui'
  if (s !== 'aujourdhui' && !forets.has(s)) { const f = foret(s, places, hauteur); forets.set(s, f); R.monde.add(f) }
  forets.forEach((f, k) => (f.visible = k === s))
  rangs.forEach((g, k) => (g.visible = k === s))
  document.querySelectorAll<HTMLButtonElement>('[data-style]').forEach((b) => b.classList.toggle('actif', b.dataset.style === s))
  dire()
}
$('#styles').innerHTML = RANGS.map((s) => `<button data-style="${s}">${NOMS[s][0]}</button>`).join('')
document.querySelectorAll<HTMLButtonElement>('[data-style]').forEach((b) => (b.onclick = () => choisir(b.dataset.style as StyleArbre)))

// ─── Les vues ────────────────────────────────────────────────────────────────────────────────────
const P = PLANCHE
const VUES: Record<string, [number[], string, number?]> = {
  large: [[-13.5, 6.2, 13.5, 1.5, -0.8, -3.5], 'Le pont du moulin, la rive est boisée', 55],
  est: [[0, 2.4, 1.6, 14, 2.2, -9], 'La rive est : sapins, feuillus et bouleaux', 50],
  saules: [[0, 2.3, 2.4, 0.5, -0.3, 18], 'L\'aval : les saules au bord de l\'eau', 50],
  ouest: [[3, 2.6, 1.6, -16, 1.2, -7], 'La rive ouest vue de l\'est : le moulin, les feuillus', 50],
  planche: [[P.x, P.y + 2.4, P.z + 12.5, P.x, P.y + 2.3, P.z], 'De près : sapin, feuillu, bouleau, saule', 40],
}
const NOMS_VUES: Record<string, string> = { large: 'Pont', est: 'Rive est', saules: 'Saules', ouest: 'Rive ouest', planche: 'Planche' }
let vue = 'large'
function cadrer(nom: string): void {
  vue = VUES[nom] ? nom : 'large'
  const [v, , fov] = VUES[vue]
  planche.visible = vue === 'planche'
  if (soleil) {
    const y = vue === 'planche' ? PLANCHE.y : 0
    soleil.position.set(-5, 10 + y, 7)
    soleil.target.position.set(0, y, 0)
    soleil.target.updateMatrixWorld()
    if (!soleil.target.parent) R.monde.add(soleil.target)
  }
  cam.ouvrir(null)
  R.camera.fov = fov ?? 50
  R.camera.updateProjectionMatrix()
  cam.poser(v)
  document.querySelectorAll<HTMLButtonElement>('[data-vue]').forEach((x) => x.classList.toggle('actif', x.dataset.vue === vue))
  dire()
}
function dire(): void { $('#quoi').textContent = vue === 'planche' ? `${NOMS[style][0]}, ${VUES.planche[1].toLowerCase()}` : NOMS[style][1] }
$('#vues').innerHTML = Object.keys(VUES).map((k) => `<button data-vue="${k}" title="${VUES[k][1]}">${NOMS_VUES[k]}</button>`).join('')
document.querySelectorAll<HTMLButtonElement>('[data-vue]').forEach((b) => (b.onclick = () => cadrer(b.dataset.vue!)))

let force = 1
const regler = (f: number) => { force = f; $('#vent').classList.toggle('actif', f === 1); $('#tempete').classList.toggle('actif', f === 3) }
$('#vent').onclick = () => regler(force === 1 ? 0 : 1)
$('#tempete').onclick = () => regler(force === 3 ? 1 : 3)
$('#chiffres').onclick = () => { $('#mesures').hidden = !$('#mesures').hidden }
const compte = (o: Object3D) => { let n = 0; o.traverse((m) => { const x = m as Mesh & { count?: number; isInstancedMesh?: boolean }; if (x.geometry && x.visible) { const t = (x.geometry.index?.count ?? x.geometry.attributes.position.count) / 3; n += t * (x.isInstancedMesh ? x.count ?? 1 : 1) } }); return n }
$('#mesures').innerHTML = `<p><b>Triangles par arbre</b> (moyenne des 4 variantes)</p><table><tr><th>Style</th>${ORDRE.map((e) => `<th>${e}</th>`).join('')}</tr>
  <tr><td>Aujourd'hui</td>${ORDRE.map((e) => { const f = FICHES[`../modele/objets/${({ sapin: 'arbre_sapin', feuillu: 'village_arbre', saule: 'hutte_saule', bouleau: 'hutte_bouleau' })[e]}.json`] as { mesures: { triangles: number } }; return `<td>${f.mesures.triangles}</td>` }).join('')}</tr>
  ${STYLES.map((s) => { const t = triangles(s); return `<tr><td>${NOMS[s][0]}</td>${ORDRE.map((e) => `<td>${t[e]}</td>`).join('')}</tr>` }).join('')}</table>
  <p>${places.length} arbres proches dans le décor du pont. Aucun modèle ni image à charger pour A à D : la page les fabrique.</p><p id="scene"></p>`

let horloge = 0
function poser(t: number): void { horloge = t; ventArbres(t, force); monde.image(t) }
choisir((params.get('style') as StyleArbre) ?? 'aujourdhui')
cadrer(params.get('vue') ?? 'large')
const debut = performance.now()
let avant = 0
R.renderer.setAnimationLoop(() => {
  const t = (performance.now() - debut) / 1000
  cam.image(Math.min(0.1, t - avant))
  avant = t
  if (vue !== 'planche') garderAuDessus(R.camera.position, (x, z) => Math.max(hauteur(x, z), niveau(z)))
  poser(t)
  R.renderer.render(R.monde, R.camera)
})
void horloge

declare global { interface Window { essai: unknown } }
window.essai = {
  voir(x: number, v: string) { R.renderer.setAnimationLoop(null); const [s, w] = (v || 'aujourdhui:large').split(':'); choisir(s as StyleArbre); cadrer(w ?? 'large'); cam.image(10); poser(x); R.renderer.render(R.monde, R.camera) },
  camera(px: number, py: number, pz: number, tx: number, ty: number, tz: number) { R.cadrer([px, py, pz, tx, ty, tz]); R.renderer.render(R.monde, R.camera) },
  option(o: string, on: boolean) { if (o === 'calme') regler(on ? 0 : 1) },
  compter() { return compte(R.monde) },
  regler() {},
}
