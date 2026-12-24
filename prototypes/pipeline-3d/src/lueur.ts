// Une lueur douce qui bat (lot T1 du pont en trois voies, 21/12) : le petit appel violet au fond de la lucarne du
// moulin et l'encre brillante de l'enveloppe violette du grenier, même encre que les lettres mystérieuses. Commun au
// deuxième usage (né à deux endroits du même lot). C'est un appel du récit, jamais une réponse désignée : on ne la
// pose pas sur ce que l'enfant doit choisir (règle de Jérémie, 21/12).
// Un halo (sprite additif, dessiné au canvas) et, si on le demande, une petite lumière ponctuelle de la même couleur.
import { AdditiveBlending, CanvasTexture, Group, PointLight, Sprite, SpriteMaterial } from 'three'

let texture: CanvasTexture | null = null
/** Le halo rond et doux, blanc : une seule texture pour toutes les lueurs de la page. */
export function halo(): CanvasTexture {
  if (texture) return texture
  const c = document.createElement('canvas')
  c.width = c.height = 128
  const g = c.getContext('2d')!
  const d = g.createRadialGradient(64, 64, 0, 64, 64, 64)
  d.addColorStop(0, 'rgba(255,255,255,1)')
  d.addColorStop(0.25, 'rgba(255,255,255,0.55)')
  d.addColorStop(1, 'rgba(255,255,255,0)')
  g.fillStyle = d
  g.fillRect(0, 0, 128, 128)
  texture = new CanvasTexture(c)
  return texture
}

export class Lueur {
  readonly o = new Group()
  private readonly sprite: Sprite
  private readonly lumiere?: PointLight
  /** Allumée ou non (elle s'éteint et se rallume en douceur). */
  allumee = true
  private force = 1

  /** `taille` : le diamètre du halo (m) ; `lumiere` : la portée d'une petite lumière de la même couleur (0 : aucune). */
  constructor(couleur = '#B57BFF', taille = 0.25, lumiere = 0) {
    this.sprite = new Sprite(new SpriteMaterial({ map: halo(), color: couleur, blending: AdditiveBlending, transparent: true, depthWrite: false }))
    this.sprite.scale.setScalar(taille)
    this.o.add(this.sprite)
    if (lumiere > 0) {
      this.lumiere = new PointLight(couleur, 0.6, lumiere, 2)
      this.o.add(this.lumiere)
    }
  }

  /** À chaque image : elle bat lentement (une respiration de 2,5 s), et suit `allumee` en 0,5 s. */
  battre(t: number, dt = 1 / 60): void {
    this.force += ((this.allumee ? 1 : 0) - this.force) * Math.min(1, dt * 4)
    const b = 0.75 + 0.25 * Math.sin(t * 2.5)
    ;(this.sprite.material as SpriteMaterial).opacity = this.force * b
    this.o.visible = this.force > 0.01
    if (this.lumiere) this.lumiere.intensity = 0.6 * this.force * b
  }
}
