// Le geste « prendre, montrer, reposer » : un personnage, debout devant un meuble, prend un objet
// posé dessus, le regarde, le repose.
//
// Le tableau dit qui, quel objet, quelle main. Tout le reste se déduit des fiches :
//   - où vient la paume : contre l'objet, à la distance que donnent le rayon de la prise et
//     l'épaisseur de la paume ;
//   - comment la main est tournée : ses doigts prolongent le bras (de l'épaule vers la prise) ;
//   - de combien il se penche : le moins possible pour que le bras atteigne la prise sans se tendre ;
//   - de combien chaque doigt se ferme : jusqu'à toucher l'objet.
// Ce qui ne se déduit pas (par où la main arrive, où part le coude) est un PLAN : quelques nombres
// que l'on ne règle pas à la main. `plans()` propose des façons de faire, de la plus naturelle à
// la moins naturelle, et c'est le contrôle qui garde la première qui ne traverse rien
// (outils/controle.ts). Tant que l'objet est tenu, c'est lui qui mène : il suit son chemin, et la
// main est posée dessus à chaque image.
import { Quaternion, Vector3 } from 'three'
import type { Cote, Fermeture, Personnage, V3 } from './personnage'
import type { Geste, ImageGeste } from './gestes'
import type { Objet, Tableau } from './tableau'

export interface Plan {
  /** Par où la main arrive sur l'objet : hauteur (0 : par le côté, π/2 : par-dessus) et tour (0 : par son côté, π/2 : par-devant). */
  elev: number
  azim: number
  /** Les doigts tournés autour de la paume, par rapport au prolongement du bras. */
  vrille: number
  /** Où part le coude : 0 dehors, 1 vers le bas, 2 vers l'arrière. */
  pole: number
  /** Penché en plus du strict nécessaire (0 à 1). */
  penchePlus: number
  /** Le personnage avancé vers le meuble (mètres ; négatif : reculé). */
  avance: number
  /** De combien la tête suit l'objet du regard (1 : autant que le cou le permet ; moins : les yeux font le reste). */
  tete: number
  /** Où l'objet est montré : 0 devant le buste, 1 plus bas et plus loin, 2 plus sur le côté. */
  montre: number
}
export const PLAN: Plan = { elev: 0.87, azim: 0, vrille: 0, pole: 0, penchePlus: 0, avance: 0, tete: 1, montre: 0 }

/** Ce que l'on peut changer à un plan, réglage par réglage : la valeur naturelle d'abord. */
export const REGLAGES: { [K in keyof Plan]: number[] } = {
  elev: [0.87, 1.15, 0.6, 1.4],
  azim: [0, 0.5, 1.0],
  vrille: [0, -0.35, 0.35],
  pole: [0, 1, 2],
  penchePlus: [0, 0.15, 0.3],
  avance: [0, 0.03, 0.06, 0.09, 0.12, -0.03, -0.06],
  tete: [1, 0.6, 0.3],
  montre: [0, 1, 2],
}

/** Ce que le geste dit d'une image, pour le contrôle. */
export interface Etat {
  tenu: boolean
  /** Où est le milieu de la paume, et où il devrait être pour tenir l'objet (monde). */
  paume: Vector3
  prise: Vector3
  penche: number
  /** L'angle du poignet (0 : la main prolonge le bras). */
  poignet: number
}

const lisse = (x: number) => {
  const t = Math.min(Math.max(x, 0), 1)
  return t * t * (3 - 2 * t)
}
const entre = (t: number, a: number, b: number) => lisse((t - a) / (b - a))
const mix = (a: number, b: number, k: number) => a + (b - a) * k

// Le déroulé, en secondes.
const T = { regarde: 0.5, part: 1.0, devant: 2.3, pose: 2.9, serre: 3.25, leve: 3.4, montre: 4.9, redescend: 6.9, repose: 8.4, lache: 8.75, recule: 9.3, fin: 10.6, boucle: 11.6 }
const POLES: [number, number, number][] = [[0.9, -0.35, -0.3], [0.5, -0.85, -0.15], [0.45, -0.3, -0.85]]

export class PrendreMontrer implements Geste {
  readonly duree = T.boucle
  get acteurs(): string[] {
    return [this.qui]
  }
  readonly qui: string
  readonly b: Personnage
  readonly objet: Objet
  readonly main: Cote
  /** Ce que le geste a décidé (affiché dans la page, écrit dans le contrôle). */
  choix!: { plan: Plan; penche: number; fermeture: Fermeture; ecartPaume: number; portee: number }
  private readonly r: number
  private readonly jeu: number
  private readonly dessus: number
  private readonly L: number
  /** Tout ce qui suit est dans le repère du personnage. */
  private surTable = new Vector3()
  private montre = new Vector3()
  private rePrise = new Quaternion()
  private reMontre = new Quaternion()
  private pole = new Vector3()
  private ecart = 0

  constructor(readonly tableau: Tableau, plan: Plan = PLAN) {
    const g = tableau.def.geste!
    this.qui = g.qui
    this.b = tableau.persos.get(g.qui)!
    this.objet = tableau.objets.get(g.objet)!
    this.main = g.main
    this.r = this.objet.prise('paume').rayon
    this.jeu = tableau.def.jeu
    const sur = tableau.def.objets.find((o) => o.id === g.objet)!.sur!
    this.dessus = tableau.meubles.get(sur)!.appui().hauteur
    this.L = this.b.longueurBras
    this.regler(plan)
  }

  /** Applique un plan : place le personnage, et en déduit la prise, le penché, la fermeture des doigts. */
  regler(plan: Plan): void {
    const b = this.b
    const c = this.main
    const s = c === 'R' ? -1 : 1
    this.tableau.placer(this.qui, plan.avance)
    this.surTable = b.duMonde(this.tableau.pose(this.objet.id))
    const m = b.fiche.mains[c]
    this.ecart = this.r + m.demiEpaisseur + this.jeu
    // La paume regarde l'objet : par le côté de la main et un peu par-dessus, ou autrement selon le plan.
    const n = new Vector3(-s * Math.cos(plan.azim) * Math.cos(plan.elev), -Math.sin(plan.elev), Math.sin(plan.azim) * Math.cos(plan.elev))
    const centre = this.surTable.clone().addScaledVector(n, -this.ecart)
    const epaule = b.fiche.bras[c].os[0]
    // Les doigts prolongent le bras : de l'épaule vers la prise, ramené dans le plan de la paume.
    const doigts = (depuis: Vector3, vers: Vector3, normale: Vector3, vrille: number) => {
      const d = vers.clone().sub(depuis)
      d.addScaledVector(normale, -d.dot(normale)).normalize()
      return d.applyAxisAngle(normale, -s * vrille)
    }
    // Se pencher le moins possible : on essaie de plus en plus, et on garde la première pose où
    // l'épaule est assez près de la prise pour que le bras reste un peu plié.
    let penche = 1
    let portee = 0
    for (let u = 0; u <= 1.0001; u += 0.05) {
      b.mouvoir(0, [{ nom: 'pencher', u }])
      const ep = b.position(epaule)
      this.rePrise = b.repereMain(doigts(ep, centre, n, plan.vrille), n)
      portee = ep.distanceTo(b.poignetPour(c, centre, this.rePrise)) / this.L
      if (portee <= 0.93) {
        penche = u
        break
      }
    }
    penche = Math.min(1, penche + plan.penchePlus)
    b.mouvoir(0, [{ nom: 'pencher', u: penche }])
    const dPrise = doigts(b.position(epaule), centre, n, plan.vrille)
    this.rePrise = b.repereMain(dPrise, n)
    // Pour montrer l'objet : la paume vers le haut, devant le buste, à portée de regard.
    const corps = b.fiche.ancres.corps
    const E = b.fiche.bras[c].epaule
    const M = [[0.65, 0.3, 0.45], [0.65, 0.42, 0.55], [1.0, 0.32, 0.42]][plan.montre]
    const nm = new Vector3(-s * 0.25, 1, -0.2).normalize()
    b.mouvoir(0)
    const ep0 = b.position(epaule)
    // Où le corps s'arrête devant, à cette hauteur et à cet écart du milieu (les œufs du ventre et du buste, grossis de l'objet).
    const marge = this.r + m.demiEpaisseur + 0.02
    const devant = (x: number, y: number) => {
      let z = -1
      for (const v of b.fiche.volumes) {
        if (v.k !== 'e' || v.genre !== 'corps' || (v.partie !== 'hips' && v.partie !== 'chest')) continue
        const c0 = v.c!, r = v.r as V3
        const q = 1 - ((x - c0[0]) / (r[0] + marge)) ** 2 - ((y - c0[1]) / (r[1] + marge)) ** 2
        if (q > 0) z = Math.max(z, c0[2] + (r[2] + marge) * Math.sqrt(q))
      }
      return z
    }
    // Le point voulu, puis, s'il est hors de portée (un bras court devant un corps rond), on le
    // rapproche du corps, et s'il le faut on l'écarte vers le côté, là où le corps est moins épais.
    let mx = Math.abs(E[0]) * M[0]
    // (jamais plus bas que le dessus du meuble d'où il vient : la main qui le porte passe au-dessus)
    const my = Math.max(E[1] - M[1] * this.L, this.dessus + this.ecart + m.demiEpaisseur + 0.03)
    let mz = (corps.centre?.[2] ?? 0) + (corps.rayons?.[2] ?? 0.2) + M[2] * this.L
    const repere = () => {
      this.montre = new Vector3(s * mx, my, mz)
      const dm = doigts(ep0, this.montre.clone().addScaledVector(nm, -this.ecart), nm, 0)
      dm.x += -s * 0.35
      this.reMontre = b.repereMain(dm, nm)
      return ep0.distanceTo(b.poignetPour(c, this.montre.clone().addScaledVector(nm, -this.ecart), this.reMontre)) / this.L
    }
    let porteeMontre = repere()
    for (let tour = 0; tour < 40 && porteeMontre > 0.95; tour++) {
      const zmin = devant(mx, my)
      if (mz - 0.01 >= zmin) mz -= 0.01
      else { mx += 0.01; mz = Math.max(devant(mx, my), mz - 0.01) }
      porteeMontre = repere()
    }
    const P = POLES[plan.pole]
    this.pole = new Vector3(s * P[0], P[1], P[2])
    const appui = { doigts: dPrise, paume: n, hauteur: centre.y, dessus: this.dessus }
    this.choix = { plan, penche, fermeture: b.fermeturePour(c, this.r, this.jeu, appui), ecartPaume: this.ecart, portee }
  }

  /** La même image, dite comme tout geste la dit au contrôle (src/gestes.ts). */
  jouer(t: number): ImageGeste {
    const e = this.poser(t)
    return { tenus: new Set(e.tenu ? [this.objet.id] : []), prises: e.tenu ? [{ qui: this.qui, main: this.main, objet: this.objet.id, ou: e.paume, voulu: e.prise }] : [], poignet: e.poignet }
  }

  /** Met le personnage et l'objet dans leur pose de l'instant t. */
  poser(t0: number): Etat {
    const t = ((t0 % this.duree) + this.duree) % this.duree
    const b = this.b
    const c = this.main
    const k0 = this.L / 0.44                                                       // les distances d'approche suivent la taille du bras
    // 1. Le corps : il se penche pour prendre, se redresse pour montrer, se penche pour reposer.
    const u = this.choix.penche * (entre(t, T.part, T.devant) - entre(t, T.leve + 0.2, T.montre - 0.3) + entre(t, T.redescend, T.repose - 0.2) - entre(t, T.recule, T.fin))
    b.mouvoir(t, [{ nom: 'pencher', u }])
    b.poserPieds()
    // 2. L'objet : sur le meuble, ou sur son chemin quand il est tenu.
    const tenu = t >= T.serre && t < T.lache
    const k = entre(t, T.leve, T.montre) - entre(t, T.redescend, T.repose)       // 0 : posé, 1 : montré
    const centre = this.surTable.clone().lerp(this.montre, k)
    centre.y += 0.07 * k0 * Math.sin(Math.PI * Math.min(k * 1.6, 1)) * (1 - k)     // il se soulève d'abord
    if (k > 0.999) centre.y += 0.006 * Math.sin((t - T.montre) * 2.4)             // il le soupèse
    const re = this.rePrise.clone().slerp(this.reMontre, lisse(k))
    const n = new Vector3(0, 0, 1).applyQuaternion(re)
    const prise = centre.clone().addScaledVector(n, -this.ecart)
    // 3. La main : libre, puis devant la prise, puis posée dessus.
    const approche = entre(t, T.part, T.devant) - entre(t, T.recule, T.fin)       // 0 : libre, 1 : à la prise
    const avance = entre(t, T.devant, T.pose) - entre(t, T.lache, T.recule)       // 0 : en retrait, 1 : au contact
    if (approche > 0) {
      const libre = b.mainLibre(c)
      const cible = prise.clone().addScaledVector(n, -0.07 * k0 * (1 - avance))
      cible.y += 0.03 * k0 * (1 - avance)
      // Pour aller sur un meuble, la main monte d'abord plus haut que son dessus, puis avance :
      // le chemin est une courbe tirée vers un point au-dessus de la main libre.
      const haut = new Vector3(mix(libre.centre.x, cible.x, 0.3), this.dessus + 0.57 * this.L, libre.centre.z + 0.02)
      const a = approche
      const ou = libre.centre.clone().multiplyScalar((1 - a) * (1 - a)).addScaledVector(haut, 2 * a * (1 - a)).addScaledVector(cible, a * a)
      // Le coude part d'où le corps le portait : pas de sursaut quand la main quitte le repos.
      const pole = libre.coude.lerp(this.pole, lisse(approche * 2.5)).normalize()
      b.poserMain(c, ou, libre.repere.slerp(re, approche), pole)
    }
    const serre = entre(t, T.pose, T.serre) - entre(t, T.lache - 0.05, T.lache + 0.3)
    const f = this.choix.fermeture
    const ouvert = 0.2 * (1 - approche) + 0.02
    b.fermer(c, { doigts: f.doigts.map((g) => mix(ouvert, g, serre)), pouce: mix(0.05, f.pouce, serre) })
    // 4. Le regard, les paupières, la queue, ce qui pend.
    const poids = entre(t, T.regarde, T.part + 0.3) - entre(t, T.recule, T.fin)
    const cou = b.fiche.cou
    b.regarder(centre, poids * this.choix.plan.tete, cou.lacet, cou.haut, cou.bas)
    b.ajouter('head', new Vector3(0, 0, 1), 0.06 * Math.sin(t * 1.3) * lisse(k))
    let clin = 0
    for (const tc of [0.35, 4.2, 5.9, 9.6]) clin = Math.max(clin, 1 - Math.abs(t - tc - 0.09) / 0.09)
    b.exprimer({ content: 0.8 * lisse(k) }, { paupieres: Math.max(0, clin) * 0.92 })
    b.yeux(centre, poids)
    b.ajouter('tail', new Vector3(0, 1, 0), 0.35 * Math.sin(t * 7) * lisse(k))
    b.pendre()
    b.racine.updateMatrixWorld(true)
    // 5. L'objet tenu suit la main qui le tient ; sinon il repose sur son meuble.
    const p = b.paume(c)
    if (tenu) {
      this.objet.position.copy(b.versMonde(centre.clone()))
      this.objet.tour.copy(b.racine.quaternion).multiply(re).multiply(this.rePrise.clone().invert())
    } else {
      this.objet.position.copy(b.versMonde(this.surTable.clone()))
      this.objet.tour.copy(b.racine.quaternion)
    }
    this.objet.racine.updateMatrixWorld(true)
    return { tenu, paume: b.versMonde(p.centre), prise: b.versMonde(prise), penche: u, poignet: approche > 0.5 ? b.poignet(c) : 0 }
  }
}
