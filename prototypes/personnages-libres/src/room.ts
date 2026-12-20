// La maison de Barnabé : une seule pièce, vue comme une maison de poupée ouverte.
import {
  BufferAttribute, CanvasTexture, CircleGeometry, DoubleSide, Group, Mesh, MeshBasicMaterial, MeshStandardMaterial,
  PlaneGeometry, Sprite, SpriteMaterial, SRGBColorSpace, Vector3,
} from 'three'
import { at, ball, box, cone, glow, group, limb, mat, paint, pill, ring, textured, tube } from './kit'
import { BED, BROOM, DESK, DOOR, ROOM, SLIPPERS } from './layout'
import { clamp, hash, lerp, smooth } from './mathx'

const WOOD = '#C98B52'
const WOOD_DARK = '#A86C3B'
const WOOD_LIGHT = '#E3B27A'
const CREAM = '#F8EBD0'
const SAGE = '#B5C9A1'
const CORAL = '#E8675C'
const MUSTARD = '#EDB94C'
const SKY = '#BFE4F4'

// ─── La couverture ───────────────────────────────────────────────────────────

/** Une boule cachée sous la couverture (un genou, le ventre) : la couverture passe par-dessus. */
export interface Bump {
  p: Vector3
  r: number
}

/**
 * La couverture est une vraie surface : elle épouse le corps couché dessous, et elle se
 * rabat vers le mur quand Barnabé la repousse. Sa main tient un point précis du tissu.
 */
export class Blanket {
  mesh: Mesh
  private nx = 34
  private nz = 26
  private x0 = -2.3
  private x1 = BED.x1 + 0.02
  private z0 = BED.z0 + 0.03
  private z1 = BED.z1 + 0.2
  private pos: BufferAttribute
  /** Jusqu'où la couverture est rabattue : z1 (pas du tout) à z0 (complètement). */
  fold = BED.z1 + 0.2
  /** Le pan rabattu est en l'air pendant le geste (0 à 1). */
  air = 0
  bumps: Bump[] = []

  constructor() {
    const geo = new PlaneGeometry(1, 1, this.nx, this.nz)
    const tex = paint(256, 256, (c) => {
      const cols = ['#F2B36B', '#EF8F6E', '#F6D58A', '#9CCBB7', '#F4A7A0', '#F8E3B5']
      for (let i = 0; i < 4; i++) {
        for (let j = 0; j < 4; j++) {
          c.fillStyle = cols[(i * 3 + j * 5 + ((i * j) % 2)) % cols.length]
          c.fillRect(i * 64, j * 64, 64, 64)
          c.strokeStyle = 'rgba(255,255,255,0.55)'
          c.lineWidth = 3
          c.setLineDash([7, 7])
          c.strokeRect(i * 64 + 5, j * 64 + 5, 54, 54)
        }
      }
    }, 3, 2)
    const m = new MeshStandardMaterial({ map: tex, roughness: 0.95, side: DoubleSide })
    this.mesh = new Mesh(geo, m)
    this.mesh.castShadow = true
    this.mesh.receiveShadow = true
    this.mesh.frustumCulled = false
    this.pos = geo.getAttribute('position') as BufferAttribute
    this.update()
  }

  /** Hauteur du tissu au repos au-dessus d'un point du lit. */
  private height(x: number, z: number): number {
    let h = BED.top + 0.03
    for (const b of this.bumps) {
      const d = Math.hypot(x - b.p.x, z - b.p.z)
      const k = 1 - smooth((d - b.r * 0.45) / (b.r * 1.5))
      if (k > 0) h = Math.max(h, lerp(BED.top + 0.03, b.p.y + b.r + 0.012, k))
    }
    // Le tissu retombe le long du bord du lit, côté pièce.
    if (z > BED.z1) h = Math.min(h, BED.top + 0.03 - (z - BED.z1) * 1.6 - 0.02)
    if (x > BED.x1 - 0.06) h -= (x - (BED.x1 - 0.06)) * 1.2
    return h
  }

  /** Où se trouve, dans la pièce, le point du tissu qui est au repos en (x, z). */
  point(x: number, z: number, out = new Vector3()): Vector3 {
    if (z <= this.fold) return out.set(x, this.height(x, z), z)
    // Au-delà du pli, le tissu est rabattu vers le mur et se tasse en un bourrelet.
    const over = z - this.fold
    const c = 0.2
    const zz = this.fold - c * (1 - Math.exp(-over / c))
    const pile = 1 - Math.exp(-over / 0.12)
    const y = this.height(x, zz) + 0.075 * pile + 0.02 * Math.sin(over * 30 + x * 7) * pile + this.air * 0.3 * (1 - Math.exp(-over / 0.3))
    return out.set(x, y, zz)
  }

  update(): void {
    const v = new Vector3()
    let i = 0
    for (let iz = 0; iz <= this.nz; iz++) {
      for (let ix = 0; ix <= this.nx; ix++) {
        const x = lerp(this.x0, this.x1, ix / this.nx)
        const z = lerp(this.z1, this.z0, iz / this.nz)
        this.point(x, z, v)
        this.pos.setXYZ(i++, v.x, v.y, v.z)
      }
    }
    this.pos.needsUpdate = true
    this.mesh.geometry.computeVertexNormals()
  }
}

// ─── La feuille et l'écriture ────────────────────────────────────────────────

export interface Paper {
  group: Group
  /** La moitié du haut, qui se replie sur l'autre (0 à plat, 1 repliée). */
  fold(k: number): void
  /** Écrit jusqu'à `k` (0 à 1) et rend la position de la pointe sur la feuille. */
  write(k: number): void
  /** Position de la pointe du stylo, dans le repère de la feuille, pour un avancement k. */
  tip(k: number, out: Vector3): number
}

export const SHEET = { w: 0.17, d: 0.22 }

function makePaper(): Paper {
  const W = 256
  const Hc = 360
  const cv = document.createElement('canvas')
  cv.width = W
  cv.height = Hc
  const ctx = cv.getContext('2d')!
  const tex = new CanvasTexture(cv)
  tex.colorSpace = SRGBColorSpace
  tex.anisotropy = 4
  // Les lignes d'écriture : des boucles liées, comme une écriture attachée qu'on ne lit pas.
  const lines: { x: number; y: number }[][] = []
  const rows = [58, 104, 150, 214, 260, 306]
  rows.forEach((y, j) => {
    const pts: { x: number; y: number }[] = []
    const end = j === 5 ? 150 : 226 - hash(j) * 22
    const start = j === 0 ? 30 : j === 3 ? 44 : 30
    for (let x = start; x <= end; x += 2) {
      const s = (x - start) / 15
      const word = Math.sin(s * 0.55 + j * 1.7) > -0.82 ? 1 : 0
      const tall = Math.sin(s * 1.9 + j) > 0.72 ? 1.9 : 1
      pts.push({ x: x + Math.sin(s * 6.3) * 3.2 * word, y: y - Math.abs(Math.sin(s * 3.15 + j)) * 11 * tall * word })
    }
    lines.push(pts)
  })
  const total = lines.reduce((n, l) => n + l.length, 0)
  const LIFT = 0.07
  const per = (1 - LIFT * (lines.length - 1)) / total

  const draw = (k: number) => {
    ctx.fillStyle = '#FFFDF4'
    ctx.fillRect(0, 0, W, Hc)
    ctx.strokeStyle = 'rgba(120,160,210,0.25)'
    ctx.lineWidth = 1
    for (const y of rows) {
      ctx.beginPath()
      ctx.moveTo(22, y + 3)
      ctx.lineTo(234, y + 3)
      ctx.stroke()
    }
    ctx.strokeStyle = '#2C3E7A'
    ctx.lineWidth = 2.6
    ctx.lineJoin = 'round'
    ctx.lineCap = 'round'
    let t = 0
    for (const l of lines) {
      const n = Math.max(0, Math.min(l.length, Math.floor((k - t) / per)))
      if (n > 1) {
        ctx.beginPath()
        ctx.moveTo(l[0].x, l[0].y)
        for (let i = 1; i < n; i++) ctx.lineTo(l[i].x, l[i].y)
        ctx.stroke()
      }
      t += l.length * per + LIFT
    }
    tex.needsUpdate = true
  }
  draw(0)

  const front = new MeshStandardMaterial({ map: tex, roughness: 0.9 })
  const backTex = paint(256, 180, (c) => {
    c.fillStyle = '#FFFDF4'
    c.fillRect(0, 0, 256, 180)
    // Le dos de la lettre pliée : un timbre et trois traits d'adresse.
    c.fillStyle = CORAL
    c.fillRect(186, 18, 48, 56)
    c.strokeStyle = '#FFFDF4'
    c.lineWidth = 3
    c.setLineDash([4, 4])
    c.strokeRect(190, 22, 40, 48)
    c.setLineDash([])
    c.fillStyle = MUSTARD
    c.beginPath()
    c.arc(210, 46, 11, 0, Math.PI * 2)
    c.fill()
    c.strokeStyle = '#2C3E7A'
    c.lineWidth = 5
    c.lineCap = 'round'
    for (const [y, w] of [[104, 120], [128, 150], [152, 90]]) {
      c.beginPath()
      c.moveTo(40, y)
      c.lineTo(40 + w, y)
      c.stroke()
    }
  })
  const back = new MeshStandardMaterial({ map: backTex, roughness: 0.9 })
  const plain = mat('#FFFDF4', 0.9)

  const half = (far: boolean) => {
    const g = new Group()
    const top = new PlaneGeometry(SHEET.w, SHEET.d / 2)
    top.rotateX(-Math.PI / 2)
    top.rotateY(Math.PI)
    const uv = top.getAttribute('uv') as BufferAttribute
    for (let i = 0; i < uv.count; i++) uv.setY(i, uv.getY(i) * 0.5 + (far ? 0.5 : 0))
    const t = new Mesh(top, front)
    const under = new PlaneGeometry(SHEET.w, SHEET.d / 2)
    under.rotateX(Math.PI / 2)
    const u = new Mesh(under, far ? back : plain)
    u.position.y = -0.0012
    g.add(t, u)
    for (const m of [t, u]) {
      m.position.z = far ? SHEET.d / 4 : -SHEET.d / 4
      m.castShadow = true
      m.receiveShadow = true
    }
    return g
  }
  const near = half(false)
  const far = half(true)
  const g = group(near, far)
  return {
    group: g,
    fold(k) {
      far.rotation.x = -Math.PI * clamp(k) * 0.992
      far.position.y = 0.0016 * clamp(k)
    },
    write: draw,
    tip(k, out) {
      let t = 0
      for (let j = 0; j < lines.length; j++) {
        const l = lines[j]
        const span = l.length * per
        if (k <= t + span || j === lines.length - 1) {
          const i = clamp(Math.floor((k - t) / per), 0, l.length - 1)
          const p = l[i]
          out.set(SHEET.w / 2 - (p.x / W) * SHEET.w, 0, SHEET.d / 2 - (p.y / Hc) * SHEET.d)
          return 0
        }
        if (k < t + span + LIFT) {
          // Le stylo se lève pour revenir au début de la ligne suivante.
          const a = l[l.length - 1]
          const b = lines[j + 1][0]
          const u = smooth((k - t - span) / LIFT)
          out.set(SHEET.w / 2 - (lerp(a.x, b.x, u) / W) * SHEET.w, 0, SHEET.d / 2 - (lerp(a.y, b.y, u) / Hc) * SHEET.d)
          return Math.sin(Math.PI * u) * 0.022
        }
        t += span + LIFT
      }
      return 0
    },
  }
}

// ─── Les bulles ──────────────────────────────────────────────────────────────

export type Icon = 'lettre' | 'question' | 'coeur' | 'soleil' | 'note'

function bubbleTexture(icon: Icon, flip: boolean): CanvasTexture {
  const t = paint(256, 256, (c) => {
    c.fillStyle = '#FFFFFF'
    c.strokeStyle = '#3A3550'
    c.lineWidth = 7
    c.beginPath()
    c.roundRect(18, 18, 220, 168, 56)
    c.fill()
    c.stroke()
    c.beginPath()
    const x = flip ? 172 : 84
    c.moveTo(x - 22, 182)
    c.lineTo(x + (flip ? 26 : -26), 236)
    c.lineTo(x + 22, 182)
    c.fill()
    c.stroke()
    c.fillStyle = '#FFFFFF'
    c.fillRect(x - 24, 170, 48, 14)
    c.lineJoin = 'round'
    c.lineCap = 'round'
    if (icon === 'lettre') {
      c.fillStyle = '#FFF6DD'
      c.strokeStyle = '#3A3550'
      c.lineWidth = 6
      c.beginPath()
      c.roundRect(70, 62, 116, 80, 8)
      c.fill()
      c.stroke()
      c.beginPath()
      c.moveTo(72, 66)
      c.lineTo(128, 108)
      c.lineTo(184, 66)
      c.stroke()
      c.fillStyle = CORAL
      c.beginPath()
      c.arc(128, 118, 9, 0, Math.PI * 2)
      c.fill()
    } else if (icon === 'question') {
      c.fillStyle = '#2A6FB0'
      c.font = 'bold 120px system-ui, sans-serif'
      c.textAlign = 'center'
      c.textBaseline = 'middle'
      c.fillText('?', 128, 106)
    } else if (icon === 'coeur') {
      c.fillStyle = CORAL
      c.beginPath()
      c.moveTo(128, 150)
      c.bezierCurveTo(60, 104, 76, 50, 128, 82)
      c.bezierCurveTo(180, 50, 196, 104, 128, 150)
      c.fill()
    } else if (icon === 'soleil') {
      c.fillStyle = MUSTARD
      c.strokeStyle = MUSTARD
      c.lineWidth = 9
      c.beginPath()
      c.arc(128, 102, 30, 0, Math.PI * 2)
      c.fill()
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2
        c.beginPath()
        c.moveTo(128 + Math.cos(a) * 42, 102 + Math.sin(a) * 42)
        c.lineTo(128 + Math.cos(a) * 56, 102 + Math.sin(a) * 56)
        c.stroke()
      }
    } else {
      c.fillStyle = '#2A6FB0'
      c.strokeStyle = '#2A6FB0'
      c.lineWidth = 9
      c.beginPath()
      c.ellipse(104, 132, 17, 13, -0.3, 0, Math.PI * 2)
      c.ellipse(158, 120, 17, 13, -0.3, 0, Math.PI * 2)
      c.fill()
      c.beginPath()
      c.moveTo(119, 130)
      c.lineTo(119, 66)
      c.lineTo(173, 54)
      c.lineTo(173, 118)
      c.stroke()
    }
  })
  t.repeat.set(1, 1)
  return t
}

export interface Bubble {
  sprite: Sprite
  /** Montre une bulle (ou rien), plus ou moins ouverte, au-dessus d'un point. */
  show(icon: Icon | null, open: number, at: Vector3): void
}

function makeBubble(flip: boolean): Bubble {
  const icons: Icon[] = ['lettre', 'question', 'coeur', 'soleil', 'note']
  const mats = new Map<Icon, SpriteMaterial>()
  for (const i of icons) mats.set(i, new SpriteMaterial({ map: bubbleTexture(i, flip), transparent: true, depthTest: false }))
  const sprite = new Sprite(mats.get('lettre'))
  sprite.renderOrder = 10
  sprite.visible = false
  return {
    sprite,
    show(icon, open, p) {
      if (!icon || open <= 0.01) {
        sprite.visible = false
        return
      }
      sprite.visible = true
      sprite.material = mats.get(icon)!
      const k = clamp(open)
      const s = 0.36 * (k < 1 ? k * (1 + 0.25 * Math.sin(k * Math.PI)) : 1)
      sprite.scale.set(s, s, 1)
      sprite.position.copy(p)
      sprite.material.opacity = clamp(open * 1.5)
    },
  }
}

// ─── La pièce ────────────────────────────────────────────────────────────────

export interface Room {
  group: Group
  door: Group
  blanket: Blanket
  slipperL: Group
  slipperR: Group
  broom: Group
  crumbs: Mesh[]
  desk: Group
  chair: Group
  paper: Paper
  pen: Group
  bubbleB: Bubble
  bubbleP: Bubble
  puffs: Mesh[]
  /** L'aiguille des minutes du réveil. */
  clock: Group
}

function planks(): CanvasTexture {
  return paint(512, 512, (c) => {
    const tones = ['#E2B783', '#DDB07A', '#E6BD8B', '#D9AA73']
    for (let r = 0; r < 8; r++) {
      const off = (r % 2) * 128 + hash(r) * 60
      for (let k = -1; k < 3; k++) {
        c.fillStyle = tones[(r * 3 + k * 5 + 8) % tones.length]
        c.fillRect(off + k * 256, r * 64, 256, 64)
        c.strokeStyle = 'rgba(150,100,55,0.55)'
        c.lineWidth = 2
        c.strokeRect(off + k * 256, r * 64, 256, 64)
        c.strokeStyle = 'rgba(160,110,60,0.14)'
        c.lineWidth = 1.5
        for (let g = 0; g < 3; g++) {
          c.beginPath()
          const y = r * 64 + 14 + g * 18
          c.moveTo(off + k * 256 + 10, y)
          c.bezierCurveTo(off + k * 256 + 90, y + 6, off + k * 256 + 170, y - 6, off + k * 256 + 246, y + 2)
          c.stroke()
        }
      }
    }
  }, 2.6, 2.6)
}

function wallTexture(): CanvasTexture {
  return paint(64, 512, (c) => {
    c.fillStyle = CREAM
    c.fillRect(0, 0, 64, 512)
    c.fillStyle = SAGE
    c.fillRect(0, 512 - 190, 64, 190)
    c.fillStyle = '#FFF8E8'
    c.fillRect(0, 512 - 198, 64, 10)
    c.fillStyle = 'rgba(255,255,255,0.28)'
    c.fillRect(30, 512 - 180, 4, 170)
  }, 14, 1)
}

function slipper(): Group {
  const m = mat(MUSTARD)
  const g = group(pill(mat('#D99A30'), 0.2, 0.022, 0.1, 0, 0.011, 0.045), ball(m, 0.064, 0.052, 0.085, 0, 0.04, 0.085), ball(mat('#FFF3D6'), 0.02, 0.02, 0.02, 0, 0.088, 0.1))
  g.children[0].rotation.y = Math.PI / 2
  return g
}

function makeBroom(): Group {
  const g = new Group()
  const straw = mat('#E8C36A')
  // Le manche monte le long de Y ; les brins s'étalent en éventail le long de Z.
  g.add(at(limb(mat(WOOD_LIGHT), 0.017, BROOM.length - 0.26), 0, 0.26, 0))
  const fan = tube(straw, 0.05, 0.095, 0.27, 16)
  fan.scale.set(0.5, 1, 1.7)
  g.add(fan)
  g.add(at(tube(mat(CORAL), 0.052, 0.058, 0.035, 16), 0, 0.235, 0))
  g.children[2].scale.set(0.55, 1, 1.6)
  for (let i = -3; i <= 3; i++) {
    const s = at(tube(mat('#D9B052'), 0.004, 0.006, 0.2, 5), 0.025, 0.02, i * 0.04, 0, 0, 0)
    s.rotation.x = -i * 0.05
    g.add(s)
  }
  return g
}

function makeChair(): Group {
  const wood = mat(WOOD)
  const g = new Group()
  const s = DESK.seat
  g.add(box(wood, 0.36, 0.035, 0.34, 0, s - 0.0175, 0))
  g.add(pill(mat(CORAL), 0.3, 0.04, 0.28, 0, s + 0.012, 0))
  for (const [x, z] of [[0.15, 0.14], [-0.15, 0.14], [0.15, -0.14], [-0.15, -0.14]]) {
    g.add(at(limb(wood, 0.02, z < 0 ? 0.76 : s - 0.03), x, 0, z))
  }
  g.add(box(wood, 0.34, 0.14, 0.03, 0, 0.7, -0.14), box(wood, 0.34, 0.05, 0.03, 0, 0.52, -0.14))
  return g
}

export function makeRoom(): Room {
  const g = new Group()
  const wood = mat(WOOD)
  const woodDark = mat(WOOD_DARK)

  // Le sol et les murs.
  const floor = new Mesh(new PlaneGeometry(ROOM.x1 - ROOM.x0, ROOM.zFront - ROOM.zBack), textured(planks()))
  floor.rotation.x = -Math.PI / 2
  floor.position.set(0, 0, (ROOM.zFront + ROOM.zBack) / 2)
  g.add(floor)
  g.add(box(mat('#B98556'), ROOM.x1 - ROOM.x0 + 0.3, 0.2, 0.16, 0, -0.1, ROOM.zFront + 0.08))
  const wallM = textured(wallTexture())
  const wall = (w: number, h: number, x: number, y: number, z: number, ry = 0) => {
    const m = new Mesh(new PlaneGeometry(w, h), wallM.clone())
    const map = wallM.map!.clone()
    map.repeat.set(w * 2.2, h / ROOM.height)
    map.offset.set(0, y - h / 2 > 0.01 ? (y - h / 2) / ROOM.height : 0)
    map.needsUpdate = true
    ;(m.material as MeshStandardMaterial).map = map
    m.position.set(x, y, z)
    m.rotation.y = ry
    m.userData.noCast = true
    g.add(m)
  }
  const H = ROOM.height
  wall(DOOR.x0 - ROOM.x0, H, (DOOR.x0 + ROOM.x0) / 2, H / 2, ROOM.zBack)
  wall(ROOM.x1 - DOOR.x1, H, (DOOR.x1 + ROOM.x1) / 2, H / 2, ROOM.zBack)
  wall(DOOR.x1 - DOOR.x0, H - DOOR.height, (DOOR.x0 + DOOR.x1) / 2, (H + DOOR.height) / 2, ROOM.zBack)
  wall(ROOM.zFront - ROOM.zBack, H, ROOM.x0, H / 2, (ROOM.zFront + ROOM.zBack) / 2, Math.PI / 2)
  wall(ROOM.zFront - ROOM.zBack, H, ROOM.x1, H / 2, (ROOM.zFront + ROOM.zBack) / 2, -Math.PI / 2)
  // Les plinthes.
  const base = mat('#FFF8E8')
  g.add(box(base, DOOR.x0 - ROOM.x0, 0.09, 0.03, (DOOR.x0 + ROOM.x0) / 2, 0.045, ROOM.zBack + 0.015))
  g.add(box(base, ROOM.x1 - DOOR.x1, 0.09, 0.03, (DOOR.x1 + ROOM.x1) / 2, 0.045, ROOM.zBack + 0.015))
  g.add(box(base, 0.03, 0.09, ROOM.zFront - ROOM.zBack, ROOM.x0 + 0.015, 0.045, (ROOM.zFront + ROOM.zBack) / 2))
  g.add(box(base, 0.03, 0.09, ROOM.zFront - ROOM.zBack, ROOM.x1 - 0.015, 0.045, (ROOM.zFront + ROOM.zBack) / 2))

  // Dehors, derrière la porte : le ciel, une colline, le chemin.
  const outside = new Mesh(new PlaneGeometry(3.2, 2.5), new MeshBasicMaterial({
    map: paint(256, 256, (c) => {
      const sky = c.createLinearGradient(0, 0, 0, 256)
      sky.addColorStop(0, '#9FD6F2')
      sky.addColorStop(0.6, '#E9F6FB')
      c.fillStyle = sky
      c.fillRect(0, 0, 256, 256)
      c.fillStyle = '#FFF4C2'
      c.beginPath()
      c.arc(170, 70, 22, 0, Math.PI * 2)
      c.fill()
      c.fillStyle = '#A9D48C'
      c.beginPath()
      c.ellipse(90, 215, 170, 70, 0, 0, Math.PI * 2)
      c.fill()
      c.fillStyle = '#8CC474'
      c.beginPath()
      c.ellipse(220, 235, 120, 60, 0, 0, Math.PI * 2)
      c.fill()
      c.fillStyle = '#F1DDB0'
      c.beginPath()
      c.moveTo(108, 256)
      c.quadraticCurveTo(128, 190, 150, 170)
      c.lineTo(160, 172)
      c.quadraticCurveTo(150, 200, 150, 256)
      c.fill()
    }),
  }))
  outside.position.set((DOOR.x0 + DOOR.x1) / 2, 1.1, ROOM.zBack - 1.6)
  g.add(outside)
  const step = new Mesh(new PlaneGeometry(2.4, 1.7), mat('#DCC79A'))
  step.rotation.x = -Math.PI / 2
  step.position.set((DOOR.x0 + DOOR.x1) / 2, -0.001, ROOM.zBack - 0.8)
  g.add(step)

  // La porte : elle pivote sur son bord gauche et s'ouvre vers l'intérieur.
  const frame = mat('#FFF8E8')
  g.add(box(frame, 0.09, DOOR.height + 0.06, 0.1, DOOR.x0 - 0.045, (DOOR.height + 0.06) / 2, DOOR.z))
  g.add(box(frame, 0.09, DOOR.height + 0.06, 0.1, DOOR.x1 + 0.045, (DOOR.height + 0.06) / 2, DOOR.z))
  g.add(box(frame, DOOR.x1 - DOOR.x0 + 0.18, 0.09, 0.1, (DOOR.x0 + DOOR.x1) / 2, DOOR.height + 0.045, DOOR.z))
  const door = new Group()
  door.position.set(DOOR.x0, 0, DOOR.z + 0.02)
  const dw = DOOR.x1 - DOOR.x0
  door.add(box(mat('#6FA98F'), dw, DOOR.height, 0.05, dw / 2, DOOR.height / 2, 0))
  door.add(box(mat('#5E977E'), dw - 0.2, 0.62, 0.012, dw / 2, 0.46, 0.03), box(mat('#5E977E'), dw - 0.2, 0.5, 0.012, dw / 2, 1.2, 0.03))
  door.add(at(ring(mat(MUSTARD), 0.11, 0.022), dw / 2, 1.48, 0.03), at(new Mesh(new CircleGeometry(0.1, 20), glow(SKY, 0.8)), dw / 2, 1.48, 0.031))
  door.add(ball(mat(MUSTARD, 0.4), 0.04, 0.04, 0.04, dw - 0.1, 0.82, 0.06))
  g.add(door)

  // La fenêtre ronde au-dessus du lit.
  const win = new Group()
  win.position.set(-1.95, 1.62, ROOM.zBack + 0.012)
  win.add(new Mesh(new CircleGeometry(0.44, 40), glow(SKY, 0.85)))
  win.add(at(ring(mat('#FFF8E8'), 0.44, 0.045, Math.PI * 2, 40), 0, 0, 0.01))
  win.add(box(mat('#FFF8E8'), 0.035, 0.88, 0.03, 0, 0, 0.012), box(mat('#FFF8E8'), 0.88, 0.035, 0.03, 0, 0, 0.012))
  // Un bout de colline et un nuage dans la fenêtre.
  win.add(at(new Mesh(new CircleGeometry(0.5, 24, Math.PI * 0.18, Math.PI * 0.64), glow('#A9D48C', 0.7)), 0.05, -0.56, 0.003))
  win.add(at(ball(glow('#FFFFFF', 0.9), 0.11, 0.05, 0.004), -0.14, 0.16, 0.004), at(ball(glow('#FFFFFF', 0.9), 0.07, 0.04, 0.004), -0.04, 0.2, 0.004))
  g.add(win)
  // Les rideaux.
  for (const s of [1, -1]) {
    const c = at(cone(mat(CORAL), 0.2, 1.05, 12), -1.95 + s * 0.6, 1.02, ROOM.zBack + 0.06)
    c.scale.set(1, 1, 0.3)
    g.add(c)
  }
  g.add(at(limb(woodDark, 0.018, 1.5), -2.7, 2.1, ROOM.zBack + 0.07, 0, 0, -Math.PI / 2))

  // Le lit.
  const bedW = BED.x1 - BED.x0
  const bedD = BED.z1 - BED.z0
  const bx = (BED.x0 + BED.x1) / 2
  const bz = (BED.z0 + BED.z1) / 2
  g.add(box(wood, bedW, 0.12, bedD, bx, 0.14, bz))
  g.add(pill(mat('#FFF8EA'), bedW - 0.06, 0.16, bedD - 0.04, bx, BED.top - 0.075, bz))
  g.add(box(mat('#FFF8EA'), bedW - 0.2, 0.1, bedD - 0.06, bx, BED.top - 0.05, bz))
  // La tête et le pied de lit, arrondis.
  const head = group(box(wood, 0.07, 0.62, bedD, 0, 0.31, 0), at(tube(wood, bedD / 2, bedD / 2, 0.07, 28), 0.035, 0.62, 0, 0, 0, Math.PI / 2))
  head.children[1].scale.set(1, 1, 1)
  ;(head.children[1] as Mesh).scale.y = 1
  head.position.set(BED.x0 - 0.03, 0, bz)
  head.children[1].scale.set(0.62, 1, 1)
  g.add(head)
  g.add(box(wood, 0.07, 0.46, bedD, BED.x1 + 0.03, 0.23, bz))
  for (const z of [BED.z0 + 0.03, BED.z1 - 0.03]) g.add(ball(woodDark, 0.05, 0.05, 0.05, BED.x1 + 0.03, 0.5, z))
  for (const [x, z] of [[BED.x0 + 0.06, BED.z1 - 0.06], [BED.x1 - 0.06, BED.z1 - 0.06]]) g.add(at(limb(woodDark, 0.035, 0.1), x, 0, z))
  // L'oreiller.
  const pillow = pill(mat('#FFFFFF'), 0.46, 0.15, 0.62, BED.x0 + 0.3, BED.top + 0.05, BED.lieZ - 0.02)
  g.add(pillow)
  g.add(at(pill(mat('#CFE3F7'), 0.3, 0.151, 0.3, BED.x0 + 0.3, BED.top + 0.051, BED.lieZ - 0.02), BED.x0 + 0.3, BED.top + 0.051, BED.lieZ - 0.02))
  const blanket = new Blanket()
  g.add(blanket.mesh)

  // La descente de lit et les chaussons.
  const rug = new Group()
  for (const [r, c] of [[0.62, '#F0A88F'], [0.5, '#FBE3B8'], [0.37, '#9CCBB7'], [0.22, '#FBE3B8']] as const) {
    const m = new Mesh(new CircleGeometry(r, 40), mat(c, 0.95))
    m.rotation.x = -Math.PI / 2
    m.position.y = 0.004 + (0.62 - r) * 0.004
    rug.add(m)
  }
  rug.position.set(-1.85, 0, -0.72)
  rug.scale.set(1.25, 1, 0.8)
  g.add(rug)
  const slipperL = slipper()
  const slipperR = slipper()
  g.add(slipperL, slipperR)

  // La table de nuit : un réveil et une bougie.
  const night = new Group()
  night.position.set(-2.72, 0, -0.92)
  night.add(box(wood, 0.5, 0.44, 0.42, 0, 0.24, 0), box(woodDark, 0.56, 0.04, 0.48, 0, 0.48, 0), box(woodDark, 0.36, 0.14, 0.02, 0, 0.3, 0.215), ball(mat(MUSTARD, 0.4), 0.02, 0.02, 0.02, 0, 0.3, 0.235))
  for (const [x, z] of [[0.2, 0.16], [-0.2, 0.16], [0.2, -0.16], [-0.2, -0.16]]) night.add(at(limb(woodDark, 0.025, 0.04), x, 0, z))
  const alarm = new Group()
  alarm.position.set(0.08, 0.5, 0.02)
  alarm.rotation.y = 0.5
  alarm.add(at(tube(mat(CORAL), 0.085, 0.085, 0.06, 28), 0, 0.1, -0.03, Math.PI / 2), at(new Mesh(new CircleGeometry(0.07, 28), mat('#FFFDF4', 0.5)), 0, 0.1, 0.032))
  alarm.add(ball(mat(MUSTARD, 0.4), 0.03, 0.022, 0.03, -0.05, 0.195, 0), ball(mat(MUSTARD, 0.4), 0.03, 0.022, 0.03, 0.05, 0.195, 0), at(limb(mat('#3A3550'), 0.008, 0.03), -0.05, 0, 0), at(limb(mat('#3A3550'), 0.008, 0.03), 0.05, 0, 0))
  const hourHand = at(box(mat('#3A3550'), 0.01, 0.036, 0.004, 0, 0.018, 0), 0, 0, 0)
  const hours = group(hourHand)
  hours.position.set(0, 0.1, 0.036)
  hours.rotation.z = -Math.PI * 1.17
  const clock = group(box(mat('#3A3550'), 0.008, 0.05, 0.004, 0, 0.025, 0))
  clock.position.set(0, 0.1, 0.038)
  alarm.add(hours, clock)
  night.add(alarm)
  night.add(at(tube(mat('#FFFDF4'), 0.022, 0.022, 0.09, 12), -0.15, 0.5, -0.05), at(tube(mat(MUSTARD, 0.4), 0.05, 0.05, 0.012, 16), -0.15, 0.5, -0.05))
  g.add(night)

  // Le balai et les miettes à balayer.
  const broom = makeBroom()
  g.add(broom)
  const crumbs: Mesh[] = []
  const crumbCols = ['#B98556', '#D9A766', '#8FB27A', '#C76F4E', '#E2C290']
  for (let i = 0; i < 14; i++) {
    const c = ball(mat(crumbCols[i % crumbCols.length]), 0.032 + hash(i + 3) * 0.02, 0.008, 0.022 + hash(i + 9) * 0.014)
    c.rotation.y = hash(i + 20) * 6
    crumbs.push(c)
    g.add(c)
  }
  const puffs: Mesh[] = []
  for (let i = 0; i < 6; i++) {
    const m = new MeshStandardMaterial({ color: '#F4E6CF', transparent: true, opacity: 0, roughness: 1, depthWrite: false })
    const p = new Mesh(ball(m, 1).geometry, m)
    p.visible = false
    puffs.push(p)
    g.add(p)
  }

  // Le bureau, tourné vers la pièce.
  const desk = new Group()
  desk.position.copy(DESK.origin)
  desk.rotation.y = DESK.yaw
  const tz = DESK.topZ
  desk.add(box(wood, DESK.topW, 0.045, DESK.topD, 0, DESK.top - 0.0225, tz))
  desk.add(box(woodDark, DESK.topW - 0.08, 0.1, 0.03, 0, DESK.top - 0.095, tz + DESK.topD / 2 - 0.04))
  for (const sx of [1, -1]) {
    desk.add(box(woodDark, 0.04, DESK.top - 0.045, DESK.topD - 0.08, sx * (DESK.topW / 2 - 0.05), (DESK.top - 0.045) / 2, tz))
  }
  // Un tiroir, côté gauche de Barnabé.
  desk.add(box(wood, 0.3, 0.13, DESK.topD - 0.1, 0.32, DESK.top - 0.115, tz), ball(mat(MUSTARD, 0.4), 0.018, 0.018, 0.018, 0.32, DESK.top - 0.115, tz - DESK.topD / 2 + 0.04))
  // La lampe de bureau.
  const lamp = new Group()
  lamp.position.set(-0.41, DESK.top, tz + 0.17)
  lamp.rotation.y = Math.PI - 0.5
  lamp.add(tube(mat('#5E977E'), 0.06, 0.07, 0.02, 20), at(limb(mat('#5E977E'), 0.011, 0.2), 0, 0.02, 0, 0, 0, 0.25), at(cone(mat('#6FA98F'), 0.09, 0.11, 20), -0.085, 0.2, 0.0, 0, 0, 0.5), at(ball(glow('#FFF3C4', 1.4), 0.035, 0.035, 0.035), -0.07, 0.215, 0))
  desk.add(lamp)
  // Une pile d'enveloppes et un pot à stylos.
  for (let i = 0; i < 4; i++) desk.add(at(box(mat(i % 2 ? '#FFF6DD' : '#FDE9C2'), 0.17, 0.008, 0.11, 0.36, DESK.top + 0.004 + i * 0.009, tz - 0.12), 0.36, DESK.top + 0.004 + i * 0.009, tz - 0.12, 0, 0.2 + i * 0.12, 0))
  const pot = new Group()
  pot.position.set(DESK.pot.x, DESK.top, DESK.pot.z)
  pot.add(tube(mat('#9CCBB7'), 0.042, 0.036, 0.085, 20, true), tube(mat('#7FB3A0'), 0.036, 0.036, 0.006, 20), at(limb(mat(MUSTARD), 0.007, 0.13), 0.012, 0.01, 0.01, 0.12, 0, 0.1), at(limb(mat('#6FA98F'), 0.007, 0.12), -0.014, 0.01, 0.006, -0.1, 0, -0.16))
  ;((pot.children[0] as Mesh).material as MeshStandardMaterial) = mat('#9CCBB7')
  desk.add(pot)
  // Un encrier-tampon et un petit cadre.
  desk.add(at(tube(mat('#3A3550'), 0.035, 0.04, 0.035, 16), -0.14, DESK.top, tz + 0.19), at(tube(mat('#4E5FA8'), 0.03, 0.03, 0.006, 16), -0.14, DESK.top + 0.035, tz + 0.19))
  const chair = makeChair()
  desk.add(chair)
  const paper = makePaper()
  paper.group.position.set(DESK.paper.x, DESK.top + 0.002, DESK.paper.z)
  g.add(desk)
  g.add(paper.group)
  const pen = new Group()
  pen.add(at(cone(mat('#3A3550'), 0.007, 0.022, 10), 0, 0.022, 0, Math.PI), at(limb(mat(CORAL, 0.5), 0.0095, 0.115), 0, 0.022, 0), at(tube(mat(MUSTARD, 0.4), 0.0105, 0.0105, 0.012, 12), 0, 0.03, 0))
  g.add(pen)

  // Sur le mur du fond : une étagère, des cadres, la patère avec la casquette et la sacoche.
  const shelf = new Group()
  shelf.position.set(2.1, 1.5, ROOM.zBack + 0.11)
  shelf.add(box(woodDark, 1.1, 0.04, 0.2, 0, 0, 0))
  const bookCols = [CORAL, '#6FA98F', MUSTARD, '#7DB3E8', '#F0A88F', '#9C86E0']
  let bxk = -0.46
  for (let i = 0; i < 7; i++) {
    const w = 0.045 + hash(i + 1) * 0.03
    const h = 0.2 + hash(i + 7) * 0.08
    const bk = box(mat(bookCols[i % bookCols.length]), w, h, 0.15, bxk + w / 2, 0.02 + h / 2, 0)
    if (i === 6) {
      bk.rotation.z = 0.28
      bk.position.x += 0.03
    }
    shelf.add(bk)
    bxk += w + 0.004
  }
  shelf.add(at(tube(mat('#E9A98B'), 0.07, 0.05, 0.1, 16), 0.38, 0.02, 0), ball(mat('#7DB87A'), 0.1, 0.09, 0.09, 0.38, 0.2, 0), ball(mat('#8CC474'), 0.07, 0.07, 0.07, 0.44, 0.27, 0.02), ball(mat('#8CC474'), 0.06, 0.06, 0.06, 0.32, 0.26, -0.01))
  g.add(shelf)
  const picture = (x: number, y: number, w: number, h: number, col: string, inner: string) => {
    const p = group(box(woodDark, w, h, 0.03, 0, 0, 0), box(mat(col), w - 0.06, h - 0.06, 0.032, 0, 0, 0.002), ball(mat(inner), Math.min(w, h) * 0.22, Math.min(w, h) * 0.22, 0.004, 0, -0.01, 0.02))
    p.position.set(x, y, ROOM.zBack + 0.03)
    g.add(p)
  }
  picture(0.95, 1.72, 0.36, 0.44, '#FDF1D6', '#F0A88F')
  picture(-0.95, 1.85, 0.3, 0.3, '#DDEFD8', MUSTARD)
  // La patère.
  const pegs = new Group()
  pegs.position.set(1.62, 1.2, ROOM.zBack + 0.03)
  pegs.add(box(woodDark, 0.62, 0.07, 0.03, 0, 0, 0))
  for (const x of [-0.2, 0.2]) pegs.add(at(limb(mat(MUSTARD, 0.4), 0.014, 0.07), x, 0, 0.01, Math.PI / 2))
  pegs.add(at(tube(mat('#35508F'), 0.1, 0.11, 0.07, 20), -0.2, -0.05, 0.1, 0.25), at(tube(mat('#22335F'), 0.1, 0.1, 0.01, 20), -0.2, -0.05, 0.19, 0.25))
  pegs.children[pegs.children.length - 1].scale.set(1, 1, 0.5)
  pegs.add(ball(mat('#B7773F'), 0.14, 0.12, 0.05, 0.2, -0.33, 0.07), at(ring(mat('#8E5A2E'), 0.12, 0.012, Math.PI), 0.2, -0.2, 0.05), ball(mat(MUSTARD, 0.4), 0.018, 0.018, 0.01, 0.2, -0.33, 0.12))
  g.add(pegs)
  // Une plante au coin de la pièce.
  const plant = new Group()
  plant.position.set(2.75, 0, -2.1)
  plant.add(tube(mat('#E9A98B'), 0.2, 0.15, 0.32, 20))
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2
    const leaf = at(ball(mat(i % 2 ? '#7DB87A' : '#8CC474'), 0.07, 0.22, 0.03), Math.cos(a) * 0.1, 0.5 + hash(i) * 0.14, Math.sin(a) * 0.1, Math.sin(a) * 0.55, 0, -Math.cos(a) * 0.55)
    plant.add(leaf)
  }
  g.add(plant)
  // Un panier à courrier près de la porte.
  const basket = new Group()
  basket.position.set(-0.86, 0, -2.2)
  basket.add(tube(mat('#D9A766'), 0.19, 0.15, 0.24, 20), at(ring(mat('#B98556'), 0.19, 0.018), 0, 0.24, 0, Math.PI / 2))
  for (let i = 0; i < 3; i++) basket.add(at(box(mat(i % 2 ? '#FFF6DD' : '#FDE9C2'), 0.2, 0.012, 0.13, 0, 0.27 + i * 0.012, 0), (i - 1) * 0.03, 0.26 + i * 0.012, 0, 0.3 * i, i * 0.5, 0.15))
  g.add(basket)

  const bubbleB = makeBubble(true)
  const bubbleP = makeBubble(false)
  g.add(bubbleB.sprite, bubbleP.sprite)

  slipperL.position.set(SLIPPERS.xL, 0, SLIPPERS.z)
  slipperR.position.set(SLIPPERS.xR, 0, SLIPPERS.z)
  return { group: g, door, blanket, slipperL, slipperR, broom, crumbs, desk, chair, paper, pen, bubbleB, bubbleP, puffs, clock }
}
