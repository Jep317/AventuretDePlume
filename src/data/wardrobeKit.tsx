import type { JSX } from 'react'
import type { CompanionId } from './companions'

/**
 * Briques communes du vestiaire : couleurs, emplacements, type d'un objet et outils
 * de dessin. Les objets eux-mêmes sont dans wardrobe.tsx (objets pour tous) et
 * dans items/<compagnon>.tsx (objets réservés à un compagnon).
 */

// ─── Couleurs ──────────────────────────────────────────────────────
/** Formes de l'adjectif : masculin, féminin, masculin pluriel, féminin pluriel. */
type Forms = [string, string, string, string]
const inv = (w: string): Forms => [w, w, w, w]
const reg = (m: string, f = m + 'e'): Forms => [m, f, m + 's', f + 's']

export const COLORS = {
  rouge: { hex: '#E8505B', words: reg('rouge', 'rouge') },
  orange: { hex: '#F39C4A', words: inv('orange') },
  jaune: { hex: '#F7D038', words: reg('jaune', 'jaune') },
  dore: { hex: '#E3AE2B', words: reg('doré', 'dorée') },
  vert: { hex: '#2FA36B', words: reg('vert') },
  ciel: { hex: '#8FD3F4', words: inv('bleu ciel') },
  bleu: { hex: '#2E86DE', words: reg('bleu') },
  marine: { hex: '#3D3F8F', words: inv('bleu marine') },
  violet: { hex: '#7B5CC4', words: reg('violet', 'violette') },
  rose: { hex: '#F28AB2', words: reg('rose', 'rose') },
  blanc: { hex: '#FFFFFF', words: reg('blanc', 'blanche') },
  argent: { hex: '#C9CBD2', words: reg('argenté', 'argentée') },
  noir: { hex: '#3A3D52', words: reg('noir') },
  marron: { hex: '#9A5B2E', words: inv('marron') },
} as const
export type ColorId = keyof typeof COLORS

// ─── Emplacements (= catégories du vestiaire) ──────────────────────
export type Slot = 'head' | 'eyes' | 'neck' | 'body' | 'feet' | 'back'
/** Calques de dessin, du fond vers l'avant. */
export type Layer = 'back' | 'body' | 'neck' | 'eyes' | 'head' | 'feet'

export const SLOTS: { id: Slot; name: string; icon: string; view: string }[] = [
  { id: 'head', name: 'Les chapeaux', icon: 'beanie', view: '20 -22 160 104' },
  { id: 'eyes', name: 'Les lunettes', icon: 'glasses', view: '28 52 144 90' },
  { id: 'neck', name: 'Autour du cou', icon: 'scarf', view: '36 108 128 92' },
  { id: 'body', name: 'Les habits', icon: 'sweater', view: '18 56 164 170' },
  { id: 'feet', name: 'Les chaussures', icon: 'boots', view: '26 164 148 70' },
  { id: 'back', name: 'Sur le dos', icon: 'bag', view: '0 30 200 200' },
]

/** Contexte de dessin : couleur et découpe à la forme du corps. */
export interface Ctx {
  c: string
  /** `url(#…)` d'un clipPath ayant la forme du corps de Plume. */
  clip: string
}

export interface Item {
  id: string
  name: string // prononcé : « le bonnet à pompon »
  g: 'm' | 'f' | 'mp' | 'fp' // pour accorder la couleur
  slot: Slot
  price: number // en gemmes, pour la première couleur
  colors: ColorId[] // la première est la couleur de départ
  parts: Partial<Record<Layer, (k: Ctx) => JSX.Element>>
  /** Objet réservé à un compagnon (ex. 'dragon' : il se pose sur les cornes ou la queue). */
  only?: CompanionId
  /** Objet de tête qui garde ce qui dépasse du crâne (l'étoile se pose SUR l'antenne du robot). */
  keepTop?: boolean
  /** Un cadeau de l'aventure : ni à vendre ni dans les coffres, montré au vestiaire seulement une fois reçu. */
  gift?: boolean
}

/** L'objet peut-il être porté par ce compagnon ? */
export const fits = (item: Item, companion: CompanionId) => !item.only || item.only === companion

/** Prix d'une couleur supplémentaire d'un objet déjà gagné. */
export const COLOR_PRICE = 8

/** Assombrit (k < 0) ou éclaircit (k > 0) une couleur #rrggbb. */
export function shade(hex: string, k: number) {
  const n = parseInt(hex.slice(1), 16)
  const f = (v: number) => Math.round(k < 0 ? v * (1 + k) : v + (255 - v) * k)
  const r = f(n >> 16)
  const g = f((n >> 8) & 255)
  const b = f(n & 255)
  return `#${((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1)}`
}
/** Contour lisible même pour un objet blanc. */
export const edge = (c: string) => shade(c, -0.22)

export const GOLD = '#F7C948'
export const star = (x: number, y: number, r: number, fill: string, extra: Record<string, unknown> = {}) => {
  const p = Array.from({ length: 10 }, (_, i) => {
    const a = (Math.PI / 5) * i - Math.PI / 2
    const rr = i % 2 ? r * 0.45 : r
    return `${(x + rr * Math.cos(a)).toFixed(1)},${(y + rr * Math.sin(a)).toFixed(1)}`
  }).join(' ')
  return <polygon points={p} fill={fill} strokeLinejoin="round" {...extra} />
}
/** Dessine l'élément pour le pied gauche, puis son reflet pour le pied droit. */
export const pair = (el: JSX.Element) => (
  <g>
    {el}
    <g transform="translate(200 0) scale(-1 1)">{el}</g>
  </g>
)
/** Pans de manteau (laissent voir le ventre au milieu). */
export const coatPanels = (c: string, trim: string) => (
  <g>
    <path d="M40 118 Q34 182 72 210 L90 210 Q74 168 80 126 Z" fill={c} />
    <path d="M160 118 Q166 182 128 210 L110 210 Q126 168 120 126 Z" fill={c} />
    <path d="M80 126 Q74 168 90 210" stroke={trim} strokeWidth="4" fill="none" />
    <path d="M120 126 Q126 168 110 210" stroke={trim} strokeWidth="4" fill="none" />
  </g>
)
/** Bord festonné (tutu) entre x0 et x1. */
export const scallops = (x0: number, x1: number, y: number, n: number, d: number) => {
  const w = (x1 - x0) / n
  let s = `M${x0} ${y}`
  for (let i = 0; i < n; i++) s += ` q${(w / 2).toFixed(1)} ${d} ${w.toFixed(1)} 0`
  return s
}

