// Le contrôle des cadrages (21/12, Jérémie : « tu as revu toutes les caméras et les effaçages de décor entre Plume et
// la caméra ? ») : à la demande d'un robot (outils/espion-cadrages.cjs), on regarde si Plume se voit depuis la
// caméra. Neuf points sur Plume (trois hauteurs, trois largeurs) ; pour chacun, la ligne de la caméra au point : ce
// qui la coupe avant Plume (un objet du décor visible, opaque) la bouche. On rend aussi le nom de ce qui bouche (l'id
// du meuble, « perso:… » pour un personnage) et si Plume sort du cadre. Rien ne change dans la page.
import { Box3, Raycaster, Vector3, type Camera, type Mesh, type Object3D, type Scene } from 'three'

export interface VuePlume { vue: number; points: number; hors: number; bouche: Record<string, number>; camera: number[]; plume: number[] }

const visible = (o: Object3D | null): boolean => { for (let p = o; p; p = p.parent) if (!p.visible) return false; return true }
const dans = (o: Object3D | null, r: Object3D): boolean => { for (let p = o; p; p = p.parent) if (p === r) return true; return false }
/** Le nom qui dit ce qu'est l'objet : le premier parent nommé (meuble, personnage), sauf les noms des fichiers glb. */
const nom = (o: Object3D | null): string => { for (let p = o; p; p = p.parent) if (p.name && p.name !== 'Scene' && !/^(Scene|Armature|Mesh|Object)/.test(p.name)) return p.name; return '?' }
const opaque = (m: Mesh): boolean => {
  const mats = Array.isArray(m.material) ? m.material : [m.material]
  return mats.some((x) => x && x.visible !== false && !(x.transparent && x.opacity < 0.6) && x.colorWrite !== false && x.blending !== 2)
}

const ray = new Raycaster()
export function voirPlume(monde: Scene, camera: Camera, qui = 'plume'): VuePlume | null {
  const plume = monde.getObjectByName('perso:' + qui)
  if (!plume || !visible(plume)) return null
  camera.updateMatrixWorld()
  ray.camera = camera
  const b = new Box3().setFromObject(plume)
  if (b.isEmpty()) return null
  const oeil = new Vector3().setFromMatrixPosition(camera.matrixWorld)
  const c = b.getCenter(new Vector3()), s = b.getSize(new Vector3())
  const droite = new Vector3().subVectors(c, oeil).cross(new Vector3(0, 1, 0)).normalize()
  const larg = Math.min(s.x, s.z) * 0.3
  const res: VuePlume = { vue: 0, points: 0, hors: 0, bouche: {}, camera: oeil.toArray().map((v) => +v.toFixed(2)), plume: c.toArray().map((v) => +v.toFixed(2)) }
  for (const h of [0.2, 0.5, 0.85]) for (const l of [-1, 0, 1]) {
    const p = new Vector3(c.x, b.min.y + s.y * h, c.z).addScaledVector(droite, l * larg)
    res.points++
    const ndc = p.clone().project(camera)
    if (Math.abs(ndc.x) > 1 || Math.abs(ndc.y) > 1 || ndc.z > 1) { res.hors++; continue }
    const d = oeil.distanceTo(p)
    ray.set(oeil, p.clone().sub(oeil).normalize())
    ray.far = d - 0.04
    const coupe = ray.intersectObjects(monde.children, true).find((x) => {
      const o = x.object as Mesh
      return o.isMesh && visible(o) && !dans(o, plume) && opaque(o)
    })
    if (coupe) { const n = nom(coupe.object); res.bouche[n] = (res.bouche[n] ?? 0) + 1 } else res.vue++
  }
  return res
}
