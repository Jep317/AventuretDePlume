// Les objets immobiles semblables sont dessinés ensemble (24/12, « l'aventure plus fluide »).
//
// Envoyer un objet à la carte graphique coûte presque autant pour un caillou que pour une montagne ; la forêt des Murmures en
// envoyait 1 700 par image (sapins, fougères, planches, une commande chacun). Ici, ce qui ne bouge pas et se
// ressemble part en une seule commande :
//   - la même forme répétée avec la même matière (sapins, fougères) : un semis (InstancedMesh), où l'on ne garde à chaque
//     image que ceux qui sont dans la vue ;
//   - des formes différentes de même matière (les planches d'une cabane, les pierres d'un muret) : une seule forme fondue.
//     Leur couleur unie peut différer : chaque point porte la sienne.
//     Ce qui bouge d'un bloc (une balançoire, une fougère qui se penche) est fondu aussi, et suit l'objet qui le porte.
// Rien ne change pour les pages : les vrais objets restent à leur place dans la scène, on les touche, on les cache, on les
// déplace comme avant ; seul leur dessin est pris en charge. Dès que l'un d'eux bouge, se cache, change de forme ou de
// couleur, il est rendu à son dessin d'origine, à cette image même (et après deux fois, n'est plus regroupé). Ne sont pas pris : les personnages, ce
// qui est transparent (l'ordre compte), ce qui a une matière ou un dessin à soi (`onBeforeCompile`, `onBeforeRender`), sauf les arbres.
// Rien à appeler : src/rendu.ts le branche sur toutes les pages. `#regrouper=non` dans l'adresse l'éteint (pour comparer).
import {
  BufferAttribute, BufferGeometry, Frustum, Group, InstancedMesh, Material, Matrix4, Mesh, Object3D, Sphere,
  type Camera, type Layers, type MeshStandardMaterial, type Scene,
} from 'three'
import { versionLocale } from './matrices'
import { peauxHorsVue } from './peaux'
import { semisDansLaVue } from './semis'

/** Au moins tant d'objets semblables pour un semis, pour une forme fondue. */
const MIN_SEMIS = 3, MIN_FONDUE = 3
/** Une forme de plus de triangles que cela n'est pas fondue avec d'autres : elle vaut bien sa commande. */
const TRIANGLES_FONDUS = 3000
/** Une forme fondue de plus de triangles est coupée en carrés de terrain (m), pour ne dessiner que ceux de la vue. */
const TRIANGLES_CARRES = 6000, CARRE = 14
/** Quand chercher de quoi regrouper (numéro d'image) : tout de suite, quand la page est installée, puis de loin en loin. */
const CHERCHER = [3, 90, 400], ENSUITE = 1500, NOUVEAUX = 12
/** Et quand relever où est chaque chose, pour savoir alors ce qui a bougé. */
const RELEVER = [1, 60, 340], AVANT = 60
/** Au plus tant de retours au dessin d'origine : ensuite, l'objet reste dessiné seul. */
const RETOURS = 2

interface Membre { o: Mesh; lot: Lot; geo: BufferGeometry; geoV: number; mat: MeshStandardMaterial; ombre: boolean; porte: boolean; de: number; n: number }
/** `ancre` : ce qui porte le lot et bouge avec lui ; null : rien ne bouge. */
interface Lot { mesh: Mesh; ancre: Object3D | null; membres: Membre[]; semis: boolean; spheres: Sphere[]; places: Matrix4[]; vus: Uint8Array; change: boolean }
/** Un membre, ou ce qui le porte. `fixes` : les membres pour qui il ne doit pas bouger (ceux dont l'ancre est au-dessus). */
interface Ancetre { o: Object3D; parent: Object3D | null; place: number; membres: Membre[]; fixes: Membre[] }
interface MatiereVue { m: MeshStandardMaterial; etat: number[]; compile: unknown; membres: Membre[] }

const propre = (o: object, k: string): boolean => Object.prototype.hasOwnProperty.call(o, k)

/** Ce qu'une page peut changer d'une matière sans le dire à three.js. */
function etatDe(m: MeshStandardMaterial, l: number[]): number[] {
  const t = m.map
  l.length = 0
  l.push(m.version, m.visible ? 1 : 0, m.transparent ? 1 : 0, m.opacity, m.side, m.alphaTest, m.depthWrite ? 1 : 0, m.depthTest ? 1 : 0, m.wireframe ? 1 : 0, m.roughness ?? 0, m.metalness ?? 0,
    m.color?.r ?? 0, m.color?.g ?? 0, m.color?.b ?? 0, m.emissive?.r ?? 0, m.emissive?.g ?? 0, m.emissive?.b ?? 0, m.emissiveIntensity ?? 0, m.emissiveMap?.id ?? 0,
    t?.id ?? 0, t?.version ?? 0, t?.offset.x ?? 0, t?.offset.y ?? 0, t?.repeat.x ?? 0, t?.repeat.y ?? 0, m.alphaMap?.id ?? 0, m.normalMap?.id ?? 0, m.roughnessMap?.id ?? 0, m.lightMap?.id ?? 0, m.aoMap?.id ?? 0, m.bumpMap?.id ?? 0, m.envMap?.id ?? 0,
    m.flatShading ? 1 : 0, m.vertexColors ? 1 : 0, m.fog ? 1 : 0, m.toneMapped ? 1 : 0, m.colorWrite ? 1 : 0, m.polygonOffset ? 1 : 0, m.polygonOffsetFactor, m.polygonOffsetUnits, m.depthFunc, m.blending, m.dithering ? 1 : 0)
  return l
}
/** (sauf la version, le premier nombre) */
/** Où est la couleur dans cet état. */
const COULEUR = 11
const semblable = (a: number[], b: number[]): boolean => { for (let i = 1; i < a.length; i++) if (a[i] !== b[i]) return false; return true }

const arbre = (o: Object3D): boolean => !!o.userData.arbre
function peutEtrePris(o: Mesh): boolean {
  if (!o.isMesh || (o as InstancedMesh).isInstancedMesh || (o as { isSkinnedMesh?: boolean }).isSkinnedMesh || (o as { isBatchedMesh?: boolean }).isBatchedMesh) return false
  const m = o.material as MeshStandardMaterial, g = o.geometry
  if (Array.isArray(m) || !m.visible || m.transparent || m.wireframe || !(m.type === 'MeshStandardMaterial' || m.type === 'MeshBasicMaterial' || m.type === 'MeshLambertMaterial')) return false
  if (m.clippingPlanes || m.stencilWrite || m.displacementMap) return false
  if (!o.frustumCulled || o.layers.mask !== 1 || !o.matrixAutoUpdate) return false
  // Un arbre a le dessin de src/arbres.ts, qui sait se répéter ; plié par la tempête (src/meteo.ts), il ne le sait plus.
  if (propre(m, 'onBeforeCompile') && !(arbre(o) && m.userData.vent === m.onBeforeCompile)) return false
  if (propre(o, 'onBeforeRender') && !arbre(o)) return false
  if (propre(o, 'onAfterRender')) return false
  if (Object.keys(g.morphAttributes).length || !g.attributes.position || g.drawRange.start !== 0 || g.drawRange.count !== Infinity || g.attributes.tangent) return false
  return o.matrixWorld.determinant() > 1e-9
}

/** Une matière pour le lot : la copie de celle des membres (une page qui change la sienne ne change pas les autres). */
function copie(m: MeshStandardMaterial, seul: boolean, couleurs = false): MeshStandardMaterial {
  const c = m.clone() as MeshStandardMaterial & { defines?: Record<string, string> }
  if (couleurs) { c.vertexColors = true; c.color.setRGB(1, 1, 1) }          // chaque point porte la couleur de sa pièce
  const d = (m as { defines?: Record<string, string> }).defines
  if (d) c.defines = { ...d }
  if (propre(m, 'onBeforeCompile')) {
    c.onBeforeCompile = m.onBeforeCompile
    c.customProgramCacheKey = () => 'lot|' + m.customProgramCacheKey()
    if (seul) c.defines = { ...c.defines, ARBRE_SEUL: '' }          // le vent des arbres (src/arbres.ts) : comme s'il était dessiné seul
  }
  return c
}

/** Une seule forme : celles des membres, chacune à sa place dans l'ancre (le monde, s'il n'y en a pas). */
function fondre(l: Mesh[], ancre: Object3D | null, couleurs = false): { g: BufferGeometry; de: number[]; n: number[] } {
  const g = new BufferGeometry(), noms = Object.keys(l[0].geometry.attributes)
  const total = l.reduce((n, o) => n + o.geometry.attributes.position.count, 0), indices = l.reduce((n, o) => n + (o.geometry.index?.count ?? o.geometry.attributes.position.count), 0)
  const idx = total > 65535 ? new Uint32Array(indices) : new Uint16Array(indices), de: number[] = [], n: number[] = []
  let v0 = 0, i0 = 0
  const sorties = noms.map((nom) => { const t = l[0].geometry.attributes[nom].itemSize; return { nom, t, a: new Float32Array(total * t) } })
  for (const o of l) {
    const W = o.matrix.clone()
    if (ancre) for (let x = o.parent; x && x !== ancre; x = x.parent) W.premultiply(x.matrix)
    else W.copy(o.matrixWorld)
    const G = o.geometry, e = W.elements, c = G.attributes.position.count
    // Les normales suivent la transposée de l'inverse, sans être ramenées à 1 : la carte graphique le fait, comme avant.
    const N = new Matrix4().copy(W).invert().transpose().elements
    for (const { nom, t, a } of sorties) {
      const s = G.attributes[nom]
      for (let i = 0; i < c; i++) {
        const k = (v0 + i) * t
        if (nom === 'position' || nom === 'normal') {
          const x = s.getX(i), y = s.getY(i), z = s.getZ(i), P = nom === 'position', M = P ? e : N
          a[k] = M[0] * x + M[4] * y + M[8] * z + (P ? e[12] : 0)
          a[k + 1] = M[1] * x + M[5] * y + M[9] * z + (P ? e[13] : 0)
          a[k + 2] = M[2] * x + M[6] * y + M[10] * z + (P ? e[14] : 0)
        } else for (let j = 0; j < t; j++) a[k + j] = s.getComponent(i, j)
      }
    }
    const I = G.index, m = I?.count ?? c
    for (let i = 0; i < m; i++) idx[i0 + i] = v0 + (I ? I.getX(i) : i)
    de.push(i0); n.push(m)
    v0 += c; i0 += m
  }
  for (const { nom, t, a } of sorties) g.setAttribute(nom, new BufferAttribute(a, t))
  if (couleurs) {
    const a = new Float32Array(total * 3)
    let k = 0
    for (const o of l) { const c = (o.material as MeshStandardMaterial).color; for (let i = o.geometry.attributes.position.count; i--; k += 3) { a[k] = c.r; a[k + 1] = c.g; a[k + 2] = c.b } }
    g.setAttribute('color', new BufferAttribute(a, 3))
  }
  g.setIndex(new BufferAttribute(idx, 1))
  g.computeBoundingSphere()
  return { g, de, n }
}

export function regrouper(monde: Scene): { ombre<T>(f: () => T): T } {
  const lots = new Set<Lot>(), membres = new Map<Mesh, Membre>(), retours = new WeakMap<Object3D, number>()
  let ancetres: Ancetre[] = [], matieres: MatiereVue[] = []
  let places = new WeakMap<Object3D, number>()
  const dessin = new Group()
  dessin.name = 'lots'
  let n = 0, vue: Layers | null = null, ombre = false
  /** Dans la vue, un membre ne se dessine pas lui-même ; pour son ombre, pour un toucher, il répond comme avant. */
  const cache = function (this: Layers, l: Layers): boolean { return l === vue && !ombre ? false : (this.mask & l.mask) !== 0 }
  /** Un membre dont le lot porte aussi l'ombre. */
  const cachePartout = function (this: Layers, l: Layers): boolean { return l === vue ? false : (this.mask & l.mask) !== 0 }

  function rendre(m: Membre): void {
    if (membres.get(m.o) !== m) return
    membres.delete(m.o)
    retours.set(m.o, (retours.get(m.o) ?? 0) + 1)
    delete (m.o.layers as { test?: unknown }).test
    const L = m.lot
    if (L.semis) {
      const i = L.membres.indexOf(m)
      L.membres.splice(i, 1); L.spheres.splice(i, 1); L.places.splice(i, 1)
      L.vus = new Uint8Array(L.membres.length)
      L.change = true
    } else {
      // Ses triangles s'effacent de la forme fondue (tous sur le même point).
      const I = L.mesh.geometry.index!
      ;(I.array as Uint16Array).fill(0, m.de, m.de + m.n)
      I.addUpdateRange(m.de, m.n)
      I.needsUpdate = true
      L.membres.splice(L.membres.indexOf(m), 1)
    }
    if (!L.membres.length) { dessin.remove(L.mesh); L.mesh.geometry.dispose(); (L.mesh.material as Material).dispose(); if (L.semis) (L.mesh as InstancedMesh).dispose(); lots.delete(L) }
  }

  /** Ce qui a changé depuis la dernière image reprend son dessin à lui. */
  function surveiller(): void {
    const a: Membre[] = []
    for (const x of ancetres) {
      if (!x.o.visible || x.o.parent !== x.parent) a.push(...x.membres)
      else if (x.fixes.length && versionLocale(x.o) !== x.place) a.push(...x.fixes)
    }
    for (const x of matieres) {
      if (!semblable(etatDe(x.m, _etat), x.etat) || x.m.onBeforeCompile !== x.compile) a.push(...x.membres)
      else if (_etat[0] !== x.etat[0]) {
        // Rien n'a changé, mais son programme est à refaire (src/rendu.ts allège les ombres) : celui du lot aussi.
        x.etat[0] = _etat[0]
        for (const L of new Set(x.membres.map((m) => m.lot))) (L.mesh.material as Material).needsUpdate = true
      }
    }
    for (const m of membres.values()) {
      const o = m.o
      if (o.geometry !== m.geo || (o.material as unknown) !== m.mat || (m.geo.attributes.position as BufferAttribute).version !== m.geoV || o.receiveShadow !== m.ombre || o.castShadow !== m.porte || o.layers.mask !== 1 || o.renderOrder !== m.lot.mesh.renderOrder) a.push(m)
    }
    if (a.length) { for (const m of a) rendre(m); relever() }
  }
  const _etat: number[] = []

  /** Les parents des membres et leurs matières, une fois chacun : ce qu'il faut surveiller. */
  function relever(): void {
    const A = new Map<Object3D, Ancetre>(), M = new Map<Material, MatiereVue>()
    for (const m of membres.values()) {
      let fixe = true
      for (let x = m.o as Object3D | null; x && x !== monde; x = x.parent) {
        let e = A.get(x)
        if (!e) A.set(x, (e = { o: x, parent: x.parent, place: versionLocale(x), membres: [], fixes: [] }))
        e.membres.push(m)
        if (x === m.lot.ancre) fixe = false
        if (fixe) e.fixes.push(m)
      }
      let v = M.get(m.mat)
      if (!v) M.set(m.mat, (v = { m: m.mat, etat: matieres.find((y) => y.m === m.mat)?.etat ?? etatDe(m.mat, []), compile: m.mat.onBeforeCompile, membres: [] }))
      v.membres.push(m)
    }
    ancetres = [...A.values()]
    matieres = [...M.values()]
  }

  function chercher(): void {
    const semis = new Map<string, { ancre: Object3D | null; l: Mesh[] }>()
    let neufs = 0
    const numeros = new Map<string, number>(), cles = new Map<Material, string>()
    // Deux matières égales en tout comptent pour une.
    const sansCouleur = new Map<Material, string>()
    const cleDe = (m: MeshStandardMaterial, couleur = true): string => {
      if (!couleur && !propre(m, 'onBeforeCompile') && !m.vertexColors && m.color) {
        let k = sansCouleur.get(m)
        if (k === undefined) {
          const e = etatDe(m, [])
          e.splice(COULEUR, 3)
          sansCouleur.set(m, (k = `c|${m.type}|${e.slice(1).join()}|${JSON.stringify((m as { defines?: unknown }).defines ?? null)}`))
        }
        return k
      }
      let k = cles.get(m)
      if (k === undefined) {
        const s = propre(m, 'onBeforeCompile') ? m.uuid : `${m.type}|${etatDe(m, []).slice(1).join()}|${JSON.stringify((m as { defines?: unknown }).defines ?? null)}`
        let num = numeros.get(s)
        if (num === undefined) numeros.set(s, (num = numeros.size))
        cles.set(m, (k = String(num)))
      }
      return k
    }
    // `ancre` : le plus proche objet, à partir de celui-ci et vers le haut, qui a bougé depuis le dernier relevé.
    const parcourir = (o: Object3D, ancre: Object3D | null): void => {
      if (!o.visible || o === dessin) return
      const m = o as Mesh, avant = places.get(o)
      if (avant === undefined && o !== monde) return          // arrivé depuis : au prochain tour
      const bouge = avant !== versionLocale(o)
      if (m.isMesh && !bouge && !membres.has(m) && (retours.get(m) ?? 0) < RETOURS && peutEtrePris(m)) {
        const k = `${m.geometry.id}|${cleDe(m.material as MeshStandardMaterial)}|${m.receiveShadow ? 1 : 0}|${m.renderOrder}|${ancre?.id ?? 0}`
        let l = semis.get(k)
        if (!l) semis.set(k, (l = { ancre, l: [] }))
        l.l.push(m)
        neufs++
      }
      if (bouge && o !== monde) ancre = o
      for (const e of o.children) parcourir(e, ancre)
    }
    parcourir(monde, null)
    if (neufs < NOUVEAUX) return
    const fondues = new Map<string, { ancre: Object3D | null; l: Mesh[] }>()
    for (const { ancre, l } of semis.values()) {
      const g = l[0].geometry, tri = (g.index?.count ?? g.attributes.position.count) / 3
      // Une petite forme gagne à être fondue avec ses voisines ; un arbre a son vent, une grosse forme sa mémoire : en semis.
      if (!ancre && l.length >= MIN_SEMIS && (arbre(l[0]) || tri > 60)) { enSemis(l); continue }
      if (arbre(l[0]) || tri > TRIANGLES_FONDUS) continue
      const m = l[0].material as MeshStandardMaterial
      const k = `${ancre?.id ?? 0}|${cleDe(m, !!g.attributes.color)}|${l[0].castShadow ? 1 : 0}|${l[0].receiveShadow ? 1 : 0}|${l[0].renderOrder}|${Object.keys(g.attributes).sort().map((a) => a + g.attributes[a].itemSize).join()}`
      fondues.set(k, { ancre, l: [...(fondues.get(k)?.l ?? []), ...l] })
    }
    for (const { ancre, l } of fondues.values()) {
      if (l.length < MIN_FONDUE) continue
      const tri = l.reduce((s, o) => s + (o.geometry.index?.count ?? o.geometry.attributes.position.count) / 3, 0)
      if (ancre || tri < TRIANGLES_CARRES) { enFondue(l, ancre); continue }
      const carres = new Map<string, Mesh[]>()
      for (const o of l) { const e = o.matrixWorld.elements, k = `${Math.floor(e[12] / CARRE)},${Math.floor(e[14] / CARRE)}`; carres.set(k, [...(carres.get(k) ?? []), o]) }
      for (const c of carres.values()) if (c.length >= MIN_FONDUE) enFondue(c, null)
    }
    relever()
  }

  function prendre(l: Mesh[], mesh: Mesh, ancre: Object3D | null, semisDe: boolean, de: number[] = [], nb: number[] = []): Lot {
    // Ce qui bouge d'un bloc porte aussi son ombre d'un bloc : elle se redessine à chaque image (src/ombres.ts garde les autres).
    const porte = !!ancre && l.every((o) => o.castShadow && !o.customDepthMaterial && !o.customDistanceMaterial)
    const L: Lot = { mesh, ancre, membres: [], semis: semisDe, spheres: [], places: [], vus: new Uint8Array(l.length), change: true }
    l.forEach((o, i) => {
      const m: Membre = { o, lot: L, geo: o.geometry, geoV: (o.geometry.attributes.position as BufferAttribute).version, mat: o.material as MeshStandardMaterial, ombre: o.receiveShadow, porte: o.castShadow, de: de[i] ?? 0, n: nb[i] ?? 0 }
      L.membres.push(m)
      membres.set(o, m)
      ;(o.layers as { test: unknown }).test = porte ? cachePartout : cache
      if (semisDe) { if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere(); L.spheres.push(o.geometry.boundingSphere!.clone().applyMatrix4(o.matrixWorld)); L.places.push(o.matrixWorld.clone()) }
    })
    mesh.receiveShadow = l[0].receiveShadow
    mesh.castShadow = porte
    mesh.renderOrder = l[0].renderOrder
    // Sa place dans le monde est celle de son ancre, recopiée à chaque image.
    mesh.matrixAutoUpdate = mesh.matrixWorldAutoUpdate = false
    if (propre(l[0], 'onBeforeRender')) mesh.onBeforeRender = l[0].onBeforeRender
    lots.add(L)
    dessin.add(mesh)
    return L
  }
  function enSemis(l: Mesh[]): void {
    const m = new InstancedMesh(l[0].geometry, copie(l[0].material as MeshStandardMaterial, true), l.length)
    m.frustumCulled = false          // chacun est regardé à part (choisir)
    prendre(l, m, null, true)
  }
  function enFondue(l: Mesh[], ancre: Object3D | null): void {
    const c0 = (l[0].material as MeshStandardMaterial).color, couleurs = l.some((o) => !(o.material as MeshStandardMaterial).color?.equals(c0))
    const { g, de, n: nb } = fondre(l, ancre, couleurs)
    prendre(l, new Mesh(g, copie(l[0].material as MeshStandardMaterial, false, couleurs)), ancre, false, de, nb)
  }

  const enVue = (l: Layers): boolean => l === vue && !ombre
  const peaux = peauxHorsVue(monde, enVue), semis = semisDansLaVue(monde, dessin, enVue)
  const cone = new Frustum(), P = new Matrix4()
  /** Un semis ne garde que ceux qui sont dans la vue (la caméra est presque toujours fixe : la liste change rarement). */
  function choisir(camera: Camera): void {
    P.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
    cone.setFromProjectionMatrix(P)
    for (const L of lots) {
      if (!L.semis) continue
      let change = L.change
      for (let i = 0; i < L.spheres.length; i++) { const v = cone.intersectsSphere(L.spheres[i]) ? 1 : 0; if (v !== L.vus[i]) { L.vus[i] = v; change = true } }
      if (!change) continue
      const m = L.mesh as InstancedMesh
      let k = 0
      for (let i = 0; i < L.places.length; i++) if (L.vus[i]) m.setMatrixAt(k++, L.places[i])
      m.count = k
      m.visible = k > 0
      m.instanceMatrix.needsUpdate = true
      L.change = false
    }
  }

  const eteint = new URLSearchParams(location.hash.slice(1)).get('regrouper') === 'non'
  if (!eteint) {
    monde.onBeforeRender = (renderer, _s, camera) => {
      n++
      surveiller()
      if (CHERCHER.includes(n) || n % ENSUITE === 0) chercher()
      else if (RELEVER.includes(n) || (n + AVANT) % ENSUITE === 0) noter()
      peaux.choisir(camera, n, renderer)
      vue = camera.layers
      if (!semis.choisir(camera, n) && !lots.size) return
      choisir(camera)
      for (const L of lots) if (L.ancre) L.mesh.matrixWorld.copy(L.ancre.matrixWorld)
      monde.children.push(dessin)          // le temps de cette image seulement : une page qui parcourt la scène ne le voit pas
    }
    monde.onAfterRender = () => {
      vue = null
      peaux.rendre()
      if (monde.children[monde.children.length - 1] === dessin) monde.children.pop()
      else { const i = monde.children.indexOf(dessin); if (i >= 0) monde.children.splice(i, 1) }
    }
  }
  /** Relève où est chaque chose : la recherche, à l'image d'après, saura ce qui n'a pas bougé. */
  function noter(): void { places = new WeakMap(); monde.traverseVisible((o) => { places.set(o, versionLocale(o)) }) }

  return { ombre<T>(f: () => T): T { ombre = true; try { return f() } finally { ombre = false } } }
}
