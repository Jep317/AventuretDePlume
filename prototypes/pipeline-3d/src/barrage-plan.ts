// Monter le barrage d'après le plan de Firmin, dans la page jouable du pont (lot J2, voie B ; étape 2 validée par
// Jérémie le 21/12 19 h 44). Le moteur (moments `monter.<élément>`) dit QUEL élément vient (un à la fois, de la base
// vers l'avant) et juge la place visée ; cette page-ci montre :
//   - `trainerPoutre()` : les poutres de la dispute, prises au pont, attendent en aval ; Copeau et Brindille remontent la
//     première à contre-courant, chacun d'un côté, puis la tournent devant les quatre piquets du chantier ;
//   - `apporter(e)` : les castors amènent l'élément dans l'eau, devant les piquets (les fagots, la boue, la pierre,
//     Brindille les pousse devant elle ; la boue, sur une feuille de nénuphar, laisse une traînée brune) ;
//   - l'enfant touche un piquet (une place : bas, dessus, entre, devant ; tous se touchent, même déjà pris) ;
//   - `poser(e, place, bon)` : Brindille pousse l'élément jusqu'à la place visée et le cale sous l'eau ; bon : la couche
//     apparaît dans le barrage, le lac monte d'un cran (barrage.ts, `chantier`) ; mauvais : l'élément glisse doucement
//     et revient devant les piquets (IssueDouce), Firmin regarde son plan ;
//   - `poserChemin()` : le barrage fini, les deux aides remontent les autres poutres et les hissent dessus, en trois
//     « ho hisse » : c'est le chemin de Plume (le fait « passerelle » du moteur ; 22/12, idée de Jérémie).
// Les gestes et les objets viennent du lot T2 (banc chantier.ts, qui garde sa copie : poser là-bas se fait depuis la
// berge, sans moteur). Les mots des plaquettes sont les étiquettes des cases du moteur (monde.ts, chantier-du-barrage).
import { CircleGeometry, Mesh, MeshBasicMaterial, Quaternion, Vector3, type WebGLRenderer } from 'three'
import { CHANTIER, HUTTE, type PlaceChantier } from './barrage'
import type { MondeHutte } from './hutte-monde'
import type { Style } from './lire'
import type { Personnage } from './personnage'
import { Emplacements, IssueDouce } from './poser'
import type { Objet } from './tableau'
import { lisseBrut } from './courbes'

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
  // Le chemin de poutres, en deux moitiés, qui attendent dans l'eau en aval (atelier/objets/_chemin.py).
  { id: 'chemin.0', objet: 'barrage_chemin_moitie', en: [-1.4, 4.6] as [number, number] },
  { id: 'chemin.1', objet: 'barrage_chemin_moitie', en: [-0.82, 4.75] as [number, number] },
]

interface OutilsChantier {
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

const lacetQ = (a: number) => new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), a)
/** Où l'élément apporté attend, dans l'eau devant les piquets. */
const ATTENTE = new Vector3(0.2, 0, -0.45)
/** La poutre, plus longue que la rivière n'est large (5,7 m) : elle attend de biais, sans mordre les berges. */
const POUTRE = { en: new Vector3(0.15, 0, 0.75), lacet: -0.62, demi: 2.85, aval: new Vector3(0.2, 0, 7.6) }
/** Le chemin de poutres sur le barrage (atelier/objets/_chemin.py : LONG, CENTRES, HAUT_PIEUX) ; où ses moitiés attendent. */
const CHEMIN = { demi: 1.64, x: [-1.36, 1.92], y: 0.13, attente: [new Vector3(-1.4, 0, 4.6), new Vector3(-0.82, 0, 4.75)] }
/** Le passage libre au milieu de la rivière, entre les rochers (barrage.ts, ROCHERS). */
const COULOIR = 0.3
/** Une poutre flotte, le dessus hors de l'eau. */
const FLOTTE = -0.16
/** La feuille de nénuphar porte la boue sur l'eau. */
const FEUILLE = 0.015
/** Du milieu du nageur qui pousse au milieu de la chose (m) : son museau la touche sans y entrer (22/12 : la tête de
 *  Brindille traversait les fagots). `x` : poussée vers les piquets, en travers ; `z` : poussée vers le barrage, en long. */
const DEVANT: Record<Element, { x: number; z: number }> = { poutre: { x: 0, z: 0.54 }, fagots: { x: 0.68, z: 0.96 }, boue: { x: 0.6, z: 0.58 }, pierres: { x: 0.6, z: 0.58 } }
/** Où il arrive devant le barrage, selon la place visée (le banc : chantier.ts). */
const arrivee = (place: PlaceChantier) => new Vector3({ 'en-bas': -1.2, dessus: -0.4, entre: 0.4, devant: 1.2 }[place], 0, BZ + 0.75)

export class ChantierDuBarrage {
  readonly empl: Emplacements
  readonly posees = new Set<PlaceChantier>()
  private readonly moities: Objet[]
  private readonly depart = new Map<Objet, { pos: Vector3; q: Quaternion }>()

  /** `choses` : les objets de chaque élément (les fagots : les trois saules apportés). */
  constructor(private readonly o: OutilsChantier, private readonly choses: Record<Element, Objet[]>) {
    const M = (id: string) => o.hutte.T.meubles.get(id)!
    this.empl = new Emplacements(M('chantier'), 0.5)
    this.moities = [M('chemin.0'), M('chemin.1')]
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
    this.piquets(crans < ELEMENTS.length)
    ELEMENTS.forEach((e, k) => { if (k < crans) for (const x of this.choses[e]) x.racine.visible = false })
  }

  /** Les moitiés du chemin attendent dans l'eau, en aval (tant qu'elles ne sont pas sur le barrage). */
  amarrer(oui: boolean): void {
    this.moities.forEach((o, k) => { o.position.copy(CHEMIN.attente[k]).setY(this.eau + FLOTTE); o.tour.copy(lacetQ(-Math.PI / 2 + (k ? 0.03 : -0.02))); o.racine.visible = oui })
  }

  /** Le plan est fait : les piquets du chantier s'en vont. */
  private piquets(oui: boolean): void { this.o.hutte.T.meubles.get('chantier')!.racine.visible = oui }

  /** Les choses du chantier se montrent sur la berge (la boue, la pierre ; la poutre arrive par l'eau). */
  montrer(oui: boolean): void {
    for (const e of ['boue', 'pierres'] as const) for (const x of this.choses[e]) x.racine.visible = oui && !this.posees.has(CHANTIER.PLACES[ELEMENTS.indexOf(e)])
  }

  /** Copeau et Brindille tiennent chacun un bout de `o` (posé le long de son x), dans l'eau, du côté aval ou à l'arrière. */
  private pousseurs(o: Objet, demi: number, arriere: boolean): void {
    const { brindille, copeau } = this.o
    const bout = (x: number, z: number) => new Vector3(x, 0, z).applyQuaternion(o.tour).add(o.position).setY(this.eau)
    // Dans le sens de la longueur (à contre-courant) : tous les deux à l'arrière, de part et d'autre ; en travers : un à chaque bout.
    const pb = arriere ? bout(demi - 0.5, DEVANT.poutre.z) : bout(-demi * 0.55, DEVANT.poutre.z)
    const pc = arriere ? bout(demi - 0.5, -DEVANT.poutre.z) : bout(demi * 0.55, DEVANT.poutre.z)
    brindille.racine.position.copy(pb)
    copeau.racine.position.copy(pc)
  }

  /** Les deux aides remontent `o` depuis l'aval, dans le sens de la longueur, puis la tournent en travers (`lacet`) en `en`. */
  private async remonter(o: Objet, demi: number, de: Vector3, en: Vector3, lacet: number, d: number): Promise<void> {
    const { brindille, copeau } = this.o
    const long = lacetQ(-Math.PI / 2), a = en.clone().setY(this.eau + FLOTTE), d0 = de.clone().setY(this.eau + FLOTTE)
    // Le plus loin où elle avance tout droit, au milieu ; de là, elle tourne.
    const m = new Vector3(COULOIR, a.y, en.z + 1.0)
    o.racine.visible = true
    o.position.copy(d0)
    o.tour.copy(long)
    for (const b of [brindille, copeau]) { this.o.fond(b, 'pousser'); this.o.lacet(b, Math.PI) }
    await this.o.pendant(d, (u) => { o.position.lerpVectors(d0, m, lisseBrut(u)); o.position.x = d0.x + (m.x - d0.x) * lisseBrut(Math.min(1, u * 2)); this.pousseurs(o, demi, true) })
    // En tournant, chacun nage vers son bout.
    const q = lacetQ(lacet), pb = brindille.racine.position.clone(), pc = copeau.racine.position.clone()
    await this.o.pendant(1.8, (u) => {
      const k = lisseBrut(u)
      o.position.lerpVectors(m, a, k)
      o.tour.slerpQuaternions(long, q, k)
      this.pousseurs(o, demi, false)
      brindille.racine.position.lerpVectors(pb, brindille.racine.position.clone(), k)
      copeau.racine.position.lerpVectors(pc, copeau.racine.position.clone(), k)
    })
    for (const b of [brindille, copeau]) this.o.fond(b, 'nager')
  }

  /** La première poutre de la dispute, remontée depuis l'aval jusque devant les piquets. */
  async trainerPoutre(): Promise<void> {
    const p = this.choses.poutre[0]
    await this.remonter(p, POUTRE.demi, POUTRE.aval, POUTRE.en, POUTRE.lacet, 3.6)
    this.depart.set(p, { pos: p.position.clone(), q: p.tour.clone() })
  }

  /** Le chemin sur le barrage fini : chaque moitié remontée, tournée devant le barrage, puis hissée en trois coups. */
  async poserChemin(): Promise<void> {
    const { brindille, copeau } = this.o
    this.piquets(false)
    for (const [k, o] of this.moities.entries()) {
      const x = CHEMIN.x[k], devant = new Vector3(x, 0, BZ + 1.05)
      // Ils retournent d'abord chercher la moitié qui attend.
      const de = CHEMIN.attente[k]
      await Promise.all([this.nager(brindille, de.x - 0.5, de.z + CHEMIN.demi - 0.5, 1.3), this.nager(copeau, de.x + 0.5, de.z + CHEMIN.demi - 0.5, 1.3)])
      await this.remonter(o, CHEMIN.demi, de, devant, 0, k ? 1.6 : 2.1)
      // Ho, hisse ! Trois coups : à chacun, ils sortent un peu de l'eau et la poutre monte d'un tiers.
      const de0 = o.position.clone(), a = new Vector3(x, CHEMIN.y, BZ)
      for (const b of [brindille, copeau]) { this.o.fond(b, 'pousser'); this.o.lacet(b, Math.PI) }
      for (let c = 0; c < 3; c++) {
        void this.o.geste('firmin', 'diriger')
        await this.o.pendant(k ? 0.6 : 0.75, (u) => {
          const v = lisseBrut(Math.min(1, u * 1.6)), t = (c + v) / 3
          // d'abord en l'air, puis au-dessus du barrage : elle passe par-dessus la tête des pieux
          o.position.set(x, de0.y + (a.y + 0.1 - de0.y) * Math.min(1, t * 1.5), de0.z + (a.z - de0.z) * lisseBrut(Math.max(0, (t - 0.4) / 0.6)))
          if (t > 0.85) o.position.y = a.y + 0.1 * (1 - (t - 0.85) / 0.15)
          for (const [b, s] of [[brindille, -1], [copeau, 1]] as const) b.racine.position.set(x + s * 0.85, this.eau + 0.16 * Math.sin(Math.PI * Math.min(1, u * 1.2)), Math.max(o.position.z + 0.5, BZ + 0.95))
        })
      }
      o.position.copy(a)
      for (const b of [brindille, copeau]) this.o.fond(b, 'nager')
    }
  }

  /** Les castors amènent l'élément devant les piquets (la poutre y est déjà, traînée au début du plan). */
  async apporter(e: Element): Promise<void> {
    const { brindille } = this.o
    const os = this.choses[e]
    if (e === 'poutre') {
      if (os[0].position.distanceTo(POUTRE.en.clone().setY(os[0].position.y)) > 0.05) await this.trainerPoutre()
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
    const devant = () => brindille.racine.position.clone().add(vers).setY(this.eau + (e === 'boue' ? FEUILLE : -0.06))
    this.o.lacet(brindille, Math.atan2(vers.x, vers.z))
    const de = os.map((x) => x.position.clone())
    await this.o.pendant(0.9, (u) => os.forEach((x, k) => { x.position.lerpVectors(de[k], devant().add(ecarts[k]), lisseBrut(u)); x.position.y += Math.sin(lisseBrut(u) * Math.PI) * 0.6 }))
    this.o.fond(brindille, 'pousser')
    await this.o.pendant(2.4, (u) => {
      brindille.racine.position.lerpVectors(b0, b1, lisseBrut(u))
      os.forEach((x, k) => x.position.copy(devant().add(ecarts[k])))
      if (e === 'boue') this.trainee(os[0].position)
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
    const { brindille, copeau, firmin } = this.o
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
    const y = this.eau + (e === 'poutre' ? FLOTTE : e === 'boue' ? FEUILLE : -0.06)
    const c0 = copeau.racine.position.clone(), droit = lacetQ(0)
    if (e === 'poutre') { this.o.lacet(copeau, Math.PI); this.o.fond(copeau, 'pousser') }
    await this.o.pendant(2.2, (u) => {
      brindille.racine.position.lerpVectors(b0, b1, lisseBrut(u))
      if (e === 'poutre') {
        // À deux, un à chaque bout : elle se met en travers en avançant.
        const x = os[0], k = lisseBrut(u)
        x.position.lerpVectors(de[0], new Vector3(0, y, a.z), k)
        x.tour.slerpQuaternions(q0[0], droit, k)
        this.pousseurs(x, POUTRE.demi, false)
        brindille.racine.position.lerpVectors(b0, brindille.racine.position.clone(), k)
        copeau.racine.position.lerpVectors(c0, copeau.racine.position.clone(), k)
        return
      }
      if (e === 'boue') this.trainee(os[0].position)
      os.forEach((x, k) => { x.position.lerpVectors(de[k], a.clone().setY(y).add(decal[k]), lisseBrut(u)); x.tour.copy(q0[k]) })
    })
    this.o.fond(brindille, 'nager')
    this.o.fond(copeau, 'nager')
    void this.o.geste('brindille', 'caler')
    if (e === 'poutre') void this.o.geste('copeau', 'caler')
    const de2 = os.map((x) => x.position.clone())
    const cible = e === 'poutre' ? new Vector3(0, SEUIL, BZ) : new Vector3(a.x * 0.5, SEUIL + 0.12, BZ + (place === 'devant' ? 0.34 : 0.1))
    await this.o.pendant(1.4, (u) => os.forEach((x, k) => x.position.lerpVectors(de2[k], cible.clone().add(e === 'poutre' ? new Vector3() : decal[k].clone().multiplyScalar(0.5)), lisseBrut(u))))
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
    // Brindille revient devant les piquets, sans les cacher ; Copeau aussi, s'il a poussé.
    await Promise.all([this.nager(brindille, -1.5, ATTENTE.z + 0.6, 1.4), ...(e === 'poutre' ? [this.nager(copeau, 1.6, ATTENTE.z + 0.6, 1.4)] : [])])
  }

  /** La boue trouble l'eau derrière elle : des taches brunes qui s'étalent et s'effacent. */
  private dernierRond = new Vector3(99, 0, 0)
  private trainee(p: Vector3): void {
    if (p.distanceTo(this.dernierRond) < 0.16) return
    this.dernierRond.copy(p)
    const m = new Mesh(new CircleGeometry(0.2, 18).rotateX(-Math.PI / 2), new MeshBasicMaterial({ color: '#5E4030', transparent: true, opacity: 0.5, depthWrite: false }))
    m.position.set(p.x, this.eau + 0.012, p.z)
    this.o.hutte.groupe.add(m)
    void this.o.pendant(2.6, (u) => { m.scale.setScalar(1 + u * 1.3); m.material.opacity = 0.5 * (1 - u) }).then(() => { m.removeFromParent(); m.geometry.dispose(); m.material.dispose() })
  }

  private async nager(b: Personnage, x: number, z: number, d: number): Promise<void> {
    const de = b.racine.position.clone(), a = new Vector3(x, this.eau, z)
    this.o.lacet(b, Math.atan2(a.x - de.x, a.z - de.z))
    this.o.fond(b, 'nager')
    await this.o.pendant(d, (u) => b.racine.position.lerpVectors(de, a, lisseBrut(u)))
  }
}
