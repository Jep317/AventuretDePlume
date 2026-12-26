// Petits outils de calcul partagés par le squelette et la mise en scène.
import { Matrix4, Quaternion, Vector3 } from 'three'

export const V = (x = 0, y = 0, z = 0) => new Vector3(x, y, z)
export const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x))
export const lerp = (a: number, b: number, k: number) => a + (b - a) * k
export const smooth = (x: number) => {
  const k = clamp(x)
  return k * k * (3 - 2 * k)
}
/** Départ et arrivée très doux (pour les gestes lents). */
export const smoother = (x: number) => {
  const k = clamp(x)
  return k * k * k * (k * (k * 6 - 15) + 10)
}
/** 0 avant a, 1 après b, lissé entre les deux. */
export const ramp = (t: number, a: number, b: number, ease = smooth) => (b === a ? (t >= b ? 1 : 0) : ease((t - a) / (b - a)))
/** Monte de a à b, reste, puis redescend de c à d. */
export const pulse = (t: number, a: number, b: number, c: number, d: number) => ramp(t, a, b) * (1 - ramp(t, c, d))
/** Dépasse un peu la cible puis revient : donne du ressort à un geste. */
export const overshoot = (x: number, amount = 1.4) => {
  const k = clamp(x) - 1
  return 1 + k * k * ((amount + 1) * k + amount)
}

export type Key = [number, number]
/** Valeur d'une piste de clés (temps, valeur), lissée entre deux clés. */
export function track(t: number, keys: Key[], ease: (x: number) => number = smooth): number {
  if (t <= keys[0][0]) return keys[0][1]
  for (let i = 1; i < keys.length; i++) {
    const [t1, v1] = keys[i]
    if (t <= t1) {
      const [t0, v0] = keys[i - 1]
      return lerp(v0, v1, ease((t - t0) / (t1 - t0)))
    }
  }
  return keys[keys.length - 1][1]
}

export type VKey = [number, Vector3]
export function trackV(t: number, keys: VKey[], out = new Vector3(), ease: (x: number) => number = smooth): Vector3 {
  if (t <= keys[0][0]) return out.copy(keys[0][1])
  for (let i = 1; i < keys.length; i++) {
    const [t1, v1] = keys[i]
    if (t <= t1) {
      const [t0, v0] = keys[i - 1]
      return out.copy(v0).lerp(v1, ease((t - t0) / (t1 - t0)))
    }
  }
  return out.copy(keys[keys.length - 1][1])
}

/** Hasard stable : la même graine donne toujours le même nombre entre 0 et 1. */
export function hash(n: number): number {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453
  return s - Math.floor(s)
}
/** Bruit doux à une dimension, entre -1 et 1. */
export function noise(x: number, seed = 0): number {
  const i = Math.floor(x)
  const f = x - i
  const a = hash(i + seed * 57.3) * 2 - 1
  const b = hash(i + 1 + seed * 57.3) * 2 - 1
  return lerp(a, b, smooth(f))
}

const _x = new Vector3()
const _y = new Vector3()
const _z = new Vector3()
const _m = new Matrix4()
/** Orientation dont l'axe Y suit `dir` et dont l'axe Z regarde vers `hint`. */
export function aim(dir: Vector3, hint: Vector3, out = new Quaternion()): Quaternion {
  _y.copy(dir).normalize()
  _z.copy(hint).addScaledVector(_y, -hint.dot(_y))
  if (_z.lengthSq() < 1e-8) {
    _z.set(0, 0, 1).addScaledVector(_y, -_y.z)
    if (_z.lengthSq() < 1e-8) _z.set(1, 0, 0)
  }
  _z.normalize()
  _x.crossVectors(_y, _z)
  _m.makeBasis(_x, _y, _z)
  return out.setFromRotationMatrix(_m)
}

/** Angle le plus court de a vers b. */
export function lerpAngle(a: number, b: number, k: number): number {
  let d = (b - a) % (Math.PI * 2)
  if (d > Math.PI) d -= Math.PI * 2
  if (d < -Math.PI) d += Math.PI * 2
  return a + d * k
}

export const DEG = Math.PI / 180
