// Avancer à l'écho dans le noir (22/12, déplacement demandé par Jérémie : joli et amusant). Commun : rien de propre aux
// grottes ici ; la page dit où sonne la clochette et qui la lumière garde visible.
//   - `Echo` : le noir se referme autour de quelqu'un (un halo de `halo` mètres), et chaque tintement (`sonner`) lance une
//     onde de lumière qui court sur la roche, la dessine un instant et la laisse scintiller avant de s'éteindre. Tout se
//     fait dans les matières (une seule retouche du dessin, partagée) : aucune lampe de plus, donc rien à recalculer ;
//   - `tinter` : le son de la cloche (fabriqué, aucun fichier), à gauche ou à droite, puis son écho qui s'éloigne ;
//   - `clochette` : l'objet, à tenir dans une main.
import { Color, DoubleSide, Group, LatheGeometry, Mesh, MeshStandardMaterial, SphereGeometry, Vector2, Vector3, Vector4, type Material, type Object3D } from 'three'
import { sortie } from './reglages-parent'

const ONDES = 4
/** La vitesse de l'onde sur la roche (m/s) : assez lente pour qu'on la voie partir de la clochette. */
const VITESSE = 4.2

const TETE = /* glsl */ `
varying vec3 vEcho;
uniform float uNoir, uHalo;
uniform vec3 uQui;
uniform vec4 uOndes[${ONDES}];
uniform float uForces[${ONDES}];
float hasardEcho(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
vec3 lueurEcho(vec3 couleur, vec3 n) {
  vec3 s = vec3(0.0);
  float clair = 0.35 + 0.65 * dot(couleur, vec3(0.3, 0.6, 0.1));
  for (int i = 0; i < ${ONDES}; i++) {
    vec3 v = uOndes[i].xyz - vEcho;
    float d = length(v), a = uOndes[i].w - d / ${VITESSE.toFixed(1)};
    if (uForces[i] <= 0.0 || a < 0.0) continue;
    float face = 0.3 + 0.7 * abs(dot(n, normalize((viewMatrix * vec4(v, 0.0)).xyz)));
    float front = exp(-a * a * 130.0), traine = exp(-a * 0.75);
    vec3 teinte = mix(vec3(0.16, 0.42, 0.62), vec3(0.36, 0.24, 0.62), 0.5 + 0.5 * sin(d * 1.7));
    float grain = hasardEcho(floor(vEcho * 60.0));
    float etoile = step(0.988, grain) * (0.5 + 0.5 * sin(a * 9.0 + grain * 900.0));
    s += uForces[i] / (1.0 + d * 0.22) * (front * vec3(0.75, 0.95, 1.0) * 0.7 + traine * (teinte * face * mix(vec3(clair), couleur * 2.4, 0.55) * 2.0 + etoile * vec3(1.3, 1.4, 1.5)));
  }
  return s;
}
`

export class Echo {
  /** Le rayon du halo autour de `qui` (m). Il grandit quand on a moins peur. */
  halo = 1.5
  private noirVise = 0
  private rang = 0
  private readonly u = {
    uNoir: { value: 0 }, uHalo: { value: 1.5 }, uQui: { value: new Vector3() },
    uOndes: { value: Array.from({ length: ONDES }, () => new Vector4(0, 0, 0, 99)) }, uForces: { value: new Array<number>(ONDES).fill(0) },
  }
  private readonly faites = new Set<Material>()
  private readonly plusTard: { dans: number; p: Vector3; force: number }[] = []

  constructor(readonly qui: Object3D) {}

  /** Les matières sous `racine` connaissent le noir et l'écho. Sans noir ni onde, elles se dessinent comme avant. */
  brancher(racine: Object3D): void {
    racine.traverse((o) => {
      const m = (o as Mesh).material
      for (const x of Array.isArray(m) ? m : m ? [m] : []) this.matiere(x)
    })
  }
  private matiere(m: Material): void {
    const t = m as Material & { isMeshStandardMaterial?: boolean; isMeshBasicMaterial?: boolean }
    if (this.faites.has(m) || !(t.isMeshStandardMaterial || t.isMeshBasicMaterial)) return
    this.faites.add(m)
    const avant = m.onBeforeCompile, cle = m.customProgramCacheKey
    m.onBeforeCompile = (s, r) => {
      avant.call(m, s, r)
      Object.assign(s.uniforms, this.u)
      s.vertexShader = 'varying vec3 vEcho;\n' + s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\nvEcho = (modelMatrix * vec4(transformed, 1.0)).xyz;')
      const paroi = (m as MeshStandardMaterial).vertexColors                     // le tunnel reste entier ; une stalactite au ras de la caméra s'efface
      const n = t.isMeshStandardMaterial ? 'normal' : 'vec3(0.0, 0.0, 1.0)'
      s.fragmentShader = TETE + s.fragmentShader.replace('#include <opaque_fragment>', `
        ${paroi ? '' : 'if (distance(vEcho, cameraPosition) < 1.25 * uNoir) discard;'}
        outgoingLight *= mix(1.0, 0.015 + 0.985 * (1.0 - smoothstep(uHalo * 0.35, uHalo, distance(vEcho, uQui))), uNoir);
        outgoingLight += lueurEcho(diffuseColor.rgb, ${n});
        #include <opaque_fragment>`)
    }
    m.customProgramCacheKey = () => cle.call(m) + '|echo' + ((m as MeshStandardMaterial).vertexColors ? 'P' : '')
    m.needsUpdate = true
  }

  /** Le noir tombe (ou se lève), en une seconde environ ; `net` : tout de suite. */
  noir(oui: boolean, net = false): void { this.noirVise = oui ? 1 : 0; if (net) this.u.uNoir.value = this.noirVise }

  /** Un tintement en `p` : l'onde part de là ; `retour` : plus tard, une onde plus faible revient de cet endroit. */
  sonner(p: Vector3, retour?: Vector3): void {
    this.onde(p, 1)
    if (retour) this.plusTard.push({ dans: 0.9, p: retour.clone(), force: 0.35 })
  }
  private onde(p: Vector3, force: number): void {
    const i = this.rang++ % ONDES
    this.u.uOndes.value[i].set(p.x, p.y, p.z, 0)
    this.u.uForces.value[i] = force
  }
  /** Depuis quand l'onde la plus récente a passé `p` (s) ; négatif : pas encore, ou aucune. */
  passee(p: Vector3): number {
    let a = Infinity
    this.u.uOndes.value.forEach((o, i) => { if (this.u.uForces.value[i] > 0) { const x = o.w - Math.hypot(o.x - p.x, o.y - p.y, o.z - p.z) / VITESSE; if (x >= 0) a = Math.min(a, x) } })
    return a === Infinity ? -1 : a
  }

  image(dt: number): void {
    const u = this.u
    u.uNoir.value += Math.sign(this.noirVise - u.uNoir.value) * Math.min(Math.abs(this.noirVise - u.uNoir.value), dt / 1.2)
    u.uHalo.value += (this.halo - u.uHalo.value) * Math.min(1, dt * 1.5)
    this.qui.getWorldPosition(u.uQui.value).y += 0.45
    u.uOndes.value.forEach((o, i) => { o.w += dt; if (o.w > 8) u.uForces.value[i] = 0 })
    for (const x of this.plusTard) x.dans -= dt
    for (const x of this.plusTard.filter((y) => y.dans <= 0)) { this.onde(x.p, x.force); this.plusTard.splice(this.plusTard.indexOf(x), 1) }
  }
}

// ─── Le son ──────────────────────────────────────────────────────────────────────────────────────
let ctx: AudioContext | null = null
/** Une cloche : `note` sa hauteur (Hz ; 300 : la grosse cloche, 1250 : la clochette), `cote` de -1 (gauche) à 1 (droite),
 *  `fort` de 0 à 1, `echos` combien de fois la grotte répond. Sans son permis, elle se tait. */
export function tinter(note = 1250, cote = 0, fort = 1, echos = 3): void {
  try {
    ctx ??= new AudioContext()
    if (ctx.state === 'suspended') void ctx.resume()
    const c = ctx, t0 = c.currentTime
    const longueur = note < 600 ? 2.6 : 1.3
    for (let e = 0; e <= echos; e++) {
      const t = t0 + e * 0.38, vol = 0.09 * fort * 0.42 ** e
      const pan = c.createStereoPanner(), sourd = c.createBiquadFilter()
      pan.pan.value = Math.max(-1, Math.min(1, cote * (e % 2 ? -0.5 : 1)))      // l'écho revient de l'autre paroi
      sourd.type = 'lowpass'
      sourd.frequency.value = 9000 / (1 + e * 1.6)
      sourd.connect(pan).connect(sortie(c))
      // les partiels d'une cloche : pas des multiples justes, les plus aigus s'éteignent les premiers
      for (const [k, v, d] of [[1, 1, 1], [2.0, 0.55, 0.7], [2.76, 0.4, 0.5], [5.4, 0.18, 0.25]] as const) {
        const o = c.createOscillator(), g = c.createGain()
        o.frequency.value = note * k
        g.gain.setValueAtTime(0, t)
        g.gain.linearRampToValueAtTime(vol * v, t + 0.006)
        g.gain.exponentialRampToValueAtTime(0.0001, t + longueur * d)
        o.connect(g).connect(sourd)
        o.start(t)
        o.stop(t + longueur * d + 0.05)
      }
    }
  } catch { /* pas de son */ }
}

// ─── La clochette ────────────────────────────────────────────────────────────────────────────────
/** Une petite clochette dorée à manche de bois, l'anneau du manche à l'origine (dans la main), la jupe en bas. */
export function clochette(): Group {
  const g = new Group()
  const or = new MeshStandardMaterial({ color: new Color('#E2B04A'), roughness: 0.35, metalness: 0.2, side: DoubleSide })
  const profil = [[0.004, 0], [0.018, -0.004], [0.026, -0.02], [0.03, -0.045], [0.043, -0.066]].map(([x, y]) => new Vector2(x, y))
  const jupe = new Mesh(new LatheGeometry(profil, 14), or)
  jupe.position.y = -0.035
  const manche = new Mesh(new LatheGeometry([[0, 0.03], [0.011, 0.025], [0.008, 0], [0.011, -0.036], [0, -0.037]].map(([x, y]) => new Vector2(x, y)), 8), new MeshStandardMaterial({ color: '#7A4E2C', roughness: 0.8 }))
  const battant = new Mesh(new SphereGeometry(0.009, 8, 6), or)
  battant.position.y = -0.1
  g.add(jupe, manche, battant)
  return g
}
