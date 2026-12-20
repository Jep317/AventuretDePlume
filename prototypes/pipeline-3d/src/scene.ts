// La scène de l'essai : Barnabé, debout devant la table, prend la pomme, la regarde, la repose.
//
// La scène est écrite en intentions (scene/essai.json) : où il se tient, quel objet, quelle main,
// comment l'objet se prend. Aucune position de main n'y figure. Ici on en déduit :
//   - où vient la paume : contre l'objet, à la distance que donnent le rayon de l'objet et
//     l'épaisseur de la paume ;
//   - de combien il se penche : le moins possible pour que le bras atteigne la prise sans se tendre ;
//   - de combien chaque doigt se ferme : jusqu'à toucher l'objet.
// Tant que l'objet est tenu, c'est lui qui mène : il suit son chemin, et la main est posée dessus
// à chaque image. Les pieds restent posés par le même calcul.
import { Quaternion, Vector3 } from 'three'
import type { Barnabe, Cote, Fermeture } from './barnabe'

export interface Boite { boite: [number, number, number]; centre: [number, number, number] }
export interface Essai {
  table: { en: [number, number]; volumes: Boite[]; dessus: { hauteur: number; largeur: number; profondeur: number } }
  pomme: { rayon: number; prise: 'paume'; sur: 'table'; en: [number, number] }
  barnabe: { devant: 'table'; recul: number; decale: number; main: Cote }
  /** Jeu laissé entre la peau et l'objet, pour que rien n'entre dans rien. */
  jeu: number
}

/** Ce que la scène dit d'une image, pour le contrôle. */
export interface Etat {
  tenu: boolean
  /** Où est le milieu de la paume, et où il devrait être pour tenir l'objet (monde). */
  paume: Vector3
  prise: Vector3
  penche: number
}

const lisse = (x: number) => {
  const t = Math.min(Math.max(x, 0), 1)
  return t * t * (3 - 2 * t)
}
const entre = (t: number, a: number, b: number) => lisse((t - a) / (b - a))
const mix = (a: number, b: number, k: number) => a + (b - a) * k

// Le déroulé, en secondes.
const T = { regarde: 0.5, part: 1.0, devant: 2.3, pose: 2.9, serre: 3.25, leve: 3.4, montre: 4.9, redescend: 6.9, repose: 8.4, lache: 8.75, recule: 9.3, fin: 10.6, boucle: 11.6 }

export class Scene {
  readonly duree = T.boucle
  /** La pomme, dans le monde. */
  readonly pomme = { position: new Vector3(), tour: new Quaternion() }
  /** Ce que la scène a décidé toute seule (affiché dans la page). */
  readonly choix: { penche: number; fermeture: Fermeture; ecartPaume: number; portee: number }
  private readonly b: Barnabe
  private readonly main: Cote
  private readonly r: number
  private readonly jeu: number
  /** Tout ce qui suit est dans le repère de Barnabé. */
  private readonly surTable: Vector3
  private readonly montre: Vector3
  private readonly rePrise: Quaternion
  private readonly reMontre: Quaternion
  private readonly pole: Vector3
  private readonly ecart: number
  private readonly dessus: number

  constructor(b: Barnabe, readonly def: Essai) {
    this.b = b
    this.main = def.barnabe.main
    this.r = def.pomme.rayon
    this.jeu = def.jeu
    this.dessus = def.table.dessus.hauteur
    const s = this.main === 'R' ? -1 : 1
    // Barnabé se tient devant la table, tourné vers elle.
    const bord = def.table.en[1] + def.table.dessus.profondeur / 2
    b.racine.position.set(def.table.en[0] + def.barnabe.decale, 0, bord + def.barnabe.recul)
    b.racine.rotation.y = Math.PI
    b.racine.updateMatrixWorld(true)
    const monde = new Vector3(def.table.en[0] + def.pomme.en[0], def.table.dessus.hauteur + this.r, def.table.en[1] + def.pomme.en[1])
    this.surTable = b.duMonde(monde.clone())
    // La prise « paume » d'une chose ronde posée : la main vient par le côté et un peu par-dessus,
    // les doigts vers l'avant. Pour la montrer, la paume se tourne vers le haut, devant le buste.
    const m = b.fiche.mains[this.main]
    this.ecart = this.r + m.demiEpaisseur + this.jeu
    this.rePrise = b.repereMain(new Vector3(0, -0.12, 1), new Vector3(-s * Math.cos(0.87), -Math.sin(0.87), 0))
    this.reMontre = b.repereMain(new Vector3(-s * 0.55, 0.1, 1), new Vector3(-s * 0.25, 1, -0.2))
    this.montre = new Vector3(s * 0.13, 0.72, 0.38)
    this.pole = new Vector3(s * 0.9, -0.35, -0.3)
    // Se pencher le moins possible : on essaie de plus en plus, et on garde la première pose où
    // l'épaule est assez près de la prise pour que le bras reste un peu plié.
    const paumeN = new Vector3(0, 0, 1).applyQuaternion(this.rePrise)
    const centre = this.surTable.clone().addScaledVector(paumeN, -this.ecart)
    const tour = this.rePrise.clone().multiply(b.repereMain(new Vector3(...m.doigts), new Vector3(...m.paume)).invert())
    const poignet = centre.clone().sub(new Vector3(...m.centre).sub(new Vector3(...m.poignet)).applyQuaternion(tour))
    let penche = 1
    let portee = 0
    for (let u = 0; u <= 1.0001; u += 0.05) {
      b.corps(0, u)
      portee = b.position(b.fiche.bras[this.main].os[0]).distanceTo(poignet) / b.longueurBras
      if (portee <= 0.93) {
        penche = u
        break
      }
    }
    this.choix = { penche, fermeture: b.fermeturePour(this.main, this.r, this.jeu), ecartPaume: this.ecart, portee }
  }

  /** Met Barnabé et la pomme dans leur pose de l'instant t. */
  poser(t0: number): Etat {
    const t = ((t0 % this.duree) + this.duree) % this.duree
    const b = this.b
    const c = this.main
    // 1. Le corps : il se penche pour prendre, se redresse pour montrer, se penche pour reposer.
    const u = this.choix.penche * (entre(t, T.part, T.devant) - entre(t, T.leve + 0.2, T.montre - 0.3) + entre(t, T.redescend, T.repose - 0.2) - entre(t, T.recule, T.fin))
    b.corps(t, u)
    b.poserPieds()
    // 2. La pomme : sur la table, ou sur son chemin quand elle est tenue.
    const tenu = t >= T.serre && t < T.lache
    const k = entre(t, T.leve, T.montre) - entre(t, T.redescend, T.repose)       // 0 : sur la table, 1 : montrée
    const centre = this.surTable.clone().lerp(this.montre, k)
    centre.y += 0.07 * Math.sin(Math.PI * Math.min(k * 1.6, 1)) * (1 - k)          // elle se soulève d'abord
    if (k > 0.999) centre.y += 0.006 * Math.sin((t - T.montre) * 2.4)             // il la soupèse
    const re = this.rePrise.clone().slerp(this.reMontre, lisse(k))
    const n = new Vector3(0, 0, 1).applyQuaternion(re)
    const prise = centre.clone().addScaledVector(n, -this.ecart)
    // 3. La main : libre, puis devant la prise, puis posée dessus.
    const approche = entre(t, T.part, T.devant) - entre(t, T.recule, T.fin)       // 0 : libre, 1 : à la prise
    const avance = entre(t, T.devant, T.pose) - entre(t, T.lache, T.recule)       // 0 : en retrait, 1 : au contact
    if (approche > 0) {
      const libre = b.mainLibre(c)
      const cible = prise.clone().addScaledVector(n, -0.07 * (1 - avance))
      cible.y += 0.03 * (1 - avance)
      // Pour aller sur un meuble, la main monte d'abord plus haut que son dessus, puis avance :
      // le chemin est une courbe tirée vers un point au-dessus de la main libre.
      const haut = new Vector3(mix(libre.centre.x, cible.x, 0.3), this.dessus + 0.25, libre.centre.z + 0.02)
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
    // 4. Le regard, les paupières, la queue, le bonnet.
    const poids = entre(t, T.regarde, T.part + 0.3) - entre(t, T.recule, T.fin)
    b.regarder(centre, poids)
    b.ajouter('head', new Vector3(0, 0, 1), 0.06 * Math.sin(t * 1.3) * lisse(k))
    let clin = 0
    for (const tc of [0.35, 4.2, 5.9, 9.6]) clin = Math.max(clin, 1 - Math.abs(t - tc - 0.09) / 0.09)
    b.paupieres(Math.max(0, clin) * 0.92 + 0.12 * lisse(k))
    b.ajouter('tail', new Vector3(0, 1, 0), 0.35 * Math.sin(t * 7) * lisse(k))
    b.bonnet()
    b.racine.updateMatrixWorld(true)
    // 5. La pomme tenue suit la main qui la tient ; sinon elle repose sur la table.
    const p = b.paume(c)
    if (tenu) {
      this.pomme.position.copy(b.versMonde(centre.clone()))
      this.pomme.tour.copy(b.racine.quaternion).multiply(re).multiply(this.rePrise.clone().invert())
    } else {
      this.pomme.position.copy(b.versMonde(this.surTable.clone()))
      this.pomme.tour.copy(b.racine.quaternion)
    }
    return { tenu, paume: b.versMonde(p.centre), prise: b.versMonde(prise), penche: u }
  }
}
