// Les détails de la maison de Barnabé : tout ce qui fait qu'on a envie de regarder partout.
// Rien ici ne sert à l'action : ce sont des meubles, des objets et des ombres douces,
// rangés hors du chemin des personnages.
import { CircleGeometry, DoubleSide, Group, Mesh, MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry, type Vector3 } from 'three'
import { at, ball, box, cone, glow, group, limb, mat, paint, ring, textured, tube } from './kit'
import { DESK, ROOM } from './layout'
import { clamp, hash } from './mathx'

const WOOD = '#C98B52'
const WOOD_DARK = '#A86C3B'
const WOOD_LIGHT = '#E3B27A'
const CORAL = '#E8675C'
const MUSTARD = '#EDB94C'
const CREAM = '#FFF6DD'
const INK = '#3A3550'

export interface Details {
  /** Fait vivre ce qui bouge tout seul et pose l'ombre douce sous chaque personnage. */
  update(t: number, bodies: Vector3[]): void
}

/** Une ombre douce posée au sol : elle ancre un meuble ou un personnage dans la pièce. */
function blobMaterial(): MeshBasicMaterial {
  const tex = paint(128, 128, (c) => {
    const g = c.createRadialGradient(64, 64, 4, 64, 64, 62)
    g.addColorStop(0, 'rgba(70,45,30,0.55)')
    g.addColorStop(0.55, 'rgba(70,45,30,0.25)')
    g.addColorStop(1, 'rgba(70,45,30,0)')
    c.fillStyle = g
    c.fillRect(0, 0, 128, 128)
  })
  return new MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false })
}

export function addDetails(g: Group, desk: Group, chair: Group): Details {
  const wood = mat(WOOD)
  const woodDark = mat(WOOD_DARK)
  const woodLight = mat(WOOD_LIGHT)
  const gold = mat(MUSTARD, 0.4)
  const cream = mat(CREAM)
  const blobM = blobMaterial()
  const blob = (parent: Group, x: number, z: number, rx: number, rz: number, y = 0.006, yaw = 0): Mesh => {
    const m = new Mesh(new PlaneGeometry(2, 2), blobM)
    m.rotation.set(-Math.PI / 2, 0, yaw)
    m.position.set(x, y, z)
    m.scale.set(rx, rz, 1)
    m.userData.noCast = true
    m.userData.noReceive = true
    m.renderOrder = 1
    parent.add(m)
    return m
  }
  const back = ROOM.zBack

  // ─── Les ombres douces sous les meubles ────────────────────────────────────
  blob(g, -1.95, -1.82, 1.25, 0.85)
  blob(g, -2.72, -0.92, 0.48, 0.42)
  blob(g, -0.86, -2.2, 0.34, 0.34)
  blob(g, 2.75, -2.1, 0.36, 0.36)
  blob(desk, 0, DESK.topZ, 0.78, 0.5)
  blob(chair, 0, 0, 0.34, 0.32)

  // ─── Le grand tapis ovale, au milieu de la pièce ───────────────────────────
  const rugTex = paint(512, 512, (c) => {
    c.clearRect(0, 0, 512, 512)
    const ring2 = (r: number, col: string) => {
      c.fillStyle = col
      c.beginPath()
      c.arc(256, 256, r, 0, Math.PI * 2)
      c.fill()
    }
    ring2(254, '#D9705F')
    ring2(236, '#E98B78')
    ring2(196, '#D9705F')
    ring2(180, '#F6D9B0')
    ring2(120, '#E98B78')
    // Les points de couture et les losanges.
    c.strokeStyle = '#FFF3DC'
    c.lineWidth = 7
    c.setLineDash([22, 16])
    c.beginPath()
    c.arc(256, 256, 216, 0, Math.PI * 2)
    c.stroke()
    c.setLineDash([14, 12])
    c.lineWidth = 5
    c.beginPath()
    c.arc(256, 256, 150, 0, Math.PI * 2)
    c.stroke()
    c.setLineDash([])
    c.fillStyle = '#FFF3DC'
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2
      const x = 256 + Math.cos(a) * 84
      const y = 256 + Math.sin(a) * 84
      c.beginPath()
      c.moveTo(x, y - 13)
      c.lineTo(x + 10, y)
      c.lineTo(x, y + 13)
      c.lineTo(x - 10, y)
      c.fill()
    }
    c.fillStyle = '#F6C445'
    c.beginPath()
    c.arc(256, 256, 26, 0, Math.PI * 2)
    c.fill()
  })
  const rug = new Mesh(new CircleGeometry(1, 64), textured(rugTex, 0.98))
  rug.rotation.x = -Math.PI / 2
  rug.position.set(0.12, 0.003, 0.5)
  rug.scale.set(1.18, 0.68, 1)
  rug.userData.noCast = true
  g.add(rug)
  // Les franges, aux deux bouts.
  for (const s of [1, -1]) {
    for (let i = -5; i <= 5; i++) {
      const z = 0.5 + i * 0.068
      const x = 0.12 + s * 1.18 * Math.sqrt(Math.max(0, 1 - ((z - 0.5) / 0.68) ** 2))
      const f = at(box(mat('#FFF3DC'), 0.07, 0.004, 0.012), x + s * 0.03, 0.004, z, 0, -s * i * 0.07, 0)
      f.userData.noCast = true
      g.add(f)
    }
  }

  // ─── Le paillasson, devant la porte ────────────────────────────────────────
  const mat0 = new Mesh(new PlaneGeometry(0.78, 0.42), textured(paint(128, 64, (c) => {
    c.fillStyle = '#7FB08F'
    c.fillRect(0, 0, 128, 64)
    c.strokeStyle = '#5E977E'
    c.lineWidth = 5
    c.strokeRect(6, 6, 116, 52)
    c.strokeStyle = '#A9CFB4'
    c.lineWidth = 2
    for (let i = 0; i < 9; i++) {
      c.beginPath()
      c.moveTo(18 + i * 11, 16)
      c.lineTo(26 + i * 11, 48)
      c.stroke()
    }
  }), 1))
  mat0.rotation.x = -Math.PI / 2
  mat0.position.set(-0.1, 0.004, -2.16)
  mat0.userData.noCast = true
  g.add(mat0)

  // ─── Les poutres et la lampe du plafond ────────────────────────────────────
  // (Elles ne portent pas d'ombre : la pièce est ouverte, la lumière vient de devant.)
  const beams = [box(woodDark, ROOM.x1 - ROOM.x0, 0.16, 0.18, 0, ROOM.height - 0.08, back + 0.09)]
  for (const x of [-1.75, 0.2, 2.15]) beams.push(box(woodDark, 0.15, 0.14, ROOM.zFront - back, x, ROOM.height - 0.07, (ROOM.zFront + back) / 2))
  for (const b of beams) {
    b.userData.noCast = true
    g.add(b)
  }
  const lamp = new Group()
  lamp.position.set(0.2, ROOM.height - 0.14, -1.15)
  const shadeM = mat('#6FA98F')
  lamp.add(at(limb(mat(INK), 0.008, 0.46), 0, -0.46, 0), at(tube(shadeM, 0.07, 0.26, 0.16, 28, true), 0, -0.62, 0), at(tube(mat('#5E977E'), 0.06, 0.075, 0.04, 20), 0, -0.47, 0), at(ball(glow('#FFF3C4', 1.3), 0.06, 0.06, 0.06), 0, -0.6, 0), at(ring(gold, 0.26, 0.008), 0, -0.62, 0, Math.PI / 2))
  ;(lamp.children[1] as Mesh).material = new MeshStandardMaterial({ color: shadeM.color, roughness: 0.8, side: DoubleSide })
  lamp.traverse((c) => (c.userData.noCast = true))
  g.add(lamp)

  // ─── Le casier à courrier, sous l'étagère ──────────────────────────────────
  const cab = new Group()
  cab.position.set(1.86, 0, back + 0.15)
  const cw = 1.0
  const chh = 0.7
  cab.add(box(wood, cw, chh, 0.26, 0, chh / 2 + 0.03, 0), box(woodDark, cw + 0.06, 0.035, 0.3, 0, chh + 0.045, 0), box(woodDark, cw + 0.03, 0.04, 0.28, 0, 0.02, 0))
  const names = ['#F4A7A0', '#9CCBB7', '#F6D58A', '#BFD7F2', '#F0A88F', '#CDB8F0', '#A9D48C', '#F6C445']
  for (let r = 0; r < 2; r++) {
    for (let col = 0; col < 4; col++) {
      const x = -cw / 2 + 0.135 + col * 0.243
      const y = 0.37 + r * 0.19
      cab.add(box(mat('#6B4526'), 0.2, 0.15, 0.02, x, y, 0.125))
      // Des lettres rangées dans la case, une étiquette de couleur dessous.
      const n = 1 + Math.floor(hash(r * 4 + col + 2) * 3)
      for (let k = 0; k < n; k++) cab.add(at(box(mat(k % 2 ? CREAM : '#FDE9C2'), 0.15, 0.1, 0.006), x - 0.012 + k * 0.014, y - 0.012 + k * 0.004, 0.128 + k * 0.007, 0, 0, (hash(r * 7 + col + k) - 0.5) * 0.3))
      if (n > 1) cab.add(box(mat(CORAL), 0.024, 0.028, 0.004, x + 0.05, y + 0.016, 0.128 + n * 0.007))
      cab.add(box(mat(names[r * 4 + col]), 0.11, 0.022, 0.006, x, y - 0.088, 0.133))
    }
  }
  for (const x of [-0.25, 0.25]) cab.add(box(woodLight, 0.44, 0.14, 0.02, x, 0.15, 0.125), ball(gold, 0.018, 0.018, 0.014, x, 0.15, 0.14))
  // Sur le casier : des colis ficelés, une balance à lettres, un bocal de bonbons.
  const parcel = (x: number, y: number, z: number, w: number, h: number, d: number, col: string, yaw: number) => {
    const p = group(box(mat(col), w, h, d), box(mat('#B98556'), w + 0.004, h + 0.004, 0.014), box(mat('#B98556'), 0.014, h + 0.004, d + 0.004), box(mat(CREAM), w * 0.4, 0.003, d * 0.3, w * 0.2, h / 2 + 0.002, d * 0.2))
    p.position.set(x, y + h / 2, z)
    p.rotation.y = yaw
    cab.add(p)
  }
  const topY = chh + 0.063
  parcel(0.33, topY, 0, 0.26, 0.15, 0.2, '#E3B27A', 0.12)
  parcel(0.36, topY + 0.15, 0, 0.17, 0.1, 0.15, '#D9A766', -0.2)
  parcel(0.1, topY, 0.01, 0.14, 0.09, 0.14, '#EBC08A', 0.4)
  const scale = new Group()
  scale.position.set(-0.36, topY, 0)
  scale.add(tube(gold, 0.05, 0.065, 0.02, 20), at(limb(gold, 0.008, 0.17), 0, 0.02, 0), at(limb(gold, 0.006, 0.26), -0.13, 0.19, 0, 0, 0, -Math.PI / 2 + 0.08))
  for (const s of [1, -1]) scale.add(at(tube(gold, 0.05, 0.03, 0.014, 18), s * 0.125, 0.105 + s * 0.01, 0), at(limb(mat(INK), 0.002, 0.075), s * 0.125, 0.115 + s * 0.01, 0))
  scale.add(at(box(cream, 0.07, 0.006, 0.05), 0.125, 0.135, 0, 0, 0.3, 0))
  cab.add(scale)
  g.add(cab)
  blob(g, 1.86, back + 0.22, 0.66, 0.34)

  // ─── Les bottes de pluie, près de la porte ─────────────────────────────────
  for (const [x, yaw] of [[1.02, 0.2], [1.17, -0.15]] as const) {
    const boot = group(at(tube(mat('#F6C445'), 0.05, 0.046, 0.2, 16), 0, 0.03, 0), ball(mat('#F6C445'), 0.052, 0.04, 0.085, 0, 0.04, 0.035), box(mat('#D99A30'), 0.1, 0.02, 0.17, 0, 0.01, 0.03), at(ring(mat('#D99A30'), 0.05, 0.008), 0, 0.225, 0, Math.PI / 2))
    boot.position.set(x, 0, back + 0.14)
    boot.rotation.y = yaw
    g.add(boot)
  }
  blob(g, 1.1, back + 0.17, 0.2, 0.16)

  // ─── L'horloge à balancier, sur le mur du fond ─────────────────────────────
  const clock = new Group()
  clock.position.set(1.3, 1.98, back + 0.04)
  clock.add(box(woodDark, 0.3, 0.34, 0.07, 0, 0, 0), at(cone(mat(CORAL), 0.24, 0.13, 4), 0, 0.17, 0, 0, Math.PI / 4, 0), at(new Mesh(new CircleGeometry(0.105, 28), mat('#FFFDF4', 0.5)), 0, 0.01, 0.037), at(ring(gold, 0.105, 0.012), 0, 0.01, 0.037))
  ;(clock.children[1] as Mesh).scale.set(1, 1, 0.3)
  clock.add(at(box(mat(INK), 0.01, 0.07, 0.004, 0, 0.035, 0), 0, 0.01, 0.042, 0, 0, -0.5), at(box(mat(INK), 0.008, 0.05, 0.004, 0, 0.025, 0), 0, 0.01, 0.043, 0, 0, 1.9))
  for (let i = 0; i < 12; i++) clock.add(ball(mat(INK), 0.006, 0.006, 0.002, Math.sin((i / 12) * Math.PI * 2) * 0.085, 0.01 + Math.cos((i / 12) * Math.PI * 2) * 0.085, 0.039))
  const pendulum = group(at(limb(gold, 0.005, 0.24), 0, -0.24, 0), ball(gold, 0.035, 0.035, 0.012, 0, -0.25, 0))
  pendulum.position.set(0, -0.17, 0.02)
  clock.add(pendulum)
  g.add(clock)

  // ─── Une guirlande de fanions ──────────────────────────────────────────────
  const flags = [CORAL, MUSTARD, '#9CCBB7', '#7DB3E8', '#F4A7A0', '#F6D58A', '#A9D48C']
  for (let i = 0; i < 11; i++) {
    const u = i / 10
    const x = -0.45 + u * 3.4
    const y = 2.44 - Math.sin(u * Math.PI) * 0.13
    const f = at(cone(mat(flags[i % flags.length]), 0.07, 0.15, 3), x, y, back + 0.03, Math.PI, 0, 0)
    f.scale.set(1, 1, 0.08)
    f.rotation.y = Math.PI / 6
    f.userData.noCast = true
    g.add(f)
    if (i < 10) {
      const x2 = -0.45 + ((i + 1) / 10) * 3.4
      const y2 = 2.44 - Math.sin(((i + 1) / 10) * Math.PI) * 0.13
      const s = at(limb(mat(INK), 0.004, Math.hypot(x2 - x, y2 - y)), x, y, back + 0.03, 0, 0, -Math.atan2(x2 - x, y2 - y))
      s.userData.noCast = true
      g.add(s)
    }
  }

  // ─── Sur l'étagère : un globe, une lanterne, un bocal ──────────────────────
  const shelfY = 1.52
  const sz = back + 0.11
  g.add(at(tube(woodDark, 0.035, 0.05, 0.03, 16), 1.86, shelfY, sz + 0.02), at(limb(woodDark, 0.006, 0.06), 1.86, shelfY + 0.03, sz + 0.02), ball(mat('#7DB3E8'), 0.075, 0.075, 0.075, 1.86, shelfY + 0.15, sz + 0.02), at(ball(mat('#8CC474'), 0.04, 0.03, 0.02), 1.84, shelfY + 0.17, sz + 0.08), at(ball(mat('#8CC474'), 0.025, 0.035, 0.02), 1.9, shelfY + 0.12, sz + 0.085), at(ring(gold, 0.08, 0.005, Math.PI), 1.86, shelfY + 0.15, sz + 0.02, 0, Math.PI / 2, -0.4))
  // Les équerres de l'étagère.
  for (const x of [1.68, 2.52]) g.add(at(box(woodDark, 0.03, 0.14, 0.03), x, 1.42, back + 0.03), at(box(woodDark, 0.03, 0.03, 0.14), x, 1.47, back + 0.09))

  // ─── Le mur de droite : un tableau de liège, un calendrier, une applique ───
  const board = new Group()
  board.position.set(ROOM.x1 - 0.02, 1.5, -1.05)
  board.rotation.y = -Math.PI / 2
  board.add(box(woodDark, 0.86, 0.62, 0.03), box(mat('#C9A06C'), 0.78, 0.54, 0.034, 0, 0, 0.002))
  const notes: [number, number, number, number, string, string, number][] = [
    [-0.24, 0.1, 0.2, 0.24, '#FFFDF4', CORAL, -0.06],
    [0.02, 0.12, 0.18, 0.14, '#FFF3C2', '#7DB3E8', 0.05],
    [0.26, 0.08, 0.17, 0.22, '#FFFDF4', '#6FA98F', 0.08],
    [-0.02, -0.13, 0.22, 0.15, '#DDEFD8', MUSTARD, -0.04],
    [-0.27, -0.16, 0.14, 0.13, '#F9D5D0', '#7DB3E8', 0.1],
    [0.27, -0.16, 0.14, 0.12, '#D6E8F8', CORAL, -0.08],
  ]
  for (const [x, y, w, h, col, pin, rot] of notes) {
    const n = group(box(mat(col), w, h, 0.004), ball(mat(pin, 0.4), 0.014, 0.014, 0.01, 0, h / 2 - 0.022, 0.006))
    // Trois traits qui font penser à quelques mots, sans rien écrire.
    for (let k = 0; k < 3; k++) n.add(box(mat('#9BA3C7'), w * (0.7 - k * 0.14), 0.008, 0.001, -w * 0.07 * k, h / 2 - 0.06 - k * 0.032, 0.003))
    n.position.set(x, y, 0.022)
    n.rotation.z = rot
    board.add(n)
  }
  g.add(board)
  const sconce = new Group()
  sconce.position.set(ROOM.x1 - 0.02, 1.62, -0.2)
  sconce.rotation.y = -Math.PI / 2
  sconce.add(box(woodDark, 0.09, 0.16, 0.03), at(limb(gold, 0.008, 0.1), 0, -0.04, 0.02, Math.PI / 2 - 0.5), at(tube(mat('#FFE9B8'), 0.045, 0.075, 0.1, 18, true), 0, 0.02, 0.1), at(ball(glow('#FFF3C4', 1.2), 0.03, 0.03, 0.03), 0, 0.06, 0.1))
  g.add(sconce)
  const calendar = new Group()
  calendar.position.set(ROOM.x1 - 0.02, 1.42, 0.45)
  calendar.rotation.y = -Math.PI / 2
  calendar.add(box(mat('#FFFDF4'), 0.26, 0.32, 0.012), box(mat(CORAL), 0.26, 0.07, 0.014, 0, 0.125, 0), ball(gold, 0.012, 0.012, 0.01, 0, 0.17, 0.004))
  for (let r = 0; r < 4; r++) for (let col = 0; col < 5; col++) calendar.add(box(mat(r === 1 && col === 3 ? CORAL : '#C9CEE3'), 0.026, 0.026, 0.002, -0.088 + col * 0.044, 0.05 - r * 0.045, 0.008))
  g.add(calendar)

  // ─── Le mur de gauche : un cadre ovale et une petite étagère ───────────────
  const frame = new Group()
  frame.position.set(ROOM.x0 + 0.02, 1.55, -0.75)
  frame.rotation.y = Math.PI / 2
  frame.add(at(ring(woodDark, 0.19, 0.028, Math.PI * 2, 36), 0, 0, 0.01), at(new Mesh(new CircleGeometry(0.18, 32), mat('#DDEFD8')), 0, 0, 0.008), at(ball(mat('#9A9BA8'), 0.07, 0.065, 0.004), 0, -0.05, 0.012), at(ball(mat('#FBF6EC'), 0.055, 0.05, 0.004), 0, 0.04, 0.014), at(ball(mat('#3F3E4B'), 0.012, 0.03, 0.002), -0.02, 0.05, 0.018), at(ball(mat('#3F3E4B'), 0.012, 0.03, 0.002), 0.02, 0.05, 0.018))
  frame.scale.set(1, 1.2, 1)
  g.add(frame)
  const lshelf = new Group()
  lshelf.position.set(ROOM.x0 + 0.1, 1.05, 0.25)
  lshelf.add(box(woodDark, 0.2, 0.035, 0.7), at(tube(mat('#BFD7F2', 0.3), 0.05, 0.05, 0.13, 16), 0, 0.018, -0.2), at(tube(woodDark, 0.052, 0.052, 0.015, 16), 0, 0.148, -0.2))
  for (let i = 0; i < 5; i++) lshelf.add(ball(mat([CORAL, MUSTARD, '#9CCBB7', '#F4A7A0'][i % 4]), 0.018, 0.018, 0.018, (hash(i) - 0.5) * 0.04, 0.04 + i * 0.018, -0.2 + (hash(i + 4) - 0.5) * 0.04))
  let bz = 0
  for (let i = 0; i < 4; i++) {
    const w = 0.04 + hash(i + 11) * 0.02
    lshelf.add(box(mat([CORAL, '#6FA98F', '#7DB3E8', MUSTARD][i]), 0.15, 0.17 + hash(i + 3) * 0.05, w, 0, 0.018 + (0.17 + hash(i + 3) * 0.05) / 2, bz + w / 2))
    bz += w + 0.004
  }
  g.add(lshelf)

  // ─── Sur la table de nuit : un livre et un verre d'eau ─────────────────────
  g.add(at(box(mat('#7DB3E8'), 0.2, 0.03, 0.14), -2.86, 0.515, -0.8, 0, 0.3, 0), at(box(mat('#FFFDF4'), 0.19, 0.022, 0.13), -2.86, 0.517, -0.8, 0, 0.3, 0), at(box(mat('#7DB3E8'), 0.2, 0.006, 0.14), -2.86, 0.531, -0.8, 0, 0.3, 0))
  g.add(at(tube(mat('#DCEEF7', 0.2), 0.03, 0.026, 0.075, 14), -2.6, 0.5, -1.04))
  // La flamme de la bougie.
  const flame = ball(glow('#FFD27A', 1.6), 0.014, 0.026, 0.014, -2.87, 0.615, -0.97)
  flame.userData.noCast = true
  g.add(flame)

  // ─── Sur le bureau : un sous-main, une plume dans l'encrier, des timbres, des livres ───
  const tz = DESK.topZ
  desk.add(box(mat('#5E977E'), 0.42, 0.003, 0.34, DESK.paper.x, DESK.top + 0.0015, DESK.paper.z - 0.02))
  desk.add(box(mat('#4C8069'), 0.42, 0.0034, 0.03, DESK.paper.x, DESK.top + 0.0017, DESK.paper.z - 0.175), box(mat('#4C8069'), 0.42, 0.0034, 0.03, DESK.paper.x, DESK.top + 0.0017, DESK.paper.z + 0.135))
  const quill = group(at(limb(mat('#FFFDF4'), 0.004, 0.2), 0, 0, 0), at(ball(mat('#FFFDF4'), 0.03, 0.085, 0.006), 0, 0.14, 0), at(ball(mat('#DDE6F2'), 0.018, 0.07, 0.007), 0.006, 0.14, 0))
  quill.position.set(-0.14, DESK.top + 0.03, tz + 0.19)
  quill.rotation.set(0.25, 0.6, -0.4)
  desk.add(quill)
  const stamps = new Mesh(new PlaneGeometry(0.13, 0.1), textured(paint(96, 72, (c) => {
    c.fillStyle = '#FFFDF4'
    c.fillRect(0, 0, 96, 72)
    const cols = [CORAL, '#7DB3E8', MUSTARD, '#6FA98F', '#F4A7A0', '#9C86E0']
    for (let i = 0; i < 6; i++) {
      c.fillStyle = cols[i]
      c.fillRect(6 + (i % 3) * 30, 6 + Math.floor(i / 3) * 33, 24, 27)
      c.fillStyle = 'rgba(255,255,255,0.8)'
      c.beginPath()
      c.arc(18 + (i % 3) * 30, 19 + Math.floor(i / 3) * 33, 6, 0, Math.PI * 2)
      c.fill()
    }
  }), 0.9))
  stamps.rotation.set(-Math.PI / 2, 0, 0.3)
  stamps.position.set(0.3, DESK.top + 0.002, tz + 0.14)
  stamps.userData.noCast = true
  desk.add(stamps)
  for (let i = 0; i < 3; i++) desk.add(at(box(mat([CORAL, '#6FA98F', '#7DB3E8'][i]), 0.2 - i * 0.02, 0.035, 0.14 - i * 0.01), -0.37, DESK.top + 0.0175 + i * 0.035, tz - 0.16, 0, 0.15 - i * 0.2, 0))
  // Une tasse, avec sa soucoupe.
  desk.add(at(tube(mat('#FFFDF4'), 0.05, 0.05, 0.008, 18), 0.4, DESK.top, tz + 0.02), at(tube(mat('#F4A7A0'), 0.034, 0.028, 0.055, 16), 0.4, DESK.top + 0.008, tz + 0.02), at(ring(mat('#F4A7A0'), 0.018, 0.005), 0.44, DESK.top + 0.036, tz + 0.02), at(tube(mat('#8A5A3B'), 0.03, 0.03, 0.002, 14), 0.4, DESK.top + 0.058, tz + 0.02))
  // Le halo de la lampe sur le plateau.
  const pool = new Mesh(new CircleGeometry(0.2, 28), new MeshBasicMaterial({ color: '#FFE9A8', transparent: true, opacity: 0.22, depthWrite: false }))
  pool.rotation.x = -Math.PI / 2
  pool.position.set(-0.3, DESK.top + 0.0045, tz + 0.12)
  pool.userData.noCast = true
  desk.add(pool)

  // ─── Le dossier de la chaise : trois barreaux tournés ──────────────────────
  for (const x of [-0.09, 0, 0.09]) chair.add(at(limb(wood, 0.012, 0.13), x, 0.545, -0.14))

  // ─── Une pile de livres et une pelote, au pied de la table de nuit ─────────
  for (let i = 0; i < 3; i++) g.add(at(box(mat([MUSTARD, '#9C86E0', '#6FA98F'][i]), 0.24 - i * 0.02, 0.04, 0.17), -2.8, 0.02 + i * 0.04, -0.42, 0, 0.3 - i * 0.25, 0))
  blob(g, -2.8, -0.42, 0.2, 0.16)

  // ─── Les ombres douces des personnages ─────────────────────────────────────
  const feet = [blob(g, 0, 0, 0.3, 0.26, 0.009), blob(g, 0, 0, 0.3, 0.26, 0.009)]
  feet.forEach((f) => (f.material = blobM.clone()))

  return {
    update(t, bodies) {
      pendulum.rotation.z = Math.sin(t * 3.2) * 0.32
      flame.scale.set(0.014 * (1 + 0.12 * Math.sin(t * 13)), 0.026 * (1 + 0.16 * Math.sin(t * 9.1 + 1)), 0.014)
      flame.position.x = -2.87 + 0.002 * Math.sin(t * 7.3)
      bodies.forEach((b, i) => {
        const f = feet[i]
        if (!f) return
        f.position.set(b.x, 0.009, b.z)
        // Plus le corps est haut, plus l'ombre est large et pâle.
        const h = clamp((b.y - 0.25) / 0.5)
        f.scale.set(0.27 + 0.08 * h, 0.23 + 0.06 * h, 1)
        ;(f.material as MeshBasicMaterial).opacity = 0.95 - 0.35 * h
      })
    },
  }
}
