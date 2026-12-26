// Sortir une chose plate et la montrer (`sortir-montrer`) : la main va à la poche, la chose y apparaît
// serrée en pince (la poche n'est pas modelée), puis la main la lève devant la poitrine, la face tournée
// vers le spectateur (pour qu'on la lise ensemble), et la garde là.
// Premier usage : Plume sort la lettre violette au quai (moment « arrivee »). Rien de propre à la scène :
// la prise est celle de l'objet qui tombe du côté de la main, la pince est la pince commune (src/gestes.ts),
// le tour dans la main et le sens du pouce sont choisis par le poignet le moins plié, comme dans donner.ts, parmi les
// tenues où la main ne cache rien de l'écrit (src/cache-ecrit.ts).
import { Quaternion, Vector3 } from 'three'
import { Pince, amener, chemin, entre, lisse, mix, type Geste, type ImageGeste } from './gestes'
import { GLISSES, TOURS_ECRIT, brasDansLeCorps, coutTenue, glisser, partCachee } from './cache-ecrit'
import type { Cote, Personnage } from './personnage'
import type { FichePrise, Objet, Tableau } from './tableau'

// Le déroulé, en secondes. Exporté pour la page (qui s'arrête à `montre` et garde la chose levée).
export const T = { regarde: 0.4, part: 0.3, poche: 1.2, serre: 1.4, leve: 1.6, montre: 2.8, fin: 3.2 }
/** Ce qu'on laisse entre un accessoire et la chose montrée (m), de combien elle avance à chaque pas (m), jusqu'où le bras
 *  se tend (part de sa longueur) et jusqu'où elle pivote autour de la main (radians). */
const JOUR = 0.004, PAS = 0.005, PORTEE = 0.97, PIVOT = 0.6
const TOURS = [0, -0.3, 0.3, -0.6, 0.6]
interface Pose { pos: Vector3; q: Quaternion }

export class SortirMontrer implements Geste {
  readonly duree = T.fin
  readonly acteurs: string[]
  readonly b: Personnage
  readonly c: Cote
  readonly objet: Objet
  prise: FichePrise
  private glisse = 0            // de combien la main tient plus bas que le milieu du bord (m)
  private pince!: Pince
  private centre!: Vector3      // le point serré sur l'objet (son repère)
  private signe = 1
  private poche!: Pose          // repère du personnage
  private montre!: Pose
  choix!: { prise: string; tourne: number; fond: number; poignet: number; gene?: string; glisse?: number; cache?: number; avance?: number; pivot?: number }

  /** `qui` sort `objet` de sa `main`. La chose est cachée avant d'arriver dans la main. */
  constructor(readonly tableau: Tableau) {
    const g = tableau.def.geste!
    this.acteurs = [g.qui]
    this.b = tableau.persos.get(g.qui)!
    this.c = g.main
    this.objet = tableau.objets.get(g.objet)!
    const q = this.tourMontre()
    // La prise du côté de la main : celle dont le centre, l'objet montré, tombe du même côté que l'épaule.
    const cote = Math.sign(this.b.fiche.bras[this.c].epaule[0])
    const pinces = this.objet.fiche.prises.filter((p) => p.genre === 'pince')
    this.prise = pinces.reduce((a, p) => (new Vector3(...p.centre).applyQuaternion(q).x * cote > new Vector3(...a.centre).applyQuaternion(q).x * cote ? p : a))
    // Le tour dans la main et le sens du pouce : le poignet le moins plié, à la poche et levée. Un écrit : aussi de combien
    // la main descend le long du bord, et d'abord qu'elle n'en cache rien (src/cache-ecrit.ts).
    const ecrit = !!this.objet.fiche.etiquettes?.length
    const milieu = this.prise
    let mieux = { cout: Infinity, a: 0, k: 0, s: 1, glisse: 0, cache: 0 }
    const regler = (k: number, glisse: number) => { this.glisse = glisse; this.prise = glisser(milieu, this.objet, glisse); this.pincer(k) }
    for (const k of ecrit ? TOURS_ECRIT : TOURS) for (const glisse of ecrit ? GLISSES : [0]) {
      regler(k, glisse)
      for (const s of [1, -1]) {
        this.signe = s
        this.poser()
        let a = 0
        for (const p of [this.poche, this.montre]) {
          this.b.mouvoir(0)
          this.tenir(p, 1)
          a = Math.max(a, this.b.poignet(this.c))
        }
        if (a >= mieux.cout - 1e-3) continue
        const vu = ecrit ? this.essayer() : { cache: 0, corps: -1, manque: 0 }
        const cout = ecrit ? coutTenue({ ...vu, poignet: a, fond: this.pince.fond }) : a
        if (cout < mieux.cout - 1e-3) mieux = { cout, a, k, s, glisse, cache: vu.cache }
      }
    }
    regler(mieux.k, mieux.glisse)
    this.signe = mieux.s
    this.poser()
    this.choix = { prise: this.prise.nom, tourne: mieux.k, fond: this.pince.fond, poignet: Math.round(mieux.a), ...(this.pince.gene ? { gene: this.pince.gene } : {}), ...(ecrit ? { glisse: mieux.glisse, cache: mieux.cache } : {}) }
    this.degager()
  }

  /**
   * Une barbe, une écharpe, un gros nœud passent devant la chose montrée : elle s'avance d'autant (mesuré sur les pièces
   * portées, pas une liste d'objets). Quand le bras ne peut pas aller plus loin (PORTEE), la chose pivote autour de la
   * main : son bord libre vient vers l'avant. Sans rien devant, la pose ne change pas.
   */
  private degager(): void {
    if (!this.b.pieces.size) return
    const { visible } = this.objet.racine
    const pos = this.objet.position.clone(), tour = this.objet.tour.clone()
    const depart = this.montre, E = this.b.fiche.bras[this.c].epaule
    const point = this.centre.clone().applyQuaternion(depart.q).add(depart.pos)
    const epaule = () => this.b.position(this.b.fiche.bras[this.c].os[0])
    let avance = 0, pivot = 0
    // Par petits pas : d'abord avancer, puis pivoter ; le regard et ce qui pend bougent avec la chose, on remesure donc à chaque pas.
    for (;;) {
      this.jouer(T.montre)
      const { de } = this.devant()
      if (de <= -JOUR || (de <= 0 && !avance && !pivot)) break
      const placer = (a: number, p: number): Pose => {
        const q = depart.q.clone().premultiply(new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), Math.sign(E[0]) * p))
        return { pos: point.clone().setZ(point.z + a).sub(this.centre.clone().applyQuaternion(q)), q }
      }
      const loin = placer(avance + PAS, pivot), m = this.main(loin)
      this.b.mouvoir(0)
      if (epaule().distanceTo(this.b.poignetPour(this.c, m.centre, m.repere)) / this.b.longueurBras <= PORTEE) { avance += PAS; this.montre = loin }
      else if (pivot < PIVOT) { pivot += 0.05; this.montre = placer(avance, pivot) }
      else break
    }
    if (avance || pivot) {
      this.choix.avance = Math.round(avance * 1000) / 1000
      this.choix.pivot = Math.round(pivot * 100) / 100
      this.choix.poignet = Math.max(this.choix.poignet, Math.round(this.b.poignet(this.c)))
    }
    this.objet.racine.visible = visible
    this.objet.position.copy(pos)
    this.objet.tour.copy(tour)
  }

  private pincer(tourne: number): void {
    const prof = this.prise.profondeur ?? 0.015
    this.pince = Pince.pour(this.b, this.c, this.prise.epaisseur ?? 0.004, this.tableau.def.jeu, prof, tourne)
    this.centre = new Vector3(...this.prise.centre).addScaledVector(new Vector3(...this.prise.approche!), prof - this.pince.fond)
  }

  /** L'objet montré (repère du personnage) : sa face (+y) vers l'avant, un peu levée ; le haut de l'étiquette en haut. */
  private tourMontre(): Quaternion {
    const e = this.objet.fiche.etiquettes?.[0]
    const face = new Vector3(...(e?.normale ?? [0, 1, 0]))
    const haut = new Vector3(...(e?.haut ?? [0, 0, -1]))
    const q = amener(face, haut, new Vector3(0, 0, 1), new Vector3(0, 1, 0))
    return q.premultiply(new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), -0.35))
  }

  /** Les deux poses de l'objet : à la poche (contre la hanche, du côté de la main), puis levé devant la poitrine. */
  private poser(): void {
    const b = this.b
    const E = b.fiche.bras[this.c].epaule
    const corps = b.fiche.ancres.corps
    const devant = (corps.centre?.[2] ?? 0) + (corps.rayons?.[2] ?? 0.15)
    const L = b.longueurBras
    const q = this.tourMontre()
    const placer = (qq: Quaternion, point: Vector3): Pose => ({ pos: point.clone().sub(this.centre.clone().applyQuaternion(qq)), q: qq.clone() })
    // À la poche : la chose est encore de chant, le long du corps (sa face vers le côté de la main), à côté de la hanche.
    const qPoche = q.clone().premultiply(new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), Math.sign(E[0]) * 1.2))
    this.poche = placer(qPoche, new Vector3(E[0] * 1.4, E[1] - 0.6 * L, devant * 0.6))
    // Levée : devant la poitrine, aussi loin que le bras l'atteint sans se tendre (sans se pencher).
    b.mouvoir(0)
    const epaule = b.position(b.fiche.bras[this.c].os[0])
    for (let avance = 0.18; avance >= -0.04; avance -= 0.01) {
      // Tenue plus bas, la chose reste à la même hauteur : c'est la main qui descend.
      this.montre = placer(q, new Vector3(E[0] * 0.45, E[1] - 0.12 * L, devant + avance).addScaledVector(new Vector3(0, 1, 0).applyQuaternion(new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), -0.35)), -this.glisse))
      const m = this.main(this.montre)
      if (epaule.distanceTo(b.poignetPour(this.c, m.centre, m.repere)) / L <= 0.9) break
    }
  }

  /** Où poser la main pour tenir l'objet dans la pose p (repère du personnage). */
  private main(p: Pose) {
    const point = this.centre.clone().applyQuaternion(p.q).add(p.pos)
    const axe = new Vector3(...this.prise.axe!).multiplyScalar(this.signe).applyQuaternion(p.q)
    const vers = new Vector3(...this.prise.approche!).negate().applyQuaternion(p.q)
    return this.pince.main(point, axe, vers)
  }

  /** La main tient (k = 1) ou arrive de la main libre (k < 1) ; `serre` ferme le pouce (une pince s'ouvre par le pouce). */
  private tenir(p: Pose, k: number, serre = 1): void {
    const b = this.b
    const m = this.main(p)
    const s = this.c === 'R' ? -1 : 1
    const pole = new Vector3(s * 0.9, -0.45, -0.2).normalize()
    if (k < 1) {
      const libre = b.mainLibre(this.c)
      // en passant devant, et du côté d'où la main prend (elle n'arrive pas par la chose)
      const passage = libre.centre.clone().lerp(m.centre, 0.5).add(new Vector3(0, 0, 0.08 * b.longueurBras / 0.44))
        .addScaledVector(new Vector3(...this.prise.approche!).applyQuaternion(p.q), 0.06)
      b.poserMain(this.c, chemin(libre.centre, m.centre, passage, k), libre.repere.slerp(m.repere, k), libre.coude.lerp(pole, lisse(k * 2.5)).normalize())
    } else b.poserMain(this.c, m.centre, m.repere, pole)
    const f = this.pince.fermeture
    b.fermer(this.c, { doigts: f.doigts, pouce: mix(0.02, f.pouce, serre) })
  }

  /** La part de l'écrit que la main ou une manche cache, la chose levée (0 : tout se lit). */
  cache(): number { return this.essayer([T.montre]).cache }

  /** Joue quelques instants du geste : ce que la main cache à la fin, de combien elle entre dans le corps, ce qui manque au bras. */
  private essayer(instants = [T.serre, 1.9, 2.1, 2.4, T.montre]): { cache: number; corps: number; manque: number } {
    const { visible } = this.objet.racine
    const pos = this.objet.position.clone(), tour = this.objet.tour.clone()
    let corps = -1, manque = 0
    for (const t of instants) {
      this.jouer(t)
      corps = Math.max(corps, brasDansLeCorps(this.b, this.c))
      manque = Math.max(manque, this.b.manque[this.c])
    }
    const cache = partCachee(this.b, this.objet)
    this.objet.racine.visible = visible
    this.objet.position.copy(pos)
    this.objet.tour.copy(tour)
    this.objet.racine.updateMatrixWorld(true)
    return { cache, corps, manque }
  }

  /** De combien les pièces portées dépassent devant la face de la chose montrée, à sa verticale (m ; ≤ 0 : rien devant).
   *  Les manches ne comptent pas : elles suivent le bras qui tient. À appeler sur la pose levée (`jouer(T.montre)`). */
  devant(): { de: number; piece: string } {
    const b = this.b
    const e = this.objet.fiche.etiquettes?.[0]
    const pire = { de: -Infinity, piece: '' }
    if (!e) return pire
    const face = new Vector3(...e.normale), haut = new Vector3(...(e.haut ?? [0, 0, -1])), cote = new Vector3().crossVectors(haut, face)
    const milieu = new Vector3(...e.centre), inv = this.objet.racine.matrixWorld.clone().invert(), p = new Vector3()
    const bras = new Set(['L', 'R'].flatMap((c) => { const o: string[] = []; b.os[b.fiche.bras[c as Cote].os[0]].traverse((x) => o.push(x.name)); return o }))
    for (const [id, { peau }] of b.pieces) {
      const { position, skinIndex, skinWeight } = peau.geometry.attributes
      peau.updateMatrixWorld(true)
      for (let i = 0; i < position.count; i++) {
        let k = 0
        for (let j = 1; j < 4; j++) if (skinWeight.getComponent(i, j) > skinWeight.getComponent(i, k)) k = j
        if (bras.has(peau.skeleton.bones[skinIndex.getComponent(i, k)].name)) continue
        peau.getVertexPosition(i, p).applyMatrix4(peau.matrixWorld).applyMatrix4(inv).sub(milieu)
        if (Math.abs(p.dot(cote)) > e.largeur * 0.58 || Math.abs(p.dot(haut)) > e.hauteur * 0.58) continue
        const de = p.dot(face)
        if (de > pire.de) { pire.de = de; pire.piece = id }
      }
    }
    return pire
  }

  private poseObjet(t: number): Pose {
    const k = entre(t, T.leve, T.montre)
    const pos = this.poche.pos.clone().lerp(this.montre.pos, k)
    pos.y += 0.03 * Math.sin(Math.PI * k)
    // Avant que la main ne serre, la chose est un peu plus loin dans la poche, hors de la pince : la main ne la
    // traverse pas en arrivant, puis la chose vient entre le pouce et les doigts (le sens de la prise).
    pos.addScaledVector(new Vector3(...this.prise.approche!).applyQuaternion(this.poche.q), -0.05 * (1 - entre(t, T.poche, T.serre)))
    return { pos, q: this.poche.q.clone().slerp(this.montre.q, k) }
  }

  jouer(t0: number): ImageGeste {
    const t = Math.min(Math.max(t0, 0), this.duree)
    const b = this.b
    b.mouvoir(t)
    b.poserPieds()
    const p = this.poseObjet(t)
    const tient = t >= T.serre
    if (t >= T.part && t < T.poche) this.tenir(this.poche, entre(t, T.part, T.poche), 0)
    else if (t >= T.poche && t < T.serre) this.tenir(this.poche, 1, entre(t, T.poche, T.serre))
    else if (t >= T.serre) this.tenir(p, 1)
    // L'objet : à la poche dès le début, caché tant que la main ne l'a pas sorti (pas de saut pour le contrôle).
    const monde = { pos: b.versMonde(p.pos.clone()), q: p.q.clone().premultiply(b.racine.quaternion) }
    this.objet.racine.visible = t >= T.poche
    this.objet.position.copy(monde.pos)
    this.objet.tour.copy(monde.q)
    this.objet.racine.updateMatrixWorld(true)
    // Le regard : vers la main qui cherche, puis vers la chose.
    const cible = t < T.poche ? b.versMonde(this.poche.pos.clone()) : monde.pos
    const cou = b.fiche.cou
    b.regarder(b.duMonde(cible.clone()), entre(t, 0, T.regarde) * 0.8, cou.lacet, cou.haut, cou.bas)
    const clin = Math.max(0, 1 - Math.abs(t - 0.2 - 0.09) / 0.09)
    b.exprimer({ content: 0.4 + 0.5 * entre(t, T.leve, T.montre) }, { paupieres: clin * 0.92 })
    b.yeux(b.duMonde(cible.clone()), entre(t, 0, T.regarde))
    b.pendre()
    b.racine.updateMatrixWorld(true)
    const prises: ImageGeste['prises'] = []
    if (t >= T.poche) {
      const voulu = this.centre.clone().applyQuaternion(monde.q).add(monde.pos)
      prises.push({ qui: this.acteurs[0], main: this.c, objet: this.objet.id, ou: b.versMonde(this.pince.serre()), voulu, mesure: tient })
    }
    return { tenus: new Set(t >= T.poche ? [this.objet.id] : []), prises, poignet: tient ? b.poignet(this.c) : 0 }
  }
}
