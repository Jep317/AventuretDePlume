import { CanvasTexture, Group, Sprite, SpriteMaterial, SRGBColorSpace, Vector3 } from 'three'

/** Les petits effets de dessin animé : cœurs, étoiles, notes, fumée… Des vignettes peintes au vol, jamais des emojis. */
export type Genre = 'coeur' | 'etoile' | 'note' | 'fumee' | 'suie' | 'bulle' | 'goutte' | 'miette' | 'confetti' | 'z' | 'eclair' | 'terre' | 'flamme' | 'brillant' | 'spirale' | 'plume'

const dessins: Record<Genre, (g: CanvasRenderingContext2D) => void> = {
  coeur: (g) => {
    const d = g.createRadialGradient(-16, -20, 4, 0, 0, 60)
    d.addColorStop(0, '#FFB3C8')
    d.addColorStop(1, '#EF5B86')
    g.fillStyle = d
    g.beginPath()
    g.moveTo(0, 46)
    g.bezierCurveTo(-70, -4, -44, -58, 0, -24)
    g.bezierCurveTo(44, -58, 70, -4, 0, 46)
    g.fill()
    g.fillStyle = 'rgba(255,255,255,.75)'
    g.beginPath()
    g.ellipse(-22, -20, 9, 6, -0.7, 0, 7)
    g.fill()
  },
  etoile: (g) => {
    g.fillStyle = '#FFD23F'
    g.strokeStyle = '#E89E1A'
    g.lineWidth = 5
    g.lineJoin = 'round'
    g.beginPath()
    for (let i = 0; i < 10; i++) {
      const r = i % 2 ? 22 : 50, a = (i * Math.PI) / 5 - Math.PI / 2
      g.lineTo(Math.cos(a) * r, Math.sin(a) * r)
    }
    g.closePath()
    g.fill()
    g.stroke()
  },
  note: (g) => {
    g.fillStyle = g.strokeStyle = '#7A63C7'
    g.lineWidth = 8
    g.beginPath()
    g.ellipse(-22, 30, 15, 11, -0.4, 0, 7)
    g.ellipse(26, 22, 15, 11, -0.4, 0, 7)
    g.fill()
    g.beginPath()
    g.moveTo(-9, 28)
    g.lineTo(-9, -34)
    g.lineTo(39, -44)
    g.lineTo(39, 20)
    g.stroke()
    g.lineWidth = 14
    g.beginPath()
    g.moveTo(-9, -30)
    g.lineTo(39, -40)
    g.stroke()
  },
  fumee: (g) => nuage(g, '255,255,255', 0.95),
  suie: (g) => nuage(g, '88,82,92', 0.85),
  bulle: (g) => {
    const d = g.createRadialGradient(0, 0, 26, 0, 0, 52)
    d.addColorStop(0, 'rgba(210,240,255,.12)')
    d.addColorStop(0.8, 'rgba(170,215,245,.4)')
    d.addColorStop(1, 'rgba(255,190,230,.85)')
    g.fillStyle = d
    g.beginPath()
    g.arc(0, 0, 52, 0, 7)
    g.fill()
    g.strokeStyle = 'rgba(255,255,255,.95)'
    g.lineWidth = 7
    g.lineCap = 'round'
    g.beginPath()
    g.arc(0, 0, 38, 3.5, 4.6)
    g.stroke()
  },
  goutte: (g) => {
    g.fillStyle = '#6CC3EE'
    g.beginPath()
    g.moveTo(0, -46)
    g.bezierCurveTo(34, 0, 30, 40, 0, 40)
    g.bezierCurveTo(-30, 40, -34, 0, 0, -46)
    g.fill()
    g.fillStyle = 'rgba(255,255,255,.8)'
    g.beginPath()
    g.ellipse(-10, 14, 5, 10, 0.3, 0, 7)
    g.fill()
  },
  miette: (g) => {
    g.fillStyle = '#D9A15A'
    g.beginPath()
    g.ellipse(0, 0, 30, 24, 0.4, 0, 7)
    g.fill()
    g.fillStyle = '#F0CFA4'
    g.beginPath()
    g.ellipse(-8, -7, 11, 7, 0.4, 0, 7)
    g.fill()
  },
  confetti: (g) => {
    g.fillStyle = '#FFFFFF'
    g.fillRect(-26, -15, 52, 30)
  },
  z: (g) => {
    g.fillStyle = '#7A8BC7'
    g.strokeStyle = '#fff'
    g.lineWidth = 10
    g.lineJoin = 'round'
    g.font = '700 92px Andika, sans-serif'
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    g.strokeText('Z', 0, 4)
    g.fillText('Z', 0, 4)
  },
  eclair: (g) => {
    g.fillStyle = '#FFE14A'
    g.strokeStyle = '#E89E1A'
    g.lineWidth = 5
    g.lineJoin = 'round'
    g.beginPath()
    for (const [x, y] of [[8, -54], [-26, 6], [-3, 6], [-12, 54], [28, -12], [4, -12]]) g.lineTo(x, y)
    g.closePath()
    g.fill()
    g.stroke()
  },
  terre: (g) => {
    g.fillStyle = '#7A4E2E'
    g.beginPath()
    g.ellipse(0, 4, 36, 28, 0.2, 0, 7)
    g.fill()
    g.fillStyle = '#9A6A42'
    g.beginPath()
    g.ellipse(-8, -6, 18, 11, 0.2, 0, 7)
    g.fill()
  },
  flamme: (g) => {
    const d = g.createRadialGradient(0, 16, 4, 0, 6, 56)
    d.addColorStop(0, '#FFF6B8')
    d.addColorStop(0.4, '#FFC53D')
    d.addColorStop(0.8, 'rgba(244,110,40,.95)')
    d.addColorStop(1, 'rgba(240,80,40,0)')
    g.fillStyle = d
    g.beginPath()
    g.moveTo(0, -56)
    g.bezierCurveTo(50, -8, 46, 52, 0, 52)
    g.bezierCurveTo(-46, 52, -50, -8, 0, -56)
    g.fill()
  },
  brillant: (g) => {
    g.fillStyle = '#FFFFFF'
    g.shadowColor = '#FFE48A'
    g.shadowBlur = 14
    g.beginPath()
    for (let i = 0; i < 8; i++) {
      const r = i % 2 ? 9 : 48, a = (i * Math.PI) / 4
      g.lineTo(Math.cos(a) * r, Math.sin(a) * r)
    }
    g.fill()
  },
  spirale: (g) => {
    g.strokeStyle = '#7A63C7'
    g.lineWidth = 9
    g.lineCap = 'round'
    g.beginPath()
    for (let a = 0; a < 15; a += 0.2) g.lineTo(Math.cos(a) * a * 3.1, Math.sin(a) * a * 3.1)
    g.stroke()
  },
  plume: (g) => {
    g.fillStyle = '#FFFFFF'
    g.beginPath()
    g.moveTo(-40, 40)
    g.bezierCurveTo(-34, -20, 10, -50, 44, -44)
    g.bezierCurveTo(44, 0, 10, 34, -40, 40)
    g.fill()
    g.strokeStyle = '#C5CEDA'
    g.lineWidth = 5
    g.beginPath()
    g.moveTo(-46, 46)
    g.quadraticCurveTo(-6, 6, 32, -34)
    g.stroke()
  },
}
function nuage(g: CanvasRenderingContext2D, rvb: string, a: number): void {
  for (const [x, y, r] of [[-20, 8, 32], [18, 12, 30], [0, -14, 34]]) {
    const d = g.createRadialGradient(x - 6, y - 8, 2, x, y, r)
    d.addColorStop(0, `rgba(${rvb},${a})`)
    d.addColorStop(0.7, `rgba(${rvb},${a * 0.8})`)
    d.addColorStop(1, `rgba(${rvb},0)`)
    g.fillStyle = d
    g.beginPath()
    g.arc(x, y, r, 0, 7)
    g.fill()
  }
}

const textures = new Map<Genre, CanvasTexture>()
export function vignette(k: Genre): CanvasTexture {
  let t = textures.get(k)
  if (!t) {
    const c = document.createElement('canvas')
    c.width = c.height = 128
    const g = c.getContext('2d')!
    g.translate(64, 64)
    dessins[k](g)
    t = new CanvasTexture(c)
    t.colorSpace = SRGBColorSpace
    textures.set(k, t)
  }
  return t
}

interface Grain { s: Sprite; v: Vector3; age: number; vie: number; taille: number; poids: number; tour: number; onde: number; grossit: number; frein: number }
export interface Jet {
  /** Combien. */
  n?: number
  /** Vitesse de départ ; chaque grain s'en écarte de `large`. */
  v?: [number, number, number]
  large?: number
  taille?: number
  vie?: number
  /** Négatif : monte ; positif : retombe. */
  poids?: number
  /** Ondule en montant (cœurs, notes, bulles). */
  onde?: number
  grossit?: number
  couleurs?: string[]
  /** Dispersion du point de départ. */
  zone?: number
  frein?: number
}
export const ARC = ['#EE6B6B', '#F39C4A', '#F7C948', '#7CC35A', '#6FA8E8', '#B79CF0', '#F28AB2']
const DEFAUT: Partial<Record<Genre, Jet>> = {
  coeur: { n: 5, v: [0, 0.45, 0.1], large: 0.25, taille: 0.13, vie: 1.8, poids: -0.05, onde: 0.12, zone: 0.12 },
  etoile: { n: 7, v: [0, 0.8, 0.3], large: 0.9, taille: 0.12, vie: 1, poids: 1.6 },
  note: { n: 3, v: [0, 0.4, 0.15], large: 0.25, taille: 0.15, vie: 1.8, poids: -0.05, onde: 0.16, zone: 0.12 },
  fumee: { n: 7, v: [0, 0.25, 0.05], large: 0.5, taille: 0.2, vie: 0.8, poids: -0.2, grossit: 1.2, frein: 3 },
  suie: { n: 6, v: [0, 0.4, 0.05], large: 0.3, taille: 0.18, vie: 1.2, poids: -0.3, grossit: 1.4, frein: 2 },
  bulle: { n: 5, v: [0, 0.3, 0.15], large: 0.3, taille: 0.12, vie: 2.4, poids: -0.05, onde: 0.1, zone: 0.06, frein: 0.6 },
  goutte: { n: 8, v: [0, 1.1, 0.3], large: 0.8, taille: 0.07, vie: 0.8, poids: 4 },
  miette: { n: 8, v: [0, 0.6, 0.4], large: 0.8, taille: 0.045, vie: 0.8, poids: 4 },
  confetti: { n: 28, v: [0, 1.9, 0.2], large: 1.2, taille: 0.06, vie: 2.2, poids: 2, couleurs: ARC, frein: 0.9 },
  z: { n: 1, v: [0.12, 0.25, 0.05], large: 0.03, taille: 0.11, vie: 2.4, poids: 0, onde: 0.08, grossit: 0.7 },
  eclair: { n: 5, v: [0, 0.4, 0.2], large: 1, taille: 0.13, vie: 0.5, poids: 0 },
  terre: { n: 7, v: [0, 1.4, 0.4], large: 0.7, taille: 0.08, vie: 0.8, poids: 4.5 },
  flamme: { n: 5, v: [0, 0.1, 1.4], large: 0.25, taille: 0.16, vie: 0.45, poids: -0.6, grossit: 1 },
  brillant: { n: 6, v: [0, 0.15, 0.1], large: 0.4, taille: 0.09, vie: 0.8, poids: 0, zone: 0.2 },
  spirale: { n: 3, v: [0, 0.12, 0], large: 0.25, taille: 0.12, vie: 1.4, poids: 0, zone: 0.12 },
  plume: { n: 4, v: [0, 0.6, 0.1], large: 0.6, taille: 0.1, vie: 1.8, poids: 0.5, onde: 0.25, frein: 1.4 },
}

export class Effets {
  readonly groupe = new Group()
  private grains: Grain[] = []

  jeter(k: Genre, ou: Vector3, plus: Jet = {}): void {
    const j = { ...DEFAUT[k], ...plus }
    const [vx, vy, vz] = j.v ?? [0, 0.5, 0]
    const L = j.large ?? 0.3
    const al = () => (Math.random() - 0.5) * 2
    for (let i = 0; i < (j.n ?? 5) && this.grains.length < 220; i++) {
      const s = new Sprite(new SpriteMaterial({ map: vignette(k), transparent: true, depthWrite: false, color: j.couleurs ? j.couleurs[i % j.couleurs.length] : '#fff', toneMapped: false }))
      const z = j.zone ?? 0.03
      s.position.copy(ou).add(new Vector3(al() * z, al() * z, al() * z))
      s.scale.setScalar(0.001)
      s.renderOrder = 5
      this.groupe.add(s)
      this.grains.push({ s, v: new Vector3(vx + al() * L, vy + al() * L * 0.7, vz + al() * L * 0.6), age: -Math.random() * 0.12, vie: (j.vie ?? 1) * (0.8 + Math.random() * 0.4), taille: (j.taille ?? 0.1) * (0.75 + Math.random() * 0.5), poids: j.poids ?? 0, tour: k === 'confetti' || k === 'etoile' || k === 'plume' || k === 'eclair' ? al() * 5 : 0, onde: j.onde ?? 0, grossit: j.grossit ?? 0, frein: j.frein ?? 0 })
    }
  }

  image(dt: number): void {
    for (const g of this.grains) {
      g.age += dt
      if (g.age < 0) continue
      g.v.y -= g.poids * dt
      if (g.frein) g.v.multiplyScalar(Math.exp(-g.frein * dt))
      g.s.position.addScaledVector(g.v, dt)
      if (g.onde) g.s.position.x += Math.cos(g.age * 5 + g.vie * 20) * g.onde * dt * 2
      const u = g.age / g.vie
      const entre = Math.min(1, u / 0.12)
      g.s.scale.setScalar(g.taille * entre * (1 + g.grossit * u))
      const m = g.s.material
      m.opacity = u > 0.7 ? Math.max(0, 1 - (u - 0.7) / 0.3) : 1
      m.rotation += g.tour * dt
    }
    this.grains = this.grains.filter((g) => {
      if (g.age < g.vie) return true
      g.s.removeFromParent()
      g.s.material.dispose()
      return false
    })
  }
  vider(): void {
    for (const g of this.grains) g.s.removeFromParent()
    this.grains = []
  }
}
