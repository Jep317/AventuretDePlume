// La vie des personnages entre les gestes utiles (né au quai vivant, lot C du 21/12) :
//   - Vivant : personne n'est immobile. Il cligne des yeux, jette des coups d'œil autour de lui, joue de petits
//     gestes de la bibliothèque quand on le lui demande (joie, saluer, oui…) ou de lui-même (son répertoire),
//     et tient des poses (montrerR…) qui s'installent et s'en vont doucement ;
//   - sauter / Sautiller : se déplacer sans marcher, par sauts (élan accroupi, arc, réception). Généralisé
//     depuis le saut du bateau au quai (tableau 3), au deuxième besoin : Margot et Plume sautillent.
// Rien de propre à un personnage ni à une scène : la page dit qui, où, quand. Les mouvements viennent de la
// bibliothèque commune (atelier/fabrique/mouvements.py), dosés comme des couches (Personnage.mouvoir).
import { Quaternion, Vector3 } from 'three'
import { entre } from './gestes'
import type { Couche, Personnage } from './personnage'

// ─── Les sauts ───────────────────────────────────────────────────────────────
export interface FormeSaut {
  /** hauteur de l'arc au-dessus de la ligne droite (m) */
  hauteur: number
  /** durées : l'élan (accroupi), le vol, la réception (s) */
  elan: number
  vol: number
  recue: number
  /** combien on s'accroupit à l'élan et à la réception (0 à 1, pose « accroupir ») */
  accroupi: number
}
/** Le grand saut (du bateau au quai), et le petit saut d'un oiseau qui se déplace. */
export const GRAND: FormeSaut = { hauteur: 0.32, elan: 0.35, vol: 0.6, recue: 0.35, accroupi: 0.5 }
export const PETIT: FormeSaut = { hauteur: 0.07, elan: 0.16, vol: 0.28, recue: 0.16, accroupi: 0.3 }
/** Les petits sauts d'une promenade (la tournée) : plus vifs, pour aller d'un lieu à l'autre sans traîner (Jérémie, 21/12 : « c'est lent »). */
export const VIF: FormeSaut = { hauteur: 0.08, elan: 0.09, vol: 0.22, recue: 0.09, accroupi: 0.26 }
export const dureeSaut = (f: FormeSaut) => f.elan + f.vol + f.recue

export interface ImageSaut { pos: Vector3; accroupi: number; enLair: boolean }

/** Un saut de `de` à `a` à l'instant t (0 : l'élan commence). */
export function sauter(t: number, de: Vector3, a: Vector3, f: FormeSaut): ImageSaut {
  const t1 = f.elan, t2 = f.elan + f.vol
  if (t < t1) return { pos: de.clone(), accroupi: f.accroupi * entre(t, 0, t1), enLair: false }
  if (t < t2) {
    const k = (t - t1) / f.vol
    const pos = de.clone().lerp(a, k)
    pos.y += Math.sin(Math.PI * k) * f.hauteur
    // l'élan se déplie au décollage, les jambes se replient un peu avant de toucher
    return { pos, accroupi: f.accroupi * (1 - entre(t, t1, t1 + 0.1)) + 0.25 * f.accroupi * entre(t, t2 - 0.12, t2), enLair: true }
  }
  const u = Math.min(t, t2 + f.recue)
  return { pos: a.clone(), accroupi: 0.9 * f.accroupi * entre(u, t2, t2 + 0.06) * (1 - entre(u, t2 + 0.06, t2 + f.recue)), enLair: false }
}

/** Tourne doucement un lacet vers un autre (par le plus court), à chaque image : rend le nouveau lacet. Pour qu'un
 *  personnage se tourne vers nous avant un grand geste (saluer, la joie) quand un meuble est à côté de lui. */
export function tourner(lacet: number, vers: number, dt: number, vite = 7): number {
  const d = Math.atan2(Math.sin(vers - lacet), Math.cos(vers - lacet))
  return lacet + d * Math.min(1, dt * vite)
}

/** Une suite de petits sauts par des points (le premier est le départ), avec une courte pause entre deux. */
export class Sautiller {
  readonly duree: number
  private readonly pas: number
  constructor(readonly points: Vector3[], readonly f: FormeSaut = PETIT, readonly pause = 0.08) {
    this.pas = dureeSaut(f) + pause
    this.duree = Math.max(0, points.length - 1) * this.pas
  }
  /** Le déplacement à l'instant t : la position, l'accroupi, et le lacet du chemin (vers où l'on va). */
  a(t: number): ImageSaut & { lacet: number; fini: boolean } {
    const n = this.points.length - 1
    if (n <= 0) return { pos: this.points[0].clone(), accroupi: 0, enLair: false, lacet: 0, fini: true }
    const i = Math.min(Math.floor(Math.max(t, 0) / this.pas), n - 1)
    const de = this.points[i], a = this.points[i + 1]
    const s = sauter(Math.max(t, 0) - i * this.pas, de, a, this.f)
    return { ...s, lacet: Math.atan2(a.x - de.x, a.z - de.z), fini: t >= this.duree }
  }
}

// ─── Le repos vivant ─────────────────────────────────────────────────────────
interface GesteEnCours { nom: string; t: number; duree: number; poids: number; tenir: () => void }

export class Vivant {
  private gestes: GesteEnCours[] = []
  private poses = new Map<string, { u: number; cible: number }>()
  private horloge = 0
  private prochainClin: number
  private clinDebut = -9
  private prochainCoup: number
  private coup: { debut: number; fin: number; dir: Vector3 } | null = null
  private prochainGeste: number
  private alea: () => number
  /** S'il peut faire de lui-même un geste de son répertoire (la page l'éteint pendant un geste utile). */
  libre = true
  /** Ce que la page retient d'un geste en cours (0 : rien du geste, 1 : tout) : un oiseau replie ses ailes pour passer une
   *  porte (voler.ts, EnVol.passages). */
  readonly retenue = new Map<string, number>()

  constructor(readonly b: Personnage, readonly o: { graine?: number; repertoire?: { nom: string; poids?: number }[]; calme?: number } = {}) {
    let s = (o.graine ?? 7) * 9301 + 49297
    this.alea = () => ((s = (s * 9301 + 49297) % 233280) / 233280)
    this.prochainClin = 1 + this.alea() * 3
    this.prochainCoup = 2 + this.alea() * 3
    this.prochainGeste = (o.calme ?? 6) * (0.6 + this.alea())
  }

  /** Joue un geste de la bibliothèque une fois ; tenue à sa fin. */
  jouer(nom: string, poids = 1): Promise<void> {
    return new Promise((tenir) => this.gestes.push({ nom, t: 0, duree: this.b.duree(nom), poids, tenir }))
  }
  /** Un geste est-il en cours ? */
  occupe(): boolean { return this.gestes.length > 0 }

  /** Tient une pose (`u` de 0 à 1), qui s'installe doucement ; 0 la retire. */
  tenir(nom: string, u: number): void {
    const p = this.poses.get(nom)
    if (p) p.cible = u
    else this.poses.set(nom, { u: 0, cible: u })
  }

  /** Où en est une pose tenue (0 si elle n'est pas tenue). */
  dose(nom: string): number { return this.poses.get(nom)?.u ?? 0 }

  image(dt: number): void {
    this.horloge += dt
    for (const g of this.gestes) g.t += dt
    for (const g of this.gestes.filter((x) => x.t >= x.duree)) g.tenir()
    this.gestes = this.gestes.filter((g) => g.t < g.duree)
    for (const [nom, p] of this.poses) {
      p.u += Math.sign(p.cible - p.u) * Math.min(Math.abs(p.cible - p.u), dt / 0.35)
      if (p.u <= 0 && p.cible <= 0) this.poses.delete(nom)
    }
    // Le clin d'œil : toutes les 2 à 5 secondes, 0,16 s.
    if (this.horloge >= this.prochainClin) { this.clinDebut = this.horloge; this.prochainClin = this.horloge + 2 + this.alea() * 3 }
    // Le coup d'œil autour : toutes les 3 à 7 secondes, pendant 0,8 à 1,6 s, vers un côté au hasard.
    if (!this.coup && this.horloge >= this.prochainCoup) {
      const a = (this.alea() - 0.5) * 2.4
      this.coup = { debut: this.horloge, fin: this.horloge + 0.8 + this.alea() * 0.8, dir: new Vector3(Math.sin(a), (this.alea() - 0.4) * 0.5, Math.cos(a)) }
    }
    if (this.coup && this.horloge >= this.coup.fin) { this.coup = null; this.prochainCoup = this.horloge + 3 + this.alea() * 4 }
    // Un geste de son répertoire, de temps en temps, s'il est libre.
    const rep = this.o.repertoire ?? []
    if (rep.length && this.horloge >= this.prochainGeste) {
      if (this.libre && !this.occupe()) {
        const g = rep[Math.floor(this.alea() * rep.length)]
        void this.jouer(g.nom, g.poids ?? 0.6)
      }
      this.prochainGeste = this.horloge + (this.o.calme ?? 6) * (0.6 + this.alea())
    }
  }

  /** Les couches à donner à Personnage.mouvoir (gestes en cours, poses tenues), plus celles de la page. */
  couches(plus: Couche[] = []): Couche[] {
    return [
      ...[...this.poses].filter(([, p]) => p.u > 0.001).map(([nom, p]) => ({ nom, u: p.u })),
      ...this.gestes.map((g) => ({ nom: g.nom, t: g.t, poids: g.poids * (this.retenue.get(g.nom) ?? 1) })),
      ...plus,
    ]
  }

  /** Les paupières du clin d'œil (0 ouvertes, 1 fermées). */
  clin(): number {
    const t = this.horloge - this.clinDebut
    return t < 0 || t > 0.16 ? 0 : Math.sin((Math.PI * t) / 0.16)
  }

  /**
   * Où regarder : la cible de la page, ou, pendant un coup d'œil, un point à côté (dans le monde).
   * `poids` de 0 à 1 : la force du coup d'œil (0 : il ne quitte pas la cible des yeux, quand on lui parle).
   */
  regard(cible: Vector3, poids = 1): Vector3 {
    if (!this.coup || poids <= 0) return cible
    const k = Math.min(entre(this.horloge, this.coup.debut, this.coup.debut + 0.25), 1 - entre(this.horloge, this.coup.fin - 0.25, this.coup.fin)) * poids
    const tete = this.b.versMonde(this.b.position('head'))
    const ailleurs = tete.clone().add(this.coup.dir.clone().applyQuaternion(this.b.racine.quaternion).multiplyScalar(2))
    return cible.clone().lerp(ailleurs, k)
  }
}

// ─── Une image de repos vivant ───────────────────────────────────────────────
/**
 * Joue une image d'un personnage au repos vivant : ses couches (gestes, poses, plus celles de la page), les pieds
 * au sol, le regard (avec les coups d'œil, retenus s'il écoute), l'humeur, le clin d'œil et la bouche.
 * Né au quai (arrivee.ts, Plume et Margot), rendu commun au deuxième usage (la poste : Plume et Barnabé).
 */
export function vivre(b: Personnage, vie: Vivant, o: { t: number; plus?: Couche[]; regard: Vector3; ecoute?: boolean; humeur?: Record<string, number>; bouche?: number; fond?: string }): void {
  // `fond` : le mouvement de fond (« nager » pour un castor dans l'eau : ses pieds restent libres).
  b.mouvoir(o.t, vie.couches(o.plus ?? []), o.fond)
  if (!o.fond) b.poserPieds()
  const cl = b.duMonde(vie.regard(o.regard, o.ecoute ? 0.2 : 1).clone())
  const cou = b.fiche.cou
  b.regarder(cl, 0.8, cou.lacet, cou.haut, cou.bas)
  b.exprimer(o.humeur ?? {}, { paupieres: vie.clin(), machoire: o.bouche ?? 0 })
  b.yeux(cl, 1)
  b.pendre()
  b.racine.updateMatrixWorld(true)
}

// ─── Montrer quelque chose ───────────────────────────────────────────────────
/**
 * Montrer de la main UNE chose (un tas de lettres…) et pas seulement « devant soi » : à jouer après vivre(), avec la
 * pose `montrer<cote>` tenue. Le bras de la pose (index tendu, coude, poignet) est tourné d'un bloc autour de
 * l'épaule pour que la main aille vers `cible` (dans le monde) ; `k` de 0 à 1 dose cette rotation (on lui donne
 * l'avancée de la pose, pour qu'elle s'installe et s'en aille avec elle). Né à la poste (B4, « le pire, c'est ça »).
 */
export function montrerVers(b: Personnage, cote: 'L' | 'R', cible: Vector3, k: number): void {
  if (k <= 0.001) return
  const libre = b.mainLibre(cote)
  const epaule = b.position(b.fiche.bras[cote].os[0])
  const bras = libre.centre.clone().sub(epaule)
  const vers = b.duMonde(cible.clone()).sub(epaule).normalize()
  const q = new Quaternion().slerp(new Quaternion().setFromUnitVectors(bras.clone().normalize(), vers), Math.min(1, k))
  // le bras se tend un peu plus que dans la pose (la poserMain arrête la main au bout du bras)
  const tendu = bras.clone().applyQuaternion(q).multiplyScalar(1 + 0.3 * Math.min(1, k))
  b.poserMain(cote, epaule.clone().add(tendu), q.clone().multiply(libre.repere), libre.coude.clone().applyQuaternion(q))
  b.racine.updateMatrixWorld(true)
}
