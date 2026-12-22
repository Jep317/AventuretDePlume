// Monter le barrage d'après le plan de Firmin, dans la page jouable du pont (lot J2, voie B ; étape 2 validée par
// Jérémie le 21/12 19 h 44). Le moteur (moments `monter.<élément>`) dit QUEL élément vient (un à la fois, de la base
// vers l'avant) et juge la place visée ; cette page-ci montre :
//   - `apporter(e)` : les castors amènent l'élément dans l'eau, devant les quatre piquets du chantier (la poutre, Copeau
//     et Brindille la poussent à deux ; les fagots, la boue, la pierre, Brindille les pousse devant elle) ;
//   - l'enfant touche un piquet (une place : bas, dessus, entre, devant ; tous se touchent, même déjà pris) ;
//   - `poser(e, place, bon)` : Brindille pousse l'élément jusqu'à la place visée et le cale sous l'eau ; bon : la couche
//     apparaît dans le barrage, le lac monte d'un cran (barrage.ts, `chantier`) ; mauvais : l'élément glisse doucement
//     et revient devant les piquets (IssueDouce), Firmin regarde son plan.
// Les gestes et les objets viennent du lot T2 (banc chantier.ts, qui garde sa copie : poser là-bas se fait depuis la
// berge, sans moteur). Les mots des plaquettes sont les étiquettes des cases du moteur (monde.ts, chantier-du-barrage).
import { Quaternion, Vector3, type WebGLRenderer } from 'three'
import { CHANTIER, HUTTE, type PlaceChantier } from './barrage'
import type { MondeHutte } from './hutte-monde'
import type { Style } from './lire'
import type { Personnage } from './personnage'
import { Emplacements, IssueDouce } from './poser'
import type { Objet } from './tableau'

/** Les éléments du plan, par leur nom dans le moteur (`barrage.<élément>`). */
export const ELEMENTS = ['poutre', 'fagots', 'boue', 'pierres'] as const
export type Element = (typeof ELEMENTS)[number]
const { BZ, SEUIL } = HUTTE

/** Ce que la page ajoute au lieu de la hutte : le chantier (piquets), les couches du barrage, la poutre, la boue, la pierre. */
export const MEUBLES_CHANTIER = [
  { id: 'chantier', objet: 'barrage_chantier', en: [0, BZ] as [number, number] },
  { id: 'rang.en-bas', objet: 'barrage_poutre', en: [0, BZ] as [number, number], y: SEUIL },
  { id: 'rang.dessus', objet: 'barrage_rang_fagots', en: [0, BZ] as [number, number] },
  { id: 'rang.entre', objet: 'barrage_rang_boue', en: [0, BZ] as [number, number] },
  { id: 'rang.devant', objet: 'barrage_rang_pierres', en: [0, BZ] as [number, number] },
  { id: 'barrage.poutre', objet: 'barrage_poutre', en: [0, 3.6] as [number, number], lacet: 0 },
  { id: 'barrage.boue', objet: 'barrage_boue', en: [-3.25, -0.95] as [number, number], lacet: 0.4 },
  { id: 'barrage.pierres', objet: 'barrage_pierre', en: [-3.0, -0.3] as [number, number], lacet: -0.3 },
]

export interface OutilsChantier {
  hutte: MondeHutte
  /** Joue f(u), u de 0 à 1, en d secondes (l'horloge de la page). */
  pendant(d: number, f: (u: number) => void): Promise<void>
  /** Oriente quelqu'un (la page tient les lacets) ; le mouvement de fond d'un nageur (nager, pousser). */
  lacet(b: Personnage, a: number): void
  fond(b: Personnage, f: 'nager' | 'pousser'): void
  geste(id: string, nom: string): Promise<void>
  brindille: Personnage
  copeau: Personnage
  firmin: Personnage
}

const lisse = (u: number) => u * u * (3 - 2 * u)
const lacetQ = (a: number) => new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), a)
/** Où l'élément apporté attend, dans l'eau devant les piquets (la poutre, en travers du courant). */
const ATTENTE = new Vector3(0.2, 0, -0.45)
/** Du milieu du nageur qui pousse au milieu de la chose (m) : son museau la touche sans y entrer (22/12 : la tête de
 *  Brindille traversait les fagots). `x` : poussée vers les piquets, en travers ; `z` : poussée vers le barrage, en long. */
const DEVANT: Record<Element, { x: number; z: number }> = { poutre: { x: 0, z: 0.54 }, fagots: { x: 0.68, z: 0.96 }, boue: { x: 0.6, z: 0.58 }, pierres: { x: 0.6, z: 0.58 } }
/** Où il arrive devant le barrage, selon la place visée (le banc : chantier.ts). */
const arrivee = (place: PlaceChantier) => new Vector3({ 'en-bas': -1.2, dessus: -0.4, entre: 0.4, devant: 1.2 }[place], 0, BZ + 0.75)

export class ChantierDuBarrage {
  readonly empl: Emplacements
  readonly posees = new Set<PlaceChantier>()
  private readonly depart = new Map<Objet, { pos: Vector3; q: Quaternion }>()

  /** `choses` : les objets de chaque élément (les fagots : les trois saules apportés). */
  constructor(private readonly o: OutilsChantier, private readonly choses: Record<Element, Objet[]>) {
    const M = (id: string) => o.hutte.T.meubles.get(id)!
    this.empl = new Emplacements(M('chantier'), 0.5)
    for (const os of Object.values(choses)) for (const x of os) this.depart.set(x, { pos: x.position.clone(), q: x.tour.clone() })
  }

  private get eau(): number { return this.o.hutte.barrage.niveauAval }

  /** Les mots des plaquettes (les étiquettes des cases du moteur), ou rien (plaquettes vierges). */
  ecrire(renderer: WebGLRenderer, mots: Record<string, string>, s: Style = { matiere: 'bois', ecriture: 'imprimerie' }): void {
    this.empl.ecrire(renderer, Object.fromEntries(Object.entries(mots).map(([k, v]) => [`place.${k}`, v])), s)
  }

  /** L'état du chantier d'après le moteur (`crans` bonnes poses, de la base vers l'avant) : couches, eau, choses déjà posées. */
  voir(crans: number): void {
    this.posees.clear()
    CHANTIER.PLACES.slice(0, crans).forEach((p) => this.posees.add(p))
    this.o.hutte.barrage.chantier(this.posees)
    ELEMENTS.forEach((e, k) => { if (k < crans) for (const x of this.choses[e]) x.racine.visible = false })
  }

  /** Les choses du chantier se montrent sur la berge (la boue, la pierre ; la poutre arrive par l'eau). */
  montrer(oui: boolean): void {
    for (const e of ['boue', 'pierres'] as const) for (const x of this.choses[e]) x.racine.visible = oui && !this.posees.has(CHANTIER.PLACES[ELEMENTS.indexOf(e)])
  }

  /** La grosse poutre, traînée par Copeau et Brindille depuis l'aval jusque devant les piquets. */
  async trainerPoutre(): Promise<void> {
    const { brindille, copeau } = this.o
    const p = this.choses.poutre[0]
    const de = new Vector3(0.3, this.eau - 0.16, 3.6), a = ATTENTE.clone().setY(this.eau - 0.16)
    p.position.copy(de)
    p.tour.copy(lacetQ(0))
    p.racine.visible = true
    for (const b of [brindille, copeau]) { this.o.fond(b, 'pousser'); this.o.lacet(b, Math.PI) }
    await this.o.pendant(4.0, (u) => {
      p.position.lerpVectors(de, a, lisse(u))
      brindille.racine.position.set(p.position.x - 1.0, this.eau, p.position.z + DEVANT.poutre.z)
      copeau.racine.position.set(p.position.x + 1.0, this.eau, p.position.z + DEVANT.poutre.z)
    })
    for (const b of [brindille, copeau]) this.o.fond(b, 'nager')
  }

  /** Les castors amènent l'élément devant les piquets (la poutre y est déjà, traînée au début du plan). */
  async apporter(e: Element): Promise<void> {
    const { brindille } = this.o
    const os = this.choses[e]
    if (e === 'poutre') {
      if (os[0].position.distanceTo(ATTENTE.clone().setY(os[0].position.y)) > 0.05) await this.trainerPoutre()
      void this.o.geste('copeau', 'ronger')
      return
    }
    for (const x of os) x.racine.visible = true
    const centre = os.reduce((s, x) => s.add(x.position), new Vector3()).divideScalar(os.length)
    // Brindille vient au bord, prend la chose et nage en la poussant devant elle.
    await this.nager(brindille, -2.3, centre.z + 0.25, 1.4)
    const ecarts = os.map((x) => x.position.clone().sub(centre).setY(0).multiplyScalar(0.6))
    // La chose passe par-dessus Brindille (on la lui lance depuis la berge) et tombe à l'eau devant elle.
    const b0 = brindille.racine.position.clone(), fin = ATTENTE.clone().setY(this.eau)
    const vers = fin.clone().sub(b0).normalize().multiplyScalar(DEVANT[e].x)
    const b1 = fin.clone().sub(vers)
    const devant = () => brindille.racine.position.clone().add(vers).setY(this.eau - 0.06)
    this.o.lacet(brindille, Math.atan2(vers.x, vers.z))
    const de = os.map((x) => x.position.clone())
    await this.o.pendant(0.9, (u) => os.forEach((x, k) => { x.position.lerpVectors(de[k], devant().add(ecarts[k]), lisse(u)); x.position.y += Math.sin(lisse(u) * Math.PI) * 0.6 }))
    this.o.fond(brindille, 'pousser')
    await this.o.pendant(2.4, (u) => {
      brindille.racine.position.lerpVectors(b0, b1, lisse(u))
      os.forEach((x, k) => x.position.copy(devant().add(ecarts[k])))
    })
    // Elle fait le tour de la chose, pour la pousser ensuite vers le barrage.
    await this.nager(brindille, b1.x, fin.z + DEVANT[e].z, 0.7)
    await this.nager(brindille, fin.x, fin.z + DEVANT[e].z, 0.6)
    this.o.lacet(brindille, Math.PI)
    this.o.fond(brindille, 'nager')
    for (const x of os) this.depart.set(x, { pos: x.position.clone(), q: x.tour.clone() })
  }

  /** L'élément va à la place visée ; Brindille le cale. Bon : la couche se voit, le lac monte ; mauvais : il revient. */
  async poser(e: Element, place: PlaceChantier, bon: boolean): Promise<void> {
    const { brindille, firmin } = this.o
    const os = this.choses[e]
    void this.o.geste('firmin', 'diriger')
    this.o.lacet(firmin, Math.atan2(0 - firmin.racine.position.x, BZ - firmin.racine.position.z))
    const a = arrivee(place)
    // Brindille pousse la chose jusque devant sa place, puis plonge et la cale.
    const b0 = brindille.racine.position.clone(), b1 = a.clone().setY(this.eau).add(new Vector3(0, 0, DEVANT[e].z))
    this.o.lacet(brindille, Math.PI)
    this.o.fond(brindille, 'pousser')
    const de = os.map((x) => x.position.clone()), q0 = os.map((x) => x.tour.clone())
    const decal = os.map((x) => x.position.clone().sub(os[0].position))
    const y = e === 'poutre' ? this.eau - 0.16 : this.eau - 0.06
    await this.o.pendant(2.2, (u) => {
      brindille.racine.position.lerpVectors(b0, b1, lisse(u))
      os.forEach((x, k) => { x.position.lerpVectors(de[k], a.clone().setY(y).add(e === 'poutre' ? new Vector3(-a.x, 0, 0) : decal[k]), lisse(u)); x.tour.copy(q0[k]) })
    })
    this.o.fond(brindille, 'nager')
    void this.o.geste('brindille', 'caler')
    const de2 = os.map((x) => x.position.clone())
    const cible = e === 'poutre' ? new Vector3(0, SEUIL, BZ) : new Vector3(a.x * 0.5, SEUIL + 0.12, BZ + (place === 'devant' ? 0.34 : 0.1))
    await this.o.pendant(1.4, (u) => os.forEach((x, k) => x.position.lerpVectors(de2[k], cible.clone().add(e === 'poutre' ? new Vector3() : decal[k].clone().multiplyScalar(0.5)), lisse(u))))
    if (bon) {
      for (const x of os) x.racine.visible = false
      this.posees.add(place)
      this.o.hutte.barrage.chantier(this.posees)
      void this.o.geste('copeau', 'ronger')
    } else {
      void this.o.geste('firmin', 'non')
      await Promise.all(os.map((x) => { const i = new IssueDouce(x, new Vector3(0, 0, 1), this.depart.get(x)!, 0.3); return this.o.pendant(i.duree, (u) => i.jouer(u * i.duree)) }))
      for (const x of os) { const d = this.depart.get(x)!; x.position.copy(d.pos); x.tour.copy(d.q); x.racine.visible = true }
    }
    // Brindille revient devant les piquets, sans les cacher.
    await this.nager(brindille, -1.5, ATTENTE.z + 0.6, 1.4)
  }

  private async nager(b: Personnage, x: number, z: number, d: number): Promise<void> {
    const de = b.racine.position.clone(), a = new Vector3(x, this.eau, z)
    this.o.lacet(b, Math.atan2(a.x - de.x, a.z - de.z))
    this.o.fond(b, 'nager')
    await this.o.pendant(d, (u) => b.racine.position.lerpVectors(de, a, lisse(u)))
  }
}
