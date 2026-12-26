// Brandir (`brandir`) : lever une chose posée dans sa main ouverte, et l'agiter pour que tout le monde la voie, sa face vers
// l'avant. Premier usage : Hector, hors de lui, agite sa montre (lot HD2 de l'horloge détraquée, 24/12).
// La chose déclare une prise `paume` à plat (`approche` : le côté qui touche la paume, rayon 0) et une étiquette (sa face).
// Le tour de la chose dans la main est celui où le poignet plie le moins, levée comme agitée. Pas de pince ici : les ailes ne
// serrent que 5 mm, et la chose cacherait sa face derrière le pouce. Ce que le corps fait pendant ce temps (`joue` : trépigner…)
// vient de la bibliothèque.
//
// Au jeu, la page pose le corps (src/vie.ts) puis appelle `tenir(leve, agite)` : 0 la chose devant la poitrine, 1 levée.
import { Quaternion, Vector3 } from 'three'
import { amener, entre, mix, type Geste, type ImageGeste } from './gestes'
import type { Cote, Personnage } from './personnage'
import type { FichePrise, Objet, Tableau } from './tableau'

const T = { leve: 0.6, haut: 1.25, baisse: 3.4, bas: 4.1, fin: 4.6 }
/** L'agitation : de combien la chose bascule (rad), combien de fois par seconde. */
const BASCULE = 0.24, RYTHME = 2.6
/** Les tours de la chose dans la main essayés (rad), et le pli gardé au bras (part de sa longueur). */
const TOURS = [0, -0.25, 0.25, -0.5, 0.5, -0.8, 0.8, -1.1, 1.1], PORTEE = 0.95
interface Pose { point: Vector3; q: Quaternion }

export class Brandir implements Geste {
  readonly duree = T.fin
  readonly acteurs: string[]
  readonly b: Personnage
  readonly c: Cote
  readonly objet: Objet
  private readonly prise: FichePrise
  private readonly normale: Vector3       // hors de la paume, vers la face (repère de la chose)
  private readonly haut12: Vector3        // le haut de sa face (repère de la chose)
  private tourne = 0                      // de combien les doigts s'écartent de ce haut
  private readonly bas: Pose            // repère du personnage : où est le point serré, comment la chose est tournée
  private readonly haut: Pose
  choix!: { prise: string; tourne: number; poignet: number; portee: number }

  constructor(readonly tableau: Tableau) {
    const g = tableau.def.geste!, b = tableau.persos.get(g.qui)!
    this.acteurs = [g.qui]
    this.b = b
    this.c = g.main
    this.objet = tableau.objets.get(g.objet)!
    const prise = this.objet.fiche.prises.find((p) => p.genre === 'paume' && p.approche)
    if (!prise) throw new Error(`« ${g.objet} » n'a pas de prise « paume » à plat (approche).`)
    this.prise = prise
    this.normale = new Vector3(...prise.approche!).negate().normalize()
    this.haut12 = new Vector3(...(this.objet.fiche.etiquettes?.[0]?.haut ?? [0, 0, -1])).normalize()
    const E = b.fiche.bras[this.c].epaule, L = b.longueurBras, s = Math.sign(E[0])
    const corps = b.fiche.ancres.corps, devant = (corps.centre?.[2] ?? 0) + (corps.rayons?.[2] ?? 0.15)
    // Levée : à côté de la tête, un peu en avant, face à qui regarde. En bas : devant la poitrine. La face reste un peu vers le
    // ciel : la chose repose dans la main.
    this.haut = { point: new Vector3(E[0] + s * 0.45 * L, E[1] + 0.55 * L, Math.max(devant * 0.6, 0.4 * L)), q: this.tour(-0.2, 0) }
    this.bas = { point: new Vector3(E[0] + s * 0.35 * L, E[1] + 0.05 * L, devant + 0.35 * L), q: this.tour(-0.2, 0) }
    let mieux = { cout: Infinity, a: 0, poignet: 0, portee: 0 }
    for (const a of TOURS) {
      this.tourne = a
      let poignet = 0, portee = 0
      for (const [leve, agite] of [[0, 0], [0.5, 0], [1, 1], [1, -1]]) {
        b.mouvoir(0)
        const m = this.main(this.pose(leve, agite))
        portee = Math.max(portee, b.position(b.fiche.bras[this.c].os[0]).distanceTo(b.poignetPour(this.c, m.centre, m.repere)) / L)
        this.tenir(leve, agite)
        poignet = Math.max(poignet, b.poignet(this.c))
      }
      const cout = poignet + 8 * Math.max(0, portee - PORTEE)
      if (cout < mieux.cout - 1e-3) mieux = { cout, a, poignet, portee }
    }
    this.tourne = mieux.a
    const deux = (x: number) => Math.round(x * 100) / 100
    this.choix = { prise: prise.nom, tourne: mieux.a, poignet: deux(mieux.poignet), portee: deux(mieux.portee) }
    b.mouvoir(0)
  }

  /** La face de la chose vers l'avant, le haut penché vers l'avant de `x`, basculée de `z`. */
  private tour(x: number, z: number): Quaternion {
    const e = this.objet.fiche.etiquettes?.[0]
    return amener(new Vector3(...(e?.normale ?? [0, 1, 0])), new Vector3(...(e?.haut ?? [0, 0, -1])), new Vector3(0, 0, 1), new Vector3(0, 1, 0))
      .premultiply(new Quaternion().setFromAxisAngle(new Vector3(0, 0, 1), z)).premultiply(new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), x))
  }
  private pose(leve: number, agite: number): Pose {
    const s = Math.sign(this.b.fiche.bras[this.c].epaule[0])
    const point = this.bas.point.clone().lerp(this.haut.point, leve)
    point.x += s * 0.04 * Math.sin(Math.PI * leve) - 0.03 * agite
    point.z += 0.04 * Math.sin(Math.PI * leve)
    return { point, q: this.bas.q.clone().slerp(this.haut.q, leve).premultiply(new Quaternion().setFromAxisAngle(new Vector3(0, 0, 1), BASCULE * agite)) }
  }
  /** La paume sous la chose, les doigts vers le haut de sa face (à `tourne` près). `p.point` : le point de la prise. */
  private main(p: Pose): { centre: Vector3; repere: Quaternion } {
    const n = this.normale.clone().applyQuaternion(p.q)
    const doigts = this.haut12.clone().applyAxisAngle(this.normale, this.tourne).applyQuaternion(p.q)
    return { centre: p.point.clone().addScaledVector(n, -(this.b.fiche.mains[this.c].demiEpaisseur + this.tableau.def.jeu)), repere: this.b.repereMain(doigts, n) }
  }

  /** La chose dans la main, le corps déjà posé : `leve` de 0 (devant la poitrine) à 1 (en l'air), `agite` de -1 à 1. */
  tenir(leve: number, agite = 0): void {
    const b = this.b, p = this.pose(leve, agite), m = this.main(p)
    const s = Math.sign(b.fiche.bras[this.c].epaule[0])
    b.poserMain(this.c, m.centre, m.repere, new Vector3(s * 0.4, -1, -0.1).normalize())
    b.fermer(this.c, { doigts: [0, 0, 0], pouce: 0 })
    const q = p.q.clone().premultiply(b.racine.quaternion)
    this.objet.tour.copy(q)
    this.objet.position.copy(b.versMonde(p.point.clone())).sub(new Vector3(...this.prise.centre).multiplyScalar(this.objet.echelle).applyQuaternion(q))
    this.objet.racine.updateMatrixWorld(true)
  }

  jouer(t0: number): ImageGeste {
    const t = Math.min(Math.max(t0, 0), this.duree), b = this.b
    const leve = entre(t, T.leve, T.haut) * (1 - entre(t, T.baisse, T.bas))
    const agite = Math.sin((t - T.haut) * 2 * Math.PI * RYTHME) * entre(t, T.haut - 0.1, T.haut + 0.25) * (1 - entre(t, T.baisse - 0.3, T.baisse))
    const joue = this.tableau.def.geste!.joue?.[this.acteurs[0]] ?? []
    b.mouvoir(t, joue.filter((j) => t >= j.de).map((j) => ({ nom: j.nom, t: t - j.de })))
    b.poserPieds()
    this.tenir(leve, agite)
    const cible = leve < 0.5 ? b.duMonde(this.objet.position.clone()) : new Vector3(0, b.fiche.ancres.tete?.centre?.[1] ?? 1, 3), cou = b.fiche.cou
    const f = mix(entre(t, 0, 0.4) * (1 - entre(t, T.leve, T.leve + 0.3)), 1, entre(t, T.bas, T.fin))
    b.regarder(cible, leve < 0.5 ? 0.8 * f : 0, cou.lacet, cou.haut, cou.bas)
    b.exprimer({ fache: 0.75 }, { paupieres: 0.92 * Math.max(0, 1 - Math.abs(t - T.leve) / 0.09), machoire: leve > 0.9 ? 0.35 + 0.3 * Math.sin(t * 17) : 0 })
    b.yeux(cible, 1)
    b.pendre()
    b.racine.updateMatrixWorld(true)
    const m = b.paume(this.c), ou = b.versMonde(m.centre.clone().addScaledVector(m.normale, b.fiche.mains[this.c].demiEpaisseur + this.tableau.def.jeu))
    const voulu = new Vector3(...this.prise.centre).multiplyScalar(this.objet.echelle).applyQuaternion(this.objet.tour).add(this.objet.position)
    return { tenus: new Set([this.objet.id]), prises: [{ qui: this.acteurs[0], main: this.c, objet: this.objet.id, ou, voulu }], poignet: b.poignet(this.c) }
  }
}
