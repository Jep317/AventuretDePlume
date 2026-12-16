/**
 * Calcul automatique de la carte de l'archipel, à partir des seules données des activités.
 *
 * Principe (rien n'est placé à la main) :
 * - Les îles sont empilées de bas en haut, dans l'ordre de `ISLANDS`, séparées par la mer.
 * - Sur chaque île, le chemin principal monte en serpentant : une activité par rangée,
 *   alternativement à gauche et à droite. Ajouter une activité ajoute une rangée en haut :
 *   les étapes déjà connues de l'enfant ne bougent pas.
 * - Une branche facultative part de son activité vers le bord de l'île (du même côté),
 *   puis monte le long de ce bord jusqu'à un cul-de-sac. Elle occupe ses propres rangées :
 *   le chemin principal reprend au-dessus, de l'autre côté, sans jamais la croiser.
 * - Le décor (lieu) d'une étape principale se place à l'opposé, sur sa rangée.
 *
 * Coordonnées : x en % de la largeur de la carte, y en px depuis le haut.
 * Les tests (layout.test.ts) vérifient l'absence de superposition et de croisement.
 */

export interface LayoutActivity {
  id: string
  island: string
  /** Rang chronologique (numéro de dictée, d'exercice…). */
  order: number
  /** Activité facultative rattachée à une autre (branche en cul-de-sac). */
  branchOf?: string
}

export interface LayoutIsland {
  id: string
}

export interface NodePos {
  id: string
  island: string
  x: number
  y: number
  /** Étape du chemin principal ou d'une branche. */
  role: 'main' | 'branch'
  side: 'L' | 'R'
  /** Position du décor (étapes principales seulement). */
  art?: { x: number; y: number }
}

export interface IslandPos {
  id: string
  top: number
  bottom: number
  /** Ancre du panneau de l'île (en bas, au centre). */
  sign: { x: number; y: number }
  /** Coin libre pour un décor d'île, en haut et en bas. */
  decor: { x: number; y: number }[]
  empty: boolean
}

export interface PathPos {
  kind: 'main' | 'branch' | 'flight'
  d: string
  /** Points échantillonnés (x %, y px), pour les tests de croisement. */
  pts: [number, number][]
}

export interface MapLayout {
  height: number
  islands: IslandPos[]
  nodes: NodePos[]
  paths: PathPos[]
}

export const ROW = 128 // hauteur d'une rangée (px)
const PAD_BOTTOM = 150 // place du panneau sous la première étape
const PAD_TOP = 130 // place du décor au-dessus de la dernière étape
const EMPTY_H = 330 // île encore sans activité
const SEA = 170 // mer entre deux îles
const SEA_EDGE = 40 // mer en haut et en bas de la carte
const MAIN_X = [30, 70, 36, 64] // chemin sinueux
const BRANCH_X = { L: 13, R: 87 }
const ART_X = { L: 74, R: 26 } // décor à l'opposé de l'étape

const sideOf = (i: number): 'L' | 'R' => (i % 2 === 0 ? 'L' : 'R')

/** Activités d'une branche (et de ses éventuelles sous-branches), dans l'ordre. */
function branchChain(root: string, all: LayoutActivity[]): LayoutActivity[] {
  const out: LayoutActivity[] = []
  const members = new Set([root])
  let grew = true
  while (grew) {
    grew = false
    for (const a of all) {
      if (a.branchOf && members.has(a.branchOf) && !members.has(a.id)) {
        members.add(a.id)
        out.push(a)
        grew = true
      }
    }
  }
  return out.sort((a, b) => a.order - b.order)
}

/** Courbe douce entre deux points (tangentes verticales). */
function curve(a: [number, number], b: [number, number], startOut = false) {
  const dy = b[1] - a[1]
  const c1: [number, number] = startOut ? [a[0] + (b[0] - a[0]) * 0.8, a[1]] : [a[0], a[1] + dy / 2]
  const c2: [number, number] = [b[0], b[1] - dy / 2]
  const pts: [number, number][] = []
  for (let t = 0; t <= 1.0001; t += 0.05) {
    const u = 1 - t
    pts.push([
      u * u * u * a[0] + 3 * u * u * t * c1[0] + 3 * u * t * t * c2[0] + t * t * t * b[0],
      u * u * u * a[1] + 3 * u * u * t * c1[1] + 3 * u * t * t * c2[1] + t * t * t * b[1],
    ])
  }
  return { d: `C${c1[0]},${c1[1]} ${c2[0]},${c2[1]} ${b[0]},${b[1]}`, pts }
}

function pathThrough(points: [number, number][], kind: PathPos['kind'], startOut = false): PathPos | null {
  if (points.length < 2) return null
  let d = `M${points[0][0]},${points[0][1]}`
  const pts: [number, number][] = [points[0]]
  for (let i = 1; i < points.length; i++) {
    const c = curve(points[i - 1], points[i], startOut && i === 1)
    d += ' ' + c.d
    pts.push(...c.pts.slice(1))
  }
  return { kind, d, pts }
}

export function layoutArchipelago(islands: LayoutIsland[], activities: LayoutActivity[]): MapLayout {
  const known = new Set(activities.map((a) => a.id))
  // Une branche dont l'activité de départ n'existe pas (supprimée) rejoint le chemin principal.
  const acts = activities.map((a) => (a.branchOf && !known.has(a.branchOf) ? { ...a, branchOf: undefined } : a))
  const islandIds = new Set(islands.map((i) => i.id))
  const fallback = islands[0]?.id

  // 1. Rangées de chaque île, en hauteur depuis le bas de l'île.
  type Local = { a: LayoutActivity; h: number; x: number; role: 'main' | 'branch'; side: 'L' | 'R' }
  const perIsland = islands.map((isl) => {
    const mine = acts.filter((a) => (islandIds.has(a.island) ? a.island : fallback) === isl.id)
    const main = mine.filter((a) => !a.branchOf).sort((a, b) => a.order - b.order)
    const locals: Local[] = []
    const mainPts: Local[] = []
    const branches: Local[][] = []
    let row = 0
    main.forEach((a, i) => {
      const side = sideOf(i)
      const m: Local = { a, h: PAD_BOTTOM + row * ROW, x: MAIN_X[i % MAIN_X.length], role: 'main', side }
      locals.push(m)
      mainPts.push(m)
      row++
      const chain = branchChain(a.id, mine)
      if (chain.length) {
        const b = chain.map((c) => {
          const l: Local = { a: c, h: PAD_BOTTOM + row * ROW, x: BRANCH_X[side], role: 'branch', side }
          row++
          return l
        })
        locals.push(...b)
        branches.push([m, ...b])
      }
    })
    const height = main.length ? PAD_BOTTOM + (row - 1) * ROW + PAD_TOP : EMPTY_H
    return { isl, locals, mainPts, branches, height }
  })

  // 2. Empilement des îles (la première en bas).
  const height = SEA_EDGE * 2 + perIsland.reduce((s, p) => s + p.height, 0) + SEA * Math.max(0, islands.length - 1)
  const out: MapLayout = { height, islands: [], nodes: [], paths: [] }
  let base = height - SEA_EDGE // bas de l'île courante (y)
  let prevAnchor: [number, number] | null = null
  for (const p of perIsland) {
    const bottom = base
    const top = base - p.height
    const Y = (h: number) => bottom - h
    for (const l of p.locals) {
      out.nodes.push({
        id: l.a.id,
        island: p.isl.id,
        x: l.x,
        y: Y(l.h),
        role: l.role,
        side: l.side,
        art: l.role === 'main' ? { x: ART_X[l.side], y: Y(l.h) } : undefined,
      })
    }
    const main = pathThrough(
      p.mainPts.map((l) => [l.x, Y(l.h)]),
      'main',
    )
    if (main) out.paths.push(main)
    for (const b of p.branches) {
      const path = pathThrough(
        b.map((l) => [l.x, Y(l.h)]),
        'branch',
        true,
      )
      if (path) out.paths.push(path)
    }
    const last = p.mainPts[p.mainPts.length - 1]
    const first = p.mainPts[0]
    const sign = { x: 50, y: bottom - 60 }
    out.islands.push({
      id: p.isl.id,
      top,
      bottom,
      sign: p.mainPts.length ? sign : { x: 50, y: (top + bottom) / 2 + 30 },
      decor: p.mainPts.length
        ? [
            { x: last.side === 'L' ? 80 : 20, y: top + 70 },
            { x: first.side === 'L' ? 82 : 18, y: bottom - 62 },
          ]
        : [
            { x: 20, y: top + 90 },
            { x: 80, y: top + 110 },
          ],
      empty: !p.mainPts.length,
    })
    // Vol de Plume entre deux îles : du haut d'une île au bas de la suivante.
    const entry: [number, number] = first ? [first.x, Y(first.h)] : [50, (top + bottom) / 2 - 20]
    if (prevAnchor) {
      const f = pathThrough([prevAnchor, entry], 'flight')
      if (f) out.paths.push(f)
    }
    prevAnchor = last ? [last.x, Y(last.h)] : [50, top + 60]
    base = top - SEA
  }
  return out
}
