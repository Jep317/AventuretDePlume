// Banc d'essai du lot T2 du pont : les castors au travail au barrage (voie B, « monter le barrage d'après le plan »).
// Le lieu de la hutte (hutte-monde.ts), les trois castors et Plume ; les gestes communs nés ici (mouvements.py :
// ronger, caler, repêcher, pousser, diriger, plan, bouder) et le chantier du barrage :
//   - on touche une chose (la grosse poutre du vieux pont, un fagot, la motte de boue, la pierre plate), puis un piquet
//     planté devant le barrage (une place : en-bas, dessus, entre, devant ; plaquettes vierges, rien ne brille d'avance) ;
//   - les castors font le gros travail : Copeau et Brindille poussent la chose dans l'eau jusqu'au barrage, Brindille la
//     cale, Firmin dirige depuis la berge ;
//   - bonne place : la couche apparaît dans le barrage et le lac monte d'un cran (barrage.ts, chantier()) ; mauvaise :
//     la chose glisse doucement et revient sur la berge (IssueDouce), Firmin secoue la tête.
// La règle du banc (quelle chose va où) est celle du plan ; dans le jeu, c'est le moteur qui juge (lot J2).
import { Box3, BoxGeometry, Color, Fog, Mesh, MeshStandardMaterial, Quaternion, Raycaster, Vector2, Vector3, type DirectionalLight, type Object3D } from 'three'
import andika from '../../../node_modules/@fontsource/andika/files/andika-latin-400-normal.woff2?inline'
import { CHANTIER, HUTTE, type PlaceChantier } from './barrage'
import { Camera } from './camera'
import { monterHutte } from './hutte-monde'
import { Emplacements, IssueDouce } from './poser'
import type { Personnage } from './personnage'
import { octets, rendu } from './rendu'
import type { Objet, Ressources } from './tableau'
import { Vivant, vivre } from './vie'
import './page.css'

const GLB = import.meta.glob(['../modele/{plume,firmin,brindille,copeau}/{plume,firmin,brindille,copeau}.glb', '../modele/objets/{hutte,vieux_plan,village_arbre,place_papillon,pont_planche}.glb', '../modele/objets/{hutte,barrage}_*.glb'], { query: '?inline', import: 'default', eager: true }) as Record<string, string>
const PNG = import.meta.glob(['../modele/{plume,firmin,brindille,copeau}/{plume,firmin,brindille,copeau}.png', '../modele/objets/{hutte,vieux_plan,village_arbre,place_papillon,pont_planche}.png', '../modele/objets/{hutte,barrage}_*.png'], { query: '?inline', import: 'default', eager: true }) as Record<string, string>
const FICHES = import.meta.glob(['../modele/{plume,firmin,brindille,copeau}/{plume,firmin,brindille,copeau}.json', '../modele/objets/{hutte,vieux_plan,village_arbre,place_papillon,pont_planche}.json', '../modele/objets/{hutte,barrage}_*.json'], { import: 'default', eager: true }) as Record<string, unknown>
const res: Ressources = { glb: async (c) => octets(GLB['../modele/' + c]), fiche: async (c) => FICHES['../modele/' + c] }
const png = (c: string) => PNG['../modele/' + c]
const $ = <T extends HTMLElement>(s: string) => document.querySelector<T>(s)!
const params = new URLSearchParams(location.hash.slice(1))
const ff = new FontFace('Andika', octets(andika))
await ff.load()
;(document.fonts as unknown as { add(f: FontFace): void }).add(ff)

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
const { BZ, SEUIL } = HUTTE
/** Où attend chaque chose, sur la berge ouest (la poutre échouée le long de l'eau, la boue et la pierre près de Firmin). */
const TAS = { poutre: [-3.05, 3.75, 0] as const, boue: [-3.25, -0.95, 0.4] as const, pierre: [-3.0, -0.3, -0.3] as const }
const HU = await monterHutte(R, res, png, {
  meubles: [
    { id: 'chantier', objet: 'barrage_chantier', en: [0, BZ] },
    { id: 'rang.en-bas', objet: 'barrage_poutre', en: [0, BZ], y: SEUIL },
    { id: 'rang.dessus', objet: 'barrage_rang_fagots', en: [0, BZ] },
    { id: 'rang.entre', objet: 'barrage_rang_boue', en: [0, BZ] },
    { id: 'rang.devant', objet: 'barrage_rang_pierres', en: [0, BZ] },
    { id: 'poutre', objet: 'barrage_poutre', en: [TAS.poutre[0], TAS.poutre[1]], lacet: Math.PI / 2 },
    { id: 'boue', objet: 'barrage_boue', en: [TAS.boue[0], TAS.boue[1]], lacet: TAS.boue[2] },
    { id: 'pierre', objet: 'barrage_pierre', en: [TAS.pierre[0], TAS.pierre[1]], lacet: TAS.pierre[2] },
    { id: 'planche', objet: 'pont_planche', en: [-2.9, 1.2], lacet: 0.4 },
  ],
  personnages: [
    { id: 'plume', modele: 'plume', en: [-3.95, 0.05], lacet: 2.3 },
    { id: 'firmin', modele: 'firmin', en: [-3.15, -1.75], lacet: 0.6 },
    { id: 'copeau', modele: 'copeau', en: [-3.0, 0.6], lacet: 0 },
    { id: 'brindille', modele: 'brindille', en: [-1.6, 0.2], lacet: -2.6 },
  ],
})
const T = HU.T
const M = (id: string) => T.meubles.get(id)!
for (const id of ['poutre', 'boue', 'pierre', 'planche']) M(id).position.y = HU.sol(M(id).position.x, M(id).position.z)
M('planche').racine.visible = false
M('passerelle').racine.visible = false
const plan = T.objets.get('plan')!
const cam = new Camera(R)

// ─── Les gens ────────────────────────────────────────────────────────────────────────────────────────
const gens = new Map<string, { b: Personnage; vie: Vivant }>()
let graine = 3
for (const [id, b] of T.persos) gens.set(id, { b, vie: new Vivant(b, { graine: graine++, calme: 8, repertoire: id === 'plume' ? undefined : [] }) })
const B = (id: string) => gens.get(id)!.b
const plume = B('plume'), firmin = B('firmin'), copeau = B('copeau'), brindille = B('brindille')
/** Ce qui nage, et le mouvement de fond de chacun (« nager », ou « pousser » quand il pousse quelque chose). */
const fonds = new Map<Personnage, string>([[brindille, 'nager']])
const eau = () => HU.barrage.niveauAval
for (const b of [plume, firmin, copeau]) b.racine.position.y = HU.sol(b.racine.position.x, b.racine.position.z)
brindille.racine.position.y = eau()
const DEPART = new Map([...gens.values()].map(({ b }) => [b, { p: b.racine.position.clone(), l: b.racine.rotation.y }]))

// ─── Le temps de la page : des glissements (chose, nageur) tenus par l'horloge ─────────────────────
let horloge = 0
let taches: { t: number; d: number; f: (u: number) => void; tenir: () => void }[] = []
const lisse = (u: number) => u * u * (3 - 2 * u)
/** Joue `f(u)` de u = 0 à 1 en `d` secondes. */
const pendant = (d: number, f: (u: number) => void) => new Promise<void>((tenir) => taches.push({ t: 0, d, f, tenir }))
const attendre = (d: number) => pendant(d, () => {})
const tourner = (b: Personnage, vers: Vector3) => { b.racine.rotation.y = Math.atan2(vers.x - b.racine.position.x, vers.z - b.racine.position.z) }
/** Un nageur glisse à la surface jusqu'à (x, z) ; `fond` : nager ou pousser. */
async function nager(b: Personnage, x: number, z: number, d = 1.6, fond = 'nager'): Promise<void> {
  const de = b.racine.position.clone(), a = new Vector3(x, eau(), z)
  tourner(b, a)
  fonds.set(b, fond)
  await pendant(d, (u) => b.racine.position.lerpVectors(de, a, lisse(u)))
}
/** Une chose qui glisse (position et tour) jusqu'à une pose. */
async function glisser(o: Objet, a: Vector3, q: Quaternion, d: number, saut = 0): Promise<void> {
  const de = o.position.clone(), q0 = o.tour.clone()
  await pendant(d, (u) => {
    const k = lisse(u)
    o.position.lerpVectors(de, a, k)
    o.position.y += Math.sin(k * Math.PI) * saut
    o.tour.slerpQuaternions(q0, q, k)
  })
}
const lacet = (a: number) => new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), a)

// ─── Les copeaux : quand Copeau ronge, des éclats clairs volent et restent dans l'herbe ─────────────
const eclats: { m: Mesh; v: Vector3; sol: number }[] = []
const matEclat = new MeshStandardMaterial({ color: '#E3D3A6', roughness: 0.9 })
function eclater(p: Vector3, n = 3): void {
  for (let i = 0; i < n; i++) {
    const m = new Mesh(new BoxGeometry(0.03 + Math.random() * 0.02, 0.006, 0.018), matEclat)
    m.position.copy(p)
    m.rotation.set(Math.random() * 3, Math.random() * 3, 0)
    m.castShadow = true
    HU.groupe.add(m)
    eclats.push({ m, v: new Vector3((Math.random() - 0.5) * 1.2, 0.8 + Math.random() * 0.6, (Math.random() - 0.5) * 1.2), sol: HU.sol(p.x, p.z) + 0.004 })
  }
}

// ─── Les gestes, un par un (boutons) ────────────────────────────────────────────────────────────────
let occupe = false
const geste = (id: string, nom: string) => gens.get(id)!.vie.jouer(nom)
const tenir = (id: string, nom: string, u: number) => gens.get(id)!.vie.tenir(nom, u)
/** Copeau ronge le bout de la poutre (elle est échouée sur la berge, il se tient devant son bout). */
async function tailler(): Promise<void> {
  const o = M('poutre')
  const bout = o.position.clone().add(new Vector3(2.75, 0, 0).applyQuaternion(o.tour))
  bout.y = o.position.y + 0.2
  tourner(copeau, bout)
  const fin = geste('copeau', 'ronger')
  const d = copeau.duree('ronger')
  for (let t = 0.5; t < d - 0.4; t += 0.33) { await attendre(0.33); eclater(bout, 2) }
  await fin
}
async function caler(): Promise<void> {
  await nager(brindille, -0.9, BZ + 0.55, 1.8)
  tourner(brindille, new Vector3(-0.9, 0, BZ))
  await geste('brindille', 'caler')
  await nager(brindille, -1.6, 0.2, 1.8)
}
/** Brindille plonge, ramène une planche du vieux pont et la pousse jusqu'à la berge, devant Plume. */
async function repecher(): Promise<void> {
  const o = M('planche')
  await nager(brindille, -1.1, 0.9, 1.4)
  const fin = geste('brindille', 'repecher')
  await attendre(brindille.duree('repecher') * 0.6)
  o.racine.visible = true
  const devant = () => brindille.racine.position.clone().add(new Vector3(0, 0, 0.42).applyQuaternion(brindille.racine.quaternion)).setY(eau() - 0.03)
  const suivre = (u: number) => { o.position.copy(devant()); o.tour.copy(lacet(brindille.racine.rotation.y + Math.PI / 2)); void u }
  await pendant(brindille.duree('repecher') * 0.4, suivre)
  await fin
  const de = brindille.racine.position.clone(), a = new Vector3(-2.35, eau(), 1.15)
  tourner(brindille, a)
  fonds.set(brindille, 'pousser')
  await pendant(2.0, (u) => { brindille.racine.position.lerpVectors(de, a, lisse(u)); suivre(u) })
  fonds.set(brindille, 'nager')
  await glisser(o, new Vector3(-2.95, HU.sol(-2.95, 1.25), 1.25), lacet(0.4), 0.8, 0.12)
  void geste('plume', 'joie')
}
let boude = false
function bouder(): void {
  boude = !boude
  for (const id of ['firmin', 'copeau']) tenir(id, 'bouder', boude ? 1 : 0)
  // Dos tourné à Plume (le placement, pas le geste) ; Brindille, dans l'eau, se détourne seulement.
  for (const b of [firmin, copeau, brindille]) b.racine.rotation.y = boude ? Math.atan2(b.racine.position.x - plume.racine.position.x, b.racine.position.z - plume.racine.position.z) : DEPART.get(b)!.l
  if (!boude) for (const b of [firmin, copeau]) tourner(b, plume.racine.position)
  $<HTMLButtonElement>('[data-g="bouder"]').classList.toggle('actif', boude)
}
let planOuvert = false
function montrerPlan(): void {
  planOuvert = !planOuvert
  tenir('firmin', 'plan', planOuvert ? 1 : 0)
  $<HTMLButtonElement>('[data-g="plan"]').classList.toggle('actif', planOuvert)
}
const PLAN_TOUR = [Number(params.get('pt') ?? Math.PI), Number(params.get('px') ?? -0.6)]
const PLAN_SOUCHE = { p: plan.position.clone(), q: plan.tour.clone() }
/** Le plan suit les mains de Firmin quand il le tient ouvert (sinon il reste sur la souche). */
function porterPlan(): void {
  const u = (gens.get('firmin')!.vie.couches().find((c) => c.nom === 'plan') as { u?: number } | undefined)?.u ?? 0
  if (u < 0.6) { plan.position.copy(PLAN_SOUCHE.p); plan.tour.copy(PLAN_SOUCHE.q); return }
  const m = firmin.versMonde(firmin.position('handL')).add(firmin.versMonde(firmin.position('handR'))).multiplyScalar(0.5)
  plan.position.copy(m).add(new Vector3(0, 0.03, 0))
  // à plat dans les mains, le haut du plan vers Firmin, un peu penché vers le spectateur
  plan.tour.copy(lacet(firmin.racine.rotation.y + PLAN_TOUR[0])).multiply(new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), PLAN_TOUR[1]))
}

// ─── Le chantier : toucher une chose, puis un piquet ─────────────────────────────────────────────────
type Chose = 'poutre' | 'fagot' | 'boue' | 'pierre'
const OBJET: Record<Chose, Objet> = { poutre: M('poutre'), fagot: M('fagot.saule-1'), boue: M('boue'), pierre: M('pierre') }
/** La règle du banc : le plan (« grosse poutre en bas, fagots dessus, boue entre, pierres devant »). */
const PLAN_DE_FIRMIN: Record<Chose, PlaceChantier> = { poutre: 'en-bas', fagot: 'dessus', boue: 'entre', pierre: 'devant' }
const departs = new Map(Object.entries(OBJET).map(([k, o]) => [k as Chose, { pos: o.position.clone(), q: o.tour.clone() }]))
const empl = new Emplacements(M('chantier'), 0.5)
const posees = new Set<PlaceChantier>()
const journal: string[] = []
function noter(s: string): void { journal.push(s); $('#quoi').textContent = s }
let choisie: Chose | null = null

/** Où la chose arrive devant le barrage (dans l'eau, côté aval), et où elle va dans le barrage. */
function arrivee(place: PlaceChantier): Vector3 {
  const x = { 'en-bas': -1.2, dessus: -0.4, entre: 0.4, devant: 1.2 }[place]
  return new Vector3(x, 0, BZ + 0.75)
}
function dansLeBarrage(place: PlaceChantier): Vector3 {
  const p = M('chantier').fiche.prises.find((x) => x.nom === `place.${place}`)!.centre
  return new Vector3(arrivee(place).x * 0.5, SEUIL + 0.1 + p[1] - SEUIL, BZ + (place === 'devant' ? 0.34 : 0.1))
}

async function poser(chose: Chose, place: PlaceChantier): Promise<void> {
  occupe = true
  const o = OBJET[chose]
  const bon = PLAN_DE_FIRMIN[chose] === place && !posees.has(place)
  noter(`${chose} → ${place}`)
  tourner(firmin, new Vector3(0, 0, BZ))
  void geste('firmin', 'diriger')
  const a = arrivee(place)
  // 1. La chose va à l'eau, poussée par les castors ; la poutre, Copeau et Brindille la poussent à deux, de travers.
  if (chose === 'poutre') {
    const de = o.position.clone()
    await nager(brindille, -2.05, 1.6, 1.2)
    await glisser(o, new Vector3(-2.2, eau() - 0.16, de.z), o.tour.clone(), 1.0, 0.05)
    copeau.racine.visible = false
    const q0 = o.tour.clone(), q1 = lacet(0), p0 = o.position.clone(), p1 = a.clone().setY(eau() - 0.16).setX(0)
    fonds.set(brindille, 'pousser')
    await pendant(4.0, (u) => {
      const k = lisse(u)
      o.position.lerpVectors(p0, p1, k)
      o.tour.slerpQuaternions(q0, q1, k)
      const derriere = o.position.clone().add(new Vector3(0, 0, 0.45))
      brindille.racine.position.set(derriere.x - 0.8, eau(), derriere.z)
      brindille.racine.rotation.y = Math.PI
    })
    copeau.racine.visible = true
  } else {
    // les autres : Brindille vient les prendre au bord, et nage en les poussant devant elle
    await nager(brindille, -2.3, o.position.z + 0.2, 1.4)
    await glisser(o, brindille.racine.position.clone().add(new Vector3(0, -0.05, -0.4)).setY(eau() - 0.06), o.tour.clone(), 0.8, 0.15)
    const de = brindille.racine.position.clone(), b = a.clone().setY(eau()).add(new Vector3(0, 0, 0.45))
    tourner(brindille, b.clone().setZ(BZ))
    fonds.set(brindille, 'pousser')
    await pendant(2.8, (u) => {
      brindille.racine.position.lerpVectors(de, b, lisse(u))
      o.position.copy(brindille.racine.position).add(new Vector3(0, -0.06, -0.42))
    })
  }
  fonds.set(brindille, 'nager')
  // 2. Brindille plonge et cale la chose à sa place (bonne ou non : c'est l'enfant qui a choisi).
  void geste('brindille', 'caler')
  const cible = dansLeBarrage(place)
  await glisser(o, chose === 'poutre' ? new Vector3(0, SEUIL, BZ) : cible, o.tour.clone(), 1.4)
  if (bon) {
    o.racine.visible = false
    posees.add(place)
    HU.barrage.chantier(posees)
    empl.occupes.add(`place.${place}`)
    noter(`Un cran de plus : ${[...posees].join(', ')}`)
    void geste('firmin', 'oui')
    if (posees.size === 4) void geste('firmin', 'diriger')
  } else {
    // la mauvaise place : elle glisse et s'en va doucement, puis revient sur la berge
    void geste('firmin', 'non')
    const dep = departs.get(chose)!
    const issue = new IssueDouce(o, new Vector3(0, 0, 1), dep, 0.3)
    await pendant(issue.duree, (u) => issue.jouer(u * issue.duree))
    o.position.copy(dep.pos)
    o.tour.copy(dep.q)
    o.racine.visible = true
  }
  await nager(brindille, -1.6, 0.2, 1.8)
  occupe = false
  ouvrir()
}

const ray = new Raycaster()
const souris = new Vector2()
function viser(e: PointerEvent): Raycaster {
  souris.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1)
  ray.setFromCamera(souris, R.camera)
  return ray
}
function chosesLibres(): Chose[] {
  return (Object.keys(OBJET) as Chose[]).filter((c) => !posees.has(PLAN_DE_FIRMIN[c]))
}
function toucheChose(r: Raycaster): Chose | null {
  const libres = chosesLibres()
  const t = r.intersectObjects(libres.map((c) => OBJET[c].racine), true)[0]
  if (!t) return null
  let o: Object3D | null = t.object
  while (o && !libres.some((c) => OBJET[c].racine === o)) o = o.parent
  return libres.find((c) => OBJET[c].racine === o) ?? null
}
/** Ce qui se touche maintenant : les choses, puis (une chose choisie) les piquets libres. */
function ouvrir(): void {
  empl.allumer(choisie ? CHANTIER.PLACES.filter((p) => !posees.has(p)).map((p) => `place.${p}`) : [])
}
let bouge = false
const canvas = $<HTMLCanvasElement>('#vue')
canvas.addEventListener('pointerdown', () => (bouge = false))
canvas.addEventListener('pointermove', (e) => { bouge = true; if (e.pointerType === 'mouse') empl.survol(viser(e)) })
canvas.addEventListener('pointerup', (e) => {
  if (bouge || occupe) return
  const r = viser(e)
  if (choisie) {
    const p = empl.touche(r)
    if (p) { const c = choisie; choisie = null; empl.allumer([]); void poser(c, p.replace('place.', '') as PlaceChantier); return }
  }
  const c = toucheChose(r)
  if (c) { choisie = c; noter(`Choisi : ${c}. Touche un piquet.`); ouvrir() }
})

// ─── Les vues ────────────────────────────────────────────────────────────────────────────────────────
const VUES: Record<string, [number[], string]> = {
  large: [[-2.6, 3.3, 8.4, -1.0, -0.4, -2.0], 'Les castors au travail au barrage : touche une chose, puis un piquet'],
  chantier: [[-4.4, 1.7, 2.6, -0.6, -0.4, -2.3], 'Le chantier du barrage, vu de la berge'],
  piquets: [[-0.6, 0.8, 3.2, -0.1, -0.35, -1.9], 'Les quatre piquets (plaquettes vierges) et le barrage'],
  berge: [[-1.4, 1.3, 2.9, -3.2, 0.2, 0.0], 'La berge : la poutre du vieux pont, la boue, la pierre, les fagots'],
}
function cadrer(nom: string): void {
  const [v, quoi] = VUES[nom] ?? VUES.large
  cam.ouvrir(48)
  R.cadrer(v)
  $('#quoi').textContent = quoi
  document.querySelectorAll<HTMLButtonElement>('[data-vue]').forEach((x) => x.classList.toggle('actif', x.dataset.vue === nom))
}

// ─── L'image ─────────────────────────────────────────────────────────────────────────────────────────
const tete = (b: Personnage) => b.versMonde(b.position('head'))
function image(dt: number): void {
  horloge += dt
  for (const k of taches) { k.t += dt; k.f(Math.min(1, k.t / k.d)) }
  const finies = taches.filter((k) => k.t >= k.d)
  taches = taches.filter((k) => k.t < k.d)
  for (const k of finies) k.tenir()
  for (const e of eclats) {
    if (e.m.position.y <= e.sol) continue
    e.v.y -= 9.8 * dt
    e.m.position.addScaledVector(e.v, dt)
    e.m.rotation.x += dt * 9
    if (e.m.position.y <= e.sol) { e.m.position.y = e.sol; e.m.rotation.set(0, e.m.rotation.y, 0) }
  }
  for (const [id, g] of gens) {
    g.vie.image(dt)
    const fond = fonds.get(g.b)
    if (fond) g.b.racine.position.y = eau()
    g.b.racine.updateMatrixWorld(true)
    const regard = id === 'plume' ? (choisie ? OBJET[choisie].position : tete(brindille)) : tete(plume)
    vivre(g.b, g.vie, { t: horloge, regard, humeur: id === 'plume' ? { content: 0.6 } : boude ? { fache: 0.5 } : { content: 0.6 }, fond })
  }
  porterPlan()
  HU.image(horloge)
}

// ─── Boutons, départ ─────────────────────────────────────────────────────────────────────────────────
const GESTES: Record<string, () => unknown> = { tailler, caler, repecher, diriger: () => geste('firmin', 'diriger'), plan: montrerPlan, bouder }
document.querySelectorAll<HTMLButtonElement>('[data-g]').forEach((b) => (b.onclick = async () => {
  if (occupe && !['plan', 'bouder'].includes(b.dataset.g!)) return
  occupe = !['plan', 'bouder'].includes(b.dataset.g!)
  await GESTES[b.dataset.g!]()
  occupe = false
}))
document.querySelectorAll<HTMLButtonElement>('[data-vue]').forEach((b) => (b.onclick = () => cadrer(b.dataset.vue!)))
let mots = false
$('#mots').onclick = () => {
  // Des mots d'essai sur les plaquettes (les vrais viennent des fiches, lot J2) ; sans eux, les plaquettes sont vierges.
  mots = !mots
  if (mots) empl.ecrire(R.renderer, { 'place.en-bas': 'en bas', 'place.dessus': 'dessus', 'place.entre': 'entre', 'place.devant': 'devant' }, { matiere: 'bois', ecriture: 'imprimerie' })
  else for (const p of empl.places) { p.texte?.removeFromParent(); p.texte = undefined }
  $('#mots').classList.toggle('actif', mots)
}
$('#recommencer').onclick = () => location.reload()
$('#chiffres').onclick = () => { $('#mesures').hidden = !$('#mesures').hidden }
type FicheO = { nom: string; mesures: { triangles: number; glb: number; png: number } }
const NOUVEAUX = ['barrage_poutre', 'barrage_boue', 'barrage_pierre', 'barrage_rang_fagots', 'barrage_rang_boue', 'barrage_rang_pierres', 'barrage_chantier']
$('#mesures').innerHTML = `<p><b>Les objets du chantier</b></p><table><tr><th>Objet</th><th>Triangles</th><th>Poids</th></tr>
  ${NOUVEAUX.map((id) => { const f = FICHES[`../modele/objets/${id}.json`] as FicheO; return `<tr><td>${f.nom}</td><td>${f.mesures.triangles}</td><td>${Math.round((f.mesures.glb + f.mesures.png) / 1024)} ko</td></tr>` }).join('')}</table>
  <p>Gestes communs nés ici (castors) : ronger, caler, repêcher, pousser, diriger, tenir le plan, bouder.</p>`

HU.barrage.chantier(posees)
HU.groupe.visible = true
cadrer(params.get('vue') ?? 'large')
let avant = performance.now()
R.renderer.setAnimationLoop(() => {
  const now = performance.now()
  image(Math.min(Math.max((now - avant) / 1000, 0), 0.2))
  avant = now
  R.renderer.render(R.monde, R.camera)
})

// Pour les captures (outils/vues.cjs) et le robot (outils/jouer-chantier.cjs) : l'horloge avance à la demande.
declare global { interface Window { essai: unknown } }
window.essai = {
  voir(x: number, vue: string) { R.renderer.setAnimationLoop(null); if (vue) cadrer(vue); const n = Math.round(Math.max(0, x - horloge) * 30); for (let i = 0; i < n; i++) image(1 / 30); R.renderer.render(R.monde, R.camera) },
  camera(px: number, py: number, pz: number, tx: number, ty: number, tz: number) { R.cadrer([px, py, pz, tx, ty, tz]); R.renderer.render(R.monde, R.camera) },
  option(o: string) { GESTES[o]?.() },
  regler() {},
  /** Le robot : lance un geste ou une pose (sans attendre), avance l'horloge. */
  lancer(g: string) { void GESTES[g]() },
  poser(c: Chose, p: PlaceChantier) { void poser(c, p) },
  avancer(s: number) { R.renderer.setAnimationLoop(null); for (let i = 0; i < Math.round(s * 30); i++) image(1 / 30); R.renderer.render(R.monde, R.camera) },
  get etat() { return { posees: [...posees], occupe, lac: HU.barrage.niveauLac, aval: HU.barrage.niveauAval, etat: HU.barrage.etat, journal } },
  cadrer,
  /** Où toucher (pixels) une chose ou un piquet (« place.en-bas »), pour que le robot touche comme l'enfant. */
  ecran(qui: string) {
    const o = OBJET[qui as Chose]
    const ecran = (p: Vector3) => { p.project(R.camera); return [(p.x + 1) / 2 * innerWidth, (1 - p.y) / 2 * innerHeight] }
    const bas = $('#barre').getBoundingClientRect().top - 8
    if (qui === 'poutre') {
      // la poutre est longue : le premier point de son dessus qui se voit au-dessus de la barre
      for (let x = 2.6; x > -2.6; x -= 0.2) { const e = ecran(o.racine.localToWorld(new Vector3(x, 0.2, 0))); if (e[1] < bas && e[0] > 0 && e[0] < innerWidth) return e }
    }
    return ecran(qui.startsWith('place.') ? empl.places.find((x) => x.nom === qui)!.zone.getWorldPosition(new Vector3()) : new Box3().setFromObject(o.racine).getCenter(new Vector3()))
  },
  get choisie() { return choisie },
}
