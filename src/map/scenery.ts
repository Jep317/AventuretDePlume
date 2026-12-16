/**
 * Habillage des îles : contour organique des terres et petits détails de paysage.
 *
 * Rien ici ne déplace une étape, un chemin, un lieu ou Plume : on lit la carte calculée
 * par `layout.ts` et on cherche seulement des coins libres pour quelques touffes d'herbe,
 * fleurs, dunes ou coquillages. Coordonnées : x en % de la largeur, y en px.
 */
import type { MapLayout } from './layout'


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

/** Emplacement d'une scène de paysage (à côté d'une étape, ou au milieu d'une île encore vide). */
export interface SceneSlot {
  island: string
  x: number
  y: number
  i: number
}



/**
 * Petits détails de paysage posés dans les coins libres de chaque île, loin des pastilles,
 * des lieux, des chemins, du panneau, des grands décors et de Plume.
 */
export function sceneryOf(L: MapLayout): { scenes: SceneSlot[] } {
  // Scènes : à la place des décors d'étape ; sur une île vide, deux scènes en haut.
  const scenes: SceneSlot[] = []
  for (const isl of L.islands) {
    if (isl.empty) {
      scenes.push({ island: isl.id, x: 28, y: isl.top + 92, i: 0 }, { island: isl.id, x: 72, y: isl.top + 104, i: 1 })
      continue
    }
    L.nodes
      .filter((n) => n.island === isl.id && n.art)
      .forEach((n, i) => scenes.push({ island: isl.id, x: n.art!.x, y: n.art!.y, i }))
  }
  return { scenes }
}

/** Agrandissement des scènes sur un écran large (elles gardent leur taille sur téléphone). */
export const sceneZoom = (W: number) => Math.min(1.3, Math.max(1, W / 400))

/** Arbre (ou palmier, dune…) de la lisière d'une île, en px réels. */
export interface BorderItem {
  island: string
  x: number
  y: number
  /** Taille relative. */
  k: number
  i: number
}

/**
 * Lisière : une rangée d'arbres (ou de palmiers et de dunes) qui borde chaque île, à l'intérieur
 * du rivage, en laissant libres les étapes, Plume, les chemins, les scènes et le panneau.
 * `W` = largeur réelle de la carte (px) : la lisière s'adapte à l'écran.
 */
export function borderOf(L: MapLayout, W: number): BorderItem[] {
  const kb = Math.min(1.15, Math.max(0.75, W / 450))
  const step = Math.round(34 * kb)
  const z = sceneZoom(W)
  const X = (x: number) => (x / 100) * W
  const { scenes } = sceneryOf(L)
  type PxBox = { x: number; y: number; w: number; h: number }
  const obs: PxBox[] = scenes.map((c) => ({ x: X(c.x), y: c.y, w: 58 * z, h: 44 * z }))
  for (const n of L.nodes) {
    const r = n.role === 'branch' ? 44 : 50
    obs.push({ x: X(n.x), y: n.y + 3, w: r, h: r + 2 })
    obs.push({ x: X(n.x) - 40, y: n.y - 18, w: 32, h: 34 }) // Plume
  }
  for (const isl of L.islands) {
    obs.push({ x: X(isl.sign.x), y: isl.sign.y, w: 36, h: 36 })
    if (!isl.empty) for (const d of isl.decor) obs.push({ x: X(d.x), y: d.y, w: 44, h: 40 })
  }
  const pts = L.paths.flatMap((p) => p.pts.map(([a, b]) => [X(a), b] as const))
  const free = (x: number, y: number, w: number, h: number) =>
    !obs.some((o) => Math.abs(x - o.x) < o.w + w && Math.abs(y - o.y) < o.h + h) &&
    !pts.some(([a, b]) => Math.abs(x - a) < w + 9 && Math.abs(y - b) < h + 9)

  const out: BorderItem[] = []
  for (const isl of L.islands) {
    const s = seedOf(isl.id)
    let n = 0
    for (let y = isl.top + 34; y <= isl.bottom - 18; y += step) {
      const e = edgeAt(y, isl.top, isl.bottom, LAYERS.land, s)
      for (const side of [0, 1]) {
        // deux rangs : contre le rivage, puis un peu plus à l'intérieur une fois sur deux
        for (const row of [0, 1]) {
          if (row === 1 && (n + side) % 2) continue
          const j = (Math.sin(y * 0.37 + side * 2 + s) + 1) * 4 // petit décalage naturel
          const k = kb * (0.8 + 0.3 * ((Math.sin(y * 0.11 + side + row) + 1) / 2))
          const inward = (14 + j + row * 30) * kb
          const x = side ? X(e.r) - inward : X(e.l) + inward
          const hw = 18 * k
          const cy = y - 22 * k // centre du dessin (le pied est en y)
          if (!free(x, cy, hw, 24 * k)) continue
          out.push({ island: isl.id, x, y, k, i: n++ })
        }
      }
    }
  }
  return out.sort((a, b) => a.y - b.y)
}
