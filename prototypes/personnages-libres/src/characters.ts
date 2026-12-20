// Barnabé le blaireau et Plume la chouette, repensés pour bouger.
//
// Chaque personnage est fait de volumes accrochés à un squelette : on peut le voir sous
// n'importe quel angle. Les vêtements sont des pièces portées par une partie du corps
// (manche sur le bras, col sur le buste) ou des choses souples qui pendent (bonnet, écharpe).
import { CatmullRomCurve3, DoubleSide, Group, Mesh, MeshStandardMaterial, SphereGeometry, TubeGeometry, Vector3 } from 'three'
import { at, ball, Chain, cone, group, limb, makeEye, mat, paint, ring, Sleeve, textured, tube, type Eye } from './kit'
import { clamp, lerp } from './mathx'
import { newParts, Rig, type Face, type Parts, type Pose, type Shape } from './rig'

export interface Character {
  name: string
  shape: Shape
  rig: Rig
  parts: Parts
  root: Group
  /** Applique une pose. `dt` fait vivre les choses souples ; `reset` les remet au repos. */
  apply(p: Pose, dt: number, reset?: boolean): void
  /** Pour relire une animation : le corps résumé en boules et en boudins, dans la pièce. */
  volumes(): Volume[]
}

export interface Volume {
  n: string
  a: Vector3
  b: Vector3
  r: number
}

interface Sizes {
  belly: [number, number, number, number]
  chest: [number, number, number, number]
  head: [number, number, number, number]
  arm: number
  fore: number
  hand: [number, number]
  thigh: number
  shin: number
  foot: number
  /** Le museau, s'il dépasse de la tête : centre et rayon. */
  muzzle?: [number, number, number, number]
}

/** Le corps d'un personnage, résumé en volumes simples (pour repérer ce qui se traverse). */
function volumesOf(c: { rig: Rig; parts: Parts }, z: Sizes): Volume[] {
  const { rig, parts } = c
  const at3 = (g: Group, x: number, y: number, zz: number) => new Vector3(x, y, zz).applyQuaternion(g.quaternion).add(g.position)
  const ball1 = (n: string, g: Group, v: [number, number, number, number]): Volume => {
    const p = at3(g, v[0], v[1], v[2])
    return { n, a: p, b: p, r: v[3] }
  }
  const out: Volume[] = [ball1('ventre', parts.hips, z.belly), ball1('buste', parts.chest, z.chest), ball1('tete', parts.head, z.head)]
  if (z.muzzle) out.push(ball1('museau', parts.head, z.muzzle))
  for (const [s, up, fore, hand, wrist, thigh, shin, ankle, foot] of [
    ['G', parts.upperArmL, parts.foreArmL, parts.handL, rig.wristL, parts.thighL, parts.shinL, rig.ankleL, parts.footL],
    ['D', parts.upperArmR, parts.foreArmR, parts.handR, rig.wristR, parts.thighR, parts.shinR, rig.ankleR, parts.footR],
  ] as const) {
    out.push({ n: 'bras' + s, a: up.position.clone(), b: fore.position.clone(), r: z.arm })
    out.push({ n: 'avantbras' + s, a: fore.position.clone(), b: wrist.clone(), r: z.fore })
    const h = at3(hand, 0, z.hand[0], 0)
    out.push({ n: 'main' + s, a: h, b: h, r: z.hand[1] })
    out.push({ n: 'cuisse' + s, a: thigh.position.clone(), b: shin.position.clone(), r: z.thigh })
    out.push({ n: 'jambe' + s, a: shin.position.clone(), b: ankle.clone(), r: z.shin })
    const f = at3(foot, 0, 0, 0.03)
    out.push({ n: 'pied' + s, a: f, b: f, r: z.foot })
  }
  return out
}

const _a = new Vector3()
const _d = new Vector3()
const _g = new Vector3()
const _n = new Vector3()
const XAXIS = new Vector3(1, 0, 0)

/** Tend une manche sur un membre du squelette : du haut (épaule, hanche) au bout (poignet, cheville). */
function dress(sl: Sleeve, upper: Group, lower: Group, end: Vector3): void {
  sl.update(upper.position, lower.position, end, _n.copy(XAXIS).applyQuaternion(upper.quaternion))
}

type Egg = [cx: number, cy: number, cz: number, rx: number, ry: number, rz: number]

/**
 * Une sangle qui épouse le corps : elle fait le tour du buste dans un plan penché, et chaque
 * point est posé sur la surface (le corps est donné comme une réunion d'œufs).
 */
function strapAround(m: ReturnType<typeof mat>, eggs: Egg[], cy: number, tilt: number, thick: number, turn = 0): { mesh: Mesh; low: Vector3 } {
  const pts: Vector3[] = []
  const N = 40
  for (let i = 0; i < N; i++) {
    const th = (i / N) * Math.PI * 2
    // Le plan de la sangle est penché, puis tourné vers l'avant : son point bas tombe devant la hanche.
    const hx = Math.cos(th) * Math.cos(tilt)
    const dy = -Math.cos(th) * Math.sin(tilt)
    const hz = Math.sin(th)
    const dx = hx * Math.cos(turn) - hz * Math.sin(turn)
    const dz = hx * Math.sin(turn) + hz * Math.cos(turn)
    let far = 0.05
    for (const [ex, ey, ez, rx, ry, rz] of eggs) {
      // Où la demi-droite partie du centre sort de cet œuf.
      const ox = -ex / rx
      const oy = (cy - ey) / ry
      const oz = -ez / rz
      const ax = dx / rx
      const ay = dy / ry
      const az = dz / rz
      const A = ax * ax + ay * ay + az * az
      const B = 2 * (ox * ax + oy * ay + oz * az)
      const C = ox * ox + oy * oy + oz * oz - 1
      const D = B * B - 4 * A * C
      if (D >= 0) far = Math.max(far, (-B + Math.sqrt(D)) / (2 * A))
    }
    const t = far + thick * 0.35
    pts.push(new Vector3(dx * t, cy + dy * t, dz * t))
  }
  return { mesh: new Mesh(new TubeGeometry(new CatmullRomCurve3(pts, true), 96, thick, 8, true), m), low: pts[0].clone() }
}

interface Fingers {
  curl(k: number): void
}

interface HandStyle {
  /** Où partent les doigts (écarts en x, hauteur), leurs deux phalanges, leur rayon. */
  xs: number[]
  y: number
  len: [number, number]
  r: number
  /** Aplatissement des doigts : en largeur, en épaisseur (1 : ronds). */
  wide?: number
  thick?: number
  /** Angles des deux phalanges, main ouverte puis main fermée sur un manche. */
  open?: [number, number]
  closed: [number, number]
  /** Les doigts du bord s'écartent un peu, comme les plumes d'une aile. */
  splay?: number
  thumb: { x: number; y: number; z: number; len: number }
  tipM?: ReturnType<typeof mat>
}

/**
 * Pincer une chose plate posée sur un meuble : de combien les doigts se ferment, à quelle hauteur
 * au-dessus d'elle se tient alors le milieu de la main, et jusqu'où avancent les bouts des doigts.
 * Tout se déduit de la forme de la main.
 */
function pinchOf(st: HandStyle, handOff: number, grip = 0.3): [number, number, number] {
  const open = st.open ?? [0.1, 0.08]
  const a = lerp(open[0], st.closed[0], grip)
  const b = a + lerp(open[1], st.closed[1], grip)
  const drop = st.len[0] * Math.sin(a) + st.len[1] * Math.sin(b)
  const reach = st.y - handOff + st.len[0] * Math.cos(a) + st.len[1] * Math.cos(b)
  return [grip, st.r * (st.thick ?? 1) + drop + 0.002, reach]
}

/**
 * Tenir une chose ronde dans la paume : pour quelques rayons, de combien les doigts se ferment
 * pour venir se poser dessus sans y entrer. `palm` est la demi-épaisseur de la paume.
 */
function graspOf(st: HandStyle, handOff: number, palm: number): { palm: number; wrap: [number, number][] } {
  const open = st.open ?? [0.1, 0.08]
  const rf = st.r * (st.thick ?? 1)
  const seg = (ay: number, az: number, by: number, bz: number, cy: number, cz: number) => {
    const u = clamp(((cy - ay) * (by - ay) + (cz - az) * (bz - az)) / ((by - ay) ** 2 + (bz - az) ** 2))
    return Math.hypot(cy - ay - (by - ay) * u, cz - az - (bz - az) * u)
  }
  const wrap: [number, number][] = []
  for (const r of [0.02, 0.03, 0.04, 0.05, 0.065, 0.08, 0.1, 0.13]) {
    // La chose est contre la paume, devant le milieu de la main.
    const cz = palm + 0.004 + r
    let best = 0
    for (let g = 0; g <= 1.0001; g += 0.02) {
      const a = lerp(open[0], st.closed[0], g)
      const b = a + lerp(open[1], st.closed[1], g)
      const y0 = st.y - handOff
      const y1 = y0 + st.len[0] * Math.cos(a)
      const z1 = st.len[0] * Math.sin(a)
      const y2 = y1 + st.len[1] * Math.cos(b)
      const z2 = z1 + st.len[1] * Math.sin(b)
      if (Math.min(seg(y0, 0, y1, z1, 0, cz), seg(y1, z1, y2, z2, 0, cz)) < r + rf + 0.002) break
      best = g
    }
    wrap.push([r, best])
  }
  return { palm, wrap }
}

/**
 * Les doigts d'une main. Fermés, ils font le tour d'un manche tenu DEVANT la paume, et le pouce
 * passe de l'autre côté : rien ne se croise, ni les doigts entre eux, ni le pouce et les doigts.
 */
function fingers(hand: Group, m: ReturnType<typeof mat>, side: number, st: HandStyle): Fingers {
  const list: Group[] = []
  const wide = st.wide ?? 1
  const thick = st.thick ?? 1
  const open = st.open ?? [0.1, 0.08]
  st.xs.forEach((x, i) => {
    const f = new Group()
    f.position.set(x, st.y, 0)
    f.rotation.z = -(st.splay ?? 0) * (i - (st.xs.length - 1) / 2)
    const bend = new Group()
    const seg = limb(m, st.r, st.len[0])
    seg.scale.set(wide, 1, thick)
    bend.add(seg)
    const tip = new Group()
    tip.position.set(0, st.len[0], 0)
    const seg2 = limb(st.tipM ?? m, st.r * 0.94, st.len[1])
    seg2.scale.set(wide, 1, thick)
    tip.add(seg2)
    bend.add(tip)
    f.add(bend)
    f.userData.bend = bend
    f.userData.tip = tip
    hand.add(f)
    list.push(f)
  })
  const thumb = new Group()
  thumb.position.set(side * st.thumb.x, st.thumb.y, st.thumb.z)
  const ts = limb(st.tipM ?? m, st.r, st.thumb.len)
  ts.scale.set(wide, 1, thick)
  thumb.add(ts)
  hand.add(thumb)
  return {
    curl(k) {
      const c = clamp(k)
      for (const f of list) {
        ;(f.userData.bend as Group).rotation.x = lerp(open[0], st.closed[0], c)
        ;(f.userData.tip as Group).rotation.x = lerp(open[1], st.closed[1], c)
      }
      // Ouvert, le pouce part sur le côté ; fermé, il pointe vers l'avant, sous le manche.
      thumb.rotation.set(lerp(0.15, 1.5, c), 0, -side * lerp(0.75, 0, c))
    },
  }
}

// ─── Barnabé ─────────────────────────────────────────────────────────────────

const BARNABE_HAND: HandStyle = { xs: [-0.035, 0, 0.035], y: 0.09, len: [0.04, 0.034], r: 0.017, closed: [1.0, 1.15], thumb: { x: 0.052, y: 0.03, z: 0.006, len: 0.036 } }
const PLUME_HAND: HandStyle = {
  xs: [-0.034, 0, 0.034], y: 0.055, len: [0.05, 0.042], r: 0.0165, thick: 0.5, splay: 0.16,
  open: [0.06, 0.05], closed: [0.85, 0.9], thumb: { x: 0.05, y: 0.02, z: 0.002, len: 0.04 },
}

const B = {
  fur: '#9A9BA8',
  dark: '#3F3E4B',
  white: '#FBF6EC',
  nose: '#2A2630',
  pyj: '#7DB3E8',
  pyjDeep: '#5E97D3',
  cream: '#FFF3D6',
  cap: '#E8675C',
  pink: '#F2A0A0',
  mouth: '#8A3B3B',
}

export const BARNABE_SHAPE: Shape = {
  hipX: 0.105, hipDrop: 0.05, thigh: 0.2, shin: 0.2, ankle: 0.05,
  waist: 0.16, neck: 0.28, shoulderX: 0.2, shoulderY: 0.2, upperArm: 0.22, foreArm: 0.22,
  stand: 0.05 + 0.05 + 0.4 * 0.985,
  body: [
    { on: 'hips', c: [0, 0.09, 0.012], r: [0.24, 0.235, 0.22] },
    { on: 'chest', c: [0, 0.12, 0], r: [0.2, 0.19, 0.18] },
    { on: 'head', c: [0, 0.16, 0], r: [0.225, 0.2, 0.2] },
    { on: 'head', c: [0, 0.105, 0.165], r: [0.105, 0.082, 0.13] },
  ],
  handR: 0.056, armR: 0.068, legR: 0.082, handOff: 0.06, armOut: 0.125, palm: 0.046, headDown: 0.5,
  fingers: [0.125, 0.036],
  hand: BARNABE_HAND,
  pinch: pinchOf(BARNABE_HAND, 0.06),
  grasp: graspOf(BARNABE_HAND, 0.06, 0.027),
}

const BARNABE_SIZES: Sizes = {
  belly: [0, 0.09, 0.012, 0.215], chest: [0, 0.12, 0, 0.18], head: [0, 0.16, 0, 0.2],
  arm: 0.066, fore: 0.058, hand: [0.06, 0.05], thigh: 0.08, shin: 0.07, foot: 0.05,
  muzzle: [0, 0.105, 0.2, 0.085],
}
const PLUME_SIZES: Sizes = {
  belly: [0, 0.035, 0, 0.21], chest: [0, 0.05, 0, 0.17], head: [0, 0.09, 0, 0.215],
  arm: 0.036, fore: 0.034, hand: [0.05, 0.04], thigh: 0.03, shin: 0.02, foot: 0.03,
}

function stripes(base: string, line: string, n: number) {
  return paint(64, 8, (c) => {
    c.fillStyle = base
    c.fillRect(0, 0, 64, 8)
    c.fillStyle = line
    c.fillRect(24, 0, 16, 8)
  }, n, 1)
}

function stripeBand(m: ReturnType<typeof mat>, left: boolean): Mesh {
  const deg = Math.PI / 180
  const geo = left
    ? new SphereGeometry(1, 40, 10, -72 * deg, 196 * deg, 50 * deg, 30 * deg)
    : new SphereGeometry(1, 40, 10, 56 * deg, 196 * deg, 50 * deg, 30 * deg)
  geo.rotateZ(left ? -Math.PI / 2 : Math.PI / 2)
  return new Mesh(geo, m)
}

export function makeBarnabe(): Character {
  const parts = newParts()
  const shape = BARNABE_SHAPE
  const rig = new Rig(shape, parts, 0.19)
  const pyj = textured(stripes(B.pyj, B.cream, 14))
  const pyjPlain = mat(B.pyj)
  const dark = mat(B.dark)
  const white = mat(B.white)
  const cream = mat(B.cream)

  // Le bas du corps : le pantalon. La veste vient par-dessus et s'arrête net à la taille,
  // avec un simple liseré : ni bourrelet ni ceinture.
  const pants = ball(pyj, 0.229, 0.224, 0.209, 0, 0.09, 0.012, 36)
  const HEM = 1.78
  const jacketM = new MeshStandardMaterial({ map: pyj.map, roughness: 0.85, side: DoubleSide })
  const belly = new Mesh(new SphereGeometry(1, 40, 20, 0, Math.PI * 2, 0, HEM), jacketM)
  belly.scale.set(0.24, 0.235, 0.22)
  belly.position.set(0, 0.09, 0.012)
  const piping = at(ring(mat(B.cream), 1, 0.018, Math.PI * 2, 48), 0, 0.09 + 0.235 * Math.cos(HEM), 0.012, Math.PI / 2)
  piping.scale.set(0.24 * Math.sin(HEM), 0.22 * Math.sin(HEM), 0.2)
  const tail = group(ball(mat(B.fur), 0.06, 0.055, 0.085, 0, 0, -0.05), ball(white, 0.04, 0.036, 0.04, 0, 0.005, -0.115))
  tail.position.set(0, -0.03, -0.17)
  parts.hips.add(pants, belly, piping, tail)

  // Le buste.
  const chest = ball(pyj, 0.2, 0.19, 0.18, 0, 0.12, 0, 36)
  const collar = at(ring(cream, 0.1, 0.03), 0, 0.265, 0.005, Math.PI / 2)
  const buttons = group(ball(cream, 0.02, 0.02, 0.012, 0, 0.205, 0.158), ball(cream, 0.02, 0.02, 0.012, 0, 0.13, 0.178), ball(cream, 0.02, 0.02, 0.012, 0, 0.055, 0.17))
  parts.chest.add(chest, collar, buttons)

  // Une poche sur le cœur, un mouchoir qui dépasse, et un liseré au bas de la veste.
  const pocket = group(
    at(ball(mat(B.pyjDeep), 0.05, 0.045, 0.012), 0, 0, 0),
    at(ball(pyjPlain, 0.043, 0.038, 0.013), 0, -0.004, 0.002),
    at(ball(white, 0.024, 0.02, 0.012), 0.008, 0.034, 0.002, 0, 0, 0.3),
    at(ball(mat(B.cap), 0.01, 0.01, 0.006), 0.012, 0.04, 0.012),
  )
  pocket.position.set(0.105, 0.14, 0.143)
  pocket.rotation.set(-0.12, 0.62, 0)
  const lapels = group(
    at(ball(cream, 0.05, 0.026, 0.014), 0.05, 0.25, 0.108, -0.5, 0.35, -0.55),
    at(ball(cream, 0.05, 0.026, 0.014), -0.05, 0.25, 0.108, -0.5, -0.35, 0.55),
  )
  parts.chest.add(pocket, lapels)

  // Les bras et les jambes : chaque membre est une seule manche souple, sans articulation visible.
  const sleeveM = textured(stripes(B.pyj, B.cream, 7))
  const legM = textured(stripes(B.pyj, B.cream, 9))
  const hands: Fingers[] = []
  const arms: Sleeve[] = []
  const legs: Sleeve[] = []
  for (const side of [1, -1]) {
    const fore = side > 0 ? parts.foreArmL : parts.foreArmR
    const hand = side > 0 ? parts.handL : parts.handR
    const arm = new Sleeve(sleeveM, (t) => lerp(0.074, 0.058, t), 1, 1, 18)
    arms.push(arm)
    parts.root.add(arm.mesh)
    fore.add(at(ring(cream, 0.054, 0.014), 0, shape.foreArm - 0.02, 0, Math.PI / 2))
    // La patte : une paume plate, des coussinets roses, trois doigts et un pouce.
    hand.add(ball(dark, 0.054, 0.052, 0.027, 0, 0.05, 0))
    hand.add(ball(mat(B.pink), 0.024, 0.02, 0.006, 0, 0.046, 0.023), ball(mat(B.pink), 0.009, 0.009, 0.005, -0.028, 0.08, 0.02), ball(mat(B.pink), 0.009, 0.009, 0.005, 0.028, 0.08, 0.02))
    hands.push(fingers(hand, dark, side, BARNABE_HAND))
  }
  for (const side of [1, -1]) {
    const shin = side > 0 ? parts.shinL : parts.shinR
    const foot = side > 0 ? parts.footL : parts.footR
    const leg = new Sleeve(legM, (t) => lerp(0.09, 0.072, t), 1, 1, 18)
    legs.push(leg)
    parts.root.add(leg.mesh)
    shin.add(at(ring(cream, 0.068, 0.014), 0, shape.shin - 0.03, 0, Math.PI / 2))
    foot.add(ball(dark, 0.068, 0.046, 0.1, 0, -0.004, 0.04), ball(dark, 0.05, 0.045, 0.05, 0, 0, -0.01))
  }

  // La tête.
  const H = parts.head
  const hy = 0.16
  H.add(ball(white, 0.225, 0.2, 0.2, 0, hy, 0, 40))
  for (const left of [true, false]) {
    const band = stripeBand(dark, left)
    band.scale.set(0.229, 0.2035, 0.2035)
    band.position.set(0, hy, 0)
    H.add(band)
  }
  // L'arrière du crâne est gris, comme le dos.
  const back = new Mesh(new SphereGeometry(1, 32, 16, Math.PI, Math.PI, 0, Math.PI), mat(B.fur))
  back.scale.set(0.2265, 0.2015, 0.2015)
  back.position.set(0, hy, 0)
  back.rotation.x = -0.35
  H.add(back)
  // Le museau, la truffe, la bouche.
  H.add(ball(white, 0.105, 0.082, 0.13, 0, 0.105, 0.165, 28))
  H.add(ball(mat(B.nose, 0.3), 0.042, 0.032, 0.03, 0, 0.135, 0.286))
  const ink = mat('#2D3047')
  const smileL = at(ring(ink, 0.024, 0.0048, Math.PI), 0.024, 0.094, 0.279, -0.25, 0.25, Math.PI)
  const smileR = at(ring(ink, 0.024, 0.0048, Math.PI), -0.024, 0.094, 0.279, -0.25, -0.25, Math.PI)
  H.add(at(limb(ink, 0.0045, 0.022), 0, 0.094, 0.288, 0.1))
  H.add(smileL, smileR)
  H.add(ball(mat(B.mouth), 0.058, 0.03, 0.075, 0, 0.062, 0.175))
  const jaw = new Group()
  jaw.position.set(0, 0.07, 0.09)
  jaw.add(ball(white, 0.074, 0.03, 0.09, 0, -0.03, 0.085), ball(mat(B.pink), 0.036, 0.011, 0.04, 0, -0.01, 0.062))
  H.add(jaw)
  // Les joues en bataille : des mèches blanches pointues, comme sur le dessin.
  for (const s of [1, -1]) {
    for (const [y, z, r, l, a] of [[0.158, 0.02, 0.046, 0.066, 1.3], [0.106, 0.035, 0.052, 0.078, 1.62], [0.05, 0.045, 0.048, 0.07, 1.98]] as const) {
      const tuft = at(cone(white, r, l, 10), s * 0.172, y, z, 0, 0, -s * a)
      tuft.scale.set(1, 1, 0.62)
      H.add(tuft)
    }
  }
  const cheeks: Mesh[] = []
  for (const s of [1, -1]) {
    const c = ball(mat(B.pink), 0.034, 0.024, 0.01, s * 0.152, 0.118, 0.143)
    c.rotation.y = s * 0.85
    cheeks.push(c)
    H.add(c)
  }
  // Les yeux, dans les bandes sombres.
  const eyes: Eye[] = []
  const eyeYaw = 0.34
  for (const s of [1, -1]) {
    const e = makeEye(0.066, B.dark, '#9A6B3F', 0.58, '#C9925A')
    e.group.position.set(s * 0.094, 0.192, 0.152)
    e.group.rotation.set(-0.12, s * eyeYaw, 0)
    H.add(e.group)
    eyes.push(e)
  }
  // Les sourcils blancs et broussailleux.
  const brows: Group[] = []
  for (const s of [1, -1]) {
    const b = group(ball(white, 0.034, 0.022, 0.02, -s * 0.03, -0.004, 0.004), ball(white, 0.036, 0.025, 0.022, 0, 0.004, 0.002), ball(white, 0.03, 0.02, 0.018, s * 0.032, 0.002, -0.006), ball(white, 0.02, 0.014, 0.014, s * 0.056, -0.004, -0.014))
    b.position.set(s * 0.094, 0.272, 0.142)
    b.rotation.y = s * 0.34
    b.userData.side = s
    brows.push(b)
    H.add(b)
  }
  // Les oreilles.
  const ears: Group[] = []
  for (const s of [1, -1]) {
    const e = group(ball(dark, 0.062, 0.062, 0.032), ball(mat(B.pink), 0.036, 0.036, 0.02, 0, 0.002, 0.02))
    e.position.set(s * 0.2, 0.262, -0.01)
    e.rotation.set(0, s * 0.3, -s * 0.85)
    e.userData.side = s
    ears.push(e)
    H.add(e)
  }
  // Le bonnet de nuit : un bord, une calotte, puis une pointe souple et son pompon.
  const cap = new Group()
  cap.position.set(0, 0.318, -0.02)
  cap.rotation.x = -0.2
  cap.add(at(ring(white, 0.122, 0.034), 0, 0, 0, Math.PI / 2), ball(mat(B.cap), 0.128, 0.1, 0.126, 0, 0.028, 0))
  H.add(cap)
  const pompon = ball(white, 0.05, 0.05, 0.05)
  const capTip = new Chain(3, 0.085, mat(B.cap), (i) => [0.08, 0.06, 0.042, 0.028][i], 1, pompon)
  const headBall = { c: new Vector3(), r: 0.215 }
  capTip.avoid.push(headBall)
  capTip.gravity = 3.4
  parts.root.add(capTip.group)

  const face = (f: Face) => {
    // Les paupières lourdes du blaireau : jamais tout à fait ouvertes.
    eyes[0].lids(lerp(0.16, 1, f.lidL), f.lidLow)
    eyes[1].lids(lerp(0.16, 1, f.lidR), f.lidLow)
    for (const [i, s] of [[0, 1], [1, -1]] as const) {
      _g.copy(rig.gaze).applyAxisAngle(_a.set(0, 1, 0), -s * eyeYaw)
      eyes[i].gaze(_g)
    }
    for (const b of brows) {
      const s = b.userData.side as number
      b.position.y = 0.272 + f.browH * 0.022
      b.rotation.z = s * f.browA * 0.5
    }
    jaw.rotation.x = f.mouth * 0.62
    const sm = lerp(0.45, 1.5, clamp((f.smile + 1) / 2))
    smileL.scale.set(1, sm, 1)
    smileR.scale.set(1, sm, 1)
    const k = 0.6 + 0.9 * clamp(f.blush)
    for (const c of cheeks) c.scale.set(0.034 * k, 0.024 * k, 0.01)
  }

  return {
    name: 'Barnabé', shape, rig, parts, root: parts.root,
    volumes: () => volumesOf({ rig, parts }, BARNABE_SIZES),
    apply(p, dt, reset) {
      rig.apply(p)
      dress(arms[0], parts.upperArmL, parts.foreArmL, rig.wristL)
      dress(arms[1], parts.upperArmR, parts.foreArmR, rig.wristR)
      dress(legs[0], parts.thighL, parts.shinL, rig.ankleL)
      dress(legs[1], parts.thighR, parts.shinR, rig.ankleR)
      chest.scale.set(0.2 * (1 + p.breath * 0.03), 0.19 * (1 + p.breath * 0.025), 0.18 * (1 + p.breath * 0.07))
      belly.scale.set(0.24, 0.235, 0.22 * (1 + p.breath * 0.03))
      hands[0].curl(p.gripL)
      hands[1].curl(p.gripR)
      tail.rotation.set(-0.3 + p.tail * 0.4, Math.sin(p.tail * 3) * 0.2, 0)
      for (const e of ears) e.rotation.z = -(e.userData.side as number) * (0.85 - p.ears * 0.3)
      face(p.face)
      // La pointe du bonnet : accrochée au sommet de la calotte, elle tombe sur le côté.
      headBall.c.set(0, 0.16, 0).applyQuaternion(rig.headQ).add(rig.headP)
      _a.set(0.015, 0.41, -0.05).applyQuaternion(rig.headQ).add(rig.headP)
      _d.set(0.55, 0.55, -0.45).normalize().applyQuaternion(rig.headQ)
      if (reset) capTip.reset(_a, _d)
      else capTip.update(_a, _d, dt, 26)
    },
  }
}

// ─── Plume ───────────────────────────────────────────────────────────────────
//
// La même Plume que dans le jeu : un œuf turquoise, un grand masque clair, deux très grands
// yeux bruns, des sourcils et des aigrettes bleus, un petit bec bombé, le ventre crème à
// écailles, les ailes à trois rangs de plumes et le bout vert.

const P = {
  body: '#2FB3C2',
  light: '#63D0DA',
  dark: '#1E8FA3',
  deep: '#17788A',
  tuft: '#2A6FB0',
  tuftLight: '#4C93D6',
  face: '#FDF1D6',
  faceShade: '#F1DDB4',
  belly: '#FBE29A',
  bellyLight: '#FFF2C2',
  scallop: '#E7B85C',
  tip: '#8BCF4E',
  beak: '#F59A2A',
  beakLight: '#FFC366',
  beakDark: '#D97B12',
  mouth: '#8A3B2A',
  feet: '#F2A33A',
  feetDark: '#D4862A',
  iris: '#8A5426',
  cheek: '#F7A4A0',
  scarf: '#F0655A',
  scarfDark: '#D44F47',
  capBlue: '#35508F',
  gold: '#F6C445',
  bag: '#B7773F',
  bagDark: '#8E5A2E',
}

export const PLUME_SHAPE: Shape = {
  hipX: 0.075, hipDrop: 0.085, thigh: 0.09, shin: 0.1, ankle: 0.03,
  waist: 0.13, neck: 0.165, shoulderX: 0.2, shoulderY: 0.08, upperArm: 0.16, foreArm: 0.15,
  stand: 0.03 + 0.085 + 0.19 * 0.985,
  body: [
    { on: 'hips', c: [0, 0.035, 0], r: [0.24, 0.205, 0.218] },
    { on: 'chest', c: [0, 0.05, 0], r: [0.205, 0.15, 0.192] },
    { on: 'head', c: [0, 0.09, 0], r: [0.25, 0.215, 0.222] },
  ],
  handR: 0.03, armR: 0.03, handOff: 0.05, armOut: 0.075, restPole: [0.12, -0.25, -1], palm: 0.02, headDown: 0.16,
  fingers: [0.105, 0.026],
  hand: PLUME_HAND,
  pinch: pinchOf(PLUME_HAND, 0.05),
  grasp: graspOf(PLUME_HAND, 0.05, 0.013),
  bendMax: 0.08,
}

/** Le plumage : la couleur du corps, avec de petites plumes en écailles un ton plus sombre. */
function plumage(base: string, line: string, light: string, repX: number, repY: number) {
  return textured(paint(128, 128, (c) => {
    c.fillStyle = base
    c.fillRect(0, 0, 128, 128)
    c.lineCap = 'round'
    for (let row = 0; row < 4; row++) {
      for (let col = -1; col < 4; col++) {
        const x = col * 32 + (row % 2 ? 16 : 0) + 16
        const y = row * 32 + 10
        c.strokeStyle = line
        c.globalAlpha = 0.34
        c.lineWidth = 3
        c.beginPath()
        c.arc(x, y, 12, 0.12 * Math.PI, 0.88 * Math.PI)
        c.stroke()
        c.strokeStyle = light
        c.globalAlpha = 0.22
        c.lineWidth = 2
        c.beginPath()
        c.arc(x, y - 4, 12, 0.2 * Math.PI, 0.8 * Math.PI)
        c.stroke()
      }
    }
    c.globalAlpha = 1
  }, repX, repY))
}

export function makePlume(): Character {
  const parts = newParts()
  const shape = PLUME_SHAPE
  const rig = new Rig(shape, parts, 0.11)
  const body = plumage(P.body, P.deep, P.light, 5, 3)
  const bodyPlain = mat(P.body)
  const dark = mat(P.dark)
  const deep = mat(P.deep)
  const orange = mat(P.feet)
  const scallops = textured(paint(128, 128, (c) => {
    const g = c.createLinearGradient(0, 0, 0, 128)
    g.addColorStop(0, P.bellyLight)
    g.addColorStop(1, P.belly)
    c.fillStyle = g
    c.fillRect(0, 0, 128, 128)
    c.strokeStyle = P.scallop
    c.lineWidth = 4
    c.lineCap = 'round'
    for (let row = 0; row < 5; row++) {
      for (let col = -1; col < 5; col++) {
        const x = col * 32 + (row % 2 ? 16 : 0) + 16
        const y = row * 26 + 10
        c.beginPath()
        c.arc(x, y, 10, 0.15 * Math.PI, 0.85 * Math.PI)
        c.stroke()
      }
    }
  }, 2, 1.5))

  // Le corps : un œuf. Le bas (bassin) et le haut (buste) se recouvrent, la tête vient coiffer le tout.
  const belly = ball(body, 0.24, 0.205, 0.218, 0, 0.035, 0, 40)
  const bellyPatch = ball(scallops, 0.168, 0.17, 0.1, 0, 0.02, 0.128, 32)
  const tail = group(at(cone(deep, 0.085, 0.17, 12), 0, 0, 0), at(cone(dark, 0.055, 0.12, 10), 0, 0.005, 0.012))
  tail.children.forEach((c) => c.scale.set(1, 1, 0.4))
  tail.position.set(0.03, -0.06, -0.16)
  tail.rotation.x = -2.1
  parts.hips.add(belly, bellyPatch, tail)
  // Les plumes ébouriffées sur les côtés.
  for (const s of [1, -1]) {
    for (const [y, r, l] of [[0.1, 0.034, 0.075], [0.055, 0.038, 0.085], [0.005, 0.034, 0.075]] as const) {
      const f = at(cone(dark, r, l, 8), s * 0.205, y, -0.01, 0, 0, -s * 2.05)
      f.scale.set(1, 1, 0.6)
      parts.hips.add(f)
    }
  }
  const chest = ball(body, 0.205, 0.15, 0.192, 0, 0.05, 0, 40)
  const chestPatch = ball(scallops, 0.14, 0.1, 0.075, 0, 0.03, 0.128, 28)
  parts.chest.add(chest, chestPatch)

  // Les ailes : une seule manche plate de l'épaule au bout. Les plumes sont de vraies lames
  // fines, rangées comme des tuiles du côté du coude : un rang clair près de l'épaule, un rang
  // sombre le long de l'avant-bras, puis les grandes plumes du bout, vertes à la pointe.
  const wingM = textured(paint(8, 64, (c) => {
    const g = c.createLinearGradient(0, 64, 0, 0)
    g.addColorStop(0, P.body)
    g.addColorStop(0.5, P.dark)
    g.addColorStop(1, P.deep)
    c.fillStyle = g
    c.fillRect(0, 0, 8, 64)
  }))
  const featherGeo = new SphereGeometry(1, 14, 10)
  const hands: Fingers[] = []
  const wings: Sleeve[] = []
  for (const side of [1, -1]) {
    const up = side > 0 ? parts.upperArmL : parts.upperArmR
    const fore = side > 0 ? parts.foreArmL : parts.foreArmR
    const hand = side > 0 ? parts.handL : parts.handR
    const wing = new Sleeve(wingM, (t) => lerp(0.05, 0.04, t), 0.5, 1.2, 16, 0.5)
    wings.push(wing)
    parts.root.add(wing.mesh)
    /** Une plume : elle part du bras à la hauteur `y`, file vers le bout de l'aile et s'écarte du côté du coude. */
    const feather = (g: Group, m: ReturnType<typeof mat>, y: number, len: number, w: number, tilt: number, layer: number) => {
      const f = new Mesh(featherGeo, m)
      f.scale.set(0.0065, len / 2, w)
      f.rotation.x = tilt
      // Chaque rang est posé un rien plus à l'extérieur que le précédent : les plumes se recouvrent sans se couper.
      f.position.set(side * 0.004 * layer, y + (len / 2) * Math.cos(tilt), 0.018 + (len / 2) * Math.sin(tilt))
      g.add(f)
    }
    feather(up, bodyPlain, 0.0, 0.085, 0.03, 0.34, 0)
    feather(up, bodyPlain, 0.04, 0.085, 0.03, 0.3, 1)
    feather(up, bodyPlain, 0.08, 0.08, 0.028, 0.26, 2)
    feather(fore, dark, -0.03, 0.115, 0.03, 0.46, 3)
    feather(fore, deep, 0.005, 0.115, 0.03, 0.4, 4)
    feather(fore, dark, 0.04, 0.11, 0.03, 0.34, 5)
    feather(fore, deep, 0.075, 0.1, 0.028, 0.28, 6)
    // Le bout de l'aile : une paume plate et trois grandes plumes qui servent de doigts.
    hand.add(ball(deep, 0.046, 0.036, 0.013, 0, 0.03, 0))
    hands.push(fingers(hand, deep, side, { ...PLUME_HAND, tipM: mat(P.tip) }))
  }

  // Les pattes : le haut dans les plumes, le bas orange, trois doigts.
  const legM = textured(paint(4, 64, (c) => {
    c.fillStyle = P.feet
    c.fillRect(0, 0, 4, 64)
    c.fillStyle = P.dark
    c.fillRect(0, 36, 4, 28)
  }))
  const legs: Sleeve[] = []
  for (const side of [1, -1]) {
    const foot = side > 0 ? parts.footL : parts.footR
    const leg = new Sleeve(legM, (t) => (t < 0.42 ? lerp(0.056, 0.03, t / 0.42) : 0.023), 1, 1, 12, 0.4, 14)
    legs.push(leg)
    parts.root.add(leg.mesh)
    for (const a of [-0.5, 0, 0.5]) {
      const toe = limb(orange, 0.02, 0.078)
      toe.rotation.set(Math.PI / 2, 0, 0)
      const nail = ball(mat(P.feetDark), 0.012, 0.01, 0.016, 0, 0.006, 0.092)
      const g = group(toe, nail)
      g.rotation.y = a
      g.position.set(0, -0.012, 0.005)
      foot.add(g)
    }
    foot.add(ball(orange, 0.03, 0.024, 0.03, 0, -0.006, 0), ball(mat('#FFC870'), 0.02, 0.008, 0.02, 0, 0.012, 0.012))
  }

  // La tête : elle coiffe le corps, et le visage en occupe tout le devant.
  const H = parts.head
  const hy = 0.09
  const RX_ = 0.25
  const RY_ = 0.215
  const RZ_ = 0.222
  /** Un point de la surface de la tête, donné par deux angles (vers le côté, vers le haut). */
  const on = (yaw: number, pitch: number, k = 1): [number, number, number] => [RX_ * k * Math.sin(yaw) * Math.cos(pitch), hy + RY_ * k * Math.sin(pitch), RZ_ * k * Math.cos(yaw) * Math.cos(pitch)]
  H.add(ball(body, RX_, RY_, RZ_, 0, hy, 0, 48))
  const faceM = mat(P.face)
  const cheeks: Mesh[] = []
  for (const s of [1, -1]) {
    // Le masque : deux grands disques clairs qui se rejoignent au milieu, en léger relief.
    const disc = ball(faceM, 0.142, 0.14, 0.04, ...on(s * 0.4, 0.06, 0.87), 36)
    disc.rotation.set(-0.06, s * 0.42, 0)
    H.add(disc)
    // Les aigrettes : deux plumes bleues dressées, plus claires au cœur.
    const tuft = group(at(cone(mat(P.tuft), 0.058, 0.17, 12), 0, 0, 0), at(cone(mat(P.tuftLight), 0.034, 0.115, 10), 0, 0.004, 0.02))
    tuft.children.forEach((c) => c.scale.set(1, 1, 0.5))
    tuft.position.set(...on(s * 0.72, 0.95, 0.9))
    tuft.rotation.set(-0.12, 0, -s * 0.6)
    H.add(tuft)
    const c = ball(mat(P.cheek), 0.034, 0.022, 0.008, ...on(s * 0.74, -0.27, 0.985))
    c.rotation.set(0.25, s * 0.76, 0)
    cheeks.push(c)
    H.add(c)
  }
  // Le bas du masque, sous le bec.
  const chin = ball(faceM, 0.1, 0.075, 0.04, ...on(0, -0.2, 0.86), 28)
  chin.rotation.x = 0.2
  H.add(chin)
  const eyes: Eye[] = []
  const eyeYaw = 0.36
  const eyeAt = on(eyeYaw, 0.08, 0.985)
  for (const s of [1, -1]) {
    const e = makeEye(0.079, P.face, P.iris, 0.5)
    e.group.position.set(s * eyeAt[0], eyeAt[1], eyeAt[2])
    e.group.rotation.set(-0.08, s * eyeYaw, 0)
    H.add(e.group)
    eyes.push(e)
  }
  // Les sourcils : deux arcs bleus, doux, posés au-dessus des yeux.
  const brows: Group[] = []
  const browY = eyeAt[1] + 0.058
  for (const s of [1, -1]) {
    const arc = ring(mat(P.tuft), 0.085, 0.0105, 1.15, 14)
    arc.rotation.z = Math.PI / 2 - 1.15 / 2
    arc.position.y = -0.05
    const b = group(arc)
    b.position.set(s * eyeAt[0], browY, eyeAt[2] + 0.034)
    b.rotation.set(-0.3, s * eyeYaw, 0)
    b.userData.side = s
    brows.push(b)
    H.add(b)
  }
  // Le bec : petit, large et bombé, la pointe vers le bas, un reflet clair dessus.
  const beak = new Group()
  beak.position.set(...on(0, -0.02, 0.975))
  const beakM = mat(P.beak)
  const tipCone = at(cone(beakM, 0.047, 0.066, 18), 0, 0, 0.004, Math.PI - 0.42)
  tipCone.scale.set(1, 1, 0.8)
  beak.add(ball(beakM, 0.0475, 0.03, 0.04, 0, 0.004, 0.004), tipCone, at(ball(mat(P.beakLight), 0.024, 0.008, 0.012), -0.006, 0.02, 0.03, -0.55))
  const beakLow = new Group()
  beakLow.position.set(0, -0.014, -0.006)
  const low = at(cone(mat(P.beakDark), 0.034, 0.046, 14), 0, 0, 0, Math.PI - 0.2)
  low.scale.set(1, 1, 0.7)
  beakLow.add(low, ball(mat(P.mouth), 0.026, 0.01, 0.02, 0, -0.004, 0.006))
  beak.add(beakLow)
  H.add(beak)

  // La casquette de factrice, posée entre les aigrettes.
  const cap = new Group()
  cap.position.set(0, hy + RY_ * 0.9, -0.05)
  cap.rotation.x = -0.3
  cap.scale.setScalar(0.92)
  const visor = at(tube(mat('#22335F'), 0.105, 0.105, 0.012, 24), 0, 0.012, 0.09)
  visor.scale.set(1, 1, 0.8)
  cap.add(tube(mat(P.capBlue), 0.11, 0.12, 0.065, 28), at(tube(mat(P.capBlue), 0.125, 0.11, 0.028, 28), 0, 0.063, 0), at(ball(mat(P.capBlue), 0.125, 0.02, 0.125), 0, 0.09, 0), at(ring(mat(P.gold), 0.117, 0.011), 0, 0.02, 0, Math.PI / 2), visor, ball(mat(P.gold), 0.022, 0.022, 0.01, 0, 0.052, 0.113), ball(mat(P.scarf), 0.01, 0.01, 0.006, 0, 0.052, 0.122))
  H.add(cap)

  // L'écharpe : un tour de cou rayé, un nœud, et deux pans souples.
  const scarfM = textured(paint(64, 8, (c) => {
    c.fillStyle = P.scarf
    c.fillRect(0, 0, 64, 8)
    c.fillStyle = P.scarfDark
    c.fillRect(0, 0, 14, 8)
    c.fillStyle = '#FFD9A8'
    c.fillRect(30, 0, 5, 8)
  }, 9, 1))
  const scarfPlain = mat(P.scarf)
  const neckRing = at(ring(scarfM, 0.198, 0.03, Math.PI * 2, 40), 0, 0.1, 0.004, Math.PI / 2)
  neckRing.scale.set(1, 0.9, 1)
  parts.chest.add(neckRing, ball(scarfPlain, 0.042, 0.038, 0.034, 0.085, 0.1, 0.168))
  const tails = [new Chain(3, 0.046, scarfPlain, () => 0.028, 0.36), new Chain(3, 0.038, scarfPlain, () => 0.026, 0.36)]
  for (const t of tails) {
    t.gravity = 3.0
    parts.root.add(t.group)
  }

  // La sacoche : une sangle en travers du buste et un sac qui se balance à la hanche.
  // (Les œufs sont donnés dans le repère du buste : le buste, puis le ventre.)
  const BAG_TURN = 0.95
  const strap = strapAround(mat(P.bagDark), [[0, 0.05, 0, 0.205, 0.15, 0.192], [0, 0.035 - shape.waist, 0, 0.24, 0.205, 0.218]], -0.02, 0.72, 0.012, BAG_TURN)
  parts.chest.add(strap.mesh)
  const bag = new Group()
  bag.add(
    ball(mat(P.bag), 0.09, 0.074, 0.042, 0, -0.07, 0),
    at(ball(mat(P.bagDark), 0.093, 0.046, 0.045, 0, -0.04, 0.004), 0, -0.04, 0.004),
    ball(mat(P.gold), 0.015, 0.015, 0.008, 0, -0.068, 0.044),
    // Une lettre qui dépasse du rabat.
    at(ball(mat('#FFFDF4'), 0.05, 0.03, 0.006), 0.012, -0.008, -0.012, 0, 0, 0.18),
    at(ball(mat(P.scarf), 0.009, 0.009, 0.004), 0.04, 0.004, -0.006),
  )
  parts.root.add(bag)
  const bagSwing = new Chain(1, 0.05, mat(P.bagDark), () => 0.012)
  bagSwing.gravity = 4
  bagSwing.damping = 0.86
  // Le sac et l'écharpe se posent sur le ventre au lieu d'y entrer.
  const bellyBall = { c: new Vector3(), r: 0.262 }
  bagSwing.avoid.push(bellyBall)
  const scarfBall = { c: new Vector3(), r: 0.232 }
  for (const t of tails) t.avoid.push(scarfBall)
  parts.root.add(bagSwing.group)

  const face = (f: Face) => {
    eyes[0].lids(f.lidL, f.lidLow)
    eyes[1].lids(f.lidR, f.lidLow)
    for (const [i, s] of [[0, 1], [1, -1]] as const) {
      _g.copy(rig.gaze).applyAxisAngle(_a.set(0, 1, 0), -s * eyeYaw)
      eyes[i].gaze(_g)
    }
    for (const b of brows) {
      const s = b.userData.side as number
      b.position.y = browY + f.browH * 0.02
      b.rotation.z = s * f.browA * 0.42
    }
    beakLow.rotation.x = f.mouth * 0.7
    // Le sourire : les joues remontent et rosissent.
    const k = 0.75 + 0.6 * clamp(f.blush)
    for (const c of cheeks) c.scale.set(0.034 * k, 0.022 * k, 0.008)
  }

  return {
    name: 'Plume', shape, rig, parts, root: parts.root,
    volumes: () => volumesOf({ rig, parts }, PLUME_SIZES),
    apply(p, dt, reset) {
      rig.apply(p)
      dress(wings[0], parts.upperArmL, parts.foreArmL, rig.wristL)
      dress(wings[1], parts.upperArmR, parts.foreArmR, rig.wristR)
      dress(legs[0], parts.thighL, parts.shinL, rig.ankleL)
      dress(legs[1], parts.thighR, parts.shinR, rig.ankleR)
      chest.scale.set(0.205 * (1 + p.breath * 0.025), 0.15 * (1 + p.breath * 0.03), 0.192 * (1 + p.breath * 0.05))
      hands[0].curl(p.gripL)
      hands[1].curl(p.gripR)
      tail.rotation.x = -2.1 + p.tail * 0.3
      face(p.face)
      const f = rig.frames
      // Les deux pans de l'écharpe partent du nœud, à plat sur le ventre.
      for (const t of tails) f.chestDir(1, 0, 0.25, t.hint)
      scarfBall.c.copy(f.hipsPoint(0, 0.035, 0, _g))
      f.chestPoint(0.095, 0.085, 0.19, _a)
      f.chestDir(0.25, -1, 0.3, _d).normalize()
      if (reset) tails[0].reset(_a, _d)
      else tails[0].update(_a, _d, dt, 6)
      f.chestPoint(0.072, 0.08, 0.2, _a)
      f.chestDir(-0.2, -1, 0.35, _d).normalize()
      if (reset) tails[1].reset(_a, _d)
      else tails[1].update(_a, _d, dt, 6)
      // Le sac pend au bas de la sangle, sur la hanche gauche.
      bellyBall.c.copy(f.hipsPoint(0, 0.035, 0, _g))
      f.chestPoint(strap.low.x, strap.low.y + 0.01, strap.low.z, _a)
      f.hipsDir(0.2 * Math.cos(BAG_TURN), -1, 0.2 * Math.sin(BAG_TURN), _d).normalize()
      if (reset) bagSwing.reset(_a, _d)
      else bagSwing.update(_a, _d, dt, 10)
      bag.position.copy(bagSwing.pts[1])
      bag.quaternion.copy(f.hipsQ)
      bag.rotateY(Math.PI / 2 - BAG_TURN)
      _d.copy(bagSwing.pts[1]).sub(bagSwing.pts[0]).normalize()
      bag.rotateX(clamp(-_d.dot(f.hipsDir(Math.cos(BAG_TURN), 0, Math.sin(BAG_TURN), _g)) * 1.2, -0.5, 0.1))
    },
  }
}
