// Les semis des pages (l'herbe, les fleurs, les bosquets plantés avec un InstancedMesh) ne dessinent que ce qui est dans l'image
// (24/12, « l'aventure plus fluide »).
//
// three.js envoie un semis en entier dès qu'un seul de ses plants est visible : au pont, 508 000 triangles d'arbres et d'herbe
// par image, dont 163 000 dans la vue. Ici, chaque semis immobile est dessiné par un double qui ne garde que les plants de la vue,
// dans le même ordre et avec la même matière : l'image est la même. Le vrai semis reste dans la scène, porte son ombre
// et se touche comme avant. La liste se refait quand la caméra a tourné ou avancé assez pour la marge prise. Un semis qui bouge
// (des confettis, des feuilles) est laissé tel quel. Branché par src/regrouper.ts, sur toutes les pages.
import { Frustum, type Group, InstancedBufferAttribute, InstancedMesh, type Layers, Matrix4, Quaternion, Sphere, Vector3, type Camera, type Object3D, type Scene } from 'three'
import { versionMonde } from './matrices'

/** Un semis plus petit (en triangles) vaut bien d'être dessiné en entier. */
const TRIANGLES = 1500
/** La marge autour de l'image : en mètres, et en part de la distance (un dixième : près de 6 degrés). */
const MARGE = 1, LARGEUR = 0.1
/** Changé plus de fois que cela, un semis bouge : il est laissé. */
const CHANGEMENTS = 3

interface Semis { o: InstancedMesh; double: InstancedMesh; spheres: Sphere[]; etat: number[]; change: boolean; fois: number }

const propre = (o: object, k: string): boolean => Object.prototype.hasOwnProperty.call(o, k)
const triangles = (o: InstancedMesh): number => (o.geometry.index?.count ?? o.geometry.attributes.position?.count ?? 0) / 3 * o.count

function peutEtrePris(o: InstancedMesh): boolean {
  const m = o.material, g = o.geometry
  if (Array.isArray(m) || m.transparent || !m.visible || o.morphTexture || Object.keys(g.morphAttributes).length || o.layers.mask !== 1 || propre(o.layers, 'test')) return false
  if (propre(o, 'onAfterRender') || (propre(o, 'onBeforeRender') && !o.userData.arbre)) return false
  if (Object.values(g.attributes).some((a) => (a as InstancedBufferAttribute).isInstancedBufferAttribute)) return false
  return o.count > 7 && triangles(o) >= TRIANGLES
}
const etatDe = (o: InstancedMesh): number[] => [o.count, o.instanceMatrix.version, o.instanceColor?.version ?? -1, versionMonde(o), o.geometry.id, (o.material as unknown as { id: number }).id]

/** `dessin` : ces couches-là sont celles de la vue en train d'être dessinée (pas une ombre, pas un toucher). */
export function semisDansLaVue(monde: Scene, groupe: Group, dessin: (l: Layers) => boolean): { choisir(camera: Camera, n: number): boolean } {
  const pris = new Map<InstancedMesh, Semis>(), laisses = new WeakSet<InstancedMesh>()
  const cone = new Frustum(), P = new Matrix4(), M = new Matrix4(), s = new Sphere()
  // La caméra pour laquelle les listes ont été faites.
  const ou = new Vector3(NaN), tour = new Quaternion(), projection = new Matrix4(), ici = new Vector3(), q = new Quaternion(), e = new Vector3()

  function laisser(x: Semis): void {
    delete (x.o.layers as { test?: unknown }).test
    groupe.remove(x.double)
    x.double.dispose()
    pris.delete(x.o)
  }
  function prendre(o: InstancedMesh): void {
    const double = new InstancedMesh(o.geometry, o.material, o.count)
    if (o.instanceColor) double.instanceColor = new InstancedBufferAttribute(new Float32Array(o.count * o.instanceColor.itemSize), o.instanceColor.itemSize)
    double.frustumCulled = false
    double.matrixAutoUpdate = double.matrixWorldAutoUpdate = false
    if (propre(o, 'onBeforeRender')) double.onBeforeRender = o.onBeforeRender
    ;(o.layers as { test: unknown }).test = function (this: Layers, l: Layers): boolean { return dessin(l) ? false : (this.mask & l.mask) !== 0 }
    const x: Semis = { o, double, spheres: [], etat: etatDe(o), change: true, fois: 0 }
    placer(x)
    pris.set(o, x)
    groupe.add(double)
  }
  /** Où est chaque plant dans le monde. */
  function placer(x: Semis): void {
    const { o } = x, g = o.geometry
    if (!g.boundingSphere) g.computeBoundingSphere()
    x.spheres = Array.from({ length: o.count }, (_, i) => { o.getMatrixAt(i, M); return g.boundingSphere!.clone().applyMatrix4(M.premultiply(o.matrixWorld)) })
  }
  function chercher(): void {
    monde.traverseVisible((x) => { const o = x as InstancedMesh; if (o.isInstancedMesh && !pris.has(o) && !laisses.has(o) && x.parent !== groupe && peutEtrePris(o)) prendre(o) })
  }
  const montre = (o: Object3D | null): boolean => { for (; o; o = o.parent) { if (!o.visible) return false; if (o === monde) return true } return false }

  return {
    choisir(camera, n) {
      if (n === 4 || n % 90 === 0) chercher()
      if (!pris.size) return false
      camera.matrixWorld.decompose(ici, q, e)
      const garde = projection.equals(camera.projectionMatrix) && ici.distanceTo(ou) < 0.8 * MARGE && q.angleTo(tour) < 0.8 * LARGEUR
      if (!garde) {
        ou.copy(ici); tour.copy(q); projection.copy(camera.projectionMatrix)
        cone.setFromProjectionMatrix(P.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse))
      }
      for (const x of pris.values()) {
        const { o, double } = x
        double.visible = montre(o)
        if (!double.visible) { x.change ||= !garde; if (!o.parent) laisser(x); continue }
        const neuf = etatDe(o)
        if (neuf.some((v, i) => v !== x.etat[i])) {
          if (++x.fois > CHANGEMENTS || neuf[0] > double.instanceMatrix.count || neuf[4] !== x.etat[4] || neuf[5] !== x.etat[5] || !!o.instanceColor !== !!double.instanceColor) { laisses.add(o); laisser(x); continue }
          x.etat = neuf
          placer(x)
          x.change = true
        }
        double.matrixWorld.copy(o.matrixWorld)
        double.receiveShadow = o.receiveShadow
        double.renderOrder = o.renderOrder
        if (garde && !x.change) { double.visible = double.count > 0; continue }
        x.change = false
        let k = 0
        const de = o.instanceMatrix.array, vers = double.instanceMatrix.array, c0 = o.instanceColor?.array, c1 = double.instanceColor?.array, t = o.instanceColor?.itemSize ?? 0
        for (let i = 0; i < x.spheres.length; i++) {
          s.copy(x.spheres[i])
          s.radius += MARGE + LARGEUR * s.center.distanceTo(ou)
          if (!cone.intersectsSphere(s)) continue
          for (let j = 0; j < 16; j++) vers[16 * k + j] = de[16 * i + j]
          for (let j = 0; j < t; j++) c1![t * k + j] = c0![t * i + j]
          k++
        }
        double.count = k
        double.visible = k > 0
        double.instanceMatrix.needsUpdate = true
        if (double.instanceColor) double.instanceColor.needsUpdate = true
      }
      return pris.size > 0
    },
  }
}
