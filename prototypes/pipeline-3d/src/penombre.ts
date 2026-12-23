// Un lieu sombre et la lumière qui accompagne (lot RG des grottes, 21/12). Né au grenier du moulin (lot T1 : la
// pénombre d'un grenier, le jour qui entre par la lucarne), commun au deuxième usage (la galerie des grottes : il fait
// noir, une petite lumière chaude suit Plume ; plus tard, la nuit de tempête, la cave…).
//   - `Penombre` : baisse les lumières communes du rendu (src/rendu.ts) d'un lieu, change le fond, pose une brume de la
//     couleur du noir ; `mettre(false)` rend tout comme avant (une page à plusieurs lieux passe de l'un à l'autre) ;
//   - `Accompagne` : une lumière ponctuelle chaude qui suit quelqu'un (Plume, ou la main qui la porte), qui vacille
//     un peu comme une flamme et qu'on allume ou éteint en douceur. Qui la porte (Mamie, un compagnon, une lanterne)
//     est l'affaire de la scène : ici seulement la lumière.
import { Color, Fog, PointLight, Vector3, type Object3D } from 'three'
import type { Rendu } from './rendu'

export interface OptionsPenombre {
  /** Le fond (et la brume) : '#2E241C' un grenier, '#050407' une galerie. */
  fond: string
  /** Ce qu'il reste du soleil (lumières directionnelles) et du reste (ciel, ambiance) : 1 rien ne change. */
  soleil: number
  reste: number
  /** La brume : [début, fin] en mètres (rien : pas de brume). Dans le noir, le fond se perd à quelques mètres. */
  brume?: [number, number]
}

type Lumiere = Object3D & { isLight?: boolean; isDirectionalLight?: boolean; intensity: number }

export class Penombre {
  private avant: { fond: unknown; brume: unknown; forces: Map<Lumiere, number> } | null = null
  constructor(readonly R: Rendu, readonly o: OptionsPenombre) {}

  /** Assombrit le lieu (`true`) ou rend la lumière d'avant (`false`). Seules les lumières déjà là sont touchées. */
  mettre(oui: boolean): void {
    const m = this.R.monde
    if (oui && !this.avant) {
      const forces = new Map<Lumiere, number>()
      m.traverse((x) => {
        const l = x as Lumiere
        if (l.isLight && l.parent === m) { forces.set(l, l.intensity); l.intensity *= l.isDirectionalLight ? this.o.soleil : this.o.reste }
      })
      this.avant = { fond: m.background, brume: m.fog, forces }
      m.background = new Color(this.o.fond)
      m.fog = this.o.brume ? new Fog(this.o.fond, ...this.o.brume) : null
    } else if (!oui && this.avant) {
      for (const [l, f] of this.avant.forces) l.intensity = f
      m.background = this.avant.fond as Color
      m.fog = this.avant.brume as Fog | null
      this.avant = null
    }
  }
}

/** Une lumière chaude qui suit `cible` (au-dessus et un peu devant), vacille et s'allume en douceur. */
export class Accompagne {
  readonly lumiere: PointLight
  allumee = true
  /** Combien de fois plus forte (1 : comme d'habitude) ; la lanterne qu'on lève éclaire plus et plus loin. */
  gain = 1
  private force = 1
  private premier = true
  private readonly p = new Vector3()
  constructor(public cible: Object3D | null, readonly o: { couleur?: string; force?: number; portee?: number; decale?: [number, number, number] } = {}) {
    this.lumiere = new PointLight(o.couleur ?? '#FFC879', 0, o.portee ?? 6.5, 1.4)
    this.lumiere.castShadow = false
  }

  /** À chaque image : suit la cible (en douceur), vacille un peu. */
  suivre(t: number, dt = 1 / 60): void {
    this.force += ((this.allumee ? 1 : 0) - this.force) * Math.min(1, dt * 3)
    const c = this.cible
    if (c) {
      c.updateWorldMatrix(true, false)
      const [dx, dy, dz] = this.o.decale ?? [0.15, 1.15, 0.25]
      this.p.set(dx, dy, dz).applyMatrix4(c.matrixWorld)
      if (this.premier) this.lumiere.position.copy(this.p)
      else this.lumiere.position.lerp(this.p, Math.min(1, dt * 6))
      this.premier = false
    }
    const v = 0.9 + 0.06 * Math.sin(t * 11.3) + 0.04 * Math.sin(t * 23.7 + 1.3)
    this.lumiere.intensity = (this.o.force ?? 16) * this.force * v * this.gain
    this.lumiere.distance = (this.o.portee ?? 6.5) * (1 + (this.gain - 1) * 0.35)
  }
}
