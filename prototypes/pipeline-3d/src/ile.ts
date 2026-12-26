// L'île entière sur une page à part : pour la régler (vue du bateau, vue d'en haut) et pour dessiner la CARTE
// (outils/carte-ile.cjs prend l'image d'en haut et y écrit les noms aux places du plan, src/ile-plan.ts).
import { Color, Fog, Vector3 } from 'three'
import { monterIle, ECHELLE } from './ile-monde'
import { monterMer } from './mer'
import { hauteur } from './ile-relief'
import * as PLAN from './ile-plan'
import { params } from './page'
import { octets, rendu } from './rendu'
import './page.css'
import MINIATURES from '../modele/ile/miniatures.glb?inline'

const R = rendu(document.querySelector<HTMLCanvasElement>('#vue')!, true)
R.monde.background = new Color('#CFE7F3')
R.monde.fog = new Fog('#CFE7F3', 45, 190)
R.camera.far = 400
R.camera.near = 0.3
R.camera.updateProjectionMatrix()
R.orbit.maxDistance = 160
const ile = await monterIle(await octets(MINIATURES))
const mer = monterMer()
mer.groupe.position.y = -0.02
R.monde.add(ile.groupe, mer.groupe)

const VUES: Record<string, number[]> = {
  bateau: [-6, 2.4, 50, 2, 3.2, 0],
  haut: [0, 62, 66, 0, 0, -9],
  ouest: [-34, 9, 30, 0, 3, -4],
  port: [-10, 3.2, 21, -8.5, 1.2, 6],
  riviere: [0, 3, 22, 1.5, 1.6, -4],
}
const voir = (v: string) => { R.cadrer(VUES[v] ?? VUES.bateau); document.querySelectorAll<HTMLButtonElement>('[data-vue]').forEach((b) => b.classList.toggle('actif', b.dataset.vue === v)) }
document.querySelectorAll<HTMLButtonElement>('[data-vue]').forEach((b) => (b.onclick = () => voir(b.dataset.vue!)))
voir(params.get('vue') ?? 'bateau')
R.renderer.setAnimationLoop((t) => { ile.image(t / 1000); mer.image(t / 1000); R.renderer.render(R.monde, R.camera) })

declare global { interface Window { ile: unknown } }
window.ile = {
  plan: PLAN, voir,
  camera: (v: number[]) => R.cadrer(v),
  figer: () => R.renderer.setAnimationLoop(null),
  rendre: (t = 20) => { ile.image(t); mer.image(t); R.renderer.render(R.monde, R.camera) },
  brume: (a: number, b: number) => { const f = R.monde.fog as Fog; f.near = a; f.far = b },
  /** Où tombe à l'écran un point de l'île [x, z] (m), à `dy` mètres du sol. */
  ecran: (x: number, z: number, dy = 0) => { const p = new Vector3(x, Math.max(0, hauteur(x, z)) + dy, z).multiplyScalar(ECHELLE).project(R.camera); return [((p.x + 1) / 2) * innerWidth, ((1 - p.y) / 2) * innerHeight] },
  infos: () => R.renderer.info.render,
}
