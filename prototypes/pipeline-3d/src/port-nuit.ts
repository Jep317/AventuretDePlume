// Le port dans la nuit de tempête (lot TQ, 21/12) : ce qui est propre au ponton du port cette nuit-là, posé sur le
// monde du ponton (littoral-monde.ts, lot RP) sans le changer.
//   - la vieille remise : porte ouverte, qui claque dans le vent, ou fermée par sa barre (deux crochets) ; le toit en
//     place, qui s'envole (si la remise n'est pas fermée), ou tombé sur l'estran au matin ; dedans, la lentille du vieux
//     phare sous sa bâche (dessus, soulevée par le capitaine, arrachée avec le toit) ;
//   - le bateau des loutres : amarré par le nœud de Plume (corde commune, src/corde.ts), il tangue ; mal amarré, il
//     tire sur sa corde ; la corde lâche, il dérive vers le large et disparaît (au matin, on le retrouve échoué dans
//     la crique de la plage est : littoral-monde.ts, état `echoue`).
// Le vent (0 à 1) vient de la page : la météo commune (lot TA, src/meteo.ts) le donnera. Rien ne décide ici ce qui
// arrive : le moteur (lot TM) dit les états, la page les montre.
import { Vector3, type Object3D } from 'three'
import { Corde, Nouer, poteauDe, type Etape } from './corde'
import { EAU_HAUTE } from './littoral-relief'
import type { MondePonton } from './littoral-monde'

export type Porte = 'ouverte' | 'claque' | 'fermee'
export type Toit = 'pose' | 'envole' | 'tombe'
export type Bache = 'dessus' | 'levee' | 'arrachee'
export type BateauPort = 'amarre' | 'lache' | 'derive' | 'parti'
export interface EtatsPort { porte: Porte; toit: Toit; bache: Bache; bateau: BateauPort }

/** Les étapes du nœud d'amarrage, comme Ondine les dessine : deux tours autour de la bitte, le bout croisé par-dessus, on tire. */
export const ETAPES_NOEUD: Etape[] = [{ genre: 'tour', sens: 1 }, { genre: 'tour', sens: 1 }, { genre: 'croiser' }, { genre: 'tirer' }]

const lisse = (k: number) => { const x = Math.min(1, Math.max(0, k)); return x * x * (3 - 2 * x) }

export class PortNuit {
  readonly corde: Corde
  readonly nouer: Nouer
  etats: EtatsPort = { porte: 'ouverte', toit: 'pose', bache: 'dessus', bateau: 'amarre' }
  /** Le vent, de 0 (calme) à 1 (la tempête au plus fort). */
  vent = 0
  private depuis: Record<keyof EtatsPort, number> = { porte: 0, toit: 0, bache: 0, bateau: 0 }
  private horloge = 0
  private readonly M: (id: string) => Object3D
  private readonly toit0: { p: Vector3; r: [number, number, number] }
  private readonly bache0: Vector3
  private readonly bateau0: { p: Vector3; lacet: number }
  /** Où le toit retombe au matin (monde) : sur les pavés du quai, entre la remise et le bord (jamais dans l'eau). */
  private readonly chute = new Vector3(-1.85, 0, -2.75)

  constructor(readonly monde: MondePonton) {
    const T = monde.T
    this.M = (id: string) => T.meubles.get(id)!.racine
    const toit = this.M('remise.toit')
    this.toit0 = { p: toit.position.clone(), r: [toit.rotation.x, toit.rotation.y, toit.rotation.z] }
    this.bache0 = this.M('bache').position.clone()
    const b = T.meubles.get('bateau')!
    this.bateau0 = { p: b.racine.position.clone(), lacet: b.racine.rotation.y }
    // la corde : de la pince d'amarre du bateau à la bitte du bout du ponton
    const bout = () => b.priseMonde('amarre').centre.clone()
    this.corde = new Corde(bout, poteauDe(T.meubles.get('bitte')!), { sol: 0.0, rouleau: [3.55, 0.2], eau: EAU_HAUTE })
    monde.groupe.add(this.corde.mesh)
    this.nouer = new Nouer(this.corde, ETAPES_NOEUD)
    this.chute.y = monde.hauteur(this.chute.x, this.chute.z)
    this.regler({}, 0)
  }

  /** Change un ou plusieurs états, à partir de `t` (l'horloge de la page) : les changements s'animent depuis là. */
  regler(e: Partial<EtatsPort>, t = this.horloge): void {
    for (const k of Object.keys(e) as (keyof EtatsPort)[]) {
      if (this.etats[k] !== e[k]) this.depuis[k] = t
      ;(this.etats as unknown as Record<string, string>)[k] = e[k]!
    }
    this.M('remise.barre').visible = this.etats.porte === 'fermee'
    if (this.etats.bateau === 'amarre' && this.nouer.etape === 0 && this.corde.noeud.tours === 0) {
      // amarré sans que l'enfant ait fait le nœud (une autre équipe l'a fait) : la corde est nouée
      this.corde.noeud = { tours: 2, croise: 1, serre: 1 }
    }
    if (this.etats.bateau === 'lache' || this.etats.bateau === 'derive' || this.etats.bateau === 'parti') {
      this.nouer.defaire()
      this.corde.noeud = { tours: 0, croise: 0, serre: 0 }
    }
    this.corde.lachee = this.etats.bateau === 'derive' || this.etats.bateau === 'parti'
  }

  /** Avant l'image du monde : la place du bateau (le monde règle sa hauteur d'après la marée). */
  avant(t: number): void {
    this.horloge = t
    const b = this.monde.T.meubles.get('bateau')!.racine
    const v = this.vent, e = this.etats.bateau
    const p0 = this.bateau0.p
    b.visible = e !== 'parti'
    if (e === 'derive') {
      // la corde a lâché : il s'écarte du ponton, tourne, et part vers le large (12 s)
      const k = (t - this.depuis.bateau) / 12, d = lisse(k)
      b.position.set(p0.x + d * 9 + Math.sin(t * 1.7) * 0.05, b.position.y, p0.z + d * 5 + Math.pow(Math.max(0, k), 2) * 6)
      b.rotation.y = this.bateau0.lacet + d * 0.9
      if (k >= 1.6) b.visible = false
    } else {
      // amarré, il tire sur sa corde à chaque rafale ; mal amarré, il s'en va et revient
      const jeu = e === 'lache' ? 0.35 : 0.06
      const rafale = Math.max(0, Math.sin(t * 0.9) + 0.4 * Math.sin(t * 2.3)) * v
      b.position.set(p0.x + rafale * jeu * 0.6, b.position.y, p0.z + rafale * jeu)
      b.rotation.y = this.bateau0.lacet + rafale * jeu * 0.5
    }
  }

  /** Après l'image du monde : le tangage, la remise, la corde. */
  apres(t: number): void {
    const v = this.vent
    const b = this.monde.T.meubles.get('bateau')!.racine
    if (!this.monde.bateauPose) {
      b.rotation.z = Math.sin(t * 1.6) * (0.02 + 0.13 * v) + Math.sin(t * 3.7) * 0.03 * v
      b.rotation.x += Math.sin(t * 1.2 + 1) * 0.06 * v
      b.position.y += Math.sin(t * 1.9) * 0.05 * v
    } else b.rotation.z = 0
    this.remise(t)
    this.nouer.image(t)
    this.corde.image(t, v)
  }

  private remise(t: number): void {
    const v = this.vent
    // la porte : grande ouverte, ou qui claque (elle s'ouvre et se rabat aux rafales), ou fermée
    const porte = this.M('remise.porte')
    const e = this.etats.porte
    if (e === 'fermee') porte.rotation.y = 0
    else if (e === 'ouverte') porte.rotation.y = -1.75 + Math.sin(t * 1.3) * 0.04 * v
    else {
      const r = Math.sin(t * 2.1) + 0.6 * Math.sin(t * 3.3 + 1)
      porte.rotation.y = -0.85 - 0.85 * Math.tanh(r * 2.5) * (0.4 + 0.6 * v)
    }
    // le toit : en place (il vibre un peu dans le vent si la porte est ouverte), il s'envole, ou il est tombé
    const toit = this.M('remise.toit'), T0 = this.toit0
    const et = this.etats.toit
    toit.visible = true
    if (et === 'pose') {
      const tremble = e === 'fermee' ? 0 : v * 0.012
      toit.position.copy(T0.p).setY(T0.p.y + Math.abs(Math.sin(t * 7.3)) * tremble)
      toit.rotation.set(T0.r[0] + Math.sin(t * 5.1) * tremble, T0.r[1], T0.r[2])
    } else if (et === 'envole') {
      // il se soulève d'un côté, puis la rafale l'emporte en tournoyant vers le haut et au loin (3 s)
      const k = (t - this.depuis.toit) / 3
      const leve = lisse(k * 3), part = Math.max(0, k - 0.3)
      toit.position.set(T0.p.x + part * part * 9, T0.p.y + leve * 0.15 + part * 4 + part * part * 5, T0.p.z - part * 3)
      toit.rotation.set(T0.r[0] + leve * 0.5 + part * 4, T0.r[1] + part * 2, T0.r[2] + part * 6)
      if (k > 1.5) toit.visible = false
    } else {
      // au matin : couché sur l'estran, à l'envers, devant la remise
      const r = toit.parent!
      r.updateMatrixWorld(true)
      toit.position.copy(r.worldToLocal(this.chute.clone().setY(this.chute.y + 0.2)))
      toit.rotation.set(0.32, 0.5, 0.18)        // de travers, un pan contre les pavés
    }
    // la bâche : sur la lentille, soulevée et posée à côté, ou partie avec le toit
    const bache = this.M('bache')
    const eb = this.etats.bache
    bache.visible = eb !== 'arrachee' || t - this.depuis.bache < 1.2
    if (eb === 'dessus') { bache.position.copy(this.bache0); bache.rotation.set(0, 0, 0); bache.scale.setScalar(1) }
    else if (eb === 'levee') {
      const k = lisse((t - this.depuis.bache) / 1.2)
      bache.position.copy(this.bache0).add(new Vector3(0.3 * k, 0.25 * Math.sin(k * Math.PI), 0.12 * k))
      bache.rotation.set(0, 0, -1.35 * k)
      bache.scale.set(1, 1 - 0.55 * k, 1)
    } else {
      const k = (t - this.depuis.bache) / 1.2
      bache.position.copy(this.bache0).add(new Vector3(0, k * 2.5, k * k * 2))
      bache.rotation.set(k * 3, 0, k * 2)
    }
  }
}
