// Tourner (`tourner`) : une main sur la poignée d'une chose qui tourne autour d'un axe, et la main suit la poignée.
// Deux façons, un seul geste (lot HD2 de l'horloge détraquée, 24/12) :
//   - des tours entiers : la manivelle qui remonte l'horloge (`tours`) ;
//   - des crans : la clé qui serre un écrou, un quart de tour, retour, on recommence (`crans`).
// L'objet le déclare dans l'atelier : `o.info['tourne']` (l'axe, à travers son origine) et une prise `paume` (la poignée,
// une boule : elle roule dans la main, la main ne vrille donc pas). Rien n'y est propre à un personnage : la façon de
// poser la main est essayée sur tout le tour, on garde celle où le poignet plie le moins.
//
// Au jeu, la page peut mener elle-même : elle pose le corps (src/vie.ts), tourne l'objet (`angle`) et pose la main
// (`poserMain`), par exemple d'après l'appui de l'enfant (src/maintenir.ts). `jouer` est le geste entier, rejoué par le contrôle.
import { Quaternion, Vector3 } from 'three'
import { entre, lisse, type Geste, type ImageGeste } from './gestes'
import type { Cote, Fermeture, Personnage } from './personnage'
import type { FichePrise, Objet, Tableau } from './tableau'

/** Le temps que la main met à venir sur la poignée, à la lâcher (s) ; un tour de manivelle ; un cran (serrer, puis revenir). */
const VENIR = 1, PARTIR = 1, TOUR = 1.5, SERRER = 0.55, REVENIR = 0.45
/** L'angle d'un cran (rad), de part et d'autre du haut. */
const CRAN = 0.5
/** Le bras garde un pli (part de sa longueur). */
const PORTEE = 0.95

export class Tourner implements Geste {
  readonly duree: number
  readonly acteurs: string[]
  readonly b: Personnage
  readonly c: Cote
  readonly objet: Objet
  private readonly prise: FichePrise
  private readonly axe: Vector3
  private readonly q0: Quaternion
  private readonly rayon: number
  private paume = new Vector3()           // vers où regarde la paume, vers où vont les doigts (repère du personnage)
  private repere = new Quaternion()
  private readonly pole: Vector3
  private readonly fermeture: Fermeture
  /** De combien il se penche pendant tout le geste. */
  readonly penche: number
  choix!: { prise: string; paume: number[]; doigts: number[]; penche: number; portee: number; poignet: number }

  constructor(readonly tableau: Tableau) {
    const g = tableau.def.geste!
    this.acteurs = [g.qui]
    this.b = tableau.persos.get(g.qui)!
    this.c = g.main
    this.objet = tableau.meubles.get(g.objet)!
    const prise = this.objet.fiche.prises.find((p) => p.genre === 'paume'), axe = this.objet.fiche.tourne?.axe
    if (!prise || !axe) throw new Error(`« ${g.objet} » ne se tourne pas : il lui faut une prise « paume » et un axe (info « tourne »).`)
    this.prise = prise
    this.axe = new Vector3(...axe).normalize()
    this.q0 = this.objet.tour.clone()
    this.rayon = (prise.rayon ?? 0.02) * this.objet.echelle
    this.duree = VENIR + (g.crans ? g.crans * (SERRER + REVENIR) : (g.tours ?? 2) * TOUR) + PARTIR
    const s = this.c === 'L' ? 1 : -1
    this.pole = new Vector3(s * 0.8, -0.6, -0.2).normalize()
    this.fermeture = this.b.fermeturePour(this.c, this.rayon, tableau.def.jeu)
    this.penche = this.choisir()
  }

  /** Essaie les façons de poser la main sur tout le chemin de la poignée ; rend de combien il faut se pencher. */
  private choisir(): number {
    const b = this.b, s = this.c === 'L' ? 1 : -1
    const angles = this.tableau.def.geste!.crans ? [-CRAN, 0, CRAN] : Array.from({ length: 12 }, (_, i) => (i / 12) * 2 * Math.PI)
    // La paume pousse la boule vers l'avant, plus ou moins par-dessus ; les doigts vers le haut, vers le dedans, ou entre,
    const paumes = [[0, -0.35, 1], [0, 0, 1], [0, -0.7, 0.9], [-s * 0.5, -0.3, 0.9]]
    // jamais droit devant : ils toucheraient le bras de la manivelle
    const doigts = [[-s, 0.3, 0.2], [-s * 0.5, 1, 0.2], [0, 1, 0.2], [-s, 1, 0]]
    const os = b.fiche.bras[this.c].os[0]
    for (let penche = 0; ; penche += 0.05) {
      let mieux = { cout: Infinity, p: paumes[0], d: doigts[0], portee: 9 }
      for (const p of paumes) for (const d of doigts) {
        this.tenirAinsi(p, d)
        let portee = 0, poignet = 0
        for (const a of angles) {
          b.mouvoir(0, this.couches(penche, a))
          const point = this.centre(a)
          portee = Math.max(portee, b.position(os).distanceTo(b.poignetPour(this.c, point, this.repere)) / b.longueurBras)
          b.poserMain(this.c, point, this.repere, this.pole)
          poignet = Math.max(poignet, b.poignet(this.c))
        }
        const cout = poignet + 8 * Math.max(0, portee - PORTEE)
        if (cout < mieux.cout) mieux = { cout, p, d, portee }
      }
      if (mieux.portee > PORTEE && penche < 0.8) continue
      this.tenirAinsi(mieux.p, mieux.d)
      this.choix = { prise: this.prise.nom, paume: mieux.p, doigts: mieux.d, penche: Math.round(penche * 100) / 100, portee: Math.round(mieux.portee * 100) / 100, poignet: Math.round(mieux.cout * 100) / 100 }
      b.mouvoir(0)
      this.angle(0)
      return penche
    }
  }
  private tenirAinsi(paume: number[], doigts: number[]): void {
    this.paume.set(paume[0], paume[1], paume[2]).normalize()
    this.repere = this.b.repereMain(new Vector3(doigts[0], doigts[1], doigts[2]).addScaledVector(this.paume, -new Vector3(doigts[0], doigts[1], doigts[2]).dot(this.paume)), this.paume)
  }
  /** Le corps accompagne la poignée : il plie un peu les genoux quand elle est en bas. */
  private couches(penche: number, a: number, k = 1) {
    return [{ nom: 'pencher', u: penche * k }, { nom: 'accroupir', u: 0.09 * (1 - Math.cos(a)) * k }]
  }

  /** Tourne l'objet : `a` en radians depuis le haut, dans le sens des aiguilles d'une montre pour qui le regarde. */
  angle(a: number): void {
    this.objet.tour.copy(this.q0).multiply(new Quaternion().setFromAxisAngle(this.axe, -a))
    this.objet.racine.updateMatrixWorld(true)
  }
  /** Où est la poignée (monde), et où vient le milieu de la paume (repère du personnage), l'objet tourné de `a`. */
  private poignee(a: number): Vector3 {
    const q = this.q0.clone().multiply(new Quaternion().setFromAxisAngle(this.axe, -a))
    return new Vector3(...this.prise.centre).multiplyScalar(this.objet.echelle).applyQuaternion(q).add(this.objet.position)
  }
  private centre(a: number): Vector3 {
    return this.b.duMonde(this.poignee(a)).addScaledVector(this.paume, -(this.rayon + this.b.fiche.mains[this.c].demiEpaisseur + this.tableau.def.jeu))
  }

  /** La main sur la poignée, l'objet tourné de `a` ; `k` de 0 (la main libre) à 1 (dessus). Le corps est déjà posé. */
  poserMain(a: number, k = 1): void {
    const b = this.b, vise = this.centre(a)
    if (k >= 1) b.poserMain(this.c, vise, this.repere, this.pole)
    else {
      const libre = b.mainLibre(this.c)
      // Elle vient d'abord en face de la poignée, ouverte, puis avance tout droit dessus : elle ne la balaie pas.
      const passage = vise.clone().addScaledVector(this.paume, -0.07), u = lisse(k / 0.6)
      const ou = k < 0.6 ? libre.centre.lerp(passage, u) : passage.lerp(vise, lisse((k - 0.6) / 0.3))
      b.poserMain(this.c, ou, libre.repere.slerp(this.repere, u), libre.coude.lerp(this.pole, u).normalize())
    }
    const f = this.fermeture, serre = lisse((k - 0.9) / 0.1)
    b.fermer(this.c, { doigts: f.doigts.map((d) => d * serre), pouce: f.pouce * serre })
  }

  /** L'angle de l'objet à l'instant t du geste entier. */
  a(t: number): number {
    const g = this.tableau.def.geste!, u = Math.max(0, t - VENIR)
    if (!g.crans) {
      const total = (g.tours ?? 2) * TOUR, k = Math.min(1, u / total)
      // Départ et arrivée doux, vitesse égale au milieu.
      const bord = 0.12, v = 1 / (1 - bord)
      const p = k < bord ? (v * k * k) / (2 * bord) : k > 1 - bord ? 1 - (v * (1 - k) ** 2) / (2 * bord) : v * (k - bord / 2)
      return p * (g.tours ?? 2) * 2 * Math.PI
    }
    // La première poussée part du haut, les suivantes de la gauche ; la clé finit en haut.
    const cran = SERRER + REVENIR, n = Math.min(g.crans - 1, Math.floor(u / cran)), v = Math.min(cran, u - n * cran)
    const de = n ? -CRAN : 0, a = n === g.crans - 1 ? 0 : -CRAN
    return v < SERRER ? de + (CRAN - de) * lisse(v / SERRER) : CRAN + (a - CRAN) * lisse((v - SERRER) / REVENIR)
  }

  jouer(t0: number): ImageGeste {
    const t = Math.min(Math.max(t0, 0), this.duree), b = this.b
    const a = this.a(t), fin = this.duree - PARTIR
    const k = Math.min(entre(t, 0.05, VENIR), 1 - entre(t, fin, this.duree - 0.05))
    b.mouvoir(t, this.couches(this.penche, a, k))
    b.poserPieds()
    this.angle(a)
    this.poserMain(a, k)
    const cible = b.duMonde(this.objet.position.clone().lerp(this.poignee(a), 0.6)), cou = b.fiche.cou
    b.regarder(cible, 0.8 * Math.min(1, entre(t, 0, 0.5)), cou.lacet, cou.haut, cou.bas)
    b.exprimer({ content: 0.5 }, { paupieres: 0.92 * Math.max(0, 1 - Math.abs(t - fin - 0.2) / 0.09) })
    b.yeux(cible, entre(t, 0, 0.4))
    b.pendre()
    b.racine.updateMatrixWorld(true)
    const m = b.paume(this.c), tient = k >= 1
    const ou = b.versMonde(m.centre.clone().addScaledVector(m.normale, this.rayon + b.fiche.mains[this.c].demiEpaisseur + this.tableau.def.jeu))
    return { tenus: new Set(), prises: tient ? [{ qui: this.acteurs[0], main: this.c, objet: this.objet.id, ou, voulu: this.poignee(a) }] : [], poignet: tient ? b.poignet(this.c) : 0 }
  }
}
