// Porter un objet encombrant à deux mains (deux ailes) et le poser sur un emplacement (`porter-poser`, lot PE
// du pont : la planche, plus tard le fagot, le tronc). Rien n'y est propre à une scène ni à un personnage :
//   - l'objet déclare deux prises `porter` (atelier, o.prise(…, 'porter', normale=…)) : les mains passent dessous,
//     la paume vers la normale ; chaque main prend celle qui tombe de son côté une fois l'objet porté ;
//   - le meuble où l'on pose déclare des emplacements, prises `place` (centre : le milieu du dessous de la chose
//     posée ; long : la direction de sa longueur) ; l'objet se pose la longueur selon `long` ;
//   - le personnage, en face de l'objet (`en`, `lacet` du tableau), se baisse le moins possible pour passer les
//     mains dessous, soulève, le tire vers lui (il sort d'une pile sans toucher l'étage du dessus), le porte devant
//     son ventre, se tourne et va jusqu'à l'emplacement en petits sauts LENTS (les points `par`), se tourne pour que
//     la longueur suive l'emplacement, se baisse et le pose ; si ses bras n'y arrivent pas, il le lâche d'aussi bas
//     qu'il peut et l'objet tombe le reste (quelques centimètres) ; puis ses mains se retirent vers lui.
// Le contrôle le connaît (`fait: "porter-poser"`) ; ce que le geste dit à chaque image : l'objet tenu, la paume de
// chaque main sur sa prise.
import { Quaternion, Vector3 } from 'three'
import { chemin, entre, lisse, type Geste, type ImageGeste } from './gestes'
import { jalonner } from './navigation'
import type { Cote, Personnage } from './personnage'
import type { FichePrise, Objet, Tableau } from './tableau'
import { Sautiller, dureeSaut, sauter, type FormeSaut } from './vie'

/** Le petit saut LENT de qui porte quelque chose de lourd : plus bas, plus long, une pause entre deux. */
export const CHARGE: FormeSaut = { hauteur: 0.035, elan: 0.22, vol: 0.36, recue: 0.22, accroupi: 0.22 }
const PAUSE = 0.16
/** De combien on tire l'objet vers soi pour le sortir d'une pile (on recule d'un petit saut en le tenant). */
const TIRER = 0.18
/** Puis, l'objet porté, encore un petit saut en arrière avant de se tourner : l'objet ne balaie pas la pile. */
const DEGAGER = 0.14
/** La main arrive sous l'objet de juste devant lui (de combien devant la prise). */
const APPROCHE = 0.075
/** De combien il soulève l'objet avant de le tirer : juste assez pour qu'il quitte son appui (dans une pile, l'étage du dessus
 *  est à 1 cm). */
const LEVER = 0.006
/** Au plus combien on se baisse pour poser (accroupi, à peine penché : plus bas, les mains ne sortent plus de dessous sans
 *  toucher le ventre) ; le reste, l'objet tombe. Trouvé par le contrôle (porter-planche : 0,5 et 0,75, en avant ou d'abord penché). */
const BAS_POSE = 0.75
/** Pour poser, il s'arrête un peu plus loin et avance l'objet en le baissant : ses bras ne serrent pas son ventre. */
const LOIN = 0.07
/** Le temps que les mains sortent de dessous l'objet posé, avant qu'il ne tombe le reste. */
const SORTIE = 0.35
const Y = new Vector3(0, 1, 0)
interface Pose { pos: Vector3; q: Quaternion }

/** Le corps qui se baisse : un seul dosage de 0 à 1, s'accroupir d'abord, puis se pencher en plus. */
function baisser(b: Personnage, t: number, u: number, accroupi = 0): void {
  b.mouvoir(t, [{ nom: 'accroupir', u: Math.max(Math.min(1, 2 * u), accroupi) }, { nom: 'pencher', u: Math.max(0, 2 * u - 1) }])
}

export class PorterPoser implements Geste {
  readonly duree: number
  readonly acteurs: string[]
  readonly b: Personnage
  readonly objet: Objet
  readonly meuble: Objet
  /** Le déroulé (secondes), pour la page : `porte` (l'objet levé, on peut attendre là), `pose` (il touche l'emplacement). */
  readonly T: { prend: number; leve: number; part: number; arrive: number; tourne: number; pose: number; lache: number; fin: number }
  private readonly prises: Record<Cote, FichePrise>
  private readonly jeu: number
  private readonly depart: Pose            // l'objet à sa place (monde)
  private readonly porte: Pose             // l'objet porté (repère du personnage)
  private readonly arrivee: Pose           // l'objet posé (monde)
  private readonly lacher: Pose            // d'où il le lâche (monde) : l'arrivée, ou plus haut si les bras n'y arrivent pas
  private readonly chute: number           // de combien il tombe après qu'on l'a lâché
  private readonly ici: { pos: Vector3; lacet: number }
  private readonly ici0: { pos: Vector3; lacet: number } // sa place avant le recul éventuel (pour `depuis`)
  private readonly recul!: Vector3          // où il est après avoir tiré l'objet vers lui
  private readonly degage!: Vector3         // où il se tourne, un saut plus loin
  private readonly la: { pos: Vector3; lacet: number }
  private readonly marche: Sautiller
  private readonly uPrise: number
  private readonly uPose: number
  private choix0 = 0
  private epauleBas: Record<Cote, Vector3> | null = null
  choix!: { emplacement: string; recule: number; baisserPrise: number; baisserPose: number; chute: number; sauts: number }

  /** `fente` : l'emplacement du meuble `dans` (prise `place`) ; sans meuble, le geste s'arrête l'objet porté. */
  /** `depuis` : un geste déjà commencé (planche prise) ; celui-ci repart de la même prise et va à un autre emplacement,
   *  choisi seulement quand l'enfant le touche (rien ne le désigne d'avance). Il est identique jusqu'à `T.part`. */
  constructor(readonly tableau: Tableau, o: { fente?: string; depuis?: PorterPoser } = {}) {
    const g = tableau.def.geste!
    this.acteurs = [g.qui]
    this.b = tableau.persos.get(g.qui)!
    this.objet = tableau.objets.get(g.objet)!
    this.meuble = tableau.meubles.get(g.dans!)!
    this.jeu = tableau.def.jeu
    const b = this.b
    const fente = o.fente ?? g.fente ?? 'place.0'
    if (o.depuis) {
      this.b.racine.position.copy(o.depuis.ici0.pos)
      this.b.racine.rotation.y = o.depuis.ici0.lacet
      this.objet.racine.position.copy(o.depuis.depart.pos)
      this.objet.racine.quaternion.copy(o.depuis.depart.q)
    }
    const ici = this.meuble.emplacement(fente)
    this.ici = { pos: b.racine.position.clone(), lacet: b.racine.rotation.y }
    this.ici0 = { pos: this.ici.pos.clone(), lacet: this.ici.lacet }
    this.depart = { pos: this.objet.position.clone(), q: this.objet.tour.clone() }

    // L'objet porté : devant le ventre, sous les épaules, retourné pour que les prises soient du côté du corps.
    const porter = this.objet.fiche.prises.filter((p) => p.genre === 'porter')
    if (porter.length < 2) throw new Error(`« ${this.objet.id} » n'a pas deux prises « porter ».`)
    const qPorte = new Quaternion().setFromAxisAngle(Y, Math.PI)
    const devant = Math.max(...b.fiche.volumes.filter((v) => v.genre === 'corps' && v.k === 'e' && v.os !== b.fiche.ancres.tete.os && (v.c?.[1] ?? 0) > 0.15)
      .map((v) => (v.c?.[2] ?? 0) + (v.r as number[])[2])) * (b.racine.scale.x || 1)
    const epaule = b.fiche.bras.L.epaule
    const zPrise = porter[0].centre[2]
    const m = b.fiche.mains.L
    this.porte = { pos: new Vector3(0, epaule[1] - 0.1 + m.demiEpaisseur + this.jeu, devant + 0.06 + zPrise), q: qPorte }
    // Chaque main prend la prise qui tombe de son côté, l'objet porté.
    const cote = (p: FichePrise) => new Vector3(...p.centre).applyQuaternion(qPorte).x
    const tri = [...porter].sort((a, c) => cote(c) - cote(a))
    this.prises = { L: tri[0], R: tri[tri.length - 1] }
    // Assez loin de l'objet pour que la main passe devant le ventre en arrivant dessous (plus l'objet est bas, plus le
    // ventre avance) : sinon, il se tient un peu plus en arrière que sa place.
    {
      const avant = new Vector3(Math.sin(this.ici.lacet), 0, Math.cos(this.ici.lacet))
      const u = this.dosage(this.ici, this.depart)
      b.racine.position.copy(this.ici.pos)
      b.racine.updateMatrixWorld(true)
      baisser(b, 0, u)
      const loc = this.local(this.depart)
      const m = this.main('L', loc)
      const vers = new Vector3(0, 0, 1).applyQuaternion(loc.q)
      const devant = m.centre.clone().addScaledVector(vers, APPROCHE)
      const manque = ventre(b, devant.x, devant.y) + (b.fiche.mains.L.forme?.rayons[0] ?? 0.046) + 0.05 - devant.z
      if (manque > 0) this.ici.pos.addScaledVector(avant, -manque)
      this.recul = this.ici.pos.clone().addScaledVector(avant, -TIRER)
      this.degage = this.recul.clone().addScaledVector(avant, -DEGAGER)
      this.choix0 = Math.max(0, manque)
    }

    // L'emplacement (monde) : la longueur selon `long`, la face des prises vers celui qui arrive.
    const C = ici.pos
    const L = ici.long
    const par = (g.par ?? []).map(([x, z]) => new Vector3(x, 0, z))
    const avant = par.length ? par[par.length - 1] : this.ici.pos
    const fs = [new Vector3().crossVectors(Y, L), new Vector3().crossVectors(L, Y)]
    const recul = this.porte.pos.z + LOIN
    const f = fs.sort((a, c) => C.clone().addScaledVector(a, -recul).distanceTo(avant) - C.clone().addScaledVector(c, -recul).distanceTo(avant))[0]
    const lacetLa = Math.atan2(f.x, f.z)
    this.la = { pos: C.clone().addScaledVector(f, -recul).setY(this.ici.pos.y), lacet: lacetLa }
    this.arrivee = { pos: C, q: new Quaternion().setFromAxisAngle(Y, lacetLa).multiply(qPorte) }

    // Se baisser le moins possible : pour passer les mains sous l'objet, puis pour le poser.
    this.uPrise = this.dosage(this.ici, this.depart)
    let haut = 0
    this.uPose = Math.min(this.dosage(this.la, this.arrivee), BAS_POSE)
    if (!this.atteint(this.la, this.arrivee, this.uPose)) {
      for (let h = 0.005; h <= 0.5; h += 0.005) {
        if (this.atteint(this.la, { pos: C.clone().add(new Vector3(0, h, 0)), q: this.arrivee.q }, this.uPose)) { haut = h; break }
      }
    }
    this.chute = haut
    this.lacher = { pos: C.clone().add(new Vector3(0, haut, 0)), q: this.arrivee.q }

    // Le chemin : jusqu'aux points de passage, puis jusqu'à l'endroit d'où il pose ; des petits pas lents.
    const pts = jalonner([this.degage.clone(), ...par.map((p) => p.setY(this.ici.pos.y)), this.la.pos.clone()], 0.13)
    this.marche = new Sautiller(pts, CHARGE, PAUSE)
    const prend = 1.0, leve = prend + 0.3 + dureeSaut(CHARGE) + 0.4, part = leve + dureeSaut(CHARGE) + 0.6, arrive = part + this.marche.duree, tourne = arrive + 0.5
    const pose = tourne + 1.1, lache = pose + 0.45, fin = lache + SORTIE + 1.0
    this.T = { prend, leve, part, arrive, tourne, pose, lache, fin }
    this.duree = fin
    this.choix = { emplacement: fente, recule: r2(this.choix0), baisserPrise: r2(this.uPrise), baisserPose: r2(this.uPose), chute: r2(this.chute), sauts: pts.length - 1 }
    b.racine.position.copy(this.la.pos)
    b.racine.rotation.y = this.la.lacet
    baisser(b, 0, this.uPose)
    this.epauleBas = { L: b.position(b.fiche.bras.L.os[0]), R: b.position(b.fiche.bras.R.os[0]) }
    b.racine.position.copy(this.ici.pos)
    b.racine.rotation.y = this.ici.lacet
  }

  /** Le moins qu'il faut se baisser, à cette place, pour que les deux mains arrivent sous l'objet dans cette pose. */
  private dosage(ou: { pos: Vector3; lacet: number }, p: Pose): number {
    for (let u = 0; u <= 1.0001; u += 0.05) if (this.atteint(ou, p, u)) return u
    return 1
  }
  private atteint(ou: { pos: Vector3; lacet: number }, p: Pose, u: number): boolean {
    const b = this.b
    b.racine.position.copy(ou.pos)
    b.racine.rotation.y = ou.lacet
    b.racine.updateMatrixWorld(true)
    baisser(b, 0, u)
    const loc = this.local(p)
    return (['L', 'R'] as const).every((c) => {
      const m = this.main(c, loc)
      return b.position(b.fiche.bras[c].os[0]).distanceTo(b.poignetPour(c, m.centre, m.repere)) / b.longueurBras <= 0.95
    })
  }

  /** Ramène un point de la paume à portée du bras (le poignet à 95 % au plus de la longueur du bras), vers l'épaule. */
  private aPortee(c: Cote, point: Vector3, repere: Quaternion): void {
    const b = this.b
    const e = b.position(b.fiche.bras[c].os[0])
    for (let i = 0; i < 30 && e.distanceTo(b.poignetPour(c, point, repere)) / b.longueurBras > 0.95; i++) point.lerp(e, 0.03)
  }

  /** Une pose du monde vue du personnage, tel qu'il est placé maintenant. */
  private local(p: Pose): Pose {
    const qc = this.b.racine.getWorldQuaternion(new Quaternion()).invert()
    return { pos: this.b.duMonde(p.pos.clone()), q: qc.multiply(p.q) }
  }
  private monde(p: Pose): Pose {
    return { pos: this.b.versMonde(p.pos.clone()), q: this.b.racine.getWorldQuaternion(new Quaternion()).multiply(p.q) }
  }

  /** Où vient la paume de la main `c` quand l'objet est dans la pose `p` (repère du personnage). */
  private main(c: Cote, p: Pose) {
    const pr = this.prises[c]
    const n = new Vector3(...(pr.normale ?? [0, 1, 0]))
    const centre = new Vector3(...pr.centre).addScaledVector(n, -(this.b.fiche.mains[c].demiEpaisseur + this.jeu)).applyQuaternion(p.q).add(p.pos)
    // Les doigts sous l'objet, loin du corps (-z de l'objet porté), un peu vers son milieu : le poignet reste dehors.
    const doigts = new Vector3(-0.3 * Math.sign(pr.centre[0]), 0, -1).normalize().applyQuaternion(p.q)
    return { centre, repere: this.b.repereMain(doigts, n.clone().applyQuaternion(p.q)), pole: new Vector3(c === 'L' ? 0.85 : -0.85, -0.45, -0.25).normalize() }
  }

  /** L'objet à l'instant t, dans le repère du personnage (après que le personnage est placé). */
  private poseObjet(t: number, saut: number): { p: Pose; tenu: boolean } {
    const T = this.T
    if (t < T.prend) return { p: this.local(this.depart), tenu: false }
    if (t < T.leve) {
      // Le soulever un peu, le tirer vers soi (hors d'une pile), puis l'amener devant le ventre.
      // (le personnage recule d'un petit saut en le tenant : vu de lui, l'objet ne bouge pas, il sort de la pile)
      const k1 = entre(t, T.prend, T.prend + 0.3), k3 = entre(t, T.leve - 0.5, T.leve)
      const w = { pos: this.depart.pos.clone().add(new Vector3(0, LEVER * k1, 0)).add(this.b.racine.position.clone().sub(this.ici.pos)), q: this.depart.q }
      const d = this.local(w)
      return { p: { pos: d.pos.lerp(this.porte.pos, k3), q: d.q.clone().slerp(this.porte.q, k3) }, tenu: true }
    }
    if (t < T.tourne) return { p: { pos: this.porte.pos.clone().add(new Vector3(0, -0.035 * saut, 0)), q: this.porte.q.clone() }, tenu: true }
    if (t < T.lache) {
      const a = this.local(this.lacher)
      const k = entre(t, T.tourne, T.pose)
      return { p: { pos: this.porte.pos.clone().lerp(a.pos, k), q: this.porte.q.clone().slerp(a.q, k) }, tenu: true }
    }
    // Lâché : il tombe le reste (s'il en reste), puis repose sur l'emplacement.
    const k = lisse((t - T.lache - SORTIE) / 0.22) ** 2
    const a = this.local(this.lacher), z = this.local(this.arrivee)
    return { p: { pos: a.pos.clone().lerp(z.pos, this.chute > 0 ? k : 1), q: z.q }, tenu: false }
  }

  jouer(t0: number): ImageGeste {
    const t = Math.min(Math.max(t0, 0), this.duree)
    const T = this.T
    const b = this.b
    // 1. Où il est, vers où il regarde : sur place, il se tourne vers son chemin, sautille, se tourne vers l'emplacement.
    const s = this.marche.a(t - T.part)
    const premier = this.marche.a(0.0001).lacet
    let lacet = this.ici.lacet, pos = this.ici.pos.clone(), saut = 0
    const tr = T.prend + 0.3
    if (t >= tr && t < T.leve) { const r = sauter(t - tr, this.ici.pos, this.recul, { ...CHARGE, hauteur: 0.003 }); pos = r.pos; saut = r.accroupi / CHARGE.accroupi }
    if (t >= T.leve && t < T.part) {
      // Un saut en arrière, l'objet porté, puis il se tourne vers son chemin.
      const r = sauter(t - T.leve, this.recul, this.degage, CHARGE)
      pos = r.pos
      saut = r.accroupi / CHARGE.accroupi
      lacet = tourner(this.ici.lacet, premier, entre(t, T.leve + dureeSaut(CHARGE), T.part))
    }
    else if (t >= T.part && t < T.arrive) { pos = s.pos; lacet = s.lacet; saut = s.accroupi / CHARGE.accroupi }
    else if (t >= T.arrive) { pos = this.la.pos.clone(); lacet = tourner(s.lacet, this.la.lacet, entre(t, T.arrive, T.tourne)) }
    b.racine.position.copy(pos)
    b.racine.rotation.y = lacet
    b.racine.updateMatrixWorld(true)
    // 2. Le corps : baissé pour prendre, droit pour porter (les sauts plient les jambes), baissé pour poser.
    const u = this.uPrise * (entre(t, 0.1, T.prend - 0.2) - entre(t, T.leve - 0.3, T.leve + 0.25)) + this.uPose * (entre(t, T.tourne - 0.2, T.pose) - entre(t, T.lache + SORTIE + 0.2, T.fin))
    baisser(b, t, u, t >= tr && t < T.arrive ? saut * CHARGE.accroupi : 0)
    // 3. L'objet, puis les mains dessous.
    const { p, tenu } = this.poseObjet(t, saut)
    const w = this.monde(p)
    this.objet.position.copy(w.pos)
    this.objet.tour.copy(w.q)
    this.objet.racine.updateMatrixWorld(true)
    const prises: ImageGeste['prises'] = []
    let poignet = 0
    for (const c of ['L', 'R'] as const) {
      const m = this.main(c, p)
      const libre = b.mainLibre(c)
      // En arrivant : de devant la prise, un peu en dehors (le ventre est rond), puis tout droit dessous (une pile a un
      // étage dessous et dessus). En partant : par le côté, au-delà du bout de l'objet (reculer vers soi, accroupi,
      // mettrait les bras dans le ventre), puis le long du corps ; l'objet ne tombe qu'une fois les mains sorties.
      const s = Math.sign(b.fiche.bras[c].epaule[0])
      const vers = new Vector3(0, 0, 1).applyQuaternion(p.q)
      if (t < T.prend) {
        // dehors : devant la prise et en dehors (le ventre est rond) ; devant : juste devant, en face (une pile a des
        // traverses sur les côtés) ; puis tout droit dessous.
        const dehors = m.centre.clone().addScaledVector(vers, 0.17).add(new Vector3(s * 0.08, 0, 0))
        const devant = m.centre.clone().addScaledVector(vers, APPROCHE)
        const k1 = entre(t, 0.15, T.prend - 0.5), kd = entre(t, T.prend - 0.5, T.prend - 0.3), k2 = entre(t, T.prend - 0.3, T.prend)
        const cote = new Vector3(libre.centre.x, dehors.y, dehors.z)       // par le côté, hors du ventre
        this.aPortee(c, cote, m.repere)
        this.aPortee(c, dehors, m.repere)
        this.aPortee(c, devant, m.repere)
        const pt = k2 > 0 ? devant.clone().lerp(m.centre, k2) : kd > 0 ? dehors.clone().lerp(devant, kd) : chemin(libre.centre, dehors, cote, k1)
        b.poserMain(c, pt, libre.repere.slerp(m.repere, lisse(k1 * 1.6)), libre.coude.lerp(m.pole, lisse(k1 * 2)).normalize(), false)
      } else if (t < T.lache) {
        b.poserMain(c, m.centre, m.repere, m.pole, false)
      } else {
        const dehors = m.centre.clone().addScaledVector(vers, 0.17).add(new Vector3(s * 0.08, 0, 0))
        const k1 = entre(t, T.lache, T.lache + SORTIE), k2 = entre(t, T.lache + SORTIE + 0.2, T.fin - 0.3)
        // L'épaule remonte quand il se redresse : la main la suit (sinon le bras se tend vers un point resté en bas) ;
        // et jamais plus loin que le bras n'atteint (on ne sort pas la main plus loin qu'elle ne va).
        if (this.epauleBas) dehors.add(b.position(b.fiche.bras[c].os[0]).sub(this.epauleBas[c]))
        this.aPortee(c, dehors, m.repere)
        const pt = t > T.lache + SORTIE ? dehors.clone().lerp(libre.centre, k2) : m.centre.clone().lerp(dehors, k1)
        b.poserMain(c, pt, m.repere.clone().slerp(libre.repere, k2), m.pole.clone().lerp(libre.coude, k2).normalize(), false)
      }
      b.fermer(c, { doigts: [0, 0, 0], pouce: 0 })
      b.racine.updateMatrixWorld(true)
      // La main qui arrive sous l'objet ou qui en sort le touche presque : elle est dite (pas mesurée), pour que le contrôle
      // commun ne juge pas la paume en œuf contre lui ; c'est la peau qui juge.
      const touche = (t >= T.prend - 0.6 && t < T.prend) || (t >= T.lache && t < T.lache + SORTIE + 0.25)
      if (!tenu && touche) prises.push({ qui: this.acteurs[0], main: c, objet: this.objet.id, ou: b.versMonde(b.paume(c).centre), voulu: b.versMonde(m.centre.clone()), mesure: false })
      if (tenu) {
        prises.push({ qui: this.acteurs[0], main: c, objet: this.objet.id, ou: b.versMonde(b.paume(c).centre), voulu: b.versMonde(m.centre.clone()) })
        poignet = Math.max(poignet, b.poignet(c))
      }
    }
    b.poserPieds()
    b.racine.updateMatrixWorld(true)
    return { tenus: tenu ? new Set([this.objet.id]) : new Set(), prises, poignet }
  }
}

/** Jusqu'où avance le corps (ses œufs, hors la tête et les mains) à cette hauteur et à cet écart du milieu, dans la pose
 *  du moment (repère du personnage ; le tour des œufs est négligé). */
function ventre(b: Personnage, x: number, y: number): number {
  let z = -Infinity
  for (const v of b.fiche.volumes) {
    if (v.genre !== 'corps' || v.k !== 'e' || v.os === b.fiche.ancres.tete.os || v.os.startsWith('hand') || v.os.startsWith('foot') || !v.c) continue
    const r = v.r as number[]
    const c = b.pointPorte(v.os, new Vector3(...v.c))
    const k = 1 - ((x - c.x) / r[0]) ** 2 - ((y - c.y) / r[1]) ** 2
    if (k > 0) z = Math.max(z, c.z + r[2] * Math.sqrt(k))
  }
  return z
}

const r2 = (x: number) => Math.round(x * 100) / 100
/** Tourner d'un lacet à l'autre par le plus court. */
function tourner(a: number, c: number, k: number): number {
  let d = c - a
  while (d > Math.PI) d -= 2 * Math.PI
  while (d < -Math.PI) d += 2 * Math.PI
  return a + d * k
}
