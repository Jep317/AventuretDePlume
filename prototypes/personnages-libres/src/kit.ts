// Formes et matières de base : tout est fait de volumes simples et doux.
import {
  BoxGeometry, BufferGeometry, CanvasTexture, CapsuleGeometry, Color, ConeGeometry, CylinderGeometry, DoubleSide,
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

/** Une boule, éventuellement aplatie. */
export function ball(m: M, rx: number, ry = rx, rz = rx, x = 0, y = 0, z = 0, seg = 28): Mesh {
  const g = new Mesh(new SphereGeometry(1, seg, Math.max(12, Math.round(seg * 0.7))), m)
  g.scale.set(rx, ry, rz)
  g.position.set(x, y, z)
  return g
}

/** Un boudin qui part de l'origine et monte le long de Y : la forme des bras et des jambes. */
export function limb(m: M, radius: number, length: number, radiusEnd = radius): Mesh {
  let geo: BufferGeometry
  if (Math.abs(radiusEnd - radius) < 1e-4) {
    geo = new CapsuleGeometry(radius, length, 8, 18)
    geo.translate(0, length / 2, 0)
  } else {
    geo = new CylinderGeometry(radiusEnd, radius, length, 18, 1)
    geo.translate(0, length / 2, 0)
  }
  const g = new Mesh(geo, m)
  if (Math.abs(radiusEnd - radius) >= 1e-4) {
    g.add(ball(m, radius, radius, radius, 0, 0, 0, 16), ball(m, radiusEnd, radiusEnd, radiusEnd, 0, length, 0, 16))
  }
  return g
}

export function cone(m: M, radius: number, height: number, seg = 18): Mesh {
  const geo = new ConeGeometry(radius, height, seg)
  geo.translate(0, height / 2, 0)
  return new Mesh(geo, m)
}

export function tube(m: M, radiusTop: number, radiusBottom: number, height: number, seg = 24, open = false): Mesh {
  const geo = new CylinderGeometry(radiusTop, radiusBottom, height, seg, 1, open)
  geo.translate(0, height / 2, 0)
  return new Mesh(geo, m)
}

export function ring(m: M, radius: number, thick: number, arc = Math.PI * 2, seg = 28): Mesh {
  return new Mesh(new TorusGeometry(radius, thick, 10, seg, arc), m)
}

/** Une boîte aux arêtes adoucies (les coins sont de petites boules). */
export function box(m: M, w: number, h: number, d: number, x = 0, y = 0, z = 0): Mesh {
  const g = new Mesh(new BoxGeometry(w, h, d), m)
  g.position.set(x, y, z)
  return g
}

/** Une boîte ronde : un boudin couché, pour les coussins et les matelas. */
export function pill(m: M, w: number, h: number, d: number, x = 0, y = 0, z = 0): Mesh {
  const r = h / 2
  const geo = new CapsuleGeometry(r, Math.max(0.001, w - h), 8, 16)
  geo.rotateZ(Math.PI / 2)
  const g = new Mesh(geo, m)
  g.scale.z = d / h
  g.position.set(x, y, z)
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
export function makeEye(radius: number, lidColor: string, irisColor: string, flat = 0.62): Eye {
  const g = new Group()
  const inner = new Group()
  inner.scale.set(1, 1, flat)
  g.add(inner)
  inner.add(ball(mat(WHITE, 0.35), radius, radius, radius, 0, 0, 0, 24))
  const pupil = new Group()
  const iris = ball(mat(irisColor, 0.4), radius * 0.56, radius * 0.56, radius * 0.2)
  const dark = ball(mat('#1F1612', 0.3), radius * 0.36, radius * 0.36, radius * 0.16, 0, 0, radius * 0.1)
  const shine = ball(glow('#FFFFFF', 0.9), radius * 0.13, radius * 0.13, radius * 0.06, -radius * 0.17, radius * 0.2, radius * 0.22)
  const shine2 = ball(glow('#FFFFFF', 0.7), radius * 0.07, radius * 0.07, radius * 0.04, radius * 0.16, -radius * 0.14, radius * 0.22)
  pupil.add(iris, dark, shine, shine2)
  inner.add(pupil)
  const lidM = mat(lidColor)
  const top = new Mesh(new SphereGeometry(radius * 1.07, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), lidM)
  const low = new Mesh(new SphereGeometry(radius * 1.07, 24, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), lidM)
  inner.add(top, low)
  const tmp = new Vector3()
  const bx = new Vector3()
  const by = new Vector3()
  const bm = new Matrix4()
  const up = new Vector3(0, 1, 0)
  return {
    group: g,
    lids(t, l) {
      top.rotation.x = lerp(-0.62, Math.PI / 2 + 0.05, clamp(t))
      low.rotation.x = -lerp(-0.75, 1.0, clamp(l))
    },
    gaze(dir) {
      tmp.copy(dir).normalize()
      pupil.position.copy(tmp).multiplyScalar(radius * 0.93)
      // Le disque de la pupille reste tangent à l'œil.
      bx.crossVectors(up, tmp).normalize()
      by.crossVectors(tmp, bx)
      pupil.quaternion.setFromRotationMatrix(bm.makeBasis(bx, by, tmp))
    },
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
        }
      }
    }
    this.draw(dir)
  }

  private draw(dir: Vector3): void {
    const d = new Vector3()
    const hint = new Vector3(0, 0, 1)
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
