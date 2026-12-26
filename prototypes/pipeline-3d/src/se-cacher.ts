// Se cacher pour guetter (chapitre du mystère, lot ED3 : la nuit de guet à la poste). Trois cachettes, pour Plume et toutes
// les mascottes : derrière un gros sac, derrière le comptoir, derrière la porte. `k` : caché (0 à 1) ; `guette` : la tête
// sort un peu pour regarder (0 à 1). La page place le personnage ; ici, seulement comment il se tient.
//   vivre(b, vie, { …, plus: cache.couches(k, guette) }) puis cache.image(k, guette)
import { Vector3 } from 'three'
import { mainVers } from './deux-mains'
import type { Couche, Personnage } from './personnage'

export type Cachette = 'sac' | 'comptoir' | 'porte'
const X = new Vector3(1, 0, 0), Z = new Vector3(0, 0, 1)

// bas : accroupi (à couvert, en guettant) ; penche : le buste en avant ; cote : la tête et le buste sur le côté en guettant.
const TENUES: Record<Cachette, { bas: [number, number]; penche: [number, number]; cote: number }> = {
  sac: { bas: [1, 0.7], penche: [0.5, 0.15], cote: 0.24 },
  comptoir: { bas: [0.95, 0.4], penche: [0.1, 0.12], cote: 0 },
  porte: { bas: [0.12, 0.08], penche: [0, 0.1], cote: 0.42 },
}

export class SeCacher {
  /** `sens` : du côté où la tête sort (1 : sa gauche, -1 : sa droite). */
  constructor(readonly b: Personnage, readonly ou: Cachette, readonly sens: 1 | -1 = 1) {}

  couches(k: number, guette: number): Couche[] {
    const p = TENUES[this.ou], de = (x: [number, number]) => k * (x[0] + (x[1] - x[0]) * guette)
    return [{ nom: 'accroupir', u: de(p.bas) }, { nom: 'pencher', u: de(p.penche) }].filter((c) => c.u > 0.001)
  }

  /** Après vivre() : la tête rentrée dans les épaules à couvert, sortie sur le côté pour guetter. */
  image(k: number, guette: number): void {
    const { b } = this, cote = -this.sens * k * guette * TENUES[this.ou].cote
    if (this.ou === 'porte') {            // debout, tout le corps passe un peu d'un pied sur l'autre
      b.decalerBassin(new Vector3(this.sens * k * guette * 0.09 * b.fiche.taille, 0, 0))
      b.poserPieds()
    }
    b.ajouter('head', X, k * (1 - guette) * 0.2)
    b.ajouter('chest', Z, cote * 0.7)
    b.ajouter('head', Z, cote * 0.5)
    b.racine.updateMatrixWorld(true)
    // Les mains ramenées devant soi : rien ne dépasse de la cachette.
    const r = Math.max(...(b.fiche.ancres.corps.rayons ?? [0.2]))
    for (const [c, s] of [['L', 1], ['R', -1]] as const) {
      const p = b.position('chest').add(new Vector3(s * r * 0.5, r * 0.1, r * 1.3))
      mainVers(b, c, b.versMonde(p), new Vector3(-s * 0.3, -0.35, -1), new Vector3(-s * 0.5, 0.8, 0), k * 0.95)
    }
  }
}
