// La patte violette (chapitre du mystère, lot ED3) : un bras seul sort de la fente de la planche, cherche, revient avec une
// lettre, la pose, la tapote et s'en va. C'est le vrai bras de Mamie Bérénice (modele/berenice, image « encre » : les doigts
// violets), dont on ne garde que les triangles du bras droit ; le reste du corps n'existe pas : personne ne peut la
// reconnaître, même en regardant sous la planche.
import { BufferAttribute, Quaternion, Vector3 } from 'three'
import { entre } from './gestes'
import type { Personnage } from './personnage'
import type { Objet } from './tableau'

const DU_BRAS = /^(foreArmR|handR|finger\d[ab]R|thumbR)$/, EPAULE = 'upperArmR'

/** Ne garde que le bras droit du personnage. À faire une fois ; le personnage ne sert plus qu'à cela. */
export function brasSeul(b: Personnage): void {
  const g = b.peau.geometry, i0 = g.index!, os = b.peau.skeleton.bones.map((x) => x.name)
  const j = g.getAttribute('skinIndex'), w = g.getAttribute('skinWeight')
  const garde = new Uint8Array(j.count)
  for (let v = 0; v < j.count; v++) {
    let s = 0
    for (let c = 0; c < 4; c++) { const nom = os[j.getComponent(v, c)]; if (DU_BRAS.test(nom) || nom === EPAULE) s += w.getComponent(v, c) }
    garde[v] = s > 0.6 ? 1 : 0
  }
  const out: number[] = []
  for (let k = 0; k < i0.count; k += 3) { const t = [i0.getX(k), i0.getX(k + 1), i0.getX(k + 2)]; if (t.every((v) => garde[v])) out.push(...t) }
  b.peau.geometry = g.clone()
  b.peau.geometry.setIndex(new BufferAttribute(j.count > 65535 ? new Uint32Array(out) : new Uint16Array(out), 1))
  b.peau.frustumCulled = false
}

/** Ce que la page entend et montre : `gratte`, `glisse`, `pose`, `tapote`, `rentre`, à l'instant dit (secondes). */
export const MOMENTS = { gratte: 0.4, glisse: 3.1, pose: 4.5, tapote: 5.3, rentre: 6.3 } as const
export const DUREE = 7.4
/** De combien la main avance sur la lettre qu'elle fait glisser. */
const PRISE = 0.03

export class PatteQuiSort {
  /** La lettre : sa demi-longueur, son épaisseur. */
  private readonly demi: number
  private readonly epais: number
  private readonly cote: Vector3
  private readonly vers: Vector3

  /**
   * `bord` : le milieu du bord libre de la planche, au niveau du sol ; `vers` : le sens où sort le bras (hors du trou) ;
   * `pose` : où la lettre finit, au sol. La lettre a une prise « gauche » (lettre_violette).
   */
  constructor(readonly b: Personnage, readonly lettre: Objet, readonly o: { bord: Vector3; vers: Vector3; pose: Vector3; fente?: number }) {
    brasSeul(b)
    this.vers = o.vers.clone().setY(0).normalize()
    this.cote = new Vector3(0, 1, 0).cross(this.vers)
    const p = lettre.fiche.prises.find((x) => x.nom === 'gauche')!
    this.demi = Math.abs(p.centre[0]) * lettre.echelle
    this.epais = (p.epaisseur ?? 0.004) * lettre.echelle
    b.racine.rotation.set(0, Math.atan2(this.vers.x, this.vers.z), 0)
    lettre.racine.visible = false
    b.racine.visible = false
  }

  /** Le corps (invisible) sous la planche : son épaule droite `recul` derrière le bord et `sous` sous le sol. */
  private epauleEn(recul: number, sous: number): void {
    const { b } = this, e = b.racine.scale.x
    b.mouvoir(0, [])
    const f = b.fiche.bras.R.epaule
    const p = this.o.bord.clone().addScaledVector(this.vers, -recul)
    b.racine.position.copy(p).sub(new Vector3(f[0], 0, f[2]).multiplyScalar(e).applyQuaternion(b.racine.quaternion))
    b.racine.position.y = this.o.bord.y - sous - f[1] * e
    b.racine.updateMatrixWorld(true)
  }

  /** L'image à l'instant `t` ; rend `fini`. */
  image(t: number): boolean {
    const { b, o, vers, cote } = this
    const la = t > 0 && t < DUREE
    b.racine.visible = la
    if (t < 3.05) this.lettre.racine.visible = false
    if (!la) { if (t >= DUREE) this.poserLettre(); return t >= DUREE }
    const dehors = o.pose.clone().sub(o.bord).dot(vers) - this.demi + PRISE            // jusqu'où va la main pour poser
    const lateral = o.pose.clone().sub(o.bord).dot(cote)
    // De combien la main dépasse le bord : les doigts d'abord, puis elle fouille ; elle rentre ; elle revient avec la lettre.
    const cherche = entre(t, 0.2, 0.9) * 0.35 + entre(t, 1.0, 1.6) * 0.45
    const retire = entre(t, 2.4, 3.0), porte = entre(t, 3.1, 4.4), rentre = entre(t, MOMENTS.rentre, 7.2)
    const long = 0.16
    const sort = t < 3.05 ? -long + (long + 0.09) * cherche / 0.8 * (1 - retire) : -long + (long + dehors) * porte * (1 - rentre)
    const balaye = t < 3 ? 0.055 * Math.sin((t - 1) * 4.2) * entre(t, 1.0, 1.4) * (1 - retire) : lateral * Math.max(porte, 0)
    const tient = t >= 3.05 && t < 4.95
    const tape = t > 5.1 && t < 6.2 ? Math.abs(Math.sin((t - 5.1) * Math.PI * 1.8)) : 0
    const sol = o.bord.y + (o.fente ?? 0)
    const leve = tient ? 0.014 * (1 - entre(t, 4.1, 4.4)) + o.pose.y - sol : 0.02 + 0.03 * entre(t, 4.95, 5.2) * (1 - rentre) * (t > 4.95 ? tape : 1)
    // L'épaule en retrait du bord : le bras tendu passe par-dessus, sans entrer dans la paroi du trou ; plié, elle s'enfonce,
    // sinon le coude passerait à travers la planche.
    const tendu = Math.min(1, Math.max(0, (sort + long) / (long + dehors)))
    this.epauleEn(0.07 + 0.06 * (1 - Math.min(1, Math.max(0, sort + long) / 0.2)), 0.035 + 0.16 * (1 - tendu))
    const main = o.bord.clone().addScaledVector(vers, sort + (t > 4.95 ? 0.05 * entre(t, 4.95, 5.25) : 0)).addScaledVector(cote, balaye)
    main.y = sol + leve + (tient ? this.epais : 0)
    const V = (x: number, y: number, z: number) => new Vector3(x, y, z)             // repère du corps : +z = vers la pièce
    const pole = V(-0.35, 1, -0.1).normalize()                                      // le coude monte : il passe la fente
    // À plat, la paume vers le sol, les doigts qui remuent ; quand elle apporte la lettre, les doigts restent dessus, sans
    // bouger, et la font glisser (le pouce dessous) jusqu'à sa place.
    const c = b.duMonde(main.clone()), m = b.fiche.mains.R
    c.y += m.demiEpaisseur + 0.004
    const cherche_ = t < 3 ? 1 : 0
    b.poserMain('R', c, b.repereMain(V(cherche_ * 0.12 * Math.sin(t * 4.2), -0.1 - 0.25 * cherche_ * (1 - cherche), 1), V(0, -1, -0.1)), pole, false)
    const bouge = (i: number) => (tient ? 0.12 : 0.18 + 0.16 * Math.sin(t * 9 + i * 1.3) * (cherche_ ? 1 : 0.25))
    b.fermer('R', { doigts: [0, 1, 2].map(bouge), pouce: tient ? 0.6 : 0.2 })
    b.racine.updateMatrixWorld(true)
    if (tient) {
      this.lettre.racine.visible = true
      this.lettre.racine.position.copy(main).addScaledVector(vers, this.demi - PRISE).setY(sol + leve)
      this.lettre.racine.quaternion.copy(this.tourLettre())
    } else if (t >= 4.95) this.poserLettre()
    return false
  }

  /** La lettre se lit depuis la pièce : son bas vers celui qui regarde. */
  private tourLettre(): Quaternion {
    return new Quaternion().setFromUnitVectors(new Vector3(-1, 0, 0), this.vers)
  }

  private poserLettre(): void {
    this.lettre.racine.visible = true
    this.lettre.racine.position.copy(this.o.pose)
    this.lettre.racine.quaternion.copy(this.tourLettre())
  }
}
