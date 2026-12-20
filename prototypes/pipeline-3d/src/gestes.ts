// Les gestes de base, communs à tous les personnages et à tous les objets. Aucun nom de scène ni de
// personnage ici : tout se lit dans les fiches (la main du personnage, la prise de l'objet).
//
//  - `Pince` : prendre une chose plate du bout des doigts (lettre, carte, poignée). Les doigts se
//    posent d'un côté, le pouce de l'autre, à la distance que donne l'épaisseur de la prise.
//  - `atteindre` : de combien se pencher pour qu'un bras arrive à un point sans se tendre.
//  - `chemin` : la courbe d'une main libre vers un point, en passant au-dessus d'un obstacle.
//  - les petites fonctions de temps (`lisse`, `entre`, `mix`).
import { Matrix4, Quaternion, Vector3 } from 'three'
import type { Cote, Fermeture, Personnage } from './personnage'

/** Ce qu'un geste dit d'une image, pour le contrôle (src/juger.ts). Tout est dans le monde. */
export interface ImageGeste {
  /** Les objets tenus en ce moment. */
  tenus: Set<string>
  /** Chaque main qui tient, ou qui touche l'objet pour le prendre ou le lâcher : où elle serre vraiment (`ou`), où elle
   *  devrait serrer (`voulu`). `mesure: false` : la main s'ouvre ou se ferme, l'écart n'est pas jugé. */
  prises: { qui: string; main: Cote; objet: string; ou: Vector3; voulu: Vector3; mesure?: boolean }[]
  /** L'angle du poignet le plus plié parmi les mains qui tiennent. */
  poignet: number
  /** Un objet qui entre dans un meuble par une ouverture (fente) que ses volumes ne montrent pas : la paire n'est pas jugée. */
  passages?: { objet: string; meuble: string }[]
}

/** Un geste joué par un ou plusieurs personnages d'un tableau, qui se rejoue en boucle. */
export interface Geste {
  readonly duree: number
  /** Les personnages qui jouent (les autres restent au repos). */
  readonly acteurs: string[]
  jouer(t: number): ImageGeste
}

export const lisse = (x: number) => {
  const t = Math.min(Math.max(x, 0), 1)
  return t * t * (3 - 2 * t)
}
export const entre = (t: number, a: number, b: number) => lisse((t - a) / (b - a))
export const mix = (a: number, b: number, k: number) => a + (b - a) * k

const _m = new Matrix4()
const _m2 = new Matrix4()

/** La rotation qui amène deux directions (a, b, non parallèles) sur deux autres (A, B). */
export function amener(a: Vector3, b: Vector3, A: Vector3, B: Vector3): Quaternion {
  const base = (x: Vector3, y: Vector3, m: Matrix4) => {
    const u = x.clone().normalize()
    const w = new Vector3().crossVectors(u, y).normalize()
    const v = new Vector3().crossVectors(w, u)
    return m.makeBasis(u, v, w)
  }
  return new Quaternion().setFromRotationMatrix(base(A, B, _m).multiply(base(a, b, _m2).transpose()))
}

/**
 * Prendre du bout des doigts : les trois doigts dessus, le pouce dessous. Calculé une fois par main
 * et par épaisseur, au repos, à partir de la forme de la main écrite dans la fiche.
 */
export class Pince {
  /** Le point serré, la direction pouce → doigts, la direction des doigts : au repos, repère du personnage. */
  readonly point: Vector3
  readonly machoire: Vector3
  readonly doigts: Vector3
  readonly fermeture: Fermeture
  /** De combien les bouts serrent : l'écart qui reste entre le bout du doigt et le bout du pouce, moins l'épaisseur (doit être ≥ 0). */
  readonly ecart: number
  /** De combien le bout des doigts dépasse le point serré, dans le sens des doigts (pour ne pas cogner ce qui est devant). */
  readonly depasse: number
  private readonly bouts: { doigt: { os: string; bout: Vector3; r: number }; pouce: { os: string; bout: Vector3; r: number } }

  constructor(readonly b: Personnage, readonly cote: Cote, readonly epaisseur: number, readonly jeu: number) {
    const m = b.fiche.mains[cote]
    const H = b.fiche.charnieres
    const o = b.fiche.os
    const v3 = (a: number[]) => new Vector3(a[0], a[1], a[2])
    // Les deux phalanges d'un doigt (et le pouce) pour une fermeture donnée, au repos.
    const phalanges = (i: number, g: number): [Vector3, Vector3, Vector3] => {
      const d = m.chaine[i]
      const h1 = H[d.os[0]], h2 = H[d.os[1]]
      const a1 = (h1.a - h1.de) * g
      const a2 = a1 + (h2.a - h2.de) * g
      const axe = v3(d.axe)
      const p0 = v3(o[d.os[0]].tete)
      const p1 = p0.clone().add(v3(o[d.os[0]].bout).sub(p0).applyAxisAngle(axe, a1))
      return [p0, p1, p1.clone().add(v3(o[d.os[1]].bout).sub(v3(o[d.os[1]].tete)).applyAxisAngle(axe, a2))]
    }
    const boutPouce = (g: number) => v3(m.pouce.base).add(v3(m.pouce.dir).multiplyScalar(m.pouce.len).applyAxisAngle(v3(H[m.pouce.os].axe), H[m.pouce.os].a * g))
    // Le point d'un doigt le plus proche du bout du pouce : sur quelle phalange (0, 1), où (0 à 1).
    const proche = (ph: Vector3[], p: Vector3) => {
      let best = { k: 0, t: 0, q: ph[0], d: Infinity }
      for (const k of [0, 1]) {
        const a = ph[k], ab = ph[k + 1].clone().sub(a)
        const t = Math.min(Math.max(p.clone().sub(a).dot(ab) / ab.lengthSq(), 0), 1)
        const q = a.clone().addScaledVector(ab, t)
        const d = q.distanceTo(p)
        if (d < best.d) best = { k, t, q, d }
      }
      return best
    }
    // Une main de dessin animé n'a pas de bouts qui se rejoignent : la chose plate est serrée entre le
    // bout du pouce et le doigt le plus proche (le côté de sa phalange, comme on tient une clé).
    // On cherche la fermeture la plus douce qui laisse entre eux juste l'épaisseur.
    const voulu = epaisseur + 2 * jeu
    let mieux = { i: 0, g: 0, gp: 0, note: Infinity, ecart: 0 }
    for (let i = 0; i < m.chaine.length; i++) {
      for (let g = 0.05; g <= 0.9001; g += 0.02) {
        const ph = phalanges(i, g)
        for (let gp = 0; gp <= 1.0001; gp += 0.02) {
          const p = boutPouce(gp)
          const q = proche(ph, p)
          const ecart = q.d - m.chaine[i].r - m.pouce.r - voulu
          if (ecart < 0) continue
          const note = ecart * 10 + g * 0.002 + gp * 0.001
          if (note < mieux.note) mieux = { i, g, gp, note, ecart }
        }
      }
    }
    const i = mieux.i
    const ph = phalanges(i, mieux.g)
    const p = boutPouce(mieux.gp)
    const q = proche(ph, p)
    const rD = m.chaine[i].r, rP = m.pouce.r
    this.machoire = q.q.clone().sub(p).normalize()
    this.point = p.clone().addScaledVector(this.machoire, rP + jeu + epaisseur / 2)
    const long = ph[2].clone().sub(v3(m.centre))
    this.doigts = long.addScaledVector(this.machoire, -long.dot(this.machoire)).normalize()
    // Les autres doigts se ferment autant que celui qui serre ; le pouce de ce qu'il faut.
    this.fermeture = { doigts: m.chaine.map(() => mieux.g), pouce: mieux.gp }
    this.ecart = mieux.ecart
    this.depasse = Math.max(0, ...m.chaine.map((_, k) => phalanges(k, mieux.g)[2].clone().sub(this.point).dot(this.doigts) + m.chaine[k].r))
    // Les deux points qui serrent, tels qu'ils sont portés par leur os au repos (pour les relire en scène).
    const osD = m.chaine[i].os[q.k]
    const teteD = v3(o[osD].tete), boutD = v3(o[osD].bout)
    this.bouts = {
      doigt: { os: osD, bout: teteD.clone().lerp(boutD, q.t), r: rD },
      pouce: { os: m.pouce.os, bout: v3(m.pouce.base).add(v3(m.pouce.dir).multiplyScalar(m.pouce.len)), r: rP },
    }
  }

  /**
   * Où poser la main (milieu de la paume, repère pour `poserMain`) pour serrer en `point`, la
   * mâchoire le long de `axe` (du pouce vers les doigts) et les doigts entrant dans la chose selon
   * `entre` (l'inverse de l'approche de la prise). Tout est dans le repère du personnage.
   */
  main(point: Vector3, axe: Vector3, entre: Vector3): { centre: Vector3; repere: Quaternion; tour: Quaternion } {
    const tour = amener(this.machoire, this.doigts, axe, entre)
    const c0 = new Vector3(...this.b.fiche.mains[this.cote].centre)
    const centre = point.clone().sub(this.point.clone().sub(c0).applyQuaternion(tour))
    return { centre, repere: this.b.repereDepuisTour(this.cote, tour), tour }
  }

  /** Où serrent vraiment le bout du doigt et le bout du pouce, là, maintenant (repère du personnage) : leur milieu. */
  serre(): Vector3 {
    const d = this.b.pointPorte(this.bouts.doigt.os, this.bouts.doigt.bout)
    const p = this.b.pointPorte(this.bouts.pouce.os, this.bouts.pouce.bout)
    const j = d.clone().sub(p).normalize()
    // le milieu entre les deux surfaces, pas entre les deux os
    return p.addScaledVector(j, this.bouts.pouce.r).add(d.addScaledVector(j, -this.bouts.doigt.r)).multiplyScalar(0.5)
  }
}

/**
 * De combien se pencher (pose « pencher », 0 à 1) pour que l'épaule soit assez près de `poignet`
 * (repère du personnage) : le moins possible, le bras restant un peu plié. Rend aussi la portée
 * (longueur épaule-poignet sur longueur du bras) obtenue.
 */
export function atteindre(b: Personnage, cote: Cote, poignet: (b: Personnage) => Vector3, plie = 0.93): { penche: number; portee: number } {
  const epaule = b.fiche.bras[cote].os[0]
  let portee = 0
  for (let u = 0; u <= 1.0001; u += 0.05) {
    b.mouvoir(0, [{ nom: 'pencher', u }])
    portee = b.position(epaule).distanceTo(poignet(b)) / b.longueurBras
    if (portee <= plie) return { penche: u, portee }
  }
  return { penche: 1, portee }
}

/** Le chemin d'une main libre vers un point : une courbe tirée vers un point de passage (au-dessus, à côté). */
export function chemin(depuis: Vector3, vers: Vector3, passage: Vector3, a: number): Vector3 {
  return depuis.clone().multiplyScalar((1 - a) * (1 - a)).addScaledVector(passage, 2 * a * (1 - a)).addScaledVector(vers, a * a)
}
