// Un personnage hors de l'image n'est pas dessiné (24/12, « l'aventure plus fluide »).
//
// three.js juge un objet sur sa forme au repos : un corps qui se penche ou lève le bras en sort, et disparaissait au bord de
// l'image. Toutes les peaux étaient donc dessinées à chaque image, même celles que la caméra ne voit pas (à la fête, 31
// corps et 300 000 triangles derrière un gros plan). Ici, on juge sur la pose du moment : chaque point de la peau est une
// moyenne de places portées par ses os, donc il tient dans l'enveloppe de boules posées sur eux (jusqu'où chacun porte sa
// peau, plus ce que le visage déforme). Toutes ces boules du même côté d'un bord de l'image : rien n'en serait visible.
// Son ombre, elle, reste dessinée. Branché par src/regrouper.ts, sur toutes les pages.
import { Frustum, Matrix4, Vector3, type BufferAttribute, type Camera, type Layers, type Object3D, type Plane, type Scene, type SkinnedMesh } from 'three'

/** `r` : le rayon porté par chaque os (0 : aucun point) ; `formes` : de combien chaque déformation déplace un point, au plus. */
interface Portee { r: Float64Array; formes: number[] }
interface Peau { o: SkinnedMesh; portee: Portee | null; hors: boolean }

/** null : on ne sait pas la borner (elle est alors toujours dessinée). */
export function porteeDe(o: SkinnedMesh): Portee | null {
  const { position, skinIndex, skinWeight } = o.geometry.attributes, os = o.skeleton.boneInverses
  if (o.bindMode !== 'attached' || !o.geometry.morphTargetsRelative && Object.keys(o.geometry.morphAttributes).length) return null
  const M = os.map((m) => new Matrix4().multiplyMatrices(m, o.bindMatrix)), r = new Float64Array(os.length).fill(-1), v = new Vector3(), w = new Vector3()
  for (let i = 0; i < position.count; i++) {
    v.fromBufferAttribute(position, i)
    let somme = 0
    for (let j = 0; j < 4; j++) {
      const p = skinWeight.getComponent(i, j)
      if (p <= 0) continue
      const k = skinIndex.getComponent(i, j)
      if (!M[k]) return null
      somme += p
      r[k] = Math.max(r[k], w.copy(v).applyMatrix4(M[k]).lengthSq())
    }
    if (Math.abs(somme - 1) > 0.02) return null
  }
  const taille = Math.max(...M.map((m) => m.getMaxScaleOnAxis()))
  // Deux centièmes de plus : les poids arrondis, et un cheveu de marge.
  for (let k = 0; k < r.length; k++) r[k] = r[k] < 0 ? -1 : Math.sqrt(r[k]) * 1.02 + 0.02 * taille
  const formes = (o.geometry.morphAttributes.position ?? []).map((a) => {
    let d = 0
    for (let i = 0; i < a.count; i++) d = Math.max(d, v.fromBufferAttribute(a as BufferAttribute, i).lengthSq())
    return Math.sqrt(d) * taille
  })
  return { r, formes }
}

/** Toutes les boules du même côté d'un bord de l'image. */
export function horsDeVue(o: SkinnedMesh, p: Portee, plans: Plane[]): boolean {
  let plus = 0
  p.formes.forEach((d, i) => { plus += d * Math.abs(o.morphTargetInfluences?.[i] ?? 0) })
  const os = o.skeleton.bones
  bords: for (const { normal: n, constant } of plans) {
    for (let k = 0; k < os.length; k++) {
      if (p.r[k] < 0) continue
      const e = os[k].matrixWorld.elements
      if (n.x * e[12] + n.y * e[13] + n.z * e[14] + constant > -(p.r[k] + plus) * os[k].matrixWorld.getMaxScaleOnAxis()) continue bords
    }
    return true
  }
  return false
}

/** `dessin` : ces couches-là sont celles de la vue en train d'être dessinée (pas une ombre, pas un toucher). */
export function peauxHorsVue(monde: Scene, dessin: (l: Layers) => boolean): { choisir(camera: Camera, n: number): void } {
  const peaux = new Map<SkinnedMesh, Peau>(), cone = new Frustum(), P = new Matrix4(), aMesurer: Peau[] = []
  const visible = (o: Object3D | null): boolean => { for (; o; o = o.parent) { if (!o.visible) return false; if (o === monde) return true } return false }
  return {
    choisir(camera, n) {
      if (n % 30 === 2) {
        const vues = new Set<SkinnedMesh>()
        monde.traverse((x) => { const o = x as SkinnedMesh; if (o.isSkinnedMesh) vues.add(o) })
        for (const o of peaux.keys()) if (!vues.has(o)) { delete (o.layers as { test?: unknown }).test; peaux.delete(o) }
        for (const o of vues) if (!peaux.has(o) && !Object.prototype.hasOwnProperty.call(o.layers, 'test')) {
          const p: Peau = { o, portee: null, hors: false }
          peaux.set(o, p)
          aMesurer.push(p)
          ;(o.layers as { test: unknown }).test = function (this: Layers, l: Layers): boolean { return p.hors && dessin(l) ? false : (this.mask & l.mask) !== 0 }
        }
      }
      // Une seule à la fois : lire tous les points d'une peau prend quelques millisecondes au téléphone.
      const m = aMesurer.shift()
      if (m) m.portee = porteeDe(m.o)
      P.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
      cone.setFromProjectionMatrix(P)
      for (const p of peaux.values()) p.hors = !!p.portee && visible(p.o) && horsDeVue(p.o, p.portee, cone.planes)
    },
  }
}
