import { parseKey } from '../data/wardrobe'
import type { CompanionId } from '../data/companions'
import type { Numero } from './acteur'
import { borne, cloche, pas, plateau, ressort, type Pose } from './pose'

/**
 * Les voltes : la mascotte se met de profil, de trois quarts, de dos, fait la roue, s'envole ou salue du chapeau.
 * Elles servent à montrer ce qu'elle porte dans le dos (invisible de face en 3D) et à animer les temps calmes.
 */
const TOUR = Math.PI * 2
/** Presque de dos : l'objet du dos se voit bien, et la tête peut encore revenir vers nous. */
const DOS = 2.35

/** Pivote de `angle` entre a et b, à petits pas. */
function tourner(p: Pose, t: number, a: number, b: number, angle: number): void {
  p.ry += angle * pas(t, a, b)
  if (t <= a || t >= b) return
  const n = Math.max(2, Math.round(Math.abs(angle) / 0.8))
  const s = Math.sin((Math.PI * n * (t - a)) / (b - a))
  p.y += 0.03 * Math.abs(s)
  p.jambes.L += 0.4 * Math.max(0, s)
  p.jambes.R += 0.4 * Math.max(0, -s)
}
/** Tourné de `p.ry`, il garde la tête vers nous (par-dessus l'épaule s'il est de dos). */
function versNous(p: Pose, k: number): void {
  if (k <= 0) return
  const a = Math.atan2(Math.sin(-p.ry), Math.cos(-p.ry))
  const reste = Math.sign(a) * Math.max(0, Math.abs(a) - 0.45)
  p.buste.y += Math.max(-0.3, Math.min(0.3, reste)) * k
  p.tete.y += Math.max(-0.75, Math.min(0.75, a)) * k
}

export const V = {
  /** De profil d'un côté, puis de l'autre. */
  profil: {
    duree: 3.9,
    pose(p, t) {
      tourner(p, t, 0.05, 0.55, 1.4)
      tourner(p, t, 1.65, 2.45, -2.8)
      tourner(p, t, 3.35, 3.85, 1.4)
      versNous(p, plateau(t, 0.8, 1.05, 1.45, 1.65) + plateau(t, 2.6, 2.85, 3.15, 3.35))
      p.queue.y += 0.4 * Math.sin(t * 6)
      p.joie(plateau(t, 0.7, 1, 3.2, 3.6))
    },
  },
  /** De trois quarts, la main sur la hanche, comme pour une photo. */
  troisQuarts: {
    duree: 3.6,
    pose(p, t) {
      tourner(p, t, 0.05, 0.45, 0.7)
      tourner(p, t, 1.6, 2.1, -1.4)
      tourner(p, t, 3.15, 3.55, 0.7)
      const g = plateau(t, 0.4, 0.65, 1.4, 1.65), d = plateau(t, 2.05, 2.3, 2.95, 3.2)
      p.L.cote += 0.75 * g + 2.1 * d
      p.L.pli += 1.5 * g + 0.2 * d
      p.R.cote += 0.75 * d + 2.1 * g
      p.R.pli += 1.5 * d + 0.2 * g
      p.rz += 0.07 * g - 0.07 * d
      p.tete.z += -0.14 * g + 0.14 * d
      versNous(p, g + d)
      p.joie(g + d)
    },
  },
  /** Il nous tourne le dos, se dandine, nous regarde par-dessus l'épaule et finit son tour. */
  demiTour: {
    duree: 4.3,
    pose(p, t) {
      tourner(p, t, 0.05, 0.85, DOS)
      tourner(p, t, 3.3, 4.2, TOUR - DOS)
      const w = plateau(t, 0.95, 1.2, 3.0, 3.25)
      const s = Math.sin((t - 0.95) * 9)
      p.rz += 0.09 * s * w
      p.x += 0.03 * s * w
      p.queue.y += 0.6 * s * w
      p.bras({ cote: 0.5 }, w)
      versNous(p, plateau(t, 1.3, 1.7, 2.95, 3.2))
      p.joie(w)
    },
  },
  /** Le défilé : il présente sa tenue de tous les côtés, avec un arrêt de dos. */
  defile: {
    duree: 5.6,
    pose(p, t) {
      tourner(p, t, 0.05, 0.4, 0.7)
      tourner(p, t, 0.9, 1.4, DOS - 0.7)
      tourner(p, t, 2.5, 2.8, Math.PI + 0.45 - DOS)
      tourner(p, t, 3.6, 4.4, TOUR - Math.PI - 0.45)
      const face = plateau(t, 0.35, 0.5, 0.8, 0.95), dos = plateau(t, 1.45, 1.7, 3.4, 3.6), fin = plateau(t, 4.4, 4.6, 5.25, 5.6)
      p.bras({ cote: 0.9 }, face + dos * 0.8)
      p.bras({ cote: 2.1 }, fin)
      p.rz += 0.05 * Math.sin((t - 1.4) * 7) * dos
      p.q += 0.06 * cloche(t, 4.4, 4.7) - 0.05 * cloche(t, 4.7, 4.95)
      versNous(p, face + plateau(t, 1.55, 1.85, 2.3, 2.5) + plateau(t, 2.8, 3.0, 3.35, 3.55))
      p.joie(Math.max(face, dos, fin))
    },
    moments: [[1.7, (a) => a.effets?.jeter('brillant', a.os('chest'), { n: 7, zone: 0.3 })], [4.5, (a) => a.effets?.jeter('etoile', a.os('head'), { n: 6 })]],
  },
  /** La pirouette de danseuse, sur une patte. */
  pirouette: {
    duree: 2.7,
    pose(p, t) {
      const w = plateau(t, 0.15, 0.4, 1.6, 1.85)
      p.accroupi += 0.6 * plateau(t, 0, 0.18, 0.22, 0.38)
      p.ry += TOUR * 2 * pas(t, 0.25, 1.75)
      p.y += 0.05 * w
      p.q += 0.07 * w
      p.bras({ cote: 2.3, pli: 0.7 }, w)
      p.jambes.L += 0.9 * w
      p.oreilles += 0.3 * w
      const fin = plateau(t, 1.75, 1.95, 2.3, 2.65)
      p.bras({ cote: 1.2 }, fin)
      p.buste.x += 0.25 * fin
      p.tete.x += 0.15 * fin
      p.joie(1)
    },
    moments: [[1.8, (a) => a.effets?.jeter('brillant', a.os('head'), { n: 6 })]],
  },
  /** La roue, sur le côté. */
  roue: {
    duree: 2.3,
    pose(p, t) {
      const u = pas(t, 0.35, 1.25)
      p.x += -0.2 * pas(t, 0, 0.3) + 0.4 * u - 0.2 * pas(t, 1.6, 1.95)
      p.rz += 0.14 * plateau(t, 0, 0.2, 0.3, 0.45) - TOUR * u
      // la tête en bas, le corps monte : elle est plus loin du ventre que les pieds
      p.y += 0.29 * Math.sin(Math.PI * u) ** 2 + 0.07 * cloche(t, 1.6, 1.95)
      p.bras({ cote: 2.2 }, plateau(t, 0, 0.25, 1.35, 1.65))
      p.jambes.L += 0.5 * cloche(u, 0, 1)
      p.jambes.R -= 0.4 * cloche(u, 0, 1)
      p.q += 0.07 * ressort(t, 1.25, 20, 7)
      p.joie(1)
    },
    moments: [[1.25, (a) => a.effets?.jeter('fumee', a.racine.position.clone(), { n: 3, taille: 0.1 })]],
  },
  /** La galipette en avant, roulé en boule. */
  galipette: {
    duree: 2.1,
    pose(p, t) {
      const u = pas(t, 0.3, 1.1)
      const boule = plateau(t, 0.15, 0.35, 1, 1.2)
      p.rx += TOUR * u
      p.y += 0.24 * Math.sin(Math.PI * u) ** 2
      p.q -= 0.1 * boule
      p.bras({ avant: 1.3, pli: 1.1 }, boule)
      p.jambes.L += 1.1 * boule
      p.jambes.R += 1.1 * boule
      p.tete.x += 0.25 * boule
      p.yeux = 0.8 * boule
      p.q += 0.08 * ressort(t, 1.12, 20, 6)
      p.bras({ cote: 2.2 }, plateau(t, 1.2, 1.4, 1.75, 2.1))
      p.joie(1)
    },
  },
  /** « Qu'est-ce que j'ai dans le dos ? » : il se cherche des deux côtés, et en a la tête qui tourne. */
  chercheDos: {
    duree: 4.4,
    pose(p, t) {
      const g = plateau(t, 0.05, 0.3, 0.7, 0.9), d = plateau(t, 1.75, 2, 2.4, 2.6)
      p.tete.y += 0.8 * g - 0.8 * d
      p.buste.y += 0.35 * g - 0.35 * d
      tourner(p, t, 0.65, 1.65, TOUR)
      tourner(p, t, 2.35, 3.2, -TOUR)
      const k = plateau(t, 3.2, 3.35, 3.95, 4.3)
      p.rz += 0.13 * k * Math.sin((t - 3.2) * 8)
      p.tete.z += 0.25 * k * Math.sin((t - 3.3) * 8)
      p.yeux = 0.3 * k
      p.humeur = { surpris: 0.8 * (1 - k), content: 0.7 * k }
    },
    moments: [[3.25, (a) => a.effets?.jeter('spirale', a.os('head').setY(a.os('head').y + 0.35), { n: 3 })]],
  },
  /** Il boude pour de faux, le dos tourné, pouffe, et se retourne d'un bond. */
  bouh: {
    duree: 3.6,
    pose(p, t) {
      tourner(p, t, 0.05, 0.75, Math.PI)
      const rire = plateau(t, 1, 1.15, 1.75, 1.9)
      p.y += 0.018 * Math.abs(Math.sin(t * 16)) * rire
      p.tete.x += 0.18 * rire
      p.bras({ avant: 0.9, pli: 1.4 }, plateau(t, 0.8, 1, 1.8, 2))
      p.accroupi += 0.7 * plateau(t, 1.85, 2.02, 2.05, 2.15)
      p.ry += Math.PI * pas(t, 2.08, 2.4)
      p.y += 0.2 * cloche(t, 2.05, 2.45)
      p.q += 0.14 * cloche(t, 2.05, 2.4) - 0.16 * cloche(t, 2.42, 2.6)
      const w = plateau(t, 2.1, 2.3, 3.1, 3.5)
      p.bras({ cote: 1.9 }, w)
      p.bouche = 0.8 * w
      p.oreilles += 0.4 * w
      p.joie(Math.max(rire, w))
    },
  },
  /** Le pas glissé : de profil, il marche en avant et recule. */
  glisse: {
    duree: 3.9,
    pose(p, t) {
      tourner(p, t, 0.05, 0.45, Math.PI / 2)
      tourner(p, t, 3.0, 3.8, TOUR - Math.PI / 2)
      const w = plateau(t, 0.45, 0.65, 2.75, 2.95)
      const s = Math.sin(t * 7)
      p.x += 0.22 * pas(t, 0.05, 0.45) - 0.44 * pas(t, 0.55, 2.85) + 0.22 * pas(t, 3.0, 3.8)
      p.jambes.L += 0.4 * s * w
      p.jambes.R -= 0.4 * s * w
      p.L.avant -= 0.6 * s * w
      p.R.avant += 0.6 * s * w
      p.buste.x += 0.12 * w
      p.tete.x += 0.12 * Math.sin(t * 14) * w
      versNous(p, plateau(t, 1.5, 1.8, 2.4, 2.7))
      p.joie(w)
    },
    moments: [[0.7, (a) => a.effets?.jeter('note', a.os('head'), { n: 2 })], [1.9, (a) => a.effets?.jeter('note', a.os('head'), { n: 2 })]],
  },
  /** Il bat des ailes, décolle, tourne en l'air et se repose. */
  envol: {
    duree: 4.4,
    pose(p, t) {
      voler(p, t)
      const w = plateau(t, 0.3, 0.6, 3.3, 3.6)
      const b = Math.sin(t * 21)
      p.ailes += 0.75 * b * w
      p.bras({ cote: 1.35 + 0.75 * b }, w)
      p.y += 0.018 * -b * plateau(t, 0.9, 1.2, 3, 3.3)
    },
    moments: [[0.75, (a) => a.effets?.jeter('fumee', a.racine.position.clone(), { n: 5, taille: 0.12 })], [3.5, (a) => a.effets?.jeter('fumee', a.racine.position.clone(), { n: 4, taille: 0.1 })]],
  },
  /** La fusée s'allume, tremble, le soulève, et le repose tout doucement. */
  fusee: {
    duree: 4.4,
    pose(p, t) {
      voler(p, t)
      const feu = plateau(t, 0.1, 0.6, 3.3, 3.6)
      const tremble = plateau(t, 0.1, 0.4, 0.75, 1)
      p.flamme = feu * (1.1 + 0.35 * Math.sin(t * 47) + 0.2 * Math.sin(t * 31))
      p.x += 0.008 * Math.sin(t * 60) * tremble
      p.bras({ cote: 0.75 + 0.12 * Math.sin(t * 9) }, feu)
      p.humeur = { surpris: 0.8 * plateau(t, 0.2, 0.5, 1.1, 1.4), content: pas(t, 1.1, 1.5) }
    },
    moments: [
      ...[0.35, 0.55, 0.75, 3.2, 3.4].map((t): [number, (a: Parameters<Numero['pose']>[2]) => void] => [t, (a) => a.effets?.jeter('fumee', a.racine.position.clone(), { n: 5, taille: 0.15, large: 0.7 })]),
    ],
  },
  /** « Bien le bonjour ! » : il ôte son chapeau, s'incline, et le remet. */
  salut: {
    duree: 4.2,
    pose(p, t) {
      const C = p.chapeau
      C.prise = plateau(t, 0.1, 0.55, 3.25, 3.7)
      const ote = plateau(t, 0.65, 1.15, 2.6, 3.1)
      C.x = -0.23 * ote
      C.y = -0.03 * ote + 0.07 * (cloche(t, 0.65, 1.15) + cloche(t, 2.6, 3.1))
      C.z = 0.1 * ote
      C.rz = 0.85 * ote
      const w = plateau(t, 1.15, 1.55, 2.1, 2.5)
      p.buste.x += 0.38 * w
      p.tete.x += 0.2 * w
      p.L.avant -= 0.5 * w
      p.L.cote += 0.5 * w
      p.q -= 0.07 * cloche(t, 3.1, 3.35)
      p.joie(plateau(t, 0.6, 1, 3.7, 4.2))
    },
  },
  /** Il lance son chapeau, qui tourne et retombe de travers sur sa tête ; il le redresse. */
  lance: {
    duree: 3.7,
    pose(p, t) {
      const C = p.chapeau
      const u = borne((t - 0.65) / 1.05)
      C.prise = plateau(t, 0.1, 0.45, 0.65, 0.8) + plateau(t, 2.15, 2.5, 2.95, 3.3)
      C.y = 4 * 0.36 * u * (1 - u) - 0.03 * plateau(t, 1.7, 1.78, 2.5, 2.8)
      C.ry = TOUR * 2 * u
      C.rz = -0.2 * plateau(t, 1.6, 1.75, 2.5, 2.85)
      p.accroupi += 0.5 * plateau(t, 0.4, 0.58, 0.62, 0.75)
      p.q += 0.08 * cloche(t, 0.62, 0.9) - 0.12 * cloche(t, 1.68, 1.9)
      const l = plateau(t, 0.7, 0.85, 1.6, 1.85)
      p.bras({ cote: 1.2 }, l)
      p.tete.x -= 0.3 * l
      p.tete.z += 0.12 * plateau(t, 1.75, 1.9, 2.4, 2.7)
      p.humeur = t < 1.9 ? { surpris: 0.6 * l } : { content: pas(t, 1.9, 2.3) }
    },
    moments: [[3, (a) => a.effets?.jeter('brillant', a.os('head').setY(a.os('head').y + 0.25), { n: 5 })]],
  },
} satisfies Record<string, Numero>

/** Le trajet commun de l'envol et de la fusée : l'élan, la montée, un tour en l'air, l'atterrissage. */
function voler(p: Pose, t: number): void {
  p.accroupi += 0.8 * plateau(t, 0.25, 0.6, 0.7, 0.85) + 0.6 * plateau(t, 3.4, 3.52, 3.6, 3.95)
  const haut = plateau(t, 0.75, 1.5, 2.75, 3.5)
  p.y += 0.36 * haut + 0.025 * Math.sin(t * 4) * haut
  p.q += 0.1 * cloche(t, 0.75, 1.15) - 0.15 * cloche(t, 3.48, 3.68) + 0.05 * ressort(t, 3.68, 20, 7)
  p.ry += TOUR * pas(t, 1.35, 2.95)
  p.rz += 0.07 * Math.sin(t * 3.2) * haut
  p.jambes.L += (0.3 + 0.2 * Math.sin(t * 6)) * haut
  p.jambes.R += (0.3 - 0.2 * Math.sin(t * 6)) * haut
  p.queue.x += 0.3 * haut
  p.joie(plateau(t, 0.9, 1.3, 4, 4.4))
}

// ─── Laquelle jouer ──────────────────────────────────────────────────────────
export type NomVolte = keyof typeof V
/** Ce qui s'ôte et se remet d'une main (pas les nœuds, les serre-têtes ni les antennes). */
const CHAPEAUX = new Set([
  'hat', 'beanie', 'cap', 'crown', 'pirate', 'tophat', 'cowboy', 'straw', 'chef', 'helmet', 'santahat', 'casquette', 'owlmortarboard', 'owlnightcap',
])
const AILES = new Set(['butterfly', 'unipegasuswings'])
export interface Equipement { dos: boolean; chapeau: boolean; vol: 'envol' | 'fusee' | null }

export const estAuDos = (cle: string): boolean => parseKey(cle)?.item.slot === 'back'
/** Ce que sa tenue (et sa nature) lui permet de faire. */
export function equipement(id: CompanionId, tenue: string[]): Equipement {
  const ids = tenue.map((k) => k.split(':')[0])
  const ailee = id === 'owl' || id === 'robin' || id === 'dragon'
  return {
    dos: tenue.some(estAuDos),
    chapeau: ids.some((i) => CHAPEAUX.has(i)),
    vol: ids.includes('jetpack') ? 'fusee' : ailee || ids.some((i) => AILES.has(i)) ? 'envol' : null,
  }
}
/** Les voltes possibles ; celles qui montrent le dos comptent double s'il y porte quelque chose. */
export function voltes(e: Equipement): NomVolte[] {
  const l: NomVolte[] = ['profil', 'troisQuarts', 'demiTour', 'pirouette', 'roue', 'galipette', 'bouh', 'glisse']
  if (e.dos) l.push('defile', 'defile', 'demiTour', 'chercheDos', 'chercheDos')
  if (e.vol) l.push(e.vol, e.vol)
  if (e.chapeau) l.push('salut', 'lance')
  return l
}
/** Une volte au hasard, jamais deux fois de suite la même. */
export function choisirVolte(e: Equipement, derniere: NomVolte | null, hasard = Math.random): NomVolte {
  const l = voltes(e).filter((n) => n !== derniere)
  return l[Math.floor(hasard() * l.length)]
}
