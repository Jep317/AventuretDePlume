// Les gestes de la fête (lot FP, 24/12), communs à tous les personnages : danser, applaudir, chanter, lever son verre,
// parler à tous, jouer de la flûte sur l'estrade. Rien n'est refabriqué et rien n'est réglé par personnage : chacun les
// APPREND dans la page (Personnage.apprendre), en images clés posées sur son propre corps. Les bras empruntent les poses que
// l'atelier a déjà réglées pour lui (les bras levés de « joie », les bras ouverts de « battre »), les mains qui vont quelque
// part y sont amenées d'après la longueur de ses bras. Une fois appris, ils se jouent comme ceux de la bibliothèque, sur un
// modèle entier ou léger : `vie.tenir('danser', 1)` puis 0, `vie.jouer('applaudir')`, `foule.tenir`, `foule.ensemble`.
//   danser, chanter, parler-a-tous, flute-scene : des boucles que l'on tient (Vivant.tenir) ; elles suivent toutes la même mesure.
//   verre : une pose ; 0,5 le verre devant soi, 1 le verre levé (« À la Grande Lanterne ! »). Le gobelet : `Gobelet`.
//   applaudir : un geste ; qui l'avait déjà de l'atelier garde le sien.
import { Group, Matrix4, Quaternion, Vector3, type Object3D } from 'three'
import type { Appris, Cote, Pas, Personnage } from './personnage'
import type { Objet } from './tableau'

/** Un temps de la musique, tel que les boucles sont écrites (s) ; `Vivant.mesure.allure` les accélère ou les ralentit. */
export const TEMPS = 0.5
const X = new Vector3(1, 0, 0), Y = new Vector3(0, 1, 0), Z = new Vector3(0, 0, 1)
const COTES = ['L', 'R'] as const
const signe = (c: Cote) => (c === 'L' ? 1 : -1)
const autre = (c: Cote): Cote => (c === 'L' ? 'R' : 'L')

/** La main qui tient déjà quelque chose dans tous ses mouvements (Pépin et sa flûte), ou null. */
export const mainPrise = (b: Personnage): Cote | null => (b.sait('flute') ? 'L' : null)
/** La main qui lève le verre. */
export const mainDuVerre = (b: Personnage): Cote => (mainPrise(b) === 'R' ? 'L' : 'R')

const longueurJambe = (b: Personnage): number => {
  const p = b.fiche.pieds.L, d = (a: number[], c: number[]) => Math.hypot(a[0] - c[0], a[1] - c[1], a[2] - c[2])
  return d(p.hanche, p.genou) + d(p.genou, p.cheville)
}
/** Les os d'un bras, doigts compris. */
const osDuBras = (b: Personnage, c: Cote): string[] => [...b.fiche.bras[c].os, ...b.fiche.mains[c].chaine.flatMap((d) => d.os), b.fiche.mains[c].pouce.os]
/** Un bras levé (0 : le long du corps, 1 : bien haut), par les poses de son propre corps. */
const lever = (b: Personnage, c: Cote, k: number): void => b.emprunter('joie', 0.6, osDuBras(b, c), k)
/** Un bras ouvert sur le côté, plus bas que l'épaule. */
const ouvrir = (b: Personnage, c: Cote, k = 1): void => b.emprunter('battre', 0.2, osDuBras(b, c), k)
/** Une main amenée à `ou` (en longueurs de bras depuis l'épaule : vers le dehors, vers le haut, vers l'avant). */
function main(b: Personnage, c: Cote, ou: [number, number, number], doigts: [number, number, number], paume: [number, number, number]): void {
  const s = signe(c), L = b.longueurBras
  const centre = b.position(b.fiche.bras[c].os[0]).add(new Vector3(s * ou[0], ou[1], ou[2]).multiplyScalar(L))
  b.poserMain(c, centre, b.repereMain(new Vector3(s * doigts[0], doigts[1], doigts[2]), new Vector3(s * paume[0], paume[1], paume[2])), new Vector3(s * 0.8, -0.6, -0.3).normalize(), false)
  b.racine.updateMatrixWorld(true)
}
const oreilles = (b: Personnage, k: number): void => { for (const c of COTES) b.ajouter('ear' + c, Z, -signe(c) * k) }
const pied = (y: number, z: number, pointe: number) => ({ ou: new Vector3(0, y, z), pointe })

// ─── Danser : quatre pas les bras bas, quatre pas les bras en l'air ; un genou se lève à chaque temps ────────────────
function danser(): Appris {
  /** Sur le temps : le poids sur la jambe `c`, l'autre genou levé. */
  const temps = (c: Cote, haut: boolean) => (b: Personnage): Partial<Pas> => {
    const s = signe(c), l = longueurJambe(b), large = Math.abs(b.fiche.pieds.L.hanche[0])
    b.decalerBassin(new Vector3(s * 0.55 * large, -0.07 * l, 0))
    b.ajouter('hips', Z, -s * 0.05)
    b.ajouter('hips', Y, s * 0.12)
    b.ajouter('chest', Z, s * 0.09)
    b.ajouter('chest', Y, -s * 0.1)
    b.ajouter('head', Z, -s * 0.09)
    b.ajouter('head', X, haut ? -0.08 : 0.02)
    b.ajouter('tail', Y, -s * 0.35)
    oreilles(b, 0.1)
    lever(b, c, haut ? 1 : 0.55)
    if (haut) lever(b, autre(c), 0.8)
    else ouvrir(b, autre(c))
    return { [autre(c)]: pied(0.24 * l, 0.12 * l, 0.35) }
  }
  /** Entre deux temps : les deux pieds au sol, il se grandit. */
  const passe = (haut: boolean) => (b: Personnage): void => {
    b.decalerBassin(new Vector3(0, -0.015 * longueurJambe(b), 0))
    b.ajouter('chest', X, -0.03)
    oreilles(b, -0.04)
    for (const c of COTES) if (haut) lever(b, c, 0.88); else ouvrir(b, c)
  }
  const images: Appris['images'] = []
  for (let k = 0; k < 8; k++) {
    images.push([k * TEMPS, temps(k % 2 ? 'R' : 'L', k >= 4)])
    images.push([(k + 0.5) * TEMPS, passe(k >= 4)])
  }
  images.push([8 * TEMPS, temps('L', false)])
  return { nom: 'danser', genre: 'boucle', duree: 8 * TEMPS, images }
}

// ─── Chanter : il se balance d'un pied sur l'autre, le menton levé ; les bras s'ouvrent sur la note longue ───────────
function chanter(): Appris {
  const sur = (c: Cote, ouvert: number) => (b: Personnage): void => {
    const s = signe(c), l = longueurJambe(b)
    b.decalerBassin(new Vector3(s * 0.4 * Math.abs(b.fiche.pieds.L.hanche[0]), -0.02 * l, 0))
    b.ajouter('hips', Z, -s * 0.04)
    b.ajouter('chest', Z, -s * 0.05)
    b.ajouter('chest', X, -0.04 - 0.05 * ouvert)
    b.ajouter('head', Z, -s * 0.08)
    b.ajouter('head', X, -0.05 - 0.09 * ouvert)
    b.ajouter('tail', Y, s * 0.2)
    oreilles(b, 0.08 * ouvert)
    for (const k of COTES) ouvrir(b, k, 0.45)
  }
  const long = (c: Cote) => (b: Personnage): void => {
    sur(c, 1)(b)
    // La note longue : les bras montent un peu plus, ouverts vers ceux qui écoutent.
    for (const k of COTES) b.ajouter(b.fiche.bras[k].os[0], Z, signe(k) * 0.25)
  }
  return {
    nom: 'chanter', genre: 'boucle', duree: 8 * TEMPS,
    images: [[0, sur('L', 0)], [2 * TEMPS, sur('R', 0)], [4 * TEMPS, sur('L', 0.3)], [5.5 * TEMPS, long('R')], [6.7 * TEMPS, long('R')], [8 * TEMPS, sur('L', 0)]],
  }
}
/** La bouche de quelqu'un qui chante sans voix enregistrée (le chœur) : une syllabe par temps, la dernière tenue. `heure` :
 *  celle de la page, `m` : la mesure de celui qui chante (elle reste avec le geste « chanter »). */
export function boucheChant(heure: number, m: { allure: number; decalage: number } = { allure: 1, decalage: 0 }): number {
  const t = (((heure * m.allure) / TEMPS + m.decalage * 8) % 8 + 8) % 8
  if (t >= 5) return t < 7 ? 0.75 * Math.min(1, (t - 5) / 0.3, (7 - t) / 0.4) : 0
  const u = t % 1
  return (0.45 + 0.2 * (Math.floor(t) % 2)) * Math.sin(Math.PI * Math.min(1, u / 0.85)) ** 1.5
}

// ─── Applaudir : les deux paumes se rejoignent devant la poitrine, six fois ─────────────────────────────────────────
/** Où ses mains se rejoignent : la hauteur, l'avancée et l'écart des paumes (longueurs de bras), le côté où part le coude. */
interface Frappe { haut: number; avant: number; ecart: number; coude: number }
/** Les deux mains l'une devant l'autre, `plus` d'écart (longueurs de bras) en plus de celui de la frappe. */
function frapper(b: Personnage, f: Frappe, plus: number): void {
  const L = b.longueurBras
  for (const c of COTES) {
    const x = b.fiche.mains[c].demiEpaisseur + ((f.ecart + plus) * L) / 2, s = signe(c), ep = b.position(b.fiche.bras[c].os[0])
    b.poserMain(c, new Vector3(s * x, ep.y + f.haut * L, ep.z + f.avant * L), b.repereMain(new Vector3(0, 0.7, 0.7), new Vector3(-s, 0, 0)), new Vector3(s, f.coude, -0.2).normalize(), false)
    b.fermer(c, { doigts: b.fiche.mains[c].chaine.map(() => 0), pouce: 0 })
  }
  b.racine.updateMatrixWorld(true)
}
/** Le buste et la tête de celui qui applaudit. */
function redresse(b: Personnage): void {
  b.ajouter('chest', X, -0.03)
  b.ajouter('head', X, -0.07)
  oreilles(b, 0.1)
  b.racine.updateMatrixWorld(true)
}
/** (Autour de la tête, 2 cm de plus : la peau du museau et des joues dépasse ses volumes, et la tête suit le regard.)
 *  Ce qu'il reste d'air autour du bras gauche tel qu'il est posé (m, négatif s'il entre quelque part) : avec le tronc et la
 *  tête, et avec le plan du milieu du corps (l'autre main est juste de l'autre côté). */
function air(b: Personnage): number {
  const os = new Set(osDuBras(b, 'L')), mains = new Set(COTES.map((c) => b.fiche.mains[c].os)), p = new Vector3(), a = new Vector3(), e = new Vector3(), M = new Matrix4()
  const inverse = b.racine.matrixWorld.clone().invert()
  const tronc = b.volumes.filter((v) => !v.piece && v.v.genre === 'corps' && v.v.k === 'e' && !mains.has(v.v.os)).map((v) => ({ r: v.v.r as number[], garde: v.v.partie === 'head' || v.v.os === 'head' || v.v.os === 'jaw' ? 0.02 : 0, m: M.multiplyMatrices(v.os.matrixWorld, v.local).clone().invert() }))
  let reste = Infinity
  for (const v of b.volumes) {
    if (v.piece || v.v.k !== 'c' || !os.has(v.v.os)) continue
    const r = v.v.r as number
    for (let k = v.v.os === b.fiche.bras.L.os[0] ? 3 : 0; k <= 4; k++) {          // l'épaule est dans le corps par construction
      a.copy(v.a).lerp(v.b, k / 4).applyMatrix4(v.os.matrixWorld)
      reste = Math.min(reste, p.copy(a).applyMatrix4(inverse).x - r)
      for (const t of tronc) {
        e.copy(a).applyMatrix4(t.m)
        const n = Math.hypot(e.x / t.r[0], e.y / t.r[1], e.z / t.r[2])
        reste = Math.min(reste, e.length() * (1 - 1 / Math.max(n, 1e-3)) - r - t.garde)
      }
    }
  }
  return reste
}
/** La frappe qui convient à son corps : les mains le plus près l'une de l'autre sans que les bras entrent dans le ventre. Un
 *  oiseau tout rond ne peut pas joindre les ailes : il les rapproche autant qu'il peut. */
function frappe(b: Personnage): Frappe {
  let mieux: Frappe & { air: number } = { haut: -0.1, avant: 0.8, ecart: 1, coude: 0, air: -Infinity }
  b.mouvoir(0)
  redresse(b)
  for (let ecart = 0; ecart <= 1.6; ecart += 0.05) {
    for (const haut of [-0.28, -0.1, 0.1, 0.3]) for (const avant of [0.85, 0.7, 0.55]) for (const coude of [-0.5, 0, 0.5]) {
      const f = { haut, avant, ecart, coude }
      frapper(b, f, 0)
      if (Math.max(b.manque.L, b.manque.R) > 0.002) continue
      const reste = air(b)
      if (reste > mieux.air) mieux = { ...f, air: reste }
    }
    if (mieux.air > 0.01) break
  }
  return mieux
}
function applaudir(b: Personnage): Appris {
  const f = frappe(b)
  const mains = (plus: number) => (): void => {
    redresse(b)
    frapper(b, f, plus)
  }
  const images: Appris['images'] = [[0, () => {}], [0.35, mains(0.5)]]
  for (let k = 0; k < 6; k++) images.push([0.48 + 0.28 * k, mains(0)], [0.62 + 0.28 * k, mains(0.36)])
  images.push([2.55, () => {}])
  return { nom: 'applaudir', genre: 'geste', duree: 2.55, images }
}

// ─── Lever son verre ────────────────────────────────────────────────────────────────────────────────────────────────
const RAYON = 0.03, HAUT = 0.075
/** La taille du gobelet dans sa main : ses doigts en font à peu près le tour. */
export const tailleGobelet = (b: Personnage): number => {
  const d = b.fiche.mains[mainDuVerre(b)].chaine[1] ?? b.fiche.mains[mainDuVerre(b)].chaine[0]
  return Math.min(1.5, Math.max(0.5, (0.75 * (d.len[0] + d.len[1])) / RAYON))
}
/** Le verre bien droit, le pouce en haut, la main sur le côté : ceux d'en face voient le verre, pas le dos de la main. */
const DOIGTS: [number, number, number] = [0.5, 0, 0.866], PAUME: [number, number, number] = [-0.866, 0, 0.5]
function verre(): Appris {
  const tenu = (ou: [number, number, number], leve: number) => (b: Personnage): void => {
    const c = mainDuVerre(b), s = signe(c)
    b.ajouter('chest', X, -0.05 * leve)
    b.ajouter('chest', Y, s * -0.06 * leve)
    b.ajouter('head', X, -0.12 * leve)
    b.ajouter('tail', X, -0.25 * leve)
    oreilles(b, 0.1 * leve)
    main(b, c, ou, DOIGTS, PAUME)
    b.fermer(c, b.fermeturePour(c, RAYON * tailleGobelet(b), 0.001))
  }
  return { nom: 'verre', genre: 'pose', duree: 1, images: [[0, () => {}], [0.5, tenu([0.15, -0.3, 0.7], 0)], [1, tenu([0.5, 0.6, 0.5], 1)]] }
}
/** Un gobelet dans la main d'un personnage (objet fete_gobelet) : il suit la main, droit quand la pose « verre » est à 0,5 ou plus. */
export class Gobelet {
  private readonly c: Cote
  constructor(readonly b: Personnage, readonly objet: Objet | Group) {
    this.c = mainDuVerre(b)
    this.o.scale.setScalar(tailleGobelet(b))
    b.racine.add(this.o)
  }
  private get o(): Object3D { return 'racine' in this.objet ? (this.objet as Objet).racine : this.objet }
  montrer(oui: boolean): void { this.o.visible = oui }
  /** À appeler après vivre() (ou foule.image). */
  image(): void {
    if (!this.o.visible) return
    const { b, c } = this, m = b.fiche.mains[c], e = tailleGobelet(b), p = b.paume(c)
    // Le haut du gobelet : la largeur de la main, du côté du pouce ; le corps se penche un peu, le verre aussi.
    const haut = new Vector3(...m.pouce.base).sub(new Vector3(...m.centre)).applyQuaternion(b.tour(m.os))
    const doigts = new Vector3(...m.doigts).applyQuaternion(b.tour(m.os))
    const axe = new Vector3().crossVectors(doigts, p.normale).normalize()
    if (axe.dot(haut) < 0) axe.negate()
    this.o.quaternion.copy(new Quaternion().setFromUnitVectors(Y, axe))
    this.o.position.copy(p.centre).addScaledVector(p.normale, m.demiEpaisseur + 0.001 + RAYON * e).addScaledVector(axe, -0.5 * HAUT * e)
    this.o.updateMatrixWorld(true)
  }
}

// ─── Parler à tous (Mamie Bérénice au sommet) : elle s'adresse à un côté, à l'autre, puis ouvre les bras à tout le monde ─
function parlerATous(): Appris {
  const vers = (c: Cote) => (b: Personnage): void => {
    const s = signe(c)
    b.ajouter('hips', Y, s * 0.08)
    b.ajouter('chest', Y, s * 0.2)
    b.ajouter('head', Y, s * 0.22)
    b.ajouter('head', Z, -s * 0.05)
    b.ajouter('tail', Y, -s * 0.2)
    // La main ouverte, la paume vers le haut : « vous, de ce côté ».
    ouvrir(b, autre(c), 0.35)
    if (mainPrise(b) === c) ouvrir(b, c)
    else main(b, c, [0.5, -0.22, 0.72], [0.5, 0.1, 1], [-0.15, 1, 0.1])
  }
  const tous = (k: number) => (b: Personnage): void => {
    b.ajouter('chest', X, -0.07 * k)
    b.ajouter('head', X, -0.08 * k)
    oreilles(b, 0.08 * k)
    for (const c of COTES) {
      ouvrir(b, c)
      b.ajouter(b.fiche.bras[c].os[0], Z, signe(c) * 0.3 * k)
    }
  }
  return {
    nom: 'parler-a-tous', genre: 'boucle', duree: 7,
    images: [[0, tous(0)], [0.9, vers('L')], [2.1, vers('L')], [3.1, vers('R')], [4.3, vers('R')], [5.2, tous(1)], [6.3, tous(1)], [7, tous(0)]],
  }
}
/** Où regarde celui qui parle à tous (dans le monde) : le côté que montre le geste. `gens` : là où est la foule. */
export function regardATous(b: Personnage, heure: number, gens: Vector3, m: { allure: number; decalage: number } = { allure: 1, decalage: 0 }): Vector3 {
  const t = ((((heure * m.allure) / 7 + m.decalage) % 1) + 1) % 1 * 7
  const lisse = (a: number, c: number) => { const u = Math.min(1, Math.max(0, (t - a) / (c - a))); return u * u * (3 - 2 * u) }
  const cote = lisse(0, 0.9) - 2 * lisse(2.1, 3.1) + lisse(4.3, 5.2)
  const l = b.duMonde(gens.clone())
  return b.versMonde(l.applyAxisAngle(Y, 0.45 * cote))
}

// ─── Jouer de la flûte sur l'estrade (qui sait « flute » : Pépin) : en boucle, tout le corps joue, le pied bat la mesure ─
function fluteScene(): Appris {
  const temps = (c: Cote, k: number, bat: boolean) => (b: Personnage): Partial<Pas> => {
    const s = signe(c), l = longueurJambe(b)
    // Les deux mains sur la flûte, comme l'atelier les a réglées (22e image du geste).
    b.emprunter('flute', 22 / 30, [...osDuBras(b, 'L'), ...osDuBras(b, 'R')])
    b.decalerBassin(new Vector3(s * 0.3 * Math.abs(b.fiche.pieds.L.hanche[0]), -(bat ? 0.05 : 0.01) * l, 0))
    b.ajouter('hips', Z, -s * 0.035)
    b.ajouter('chest', Z, -s * 0.06)
    b.ajouter('chest', X, 0.02 - 0.1 * k)
    // La tête reste avec les mains : la flûte ne quitte pas la bouche.
    b.ajouter('head', X, 0.08 - 0.02 * k)
    b.ajouter('head', Z, -s * 0.03)
    b.ajouter('tail', Y, s * 0.25)
    oreilles(b, bat ? -0.08 : 0.04)
    return bat ? {} : { R: pied(0.05 * l, 0, -0.3) }
  }
  const images: Appris['images'] = []
  // k : sur les deux derniers temps, il se cambre, la flûte vers le ciel.
  for (let n = 0; n <= 8; n++) {
    const m = n % 8, k = m === 6 || m === 7 ? 1 : 0, c: Cote = Math.floor(m / 2) % 2 ? 'R' : 'L'
    images.push([n * TEMPS, temps(c, k, true)])
    if (n < 8) images.push([(n + 0.5) * TEMPS, temps(c, k, false)])
  }
  return { nom: 'flute-scene', genre: 'boucle', duree: 8 * TEMPS, images }
}

/** Tous les gestes de la fête, par leur nom. */
export const GESTES_FETE = ['danser', 'chanter', 'applaudir', 'verre', 'parler-a-tous', 'flute-scene'] as const
export type GesteFete = (typeof GESTES_FETE)[number]
const FAIRE: Record<GesteFete, (b: Personnage) => Appris> = { danser, chanter, applaudir, verre, 'parler-a-tous': parlerATous, 'flute-scene': fluteScene }
/** Un personnage apprend les gestes de la fête (tous, ou ceux qu'on nomme) ; à faire une fois, au montage. Celui qui a une flûte
 *  en main n'applaudit pas ; celui qui n'en a pas ne joue pas de la flûte. */
export function apprendreFete(b: Personnage, lesquels: readonly GesteFete[] = GESTES_FETE): void {
  for (const g of lesquels) {
    if (g === 'flute-scene' ? !b.sait('flute') : g === 'applaudir' && mainPrise(b)) continue
    if (!b.sait(g)) b.apprendre(FAIRE[g](b))
  }
}
