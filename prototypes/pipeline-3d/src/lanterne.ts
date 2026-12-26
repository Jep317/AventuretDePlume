// La lanterne de Plume (lot TA de la nuit de tempête, 21/12) : la lumière qui accompagne quelqu'un dans le noir
// (src/penombre.ts, `Accompagne`) devient une vraie lanterne, tenue au bout de l'aile. Elle pend sous la main, se
// balance quand on bouge et quand le vent souffle, sa vitre luit, et la lumière part d'elle.
// Rien de propre à Plume : `porter(perso, cote)` pour n'importe qui (Barnabé prête la sienne, Mamie dans les grottes) ;
// `poser(position)` : posée par terre ou sur une table (la lumière reste). L'objet est celui de l'atelier
// (grenier_lanterne), mis dans le tableau par la page comme un objet ordinaire.
import { Color, MeshStandardMaterial, Object3D, Quaternion, Vector3, type Mesh } from 'three'
import { Accompagne } from './penombre'
import type { Cote, Personnage } from './personnage'
import type { Objet } from './tableau'

export class Lanterne {
  readonly lumiere: Accompagne
  private qui: Personnage | null = null
  private cote: Cote = 'R'
  private readonly accroche = new Object3D()
  private readonly avant = new Vector3()
  private readonly vitesse = new Vector3()
  private balance = new Vector3()          // l'angle du balancier (x, z), et sa vitesse
  private elan = new Vector3()
  private premier = true
  private readonly vitres: MeshStandardMaterial[] = []
  /** Le bras : 0, tendu devant soi ; 1, levé bien haut (la lumière est alors plus forte et porte plus loin). */
  leve = 0

  /** `taille` : la hauteur voulue de la lanterne, chaînette comprise (m) ; le crochet est à `sous` mètres sous la main. */
  constructor(readonly o: Objet, readonly opt: { taille?: number; sous?: number; force?: number; portee?: number; tendre?: boolean } = {}) {
    // L'objet de l'atelier a son origine au crochet, en haut de la chaînette ; la flamme est 22 cm plus bas.
    this.accroche.position.set(0, -0.22, 0)
    o.racine.add(this.accroche)
    this.lumiere = new Accompagne(this.accroche, { decale: [0, 0, 0], force: opt.force ?? 4.5, portee: opt.portee ?? 7, couleur: '#FFC271' })
    // La vitre et la flamme luisent (toute la lanterne un peu : on la voit dans le noir).
    o.racine.traverse((x) => {
      const m = (x as Mesh).material as MeshStandardMaterial | undefined
      if (m?.isMeshStandardMaterial) { m.emissive = new Color('#FFB45A'); m.emissiveIntensity = 0.35; if (m.map) m.emissiveMap = m.map; this.vitres.push(m) }
    })
  }

  /** Tenue par `qui`, au bout de sa main `cote`. */
  porter(qui: Personnage | null, cote: Cote = 'R'): void {
    this.qui = qui
    this.cote = cote
    this.premier = true
  }

  /** Posée là (repère du monde) ; elle ne bouge plus. */
  poser(p: Vector3): void {
    this.qui = null
    this.o.racine.position.copy(p)
    this.o.racine.quaternion.identity()
  }

  /** À chaque image : suit la main, se balance (le pas, le vent `souffle`, vers `cap`), la lumière vacille. */
  avancer(t: number, dt: number, vent = { souffle: 0, cap: 0 }): void {
    const r = this.o.racine
    const s = (this.opt.taille ?? 0.22) / 0.27          // l'objet de l'atelier mesure 27 cm
    r.scale.setScalar(s)
    if (this.qui) {
      const p = this.qui
      // Le bras tenu un peu en avant et sur le côté, la main sous l'épaule : la lanterne éclaire devant, loin du corps.
      // (Après les mouvements de la page : on ne reprend que ce bras.)
      if (this.opt.tendre !== false) {
        const e = p.fiche.bras[this.cote].epaule, l = p.longueurBras, cote = Math.sign(e[0]) || 1
        const centre = new Vector3(e[0] + cote * 0.22 * l, e[1] - 0.3 * l, e[2] + 0.7 * l)
        const haut = new Vector3(e[0] + cote * 0.42 * l, e[1] + 0.95 * l, e[2] + 0.35 * l)
        centre.lerp(haut, this.leve)
        // Levée, la main prolonge le bras (les doigts vers le haut), au lieu de retomber.
        const repere = p.mainLibre(this.cote).repere.clone()
        if (this.leve > 0) repere.slerp(p.repereDepuisTour(this.cote, new Quaternion().setFromUnitVectors(new Vector3(...p.fiche.mains[this.cote].doigts), new Vector3(0.2 * cote, 1, 0.2).normalize())), this.leve)
        p.poserMain(this.cote, centre, repere, new Vector3(e[0] + cote * 0.6 * l, e[1] - 0.6 * l, e[2] - 0.2 * l))
      }
      p.racine.updateMatrixWorld(true)
      const main = p.versMonde(p.paume(this.cote).centre)
      if (!this.premier && dt > 0) this.vitesse.copy(main).sub(this.avant).divideScalar(dt)
      this.avant.copy(main)
      this.premier = false
      // Un balancier : la main qui bouge le pousse à l'envers, le vent le pousse dans son sens, il revient au repos.
      const ventX = Math.sin(vent.cap) * vent.souffle * 0.35, ventZ = -Math.cos(vent.cap) * vent.souffle * 0.35
      const frisson = vent.souffle * 0.08 * Math.sin(t * 9.1)
      const ax = -40 * (this.balance.x - (ventX + frisson)) - 2.5 * this.elan.x - this.vitesse.x * 6
      const az = -40 * (this.balance.z - ventZ) - 2.5 * this.elan.z - this.vitesse.z * 6
      if (dt > 0) {
        this.elan.x += ax * dt; this.elan.z += az * dt
        this.balance.x += this.elan.x * dt; this.balance.z += this.elan.z * dt
        this.balance.x = Math.max(-0.7, Math.min(0.7, this.balance.x)); this.balance.z = Math.max(-0.7, Math.min(0.7, this.balance.z))
      }
      // La lanterne pend sous la main par son crochet, penchée comme le balancier.
      const q = new Quaternion().setFromAxisAngle(new Vector3(0, 0, 1), this.balance.x).multiply(new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), -this.balance.z))
      // Levée, on la tient par le bas, au-dessus de la main : le bras est court, elle pendrait à hauteur du menton.
      const bas = new Vector3(0, -(this.opt.sous ?? 0.0) + 0.95 * (this.opt.taille ?? 0.22) * this.leve, 0)
      if (r.parent) r.parent.updateWorldMatrix(true, false)
      const ici = main.clone().add(bas)
      r.position.copy(r.parent ? r.parent.worldToLocal(ici) : ici)
      r.quaternion.copy(q).slerp(new Quaternion(), 0.8 * this.leve)
    }
    // Levée : la lumière part d'un peu plus haut (à côté de la tête, elle brûlait le visage), et la vitre luit plus fort.
    this.lumiere.gain = 1 + 0.8 * this.leve
    this.accroche.position.y = -0.22 + 0.5 * this.leve
    for (const m of this.vitres) m.emissiveIntensity = 0.35 + 0.9 * this.leve
    this.lumiere.suivre(t, dt)
  }
}
