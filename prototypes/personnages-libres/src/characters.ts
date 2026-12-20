// Barnabé le blaireau et Plume la chouette, repensés pour bouger.
//
// Chaque personnage est fait de volumes accrochés à un squelette : on peut le voir sous
// n'importe quel angle. Les vêtements sont des pièces portées par une partie du corps
// (manche sur le bras, col sur le buste) ou des choses souples qui pendent (bonnet, écharpe).
import { Group, Mesh, SphereGeometry, Vector3 } from 'three'
import { at, ball, Chain, cone, group, limb, makeEye, mat, paint, ring, textured, tube, type Eye } from './kit'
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
}

const _a = new Vector3()
const _d = new Vector3()
const _g = new Vector3()

interface Fingers {
  curl(k: number): void
}

function fingers(hand: Group, m: ReturnType<typeof mat>, side: number, xs: number[], y: number, len: number, r: number, flat = 1): Fingers {
  const list: Group[] = []
  for (const x of xs) {
    const f = new Group()
    f.position.set(x, y, 0)
    const seg = limb(m, r, len)
    seg.scale.x = flat
    f.add(seg)
    const tip = new Group()
    tip.position.set(0, len, 0)
    const seg2 = limb(m, r * 0.92, len * 0.8)
    seg2.scale.x = flat
    tip.add(seg2)
    f.add(tip)
    f.userData.tip = tip
    hand.add(f)
    list.push(f)
  }
  const thumb = new Group()
  thumb.position.set(side * (Math.abs(xs[0]) + r * 1.2), y * 0.45, 0.012)
  const ts = limb(m, r, len * 0.9)
  ts.scale.x = flat
  thumb.add(ts)
  hand.add(thumb)
  return {
    curl(k) {
      const c = clamp(k)
      for (const f of list) {
        f.rotation.x = lerp(0.12, 1.25, c)
        ;(f.userData.tip as Group).rotation.x = lerp(0.1, 1.35, c)
      }
      thumb.rotation.set(lerp(0.2, 1.0, c), 0, -side * lerp(0.75, 0.25, c))
    },
  }
}

// ─── Barnabé ─────────────────────────────────────────────────────────────────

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

  // Le bassin et le ventre.
  const belly = ball(pyj, 0.235, 0.23, 0.215, 0, 0.09, 0.012, 36)
  const hem = at(ring(mat(B.pyjDeep), 0.168, 0.03), 0, -0.07, 0.01, Math.PI / 2)
  hem.scale.set(1, 0.94, 1)
  const tail = group(ball(mat(B.fur), 0.06, 0.055, 0.085, 0, 0, -0.05), ball(white, 0.04, 0.036, 0.04, 0, 0.005, -0.115))
  tail.position.set(0, -0.03, -0.17)
  parts.hips.add(belly, hem, tail)

  // Le buste.
  const chest = ball(pyj, 0.2, 0.19, 0.18, 0, 0.12, 0, 36)
  const collar = at(ring(cream, 0.1, 0.03), 0, 0.265, 0.005, Math.PI / 2)
  const buttons = group(ball(cream, 0.02, 0.02, 0.012, 0, 0.205, 0.158), ball(cream, 0.02, 0.02, 0.012, 0, 0.13, 0.178), ball(cream, 0.02, 0.02, 0.012, 0, 0.055, 0.17))
  parts.chest.add(chest, collar, buttons)

  // Les bras : manche, poignet, patte.
  const hands: Fingers[] = []
  for (const side of [1, -1]) {
    const up = side > 0 ? parts.upperArmL : parts.upperArmR
    const fore = side > 0 ? parts.foreArmL : parts.foreArmR
    const hand = side > 0 ? parts.handL : parts.handR
    up.add(limb(pyjPlain, 0.066, shape.upperArm), ball(pyjPlain, 0.075, 0.07, 0.075, 0, 0, 0))
    fore.add(limb(pyjPlain, 0.06, shape.foreArm - 0.02), at(ring(cream, 0.058, 0.02), 0, shape.foreArm - 0.03, 0, Math.PI / 2))
    hand.add(ball(dark, 0.058, 0.06, 0.042, 0, 0.045, 0))
    hands.push(fingers(hand, dark, side, [-0.036, 0, 0.036], 0.085, 0.036, 0.021))
  }

  // Les jambes : pantalon, cheville, patte.
  for (const side of [1, -1]) {
    const thigh = side > 0 ? parts.thighL : parts.thighR
    const shin = side > 0 ? parts.shinL : parts.shinR
    const foot = side > 0 ? parts.footL : parts.footR
    thigh.add(limb(pyjPlain, 0.085, shape.thigh))
    shin.add(limb(pyjPlain, 0.074, shape.shin - 0.02), at(ring(cream, 0.07, 0.021), 0, shape.shin - 0.035, 0, Math.PI / 2))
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
  const smileL = at(ring(mat(B.mouth), 0.028, 0.0065, Math.PI), 0.028, 0.092, 0.276, -0.25, 0.25, Math.PI)
  const smileR = at(ring(mat(B.mouth), 0.028, 0.0065, Math.PI), -0.028, 0.092, 0.276, -0.25, -0.25, Math.PI)
  H.add(smileL, smileR)
  H.add(ball(mat(B.mouth), 0.058, 0.03, 0.075, 0, 0.062, 0.175))
  const jaw = new Group()
  jaw.position.set(0, 0.07, 0.09)
  jaw.add(ball(white, 0.074, 0.03, 0.09, 0, -0.03, 0.085), ball(mat(B.pink), 0.036, 0.011, 0.04, 0, -0.01, 0.062))
  H.add(jaw)
  // Les joues en touffes.
  for (const s of [1, -1]) {
    H.add(at(ball(white, 0.046, 0.08, 0.05), s * 0.2, 0.075, 0.05, 0, 0, -s * 1.95))
    H.add(at(ball(white, 0.04, 0.068, 0.044), s * 0.205, 0.125, 0.02, 0, 0, -s * 1.55))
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
    const e = makeEye(0.05, B.dark, '#6B4A2E')
    e.group.position.set(s * 0.088, 0.195, 0.158)
    e.group.rotation.set(-0.12, s * eyeYaw, 0)
    H.add(e.group)
    eyes.push(e)
  }
  // Les sourcils blancs et broussailleux.
  const brows: Group[] = []
  for (const s of [1, -1]) {
    const b = group(ball(white, 0.03, 0.02, 0.018, -s * 0.022, 0, 0), ball(white, 0.032, 0.022, 0.02, 0, 0.004, 0.002), ball(white, 0.026, 0.017, 0.016, s * 0.026, -0.004, -0.004))
    b.position.set(s * 0.09, 0.262, 0.15)
    b.rotation.y = s * 0.34
    b.userData.side = s
    brows.push(b)
    H.add(b)
  }
  // Les oreilles.
  const ears: Group[] = []
  for (const s of [1, -1]) {
    const e = group(ball(dark, 0.058, 0.058, 0.03), ball(white, 0.034, 0.034, 0.02, 0, 0.004, 0.018))
    e.position.set(s * 0.165, 0.31, -0.01)
    e.rotation.set(0, s * 0.3, -s * 0.5)
    e.userData.side = s
    ears.push(e)
    H.add(e)
  }
  // Le bonnet de nuit : un bord, une calotte, puis une pointe souple et son pompon.
  const cap = new Group()
  cap.position.set(0, 0.29, -0.012)
  cap.rotation.x = -0.2
  cap.add(at(ring(white, 0.158, 0.036), 0, 0, 0, Math.PI / 2), ball(mat(B.cap), 0.16, 0.11, 0.158, 0, 0.03, 0))
  H.add(cap)
  const pompon = ball(white, 0.05, 0.05, 0.05)
  const capTip = new Chain(3, 0.085, mat(B.cap), (i) => [0.098, 0.068, 0.045, 0.028][i], 1, pompon)
  capTip.gravity = 3.4
  parts.root.add(capTip.group)

  const face = (f: Face) => {
    eyes[0].lids(f.lidL, f.lidLow)
    eyes[1].lids(f.lidR, f.lidLow)
    for (const [i, s] of [[0, 1], [1, -1]] as const) {
      _g.copy(rig.gaze).applyAxisAngle(_a.set(0, 1, 0), -s * eyeYaw)
      eyes[i].gaze(_g)
    }
    for (const b of brows) {
      const s = b.userData.side as number
      b.position.y = 0.262 + f.browH * 0.022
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
    apply(p, dt, reset) {
      rig.apply(p)
      chest.scale.set(0.2 * (1 + p.breath * 0.03), 0.19 * (1 + p.breath * 0.025), 0.18 * (1 + p.breath * 0.07))
      belly.scale.set(0.235, 0.23, 0.215 * (1 + p.breath * 0.04))
      hands[0].curl(p.gripL)
      hands[1].curl(p.gripR)
      tail.rotation.set(-0.3 + p.tail * 0.4, Math.sin(p.tail * 3) * 0.2, 0)
      for (const e of ears) e.rotation.z = -(e.userData.side as number) * (0.5 - p.ears * 0.35)
      face(p.face)
      // La pointe du bonnet : accrochée au sommet de la calotte, elle tombe sur le côté.
      _a.set(0.02, 0.385, -0.06).applyQuaternion(rig.headQ).add(rig.headP)
      _d.set(0.55, 0.55, -0.45).normalize().applyQuaternion(rig.headQ)
      if (reset) capTip.reset(_a, _d)
      else capTip.update(_a, _d, dt, 26)
    },
  }
}

// ─── Plume ───────────────────────────────────────────────────────────────────

const P = {
  body: '#2FB3C2',
  deep: '#1E8FA3',
  tuft: '#2A6FB0',
  face: '#FDF1D6',
  belly: '#FBE29A',
  scallop: '#E7B85C',
  tip: '#8BCF4E',
  beak: '#F59A2A',
  beakDark: '#D97B12',
  feet: '#F2A33A',
  iris: '#8A5426',
  cheek: '#F7A4A0',
  scarf: '#F0655A',
  capBlue: '#35508F',
  gold: '#F6C445',
  bag: '#B7773F',
  bagDark: '#8E5A2E',
}

export const PLUME_SHAPE: Shape = {
  hipX: 0.075, hipDrop: 0.085, thigh: 0.09, shin: 0.1, ankle: 0.03,
  waist: 0.13, neck: 0.2, shoulderX: 0.185, shoulderY: 0.13, upperArm: 0.15, foreArm: 0.15,
  stand: 0.03 + 0.085 + 0.19 * 0.985,
}

export function makePlume(): Character {
  const parts = newParts()
  const shape = PLUME_SHAPE
  const rig = new Rig(shape, parts, 0.16)
  const body = mat(P.body)
  const deep = mat(P.deep)
  const orange = mat(P.feet)
  const scallops = textured(paint(128, 128, (c) => {
    c.fillStyle = P.belly
    c.fillRect(0, 0, 128, 128)
    c.strokeStyle = P.scallop
    c.lineWidth = 3.5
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
  }, 2, 1.4))

  // Le corps : un œuf en deux parties, pour que la chouette puisse se pencher.
  const belly = ball(body, 0.215, 0.2, 0.2, 0, 0.07, 0, 36)
  const bellyPatch = ball(scallops, 0.15, 0.16, 0.1, 0, 0.065, 0.112, 28)
  const tail = at(cone(deep, 0.07, 0.16, 10), 0, -0.02, -0.15, -2.1)
  tail.scale.z = 0.45
  parts.hips.add(belly, bellyPatch, tail)
  const chest = ball(body, 0.196, 0.17, 0.178, 0, 0.08, 0, 36)
  const chestPatch = ball(scallops, 0.135, 0.12, 0.08, 0, 0.055, 0.112, 28)
  parts.chest.add(chest, chestPatch)

  // Les ailes : deux segments plats, puis trois grandes plumes qui servent de doigts.
  const hands: Fingers[] = []
  for (const side of [1, -1]) {
    const up = side > 0 ? parts.upperArmL : parts.upperArmR
    const fore = side > 0 ? parts.foreArmL : parts.foreArmR
    const hand = side > 0 ? parts.handL : parts.handR
    const u = limb(body, 0.058, shape.upperArm)
    u.scale.set(0.62, 1, 1.25)
    const f = limb(deep, 0.054, shape.foreArm)
    f.scale.set(0.6, 1, 1.3)
    up.add(u, ball(body, 0.062, 0.062, 0.07))
    fore.add(f)
    const palm = ball(deep, 0.03, 0.045, 0.05, 0, 0.03, 0)
    hand.add(palm)
    hands.push(fingers(hand, mat(P.tip), side, [-0.03, 0, 0.03], 0.055, 0.05, 0.022, 0.55))
  }

  // Les pattes fines et leurs trois doigts.
  for (const side of [1, -1]) {
    const thigh = side > 0 ? parts.thighL : parts.thighR
    const shin = side > 0 ? parts.shinL : parts.shinR
    const foot = side > 0 ? parts.footL : parts.footR
    thigh.add(limb(body, 0.05, shape.thigh))
    shin.add(limb(orange, 0.022, shape.shin))
    for (const a of [-0.45, 0, 0.45]) {
      const toe = limb(orange, 0.019, 0.075)
      toe.rotation.set(Math.PI / 2, 0, 0)
      const g = group(toe)
      g.rotation.y = a
      g.position.set(0, -0.012, 0.005)
      foot.add(g)
    }
    foot.add(ball(orange, 0.026, 0.022, 0.026, 0, -0.008, 0))
  }

  // La tête : grand disque clair autour des yeux, bec, aigrettes.
  const H = parts.head
  const hy = 0.15
  H.add(ball(body, 0.215, 0.19, 0.19, 0, hy, 0, 40))
  for (const s of [1, -1]) {
    const disc = ball(mat(P.face), 0.105, 0.108, 0.05, s * 0.078, hy + 0.012, 0.128, 28)
    disc.rotation.y = s * 0.32
    H.add(disc)
    const tuft = at(cone(mat(P.tuft), 0.05, 0.13, 10), s * 0.13, hy + 0.13, -0.01, -0.1, 0, -s * 0.55)
    tuft.scale.z = 0.6
    H.add(tuft)
    const c = ball(mat(P.cheek), 0.03, 0.022, 0.01, s * 0.135, hy - 0.05, 0.15)
    c.rotation.y = s * 0.7
    c.userData.cheek = true
    H.add(c)
  }
  const cheeks = H.children.filter((c) => c.userData.cheek)
  const eyes: Eye[] = []
  const eyeYaw = 0.3
  for (const s of [1, -1]) {
    const e = makeEye(0.062, P.face, P.iris, 0.6)
    e.group.position.set(s * 0.08, hy + 0.02, 0.148)
    e.group.rotation.set(-0.05, s * eyeYaw, 0)
    H.add(e.group)
    eyes.push(e)
  }
  const brows: Mesh[] = []
  for (const s of [1, -1]) {
    const b = ball(mat(P.tuft), 0.04, 0.011, 0.012, s * 0.082, hy + 0.105, 0.165)
    b.rotation.y = s * 0.3
    b.userData.side = s
    brows.push(b)
    H.add(b)
  }
  const beakTop = at(cone(mat(P.beak), 0.034, 0.075, 12), 0, hy - 0.025, 0.185, 1.95)
  beakTop.scale.set(1, 1, 0.75)
  const beakLow = new Group()
  beakLow.position.set(0, hy - 0.04, 0.18)
  const low = at(cone(mat(P.beakDark), 0.026, 0.05, 12), 0, -0.004, 0, 2.05)
  low.scale.set(1, 1, 0.6)
  beakLow.add(low)
  H.add(beakLow, beakTop)

  // La casquette de factrice.
  const cap = new Group()
  cap.position.set(0, hy + 0.15, -0.01)
  cap.rotation.x = -0.12
  const visor = at(tube(mat('#22335F'), 0.12, 0.12, 0.012, 24), 0, 0.012, 0.1)
  visor.scale.set(1, 1, 0.8)
  cap.add(tube(mat(P.capBlue), 0.125, 0.135, 0.07, 28), at(tube(mat(P.capBlue), 0.14, 0.125, 0.03, 28), 0, 0.068, 0), at(ring(mat(P.gold), 0.132, 0.012), 0, 0.02, 0, Math.PI / 2), visor, ball(mat(P.gold), 0.022, 0.022, 0.01, 0, 0.055, 0.128))
  H.add(cap)

  // L'écharpe : un tour de cou, un nœud, et deux pans souples.
  const scarfM = mat(P.scarf)
  const neckRing = at(ring(scarfM, 0.125, 0.036), 0, 0.185, 0.01, Math.PI / 2)
  neckRing.scale.set(1, 0.92, 1)
  parts.chest.add(neckRing, ball(scarfM, 0.04, 0.036, 0.034, 0.075, 0.175, 0.118))
  const tails = [new Chain(3, 0.06, scarfM, () => 0.034, 0.4), new Chain(3, 0.052, scarfM, () => 0.032, 0.4)]
  for (const t of tails) {
    t.gravity = 3.0
    parts.root.add(t.group)
  }

  // La sacoche : une sangle en travers du buste et un sac qui se balance à la hanche.
  const strap = at(ring(mat(P.bagDark), 0.2, 0.014), 0, 0.03, 0, Math.PI / 2 + 0.05, 0, 0.82)
  strap.scale.set(1.0, 0.92, 1)
  parts.chest.add(strap)
  const bag = new Group()
  bag.add(ball(mat(P.bag), 0.085, 0.07, 0.04, 0, -0.07, 0), at(ball(mat(P.bagDark), 0.088, 0.045, 0.043, 0, -0.04, 0.004), 0, -0.04, 0.004), ball(mat(P.gold), 0.014, 0.014, 0.008, 0, -0.07, 0.042))
  parts.root.add(bag)
  const bagSwing = new Chain(1, 0.05, mat(P.bagDark), () => 0.012)
  bagSwing.gravity = 4
  bagSwing.damping = 0.86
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
      b.position.y = hy + 0.105 + f.browH * 0.02
      b.rotation.z = s * f.browA * 0.5
    }
    beakLow.rotation.x = f.mouth * 0.55
    for (const c of cheeks) c.scale.set(0.03 * (0.7 + 0.7 * clamp(f.blush)), 0.022 * (0.7 + 0.7 * clamp(f.blush)), 0.01)
  }

  return {
    name: 'Plume', shape, rig, parts, root: parts.root,
    apply(p, dt, reset) {
      rig.apply(p)
      chest.scale.set(0.196 * (1 + p.breath * 0.03), 0.17 * (1 + p.breath * 0.03), 0.178 * (1 + p.breath * 0.06))
      hands[0].curl(p.gripL)
      hands[1].curl(p.gripR)
      tail.rotation.x = -2.1 + p.tail * 0.3
      face(p.face)
      const f = rig.frames
      // Les deux pans de l'écharpe partent du nœud.
      f.chestPoint(0.085, 0.16, 0.13, _a)
      f.chestDir(0.25, -1, 0.3, _d).normalize()
      if (reset) tails[0].reset(_a, _d)
      else tails[0].update(_a, _d, dt, 6)
      f.chestPoint(0.062, 0.155, 0.14, _a)
      f.chestDir(-0.2, -1, 0.35, _d).normalize()
      if (reset) tails[1].reset(_a, _d)
      else tails[1].update(_a, _d, dt, 6)
      // Le sac pend au bas de la sangle, sur la hanche gauche.
      f.chestPoint(0.2, -0.085, 0.02, _a)
      f.hipsDir(0.25, -1, 0, _d).normalize()
      if (reset) bagSwing.reset(_a, _d)
      else bagSwing.update(_a, _d, dt, 10)
      bag.position.copy(bagSwing.pts[1])
      bag.quaternion.copy(f.hipsQ)
      bag.rotateY(Math.PI / 2 - 0.25)
      _d.copy(bagSwing.pts[1]).sub(bagSwing.pts[0]).normalize()
      bag.rotateX(clamp(-_d.dot(f.hipsDir(1, 0, 0, _g)) * 1.2, -0.6, 0.6))
    },
  }
}
