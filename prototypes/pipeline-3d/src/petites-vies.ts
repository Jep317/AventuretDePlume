// Les petites vies du plein air, communes à tous les tableaux (26/12, lot 7 du tour des graphismes) : des oiseaux au loin, la
// fumée des cheminées, des papillons sur les fleurs ; et, dans la poste, la poussière du rayon de soleil (src/poussiere.ts).
//
// Une page n'a rien à faire : src/rendu.ts les pose, comme le ciel (src/ciel.ts), et elles se règlent sur ce que la scène montre.
//   - Oiseaux : seulement sur le bleu du jour ; ils tournent loin autour de la caméra, un relief les cache.
//   - Fumée : une maison dont la fiche a une accroche « foyer… » (atelier) fume tant qu'elle se voit ; jamais dans le noir.
//   - Papillons : le jour, sur les fleurs les plus proches de ce qu'on regarde. Un lieu qui a déjà les siens (place_papillon) les garde.
//   - Poste : le rayon entre par la fenêtre de gauche, dans le sens de la lumière de rendu.ts ; pas la nuit.
// Chaque sorte est UN objet dessiné, et ce qui bouge est calculé par la carte graphique. Rien ne se touche (`raycast` vide).
// `#vies=non` dans l'adresse les éteint (pour comparer).
import {
  Box3, BufferAttribute, BufferGeometry, CanvasTexture, Color, DoubleSide, DynamicDrawUsage, Mesh, Points, ShaderMaterial, SRGBColorSpace, UniformsLib, UniformsUtils, Vector2, Vector3,
  type InstancedMesh, type Object3D, type PerspectiveCamera, type Scene, type WebGLRenderer,
} from 'three'
import { partDeJour } from './ciel'
import { hasardDe, lisse } from './courbes'
import { hexton } from './matieres'
import { monterPoussiere, monterVoile, type RayonDeJour } from './poussiere'
import type { Objet, Tableau } from './tableau'

// ─── Ce que les lieux ont dit d'eux ──────────────────────────────────────────────────────────────
/** Un point attaché à un objet du décor : il compte tant que cet objet se voit. */
interface Point { o: Object3D; p: Vector3 }
const foyers: Point[] = [], fleurs: Point[] = [], postes: Object3D[] = [], papillonsDuLieu: Object3D[] = []

/** Une maison sur trois fume quand la même revient dans une rue. */
const UNE_SUR = 3
/** Deux cheminées qui fument sont au moins à cette distance (m). */
const ECART = 4
/** Un tableau monté (rendu.ts, `habiller`) : ses cheminées, ses pots de fleurs, sa poste. */
export function noterLesVies(T: Tableau): void {
  const vues = new Map<string, number>()
  const noter = (o: Objet): void => {
    const n = vues.get(o.fiche.id) ?? 0
    vues.set(o.fiche.id, n + 1)
    if (o.fiche.id === 'poste') postes.push(o.racine)
    else if (o.fiche.id === 'place_papillon') papillonsDuLieu.push(o.racine)
    else if (/_fleurs$/.test(o.fiche.id)) fleurs.push({ o: o.racine, p: new Vector3(0, 0.3, 0) })
    if (n % UNE_SUR === 0) for (const a of o.fiche.accroches ?? []) if (a.nom.startsWith('foyer')) foyers.push({ o: o.racine, p: new Vector3(...a.centre) })
  }
  for (const o of [...T.meubles.values(), ...T.objets.values()]) noter(o)
}
/** Des fleurs semées (src/details.ts) : leurs places dans le repère du groupe qui les porte. */
export function noterDesFleurs(groupe: Object3D, places: Vector3[]): void { for (const p of places) fleurs.push({ o: groupe, p }) }

/** L'objet est dans la scène, et ni lui ni ce qui le porte n'est caché. */
function seVoit(o: Object3D, monde: Scene): boolean {
  let x: Object3D | null = o
  for (; x && x !== monde; x = x.parent) if (!x.visible) return false
  return x === monde
}

const sousUn = (o: Object3D, porteur: Object3D): boolean => { for (let x: Object3D | null = o; x; x = x.parent) if (x === porteur) return true; return false }

// ─── Les dessins ─────────────────────────────────────────────────────────────────────────────────
const FIN = '#include <tonemapping_fragment>\n#include <colorspace_fragment>'
/** Au plus tant de cheminées, de bouffées par cheminée, de papillons. */
const CHEMINEES = 8, BOUFFEES = 9, PAPILLONS = 4
/** La place que prend un papillon en volant (m). */
const COIN = new Vector3(1.05, 0.4, 0.85)
/** Un oiseau au loin : sa distance (m), et l'envergure qui va avec. */
const LOIN = 60, ENVERGURE = 3
/** Les vols : [direction (tours), hauteur sur l'horizon (degrés), sens, combien]. */
const VOLS: [number, number, number, number][] = [[0.05, 9, 1, 4], [0.3, 14, -1, 3], [0.55, 7.5, 1, 5], [0.8, 12, -1, 3]]

/** Une bouffée peinte : quatre boules accolées, claires dessus, gris bleu dessous. */
function bouffee(): CanvasTexture {
  const c = document.createElement('canvas')
  c.width = c.height = 128
  const g = c.getContext('2d')!
  for (const [x, y, r] of [[40, 74, 30], [86, 76, 28], [62, 48, 32], [66, 82, 30]]) {
    const q = g.createRadialGradient(x, y, 0, x, y, r)
    q.addColorStop(0, 'rgba(255,255,255,1)')
    q.addColorStop(0.72, 'rgba(255,255,255,0.92)')
    q.addColorStop(1, 'rgba(255,255,255,0)')
    g.fillStyle = q
    g.fillRect(x - r, y - r, 2 * r, 2 * r)
  }
  g.globalCompositeOperation = 'source-atop'
  const d = g.createLinearGradient(0, 24, 0, 112)
  d.addColorStop(0, '#FFFFFF')
  d.addColorStop(0.5, '#F1F3F4')
  d.addColorStop(1, '#B9C3CB')
  g.fillStyle = d
  g.fillRect(0, 0, 128, 128)
  const t = new CanvasTexture(c)
  t.colorSpace = SRGBColorSpace
  return t
}

const muet = <T extends Object3D>(o: T, nom: string): T => {
  o.name = nom
  o.frustumCulled = false
  o.visible = false
  o.raycast = () => {}
  return o
}

/** La fumée de toutes les cheminées : des images carrées tournées vers nous ; `base` est la bouche de la cheminée. */
function fumees(): { objet: Points<BufferGeometry, ShaderMaterial>; poser(ou: Vector3[]): void } {
  const n = CHEMINEES * BOUFFEES, base = new BufferAttribute(new Float32Array(n * 3), 3).setUsage(DynamicDrawUsage), age = new Float32Array(n * 2)
  for (let i = 0; i < n; i++) age.set([(i % BOUFFEES) / BOUFFEES + 0.37 * Math.floor(i / BOUFFEES), hasardDe(i)], i * 2)
  const g = new BufferGeometry().setAttribute('position', base).setAttribute('age', new BufferAttribute(age, 2))
  const m = new ShaderMaterial({
    fog: true, transparent: true, depthWrite: false,
    uniforms: UniformsUtils.merge([UniformsLib.fog, { t: { value: 0 }, haut: { value: 400 }, clair: { value: 1 }, teinte: { value: new Color() }, image: { value: null } }]),
    vertexShader: `attribute vec2 age; uniform float t, haut; varying float vA; varying float vS;
      #include <fog_pars_vertex>
      void main() {
        float u = fract(t / 6.5 + age.x);
        vec3 p = position + vec3(0.75 * u * u + 0.10 * u * sin(t * 0.6 + age.y * 6.3), 2.3 * u * (1.0 - 0.3 * u) + 0.1, 0.10 * u * sin(t * 0.5 + age.y * 9.0));
        vec4 mvPosition = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mvPosition;
        gl_PointSize = (0.42 + 1.05 * u) * (0.85 + 0.3 * age.y) * haut / -mvPosition.z;
        vA = smoothstep(0.0, 0.07, u) * pow(1.0 - u, 1.1) * 0.75;
        vS = age.y > 0.5 ? 1.0 : -1.0;
        #include <fog_vertex>
      }`,
    fragmentShader: `uniform sampler2D image; uniform float clair; uniform vec3 teinte; varying float vA; varying float vS;
      #include <fog_pars_fragment>
      void main() {
        vec4 c = texture2D(image, vec2(0.5 + vS * (gl_PointCoord.x - 0.5), 1.0 - gl_PointCoord.y));
        gl_FragColor = vec4(c.rgb * teinte, c.a * vA * clair);
        ${FIN}
        #include <fog_fragment>
      }`,
  })
  m.uniforms.image.value = bouffee()
  const objet = muet(new Points(g, m), 'fumée des cheminées')
  return {
    objet,
    poser(ou) {
      ou.forEach((p, k) => { for (let i = 0; i < BOUFFEES; i++) base.setXYZ(k * BOUFFEES + i, p.x, p.y, p.z) })
      base.needsUpdate = true
      g.setDrawRange(0, ou.length * BOUFFEES)
    },
  }
}

/** Des bêtes à deux ailes en un seul objet. `aile` : les triangles d'une aile, [écart au corps, avant] ; `corps` : ceux du corps ;
 *  `deplacer` : le bout de programme qui place un point (`q` : la bête à plat ; `qui` : sa place, son hasard ; `cote` : -1, 0 ou 1). */
function volants(o: { combien: number; aile: number[][]; corps: number[][]; teinte(i: number, x: number, cote: number): Color; deplacer: string; fog: boolean }): { objet: Mesh<BufferGeometry, ShaderMaterial>; qui: BufferAttribute; points: number } {
  const forme = [...o.corps.map(([x, z]) => [x, z, 0]), ...o.aile.map(([x, z]) => [x, z, 1]), ...o.aile.map(([x, z]) => [-x, z, -1])], points = forme.length
  const pos = new Float32Array(o.combien * points * 3), teinte = new Float32Array(pos.length), qui = new BufferAttribute(new Float32Array(o.combien * points * 4), 4)
  for (let i = 0; i < o.combien; i++) forme.forEach(([x, z, cote], k) => {
    const j = i * points + k
    pos.set([x, cote, z], j * 3)
    o.teinte(i, x, cote).toArray(teinte, j * 3)
    qui.setW(j, hasardDe(i + 3))
  })
  const g = new BufferGeometry().setAttribute('position', new BufferAttribute(pos, 3)).setAttribute('teinte', new BufferAttribute(teinte, 3)).setAttribute('qui', qui)
  const m = new ShaderMaterial({
    fog: o.fog, transparent: true, side: DoubleSide,
    uniforms: UniformsUtils.merge([UniformsLib.fog, { t: { value: 0 }, clair: { value: 1 } }]),
    vertexShader: `attribute vec4 qui; attribute vec3 teinte; uniform float t; varying vec3 vT;
      #include <fog_pars_vertex>
      vec3 battre(vec3 q, float cote, float a) { return vec3(q.x * cos(a), abs(q.x) * sin(a) * abs(cote), q.z); }
      vec3 tourner(vec3 p, float l) { return vec3(p.x * cos(l) + p.z * sin(l), p.y, p.z * cos(l) - p.x * sin(l)); }
      void main() {
        vec3 q = vec3(position.x, 0.0, position.z); float cote = position.y; vec3 p; vT = teinte;
        ${o.deplacer}
        vec4 mvPosition = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: `uniform float clair; varying vec3 vT;
      #include <fog_pars_fragment>
      void main() {
        gl_FragColor = vec4(vT, clair);
        ${FIN}
        #include <fog_fragment>
      }`,
  })
  return { objet: muet(new Mesh(g, m), 'petites ailes'), qui, points }
}

/** Les oiseaux au loin : blancs et gris ; de grands cercles, quelques coups d'ailes puis ils planent. */
function oiseaux(): Mesh<BufferGeometry, ShaderMaterial> {
  const places = VOLS.flatMap(([tour, haut, sens, n]) => Array.from({ length: n }, (_, i) => [tour * Math.PI * 2 + (i - n / 2) * 0.07, (haut + (i % 2 ? 1.1 : 0) + i * 0.35) * Math.PI / 180, sens]))
  const v = volants({
    combien: places.length,
    aile: [[0, 0.14], [0.26, 0.17], [0, -0.1], [0.26, 0.17], [0.24, -0.05], [0, -0.1], [0.26, 0.17], [0.5, -0.06], [0.24, -0.05]],
    corps: [[0, 0.3], [0.055, 0.02], [-0.055, 0.02], [0.055, 0.02], [0, -0.3], [-0.055, 0.02]],
    teinte: (i, _x, cote) => new Color(cote ? ['#8A98A6', '#7C8B9A'][i % 2] : '#66747F'),
    fog: false,          // ils sont au-delà de la brume d'une page de village (75 m), et se verraient à peine
    deplacer: `float a = qui.x + qui.z * t * 0.016 + 0.03 * sin(t * 0.21 + qui.w * 20.0);
      float h = qui.y + 0.012 * sin(t * 0.33 + qui.w * 30.0);
      float coups = smoothstep(-0.1, 0.5, sin(t * 0.5 + qui.w * 40.0));
      q = battre(q, cote, 0.28 + coups * 0.62 * sin(t * 7.5 + qui.w * 50.0) + abs(q.x) * -0.3) * ${ENVERGURE.toFixed(2)};
      // vu de trois quarts : de profil, une aile à plat n'est qu'un trait
      p = tourner(q, a + qui.z * 0.8) + vec3(sin(a) * cos(h), sin(h), cos(a) * cos(h)) * ${LOIN.toFixed(1)};`,
  })
  places.forEach(([a, h, s], i) => { for (let k = 0; k < v.points; k++) v.qui.setXYZ(i * v.points + k, a, h, s) })
  v.objet.renderOrder = -9          // juste après le ciel ; un relief plus proche les cache
  v.objet.name = 'oiseaux au loin'
  return v.objet
}

/** Les papillons : ils volettent d'une fleur à l'autre sans quitter leur coin. */
function papillons(): { objet: Mesh<BufferGeometry, ShaderMaterial>; poser(ou: Vector3[]): void } {
  const haut = [[0, 0.004], [0.03, 0.05], [0.066, 0.052], [0.078, 0.03], [0.062, 0.006], [0.03, -0.004]], bas = [[0, 0], [0.04, -0.004], [0.057, -0.026], [0.046, -0.05], [0.024, -0.052], [0.005, -0.024]]
  const eventail = (l: number[][]): number[][] => l.slice(1, -1).flatMap((p, i) => [l[0], p, l[i + 2]])
  const v = volants({
    combien: PAPILLONS, aile: [...eventail(haut), ...eventail(bas)], corps: [[0.004, 0.035], [0.004, -0.035], [-0.004, -0.035], [0.004, 0.035], [-0.004, -0.035], [-0.004, 0.035]],
    // le bout des ailes plus foncé, le corps brun
    teinte: (i, x, cote) => new Color(cote ? hexton('fleur', [1, 2, 3, 0][i % 4]) : hexton('bois', 0)).multiplyScalar(cote && Math.abs(x) > 0.05 ? 0.5 : 1), fog: true,
    deplacer: `float ph = qui.w * 40.0, a = t * (0.42 + 0.2 * qui.w) + ph;
      vec3 vers = vec3(-sin(a) * 0.42, 0.0, cos(a * 1.3) * 0.4);
      // les ailes battent par élans, et se referment un instant quand il plane
      q = battre(q, cote, 0.45 + (0.35 + 0.5 * step(-0.55, sin(t * 1.1 + ph))) * sin(t * 15.0 + ph));
      p = tourner(vec3(q.x, q.y + q.z * 0.45, q.z), atan(vers.x, vers.z)) + qui.xyz
        + vec3(cos(a) * 0.42, 0.14 * sin(a * 2.7) + 0.03 * sin(t * 6.0 + ph), sin(a * 1.3) * 0.31);`,
  })
  v.objet.name = 'papillons'
  return {
    objet: v.objet,
    poser(ou) {
      ou.forEach((p, i) => { for (let k = 0; k < v.points; k++) v.qui.setXYZ(i * v.points + k, p.x, p.y, p.z) })
      v.qui.needsUpdate = true
      v.objet.geometry.setDrawRange(0, ou.length * v.points)
    },
  }
}

/** Le rayon de la fenêtre de la poste (atelier/objets/poste.py, FEN), dans le sens du soleil de rendu.ts. */
const RAYON_POSTE: RayonDeJour = { de: [-1.5, 1.15, -0.35], a: [-0.62, 0.07, -0.96], haut: 0.27, profond: 0.27 }

// ─── La pose ─────────────────────────────────────────────────────────────────────────────────────
/** Pose les petites vies. Rend ce qu'il faut appeler à chaque image (`ms` : l'horloge en millisecondes). */
export function poserPetitesVies(monde: Scene, camera: PerspectiveCamera, renderer: WebGLRenderer): (ms: number) => void {
  if (new URLSearchParams(location.hash.slice(1)).get('vies') === 'non') return () => {}
  let vol: ReturnType<typeof oiseaux> | null = null, fumee: ReturnType<typeof fumees> | null = null, ailes: ReturnType<typeof papillons> | null = null
  let rayon: { poussiere: ReturnType<typeof monterPoussiere>; voile: ReturnType<typeof monterVoile> } | null = null
  const regard = new Vector3(), choisiDe = new Vector3(NaN, 0, 0), regardChoisi = new Vector3(), taille = new Vector2(), _v = new Vector3(), _b = new Box3(), _hsl = { h: 0, s: 0, l: 0 }
  let foyersVus = '', image = 0, papillonsDehors = 0
  // Un lieu en cours de montage prend parfois tout ce que la scène porte (littoral-monde) : on y revient.
  const garder = (o: Object3D): void => { if (o.parent !== monde) monde.add(o) }
  const place = (x: Point): Vector3 => x.p.clone().applyMatrix4(x.o.matrixWorld)

  /** Ce qu'un papillon traverserait : les meubles, les murs et les personnages à moins de 15 m. Un terrain (plus de 8 m) et ce qui est
   *  semé (l'herbe) ne comptent pas, ni le ciel ni les oiseaux (jamais hors de la vue : `frustumCulled`). */
  function encombrants(ici: Vector3): { m: Object3D; b: Box3 }[] {
    const l: { m: Object3D; b: Box3 }[] = []
    monde.traverseVisible((o) => {
      const m = o as Mesh
      if (!m.isMesh || !m.frustumCulled || (m as InstancedMesh).isInstancedMesh || !m.geometry.attributes.position) return
      if (!m.geometry.boundingBox) m.geometry.computeBoundingBox()
      const b = m.geometry.boundingBox!.clone().applyMatrix4(m.matrixWorld)
      if (b.distanceToPoint(ici) < 15 && Math.max(b.max.x - b.min.x, b.max.z - b.min.z) < 8) l.push({ m, b })
    })
    return l
  }
  /** Les fleurs les plus proches dans l'image, une par coin ; refait seulement quand la vue change. */
  function choisirLesFleurs(): void {
    camera.getWorldDirection(regard)
    const memeVue = choisiDe.distanceTo(camera.position) < 3 && regard.dot(regardChoisi) > 0.9
    if (memeVue && (papillonsDehors || image % 240)) return          // sans fleur trouvée, on recherche de loin en loin (un lieu qui arrive)
    choisiDe.copy(camera.position)
    regardChoisi.copy(regard)
    const pris: Vector3[] = []
    if (!papillonsDuLieu.some((o) => seVoit(o, monde))) {
      const vus = new Map<Object3D, boolean>(), l: { p: Vector3; d: number; o: Object3D }[] = []
      for (const f of fleurs) {
        if (!vus.has(f.o)) vus.set(f.o, seVoit(f.o, monde))
        if (!vus.get(f.o)) continue
        const p = place(f), d = p.distanceTo(camera.position)
        // Dans l'image, ni sous le nez de l'enfant (il cacherait le jeu), ni si loin qu'on ne le verrait pas.
        if (d < 2.1 || d > 14) continue
        _v.copy(p).setY(p.y + 0.5).project(camera)
        if (Math.abs(_v.x) < 0.85 && _v.y > -0.8 && _v.y < 0.7 && _v.z < 1) l.push({ p, d, o: f.o })
      }
      l.sort((a, b) => a.d - b.d)
      const genants = l.length ? encombrants(camera.position) : []
      for (const { p, o } of l) {
        if (pris.length === PAPILLONS) break
        if (pris.some((x) => x.distanceTo(p) < 1.1)) continue
        p.y += 0.45 + 0.13 * (pris.length % 3)
        _b.setFromCenterAndSize(p, COIN)
        if (!genants.some((g) => g.b.intersectsBox(_b) && !sousUn(g.m, o))) pris.push(p)
      }
    }
    papillonsDehors = pris.length
    if (!pris.length) return
    if (!ailes) monde.add((ailes = papillons()).objet)
    ailes.poser(pris)
  }

  return (ms) => {
    const t = ms / 1000, jour = partDeJour(monde.background), fond = monde.background as Color | null
    // La clarté du fond (à l'écran) : 1 le jour et dedans, 0 la nuit.
    const clair = fond?.isColor ? lisse((fond.getHSL(_hsl, SRGBColorSpace).l - 0.45) / 0.25) : 0
    image++

    if (jour > 0.01) { vol ??= oiseaux(); garder(vol) }
    if (vol) {
      vol.visible = jour > 0.01
      vol.material.uniforms.t.value = t
      vol.material.uniforms.clair.value = jour * 0.85
      vol.position.copy(camera.position)
      vol.scale.setScalar(Math.min(1, (camera.far * 0.85) / LOIN))
    }

    if (foyers.length) {
      let vus = clair > 0.01 ? foyers.filter((f) => seVoit(f.o, monde)).map(place) : []
      // Les plus proches d'abord, et jamais deux colonnes côte à côte.
      if (vus.length > 1) {
        const tri = vus.map((p) => ({ p, d: p.distanceTo(camera.position) })).sort((a, b) => a.d - b.d), garde: Vector3[] = []
        for (const { p } of tri) if (garde.length < CHEMINEES && garde.every((q) => q.distanceTo(p) > ECART)) garde.push(p)
        vus = garde
      }
      if (vus.length && !fumee) fumee = fumees()
      if (fumee) {
        const cle = vus.map((p) => p.toArray().map((x) => x.toFixed(2)).join()).join(' ')
        if (vus.length && cle !== foyersVus) { foyersVus = cle; fumee.poser(vus) }
        garder(fumee.objet)
        fumee.objet.visible = vus.length > 0
        const u = fumee.objet.material.uniforms
        u.t.value = t
        u.clair.value = clair
        // Le soir, sous un ciel couvert : la couleur du ciel, pas un blanc de plein jour.
        if (clair > 0.01) (u.teinte.value as Color).set('#FFFFFF').lerp(fond!, 0.75 * (1 - jour))
        u.haut.value = renderer.getDrawingBufferSize(taille).y * camera.projectionMatrix.elements[5] / 2
      }
    }

    if (fleurs.length && jour > 0.01) choisirLesFleurs()
    if (ailes) {
      garder(ailes.objet)
      ailes.objet.visible = jour > 0.01 && papillonsDehors > 0
      ailes.objet.material.uniforms.t.value = t
      ailes.objet.material.uniforms.clair.value = jour
    }

    const poste = clair > 0.01 ? postes.find((o) => seVoit(o, monde)) : undefined
    if (poste && !rayon) rayon = { poussiere: monterPoussiere(RAYON_POSTE, 46), voile: monterVoile(RAYON_POSTE, 1) }
    if (rayon) {
      const { poussiere, voile } = rayon
      for (const o of [poussiere.objet, voile.objet]) {
        garder(o)
        o.visible = !!poste
        if (poste) { poste.getWorldPosition(o.position); poste.getWorldQuaternion(o.quaternion); poste.getWorldScale(_v); o.scale.copy(_v) }
      }
      if (poste) poussiere.image(t)
      poussiere.objet.material.opacity = 0.6 * clair
      voile.matiere.opacity = 0.15 * clair
    }
  }
}
