// La mer au large (26/12, tour des graphismes : « la mer au large est toute plate »). Commune à l'arrivée en bateau, à l'île
// qu'on fait tourner (ile.html) et à la carte à survoler.
//
//   - monterMer : un seul grand disque jusqu'à l'horizon. Sa matière lit deux fois une petite image dessinée ici (la houle,
//     les crêtes, les éclats), qui glisse dans deux sens : les taches se forment et se défont, rien ne se répète à l'œil.
//     Vue rasante, l'eau prend la couleur du ciel, et la côte s'y reflète (son profil : `Reflet`) ;
//   - monterRivage : le long d'une côte, l'eau claire des hauts-fonds et les vagues qui viennent s'y casser ;
//   - Sillage : l'écume autour d'une coque, les deux vagues de l'étrave, la traînée derrière, l'ombre de la coque dans l'eau.
// Coût : le disque, deux lectures d'image par point (trois avec le reflet), aucun calcul par vague.
import {
  BufferAttribute, BufferGeometry, CanvasTexture, Color, DataTexture, DoubleSide, Group, LinearFilter, Mesh, MeshLambertMaterial,
  RedFormat, HalfFloatType, DataUtils, RepeatWrapping, RingGeometry, Vector2, Vector3, type Object3D,
} from 'three'
import { hasardEn } from './courbes'
import { Eau, coulerTout } from './eau'

/** Le contour d'une côte vu du large (vers les z négatifs) : la hauteur à chaque x, dans le repère du groupe reflété. */
export interface Reflet { groupe: Object3D; x0: number; x1: number; /** le bord de l'eau, face à nous */ z: number; hauteurs: number[] }
interface Mer { groupe: Group; image(t: number, avance?: number): void }

const N = 256
/** L'image de la mer, sans couture. Rouge : la houle (de larges taches douces) ; vert : les crêtes ; bleu : les éclats. */
function vagues(): CanvasTexture {
  const c = document.createElement('canvas')
  c.width = c.height = N
  const g = c.getContext('2d')!
  const partout = (x: number, y: number, f: (x: number, y: number) => void) => { for (const dx of [-N, 0, N]) for (const dy of [-N, 0, N]) f(x + dx, y + dy) }
  g.fillStyle = '#600000'
  g.fillRect(0, 0, N, N)
  g.globalCompositeOperation = 'lighter'
  for (let i = 0; i < 46; i++) {
    const l = 26 + 34 * hasardEn(i, 1), h = l * (0.28 + 0.2 * hasardEn(i, 2))
    partout(hasardEn(i, 3) * N, hasardEn(i, 4) * N, (x, y) => {
      g.save()
      g.translate(x, y)
      g.scale(1, h / l)
      const d = g.createRadialGradient(0, 0, 0, 0, 0, l)
      d.addColorStop(0, 'rgba(120,0,0,1)')
      d.addColorStop(1, 'rgba(0,0,0,1)')
      g.fillStyle = d
      g.fillRect(-l, -l, 2 * l, 2 * l)
      g.restore()
    })
  }
  // les crêtes : des croissants effilés, en travers du vent
  g.fillStyle = '#00FF00'
  for (let i = 0; i < 26; i++) {
    const l = 9 + 15 * hasardEn(i, 5), h = 1.6 + 1.8 * hasardEn(i, 6), b = 2 + 4 * hasardEn(i, 7)
    partout(hasardEn(i, 8) * N, hasardEn(i, 9) * N, (x, y) => {
      g.beginPath()
      g.moveTo(x - l, y + b)
      g.quadraticCurveTo(x, y - b - h, x + l, y + b)
      g.quadraticCurveTo(x, y - b + h, x - l, y + b)
      g.fill()
    })
  }
  g.fillStyle = '#0000FF'
  for (let i = 0; i < 70; i++) {
    const r = 1.2 + 1.3 * hasardEn(i, 10)
    partout(hasardEn(i, 11) * N, hasardEn(i, 12) * N, (x, y) => { g.beginPath(); g.ellipse(x, y, r * 1.9, r * 0.8, 0, 0, Math.PI * 2); g.fill() })
  }
  const t = new CanvasTexture(c)
  t.wrapS = t.wrapT = RepeatWrapping
  t.anisotropy = 4
  return t
}

/** La mer autour du bateau, jusqu'à l'horizon : claire près de nous, plus profonde au loin (la couleur se fond d'un anneau à
 *  l'autre, sans bord). `avance` : le chemin fait vers les z négatifs (m). `reflet` : la côte qui se mire dans l'eau. */
export function monterMer(reflet?: Reflet): Mer {
  const groupe = new Group()
  const RAYONS = [0, 6, 14, 26, 42, 70, 700], PROFONDEUR = [0, 0.08, 0.3, 0.6, 0.85, 1, 1], TOURS = 48
  // (les deux bleus de la mer du quai, atelier/objets/quai_mer.py : c'est la même mer)
  const pres = new Color('#4E9CC2'), loin = new Color('#3F8BB5')
  const eau = new RingGeometry(0, 1, TOURS, RAYONS.length - 1), p = eau.getAttribute('position'), col = new Float32Array(p.count * 3)
  for (let i = 0; i < p.count; i++) {
    const k = Math.floor(i / (TOURS + 1)), a = ((i % (TOURS + 1)) / TOURS) * Math.PI * 2
    p.setXYZ(i, Math.cos(a) * RAYONS[k], Math.sin(a) * RAYONS[k], 0)
    pres.clone().lerp(loin, PROFONDEUR[k]).toArray(col, i * 3)
  }
  eau.setAttribute('color', new BufferAttribute(col, 3))
  eau.rotateX(-Math.PI / 2)
  const u = {
    vagues: { value: vagues() }, temps: { value: 0 }, avance: { value: 0 },
    clair: { value: new Color('#BFE3EF') }, ciel: { value: new Color('#A9D3EA') },
    // le soleil de src/rendu.ts, vu de dessus : les éclats sont de son côté
    soleil: { value: new Vector2(-2.6, 1.8).normalize() },
    profil: { value: null as DataTexture | null }, cote: { value: new Vector3() }, mire: { value: 0 }, large: { value: new Vector2(0, 1) },
    vert: { value: new Color('#4F7F4A') }, roche: { value: new Color('#A9A296') },
  }
  if (reflet) {
    const t = new DataTexture(Uint16Array.from(reflet.hauteurs, (h) => DataUtils.toHalfFloat(h)), reflet.hauteurs.length, 1, RedFormat, HalfFloatType)
    t.minFilter = t.magFilter = LinearFilter
    t.needsUpdate = true
    u.profil.value = t
    u.large.value.set(reflet.x0, reflet.x1 - reflet.x0)
  }
  const m = new MeshLambertMaterial({ vertexColors: true })
  m.customProgramCacheKey = () => `mer ${!!reflet}`
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u)
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vMer;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvMer = ( modelMatrix * vec4( transformed, 1.0 ) ).xyz;')
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vMer;
uniform sampler2D vagues; uniform float temps; uniform float avance; uniform vec3 clair; uniform vec3 ciel; uniform vec2 soleil;
${reflet ? 'uniform sampler2D profil; uniform vec3 cote; uniform vec2 large; uniform float mire; uniform vec3 vert; uniform vec3 roche;' : ''}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
	vec2 eau = vec2( vMer.x, vMer.z - avance );
	vec3 a = texture2D( vagues, eau * vec2( 0.105, 0.125 ) + temps * vec2( 0.006, 0.011 ) ).rgb;
	vec3 b = texture2D( vagues, mat2( 0.94, 0.34, -0.34, 0.94 ) * eau * 0.061 + temps * vec2( -0.009, 0.004 ) ).rgb;
	float houle = ( a.r + b.r ) * 0.5;
	vec3 vers = vMer - cameraPosition;
	float loin = length( vers );
	float haut = -vers.y / loin;                                  // 0 : vue rasante ; 1 : vue de dessus
	float rase = pow( 1.0 - clamp( haut, 0.0, 1.0 ), 4.0 );
	float tache = smoothstep( 0.50, 0.66, houle );
	diffuseColor.rgb *= 0.90 + 0.20 * tache;
	diffuseColor.rgb = mix( diffuseColor.rgb, ciel, rase * ( 0.10 + 0.30 * tache ) );
${reflet ? `
	float dz = vMer.z - cote.z;                                   // le bord de l'eau est devant nous, à dz
	if ( vers.z < 0.0 && dz > 0.0 ) {
		float pas = dz / -vers.z;
		float x = vMer.x + vers.x * pas + ( b.r - 0.5 ) * 1.6;
		float y = -vers.y * pas * ( 0.8 + 0.7 * houle );              // la hauteur que ce point de l'eau reflète
		float sommet = texture2D( profil, vec2( ( x - cote.x - large.x ) / large.y, 0.5 ) ).r;
		float dedans = smoothstep( 0.0, 0.5, sommet - y ) * exp( -y * 0.24 );
		diffuseColor.rgb = mix( diffuseColor.rgb, mix( vert, roche, smoothstep( 5.0, 9.0, y ) ), 0.55 * mire * dedans * ( 1.0 - 0.45 * tache ) );
	}
` : ''}
	float crete = a.g * smoothstep( 0.46, 0.62, b.r );
	float cote2 = max( 0.0, dot( normalize( vers.xz ), soleil ) );
	float eclat = a.b * smoothstep( 0.50, 0.64, b.r ) * ( 0.25 + 0.75 * cote2 * cote2 );
	diffuseColor.rgb = mix( diffuseColor.rgb, clair, 0.75 * crete );
	diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 1.0 ), eclat );`)
  }
  groupe.add(new Mesh(eau, m))
  return {
    groupe,
    image(t: number, avance = 0) {
      u.temps.value = t
      u.avance.value = avance
      if (!reflet) return
      u.mire.value = reflet.groupe.visible ? 1 : 0          // l'île cachée (au quai) ne se mire plus
      reflet.groupe.getWorldPosition(u.cote.value).z += reflet.z
    },
  }
}

// ─── Le rivage ───────────────────────────────────────────────────────────────

/** Les vagues qui se cassent : deux lignes d'écume festonnées par image (en travers : du large, en bas, à la plage). */
function deferlantes(): CanvasTexture {
  const c = document.createElement('canvas')
  c.width = N
  c.height = N
  const g = c.getContext('2d')!
  g.fillStyle = '#000'
  g.fillRect(0, 0, N, N)
  const bord = (x: number, k: number) => { const a = (x / N) * Math.PI * 2; return 9 * Math.sin(a * 2 + k) + 6 * Math.sin(a * 5 + 2 * k) + 3 * Math.sin(a * 11 + k * 3) }
  for (const [k, y0] of [[0, 60], [1.9, 188]]) for (let x = 0; x < N; x++) {
    const a = (x / N) * Math.PI * 2, y = y0 + bord(x, k), e = 15 + 9 * Math.sin(a * 3 + k * 2) + 5 * Math.sin(a * 7 + k)
    const d = g.createLinearGradient(0, y, 0, y + e * 2.6)            // un front net, une traîne qui s'efface vers le large
    d.addColorStop(0, '#FFF')
    d.addColorStop(0.35, '#DDD')
    d.addColorStop(1, '#000')
    g.fillStyle = d
    g.fillRect(x, y, 1, Math.max(4, e * 2.6))
  }
  const t = new CanvasTexture(c)
  t.wrapS = t.wrapT = RepeatWrapping
  t.anisotropy = 4
  return t
}

/** Un ruban le long d'une côte : à chaque point, une rangée de sommets de la plage vers le large ; `profil` : [distance, hauteur, opacité]. */
function ruban(cote: readonly Vector3[], ferme: boolean, profil: readonly (readonly [number, number, number])[], pas: number, couleur: string): BufferGeometry {
  const n = cote.length, r = profil.length, pos: number[] = [], uv: number[] = [], col: number[] = [], index: number[] = [], c = new Color(couleur)
  const fin = profil[r - 1][0]
  let l = 0, longueur = 0
  for (let i = 1; i < n + (ferme ? 1 : 0); i++) longueur += cote[i % n].distanceTo(cote[i - 1])
  const tours = Math.max(1, Math.round(longueur / pas)) / longueur          // un nombre entier d'images : une côte fermée n'a pas de couture
  const rangs = ferme ? n + 1 : n
  for (let i = 0; i < rangs; i++) {
    const p = cote[i % n], a = cote[ferme ? (i + n - 1) % n : Math.max(0, i - 1)], b = cote[ferme ? (i + 1) % n : Math.min(n - 1, i + 1)]
    if (i) l += p.distanceTo(cote[i - 1])
    const dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz) || 1
    const bout = ferme ? 1 : Math.min(1, i / 2, (n - 1 - i) / 2)
    profil.forEach(([e, h, o]) => { pos.push(p.x + (dz / d) * e, p.y + h, p.z - (dx / d) * e); uv.push(l * tours, -e / fin); col.push(c.r, c.g, c.b, o * bout) })
    if (i) for (let k = 0; k < r - 1; k++) { const q = (i - 1) * r + k; index.push(q, q + r, q + 1, q + 1, q + r, q + r + 1) }
  }
  const g = new BufferGeometry()
  g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3)).setAttribute('uv', new BufferAttribute(new Float32Array(uv), 2)).setAttribute('color', new BufferAttribute(new Float32Array(col), 4)).setIndex(index)
  g.setAttribute('normal', new BufferAttribute(new Float32Array(pos.length).map((_, i) => (i % 3 === 1 ? 1 : 0)), 3))
  return g
}

/** Le bord d'une île : des bouts de côte (dans un sens ou dans l'autre), en mètres du groupe ; `hauteur` : celle du sol. */
export function monterRivage(cotes: { points: Vector3[]; ferme: boolean }[], hauteur: (x: number, z: number) => number): { groupe: Group; image(t: number): void } {
  const groupe = new Group(), image = deferlantes(), mats: MeshLambertMaterial[] = []
  for (const { points, ferme } of cotes) {
    // de quel côté est le large ? Là où le sol est le plus bas (`ruban` va à droite du sens de la marche)
    let pente = 0
    for (let i = 1; i < points.length; i++) {
      const p = points[i - 1], q = points[i], d = q.distanceTo(p) || 1, x = (4 * (q.z - p.z)) / d, z = (-4 * (q.x - p.x)) / d
      pente += hauteur(p.x + x, p.z + z) - hauteur(p.x - x, p.z - z)
    }
    const cote = pente < 0 ? points : [...points].reverse()
    const fonds = new Mesh(ruban(cote, ferme, [[-2, 0, 0.75], [1, 0, 0.7], [7, 0, 0.35], [18, 0, 0]], 20, '#8FD3D2'), new MeshLambertMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: DoubleSide, forceSinglePass: true }))
    // La vague a un peu de hauteur : du bateau, au ras de l'eau, une écume à plat ne ferait pas un point à l'écran.
    const mat = new MeshLambertMaterial({ color: '#FFFFFF', vertexColors: true, alphaMap: image, transparent: true, depthWrite: false, side: DoubleSide, forceSinglePass: true })
    const vague = new Mesh(ruban(cote, ferme, [[-2, 0.7, 0], [-0.5, 0.8, 1], [1.5, 1.1, 1], [4.5, 0.6, 0.85], [9, 0.1, 0]], 26, '#FFFFFF'), mat)
    fonds.renderOrder = 1
    vague.renderOrder = 2
    mats.push(mat)
    groupe.add(fonds, vague)
  }
  return {
    groupe,
    image(t: number) {
      image.offset.y = -t * 0.055                  // les lignes avancent vers la plage
      mats.forEach((m, i) => { groupe.children[i * 2 + 1].position.y = 0.12 * Math.sin(t * 0.9 + i); m.opacity = 0.9 + 0.1 * Math.sin(t * 0.9 + i) })
    },
  }
}

// ─── Le sillage ──────────────────────────────────────────────────────────────

/** L'écume d'un bateau qui avance vers les x positifs de son repère. `demi` : la demi-largeur ; `proue`, `poupe` : ses bouts (x). */
export class Sillage {
  readonly groupe = new Group()
  private readonly eaux: Eau[]
  constructor({ proue, poupe, demi }: { proue: number; poupe: number; demi: number }) {
    const v = (x: number, z: number) => new Vector3(x, 0, z)
    const epaule = proue - demi
    const tour = [v(proue + 0.06, 0), v(epaule, demi), v(poupe, demi), v(poupe - 0.03, 0), v(poupe, -demi), v(epaule, -demi), v(proue + 0.06, 0)]
    const collier = new Eau(tour, { genre: 'ecume', largeur: 0.16, vitesse: 0.5, motif: 0.5, opacite: 0.9 })
    // les vagues de l'étrave : elles s'écartent en s'affinant
    const bras = [1, -1].map((s) => {
      const p = Array.from({ length: 14 }, (_, i) => { const k = i / 13; return v(proue - 0.15 - 4.6 * k, s * (0.12 + demi * Math.min(1, k * 5) + 1.25 * k)) })
      return new Eau(p, { genre: 'ecume', largeur: p.map((_, i) => 0.05 + 0.2 * Math.sin(Math.PI * Math.min(1, (i + 1) / 14))), vitesse: 0.6, motif: 0.6, opacite: 0.75 })
    })
    const queue = Array.from({ length: 14 }, (_, i) => v(poupe - 0.02 - i * 0.24, 0))
    const traine = new Eau(queue, { genre: 'ecume', largeur: queue.map((_, i) => 2 * demi * (0.95 - 0.92 * (i / 13) ** 1.5)), vitesse: 0.6, motif: 0.8, opacite: 0.6 })
    this.eaux = [collier, ...bras, traine]
    // l'ombre et le reflet de la coque : une tache sombre et douce tout autour
    const c = document.createElement('canvas')
    c.width = c.height = 64
    const g = c.getContext('2d')!, d = g.createRadialGradient(32, 32, 14, 32, 32, 32)
    d.addColorStop(0, '#FFF')
    d.addColorStop(1, '#000')
    g.fillStyle = d
    g.fillRect(0, 0, 64, 64)
    const l = proue - poupe
    const plan = new BufferGeometry()
    const X = l / 2 + 0.75, Z = demi + 0.75
    plan.setAttribute('position', new BufferAttribute(new Float32Array([-X, 0, -Z, X, 0, -Z, X, 0, Z, -X, 0, Z]), 3)).setAttribute('uv', new BufferAttribute(new Float32Array([0, 0, 1, 0, 1, 1, 0, 1]), 2))
      .setAttribute('normal', new BufferAttribute(new Float32Array([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0]), 3)).setIndex([0, 2, 1, 0, 3, 2])
    const ombre = new Mesh(plan, new MeshLambertMaterial({ color: '#1F5470', alphaMap: new CanvasTexture(c), transparent: true, opacity: 0.75, depthWrite: false }))
    ombre.position.set((proue + poupe) / 2, -0.008, 0)
    ombre.renderOrder = 1
    this.groupe.add(ombre, ...this.eaux.map((e) => e.mesh))
  }
  /** `force` : 0 à l'arrêt, 1 à pleine vitesse. */
  image(t: number, force: number): void {
    coulerTout(this.eaux, t)
    const [, a, b, traine] = this.eaux
    for (const e of [a, b, traine]) e.mesh.scale.x = 0.55 + 0.45 * force
  }
}
