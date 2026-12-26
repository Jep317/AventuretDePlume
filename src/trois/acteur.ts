import { Bone, Group, Matrix4, Object3D, Skeleton, Vector3 } from 'three'
import { Personnage } from '../../prototypes/pipeline-3d/src/personnage'
import type { CompanionId } from '../data/companions'
import type { Effets } from './effets'
import { Pose, pas, poserOs, poserTete } from './pose'

/** Un numéro : une petite scène de dessin animé jouée par une mascotte. */
export interface Numero {
  duree: number
  /** Remplit la pose à l'instant t (secondes). */
  pose(p: Pose, t: number, a: Acteur): void
  /** Ce qui part une fois, à son heure (un effet, un bruit). */
  moments?: [number, (a: Acteur) => void][]
  /** Rejoué sans fin (une activité de la maison). */
  boucle?: boolean
  fin?(a: Acteur): void
}

/**
 * Une mascotte vivante : son corps (chaîne 3D de l'aventure), son souffle, ses clins d'œil, son regard, et le
 * numéro en cours, fondu avec son activité de fond. `racine` se place dans la scène.
 */
export class Acteur {
  readonly racine = new Group()
  /** Porte les accessoires d'un numéro qui bougent avec le corps entier. */
  readonly corps = new Group()
  private readonly dedans = new Group()
  t: number
  fond: Numero | null = null
  private numero: { n: Numero; t: number; fait: number } | null = null
  /** Où regarder, dans le repère de la scène (la caméra, le doigt). */
  cible = new Vector3(0, 0.6, 6)
  humeur: Record<string, number> = {}
  parle = false
  effets: Effets | null = null
  /** Hauteur de son siège (assis dessus) ; null : debout. */
  private assis: number | null = null
  private clin = 2
  private bouche = 0
  private lisse: Record<string, number> = {}
  private coup = { a: 0, dir: 0 }

  constructor(readonly id: CompanionId, readonly b: Personnage, graine = Math.random() * 100) {
    this.t = graine
    this.racine.add(this.corps)
    this.corps.add(this.dedans)
    this.dedans.add(b.racine)
  }

  asseoir(hauteur: number | null, pieds?: number): void {
    this.assis = hauteur
    const P = this.b.fiche.pieds
    // assis, les petites jambes sont tendues devant, posées sur le siège
    const bas = hauteur === null ? 0 : hauteur + (pieds ?? 0.03)
    this.b.asseoir(hauteur === null ? null : { hauteur, dos: 0.08, suivre: ['L', 'R'], pieds: { L: new Vector3(P.L.cheville[0] + 0.03, bas, 0.2), R: new Vector3(P.R.cheville[0] - 0.03, bas, 0.2) } })
  }
  get estAssis(): boolean {
    return this.assis !== null
  }

  jouer(n: Numero): void {
    this.numero?.n.fin?.(this)
    this.numero = { n, t: 0, fait: 0 }
  }
  arreter(): void {
    this.numero?.n.fin?.(this)
    this.numero = null
  }
  get occupe(): boolean {
    return !!this.numero
  }

  /** Un point du monde, dans le repère où le personnage est posé (sans sauts ni pirouettes). */
  private local(p: Vector3): Vector3 {
    return this.racine.worldToLocal(p.clone())
  }
  private local2(p: Vector3, out: Vector3): Vector3 {
    return out.copy(this.racine.worldToLocal(p))
  }
  /** Où est un os, dans le monde. */
  os(nom: string, out = new Vector3()): Vector3 {
    return (this.b.os[nom] ?? this.b.os.head).getWorldPosition(out)
  }
  /** La bouche, dans le monde. */
  gueule(out = new Vector3()): Vector3 {
    return this.b.os.head.localToWorld(out.set(0, 0, 0)).add(new Vector3(0, 0.04, 0.24).applyQuaternion(this.racine.getWorldQuaternion(this.dedans.quaternion.clone())))
  }
  /** Tient un objet dans une main : il la suit, mais reste droit (décalé de `dec`). */
  porter<T extends Object3D>(o: T, main: 'L' | 'R' = 'R', dec: [number, number, number] = [0, 0, 0]): T {
    this.racine.add(o)
    this.portes.push({ o, main, dec: new Vector3(...dec) })
    return o
  }
  lacher(o?: Object3D): void {
    for (const p of this.portes) if (!o || p.o === o) p.o.removeFromParent()
    this.portes = o ? this.portes.filter((p) => p.o !== o) : []
  }
  private portes: { o: Object3D; main: 'L' | 'R'; dec: Vector3 }[] = []

  image(dt: number): void {
    this.t += dt
    const t = this.t
    const p = new Pose()
    // Le fond (activité) s'efface pendant un numéro, qui entre et sort en douceur.
    if (this.fond) this.fond.pose(p, t, this)
    const N = this.numero
    if (N) {
      N.t += dt
      while (N.n.moments && N.fait < N.n.moments.length && N.n.moments[N.fait][0] <= N.t) N.n.moments[N.fait++][1](this)
      const w = this.fond ? pas(N.t, 0, 0.18) * (1 - pas(N.t, N.n.duree - 0.2, N.n.duree)) : 1
      const q = this.fond ? new Pose() : p
      N.n.pose(q, Math.min(N.t, N.n.duree), this)
      if (q !== p) melanger(p, q, w)
      if (N.t >= N.n.duree) {
        this.numero = null
        N.n.fin?.(this)
      }
    }

    // Le corps se pose hors de la scène : la cinématique des pieds travaille dans son propre repère.
    const b = this.b
    this.dedans.remove(b.racine)
    b.racine.position.set(0, 0, 0)
    b.racine.quaternion.identity()
    b.racine.updateMatrixWorld(true)
    const calme = N ? 0.3 : 1
    b.mouvoir(t * 1.15, p.accroupi > 0.001 ? [{ nom: 'accroupir', u: Math.min(1, p.accroupi) }] : [])
    p.queue.y += 0.16 * Math.sin(t * 2.3) * calme
    p.oreilles += 0.05 * Math.sin(t * 1.7 + 1) * calme
    poserOs(b, p)
    if (!p.jambes.L && !p.jambes.R) b.poserPieds()

    // Le regard : la cible, avec de temps en temps un coup d'œil ailleurs.
    if (t > this.coup.a) this.coup = { a: t + 2.5 + Math.random() * 4, dir: Math.random() < 0.35 ? (Math.random() - 0.5) * 3 : 0 }
    const vers = p.regard?.clone() ?? this.local(this.cible)
    if (!p.regard && !N && !this.parle) vers.x += this.coup.dir
    const cou = b.fiche.cou
    for (const [k, x] of [['vx', Math.atan2(vers.x, Math.max(vers.z, 0.3))], ['vy', Math.atan2(vers.y - 0.6, Math.hypot(vers.x, vers.z))]] as const) this.lisse[k] = (this.lisse[k] ?? x) + (x - (this.lisse[k] ?? x)) * Math.min(1, dt * 9)
    const lx = Math.max(-1.1, Math.min(1.1, this.lisse.vx)), ly = Math.max(-0.7, Math.min(0.7, this.lisse.vy))
    const but = new Vector3(Math.sin(lx) * 3, 0.6 + Math.tan(ly) * 3, Math.cos(lx) * 3)
    b.regarder(but, 0.65, cou.lacet, cou.haut, cou.bas)
    poserTete(b, p)
    this.poserChapeau(p)
    this.poserDos(p, dt)

    // Le visage : l'humeur glisse de l'une à l'autre, les yeux clignent, la bouche parle.
    const h = N ? { ...this.humeur, ...p.humeur } : { ...p.humeur, ...this.humeur }
    const mel: Record<string, number> = {}
    for (const n of Object.keys(b.fiche.expressions)) {
      const x = h[n] ?? 0
      this.lisse[n] = (this.lisse[n] ?? 0) + (x - (this.lisse[n] ?? 0)) * Math.min(1, dt * 10)
      mel[n] = this.lisse[n]
    }
    mel.neutre = 1 - Math.min(1, Object.values(h).reduce((a, x) => a + x, 0))
    this.clin -= dt
    if (this.clin < -0.17) this.clin = 1.6 + Math.random() * 3.4
    const clin = this.clin < 0 ? Math.sin((Math.PI * -this.clin) / 0.17) : 0
    this.bouche += ((this.parle ? Personnage.parole(t, b.fiche.parole?.rythme ?? 1) : 0) - this.bouche) * Math.min(1, dt * 26)
    b.exprimer(mel, { paupieres: Math.max(clin, Math.min(1, p.yeux)), machoire: Math.max(this.bouche, p.bouche) })
    b.yeux(but, 1)
    this.dedans.add(b.racine)

    // Le corps entier : pirouettes autour du ventre, écrasé ou étiré depuis les pieds.
    const C = 0.36 + (this.assis ?? 0)
    const sy = Math.max(0.2, 1 + p.q)
    const sx = (1 / Math.sqrt(sy)) * (1 + p.large)
    this.corps.position.set(p.x, p.y + C, p.z)
    this.corps.rotation.set(p.rx, p.ry, p.rz, 'YXZ')
    this.dedans.position.set(0, -C, 0)
    this.dedans.scale.set(sx, sy, sx)
    this.racine.updateWorldMatrix(true, false) // la balançoire a pu bouger
    this.racine.updateMatrixWorld(true)
    for (const o of this.portes) {
      this.local2(this.os('hand' + o.main), o.o.position).add(o.dec)
      o.o.updateMatrixWorld(true)
    }
  }

  /** L'os qui porte le chapeau : posé sur la tête, mais il peut la quitter (créé au premier geste). */
  private couvre: Bone | null = null
  private poserChapeau(p: Pose): void {
    const C = p.chapeau
    const la = C.prise > 0.001 || C.x || C.y || C.z || C.rx || C.ry || C.rz
    if (!la && !this.couvre) return
    const b = this.b, tete = b.os.head
    const chapeau = [...b.pieces.values()].find((x) => x.fiche.emplacement === 'tete')
    if (!la || !chapeau) {
      if (this.couvre) {
        this.couvre.position.set(0, 0, 0)
        this.couvre.quaternion.identity()
      }
      return
    }
    const os = (this.couvre ??= tete.add(new Bone()).children.at(-1) as Bone)
    // la peau du chapeau et ce qui y pend (la pointe d'un bonnet) passent de la tête à cet os
    const S = chapeau.peau.skeleton
    if (S.bones.includes(tete)) chapeau.peau.skeleton = new Skeleton(S.bones.map((o) => (o === tete ? os : o)), S.boneInverses)
    chapeau.os.forEach((o, i) => {
      if (chapeau.parents[i] !== tete) return
      chapeau.parents[i] = os
      os.add(o)
    })
    const V = chapeau.fiche.volumes.find((v) => v.os === 'head')
    const c = new Vector3(...((V?.c ?? V?.a ?? [0, 0.86, -0.02]) as [number, number, number]))
    const r = Array.isArray(V?.r) ? V.r[0] : (V?.r ?? 0.15)
    const prise = new Vector3(c.x - r, c.y - 0.02, c.z + 0.05)
    const T = (v: Vector3, s = 1) => new Matrix4().makeTranslation(v.x * s, v.y * s, v.z * s)
    const M = T(new Vector3(C.x, C.y, C.z)).multiply(T(prise)).multiply(new Matrix4().makeRotationZ(C.rz)).multiply(new Matrix4().makeRotationX(C.rx)).multiply(T(prise, -1))
      .multiply(T(c)).multiply(new Matrix4().makeRotationY(C.ry)).multiply(T(c, -1))
    const repos = tete.userData.repos as Matrix4
    new Matrix4().copy(repos).multiply(M).multiply(repos.clone().invert()).decompose(os.position, os.quaternion, new Vector3())
    // sous un chapeau levé, les aigrettes et les oreilles se redressent
    const leve = pas(Math.hypot(C.x, Math.max(0, C.y), C.z), 0.05, 0.22)
    for (const x of chapeau.fiche.plie ?? []) b.ajouter(x.os, new Vector3(...x.axe), -x.angle * leve)
    if (C.prise <= 0.001) return
    b.racine.updateMatrixWorld(true)
    const ou = prise.clone().applyMatrix4(M).applyMatrix4(repos).applyMatrix4(tete.matrixWorld)
    const libre = b.mainLibre('R')
    const tient = b.repereMain(new Vector3(0.25, 1, 0.1), new Vector3(1, -0.2, 0))
    b.poserMain('R', libre.centre.clone().lerp(ou, C.prise), libre.repere.clone().slerp(tient, C.prise), new Vector3(-1, -0.4, -0.1))
  }
  /** Au dos : les flammes de la fusée s'allongent, la cape s'envole quand il tourne ou retombe. */
  private avant = { ry: 0, y: 0, cape: 0 }
  private poserDos(p: Pose, dt: number): void {
    const b = this.b, A = this.avant
    for (const n of ['flammeL', 'flammeR']) b.os[n]?.scale.set(1 + 0.35 * p.flamme, 1 + p.flamme, 1 + 0.35 * p.flamme)
    const elan = dt > 0 ? Math.min(0.55, (0.07 * Math.abs(p.ry - A.ry) + 0.35 * Math.max(0, A.y - p.y)) / dt) : 0
    A.cape += (elan - A.cape) * Math.min(1, dt * 7)
    A.ry = p.ry
    A.y = p.y
    if (A.cape > 0.005) for (const n of ['cape1', 'cape2', 'cape3']) b.ajouter(n, new Vector3(1, 0, 0), A.cape * 0.6)
  }

  detruire(): void {
    this.arreter()
    this.racine.removeFromParent()
  }
}

function melanger(p: Pose, q: Pose, w: number): void {
  const P = p as unknown as Record<string, unknown>
  const Q = q as unknown as Record<string, unknown>
  for (const k of Object.keys(Q)) {
    const a = P[k], b = Q[k]
    if (typeof b === 'number') P[k] = (a as number) * (1 - w) + b * w
    else if (k === 'regard') { if (w > 0.5) P[k] = b }
    else if (k === 'humeur') { if (w > 0.5) P[k] = b }
    else if (b && typeof b === 'object') for (const j of Object.keys(b)) (a as Record<string, number>)[j] = (a as Record<string, number>)[j] * (1 - w) + (b as Record<string, number>)[j] * w
  }
}
