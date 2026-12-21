// Les décors du village (lot H du 21/12) : la place, carrefour du village, et la rue de Mirabou. Deux lieux
// montés dans la même page (scene/place.decor.json, scene/rue.decor.json) ; on passe de l'un à l'autre par un
// fondu, en touchant le bras du poteau ou le bout du chemin (avant-goût de la navigation commune, lot N).
// La place est vivante (demande de Jérémie : « des petits animaux, des objets animés, parfois cliquables ») :
// moineaux qui picorent et s'envolent quand on les touche, chat roux qui dort et lève la tête, papillons,
// girouette qui tourne. Dans la rue, toucher une boîte lève son drapeau.
// Les noms des boîtes viennent des fiches (monde.ts, boites-aux-lettres) ; les bras du poteau restent vierges
// tant que les fiches ne nomment pas les lieux. Plume est là pour l'échelle.
import { Box3, BoxGeometry, Color, Fog, Group, Mesh, MeshBasicMaterial, Raycaster, Vector2, Vector3, type DirectionalLight, type Object3D } from 'three'
import { ELEMENTS } from '../../../src/adventure/histoire/monde'
import andika from '../../../node_modules/@fontsource/andika/files/andika-latin-400-normal.woff2?inline'
import { Camera } from './camera'
import { ajouter, animer, lever, lire, placer, sorties, type Pose, type Sortie } from './decor'
import { plaque, poser as poserPlaque } from './etiquette'
import { octets, rendu } from './rendu'
import { Tableau, type DefTableau, type Objet, type Ressources } from './tableau'
import './page.css'

const GLB = import.meta.glob(['../modele/plume/plume.glb', '../modele/objets/{place,rue,village}_*.glb', '../modele/objets/{quai_reverbere,quai_tonneau,quai_pot_fleurs,lettre}.glb'], { query: '?inline', import: 'default', eager: true }) as Record<string, string>
const PNG = import.meta.glob(['../modele/plume/plume.png', '../modele/objets/{place,rue,village}_*.png', '../modele/objets/{quai_reverbere,quai_tonneau,quai_pot_fleurs,lettre}.png'], { query: '?inline', import: 'default', eager: true }) as Record<string, string>
const FICHES = import.meta.glob(['../modele/plume/plume.json', '../modele/objets/{place,rue,village}_*.json', '../modele/objets/{quai_reverbere,quai_tonneau,quai_pot_fleurs,lettre}.json'], { import: 'default', eager: true }) as Record<string, unknown>
const FICHIERS = { place: (await import('../scene/place.decor.json')).default, rue: (await import('../scene/rue.decor.json')).default }
type NomLieu = keyof typeof FICHIERS
const res: Ressources = { glb: async (c) => octets(GLB['../modele/' + c]), fiche: async (c) => FICHES['../modele/' + c] }
const $ = <T extends HTMLElement>(s: string) => document.querySelector<T>(s)!
const params = new URLSearchParams(location.hash.slice(1))

const f = new FontFace('Andika', octets(andika))
await f.load()
;(document.fonts as unknown as { add(f: FontFace): void }).add(f)

// ─── Le rendu : dehors, un ciel clair, un soleil qui couvre toute la place ─────────────────────────
const R = rendu($<HTMLCanvasElement>('#vue'), true)
R.monde.background = new Color('#CFE7F3')
R.monde.fog = new Fog('#CFE7F3', 18, 45)
R.camera.far = 80
R.camera.updateProjectionMatrix()
R.orbit.maxDistance = 22
R.monde.traverse((o) => {
  const l = o as DirectionalLight
  if (l.isDirectionalLight && l.castShadow) {
    l.position.set(-6, 9, 5)
    Object.assign(l.shadow.camera, { left: -9, right: 9, top: 7, bottom: -7, near: 1, far: 30 })
    l.shadow.camera.updateProjectionMatrix()
  }
})
const cam = new Camera(R)

// ─── Les deux lieux ──────────────────────────────────────────────────────────────────────────────
interface Lieu { nom: NomLieu; T: Tableau; poses: Pose[]; sorties: Sortie[]; racines: Object3D[] }
const PLUME_EN: Record<NomLieu, [number, number, number]> = { place: [0.5, 1.3, -0.3], rue: [-0.6, 0.2, 0.2] }
async function monter(nom: NomLieu): Promise<Lieu> {
  const decor = lire(FICHIERS[nom])
  const [x, z, l] = PLUME_EN[nom]
  const def = ajouter({ nom, meubles: [], objets: [], personnages: [{ id: 'plume', modele: 'plume', en: [x, z], lacet: l }], jeu: 0.002 } as DefTableau, decor)
  const T = await Tableau.monter(def, res)
  await R.habiller(T, (c) => PNG['../modele/' + c])
  const poses = placer(T, decor)
  const racines = [...T.meubles.values()].map((o) => o.racine).filter((r) => r.parent === R.monde)
  racines.push(T.persos.get('plume')!.racine)
  return { nom, T, poses, sorties: sorties(FICHIERS[nom]), racines }
}
const LIEUX = { place: await monter('place'), rue: await monter('rue') }

// Les noms des boîtes : ceux des fiches (cases de l'élément boites-aux-lettres), en lettres d'imprimerie.
const boites = ELEMENTS.find((e) => e.id === 'boites-aux-lettres')!
for (const c of boites.cases ?? []) {
  const b = LIEUX.rue.T.meubles.get(`boite.${c.id}`)
  const e = b?.fiche.etiquettes?.find((x) => x.nom === 'nom')
  if (b && e) b.racine.add(poserPlaque(plaque(R.renderer, c.etiquette ?? '', 'Andika', e.largeur, e.hauteur, '#2A1E14', '#F3E6C8'), e))
}

let ici: Lieu = LIEUX.place
function montrer(l: Lieu): void {
  ici = l
  for (const x of Object.values(LIEUX)) for (const r of x.racines) r.visible = x === l
  zones.forEach((z) => (z.m.visible = z.lieu === l && voirTouche))
  habitants.visible = l.nom === 'rue' && voirHabitants
  document.querySelectorAll<HTMLButtonElement>('[data-lieu]').forEach((b) => b.classList.toggle('actif', b.dataset.lieu === l.nom))
  $('#vues').innerHTML = Object.entries(VUES[l.nom]).map(([k, [, t]]) => `<button data-vue="${k}" title="${t}">${NOMS_VUES[k] ?? k}</button>`).join('')
  document.querySelectorAll<HTMLButtonElement>('[data-vue]').forEach((b) => (b.onclick = () => cadrer(b.dataset.vue!)))
}

// ─── Les caméras ─────────────────────────────────────────────────────────────────────────────────
const VUES: Record<NomLieu, Record<string, [number[], string]>> = {
  place: {
    large: [[0.6, 4.0, 9.3, 0.3, 1.0, -2.2], 'La place du village : un carrefour. Touche une porte, un bras du poteau ou un chemin.'],
    jeu: [[0.4, 2.2, 5.2, 0.3, 0.5, -0.6], 'La zone de jeu, devant la fontaine'],
    poste: [[-2.6, 1.6, -0.8, -3.6, 1.2, -4.2], 'La poste : la porte pour entrer, l\'enseigne à l\'enveloppe'],
    auberge: [[1.6, 1.8, -0.2, 1.0, 2.0, -4.2], 'L\'auberge : la porte (dormir), le balcon, la girouette'],
    boulangerie: [[2.6, 1.5, -0.6, 5.7, 1.1, -1.9], 'La boulangerie : la vitrine sous le store'],
    poteau: [[2.0, 1.6, 2.6, 3.0, 1.35, 0.9], 'Le poteau indicateur : un bras par chemin, un pictogramme au bout'],
    banc: [[-1.7, 0.9, 1.0, -2.5, 0.2, -0.5], 'Le banc (une lettre peut s\'y cacher dessous) et le chat qui dort'],
  },
  rue: {
    large: [[0.0, 3.6, 9.6, 0.0, 1.2, -1.6], 'La rue de Mirabou : six maisons, six boîtes, le grand tilleul'],
    jeu: [[-0.4, 1.8, 4.8, -0.4, 0.6, -1.2], 'Le milieu de la rue, devant le tilleul'],
    boites: [[-5.0, 1.0, 1.2, -5.0, 0.45, -1.6], 'Les boîtes aux lettres : le nom écrit par le jeu, le drapeau qui se lève'],
    tilleul: [[1.0, 1.6, 1.6, 0.35, 2.6, -1.4], 'Le grand tilleul : la lettre coincée dans la fourche, la branche où Plume se pose'],
    bout: [[-6.5, 1.8, 3.0, -10.0, 0.6, -0.4], 'Le bout de la rue : le chemin qui revient à la place'],
  },
}
const NOMS_VUES: Record<string, string> = { large: 'Plan large', jeu: 'Zone de jeu', poste: 'Poste', auberge: 'Auberge', boulangerie: 'Boulangerie', poteau: 'Poteau', banc: 'Banc', boites: 'Boîtes', tilleul: 'Tilleul', bout: 'Vers la place' }
let vue = 'large'
function cadrer(nom: string): void {
  const v = VUES[ici.nom][nom] ?? VUES[ici.nom].large
  vue = nom
  cam.poser(v[0])
  $('#quoi').textContent = v[1]
  document.querySelectorAll<HTMLButtonElement>('[data-vue]').forEach((x) => x.classList.toggle('actif', x.dataset.vue === nom))
}

// ─── Ce qui se touche : les zones déclarées par l'atelier, et les petites bêtes ──────────────────────
// Une lueur douce et pulsée (comme les cases du casier), visible quand on demande « ce qui se touche ».
const lueur = new MeshBasicMaterial({ color: '#FFE08A', transparent: true, opacity: 0.3, depthWrite: false })
const zones: { lieu: Lieu; o: Objet; nom: string; m: Mesh }[] = []
for (const l of Object.values(LIEUX)) {
  for (const [id, o] of l.T.meubles) {
    const fz = o.fiche.zones ?? {}
    const liste = Object.entries(fz).map(([nom, z]) => ({ nom, centre: z.centre, demi: z.demi }))
    // Ce qui n'a pas de zone mais se touche (moineau, boîte, fontaine, banc, tilleul) : sa boîte englobante.
    if (!liste.length && /^(moineau|boite|fontaine|banc|papillon)/.test(id)) {
      const b = new Box3().setFromObject(o.racine), c = b.getCenter(new Vector3()), d = b.getSize(new Vector3()).multiplyScalar(0.5)
      o.racine.worldToLocal(c)
      const s = o.racine.scale.x
      liste.push({ nom: id, centre: [c.x, c.y, c.z], demi: [d.x / s, d.y / s, d.z / s] })
    }
    for (const z of liste) {
      const m = new Mesh(new BoxGeometry(2, 2, 2), lueur)
      m.position.set(...z.centre)
      m.scale.set(...z.demi)
      m.visible = false
      o.racine.add(m)
      zones.push({ lieu: l, o, nom: z.nom, m })
    }
  }
}
let voirTouche = false

// Les places des habitants de la rue (devant leur porte, à leur fenêtre) : des repères en attendant leurs modèles.
const habitants = new Group()
habitants.visible = false
R.monde.add(habitants)
for (const [id, o] of LIEUX.rue.T.meubles) {
  if (!id.startsWith('maison.')) continue
  for (const [p, pl] of Object.entries(o.fiche.places ?? {})) {
    const m = new Mesh(new BoxGeometry(0.3, p === 'fenetre' ? 0.5 : 0.9, 0.3), new MeshBasicMaterial({ color: p === 'fenetre' ? '#7FB0E0' : '#E08A5A', transparent: true, opacity: 0.55 }))
    m.position.set(pl.en[0], (pl.y ?? 0) + (p === 'fenetre' ? 0.75 : 0.45), pl.en[1]).applyMatrix4(o.racine.matrixWorld)
    habitants.add(m)
  }
}
let voirHabitants = false

// ─── La vie de la place ──────────────────────────────────────────────────────────────────────────
// Chaque petite bête a son état : le moineau qui s'envole (depuis), le chat qui lève la tête (depuis).
const depuis = new Map<string, number>()
const drapeaux = new Map<string, number>()          // boîte → instant où son drapeau a été levé (ou baissé : négatif)
let horloge = 0
function vivre(l: Lieu, t: number): void {
  animer(l.poses, t)
  for (const p of l.poses) {
    const id = p.d.id ?? '', o = p.o, [x, z] = p.d.en, ph = p.phase
    if (id.startsWith('moineau')) {
      const d = depuis.get(l.nom + id)
      const k = d === undefined ? 99 : t - d
      if (k < 3.2) {
        // Il s'envole en arc, fait un tour au-dessus de la place, et revient se poser.
        const a = Math.min(1, k / 3.2), h = Math.sin(a * Math.PI) * 2.2, r = Math.sin(a * Math.PI) * 1.6
        o.position.set(x + Math.sin(a * Math.PI * 2 + ph) * r, h, z + Math.cos(a * Math.PI * 2 + ph) * r * 0.6 - r * 0.4)
        o.racine.rotation.set(0, (p.d.lacet ?? 0) + a * Math.PI * 2, 0)
        o.racine.scale.set(1, 1 + 0.3 * Math.sin(t * 40), 1)
      } else {
        // Au sol : petits sauts et coups de bec, chacun à son rythme.
        const s = (t * 0.9 + ph) % 3
        const saut = s > 2.4 ? Math.sin(((s - 2.4) / 0.6) * Math.PI) * 0.05 : 0
        const bec = s < 1.6 ? Math.max(0, Math.sin(s * 9)) * 0.55 : 0
        o.position.set(x + Math.floor((t * 0.9 + ph) / 3) % 2 * 0.06, saut, z)
        o.racine.rotation.set(0, (p.d.lacet ?? 0) + Math.floor((t * 0.9 + ph) / 3) * 0.9, -bec)
        o.racine.scale.set(1, 1, 1)
      }
    } else if (id === 'chat') {
      const d = depuis.get(l.nom + id), k = d === undefined ? 9 : t - d
      const leve = k < 2.6 ? Math.sin(Math.min(1, k / 2.6) * Math.PI) : 0
      o.racine.scale.set(0.9, 0.9 * (1 + 0.025 * Math.sin(t * 1.6) + 0.12 * leve), 0.9)
      o.racine.rotation.set(0, (p.d.lacet ?? 0) + 0.25 * leve, 0.12 * leve)
    } else if (p.d.objet === 'place_chat_queue') {
      o.racine.rotation.set(0, 0.35 * Math.sin(t * 1.3) + 0.15 * Math.sin(t * 3.1), 0)
    } else if (id.startsWith('papillon')) {
      const a = t * 0.8 + ph
      o.position.set(x + Math.cos(a) * 0.45, (p.d.y ?? 0.5) + Math.sin(t * 2.3 + ph) * 0.12, z + Math.sin(a * 1.3) * 0.35)
      o.racine.rotation.set(0, -a - Math.PI / 2, 0)
      o.racine.scale.set(1, 1, 0.25 + 0.75 * Math.abs(Math.sin(t * 14 + ph)))
    } else if (id === 'girouette') {
      const d = depuis.get(l.nom + id), k = d === undefined ? 9 : t - d
      o.racine.rotation.y = 0.6 * Math.sin(t * 0.21) + 0.25 * Math.sin(t * 0.67 + 1) + (k < 2 ? (1 - Math.cos((k / 2) * Math.PI)) * Math.PI : 0)
    } else if (id.startsWith('drapeau.')) {
      const d = drapeaux.get(id.slice(8)) ?? -99, k = Math.min(1, Math.abs(t - Math.abs(d)) / 0.5)
      lever(p, d > 0 ? k : 1 - (d === -99 ? 1 : k))
    }
  }
}

// ─── Toucher ─────────────────────────────────────────────────────────────────────────────────────
const NOMS: Record<string, string> = {
  'village.poste': 'la poste', 'village.boulangerie': 'la boulangerie', 'village.rue-de-mirabou': 'la rue de Mirabou', 'port.quai': 'le port',
  'riviere.rive-ouest': 'le chemin du moulin (fermé avant la fin du prologue)', 'village.place': 'la place',
}
const rayon = new Raycaster(), doigt = new Vector2()
let appui: { x: number; y: number } | null = null
const canvas = $<HTMLCanvasElement>('#vue')
canvas.addEventListener('pointerdown', (e) => (appui = { x: e.clientX, y: e.clientY }))
canvas.addEventListener('pointerup', (e) => {
  if (!appui || Math.hypot(e.clientX - appui.x, e.clientY - appui.y) > 8) return
  doigt.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1)
  rayon.setFromCamera(doigt, R.camera)
  const vus = zones.filter((z) => z.lieu === ici).map((z) => z.m)
  vus.forEach((m) => (m.visible = true))
  const h = rayon.intersectObjects(vus, false)[0]
  vus.forEach((m) => (m.visible = voirTouche))
  if (h) toucher(zones.find((z) => z.m === h.object)!)
})
function toucher(z: (typeof zones)[number]): void {
  const id = z.o.id
  briller(z.m)
  const s = ici.sorties.find((x) => x.touche === id && (x.zone ?? id) === z.nom)
  if (s?.vers === 'village.rue-de-mirabou' || s?.vers === 'village.place') { $('#quoi').textContent = `En route vers ${NOMS[s.vers]}…`; aller(s.vers === 'village.place' ? 'place' : 'rue'); return }
  if (s?.vers) { $('#quoi').textContent = `Ici, on ira vers ${NOMS[s.vers] ?? s.vers} (ce lieu n'est pas dans cette page).`; return }
  if (s?.choix) { $('#quoi').textContent = 'La porte de l\'auberge : à la fin du prologue, on y entre pour dormir.'; return }
  if (/^(moineau|chat|girouette)/.test(id)) {
    depuis.set(ici.nom + id, horloge)
    if (id.startsWith('moineau')) for (const p of ici.poses) if (p.d.id?.startsWith('moineau')) depuis.set(ici.nom + p.d.id, horloge + Math.random() * 0.2)
    return
  }
  if (id.startsWith('boite.')) { const c = id.slice(6), d = drapeaux.get(c) ?? -99; drapeaux.set(c, d > 0 ? -horloge : horloge || 0.001); return }
  if (id === 'fontaine') { $('#quoi').textContent = 'La fontaine : on peut s\'y asseoir, l\'eau retombe de la vasque.'; return }
  if (id === 'banc') { $('#quoi').textContent = 'Le banc : on regarde dessous, derrière, devant (une lettre peut s\'y cacher).'; return }
  if (id === 'panneau') { $('#quoi').textContent = 'Le panneau d\'affichage : la gazette y sera punaisée.'; return }
  if (id === 'tilleul') { $('#quoi').textContent = 'Le grand tilleul : Plume y vole chercher la lettre coincée.'; return }
}
function briller(m: Mesh): void {
  const was = m.visible
  m.visible = true
  m.userData.brille = horloge
  setTimeout(() => (m.visible = was && voirTouche), 450)
}

// ─── Aller d'un lieu à l'autre : fondu au noir, puis le plan large du lieu suivant ─────────────────
const fondu = $('#fondu')
fondu.style.cssText = 'position:fixed;inset:0;background:#000;opacity:0;pointer-events:none;transition:opacity .45s'
function aller(nom: NomLieu): void {
  fondu.style.opacity = '1'
  setTimeout(() => { montrer(LIEUX[nom]); cadrer('large'); fondu.style.opacity = '0' }, 480)
}

// ─── Les boutons ─────────────────────────────────────────────────────────────────────────────────
document.querySelectorAll<HTMLButtonElement>('[data-lieu]').forEach((b) => (b.onclick = () => aller(b.dataset.lieu as NomLieu)))
$('#touche').onclick = (e) => { voirTouche = !voirTouche; (e.target as HTMLElement).classList.toggle('actif', voirTouche); montrer(ici) }
$('#habitants').onclick = (e) => { voirHabitants = !voirHabitants; (e.target as HTMLElement).classList.toggle('actif', voirHabitants); montrer(ici) }
$('#plume').classList.add('actif')
$('#plume').onclick = (e) => { for (const l of Object.values(LIEUX)) { const p = l.T.persos.get('plume')!; p.racine.visible = !p.racine.visible && l === ici } ; (e.target as HTMLElement).classList.toggle('actif', ici.T.persos.get('plume')!.racine.visible) }
$('#chiffres').onclick = () => { $('#mesures').hidden = !$('#mesures').hidden }
type FicheO = { nom: string; mesures: { triangles: number; glb: number; png: number }; controle: { erreurs: unknown[] } }
function mesures(): string {
  return Object.values(LIEUX).map((l) => {
    const noms = [...new Set(lire(FICHIERS[l.nom]).map((d) => d.objet))]
    const lignes = noms.map((id) => FICHES[`../modele/objets/${id}.json`] as FicheO)
    return `<p><b>${l.nom === 'place' ? 'La place' : 'La rue de Mirabou'}</b></p><table><tr><th>Objet</th><th>Triangles</th><th>Poids</th><th>Fabrication</th></tr>
    ${lignes.map((fi) => `<tr><td>${fi.nom}</td><td>${fi.mesures.triangles}</td><td>${Math.round((fi.mesures.glb + fi.mesures.png) / 1024)} ko</td><td>${fi.controle.erreurs.length ? 'à reprendre' : 'propre'}</td></tr>`).join('')}</table>`
  }).join('') + '<p>Aucun texte n\'est peint : les noms des boîtes viennent des fiches ; les bras du poteau attendent les noms des lieux (à écrire).</p>'
}
$('#mesures').innerHTML = mesures()

// ─── La boucle ───────────────────────────────────────────────────────────────────────────────────
function poser(t: number): void {
  horloge = t
  for (const p of ici.T.persos.values()) { p.mouvoir(t); p.poserPieds(); p.racine.updateMatrixWorld(true) }
  vivre(ici, t)
  lueur.opacity = 0.18 + 0.14 * Math.sin(t * 3.2)
}
montrer(params.get('lieu') === 'rue' ? LIEUX.rue : LIEUX.place)
cadrer(params.get('vue') ?? 'large')
const debut = performance.now()
let avant = 0
R.renderer.setAnimationLoop(() => {
  const t = Math.max(0, (performance.now() - debut) / 1000)     // jamais négatif (Android)
  cam.image(Math.min(0.1, t - avant))
  avant = t
  poser(t)
  R.renderer.render(R.monde, R.camera)
})

// Pour les captures (outils/vues.cjs).
declare global { interface Window { essai: unknown } }
window.essai = {
  voir(x: number, v: string) { R.renderer.setAnimationLoop(null); const [l, w] = (v || 'place:large').split(':'); if (LIEUX[l as NomLieu] !== ici) montrer(LIEUX[l as NomLieu]); cadrer(w ?? 'large'); poser(x); R.renderer.render(R.monde, R.camera) },
  camera(px: number, py: number, pz: number, tx: number, ty: number, tz: number) { R.cadrer([px, py, pz, tx, ty, tz]); R.renderer.render(R.monde, R.camera) },
  option(o: string, on: boolean) { if (o === 'touche') voirTouche = on; if (o === 'habitants') voirHabitants = on; if (o === 'drapeaux') for (const c of boites.cases ?? []) drapeaux.set(c.id, on ? 0.001 : -99); montrer(ici) },
  regler() {},
}
void vue
