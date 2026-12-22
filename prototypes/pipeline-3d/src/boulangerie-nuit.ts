// La boulangerie de Rosalie la nuit de la tempête (lot TB, décor sans moteur ; le jouable est au lot TJ) :
// la maison de nuit (boulangerie_nuit.py : volets accrochés à leurs gonds, store roulé, vitrine fermée, poulie de
// l'étage, gouttière), la rue, la charrette du meunier et ses six sacs de farine, la palette sous la poulie.
// Les états viennent du fichier de décor (scene/boulangerie-nuit.decor.json, « etats ») : chaque battant ouvert,
// fermé, qui claque, qui pend ou tombé ; combien de sacs restent sur la charrette, secs ou mouillés ; nuit ou matin.
// La pluie, le vent sur les arbres et la lanterne de Plume viendront de la météo commune (lot TA) : ici, le vent
// n'est que ce qu'il fait aux volets et à la bâche, et l'eau celle du caniveau et de la gouttière (eau.ts).
// « Monter un sac » montre la poulie : le sac va de la charrette à la palette (à la place du geste porter-poser,
// que le lot TJ jouera avec Plume), le crochet le prend, il monte jusqu'à la fenêtre et entre.
import './andika'
import { Box3, BoxGeometry, Color, CylinderGeometry, EdgesGeometry, Fog, Group, LineBasicMaterial, LineSegments, Mesh, MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry, PointLight, Quaternion, TorusGeometry, Vector3, type AmbientLight, type DirectionalLight, type HemisphereLight } from 'three'
import { Camera } from './camera'
import { separerArbres } from './arbres'
import { ajouter, animer, lire, placer, type Pose } from './decor'
import { Eau } from './eau'
import { lisse } from './gestes'
import { octets, rendu } from './rendu'
import { Tableau, type DefTableau, type Objet, type Ressources } from './tableau'
import { Maintenir } from './maintenir'
import { aLEcran, legende, PILOTEE, piloter, quand, surObjets } from './pilote'
import { equipeDeNuit } from './equipe-nuit'
import './page.css'

const GLB = import.meta.glob(['../modele/plume/plume.glb', '../modele/objets/boulangerie_*.glb', '../modele/objets/ile_reliefs.glb', '../modele/objets/quai_{reverbere,banc,tonneau}.glb'], { query: '?inline', import: 'default', eager: true }) as Record<string, string>
const PNG = import.meta.glob(['../modele/plume/plume.png', '../modele/objets/boulangerie_*.png', '../modele/objets/ile_reliefs.png', '../modele/objets/quai_{reverbere,banc,tonneau}.png'], { query: '?inline', import: 'default', eager: true }) as Record<string, string>
const FICHES = import.meta.glob(['../modele/plume/plume.json', '../modele/objets/boulangerie_*.json', '../modele/objets/ile_reliefs.json', '../modele/objets/quai_{reverbere,banc,tonneau}.json'], { import: 'default', eager: true }) as Record<string, unknown>
const BRUT = (await import('../scene/boulangerie-nuit.decor.json')).default
const DECOR = lire(BRUT)
const DEF = ajouter((await import('../scene/boulangerie-nuit.json')).default as unknown as DefTableau, DECOR)
const res: Ressources = { glb: async (c) => octets(GLB['../modele/' + c]), fiche: async (c) => FICHES['../modele/' + c] }
const $ = <T extends HTMLElement>(s: string) => document.querySelector<T>(s)!
const params = new URLSearchParams(location.hash.slice(1))

type EtatVolet = 'ouvert' | 'ferme' | 'claque' | 'pend' | 'tombe'
interface Etat { titre: string; volets: Record<string, EtatVolet>; sacs: number; mouilles?: boolean; matin?: boolean; vent?: number; voir?: string[] }
const ETATS = (BRUT as unknown as { etats: Record<string, Etat> }).etats

// ─── Monter le lieu ─────────────────────────────────────────────────────────────────────────────
const R = rendu($<HTMLCanvasElement>('#vue'), true)
R.camera.far = 90
R.camera.updateProjectionMatrix()
R.orbit.maxDistance = 22
const T = await Tableau.monter(DEF, res)
const poses = placer(T, DECOR)
await R.habiller(T, (c) => PNG['../modele/' + c])
separerArbres(R.monde)          // aucun arbre dans un autre
const cam = new Camera(R)
const plume = T.persos.get('plume')!
const maison = T.meubles.get('boulangerie')!
const charrette = T.meubles.get('charrette')!
const palette = T.meubles.get('palette')!
const pose = (id: string) => poses.find((p) => p.d.id === id)!
const monde = (o: Objet, c: number[]) => { o.racine.updateMatrixWorld(true); return new Vector3(...c).applyMatrix4(o.racine.matrixWorld) }
const accroche = (o: Objet, nom: string) => monde(o, o.fiche.accroches!.find((a) => a.nom === nom)!.centre)

// ─── La lumière : nuit d'orage ou matin gris ────────────────────────────────────────────────────
const lumieres = { hemi: null as HemisphereLight | null, amb: null as AmbientLight | null, soleil: null as DirectionalLight | null, lampe: null as DirectionalLight | null }
R.monde.traverse((o) => {
  const l = o as unknown as { isHemisphereLight?: boolean; isAmbientLight?: boolean; isDirectionalLight?: boolean; castShadow: boolean }
  if (l.isHemisphereLight) lumieres.hemi = o as HemisphereLight
  else if (l.isAmbientLight) lumieres.amb = o as AmbientLight
  else if (l.isDirectionalLight) { if (l.castShadow) lumieres.soleil = o as DirectionalLight; else lumieres.lampe = o as DirectionalLight }
})
lumieres.soleil!.position.set(-4, 7, 6)
Object.assign(lumieres.soleil!.shadow.camera, { left: -6, right: 6, top: 5, bottom: -2, near: 1, far: 25 })
lumieres.soleil!.shadow.camera.updateProjectionMatrix()
// Les fenêtres allumées (derrière les volets : fermés, on ne voit qu'un filet de lumière entre les battants),
// le réverbère, la lumière chaude qui sort de la fenêtre de la poulie (Rosalie y est).
const CHAUD = '#FFC870'
const RDC = 2.1
const lueurs = new Group()
for (const [x, y, z, l, h] of [[-0.85, RDC + 0.68, 0.004, 0.48, 0.6], [0.85, RDC + 0.68, 0.004, 0.48, 0.6], [-1.21, 1.1, -0.049, 0.58, 0.64]]) {
  const m = new Mesh(new PlaneGeometry(l, h), new MeshBasicMaterial({ color: CHAUD }))
  m.position.set(x, y, z)
  lueurs.add(m)
}
const lanterne = new Mesh(new BoxGeometry(0.07, 0.1, 0.07), new MeshBasicMaterial({ color: CHAUD }))
lanterne.position.set(-2.35, 1.36, 0.9)
lueurs.add(lanterne)
R.monde.add(lueurs)
const feux = [new PointLight(CHAUD, 3.5, 6, 1.6), new PointLight(CHAUD, 2.2, 4, 1.6), new PointLight(CHAUD, 1.2, 3, 1.8)]
feux[0].position.set(-2.35, 1.3, 1.0)
feux[1].position.set(0.85, RDC + 0.6, 0.5)
feux[2].position.set(-1.21, 1.1, 0.35)
R.monde.add(...feux)

function ambiance(matin: boolean): void {
  const ciel = matin ? '#B9C7CF' : '#1E2A44'
  R.monde.background = new Color(ciel)
  R.monde.fog = new Fog(matin ? ciel : '#2A3756', matin ? 18 : 16, matin ? 70 : 85)
  lumieres.hemi!.color.set(matin ? '#E8EEF2' : '#6F83B0')
  lumieres.hemi!.groundColor.set(matin ? '#8A8478' : '#2A2730')
  // (lot CR3 : la nuit un peu moins noire, 0,38 → 0,52 et 0,12 → 0,2)
  lumieres.hemi!.intensity = matin ? 1.0 : 0.52
  lumieres.amb!.intensity = matin ? 0.25 : 0.2
  lumieres.soleil!.color.set(matin ? '#F2EEE6' : '#9FB4E0')          // la lune, voilée, ou le jour blanc du matin
  lumieres.soleil!.intensity = matin ? 1.5 : 0.6
  lumieres.lampe!.intensity = matin ? 0.4 : 0.12
  lueurs.visible = !matin
  for (const f of feux) f.visible = !matin
}

// ─── L'eau : le caniveau qui déborde, la gouttière qui crache ───────────────────────────────────
const caniveau = new Eau([new Vector3(-9, 0.012, 0.87), new Vector3(9, 0.012, 0.87)], { largeur: 0.22, vitesse: 0.9, motif: 0.5 })
const gouttiere = new Eau([new Vector3()], { genre: 'chute', largeur: 0.06, vitesse: 1.6, motif: 0.25 })
const ecume = new Eau([new Vector3()], { genre: 'ecume', largeur: 0.25 })
{
  const g = accroche(maison, 'gouttiere')
  gouttiere.poser([g, g.clone().add(new Vector3(0, -0.03, 0.12)), new Vector3(g.x, 0.015, g.z + 0.3), new Vector3(g.x, 0.014, 0.85)])
  ecume.poser([new Vector3(g.x, 0.016, g.z + 0.25), new Vector3(g.x, 0.016, 0.9)])
}
R.monde.add(caniveau.mesh, gouttiere.mesh, ecume.mesh)

// ─── Le vent : des rafales irrégulières (0 calme, 1 rafale), une par chose qui bouge ─────────────
const rafale = (t: number, ph: number) => {
  const u = 0.5 + 0.5 * Math.sin(t * 1.1 + ph) * Math.sin(t * 0.43 + ph * 2.3 + 1)
  return lisse(Math.min(1, Math.max(0, (u - 0.35) / 0.5)))
}

// ─── Les volets : un battant tourne autour de son gond (y) ; « g » s'ouvre vers la gauche, « d » vers la droite ──
const VOLETS = ['e0g', 'e0d', 'e1g', 'e1d', 'cg', 'cd']
const gond = new Map(VOLETS.map((k) => [k, pose(`volet.${k}`).o.position.clone()]))
let etatVolets: Record<string, EtatVolet> = {}
/** Les battants que Plume tient (nuit jouée) et combien (0 à 1). */
const tenus = new Set<string>()
let tenue = 0
/** θ = 0 fermé, π ouvert contre le mur. */
function battant(k: string, theta: number, travers = 0): void {
  const p = pose(`volet.${k}`), d = k.endsWith('d')
  p.o.position.copy(gond.get(k)!)
  p.o.racine.rotation.set(0, d ? Math.PI + theta : -theta, travers)
}
function volets(t: number, vent: number): void {
  for (const [i, k] of VOLETS.entries()) {
    const e = etatVolets[k] ?? etatVolets['*'] ?? 'ouvert'
    const p = pose(`volet.${k}`)
    if (e === 'ouvert') battant(k, Math.PI - 0.06 * vent * rafale(t * 3, i))
    else if (e === 'ferme') battant(k, 0.004 * vent * Math.sin(t * 23 + i))          // crocheté : il frémit à peine
    else if (e === 'claque') {
      // la rafale le rabat d'un coup contre la fenêtre, puis il repart : il rebondit un peu en claquant
      const r = rafale(t, i * 1.9), choc = r > 0.92 ? Math.abs(Math.sin(t * 30)) * 0.08 * (1 - r) * 12 : 0
      // tenu par Plume (nuit jouée, lot TJ) : elle le ramène contre la fenêtre pendant qu'on le croche
      const tenu = tenus.has(k) ? 1 - tenue : 1
      battant(k, (Math.PI * (1 - r * 0.98) + choc) * tenu)
    } else if (e === 'pend') {
      battant(k, 2.3 + 0.08 * Math.sin(t * 1.7), 0)
      p.o.racine.rotation.z = (k.endsWith('d') ? -1 : 1) * 0.38          // tenu par un seul gond, de travers
      p.o.position.y = gond.get(k)!.y - 0.08
    } else {
      // tombé : à plat sur le trottoir, devant la fenêtre
      const g = gond.get(k)!
      p.o.racine.rotation.set(-Math.PI / 2, 0, k.endsWith('d') ? 2.6 : 0.4)
      p.o.position.set(g.x + 0.15, 0.025, 1.05)
    }
  }
}

// ─── Les sacs : sur la charrette (les premiers `n`), les autres montés à l'étage ───────────────────
let sacsSurCharrette = 6
let mouilles = false
function sacs(): void {
  for (let i = 0; i < 6; i++) {
    for (const [genre, vu] of [['sac', !mouilles], ['sac-mouille', mouilles]] as const) {
      const o = pose(`${genre}.${i}`).o
      o.racine.visible = vu && i < sacsSurCharrette
      if (i < sacsSurCharrette) {
        const e = charrette.emplacement(`place.${i}`)
        o.position.copy(e.pos)
        o.tour.copy(e.q)
      }
    }
  }
}

// ─── La poulie : la corde, le crochet ; « monter un sac » ─────────────────────────────────────────
const haut = accroche(maison, 'poulie')
const fer = new MeshStandardMaterial({ color: '#3D4148', roughness: 0.6 })
const corde = new Mesh(new CylinderGeometry(0.008, 0.008, 1, 6), new MeshStandardMaterial({ color: '#D8BE86', roughness: 0.9 }))
const crochet = new Mesh(new TorusGeometry(0.03, 0.007, 6, 12, Math.PI * 1.4), fer)
R.monde.add(corde, crochet)
const REPOS = 1.25                        // hauteur du crochet au repos
function pendre(y: number): void {
  corde.scale.y = haut.y - y
  corde.position.set(haut.x, (haut.y + y) / 2, haut.z)
  crochet.position.set(haut.x, y - 0.02, haut.z)
}
pendre(REPOS)
let montee: { t0: number; i: number } | null = null
const DUREE = 6
function monter(t: number): void {
  if (!montee) return
  const u = t - montee.t0, o = pose(`sac.${montee.i}`).o, e0 = charrette.emplacement(`place.${montee.i}`), e1 = palette.emplacement('place.0')
  const sous = e1.pos.clone(), fenetre = new Vector3(haut.x, RDC + 0.42, haut.z - 0.02)
  o.racine.visible = true
  if (u < 2) {
    // de la charrette à la palette (à la place du geste porter-poser du lot TJ)
    const k = lisse(u / 2)
    o.position.lerpVectors(e0.pos, sous, k).setY(e0.pos.y + (sous.y - e0.pos.y) * k + Math.sin(k * Math.PI) * 0.25)
    o.tour.slerpQuaternions(e0.q, e1.q, k)
    pendre(REPOS)
  } else if (u < 3) {
    o.position.copy(sous)
    o.tour.copy(e1.q)
    pendre(REPOS + (sous.y + 0.15 - REPOS) * lisse(u - 2))                 // le crochet descend
  } else if (u < 5.6) {
    const y = sous.y + (fenetre.y - sous.y) * lisse((u - 3) / 2.6)
    o.position.set(sous.x, y, sous.z + (fenetre.z - sous.z) * lisse(Math.max(0, (u - 5) / 0.6)))
    o.racine.rotation.z = Math.sin(u * 3) * 0.06
    pendre(y + 0.15)
  } else if (u < DUREE) {
    o.position.z = haut.z - 0.02 - lisse((u - 5.6) / 0.4) * 0.6          // Rosalie le tire dedans
    pendre(fenetre.y + 0.15)
  } else {
    sacsSurCharrette = montee.i
    montee = null
    sacs()
    pendre(REPOS)
  }
}
$<HTMLButtonElement>('#monter').onclick = () => {
  if (montee || sacsSurCharrette === 0 || mouilles) return
  montee = { t0: horloge, i: sacsSurCharrette - 1 }
}

// ─── Ce qui se touche : les zones des volets, des sacs, de la palette (le jeu les fait briller au survol) ──
const touche = new Group()
touche.visible = false
R.monde.add(touche)
const trait = new LineBasicMaterial({ color: '#FFE08A' })
function zones(): void {
  touche.clear()
  for (const p of poses) {
    if (!p.o.racine.visible) continue
    for (const z of Object.values(p.o.fiche.zones ?? {})) {
      const b = new LineSegments(new EdgesGeometry(new BoxGeometry(z.demi[0] * 2, z.demi[1] * 2, z.demi[2] * 2)), trait)
      p.o.racine.updateMatrixWorld(true)
      b.position.copy(new Vector3(...z.centre).applyMatrix4(p.o.racine.matrixWorld))
      b.quaternion.copy(p.o.racine.getWorldQuaternion(new Quaternion()))
      touche.add(b)
    }
  }
}

// ─── Les états ──────────────────────────────────────────────────────────────────────────────────
let etatCourant = 'nuit'
let vent = 0
$('#etats').innerHTML = Object.keys(ETATS).map((e) => `<button data-etat="${e}">${{ nuit: 'Nuit', claquent: 'Ça claque', accroches: 'Accrochés', 'matin-sauve': 'Matin, sauvé', 'matin-abime': 'Matin, abîmé' }[e] ?? e}</button>`).join('')
const SEULEMENT = new Set(Object.values(ETATS).flatMap((e) => e.voir ?? []))
function etat(nom: string): void {
  const e = ETATS[nom] ?? ETATS.nuit
  etatCourant = nom in ETATS ? nom : 'nuit'
  etatVolets = e.volets
  vent = e.vent ?? 0
  montee = null
  pendre(REPOS)
  sacsSurCharrette = e.sacs
  mouilles = !!e.mouilles
  sacs()
  ambiance(!!e.matin)
  for (const id of SEULEMENT) pose(id).o.racine.visible = (e.voir ?? []).includes(id)
  pose('bache').o.racine.visible = !e.matin || !!e.mouilles
  caniveau.mesh.visible = ecume.mesh.visible = gouttiere.mesh.visible = true
  $('#quoi').textContent = e.titre
  document.querySelectorAll<HTMLButtonElement>('[data-etat]').forEach((b) => b.classList.toggle('actif', b.dataset.etat === etatCourant))
  $<HTMLButtonElement>('#monter').disabled = !!e.matin
}

// ─── Les caméras ─────────────────────────────────────────────────────────────
const VUES: Record<string, [number[], string, number?]> = {
  large: [[0.6, 1.7, 6.6, 0.3, 1.5, -0.2], 'La boulangerie dans la tempête', 50],
  volets: [[-0.1, 1.55, 2.9, -1.15, 0.95, 0.1], 'Les volets de la cuisine : Plume les maintient contre le vent pendant qu\'on les croche', 45],
  poulie: [[2.9, 1.7, 4.8, 0.6, 1.55, 0.3], 'La poulie de l\'étage et la palette où l\'on pose les sacs', 50],
  charrette: [[3.6, 1.5, 2.6, 2.6, 0.5, 0.8], 'La charrette du meunier, six sacs de farine sous la bâche', 45],
  rue: [[4.4, 2.0, 5.6, -1.2, 1.5, -1.5], 'La rue : le caniveau qui déborde, la gouttière, le réverbère', 55],
  equipe: [[-0.75, 1.35, 4.5, -0.75, 0.8, 0.5], 'La nuit de tempête : Plume et son équipe devant la boulangerie', 45],
}
function cadrer(nom: string): void {
  const [v, , fov] = VUES[nom] ?? VUES.large
  cam.ouvrir(fov ?? 45)
  R.cadrer(v)
  document.querySelectorAll<HTMLButtonElement>('[data-vue]').forEach((x) => x.classList.toggle('actif', x.dataset.vue === nom))
}

// ─── L'équipe de la veille (lot CR3) : ceux que l'enfant a posés à la boulangerie, sur le trottoir, de part et d'autre de Plume ──
const equipe = equipeDeNuit(R, [{ en: [-0.45, 0.8], lacet: -1.0 }, { en: [-1.9, 0.8], lacet: 1.0 }, { en: [0.2, 0.95], lacet: -1.0 }, { en: [-2.85, 1.1], lacet: 1.1 }, { en: [1.3, 1.0], lacet: -1.1 }],
  { lampe: [-0.7, 1.9, 1.9], force: 3, portee: 7, regard: () => plume.versMonde(plume.position('head')) })

let horloge = 0
function poser(t: number): void {
  equipe.image(t, Math.max(0, Math.min(0.2, t - horloge)))
  horloge = t
  plume.mouvoir(t)
  plume.poserPieds()
  plume.racine.updateMatrixWorld(true)
  animer(poses as Pose[], t)
  volets(t, vent)
  const b = pose('bache').o
  b.racine.rotation.x = vent ? -(0.15 + 1.1 * rafale(t * 1.4, 4.2)) : 0
  monter(t)
  const matin = !!ETATS[etatCourant]?.matin
  caniveau.couler(matin ? t * 0.3 : t)
  gouttiere.couler(matin ? t * 0.2 : t)
  ecume.couler(t)
  if (touche.visible) zones()
}

document.querySelectorAll<HTMLButtonElement>('[data-vue]').forEach((b) => (b.onclick = () => cadrer(b.dataset.vue!)))
document.querySelectorAll<HTMLButtonElement>('[data-etat]').forEach((b) => (b.onclick = () => etat(b.dataset.etat!)))
$<HTMLButtonElement>('[data-voir="plume"]').classList.add('actif')
$<HTMLButtonElement>('[data-voir="plume"]').onclick = (e) => { plume.racine.visible = !plume.racine.visible; (e.target as HTMLElement).classList.toggle('actif', plume.racine.visible) }
$<HTMLButtonElement>('[data-voir="touche"]').onclick = (e) => { touche.visible = !touche.visible; (e.target as HTMLElement).classList.toggle('actif', touche.visible) }
$('#chiffres').onclick = () => { $('#mesures').hidden = !$('#mesures').hidden }
type FicheO = { nom: string; mesures: { triangles: number; glb: number; png: number }; controle: { erreurs: unknown[] } }
const noms = ['boulangerie_nuit', ...new Set(DECOR.map((d) => d.objet))]
const lignes = noms.map((id) => { const fi = FICHES[`../modele/objets/${id}.json`] as FicheO; return [fi, fi.mesures.glb + fi.mesures.png] as const })
$('#mesures').innerHTML = `
  <p><b>La boulangerie, la nuit de la tempête</b> (décor du lot TB)</p>
  <table><tr><th>Objet</th><th>Triangles</th><th>Poids</th><th>Fabrication</th></tr>
  ${lignes.map(([fi, o]) => `<tr><td>${fi.nom}</td><td>${fi.mesures.triangles}</td><td>${Math.round(o / 1024)} ko</td><td>${fi.controle.erreurs.length ? 'à reprendre' : 'propre'}</td></tr>`).join('')}</table>
  <p>La pluie, le vent dans les arbres et la lanterne viendront de la météo commune (lot TA).</p>`

etat(params.get('etat') ?? 'nuit')
cadrer(params.get('vue') ?? 'large')
const debut = performance.now()
R.renderer.setAnimationLoop(() => {
  poser(Math.max(0, (performance.now() - debut) / 1000))
  R.renderer.render(R.monde, R.camera)
})

// Pour les captures (outils/vues.cjs) et le robot du lot TJ.
declare global { interface Window { essai: unknown } }
window.essai = {
  voir(x: number, vue: string) { R.renderer.setAnimationLoop(null); if (vue) cadrer(vue); poser(x); R.renderer.render(R.monde, R.camera) },
  camera(px: number, py: number, pz: number, tx: number, ty: number, tz: number) { R.cadrer([px, py, pz, tx, ty, tz]); R.renderer.render(R.monde, R.camera) },
  option(o: string, on: boolean) { if (o === 'touche') touche.visible = on; if (o === 'plume') plume.racine.visible = on },
  etat,
  /** Commence la montée d'un sac à l'instant `t` de l'horloge (pour les captures). */
  monter(t: number) { if (sacsSurCharrette > 0) montee = { t0: t, i: sacsSurCharrette - 1 } },
  battant,
  regler() {},
}

// ─── La nuit jouée (lot TJ) : la page pilotée par nuit.html, qui tient le moteur ───────────────────────────────────────
// La nuit : les volets claquent ; le geste du moteur (`volets`) : Plume tient les volets de la cuisine contre la fenêtre
// (maintenir, src/maintenir.ts : garder le doigt sur un volet) pendant qu'on les croche. Le matin, d'après le bilan.
/** Ce qui se touche pour tenir les volets : la fenêtre de la cuisine et ses deux volets grands ouverts (une boîte fixe). */
let zoneCuisine: Mesh | null = null
function fenetreCuisine(): Mesh {
  if (zoneCuisine) return zoneCuisine
  const b = new Box3()
  for (const k of ['cg', 'cd']) { battant(k, Math.PI); const o = pose(`volet.${k}`).o.racine; o.updateMatrixWorld(true); b.union(new Box3().setFromObject(o)) }
  const t = b.getSize(new Vector3())
  zoneCuisine = new Mesh(new BoxGeometry(t.x + 0.1, t.y + 0.1, Math.max(0.3, t.z)), new MeshBasicMaterial({ visible: false }))
  zoneCuisine.position.copy(b.getCenter(new Vector3()))
  R.monde.add(zoneCuisine)
  zoneCuisine.updateMatrixWorld(true)
  return zoneCuisine
}
const pauseB = (s: number) => new Promise<void>((ok) => setTimeout(ok, s * 1000 * (params.has('vite') ? 0.15 : 1)))
if (PILOTEE) {
  piloter({
    async regler(e) {
      tenus.clear(); tenue = 0
      etat(e.moment === 'nuit' ? 'claquent' : e.bilan === 'protege' ? 'matin-sauve' : 'matin-abime')
      cadrer('large')
      equipe.regler(e.moment === 'nuit')
      if (e.moment === 'nuit') await equipe.montrer((e.aides as string[] | undefined) ?? [])
    },
    async temps(montre) {
      // Le lieu dans la tempête, puis Plume et son équipe de près : on voit qui est venu.
      if (montre.startsWith('dans la nuit')) { cadrer('large'); await pauseB(2.2); cadrer('equipe'); await pauseB(1.2) } else await pauseB(1.4)
    },
    parle(qui) { equipe.parle(qui) },
    async geste() {
      cadrer('volets')
      for (const k of ['cg', 'cd']) tenus.add(k)
      // Proposé (à relire) : la consigne du geste.
      legende('Tiens les volets contre le vent !')
      const canvas = $<HTMLCanvasElement>('#vue')
      const m = new Maintenir(canvas, {
        duree: 2.5, retour: 1.5, orbite: R.orbit,
        // Les volets battent : on les tient en touchant la fenêtre de la cuisine et ses volets grands ouverts (fixe).
        touche: surObjets(canvas, R.camera, () => [fenetreCuisine()]),
        avance: (p) => { tenue = p },
      })
      m.armer(true)
      ;(window as unknown as { maintenir: Maintenir }).maintenir = m
      await quand(() => m.p >= 1)
      m.defaire()
      etatVolets = { ...etatVolets, cg: 'ferme', cd: 'ferme' }
      tenus.clear(); tenue = 0
      legende(null)
      cadrer('equipe')
      await pauseB(1.4)
      return 'fait'
    },
    etat: () => ({ etat: etatCourant, volets: etatVolets, tenue, equipe: equipe.presents }),
    ecran: () => aLEcran(fenetreCuisine().position, R.camera, $('#vue')),
  })
}
