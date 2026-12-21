// Tenir (`tenir`) : un personnage garde une main posée sur une prise `paume` d'un meuble (la barre du bateau)
// pendant que tout le monde, lui compris, joue ses mouvements de la bibliothèque, se regarde et parle. C'est le
// geste d'une scène de dialogue où quelqu'un tient quelque chose de fixe : rien n'y est propre à la scène.
// Premier usage : Ondine à la barre, Plume sur le pont (scene/ondine-barre.json).
//
// Ce qui est contrôlé : la main sur la prise (la paume par-dessus, les doigts refermés autour sans y entrer,
// `fermeturePour`), l'autre bras et le corps qui bougent pendant ce temps (montrer, saluer…), les autres
// personnages, avec la peau entière contre le meuble.
import { Vector3 } from 'three'
import { entre, type Geste, type ImageGeste } from './gestes'
import { Personnage, type Cote, type Fermeture } from './personnage'
import type { Objet, Tableau } from './tableau'

type Joue = { nom: string; de: number; a?: number }[]

export class Tenir implements Geste {
  readonly duree: number
  readonly acteurs: string[]
  readonly b: Personnage
  readonly c: Cote
  readonly meuble: Objet
  private paume!: Vector3            // où vient le milieu de la paume (repère du personnage)
  private repere!: ReturnType<Personnage['repereMain']>
  private pole!: Vector3
  private fermeture!: Fermeture
  choix!: { prise: string; fermeture: Fermeture; portee: number }

  constructor(readonly tableau: Tableau) {
    const g = tableau.def.geste!
    this.duree = g.duree ?? 8
    this.acteurs = [...tableau.persos.keys()]
    this.b = tableau.persos.get(g.qui)!
    this.c = g.main
    this.meuble = tableau.meubles.get(g.objet)!
    this.regler()
  }

  /** La main sur la prise : la paume par-dessus, les doigts vers l'avant et un peu vers le dehors. */
  regler(): void {
    const b = this.b
    const c = this.c
    const s = c === 'L' ? 1 : -1
    const f = this.meuble.fiche.prises.find((p) => p.genre === 'paume')!
    const pm = this.meuble.priseMonde(f.nom)
    const r = (f.rayon ?? 0.02) * this.meuble.echelle
    const m = b.fiche.mains[c]
    const jeu = this.tableau.def.jeu
    const centre = b.duMonde(pm.centre.clone())
    const n = new Vector3(s * 0.2, -1, 0).normalize()                   // la paume regarde la poignée, par-dessus
    this.paume = centre.clone().addScaledVector(n, -(r + m.demiEpaisseur + jeu))
    const doigts = new Vector3(s * 0.35, 0, 1)
    doigts.addScaledVector(n, -doigts.dot(n)).normalize()
    this.repere = b.repereMain(doigts, n)
    this.pole = new Vector3(s * 0.9, -0.2, -0.4).normalize()            // le coude vers le dehors et l'arrière
    this.fermeture = b.fermeturePour(c, r, jeu)
    b.mouvoir(0)
    const portee = b.position(b.fiche.bras[c].os[0]).distanceTo(b.poignetPour(c, this.paume, this.repere)) / b.longueurBras
    this.choix = { prise: f.nom, fermeture: this.fermeture, portee: Math.round(portee * 100) / 100 }
  }

  /**
   * La main seule, posée sur sa prise, une fois le corps posé par la page (repos vivant, src/vie.ts) : pour un
   * personnage qui tient la barre pendant une scène jouée par la page (l'arrivée en mer, lot D). La prise doit
   * rester au même endroit par rapport à lui (il est à sa place sur le meuble qui bouge avec lui).
   */
  poserMain(): void {
    this.b.poserMain(this.c, this.paume, this.repere, this.pole)
    this.b.fermer(this.c, this.fermeture)
    this.b.racine.updateMatrixWorld(true)
  }

  /** Les couches de mouvements d'un personnage à l'instant t : une pose se dose (de… a), un geste se lit depuis `de`. */
  private couches(b: Personnage, joue: Joue, t: number) {
    const genre = new Map(b.fiche.mouvements.map((m) => [m.nom, m.genre]))
    return joue.filter((j) => t >= j.de).map((j) => (genre.get(j.nom) === 'pose'
      ? { nom: j.nom, u: entre(t, j.de, j.de + 0.45) - (j.a !== undefined ? entre(t, j.a - 0.45, j.a) : 0) }
      : { nom: j.nom, t: t - j.de }))
  }

  jouer(t0: number): ImageGeste {
    const t = Math.min(Math.max(t0, 0), this.duree)
    const g = this.tableau.def.geste!
    const T = this.tableau
    // 1. Les corps, puis la main sur la prise.
    for (const [id, p] of T.persos) {
      p.mouvoir(t, this.couches(p, g.joue?.[id] ?? [], t))
      p.poserPieds()
    }
    const b = this.b
    b.poserMain(this.c, this.paume, this.repere, this.pole)
    b.fermer(this.c, this.fermeture)
    // 2. Les visages : qui parle ouvre la bouche à son rythme ; chacun regarde qui parle (ou l'autre), celui qui parle
    //    regarde à qui il parle (`vers` : un personnage, ou « spectateur »).
    const tete = (id: string) => new Vector3().setFromMatrixPosition(T.persos.get(id)!.os.head.matrixWorld).add(new Vector3(0, 0.08, 0))
    for (const [id, p] of T.persos) {
      const autre = [...T.persos.keys()].find((k) => k !== id)
      const vise = (u: number): Vector3 => {
        const x = (g.parle ?? []).find((y) => u >= y.de && u < y.a)
        if (x?.qui === id) return x.vers === 'spectateur' ? new Vector3(p.racine.position.x, 0.9, 6) : tete(x.vers ?? autre ?? id)
        return x ? tete(x.qui) : autre ? tete(autre) : new Vector3(0, 0.9, 6)
      }
      // Le regard passe d'une cible à l'autre en 0,6 s (moyenne des cibles des instants qui précèdent) : pas de saut.
      const cible = new Vector3()
      for (let k = 0; k < 12; k++) cible.addScaledVector(vise(t - k * 0.05), 1 / 12)
      const local = p.duMonde(cible.clone())
      const cou = p.fiche.cou
      p.regarder(local, 0.8, cou.lacet, cou.haut, cou.bas)
      const dit = (g.parle ?? []).find((x) => x.qui === id && t >= x.de && t < x.a)
      const machoire = dit ? 0.55 * Personnage.parole(t - dit.de, p.fiche.parole?.rythme ?? 1) : 0
      let clin = 0
      for (const tc of [0.6, 3.1, 5.7]) clin = Math.max(clin, 1 - Math.abs(t - tc - (id.length % 3) * 0.4 - 0.09) / 0.09)
      p.exprimer({ content: 0.6 }, { machoire, paupieres: Math.max(0, clin) * 0.92 })
      p.yeux(local, 1)
      p.pendre()
      p.racine.updateMatrixWorld(true)
    }
    const ou = b.versMonde(b.paume(this.c).centre)
    return { tenus: new Set(), prises: [{ qui: g.qui, main: this.c, objet: this.meuble.id, ou, voulu: b.versMonde(this.paume.clone()) }], poignet: b.poignet(this.c) }
  }
}
