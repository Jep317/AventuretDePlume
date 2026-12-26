// La boucle « proposer puis contrôler », essayée sur le côté où plie le coude.
//
// Le planificateur choisit ce côté par une règle écrite à la main (le « pôle » de pantin.ts). Quand
// la main traverse la zone où la règle change d'avis, le coude change de côté en plein geste : le
// bras se dessine raccourci, ou le coude saute. Plutôt que d'ajouter des règles, on laisse ici le
// contrôle juger : pour chaque défaut qui touche un bras, on propose de garder le coude d'un même
// côté pendant le geste et ses voisins (plusieurs fenêtres, les deux côtés), on rejoue le contrôle
// sur ce morceau de la scène, et l'on garde la proposition qui laisse le moins de défauts.
// Rien n'est écrit dans la scène, et rien ici ne sait ce que joue la scène.
import type { Cote } from './corps2d'
import { controler, type Rapport, type Suivi } from './controle'
import type { Acteur2, Scene2 } from './plan2d'

type Seg = Acteur2['segs'][number]
type Note = [number, number, number]

export interface Garde { qui: string; bras: Cote; de: number; a: number; sens: number; pour: string }
export interface Reparation {
  avant: Rapport
  apres: Rapport
  /** Nombre de contrôles lancés (entiers ou partiels). */
  essais: number
  gardes: Garde[]
  /** Défauts de bras pour lesquels aucune proposition n'a fait mieux. */
  abandons: number
  ms: number
}

const BRAS = /^(\w+)\.(?:bras|avant|main|coude)([LR])$/
/** Combien de gestes avant et après celui du défaut on peut tenir le coude du même côté. */
const FENETRES: [number, number][] = [[0, 0], [1, 0], [0, 1], [1, 1], [2, 0], [0, 2], [2, 1], [1, 2], [2, 2], [3, 0], [0, 3], [3, 3]]
const LARGE = 3
const MARGE = 0.25

const imposes = new WeakMap<Seg, { L?: number; R?: number }>()
function imposer(s: Seg, bras: Cote, sens: number | undefined): void {
  let e = imposes.get(s)
  if (!e) {
    const etat: { L?: number; R?: number } = {}
    e = etat
    imposes.set(s, etat)
    const f = s.f
    s.f = (k) => {
      const p = f(k)
      p.plieL = etat.L ?? null
      p.plieR = etat.R ?? null
      return p
    }
  }
  e[bras] = sens
  // La pose tenue après le geste (lue telle quelle par la scène) suit le même choix.
  if (bras === 'L') s.fin.plieL = sens ?? null
  else s.fin.plieR = sens ?? null
}
const impose = (s: Seg, bras: Cote) => imposes.get(s)?.[bras]

const note = (r: Rapport): Note => [r.fige.length, r.strict.length, r.strict.reduce((n, s) => n + s.pire, 0)]
const mieux = (x: Note, y: Note) => x[0] !== y[0] ? x[0] < y[0] : x[1] !== y[1] ? x[1] < y[1] : x[2] < y[2] - 1e-6
const cle = (s: Suivi) => `${s.genre}|${s.a}|${s.b}|${Math.round(s.tPire * 2)}`
const brasDe = (s: Suivi) => BRAS.exec(s.a) ?? BRAS.exec(s.b)

/** Répare ce que le contrôle reproche aux bras, sans toucher à la scène ni aux règles. */
export function reparer(sc: Scene2, tours = 40): Reparation {
  const debut = Date.now()
  const avant = controler(sc)
  let courant = avant
  let essais = 1
  const gardes: Garde[] = []
  const laisses = new Set<string>()
  for (let tour = 0; tour < tours; tour++) {
    const d = courant.strict.filter((s) => brasDe(s) && !laisses.has(cle(s))).sort((x, y) => y.pire - x.pire)[0]
    if (!d) break
    const [, qui, bras] = brasDe(d) as unknown as [string, string, Cote]
    const segs = sc.acteur(qui).segs
    let i = 0
    segs.forEach((s, k) => { if (s.t0 <= d.tPire) i = k })
    // Tous les essais de ce défaut sont jugés sur le même morceau de scène, pour se comparer.
    const de = segs[Math.max(0, i - LARGE)].t0 - MARGE
    const a = (segs[Math.min(segs.length - 1, i + LARGE) + 1]?.t0 ?? sc.duree) + MARGE
    const base = note(controler(sc, de, a))
    essais++
    let choix: { lo: number; hi: number; sens: number; note: Note } | null = null
    const vus = new Set<string>()
    for (const [g, dr] of FENETRES) {
      const lo = Math.max(0, i - g)
      const hi = Math.min(segs.length - 1, i + dr)
      if (vus.has(`${lo}-${hi}`)) continue
      vus.add(`${lo}-${hi}`)
      for (const sens of [1, -1]) {
        const anciens = segs.slice(lo, hi + 1).map((s) => impose(s, bras))
        for (let k = lo; k <= hi; k++) imposer(segs[k], bras, sens)
        const n = note(controler(sc, de, a))
        essais++
        if (mieux(n, choix?.note ?? base)) choix = { lo, hi, sens, note: n }
        for (let k = lo; k <= hi; k++) imposer(segs[k], bras, anciens[k - lo])
      }
    }
    if (!choix) {
      laisses.add(cle(d))
      continue
    }
    for (let k = choix.lo; k <= choix.hi; k++) imposer(segs[k], bras, choix.sens)
    gardes.push({ qui, bras, de: segs[choix.lo].t0, a: segs[choix.hi + 1]?.t0 ?? sc.duree, sens: choix.sens, pour: `${d.genre} ${d.a} à ${d.tPire.toFixed(2)} s` })
    courant = controler(sc)
    essais++
  }
  return { avant, apres: courant, essais, gardes, abandons: laisses.size, ms: Date.now() - debut }
}

/**
 * Remet (ou retire) les choix gardés par une boucle déjà faite, sans rejouer le contrôle : la page
 * s'en sert pour montrer la même scène avec et sans la boucle.
 */
export function appliquer(sc: Scene2, gardes: Garde[], actif: boolean): void {
  for (const a of sc.acteurs) for (const s of a.segs) for (const bras of ['L', 'R'] as Cote[]) if (impose(s, bras) !== undefined) imposer(s, bras, undefined)
  if (!actif) return
  for (const g of gardes) for (const s of sc.acteur(g.qui).segs) if (s.t0 >= g.de - 1e-6 && s.t0 < g.a - 1e-6) imposer(s, g.bras, g.sens)
}
