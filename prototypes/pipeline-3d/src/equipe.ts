// L'équipe d'une veille (lot CR3, 22/12 ; critique : « une fois posés, on ne voit pas les aides »). Ceux que l'enfant a
// posés sur un lieu du plan y sont à l'image quand Plume arrive : debout à des places fixes, vivants (repos, regard,
// clin d'œil), sous une lampe chaude qui les éclaire dans la nuit ; celui qui parle remue le bec et fait un petit geste.
// Commun aux trois lieux de la nuit (ponton, boulangerie, barrage) dès le départ : c'est le même besoin trois fois.
// Les modèles ne sont lus qu'à la demande (seulement ceux qui sont posés là) : une page ne paie pas cinq personnages
// pour rien, et un téléphone ne garde pas quinze peaux en mémoire.
// Rien ici ne connaît l'histoire : la page donne des noms de modèles et des places.
import { boucheEnCours } from './bouche'
import { MeshStandardMaterial, PointLight, Vector3 } from 'three'
import { Personnage, type Fiche } from './personnage'
import type { Rendu } from './rendu'
import type { Ressources } from './tableau'
import { Vivant, vivre } from './vie'

/** Une place : un point du sol (monde, x z), tourné de `lacet` (0 : il regarde vers +z). */
export interface PlaceEquipe { en: [number, number]; lacet: number }

export class Equipe {
  private readonly gens = new Map<string, { b: Personnage; vie: Vivant; debut: number }>()
  private ici: string[] = []
  private horloge = 0
  /** La lampe de l'équipe : allumée quand il y a quelqu'un, la nuit. */
  readonly lampe: PointLight
  /** Celui qui parle (nom de modèle), ou null. */
  private parleur: string | null = null
  nuit = true

  /**
   * `places` : dans l'ordre où on les remplit. `sol` : la hauteur du sol sous une place (un ponton, une berge).
   * `regard` : ce que l'équipe regarde quand personne ne parle (Plume, la tâche). `peau` : une autre image pour un
   * modèle (chemin dans modele/), si la page en a une.
   */
  constructor(private readonly R: Rendu, private readonly res: Ressources, private readonly png: (chemin: string) => string, private readonly places: PlaceEquipe[],
    private readonly o: { lampe: [number, number, number]; force?: number; portee?: number; sol?: (x: number, z: number) => number; regard: () => Vector3; peau?: Record<string, string> }) {
    this.lampe = new PointLight('#FFD9A0', 0, o.portee ?? 6, 1.4)
    this.lampe.position.set(...o.lampe)
    R.monde.add(this.lampe)
  }

  /** Qui est là (noms de modèles, dans l'ordre des places). Tenu quand chacun est lu, habillé et à sa place. */
  async montrer(noms: string[]): Promise<void> {
    const ici = noms.slice(0, this.places.length)
    for (const nom of ici) {
      if (this.gens.has(nom)) continue
      const fiche = (await this.res.fiche(`${nom}/${nom}.json`)) as Fiche
      const b = await Personnage.lire(await this.res.glb(`${nom}/${nom}.glb`), fiche)
      b.peau.material = new MeshStandardMaterial({ map: await this.R.image(this.png(this.o.peau?.[nom] ?? `${nom}/${fiche.images['']}`)), roughness: 0.82 })
      b.peau.castShadow = b.peau.receiveShadow = true
      this.R.monde.add(b.racine)
      // Chacun son rythme (la graine vient de son nom) ; pas de gag pendant une veille.
      this.gens.set(nom, { b, vie: new Vivant(b, { graine: 3 + [...nom].reduce((s, c) => s + c.charCodeAt(0), 0) % 40, repertoire: [], calme: 99 }), debut: this.horloge })
    }
    this.ici = ici                                  // seulement une fois tous lus : `image` ne joue que ceux qui sont là
    for (const [nom, g] of this.gens) {
      const k = ici.indexOf(nom)
      g.b.racine.visible = k >= 0
      if (k < 0) continue
      const p = this.places[k]
      g.b.racine.position.set(p.en[0], this.o.sol?.(p.en[0], p.en[1]) ?? 0, p.en[1])
      g.b.racine.rotation.y = p.lacet
      g.b.racine.updateMatrixWorld(true)
    }
    this.eclairer()
  }
  private eclairer(): void { this.lampe.intensity = this.nuit && this.ici.length ? this.o.force ?? 2.4 : 0 }
  /** Nuit ou matin : au matin, chacun est rentré chez soi. */
  regler(nuit: boolean): void {
    this.nuit = nuit
    if (!nuit) { this.ici = []; for (const g of this.gens.values()) g.b.racine.visible = false }
    this.eclairer()
  }
  /** Qui parle (nom de modèle ; null : personne). Rend vrai si c'est quelqu'un de l'équipe. */
  parle(qui: string | null): boolean {
    this.parleur = qui && this.ici.includes(qui) ? qui : null
    if (this.parleur) void this.gens.get(this.parleur)!.vie.jouer('oui', 0.5)
    return !!this.parleur
  }
  /** La tête de quelqu'un de l'équipe (monde), pour que les autres le regardent. */
  tete(nom: string): Vector3 | null {
    const g = this.gens.get(nom)
    return g && this.ici.includes(nom) ? g.b.versMonde(g.b.position('head')) : null
  }
  /** Le personnage lui-même, pour une page qui lui fait faire la tâche (Hector et le volet) ; null s'il n'est pas là. */
  perso(nom: string): Personnage | null { return this.ici.includes(nom) ? this.gens.get(nom)!.b : null }
  get presents(): string[] { return [...this.ici] }

  /** Une image : chacun vit à sa place ; on écoute celui qui parle. */
  image(t: number, dt: number): void {
    this.horloge = t
    if (!this.ici.length) return
    const vers = (this.parleur && this.tete(this.parleur)) || null
    for (const nom of this.ici) {
      const g = this.gens.get(nom)!
      g.vie.image(dt)
      const parle = nom === this.parleur
      vivre(g.b, g.vie, { t, regard: parle || !vers ? this.o.regard() : vers, ecoute: !parle && !!vers, humeur: { content: 0.25 }, bouche: parle ? boucheEnCours() : 0 })
    }
  }
}
