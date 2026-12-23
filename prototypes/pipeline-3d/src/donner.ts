// Le geste « donner, glisser » : un personnage TEND un objet plat qu'il tient du bout des doigts ;
// un autre le PREND du bout des doigts par l'autre bord, le regarde, puis le GLISSE dans la fente
// d'un meuble (une lettre dans une boîte aux lettres, une carte dans une fente, un ticket…).
//
// Le tableau dit qui donne, de quelle main, à qui, de quelle main, quel objet, dans quel meuble.
// Tout le reste se lit dans les fiches :
//   - les deux prises en pince de l'objet (son bord et le bord d'en face) : chacun prend la sienne ;
//   - l'épaisseur de la prise : de combien chaque main se ferme (src/gestes.ts, Pince) ;
//   - la fente du meuble (point, direction pour entrer) : par où l'objet arrive et jusqu'où il entre ;
//   - les épaules et la longueur des bras : où les deux mains se rencontrent, de combien chacun se penche.
// Comme pour la pomme, c'est l'objet qui mène : il suit son chemin, et les mains qui le tiennent sont
// posées dessus à chaque image. Rien ici ne parle d'une scène ni d'un personnage en particulier.
import { Quaternion, Vector3 } from 'three'
import { Pince, atteindre, chemin, entre, lisse, mix, type Geste, type ImageGeste } from './gestes'
import { GLISSES, TOURS_ECRIT, brasDansLeCorps, coutTenue, glisser, partCachee } from './cache-ecrit'
import type { Cote, Personnage } from './personnage'
import type { FichePrise, Objet, Tableau } from './tableau'

// Le déroulé, en secondes. Exporté pour un jeu qui s'arrête en route (l'objet vu, en attendant que l'enfant choisisse).
export const T = {
  regarde: 0.3, tend: 0.6, tendu: 1.9, // le donneur tend l'objet
  part: 1.7, devant: 2.6, pose: 2.95, serre: 3.15, // le receveur approche sa main et serre
  lache: 3.25, lache2: 3.5, retire: 4.6, // le donneur ouvre et retire sa main
  amene: 3.6, vu: 4.8, // le receveur l'amène devant lui et le regarde
  tourne: 5.2, face: 6.5, // il le porte devant la fente
  glisse: 6.6, glisse2: 7.5, // il le pousse dans la fente
  ouvre: 7.6, ouvre2: 7.8, tombe: 8.1, // il le lâche, l'objet finit d'entrer
  revient: 7.9, revenu: 9.0, // sa main revient
  oui: 8.2, fin: 10.2,
}

/** `centre` : le point serré sur l'objet (son repère). C'est le centre de la prise, avancé vers le bord quand
 *  la main ne peut pas prendre l'objet aussi loin que la prise le dit (Pince.fond). */
/** Les tours de la chose dans la main essayés (autour de la mâchoire), du plus naturel au plus tourné. */
const TOURS = [0, -0.3, 0.3, -0.6, 0.6]
interface Tenue { b: Personnage; c: Cote; pince: Pince; prise: string; signe: number; centre: [number, number, number] }
interface Pose { pos: Vector3; q: Quaternion }

export class DonnerGlisser implements Geste {
  /** Sans meuble à fente (`dans`), le geste s'arrête quand le receveur tient l'objet devant lui. */
  readonly duree: number
  readonly sansFente: boolean
  readonly acteurs: string[]
  readonly objet: Objet
  readonly donneur: Tenue
  readonly receveur: Tenue
  /** Ce que le geste a décidé, pour le compte rendu. */
  choix!: { pencheDonneur: number; pencheReceveur: { prendre: number; fente: number }; portee: Record<string, number>; fermeture: Record<string, { doigts: number[]; pouce: number }>; pince: Record<string, { fond: number; tourne: number; gene?: string }> }
  private readonly ids: { donneur: string; receveur: string; objet: string; meuble: string; fente: string }
  /** La façon de tenir un écrit que le receveur a trouvée. */
  private tenue = { s: 1, cout: Infinity, k: 0, glisse: 0 }
  private depart!: Pose
  private remise!: Pose
  private vu!: Pose
  private devantFente!: Pose
  private poussee!: Pose
  private dedans!: Pose
  private penche = { d: 0, rPrendre: 0, rFente: 0 }

  /** `autre` : ce qui change du geste du tableau (la case visée, un autre objet) quand une page en joue plusieurs.
   *  Un écrit est tenu pareil d'une case à l'autre, sinon la main sauterait quand l'enfant choisit : le premier geste cherche
   *  la tenue qui va à toutes (`toutes`), les suivants la reprennent (`comme`). */
  constructor(readonly tableau: Tableau, autre: Partial<NonNullable<Tableau['def']['geste']>> = {}, private readonly pour: { toutes?: string[]; comme?: DonnerGlisser } = {}) {
    const g = { ...tableau.def.geste!, ...autre }
    if (!g.a) throw new Error('donner-glisser : il faut « a » (qui reçoit).')
    this.sansFente = !g.dans
    this.duree = this.sansFente ? T.vu + 0.6 : T.fin
    this.ids = { donneur: g.qui, receveur: g.a, objet: g.objet, meuble: g.dans ?? '', fente: g.fente ?? 'fente' }
    this.acteurs = [g.qui, g.a]
    this.objet = tableau.objets.get(g.objet)!
    // Deux prises en pince : les deux les plus éloignées l'une de l'autre (les mains ne se gênent pas
    // à la remise). Le receveur prend la première déclarée, le donneur l'autre.
    const pinces = this.objet.fiche.prises.filter((p) => p.genre === 'pince')
    if (pinces.length < 2) throw new Error(`« ${g.objet} » doit avoir deux prises en pince pour être passé d'une main à l'autre.`)
    let paire: [typeof pinces[0], typeof pinces[0]] = [pinces[0], pinces[1]]
    const loin = (a: typeof pinces[0], b: typeof pinces[0]) => new Vector3(...a.centre).distanceTo(new Vector3(...b.centre))
    for (let i = 0; i < pinces.length; i++) for (let j = i + 1; j < pinces.length; j++) if (loin(pinces[i], pinces[j]) > loin(...paire)) paire = [pinces[i], pinces[j]]
    const [pR, pD] = paire
    const jeu = tableau.def.jeu
    const tenue = (id: string, c: Cote, p: typeof pinces[0]): Tenue => {
      const b = tableau.persos.get(id)!
      return { b, c, ...this.pincer(b, c, p, 0), prise: p.nom, signe: 1 }
    }
    this.donneur = tenue(g.qui, g.main, pD)
    this.receveur = tenue(g.a, g.mainA ?? g.main, pR)
    this.regler()
  }

  /** La pince d'une main pour une prise, la chose tournée de `tourne` dans la main, et le point serré qui en découle. */
  private pincer(b: Personnage, c: Cote, p: FichePrise, tourne: number): { pince: Pince; centre: [number, number, number] } {
    const prof = p.profondeur ?? 0.015
    const pince = Pince.pour(b, c, p.epaisseur ?? 0.004, this.tableau.def.jeu, prof, tourne)
    return { pince, centre: new Vector3(...p.centre).addScaledVector(new Vector3(...p.approche!), prof - pince.fond).toArray() }
  }

  /** Les poses clés de l'objet, de combien chacun se penche, dans quel sens chaque main serre. */
  private regler(choisir = true): void {
    const D = this.donneur, R = this.receveur
    const local = (p: string) => this.objet.fiche.prises.find((x) => x.nom === p)!
    const pR = local(R.prise)
    // L'objet tourné pour que la prise du receveur regarde vers lui (son approche pointe vers lui).
    const vers = (depuis: Vector3, a: Vector3) => {
      const h = a.clone().sub(depuis).setY(0).normalize()
      const ap = new Vector3(...pR.approche!).setY(0).normalize()
      return new Quaternion().setFromUnitVectors(ap, h)
    }
    const epaule = (t: Tenue) => t.b.versMonde(t.b.position(t.b.fiche.bras[t.c].os[0]))
    const eD = epaule(D), eR = epaule(R)
    const qRemise = vers(eD, eR)
    // Où l'on place l'objet pour qu'une de ses prises soit en un point du monde.
    const placer = (q: Quaternion, t: Tenue, point: Vector3): Pose => ({ pos: point.clone().sub(new Vector3(...t.centre).applyQuaternion(q)), q: q.clone() })
    // 1. La remise : entre les deux épaules, au partage de la longueur des bras, un peu au-dessus de
    //    l'épaule du plus petit, et devant la ligne des deux (vers le spectateur), là où les corps ne gênent pas.
    const LD = D.b.longueurBras, LR = R.b.longueurBras
    const milieu = eD.clone().lerp(eR, LD / (LD + LR))
    milieu.y = Math.min(eD.y, eR.y) + 0.1      // (plus bas, le bras du grand passait devant son ventre)
    // devant la ligne des deux épaules, du côté où ils regardent tous les deux : les corps ne gênent pas
    const devant = new Vector3(0, 0, 1).applyQuaternion(D.b.racine.quaternion).add(new Vector3(0, 0, 1).applyQuaternion(R.b.racine.quaternion)).setY(0)
    if (devant.lengthSq() > 1e-4) milieu.addScaledVector(devant.normalize(), 0.1)
    this.remise = { pos: milieu.clone().sub(new Vector3(...D.centre).add(new Vector3(...R.centre)).multiplyScalar(0.5).applyQuaternion(qRemise)), q: qRemise }
    // 2. Le départ : dans la main du donneur, devant son ventre.
    const devantVentre = (t: Tenue, bas: number, avant: number, cote: number) => {
      const E = t.b.fiche.bras[t.c].epaule
      const corps = t.b.fiche.ancres.corps
      const z = (corps.centre?.[2] ?? 0) + (corps.rayons?.[2] ?? 0.15) + avant
      return t.b.versMonde(new Vector3(E[0] * cote, E[1] - bas * t.b.longueurBras, z))
    }
    this.depart = placer(qRemise, D, devantVentre(D, 0.5, 0.27, 0.9))
    // 3. Vu : devant le receveur, à hauteur de regard.
    const qVu = vers(eD, eR).multiply(new Quaternion())
    this.vu = placer(qVu, R, devantVentre(R, 0.5, 0.12, 1.25))
    // 4. La fente : l'objet entre selon l'entrée de la fente (l'inverse de l'approche de la prise du receveur).
    //    Sans fente, le receveur garde l'objet devant lui.
    if (this.sansFente) this.devantFente = this.poussee = this.dedans = this.vu
    else this.reglerFente(pR, R)
    this.reglerPrises(D, R, choisir)
  }

  private reglerFente(pR: FichePrise, R: Tenue): void {
    const haut = new Vector3(0, 1, 0)
    const fente = this.tableau.meubles.get(this.ids.meuble)!.priseMonde(this.ids.fente)
    const qFente = new Quaternion().setFromUnitVectors(new Vector3(...pR.approche!).negate(), fente.entree)
    // garder l'objet à plat : son haut reste en haut
    const hautObjet = haut.clone().applyQuaternion(qFente)
    qFente.premultiply(new Quaternion().setFromUnitVectors(hautObjet, haut))
    const ep = (pR.epaisseur ?? 0.004) / 2
    const longueur = Math.abs(new Vector3(...R.centre).dot(new Vector3(...pR.approche!))) + R.pince.fond   // du milieu au bord tenu
    const avant = longueur                                                                                               // du milieu au bord qui entre
    const ici = (d: number) => ({ pos: fente.centre.clone().addScaledVector(fente.entree, d).addScaledVector(haut, -ep), q: qFente.clone() })
    this.devantFente = ici(-(avant + 0.03))
    // On pousse jusqu'à ce que le bout des doigts (qui dépassent de la pince) arrive à 1 cm de la fente.
    this.poussee = ici(avant - R.pince.fond - R.pince.depasse - 0.01)
    this.dedans = ici(avant + 0.03)
  }

  private reglerPrises(D: Tenue, R: Tenue, choisir: boolean): void {
    if (choisir) {
      // Dans quel sens serrer (pouce dessous ou dessus) : celui qui plie le moins le poignet, à la remise.
      for (const t of [D, R]) {
        // Et de quel tour la chose est tournée dans la main (autour de la mâchoire) : la pince seule ne le dit
        // pas, et un mauvais tour tord le bras (le receveur aussi à la fente : son avant-bras passait dans la lettre).
        const f = this.objet.fiche.prises.find((x) => x.nom === t.prise)!
        // Le receveur montre la chose à l'enfant : si elle porte un écrit, sa main ne doit rien en cacher (src/cache-ecrit.ts).
        const ecrit = t === R && !!this.objet.fiche.etiquettes?.length
        let mieux = { s: 1, cout: Infinity, k: 0, glisse: 0 }
        if (ecrit && this.pour.comme) mieux = this.pour.comme.tenue
        else for (const k of ecrit ? TOURS_ECRIT : TOURS) for (const glisse of ecrit ? GLISSES : [0]) {
          Object.assign(t, this.pincer(t.b, t.c, glisser(f, this.objet, glisse), k))
          for (const s of [1, -1]) {
            t.signe = s
            // Un écrit : chaque tenue est jouée, le corps penché comme il le sera ; `essayer` s'arrête dès qu'elle coûte trop.
            let a = 0
            if (!ecrit) for (const p of t === R ? [this.remise, this.poussee] : [this.remise]) {
              t.b.mouvoir(0)
              this.tenir(t, p, 1)
              a = Math.max(a, t.b.poignet(t.c))
            }
            const cout = ecrit ? this.essayer(mieux.cout) : a
            if (cout < mieux.cout - 1e-3) mieux = { s, cout, k, glisse }
          }
        }
        Object.assign(t, this.pincer(t.b, t.c, glisser(f, this.objet, mieux.glisse), mieux.k))
        t.signe = mieux.s
        if (ecrit) this.tenue = mieux
      }
      // le point serré a pu bouger avec le tour choisi : on refait les poses
      return this.regler(false)
    }
    // De combien chacun se penche pour atteindre : le donneur à la remise, le receveur à la remise et à la fente.
    const portee: Record<string, number> = {}
    const pencher = (t: Tenue, p: Pose, nom: string) => {
      const m = this.main(t, p)
      const r = atteindre(t.b, t.c, (b) => b.poignetPour(t.c, m.centre, m.repere))
      portee[nom] = r.portee
      return r.penche
    }
    this.penche = { d: pencher(D, this.remise, 'donneur à la remise'), rPrendre: pencher(R, this.remise, 'receveur à la remise'), rFente: this.sansFente ? 0 : pencher(R, this.poussee, 'receveur à la fente') }
    if (this.objet.fiche.etiquettes?.length) this.rapprocher()
    this.choix = {
      pencheDonneur: this.penche.d, pencheReceveur: { prendre: this.penche.rPrendre, fente: this.penche.rFente }, portee,
      fermeture: { [this.ids.donneur]: D.pince.fermeture, [this.ids.receveur]: R.pince.fermeture },
      pince: Object.fromEntries([[this.ids.donneur, D], [this.ids.receveur, R]].map(([id, t]) => [id, { fond: (t as Tenue).pince.fond, tourne: (t as Tenue).pince.tourne, ...((t as Tenue).pince.gene ? { gene: (t as Tenue).pince.gene } : {}) }])),
    }
  }

  /** Le receveur tient un écrit par le coin du bas : son bras peut manquer de quelques millimètres. Il le regarde alors un
   *  peu plus près de lui, et le pousse un peu moins loin dans la fente (l'objet finit seul, comme toujours). */
  private rapprocher(): void {
    const R = this.receveur, b = R.b
    const reste = (t: number) => { this.jouer(t); return b.manque[R.c] }
    for (let i = 0, m = 0; i < 12 && (m = reste(T.vu)) > 0.001 && m < 0.06; i++) {
      const epaule = b.versMonde(b.position(b.fiche.bras[R.c].os[0]))
      this.vu.pos.addScaledVector(epaule.sub(this.vu.pos).normalize(), m + 0.002)
    }
    if (this.sansFente) return
    const recule = this.devantFente.pos.clone().sub(this.poussee.pos)
    for (let i = 0, m = 0; i < 12 && (m = reste(T.glisse2)) > 0.001 && m < 0.06; i++) this.poussee.pos.addScaledVector(recule.clone().normalize(), m + 0.002)
  }

  /** La part de l'écrit que la main du receveur cache quand il regarde la chose (T.vu), 0 : tout se lit. */
  cache(): number { this.jouer(T.vu); return partCachee(this.receveur.b, this.objet) }

  /** Ce que coûte la tenue essayée du receveur, sur quelques instants joués (la main tient, il regarde, il glisse).
   *  `mieux` : ce que coûte la meilleure ; au-delà, on s'arrête là. */
  private essayer(mieux: number): number {
    const R = this.receveur, pos = this.objet.position.clone(), tour = this.objet.tour.clone()
    let corps = -1, manque = 0, poignet = 0, cout = 0
    const noter = (cache = 0) => { cout = coutTenue({ poignet, corps, manque, cache, fond: R.pince.fond }) }
    const voir = (instants: number[]) => {
      for (const t of instants) {
        if (cout >= mieux) return
        this.jouer(t)
        corps = Math.max(corps, brasDansLeCorps(R.b, R.c))
        manque = Math.max(manque, R.b.manque[R.c])
        poignet = Math.max(poignet, R.b.poignet(R.c))
        noter()
      }
    }
    const { fente } = this.ids
    for (const f of this.pour.toutes ?? [fente]) {
      if (cout >= mieux) break
      this.ids.fente = f
      this.regler(false)                          // le point serré a changé : les poses et les penchés aussi
      voir(this.sansFente ? [T.vu, T.serre, 4] : [T.vu, T.glisse2, 8, T.serre, 4, 5.8, 6.2, T.face, 7])
    }
    this.ids.fente = fente
    if (cout < mieux) noter(this.cache())
    this.objet.position.copy(pos)
    this.objet.tour.copy(tour)
    this.objet.racine.updateMatrixWorld(true)
    return cout
  }

  /** Où poser la main d'un personnage pour tenir l'objet dans la pose p (repère du personnage). */
  private main(t: Tenue, p: Pose) {
    const f = this.objet.fiche.prises.find((x) => x.nom === t.prise)!
    const inv = t.b.racine.quaternion.clone().invert()
    const q = p.q.clone().premultiply(inv)
    const point = t.b.duMonde(new Vector3(...t.centre).applyQuaternion(p.q).add(p.pos))
    const axe = new Vector3(...f.axe!).multiplyScalar(t.signe).applyQuaternion(q)
    const entre = new Vector3(...f.approche!).negate().applyQuaternion(q)
    return t.pince.main(point, axe, entre)
  }

  private pole(t: Tenue): Vector3 {
    const s = t.c === 'R' ? -1 : 1
    return new Vector3(s * 0.9, -0.45, -0.2).normalize()
  }

  /** Pose la main sur l'objet (k = 1), ou entre la main libre et l'objet (approche, retrait), doigts fermés à `serre`. */
  private tenir(t: Tenue, p: Pose, k: number, recul = 0, serre = 1, loin = 0.1, arrive = false): void {
    const m = this.main(t, p)
    const k0 = t.b.longueurBras / 0.44
    let centre = m.centre
    let repere = m.repere
    // le côté par où la main arrive sur la prise et en repart (repère du personnage)
    const f = this.objet.fiche.prises.find((x) => x.nom === t.prise)!
    const sort = new Vector3(...f.approche!).applyQuaternion(p.q.clone().premultiply(t.b.racine.quaternion.clone().invert()))
    if (recul > 0) {
      // en retrait de la prise, le long des doigts, dans le plan de la chose : la pince arrive ouverte de part
      // et d'autre de la lettre (avant, elle arrivait aussi 2 cm au-dessus, et les doigts du dessous
      // traversaient la lettre en se posant)
      centre = centre.clone().addScaledVector(sort, loin * k0 * recul)
    }
    if (k < 1) {
      const libre = t.b.mainLibre(t.c)
      // le point de passage : devant (le bras contourne le ventre) ; en arrivant, aussi du côté de la prise
      // (la main n'arrive pas par l'autre main ni par l'objet)
      const passage = libre.centre.clone().lerp(centre, 0.55).add(new Vector3(0, 0.03 * k0, (arrive ? 0.08 : 0.16) * k0)).addScaledVector(sort, arrive ? 0.08 * k0 : 0)
      centre = chemin(libre.centre, centre, passage, k)
      repere = libre.repere.slerp(repere, k)
      const pole = libre.coude.lerp(this.pole(t), lisse(k * 2.5)).normalize()
      t.b.poserMain(t.c, centre, repere, pole, false)
    } else t.b.poserMain(t.c, centre, repere, this.pole(t), false)
    // Une pince s'ouvre par le pouce : les doigts restent où ils serrent (ils ne balaient pas la chose en se posant).
    const ouvert = { doigts: t.pince.fermeture.doigts, pouce: 0.02 }
    t.b.fermer(t.c, { doigts: t.pince.fermeture.doigts.map((g, i) => mix(ouvert.doigts[i], g, serre)), pouce: mix(ouvert.pouce, t.pince.fermeture.pouce, serre) })
  }

  /** La pose de l'objet à l'instant t. */
  private poseObjet(t: number): Pose {
    const suite: [number, number, Pose][] = [
      [T.tend, T.tendu, this.remise], [T.amene, T.vu, this.vu], [T.tourne, T.face, this.devantFente], [T.glisse, T.glisse2, this.poussee], [T.ouvre2, T.tombe, this.dedans],
    ]
    let p = this.depart
    for (const [a, b, vers] of suite) {
      if (t <= a) break
      const k = entre(t, a, b)
      const pos = p.pos.clone().lerp(vers.pos, k)
      // un petit arc vers le haut quand il se déplace (pas pendant qu'il entre dans la fente)
      if (vers !== this.poussee && vers !== this.dedans) pos.y += 0.04 * Math.sin(Math.PI * k)
      p = { pos, q: p.q.clone().slerp(vers.q, lisse(k)) }
      if (t < b) break
    }
    return p
  }

  jouer(t0: number): ImageGeste {
    const t = ((t0 % this.duree) + this.duree) % this.duree
    const D = this.donneur, R = this.receveur
    const objet = this.poseObjet(t)
    // 1. Les corps : chacun se penche le temps d'atteindre.
    const uD = this.penche.d * (entre(t, T.tend, T.tendu) - entre(t, T.lache2, T.retire))
    const uR = this.penche.rPrendre * (entre(t, T.part, T.devant) - entre(t, T.amene, T.vu)) + this.penche.rFente * (entre(t, T.tourne, T.face) - entre(t, T.revient, T.revenu))
    const oui = D.b.duree('oui')
    D.b.mouvoir(t, [{ nom: 'pencher', u: uD }, ...(t > T.oui && t < T.oui + oui ? [{ nom: 'oui', t: t - T.oui }] : [])])
    R.b.mouvoir(t, [{ nom: 'pencher', u: uR }])
    D.b.poserPieds()
    R.b.poserPieds()
    // 2. Les mains.
    // Le donneur tient l'objet du départ jusqu'à ce qu'il le lâche, puis retire sa main.
    const tenuD = t < T.lache        // il tient jusqu'à ce qu'il ouvre la main
    if (t < T.lache) this.tenir(D, objet, 1)
    else if (t < T.lache2) this.tenir(D, objet, 1, 0, 1 - entre(t, T.lache, T.lache2))
    else this.tenir(D, this.remise, 1 - entre(t, T.lache2, T.retire), entre(t, T.lache2, T.lache2 + 0.4), 0)   // sa main recule d'où elle a lâché
    // Au départ, sa main vient de la main libre (début de boucle) : rien à faire, elle est déjà sur l'objet.
    // Le receveur approche, serre, tient jusqu'à la fente, lâche, revient.
    const tenuR = t >= T.serre && t < T.ouvre
    if (t < T.part) { /* main libre */ } else if (t < T.pose) {
      const a = entre(t, T.part, T.devant)
      // Sans retrait : en reculant le long des doigts, l'avant-bras de Plume passait dans sa tête (pouce allongé).
      // Les doigts effleurent encore la chose en arrivant (0,2 s, 4 mm) : chemin d'approche à reprendre (README, Carnet).
      this.tenir(R, objet, a, 0, 0, 0.03, true)
    } else if (t < T.ouvre) this.tenir(R, objet, 1, 0, entre(t, T.pose, T.serre))
    else if (t < T.ouvre2) this.tenir(R, objet, 1, 0, 1 - entre(t, T.ouvre, T.ouvre2))
    else if (t < T.revenu) {
      // la main lâche l'objet là où elle l'a laissé, recule, puis revient au repos
      this.tenir(R, this.poussee, 1 - entre(t, T.revient + 0.1, T.revenu), entre(t, T.ouvre2, T.revient + 0.1), 0, 0.12)
    }
    // 3. Les regards : chacun suit l'objet ; le donneur regarde le receveur quand il a lâché.
    const yeuxD = t > T.retire ? R.b.versMonde(R.b.position('head')) : objet.pos
    const yeuxR = t < T.part - 0.4 ? D.b.versMonde(D.b.position('head')) : objet.pos
    for (const [x, cible, poids] of [[D, yeuxD, entre(t, 0, T.regarde)], [R, yeuxR, entre(t, 0, T.regarde)]] as const) {
      const c = x.b.duMonde(cible.clone())
      const cou = x.b.fiche.cou
      x.b.regarder(c, poids * 0.8, cou.lacet, cou.haut, cou.bas)
      let clin = 0
      for (const tc of [0.2, 4.4, 8.6]) clin = Math.max(clin, 1 - Math.abs(t - tc - (x === D ? 0 : 0.5) - 0.09) / 0.09)
      x.b.exprimer({ content: x === R ? 0.4 + 0.5 * entre(t, T.serre, T.vu) : 0.6 }, { paupieres: Math.max(0, clin) * 0.92 })
      x.b.yeux(c, poids)
      x.b.pendre()
      x.b.racine.updateMatrixWorld(true)
    }
    // 4. L'objet.
    this.objet.position.copy(objet.pos)
    this.objet.tour.copy(objet.q)
    this.objet.racine.updateMatrixWorld(true)
    const prises: ImageGeste['prises'] = []
    const dire = (x: Tenue, id: string, mesure: boolean) => {
      const voulu = new Vector3(...x.centre).applyQuaternion(objet.q).add(objet.pos)
      prises.push({ qui: id, main: x.c, objet: this.ids.objet, ou: x.b.versMonde(x.pince.serre()), voulu, mesure })
    }
    // Chaque main est dite au contrôle tant qu'elle touche l'objet (en arrivant, en serrant, en lâchant) ;
    // l'écart de la pince n'est jugé que lorsqu'elle serre.
    if (t < T.lache2) dire(D, this.ids.donneur, tenuD)
    if (t >= T.devant && t < T.ouvre2) dire(R, this.ids.receveur, tenuR)
    // Le temps où l'objet est dans la fente : il passe par une ouverture que les volumes du meuble ne montrent pas.
    const passages = t >= T.glisse && !this.sansFente ? [{ objet: this.ids.objet, meuble: this.ids.meuble }] : []
    const poignet = Math.max(tenuD ? D.b.poignet(D.c) : 0, tenuR ? R.b.poignet(R.c) : 0)
    return { tenus: new Set(tenuD || tenuR ? [this.ids.objet] : []), prises, poignet, passages }
  }
}
