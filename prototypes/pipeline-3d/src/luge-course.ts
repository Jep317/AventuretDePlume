// La descente en luge (22/12, Jérémie : « l'enfant touche à gauche ou à droite pour éviter les bosses »), la course seule :
// où est la luge, où sont les bosses, ce qui arrive. Aucun dessin ici (src/luge-monde.ts), pour que les tests la jouent.
//   - trois couloirs (-1 gauche, 0 milieu, 1 droite) ; toucher un côté fait glisser d'un couloir ;
//   - chaque rangée de bosses laisse toujours au moins un couloir libre, à un couloir au plus du passage d'avant ;
//   - toucher une bosse n'est jamais une faute : la luge saute, ralentit un peu, et repart. On arrive toujours ;
//   - devant la toute première bosse, le temps s'étire (l'enfant comprend, puis touche) ; s'il ne fait rien, on repart ;
//   - à la fin de la neige, un tremplin : la luge s'envole par-dessus le ruisseau.
import { doux } from './relief'

export type Couloir = -1 | 0 | 1
/** La longueur de la descente (m, comptés vers le bas), la largeur d'un couloir. */
export const LONGUEUR = 340, COULOIR = 1.45
/** Le ruisseau, le tremplin qui l'enjambe : où l'on décolle, où l'on se pose. */
export const RUISSEAU = 236, TREMPLIN = { de: 230, a: 244, haut: 2.1 }

/** Les bosses : [où (m), les couloirs pris]. */
export const RANGEES: [number, Couloir[]][] = [
  [34, [0]], [56, [-1, 1]], [74, [0]], [92, [-1, 0]], [110, [1]], [126, [0, 1]], [142, [-1, 0]], [158, [-1, 1]],
  [173, [0, 1]], [188, [-1, 0]], [203, [1, -1]],
  [262, [0]], [277, [-1, 0]], [291, [-1, 1]], [305, [0, 1]],
]
/** Où l'on est assez près de la première bosse pour que le temps s'étire. */
const ESSAI = RANGEES[0][0] - 13
const PRES = 0.55

export type Evenement = { quoi: 'bosse'; u: number; couloir: Couloir } | { quoi: 'envol' } | { quoi: 'pose' } | { quoi: 'arrivee' } | { quoi: 'relance' }

export class Course {
  /** Le chemin parcouru (m), la vitesse (m/s), l'écart au milieu de la piste (m, + à droite) et sa vitesse. */
  u = 0
  v = 1.2
  ecart = 0
  derive = 0
  couloir: Couloir = 0
  /** En l'air : 0 au sol, sinon la hauteur au-dessus de la piste (petits sauts des bosses). */
  saut = 0
  /** Le grand saut : de 0 (décollage) à 1 (posée) ; null hors du tremplin. */
  envol: number | null = null
  bosses = 0
  touches = 0
  finie = false
  private tSaut = -1
  private etire = 0
  private suite = 0
  private passees = 0

  /** L'enfant touche à gauche (-1) ou à droite (1). */
  toucher(cote: -1 | 1): void {
    if (this.finie) return
    this.touches++
    this.suite = 0
    this.couloir = Math.max(-1, Math.min(1, this.couloir + cote)) as Couloir
  }

  /** Le temps s'étire devant la première bosse, tant que l'enfant n'a rien touché (4 secondes au plus). */
  get auRalenti(): boolean { return this.touches === 0 && this.u > ESSAI && this.u < RANGEES[0][0] - 3 && this.etire < 4 }

  avancer(dtVrai: number): Evenement[] {
    const out: Evenement[] = []
    // par petits pas : la même course sur une machine lente
    for (let reste = Math.min(dtVrai, 1); reste > 1e-6 && !this.finie; reste -= 1 / 60) this.pas(Math.min(reste, 1 / 60), out)
    return out
  }

  private pas(dtVrai: number, out: Evenement[]): void {
    let dt = dtVrai
    if (this.auRalenti) { this.etire += dtVrai; dt *= 0.2 }
    if (this.envol !== null) dt *= 0.72                              // le grand saut se savoure
    const vise = (5.6 + 2.6 * doux(20, 200, this.u)) * (1 - 0.93 * doux(LONGUEUR - 18, LONGUEUR, this.u))
    this.v += (vise - this.v) * Math.min(1, dt * (this.v > vise ? 1.6 : 0.9))
    const avant = this.u
    this.u += this.v * dt
    // vers le milieu du couloir, sans dépasser (ressort amorti)
    const k = 8.5
    this.derive += ((this.couloir * COULOIR - this.ecart) * k * k - 2 * k * this.derive) * dt
    this.ecart += this.derive * dt
    if (this.tSaut >= 0) {
      this.tSaut += dt / 0.55
      this.saut = this.tSaut >= 1 ? 0 : 4 * 0.42 * this.tSaut * (1 - this.tSaut)
      if (this.tSaut >= 1) this.tSaut = -1
    }
    for (; this.passees < RANGEES.length && RANGEES[this.passees][0] <= this.u; this.passees++) {
      const [u, pris] = RANGEES[this.passees]
      const c = pris.find((x) => Math.abs(x * COULOIR - this.ecart) < PRES * COULOIR)
      if (c === undefined) continue
      this.bosses++
      this.tSaut = 0
      this.v *= 0.72
      out.push({ quoi: 'bosse', u, couloir: c })
      // trois bosses depuis le dernier toucher : on redit comment faire
      if (++this.suite === 3) { this.suite = 0; out.push({ quoi: 'relance' }) }
    }
    if (avant < TREMPLIN.de && this.u >= TREMPLIN.de) out.push({ quoi: 'envol' })
    this.envol = this.u >= TREMPLIN.de && this.u < TREMPLIN.a ? (this.u - TREMPLIN.de) / (TREMPLIN.a - TREMPLIN.de) : null
    if (avant < TREMPLIN.a && this.u >= TREMPLIN.a) out.push({ quoi: 'pose' })
    if (this.u >= LONGUEUR - 0.6) { this.finie = true; out.push({ quoi: 'arrivee' }) }
  }
}
