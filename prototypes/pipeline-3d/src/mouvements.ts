// Le banc des mouvements (22/12, Jérémie : « je veux visualiser tout ça ») : un pré, un oiseau (Plume), une souris (Mila),
// une grande (Rosalie), un castor (Firmin). Chacun fait sa promenade en boucle ; « Avant » rejoue les petits sauts raides
// d'avant pour tout le monde, « Après » la marche et les sauts du corps entier (src/marche.ts). Hors de l'histoire.
import { Color, Mesh, MeshStandardMaterial, PerspectiveCamera, CircleGeometry, Vector3 } from 'three'
import { avance, enRoute, type Trajet } from './envolee'
import { jalonner } from './navigation'
import { NOM_HEROS } from './heros'
import type { Personnage } from './personnage'
import { rochers, semer, touffes } from './relief'
import { octets, rendu } from './rendu'
import { Tableau, type Ressources } from './tableau'
import { Sautiller, VIF, Vivant, vivre } from './vie'

const GLB = import.meta.glob('../modele/{plume,firmin,mila,rosalie}/*.glb', { query: '?inline', import: 'default', eager: true }) as Record<string, string>
const PNG = import.meta.glob('../modele/{plume,firmin,mila,rosalie}/*.png', { query: '?inline', import: 'default', eager: true }) as Record<string, string>
const FICHES = import.meta.glob('../modele/{plume,firmin,mila,rosalie}/*.json', { import: 'default', eager: true }) as Record<string, unknown>
const res: Ressources = { glb: async (c) => octets(GLB['../modele/' + c]), fiche: async (c) => FICHES['../modele/' + c] }
// Chacun sa promenade : des points [x, z] parcourus en boucle, avec un arrêt à chacun.
const QUI: Record<string, { nom: string; tour: [number, number][] }> = {
  plume: { nom: 'Plume', tour: [[-0.5, 1.3], [1.2, 1.5], [0.4, 0.4], [-1.3, 0.8]] },
  mila: { nom: 'Mila', tour: [[1.7, 0.3], [3.3, 0.9], [2.8, -1], [1.5, -0.8]] },
  rosalie: { nom: 'Rosalie', tour: [[-1.2, -1.6], [1, -2.2], [0.2, -3.4], [-2.2, -3]] },
  firmin: { nom: 'Firmin', tour: [[-1.9, 0.9], [-3.4, 0.4], [-2.9, -1.1], [-2, -0.5]] },
}

const canvas = document.querySelector<HTMLCanvasElement>('#vue')!
const R = rendu(canvas, true)
const cam = R.camera as PerspectiveCamera
R.monde.background = new Color('#BFE0EE')
R.orbit.enabled = false
const pre = new Mesh(new CircleGeometry(16, 64).rotateX(-Math.PI / 2), new MeshStandardMaterial({ color: '#8DB85C', roughness: 1 }))
pre.receiveShadow = true
R.monde.add(pre)
R.monde.add(touffes(semer(200, -8, 8, -9, -4.4, () => true, 3).map(([x, z], i) => [x, z, 0.5 + (i % 5) * 0.12]), () => 0))
R.monde.add(rochers(semer(12, -8, 8, -9, -5, () => true, 5).map(([x, z], i) => [x, z, 0.25 + (i % 4) * 0.1]), () => 0))

const tenue = async (q: string) => ((await res.fiche(`${q}/${q}.json`)) as { tenue?: string[] }).tenue ?? []
const T = await Tableau.monter({ nom: 'mouvements', meubles: [], objets: [], jeu: 0.002, personnages: await Promise.all(Object.entries(QUI).map(async ([id, q]) => ({ id, modele: id, porte: await tenue(id), en: q.tour[0], lacet: 0 }))) }, res)
await R.habiller(T, (c) => PNG['../modele/' + c])
const B = (id: string) => T.persos.get(id)!
const vies = new Map<Personnage, Vivant>(Object.keys(QUI).map((id, i) => [B(id), new Vivant(B(id), { graine: 5 + 6 * i, calme: 9 })]))

// ─── Les réglages de la page ───
let apres = true, vole = false, lent = false
const barre = document.querySelector('#qui')!
function bouton(texte: () => string, appuye: () => boolean, clic: () => void): void {
  const x = document.createElement('button')
  const peindre = () => { x.textContent = texte(); x.setAttribute('aria-pressed', String(appuye())) }
  x.onclick = () => { clic(); barre.querySelectorAll('button').forEach((y) => (y as HTMLButtonElement & { peindre?: () => void }).peindre?.()) }
  Object.assign(x, { peindre })
  peindre()
  barre.append(x)
}
bouton(() => 'Avant', () => !apres, () => { apres = false })
bouton(() => 'Après', () => apres, () => { apres = true })
bouton(() => `${NOM_HEROS} vole`, () => vole, () => { vole = !vole })
bouton(() => 'Au ralenti', () => lent, () => { lent = !lent })

// ─── Les promenades ───
interface Etat { etape: number; pause: number; tr: { s: Trajet; t: number; neuf: boolean } | null; lacet: number }
const etats = new Map<string, Etat>(Object.keys(QUI).map((id) => [id, { etape: 0, pause: 0.6, tr: null, lacet: 0 }]))
function partir(id: string, e: Etat): void {
  const b = B(id), tour = QUI[id].tour
  e.etape = (e.etape + 1) % tour.length
  const pts = jalonner([b.racine.position.clone(), new Vector3(tour[e.etape][0], 0, tour[e.etape][1])], 0.4)
  // Avant : tout le monde en petits sauts, tourné d'un coup à chaque saut (Plume volait déjà).
  const s = apres || (id === 'plume' && vole) ? enRoute(pts, b, vies.get(b)!, { vole: id === 'plume' && vole }) : new Sautiller(pts, VIF, 0.03)
  e.tr = { s, t: 0, neuf: apres }
}

let horloge = 0, pres = false
const oeil = new Vector3(0, 2.2, 7.2), vise = new Vector3(0, 0.1, -0.6)
function image(dt: number): void {
  horloge += dt
  for (const [id, e] of etats) {
    const b = B(id), vie = vies.get(b)!
    let accroupi = 0
    if (e.tr) {
      e.tr.t += avance(e.tr.s, dt)
      const a = e.tr.s.a(e.tr.t)
      b.racine.position.copy(a.pos)
      e.lacet = a.lacet
      accroupi = a.accroupi
      if (a.fini) { e.pause = 1.1; e.tr = null }
    } else if ((e.pause -= dt) <= 0) partir(id, e)
    b.racine.rotation.y = e.lacet
    b.racine.updateMatrixWorld(true)
    vie.image(dt)
    vivre(b, vie, { t: horloge, regard: e.tr ? b.versMonde(new Vector3(0, b.fiche.taille * 0.8, 3)) : cam.position, humeur: { content: 0.8 }, plus: accroupi > 0 ? [{ nom: 'accroupir', u: accroupi }] : [] })
  }
  const large = pres ? 1 : Math.max(1, 1.25 / cam.aspect)
  cam.position.copy(oeil).multiplyScalar(large)
  cam.lookAt(vise)
}
const taille = () => { R.renderer.setSize(innerWidth, innerHeight, false); cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix() }
addEventListener('resize', taille)
taille()
let avant = performance.now()
const boucle = () => { const n = performance.now(); image(Math.min(0.1, (n - avant) / 1000) * (lent ? 0.3 : 1)); avant = n; R.renderer.render(R.monde, cam) }
R.renderer.setAnimationLoop(boucle)

declare global { interface Window { banc: unknown } }
window.banc = {
  figer: () => R.renderer.setAnimationLoop(null),
  regler: (o: { apres?: boolean; vole?: boolean }) => { apres = o.apres ?? apres; vole = o.vole ?? vole },
  avancer: (s: number) => { for (let t = 0; t < s; t += 1 / 60) image(1 / 60); R.renderer.render(R.monde, cam) },
  cadrer: (id: string, d = 2.2, angle = 0.9) => { const b = B(id), p = b.racine.position, a = b.racine.rotation.y + angle; pres = true; oeil.set(p.x + d * Math.sin(a), 0.7, p.z + d * Math.cos(a)); vise.set(p.x, b.fiche.taille * 0.45, p.z) },
  manque: (id: string) => B(id).manque,
}
