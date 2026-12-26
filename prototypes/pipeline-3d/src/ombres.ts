// Les ombres du décor immobile sont gardées d'une image à l'autre (24/12, « l'aventure plus fluide »).
//
// three.js redessine à chaque image, vu du soleil, TOUT ce qui porte une ombre : 300 000 à 440 000 triangles dans un décor
// de dehors, dont presque rien ne bouge. Ici, la carte d'ombre se fait en deux temps :
//   - le décor immobile est dessiné une fois dans une carte gardée ;
//   - à chaque image, la carte gardée est recopiée (là où quelque chose bougeait, le reste est déjà bon), et seul ce qui
//     bouge est dessiné par-dessus : les personnages, un papillon, une charrette.
// L'ombre à l'écran est la même, point par point. Ce qui se met à bouger, se cache, change de forme ou de matière quitte la
// carte gardée tout seul (elle est refaite à ce moment-là) ; ce qui s'est arrêté y revient après un moment. Rien à
// appeler : src/rendu.ts le branche sur toutes les pages. `figerOmbres` (src/foule.ts) et `shadowMap.needsUpdate` marchent
// comme avant. Plusieurs lampes à ombre, ou une lampe ronde : le dessin d'origine de three.js.
import {
  Matrix4, MeshDepthMaterial, NearestFilter, RGBADepthPacking, Vector3, Vector4, VSMShadowMap, WebGLRenderTarget,
  type Bone, type Camera, type DirectionalLight, type InstancedMesh, type Light, type Material, type Mesh, type MeshStandardMaterial, type Object3D, type Scene, type SkinnedMesh, type WebGLRenderer,
} from 'three'

/** Ce qui a servi à dessiner l'ombre d'un objet : si rien de cela n'a changé, son ombre est la même. */
interface Vu {
  place: Float64Array
  forme: number
  /** Bouge-t-il ? Et depuis combien d'images il ne bouge plus ; combien il doit en rester pour revenir au décor. */
  bouge: boolean
  calme: number
  patience: number
  tour: number
  /** Une peau à squelette : jusqu'où un sommet s'éloigne de l'os qui le porte (mètres du modèle). */
  marge?: number
}
const PATIENCE = 45          // images sans bouger avant de revenir dans la carte gardée ; doublé à chaque faux départ

const mele = (h: number, x: number): number => Math.imul(h ^ (x | 0), 0x9e3779b1) ^ (h >>> 15)
/** Tout ce qui, à part sa place, change le contour d'une ombre, mêlé en un nombre. */
function forme(o: Mesh): number {
  const g = o.geometry, a = g.attributes.position as { version?: number; data?: { version: number } } | undefined
  let h = mele(mele(g.id, a?.data ? a.data.version : (a?.version ?? 0)), g.index ? g.index.version + 1 : 0)
  h = mele(mele(h, g.drawRange.start), g.drawRange.count === Infinity ? -1 : g.drawRange.count)
  const i = o as InstancedMesh
  if (i.isInstancedMesh) h = mele(mele(h, i.count), i.instanceMatrix.version)
  if (Array.isArray(o.material)) for (const m of o.material) h = matiere(m, h)
  else h = matiere(o.material, h)
  return h
}
function matiere(m0: Material, h0: number): number {
  const m = m0 as MeshStandardMaterial
  let h = mele(mele(h0, (m as unknown as { id: number }).id), (m.visible ? 1 : 0) + (m.wireframe ? 2 : 0) + m.side * 4 + ((m.shadowSide ?? 3) as number) * 16 + (m.alphaToCoverage ? 64 : 0))
  if (m.alphaTest > 0 || m.alphaToCoverage) {
    h = mele(h, m.alphaTest * 1e6)
    for (const t of [m.map, m.alphaMap]) if (t) h = mele(mele(mele(mele(mele(mele(h, t.id), t.version), t.offset.x * 1e6), t.offset.y * 1e6), t.repeat.x * 1e6), t.repeat.y * 1e6)
  }
  return h
}

const _p = new Vector3(), _c = new Vector4(), _M = new Matrix4()

/** Jusqu'où un sommet s'éloigne d'un des os qui le portent, au repos : la peau tient dans les os, grossis d'autant. */
function margeDePeau(o: SkinnedMesh): number {
  const { position, skinIndex, skinWeight } = o.geometry.attributes
  const inv = o.skeleton.boneInverses
  let max = 0
  for (let i = 0; i < position.count; i++) {
    for (let j = 0; j < 4; j++) {
      if (skinWeight.getComponent(i, j) <= 0) continue
      const k = inv[skinIndex.getComponent(i, j)]
      if (!k) continue
      max = Math.max(max, _p.fromBufferAttribute(position, i).applyMatrix4(o.bindMatrix).applyMatrix4(k).length())
    }
  }
  return max
}

/** `entiers` : pendant le dessin des ombres, chaque objet regroupé (src/regrouper.ts) porte la sienne. */
export function garderOmbres(renderer: WebGLRenderer, entiers: <T>(f: () => T) => T = (f) => f()): void {
  const carte = renderer.shadowMap as WebGLRenderer['shadowMap'] & { render(l: Light[], s: Scene, c: Camera): void }
  const dorigine = carte.render.bind(carte)
  const vus = new Map<Object3D, Vu>()
  let gardee: WebGLRenderTarget | null = null
  let derniereCarte: WebGLRenderTarget | null = null
  let soleil = ''
  let tour = 0
  /** Le rectangle (points de la carte) où ce qui bouge a été dessiné à la dernière image : à recopier avant de redessiner. */
  let sali: [number, number, number, number] | null = null

  // Un semis (InstancedMesh), un personnage et un objet seul ne se dessinent pas avec le même programme. Avec une seule
  // matière d'ombre pour tous, three.js recherche son programme à chaque passage de l'un à l'autre : une matière par sorte.
  const matieres = new Map<string, MeshDepthMaterial>()
  const matiereDOmbre = (o: Mesh): void => {
    if (o.customDepthMaterial) return
    const m = o.material as MeshStandardMaterial
    if (Array.isArray(m) || m.displacementMap || m.alphaTest > 0 || m.alphaToCoverage || m.clippingPlanes) return
    const i = o as InstancedMesh, formes = o.geometry.morphAttributes.position?.length ?? 0
    const cle = `${i.isInstancedMesh ? (i.instanceColor ? 'ic' : 'i') : ''}${(o as SkinnedMesh).isSkinnedMesh ? 's' : ''}${formes}`
    if (cle === '0') return
    let d = matieres.get(cle)
    if (!d) matieres.set(cle, (d = new MeshDepthMaterial({ depthPacking: RGBADepthPacking })))
    o.customDepthMaterial = d
  }

  const fixes: Mesh[] = [], mobiles: Mesh[] = []
  let refaire = false
  /** Les objets à qui ce module a donné leur matière d'ombre (une matière mise par une page, elle, peut s'animer). */
  const propres = new WeakSet<Object3D>()
  const trier = (o: Object3D, vue: Camera): void => {
    if (!o.visible) return
    const m = o as Mesh
    if (o.castShadow && (m.isMesh || (o as unknown as { isLine?: boolean }).isLine || (o as unknown as { isPoints?: boolean }).isPoints) && o.layers.test(vue.layers)) {
      let v = vus.get(o)
      if (!v) {
        // Un personnage, ou un objet dont la forme se déforme : toujours redessiné.
        const vivant = !!(m as SkinnedMesh).isSkinnedMesh || !!m.morphTargetInfluences?.length || (!!o.customDepthMaterial && !propres.has(o))
        if (!vivant) { refaire = true; propres.add(o) }
        matiereDOmbre(m)
        vus.set(o, (v = { place: new Float64Array(o.matrixWorld.elements), forme: vivant ? 0 : forme(m), bouge: vivant, calme: 0, patience: vivant ? Infinity : PATIENCE, tour }))
      } else if (v.patience < Infinity) {
        const e = o.matrixWorld.elements, p = v.place, f = forme(m)
        let pareil = v.forme === f
        for (let i = 0; pareil && i < 16; i++) if (p[i] !== e[i]) pareil = false
        if (!pareil) {
          p.set(e)
          v.forme = f
          v.calme = 0
          if (!v.bouge) { v.bouge = true; refaire = true }
        } else if (v.bouge && ++v.calme >= v.patience) {
          v.bouge = false
          v.calme = 0
          v.patience *= 2
          refaire = true
        }
      }
      v.tour = tour
      ;(v.bouge ? mobiles : fixes).push(m)
    }
    const enfants = o.children
    for (let i = 0, n = enfants.length; i < n; i++) trier(enfants[i], vue)
  }

  /** Le rectangle de la carte qui contient à coup sûr l'ombre de ces objets ; null : toute la carte. */
  const rectangle = (l: Mesh[], versCarte: Matrix4, cote: Vector4): [number, number, number, number] | null => {
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity
    const point = (x: number, y: number, z: number, r: number, sx: number, sy: number): void => {
      _c.set(x, y, z, 1).applyMatrix4(versCarte)
      x0 = Math.min(x0, _c.x - r * sx); x1 = Math.max(x1, _c.x + r * sx)
      y0 = Math.min(y0, _c.y - r * sy); y1 = Math.max(y1, _c.y + r * sy)
    }
    // De combien un mètre dans le monde avance au plus, en largeur et en hauteur de carte (lampe droite : partout pareil).
    const e = versCarte.elements, sx = Math.hypot(e[0], e[4], e[8]), sy = Math.hypot(e[1], e[5], e[9])
    for (const o of l) {
      const s = o as SkinnedMesh
      if (s.isSkinnedMesh) {
        const v = vus.get(o)!
        v.marge ??= margeDePeau(s) * 1.1
        for (const b of s.skeleton.bones as Bone[]) { const w = b.matrixWorld.elements; point(w[12], w[13], w[14], v.marge * b.matrixWorld.getMaxScaleOnAxis(), sx, sy) }
      } else {
        const i = o as InstancedMesh
        if (i.isInstancedMesh || o.morphTargetInfluences?.length || !o.frustumCulled) return null
        if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere()
        const b = o.geometry.boundingSphere!
        _p.copy(b.center).applyMatrix4(o.matrixWorld)
        point(_p.x, _p.y, _p.z, b.radius * o.matrixWorld.getMaxScaleOnAxis(), sx, sy)
      }
    }
    if (![x0, y0, x1, y1].every(Number.isFinite)) return null
    const L = cote.x, H = cote.y
    const a = (v: number, n: number): number => Math.min(n, Math.max(0, v))
    return [a(Math.floor((x0 * 0.5 + 0.5) * L) - 2, L), a(Math.floor((y0 * 0.5 + 0.5) * H) - 2, H), a(Math.ceil((x1 * 0.5 + 0.5) * L) + 2, L), a(Math.ceil((y1 * 0.5 + 0.5) * H) + 2, H)]
  }

  const recopier = (de: WebGLRenderTarget, vers: WebGLRenderTarget, r: [number, number, number, number]): void => {
    if (r[2] <= r[0] || r[3] <= r[1]) return
    const gl = renderer.getContext() as WebGL2RenderingContext
    const fb = (c: WebGLRenderTarget) => (renderer.properties.get(c) as { __webglFramebuffer: WebGLFramebuffer }).__webglFramebuffer
    const etat = renderer.state as unknown as { bindFramebuffer(c: number, f: WebGLFramebuffer | null): void; setScissorTest(b: boolean): void }
    etat.setScissorTest(false)
    etat.bindFramebuffer(gl.READ_FRAMEBUFFER, fb(de))
    etat.bindFramebuffer(gl.DRAW_FRAMEBUFFER, fb(vers))
    gl.blitFramebuffer(r[0], r[1], r[2], r[3], r[0], r[1], r[2], r[3], gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT, gl.NEAREST)
    etat.bindFramebuffer(gl.READ_FRAMEBUFFER, null)
  }

  /** Une fausse scène : la liste de ce qui bouge, sans descendre dans tout le décor. */
  const seuls = { visible: true, castShadow: false, layers: { test: () => false }, children: [] as Object3D[] } as unknown as Scene

  carte.render = (lampes, scene, vue) => entiers(() => dessiner(lampes, scene, vue))
  const dessiner = (lampes: Light[], scene: Scene, vue: Camera): void => {
    if (!carte.enabled || (!carte.autoUpdate && !carte.needsUpdate)) return
    const l = lampes[0] as DirectionalLight
    // Le dessin d'origine : plusieurs lampes, une lampe ronde, une page qui fige ses ombres ou règle elle-même la lampe.
    if (lampes.length !== 1 || !l.isDirectionalLight || !l.shadow.autoUpdate || !carte.autoUpdate || carte.type === VSMShadowMap) {
      gardee?.dispose(); gardee = null; derniereCarte = null; soleil = ''; sali = null
      return dorigine(lampes, scene, vue)
    }
    const S = l.shadow
    tour++
    refaire = carte.needsUpdate || S.needsUpdate
    fixes.length = mobiles.length = 0
    trier(scene, vue)
    for (const [o, v] of vus) if (v.tour !== tour) { if (!v.bouge) refaire = true; vus.delete(o) }
    const cle = () => `${l.matrixWorld.elements.join()}|${l.target.matrixWorld.elements.join()}|${S.camera.projectionMatrix.elements.join()}|${S.mapSize.x}|${S.mapSize.y}|${S.camera.layers.mask}|${vue.layers.mask}`
    const s = cle()
    if (s !== soleil || !S.map || S.map !== derniereCarte || !gardee) { refaire = true; soleil = s }

    if (refaire) {
      // Le décor immobile, seul, dans la carte de la lampe ; puis cette carte devient la carte gardée.
      for (const o of mobiles) o.castShadow = false
      dorigine(lampes, scene, vue)
      for (const o of mobiles) o.castShadow = true
      const m = S.map!
      if (!gardee || gardee.width !== m.width || gardee.height !== m.height) {
        gardee?.dispose()
        gardee = new WebGLRenderTarget(m.width, m.height, { minFilter: NearestFilter, magFilter: NearestFilter })
        gardee.texture.name = 'ombres gardées'
        renderer.initRenderTarget(gardee)
      }
      const avant = renderer.getRenderTarget()
      recopier(m, gardee, [0, 0, m.width, m.height])
      retablir(renderer, avant)
      derniereCarte = m
      sali = null
      soleil = cle()          // (la première fois, three.js règle la caméra de la lampe en créant sa carte)
    }
    const m = S.map!
    const tout: [number, number, number, number] = [0, 0, m.width, m.height]
    if (sali) {
      const avant = renderer.getRenderTarget()
      recopier(gardee!, m, sali)
      retablir(renderer, avant)
      sali = null
    }
    if (mobiles.length) {
      S.updateMatrices(l)
      _M.multiplyMatrices(S.camera.projectionMatrix, S.camera.matrixWorldInverse)
      const r = rectangle(mobiles, _M, _c.clone().set(m.width, m.height, 0, 0)) ?? tout
      sali = r
      if (r[2] > r[0] && r[3] > r[1]) {
        seuls.children = mobiles
        // Dessiner par-dessus la carte gardée : sans l'effacer, et seulement dans le rectangle de ce qui bouge.
        const effacer = renderer.clear
        renderer.clear = () => {}
        m.scissorTest = true
        m.scissor.set(r[0], r[1], r[2] - r[0], r[3] - r[1])
        try { dorigine(lampes, seuls, vue) } finally {
          renderer.clear = effacer
          m.scissorTest = false
          m.scissor.set(0, 0, m.width, m.height)
        }
      }
    }
    carte.needsUpdate = false
  }
}

/** Rend la main à three.js : la carte où il dessinait. */
function retablir(renderer: WebGLRenderer, cible: WebGLRenderTarget | null): void {
  renderer.setRenderTarget(cible, renderer.getActiveCubeFace(), renderer.getActiveMipmapLevel())
}
