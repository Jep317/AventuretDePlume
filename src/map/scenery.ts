/**
 * Habillage des îles : contour organique des terres et petits détails de paysage.
 *
 * Rien ici ne déplace une étape, un chemin, un lieu ou Plume : on lit la carte calculée
 * par `layout.ts` et on cherche seulement des coins libres pour quelques touffes d'herbe,
 * fleurs, dunes ou coquillages. Coordonnées : x en % de la largeur, y en px.
 */
import type { MapLayout } from './layout'

/** Largeur prudente (petit téléphone) pour convertir les % en px dans les tests de place. */
const W = 340
const px = (x: number) => (x / 100) * W

/** Petite variation stable propre à chaque île (pour que les deux îles n'aient pas le même contour). */
export function seedOf(id: string) {
  let h = 7
  for (const c of id) h = (h * 31 + c.charCodeAt(0)) % 997
  return (h % 100) / 100 * Math.PI * 2
}

/** Arrondi des coins d'une île : hauteur (px) et retrait horizontal (%). */
const cornerOf = (top: number, bottom: number) => ({ R: Math.min(130, (bottom - top) / 2.6), C: 19 })

/**
 * Ondulation du rivage (en %) : positive = la côte rentre vers l'intérieur, négative = un cap.
 * Bornée à [-4,9 ; 1,7] : les caps débordent vers la mer, la côte ne rentre presque pas
 * (les étapes au bord de l'île restent sur la terre).
 */
const wobble = (y: number, s: number) => -1.6 + 2.4 * Math.sin(y / 130 + s) + 0.9 * Math.sin(y / 53 + 2.3 * s)

/** Bords gauche et droit (en %) de la terre d'une île à la hauteur y. */
export function edgeAt(y: number, top: number, bottom: number, inset: number, s: number) {
  const { R, C } = cornerOf(top, bottom)
  const u = Math.min(1, Math.max(0, (top + R - y) / R, (y - (bottom - R)) / R))
  const k = C * (1 - Math.sqrt(1 - u * u))
  return { l: inset + k + wobble(y, s + 1.7), r: 100 - inset - k - wobble(y, s) }
}

/**
 * Contour doux et irrégulier d'une île, en courbes lissées (x en %, y en px).
 * `inset` : retrait des côtés (%), `grow` : débord vertical (px). Même `s` = couches parallèles.
 */
export function islandShape(top: number, bottom: number, inset: number, s: number, grow = 0) {
  const t = top - grow
  const b = bottom + grow
  const { C } = cornerOf(t, b)
  const pts: [number, number][] = []
  const side = (y: number) => edgeAt(y, t, b, inset, s)
  const step = 40
  const ys: number[] = []
  for (let y = t + 8; y < b - 8 - step / 2; y += step) ys.push(y)
  ys.push(b - 8)
  // côté droit, de haut en bas
  for (const y of ys) pts.push([side(y).r, y])
  // fond, de droite à gauche (légères criques)
  const xr = 100 - inset - C
  const xl = inset + C
  for (let x = xr - 6; x > xl + 3; x -= 8) pts.push([x, b + 4 * Math.sin(x / 9 + s) - 1])
  // côté gauche, de bas en haut
  for (const y of [...ys].reverse()) pts.push([side(y).l, y])
  // haut, de gauche à droite
  for (let x = xl + 6; x < xr - 3; x += 8) pts.push([x, t - 4 * Math.sin(x / 11 + 2 * s) + 1])
  return smoothClosed(pts)
}

/** Courbe fermée passant par tous les points (Catmull-Rom → Bézier). */
function smoothClosed(p: [number, number][]) {
  const n = p.length
  const f = (v: number) => Math.round(v * 10) / 10
  let d = `M${f(p[0][0])},${f(p[0][1])}`
  for (let i = 0; i < n; i++) {
    const a = p[(i - 1 + n) % n]
    const b = p[i]
    const c = p[(i + 1) % n]
    const e = p[(i + 2) % n]
    const c1 = [b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6]
    const c2 = [c[0] - (e[0] - b[0]) / 6, c[1] - (e[1] - b[1]) / 6]
    d += ` C${f(c1[0])},${f(c1[1])} ${f(c2[0])},${f(c2[1])} ${f(c[0])},${f(c[1])}`
  }
  return d + ' Z'
}

/** Retrait des couches d'une île (%). La terre reste où elle était (5 %) pour ne rien découvrir. */
export const LAYERS = { lagoon: -1, shore: 2, ridge: 5, land: 6.2 }

export interface Detail {
  island: string
  x: number
  y: number
  /** Variante de dessin (l'île choisit le dessin). */
  i: number
}

export interface Wave {
  x: number
  y: number
}

type Box = { x: number; y: number; w: number; h: number } // centre (x %, y px), demi-tailles en px

const DETAIL = { w: 26, h: 20 } // demi-taille d'un détail, marge comprise

/**
 * Petits détails de paysage posés dans les coins libres de chaque île, loin des pastilles,
 * des lieux, des chemins, du panneau, des grands décors et de Plume.
 */
export function sceneryOf(L: MapLayout): { details: Detail[]; waves: Wave[] } {
  const obstacles: Box[] = []
  for (const n of L.nodes) {
    obstacles.push({ x: n.x, y: n.y, w: 54, h: 58 })
    // Plume se pose en haut à gauche d'une étape
    obstacles.push({ x: n.x - 40 / 3.4, y: n.y - 18, w: 34, h: 36 })
    if (n.art) obstacles.push({ x: n.art.x, y: n.art.y, w: 62, h: 48 })
  }
  for (const isl of L.islands) {
    obstacles.push({ x: isl.sign.x, y: isl.sign.y, w: 38, h: 38 })
    for (const d of isl.decor) obstacles.push({ x: d.x, y: d.y, w: 46, h: 42 })
  }
  const pathPts = L.paths.flatMap((p) => p.pts)
  const hits = (x: number, y: number, w: number, h: number) =>
    obstacles.some((o) => Math.abs(px(x - o.x)) < o.w + w && Math.abs(y - o.y) < o.h + h) ||
    pathPts.some(([a, b]) => Math.abs(px(x - a)) < w + 10 && Math.abs(y - b) < h + 10)

  const details: Detail[] = []
  for (const isl of L.islands) {
    const s = seedOf(isl.id)
    const mine: Detail[] = []
    const max = Math.max(3, Math.round((isl.bottom - isl.top) / 240))
    const xs = isl.empty ? [14, 30, 70, 86] : [11, 89, 24, 76]
    for (let y = isl.top + 48; y <= isl.bottom - 40 && mine.length < max; y += 46) {
      for (const x of xs) {
        if (mine.length >= max) break
        const e = edgeAt(y, isl.top, isl.bottom, LAYERS.land, s)
        if (px(x - e.l) < DETAIL.w + 4 || px(e.r - x) < DETAIL.w + 4) continue
        if (hits(x, y, DETAIL.w, DETAIL.h)) continue
        // pas deux détails trop proches : le décor reste discret
        if (mine.some((d) => Math.abs(d.y - y) < 150 && Math.abs(px(d.x - x)) < 140)) continue
        mine.push({ island: isl.id, x, y, i: mine.length })
      }
    }
    details.push(...mine)
  }

  // Deux vaguelettes dans chaque bras de mer, de part et d'autre du vol de Plume.
  const waves: Wave[] = []
  const flights = L.paths.filter((p) => p.kind === 'flight').flatMap((p) => p.pts)
  const byTop = [...L.islands].sort((a, b) => a.top - b.top)
  for (let k = 0; k + 1 < byTop.length; k++) {
    const gapTop = byTop[k].bottom
    const gapBot = byTop[k + 1].top
    const mid = (gapTop + gapBot) / 2
    for (const [x, dy] of [
      [16, -14],
      [84, 16],
    ] as const) {
      const y = mid + dy
      const near = flights.some(([a, b]) => Math.abs(px(x - a)) < 40 && Math.abs(y - b) < 30)
      waves.push({ x: near ? 100 - x : x, y })
    }
  }
  return { details, waves }
}
