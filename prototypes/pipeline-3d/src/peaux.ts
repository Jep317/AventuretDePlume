// Un personnage hors de l'image n'est pas dessiné (24/12, « l'aventure plus fluide »).
//
// three.js juge un objet sur sa forme au repos : un corps qui se penche ou lève le bras en sort, et disparaissait au bord de
// l'image. Toutes les peaux étaient donc dessinées à chaque image, même celles que la caméra ne voit pas (à la fête, 31
// corps et 300 000 triangles derrière un gros plan). Ici, on juge sur la pose du moment : chaque point de la peau est une
// moyenne de places portées par ses os, donc il tient dans l'enveloppe de boules posées sur eux (jusqu'où chacun porte sa
// peau, plus ce que le visage déforme). Toutes ces boules du même côté d'un bord de l'image : rien n'en serait visible.
// Son ombre, elle, reste dessinée. Branché par src/regrouper.ts, sur toutes les pages.
//
// Et un personnage n'est pas dessiné plus fin que l'écran. Au pont, onze corps de 30 000 triangles tenaient chacun dans cent
// points de haut : la carte graphique d'un petit téléphone y passait 25 ms sur 66. Chaque modèle porte donc des listes de
// triangles plus courtes sur les mêmes points (outils/alleger.ts, `ajouterNiveaux`), chacune avec son écart au modèle entier ; on
// prend la plus courte dont l'écart, là où est le personnage, reste sous ECART point de l'écran. De près ou sur un grand
// écran, c'est le modèle entier. `#niveaux=non` dans l'adresse l'éteint (pour comparer).
import { Box3, Frustum, Matrix4, Vector3, type BufferAttribute, type BufferGeometry, type Camera, type Layers, type Object3D, type Mesh, type Plane, type Scene, type SkinnedMesh, type WebGLRenderer } from 'three'
import type { GLTF } from 'three/addons/loaders/GLTFLoader.js'

/** Le plus grand écart permis avec le modèle entier, en points de l'image dessinée. */
const ECART = 0.4

/** `erreur` : en part de la plus grande dimension de la forme. */
interface Niveau { index: BufferAttribute; erreur: number }

/** Range les niveaux d'un modèle allégé avec la forme dont ils partagent les points. */
export async function lireNiveaux(gltf: GLTF): Promise<void> {
  type Prim = { attributes: { POSITION: number }; indices: number; extras?: { erreur: number } }
  const { parser } = gltf, meshes = ((parser.json as { meshes?: { name?: string; primitives: Prim[] }[] }).meshes ?? [])
  const de = new Map<number, Prim[]>()
  for (const m of meshes) if (m.name === 'niveaux' && m.primitives.length) de.set(m.primitives[0].attributes.POSITION, m.primitives)
  if (!de.size) return
  const attente: Promise<void>[] = []
  gltf.scene.traverse((x) => {
    const o = x as Mesh, a = o.isMesh ? parser.associations.get(o) as { meshes?: number; primitives?: number } | undefined : undefined
    const l = a?.meshes === undefined ? undefined : de.get(meshes[a.meshes].primitives[a.primitives ?? 0].attributes.POSITION)
    if (l) attente.push(Promise.all(l.map(async (p): Promise<Niveau> => ({ index: await parser.getDependency('accessor', p.indices) as BufferAttribute, erreur: p.extras!.erreur }))).then((n) => { o.geometry.userData.niveaux = n }))
  })
  await Promise.all(attente)
}

/** `r` : le rayon porté par chaque os (0 : aucun point) ; `formes` : de combien chaque déformation déplace un point, au plus ;
 *  `etendue` : la plus grande dimension de la forme. Tout est à l'échelle des os. */
interface Portee { r: Float64Array; formes: number[]; etendue: number }
interface Peau { o: SkinnedMesh; portee: Portee | null; hors: boolean }

/** null : on ne sait pas la borner (elle est alors toujours dessinée). */
export function porteeDe(o: SkinnedMesh): Portee | null {
  const { position, skinIndex, skinWeight } = o.geometry.attributes, os = o.skeleton.boneInverses
  if (o.bindMode !== 'attached' || !o.geometry.morphTargetsRelative && Object.keys(o.geometry.morphAttributes).length) return null
  const M = os.map((m) => new Matrix4().multiplyMatrices(m, o.bindMatrix)), r = new Float64Array(os.length).fill(-1), v = new Vector3(), w = new Vector3()
  const boite = new Box3()
  for (let i = 0; i < position.count; i++) {
    v.fromBufferAttribute(position, i)
    boite.expandByPoint(v)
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
  boite.getSize(v)
  return { r, formes, etendue: Math.max(v.x, v.y, v.z) * taille }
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

/** Combien de points de l'image fait, au plus, un écart de 1 dans la peau (là où elle est le plus près). */
export function pointsParUnite(o: SkinnedMesh, p: Portee, camera: Camera, hauteur: number): number {
  const v = camera.matrixWorldInverse.elements, q = camera.projectionMatrix.elements, os = o.skeleton.bones
  const parMetre = q[5] * hauteur / 2          // les points sont carrés : autant en largeur
  let max = 0
  for (let k = 0; k < os.length; k++) {
    if (p.r[k] < 0) continue
    const e = os[k].matrixWorld.elements, s = os[k].matrixWorld.getMaxScaleOnAxis()
    if (q[15] === 1) { max = Math.max(max, s * parMetre); continue }          // une vue sans perspective
    const loin = -(v[2] * e[12] + v[6] * e[13] + v[10] * e[14] + v[14]) - p.r[k] * s
    if (loin <= 0.05) return Infinity
    max = Math.max(max, s * parMetre / loin)
  }
  return max
}

/** `dessin` : ces couches-là sont celles de la vue en train d'être dessinée (pas une ombre, pas un toucher). */
export function peauxHorsVue(monde: Scene, dessin: (l: Layers) => boolean): { choisir(camera: Camera, n: number, renderer: WebGLRenderer): void; rendre(): void } {
  const peaux = new Map<SkinnedMesh, Peau>(), cone = new Frustum(), P = new Matrix4(), aMesurer: Peau[] = [], choisis = new Map<BufferGeometry, { k: number; entier: BufferAttribute }>()
  const entiers = new URLSearchParams(location.hash.slice(1)).get('niveaux') === 'non'
  const visible = (o: Object3D | null): boolean => { for (; o; o = o.parent) { if (!o.visible) return false; if (o === monde) return true } return false }
  return {
    choisir(camera, n, renderer) {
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
      const cible = renderer.getRenderTarget(), hauteur = cible ? cible.height : renderer.domElement.height
      for (const p of peaux.values()) {
        p.hors = false
        if (!p.portee || !visible(p.o)) continue
        p.hors = horsDeVue(p.o, p.portee, cone.planes)
        const g = p.o.geometry, niveaux = g.userData.niveaux as Niveau[] | undefined
        if (!niveaux || entiers) continue
        const points = pointsParUnite(p.o, p.portee, camera, hauteur) * p.portee.etendue
        let k = niveaux.length - 1
        while (k >= 0 && niveaux[k].erreur * points > ECART) k--
        // Une forme montrée deux fois (un reflet, une copie) prend le plus fin des deux.
        const deja = choisis.get(g)
        if (deja && deja.k <= k) continue
        choisis.set(g, { k, entier: deja?.entier ?? g.index! })
        g.index = k < 0 ? choisis.get(g)!.entier : niveaux[k].index
      }
    },
    // Le dessin fini, la forme reprend ses triangles : la page (un toucher, la sonde) lit toujours le modèle entier.
    rendre() { for (const [g, { entier }] of choisis) g.index = entier; choisis.clear() },
  }
}
