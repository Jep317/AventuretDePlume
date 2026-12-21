// La halte de la rive est et la lisière de la forêt (lot RE de la rive est, 21/12), en décor seulement : le lieu
// riviere.rive-est (où Plume arrive la première fois, d'où qu'elle vienne) et, dans le même repère, foret.lisiere.
// Le décor : scene/halte.decor.json (objets halte_* et lisiere_*), le relief : src/halte-relief.ts, l'eau :
// src/eau.ts (la rivière en bas, le ruisseau de la clairière), le geste commun « regarder au loin » :
// src/regarder.ts (la longue-vue). Plume est là pour l'échelle. Aucun texte n'est peint : les étiquettes sont
// vierges ; « Écrits d'essai » y pose les mots PROPOSÉS par la préparation (plume-rive-est-prepa), pas encore
// dans les fiches ni relus (ils viendront du moteur, lot RM).
import andika from '../../../node_modules/@fontsource/andika/files/andika-latin-400-normal.woff2?inline'
import attachee from '../../../node_modules/@fontsource/playwrite-fr-trad/files/playwrite-fr-trad-latin-400-normal.woff2?inline'
import { AdditiveBlending, BoxGeometry, BufferGeometry, CanvasTexture, Color, Fog, Group, Line, LineBasicMaterial, Mesh, MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry, Quaternion, Sprite, SpriteMaterial, Vector3, type DirectionalLight, type Object3D } from 'three'
import { Camera } from './camera'
import { ajouter, animer, lire, placer } from './decor'
import { Eau, coulerTout } from './eau'
import { ecrire, type Style } from './lire'
import { nature as details } from './details'
import { hexton } from './matieres'
import { bosquet, rochers, semer, surMaillage, terrain, touffes } from './relief'
import { CHEMINS, distLigne, hauteur, sommet, LARGEUR_RUISSEAU, LISIERE, MER, niveauRuisseau, riviereLargeur, riviereNiveau, riviereX, RUISSEAU, SOMMET, surChemin, teinte, VOIE_Z } from './halte-relief'
import { LongueVue, viser } from './regarder'
import { octets, rendu } from './rendu'
import { Tableau, type DefTableau, type Ressources } from './tableau'
import './page.css'
import './halte.css'

const GLB = import.meta.glob(['../modele/plume/plume.glb', '../modele/objets/{halte_*,lisiere_*,voie_ferree,petit_train,place_banc,hutte_fougere,hutte_buisson,hutte_fleurs,place_papillon,arbre_sapin,village_arbre}.glb'], { query: '?inline', import: 'default', eager: true }) as Record<string, string>
const PNG = import.meta.glob(['../modele/plume/plume.png', '../modele/objets/{halte_*,lisiere_*,voie_ferree,petit_train,place_banc,hutte_fougere,hutte_buisson,hutte_fleurs,place_papillon,arbre_sapin,village_arbre}.png'], { query: '?inline', import: 'default', eager: true }) as Record<string, string>
const FICHES = import.meta.glob(['../modele/plume/plume.json', '../modele/objets/{halte_*,lisiere_*,voie_ferree,petit_train,place_banc,hutte_fougere,hutte_buisson,hutte_fleurs,place_papillon,arbre_sapin,village_arbre}.json'], { import: 'default', eager: true }) as Record<string, unknown>
import FICHIER from '../scene/halte.decor.json'
import LIEU_HALTE from '../scene/halte.lieu.json'
import LIEU_LISIERE from '../scene/lisiere.lieu.json'
const DECOR = lire(FICHIER)
const res: Ressources = { glb: async (c) => octets(GLB['../modele/' + c]), fiche: async (c) => FICHES['../modele/' + c] }
const $ = <T extends HTMLElement>(s: string) => document.querySelector<T>(s)!
const params = new URLSearchParams(location.hash.slice(1))

for (const [nom, url] of [['Andika', andika], ['Playwrite FR Trad', attachee]] as const) {
  const f = new FontFace(nom, octets(url))
  await f.load()
  ;(document.fonts as unknown as { add(f: FontFace): void }).add(f)
}

// ─── Dehors : ciel clair, lointain dans la brume (la montagne est à 115 m), soleil de l'après-midi ──
const R = rendu($<HTMLCanvasElement>('#vue'), true)
R.monde.background = new Color('#CFE7F3')
R.monde.fog = new Fog('#CFE7F3', 45, 420)
R.camera.far = 900
R.camera.updateProjectionMatrix()
R.orbit.maxDistance = 60
R.monde.traverse((o) => {
  const l = o as DirectionalLight
  if (l.isDirectionalLight && l.castShadow) {
    l.position.set(6, 12, 8)
    Object.assign(l.shadow.camera, { left: -14, right: 14, top: 12, bottom: -12, near: 1, far: 45 })
    l.shadow.camera.updateProjectionMatrix()
  }
})
const cam = new Camera(R)

const def = ajouter({ nom: 'halte', meubles: [], objets: [], personnages: [{ id: 'plume', modele: 'plume', en: [0.6, -1.45], lacet: 0 }], jeu: 0.002 } as unknown as DefTableau, DECOR)
const T = await Tableau.monter(def, res)
const poses = placer(T, DECOR)
// Tout est posé sur le terrain (ce qui est accroché suit son porteur).
for (const p of poses) if (!p.d.sur) { p.o.position.y += hauteur(p.d.en[0], p.d.en[1]); p.y = p.o.position.y }
await R.habiller(T, (c) => PNG['../modele/' + c])
const M = (id: string) => T.meubles.get(id)!
const plume = T.persos.get('plume')!
plume.racine.position.y = 0.32

// ─── Le terrain, la mer ───────────────────────────────────────────────────────────────────────────
R.monde.add(terrain(hauteur, teinte, { x0: -42, x1: 36, z0: -34, z1: 30, pas: 0.5 }))
// entre les deux, un pas moyen jusqu'à l'alpage et l'observatoire (vus à la longue-vue : le grand pas y fait des pics)
R.monde.add(terrain(hauteur, teinte, { x0: -42, x1: 72, z0: -82, z1: -34, pas: 1.5 }))
R.monde.add(terrain(hauteur, teinte, { x0: 36, x1: 72, z0: -34, z1: 30, pas: 1.5 }))
R.monde.add(terrain(hauteur, teinte, { x0: -340, x1: 340, z0: -340, z1: 200, pas: 5, trou: [-41, 71, -81, 29] }))
const mer = new Mesh(new PlaneGeometry(1600, 1600), new MeshStandardMaterial({ color: '#4E9CC2', roughness: 0.35 }))
mer.rotation.x = -Math.PI / 2
mer.position.set(0, MER - 0.02, 0)
R.monde.add(mer)

// ─── L'eau qui coule : la rivière en bas, le ruisseau (nappe, écume aux marches, cascade vers la vallée) ──
const eaux: Eau[] = []
{
  const pts: Vector3[] = []
  for (let z = -70; z <= 80; z += 1) pts.push(new Vector3(riviereX(z), Math.max(MER, riviereNiveau(z)), z))
  eaux.push(new Eau(pts, { largeur: pts.map((p) => riviereLargeur(p.z) + 0.6), vitesse: 0.5, motif: 1.8 }))
  // le ruisseau : point par point le long de sa ligne, au niveau de l'eau
  const r: Vector3[] = []
  for (let i = 0; i < RUISSEAU.length - 1; i++) {
    const [x0, z0] = RUISSEAU[i], [x1, z1] = RUISSEAU[i + 1]
    const n = Math.max(2, Math.ceil(Math.hypot(x1 - x0, z1 - z0) / 0.25))
    for (let k = 0; k < n; k++) { const t = k / n; r.push(new Vector3(x0 + (x1 - x0) * t, niveauRuisseau(i + t) + 0.01, z0 + (z1 - z0) * t)) }
  }
  eaux.push(new Eau(r, { largeur: LARGEUR_RUISSEAU + 0.08, vitesse: 0.7, motif: 0.5 }))
  // de l'écume là où il descend vite (petites marches)
  for (let i = 1; i < r.length - 4; i++) {
    const pente = (r[i - 1].y - r[i + 3].y) / r[i - 1].distanceTo(r[i + 3])
    if (pente > 0.18 && i % 3 === 0) eaux.push(new Eau([r[i - 1], r[i], r[i + 1], r[i + 2]].map((p) => p.clone().setY(p.y + 0.012)), { genre: 'ecume', largeur: LARGEUR_RUISSEAU * 0.9, vitesse: 1.0, motif: 0.35 }))
  }
}
for (const e of eaux) R.monde.add(e.mesh)

// ─── Rochers, arbres, forêts lointaines ──────────────────────────────────────────────────────────
// La Grande Lanterne : au vrai sommet de la montagne (le relief a du bruit : le plus haut point près de SOMMET).
const lanterne = M('lanterne')
{ const h = sommet(SOMMET.x, SOMMET.z); lanterne.position.set(h.x, h.y - 0.6, h.z); poses.find((p) => p.d.id === 'lanterne')!.y = h.y - 0.6 }
/** Garde dégagées les vues de la clairière vers la montagne et vers ce qu'on regarde à la longue-vue (Jérémie :
 *  « clairière haute avec vue sur la montagne ») : pas d'arbre dans ces directions avant 80 m. */
const VISEES = [lanterne.position, M('alpage').position, M('observatoire').position].map((p) => Math.atan2(p.x, -p.z))
const dansLaVue = (x: number, z: number) => z < 0 && Math.hypot(x, z) < 80 && VISEES.some((a) => Math.abs(Math.atan2(x, -z) - a) < (Math.hypot(x, z) < 30 ? 0.3 : 0.2))
const libre = (x: number, z: number, m = 1.2) => {
  if (surChemin(x, z, m) || distLigne(x, z, RUISSEAU)[0] < LARGEUR_RUISSEAU + m) return false
  if (Math.abs(z - VOIE_Z) < 1.6 + m && x < 3) return false
  if (x > -9 && x < 7.5 && z > -6 && z < 4) return false                                   // la clairière
  if (Math.hypot(x - LISIERE.x, z - LISIERE.z) < 6.5 || (x > 7 && x < 21 && z > -5.5 && z < 8)) return false                        // le replat de la lisière
  if (Math.abs(x - riviereX(z)) < riviereLargeur(z) / 2 + 1.5) return false
  return !dansLaVue(x, z)
}
/** Pas d'arbre entre les caméras des vues et le lieu (au sud de la voie, devant la halte et la lisière). */
const devant = (x: number, z: number) => x > -16 && x < 19 && z > 1.2 && z < 20
R.monde.add(rochers([
  [-7.6, -5.4, 0.55], [6.2, -5.0, 0.5], [-10.2, 2.8, 0.6], [8.4, 3.0, 0.45], [12.2, -7.4, 0.7], [17.6, -8.6, 0.8], [-13.5, -2.2, 0.5],
  ...RUISSEAU.slice(1, -1).flatMap(([x, z], i) => [[x + 0.45, z + 0.3, 0.22 + (i % 3) * 0.06], [x - 0.5, z - 0.2, 0.18]] as [number, number, number][]),
  ...semer(40, -40, 34, -34, 30, (x, z) => libre(x, z, 0.6), 7).map(([x, z], i) => [x, z, 0.3 + (i % 5) * 0.14] as [number, number, number]),
], hauteur, hexton('pierre', 2.1)))
const loin = semer(900, -320, 320, -320, 160, (x, z) => { const y = hauteur(x, z); return y > -4 && y < 32 && Math.hypot(x, z) > 36 && !dansLaVue(x, z) && Math.abs(x - riviereX(z)) > 6 }, 13)
R.monde.add(bosquet(loin.map(([x, z], i) => [x, z, 1.6 + (i % 7) * 0.25]), hauteur, hexton('sapin', 1.6)))
const arbres = new Group()
R.monde.add(arbres)
function planter(modele: Object3D, liste: [number, number][], e0: number, e1: number): void {
  liste.forEach(([x, z], i) => {
    const c = modele.clone()
    c.position.set(x, hauteur(x, z) - 0.05, z)
    c.rotation.y = i * 2.4
    c.scale.setScalar(e0 + (((i * 37) % 10) / 10) * (e1 - e0))
    arbres.add(c)
  })
}
// la forêt : dense au nord-est (au-dessus de la lisière), clairsemée ailleurs ; des feuillus dans la clairière
planter(M('modele.sapin').racine, semer(70, 6, 36, -34, 4, (x, z) => libre(x, z) && !devant(x, z) && hauteur(x, z) > 1, 3), 1.2, 2.0)
planter(M('modele.sapin').racine, semer(36, -42, 6, -34, -8, (x, z) => libre(x, z), 4), 1.0, 1.7)
planter(M('modele.sapin').racine, semer(26, -42, 36, 6, 30, (x, z) => libre(x, z) && !surChemin(x, z, 2) && !devant(x, z), 5), 0.9, 1.5)
planter(M('modele.arbre').racine, semer(16, -16, 16, -14, 14, (x, z) => libre(x, z, 1.6) && !devant(x, z), 6), 0.85, 1.2)
M('modele.sapin').racine.visible = M('modele.arbre').racine.visible = false

// ─── Le sol comme aux grottes (charte des matières, README § 9) : touffes, cailloux, fleurettes partout ; buissons,
// jeunes arbres et bois mort seulement là où l'on ne joue pas (libre) ; plus loin, broussailles et éboulis.
const TT = (l: [number, number][], f: (i: number) => number): [number, number, number][] => l.map(([x, z], i) => [x, z, f(i)])
const sol = (x: number, z: number) => !surChemin(x, z, 0.5) && distLigne(x, z, RUISSEAU)[0] > LARGEUR_RUISSEAU / 2 + 0.4 && Math.abs(z - VOIE_Z) > 1.6 && Math.abs(x - riviereX(z)) > riviereLargeur(z) / 2 + 1 && !(x > -6 && x < 4 && z > -3.2 && z < 1.5) && hauteur(x, z) < 8
R.monde.add(touffes(TT(semer(3400, -42, 36, -34, 30, sol, 61), (i) => 0.7 + (i % 5) * 0.15), hauteur, [hexton('herbe', 1.6), hexton('herbe', 2.1), hexton('herbe', 1.3), hexton('herbe', 2.5)]))
R.monde.add(details({
  amas: TT(semer(80, -42, 36, -34, 30, sol, 62), (i) => 0.3 + (i % 5) * 0.12),
  fleurettes: TT(semer(360, -42, 36, -34, 30, sol, 63), (i) => 0.8 + (i % 4) * 0.15),
  arbustes: TT(semer(150, -42, 36, -34, 30, (x, z) => libre(x, z) && !devant(x, z) && hauteur(x, z) < 10, 64), (i) => 0.5 + (i % 6) * 0.12),
  arbrisseaux: TT(semer(30, -42, 36, -34, 30, (x, z) => libre(x, z) && !devant(x, z) && hauteur(x, z) < 10, 65), (i) => 0.8 + (i % 5) * 0.15),
  bois: TT(semer(14, -42, 36, -34, 30, (x, z) => libre(x, z) && hauteur(x, z) < 6, 66), (i) => 0.8 + (i % 3) * 0.2),
}, hauteur))
{
  const dessine = surMaillage(hauteur, { x0: -340, x1: 340, z0: -340, z1: 200, pas: 5 })
  const raide = (x: number, z: number) => Math.hypot(hauteur(x + 1, z) - hauteur(x - 1, z), hauteur(x, z + 1) - hauteur(x, z - 1)) / 2
  const auLoin = (x: number, z: number) => (x < -42 || x > 72 || z < -82 || z > 30) && Math.hypot(x, z) < 150 && !dansLaVue(x, z) && Math.abs(x - riviereX(z)) > 6 && hauteur(x, z) > -4 && hauteur(x, z) < 28
  R.monde.add(details({
    arbustes: TT(semer(600, -150, 150, -150, 80, (x, z) => auLoin(x, z) && raide(x, z) < 0.55, 71), (i) => 1.2 + (i % 5) * 0.25),
    amas: TT(semer(200, -150, 150, -150, 80, (x, z) => auLoin(x, z) && raide(x, z) > 0.3 && raide(x, z) < 0.7, 72), (i) => 1.4 + (i % 4) * 0.4),
    arbrisseaux: TT(semer(200, -150, 150, -150, 80, (x, z) => auLoin(x, z) && raide(x, z) < 0.45, 73), (i) => 1.3 + (i % 5) * 0.2),
  }, dessine))
}

// ─── La Grande Lanterne : une lueur faible, qui vacille (le cristal fendu brille mal) ─────────────
function lueur(couleur: string): Sprite {
  const c = document.createElement('canvas')
  c.width = c.height = 128
  const g = c.getContext('2d')!
  const d = g.createRadialGradient(64, 64, 0, 64, 64, 64)
  d.addColorStop(0, couleur); d.addColorStop(0.35, couleur + '88'); d.addColorStop(1, couleur + '00')
  g.fillStyle = d
  g.fillRect(0, 0, 128, 128)
  return new Sprite(new SpriteMaterial({ map: new CanvasTexture(c), blending: AdditiveBlending, depthWrite: false, transparent: true }))
}
const halo = lueur('#FFE28A')
const cristal = (() => { const a = lanterne.fiche.accroches!.find((x) => x.nom === 'cristal')!; lanterne.racine.updateMatrixWorld(true); return new Vector3(...a.centre).applyMatrix4(lanterne.racine.matrixWorld) })()
halo.position.copy(cristal)
R.monde.add(halo)
function briller(t: number): void {
  // une lueur faible et irrégulière : elle baisse, hoquette, reprend (jamais franche)
  const k = 0.45 + 0.18 * Math.sin(t * 1.3) + 0.12 * Math.sin(t * 4.7 + 1) * (Math.sin(t * 0.37) > 0.2 ? 1 : 0.2) - (Math.sin(t * 0.9) > 0.93 ? 0.3 : 0)
  halo.scale.setScalar(4.5 + 2.2 * k)
  halo.material.opacity = Math.max(0.12, Math.min(0.7, k))
}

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
  ['station', 'mot', 'Si l\'aiguille montre TEMPÊTE, préviens Margot !', { matiere: 'papier', ecriture: 'attachee' }],
]
const ecrits: Mesh[] = []
function voirEcrits(oui: boolean): void {
  for (const m of ecrits.splice(0)) m.parent?.remove(m)
  if (oui) for (const [id, nom, texte, s] of ESSAI) {
    const o = M(id)
    const noms = o.fiche.etiquettes!.map((e) => e.nom).filter((n, _, t) => n === nom || (n.startsWith(nom + '.') && !t.includes(nom)))
    for (const n of noms) ecrits.push(ecrire(R.renderer, o, n, texte, s, nom === 'mot' ? 4 : 1))
  }
  $('#ecrits').classList.toggle('actif', oui)
}

// ─── Le baromètre : l'aiguille sur l'un des quatre mots (les états de la station) ─────────────────
const ETATS = { tempete: 160, pluie: 118, variable: 62, beau: 20 } as const       // halte_station.MOTS
type Etat = keyof typeof ETATS
const NOMS_ETATS: Record<Etat, string> = { beau: 'Beau', variable: 'Variable', pluie: 'Pluie', tempete: 'Tempête' }
const aiguille = M('aiguille').racine
const q0 = aiguille.quaternion.clone()
let etat: Etat = 'beau', angle: number = ETATS.beau, vise: number = ETATS.beau
function mettre(e: Etat): void {
  etat = e
  vise = ETATS[e]
  document.querySelectorAll<HTMLButtonElement>('[data-etat]').forEach((b) => b.classList.toggle('actif', b.dataset.etat === e))
}
function bouger(dt: number, t: number): void {
  angle += (vise - angle) * Math.min(1, dt * 2.2)
  const tremble = etat === 'tempete' ? 1.6 * Math.sin(t * 9) : 0.3 * Math.sin(t * 2)
  aiguille.quaternion.copy(q0).multiply(new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), ((angle + tremble - 90) * Math.PI) / 180))
}
$('#etats').innerHTML = (Object.keys(NOMS_ETATS) as Etat[]).map((e) => `<button data-etat="${e}">${NOMS_ETATS[e]}</button>`).join('')
document.querySelectorAll<HTMLButtonElement>('[data-etat]').forEach((b) => (b.onclick = () => mettre(b.dataset.etat as Etat)))

// ─── La longue-vue (geste commun « regarder au loin ») ────────────────────────────────────────────
const lv = new LongueVue(cam, $('#voile'))
const tube = M('tube').racine
const mondeDe = (id: string, y = 0) => { const o = M(id).racine; o.updateMatrixWorld(true); return new Vector3().setFromMatrixPosition(o.matrixWorld).add(new Vector3(0, y, 0)) }
const CIBLES: Record<string, [() => Vector3, number, string]> = {
  lanterne: [() => cristal.clone().add(new Vector3(0, -0.3, 0)), 8, 'À la longue-vue : la Grande Lanterne, tout là-haut ; son cristal est fendu, il brille mal'],
  alpage: [() => mondeDe('alpage', 3), 20, 'À la longue-vue : l\'alpage, son chalet et ses vaches'],
  observatoire: [() => mondeDe('observatoire', 6), 14, 'À la longue-vue : l\'observatoire du professeur, sur sa colline'],
}
// l'œil se met juste devant l'objectif (sur l'axe du tube, qui passe par la rotule du pied) : rien ne bouche la vue
const oculaire = () => { tube.updateMatrixWorld(true); return new Vector3(0, 0, -0.7).applyMatrix4(tube.matrixWorld) }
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
function poser(t: number): void {
  plume.mouvoir(t)
  plume.poserPieds()
  plume.racine.updateMatrixWorld(true)
  animer(poses, t)
  for (const [i, p] of poses.entries()) {
    if (!(p.d.id ?? '').startsWith('papillon.')) continue
    const [x, z] = p.d.en, a = t * 0.7 + i
    p.o.position.set(x + Math.cos(a) * 0.6, p.y + Math.sin(t * 2.3 + i) * 0.12, z + Math.sin(a * 1.3) * 0.45)
    p.o.racine.rotation.set(0, -a - Math.PI / 2, 0)
    p.o.racine.scale.set(1, 1, 0.25 + 0.75 * Math.abs(Math.sin(t * 14 + i)))
  }
  coulerTout(eaux, t)
  briller(t)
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
  bouger(dt, t)
  poser(t)
  R.renderer.render(R.monde, R.camera)
})

// Pour les captures (outils/vues.cjs) : « voir(t, vue) », vue = une vue de VUES, ou « lv:<cible> » (dans la
// longue-vue, voile compris), ou « etat:vue » pour le baromètre (« tempete:station »).
declare global { interface Window { essai: unknown } }
window.essai = {
  voir(x: number, v: string) {
    R.renderer.setAnimationLoop(null)
    let [a, b] = (v || 'large').split(':')
    if (a in ETATS) { mettre(a as Etat); angle = vise; a = b ?? 'station' }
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
    bouger(1, x)
    poser(x)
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
