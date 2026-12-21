// Les décors du village (lot H du 21/12) : la place, carrefour du village, et la rue de Mirabou. Deux lieux
// montés dans la même page (scene/place.decor.json, scene/rue.decor.json) ; on passe de l'un à l'autre par un
// fondu, en touchant le bras du poteau ou le bout du chemin (avant-goût de la navigation commune, lot N).
// La place est vivante (demande de Jérémie : « des petits animaux, des objets animés, parfois cliquables ») :
// moineaux qui picorent et s'envolent quand on les touche, chat roux qui dort et lève la tête, papillons,
// girouette qui tourne. Dans la rue, toucher une boîte lève son drapeau.
// Les noms des boîtes viennent des fiches (monde.ts, boites-aux-lettres) ; les bras du poteau restent vierges
// tant que les fiches ne nomment pas les lieux. Plume est là pour l'échelle.
import { Box3, BoxGeometry, Color, Fog, Group, Mesh, MeshBasicMaterial, Raycaster, Vector2, Vector3, type DirectionalLight, type Object3D } from 'three'
import andika from '../../../node_modules/@fontsource/andika/files/andika-latin-400-normal.woff2?inline'
import { Camera } from './camera'
import { ajouter, animer, lever, lire, placer, sorties, type Pose, type Sortie } from './decor'
import { ELEMENTS } from '../../../src/adventure/histoire/monde'
import { ecrire } from './ecriteaux'
import { Lanterne } from './lanterne'
import { Meteo, TEMPS } from './meteo'
import { octets, rendu } from './rendu'
import { detailsDuSol } from './sol-village'
import { Tableau, type DefTableau, type Objet, type Ressources } from './tableau'
import './page.css'

const GLB = import.meta.glob(['../modele/plume/plume.glb', '../modele/objets/{place,rue,village,ile}_*.glb', '../modele/objets/{quai_reverbere,quai_tonneau,quai_pot_fleurs,lettre,boulangerie,grenier_lanterne}.glb'], { query: '?inline', import: 'default', eager: true }) as Record<string, string>
const PNG = import.meta.glob(['../modele/plume/plume.png', '../modele/objets/{place,rue,village,ile}_*.png', '../modele/objets/{quai_reverbere,quai_tonneau,quai_pot_fleurs,lettre,boulangerie,grenier_lanterne}.png'], { query: '?inline', import: 'default', eager: true }) as Record<string, string>
const FICHES = import.meta.glob(['../modele/plume/plume.json', '../modele/objets/{place,rue,village,ile}_*.json', '../modele/objets/{quai_reverbere,quai_tonneau,quai_pot_fleurs,lettre,boulangerie,grenier_lanterne}.json'], { import: 'default', eager: true }) as Record<string, unknown>
const VILLAGE = (await import('../scene/village.json')).default as unknown as { lieux: Record<string, { decor: string; en: [number, number]; lacet: number }> }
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
R.monde.fog = new Fog('#CFE7F3', 32, 75)          // assez loin pour voir le bout de la rue depuis la place
R.camera.far = 110
R.camera.updateProjectionMatrix()
R.orbit.maxDistance = 22
let soleil!: DirectionalLight
R.monde.traverse((o) => {
  const l = o as DirectionalLight
  if (l.isDirectionalLight && l.castShadow) {
    soleil = l
    Object.assign(l.shadow.camera, { left: -11, right: 11, top: 9, bottom: -9, near: 1, far: 34 })
    l.shadow.camera.updateProjectionMatrix()
  }
})
R.monde.add(soleil.target)
let voirPlume = true
const cam = new Camera(R)

// ─── Les deux lieux ──────────────────────────────────────────────────────────────────────────────
interface Lieu { nom: NomLieu; T: Tableau; poses: Pose[]; sorties: Sortie[]; racines: Object3D[]; groupe: Group }
const PLUME_EN: Record<NomLieu, [number, number, number]> = { place: [0.5, 1.3, -0.3], rue: [-0.6, 0.2, 0.2] }
async function monter(nom: NomLieu): Promise<Lieu> {
  const decor = lire(FICHIERS[nom])
  const [x, z, l] = PLUME_EN[nom]
  // La lanterne de Plume (la nuit) : un objet de la place, tenu par la Plume du lieu où l'on est.
  const objets = nom === 'place' ? [{ id: 'lanterne', objet: 'grenier_lanterne', en: [0, 0] as [number, number] }] : []
  const def = ajouter({ nom, meubles: [], objets, personnages: [{ id: 'plume', modele: 'plume', en: [x, z], lacet: l }], jeu: 0.002 } as DefTableau, decor)
  const T = await Tableau.monter(def, res)
  await R.habiller(T, (c) => PNG['../modele/' + c])
  const poses = placer(T, decor)
  const racines = [...T.meubles.values()].map((o) => o.racine).filter((r) => r.parent === R.monde)
  racines.push(T.persos.get('plume')!.racine)
  // Un seul village : le lieu est posé à sa place (scene/village.json) ; depuis la place, on voit la vraie rue.
  const ou = Object.values(VILLAGE.lieux).find((l) => l.decor === nom)!
  const groupe = new Group()
  groupe.position.set(ou.en[0], 0, ou.en[1])
  groupe.rotation.y = ou.lacet
  for (const r of racines) groupe.add(r)
  const sol = detailsDuSol(nom)            // touffes, fleurettes, cailloux (charte des matières, lot V)
  if (sol) groupe.add(sol)
  R.monde.add(groupe)
  groupe.updateMatrixWorld(true)
  return { nom, T, poses, sorties: sorties(FICHIERS[nom]), racines, groupe }
}
const LIEUX = { place: await monter('place'), rue: await monter('rue') }

// ─── Le temps qu'il fait (src/meteo.ts, lot TA de la nuit de tempête) : #temps=nuit, tempete, matin… ──────────
const meteo = new Meteo(R, { cap: 0.9 })
for (const l of Object.values(LIEUX)) meteo.plierDecor(l.poses)
const lanterne = new Lanterne(LIEUX.place.T.objets.get('lanterne')!)
R.monde.add(lanterne.lumiere.lumiere)
meteo.regler((params.get('temps') ?? 'jour') as 'jour', true)

// Les noms des boîtes (fiches : cases de boites-aux-lettres), les enseignes et les bras du poteau (fiches : ECRITEAUX,
// mots demandés par Jérémie le 21/12 à 12 h 36) : src/ecriteaux.ts, commun avec la tournée jouable.
const boites = ELEMENTS.find((e) => e.id === 'boites-aux-lettres')!
for (const l of Object.values(LIEUX)) ecrire(R.renderer, (id) => l.T.meubles.get(id))

let ici: Lieu = LIEUX.place
function montrer(l: Lieu): void {
  ici = l
  lanterne.porter(l.T.persos.get('plume')!)
  for (const x of Object.values(LIEUX)) x.T.persos.get('plume')!.racine.visible = x === l && voirPlume
  // Le soleil suit le lieu : ses ombres couvrent le lieu où l'on est.
  const c = new Vector3(0, 0, -1.5).applyMatrix4(l.groupe.matrixWorld)
  soleil.target.position.copy(c)
  soleil.position.copy(c).add(new Vector3(-6, 9, 5))
  zones.forEach((z) => (z.m.visible = voirTouche))
  habitants.visible = voirHabitants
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
    large: [[-8.6, 3.3, 1.6, 1.5, 0.8, -1.0, 50], 'La rue de Mirabou : six maisons, six boîtes, le grand tilleul, des maisons en face'],
    face: [[0.0, 1.8, 2.15, 0.0, 1.35, -2.3, 72], 'Les maisons des habitants, vues du trottoir d\'en face'],
    jeu: [[-0.2, 1.6, 2.1, -0.1, 0.55, -2.6, 60], 'Le milieu de la rue, devant l\'aire de jeux et le tilleul'],
    jeux: [[0.4, 1.5, 0.3, -0.3, 0.5, -3.2, 60], 'L\'aire de jeux : balançoire, toboggan, bac à sable, et le tilleul dans le coin'],
    boites: [[-5.0, 1.0, 1.2, -5.0, 0.45, -1.6], 'Les boîtes aux lettres : le nom écrit par le jeu, le drapeau qui se lève'],
    tilleul: [[2.3, 1.5, 0.4, 1.6, 2.3, -3.1, 60], 'Le grand tilleul : la lettre coincée dans la fourche, la branche où Plume se pose'],
    bout: [[-4.2, 1.6, -0.1, -11.5, 0.9, -0.3], 'Vers la place : la fontaine, la poste et l\'auberge'],
    virage: [[6.0, 1.7, -0.9, 10.6, 1.8, 4.2, 60], 'Le bout de la rue : elle tourne vers la gare (on n\'y va pas encore)'],
  },
}
const NOMS_VUES: Record<string, string> = { face: 'Les maisons', large: 'Plan large', jeu: 'Zone de jeu', poste: 'Poste', auberge: 'Auberge', boulangerie: 'Boulangerie', poteau: 'Poteau', banc: 'Banc', boites: 'Boîtes', tilleul: 'Tilleul', jeux: 'Aire de jeux', bout: 'Vers la place', virage: 'Le virage' }
let vue = 'large'
function cadrer(nom: string): void {
  const v = VUES[ici.nom][nom] ?? VUES[ici.nom].large
  vue = nom
  // Les vues sont écrites dans le repère du lieu : on les pose dans le village.
  const m = ici.groupe.matrixWorld, a = new Vector3(v[0][0], v[0][1], v[0][2]).applyMatrix4(m), b = new Vector3(v[0][3], v[0][4], v[0][5]).applyMatrix4(m)
  cam.ouvrir(v[0][6] ?? null)          // une rue étroite : on ouvre l'angle au lieu de reculer dans les maisons
  if (v[0][6] === undefined) { R.camera.fov = 32; R.camera.updateProjectionMatrix() }
  cam.poser([a.x, a.y, a.z, b.x, b.y, b.z])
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
    // Les maisons de remplissage (sans id) ne se touchent pas : seules répondent celles qui comptent.
    if (id.startsWith('decor')) continue
    if (!liste.length && /^(moineau\.\d+$|boite|fontaine|banc|papillon|facade\.boulangerie)/.test(id)) {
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
const TOILETTE = 7          // secondes : se redresser, faire sa toilette, se recoucher
const lisse = (x: number) => { const u = Math.min(1, Math.max(0, x)); return u * u * (3 - 2 * u) }
const drapeaux = new Map<string, number>()          // boîte → instant où son drapeau a été levé (ou baissé : négatif)
let horloge = 0
const bases = new Map<string, Vector3>()
function vivre(l: Lieu, t: number): void {
  animer(l.poses, t)
  for (const p of l.poses) {
    const id = p.d.id ?? '', o = p.o, [x, z] = p.d.en, ph = p.phase
    if (/^moineau\.\d+\.[gd]$/.test(id)) {
      // Les ailes : repliées le long du dos au sol, ouvertes et battantes en vol (celle de droite tournée d'un demi-tour).
      const d = depuis.get(l.nom + id.slice(0, -2)), k = d === undefined ? 99 : t - d
      const vol = k < 3.2 ? Math.min(1, k / 0.15, (3.2 - k) / 0.2) : 0
      const s = id.endsWith('.g') ? 1 : -1
      o.racine.rotation.set(0, (s > 0 ? 0 : Math.PI) - s * 1.4 * (1 - vol), 0)
      o.racine.rotateX(-vol * (0.25 + 0.75 * Math.sin(t * 26)))
    } else if (id.startsWith('moineau')) {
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
    } else if (id === 'chat' || id === 'chat.tete' || id === 'chat.pattes') {
      // Le chat dort (il respire, la tête posée) ; touché : il se redresse assis, fait sa toilette, se recouche.
      const d = depuis.get(l.nom + 'chat'), k = d === undefined ? 99 : t - d
      const assis = k < 1 ? lisse(k) : k < TOILETTE - 1.2 ? 1 : k < TOILETTE ? 1 - lisse((k - (TOILETTE - 1.2)) / 1.2) : 0
      const leche = k > 1.2 && k < TOILETTE - 1.4 ? 1 : 0
      if (id === 'chat') {
        o.racine.rotation.z = 0.55 * assis
        o.racine.scale.y = o.racine.scale.x * (1 + 0.025 * Math.sin(t * 1.6) * (1 - assis))
      } else if (id === 'chat.pattes') {
        // Assis, les pattes avant descendent droit jusqu'à l'assise (de l'épaule levée : 0,23 m plus bas).
        const droit = -Math.PI / 2 + 0.08 - 0.55 + 0.12
        o.racine.rotation.set(0, 0, droit * assis)
        o.racine.scale.set(1 + 1.15 * assis, 1, 1)
      } else {
        // La tête reste droite quand il s'assoit ; elle dort penchée, ou lèche le poitrail à petits coups.
        const coup = Math.max(0, Math.sin((k - 1.2) * 9))
        o.racine.rotation.set(0.25 * leche * Math.sin((k - 1.2) * 1.3), 0, -0.55 * assis - 0.18 * (1 - assis) + leche * (-0.55 - 0.25 * coup) + 0.03 * Math.sin(t * 1.6) * (1 - assis))
      }
    } else if (id === 'toboggan.ourson' || id === 'sable.seau' || id === 'ballon' || id === 'escargot') {
      // L'aire de jeux : ce qu'on touche fait une petite farce, puis revient à sa place.
      if (!bases.has(id)) bases.set(id, o.position.clone())
      const b = bases.get(id)!
      const d = depuis.get(l.nom + id.split('.')[0]), k = d === undefined ? 99 : t - d
      o.position.copy(b)
      o.racine.rotation.set(0, 0, 0)
      o.racine.scale.set(1, 1, 1)
      if (id === 'toboggan.ourson') {
        // L'ourson glisse le long du toboggan, reste un peu en bas, puis remonte d'un grand bond.
        if (k < 0.25) o.position.y += 0.06 * Math.sin((k / 0.25) * Math.PI)
        else if (k < 1.1) { const u = (k - 0.25) / 0.85, v = u * u; o.position.x += 1.27 * v; o.position.y -= 0.83 * v; o.racine.rotation.z = -0.55 }
        else if (k < 3.4) { o.position.x += 1.27; o.position.y -= 0.83; o.racine.rotation.z = -0.55 * Math.max(0, 1 - (k - 1.1) * 3) + 0.08 * Math.sin((k - 1.1) * 9) * Math.exp(-(k - 1.1) * 2) }
        else if (k < 4.1) { const u = (k - 3.4) / 0.7; o.position.x += 1.27 * (1 - u); o.position.y += -0.83 * (1 - u) + 0.7 * Math.sin(u * Math.PI); o.racine.rotation.z = u * Math.PI * 2 }
      } else if (id === 'sable.seau') {
        // Le seau saute, fait la culbute et retombe.
        if (k < 0.9) { const u = k / 0.9; o.position.y += 1.4 * u * (1 - u); o.racine.rotation.x = u * Math.PI * 2 }
      } else if (id === 'ballon') {
        // Trois rebonds qui s'amortissent, en tournant.
        if (k < 2.4) { o.position.y += 0.5 * Math.exp(-k * 1.3) * Math.abs(Math.sin(k * 4.2)); o.racine.rotation.z = -k * 5 * Math.exp(-k * 0.6) }
      } else {
        // L'escargot se promène sur le muret (va et vient, très lentement) ; touché, il rentre dans sa coquille.
        const w = Math.sin(t * 0.04 + ph)
        o.position.x += 1.3 * w
        o.racine.rotation.y = Math.cos(t * 0.04 + ph) >= 0 ? 0 : Math.PI
        if (k < 3.5) { const r = Math.min(1, k / 0.2, (3.5 - k) / 0.5); o.racine.scale.set(1 - 0.5 * r, 1 - 0.2 * r, 1) }
      }
    } else if (id === 'balancoire.siege') {
      // Le siège se balance doucement au vent ; poussé (touché), il part en grands allers-retours qui s'amortissent.
      const d = depuis.get(l.nom + 'balancoire'), k = d === undefined ? 99 : t - d
      o.racine.rotation.x = 0.06 * (1 + 4 * meteo.souffle) * Math.sin(t * 1.1) + (k < 8 ? 0.55 * Math.exp(-k * 0.35) * Math.sin(k * 3.2) : 0)
    } else if (id === 'chat.queue') {
      o.racine.rotation.set(0, 0.35 * Math.sin(t * 1.3) + 0.15 * Math.sin(t * 3.1), 0)
    } else if (id.startsWith('papillon')) {
      const a = t * 0.8 + ph
      o.position.set(x + Math.cos(a) * 0.45, (p.d.y ?? 0.5) + Math.sin(t * 2.3 + ph) * 0.12, z + Math.sin(a * 1.3) * 0.35)
      o.racine.rotation.set(0, -a - Math.PI / 2, 0)
      o.racine.scale.set(1, 1, 0.25 + 0.75 * Math.abs(Math.sin(t * 14 + ph)))
      o.racine.visible = meteo.actuel.nuit < 0.5 && meteo.actuel.pluie < 0.3          // la nuit, sous la pluie : à l'abri
    } else if (id === 'jets') {
      // Les filets : translucides, ils miroitent (l'eau qui coule).
      o.racine.traverse((m) => { const x = (m as Mesh).material as MeshBasicMaterial | undefined; if (x) { x.transparent = true; x.depthWrite = false; x.opacity = 0.55 + 0.12 * Math.sin(t * 13) } })
      o.racine.scale.set(1, 1 + 0.015 * Math.sin(t * 9), 1)
    } else if (id === 'eau') {
      // L'eau de la fontaine : la nappe frémit (reflets qui glissent), monte et descend à peine.
      o.racine.rotation.y = 0.18 * Math.sin(t * 0.7) + 0.06 * Math.sin(t * 2.3)
      o.position.y = p.y + 0.004 * Math.sin(t * 2.1)
    } else if (id.startsWith('rond.')) {
      // Un rond s'élargit là où tombe un filet, puis s'efface, et recommence.
      const k = ((t + ph * 0.37) % 1.6) / 1.6
      o.racine.scale.set(0.4 + 1.4 * k, 1, 0.4 + 1.4 * k)
      o.racine.traverse((m) => { const x = (m as Mesh).material as MeshBasicMaterial | undefined; if (x) { x.transparent = true; x.opacity = 0.85 * (1 - k) } })
    } else if (id === 'girouette') {
      const d = depuis.get(l.nom + id), k = d === undefined ? 9 : t - d
      // Par vent fort, elle se tourne dans le vent et tremble (src/meteo.ts : cap, souffle).
      const w = Math.min(1, meteo.actuel.vent * 1.5), calme = 0.6 * Math.sin(t * 0.21) + 0.25 * Math.sin(t * 0.67 + 1)
      o.racine.rotation.y = (1 - w) * calme + w * (-meteo.cap + 0.25 * meteo.souffle * Math.sin(t * 5.3)) + (k < 2 ? (1 - Math.cos((k / 2) * Math.PI)) * Math.PI : 0)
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
  const vus = zones.map((z) => z.m)
  vus.forEach((m) => (m.visible = true))
  // Parmi les zones sous le doigt, la plus petite chose gagne : le chat avant le banc, la boîte avant
  // le tilleul, la porte avant le sol (sinon la grande boîte du banc avale le chat couché dessus).
  const sous = rayon.intersectObjects(vus, false).map((h) => zones.find((x) => x.m === h.object)!).filter((z) => z.lieu === ici)
  vus.forEach((m) => (m.visible = voirTouche))
  const rang = (z: (typeof zones)[number]) => /^(chat|moineau|papillon|girouette|ballon|escargot)/.test(z.o.id) ? 0 : /^(boite|drapeau|balancoire|toboggan|sable)/.test(z.o.id) || z.nom === 'porte' || z.nom.startsWith('bras') ? 1 : z.o.id === 'sol' ? 3 : 2
  const z = sous.sort((a, b) => rang(a) - rang(b))[0]
  dernier = z ? `${z.o.id}/${z.nom}` : ''
  if (z) { bulle.style.left = `${e.clientX}px`; bulle.style.top = `${e.clientY}px`; toucher(z) }
})
// La réponse au toucher s'écrit dans une bulle, là où le doigt a touché (et s'efface seule).
const bulle = document.body.appendChild(document.createElement('div'))
bulle.style.cssText = 'position:fixed;transform:translate(-50%,-130%);max-width:16em;padding:.45em .8em;border-radius:1em;background:#FFF8E8;color:#3A2A1A;font:15px Andika,sans-serif;box-shadow:0 2px 8px #0004;pointer-events:none;opacity:0;transition:opacity .3s;text-align:center'
let bulleFin = 0
function dire(t: string): void {
  $('#quoi').textContent = t
  bulle.textContent = t
  bulle.style.opacity = '1'
  const fin = (bulleFin = performance.now() + 2600)
  setTimeout(() => { if (bulleFin === fin) bulle.style.opacity = '0' }, 2600)
}
let dernier = ''
const de = (n?: string) => (n ? (/^[aeiouyhâéèêîôûAEIOUYHÉ]/.test(n) ? ` d'${n}` : ` de ${n}`) : '')
function toucher(z: (typeof zones)[number]): void {
  const id = z.o.id
  briller(z.m)
  const s = z.lieu.sorties.find((x) => x.touche === id && (x.zone ?? id) === z.nom)
  if (s?.vers === 'village.rue-de-mirabou' || s?.vers === 'village.place') { dire(`En route vers ${NOMS[s.vers]}…`); aller(s.vers === 'village.place' ? 'place' : 'rue'); return }
  if (s?.vers) { dire(`Ici, on ira vers ${NOMS[s.vers] ?? s.vers} (ce lieu n'est pas dans cette page).`); return }
  if (s?.choix) { dire('La porte de l\'auberge : à la fin du prologue, on y entre pour dormir.'); return }
  const qui = boites.cases?.find((c) => id.endsWith('.' + c.id))
  if (id.startsWith('maison.')) { dire(`La porte de la maison${de(qui?.etiquette)} : l'habitant sortira sur le seuil.`); return }
  if (/^(toboggan|sable|ballon|escargot)$/.test(id)) {
    depuis.set(z.lieu.nom + id, horloge)
    if (id === 'toboggan') dire('Wiiiii !')
    return
  }
  if (/^(moineau|chat|girouette|balancoire)/.test(id)) {
    const L = z.lieu
    if (id === 'chat' && horloge - (depuis.get(L.nom + 'chat') ?? -99) < TOILETTE) return
    depuis.set(L.nom + id, horloge)
    if (id.startsWith('moineau')) for (const p of L.poses) if (p.d.id?.startsWith('moineau')) depuis.set(L.nom + p.d.id, horloge + Math.random() * 0.2)
    return
  }
  if (id.startsWith('boite.')) { const c = id.slice(6), d = drapeaux.get(c) ?? -99; drapeaux.set(c, d > 0 ? -horloge : horloge || 0.001); dire(d > 0 ? 'Le drapeau se baisse.' : `La boîte${de(qui?.etiquette)} : le drapeau se lève, il y a du courrier !`); return }
  if (id === 'fontaine') { dire('La fontaine : on peut s\'y asseoir, l\'eau retombe de la vasque.'); return }
  if (id === 'banc') { dire('Le banc : on regarde dessous, derrière, devant (une lettre peut s\'y cacher).'); return }
  if (id === 'panneau') { dire('Le panneau d\'affichage : la gazette y sera punaisée.'); return }
  if (id === 'tilleul') { dire('Le grand tilleul : Plume y vole chercher la lettre coincée.'); return }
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
$('#plume').onclick = (e) => { voirPlume = !voirPlume; montrer(ici); (e.target as HTMLElement).classList.toggle('actif', voirPlume) }
$('#chiffres').onclick = () => { $('#mesures').hidden = !$('#mesures').hidden }
type FicheO = { nom: string; mesures: { triangles: number; glb: number; png: number }; controle: { erreurs: unknown[] } }
function mesures(): string {
  return Object.values(LIEUX).map((l) => {
    const noms = [...new Set(lire(FICHIERS[l.nom]).map((d) => d.objet))]
    const lignes = noms.map((id) => FICHES[`../modele/objets/${id}.json`] as FicheO)
    return `<p><b>${l.nom === 'place' ? 'La place' : 'La rue de Mirabou'}</b></p><table><tr><th>Objet</th><th>Triangles</th><th>Poids</th><th>Fabrication</th></tr>
    ${lignes.map((fi) => `<tr><td>${fi.nom}</td><td>${fi.mesures.triangles}</td><td>${Math.round((fi.mesures.glb + fi.mesures.png) / 1024)} ko</td><td>${fi.controle.erreurs.length ? 'à reprendre' : 'propre'}</td></tr>`).join('')}</table>`
  }).join('') + '<p>Aucun texte n\'est peint : les noms des boîtes viennent des fiches ; les noms des lieux (POSTE, AUBERGE, BOULANGERIE, bras du poteau) sont ceux demandés par Jérémie, en attendant les fiches.</p>'
}
$('#mesures').innerHTML = mesures()
const tempsBoutons = () => document.querySelectorAll<HTMLButtonElement>('[data-temps]').forEach((b) => b.classList.toggle('actif', Object.entries(meteo.cible).every(([k, v]) => TEMPS[b.dataset.temps!][k as 'nuit'] === v)))
document.querySelectorAll<HTMLButtonElement>('[data-temps]').forEach((b) => (b.onclick = () => { meteo.regler(b.dataset.temps as 'jour'); tempsBoutons() }))
tempsBoutons()

// ─── La boucle ───────────────────────────────────────────────────────────────────────────────────
let tLanterne = 0
function poser(t: number): void {
  horloge = t
  for (const p of ici.T.persos.values()) { p.mouvoir(t); p.poserPieds(); p.racine.updateMatrixWorld(true) }
  for (const l of Object.values(LIEUX)) vivre(l, t)
  meteo.avancer(t)
  lanterne.o.racine.visible = meteo.actuel.nuit > 0.3 && voirPlume
  lanterne.lumiere.allumee = lanterne.o.racine.visible
  lanterne.avancer(t, Math.min(0.1, Math.max(0, t - tLanterne)), meteo)
  tLanterne = t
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
  option(o: string, on: boolean) { if (o === 'touche') voirTouche = on; if (o === 'habitants') voirHabitants = on; if (o === 'moineaux') for (const p of LIEUX.place.poses) if (/^moineau\.\d+$/.test(p.d.id ?? '')) depuis.set('place' + p.d.id, 0); if (o === 'chat') for (const l of Object.values(LIEUX)) depuis.set(l.nom + 'chat', 0); if (o === 'drapeaux') for (const c of boites.cases ?? []) drapeaux.set(c.id, on ? 0.001 : -99); montrer(ici) },
  regler() {},
  /** Le temps tout de suite (captures) ; `foudre` : un éclair à la prochaine image. */
  temps(nom: string, foudre = false) { meteo.regler(nom as 'jour', true); if (foudre) meteo.foudre(); tempsBoutons() },
  // Où toucher chaque zone visible à l'écran (pour l'essai automatique des touchers).
  cibles() {
    R.camera.updateMatrixWorld(); R.monde.updateMatrixWorld(true)
    return zones.filter((z) => z.lieu === ici).map((z) => { const v = z.m.getWorldPosition(new Vector3()).project(R.camera); return { id: z.o.id, zone: z.nom, x: (v.x + 1) / 2 * innerWidth, y: (1 - v.y) / 2 * innerHeight, dedans: Math.abs(v.x) < 1 && Math.abs(v.y) < 1 && v.z < 1 } })
  },
  dernier: () => dernier,
}
void vue
