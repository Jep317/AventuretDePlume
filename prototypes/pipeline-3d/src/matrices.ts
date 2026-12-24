// Les places des objets (leurs matrices) ne sont recalculées que si quelque chose a bougé (24/12, « l'aventure plus fluide »).
//
// three.js refait, à chaque image, la matrice de CHAQUE objet de la scène, même d'un rocher ; et chaque question posée à un
// personnage (« où est ta main ? ») refait toute la chaîne de ses os jusqu'à la racine, plusieurs dizaines de fois par
// image. Sur le téléphone de référence, c'était plus du tiers du calcul d'une image.
// Ici, chaque objet retient la position, le tour et la taille dont sa matrice est sortie, et la version de son parent
// qui a servi : si rien n'a changé, il n'y a rien à refaire. Le résultat est exactement le même, au bit près
// (contrôle : outils/fluidite-exacte.cjs). Rien à appeler : src/rendu.ts installe ce module pour toutes les pages.
//
// À savoir : une matrice écrite à la main (`o.matrix.copy(…)`) demande `matrixAutoUpdate = false`, comme le veut three.js ;
// ces objets-là gardent le calcul d'origine. Ne jamais écrire dans `matrixWorld`.
import { Object3D, type Quaternion } from 'three'

/** Ce dont la matrice d'un objet est sortie, et les versions (uniques) de sa place dans le monde et de celle de son parent. */
class Memoire {
  px = NaN; py = NaN; pz = NaN
  qx = NaN; qy = NaN; qz = NaN; qw = NaN
  sx = NaN; sy = NaN; sz = NaN
  /** La matrice locale a changé depuis le dernier calcul dans le monde. */
  neuve = true
  /** Combien de fois elle a changé. */
  locale = 0
  monde = 0
  parent = -2
}
type Suivi = Object3D & { _place?: Memoire }
type Q = Quaternion & { _x: number; _y: number; _z: number; _w: number }

let versions = 0
let installe = false

/** La matrice locale, si la position, le tour ou la taille ont changé. */
function locale(o: Suivi): Memoire {
  const m = (o._place ??= new Memoire())
  const p = o.position, q = o.quaternion as Q, s = o.scale
  if (p.x !== m.px || p.y !== m.py || p.z !== m.pz || q._x !== m.qx || q._y !== m.qy || q._z !== m.qz || q._w !== m.qw || s.x !== m.sx || s.y !== m.sy || s.z !== m.sz) {
    m.px = p.x; m.py = p.y; m.pz = p.z
    m.qx = q._x; m.qy = q._y; m.qz = q._z; m.qw = q._w
    m.sx = s.x; m.sy = s.y; m.sz = s.z
    o.matrix.compose(p, q, s)
    m.neuve = true
    m.locale++
  }
  return m
}

/** La matrice dans le monde, si la locale ou celle du parent ont changé. */
function monde(o: Suivi): void {
  let m: Memoire
  if (o.matrixAutoUpdate) m = locale(o)
  else { m = (o._place ??= new Memoire()); m.neuve = true; m.locale++ }          // écrite à la main : toujours refaite
  if (!o.matrixWorldAutoUpdate) { m.monde = ++versions; return }     // sa place dans le monde aussi : ses enfants la relisent
  const parent = o.parent as Suivi | null
  const vp = parent === null ? -1 : (parent._place?.monde ?? 0)
  if (!m.neuve && vp === m.parent) return
  if (parent === null) o.matrixWorld.copy(o.matrix)
  else o.matrixWorld.multiplyMatrices(parent.matrixWorld, o.matrix)
  m.neuve = false
  m.parent = vp
  m.monde = ++versions
  o.matrixWorldNeedsUpdate = false
}

export function installerMatrices(): void {
  if (installe) return
  installe = true
  const P = Object3D.prototype
  P.updateMatrix = function (this: Object3D) { locale(this) }
  P.updateMatrixWorld = function (this: Object3D, force?: boolean) {
    monde(this)
    const e = this.children
    for (let i = 0, n = e.length; i < n; i++) e[i].updateMatrixWorld(force)
  }
  P.updateWorldMatrix = function (this: Object3D, parents: boolean, enfants: boolean) {
    if (parents && this.parent !== null) this.parent.updateWorldMatrix(true, false)
    monde(this)
    if (enfants) for (const e of this.children) e.updateWorldMatrix(false, true)
  }
}

/** Relit d'un coup la place de plusieurs objets dans le monde, comme `updateWorldMatrix(true, false)` sur chacun : un parent
 *  commun n'est regardé qu'une fois. */
export function relireEnsemble(l: Object3D[]): () => void {
  const ordre: Suivi[] = [], parents: (Object3D | null)[] = []
  const ranger = (): void => {
    const vus = new Set<Object3D>()
    ordre.length = parents.length = 0
    const monter = (o: Object3D): void => { if (vus.has(o)) return; if (o.parent) monter(o.parent); vus.add(o); ordre.push(o); parents.push(o.parent) }
    l.forEach(monter)
  }
  ranger()
  return () => {
    for (let i = 0; i < ordre.length; i++) if (ordre[i].parent !== parents[i]) { ranger(); break }
    for (let i = 0; i < ordre.length; i++) monde(ordre[i])
  }
}

/** Un nombre qui change chaque fois que l'objet change de place dans le monde (après relecture). */
export const versionMonde = (o: Object3D): number => (o as Suivi)._place?.monde ?? 0

/** Combien de fois un objet a changé de place dans son parent : le même nombre, il n'y a pas bougé. */
export const versionLocale = (o: Object3D): number => (o as Suivi)._place?.locale ?? 0
