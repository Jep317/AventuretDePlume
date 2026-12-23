// Le chantier à trois, dans la page du pont (Jérémie, 23/12) : la passe choisie, le barrage bas et le pont des piétons se
// construisent MORCEAU PAR MORCEAU, sous les yeux de l'enfant. Le moteur (src/adventure/histoire/chantier.ts) dit quel
// morceau vient et juge ; cette page-ci montre :
//   - les morceaux qui attendent, par deux, pareils à la taille près (`disposer`) : tous se touchent ; `eclairer` fait clignoter une SORTE entière, le temps de dire son nom ;
//   - `poser(id)` : Brindille et Copeau vont le chercher, l'amènent, puis « ho, hisse », en trois coups, il est à sa place ;
//   - `refuser(id)` : ils le soulèvent, il ne va pas, il redescend où il était.
// Un morceau juste EST le morceau du pont ou du barrage fini (même objet, même repère) : on l'amène à zéro, rien ne saute.
import { Box3, Mesh, type MeshStandardMaterial, Quaternion, Vector3 } from 'three'
import { HUTTE } from './barrage'
import { Eau } from './eau'
import type { Personnage } from './personnage'
import type { Objet } from './tableau'

interface Morceau {
  id: string
  objet: string
  /** Où son MILIEU attend [x, z] et son lacet ; `sec` : sur la berge, posé au sol (sinon il flotte). */
  attend: [number, number, number]
  sec?: boolean
  /** Le jumeau est souvent le même dessin, à une autre taille. */
  echelle?: [number, number, number]
  /** Où va l'origine de l'objet une fois posé ; la corde, elle, monte au-dessus de sa place (`milieu`). */
  place?: [number, number, number]
  milieu?: [number, number, number]
  /** L'eau y coule pendant qu'elle attend : une passe se reconnaît à cela (sèche, sur la berge, c'était une table). */
  coule?: boolean
}
const { BZ, SEUIL, PASSE } = HUTTE
/** L'ordre et les places ne disent rien : le bon n'est ni toujours devant, ni toujours du même côté. */
export const MORCEAUX: Record<string, Morceau[]> = {
  'riviere.hutte': [
    { id: 'petite-poutre', objet: 'hutte_poutre_basse', attend: [1.1, -0.95, 0.06], echelle: [0.5, 0.5, 0.5] },
    { id: 'grosse-poutre', objet: 'hutte_poutre_basse', attend: [0.8, 0.1, -0.04], place: [0, SEUIL, BZ] },
    { id: 'grande-passe', objet: 'hutte_passe_basse', attend: [1.35, 2.2, 0.06], coule: true, echelle: [1.6, 1.6, 1.6] },
    { id: 'petite-passe', objet: 'hutte_passe_basse', attend: [-1.35, 2.35, -0.06], coule: true, place: [0, 0, BZ] },
  ],
  'riviere.rive-ouest': [
    { id: 'longue-poutre', objet: 'pont_pietons_poutre', attend: [-0.7, 2.5, 0.03], place: [0, 0, 0] },
    { id: 'courte-poutre', objet: 'pont_pietons_poutre', attend: [2.4, 2.6, -0.08], echelle: [0.36, 1, 1] },
    { id: 'gros-rondins', objet: 'pont_pietons_gros_rondins', attend: [-1.7, 3.7, 0.1] },
    { id: 'petits-rondins', objet: 'pont_pietons_rondins', attend: [-0.1, 3.7, -0.08], place: [0, 0, 0] },
    { id: 'courte-corde', objet: 'pont_corde_courte', attend: [1.7, 3.35, 0.1] },
    { id: 'longue-corde', objet: 'pont_corde_chantier', attend: [1.7, 4.0, -0.05], milieu: [0, 0.9, 1.31] },
  ],
}
/** Les meubles qu'un lieu ajoute pour son chantier. */
export const meublesDuChantier = (lieu: string) => MORCEAUX[lieu].map((m) => ({ id: `piece.${m.id}`, objet: m.objet, en: [0, 0] as [number, number] }))

export interface OutilsChantierATrois {
  meuble(id: string): Objet
  sol(x: number, z: number): number
  /** Le niveau de l'eau où les morceaux flottent. */
  eau(): number
  pendant(d: number, f: (u: number) => void): Promise<void>
  nager(b: Personnage, a: Vector3, d: number): Promise<void>
  tourner(b: Personnage, vers: Vector3): void
  fond(b: Personnage, f: 'nager' | 'pousser'): void
  /** Ceux de la berge rythment chaque coup. */
  hisse(): void
  brindille: Personnage
  copeau: Personnage
}
const lisse = (u: number) => u * u * (3 - 2 * u)
const lacetQ = (a: number) => new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), a)
const DROIT = new Quaternion()

interface Piece { mats: MeshStandardMaterial[]; m: Morceau; o: Objet; centre: Vector3; demi: Vector3; repos: { p: Vector3; q: Quaternion } }

export class ChantierATrois {
  private readonly pieces = new Map<string, Piece>()
  private readonly eaux: Eau[] = []
  /** Les morceaux qui clignotent ensemble, et jusqu'à quand (s). */
  private brillent: string[] = []
  constructor(readonly lieu: string, private readonly o: OutilsChantierATrois) {
    for (const m of MORCEAUX[lieu]) {
      const ob = o.meuble(`piece.${m.id}`)
      ob.racine.scale.set(...(m.echelle ?? [1, 1, 1]))
      ob.position.set(0, 0, 0)
      ob.tour.identity()
      ob.racine.updateMatrixWorld(true)
      const b = new Box3().setFromObject(ob.racine), t = b.getSize(new Vector3())
      // Ses propres matières : l'éclairer n'éclaire pas le même objet ailleurs.
      const mats: MeshStandardMaterial[] = []
      ob.racine.traverse((x) => { if (x instanceof Mesh && !Array.isArray(x.material)) { x.material = (x.material as MeshStandardMaterial).clone(); mats.push(x.material as MeshStandardMaterial) } })
      this.pieces.set(m.id, { mats, m, o: ob, centre: b.getCenter(new Vector3()), demi: t.multiplyScalar(0.5), repos: { p: new Vector3(), q: lacetQ(m.attend[2]) } })
      if (m.coule) this.couler(ob)
      ob.racine.visible = false
    }
  }
  /** Le même filet que dans la passe posée (barrage.ts) : il arrive, passe sur la glissière et tombe en écume. */
  private couler(ob: Objet): void {
    const x = (PASSE[0] + PASSE[1]) / 2, y = SEUIL, p = (dy: number, z: number) => new Vector3(x, y + dy, z)
    const lame = new Eau([p(0.02, -0.75), p(0.11, -0.4), p(0.085, -0.12), p(0.08, 0.36), p(-0.05, 0.52)], { largeur: 0.76, genre: 'chute', vitesse: 0.9 })
    const ecume = new Eau([p(-0.035, 0.45), p(-0.035, 1.15)], { largeur: 0.8, genre: 'ecume' })
    for (const e of [lame, ecume]) { ob.racine.add(e.mesh); this.eaux.push(e) }
  }
  /** Tous les morceaux d'une sorte clignotent ensemble (jamais un seul : ce serait la réponse) ; vide : plus rien. */
  eclairer(ids: string[]): void {
    for (const id of this.brillent) for (const m of this.pieces.get(id)?.mats ?? []) m.emissive.setRGB(0, 0, 0)
    this.brillent = ids.filter((id) => this.pieces.has(id))
  }
  image(t: number): void {
    for (const e of this.eaux) e.couler(t)
    const k = 0.3 + 0.2 * Math.sin(t * 6)
    for (const id of this.brillent) for (const m of this.pieces.get(id)!.mats) m.emissive.setRGB(k, k * 0.8, k * 0.2)
  }
  /** Où mettre l'origine pour que le milieu du morceau soit en `c`, tourné de `q`. */
  private origine(P: Piece, c: Vector3, q: Quaternion): Vector3 { return c.clone().sub(P.centre.clone().applyQuaternion(q)) }
  private milieu(P: Piece): Vector3 { return P.o.position.clone().add(P.centre.clone().applyQuaternion(P.o.tour)) }

  /** Les morceaux attendent (`poses` : ceux qui sont déjà au barrage ou au pont ne sont plus là) ; `oui` faux : tout s'en va. */
  disposer(oui: boolean, poses: string[] = []): void {
    for (const P of this.pieces.values()) {
      const [x, z] = P.m.attend
      const y = P.m.sec ? this.o.sol(x, z) + P.demi.y * 0.15 : this.o.eau() + Math.min(0.05, P.demi.y * 0.5)
      P.repos.p = this.origine(P, new Vector3(x, y, z), P.repos.q)
      P.o.position.copy(P.repos.p)
      P.o.tour.copy(P.repos.q)
      P.o.racine.visible = oui && !poses.includes(P.m.id)
    }
  }
  /** Ceux qu'on peut encore toucher. */
  restants(): string[] { return [...this.pieces.values()].filter((P) => P.o.racine.visible).map((P) => P.m.id) }

  /** Brindille et Copeau nagent jusqu'au morceau, un à chaque bout (sur la berge : côté eau). */
  private async chercher(P: Piece): Promise<void> {
    const c = this.milieu(P), { brindille, copeau } = this.o, y = this.o.eau()
    if (P.m.sec) await Promise.all([this.o.nager(brindille, new Vector3(-2.1, y, c.z - 0.1), 1.0), this.o.nager(copeau, new Vector3(-1.9, y, c.z + 0.9), 1.0)])
    else await Promise.all([[brindille, -1], [copeau, 1]].map(([b, s]) => this.o.nager(b as Personnage, this.cote(P, c, s as number), 1.0)))
    for (const b of [brindille, copeau]) this.o.tourner(b, c)
  }
  /** La place d'un nageur au bout du morceau, du côté aval (vers nous) : il ne le traverse pas. */
  private cote(P: Piece, c: Vector3, s: number): Vector3 { return new Vector3(c.x + s * Math.max(0.35, P.demi.x * 0.7), this.o.eau(), c.z + P.demi.z + 0.55) }

  async refuser(id: string): Promise<void> {
    const P = this.pieces.get(id)!
    await this.chercher(P)
    const c = P.o.position.clone()
    await this.o.pendant(1.5, (u) => {
      P.o.position.copy(c).setY(c.y + 0.3 * Math.sin(Math.PI * u))
      P.o.tour.copy(P.repos.q).multiply(new Quaternion().setFromAxisAngle(new Vector3(0, 0, 1), 0.14 * Math.sin(u * Math.PI * 4) * (1 - u)))
    })
    P.o.position.copy(P.repos.p)
    P.o.tour.copy(P.repos.q)
  }

  /** `fini` : le morceau est en place ; la page montre alors l'état du monde (le même morceau, au même endroit). */
  async poser(id: string, fini: () => void): Promise<void> {
    const P = this.pieces.get(id)!, { brindille, copeau } = this.o
    await this.chercher(P)
    const c0 = this.milieu(P), q0 = P.o.tour.clone()
    const but = P.m.milieu ? new Vector3(...P.m.milieu) : new Vector3(...P.m.place!).add(P.centre)
    // Jusque devant sa place, sur l'eau.
    const devant = new Vector3(but.x, this.o.eau() + 0.08, but.z + P.demi.z + 0.75)
    for (const b of [brindille, copeau]) this.o.fond(b, 'pousser')
    const de = [brindille, copeau].map((b) => b.racine.position.clone())
    await this.o.pendant(1.7, (u) => {
      const k = lisse(u), c = c0.clone().lerp(devant, k), q = q0.clone().slerp(DROIT, k)
      if (P.m.sec) c.y += 0.7 * Math.sin(Math.PI * k)
      P.o.tour.copy(q)
      P.o.position.copy(this.origine(P, c, q))
      ;[brindille, copeau].forEach((b, i) => { b.racine.position.lerpVectors(de[i], this.cote(P, devant, i ? 1 : -1), k); this.o.tourner(b, but) })
    })
    // Ho, hisse ! D'abord en l'air, puis au-dessus de sa place.
    for (let coup = 0; coup < 3; coup++) {
      this.o.hisse()
      await this.o.pendant(0.65, (u) => {
        const t = (coup + lisse(Math.min(1, u * 1.5))) / 3
        const c = devant.clone().lerp(but, lisse(Math.max(0, (t - 0.45) / 0.55)))
        c.y = devant.y + (but.y + 0.12 - devant.y) * Math.min(1, t * 1.7) - 0.12 * Math.max(0, (t - 0.85) / 0.15)
        P.o.position.copy(this.origine(P, c, DROIT))
        for (const b of [brindille, copeau]) b.racine.position.y = this.o.eau() + 0.14 * Math.sin(Math.PI * Math.min(1, u * 1.2))
      })
    }
    P.o.racine.visible = false
    fini()
    for (const b of [brindille, copeau]) this.o.fond(b, 'nager')
  }
}
