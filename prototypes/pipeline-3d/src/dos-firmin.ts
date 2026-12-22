// Traverser la rivière sur le dos de Firmin (demande de Jérémie, 22/12), propre à la rive du pont : réconcilié, le castor
// sert de bateau d'une berge à l'autre, juste en aval du pont, et plonge une fois pour rire (Plume reste assise sur
// l'eau ; il remonte sous elle, un nénuphar sur la tête). Ce module tient le trajet, qui est où à chaque image, la
// caméra qui les suit et l'eau qui fait joli (sillage, ronds, gouttes, bulles, reflets, arc-en-ciel) ; la page
// (pont.ts) dit quand et fait parler. Rien n'est jugé ici : c'est un plaisir, l'enfant peut le refaire.
import {
  AdditiveBlending, BufferAttribute, BufferGeometry, CanvasTexture, CatmullRomCurve3, CircleGeometry, Color, DoubleSide, DynamicDrawUsage, Group, InstancedMesh, Matrix4,
  Mesh, MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry, Points, PointsMaterial, Quaternion, RingGeometry, SphereGeometry, SRGBColorSpace, Vector3, type Object3D,
} from 'three'
import type { Personnage } from './personnage'

export type Bord = 'ouest' | 'est'
const lisse = (u: number) => { const v = Math.max(0, Math.min(1, u)); return v * v * (3 - 2 * v) }
const HAUT = new Vector3(0, 1, 0)

/** Où Plume s'assoit sur Firmin qui nage (repère de Firmin : la surface de l'eau à y = 0, il avance vers +z). */
const DOS = new Vector3(0, -0.055, -0.3)
/** De combien il nage plus haut quand il porte Plume : son dos sort de l'eau. */
const LEVE = 0.17
/** Assise sur l'eau pendant qu'il a plongé : elle s'enfonce à peine, comme un canard. */
const FLOTTE = -0.05
/** La durée d'une traversée sans le plongeon (s), et où il plonge le long du trajet (il s'arrête là). */
export const DUREE = 13
export const PLONGEON = 0.52

/** Une image ronde et douce (reflet, goutte de lumière), ou une étoile à quatre branches. */
function eclat(): CanvasTexture {
  const c = document.createElement('canvas')
  c.width = c.height = 64
  const g = c.getContext('2d')!
  for (const [l, e] of [[30, 3], [3, 30]]) {
    const d = g.createRadialGradient(0, 0, 0, 0, 0, 1)
    d.addColorStop(0, 'rgba(255,255,255,1)'); d.addColorStop(1, 'rgba(255,255,255,0)')
    g.setTransform(l, 0, 0, e, 32, 32)
    g.fillStyle = d
    g.beginPath(); g.arc(0, 0, 1, 0, Math.PI * 2); g.fill()
  }
  return new CanvasTexture(c)
}
/** Le sillage : un V d'écume qui s'ouvre et s'efface vers l'arrière (le haut de l'image : devant). */
function sillage(): CanvasTexture {
  const c = document.createElement('canvas')
  c.width = 128; c.height = 256
  const g = c.getContext('2d')!
  for (let i = 0; i < 90; i++) {
    const v = i / 90, y = 6 + v * 246, e = 6 + v * 50, a = 0.75 * (1 - v) ** 1.3
    g.fillStyle = `rgba(255,255,255,${a})`
    for (const s of [-1, 1]) { g.beginPath(); g.ellipse(64 + s * e + 2 * Math.sin(i * 1.7), y, 3.5 + v * 5, 3.5, s * 0.5, 0, Math.PI * 2); g.fill() }
    if (i % 9 === 4) { g.strokeStyle = `rgba(255,255,255,${a * 0.6})`; g.lineWidth = 2; g.beginPath(); g.ellipse(64, y - e * 0.25, e * 0.8, e * 0.35, 0, 0.15 * Math.PI, 0.85 * Math.PI); g.stroke() }
  }
  const t = new CanvasTexture(c)
  t.colorSpace = SRGBColorSpace
  return t
}

/** Le nénuphar qu'il ramène sur la tête : une feuille ronde fendue, deux rangs de pétales roses, un cœur jaune. */
function nenuphar(): Group {
  const g = new Group(), mat = (c: string) => new MeshStandardMaterial({ color: c, roughness: 0.7, side: DoubleSide })
  g.add(new Mesh(new CircleGeometry(0.15, 26, 0.25, Math.PI * 2 - 0.5).rotateX(-Math.PI / 2), mat('#5FA653')))
  const petale = new SphereGeometry(1, 10, 8)
  for (const [n, r, l, pente, c] of [[9, 0.05, 0.05, 0.45, '#F29BC0'], [6, 0.026, 0.042, 1.0, '#FBD0E0']] as const) {
    const m = mat(c)
    for (let i = 0; i < n; i++) {
      const p = new Mesh(petale, m), a = (i / n) * Math.PI * 2 + l
      p.scale.set(l, 0.008, 0.021)
      p.position.set(Math.cos(a) * r, 0.02 + 0.03 * pente, -Math.sin(a) * r)
      p.rotation.set(0, a, pente, 'YXZ')
      g.add(p)
    }
  }
  const coeur = new Mesh(petale, mat('#F7D34A'))
  coeur.scale.setScalar(0.02)
  coeur.position.y = 0.045
  g.add(coeur)
  return g
}

interface Goutte { p: Vector3; v: Vector3; t: number; r: number }
interface Rond { m: Mesh; t: number; d: number; r: number }

export class DosDeFirmin {
  readonly groupe = new Group()
  /** En route : le trajet tient Plume et Firmin. `ou` dit ce que fait Plume (sur son dos, ou assise sur l'eau). */
  enRoute = false
  plongee = false
  /** Le long du trajet, de 0 (la berge de départ) à 1. */
  u = 0
  private courbe: CatmullRomCurve3
  private lacet = 0
  private sousLEau = 0                       // de combien Firmin est descendu (0 à 1)
  private portee = 1                         // 1 : Plume sur son dos, 0 : posée sur l'eau
  private leve = 0                           // 1 : il nage haut, Plume sur le dos
  private flotteur = new Vector3()
  private tourne = 0
  private readonly v: Mesh
  private readonly ronds: Rond[] = []
  private prochainRond = 0
  private readonly gouttes: Goutte[] = []
  private readonly pluie: InstancedMesh
  private readonly reflets: Points
  private readonly arc: Mesh
  private arcT = -1
  private readonly fleur: Object3D
  private readonly poisson: Object3D
  private saut: { t: number; p: Vector3 } | null = null
  private force = 0                          // le sillage : 0 à l'arrêt, 1 à pleine vitesse
  private dernier = new Vector3()

  constructor(readonly firmin: Personnage, readonly plume: Personnage, readonly niveau: (z: number) => number, poisson: Object3D) {
    // Un arc vers l'aval : le pont, le moulin et la montagne restent derrière eux dans l'image.
    this.courbe = new CatmullRomCurve3([[-3.55, 5.6], [-2.2, 6.2], [0, 6.6], [2.2, 6.1], [3.55, 5.4]].map(([x, z]) => new Vector3(x, niveau(z), z)), false, 'centripetal')
    this.v = new Mesh(new PlaneGeometry(1.5, 2.6), new MeshBasicMaterial({ map: sillage(), transparent: true, depthWrite: false, opacity: 0 }))
    this.v.geometry.rotateX(-Math.PI / 2).rotateY(Math.PI).translate(0, 0, -1.05)
    this.groupe.add(this.v)
    const anneau = new RingGeometry(0.93, 1, 48).rotateX(-Math.PI / 2)
    for (let i = 0; i < 14; i++) {
      const m = new Mesh(anneau, new MeshBasicMaterial({ color: '#FFFFFF', transparent: true, depthWrite: false, opacity: 0 }))
      m.visible = false
      this.groupe.add(m)
      this.ronds.push({ m, t: 9, d: 1, r: 1 })
    }
    this.pluie = new InstancedMesh(new SphereGeometry(1, 7, 5), new MeshBasicMaterial({ color: '#E4F6FF', transparent: true, opacity: 0.9 }), 110)
    this.pluie.instanceMatrix.setUsage(DynamicDrawUsage)
    this.pluie.frustumCulled = false
    this.pluie.count = 0
    this.groupe.add(this.pluie)
    // Les reflets du soleil sur l'eau : des étoiles qui s'allument et s'éteignent chacune à son heure.
    const n = 130, pos = new Float32Array(n * 3)
    for (let i = 0; i < n; i++) {
      const x = -3.3 + 6.6 * ((i * 0.618) % 1), z = 2.4 + 9 * ((i * 0.7549) % 1)
      pos.set([x, niveau(z) + 0.05, z], i * 3)
    }
    const geo = new BufferGeometry()
    geo.setAttribute('position', new BufferAttribute(pos, 3))
    geo.setAttribute('color', new BufferAttribute(new Float32Array(n * 3), 3))
    this.reflets = new Points(geo, new PointsMaterial({ map: eclat(), size: 0.22, vertexColors: true, transparent: true, depthWrite: false, blending: AdditiveBlending }))
    this.reflets.frustumCulled = false
    this.groupe.add(this.reflets)
    // L'arc-en-ciel dans les gouttes : un demi-anneau, du violet (dedans) au rouge (dehors), fondu sur les bords.
    const bandes = ['#8E6BD8', '#5C8DE8', '#57C1C9', '#7DCB6B', '#F5DC5A', '#F5A54A', '#EE6A5E'], r0 = 1.25, pas = 0.055
    const demi = new RingGeometry(r0, r0 + pas * bandes.length, 64, bandes.length, 0, Math.PI)
    const P = demi.attributes.position, coul = new Float32Array(P.count * 4)
    for (let i = 0; i < P.count; i++) {
      const r = Math.hypot(P.getX(i), P.getY(i)), k = (r - r0) / pas, c = new Color(bandes[Math.min(bandes.length - 1, Math.round(k))])
      const bord = Math.min(1, k / 1.2, (bandes.length - k) / 1.2), pied = lisse(P.getY(i) / 0.5)
      coul.set([c.r, c.g, c.b, Math.max(0, bord) * pied], i * 4)
    }
    demi.setAttribute('color', new BufferAttribute(coul, 4))
    this.arc = new Mesh(demi, new MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, opacity: 0, side: DoubleSide, fog: false }))
    this.arc.visible = false
    this.groupe.add(this.arc)
    // Le nénuphar qu'il ramène sur la tête, et le poisson qui saute devant lui.
    const fleur = this.fleur = nenuphar()
    this.fleur.visible = false
    fleur.position.set(0.02, 0.9, 0)
    fleur.rotation.set(0.1, 0.6, 0)
    firmin.racine.updateMatrixWorld(true)
    firmin.racine.add(fleur)
    firmin.os.head.attach(fleur)               // elle suit sa tête
    this.poisson = poisson
    this.poisson.visible = false
    this.groupe.add(poisson)
    this.groupe.visible = false
  }

  /** Le point d'embarquement (l'eau au bord) et l'arrivée, pour un départ de `bord`. */
  quai(bord: Bord): Vector3 { return this.courbe.getPointAt(bord === 'ouest' ? 0 : 1) }
  private depart: Bord = 'ouest'
  private lieu(u: number): Vector3 { return this.courbe.getPointAt(Math.max(0, Math.min(1, this.depart === 'ouest' ? u : 1 - u))) }
  private sens(u: number): Vector3 { return this.courbe.getTangentAt(Math.max(0, Math.min(1, this.depart === 'ouest' ? u : 1 - u))).multiplyScalar(this.depart === 'ouest' ? 1 : -1) }
  /** Le cap de Firmin au départ : il longe déjà son trajet. */
  cap(bord: Bord): number { this.depart = bord; const s = this.sens(0); return Math.atan2(s.x, s.z) }

  /** Où Plume se pose pour monter (le dos de Firmin qui attend au bord), dans le monde. */
  dos(): Vector3 { return DOS.clone().applyAxisAngle(HAUT, this.firmin.racine.rotation.y).add(this.firmin.racine.position) }

  /** Plume est montée : on part de `bord`. */
  partir(bord: Bord): void {
    this.lacet = this.cap(bord)
    this.u = 0
    this.sousLEau = 0
    this.portee = 1
    this.enRoute = this.groupe.visible = true
    this.dernier.copy(this.lieu(0))
    this.fleur.visible = false
    // À califourchon : un pied de chaque côté de son dos.
    this.plume.asseoir({ hauteur: 0, dos: 0.08, pieds: { L: new Vector3(0.17, 0, 0.13), R: new Vector3(-0.17, 0, 0.13) } })
  }
  /** Arrivés : Plume se relève (la page la fait sauter sur la berge) ; l'eau se calme. */
  arriver(): void {
    this.enRoute = false
    this.plume.asseoir(null)
    this.arcT = -1
    this.arc.visible = false
  }
  /** Tout ranger, une fois Plume à terre (le nénuphar reste un moment sur la tête de Firmin). */
  ranger(): void { this.groupe.visible = false; this.fleur.visible = false }

  /** Le poisson saute devant eux. */
  poissonSaute(): void { this.saut = { t: 0, p: this.lieu(this.u).addScaledVector(this.sens(this.u), 1.0) } }

  /** Il disparaît sous l'eau (k de 0 à 1) ; Plume reste assise sur l'eau. */
  plonger(k: number): void {
    if (!this.plongee) { this.plongee = true; this.flotteur.copy(this.plume.racine.position); this.eclabousser(this.firmin.racine.position, 34, 1); this.tourne = 0 }
    this.sousLEau = lisse(k)
    this.portee = 1 - lisse(k * 2.2)
  }
  /** Il remonte sous elle (k de 0 à 1), un nénuphar sur la tête, dans une gerbe d'eau et un arc-en-ciel. */
  remonter(k: number): void {
    if (!this.fleur.visible) this.fleur.visible = true
    if (k > 0.45 && this.plongee) { this.plongee = false; this.eclabousser(this.firmin.racine.position, 70, 1.5); this.arcT = 0; this.arc.visible = true }
    this.sousLEau = 1 - lisse(k)
    this.portee = lisse((k - 0.35) / 0.4)
  }

  /** Une gerbe de `n` gouttes et trois ronds. */
  eclabousser(p: Vector3, n: number, s: number): void {
    for (let i = 0; i < n && this.gouttes.length < 110; i++) {
      const a = i * 2.39996, h = 0.4 + 1.3 * ((i * 0.7321) % 1), d = 0.25 + 0.6 * ((i * i * 0.137) % 1)
      this.gouttes.push({ p: new Vector3(p.x + Math.cos(a) * 0.12, this.niveau(p.z) + 0.02, p.z + Math.sin(a) * 0.12), v: new Vector3(Math.cos(a) * d * s, (1.1 + h) * Math.sqrt(s), Math.sin(a) * d * s), t: 0, r: 0.011 + 0.014 * ((i * 0.381) % 1) })
    }
    for (const k of [0, 1, 2]) this.rond(p, 0.7 + 0.5 * k * s, 1.4 + 0.5 * k)
  }
  private rond(p: Vector3, r: number, d: number): void {
    const o = this.ronds.reduce((a, b) => (a.t / a.d > b.t / b.d ? a : b))
    Object.assign(o, { t: 0, d, r })
    o.m.position.set(p.x, this.niveau(p.z) + 0.025, p.z)
  }

  /** La caméra qui les suit, vue d'aval : eux devant, le pont, le moulin et la montagne derrière. */
  vue(): number[] {
    const p = this.lieu(this.u), s = this.depart === 'ouest' ? 1 : -1
    // jamais plus loin que ±1,9 : au bord, la berge et ses rochers passeraient devant
    return [Math.max(-1.9, Math.min(1.9, p.x * 0.8 + 0.95 * s)), p.y + 0.95, p.z + 2.9, p.x + 0.12 * s, p.y + 0.42, p.z - 0.4]
  }

  /** L'image, avant que les personnages ne bougent (la page donne ensuite leur vie). Rend le cap de chacun. */
  image(t: number, dt: number, oeil: Vector3): { firmin: number; plume: number } | null {
    if (!this.groupe.visible) return null
    let caps: { firmin: number; plume: number } | null = null
    if (this.enRoute) {
      const p = this.lieu(this.u), s = this.sens(this.u)
      this.lacet = Math.atan2(s.x, s.z)
      const F = this.firmin.racine
      F.position.set(p.x, p.y + 0.012 * Math.sin(t * 2.6) + LEVE * this.leve - 1.3 * this.sousLEau, p.z)
      this.leve = Math.min(1, this.leve + dt / 0.5)
      const roulis = 0.035 * Math.sin(t * 2.1)
      const dos = DOS.clone().applyAxisAngle(HAUT, this.lacet).add(p).setY(p.y + DOS.y + LEVE * this.leve + 0.012 * Math.sin(t * 2.6 - 0.4))
      const surLEau = this.flotteur.clone().setY(this.niveau(this.flotteur.z) + FLOTTE + 0.018 * Math.sin(t * 2.9))
      if (this.plongee) this.tourne += dt * 0.5
      this.plume.racine.position.lerpVectors(surLEau, dos, this.portee)
      this.plume.racine.rotation.z = roulis * this.portee
      caps = { firmin: this.lacet, plume: this.lacet + this.tourne * (1 - this.portee) }
      // Le sillage suit la vitesse.
      const v = p.distanceTo(this.dernier) / Math.max(dt, 1e-3)
      this.dernier.copy(p)
      this.force += (Math.min(1, v / 0.6) * (1 - this.sousLEau) - this.force) * Math.min(1, dt * 3)
      this.v.position.set(p.x, p.y + 0.02, p.z)
      this.v.rotation.y = this.lacet
      this.prochainRond -= dt
      if (this.prochainRond <= 0) {
        // En route, un rond de temps en temps ; sous l'eau, les bulles de Firmin éclatent autour de Plume.
        if (this.sousLEau > 0.6) {
          const a = t * 5.3, q = new Vector3(p.x + Math.cos(a) * 0.3, p.y, p.z + Math.sin(a) * 0.3)
          this.rond(q, 0.13, 0.7)
          this.gouttes.push({ p: q.clone().setY(p.y + 0.02), v: new Vector3(0, 0.55, 0), t: 0, r: 0.022 })
          this.prochainRond = 0.16
        } else { this.rond(p, 0.75, 2.2); this.prochainRond = 0.7 }
      }
    } else {
      this.force = Math.max(0, this.force - dt)
      if (this.leve > 0) { this.leve = Math.max(0, this.leve - dt / 0.6); this.firmin.racine.position.y = this.niveau(this.firmin.racine.position.z) + LEVE * this.leve }
    }
    ;(this.v.material as MeshBasicMaterial).opacity = 0.8 * this.force
    for (const o of this.ronds) {
      o.t += dt
      const w = o.t / o.d
      o.m.visible = w < 1
      if (w < 1) { o.m.scale.setScalar(0.08 + o.r * Math.sqrt(w)); (o.m.material as MeshBasicMaterial).opacity = 0.38 * (1 - w) }
    }
    // Les gouttes retombent ; celles qui touchent l'eau s'en vont.
    const M = new Matrix4(), Q = new Quaternion()
    let k = 0
    for (let i = this.gouttes.length - 1; i >= 0; i--) {
      const g = this.gouttes[i]
      g.v.y -= 5.2 * dt
      g.p.addScaledVector(g.v, dt)
      if (g.p.y < this.niveau(g.p.z) - 0.02) { this.gouttes.splice(i, 1); continue }
      if (k < 110) this.pluie.setMatrixAt(k++, M.compose(g.p, Q, new Vector3(g.r, g.r * 1.25, g.r)))
    }
    this.pluie.count = k
    this.pluie.instanceMatrix.needsUpdate = true
    const C = this.reflets.geometry.attributes.color as BufferAttribute
    for (let i = 0; i < C.count; i++) { const a = Math.max(0, Math.sin(t * (1.1 + (i % 7) * 0.23) + i * 2.4)) ** 10; C.setXYZ(i, a, a * 0.96, a * 0.8) }
    C.needsUpdate = true
    if (this.arcT >= 0) {
      this.arcT += dt
      const a = lisse(this.arcT / 0.9) * (1 - lisse((this.arcT - 4) / 2))
      ;(this.arc.material as MeshBasicMaterial).opacity = 0.6 * a
      this.arc.position.copy(this.flotteur).setY(this.niveau(this.flotteur.z) - 0.05).add(new Vector3(0, 0, -0.9))
      this.arc.rotation.y = Math.atan2(oeil.x - this.arc.position.x, oeil.z - this.arc.position.z)
      if (this.arcT > 6) { this.arcT = -1; this.arc.visible = false }
    }
    this.poisson.visible = !!this.saut
    if (this.saut) {
      const S = this.saut, a = S.t / 0.95
      if (S.t === 0) this.eclabousser(S.p, 8, 0.5)
      S.t += dt
      const x = (a - 0.5) * 0.8, y = 4 * a * (1 - a) * 0.62
      this.poisson.position.set(S.p.x + x, this.niveau(S.p.z) - 0.05 + y, S.p.z)
      this.poisson.rotation.set(0, 0, Math.atan2(4 * (1 - 2 * a) * 0.62, 0.8))
      if (a >= 1) { this.eclabousser(S.p.clone().setX(S.p.x + 0.4), 10, 0.5); this.saut = null }
    }
    return caps
  }
}
