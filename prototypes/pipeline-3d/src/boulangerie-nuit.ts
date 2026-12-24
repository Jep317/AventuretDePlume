// La boulangerie de Rosalie la nuit de la tempête (lot TB, décor sans moteur ; le jouable est au lot TJ) :
// la maison de nuit (boulangerie_nuit.py : volets accrochés à leurs gonds, store roulé, vitrine fermée, poulie de
// l'étage, gouttière), la rue, la charrette du meunier et ses six sacs de farine, la palette sous la poulie.
// Les états viennent du fichier de décor (scene/boulangerie-nuit.decor.json, « etats ») : chaque battant ouvert,
// fermé, qui claque, qui pend ou tombé ; combien de sacs restent sur la charrette, secs ou mouillés ; nuit ou matin.
// Autour : la vraie place du village, celle de la tournée (src/autour-place.ts, 24/12). La nuit, la pluie, le vent dans les
// arbres et les éclairs viennent de la météo commune (meteo.ts) ; le vent aux volets et à la bâche, d'ici.
// « Monter un sac » montre la poulie : le sac va de la charrette à la palette (à la place du geste porter-poser,
// que le lot TJ jouera avec Plume), le crochet le prend, il monte jusqu'à la fenêtre et entre.
import './andika'
import { BoxGeometry, BufferAttribute, CatmullRomCurve3, Color, CylinderGeometry, EdgesGeometry, Fog, Group, LineBasicMaterial, LineSegments, Mesh, MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry, PointLight, Quaternion, TorusGeometry, TubeGeometry, Vector3, type AmbientLight, type DirectionalLight, type HemisphereLight } from 'three'
import { autourDeLaBoulangerie, solDeLaPlace } from './autour-place'
import { Camera } from './camera'
import { separerArbres } from './arbres'
import { ajouter, animer, lire, placer, type Pose } from './decor'
import { Eau } from './eau'
import { ecrire } from './ecriteaux'
import { lisse } from './gestes'
import { Meteo } from './meteo'
import { octets, rendu } from './rendu'
import { Tableau, type DefTableau, type Objet, type Ressources } from './tableau'
import { mainVers } from './deux-mains'
import { aideDuGeste, aLEcran, PILOTEE, piloter, surObjets } from './pilote'
import { equipeDeNuit } from './equipe-nuit'
import './page.css'

const GLB = import.meta.glob(['../modele/plume/plume.glb', '../modele/objets/boulangerie_{nuit,volet,volet_bas,charrette,bache,palette,sac,sac_mouille,flaque,debris}.glb', '../modele/objets/{place,village}_*.glb', '../modele/objets/{ile_reliefs,rue_maison_a,rue_maison_c,auberge_table,auberge_ardoise,quai_reverbere,quai_tonneau,quai_pot_fleurs}.glb', '!../modele/objets/place_{chat,moineau,papillon,abeille}*'], { query: '?inline', import: 'default', eager: true }) as Record<string, string>
const PNG = import.meta.glob(['../modele/plume/plume.png', '../modele/objets/boulangerie_{nuit,volet,volet_bas,charrette,bache,palette,sac,sac_mouille,flaque,debris}.png', '../modele/objets/{place,village}_*.png', '../modele/objets/{ile_reliefs,rue_maison_a,rue_maison_c,auberge_table,auberge_ardoise,quai_reverbere,quai_tonneau,quai_pot_fleurs}.png', '!../modele/objets/place_{chat,moineau,papillon,abeille}*'], { query: '?inline', import: 'default', eager: true }) as Record<string, string>
const FICHES = import.meta.glob(['../modele/plume/plume.json', '../modele/objets/boulangerie_{nuit,volet,volet_bas,charrette,bache,palette,sac,sac_mouille,flaque,debris}.json', '../modele/objets/{place,village}_*.json', '../modele/objets/{ile_reliefs,rue_maison_a,rue_maison_c,auberge_table,auberge_ardoise,quai_reverbere,quai_tonneau,quai_pot_fleurs}.json', '!../modele/objets/place_{chat,moineau,papillon,abeille}*'], { import: 'default', eager: true }) as Record<string, unknown>
const BRUT = (await import('../scene/boulangerie-nuit.decor.json')).default
const DECOR = [...lire(BRUT), ...autourDeLaBoulangerie()]
const TONNEAU = DECOR.find((d) => d.id === 'tonneau')!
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
ecrire(R.renderer, (id) => T.meubles.get(id === 'facade.boulangerie' ? 'boulangerie' : `place.${id}`))
const solPlace = solDeLaPlace()
if (solPlace) R.monde.add(solPlace)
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
// la lumière chaude qui sort de la fenêtre de la poulie (Rosalie y est).
const CHAUD = '#FFC870'
const RDC = 2.1
const lueurs = new Group()
for (const [x, y, z, l, h] of [[-0.85, RDC + 0.68, 0.004, 0.48, 0.6], [0.85, RDC + 0.68, 0.004, 0.48, 0.6], [-1.21, 1.1, -0.049, 0.58, 0.64]]) {
  const m = new Mesh(new PlaneGeometry(l, h), new MeshBasicMaterial({ color: CHAUD }))
  m.position.set(x, y, z)
  lueurs.add(m)
}
R.monde.add(lueurs)
const feux = [new PointLight(CHAUD, 2.2, 4, 1.6), new PointLight(CHAUD, 1.2, 3, 1.8)]
feux[0].position.set(0.85, RDC + 0.6, 0.5)
feux[1].position.set(-1.21, 1.1, 0.35)
R.monde.add(...feux)

// Le jour blanc du matin sert de « temps clair » à la météo commune, qui fait la nuit, la pluie, le vent et les éclairs.
R.monde.background = new Color('#B9C7CF')
R.monde.fog = new Fog('#B9C7CF', 18, 70)
lumieres.hemi!.color.set('#E8EEF2')
lumieres.hemi!.groundColor.set('#8A8478')
lumieres.hemi!.intensity = 1.0
lumieres.amb!.intensity = 0.25
lumieres.soleil!.color.set('#F2EEE6')
lumieres.soleil!.intensity = 1.5
lumieres.lampe!.intensity = 0.4
const meteo = new Meteo(R, { cap: -0.6, lueur: 0.14 })
meteo.plierDecor(poses)
function ambiance(matin: boolean): void {
  // « Il fait tout noir ici ! » : pendant la tempête, le vent a soufflé les lampes ; seule éclaire celle de l'équipe.
  const allume = !matin && etatCourant !== 'claquent'
  meteo.regler(matin ? 'matin' : allume ? 'nuit' : 'tempete', true)
  lueurs.visible = allume
  for (const f of feux) f.visible = allume
}

// ─── L'eau : la gouttière qui crache, et le filet d'eau de pluie qui s'en va sur les pavés de la place ──────────────
const caniveau = new Eau([new Vector3(1.62, 0.012, 0.8), new Vector3(1.5, 0.012, 1.5), new Vector3(0.9, 0.012, 2.1), new Vector3(0.7, 0.012, 3.0), new Vector3(-0.1, 0.012, 3.7)], { largeur: 0.15, vitesse: 0.9, motif: 0.4 })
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
/** Le volet de l'étage qui claque (nuit jouée) : combien Hector l'a ramené contre la fenêtre (0 à 1). */
const HAUT = 'e0d'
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
      // pris dans le bec d'Hector : il le ramène contre la fenêtre ; il tremble encore tant que la corde n'est pas accrochée
      const tenu = k === HAUT ? 1 - tenue : 1
      battant(k, (Math.PI * (1 - r * 0.98) + choc) * tenu + (1 - tenu) * 0.05 * (1 + Math.sin(t * 19)))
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
  // La vraie place se voit à gauche (l'auberge, le théâtre), comme dans la tournée. « volet » : on touche le volet de
  // l'étage, puis le crochet au mur ; la bulle, en haut à gauche, laisse la fenêtre libre.
  volet: [[2.6, 1.75, 5.2, -0.4, 1.6, 0], 'Le volet de l\'étage qui claque ; dessous, Plume, Hector et le crochet', 42],
  large: [[3.9, 2.1, 5.4, -0.9, 1.45, 0.4], 'La boulangerie et la place dans la tempête', 52],
  poulie: [[2.9, 1.7, 4.8, 0.6, 1.55, 0.3], 'La poulie de l\'étage et la palette où l\'on pose les sacs', 50],
  charrette: [[3.6, 1.5, 2.6, 2.6, 0.5, 0.8], 'La charrette du meunier, six sacs de farine sous la bâche', 45],
  equipe: [[1.5, 1.35, 4.3, -0.65, 0.85, 0.6], 'La nuit de tempête : Plume et son équipe devant la boulangerie', 42],
}
function cadrer(nom: string): void {
  const [v, , fov] = VUES[nom] ?? VUES.large
  cam.ouvrir(fov ?? 45)
  R.cadrer(v)
  document.querySelectorAll<HTMLButtonElement>('[data-vue]').forEach((x) => x.classList.toggle('actif', x.dataset.vue === nom))
}

// ─── L'équipe de la veille (lot CR3) : ceux que l'enfant a posés à la boulangerie, sur le trottoir, de part et d'autre de Plume ──
const equipe = equipeDeNuit(R, [{ en: [-0.02, 0.72], lacet: -1.0 }, { en: [-1.62, 1.45], lacet: 1.9 }, { en: [0.55, 1.0], lacet: -1.0 }, { en: [-1.0, 2.0], lacet: 2.4 }, { en: [1.2, 1.35], lacet: -1.3 }],
  { lampe: [-0.7, 1.9, 1.9], force: 3, portee: 7, regard: () => plume.versMonde(plume.position('head')) })

// ─── Le volet de l'étage (Jérémie, 23/12) : Hector déplie son cou et le ferme, Plume accroche sa corde au mur ──────────
/** Le crochet du mur, à portée de Plume, entre la cuisine et la vitrine. */
const CROCHET = new Vector3(-0.7, 0.82, 0.18)
const bois = new MeshStandardMaterial({ color: '#8A5A3A', roughness: 0.85 })
const crochetMur = new Group()
{
  const planche = new Mesh(new BoxGeometry(0.13, 0.2, 0.05), bois)
  planche.position.z = -0.09
  const tige = new Mesh(new CylinderGeometry(0.013, 0.013, 0.08, 8), fer)
  tige.rotation.x = Math.PI / 2
  tige.position.z = -0.04
  const boucle = new Mesh(new TorusGeometry(0.042, 0.013, 8, 16, Math.PI * 1.45), fer)
  boucle.rotation.z = Math.PI * 0.85
  crochetMur.add(planche, tige, boucle)
  crochetMur.scale.setScalar(1.5)
  crochetMur.position.copy(CROCHET)
}
const cordeVolet = new Mesh(new TubeGeometry(new CatmullRomCurve3([new Vector3(), new Vector3(0, 1, 0)]), 2, 0.012, 6), new MeshStandardMaterial({ color: '#E8CF96', roughness: 0.9 }))
const anneau = new Mesh(new TorusGeometry(0.035, 0.011, 8, 16), cordeVolet.material)
/**
 * Le cou d'Hector est rangé dans son plumage : déplié, il se dessine ici, du haut du buste à la tête. Un cou de héron
 * (Jérémie, 24/12 : « On aura pas cette tête hein ? ») : large au buste et fin à la nuque, blanc devant avec sa raie de
 * taches, gris derrière (les couleurs de hector.py), et il monte en S. Hector saute d'abord sur le tonneau : le cou reste court.
 */
const cou = new Mesh(new TubeGeometry(new CatmullRomCurve3([new Vector3(), new Vector3(0, 1, 0)]), 2, 0.05, 6), new MeshStandardMaterial({ vertexColors: true, roughness: 0.82 }))
const COU = { blanc: new Color('#F8F9FA'), gris: new Color('#8E9BAE'), tache: new Color('#566276'), rayon: [0.073, 0.05], long: 56, tour: 24 }
function dessinerLeCou(pts: Vector3[], avant: Vector3): void {
  const courbe = new CatmullRomCurve3(pts), g = new TubeGeometry(courbe, COU.long, 1, COU.tour)
  const place = g.attributes.position, normale = g.attributes.normal, teintes = new Float32Array(place.count * 3)
  const longueur = courbe.getLength(), n = new Vector3(), axe = new Vector3(), centre = new Vector3(), face = new Vector3()
  for (let i = 0; i <= COU.long; i++) {
    const u = i / COU.long, rayon = COU.rayon[0] + (COU.rayon[1] - COU.rayon[0]) * lisse(u)
    courbe.getPointAt(u, centre)
    courbe.getTangentAt(u, axe)
    face.copy(avant).addScaledVector(axe, -avant.dot(axe)).normalize()
    for (let k = 0; k <= COU.tour; k++) {
      const v = i * (COU.tour + 1) + k, devant = n.fromBufferAttribute(normale, v).dot(face)
      place.setXYZ(v, centre.x + n.x * rayon, centre.y + n.y * rayon, centre.z + n.z * rayon)
      const tache = devant > 0.95 && (u * longueur * 14) % 1 < 0.45
      ;(tache ? COU.tache : devant > -0.15 ? COU.blanc : COU.gris).toArray(teintes, v * 3)
    }
  }
  g.setAttribute('color', new BufferAttribute(teintes, 3))
  cou.geometry.dispose()
  cou.geometry = g
}
cordeVolet.frustumCulled = cou.frustumCulled = false
cordeVolet.castShadow = cou.castShadow = true
R.monde.add(crochetMur, cordeVolet, anneau, cou)
const tube = (m: Mesh, pts: Vector3[], r: number, n = 28) => { m.geometry.dispose(); m.geometry = new TubeGeometry(new CatmullRomCurve3(pts), n, r, 10) }
/** Où en est la scène, chacun de 0 à 1 : le cou déplié, la main de Plume sur la corde, la corde menée au crochet. */
const jeu = { cou: 0, main: 0, mene: 0, fixe: false }
const but = { cou: 0, tenue: 0, main: 0, mene: 0 }
let saut: number | null = null
const vers = (x: number, y: number, pas: number) => (x < y ? Math.min(y, x + pas) : Math.max(y, x - pas))
/** Le coin bas du volet, du côté qui s'ouvre (monde) : là où pend la corde, là où Hector le prend. */
function coinDuVolet(): Vector3 {
  const o = pose(`volet.${HAUT}`).o.racine
  o.updateMatrixWorld(true)
  return new Vector3(0.27, -0.24, 0.02).applyMatrix4(o.matrixWorld)
}
let teteAuRepos: Vector3 | null = null
/** Où Hector attend, et le dessus du tonneau (scene/boulangerie-nuit.decor.json) où il saute pour atteindre le volet. */
const PLACE_HECTOR = new Vector3(-0.02, 0, 0.72), SAUT = 0.4
/** Vers où il se tourne : vers nous, puis de côté, le long du mur, pour prendre le volet dans son bec. */
const LACET_HECTOR = -1.0, LACET_AU_VOLET = -1.75
const SUR_LE_TONNEAU = new Vector3(TONNEAU.en[0], 0.282 * (TONNEAU.echelle ?? 1), TONNEAU.en[1])
function leVolet(t: number, dt: number): void {
  const nuit = etatCourant === 'claquent'
  crochetMur.visible = true
  cordeVolet.visible = anneau.visible = nuit
  const h = equipe.perso('hector')
  jeu.cou = vers(jeu.cou, but.cou, dt / 1.8)
  if (jeu.cou >= 1 || but.tenue === 0) tenue = vers(tenue, but.tenue, dt / 0.9)
  jeu.main = vers(jeu.main, but.main, dt / 0.6)
  if (jeu.main >= 1) jeu.mene = vers(jeu.mene, but.mene, dt / 0.9)
  const coin = coinDuVolet()
  // Hector : la tête quitte les épaules et va au volet ; son bec (devant la tête) tient le coin.
  cou.visible = false
  if (h) {
    const tete = h.os.head, buste = h.os.chest
    teteAuRepos ??= tete.position.clone()
    tete.position.copy(teteAuRepos)
    // Un saut sur le tonneau (jusqu'à SAUT), puis le cou se déplie.
    const monte = Math.min(1, jeu.cou / SAUT)
    h.racine.position.lerpVectors(PLACE_HECTOR, SUR_LE_TONNEAU, lisse(monte))
    h.racine.position.y = SUR_LE_TONNEAU.y * Math.min(1, monte * 1.6) + 0.22 * Math.sin(Math.PI * monte)
    h.racine.rotation.y = LACET_HECTOR + (LACET_AU_VOLET - LACET_HECTOR) * lisse(monte)
    const deplie = Math.max(0, (jeu.cou - SAUT) / (1 - SAUT))
    cou.visible = deplie > 0.001
    if (cou.visible) {
      h.racine.updateMatrixWorld(true)
      const base = h.versMonde(new Vector3(0, 0.82, 0.015)), haut0 = h.versMonde(new Vector3(0, 1.0, 0.01)), repos = tete.getWorldPosition(new Vector3())
      const la = coin.clone().add(new Vector3(-0.27 * Math.sin(LACET_AU_VOLET), -0.02, 0.17))
      const k = lisse(deplie), ou = repos.clone().lerp(la, k)
      tete.position.copy(buste.worldToLocal(ou.clone()))
      h.racine.updateMatrixWorld(true)
      const avant = h.versMonde(new Vector3(0, 0, 1)).sub(h.versMonde(new Vector3())).normalize()
      const nuque = ou.clone().add(new Vector3(0, 0.02, 0)), ampleur = 0.13 * k
      const p1 = haut0.clone().lerp(nuque, 0.3).addScaledVector(avant, ampleur), p2 = haut0.clone().lerp(nuque, 0.72).addScaledVector(avant, -ampleur)
      dessinerLeCou([base, haut0, p1, p2, nuque], avant)
    }
  }
  if (!nuit) return
  // La corde : elle pend du volet et vole au vent ; Plume la prend, la mène au crochet ; accrochée, elle est tendue.
  const v = 1 - jeu.main, libre = new Vector3(coin.x + 0.1 * Math.sin(t * 3.1) * v, 1.12 + 0.05 * Math.sin(t * 5), 0.34 + 0.12 * Math.sin(t * 2.3) * v)
  const prise = plume.versMonde(new Vector3(0.36, 0.62, 0.3)).lerp(CROCHET, lisse(jeu.mene))
  const fin = jeu.fixe ? CROCHET.clone() : libre.lerp(prise, lisse(jeu.main))
  const bord = new Vector3(coin.x, Math.min(coin.y - 0.12, 2.3), Math.max(coin.z, 0.3))
  const milieu = bord.clone().lerp(fin, 0.55)
  if (!jeu.fixe) { milieu.x += 0.09 * Math.sin(t * 3.7); milieu.z += 0.05 }
  tube(cordeVolet, [coin, bord, milieu, fin], 0.012)
  anneau.position.copy(fin)
  if (jeu.main > 0 && !jeu.fixe) { mainVers(plume, 'R', fin, new Vector3(0, -0.2, 1), new Vector3(0, 1, 0.2), jeu.main); plume.racine.updateMatrixWorld(true) }
  else if (jeu.main > 0) mainVers(plume, 'R', fin, new Vector3(0, -0.2, 1), new Vector3(0, 1, 0.2), jeu.main)
}
function remettreLeVolet(): void {
  Object.assign(jeu, { cou: 0, main: 0, mene: 0, fixe: false })
  Object.assign(but, { cou: 0, tenue: 0, main: 0, mene: 0 })
  tenue = 0
  saut = null
}

let horloge = 0
function poser(t: number): void {
  const dt = Math.max(0, Math.min(0.2, t - horloge))
  equipe.image(t, dt)
  horloge = t
  const essai = saut === null ? 0 : t - saut            // trop haut : elle s'étire et saute, les bras en l'air
  plume.mouvoir(t, essai > 0 && essai < plume.duree('etirer') ? [{ nom: 'etirer', t: essai }] : [])
  plume.poserPieds()
  plume.racine.position.y = essai > 0.7 && essai < 2.1 ? 0.16 * Math.abs(Math.sin(((essai - 0.7) / 0.7) * Math.PI)) : 0
  plume.racine.updateMatrixWorld(true)
  animer(poses as Pose[], t)
  meteo.avancer(t)
  volets(t, vent)
  leVolet(t, dt)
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
  <p>Le temps (nuit, tempête, matin) : la météo commune (meteo.ts).</p>`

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
  /** Pour les captures : l'équipe à l'image, et la scène du volet à un moment donné. */
  async regler(o: { equipe?: string[]; cou?: number; tenue?: number; main?: number; mene?: number; fixe?: boolean; saut?: number }) {
    etat('claquent')
    await equipe.montrer(o.equipe ?? ['hector', 'berenice'])
    Object.assign(jeu, { cou: o.cou ?? 0, main: o.main ?? 0, mene: o.mene ?? 0, fixe: !!o.fixe })
    Object.assign(but, { cou: jeu.cou, tenue: o.tenue ?? 0, main: jeu.main, mene: jeu.mene })
    tenue = o.tenue ?? 0
    if (o.fixe) etatVolets = { ...etatVolets, [HAUT]: 'ferme' }
    if (o.saut !== undefined) saut = -o.saut
  },
}

// ─── La nuit jouée (lot TJ) : la page pilotée par nuit.html, qui tient le moteur ───────────────────────────────────────
// La nuit : tout est noir, un volet claque à l'étage. Deux gestes du moteur, un toucher chacun : « volets » (Hector
// l'attrape ; sans lui, Plume saute et c'est trop haut), puis « corde-du-volet » (Plume accroche la corde au crochet).
const zone = (l: number, h: number, en: Vector3) => {
  const m = new Mesh(new BoxGeometry(l, h, 0.3), new MeshBasicMaterial({ visible: false }))
  m.position.copy(en)
  R.monde.add(m)
  m.updateMatrixWorld(true)
  return m
}
// Larges, pour un doigt : toute la fenêtre du volet, ouvert ou fermé ; le crochet et le bout de la corde.
const ZONES: Record<string, Mesh> = {
  volets: zone(1.15, 0.85, new Vector3(-0.72, 2.75, 0.15)),
  'corde-du-volet': zone(0.4, 0.65, new Vector3(-0.68, 0.95, 0.2)),
}
let attendu: string | null = null
/** L'enfant touche la chose attendue (un simple toucher). */
function toucher(sur: string): Promise<void> {
  attendu = sur
  const canvas = $<HTMLCanvasElement>('#vue'), dessus = surObjets(canvas, R.camera, () => [ZONES[sur]])
  return new Promise((ok) => {
    const bas = (e: PointerEvent) => {
      const r = canvas.getBoundingClientRect()
      if (!dessus(e.clientX - r.left, e.clientY - r.top)) return
      canvas.removeEventListener('pointerdown', bas)
      attendu = null
      ok()
    }
    canvas.addEventListener('pointerdown', bas)
  })
}
const pauseB = (s: number) => new Promise<void>((ok) => setTimeout(ok, s * 1000 * (params.has('vite') ? 0.15 : 1)))
/** Attendre que la scène en soit là (vérifié à chaque image : la page peut être lente). */
const jusqua = (f: () => boolean) => new Promise<void>((ok) => { const voir = () => (f() ? ok() : void requestAnimationFrame(voir)); voir() })
if (PILOTEE) {
  piloter({
    async regler(e) {
      remettreLeVolet()
      etat(e.moment === 'nuit' ? 'claquent' : e.bilan === 'protege' ? 'matin-sauve' : 'matin-abime')
      cadrer('large')
      equipe.regler(e.moment === 'nuit')
      // Hector d'abord : sa place est sous le volet.
      if (e.moment === 'nuit') await equipe.montrer([...((e.aides as string[] | undefined) ?? [])].sort((a, b) => Number(b === 'hector') - Number(a === 'hector')))
      // Seule, Plume a tout de même sa lumière : on doit voir le volet.
      if (e.moment === 'nuit' && !equipe.presents.length) equipe.lampe.intensity = 2.4
    },
    async temps(montre) {
      // Le lieu dans la tempête, puis Plume et son équipe de près : on voit qui est venu ; puis le volet là-haut et eux dessous.
      if (montre.startsWith('à la boulangerie') || montre.startsWith('dans la nuit')) { cadrer('large'); await pauseB(2.2); cadrer('equipe'); await pauseB(1.6); cadrer('volet') } else await pauseB(1.4)
    },
    parle(qui) { equipe.parle(qui) },
    async geste(sur) {
      cadrer('volet')
      if (sur === 'corde-du-volet') {
        aideDuGeste('Touche le crochet.')
        await toucher(sur)
        aideDuGeste(null)
        but.main = but.mene = 1
        await jusqua(() => jeu.mene >= 1)
        jeu.fixe = true
        etatVolets = { ...etatVolets, [HAUT]: 'ferme' }
        await pauseB(0.5)
        but.main = but.cou = 0                    // Hector peut lâcher : le volet ne bouge plus
        await jusqua(() => jeu.cou <= 0)
        await pauseB(1.2)
        return 'fait'
      }
      aideDuGeste('Touche le volet.')
      await toucher(sur)
      aideDuGeste(null)
      if (equipe.presents.includes('hector')) {
        but.cou = but.tenue = 1
        await jusqua(() => tenue >= 1)
        await pauseB(0.4)
        return 'attrape'
      }
      saut = horloge
      await jusqua(() => horloge - saut! > plume.duree('etirer'))
      saut = null
      return 'trop-haut'
    },
    etat: () => ({ etat: etatCourant, volets: etatVolets, tenue, cou: jeu.cou, fixe: jeu.fixe, attendu, equipe: equipe.presents }),
    ecran: (nom) => (ZONES[nom] ? aLEcran(ZONES[nom].position, R.camera, $('#vue')) : null),
  })
}
