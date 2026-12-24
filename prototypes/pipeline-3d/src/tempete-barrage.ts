// Le barrage et la hutte dans la nuit de tempête (lot TH de la nuit de tempête, 21/12) : un banc de décor, sans moteur.
// Le lieu de la hutte (hutte-monde.ts, 4e usage) la nuit, en crue, avec ce que Plume et les castors y font, et le matin
// d'après selon la voie du pont et l'issue :
//   - la crue (barrage.ts, `inonder`) : l'eau monte, brune et rapide, passe par-dessus tout barrage ; des branches emportées ;
//   - la grosse branche arrachée (`tempete_branche`) coincée contre le barrage (voies B, passe, C/D/E) ou contre la hutte
//     (voie A) : Firmin et Copeau la dégagent à deux, à la nage, chacun par un bout, pendant que Plume tient la lanterne ;
//   - la berge rongée au bout du barrage (`tempete_calage`) : trois creux pareils où l'on cale les pierres (poser.ts ;
//     rien ne brille d'avance, la souris éclaire seulement le creux survolé) ;
//   - les voies : A (barrage crevé, la hutte menacée), B (le grand barrage d'après le plan, qui tient ou cède), passe
//     (barrage à trois crans et sa passe), C/D/E (barrage bas avec passe, construit ensemble) ;
//   - le matin : la laisse de crue et les flaques (`tempete_laisse`) ; si ça a cédé : la hutte éboulée d'un côté
//     (`tempete_eboulis`, voie A) ou le barrage plus bas et ses fagots échoués en aval (`tempete_epaves`).
// Le temps qu'il fait vient de la météo commune (src/meteo.ts, lot TA : « tempete » la nuit, « matin » le lendemain), la
// lanterne de Plume de src/lanterne.ts. Ce qui décide (voie, issue, où va Plume) est au moteur (TM) et à la page jouable (TJ).
import './andika'
import { Box3, BoxGeometry, Color, Fog, Mesh, MeshBasicMaterial, PointLight, Quaternion, Raycaster, Vector2, Vector3, type DirectionalLight } from 'three'
import { CHANTIER, CRUE, HUTTE } from './barrage'
import { Camera } from './camera'
import { monterHutte } from './hutte-monde'
import { lueur } from './grande-lanterne'
import { Lanterne } from './lanterne'
import { equipeDeNuit } from './equipe-nuit'
import { Meteo } from './meteo'
import { Emplacements } from './poser'
import type { Personnage } from './personnage'
import { octets, rendu } from './rendu'
import type { Objet, Ressources } from './tableau'
import { Vivant, vivre } from './vie'
import { signalerAgi } from './passer'
import { aideDuGeste, aLEcran, PILOTEE, piloter, surObjets } from './pilote'
import './page.css'

const GLB = import.meta.glob(['../modele/{plume,firmin,copeau}/{plume,firmin,copeau}.glb', '../modele/objets/{hutte,vieux_plan,village_arbre,place_papillon,grenier_lanterne}.glb', '../modele/objets/{hutte,barrage,tempete}_*.glb'], { query: '?inline', import: 'default', eager: true }) as Record<string, string>
const PNG = import.meta.glob(['../modele/{plume,firmin,copeau}/{plume,firmin,copeau}.png', '../modele/objets/{hutte,vieux_plan,village_arbre,place_papillon,grenier_lanterne}.png', '../modele/objets/{hutte,barrage,tempete}_*.png'], { query: '?inline', import: 'default', eager: true }) as Record<string, string>
const FICHES = import.meta.glob(['../modele/{plume,firmin,copeau}/{plume,firmin,copeau}.json', '../modele/objets/{hutte,vieux_plan,village_arbre,place_papillon,grenier_lanterne}.json', '../modele/objets/{hutte,barrage,tempete}_*.json'], { import: 'default', eager: true }) as Record<string, unknown>
const res: Ressources = { glb: async (c) => octets(GLB['../modele/' + c]), fiche: async (c) => FICHES['../modele/' + c] }
const png = (c: string) => PNG['../modele/' + c]
const $ = <T extends HTMLElement>(s: string) => document.querySelector<T>(s)!
const params = new URLSearchParams(location.hash.slice(1))
const signaler = (m: string) => { $('#quoi').textContent = 'Erreur : ' + m }
addEventListener('error', (e) => signaler(e.message))
addEventListener('unhandledrejection', (e) => signaler(String((e.reason as Error)?.message ?? e.reason)))

// ─── Le lieu ─────────────────────────────────────────────────────────────────────────────────────────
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
const { BZ, SEUIL, RIV } = HUTTE
/** Le bout ouest du barrage, sur la berge (atelier/objets/_tempete.py, CALAGE). */
const CALAGE = [-RIV - 0.55, BZ + 0.35] as const
/** Le tas de pierres plates, sur la berge, et le petit pas de Plume vers le calage. */
const TAS = [[-4.15, -1.55, 0.3], [-4.5, -1.2, -0.4], [-3.85, -1.0, 1.1]] as const
const DEBRIS = 6
const HU = await monterHutte(R, res, png, {
  meubles: [
    { id: 'calage', objet: 'tempete_calage', en: [CALAGE[0], CALAGE[1]] },
    { id: 'rang.en-bas', objet: 'barrage_poutre', en: [0, BZ], y: SEUIL },
    { id: 'rang.dessus', objet: 'barrage_rang_fagots', en: [0, BZ] },
    { id: 'rang.entre', objet: 'barrage_rang_boue', en: [0, BZ] },
    { id: 'rang.devant', objet: 'barrage_rang_pierres', en: [0, BZ] },
    ...TAS.map(([x, z, l], i) => ({ id: `pierre.${i + 1}`, objet: 'barrage_pierre', en: [x, z] as [number, number], lacet: l })),
    { id: 'branche', objet: 'tempete_branche', en: [0, BZ - 0.5] },
    ...Array.from({ length: DEBRIS }, (_, i) => ({ id: `debris.${i}`, objet: 'tempete_debris', en: [0, 0] as [number, number] })),
    { id: 'epaves', objet: 'tempete_epaves', en: [0, BZ] },
    { id: 'laisse', objet: 'tempete_laisse', en: [0, 0] },
  ],
  objets: [
    { id: 'eboulis', objet: 'tempete_eboulis', en: [2.9, -5.7], echelle: 1.25 },
    { id: 'lanterne', objet: 'grenier_lanterne', en: [-3.6, -1.6] },
  ],
  personnages: [
    { id: 'plume', modele: 'plume', en: [-3.75, -0.35], lacet: 2.4 },
    { id: 'firmin', modele: 'firmin', en: [-1.6, -1.6], lacet: 0 },
    { id: 'copeau', modele: 'copeau', en: [-1.0, -1.2], lacet: 0 },
  ],
})
const T = HU.T
const M = (id: string) => (T.meubles.get(id) ?? T.objets.get(id))!
M('passerelle').racine.visible = false
for (const id of ['souche', 'plan']) { const o = T.meubles.get(id) ?? T.objets.get(id); if (o) o.racine.visible = false }
const cam = new Camera(R)
M('eboulis').tour.copy(new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), -0.35))
const pierres = [1, 2, 3].map((i) => M(`pierre.${i}`))
const TAS_POSE = pierres.map((o) => { o.position.y = HU.sol(o.position.x, o.position.z); return { p: o.position.clone(), q: o.tour.clone() } })
const empl = new Emplacements(M('calage'), 0.4)

// ─── Les gens ────────────────────────────────────────────────────────────────────────────────────────
const gens = new Map<string, { b: Personnage; vie: Vivant }>()
let graine = 5
for (const [id, b] of T.persos) gens.set(id, { b, vie: new Vivant(b, { graine: graine++, calme: 8, repertoire: id === 'plume' ? undefined : [] }) })
const B = (id: string) => gens.get(id)!.b
const plume = B('plume'), firmin = B('firmin'), copeau = B('copeau')
plume.racine.position.y = HU.sol(plume.racine.position.x, plume.racine.position.z)
const nageurs = new Map<Personnage, string>([[firmin, 'nager'], [copeau, 'nager']])
/** Le niveau de l'eau là où l'on est : le lac (en amont du barrage) ou l'aval. */
const eauEn = (z: number) => (z < BZ ? HU.barrage.niveauLac : HU.barrage.niveauAval)

// ─── Le temps de la page ─────────────────────────────────────────────────────────────────────────────
let horloge = 0
let taches: { t: number; d: number; f: (u: number) => void; tenir: () => void }[] = []
const lisse = (u: number) => u * u * (3 - 2 * u)
const pendant = (d: number, f: (u: number) => void) => new Promise<void>((tenir) => taches.push({ t: 0, d, f, tenir }))
const Y = new Vector3(0, 1, 0)
const lacet = (a: number) => new Quaternion().setFromAxisAngle(Y, a)
const tourner = (b: Personnage, vers: Vector3) => { b.racine.rotation.y = Math.atan2(vers.x - b.racine.position.x, vers.z - b.racine.position.z) }

// ─── L'état : voie, moment, issue ────────────────────────────────────────────────────────────────────
type Voie = 'A' | 'B' | 'passe' | 'CDE'
type Moment = 'nuit' | 'matin'
type Issue = 'tient' | 'cede'
const etat = { voie: (params.get('voie') ?? 'B') as Voie, moment: (params.get('moment') ?? 'nuit') as Moment, issue: (params.get('issue') ?? 'tient') as Issue }
/** La branche : coincée (0), dégagée vers la berge (1) ; où elle est dans chaque cas, selon la voie. */
let tiree = 0
function poseBranche(voie: Voie, k: number): { p: Vector3; l: number } {
  // coincée contre le barrage (côté amont) ou contre la hutte ; dégagée : le long de la berge ouest, en amont du barrage
  const de = voie === 'A' ? { p: new Vector3(2.2, 0, -3.75), l: 0.35 } : { p: new Vector3(0.7, 0, BZ - 0.42), l: 0.05 }
  const a = voie === 'A' ? { p: new Vector3(-1.75, 0, -5.0), l: 1.25 } : { p: new Vector3(-1.75, 0, BZ - 1.5), l: 1.35 }
  const p = de.p.clone().lerp(a.p, k)
  return { p, l: de.l + (a.l - de.l) * k }
}
/** Au matin, la branche a été tirée hors de l'eau : elle sèche sur la berge. */
const BRANCHE_MATIN = { p: new Vector3(-3.7, 0, -3.6), l: 1.45 }

function appliquer(): void {
  const { voie, moment, issue } = etat
  const nuit = moment === 'nuit', cede = !nuit && issue === 'cede'
  const b = HU.barrage
  // le barrage de la voie, et ce que la nuit en a laissé
  if (voie === 'A') b.montrer('ouvert')
  else if (voie === 'B') b.chantier(cede ? ['en-bas'] : CHANTIER.PLACES)
  else if (voie === 'passe') b.montrer(cede ? 'cran-1' : 'avec-passe')
  else b.montrer('bas-avec-passe')      // il reste, même si la hutte est inondée : c'est elle que dit Firmin, pas le barrage
  b.inonder(nuit ? 1 : 0.15)
  // Voie B : le chemin de poutres est sur le barrage (22/12), tant que le barrage tient.
  M('passerelle').racine.visible = voie === 'B' && !cede
  M('eboulis').racine.visible = cede && (voie === 'A' || voie === 'CDE')
  M('epaves').racine.visible = cede && (voie === 'B' || voie === 'passe')
  M('laisse').racine.visible = !nuit
  for (let i = 0; i < DEBRIS; i++) M(`debris.${i}`).racine.visible = nuit
  // les pierres : au tas la nuit (ou déjà calées) ; au matin, calées si ça a tenu, emportées sinon
  if (!nuit) {
    empl.occupes.clear()
    pierres.forEach((o, i) => {
      o.racine.visible = !cede
      if (!cede) { const pl = M('calage').priseMonde(`pierre.${i + 1}`).centre; o.position.copy(pl); o.tour.copy(lacet(0.3 * i - 0.3)); empl.occupes.add(`pierre.${i + 1}`) }
    })
  } else {
    if (calees.size !== empl.occupes.size) { calees.clear(); empl.occupes.clear() }
    pierres.forEach((o, i) => { o.racine.visible = true; if (!calees.has(o)) { o.position.copy(TAS_POSE[i].p); o.tour.copy(TAS_POSE[i].q) } })
  }
  empl.allumer(nuit ? empl.places.map((p) => p.nom).filter((n) => !empl.occupes.has(n)) : [])
  // la lanterne : Plume la tient la nuit, la tient haut ; le matin, rien
  M('lanterne').racine.visible = nuit
  lanterne.lumiere.allumee = nuit
  // les castors : la nuit dans l'eau, près de la branche ; le matin, sur la berge, avec Plume
  if (nuit) {
    placerBranche(tiree)
  } else {
    const br = M('branche')
    br.position.set(BRANCHE_MATIN.p.x, HU.sol(BRANCHE_MATIN.p.x, BRANCHE_MATIN.p.z) + 0.1, BRANCHE_MATIN.p.z)
    br.tour.copy(lacet(BRANCHE_MATIN.l))
    nageurs.clear()
    firmin.racine.position.set(-3.25, 0, 0.35)
    copeau.racine.position.set(-3.72, 0, 0.95)         // à côté du tas de fagots (x -4,9 à -4,05), pas dedans : il se tourne vers Plume (sonde, 23/12)
    for (const c of [firmin, copeau]) { c.racine.position.y = HU.sol(c.racine.position.x, c.racine.position.z); tourner(c, plume.racine.position) }
  }
  meteo.regler(nuit ? 'tempete' : 'matin', true)
  document.querySelectorAll<HTMLButtonElement>('[data-voie]').forEach((x) => x.classList.toggle('actif', x.dataset.voie === voie))
  document.querySelectorAll<HTMLButtonElement>('[data-moment]').forEach((x) => x.classList.toggle('actif', x.dataset.moment === moment))
  document.querySelectorAll<HTMLButtonElement>('[data-issue]').forEach((x) => { x.classList.toggle('actif', x.dataset.issue === issue); x.disabled = nuit })
  $<HTMLButtonElement>('[data-issue="tient"]').textContent = voie === 'A' ? 'Hutte sauvée' : 'Il tient'
  $<HTMLButtonElement>('[data-issue="cede"]').textContent = voie === 'A' ? 'Hutte inondée' : 'Il cède'
  document.querySelectorAll<HTMLButtonElement>('[data-g]').forEach((x) => (x.disabled = !nuit))
}

/** La branche à `k` (0 coincée, 1 dégagée), et les deux castors à ses bouts (la nuit). */
function placerBranche(k: number): void {
  const { p, l } = poseBranche(etat.voie, k)
  const br = M('branche')
  br.position.set(p.x, eauEn(p.z) - 0.02, p.z)
  br.tour.copy(lacet(l)).multiply(new Quaternion().setFromAxisAngle(new Vector3(0, 0, 1), 0.04))
  br.racine.updateMatrixWorld(true)
  // chaque castor nage au-delà de son bout, tourné vers où la branche va (il la tire derrière lui)
  const vers = poseBranche(etat.voie, 1).p.sub(poseBranche(etat.voie, 0).p).setY(0).normalize()
  for (const [c, prise, s] of [[firmin, 'tirer.a', -1], [copeau, 'tirer.b', 1]] as const) {
    const bout = br.priseMonde(prise).centre
    const axe = new Vector3(1, 0, 0).applyQuaternion(br.tour).setY(0).normalize()
    // au-delà du bout et devant lui, assez pour que sa queue reste hors de la branche (sonde, 22/12 : 14 cm dedans)
    const ici = bout.clone().addScaledVector(axe, s * 0.35).addScaledVector(vers, 0.45)
    c.racine.position.set(ici.x, eauEn(ici.z), ici.z)
    c.racine.rotation.y = Math.atan2(vers.x, vers.z)
    if (!nageurs.has(c)) nageurs.set(c, 'nager')
  }
}

// ─── Les gestes de la nuit ───────────────────────────────────────────────────────────────────────────
let occupe = false
/** Firmin et Copeau dégagent la branche, chacun par un bout, en nageant vers la berge ; Plume éclaire. */
async function tirer(): Promise<void> {
  if (tiree >= 1) { tiree = 0; placerBranche(0); return }
  for (const c of [firmin, copeau]) nageurs.set(c, 'pousser')
  await pendant(5.5, (u) => { tiree = lisse(u); placerBranche(tiree) })
  for (const c of [firmin, copeau]) nageurs.set(c, 'nager')
  void gens.get('firmin')!.vie.jouer('queue')
}
/** Les pierres déjà calées (la nuit). */
const calees = new Set<Objet>()
/** Une pierre du tas va se caler dans le creux touché (le geste porter du lot PE s'y branchera au lot TJ). */
async function caler(place: string): Promise<void> {
  const o = pierres.find((x) => !calees.has(x))
  if (!o) return
  calees.add(o)
  empl.occupes.add(place)
  empl.allumer(empl.places.map((p) => p.nom).filter((n) => !empl.occupes.has(n)))
  const de = o.position.clone(), q0 = o.tour.clone()
  const a = M('calage').priseMonde(place).centre, q = lacet(Math.random() * 0.6 - 0.3)
  tourner(plume, a)
  await pendant(1.4, (u) => {
    const k = lisse(u)
    o.position.lerpVectors(de, a, k)
    o.position.y += Math.sin(k * Math.PI) * 0.25
    o.tour.slerpQuaternions(q0, q, k)
  })
  void gens.get('plume')!.vie.jouer('oui')
}

// ─── Le temps qu'il fait et la lanterne de Plume (communs, lot TA) ─────────────────────────────────────
const meteo = new Meteo(R, { cap: 0.4, lueur: 0.14 })
meteo.plierDecor(HU.poses)
meteo.agiter(HU.barrage.eaux)
const lanterne = new Lanterne(M('lanterne'), { force: 3, taille: 0.32 })
R.monde.add(lanterne.lumiere.lumiere)
lanterne.porter(plume, 'R')
let tLanterne = 0
/** Lanterne levée, on voit la branche et les castors : la lumière qui arrive jusqu'à eux. */
const surLaBranche = new PointLight('#FFD08A', 0, 7, 1.2)
R.monde.add(surLaBranche)
/** L'enfant peut toucher la lanterne : un halo doux bat autour d'elle (c'est quoi faire, pas une réponse à trouver). */
let appel = false
const halo = lueur('#FFD27A')
halo.visible = false
halo.material.depthTest = false
halo.material.fog = false
R.monde.add(halo)
function eclairer(t: number): void {
  const br = M('branche').position
  surLaBranche.position.set(br.x - 0.4, br.y + 1.7, br.z + 0.5)
  surLaBranche.intensity = etat.moment === 'nuit' ? 6 * lanterne.leve : 0
  halo.visible = appel
  if (!appel) return
  halo.position.copy(lanterne.lumiere.lumiere.position)
  halo.scale.setScalar(0.8 + 0.2 * Math.sin(t * 3.6))
  halo.material.opacity = 0.5 + 0.2 * Math.sin(t * 3.6)
}

/** Les branches que la crue emporte : dans le lac vers le barrage, puis en aval, plus vite que l'eau. */
function emporter(t: number): void {
  for (let i = 0; i < DEBRIS; i++) {
    const o = M(`debris.${i}`)
    const u = (t * 0.09 + i / DEBRIS) % 1
    const z = -12 + u * 26, x = Math.sin(i * 2.1) * 1.6 + Math.sin(t * 0.6 + i) * 0.2
    o.position.set(x, eauEn(z) + 0.01, z)
    o.tour.copy(lacet(i * 1.3 + t * 0.4 * (i % 2 ? 1 : -1)))
  }
}

// ─── Les caméras ─────────────────────────────────────────────────────────────────────────────────────
const VUES: Record<string, [number[], string]> = {
  large: [[-2.6, 3.3, 8.4, 0.6, -0.5, -3.8], 'Le barrage et la hutte, la nuit de la tempête'],
  barrage: [[-1.6, 1.0, 1.2, 0.2, -0.45, -2.6], 'Le barrage dans la crue : l\'eau passe par-dessus'],
  calage: [[-1.7, 1.9, 1.3, -3.3, -0.1, -2.1], 'Le bout du barrage : la berge rongée, trois creux, les pierres'],
  // (visée assez à gauche et assez bas : au téléphone, Plume et sa lanterne se touchent au-dessus des boutons du bas)
  branche: [[-3.2, 1.9, 2.2, -0.7, -1.1, -3.94], 'La grosse branche, Firmin et Copeau, Plume et sa lanterne'],
  // (la lanterne levée : assez haut pour voir la branche et les castors par-dessus le barrage de la voie B)
  tirage: [[-3.35, 2.6, 1.9, -1.15, -0.8, -2.9], 'La lanterne levée : Firmin et Copeau tirent la branche'],
  hutte: [[0.6, 1.4, -1.6, 3.4, 0.1, -6.9], 'La hutte des castors au milieu du lac'],
  aval: [[-4.2, 1.6, 7.6, 0.2, -0.3, 3.2], 'En aval : ce que la rivière a emporté'],
  equipe: [[-0.9, 1.7, 3.3, -3.6, 0.45, 0.2], 'La nuit de tempête : Plume et son équipe sur la berge'],
}
function cadrer(nom: string): void {
  const [v, quoi] = VUES[nom] ?? VUES.large
  cam.ouvrir(48)
  R.cadrer(v)
  $('#quoi').textContent = quoi
  document.querySelectorAll<HTMLButtonElement>('[data-vue]').forEach((x) => x.classList.toggle('actif', x.dataset.vue === nom))
}

// ─── L'équipe de la veille (lot CR3) : ceux que l'enfant a posés à la rivière, sur la berge, derrière Plume ─────────────
// (hors du cadre de la vue « branche », celle du geste : rien ne passe devant Plume et sa lanterne)
const equipe = equipeDeNuit(R, [{ en: [-3.95, 0.6], lacet: 1.0 }, { en: [-4.4, 1.0], lacet: 1.0 }, { en: [-4.85, 1.4], lacet: 1.0 }, { en: [-5.3, 1.8], lacet: 1.0 }],
  { lampe: [-3.6, 1.6, 1.1], force: 3.2, portee: 7, sol: (x, z) => HU.sol(x, z), regard: () => plume.versMonde(plume.position('head')) })

// ─── L'image ─────────────────────────────────────────────────────────────────────────────────────────
const tete = (b: Personnage) => b.versMonde(b.position('head'))
function image(dt: number): void {
  horloge += dt
  for (const k of taches) { k.t += dt; k.f(Math.min(1, k.t / k.d)) }
  const finies = taches.filter((k) => k.t >= k.d)
  taches = taches.filter((k) => k.t < k.d)
  for (const k of finies) k.tenir()
  if (etat.moment === 'nuit') { placerBranche(tiree); emporter(horloge) }
  for (const [id, g] of gens) {
    g.vie.image(dt)
    const fond = nageurs.get(g.b)
    if (fond) g.b.racine.position.y = eauEn(g.b.racine.position.z)
    g.b.racine.updateMatrixWorld(true)
    const regard = id === 'plume' ? (etat.moment === 'nuit' ? M('branche').position : tete(firmin)) : tete(plume)
    vivre(g.b, g.vie, { t: horloge, regard, humeur: etat.moment === 'nuit' ? { surpris: 0.25 } : etat.issue === 'cede' ? { triste: 0.4 } : { content: 0.7 }, fond })
  }
  equipe.image(horloge, dt)
  meteo.avancer(horloge)
  lanterne.avancer(horloge, Math.min(0.1, Math.max(0, horloge - tLanterne)), meteo)
  tLanterne = horloge
  eclairer(horloge)
  HU.image(horloge)
}

// ─── Toucher : un creux de la berge (la souris éclaire seulement celui qu'elle survole) ──────────────
const ray = new Raycaster()
const souris = new Vector2()
function viser(e: PointerEvent): Raycaster {
  const r = R.renderer.domElement.getBoundingClientRect()
  souris.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1)
  ray.setFromCamera(souris, R.camera)
  return ray
}
R.renderer.domElement.addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') empl.survol(viser(e)) })
R.renderer.domElement.addEventListener('pointerleave', () => empl.survol(null))
let appui: { x: number; y: number } | null = null
R.renderer.domElement.addEventListener('pointerdown', (e) => { appui = { x: e.clientX, y: e.clientY } })
R.renderer.domElement.addEventListener('pointerup', async (e) => {
  if (!appui || Math.hypot(e.clientX - appui.x, e.clientY - appui.y) > 8 || occupe || etat.moment !== 'nuit') return
  const place = empl.touche(viser(e))
  if (!place) return
  occupe = true
  await caler(place)
  occupe = false
})

// ─── Boutons, départ ─────────────────────────────────────────────────────────────────────────────────
const GESTES: Record<string, () => Promise<unknown> | unknown> = {
  tirer,
  queue: () => gens.get('copeau')!.vie.jouer('queue'),
  plonger: () => gens.get('firmin')!.vie.jouer('plonger'),
}
document.querySelectorAll<HTMLButtonElement>('[data-g]').forEach((b) => (b.onclick = async () => {
  if (occupe) return
  occupe = true
  await GESTES[b.dataset.g!]()
  occupe = false
}))
document.querySelectorAll<HTMLButtonElement>('[data-vue]').forEach((b) => (b.onclick = () => cadrer(b.dataset.vue!)))
document.querySelectorAll<HTMLButtonElement>('[data-voie]').forEach((b) => (b.onclick = () => { etat.voie = b.dataset.voie as Voie; tiree = 0; appliquer() }))
document.querySelectorAll<HTMLButtonElement>('[data-moment]').forEach((b) => (b.onclick = () => { etat.moment = b.dataset.moment as Moment; appliquer() }))
document.querySelectorAll<HTMLButtonElement>('[data-issue]').forEach((b) => (b.onclick = () => { etat.issue = b.dataset.issue as Issue; appliquer() }))
$('#recommencer').onclick = () => location.reload()
$('#chiffres').onclick = () => { $('#mesures').hidden = !$('#mesures').hidden }
type FicheO = { nom: string; mesures: { triangles: number; glb: number; png: number } }
const NOUVEAUX = ['tempete_branche', 'tempete_debris', 'tempete_calage', 'tempete_eboulis', 'tempete_epaves', 'tempete_laisse']
$('#mesures').innerHTML = `<p><b>Les objets de la nuit de tempête (barrage et hutte)</b></p><table><tr><th>Objet</th><th>Triangles</th><th>Poids</th></tr>
  ${NOUVEAUX.map((id) => { const f = FICHES[`../modele/objets/${id}.json`] as FicheO; return `<tr><td>${f.nom}</td><td>${f.mesures.triangles}</td><td>${Math.round((f.mesures.glb + f.mesures.png) / 1024)} ko</td></tr>` }).join('')}</table>
  <p>La crue monte l'eau de ${Math.round(CRUE * 100)} cm (barrage.ts, inonder). Le temps (tempête, matin) et la lanterne : météo commune (meteo.ts, lanterne.ts).</p>`

HU.groupe.visible = true
appliquer()
cadrer(params.get('vue') ?? 'large')
let avant = performance.now()
R.renderer.setAnimationLoop(() => {
  const now = performance.now()
  image(Math.min(Math.max((now - avant) / 1000, 0), 0.2))
  avant = now
  R.renderer.render(R.monde, R.camera)
})

// Pour les captures (outils/vues.cjs) et le robot (outils/jouer-tempete-barrage.cjs) : l'horloge avance à la demande.
declare global { interface Window { essai: unknown } }
window.essai = {
  voir(x: number, vue: string) { R.renderer.setAnimationLoop(null); if (vue) cadrer(vue); const n = Math.round(Math.max(0, x - horloge) * 30); for (let i = 0; i < n; i++) image(1 / 30); R.renderer.render(R.monde, R.camera) },
  camera(px: number, py: number, pz: number, tx: number, ty: number, tz: number) { R.cadrer([px, py, pz, tx, ty, tz]); R.renderer.render(R.monde, R.camera) },
  option() {},
  regler() {},
  /** Le robot : change l'état (voie, moment, issue). */
  etat(e: Partial<typeof etat>) { Object.assign(etat, e); tiree = 0; appliquer() },
  lancer(g: string) { if (occupe) return; occupe = true; void (async () => { await GESTES[g](); occupe = false })() },
  avancer(s: number) { R.renderer.setAnimationLoop(null); for (let i = 0; i < Math.round(s * 30); i++) image(1 / 30); R.renderer.render(R.monde, R.camera) },
  get infos() { return { ...etat, tiree, occupees: [...empl.occupes], lac: HU.barrage.niveauLac, aval: HU.barrage.niveauAval, barrage: HU.barrage.etat, occupe } },
  cadrer,
  /** Où toucher (pixels) un creux de la berge (« pierre.1 »), pour que le robot touche comme l'enfant. */
  ecran(qui: string) {
    const p = empl.places.find((x) => x.nom === qui)!.zone.getWorldPosition(new Vector3())
    p.project(R.camera)
    return [(p.x + 1) / 2 * innerWidth, (1 - p.y) / 2 * innerHeight]
  },
}

// ─── La nuit jouée (lot TJ) : la page pilotée par nuit.html, qui tient le moteur ───────────────────────────────────────
// La nuit, selon la voie du pont ; le geste du moteur (`grosse-branche`) : on ne voit rien, l'enfant touche Plume ou sa
// lanterne, le bras se lève, la lumière s'étend, et Firmin et Copeau tirent la branche. Le matin : tient ou cède, d'après
// le bilan de la rivière.
/** Ce qui se touche pour lever la lanterne : Plume et sa lanterne (une boîte fixe autour d'elles : elles bougent un peu). */
let zoneP: Mesh | null = null
function zonePlume(): Mesh {
  if (zoneP) return zoneP
  plume.racine.updateMatrixWorld(true)
  const b = new Box3().setFromObject(plume.racine).union(new Box3().setFromObject(M('lanterne').racine))
  const t = b.getSize(new Vector3())
  zoneP = new Mesh(new BoxGeometry(t.x + 0.1, t.y + 0.1, t.z + 0.1), new MeshBasicMaterial({ visible: false }))
  zoneP.position.copy(b.getCenter(new Vector3()))
  R.monde.add(zoneP)
  zoneP.updateMatrixWorld(true)
  return zoneP
}
/** Tenu quand l'enfant touche Plume ou sa lanterne (dès l'appui : court, long ou glissé, c'est pareil). */
const toucherLanterne = () => new Promise<void>((ok) => {
  const canvas = R.renderer.domElement, dessus = surObjets(canvas, R.camera, () => [zonePlume()])
  const sur = (e: PointerEvent) => {
    const r = canvas.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top
    const [lx, ly] = aLEcran(lanterne.lumiere.lumiere.position, R.camera, canvas)
    return Math.hypot(e.clientX - lx, e.clientY - ly) < 44 || dessus(x, y)
  }
  const bouge = (e: PointerEvent) => { canvas.style.cursor = sur(e) ? 'pointer' : '' }
  const bas = (e: PointerEvent) => {
    if (!sur(e)) return
    canvas.removeEventListener('pointerdown', bas)
    canvas.removeEventListener('pointermove', bouge)
    canvas.style.cursor = ''
    signalerAgi()
    ok()
  }
  canvas.addEventListener('pointerdown', bas)
  canvas.addEventListener('pointermove', bouge)
})
const pauseH = (s: number) => new Promise<void>((ok) => setTimeout(ok, s * 1000 * (params.has('vite') ? 0.15 : 1)))
if (PILOTEE) {
  piloter({
    async regler(e) {
      Object.assign(etat, { voie: e.voie as Voie, moment: e.moment as Moment, issue: e.bilan === 'protege' ? 'tient' : 'cede' })
      tiree = 0
      lanterne.leve = 0
      appliquer()
      cadrer('large')
      // L'équipe posée à la rivière (lot CR3) : sur la berge, près de Plume. Firmin, lui, est déjà de la scène (dans l'eau,
      // avec Copeau qui habite là) : la nuit, on ne le voit que s'il a été posé ici.
      const aides = (e.aides as string[] | undefined) ?? []
      equipe.regler(etat.moment === 'nuit')
      if (etat.moment === 'nuit') { firmin.racine.visible = aides.includes('firmin'); await equipe.montrer(aides.filter((a) => a !== 'firmin')) } else firmin.racine.visible = true
    },
    async temps(montre) {
      // Le lieu dans la tempête, puis Plume et son équipe de près : on voit qui est venu.
      if (montre.startsWith('dans la nuit')) { cadrer('large'); await pauseH(2.2); cadrer('equipe'); await pauseH(1.2) } else await pauseH(1.4)
    },
    async geste() {
      // Plume a dit pourquoi et quoi toucher (tempete.ts, LANTERNE) ; ici, un seul toucher suffit (Jérémie, 23/12 :
      // « si j'appuie, ça ne fait rien » : il fallait rester appuyé, et le bras ne bougeait pas).
      cadrer('branche')
      lanterne.leve = 0
      appel = true
      aideDuGeste('Touche la lanterne !')
      for (const c of [firmin, copeau]) nageurs.set(c, 'pousser')
      await toucherLanterne()
      appel = false
      aideDuGeste(null)
      await pendant(0.9, (u) => { lanterne.leve = lisse(u) })
      await pendant(1.2, (u) => R.cadrer(VUES.branche[0].map((x, i) => x + (VUES.tirage[0][i] - x) * lisse(u))))   // on voit enfin la branche, avant qu'elle bouge
      await pendant(4, (u) => { tiree = lisse(u); placerBranche(tiree) })
      for (const c of [firmin, copeau]) nageurs.set(c, 'nager')
      void gens.get('firmin')!.vie.jouer('queue')
      void gens.get('copeau')!.vie.jouer('queue')
      await pauseH(1.2)
      cadrer('equipe')
      await pauseH(1.4)
      return 'fait'
    },
    parle(qui) { if (!equipe.parle(qui) && qui && gens.has(qui) && qui !== 'plume') void gens.get(qui)!.vie.jouer('queue', 0.6) },
    etat: () => ({ ...etat, tiree, leve: lanterne.leve, appel, equipe: [...equipe.presents, ...(firmin.racine.visible ? ['firmin'] : [])] }),
    ecran: () => aLEcran(lanterne.lumiere.lumiere.position, R.camera, R.renderer.domElement),
  })
}
