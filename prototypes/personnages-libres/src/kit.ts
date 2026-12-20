// Formes et matières de base : tout est fait de volumes simples et doux.
import {
  BoxGeometry, BufferAttribute, BufferGeometry, CanvasTexture, CapsuleGeometry, Color, ConeGeometry, CylinderGeometry, DoubleSide,
  Group, Matrix4, Mesh, MeshStandardMaterial, Object3D, RepeatWrapping, SphereGeometry, SRGBColorSpace, TorusGeometry, Vector3,
} from 'three'
import { aim, clamp, lerp } from './mathx'

const cache = new Map<string, MeshStandardMaterial>()
/** Une matière mate, comme de la pâte à modeler. */
export function mat(color: string, rough = 0.82): MeshStandardMaterial {
  const key = `${color}|${rough}`
  let m = cache.get(key)
  if (!m) {
    m = new MeshStandardMaterial({ color: new Color(color), roughness: rough, metalness: 0 })
    cache.set(key, m)
  }
  return m
}

export function glow(color: string, strength = 1): MeshStandardMaterial {
  return new MeshStandardMaterial({ color: new Color(color), emissive: new Color(color), emissiveIntensity: strength, roughness: 0.6 })
}

/** Une texture dessinée à la main dans un canevas. */
export function paint(w: number, h: number, draw: (c: CanvasRenderingContext2D) => void, repeatX = 1, repeatY = 1): CanvasTexture {
  const cv = document.createElement('canvas')
  cv.width = w
  cv.height = h
  draw(cv.getContext('2d')!)
  const t = new CanvasTexture(cv)
  t.colorSpace = SRGBColorSpace
  t.wrapS = t.wrapT = RepeatWrapping
  t.repeat.set(repeatX, repeatY)
  t.anisotropy = 4
  return t
}

export function textured(tex: CanvasTexture, rough = 0.85, double = false): MeshStandardMaterial {
  return new MeshStandardMaterial({ map: tex, roughness: rough, metalness: 0, side: double ? DoubleSide : undefined })
}

type M = MeshStandardMaterial

// La finesse des formes : 1 pour le film, moins pour un appareil modeste (moins de facettes).
let DETAIL = 1
export function setDetail(k: number): void {
  DETAIL = k
}
const q = (n: number, min = 6) => Math.max(min, Math.round(n * DETAIL))

/** Une boule, éventuellement aplatie. */
export function ball(m: M, rx: number, ry = rx, rz = rx, x = 0, y = 0, z = 0, seg = 28): Mesh {
  const g = new Mesh(new SphereGeometry(1, q(seg, 8), q(Math.max(12, Math.round(seg * 0.7)), 6)), m)
  g.scale.set(rx, ry, rz)
  g.position.set(x, y, z)
  // Chaque forme simple dit quel volume elle occupe : c'est ce que relit le contrôle des traversées.
  g.userData.vol = { k: 'e', r: [1, 1, 1] }
  return g
}

/** Un boudin qui part de l'origine et monte le long de Y : la forme des bras et des jambes. */
export function limb(m: M, radius: number, length: number, radiusEnd = radius): Mesh {
  let geo: BufferGeometry
  if (Math.abs(radiusEnd - radius) < 1e-4) {
    geo = new CapsuleGeometry(radius, length, q(8, 4), q(18, 8))
    geo.translate(0, length / 2, 0)
  } else {
    geo = new CylinderGeometry(radiusEnd, radius, length, q(18, 8), 1)
    geo.translate(0, length / 2, 0)
  }
  const g = new Mesh(geo, m)
  if (Math.abs(radiusEnd - radius) >= 1e-4) {
    g.add(ball(m, radius, radius, radius, 0, 0, 0, 16), ball(m, radiusEnd, radiusEnd, radiusEnd, 0, length, 0, 16))
    for (const c of g.children) delete c.userData.vol
  }
  g.userData.vol = { k: 'c', r: (radius + radiusEnd) / 2, len: length }
  return g
}

export function cone(m: M, radius: number, height: number, seg = 18): Mesh {
  const geo = new ConeGeometry(radius, height, q(seg, 8))
  geo.translate(0, height / 2, 0)
  const g = new Mesh(geo, m)
  g.userData.vol = { k: 'c', r: radius * 0.45, len: height * 0.7 }
  return g
}

export function tube(m: M, radiusTop: number, radiusBottom: number, height: number, seg = 24, open = false): Mesh {
  const geo = new CylinderGeometry(radiusTop, radiusBottom, height, q(seg, 8), 1, open)
  geo.translate(0, height / 2, 0)
  const g = new Mesh(geo, m)
  g.userData.vol = { k: 'c', r: (radiusTop + radiusBottom) / 2, len: height, inset: true }
  return g
}

export function ring(m: M, radius: number, thick: number, arc = Math.PI * 2, seg = 28): Mesh {
  return new Mesh(new TorusGeometry(radius, thick, q(10, 6), q(seg, 10), arc), m)
}

/** Une boîte aux arêtes adoucies (les coins sont de petites boules). */
export function box(m: M, w: number, h: number, d: number, x = 0, y = 0, z = 0): Mesh {
  const g = new Mesh(new BoxGeometry(w, h, d), m)
  g.position.set(x, y, z)
  g.userData.vol = { k: 'b', h: [w / 2, h / 2, d / 2] }
  return g
}

/** Une boîte ronde : un boudin couché, pour les coussins et les matelas. */
export function pill(m: M, w: number, h: number, d: number, x = 0, y = 0, z = 0): Mesh {
  const r = h / 2
  const geo = new CapsuleGeometry(r, Math.max(0.001, w - h), q(8, 4), q(16, 8))
  geo.rotateZ(Math.PI / 2)
  const g = new Mesh(geo, m)
  g.scale.z = d / h
  g.position.set(x, y, z)
  g.userData.vol = { k: 'e', r: [w / 2, h / 2, h / 2] }
  return g
}

export function at<T extends Object3D>(o: T, x: number, y: number, z: number, rx = 0, ry = 0, rz = 0): T {
  o.position.set(x, y, z)
  o.rotation.set(rx, ry, rz)
  return o
}

export function group(...children: Object3D[]): Group {
  const g = new Group()
  for (const c of children) g.add(c)
  return g
}

export function shadows(o: Object3D, cast = true, receive = true): void {
  o.traverse((c) => {
    if ((c as Mesh).isMesh) {
      c.castShadow = cast && !c.userData.noCast
      c.receiveShadow = receive
    }
  })
}

// ─── Les yeux ────────────────────────────────────────────────────────────────

export interface Eye {
  group: Group
  /** Paupière du haut (0 ouvert, 1 fermé), paupière du bas (0 à 1). */
  lids(top: number, low: number): void
  /** Direction du regard dans le repère de la tête. */
  gaze(dir: Vector3): void
}

const WHITE = '#FFFDF6'
/** Une calotte posée sur l'œil, tournée vers +Z : l'iris, la pupille. */
function capZ(m: M, radius: number, angle: number, from = 0, phi0 = 0, phiLen = Math.PI * 2): Mesh {
  const geo = new SphereGeometry(radius, 28, 8, phi0, phiLen, from, angle - from)
  geo.rotateX(Math.PI / 2)
  return new Mesh(geo, m)
}

/**
 * Un œil comme ceux du jeu : un cerne sombre, un grand iris éclairé par le bas, une pupille,
 * deux reflets, et deux paupières de la couleur du visage.
 */
export function makeEye(radius: number, lidColor: string, irisColor: string, flat = 0.62, irisLight = '#C58A4E', lowMax = 0.3): Eye {
  const g = new Group()
  const inner = new Group()
  inner.scale.set(1, 1, flat)
  g.add(inner)
  inner.add(ball(mat(WHITE, 0.35), radius, radius, radius, 0, 0, 0, 28))
  // Le cerne : un anneau sombre autour de l'œil, comme le trait du dessin.
  const rim = ring(mat('#1F2133', 0.6), radius * 1.04, radius * 0.13, Math.PI * 2, 36)
  rim.position.z = radius * 0.1
  g.add(rim)
  const pupil = new Group()
  const A = 0.8
  pupil.add(
    capZ(mat(irisColor, 0.4), radius * 1.012, A),
    // La moitié basse de l'iris est plus claire : la lumière y entre.
    capZ(mat(irisLight, 0.4), radius * 1.02, A * 0.9, 0.46, 0.12, Math.PI - 0.24),
    capZ(mat('#1B1410', 0.3), radius * 1.028, 0.47),
  )
  const shine = ball(glow('#FFFFFF', 0.9), radius * 0.2, radius * 0.2, radius * 0.06, -radius * 0.27, radius * 0.33, radius * 0.94)
  shine.rotation.set(-0.33, -0.27, 0)
  const shine2 = ball(glow('#FFFFFF', 0.75), radius * 0.09, radius * 0.09, radius * 0.04, radius * 0.3, -radius * 0.28, radius * 0.95)
  shine2.rotation.set(0.28, 0.3, 0)
  pupil.add(shine, shine2)
  inner.add(pupil)
  const lidM = mat(lidColor)
  const top = new Mesh(new SphereGeometry(radius * 1.075, 28, 12, 0, Math.PI * 2, 0, Math.PI / 2), lidM)
  const low = new Mesh(new SphereGeometry(radius * 1.075, 28, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), lidM)
  inner.add(top, low)
  const tmp = new Vector3()
  const bx = new Vector3()
  const by = new Vector3()
  const bm = new Matrix4()
  const up = new Vector3(0, 1, 0)
  return {
    group: g,
    lids(t, l) {
      top.rotation.x = lerp(-0.98, Math.PI / 2 + 0.05, clamp(t))
      // La paupière du bas ne monte qu'un peu : un sourire plisse l'œil sans le fermer.
      low.rotation.x = -lerp(-1.1, lowMax, clamp(l))
    },
    gaze(dir) {
      tmp.copy(dir).normalize()
      // L'iris glisse sur l'œil : il tourne autour de son centre.
      bx.crossVectors(up, tmp).normalize()
      by.crossVectors(tmp, bx)
      pupil.quaternion.setFromRotationMatrix(bm.makeBasis(bx, by, tmp))
    },
  }
}

// ─── Les membres d'un seul tenant ────────────────────────────────────────────

const _u1 = new Vector3()
const _u2 = new Vector3()
const _c0 = new Vector3()
const _c1 = new Vector3()
const _P = new Vector3()
const _T = new Vector3()
const _M = new Vector3()

/**
 * Une manche : un seul volume souple de l'épaule au poignet (ou de la hanche à la cheville).
 * Elle se courbe au coude sans montrer d'articulation : ni boule, ni cassure.
 */
export class Sleeve {
  mesh: Mesh
  private pos: BufferAttribute
  private nor: BufferAttribute
  private rows: { s: number; k: number; o: number }[] = []

  /**
   * `radius(s)` : rayon le long du membre (s de 0 à 1). `fx`, `fz` : aplatissement hors du plan
   * du coude et dans ce plan. `round` : part de chaque segment prise par l'arrondi du coude.
   */
  constructor(m: M, private radius: (s: number) => number, private fx = 1, private fz = 1, private seg = 16, private round = 0.42, n = 20) {
    this.seg = seg = q(seg, 8)
    n = q(n, 10)
    for (const a of [90, 60, 30]) this.rows.push({ s: 0, k: Math.cos((a * Math.PI) / 180), o: -Math.sin((a * Math.PI) / 180) })
    for (let i = 0; i <= n; i++) this.rows.push({ s: i / n, k: 1, o: 0 })
    for (const a of [30, 60, 90]) this.rows.push({ s: 1, k: Math.cos((a * Math.PI) / 180), o: Math.sin((a * Math.PI) / 180) })
    const R = this.rows.length
    const W = seg + 1
    const geo = new BufferGeometry()
    this.pos = new BufferAttribute(new Float32Array(R * W * 3), 3)
    this.nor = new BufferAttribute(new Float32Array(R * W * 3), 3)
    const uv = new Float32Array(R * W * 2)
    const idx: number[] = []
    for (let r = 0; r < R; r++) {
      for (let i = 0; i < W; i++) {
        uv[(r * W + i) * 2] = i / seg
        uv[(r * W + i) * 2 + 1] = this.rows[r].s
        if (r < R - 1 && i < seg) {
          const a = r * W + i
          idx.push(a, a + 1, a + W, a + 1, a + W + 1, a + W)
        }
      }
    }
    geo.setAttribute('position', this.pos)
    geo.setAttribute('normal', this.nor)
    geo.setAttribute('uv', new BufferAttribute(uv, 2))
    geo.setIndex(idx)
    this.mesh = new Mesh(geo, m)
    this.mesh.frustumCulled = false
  }

  /** `a` : épaule, `j` : coude, `b` : poignet. `n` : la normale au plan du coude. */
  update(a: Vector3, j: Vector3, b: Vector3, n: Vector3): void {
    const L1 = _u1.copy(j).sub(a).length() || 1e-6
    _u1.divideScalar(L1)
    const L2 = _u2.copy(b).sub(j).length() || 1e-6
    _u2.divideScalar(L2)
    const d = this.round * Math.min(L1, L2)
    _c0.copy(j).addScaledVector(_u1, -d)
    _c1.copy(j).addScaledVector(_u2, d)
    const A = L1 - d
    const B = d * (1.2 + 0.8 * Math.max(0, _u1.dot(_u2)))
    const C = L2 - d
    const total = A + B + C
    const W = this.seg + 1
    let v = 0
    for (const row of this.rows) {
      const x = row.s * total
      if (x <= A) {
        _P.copy(a).addScaledVector(_u1, x)
        _T.copy(_u1)
      } else if (x < A + B) {
        const t = (x - A) / B
        _P.copy(_c0).multiplyScalar((1 - t) * (1 - t)).addScaledVector(j, 2 * t * (1 - t)).addScaledVector(_c1, t * t)
        _T.copy(_u1).lerp(_u2, t).normalize()
      } else {
        _P.copy(_c1).addScaledVector(_u2, x - A - B)
        _T.copy(_u2)
      }
      _M.crossVectors(_T, n).normalize()
      const r = this.radius(row.s)
      _P.addScaledVector(_T, row.o * r)
      for (let i = 0; i < W; i++) {
        const th = (i / this.seg) * Math.PI * 2
        const cx = Math.cos(th)
        const cz = Math.sin(th)
        const kx = row.k * r * this.fx * cx
        const kz = row.k * r * this.fz * cz
        this.pos.setXYZ(v, _P.x + n.x * kx + _M.x * kz, _P.y + n.y * kx + _M.y * kz, _P.z + n.z * kx + _M.z * kz)
        const nx = (row.k * cx) / this.fx
        const nz = (row.k * cz) / this.fz
        let X = n.x * nx + _M.x * nz + _T.x * row.o
        let Y = n.y * nx + _M.y * nz + _T.y * row.o
        let Z = n.z * nx + _M.z * nz + _T.z * row.o
        const l = Math.hypot(X, Y, Z) || 1
        X /= l
        Y /= l
        Z /= l
        this.nor.setXYZ(v, X, Y, Z)
        v++
      }
    }
    this.pos.needsUpdate = true
    this.nor.needsUpdate = true
  }
}

// ─── Les choses souples : pompon, écharpe, sangle ────────────────────────────

/** Une chaîne de points reliés qui pend et se balance : elle suit les mouvements avec un temps de retard. */
export class Chain {
  pts: Vector3[] = []
  private prev: Vector3[] = []
  private segs: Mesh[] = []
  private tip: Object3D | null = null
  group = new Group()
  /** Hauteur sous laquelle la chaîne ne descend pas (un oreiller, le sol). */
  floor = -10
  gravity = 3.2
  damping = 0.9
  /** Vers où regarde le plat d'un ruban (pour une chaîne aplatie). */
  hint = new Vector3(0, 0, 1)
  /** Les boules que la chaîne contourne (une tête, un ventre) : elle se pose dessus au lieu d'y entrer. */
  avoid: { c: Vector3; r: number }[] = []
  private started = false

  constructor(private n: number, private len: number, m: M, private radius: (i: number) => number, flat = 1, tip?: Object3D) {
    for (let i = 0; i <= n; i++) {
      this.pts.push(new Vector3())
      this.prev.push(new Vector3())
    }
    for (let i = 0; i < n; i++) {
      const s = limb(m, radius(i), len, radius(i + 1))
      s.scale.x = flat
      this.segs.push(s)
      this.group.add(s)
    }
    if (tip) {
      this.tip = tip
      this.group.add(tip)
    }
  }

  /** Repart d'une chaîne au repos, pendue sous son point d'attache. */
  reset(anchor: Vector3, dir: Vector3): void {
    for (let i = 0; i <= this.n; i++) {
      this.pts[i].copy(anchor).addScaledVector(dir, this.len * i)
      this.prev[i].copy(this.pts[i])
    }
    this.started = true
    this.draw(dir)
  }

  update(anchor: Vector3, dir: Vector3, dt: number, stiff = 0): void {
    if (!this.started) this.reset(anchor, dir)
    const steps = Math.max(1, Math.min(4, Math.round(dt / 0.008)))
    const h = Math.min(dt, 0.05) / steps
    const v = new Vector3()
    for (let s = 0; s < steps; s++) {
      this.pts[0].copy(anchor)
      for (let i = 1; i <= this.n; i++) {
        const p = this.pts[i]
        v.copy(p).sub(this.prev[i]).multiplyScalar(Math.pow(this.damping, h * 60))
        this.prev[i].copy(p)
        p.add(v)
        p.y -= this.gravity * h * h
        if (stiff > 0) {
          // Un peu de tenue : la chaîne tend à rester dans la direction donnée.
          v.copy(anchor).addScaledVector(dir, this.len * i).sub(p)
          p.addScaledVector(v, Math.min(1, stiff * h * (1 - (i - 1) / (this.n + 1))))
        }
      }
      for (let k = 0; k < 3; k++) {
        for (let i = 1; i <= this.n; i++) {
          const a = this.pts[i - 1]
          const b = this.pts[i]
          v.copy(b).sub(a)
          const d = v.length() || 1e-6
          b.copy(a).addScaledVector(v, this.len / d)
          if (b.y < this.floor) b.y = this.floor
          for (const o of this.avoid) {
            const R = o.r + this.radius(i)
            const dd = b.distanceTo(o.c)
            if (dd < R && dd > 1e-6) b.sub(o.c).multiplyScalar(R / dd).add(o.c)
          }
        }
      }
    }
    this.draw(dir)
  }

  private draw(dir: Vector3): void {
    const d = new Vector3()
    const hint = this.hint
    for (let i = 0; i < this.n; i++) {
      const s = this.segs[i]
      s.position.copy(this.pts[i])
      d.copy(this.pts[i + 1]).sub(this.pts[i])
      if (d.lengthSq() < 1e-10) d.copy(dir)
      aim(d, hint, s.quaternion)
    }
    if (this.tip) this.tip.position.copy(this.pts[this.n])
  }
}
