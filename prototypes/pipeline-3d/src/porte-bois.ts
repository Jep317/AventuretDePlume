// La vieille porte de bois entre la galerie des grottes et le terrier de Mamie Bérénice (lot ED2, 24/12). La même porte se
// voit de deux lieux : elle s'ouvre pareil dans les deux (vers la galerie). Derrière elle, un bout de couloir qui tourne : on
// devine l'autre lieu à sa lueur (chaude vers le terrier, froide vers les grottes), sans le dessiner.
// Le couloir n'est éclairé par aucune lampe : sa lumière est peinte. Il ne coûte rien et ne change pas le lieu tant que la porte est
// fermée (il est alors caché).
import { MeshBasicMaterial, Vector3, type Mesh } from 'three'
import { galerie } from './grottes-relief'
import { ton } from './matieres'
import type { Objet } from './tableau'

/** Le couloir derrière la porte (étroit au départ, pour ne pas dépasser de l'encadrement), dans le repère de l'encadrement ; `vers` : 'terre' (derrière, -z) ou 'roche' (devant, +z). */
export function passage(vers: 'terre' | 'roche'): Mesh {
  const s = vers === 'terre' ? -1 : 1, lueur = vers === 'terre' ? ton('fleur', 1).multiplyScalar(0.9) : ton('eau', 2).multiplyScalar(0.55)
  const chemin = [[0, 0.02], [0, 0.5], [0.12, 1.0], [0.6, 1.5], [1.3, 1.75]].map(([x, z]) => new Vector3(x, 0, s * z))
  const m = galerie(chemin, (u) => 0.5 + 0.16 * Math.min(1, u / 0.3), {
    graine: 210, axe: 0.68,
    peindre: (c, P, y, nb) => {
      const loin = Math.min(1, Math.hypot(P.x, P.z) / 1.7)
      c.copy(ton(vers === 'terre' ? 'terre' : 'pierre', 0.4 + nb * 0.9 + (y < 0.1 ? -0.3 : 0))).multiplyScalar(0.12 + 0.5 * loin)
      c.lerp(lueur, 0.6 * loin * loin)
    },
  })
  m.material = new MeshBasicMaterial({ vertexColors: true, side: 2, fog: false })
  m.receiveShadow = false
  m.position.y = 0.02 // au-dessus du sol des deux lieux, qui passe un peu sous la porte
  return m
}

export interface PorteBois {
  /** 0 fermée, 1 grande ouverte ; elle y va en douceur (`net` : tout de suite, quand on arrive et qu'elle est déjà ouverte). */
  ouvrir(k: number, net?: boolean): void
  /** Où elle en est (0 à 1). */
  readonly k: number
  image(dt: number): void
}

/** `cadre` : l'objet grottes_porte_cadre, `battant` : grottes_porte_battant accroché à ses gonds (scene/*.decor.json). */
export function porteBois(cadre: Objet, battant: Objet, couloir: Mesh): PorteBois {
  cadre.racine.add(couloir)
  let k = 0, vise = 0
  const poser = () => {
    battant.racine.rotation.y = -1.75 * k * k * (3 - 2 * k)
    couloir.visible = k > 0
  }
  poser()
  return {
    ouvrir(v, net) { vise = Math.min(1, Math.max(0, v)); if (net) { k = vise; poser() } },
    get k() { return k },
    image(dt) {
      if (k === vise) return
      k += Math.sign(vise - k) * Math.min(Math.abs(vise - k), dt / 1.4)
      poser()
    },
  }
}
