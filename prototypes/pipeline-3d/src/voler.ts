// Voler (commun) : un oiseau qui traverse l'image en volant, et des papiers emportés par le vent.
//   - Voler : un chemin dans l'air (quelques points, lissés), parcouru à vitesse régulière, qui démarre et finit en
//     douceur ; le corps suit le chemin (lacet) et penche un peu en avant quand il file. Les ailes battent en boucle
//     (le mouvement « battre » de l'atelier), les pattes pendent à leur place de repos.
//   - Planer : rester sur place en l'air (petit roulis vertical), le temps de dire quelque chose sans se poser.
//   - Passer une porte : près d'un passage étroit déclaré (`passages`), l'oiseau replie ses ailes et file, puis les rouvre
//     (Margot, plus d'un mètre d'envergure, cognait les montants de la double porte de la poste : outils/trajets.ts).
//   - PapiersAuVent : quelques feuilles qui suivent le même chemin, décalées, en tournoyant.
// Premier besoin : Margot qui part derrière les lettres envolées (le quai), puis qui passe à la poste sans se poser
// pour lâcher son mot. Rien ici ne connaît l'histoire : la page donne les points.
import { BoxGeometry, CatmullRomCurve3, Group, Mesh, MeshStandardMaterial, Vector3 } from 'three'
import type { Personnage } from './personnage'
import type { Vivant } from './vie'

const lisse = (u: number) => u * u * (3 - 2 * u)

/** Un chemin dans l'air, parcouru en `duree` secondes (vitesse moyenne en m/s). */
export class Voler {
  readonly duree: number
  private readonly c: CatmullRomCurve3
  constructor(points: Vector3[], vitesse = 1.6) {
    this.c = new CatmullRomCurve3(points.map((p) => p.clone()), false, 'centripetal')
    this.duree = Math.max(0.3, this.c.getLength() / vitesse)
  }
  /** À l'instant t : la position, le lacet (vers où l'on va), la pente du corps (radians, en avant) et si c'est fini. */
  a(t: number): { pos: Vector3; lacet: number; pente: number; fini: boolean } {
    const u = lisse(Math.min(1, Math.max(0, t / this.duree)))
    const pos = this.c.getPointAt(u)
    const tan = this.c.getTangentAt(Math.min(0.999, Math.max(0.001, u)))
    // Le corps penche en avant quand il file (au milieu du chemin), se redresse au départ et à l'arrivée.
    const elan = Math.sin(Math.PI * u)
    return { pos, lacet: Math.atan2(tan.x, tan.z), pente: 0.35 * elan - 0.25 * tan.y, fini: t >= this.duree }
  }
}

/**
 * Un oiseau en vol : la page l'avance avec `image(dt)` ; `vers()` le fait voler sur un chemin (tenu à l'arrivée),
 * `planer()` le garde en l'air sur place. Les ailes battent tant qu'il est en l'air.
 */
export class EnVol {
  private chemin: { v: Voler; t: number; tenir: () => void } | null = null
  private sur: Vector3 | null = null
  private horloge = 0
  lacet = 0
  pente = 0
  /** Les passages étroits (le milieu d'une porte) : à moins de `rayon` m de l'un d'eux, les ailes se replient ; `couche`
   *  (radians) : elle s'y allonge aussi, la tête devant (une fenêtre plus basse qu'elle). */
  passages: { centre: Vector3; rayon: number; couche?: number }[] = []
  constructor(readonly b: Personnage, readonly vie: Vivant) { b.racine.rotation.order = 'YXZ' }
  get enLair(): boolean { return !!this.chemin || !!this.sur }
  vers(points: Vector3[], vitesse = 1.6): Promise<void> {
    this.sur = null
    return new Promise((tenir) => { this.chemin = { v: new Voler(points, vitesse), t: 0, tenir } })
  }
  /** Reste en l'air là où il est (battements, petit roulis), jusqu'au prochain `vers` ou `poser`. */
  planer(): void { this.sur = this.b.racine.position.clone(); this.chemin = null }
  poser(): void { this.sur = null; this.chemin = null; this.pente = 0 }
  image(dt: number): void {
    this.horloge += dt
    const c = this.chemin
    if (c) {
      c.t += dt
      const a = c.v.a(c.t)
      this.b.racine.position.copy(a.pos)
      this.lacet += (a.lacet - this.lacet) * Math.min(1, dt * 6)
      this.pente = a.pente
      if (a.fini) { this.chemin = null; this.planer(); c.tenir() }
    } else if (this.sur) {
      this.b.racine.position.copy(this.sur).add(new Vector3(0, 0.04 * Math.sin(this.horloge * 7), 0))
      this.pente *= Math.max(0, 1 - dt * 3)
    }
    if (this.enLair && !this.vie.occupe()) void this.vie.jouer('battre')
    // Près d'un passage, les ailes se replient (le battement s'efface) ; elles se rouvrent en s'éloignant.
    let k = 1, couche = 0
    for (const p of this.passages) {
      const d = this.b.racine.position.distanceTo(p.centre)
      const kp = Math.min(1, Math.max(0, (d - p.rayon) / 0.35))
      k = Math.min(k, kp)
      if (p.couche && this.enLair) couche = Math.max(couche, p.couche * lisse(1 - kp))
    }
    this.vie.porte = this.enLair ? k : 0
    if (k < 1) this.vie.retenue.set('battre', k)
    else this.vie.retenue.delete('battre')
    this.b.racine.rotation.set(this.pente + couche, this.lacet, 0)
  }
}

/** Quelques feuilles emportées par le vent : elles suivent un chemin, décalées les unes des autres, en tournoyant. */
export class PapiersAuVent {
  readonly groupe = new Group()
  private vols: { m: Mesh; v: Voler; t: number; tour: Vector3 }[] = []
  private feuilles: Mesh[] = []
  constructor(n = 4, couleurs = ['#FFF6DC', '#F4E9FF', '#FFFFFF']) {
    for (let i = 0; i < n; i++) {
      const m = new Mesh(new BoxGeometry(0.2, 0.004, 0.14), new MeshStandardMaterial({ color: couleurs[i % couleurs.length], roughness: 0.9 }))
      m.castShadow = true
      m.visible = false
      this.feuilles.push(m)
      this.groupe.add(m)
    }
  }
  /** Les feuilles partent l'une après l'autre (`ecart` m autour du chemin) ; tenu quand la dernière est sortie. */
  lancer(points: Vector3[], vitesse = 2.4, ecart = 0.4): Promise<void> {
    let graine = 7
    const alea = () => ((graine = (graine * 9301 + 49297) % 233280) / 233280) - 0.5
    this.vols = this.feuilles.map((m, i) => {
      const d = new Vector3(alea(), alea() * 0.6, alea()).multiplyScalar(2 * ecart)
      return { m, v: new Voler(points.map((p, k) => (k === 0 ? p : p.clone().add(d))), vitesse * (1 + alea() * 0.3)), t: -0.3 * i, tour: new Vector3(3 + alea() * 4, 2 + alea() * 3, 4 + alea() * 4) }
    })
    const fin = Math.max(...this.vols.map((x) => x.v.duree - x.t))
    return new Promise((tenir) => { this.attente = { reste: fin, tenir } })
  }
  private attente: { reste: number; tenir: () => void } | null = null
  image(dt: number): void {
    for (const x of this.vols) {
      x.t += dt
      const a = x.v.a(x.t)
      x.m.visible = x.t >= 0 && !a.fini
      if (!x.m.visible) continue
      x.m.position.copy(a.pos).add(new Vector3(0, 0.08 * Math.sin(x.t * 9), 0))
      x.m.rotation.set(x.tour.x * x.t, x.tour.y * x.t, Math.sin(x.t * x.tour.z) * 0.8)
    }
    if (this.attente) {
      this.attente.reste -= dt
      if (this.attente.reste <= 0) { const f = this.attente.tenir; this.attente = null; f() }
    }
  }
}
