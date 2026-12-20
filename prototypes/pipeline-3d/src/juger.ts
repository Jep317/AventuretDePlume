// Juger un geste, et choisir son plan : « proposer puis contrôler ».
//
// Personne ne règle un angle à la main. On part du plan naturel ; s'il traverse quelque chose, on
// essaie de changer UN réglage à la fois (par où la main arrive, où part le coude, de combien il
// se penche ou s'avance, de combien la tête suit…), on garde le changement que le contrôle juge
// le meilleur, et l'on recommence. Le plan retenu est rejoué en entier, image par image, avant
// d'être accepté. S'il n'y a pas de plan propre, on le dit, avec ce qui reste : le tableau est à
// reprendre (objet trop loin, meuble trop haut), pas à maquiller.
import { Vector3 } from 'three'
import { Controle, PLIURE, quiComptent, Suites } from './controle'
import type { Geste } from './gestes'
import { PLAN, REGLAGES, type Plan, type PrendreMontrer } from './prise'

export const FPS = 60
/** Au-delà de cet angle, la main fait avec le bras un coude que l'on ne croit plus. */
export const POIGNET = 1.3

export interface Essai { plan: Plan; pire: number; somme: number; endroits: string[]; horsPortee: number; poignet: number; prise: number }

/** Joue le geste avec un plan et dit ce que le contrôle en pense. `pas` : une image sur combien ; `tout` : toute la peau, ou seulement ce qui bouge. */
export function essayer(geste: PrendreMontrer, controle: Controle, plan: Plan, pas: number, tout: boolean): Essai {
  geste.regler(plan)
  const c = geste.main
  const mobiles = (p: string) => p === 'upperArm' + c || p === 'foreArm' + c || p === 'hand' + c || p === 'head' || p === 'souple' || p === 'hips' || p === 'chest'
  const vus = new Map<string, number>()
  let horsPortee = 0, poignet = 0, prise = 0
  const N = Math.floor(geste.duree * FPS)
  for (let f = 0; f < N; f += pas) {
    const e = geste.poser(f / FPS)
    for (const d of quiComptent(controle.image(e.tenu ? new Set([geste.objet.id]) : new Set(), tout ? undefined : mobiles))) vus.set(d.quoi, Math.max(vus.get(d.quoi) ?? 0, d.d))
    const m = geste.b.manque
    horsPortee = Math.max(horsPortee, m.L, m.R, m.piedL, m.piedR)
    poignet = Math.max(poignet, e.poignet)
    if (e.tenu) prise = Math.max(prise, e.paume.distanceTo(e.prise))
  }
  return { plan, pire: Math.max(0, ...vus.values()), somme: [...vus.values()].reduce((a, x) => a + x, 0), endroits: [...vus.keys()], horsPortee, poignet, prise }
}

export const propre = (e: Essai) => e.endroits.length === 0 && e.horsPortee < 0.001 && e.poignet <= POIGNET && e.prise < 0.003
/** Plus c'est petit, mieux c'est : ce qui se traverse, ce qui manque de portée, un poignet trop plié. */
const note = (e: Essai) => e.somme + e.horsPortee * 3 + Math.max(0, e.poignet - POIGNET) * 0.05 + e.prise

export interface Recherche { plan: Plan; trouve: boolean; essayes: number; tours: number; secondes: number; reste: string[] }

/** Cherche un plan propre en changeant un réglage à la fois. `suivi` : pour raconter chaque essai. */
/** `connus` : des plans qui ont déjà réussi dans d'autres tableaux, essayés d'abord. */
export function choisir(geste: PrendreMontrer, controle: Controle, suivi?: (ligne: string) => void, connus: Plan[] = []): Recherche {
  const debut = performance.now()
  const vus = new Map<string, Essai>()
  const refuses = new Set<string>()
  let essayes = 0
  const jouer = (p: Plan): Essai => {
    const cle = JSON.stringify(p)
    let e = vus.get(cle)
    if (!e) {
      geste.regler(p)
      // hors de portée même penché : inutile de jouer, on sait déjà
      e = geste.choix.portee > 0.975 ? { plan: p, pire: 1, somme: geste.choix.portee, endroits: ['hors de portée'], horsPortee: geste.choix.portee - 0.93, poignet: 0, prise: 0 } : essayer(geste, controle, p, 12, false)
      essayes++
      vus.set(cle, e)
      suivi?.(`  essai ${essayes} ${cle} : ${e.endroits.length} endroit(s), pire ${(e.pire * 100).toFixed(1)} cm, poignet ${Math.round(e.poignet * 57.3)}°${e.endroits.length ? ' [' + e.endroits.slice(0, 3).join(' ; ') + ']' : ''}`)
    }
    return e
  }
  let tours = 0
  const fin = (plan: Plan, trouve: boolean, reste: string[]): Recherche => ({ plan, trouve, essayes, tours, secondes: Math.round((performance.now() - debut) / 100) / 10, reste })
  // D'abord ce qui a déjà marché ailleurs : la recherche pas à pas qui suit dépend de son point de
  // départ et peut passer à côté d'un plan propre ; ces plans-là, on sait qu'ils existent.
  for (const p of [PLAN, ...connus]) {
    const e = jouer({ ...PLAN, ...p })
    if (!propre(e)) continue
    const entier = essayer(geste, controle, e.plan, 1, true)
    if (propre(entier)) return fin(e.plan, true, [])
    refuses.add(JSON.stringify(e.plan))
    vus.set(JSON.stringify(e.plan), entier)
  }
  let ici = jouer(PLAN)
  for (; tours < 8; tours++) {
    if (propre(ici) && !refuses.has(JSON.stringify(ici.plan))) {
      // Confirmation : tout le geste, toute la peau, toutes les images.
      const entier = essayer(geste, controle, ici.plan, 1, true)
      if (propre(entier)) return fin(ici.plan, true, [])
      suivi?.(`  refusé à la relecture entière : ${entier.endroits.join(' ; ')}`)
      refuses.add(JSON.stringify(ici.plan))
      vus.set(JSON.stringify(ici.plan), entier)
      ici = entier
    }
    let mieux: Essai | null = null
    for (const k of Object.keys(REGLAGES) as (keyof Plan)[]) {
      for (const v of REGLAGES[k]) {
        if (v === ici.plan[k]) continue
        const e = jouer({ ...ici.plan, [k]: v })
        if (refuses.has(JSON.stringify(e.plan))) continue
        if (!mieux || note(e) < note(mieux)) mieux = e
        if (propre(e)) break
      }
      if (mieux && propre(mieux)) break
    }
    if (!mieux || note(mieux) >= note(ici)) break
    ici = mieux
  }
  if (propre(ici) && !refuses.has(JSON.stringify(ici.plan)) && propre(essayer(geste, controle, ici.plan, 1, true))) return fin(ici.plan, true, [])
  return fin(ici.plan, false, ici.endroits)
}

export interface Jugement {
  images: number
  points: number
  traversees: number
  endroits: { quoi: string; max: number; duree: number; quand: number }[]
  /** Les pliures entre parties voisines : mesurées pour information, jamais comptées. */
  pliures: { quoi: string; max: number; duree: number; quand: number }[]
  prise: number
  glisse: number
  horsPortee: number
  poignet: number
  /** Le relevé des volumes, image par image, pour le contrôle commun du banc d'essai. */
  bin: Float32Array
  releve: { piste: string; duree: number; volumes: unknown; fps: number; n: number; largeur: number; images: unknown[] }
}

/** Rejoue un geste en entier, à 60 images par seconde, et rend le jugement complet. Tout geste
 *  (src/gestes.ts, Geste) : un ou plusieurs personnages, une ou plusieurs mains qui tiennent. */
export function juger(geste: Geste, controle: Controle): Jugement {
  const N = Math.floor(geste.duree * FPS)
  const NV = controle.NV
  const suites = new Suites()
  const plis = new Suites()
  const bin = new Float32Array(N * NV * 10)
  const images: unknown[] = []
  const pied0: Record<string, Vector3> = {}
  let glisse = 0, prise = 0, horsPortee = 0, poignet = 0
  const acteurs = geste.acteurs.map((id) => ({ id, b: controle.T.persos.get(id)! }))
  for (let f = 0; f < N; f++) {
    const e = geste.jouer(f / FPS)
    const vus = controle.image(e.tenus)
    suites.noter(f, quiComptent(vus))
    plis.noter(f, vus.filter((d) => d.quoi.startsWith(PLIURE)))
    bin.set(controle.D, f * NV * 10)
    // ce que le contrôle commun attend : prises, pieds, bras
    const pieds = acteurs.flatMap(({ id, b }) => (['L', 'R'] as const).map((c) => {
      const p = new Vector3().setFromMatrixPosition(b.os[b.fiche.pieds[c].os[2]].matrixWorld)
      p.y -= b.fiche.pieds.L.cheville[1]
      pied0[id + c] ??= p.clone()
      glisse = Math.max(glisse, Math.hypot(p.x - pied0[id + c].x, p.z - pied0[id + c].z))
      return { acteur: id, pied: c, pos: p.toArray(), pose: true, tendu: c === 'L' ? b.manque.piedL : b.manque.piedR }
    }))
    for (const { b } of acteurs) horsPortee = Math.max(horsPortee, b.manque.L, b.manque.R, b.manque.piedL, b.manque.piedR)
    poignet = Math.max(poignet, e.poignet)
    for (const k of e.prises) if (k.mesure !== false) prise = Math.max(prise, k.ou.distanceTo(k.voulu))
    images.push({
      prises: e.prises.map((k) => ({ acteur: k.qui, main: k.main, objet: k.objet, paume: k.ou.toArray(), point: k.voulu.toArray(), tenu: k.mesure !== false })),
      pieds, bras: acteurs.map(({ b }) => ({ L: b.manque.L, R: b.manque.R })), passages: e.passages ?? [],
    })
  }
  const liste = suites.bilan(FPS)
  return {
    images: N, points: controle.points, traversees: suites.finies.length, endroits: liste.map((g) => ({ quoi: g.quoi, max: g.max, duree: g.duree, quand: g.quand })),
    pliures: plis.bilan(FPS).map((g) => ({ quoi: g.quoi, max: g.max, duree: g.duree, quand: g.quand })), prise, glisse, horsPortee, poignet, bin,
    releve: { piste: 'chaîne de production 3D', duree: geste.duree, volumes: controle.releve.desc, fps: FPS, n: N, largeur: 10, images },
  }
}
