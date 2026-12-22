// Le tiroir du casier de tri de la poste, où Barnabé range sa vieille casquette : un cadre sombre dans le socle, une façade
// de bois clair, une grosse poignée de laiton, et un vrai creux où l'on voit ce qu'il contient. Le socle ne fait que 22 cm
// de fond : la caisse s'allonge à mesure qu'on tire (fermée, elle n'existe pas), rien ne ressort derrière le meuble.
// Repère : celui du casier (origine au sol, l'avant vers +z).
import { BoxGeometry, CylinderGeometry, Group, Mesh, MeshStandardMaterial, Vector3 } from 'three'

/** L'avant du socle (atelier/objets/casier_tri.py), la course, le milieu de la façade. */
const AVANT = 0.11, COURSE = 0.37, MILIEU = 0.225
const LARGE = 0.4, HAUT = 0.19, PAROI = 0.012, FOND = 0.145, BORD = 0.075

export class Tiroir {
  /** À accrocher au casier ; c'est aussi ce qui se touche. */
  readonly groupe = new Group()
  private readonly facade = new Group()
  private readonly caisse = new Group()
  /** De 0 (fermé) à 1 (ouvert), et où il va. */
  k = 0
  ouvert = 0

  constructor() {
    this.groupe.name = 'tiroir'
    const boite = (g: Group, l: number, h: number, p: number, couleur: string, x: number, y: number, z: number) => {
      const m = new Mesh(new BoxGeometry(l, h, p), new MeshStandardMaterial({ color: couleur, roughness: 0.85 }))
      m.position.set(x, y, z)
      m.castShadow = m.receiveShadow = true
      g.add(m)
      return m
    }
    // Le trou du meuble, qu'on voit au-dessus de la caisse une fois ouvert.
    boite(this.groupe, LARGE + 0.016, HAUT + 0.016, 0.004, '#2E1C11', 0, MILIEU, AVANT)
    boite(this.facade, LARGE, HAUT, 0.018, '#DDA868', 0, MILIEU, 0.009)
    boite(this.facade, LARGE - 0.05, HAUT - 0.05, 0.006, '#EBC084', 0, MILIEU, 0.02)
    const laiton = new MeshStandardMaterial({ color: '#E2B23C', roughness: 0.35, metalness: 0.45 })
    const barre = new Mesh(new CylinderGeometry(0.011, 0.011, 0.27, 14), laiton)
    barre.rotation.z = Math.PI / 2
    barre.position.set(0, MILIEU, 0.05)
    this.facade.add(barre)
    for (const s of [-1, 1]) {
      const pied = new Mesh(new CylinderGeometry(0.009, 0.013, 0.03, 12), laiton)
      pied.rotation.x = Math.PI / 2
      pied.position.set(s * 0.115, MILIEU, 0.036)
      this.facade.add(pied)
    }
    this.facade.traverse((o) => { o.castShadow = true })
    // La caisse, longue de 1 : étirée jusqu'à la façade.
    boite(this.caisse, LARGE - 0.02, 0.01, 1, '#8A5A36', 0, FOND - 0.005, 0.5)
    for (const s of [-1, 1]) boite(this.caisse, PAROI, BORD, 1, '#C48F56', s * (LARGE / 2 - PAROI), FOND + BORD / 2, 0.5)
    this.caisse.position.z = AVANT
    this.groupe.add(this.facade, this.caisse)
    this.image(0)
  }

  /** Une image : il va vers `ouvert`, doucement au départ et à l'arrivée. */
  image(dt: number): void {
    this.k += Math.sign(this.ouvert - this.k) * Math.min(Math.abs(this.ouvert - this.k), dt / 0.9)
    const z = this.course()
    this.facade.position.z = AVANT + 0.002 + z
    this.caisse.scale.z = Math.max(z, 1e-3)
    this.caisse.visible = z > 0.004
  }
  private course(): number { return COURSE * this.k * this.k * (3 - 2 * this.k) }

  /** Un point donné dans le repère du casier, dans le monde. */
  monde(x: number, y: number, z: number): Vector3 { return this.groupe.localToWorld(new Vector3(x, y, z)) }
  /** Le bout de la poignée, du côté `x` (il suit la façade). */
  poignee(x = 0.12): Vector3 { return this.monde(x, MILIEU, AVANT + 0.052 + this.course()) }
  /** Le milieu du fond de la caisse, là où se pose ce qu'il contient (il suit la façade). */
  fond(x = 0): Vector3 { return this.monde(x, FOND, AVANT + this.course() - COURSE / 2) }
  /** Assez tiré pour que ce qu'il contient se voie (avant, ce serait encore dans le meuble). */
  get montre(): boolean { return this.course() > 0.04 }
}
