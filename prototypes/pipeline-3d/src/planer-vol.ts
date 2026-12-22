// Planer d'un courant d'air à l'autre (22/12, Jérémie : « Fait les toutes ») : le vol seul, sans aucun dessin (src/planer.ts),
// pour que les tests le jouent. Aucun nom de lieu ici : un `Trajet` donne les courants, étape par étape.
//   - Plume attend (au sol, ou en tournant en haut d'un courant) ; l'enfant touche l'un des courants proposés ;
//   - elle plane jusqu'à lui, il la fait monter en tournant, et d'en haut on voit les suivants ;
//   - après la dernière étape, une longue glissade par les points de `fin`, puis elle se pose (ou la page fait un noir) ;
//   - jamais perdu : aucun courant n'est mauvais, elle ne tombe pas, et si l'enfant ne touche rien le vent finit par l'emmener.

export type P3 = [number, number, number]
export type Grains = 'petales' | 'feuilles' | 'graines' | 'flocons'
/** Une colonne d'air qui monte : où elle est, d'où à où elle porte (m, hauteur du monde), ce qu'elle fait voler. */
export interface Courant { id: string; x: number; z: number; bas: number; haut: number; grains: Grains }
export interface Trajet {
  depart: { en: P3; lacet: number; auSol: boolean }
  /** À chaque étape, les courants proposés (l'enfant choisit). */
  etapes: Courant[][]
  /** La glissade de la fin, et où elle se pose (absent : elle file, la page ferme l'image). */
  fin: P3[]
  pose?: { en: P3; lacet: number }
}
export type Phase = 'attente' | 'vers' | 'monte' | 'fin' | 'pose' | 'fini'
export type Evenement = { quoi: 'choisi' | 'entre'; id: string } | { quoi: 'offre'; ids: string[] } | { quoi: 'relance' | 'emporte' | 'glisse' | 'fini' }

/** Le rayon des tours dans un courant (m), et la vitesse à laquelle elle tourne (rad/s). */
export const RAYON = 2.4, TOUR = 2.1
/** Sans toucher : quand la consigne est redite, puis quand le vent emporte Plume (s). */
export const RELANCES = [14, 30], EMPORTE = 45
const VITESSE = 8.5, VIRAGE = 2.6, MONTEE = 3.6, PAS = 1 / 60
const angle = (a: number) => Math.atan2(Math.sin(a), Math.cos(a))
const borne = (x: number, m: number) => Math.max(-m, Math.min(m, x))

export class Vol {
  x: number; y: number; z: number
  lacet: number
  /** Vitesses : vers l'avant, vers le haut (m/s), et de combien elle tourne (rad/s). */
  v = 0
  vy = 0
  virage = 0
  phase: Phase = 'attente'
  etape = 0
  auSol: boolean
  /** Le courant où elle est (ou vers lequel elle va). */
  courant: Courant | null = null
  /** Depuis combien de temps dure la phase (s). */
  t = 0
  private a = 0
  private r = RAYON
  private centre: [number, number]
  private palier: number
  private rang = 0
  private relances = 0
  private de: P3 = [0, 0, 0]
  private deLacet = 0

  constructor(readonly trajet: Trajet, readonly sol: (x: number, z: number) => number = () => -1e9) {
    const d = trajet.depart;
    [this.x, this.y, this.z] = d.en
    this.lacet = d.lacet
    this.auSol = d.auSol
    this.palier = this.y
    // en l'air au départ : elle tourne déjà, le long d'un cercle qui passe par là
    this.a = Math.atan2(-Math.sin(d.lacet), Math.cos(d.lacet))
    this.centre = [this.x - RAYON * Math.cos(this.a), this.z - RAYON * Math.sin(this.a)]
    if (!d.auSol) this.v = RAYON * TOUR
  }
  /** Les courants que l'enfant peut toucher maintenant. */
  get offerts(): Courant[] { return this.phase === 'attente' ? this.trajet.etapes[this.etape] ?? [] : [] }
  /** Autour de quoi elle tourne (ou son point de départ). */
  get milieu(): [number, number] { return this.auSol ? [this.x, this.z] : this.centre }

  private passer(p: Phase): void { this.phase = p; this.t = 0 }
  choisir(id: string): Evenement[] {
    const c = this.offerts.find((x) => x.id === id)
    if (!c) return []
    this.courant = c
    this.auSol = false
    this.passer('vers')
    return [{ quoi: 'choisi', id }]
  }

  avancer(dt: number): Evenement[] {
    const out: Evenement[] = []
    for (let reste = Math.min(dt, 2); reste > 1e-6 && this.phase !== 'fini'; reste -= PAS) this.pas(Math.min(reste, PAS), out)
    return out
  }

  private monter(vy: number, dt: number): void { this.vy += (vy - this.vy) * Math.min(1, dt * 3.5); this.y += this.vy * dt }
  /** Vers un point : elle vire (jamais sur place), et change de hauteur en route. Rend la distance qui reste, au sol. */
  private viser(x: number, y: number, z: number, vitesse: number, dt: number): number {
    const dx = x - this.x, dz = z - this.z, d = Math.hypot(dx, dz)
    const veut = borne(angle(Math.atan2(dx, dz) - this.lacet) * 3, VIRAGE)
    this.virage += (veut - this.virage) * Math.min(1, dt * 6)
    this.lacet = angle(this.lacet + this.virage * dt)
    this.v += (vitesse - this.v) * Math.min(1, dt * 1.8)
    this.x += Math.sin(this.lacet) * this.v * dt
    this.z += Math.cos(this.lacet) * this.v * dt
    this.monter(borne((y - this.y) / Math.max(0.5, d / Math.max(this.v, 2)), 5), dt)
    return d
  }
  /** Tourner autour du centre, à la hauteur voulue. */
  private tourner(vy: number, dt: number): void {
    this.r += (RAYON - this.r) * Math.min(1, dt * 1.5)
    this.a += TOUR * dt
    this.x = this.centre[0] + this.r * Math.cos(this.a)
    this.z = this.centre[1] + this.r * Math.sin(this.a)
    this.lacet = angle(this.lacet + angle(Math.atan2(-Math.sin(this.a), Math.cos(this.a)) - this.lacet) * Math.min(1, dt * 6))
    this.virage = -TOUR
    this.v = this.r * TOUR
    this.monter(vy, dt)
  }

  private pas(dt: number, out: Evenement[]): void {
    const avant = this.t
    this.t += dt
    if (this.phase === 'attente') {
      if (!this.auSol) this.tourner((this.palier + 0.35 * Math.sin(this.t * 1.3) - this.y) * 1.5, dt)
      if (avant === 0) { this.relances = 0; out.push({ quoi: 'offre', ids: this.offerts.map((c) => c.id) }) }
      if (this.relances < RELANCES.length && this.t >= RELANCES[this.relances]) { this.relances++; out.push({ quoi: 'relance' }) }
      if (this.t >= EMPORTE) { out.push({ quoi: 'emporte' }, ...this.choisir(this.offerts[0].id)) }
    } else if (this.phase === 'vers') {
      const c = this.courant!, dx = c.x - this.x, dz = c.z - this.z, d = Math.hypot(dx, dz) || 1
      // on entre par le côté, dans le sens où le courant tourne
      const k = Math.min(1, d / 6) * RAYON
      const reste = this.viser(c.x - (dz / d) * -k, c.bas, c.z - (dx / d) * k, VITESSE, dt)
      if (reste < 1.2 || d < RAYON) {
        this.centre = [c.x, c.z]
        this.a = Math.atan2(this.z - c.z, this.x - c.x)
        this.r = Math.hypot(this.x - c.x, this.z - c.z)
        this.passer('monte')
        out.push({ quoi: 'entre', id: c.id })
      }
    } else if (this.phase === 'monte') {
      const c = this.courant!
      this.tourner(Math.min(MONTEE, (c.haut + 0.5 - this.y) * 1.6), dt)
      // la glissade de la fin part quand elle regarde du bon côté (un tour de plus au besoin)
      const derniere = this.etape + 1 >= this.trajet.etapes.length, [fx, , fz] = this.trajet.fin[0]
      if (this.y >= c.haut && (!derniere || Math.abs(angle(Math.atan2(fx - this.x, fz - this.z) - this.lacet)) < 0.5)) {
        this.palier = c.haut
        this.etape++
        if (this.etape < this.trajet.etapes.length) this.passer('attente')
        else { this.passer('fin'); this.rang = 0; out.push({ quoi: 'glisse' }) }
      }
    } else if (this.phase === 'fin') {
      const [x, y, z] = this.trajet.fin[this.rang]
      if (this.viser(x, y, z, VITESSE * 1.15, dt) < 4.5 && ++this.rang >= this.trajet.fin.length) {
        if (this.trajet.pose) { this.passer('pose'); this.de = [this.x, this.y, this.z]; this.deLacet = this.lacet }
        else { this.passer('fini'); out.push({ quoi: 'fini' }) }
      }
    } else if (this.phase === 'pose') {
      // se poser : elle garde son élan, freine, et arrive debout à sa place (courbe d'Hermite)
      const { en, lacet } = this.trajet.pose!, D = 1.7, u = Math.min(1, this.t / D), v0 = this.v
      const h = [2 * u ** 3 - 3 * u ** 2 + 1, u ** 3 - 2 * u ** 2 + u, 3 * u ** 2 - 2 * u ** 3]
      this.x = h[0] * this.de[0] + h[1] * Math.sin(this.deLacet) * v0 * D + h[2] * en[0]
      this.z = h[0] * this.de[2] + h[1] * Math.cos(this.deLacet) * v0 * D + h[2] * en[2]
      this.y = h[0] * this.de[1] + h[2] * en[1]
      this.lacet = angle(this.deLacet + angle(lacet - this.deLacet) * h[2])
      this.virage = 0
      if (u >= 1) { this.auSol = true; this.v = this.vy = 0; this.passer('fini'); out.push({ quoi: 'fini' }) }
    }
    if (this.phase !== 'pose' && this.phase !== 'fini' && !this.auSol) this.y = Math.max(this.y, this.sol(this.x, this.z) + 0.05)
  }
}
