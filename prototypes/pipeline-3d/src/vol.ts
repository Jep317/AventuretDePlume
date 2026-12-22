// Le banc du vol (22/12) : un pré, Plume et ses ailes, Firmin et un sac à fusée, Mila et des ailes sur le dos. On touche
// l'herbe : celui qu'on a choisi y va par l'envolée commune (envolee.ts) ; on touche pendant le vol : il accélère.
// `#maniere=vrille` force une manière. Ce banc ne fait pas partie de l'histoire.
import { Color, Mesh, MeshStandardMaterial, PerspectiveCamera, Plane, Raycaster, CircleGeometry, Vector2, Vector3 } from 'three'
import { avance, enRoute, type Trajet } from './envolee'
import { equiper } from './equipement-vol'
import { jalonner } from './navigation'
import type { Personnage } from './personnage'
import { rochers, semer, touffes } from './relief'
import { octets, rendu } from './rendu'
import { Tableau, type Ressources } from './tableau'
import { Vivant, vivre } from './vie'

const GLB = import.meta.glob('../modele/{plume,firmin,mila}/*.glb', { query: '?inline', import: 'default', eager: true }) as Record<string, string>
const PNG = import.meta.glob('../modele/{plume,firmin,mila}/*.png', { query: '?inline', import: 'default', eager: true }) as Record<string, string>
const FICHES = import.meta.glob('../modele/{plume,firmin,mila}/*.json', { import: 'default', eager: true }) as Record<string, unknown>
const res: Ressources = { glb: async (c) => octets(GLB['../modele/' + c]), fiche: async (c) => FICHES['../modele/' + c] }
const QUI = { plume: { nom: 'Plume', en: [0, 0.4] }, firmin: { nom: 'Firmin', en: [-1.5, -0.3] }, mila: { nom: 'Mila', en: [1.5, -0.3] } } as Record<string, { nom: string; en: [number, number] }>

const canvas = document.querySelector<HTMLCanvasElement>('#vue')!
const R = rendu(canvas, true)
const cam = R.camera as PerspectiveCamera
R.monde.background = new Color('#BFE0EE')
R.orbit.enabled = false
const pre = new Mesh(new CircleGeometry(16, 64).rotateX(-Math.PI / 2), new MeshStandardMaterial({ color: '#8DB85C', roughness: 1 }))
pre.receiveShadow = true
R.monde.add(pre)
const libre = (x: number, z: number) => Math.hypot(x, z) > 0.8
R.monde.add(touffes(semer(260, -8, 8, -7, 4, libre, 3).map(([x, z], i) => [x, z, 0.5 + (i % 5) * 0.12]), () => 0))
R.monde.add(rochers(semer(16, -8, 8, -8, -4.6, libre, 5).map(([x, z], i) => [x, z, 0.25 + (i % 4) * 0.1]), () => 0))

const tenue = async (q: string) => ((await res.fiche(`${q}/${q}.json`)) as { tenue?: string[] }).tenue ?? []
const T = await Tableau.monter({ nom: 'vol', meubles: [], objets: [], jeu: 0.002, personnages: await Promise.all(Object.entries(QUI).map(async ([id, q]) => ({ id, modele: id, porte: await tenue(id), en: q.en, lacet: 0 }))) }, res)
await R.habiller(T, (c) => PNG['../modele/' + c])
const vies = new Map<Personnage, Vivant>([...T.persos.values()].map((b, i) => [b, new Vivant(b, { graine: 5 + 6 * i, calme: 7 })]))
const B = (id: string) => T.persos.get(id)!
equiper(B('firmin'), vies.get(B('firmin'))!, 'fusee')
equiper(B('mila'), vies.get(B('mila'))!, 'ailes')

let choisi = 'plume'
const trajets = new Map<Personnage, { s: Trajet; t: number }>()
const lacets = new Map<Personnage, number>()
document.querySelector('#qui')!.append(...Object.entries(QUI).map(([id, q]) => {
  const x = document.createElement('button')
  x.textContent = q.nom
  x.dataset.qui = id
  x.setAttribute('aria-pressed', String(id === choisi))
  x.onclick = () => { choisi = id; document.querySelectorAll('#qui button').forEach((y) => y.setAttribute('aria-pressed', String(y === x))) }
  return x
}))
function aller(id: string, x: number, z: number): Trajet | null {
  const b = B(id)
  if (trajets.has(b)) return null
  const s = enRoute(jalonner([b.racine.position.clone(), new Vector3(x, 0, z)], 0.4), b, vies.get(b)!, { vole: true })
  trajets.set(b, { s, t: 0 })
  return s
}
const rayon = new Raycaster(), sol = new Plane(new Vector3(0, 1, 0), 0)
canvas.addEventListener('pointerdown', (e) => {
  rayon.setFromCamera(new Vector2((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1), cam)
  const p = rayon.ray.intersectPlane(sol, new Vector3())
  if (p) aller(choisi, Math.max(-4.5, Math.min(4.5, p.x)), Math.max(-4, Math.min(1.6, p.z)))
})

let horloge = 0
const oeil = new Vector3(0, 2.1, 7.4), vise = new Vector3(0, 0.55, -0.4)
function image(dt: number): void {
  horloge += dt
  for (const [b, tr] of trajets) {
    tr.t += avance(tr.s, dt)
    const a = tr.s.a(tr.t)
    b.racine.position.copy(a.pos)
    lacets.set(b, a.lacet)
    if (a.fini) trajets.delete(b)
  }
  for (const [b, vie] of vies) {
    const tr = trajets.get(b)
    // Arrivé, il se retourne vers nous.
    const l = lacets.get(b) ?? 0
    if (!tr) lacets.set(b, Math.atan2(Math.sin(l), Math.cos(l)) * Math.max(0, 1 - dt * 4))
    b.racine.rotation.y = lacets.get(b) ?? 0
    b.racine.updateMatrixWorld(true)
    vie.image(dt)
    vivre(b, vie, { t: horloge, regard: cam.position, humeur: { content: 0.8 }, plus: tr ? [{ nom: 'accroupir', u: tr.s.a(tr.t).accroupi }] : [] })
  }
  const large = Math.max(1, 1.5 / cam.aspect)
  cam.position.copy(oeil).multiplyScalar(large)
  cam.lookAt(vise)
}
const taille = () => { R.renderer.setSize(innerWidth, innerHeight, false); cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix() }
addEventListener('resize', taille)
taille()
let avant = performance.now()
const boucle = () => { const n = performance.now(); image(Math.min(0.1, (n - avant) / 1000)); avant = n; R.renderer.render(R.monde, cam) }
R.renderer.setAnimationLoop(boucle)

declare global { interface Window { vol: unknown } }
window.vol = {
  figer: () => R.renderer.setAnimationLoop(null),
  aller: (id: string, x: number, z: number) => { const s = aller(id, x, z); return s && { duree: s.duree, maniere: (s as { maniere?: string }).maniere ?? 'sauts' } },
  avancer: (s: number) => { for (let t = 0; t < s; t += 1 / 60) image(1 / 60); R.renderer.render(R.monde, cam) },
  ou: (id: string) => B(id).racine.position.toArray(),
}
