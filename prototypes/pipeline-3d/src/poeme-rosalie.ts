// Porter à Rosalie le poème de Pépin (chapitre « Qui écrit en violet ? », lot JE5) : le jour devant la boulangerie, le soir
// sur la place. Le moteur dit chaque pas (`porter-le-poeme.sans-nom`, `.signe`, src/adventure/histoire/mystere.ts) ; ici, ce
// que l'image en montre : le papier bleu passe des ailes de Plume aux pattes de Rosalie, elle le lit, puis le serre contre
// son cœur (sans nom) ou saute de joie (signé). La page hôte (src/tournee.ts, `visiter`) prête la voix, la caméra, la partie.
import { Matrix4, Vector3, type Group } from 'three'
import type { Vue } from './camera'
import { mainVers } from './deux-mains'
import { entre } from './gestes'
import type { Volants } from './objets-volants'
import type { Personnage } from './personnage'
import type { Hote } from './visites-enquete'

/** Le moment, et l'objet de la sacoche qu'il demande. */
export const POEMES: Record<string, string> = { 'porter-le-poeme.sans-nom': 'poeme-bleu', 'porter-le-poeme.signe': 'poeme-signe' }
export interface Ici {
  papier: Group
  volants: Volants
  /** D'où l'on regarde, et où Plume se tient. */
  vue: Vue
  plume: [number, number]
  /** Au loin, dans les arbres, la flûte (vrai), puis plus rien. */
  flute(oui: boolean): void
}
const TAILLE = 2.1, LARGE = 0.1 * TAILLE

export class PoemeDeRosalie {
  private rosalie: Personnage | null = null
  private papier: Group | null = null
  /** Elle le tient (0 à 1), elle le serre contre elle (0 à 1). */
  private tient = 0
  private serre = 0
  private pose = false
  private lit = false
  private vise = { tient: 0, serre: 0 }

  async jouer(h: Hote, i: Ici): Promise<void> {
    const signe = h.attente()!.moment.id.endsWith('.signe'), g = h.gens('rosalie')!
    const b = (this.rosalie = g.b), sol = b.racine.position
    void h.cam.aller(i.vue, 1.4)
    await h.venir(i.plume, [sol.x, sol.z])
    // Le papier sort de la sacoche de Plume et va dans les pattes de Rosalie.
    const p = (this.papier = i.papier)
    p.scale.setScalar(TAILLE * 0.5)
    b.racine.parent!.add(p)
    p.position.copy(p.parent!.worldToLocal(h.plume.versMonde(h.plume.position('chest')).add(new Vector3(0, 0.1, 0))))
    this.vise.tient = 1
    const vers = p.parent!.worldToLocal(b.racine.localToWorld(this.centre()))
    await i.volants.voler(p, vers, 0.8, 0.2, TAILLE)
    this.pose = this.lit = true
    await h.attendre(2.2)
    this.lit = false                            // elle a lu : elle relève les yeux
    h.avancer('donne')
    if (signe) { void g.vie.jouer('joie'); await h.attendre(1.2) }
    else { this.vise.serre = 1; await h.attendre(1.0) }
    for (let w = h.attente(); w; w = h.attente()) {
      if (w.pas.t === 'dit') await h.dire(w.pas.qui, w.pas.texte)
      else if (w.pas.t === 'temps') { i.flute(true); await h.attendre(4.5); i.flute(false) }
      h.avancer()
    }
    this.vise = { tient: 0, serre: 0 }
    await h.attendre(0.5)
    this.ranger()
  }
  /** Le papier s'en va (elle le garde dans son tablier) ; la page recommence, ou l'on quitte le lieu : tout revient. */
  ranger(): void {
    this.papier?.removeFromParent()
    this.papier = null
    this.pose = this.lit = false
    this.tient = this.serre = 0
    this.vise = { tient: 0, serre: 0 }
  }
  /** Le milieu de la feuille, dans le repère de Rosalie : devant elle pour lire, puis sur son cœur. */
  private centre(): Vector3 { return new Vector3(0, 0.8, 0.42).lerp(new Vector3(0, 0.78, 0.31), entre(this.serre, 0, 1)) }

  /** Où elle regarde : la feuille, tant qu'elle lit. */
  regarde(): Vector3 | null { return this.rosalie && this.lit ? this.rosalie.racine.localToWorld(this.centre()) : null }

  /** Après les personnages : la feuille, et ses deux pattes. */
  apres(dt: number): void {
    const b = this.rosalie, p = this.papier
    if (!b || !p) return
    for (const k of ['tient', 'serre'] as const) this[k] += Math.sign(this.vise[k] - this[k]) * Math.min(Math.abs(this.vise[k] - this[k]), dt / 0.6)
    const r = b.racine, c = this.centre(), s = entre(this.serre, 0, 1)
    if (this.pose) {
      // La face écrite vers elle ; contre son cœur, la feuille se redresse.
      const face = new Vector3(0, 0.55 * (1 - s) + 0.15 * s, -1).normalize(), droite = new Vector3(-1, 0, 0)
      const bas = droite.clone().cross(face)
      p.position.copy(c.clone().applyMatrix4(r.matrix))
      p.quaternion.setFromRotationMatrix(new Matrix4().makeBasis(droite, face, bas)).premultiply(r.quaternion)
    }
    const ici = (x: number, y: number, z: number) => r.localToWorld(new Vector3(x, y, z))
    for (const [cote, x] of [['L', 1], ['R', -1]] as const) {
      const lire = ici(c.x + x * (LARGE / 2 + 0.01), c.y - 0.03, c.z), coeur = ici(c.x + x * 0.085, c.y - 0.07, c.z + 0.02)
      mainVers(b, cote, lire.lerp(coeur, s), new Vector3(-x * (1 - s), 0, -s - 0.01).normalize(), new Vector3(-x * 0.7 * s, 0.6 + 0.2 * s, 0.7 * (1 - s)).normalize(), this.tient)
    }
  }
}
