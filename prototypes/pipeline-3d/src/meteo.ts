// Le temps qu'il fait (lot TA de la nuit de tempête, 21/12) : la nuit, les nuages, la pluie, le vent et ses
// rafales, les éclairs, et ce qui est mouillé après. Un seul réglage pour une page de dehors, quelle qu'elle soit :
// la page crée `new Meteo(R)` APRÈS avoir posé son ciel et sa brume (on les prend comme « temps clair »), dit ce
// qui plie au vent (`plierDecor`, ou `plier` pour un objet) et quelles eaux s'agitent (`agiter`), puis appelle
// `avancer(t)` à chaque image. Rien n'est propre à un lieu : la place et le quai s'en servent pareil.
//   - `regler('tempete')` (ou une partie : `{ pluie: 0.4 }`) : on y va en douceur (quelques secondes) ;
//   - les forces vont de 0 à 1 : nuit, nuages, pluie, vent, eclairs, mouille (ce qui reste mouillé le matin) ;
//   - `souffle` (vent avec ses rafales, de 0 à ~1,3) et `cap` (vers où il souffle) : pour ce que la page anime
//     elle-même (la girouette, un volet qui claque, un toit qui s'envole) ;
//   - la lumière de quelqu'un dans le noir est la lanterne (src/lanterne.ts, avec la pénombre commune).
// La pluie, le ciel et l'éclair sont dessinés ici (aucune image de l'atelier) ; la pluie est une seule liste de traits
// animée par la carte graphique autour de la caméra : le coût ne dépend pas de la taille du lieu.
import { tonner } from './ambiance'
import {
  AdditiveBlending, BackSide, BufferAttribute, BufferGeometry, CanvasTexture, Color, Fog, HemisphereLight, Line,
  LineBasicMaterial, LineSegments, Mesh, MeshBasicMaterial, MeshStandardMaterial, RepeatWrapping, ShaderMaterial,
  SphereGeometry, SRGBColorSpace, Vector3, Box3, type Material, type Object3D,
} from 'three'
import { CielEtoile } from './constellations'
import type { Eau } from './eau'
import type { Pose } from './decor'
import type { Rendu } from './rendu'

export interface Temps {
  /** 0 le jour, 1 la nuit noire (une lune derrière les nuages). */
  nuit: number
  /** Le ciel couvert (nuages qui défilent, plus de soleil franc). */
  nuages: number
  pluie: number
  /** Le vent de fond (les rafales s'y ajoutent). */
  vent: number
  /** Combien d'éclairs : 1 un toutes les 5 à 12 s. */
  eclairs: number
  /** Ce qui est mouillé (les matières brillent un peu) : reste après la pluie. */
  mouille: number
}
const ZERO: Temps = { nuit: 0, nuages: 0, pluie: 0, vent: 0, eclairs: 0, mouille: 0 }
/** Les temps tout faits. « matin » : le lendemain de la tempête, gris, calme et mouillé. */
export const TEMPS: Record<string, Temps> = {
  jour: { ...ZERO },
  gris: { nuit: 0.15, nuages: 0.85, pluie: 0.35, vent: 0.35, eclairs: 0, mouille: 0.6 },
  nuit: { nuit: 1, nuages: 0.3, pluie: 0, vent: 0.12, eclairs: 0, mouille: 0 },
  tempete: { nuit: 1, nuages: 1, pluie: 1, vent: 1, eclairs: 1, mouille: 1 },
  matin: { nuit: 0, nuages: 0.5, pluie: 0, vent: 0.15, eclairs: 0, mouille: 0.7 },
}
const CLES = Object.keys(ZERO) as (keyof Temps)[]

/** Ce qui plie au vent, par objet de l'atelier : sa souplesse (1 un arbre feuillu), et s'il pend (le bas bouge). */
export const SOUPLE: Record<string, { s: number; pend?: boolean }> = {
  village_arbre: { s: 1 }, rue_tilleul: { s: 0.8 }, arbre_sapin: { s: 0.55 }, hutte_saule: { s: 1.2 }, hutte_bouleau: { s: 1 },
  hutte_sapin: { s: 0.55 }, hutte_roseaux: { s: 2.2 }, hutte_fougere: { s: 1.6 }, hutte_buisson: { s: 0.8 }, hutte_fleurs: { s: 2 },
  quai_filet: { s: 1, pend: true }, quai_filet_lettre: { s: 0.6, pend: true }, poste_plante: { s: 0.6 },
}

const lisse = (x: number) => { const u = Math.min(1, Math.max(0, x)); return u * u * (3 - 2 * u) }
function hasard(graine: number): () => number {
  let s = graine >>> 0
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296)
}

type Lumiere = Object3D & { isLight?: boolean; isDirectionalLight?: boolean; intensity: number; color: Color; groundColor?: Color }
interface Pli { uPli: { value: Vector3 }; uBas: { value: number }; uHaut: { value: number }; uPend: { value: number }; uTemps: { value: number } }

// ─── Le ciel : une coupole de nuages qui défilent, toujours derrière tout ─────────────────────────
function cielNuages(): HTMLCanvasElement {
  const W = 512, H = 256
  const c = document.createElement('canvas')
  c.width = W
  c.height = H
  const g = c.getContext('2d')!
  const r = hasard(71)
  g.clearRect(0, 0, W, H)
  // des boules floues claires, serrées en haut de l'image (le haut du ciel), qui s'effacent vers l'horizon
  for (let i = 0; i < 260; i++) {
    const y = Math.pow(r(), 1.6) * H * 0.62, x = r() * W, rr = 14 + r() * 46
    const a = 0.1 + 0.22 * (1 - y / (H * 0.62))
    for (const dx of [-W, 0, W]) {
      const gr = g.createRadialGradient(x + dx, y, 0, x + dx, y, rr)
      gr.addColorStop(0, `rgba(255,255,255,${a})`)
      gr.addColorStop(1, 'rgba(255,255,255,0)')
      g.fillStyle = gr
      g.beginPath(); g.ellipse(x + dx, y, rr * 1.8, rr, 0, 0, Math.PI * 2); g.fill()
    }
  }
  // un voile qui couvre tout le haut, pour un ciel bouché
  const v = g.createLinearGradient(0, 0, 0, H)
  v.addColorStop(0, 'rgba(255,255,255,0.55)')
  v.addColorStop(0.55, 'rgba(255,255,255,0.25)')
  v.addColorStop(0.75, 'rgba(255,255,255,0)')
  g.fillStyle = v
  g.fillRect(0, 0, W, H)
  return c
}

// ─── La pluie : des traits qui tombent dans une boîte qui suit la caméra ───────────────────────────
const PLUIE_VS = /* glsl */ `
attribute vec4 graine;
attribute float bout;
uniform vec3 uCentre, uTaille, uDecal, uSens;
uniform float uForce, uLong;
varying float vAlpha;
void main() {
  vec3 base = uCentre - uTaille * 0.5;
  vec3 p = base + mod(graine.xyz * uTaille + uDecal - base, uTaille);
  p -= uSens * uLong * bout * (0.6 + 0.8 * graine.w);
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  float d = length(mv.xyz);
  vAlpha = (1.0 - smoothstep(uTaille.x * 0.22, uTaille.x * 0.5, d)) * smoothstep(0.25, 1.0, d) * (1.0 - 0.6 * bout);
  // une goutte de plus à chaque cran de force : les autres sont envoyées hors de l'écran
  gl_Position = graine.w > uForce ? vec4(2.0, 2.0, 2.0, 1.0) : projectionMatrix * mv;
}`
const PLUIE_FS = /* glsl */ `
uniform vec3 uCouleur;
uniform float uOpacite;
varying float vAlpha;
void main() { gl_FragColor = vec4(uCouleur, uOpacite * vAlpha); }`

export class Meteo {
  /** Le temps vers lequel on va, et celui de maintenant. */
  readonly cible: Temps = { ...ZERO }
  readonly actuel: Temps = { ...ZERO }
  /** Le vent avec ses rafales (0 à ~1,3) et vers où il souffle (radians autour de y, 0 : vers -z). */
  souffle = 0
  cap: number
  /** L'éclair en cours (0 à 1) : la page peut s'en servir (un animal qui sursaute). */
  eclat = 0
  /** Combien de secondes pour changer de temps. */
  duree = 3

  private readonly fond: Color
  private readonly brume: { pres: number; loin: number } | null
  private readonly lumieres: { l: Lumiere; force: number; couleur: Color; sol?: Color }[] = []
  private readonly ciel: Mesh<SphereGeometry, MeshBasicMaterial>
  private readonly etoiles: CielEtoile
  private readonly pluie: LineSegments<BufferGeometry, ShaderMaterial>
  private readonly flash: HemisphereLight
  private readonly zigzag: Line<BufferGeometry, LineBasicMaterial>
  private readonly plis: { o: Object3D; u: Pli; s: number }[] = []
  private readonly eaux: { e: Eau; couleur: Color; opacite: number }[] = []
  private matieres: { m: MeshStandardMaterial; rugosite: number; couleur: Color }[] | null = null
  private mouilleVu = -1
  private readonly decal = new Vector3()
  private prochain = 4
  private eclair = -99
  private avant = -1
  private readonly r = hasard(97)
  private readonly sens = new Vector3()

  /** `lueur` : de combien la nuit est moins noire ici (0 à 0,3 ; lot CR3 : la nuit de tempête jouée, « un peu moins noire »). */
  private readonly lueur: number
  constructor(readonly R: Rendu, o: { cap?: number; gouttes?: number; lueur?: number } = {}) {
    this.lueur = o.lueur ?? 0
    const m = R.monde
    this.cap = o.cap ?? 0.6
    this.fond = (m.background as Color)?.isColor ? (m.background as Color).clone() : new Color('#CFE7F3')
    this.brume = m.fog && (m.fog as Fog).isFog ? { pres: (m.fog as Fog).near, loin: (m.fog as Fog).far } : null
    m.traverse((x) => {
      const l = x as Lumiere
      if (l.isLight && l.parent === m) this.lumieres.push({ l, force: l.intensity, couleur: l.color.clone(), sol: l.groundColor?.clone() })
    })
    // Le ciel : juste en deçà du bout de la vue (le plus loin de tout : les transparences le dessinent en premier).
    const rayon = R.camera.far * 0.9
    const carte = new CanvasTexture(cielNuages())
    carte.wrapS = RepeatWrapping
    carte.colorSpace = SRGBColorSpace
    this.ciel = new Mesh(new SphereGeometry(rayon, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), new MeshBasicMaterial({ map: carte, side: BackSide, transparent: true, opacity: 0, fog: false, depthWrite: false }))
    this.ciel.renderOrder = -10
    this.ciel.frustumCulled = false
    this.ciel.visible = false
    m.add(this.ciel)
    this.etoiles = new CielEtoile(m, R.camera)
    // La pluie : N gouttes, deux points chacune (la tête, la queue).
    const N = o.gouttes ?? 7000
    const graine = new Float32Array(N * 2 * 4), bout = new Float32Array(N * 2)
    const r = hasard(5)
    for (let i = 0; i < N; i++) {
      const g = [r(), r(), r(), r()]
      graine.set(g, i * 8)
      graine.set(g, i * 8 + 4)
      bout[i * 2 + 1] = 1
    }
    const geo = new BufferGeometry()
    geo.setAttribute('position', new BufferAttribute(new Float32Array(N * 2 * 3), 3))
    geo.setAttribute('graine', new BufferAttribute(graine, 4))
    geo.setAttribute('bout', new BufferAttribute(bout, 1))
    this.pluie = new LineSegments(geo, new ShaderMaterial({
      vertexShader: PLUIE_VS, fragmentShader: PLUIE_FS, transparent: true, depthWrite: false,
      uniforms: {
        uCentre: { value: new Vector3() }, uTaille: { value: new Vector3(26, 16, 26) }, uDecal: { value: this.decal }, uSens: { value: this.sens },
        uForce: { value: 0 }, uLong: { value: 0.42 }, uCouleur: { value: new Color('#C9D8EA') }, uOpacite: { value: 0.5 },
      },
    }))
    this.pluie.frustumCulled = false
    this.pluie.renderOrder = 3
    this.pluie.visible = false
    m.add(this.pluie)
    // L'éclair : une lumière de ciel qui s'allume d'un coup, et un trait brisé au loin.
    this.flash = new HemisphereLight('#E4ECFF', '#5A6378', 0)
    m.add(this.flash)
    this.zigzag = new Line(new BufferGeometry(), new LineBasicMaterial({ color: '#F4F7FF', fog: false, transparent: true, blending: AdditiveBlending, depthWrite: false }))
    this.zigzag.frustumCulled = false
    this.zigzag.visible = false
    m.add(this.zigzag)
  }

  /** Le temps vers lequel aller : un nom (TEMPS) ou quelques forces. `tout de suite` : sans transition. */
  regler(t: keyof typeof TEMPS | Partial<Temps>, toutDeSuite = false): void {
    Object.assign(this.cible, typeof t === 'string' ? TEMPS[t] : t)
    if (toutDeSuite) Object.assign(this.actuel, this.cible)
  }

  /** Un éclair à la prochaine image (une page qui veut le montrer, une capture). */
  foudre(): void { this.prochain = -1 }

  /** Ce qui plie au vent : un objet entier (un arbre), de souplesse `s` ; `pend` : accroché par le haut (un filet). */
  plier(o: Object3D, s = 1, pend = false): void {
    o.updateWorldMatrix(true, true)
    const b = new Box3().setFromObject(o)
    if (b.isEmpty()) return
    const u: Pli = { uPli: { value: new Vector3() }, uBas: { value: b.min.y }, uHaut: { value: Math.max(0.05, b.max.y - b.min.y) }, uPend: { value: pend ? 1 : 0 }, uTemps: { value: 0 } }
    o.traverse((x) => {
      const mesh = x as Mesh
      if (!mesh.isMesh) return
      for (const mat of [mesh.material].flat() as Material[]) {
        mat.onBeforeCompile = (sh) => {
          Object.assign(sh.uniforms, u)
          sh.vertexShader = 'uniform vec3 uPli;\nuniform float uBas, uHaut, uPend, uTemps;\n' + sh.vertexShader.replace('#include <project_vertex>', /* glsl */ `
            vec4 wpos = modelMatrix * vec4(transformed, 1.0);
            float hh = clamp((wpos.y - uBas) / uHaut, 0.0, 1.0);
            hh = uPend > 0.5 ? 1.0 - hh : hh;
            float frisson = 0.22 * sin(uTemps * 7.0 + wpos.x * 2.1 + wpos.z * 1.7) + 0.12 * sin(uTemps * 13.0 + wpos.y * 3.0);
            wpos.xyz += uPli * (1.0 + frisson) * hh * hh;
            vec4 mvPosition = viewMatrix * wpos;
            gl_Position = projectionMatrix * mvPosition;`)
        }
        mat.customProgramCacheKey = () => 'meteo-pli'
        mat.needsUpdate = true
      }
    })
    this.plis.push({ o, u, s })
  }

  /** Plie tout ce qui doit plier dans un décor posé (src/decor.ts), d'après la table SOUPLE. */
  plierDecor(poses: Pose[]): void {
    for (const p of poses) { const x = SOUPLE[p.d.objet]; if (x) this.plier(p.o.racine, x.s * (p.d.echelle ?? 1), x.pend) }
  }

  /** Les eaux (src/eau.ts) que le vent agite : elles coulent plus vite et s'assombrissent. */
  agiter(eaux: Eau[]): void {
    for (const e of eaux) {
      const m = e.mesh.material as MeshStandardMaterial
      this.eaux.push({ e, couleur: m.color.clone(), opacite: m.opacity })
    }
  }

  /** Relève les matières du lieu (pour les mouiller) : à rappeler si la page en ajoute après coup. */
  relever(): void {
    this.matieres = []
    const vu = new Set<Material>()
    this.R.monde.traverse((x) => {
      for (const m of [(x as Mesh).material ?? []].flat() as MeshStandardMaterial[]) {
        if (!m.isMeshStandardMaterial || vu.has(m) || m.transparent) continue
        vu.add(m)
        this.matieres!.push({ m, rugosite: m.roughness, couleur: m.color.clone() })
      }
    })
    this.mouilleVu = -1
  }

  /** À chaque image (t : l'horloge de la page, en secondes). */
  avancer(t: number): void {
    const dt = this.avant < 0 ? 0 : Math.min(0.1, Math.max(0, t - this.avant))
    this.avant = t
    const A = this.actuel, C = this.cible
    const k = dt <= 0 ? 0 : Math.min(1, dt / Math.max(0.01, this.duree))
    for (const c of CLES) A[c] += Math.sign(C[c] - A[c]) * Math.min(Math.abs(C[c] - A[c]), k)

    // Le vent : un fond, des rafales qui viennent et repartent (des sinus lents qui s'additionnent), le cap qui hésite.
    const rafale = lisse(0.5 + 0.5 * Math.sin(t * 0.37) * Math.sin(t * 0.83 + 1.1) + 0.35 * Math.sin(t * 1.9 + 0.4))
    this.souffle = A.vent * (0.55 + 0.75 * rafale)
    const cap = this.cap + 0.18 * Math.sin(t * 0.21) * A.vent
    const vx = Math.sin(cap), vz = -Math.cos(cap)

    // Les éclairs : de loin en loin, un double coup de lumière, et le trait au loin.
    if ((A.eclairs > 0.05 && t >= this.prochain) || this.prochain < 0) {
      this.eclair = t
      this.prochain = t + (5 + this.r() * 7) / Math.max(0.2, A.eclairs)
      this.tracerEclair()
      tonner()
    } else if (A.eclairs <= 0.05 && this.prochain >= 0) this.prochain = Math.max(this.prochain, t + 2)
    const e = t - this.eclair
    this.eclat = e < 0 || e > 0.9 ? 0 : Math.max(Math.exp(-e * 14), e > 0.16 ? 0.85 * Math.exp(-(e - 0.16) * 6) : 0) * Math.min(1, Math.max(0.6, A.eclairs * 1.5))
    this.flash.intensity = this.eclat * 1.6
    this.zigzag.visible = this.eclat > 0.25
    this.zigzag.material.opacity = Math.min(1, this.eclat * 1.4)

    // La lumière : le soleil se cache (nuages), la nuit tombe (tout baisse et bleuit, la lune reste un peu).
    const nuit = A.nuit, couvert = A.nuages
    const LUNE = new Color('#8EA4D6'), SOL = new Color('#2A2F3A')
    for (const x of this.lumieres) {
      const soleil = !!x.l.isDirectionalLight
      const jour = 1 - couvert * (soleil ? 0.55 : 0.15)
      const noir = 1 - nuit * ((soleil ? 0.86 : 0.66) - this.lueur)
      x.l.intensity = x.force * jour * noir
      x.l.color.copy(x.couleur).lerp(LUNE, nuit * 0.8)
      if (x.sol && x.l.groundColor) x.l.groundColor.copy(x.sol).lerp(SOL, nuit * 0.8)
    }
    const fond = this.fond.clone().lerp(new Color('#97A3AF'), couvert * 0.8).lerp(new Color('#0E1524'), nuit).lerp(new Color('#7D8DB3'), this.eclat * 0.6)
    const m = this.R.monde
    m.background = fond
    if (this.brume) {
      const f = m.fog as Fog | null
      const loin = this.brume.loin * (1 - 0.2 * A.pluie)          // le fond (collines, montagne) reste visible
      if (f && f.isFog) { f.color.copy(fond); f.near = this.brume.pres * (1 - 0.35 * A.pluie); f.far = Math.max(f.near + 4, loin) }
    }

    // Le ciel couvert : les nuages défilent avec le vent, gris le jour, presque noirs la nuit, blancs à l'éclair.
    const cam = this.R.camera.position
    this.ciel.visible = couvert > 0.01
    this.ciel.position.copy(cam)
    this.ciel.material.opacity = couvert
    this.ciel.material.color.set('#C3CAD3').lerp(new Color('#2B3345'), nuit).lerp(new Color('#E6ECFF'), this.eclat)
    // Les étoiles : la nuit, quand les nuages les laissent voir (jamais sous la tempête).
    this.etoiles.image(dt, nuit * Math.max(0, 1 - couvert * 1.2))
    const carte = this.ciel.material.map!
    carte.offset.x = (carte.offset.x + dt * (0.002 + 0.012 * this.souffle)) % 1

    // La pluie : elle tombe, couchée par le vent ; plus il pleut, plus il y a de gouttes.
    const P = this.pluie, u = P.material.uniforms
    P.visible = A.pluie > 0.01
    if (P.visible) {
      const chute = 9, cote = 1.2 + 5.5 * this.souffle
      this.decal.x += vx * cote * dt
      this.decal.z += vz * cote * dt
      this.decal.y -= chute * dt
      this.sens.set(vx * cote, -chute, vz * cote).normalize()
      u.uCentre.value.copy(cam)
      u.uForce.value = A.pluie
      u.uOpacite.value = 0.32 + 0.25 * nuit + 0.3 * this.eclat
    }

    // Ce qui plie : dans le sens du vent, à proportion du souffle et de la hauteur de l'objet.
    for (const p of this.plis) {
      const amp = 0.09 * p.s * p.u.uHaut.value * this.souffle
      p.u.uPli.value.set(vx * amp, -0.15 * amp, vz * amp)
      p.u.uTemps.value = t * (0.5 + this.souffle)
    }
    // L'eau : plus vive et plus sombre sous le vent, plus noire la nuit.
    const agite = Math.min(1, A.vent * 0.6 + A.pluie * 0.4)
    for (const x of this.eaux) {
      x.e.agite = agite
      const mat = x.e.mesh.material as MeshStandardMaterial
      mat.color.copy(x.couleur).lerp(new Color('#6F7C8A'), agite * 0.6).multiplyScalar(1 - 0.3 * nuit)
    }
    // Mouillé : les matières brillent un peu (seulement quand ça change, c'est une boucle sur tout le lieu).
    const mo = Math.round(A.mouille * 20) / 20
    if (mo !== this.mouilleVu) {
      if (!this.matieres) this.relever()
      this.mouilleVu = mo
      // mouillé : plus sombre et plus brillant (une pierre mouillée fonce)
      for (const x of this.matieres!) { x.m.roughness = x.rugosite * (1 - 0.4 * mo); x.m.color.copy(x.couleur).multiplyScalar(1 - 0.18 * mo) }
    }
  }

  /** Un trait brisé, au loin, quelque part devant la caméra (pas toujours au même endroit). */
  private tracerEclair(): void {
    const cam = this.R.camera, loin = cam.far * 0.6
    const avant = new Vector3()
    cam.getWorldDirection(avant)
    const a = Math.atan2(avant.x, -avant.z) + (this.r() - 0.5) * 1.4
    const x0 = cam.position.x + Math.sin(a) * loin, z0 = cam.position.z - Math.cos(a) * loin
    const pts: number[] = []
    let x = x0, y = loin * 0.55, z = z0
    for (let i = 0; i < 9; i++) {
      pts.push(x, y, z)
      y -= loin * 0.07
      x += (this.r() - 0.5) * loin * 0.06
      z += (this.r() - 0.5) * loin * 0.03
    }
    const g = this.zigzag.geometry
    g.setAttribute('position', new BufferAttribute(new Float32Array(pts), 3))
    g.computeBoundingSphere()
  }
}
