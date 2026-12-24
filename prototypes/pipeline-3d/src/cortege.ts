// Le cortège de la fête (lot JF2, 24/12) : ceux qui montent avec Plume, la charrette chargée où Barnabé est assis, ou la
// chaise à porteurs des castors quand le pont est cassé, et la caisse que le dernier porte dans ses bras.
//   - chacun marche avec son pas (src/marche.ts, src/envolee.ts pour qui a des ailes) d'un point à l'autre ;
//   - la charrette SUIT celui qui la tire, comme une remorque : elle tourne après lui, penche avec la pente, et ses roues
//     tournent de la distance parcourue ; celui qui pousse suit la charrette de même ;
//   - la chaise tient entre ses deux porteurs : le second est toujours à la même distance du premier ;
//   - Barnabé, une fois assis, est accroché à son siège : il penche et tourne avec lui ;
//   - les mains sont reposées à chaque image, après le mouvement du corps (Foule.image, puis Cortege.mains).
// Aucun récit ici : la page dit où chacun va.
import { Vector3 } from 'three'
import { enRoute, type Trajet } from './envolee'
import { rouler } from './fete-objets'
import { Foule, type Membre } from './foule'
import { Marche } from './marche'
import { jalonner } from './navigation'
import type { Cote, Personnage } from './personnage'
import type { Objet, Tableau } from './tableau'
import { Vivant } from './vie'

/** Où se tient celui qui tire (devant le milieu de la charrette) et celui qui pousse (derrière), en mètres. */
const TIRE = 1.8, POUSSE = 1.3
/** La chaise : du milieu au porteur de devant, et entre les deux porteurs (places de sa fiche). */
const AVANT = 1.14, ENTRE = 2
const ALLURE = 0.8

export type Provisions = 'charrette' | 'deux-familles' | 'castors'
export interface Marcheur extends Membre { id: string; lacet: number }

export class Cortege {
  readonly gens = new Map<string, Marcheur>()
  readonly foule: Foule
  private readonly trajets = new Map<string, { s: Trajet; t: number; tenir: () => void }>()
  private metres = 0
  /** Le cosinus de la pente où est l'attelage : penché, il est plus court vu de dessus (en côte raide, la barre s'éloignait des mains). */
  private court = 1
  private readonly siege: Objet
  private readonly attelage: 'charrette' | 'chaise'

  /** `entiers` : ceux que l'on voit de près (quatre modèles entiers au plus, Plume et Barnabé comptés). */
  constructor(readonly T: Tableau, readonly sol: (x: number, z: number) => number, readonly provisions: Provisions, entiers: string[]) {
    let k = 0
    for (const [id, b] of T.persos) if (id !== 'plume') this.gens.set(id, { id, b, vie: new Vivant(b, { graine: 7 + 4 * k++, calme: 7 }), premier: entiers.includes(id), regard: new Vector3(), humeur: { content: 0.7 }, lacet: 0 })
    this.foule = new Foule(T.persos.get('plume')!.racine.parent!, [...this.gens.values()], sol)
    this.attelage = provisions === 'castors' ? 'chaise' : 'charrette'
    this.siege = this.M(this.attelage)
    this.siege.racine.rotation.order = 'YXZ'
    if (this.attelage === 'charrette') rouler(this.siege, this.roues, 0)
    // Assis par le tableau (Tableau.placer), Barnabé reste dans le repère de son siège.
    this.siege.racine.updateMatrixWorld(true)
    this.siege.racine.attach(this.b('barnabe').racine)
  }
  private M = (id: string): Objet => { const o = this.T.meubles.get(id); if (!o) throw new Error(`pas de meuble « ${id} »`); return o }
  private get roues(): Objet[] { return [0, 1, 2, 3].map((k) => this.M(`roue.${k}`)) }
  b(id: string): Personnage { return this.gens.get(id)!.b }
  a(id: string): boolean { return this.gens.has(id) }
  /** Qui mène l'attelage : celui qui tire, ou le premier porteur. */
  get meneur(): string { return this.attelage === 'charrette' ? 'augustin' : 'firmin' }
  /** Ceux dont la place dépend de l'attelage : on ne les envoie nulle part. */
  get attaches(): string[] { return ['barnabe', this.attelage === 'chaise' ? 'brindille' : 'firmin'].filter((x) => this.a(x)) }

  tete(id: string): Vector3 | null { const g = this.gens.get(id); return g?.b.racine.visible ? g.b.versMonde(g.b.position('head')) : null }

  // ─── Poser, marcher ───
  poser(id: string, x: number, z: number, lacet: number, y = this.sol(x, z)): void {
    const g = this.gens.get(id)!
    this.trajets.get(id)?.tenir()
    this.trajets.delete(id)
    g.b.racine.position.set(x, y, z)
    g.lacet = lacet
  }
  /** L'attelage entier, le milieu en [x, z] ; `lacet` : celui de la charrette, qui avance vers son +x. */
  poserAttelage([x, z, lacet]: readonly number[]): void {
    const d = new Vector3(Math.cos(lacet), 0, -Math.sin(lacet)), vers = Math.atan2(d.x, d.z)
    const devant = this.attelage === 'charrette' ? TIRE : AVANT
    this.siege.racine.position.set(x, 0, z)
    this.poser(this.meneur, x + d.x * devant, z + d.z * devant, vers)
    for (const id of this.attaches) if (id !== 'barnabe') { const r = this.attelage === 'chaise' ? AVANT - ENTRE : -POUSSE; this.poser(id, x + d.x * r, z + d.z * r, vers) }
    // (plusieurs fois : la place dépend de la pente, qui dépend de la place)
    for (let i = 0; i < 6; i++) this.suivre(true)
  }
  marcher(id: string, points: [number, number][], vole = false): Promise<void> {
    const g = this.gens.get(id)!
    const pts = jalonner([g.b.racine.position.clone(), ...points.map(([x, z]) => new Vector3(x, 0, z))], 0.4).map((p) => p.setY(this.sol(p.x, p.z)))
    this.trajets.get(id)?.tenir()
    g.b.racine.rotation.y = g.lacet
    return new Promise((tenir) => this.trajets.set(id, { s: vole ? enRoute(pts, g.b, g.vie, { vole }) : new Marche(pts, g.b, g.vie, { vitesse: ALLURE }), t: 0, tenir }))
  }
  tourner(id: string, vers: Vector3): void { const g = this.gens.get(id)!, p = g.b.racine.position; g.lacet = Math.atan2(vers.x - p.x, vers.z - p.z) }
  arreter(): void { for (const [id, t] of this.trajets) { this.trajets.delete(id); t.tenir() } }

  // ─── L'attelage suit ───
  private suivre(net = false): void {
    const m = this.b(this.meneur).racine.position, r = this.siege.racine
    const recul = (de: Vector3, a: Vector3, d: number) => { const u = a.clone().sub(de).setY(0); return u.lengthSq() > 1e-6 ? u.normalize().multiplyScalar(d) : u }
    if (this.attelage === 'charrette') {
      const u = recul(r.position, m, TIRE * this.court), avant = r.position.clone()
      r.position.set(m.x - u.x, 0, m.z - u.z)
      const d = u.normalize(), [a, b] = [0.55, -0.55].map((s) => this.sol(r.position.x + d.x * s, r.position.z + d.z * s))
      // Penchée selon ses roues, et vers celui qui la tire : là où la pente change, la barre reste à hauteur de ses mains.
      const pente = 0.3 * ((a - b) / 1.1) + 0.7 * ((m.y - b) / (TIRE + 0.55))
      r.position.y = Math.max((a + b) / 2, b + pente * 0.55)
      this.court = Math.cos(Math.atan(pente))
      r.rotation.set(0, Math.atan2(-d.z, d.x), Math.atan(pente))
      if (!net) { this.metres += avant.setY(0).sub(r.position.clone().setY(0)).dot(d) * -1; rouler(this.siege, this.roues, this.metres) }
      if (this.a('firmin')) { const p = this.b('firmin').racine.position, x = r.position.x - d.x * POUSSE, z = r.position.z - d.z * POUSSE; p.set(x, this.sol(x, z), z); this.gens.get('firmin')!.lacet = Math.atan2(d.x, d.z) }
    } else {
      const p = this.b('brindille').racine.position, u = recul(p, m, 1), l = ENTRE * this.court
      const x = m.x - u.x * l, z = m.z - u.z * l
      p.set(x, this.sol(x, z), z)
      if (!this.trajets.has('brindille')) this.gens.get('brindille')!.lacet = Math.atan2(u.x, u.z)
      const k = AVANT / ENTRE, pente = Math.atan2(m.y - p.y, l)
      this.court = Math.cos(pente)
      r.position.set(m.x + (p.x - m.x) * k, m.y + (p.y - m.y) * k, m.z + (p.z - m.z) * k)
      r.rotation.set(-pente, Math.atan2(u.x, u.z), 0)
    }
    r.updateMatrixWorld(true)
  }

  // ─── Les mains ───
  private tenir(id: string, objet: Objet, prises: Record<Cote, string>, fermees = 0.75): void {
    const b = this.b(id)
    b.racine.updateMatrixWorld(true)
    for (const c of ['L', 'R'] as Cote[]) {
      const prise = objet.priseMonde(prises[c]).centre, s = c === 'L' ? 1 : -1
      b.poserMain(c, b.duMonde(prise).add(new Vector3(0, -b.fiche.mains[c].demiEpaisseur, 0)), b.repereMain(new Vector3(0, 0, 1), new Vector3(0, 1, 0)), new Vector3(s * 0.6, 0.3, -0.5))
      b.fermer(c, { doigts: b.fiche.mains[c].chaine.map(() => fermees), pouce: 0.5 })
    }
  }
  /** La barre de la charrette, dans son dos : ses bras pendent un peu en arrière, les paumes derrière lui. */
  private tirer(id: string): void {
    const b = this.b(id)
    b.racine.updateMatrixWorld(true)
    for (const c of ['L', 'R'] as Cote[]) {
      // (les noms des prises sont ceux de quelqu'un tourné vers la charrette ; il lui tourne le dos)
      const s = c === 'L' ? 1 : -1, prise = b.duMonde(this.siege.priseMonde(`tirer.${c === 'L' ? 'R' : 'L'}`).centre)
      b.poserMain(c, prise.add(new Vector3(0, 0, b.fiche.mains[c].demiEpaisseur)), b.repereMain(new Vector3(0, -1, 0), new Vector3(0, 0, -1)), new Vector3(s * 0.7, 0.1, -0.4), false)
      b.fermer(c, { doigts: b.fiche.mains[c].chaine.map(() => 0.7), pouce: 0.4 })
    }
  }
  private pousser(id: string): void {
    const b = this.b(id), r = this.siege.racine
    for (const c of ['L', 'R'] as Cote[]) {
      const s = c === 'L' ? 1 : -1
      // (la charrette avance vers son +x : la gauche de celui qui la suit est son -z)
      const ou = b.duMonde(r.localToWorld(new Vector3(-0.96, 0.44, -s * 0.2)))
      b.poserMain(c, ou.add(new Vector3(0, 0, -b.fiche.mains[c].demiEpaisseur)), b.repereMain(new Vector3(0, 1, 0), new Vector3(0, 0, 1)), new Vector3(s * 0.6, -0.4, -0.4))
    }
  }
  /** La caisse du dernier castor, tenue par ses deux bords devant lui. */
  private porter(id: string, caisse: Objet): void {
    const b = this.b(id), h = b.fiche.taille
    caisse.racine.position.copy(b.versMonde(new Vector3(0, h * 0.4, h * 0.42)))
    caisse.racine.rotation.set(0, b.racine.rotation.y, 0)
    caisse.racine.updateMatrixWorld(true)
    this.tenir(id, caisse, { L: 'porter.L', R: 'porter.R' }, 0.35)
  }

  /** `regards` : ce que chacun regarde ; à appeler à chaque image. */
  image(t: number, dt: number, regard: (id: string) => Vector3, bouche: (id: string) => number): void {
    for (const [id, tr] of this.trajets) {
      const g = this.gens.get(id)!
      tr.t += dt
      const a = tr.s.a(tr.t)
      g.b.racine.position.copy(a.pos)
      g.lacet = a.lacet
      if (a.fini) { this.trajets.delete(id); tr.tenir() }
    }
    this.suivre()
    for (const g of this.gens.values()) {
      if (g.id !== 'barnabe') g.b.racine.rotation.y = g.lacet
      g.b.racine.updateMatrixWorld(true)
      g.regard.copy(regard(g.id))
      g.bouche = bouche(g.id)
      const tr = this.trajets.get(g.id)
      g.plus = tr ? [{ nom: 'accroupir', u: tr.s.a(tr.t).accroupi }] : []
    }
    this.foule.image(t, dt)
    // Le corps a bougé : les mains reviennent sur ce qu'elles tiennent.
    if (this.attelage === 'charrette') {
      this.tirer('augustin')
      if (this.a('firmin')) this.pousser('firmin')
    } else {
      this.tenir('firmin', this.siege, { L: 'avant.L', R: 'avant.R' })
      this.tenir('brindille', this.siege, { L: 'arriere.L', R: 'arriere.R' })
      if (this.a('copeau')) this.porter('copeau', this.M('caisse'))
    }
  }
}
