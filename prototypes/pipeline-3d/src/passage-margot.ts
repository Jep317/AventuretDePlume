// Margot passe à la poste sans se poser (fin du tri, T1 de la tournée) : elle a suivi les lettres envolées depuis le
// quai et court encore après la dernière ; elle entre en volant par la porte ouverte, reste en l'air le temps de dire
// sa réplique, lâche son mot (il tombe en voletant sur le plancher) et repart par la porte. Le vol est commun (voler.ts).
import { Object3D, Vector3 } from 'three'
import type { Personnage } from './personnage'
import { EnVol } from './voler'
import { Vivant, vivre } from './vie'

const v = (x: number, y: number, z: number) => new Vector3(x, y, z)
// Dans le repère de la poste : la double porte ouverte est à droite (x 1,8, z de -0,56 à 0,56), le dehors au-delà.
const DEHORS = v(3.4, 0.45, 0.0)
const SEUIL = v(2.1, 0.4, 0.02)
// Dans l'axe de la porte, avant de la passer (elle s'y aligne, les ailes déjà repliées).
const AXE = v(1.55, 0.47, 0.03)
const SOL = v(1.38, 0.003, 0.42)

export class PassageMargot {
  /** Où elle reste en l'air, le temps de parler. */
  static readonly EN_L_AIR = v(1.15, 0.5, 0.3)
  readonly vie: Vivant
  private readonly vol: EnVol
  private chute: { o: Object3D; de: Vector3; t: number } | null = null
  constructor(readonly b: Personnage) {
    this.vie = new Vivant(b, { graine: 11, repertoire: [], calme: 99 })
    this.vol = new EnVol(b, this.vie)
    // La double porte : elle y passe les ailes repliées.
    this.vol.passages = [{ centre: v(2.1, 0.45, 0), rayon: 0.62 }]
    b.racine.visible = false
  }
  /** Elle entre par la porte et reste en l'air devant Plume. */
  entrer(): Promise<void> {
    this.b.racine.visible = true
    this.b.racine.position.copy(DEHORS)
    return this.vol.vers([DEHORS, SEUIL, AXE, PassageMargot.EN_L_AIR], 1.5)
  }
  /** Le mot tombe de son bec et se pose sur le plancher, en voletant ; elle repart par la porte. */
  async repartir(mot: Object3D): Promise<void> {
    mot.visible = true
    mot.position.copy(this.b.versMonde(this.b.position('head')))
    this.chute = { o: mot, de: mot.position.clone(), t: 0 }
    await this.vol.vers([this.b.racine.position.clone(), AXE, SEUIL.clone().setY(0.45), DEHORS], 1.7)
    this.vol.poser()
    this.b.racine.visible = false
  }
  /** Ailleurs que la poste (deuxième usage, le matin sur la place) : elle arrive en volant par ces points (repère du
   *  lieu) et s'y pose, sur la fontaine par exemple. */
  async seposer(points: Vector3[], duree = 1.8): Promise<void> {
    this.b.racine.visible = true
    this.b.racine.position.copy(points[0])
    await this.vol.vers(points, duree)
    this.vol.poser()
  }
  /**
   * Elle passe au-dessus d'un lieu dehors (l'indice du quai) : elle arrive de la droite, plane au-dessus de `pres`
   * le temps de `parler`, et repart vers la gauche. Coordonnées du lieu où l'on est.
   */
  async survoler(pres: Vector3, parler: () => Promise<void>): Promise<void> {
    const de = pres.clone().add(v(3.6, 1.9, 0.4)), au = pres.clone().add(v(0.5, 1.25, 0.5)), vers = pres.clone().add(v(-4.2, 2.1, -0.8))
    this.b.racine.visible = true
    this.b.racine.position.copy(de)
    await this.vol.vers([de, au], 1.6)
    await parler()
    await this.vol.vers([au, vers], 1.8)
    this.vol.poser()
    this.b.racine.visible = false
  }
  /** Une partie neuve : elle n'est plus là. */
  effacer(): void { this.vol.poser(); this.chute = null; this.b.racine.visible = false }
  image(dt: number, t: number, regard: Vector3, bouche: number): void {
    if (this.chute) {
      // Une feuille qui tombe : elle descend en balançant, et se pose à plat.
      const c = this.chute
      c.t = Math.min(1, c.t + dt / 1.1)
      c.o.position.lerpVectors(c.de, SOL, c.t).add(v(0.08 * Math.sin(c.t * 9) * (1 - c.t), 0, 0))
      c.o.rotation.set(0.6 * Math.sin(c.t * 8) * (1 - c.t), 0.3, 0.4 * Math.cos(c.t * 7) * (1 - c.t))
      if (c.t >= 1) this.chute = null
    }
    if (!this.b.racine.visible) return
    this.vie.image(dt)
    this.vol.image(dt)
    this.b.racine.updateMatrixWorld(true)
    vivre(this.b, this.vie, { t, regard, humeur: { content: 0.8 }, bouche })
  }
}
