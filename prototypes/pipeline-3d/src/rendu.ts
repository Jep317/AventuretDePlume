// Ce que toutes les pages d'un tableau partagent : le rendu, la lumière d'intérieur, le sol, la caméra
// qu'on tourne au doigt, et la façon de poser les images peintes par l'atelier sur les peaux.
// Né au deuxième tableau (le tri au casier) : la poste et le tri l'avaient chacun en double.
// La lumière et la caméra restent au jeu ; tout ce qui a une forme vient de l'atelier.
import {
  AmbientLight, CircleGeometry, Color, DirectionalLight, HemisphereLight, Mesh, MeshStandardMaterial,
  PCFSoftShadowMap, PerspectiveCamera, Scene, SRGBColorSpace, Texture, WebGLRenderer,
} from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import type { Tableau } from './tableau'

/** Les fichiers rangés dans la page (import.meta.glob ?inline) : un .glb ou un .png en data URL. */
export const octets = (url: string): ArrayBuffer => {
  const b = atob(url.slice(url.indexOf(',') + 1))
  const out = new Uint8Array(b.length)
  for (let i = 0; i < b.length; i++) out[i] = b.charCodeAt(i)
  return out.buffer
}

export interface Rendu {
  renderer: WebGLRenderer
  monde: Scene
  camera: PerspectiveCamera
  orbit: OrbitControls
  /** Une image de l'atelier (data URL) prête à poser sur une peau. */
  image(url: string): Promise<Texture>
  /** Pose les images sur les personnages et les objets du tableau, et les met dans la scène. */
  habiller(T: Tableau, png: (chemin: string) => string): Promise<void>
  /** Cadre la caméra : position puis point visé. */
  cadrer(v: number[]): void
}

/** Une pièce de la poste : lumière de la fenêtre à gauche, sol de bois (`sansSol` : le décor apporte le sien). */
export function rendu(canvas: HTMLCanvasElement, sansSol = false): Rendu {
  const renderer = new WebGLRenderer({ canvas, antialias: true })
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = PCFSoftShadowMap
  const monde = new Scene()
  monde.background = new Color('#E9D9BE')
  const camera = new PerspectiveCamera(32, 2, 0.1, 40)
  const orbit = new OrbitControls(camera, canvas)
  orbit.enablePan = false
  orbit.maxPolarAngle = 1.5
  orbit.minDistance = 0.4
  orbit.maxDistance = 7
  monde.add(new HemisphereLight('#FFF6E5', '#B89F7E', 1.0), new AmbientLight('#FFFFFF', 0.22))
  const soleil = new DirectionalLight('#FFEBD0', 2.0)          // la lumière de la fenêtre, à gauche
  soleil.position.set(-2.6, 3.2, 1.8)
  soleil.castShadow = true
  soleil.shadow.mapSize.set(2048, 2048)
  Object.assign(soleil.shadow.camera, { left: -2.2, right: 2.2, top: 2.2, bottom: -1.2, near: 0.5, far: 10 })
  soleil.shadow.bias = -0.0006
  soleil.shadow.normalBias = 0.02
  monde.add(soleil)
  const lampe = new DirectionalLight('#FFF7EA', 0.55)
  lampe.position.set(2, 2.5, 3)
  monde.add(lampe)
  const sol = new Mesh(new CircleGeometry(4, 48), new MeshStandardMaterial({ color: '#C9A274', roughness: 0.95 }))
  sol.rotation.x = -Math.PI / 2
  sol.position.y = -0.001
  sol.receiveShadow = true
  if (!sansSol) monde.add(sol)          // un décor qui a son propre sol (le quai) s'en passe

  async function image(url: string): Promise<Texture> {
    const img = new Image()
    img.src = url
    await img.decode()
    const t = new Texture(img)
    t.colorSpace = SRGBColorSpace
    t.flipY = false
    t.anisotropy = renderer.capabilities.getMaxAnisotropy()
    t.needsUpdate = true
    return t
  }

  async function habiller(T: Tableau, png: (chemin: string) => string): Promise<void> {
    for (const [id, p] of T.persos) {
      p.peau.material = new MeshStandardMaterial({ map: await image(png(`${id}/${p.fiche.images['']}`)), roughness: 0.82 })
      p.peau.castShadow = p.peau.receiveShadow = true
      monde.add(p.racine)
    }
    for (const o of T.peaux) {
      o.mesh.material = new MeshStandardMaterial({ map: await image(png(`objets/${o.fiche.images['']}`)), roughness: 0.78 })
      o.mesh.castShadow = !o.fiche.decor
      o.mesh.receiveShadow = true
    }
    for (const o of [...T.meubles.values(), ...T.objets.values()]) monde.add(o.racine)
  }

  function cadrer(v: number[]): void {
    camera.position.set(v[0], v[1], v[2])
    orbit.target.set(v[3], v[4], v[5])
    orbit.update()
  }

  function taille(): void {
    const w = innerWidth, h = innerHeight
    renderer.setSize(w, h, false)
    camera.aspect = w / h
    camera.updateProjectionMatrix()
  }
  addEventListener('resize', taille)
  taille()
  return { renderer, monde, camera, orbit, image, habiller, cadrer }
}
