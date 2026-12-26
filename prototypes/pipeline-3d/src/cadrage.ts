// Le contrôle des cadrages (21/12, Jérémie : « tu as revu toutes les caméras et les effaçages de décor entre Plume et
// la caméra ? ») : à la demande d'un robot (outils/espion-cadrages.cjs), on regarde si Plume se voit depuis la
// caméra. Neuf points sur Plume (trois hauteurs, trois largeurs) ; pour chacun, la ligne de la caméra au point : ce
// qui la coupe avant Plume (un objet du décor visible, opaque) la bouche. On rend aussi le nom de ce qui bouche (l'id
// du meuble, « perso:… » pour un personnage) et si Plume sort du cadre. Rien ne change dans la page.
// Et au REPOS (quand l'enfant peut toucher), à la taille d'un téléphone couché (22/12, critique CR5) : la hauteur de
// Plume à l'écran et la taille de chaque chose qui se touche (`mesurerRepos` ; seuils PLUME_MIN et CIBLE_MIN).
import { Box3, Raycaster, Vector3, type Camera, type Mesh, type Object3D, type Scene } from 'three'
import { Navigation } from './navigation'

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

/** Au repos, sur un téléphone couché (915 × 412) : Plume fait au moins un sixième de la hauteur de l'image… */
export const PLUME_MIN = 1 / 6
/** … et ce qui se touche au moins 48 points dans sa plus grande dimension (le doigt a en plus sa marge : navigation.ts). */
export const CIBLE_MIN = 48

export interface Repos { plume: number; dedans: boolean; cibles: { vers: string; large: number; haut: number; dedans: boolean; cadre?: number[] }[] }

/** Le cadre (pixels) d'une boîte vue de la caméra ; null si elle passe derrière l'œil. */
function cadreDe(b: Box3, m: Object3D | null, camera: Camera, w: number, h: number) {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity
  const p = new Vector3()
  for (let k = 0; k < 8; k++) {
    p.set(k & 1 ? b.max.x : b.min.x, k & 2 ? b.max.y : b.min.y, k & 4 ? b.max.z : b.min.z)
    if (m) p.applyMatrix4(m.matrixWorld)
    p.project(camera)
    if (p.z > 1) return null
    const x = ((p.x + 1) / 2) * w, y = ((1 - p.y) / 2) * h
    x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y)
  }
  return { x0, y0, x1, y1 }
}

/** Ce que l'enfant a devant lui quand il peut toucher : null si rien n'est ouvert dans l'image (une parole, un trajet). */
export function mesurerRepos(monde: Scene, camera: Camera, w = innerWidth, h = innerHeight, qui = 'plume'): Repos | null {
  const zones = Navigation.montrees()
  if (!zones.length) return null
  camera.updateMatrixWorld()
  const plume = monde.getObjectByName('perso:' + qui)
  // Sa hauteur se lit au milieu d'elle (des pieds à la tête) : le coin le plus proche de sa boîte la grandirait d'un tiers.
  const b = plume && visible(plume) ? new Box3().setFromObject(plume) : null
  const m = b?.getCenter(new Vector3())
  const c = b && m ? cadreDe(new Box3(m.clone().setY(b.min.y), m.clone().setY(b.max.y)), null, camera, w, h) : null
  const dans = (r: { x0: number; y0: number; x1: number; y1: number }) => { const x = (r.x0 + r.x1) / 2, y = (r.y0 + r.y1) / 2; return x > 0 && x < w && y > 0 && y < h }
  return {
    plume: c ? (c.y1 - c.y0) / h : 0,
    dedans: !!c && dans(c),
    cibles: zones.map(({ vers, zone }) => {
      zone.updateWorldMatrix(true, false)
      zone.geometry.computeBoundingBox()
      const r = cadreDe(zone.geometry.boundingBox!, zone, camera, w, h)
      return r ? { vers, large: Math.round(r.x1 - r.x0), haut: Math.round(r.y1 - r.y0), dedans: dans(r), cadre: [r.x0, r.y0, r.x1, r.y1].map(Math.round) } : { vers, large: 0, haut: 0, dedans: false }
    }),
  }
}
