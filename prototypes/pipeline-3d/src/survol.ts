// La carte à survoler (22/12, Jérémie : « une carte de toute l'île que je peux survoler pour me rendre compte de tout […]
// branchée sur les vrais emplacements de chaque chose dans le monde ») : un outil pour lui, pas un écran du jeu.
// L'île est celle du bateau (ile-monde.ts, plan : ile-plan.ts). Dessus, à leur VRAIE taille, les décors du jeu lus dans leurs
// fichiers (scene/*.decor.json), posés par survol-lieux.ts ; ou, d'un bouton, les bâtiments du plan (grossis). Ce qui ne se
// raccorde pas est calculé par survol-raccords.ts, montré et non masqué : rouge où le jeu le montre, vert où il est.
// Construire : PAGE=survol npx vite build. Objets refaits à l'atelier : npx tsx outils/miniatures.ts decors.
import {
  PlaneGeometry,
  CatmullRomCurve3, Color, Fog, Group, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, MeshStandardMaterial, MOUSE, Object3D, Quaternion, SphereGeometry, TOUCH, TubeGeometry, Vector3,
} from 'three'
import { orienter } from './decor'
import { ECHELLE, lireFormes, monterIle, monterMer } from './ile-monde'
import { BATIMENTS, LIEUX, PASSAGES, PONT_Y, REPLATS } from './ile-plan'
import { centre, hauteur, hauteurVraie, largeur, niveau } from './ile-relief'
import { octets, rendu } from './rendu'
import { DECORS, montreEnVrai, parId, surIle, type DecorPose, type EntreeDecor, type P2 } from './survol-lieux'
import { entrees, memesObjets, sortiesVues, vent, vus } from './survol-raccords'
import { bouge, GARE_ESSAI, PAVE, PLACE_DE_LA_GARE } from './survol-essais'
import './survol.css'
import MINIATURES from '../modele/ile/miniatures.glb?inline'
import OBJETS from '../modele/ile/decors.glb?inline'

const $ = <T extends HTMLElement>(s: string) => document.querySelector<T>(s)!
const $$ = <T extends HTMLElement>(s: string) => Array.from(document.querySelectorAll<T>(s))
const R = rendu($<HTMLCanvasElement>('#vue'), true)
R.renderer.shadowMap.enabled = false
R.monde.background = new Color('#CFE7F3')
R.monde.fog = new Fog('#CFE7F3', 200, 620)
R.camera.near = 0.05
R.camera.far = 900
R.camera.fov = 40
R.camera.updateProjectionMatrix()
// comme une carte : un doigt ou le bouton gauche la fait glisser ; deux doigts ou le bouton droit la tournent et la penchent
Object.assign(R.orbit, { enabled: true, enablePan: true, screenSpacePanning: false, minDistance: 1.2, maxDistance: 190, maxPolarAngle: 1.42, enableDamping: true, dampingFactor: 0.12, zoomToCursor: true })
R.orbit.mouseButtons = { LEFT: MOUSE.PAN, MIDDLE: MOUSE.DOLLY, RIGHT: MOUSE.ROTATE }
R.orbit.touches = { ONE: TOUCH.PAN, TWO: TOUCH.DOLLY_ROTATE }
R.orbit.listenToKeyEvents(window as unknown as HTMLElement)

// ─── Les décors, avant l'île : leurs sols plats entrent dans le relief, et rien n'y pousse ───────────────────────
const presents = DECORS.filter((d) => entrees(d.fichiers).length)
for (const d of presents) if (d.plat) { const [x, z] = surIle(d, d.plat.en); REPLATS.push([x, z, d.plat.r, d.plat.h ?? hauteurVraie(x, z)]) }
interface Posee { d: DecorPose; e: EntreeDecor; en: P2; lacet: number; k: number }
const posees: Posee[] = presents.flatMap((d) => entrees(d.fichiers)
  .filter((e) => montreEnVrai(e) && !d.sauf?.(e) && (!e.etats || (d.etat !== undefined && e.etats.includes(d.etat))))
  .map((e) => ({ d, e, en: surIle(d, e.en ?? [0, 0]), lacet: (e.lacet ?? 0) + d.lacet, k: e.echelle ?? 1 })))
/** Les mêmes, avec l'essai d'aménagement (src/survol-essais.ts). */
const poseesEssai: Posee[] = posees.flatMap((p) => { const b = bouge(p.d.id, p.e); return b === undefined ? [p] : b ? [{ ...p, en: b.en, lacet: b.lacet ?? p.lacet }] : [] })
{ const [x, z] = surIle(parId('rue'), parId('rue').plat!.en); REPLATS.push([PLACE_DE_LA_GARE[0], PLACE_DE_LA_GARE[1], 9, hauteurVraie(x, z)]) }
const surDecor = (x: number, z: number) => [...posees, ...poseesEssai].some((p) => !p.e.sur && Math.abs(p.en[0] - x) < 2.4 && Math.abs(p.en[1] - z) < 2.4)
  || presents.some((d) => { if (!d.plat) return false; const [a, b] = surIle(d, d.plat.en); return Math.hypot(a - x, b - z) < d.plat.r })

const ile = await monterIle(await octets(MINIATURES), surDecor)
const mer = monterMer()
mer.groupe.position.y = -0.02
R.monde.add(ile.groupe, mer.groupe)

// ─── Les vrais décors, à l'échelle 1 ─────────────────────────────────────────────────────────────────────────────
const formes = await lireFormes(await octets(OBJETS))
const Y = new Vector3(0, 1, 0)
/** La hauteur où un objet se pose, sur le sol de l'île (chaque lieu du jeu a son propre relief, l'île n'en a qu'un). */
function pied({ d, e, en: [x, z] }: Posee): number {
  if (d.quai && (!d.auQuai || d.auQuai.test(e.objet))) return d.quai + (e.y ?? 0)
  const sol = Math.max(0.1, hauteur(x, z)), y = e.y ?? 0
  if (d.duPont) return e.y !== undefined || /^pont/.test(e.objet) ? PONT_Y + y : sol
  if (/_sol$/.test(e.objet)) return sol + 0.12
  if (d.id === 'hutte') return Math.abs(x - centre(z)) < largeur(z) / 2 ? niveau(z) + 0.5 + y : sol       // sur l'eau, ou sur la rive (dont le relief n'est pas le même)
  return sol + y
}
const matiere = new MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.9 })
function batir(posees: Posee[]): Group {
  const vrais = new Group()
  const parObjet = new Map<string, Matrix4[]>(), places = new Map<string, Matrix4>()
  for (const p of posees) {
    const g = formes.get(p.e.objet)
    if (!g) continue
    const M = new Matrix4(), k = p.k
    if (p.e.sur) {
      const porteur = places.get(`${p.d.id}/${p.e.sur}`), oPorteur = posees.find((q) => q.d === p.d && q.e.id === p.e.sur)?.e.objet
      const a = (formes.get(oPorteur ?? '')?.userData.accroches as { nom: string; centre: [number, number, number]; normale: [number, number, number]; haut: [number, number, number] }[] | undefined)?.find((x) => x.nom === p.e.accroche)
      if (!porteur || !a) continue
      M.compose(new Vector3(...a.centre), orienter(new Quaternion(), a as Parameters<typeof orienter>[1]), new Vector3(k, k, k)).premultiply(porteur)
    } else M.compose(new Vector3(p.en[0], pied(p), p.en[1]), new Quaternion().setFromAxisAngle(Y, p.lacet), new Vector3(k, k, k))
    if (p.e.id) places.set(`${p.d.id}/${p.e.id}`, M)
    parObjet.set(p.e.objet, [...(parObjet.get(p.e.objet) ?? []), M])
  }
  for (const [nom, liste] of parObjet) {
    const m = new InstancedMesh(formes.get(nom)!, matiere, liste.length)
    liste.forEach((M, i) => m.setMatrixAt(i, M))
    vrais.add(m)
  }
  return vrais
}
const vrais = batir(posees), essai = batir(poseesEssai)
{ // le pavé de la place à l'essai, qui suit le sol
  const [x0, x1, z0, z1] = PAVE, g = new PlaneGeometry(x1 - x0, z1 - z0, 26, 18).rotateX(-Math.PI / 2).translate((x0 + x1) / 2, 0, (z0 + z1) / 2), p = g.attributes.position
  for (let i = 0; i < p.count; i++) p.setY(i, hauteur(p.getX(i), p.getZ(i)) + 0.14)
  g.computeVertexNormals()
  essai.add(new Mesh(g, new MeshStandardMaterial({ color: '#CDB792', flatShading: true, roughness: 0.95 })))
}
ile.groupe.add(vrais, essai)
/** Les bâtiments du plan que les vrais décors remplacent (le reste, prévu pour plus tard, se voit toujours). */
const nomsPoses = new Set(posees.map((p) => p.e.objet)), rue = parId('rue')
const remplaces: Object3D[] = []
ile.groupe.traverse((o) => {
  const b = o.userData.plan as (typeof BATIMENTS)[number] | undefined
  if (!b || !(BATIMENTS.includes(b) || /^(moulin_roue|hutte_barrage)$/.test(b.o))) return
  const auVillage = Math.abs(b.en[0] - rue.en[0]) < 19 && b.en[1] > 3 && b.en[1] < 38
  if (/maison/.test(b.o) ? auVillage : nomsPoses.has(b.o) || b.o === 'pont_casse') remplaces.push(o)
})

// ─── Les traits : les passages, et l'écart qu'on regarde ─────────────────────────────────────────────────────────
const V = ([x, z]: P2, dy = 0) => new Vector3(x, Math.max(0, hauteur(x, z)) + dy, z)
/** Un trait de `a` à `b` qui passe au-dessus du sol, toujours visible. */
function trait(points: P2[], couleur: string, r: number, tirets = false, haut = 1.2): Group {
  const g = new Group(), m = new MeshBasicMaterial({ color: couleur, depthTest: false, transparent: true, fog: false })
  const c = new CatmullRomCurve3(points.map((p) => V(p, haut)), false, 'catmullrom', 0.2)
  const serre = c.getSpacedPoints(Math.max(8, Math.round(c.getLength() / 2.5))).map((p) => new Vector3(p.x, Math.max(p.y, Math.max(0, hauteur(p.x, p.z)) + haut), p.z))
  const courbe = new CatmullRomCurve3(serre), L = courbe.getLength()
  if (!tirets) g.add(new Mesh(new TubeGeometry(courbe, serre.length * 2, r, 6), m))
  else for (let i = 0, n = Math.max(2, Math.round(L / (r * 9))); i < n; i++) { const s = new Mesh(new SphereGeometry(r * 1.5, 8, 6), m); s.position.copy(courbe.getPointAt(i / (n - 1))); g.add(s) }
  g.traverse((o) => { o.renderOrder = 10 })
  return g
}
const COULEURS = { mer: '#FFFFFF', riviere: '#FFFFFF', dessous: '#8E5BD0', 'a-decider': '#D8402F' }
const passages = new Group()
for (const p of PASSAGES) passages.add(trait(p.points, COULEURS[p.genre], 0.35, true))
passages.visible = false
const ecartVu = new Group()
ile.groupe.add(passages, ecartVu)

// ─── Les écarts, en phrases ──────────────────────────────────────────────────────────────────────────────────────
interface Ecart { decor: string; titre: string; texte: string; grave: boolean; poids: number; depuis?: P2; montre: P2; vrai: P2; motMontre: string; motVrai: string }
const m = (v: number) => `${v < 10 ? Math.round(v) : Math.round(v / 5) * 5} m`
const entre = (a: P2, b: P2) => vent([b[0] - a[0], b[1] - a[1]])
const NOM_VERS: Record<string, string> = {
  'village.place': 'la place', 'village.rue-de-mirabou': 'la rue', 'port.quai': 'le quai', 'port.ponton': 'le ponton', 'riviere.rive-ouest': 'le moulin', 'riviere.rive-est': 'la halte',
  'riviere.berge-aux-saules': 'la berge aux saules', 'riviere.hutte': 'la hutte', 'grottes.entree': 'les grottes', 'foret.lisiere': 'la lisière', 'foret.plage-est': 'la plage',
  'foret.murmures': 'la forêt', 'montagne.observatoire': "l'observatoire", 'montagne.alpage': "l'alpage",
}
const NOM_OBJET: Record<string, string> = { murmures_cabane: 'la cabane des écureuils', hutte: 'la hutte des castors', village_gare: 'la gare vue du bout de la rue', halte_quai: 'le quai de la halte', halte_abri: "l'abri de la halte" }
const maj = (s: string) => s[0].toUpperCase() + s.slice(1)
const ecarts: Ecart[] = [
  ...sortiesVues().map((s): Ecart => ({
    decor: s.decor, titre: `${parId(s.decor).nom} : la sortie vers ${NOM_VERS[s.vers]}`, grave: s.grave, poids: 100 + s.angle,
    texte: `Dans le jeu, on part ${entre(s.depuis, s.bout)}. Sur l'île, ${NOM_VERS[s.vers]} : ${entre(s.depuis, s.vrai)}.`,
    depuis: s.depuis, montre: [s.depuis[0] + (s.bout[0] - s.depuis[0]) * 2.2, s.depuis[1] + (s.bout[1] - s.depuis[1]) * 2.2], vrai: s.vrai, motMontre: 'On part par là', motVrai: maj(NOM_VERS[s.vers]) })),
  ...vus().map((v): Ecart => ({
    decor: v.decor, titre: `${parId(v.decor).nom} : ${v.quoi}`, grave: v.grave, poids: v.angle + 20 * Math.abs(Math.log2(v.loinMontre / v.loinVrai)),
    texte: `Le décor montre ${v.quoi} ${entre(v.depuis, v.montre)}, à ${m(v.loinMontre)}. Sur l'île : ${entre(v.depuis, v.vrai)}, à ${m(v.loinVrai)}.`,
    depuis: v.depuis, montre: v.montre, vrai: v.vrai, motMontre: 'Montré ici', motVrai: maj(v.quoi) })),
  ...memesObjets(BATIMENTS).map((o): Ecart => {
    const cote = (p: P2) => Math.sign(p[0] - centre(p[1])), rive = o.objet === 'hutte' && cote(o.plan) !== cote(o.vrai), gare = o.objet === 'village_gare'
    return { decor: o.decor, titre: maj(NOM_OBJET[o.objet] ?? o.objet), grave: o.ecart > 5.5, poids: o.ecart,
      texte: gare ? `Elle tombe à ${m(o.ecart)} de la vraie gare du petit train.` : `Le décor la met à ${m(o.ecart)} de sa place sur le plan${rive ? ", et sur l'autre rive" : ''}.`,
      montre: o.vrai, vrai: o.plan, motMontre: 'Dans le décor', motVrai: gare ? 'La gare du petit train' : 'Sur le plan' }
  }),
].sort((a, b) => b.poids - a.poids)
/** Vus et gardés par Jérémie (22/12) : la sortie du quai (« à gauche le port, à droite le moulin » va avec), et le fond de la forêt,
 *  du bon côté mais plus loin que sur l'île. */
const GARDES = new Set(['Quai : la sortie vers la place', 'Forêt des Murmures : le lac du barrage', 'Forêt des Murmures : la Grande Lanterne'])
const gardes = ecarts.filter((e) => e.grave && GARDES.has(e.titre))
for (const e of gardes) e.grave = false
const graves = ecarts.filter((e) => e.grave)

// ─── Les noms ────────────────────────────────────────────────────────────────────────────────────────────────────
/** Un nom du plan → le même lieu dans le vrai décor. */
const DANS_DECOR: Record<string, [string, P2]> = {
  quai: ['quai', [0, 0]], ponton: ['ponton', [0, 0]], place: ['place', [0, 0.5]], poste: ['place', [-3.6, -4.2]], boulangerie: ['place', [6.2, -2]], auberge: ['place', [2.2, -4.2]], rue: ['rue', [0, 0]],
  gare: ['train', [-35.6, -2.9]], moulin: ['rive-ouest', [-3, -1]], jardin: ['jardin', [0, 0]], saules: ['berge', [-4, 11.8]], hutte: ['hutte', [2.9, -5.7]], grottes: ['grottes', [0, -2.2]], debarcadere: ['berge', [7.9, 12.9]],
  halte: ['halte', [-1, 0]], lisiere: ['halte', [14.5, -4]], plage: ['plage', [0, -2]], foret: ['murmures', [-4.6, -3.9]], observatoire: ['observatoire', [0, -3.4]], alpage: ['alpage', [-2, -2]],
}
interface Nom { b: HTMLButtonElement; plan: P2; vrai: P2; decor?: string; rang: number }
const zoneNoms = $('#noms')
const nom = (texte: string, plan: P2, vrai: P2, decor: string | undefined, tard: boolean, rang: number): Nom => {
  const b = document.createElement('button')
  b.className = tard ? 'nom plus-tard' : 'nom'
  b.textContent = texte
  const n = decor && rang < 2 ? graves.filter((e) => e.decor === decor).length : 0
  if (n) { const s = document.createElement('b'); s.textContent = String(n); s.title = `${n} écart${n > 1 ? 's' : ''}`; b.append(s) }
  b.onclick = () => ouvrirLieu(decor, texte, mode === 'plan' ? plan : vrai)
  zoneNoms.append(b)
  return { b, plan, vrai, decor, rang }
}
const DETAIL = new Set(['poste', 'boulangerie', 'auberge', 'saules', 'debarcadere', 'lisiere'])      // cèdent la place aux grands noms
const noms: Nom[] = Object.entries(LIEUX).map(([id, l]) => {
  const v = DANS_DECOR[id], d = v && parId(v[0])
  return nom(l.nom, l.en, d ? surIle(d, v[1]) : l.en, d?.id, l.genre === 'plus-tard', DETAIL.has(id) ? 2 : l.genre === 'plus-tard' ? 1.5 : 1)
})
// Un décor du jeu que le plan de l'île ne connaît pas encore : son nom quand même.
const connus = new Set(Object.values(DANS_DECOR).map(([d]) => d))
for (const d of DECORS) if (!connus.has(d.id)) noms.push(nom(d.nom, d.en, d.en, d.id, !!d.attendu, 2))
const nomGare = noms.find((n) => n.b.textContent === LIEUX.gare.nom)
noms.sort((a, b) => a.rang - b.rang)
const reperes = { montre: document.createElement('div'), vrai: document.createElement('div') }
for (const [k, e] of Object.entries(reperes)) { e.className = `repere ${k}`; e.hidden = true; zoneNoms.append(e) }

const ecran = (p: P2, dy: number): [number, number] | null => {
  const v = V(p, dy).multiplyScalar(ECHELLE).project(R.camera)
  return v.z > 1 || Math.abs(v.x) > 1.05 || Math.abs(v.y) > 1.05 ? null : [((v.x + 1) / 2) * innerWidth, ((1 - v.y) / 2) * innerHeight]
}
const poserMot = (e: HTMLElement, p: [number, number] | null) => { e.style.visibility = p ? '' : 'hidden'; if (p) e.style.transform = `translate(${p[0].toFixed(1)}px, ${p[1].toFixed(1)}px) translate(-50%, -100%)` }
const tailles = new Map<HTMLElement, [number, number]>()
const taille = (e: HTMLElement) => { let t = tailles.get(e); if (!t) tailles.set(e, (t = [e.offsetWidth, e.offsetHeight])); return t }
/** Les noms à leur place ; deux noms ne se couvrent jamais (le plus important reste, on s'approche pour voir l'autre). */
function ecrireNoms(): void {
  const pris: [number, number, number, number][] = []
  const tenter = (e: HTMLElement, p: [number, number] | null, force = false) => {
    if (p) {
      const [w, h] = taille(e), r: [number, number, number, number] = [p[0] - w / 2 - 3, p[1] - h - 3, p[0] + w / 2 + 3, p[1] + 3]
      if (!force && pris.some((q) => r[0] < q[2] && r[2] > q[0] && r[1] < q[3] && r[3] > q[1])) p = null
      else pris.push(r)
    }
    poserMot(e, p)
  }
  if (choisi) { tenter(reperes.montre, ecran(choisi.montre, 2.2), true); tenter(reperes.vrai, ecran(choisi.vrai, 2.2)) }
  for (const n of noms) tenter(n.b, montrerNoms ? ecran(mode === 'plan' ? n.plan : mode === 'essai' && n === nomGare ? GARE_ESSAI : n.vrai, 4) : null)
}

// ─── Voler ───────────────────────────────────────────────────────────────────────────────────────────────────────
let vol: { p0: Vector3; c0: Vector3; p1: Vector3; c1: Vector3; t: number } | null = null
/** Va au-dessus d'un point de l'île, à `loin` mètres ; `penche` : 0 vu d'en haut, 1,4 presque au ras du sol. */
function voler([x, z]: P2, loin: number, penche: number, cap = R.orbit.getAzimuthalAngle(), vite = false): void {
  const c1 = V([x, z]).multiplyScalar(ECHELLE), r = loin * ECHELLE, p = Math.max(0.001, penche)
  // le panneau ouvert couvre un bord de l'image : on vise à côté, pour que le lieu reste au milieu de ce qui se voit
  if (!$('#panneau').hidden) {
    const etroit = innerWidth <= 600, k = 2 * r * Math.tan((R.camera.fov * Math.PI) / 360)
    const dx = etroit ? 0 : -(180 / innerHeight) * k, dz = etroit ? 0.24 * k : 0
    c1.x += dx * Math.cos(cap) + dz * Math.sin(cap); c1.z += dz * Math.cos(cap) - dx * Math.sin(cap)
  }
  const p1 = new Vector3(Math.sin(p) * Math.sin(cap), Math.cos(p), Math.sin(p) * Math.cos(cap)).multiplyScalar(r).add(c1)
  vol = { p0: R.camera.position.clone(), c0: R.orbit.target.clone(), p1, c1, t: vite ? 1 : 0 }
}
R.orbit.addEventListener('start', () => { vol = null })
/** Toute l'île dans l'image, quel que soit l'écran. */
const loinTout = () => Math.max(400, 470 / Math.min(1.4, innerWidth / innerHeight))
const TOUT: P2 = [4, -50]

// ─── Les boutons et le panneau ───────────────────────────────────────────────────────────────────────────────────
let mode: 'decors' | 'plan' | 'essai' = 'decors', montrerNoms = true, choisi: Ecart | null = null
function changerMode(v: typeof mode): void {
  mode = v
  vrais.visible = v === 'decors'
  essai.visible = v === 'essai'
  for (const o of remplaces) o.visible = v === 'plan'
  $$('[data-mode]').forEach((b) => b.classList.toggle('actif', b.dataset.mode === v))
}
$$('[data-mode]').forEach((b) => (b.onclick = () => {
  montrerEcart(null)
  changerMode(b.dataset.mode as typeof mode)
  if (mode === 'essai') voler(PLACE_DE_LA_GARE, innerWidth <= 600 ? 62 : 38, 0.7, 0)
}))
$$('[data-vue]').forEach((b) => (b.onclick = () => voler(TOUT, loinTout(), b.dataset.vue === 'haut' ? 0 : 0.85, 0)))
$$('[data-tour]').forEach((b) => (b.onclick = () => {
  const o = R.camera.position.clone().sub(R.orbit.target).applyAxisAngle(Y, (Number(b.dataset.tour) * Math.PI) / 4)
  vol = { p0: R.camera.position.clone(), c0: R.orbit.target.clone(), p1: o.add(R.orbit.target), c1: R.orbit.target.clone(), t: 0 }
}))
$$('[data-voir]').forEach((b) => (b.onclick = () => {
  const on = b.classList.toggle('actif')
  if (b.dataset.voir === 'noms') montrerNoms = on; else passages.visible = on
}))
const elem = (t: string, texte: string, classe = '') => { const e = document.createElement(t); e.textContent = texte; if (classe) e.className = classe; return e }
function montrerEcart(e: Ecart | null): void {
  choisi = e
  ecartVu.traverse((o) => { const x = o as Mesh; if (x.isMesh) { x.geometry.dispose(); (x.material as MeshBasicMaterial).dispose() } })
  ecartVu.clear()
  for (const r of Object.values(reperes)) r.hidden = !e
  $$('#contenu .ecart').forEach((b) => b.classList.toggle('choisi', b.dataset.n === String(e ? ecarts.indexOf(e) : -1)))
  if (!e) return
  reperes.montre.textContent = e.motMontre
  reperes.vrai.textContent = e.motVrai
  tailles.clear()
  const pts = [e.montre, e.vrai, ...(e.depuis ? [e.depuis] : [])], xs = pts.map((p) => p[0]), zs = pts.map((p) => p[1])
  const large = Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...zs) - Math.min(...zs), 14), r = large * 0.006 + 0.05
  if (e.depuis) ecartVu.add(trait([e.depuis, e.montre], '#D8402F', r, true), trait([e.depuis, e.vrai], '#2E9E57', r))
  else ecartVu.add(trait([e.montre, e.vrai], '#D8402F', r, true))
  changerMode('decors')
  const etroit = innerWidth <= 600 ? 1.9 : 1
  voler([(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...zs) + Math.max(...zs)) / 2], (large * 2 + 12) * etroit, 0.5, 0)
}
const carteEcart = (e: Ecart) => { const b = elem('button', '', 'ecart') as HTMLButtonElement; b.dataset.n = String(ecarts.indexOf(e)); b.append(elem('strong', e.titre), e.texte); b.onclick = () => montrerEcart(choisi === e ? null : e); return b }
function ouvrirPanneau(titre: string, ...quoi: HTMLElement[]): void {
  $('#panneau h1').textContent = titre
  $('#contenu').replaceChildren(...quoi)
  $('#contenu').scrollTop = 0
  $('#panneau').hidden = false
  document.body.classList.add('ouvert')
}
const ouvrirListe = () => ouvrirPanneau('Ce qui ne se raccorde pas',
  elem('p', "Touche une ligne : en rouge, ce que le jeu montre ; en vert, la vraie place sur l'île.", 'petit'), ...graves.map(carteEcart),
  elem('h2', 'Gardés exprès'), ...gardes.map(carteEcart),
  elem('p', `${ecarts.length - graves.length - gardes.length} autres raccords sont vérifiés et tiennent (à quelques mètres ou quelques degrés près).`, 'petit'))
const D_OU = { exact: 'Place exacte, donnée par le code du jeu', cale: 'Posé d\'après le plan', suite: 'Posé au bout du chemin voisin' }
function ouvrirLieu(id: string | undefined, titre: string, en: P2): void {
  montrerEcart(null)
  const d = id ? parId(id) : undefined, siens = ecarts.filter((e) => e.decor === id), mauvais = siens.filter((e) => e.grave), bons = siens.filter((e) => !e.grave && e.depuis && !gardes.includes(e)), voulus = siens.filter((e) => gardes.includes(e))
  const dedans: HTMLElement[] = []
  if (!d) dedans.push(elem('p', "Ce lieu n'a pas encore de décor : c'est le plan de l'île qui le place."))
  else {
    dedans.push(elem('p', d.attendu ? `Pas encore de décor ici : ${d.attendu}.` : `${D_OU[d.sur]} : ${d.pourquoi}.`))
    if (mauvais.length) dedans.push(elem('h2', 'Ne se raccorde pas'), ...mauvais.map(carteEcart))
    if (voulus.length) dedans.push(elem('h2', 'Gardé exprès'), ...voulus.map(carteEcart))
    if (bons.length) dedans.push(elem('h2', 'Se raccorde'), ...bons.map(carteEcart))
  }
  const tout = elem('button', 'Tous les écarts') as HTMLButtonElement
  tout.onclick = ouvrirListe
  ouvrirPanneau(titre, ...dedans, tout)
  noms.forEach((n) => n.b.classList.toggle('choisi', n.b.firstChild?.textContent === titre))
  voler(en, d ? 42 : 70, 0.85)
}
$('#ouvrir').textContent = graves.length ? `${graves.length} écart${graves.length > 1 ? 's' : ''} à voir` : 'Tout se raccorde'
$('#ouvrir').onclick = ouvrirListe
$('#fermer').onclick = () => { $('#panneau').hidden = true; document.body.classList.remove('ouvert'); montrerEcart(null); noms.forEach((n) => n.b.classList.remove('choisi')) }

// ─── La boucle ───────────────────────────────────────────────────────────────────────────────────────────────────
changerMode('decors')
voler(TOUT, loinTout(), 0.6, 0, true)
let avant = 0
function image(ms: number): void {
  const dt = Math.min(0.1, (ms - avant) / 1000)
  avant = ms
  if (vol) {
    vol.t = Math.min(1, vol.t + dt / 1.1)
    const k = vol.t * vol.t * (3 - 2 * vol.t)
    R.camera.position.lerpVectors(vol.p0, vol.p1, k)
    R.orbit.target.lerpVectors(vol.c0, vol.c1, k)
    if (vol.t >= 1) vol = null
  }
  // on ne perd pas l'île de vue
  const c = R.orbit.target, bx = Math.max(-34, Math.min(36, c.x)), bz = Math.max(-42, Math.min(24, c.z))
  R.camera.position.x += bx - c.x; R.camera.position.z += bz - c.z
  c.set(bx, c.y, bz)
  R.orbit.update()
  const sol = (Math.max(0, hauteur(R.camera.position.x / ECHELLE, R.camera.position.z / ECHELLE)) + 1.5) * ECHELLE       // jamais sous la terre
  if (R.camera.position.y < sol) R.camera.position.y = sol
  R.camera.updateMatrixWorld()
  ile.image(ms / 1000)
  mer.image(ms / 1000)
  R.renderer.render(R.monde, R.camera)
  ecrireNoms()
  $('#rose').style.transform = `rotate(${R.orbit.getAzimuthalAngle()}rad)`
}
R.renderer.setAnimationLoop(image)

declare global { interface Window { survol: unknown } }
window.survol = {
  ecarts, graves, figer: () => R.renderer.setAnimationLoop(null), rendre: (ms = 20000) => { avant = ms - 5000; for (let i = 0; i < 14 && (i < 2 || vol); i++) image((ms += 100)) },
  voler, montrer: (n: number) => { ouvrirListe(); montrerEcart(graves[n]) }, mode: changerMode, infos: () => R.renderer.info.render,
}
