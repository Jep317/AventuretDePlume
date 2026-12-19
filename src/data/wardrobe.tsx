import type { JSX } from 'react'
import type { CompanionId } from './companions'

/**
 * Vestiaire de Plume : chaque objet est un petit dessin SVG superposé à la chouette
 * (repère 200 × 230 de components/Plume.tsx), déclinable en plusieurs couleurs.
 * Tous les objets et toutes les couleurs se gagnent en jouant (gemmes ou coffres).
 *
 * Sauvegarde : un objet d'une couleur est noté « id:couleur » (ex. « beanie:rouge »).
 * Une seule chose portée par emplacement (un chapeau, une paire de chaussures…).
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
/** Ordre de dessin des objets portés à l'intérieur d'un même calque. */
const SLOT_ORDER: Slot[] = ['body', 'feet', 'neck', 'eyes', 'head', 'back']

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
const edge = (c: string) => shade(c, -0.22)

const GOLD = '#F7C948'
const star = (x: number, y: number, r: number, fill: string, extra: Record<string, unknown> = {}) => {
  const p = Array.from({ length: 10 }, (_, i) => {
    const a = (Math.PI / 5) * i - Math.PI / 2
    const rr = i % 2 ? r * 0.45 : r
    return `${(x + rr * Math.cos(a)).toFixed(1)},${(y + rr * Math.sin(a)).toFixed(1)}`
  }).join(' ')
  return <polygon points={p} fill={fill} strokeLinejoin="round" {...extra} />
}
/** Dessine l'élément pour le pied gauche, puis son reflet pour le pied droit. */
const pair = (el: JSX.Element) => (
  <g>
    {el}
    <g transform="translate(200 0) scale(-1 1)">{el}</g>
  </g>
)
/** Pans de manteau (laissent voir le ventre au milieu). */
const coatPanels = (c: string, trim: string) => (
  <g>
    <path d="M40 118 Q34 182 72 210 L90 210 Q74 168 80 126 Z" fill={c} />
    <path d="M160 118 Q166 182 128 210 L110 210 Q126 168 120 126 Z" fill={c} />
    <path d="M80 126 Q74 168 90 210" stroke={trim} strokeWidth="4" fill="none" />
    <path d="M120 126 Q126 168 110 210" stroke={trim} strokeWidth="4" fill="none" />
  </g>
)
/** Bord festonné (tutu) entre x0 et x1. */
const scallops = (x0: number, x1: number, y: number, n: number, d: number) => {
  const w = (x1 - x0) / n
  let s = `M${x0} ${y}`
  for (let i = 0; i < n; i++) s += ` q${(w / 2).toFixed(1)} ${d} ${w.toFixed(1)} 0`
  return s
}

/** Barbe (haut caché sous le masque du visage). */
const beard = (c: string) => (
  <g>
    <path
      d="M46 100 H154 Q158 136 147 158 Q143 172 132 176 Q128 187 114 186 Q108 195 100 194 Q92 195 86 186 Q72 187 68 176 Q57 172 53 158 Q42 136 46 100 Z"
      fill={c}
      stroke={edge(c)}
      strokeWidth="2"
    />
    <path d="M82 146 q4 12 0 24 M100 148 q4 14 0 30 M118 146 q-4 12 0 24 M66 140 q2 10 -2 18 M134 140 q-2 10 2 18" stroke={shade(c, -0.12)} strokeWidth="3" fill="none" strokeLinecap="round" />
    <path d="M100 128 Q86 122 72 130 Q70 140 82 141 Q94 141 100 134 Z" fill={c} stroke={edge(c)} strokeWidth="2" />
    <path d="M100 128 Q114 122 128 130 Q130 140 118 141 Q106 141 100 134 Z" fill={c} stroke={edge(c)} strokeWidth="2" />
  </g>
)

export const ITEMS: Item[] = [
  // ─── Tête ───
  {
    id: 'hat',
    name: 'le chapeau de magicien',
    g: 'm',
    slot: 'head',
    price: 15,
    colors: ['violet', 'bleu', 'rouge', 'noir'],
    parts: {
      head: ({ c }) => (
        <g transform="rotate(-8 100 60)">
          <path d="M66 62 Q100 -14 112 2 Q118 30 136 62 Z" fill={c} />
          <ellipse cx="100" cy="62" rx="46" ry="10" fill={shade(c, -0.15)} />
          <path d="M70 56 Q100 64 132 56 L134 62 Q100 70 68 62 Z" fill={GOLD} />
          {star(108, 30, 8, GOLD)}
        </g>
      ),
    },
  },
  {
    id: 'beanie',
    name: 'le bonnet à pompon',
    g: 'm',
    slot: 'head',
    price: 12,
    colors: ['rouge', 'vert', 'jaune', 'bleu', 'rose'],
    parts: {
      head: ({ c }) => (
        <g>
          <path d="M58 68 Q58 22 100 20 Q142 22 142 68 Z" fill={c} />
          <path d="M72 30 V62 M86 24 V62 M100 22 V62 M114 24 V62 M128 30 V62" stroke={shade(c, -0.12)} strokeWidth="3" />
          <rect x="54" y="56" width="92" height="16" rx="8" fill={shade(c, 0.45)} />
          <circle cx="100" cy="16" r="11" fill="#fff" stroke="#e4e0d6" strokeWidth="2" />
        </g>
      ),
    },
  },
  {
    id: 'cap',
    name: 'la casquette',
    g: 'f',
    slot: 'head',
    price: 12,
    colors: ['bleu', 'rouge', 'vert', 'orange', 'noir'],
    parts: {
      head: ({ c }) => (
        <g>
          <path d="M62 64 Q62 26 100 24 Q138 26 138 64 Z" fill={c} />
          <path d="M120 58 Q160 52 170 64 Q144 72 118 66 Z" fill={shade(c, -0.25)} />
          <path d="M100 24 V62" stroke={shade(c, -0.15)} strokeWidth="3" />
          <circle cx="100" cy="25" r="4" fill={shade(c, -0.25)} />
          {star(84, 46, 8, '#fff')}
        </g>
      ),
    },
  },
  {
    id: 'crown',
    name: 'la couronne',
    g: 'f',
    slot: 'head',
    price: 30,
    colors: ['dore', 'argent', 'rose', 'ciel'],
    parts: {
      head: ({ c }) => (
        <g>
          <path d="M66 64 L64 30 L82 46 L100 22 L118 46 L136 30 L134 64 Z" fill={c} stroke={edge(c)} strokeWidth="3" strokeLinejoin="round" />
          <circle cx="82" cy="54" r="4" fill="#E8505B" />
          <circle cx="100" cy="52" r="5" fill="#2E86DE" />
          <circle cx="118" cy="54" r="4" fill="#2FA36B" />
          <circle cx="64" cy="29" r="4" fill="#fff" />
          <circle cx="100" cy="21" r="4" fill="#fff" />
          <circle cx="136" cy="29" r="4" fill="#fff" />
        </g>
      ),
    },
  },
  {
    id: 'pirate',
    name: 'le chapeau de pirate',
    g: 'm',
    slot: 'head',
    price: 20,
    colors: ['noir', 'marron', 'rouge', 'marine'],
    parts: {
      head: ({ c }) => (
        <g>
          <path d="M44 66 Q60 20 100 18 Q140 20 156 66 Q100 52 44 66 Z" fill={c} />
          <path d="M44 66 Q100 52 156 66" stroke={GOLD} strokeWidth="4" fill="none" />
          <circle cx="100" cy="38" r="8" fill="#fff" />
          <circle cx="97" cy="37" r="2" fill={c} />
          <circle cx="103" cy="37" r="2" fill={c} />
          <path d="M90 50 L110 56 M110 50 L90 56" stroke="#fff" strokeWidth="3" strokeLinecap="round" />
        </g>
      ),
    },
  },
  {
    id: 'tophat',
    name: 'le chapeau haut-de-forme',
    g: 'm',
    slot: 'head',
    price: 20,
    colors: ['noir', 'violet', 'rouge', 'vert'],
    parts: {
      head: ({ c }) => (
        <g transform="rotate(6 100 60)">
          <rect x="72" y="8" width="56" height="52" rx="4" fill={c} />
          <rect x="72" y="44" width="56" height="9" fill={GOLD} />
          <ellipse cx="100" cy="62" rx="44" ry="8" fill={shade(c, -0.2)} />
        </g>
      ),
    },
  },
  {
    id: 'cowboy',
    name: 'le chapeau de cow-boy',
    g: 'm',
    slot: 'head',
    price: 20,
    colors: ['marron', 'noir', 'blanc', 'rose'],
    parts: {
      head: ({ c }) => (
        <g>
          <path d="M68 60 Q64 24 84 20 Q100 30 116 20 Q136 24 132 60 Z" fill={c} stroke={edge(c)} strokeWidth="2" />
          <path d="M68 50 Q100 58 132 50 L132 60 Q100 66 68 60 Z" fill={shade(c, -0.4)} />
          <path d="M30 54 Q36 74 100 72 Q164 74 170 54 Q160 58 150 60 Q100 66 50 60 Q40 58 30 54 Z" fill={shade(c, -0.12)} stroke={edge(c)} strokeWidth="2" />
        </g>
      ),
    },
  },
  {
    id: 'straw',
    name: 'le chapeau de paille',
    g: 'm',
    slot: 'head',
    price: 15,
    colors: ['rouge', 'bleu', 'rose', 'vert'],
    parts: {
      head: ({ c }) => (
        <g>
          <ellipse cx="100" cy="62" rx="64" ry="12" fill="#E9C77B" stroke="#C9A04E" strokeWidth="2" />
          <path d="M70 62 Q70 28 100 28 Q130 28 130 62 Z" fill="#F0D48E" stroke="#C9A04E" strokeWidth="2" />
          <path d="M70 48 Q100 54 130 48 L130 58 Q100 64 70 58 Z" fill={c} />
          <path d="M126 56 l14 14 l-8 2 Z M126 56 l4 18 l-7 -2 Z" fill={c} />
        </g>
      ),
    },
  },
  {
    id: 'chef',
    name: 'la toque de cuisinier',
    g: 'f',
    slot: 'head',
    price: 15,
    colors: ['blanc', 'jaune', 'ciel', 'rose'],
    parts: {
      head: ({ c }) => (
        <g fill={c} stroke={edge(c)} strokeWidth="2.5">
          <circle cx="76" cy="30" r="17" />
          <circle cx="124" cy="30" r="17" />
          <circle cx="100" cy="18" r="21" />
          <rect x="68" y="38" width="64" height="28" rx="6" />
        </g>
      ),
    },
  },
  {
    id: 'helmet',
    name: 'le casque de chantier',
    g: 'm',
    slot: 'head',
    price: 15,
    colors: ['jaune', 'orange', 'blanc', 'rouge'],
    parts: {
      head: ({ c }) => (
        <g>
          <path d="M58 64 Q58 20 100 18 Q142 20 142 64 Z" fill={c} stroke={edge(c)} strokeWidth="2" />
          <path d="M92 20 Q100 16 108 20 L108 62 L92 62 Z" fill={shade(c, -0.12)} />
          <path d="M46 62 Q100 54 154 62 L154 70 Q100 62 46 70 Z" fill={shade(c, -0.2)} />
        </g>
      ),
    },
  },
  {
    id: 'bow',
    name: 'le gros nœud',
    g: 'm',
    slot: 'head',
    price: 10,
    colors: ['rose', 'rouge', 'bleu', 'jaune', 'violet'],
    parts: {
      head: ({ c }) => (
        <g>
          <path d="M100 48 L72 30 Q62 48 72 66 Z" fill={c} stroke={edge(c)} strokeWidth="2" />
          <path d="M100 48 L128 30 Q138 48 128 66 Z" fill={c} stroke={edge(c)} strokeWidth="2" />
          <circle cx="100" cy="48" r="9" fill={shade(c, -0.15)} />
        </g>
      ),
    },
  },
  {
    id: 'flower',
    name: 'la fleur',
    g: 'f',
    slot: 'head',
    price: 10,
    colors: ['rose', 'violet', 'jaune', 'blanc'],
    parts: {
      head: ({ c }) => (
        <g>
          {[0, 72, 144, 216, 288].map((a) => (
            <circle
              key={a}
              cx={138 + 11 * Math.cos((a * Math.PI) / 180)}
              cy={52 + 11 * Math.sin((a * Math.PI) / 180)}
              r="9"
              fill={c}
              stroke={edge(c)}
            />
          ))}
          <circle cx="138" cy="52" r="7" fill={c === COLORS.jaune.hex ? '#E07A5F' : GOLD} />
        </g>
      ),
    },
  },
  {
    id: 'bunny',
    name: 'les oreilles de lapin',
    g: 'fp',
    slot: 'head',
    price: 20,
    colors: ['blanc', 'rose', 'argent', 'marron'],
    parts: {
      head: ({ c }) => (
        <g>
          <g transform="rotate(-14 80 50)">
            <ellipse cx="80" cy="16" rx="13" ry="36" fill={c} stroke={edge(c)} strokeWidth="2" />
            <ellipse cx="80" cy="18" rx="6" ry="25" fill="#F7A4C0" />
          </g>
          <g transform="rotate(14 120 50)">
            <ellipse cx="120" cy="16" rx="13" ry="36" fill={c} stroke={edge(c)} strokeWidth="2" />
            <ellipse cx="120" cy="18" rx="6" ry="25" fill="#F7A4C0" />
          </g>
          <path d="M58 66 Q100 34 142 66" stroke={shade(c, -0.3)} strokeWidth="7" fill="none" strokeLinecap="round" />
        </g>
      ),
    },
  },

  // ─── Yeux ───
  {
    id: 'glasses',
    name: 'les lunettes rondes',
    g: 'fp',
    slot: 'eyes',
    price: 20,
    colors: ['marine', 'rouge', 'vert', 'marron', 'rose'],
    parts: {
      eyes: ({ c }) => (
        <g fill="rgba(255,255,255,0.18)" stroke={c} strokeWidth="5">
          <circle cx="74" cy="96" r="26" />
          <circle cx="126" cy="96" r="26" />
          <path d="M98 92 Q100 88 102 92 M48 92 L38 88 M152 92 L162 88" fill="none" />
        </g>
      ),
    },
  },
  {
    id: 'sunglasses',
    name: 'les lunettes de soleil',
    g: 'fp',
    slot: 'eyes',
    price: 20,
    colors: ['noir', 'rouge', 'bleu', 'jaune', 'rose'],
    parts: {
      eyes: ({ c }) => (
        <g>
          <rect x="46" y="80" width="52" height="34" rx="14" fill="#2D3047" opacity="0.88" stroke={c} strokeWidth="5" />
          <rect x="102" y="80" width="52" height="34" rx="14" fill="#2D3047" opacity="0.88" stroke={c} strokeWidth="5" />
          <path d="M98 92 H102 M46 90 L36 86 M154 90 L164 86" stroke={c} strokeWidth="5" />
          <path d="M56 88 l10 0 M112 88 l10 0" stroke="#fff" strokeWidth="3" opacity="0.6" strokeLinecap="round" />
        </g>
      ),
    },
  },
  {
    id: 'starglasses',
    name: 'les lunettes étoiles',
    g: 'fp',
    slot: 'eyes',
    price: 25,
    colors: ['rose', 'dore', 'ciel', 'violet'],
    parts: {
      eyes: ({ c }) => (
        <g>
          {star(74, 96, 36, 'rgba(255,255,255,0.15)', { stroke: c, strokeWidth: 6 })}
          {star(126, 96, 36, 'rgba(255,255,255,0.15)', { stroke: c, strokeWidth: 6 })}
          <path d="M98 94 H102 M42 92 L34 88 M158 92 L166 88" stroke={c} strokeWidth="5" />
        </g>
      ),
    },
  },
  {
    id: 'heartglasses',
    name: 'les lunettes cœurs',
    g: 'fp',
    slot: 'eyes',
    price: 25,
    colors: ['rouge', 'rose', 'violet'],
    parts: {
      eyes: ({ c }) => (
        <g fill="rgba(255,255,255,0.15)" stroke={c} strokeWidth="6" strokeLinejoin="round">
          {[74, 126].map((x) => (
            <path key={x} d={`M${x} 124 C${x - 40} 100 ${x - 30} 62 ${x} 78 C${x + 30} 62 ${x + 40} 100 ${x} 124 Z`} />
          ))}
          <path d="M98 92 H102 M44 92 L36 88 M156 92 L164 88" fill="none" />
        </g>
      ),
    },
  },
  {
    id: 'heromask',
    name: 'le masque de super-héros',
    g: 'm',
    slot: 'eyes',
    price: 20,
    colors: ['rouge', 'noir', 'bleu', 'vert', 'violet'],
    parts: {
      eyes: ({ c }) => (
        <g>
          <path d="M38 92 L22 84 L24 100 Z M162 92 L178 84 L176 100 Z" fill={c} />
          <path
            fillRule="evenodd"
            fill={c}
            d="M38 96 Q40 70 74 72 Q100 78 126 72 Q160 70 162 96 Q160 122 126 120 Q100 112 74 120 Q40 122 38 96 Z M51 96 a23 23 0 1 0 46 0 a23 23 0 1 0 -46 0 Z M103 96 a23 23 0 1 0 46 0 a23 23 0 1 0 -46 0 Z"
          />
        </g>
      ),
    },
  },
  {
    id: 'diving',
    name: 'le masque de plongée',
    g: 'm',
    slot: 'eyes',
    price: 25,
    colors: ['jaune', 'orange', 'bleu', 'rose'],
    parts: {
      eyes: ({ c }) => (
        <g>
          <path d="M44 92 L34 90 M156 92 L166 90" stroke="#3A3D52" strokeWidth="6" />
          <rect x="44" y="68" width="112" height="56" rx="22" fill="rgba(160,220,255,0.35)" stroke={c} strokeWidth="7" />
          <path d="M60 78 Q66 74 74 76" stroke="#fff" strokeWidth="4" fill="none" opacity="0.7" strokeLinecap="round" />
          <path d="M162 108 V44 Q162 34 172 34" stroke={c} strokeWidth="8" fill="none" strokeLinecap="round" />
        </g>
      ),
    },
  },

  // ─── Cou ───
  {
    id: 'scarf',
    name: 'l’écharpe',
    g: 'f',
    slot: 'neck',
    price: 20,
    colors: ['rouge', 'bleu', 'vert', 'violet', 'rose'],
    parts: {
      neck: ({ c }) => (
        <g>
          <path d="M50 128 Q100 150 150 128 L152 142 Q100 166 48 142 Z" fill={c} />
          <path d="M66 136 l4 16 M84 141 l2 17 M104 143 l0 17 M124 140 l-2 17" stroke={GOLD} strokeWidth="5" />
          <path d="M120 146 L132 188 L118 190 L110 150 Z" fill={c} />
          <path d="M118 182 h15 M116 172 h13" stroke={GOLD} strokeWidth="4" />
        </g>
      ),
    },
  },
  {
    id: 'bowtie',
    name: 'le nœud papillon',
    g: 'm',
    slot: 'neck',
    price: 10,
    colors: ['rouge', 'noir', 'violet', 'jaune', 'bleu'],
    parts: {
      neck: ({ c }) => (
        <g>
          <path d="M100 138 L76 126 Q72 138 76 150 Z" fill={c} />
          <path d="M100 138 L124 126 Q128 138 124 150 Z" fill={c} />
          <rect x="93" y="131" width="14" height="14" rx="4" fill={shade(c, -0.2)} />
        </g>
      ),
    },
  },
  {
    id: 'tie',
    name: 'la cravate',
    g: 'f',
    slot: 'neck',
    price: 12,
    colors: ['rouge', 'bleu', 'vert', 'noir', 'jaune'],
    parts: {
      neck: ({ c }) => (
        <g>
          <path d="M93 130 H107 L104 142 H96 Z" fill={shade(c, -0.2)} />
          <path d="M96 142 H104 L112 182 L100 194 L88 182 Z" fill={c} />
          <path d="M92 160 L106 150 M90 174 L109 160 M95 186 L111 174" stroke={shade(c, 0.35)} strokeWidth="3" />
        </g>
      ),
    },
  },
  {
    id: 'bandana',
    name: 'le foulard',
    g: 'm',
    slot: 'neck',
    price: 12,
    colors: ['rouge', 'bleu', 'jaune', 'vert'],
    parts: {
      neck: ({ c }) => (
        <g>
          <path d="M54 128 Q100 146 146 128 L100 180 Z" fill={c} stroke={shade(c, -0.2)} strokeWidth="2" strokeLinejoin="round" />
          {[
            [82, 142],
            [100, 146],
            [118, 142],
            [92, 158],
            [108, 158],
            [100, 170],
          ].map(([x, y]) => (
            <circle key={`${x}-${y}`} cx={x} cy={y} r="3" fill="#fff" />
          ))}
        </g>
      ),
    },
  },
  {
    id: 'necklace',
    name: 'le collier de perles',
    g: 'm',
    slot: 'neck',
    price: 15,
    colors: ['blanc', 'rose', 'ciel', 'dore'],
    parts: {
      neck: ({ c }) => (
        <g>
          {Array.from({ length: 11 }, (_, i) => {
            const t = i / 10
            return <circle key={i} cx={60 + 80 * t} cy={130 + 18 * Math.sin(Math.PI * t)} r="5.5" fill={c} stroke={edge(c)} strokeWidth="1.5" />
          })}
        </g>
      ),
    },
  },
  {
    id: 'medal',
    name: 'la médaille',
    g: 'f',
    slot: 'neck',
    price: 25,
    colors: ['bleu', 'rouge', 'vert', 'violet'],
    parts: {
      neck: ({ c }) => (
        <g>
          <path d="M80 130 L96 160 L104 160 L120 130 L110 130 L100 150 L90 130 Z" fill={c} />
          <circle cx="100" cy="166" r="12" fill={GOLD} stroke="#E0A82E" strokeWidth="3" />
          {star(100, 166, 7, '#fff')}
        </g>
      ),
    },
  },

  // ─── Habits ───
  {
    id: 'coat',
    name: 'le manteau',
    g: 'm',
    slot: 'body',
    price: 25,
    colors: ['marron', 'rouge', 'bleu', 'vert', 'marine'],
    parts: {
      body: ({ c }) => (
        <g>
          {coatPanels(c, shade(c, -0.25))}
          {[148, 170, 192].map((y) => (
            <circle key={y} cx={82 - (y - 148) * 0.05} cy={y} r="3.5" fill={GOLD} />
          ))}
          <rect x="44" y="168" width="20" height="12" rx="3" fill={shade(c, -0.18)} />
          <rect x="136" y="168" width="20" height="12" rx="3" fill={shade(c, -0.18)} />
        </g>
      ),
    },
  },
  {
    id: 'raincoat',
    name: 'le ciré',
    g: 'm',
    slot: 'body',
    price: 25,
    colors: ['jaune', 'rouge', 'bleu', 'vert'],
    parts: {
      back: ({ c }) => <ellipse cx="100" cy="82" rx="72" ry="50" fill={shade(c, -0.15)} />,
      body: ({ c }) => (
        <g>
          {coatPanels(c, shade(c, -0.25))}
          <rect x="48" y="166" width="18" height="14" rx="3" fill={shade(c, -0.15)} />
          <rect x="134" y="166" width="18" height="14" rx="3" fill={shade(c, -0.15)} />
          {[146, 166, 186].map((y) => (
            <rect key={y} x="77" y={y} width="10" height="4" rx="2" fill="#3A3D52" transform={`rotate(-8 82 ${y})`} />
          ))}
        </g>
      ),
    },
  },
  {
    id: 'puffer',
    name: 'la doudoune',
    g: 'f',
    slot: 'body',
    price: 25,
    colors: ['orange', 'bleu', 'rose', 'vert', 'noir'],
    parts: {
      body: ({ c, clip }) => (
        <g>
          <g clipPath={clip}>
            <rect x="20" y="112" width="160" height="110" fill={c} />
            {[138, 160, 182, 204].map((y) => (
              <path key={y} d={`M30 ${y} Q100 ${y + 10} 170 ${y}`} stroke={shade(c, -0.18)} strokeWidth="3" fill="none" />
            ))}
            <path d="M100 124 V214" stroke={shade(c, -0.35)} strokeWidth="3" />
          </g>
          <path d="M60 120 Q100 140 140 120 L142 132 Q100 152 58 132 Z" fill={shade(c, -0.1)} />
        </g>
      ),
    },
  },
  {
    id: 'sweater',
    name: 'le pull rayé',
    g: 'm',
    slot: 'body',
    price: 20,
    colors: ['rouge', 'bleu', 'vert', 'violet', 'jaune'],
    parts: {
      body: ({ c, clip }) => (
        <g>
          <g clipPath={clip}>
            <rect x="20" y="116" width="160" height="106" fill={c} />
            {[142, 166, 190].map((y) => (
              <rect key={y} x="20" y={y} width="160" height="10" fill="#fff" opacity="0.85" />
            ))}
          </g>
          <path d="M60 122 Q100 142 140 122" stroke={shade(c, -0.25)} strokeWidth="8" fill="none" strokeLinecap="round" />
        </g>
      ),
    },
  },
  {
    id: 'dungarees',
    name: 'la salopette',
    g: 'f',
    slot: 'body',
    price: 20,
    colors: ['bleu', 'rouge', 'vert', 'rose'],
    parts: {
      body: ({ c, clip }) => (
        <g>
          <path d="M80 142 L66 116 M120 142 L134 116" stroke={c} strokeWidth="8" strokeLinecap="round" />
          <g clipPath={clip}>
            <rect x="20" y="176" width="160" height="50" fill={c} />
          </g>
          <rect x="76" y="140" width="48" height="40" rx="5" fill={c} />
          <rect x="88" y="152" width="24" height="16" rx="3" fill={shade(c, -0.15)} />
          <circle cx="82" cy="146" r="3.5" fill={GOLD} />
          <circle cx="118" cy="146" r="3.5" fill={GOLD} />
        </g>
      ),
    },
  },
  {
    id: 'tutu',
    name: 'le tutu',
    g: 'm',
    slot: 'body',
    price: 20,
    colors: ['rose', 'violet', 'ciel', 'blanc'],
    parts: {
      body: ({ c }) => (
        <g>
          <path d={`${scallops(22, 178, 196, 8, 12)} L158 176 Q100 192 42 176 Z`} fill={shade(c, 0.35)} stroke={edge(c)} strokeWidth="2" />
          <path d={`${scallops(34, 166, 188, 7, 11)} L150 174 Q100 188 50 174 Z`} fill={c} stroke={edge(c)} strokeWidth="2" />
          <path d="M44 172 Q100 188 156 172" stroke={shade(c, -0.15)} strokeWidth="7" fill="none" strokeLinecap="round" />
        </g>
      ),
    },
  },
  {
    id: 'armor',
    name: 'l’armure de chevalier',
    g: 'f',
    slot: 'body',
    price: 35,
    colors: ['argent', 'dore', 'bleu'],
    parts: {
      body: ({ c, clip }) => (
        <g>
          <g clipPath={clip}>
            <rect x="20" y="114" width="160" height="112" fill={c} />
            <path d="M30 168 Q100 186 170 168 M30 192 Q100 210 170 192" stroke={shade(c, -0.25)} strokeWidth="4" fill="none" />
          </g>
          <path d="M70 126 Q100 140 130 126 L126 166 Q100 178 74 166 Z" fill={shade(c, 0.3)} stroke={shade(c, -0.25)} strokeWidth="3" />
          <path d="M100 136 V170 M86 150 H114" stroke="#E8505B" strokeWidth="6" strokeLinecap="round" />
          {[52, 148].map((x) => (
            <circle key={x} cx={x} cy="140" r="3" fill={shade(c, -0.35)} />
          ))}
        </g>
      ),
    },
  },
  {
    id: 'swimring',
    name: 'la bouée',
    g: 'f',
    slot: 'body',
    price: 15,
    colors: ['rouge', 'jaune', 'rose', 'vert'],
    parts: {
      body: ({ c }) => (
        <g fill="none" strokeLinecap="round">
          <path d="M28 168 Q100 212 172 168" stroke={c} strokeWidth="24" />
          <path d="M28 168 Q100 212 172 168" stroke="#fff" strokeWidth="24" strokeDasharray="16 30" strokeDashoffset="8" />
          <path d="M36 164 Q100 200 164 164" stroke="#fff" strokeWidth="3" opacity="0.6" />
        </g>
      ),
    },
  },

  {
    id: 'jersey',
    name: 'le maillot de foot',
    g: 'm',
    slot: 'body',
    price: 20,
    colors: ['bleu', 'rouge', 'vert', 'jaune', 'blanc'],
    parts: {
      body: ({ c, clip }) => (
        <g>
          <g clipPath={clip}>
            <rect x="20" y="116" width="160" height="106" fill={c} />
            <rect x="20" y="116" width="22" height="106" fill={shade(c, -0.18)} />
            <rect x="158" y="116" width="22" height="106" fill={shade(c, -0.18)} />
            <rect x="20" y="206" width="160" height="16" fill={shade(c, -0.12)} />
          </g>
          <path d="M70 122 L100 146 L130 122" stroke="#fff" strokeWidth="7" fill="none" strokeLinecap="round" strokeLinejoin="round" />
          <text x="100" y="190" textAnchor="middle" fontSize="34" fontWeight="900" fontFamily="Arial, sans-serif" fill={c === '#FFFFFF' || c === '#F7D038' ? '#3D3F8F' : '#fff'}>10</text>
        </g>
      ),
    },
  },

  // ─── Chaussures ───
  {
    id: 'boots',
    name: 'les bottes de pluie',
    g: 'fp',
    slot: 'feet',
    price: 15,
    colors: ['jaune', 'rouge', 'vert', 'bleu', 'rose'],
    parts: {
      feet: ({ c }) =>
        pair(
          <g>
            <path d="M64 186 H88 V214 Q88 222 80 222 H52 Q46 222 46 216 Q46 208 56 206 L64 205 Z" fill={c} stroke={edge(c)} strokeWidth="2" />
            <rect x="61" y="182" width="30" height="8" rx="3" fill={shade(c, -0.2)} />
            <rect x="45" y="219" width="44" height="5" rx="2.5" fill={shade(c, -0.35)} />
          </g>,
        ),
    },
  },
  {
    id: 'sneakers',
    name: 'les baskets',
    g: 'fp',
    slot: 'feet',
    price: 15,
    colors: ['rouge', 'bleu', 'vert', 'violet', 'noir'],
    parts: {
      feet: ({ c }) =>
        pair(
          <g>
            <path d="M60 200 Q74 194 88 200 V216 H50 Q42 216 42 210 Q42 204 52 204 Z" fill={c} />
            <rect x="40" y="214" width="50" height="7" rx="3.5" fill="#fff" stroke="#d8d4ca" strokeWidth="1.5" />
            <path d="M66 202 l8 3 M70 198 l8 3" stroke="#fff" strokeWidth="2.5" strokeLinecap="round" />
            <path d="M54 210 Q66 204 80 210" stroke="#fff" strokeWidth="3" fill="none" strokeLinecap="round" />
          </g>,
        ),
    },
  },
  {
    id: 'cowboyboots',
    name: 'les bottes de cow-boy',
    g: 'fp',
    slot: 'feet',
    price: 20,
    colors: ['marron', 'noir', 'rouge', 'blanc'],
    parts: {
      feet: ({ c }) =>
        pair(
          <g>
            <path d="M66 178 H90 V214 Q90 222 82 222 H58 L40 218 Q38 214 44 212 L58 206 L66 204 Z" fill={c} stroke={edge(c)} strokeWidth="2" />
            <rect x="82" y="220" width="8" height="5" fill={shade(c, -0.4)} />
            {star(78, 192, 6, GOLD)}
          </g>,
        ),
    },
  },
  {
    id: 'slippers',
    name: 'les chaussons',
    g: 'mp',
    slot: 'feet',
    price: 12,
    colors: ['rose', 'ciel', 'violet', 'blanc'],
    parts: {
      feet: ({ c }) =>
        pair(
          <g>
            <ellipse cx="70" cy="210" rx="22" ry="11" fill={c} stroke={edge(c)} strokeWidth="2" />
            <circle cx="62" cy="202" r="7" fill="#fff" stroke={edge(c)} strokeWidth="1.5" />
          </g>,
        ),
    },
  },
  {
    id: 'flippers',
    name: 'les palmes',
    g: 'fp',
    slot: 'feet',
    price: 15,
    colors: ['jaune', 'bleu', 'vert', 'orange', 'rose', 'noir'],
    parts: {
      feet: ({ c }) =>
        pair(
          <g>
            <path d="M78 204 L36 218 Q28 226 40 228 L84 224 L90 208 Z" fill={c} stroke={edge(c)} strokeWidth="2" strokeLinejoin="round" />
            <path d="M78 212 L46 224 M82 216 L62 226" stroke={shade(c, -0.2)} strokeWidth="3" strokeLinecap="round" />
            <rect x="70" y="198" width="22" height="12" rx="5" fill={shade(c, -0.15)} />
          </g>,
        ),
    },
  },
  {
    id: 'rollers',
    name: 'les patins à roulettes',
    g: 'mp',
    slot: 'feet',
    price: 25,
    colors: ['rouge', 'bleu', 'rose', 'violet'],
    parts: {
      feet: ({ c }) =>
        pair(
          <g>
            <path d="M64 186 H88 V214 H50 Q44 214 44 208 Q44 202 54 200 L64 198 Z" fill={c} stroke={edge(c)} strokeWidth="2" />
            <path d="M68 192 h14 M68 198 h14" stroke="#fff" strokeWidth="2.5" strokeLinecap="round" />
            <rect x="44" y="213" width="46" height="5" rx="2" fill="#9A9DAB" />
            <circle cx="54" cy="222" r="5" fill="#3A3D52" />
            <circle cx="80" cy="222" r="5" fill="#3A3D52" />
          </g>,
        ),
    },
  },

  {
    id: 'cleats',
    name: 'les chaussures à crampons',
    g: 'fp',
    slot: 'feet',
    price: 20,
    colors: ['noir', 'rouge', 'bleu', 'orange', 'blanc'],
    parts: {
      feet: ({ c }) =>
        pair(
          <g>
            {[46, 58, 70, 82].map((x) => (
              <rect key={x} x={x} y="216" width="6" height="8" rx="2" fill="#5A5D72" />
            ))}
            <path d="M60 198 Q74 192 88 198 V214 H50 Q42 214 42 208 Q42 202 52 202 Z" fill={c} stroke={edge(c)} strokeWidth="2" />
            <rect x="40" y="212" width="50" height="6" rx="3" fill="#3A3D52" />
            <path d="M56 206 Q70 200 86 206" stroke={c === '#3A3D52' ? '#F7D038' : c === '#FFFFFF' ? '#E8505B' : '#fff'} strokeWidth="3.5" fill="none" strokeLinecap="round" />
            <path d="M68 200 l8 3 M72 196 l8 3" stroke={c === '#FFFFFF' ? '#C9CBD2' : '#fff'} strokeWidth="2.5" strokeLinecap="round" />
          </g>,
        ),
    },
  },

  // ─── Dos ───
  {
    id: 'bag',
    name: 'le sac à dos',
    g: 'm',
    slot: 'back',
    price: 30,
    colors: ['rouge', 'bleu', 'vert', 'orange', 'rose'],
    parts: {
      back: ({ c }) => (
        <g>
          <rect x="138" y="118" width="38" height="54" rx="12" fill={c} />
          <rect x="143" y="140" width="28" height="22" rx="6" fill={shade(c, -0.18)} />
          <rect x="154" y="146" width="7" height="6" rx="1.5" fill="#F3D27A" />
        </g>
      ),
      body: ({ c }) => (
        <g fill={c}>
          <path d="M138 96 Q150 100 152 124 L146 176 L138 174 L143 126 Q140 108 132 102 Z" />
          <rect x="140" y="140" width="10" height="8" rx="2" fill="#C9CBD2" />
        </g>
      ),
    },
  },
  {
    id: 'cape',
    name: 'la cape de super-héros',
    g: 'f',
    slot: 'back',
    price: 30,
    colors: ['rouge', 'bleu', 'violet', 'vert', 'noir'],
    parts: {
      back: ({ c }) => <path d="M56 104 L16 218 Q100 236 184 218 L144 104 Z" fill={c} />,
      neck: ({ c }) => (
        <g>
          <path d="M60 126 Q100 142 140 126" stroke={c} strokeWidth="8" fill="none" strokeLinecap="round" />
          <circle cx="100" cy="136" r="8" fill={GOLD} />
        </g>
      ),
    },
  },
  {
    id: 'butterfly',
    name: 'les ailes de papillon',
    g: 'fp',
    slot: 'back',
    price: 35,
    colors: ['rose', 'ciel', 'jaune', 'violet', 'orange'],
    parts: {
      back: ({ c }) =>
        pair(
          <g stroke={shade(c, -0.3)} strokeWidth="3" strokeLinejoin="round">
            <path d="M74 112 Q14 30 6 92 Q4 128 70 132 Z" fill={c} />
            <path d="M72 134 Q16 140 24 190 Q50 204 78 150 Z" fill={shade(c, 0.25)} />
            <circle cx="34" cy="88" r="10" fill="#fff" opacity="0.7" stroke="none" />
            <circle cx="40" cy="166" r="7" fill="#fff" opacity="0.7" stroke="none" />
          </g>,
        ),
    },
  },
  {
    id: 'guitar',
    name: 'la guitare',
    g: 'f',
    slot: 'back',
    price: 30,
    colors: ['marron', 'rouge', 'bleu', 'noir'],
    parts: {
      back: ({ c }) => (
        <g transform="rotate(20 170 150)">
          <rect x="165" y="40" width="10" height="110" rx="3" fill="#6B4A2E" />
          <rect x="161" y="30" width="18" height="18" rx="4" fill="#4A3220" />
          <circle cx="170" cy="182" r="26" fill={c} />
          <circle cx="170" cy="150" r="19" fill={c} />
          <circle cx="170" cy="170" r="7" fill="#2D3047" />
        </g>
      ),
      body: () => <path d="M64 118 L150 196" stroke="#6B4A2E" strokeWidth="6" strokeLinecap="round" />,
    },
  },
  {
    id: 'jetpack',
    name: 'le sac fusée',
    g: 'm',
    slot: 'back',
    price: 40,
    colors: ['argent', 'rouge', 'bleu', 'vert'],
    parts: {
      back: ({ c }) =>
        pair(
          <g>
            <path d="M22 198 L30 226 L38 198 Z" fill="#F39C4A" />
            <path d="M26 198 L30 214 L34 198 Z" fill={GOLD} />
            <rect x="18" y="96" width="24" height="104" rx="10" fill={c} stroke={edge(c)} strokeWidth="2" />
            <path d="M18 108 Q30 80 42 108 Z" fill="#E8505B" />
            <rect x="18" y="150" width="24" height="7" fill={shade(c, -0.25)} />
          </g>,
        ),
    },
  },
  {
    id: 'tank',
    name: 'la bouteille de plongée',
    g: 'f',
    slot: 'back',
    price: 30,
    colors: ['jaune', 'orange', 'argent', 'rouge', 'bleu'],
    parts: {
      back: ({ c }) => (
        <g>
          <rect x="164" y="76" width="10" height="12" rx="2" fill="#5A5D72" />
          <rect x="158" y="70" width="22" height="8" rx="3" fill="#3A3D52" />
          <rect x="146" y="86" width="40" height="104" rx="20" fill={c} stroke={edge(c)} strokeWidth="2" />
          <rect x="152" y="94" width="8" height="84" rx="4" fill="#fff" opacity="0.35" />
          <rect x="146" y="120" width="40" height="8" fill={shade(c, -0.25)} />
        </g>
      ),
      body: () => (
        <g>
          <path d="M140 100 Q150 104 152 126 L146 176 L138 174 L143 128 Q140 110 132 104 Z" fill="#3A3D52" />
          <path d="M162 76 Q150 60 138 76 Q130 88 140 98" stroke="#3A3D52" strokeWidth="5" fill="none" strokeLinecap="round" />
        </g>
      ),
    },
  },
  // ─── Noël (rouge d'abord, pour le Père Noël) ───
  {
    id: 'santahat',
    name: 'le bonnet de Noël',
    g: 'm',
    slot: 'head',
    price: 15,
    colors: ['rouge', 'vert', 'bleu', 'rose', 'violet'],
    parts: {
      head: ({ c }) => (
        <g>
          <path d="M58 66 Q58 22 100 20 Q134 20 152 40 Q166 58 166 78 L154 76 Q150 56 136 48 Q142 58 142 66 Z" fill={c} />
          <path d="M120 26 Q146 36 156 70" stroke={shade(c, -0.15)} strokeWidth="3" fill="none" />
          <rect x="52" y="56" width="96" height="18" rx="9" fill="#fff" stroke="#e4e0d6" strokeWidth="2" />
          <circle cx="162" cy="80" r="11" fill="#fff" stroke="#e4e0d6" strokeWidth="2" />
        </g>
      ),
    },
  },
  {
    id: 'antlers',
    name: 'le serre-tête de renne',
    g: 'm',
    slot: 'head',
    price: 20,
    colors: ['rouge', 'vert', 'dore', 'rose', 'bleu'],
    parts: {
      head: ({ c }) => {
        const antler = (
          <g stroke="#9A5B2E" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" fill="none">
            <path d="M82 52 Q72 32 60 22" />
            <path d="M76 42 Q64 40 54 44" />
            <path d="M70 34 Q74 24 70 14" />
          </g>
        )
        return (
          <g>
            {antler}
            <g transform="translate(200 0) scale(-1 1)">{antler}</g>
            <ellipse cx="66" cy="56" rx="10" ry="6" fill="#B87A4B" transform="rotate(-30 66 56)" />
            <ellipse cx="134" cy="56" rx="10" ry="6" fill="#B87A4B" transform="rotate(30 134 56)" />
            <path d="M58 66 Q100 34 142 66" stroke={c} strokeWidth="7" fill="none" strokeLinecap="round" />
          </g>
        )
      },
    },
  },
  {
    id: 'beard',
    name: 'la barbe du Père Noël',
    g: 'f',
    slot: 'neck',
    price: 20,
    colors: ['blanc', 'argent', 'marron', 'noir'],
    // Dessinée sous le masque du visage : elle épouse le menton. Le bas est
    // redessiné au-dessus des chaussures pour tomber par-dessus les bottes.
    parts: {
      body: ({ c }) => beard(c),
      feet: ({ c }) => (
        <g>
          <defs>
            <clipPath id="beard-low">
              <rect x="0" y="168" width="200" height="60" />
            </clipPath>
          </defs>
          <g clipPath="url(#beard-low)">{beard(c)}</g>
        </g>
      ),
    },
  },
  {
    id: 'santacoat',
    name: 'le manteau de Noël',
    g: 'm',
    slot: 'body',
    price: 25,
    colors: ['rouge', 'vert', 'bleu', 'violet'],
    parts: {
      body: ({ c, clip }) => (
        <g>
          {coatPanels(c, '#fff')}
          <path d="M80 126 Q74 168 90 210 M120 126 Q126 168 110 210" stroke="#fff" strokeWidth="9" fill="none" />
          <g clipPath={clip}>
            <rect x="20" y="158" width="160" height="12" fill="#3A3D52" />
          </g>
          <rect x="90" y="156" width="20" height="16" rx="3" fill="none" stroke={GOLD} strokeWidth="4" />
          <path d="M60 120 Q100 140 140 120 L142 132 Q100 152 58 132 Z" fill="#fff" stroke="#e4e0d6" strokeWidth="2" />
        </g>
      ),
    },
  },
  {
    id: 'santaboots',
    name: 'les bottes de Noël',
    g: 'fp',
    slot: 'feet',
    price: 18,
    colors: ['rouge', 'vert', 'bleu', 'noir'],
    parts: {
      feet: ({ c }) =>
        pair(
          <g>
            <path d="M64 186 H88 V214 Q88 222 80 222 H52 Q46 222 46 216 Q46 208 56 206 L64 205 Z" fill={c} stroke={edge(c)} strokeWidth="2" />
            <rect x="45" y="219" width="44" height="5" rx="2.5" fill="#3A3D52" />
            <rect x="59" y="178" width="34" height="13" rx="6" fill="#fff" stroke="#e4e0d6" strokeWidth="2" />
          </g>,
        ),
    },
  },
  {
    id: 'hotte',
    name: 'la hotte de cadeaux',
    g: 'f',
    slot: 'back',
    price: 30,
    colors: ['rouge', 'marron', 'vert', 'dore'],
    parts: {
      back: ({ c }) => (
        <g>
          <rect x="144" y="66" width="22" height="22" rx="2" fill="#2FA36B" />
          <path d="M155 66 V88 M144 77 H166" stroke={GOLD} strokeWidth="3" />
          <rect x="164" y="58" width="16" height="28" rx="2" fill="#2E86DE" />
          <path d="M172 58 V86" stroke="#F28AB2" strokeWidth="3" />
          <path d="M136 88 Q128 140 142 174 Q166 186 190 170 Q198 130 186 86 Q160 78 136 88 Z" fill={c} stroke={edge(c)} strokeWidth="2" />
          <path d="M138 94 Q162 102 186 92" stroke={GOLD} strokeWidth="4" fill="none" strokeLinecap="round" />
        </g>
      ),
      body: ({ c }) => (
        <g fill={shade(c, -0.2)}>
          <path d="M138 96 Q150 100 152 124 L146 176 L138 174 L143 126 Q140 108 132 102 Z" />
        </g>
      ),
    },
  },
  // ─── Réservés au dragon (cornes, queue : voir components/Dragon.tsx) ───
  {
    id: 'hornpompoms',
    name: 'les pompons de cornes',
    g: 'mp',
    slot: 'head',
    price: 12,
    colors: ['rose', 'jaune', 'ciel', 'violet', 'blanc'],
    only: 'dragon',
    parts: {
      head: ({ c }) => (
        <g>
          {pair(
            <g>
              <path d="M58 44 Q54 52 60 58" stroke={shade(c, -0.25)} strokeWidth="4" fill="none" strokeLinecap="round" />
              <circle cx="57" cy="32" r="11" fill={c} stroke={edge(c)} strokeWidth="2" />
              <circle cx="53" cy="28" r="3.5" fill={shade(c, 0.55)} />
            </g>,
          )}
        </g>
      ),
    },
  },
  {
    id: 'tailbow',
    name: 'le nœud de queue',
    g: 'm',
    slot: 'back',
    price: 12,
    colors: ['rouge', 'rose', 'bleu', 'jaune', 'violet'],
    only: 'dragon',
    parts: {
      feet: ({ c }) => (
        <g>
          <path d="M176 196 L162 186 Q158 196 162 206 Z" fill={c} stroke={edge(c)} strokeWidth="2" strokeLinejoin="round" />
          <path d="M176 196 L190 186 Q194 196 190 206 Z" fill={c} stroke={edge(c)} strokeWidth="2" strokeLinejoin="round" />
          <path d="M174 198 L168 214 M178 198 L184 214" stroke={shade(c, -0.2)} strokeWidth="4" strokeLinecap="round" />
          <circle cx="176" cy="196" r="5" fill={shade(c, -0.2)} />
        </g>
      ),
    },
  },
  // ─── Réservés au robot ───
  {
    id: 'antennastar',
    name: 'l’étoile d’antenne',
    g: 'f',
    slot: 'head',
    price: 12,
    colors: ['jaune', 'rose', 'ciel', 'rouge', 'dore'],
    only: 'robot',
    keepTop: true,
    parts: {
      head: ({ c }) => <g>{star(100, 24, 15, c, { stroke: edge(c), strokeWidth: 2 })}</g>,
    },
  },
  // ─── Pièces de robot (réservées au robot : elles remplacent une partie de lui) ───
  {
    id: 'radar',
    name: 'l’antenne radar',
    g: 'f',
    slot: 'head',
    price: 15,
    colors: ['argent', 'rouge', 'bleu', 'jaune'],
    only: 'robot',
    parts: {
      head: ({ c }) => (
        <g>
          <path d="M100 62 V36" stroke={shade(c, -0.35)} strokeWidth="5" strokeLinecap="round" />
          <path d="M74 18 Q100 50 126 18 Q100 28 74 18 Z" fill={c} stroke={edge(c)} strokeWidth="2" strokeLinejoin="round" />
          <path d="M100 30 V16" stroke={shade(c, -0.35)} strokeWidth="3" strokeLinecap="round" />
          <circle cx="100" cy="14" r="4" fill={GOLD} />
        </g>
      ),
    },
  },
  {
    id: 'springantenna',
    name: 'l’antenne ressort',
    g: 'f',
    slot: 'head',
    price: 15,
    colors: ['rose', 'vert', 'jaune', 'violet', 'rouge'],
    only: 'robot',
    parts: {
      head: ({ c }) => (
        <g>
          <path d="M100 62 L91 56 L109 50 L91 44 L109 38 L91 32 L100 28" stroke="#6F8BA6" strokeWidth="4" fill="none" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="100" cy="20" r="10" fill={c} />
          <circle cx="96" cy="16" r="3.5" fill={shade(c, 0.55)} />
        </g>
      ),
    },
  },
  {
    id: 'propeller',
    name: 'l’hélice',
    g: 'f',
    slot: 'head',
    price: 18,
    colors: ['rouge', 'jaune', 'bleu', 'vert'],
    only: 'robot',
    parts: {
      head: ({ c }) => (
        <g>
          <path d="M100 62 V38" stroke="#6F8BA6" strokeWidth="5" strokeLinecap="round" />
          <ellipse cx="78" cy="34" rx="22" ry="6" fill={c} />
          <ellipse cx="122" cy="34" rx="22" ry="6" fill={shade(c, -0.15)} />
          <circle cx="100" cy="34" r="6" fill={GOLD} />
        </g>
      ),
    },
  },
  {
    id: 'ledvisor',
    name: 'la visière lumineuse',
    g: 'f',
    slot: 'eyes',
    price: 15,
    colors: ['ciel', 'vert', 'rose', 'jaune', 'rouge'],
    only: 'robot',
    parts: {
      eyes: ({ c }) => (
        <g>
          <rect x="42" y="72" width="116" height="48" rx="24" fill="#2D3047" />
          <path d="M60 102 Q74 82 88 102" stroke={c} strokeWidth="8" fill="none" strokeLinecap="round" />
          <path d="M112 102 Q126 82 140 102" stroke={c} strokeWidth="8" fill="none" strokeLinecap="round" />
        </g>
      ),
    },
  },
  {
    id: 'hearteyes',
    name: 'les yeux cœur',
    g: 'mp',
    slot: 'eyes',
    price: 15,
    colors: ['rose', 'rouge', 'violet', 'ciel'],
    only: 'robot',
    parts: {
      eyes: ({ c }) => (
        <g>
          <circle cx="74" cy="96" r="24" fill="#2D3047" />
          <circle cx="126" cy="96" r="24" fill="#2D3047" />
          <path d="M74 106 Q57 95 64 87 Q70 82 74 90 Q78 82 84 87 Q91 95 74 106 Z" fill={c} />
          <path d="M126 106 Q109 95 116 87 Q122 82 126 90 Q130 82 136 87 Q143 95 126 106 Z" fill={c} />
        </g>
      ),
    },
  },
  {
    id: 'chassis',
    name: 'la carrosserie',
    g: 'f',
    slot: 'body',
    price: 20,
    colors: ['argent', 'dore', 'rouge', 'bleu', 'vert'],
    only: 'robot',
    parts: {
      body: ({ c, clip }) => (
        <g>
          <g clipPath={clip}>
            <rect x="30" y="56" width="140" height="160" fill={c} />
            <path d="M36 150 H164" stroke={shade(c, -0.18)} strokeWidth="4" />
          </g>
          <g fill={shade(c, -0.3)}>
            <circle cx="52" cy="140" r="3.5" />
            <circle cx="148" cy="140" r="3.5" />
            <circle cx="58" cy="188" r="3.5" />
            <circle cx="142" cy="188" r="3.5" />
          </g>
          <circle cx="100" cy="174" r="16" fill="#fff" stroke={shade(c, -0.3)} strokeWidth="4" />
          <path d="M100 174 L109 166" stroke="#E8505B" strokeWidth="3.5" strokeLinecap="round" />
          <circle cx="100" cy="174" r="3" fill="#2D3047" />
        </g>
      ),
    },
  },
  {
    id: 'tvbody',
    name: 'le corps télé',
    g: 'm',
    slot: 'body',
    price: 20,
    colors: ['rouge', 'bleu', 'violet', 'orange'],
    only: 'robot',
    parts: {
      body: ({ c, clip }) => (
        <g>
          <g clipPath={clip}>
            <rect x="30" y="56" width="140" height="160" fill={c} />
          </g>
          <rect x="64" y="140" width="72" height="50" rx="12" fill="#2D3047" stroke={shade(c, -0.3)} strokeWidth="4" />
          {star(100, 165, 13, GOLD)}
          <circle cx="86" cy="200" r="4.5" fill={shade(c, -0.35)} />
          <circle cx="114" cy="200" r="4.5" fill={shade(c, -0.35)} />
        </g>
      ),
    },
  },
  {
    id: 'wheels',
    name: 'les roues',
    g: 'fp',
    slot: 'feet',
    price: 18,
    colors: ['rouge', 'jaune', 'bleu', 'vert'],
    only: 'robot',
    parts: {
      feet: ({ c }) =>
        pair(
          <g>
            <circle cx="73" cy="211" r="16" fill="#3A3D52" />
            <circle cx="73" cy="211" r="8" fill={c} />
            <circle cx="73" cy="211" r="3" fill="#fff" />
          </g>,
        ),
    },
  },
  {
    id: 'rocketfeet',
    name: 'les pieds fusées',
    g: 'mp',
    slot: 'feet',
    price: 18,
    colors: ['argent', 'rouge', 'bleu', 'dore'],
    only: 'robot',
    parts: {
      feet: ({ c }) =>
        pair(
          <g>
            <path d="M61 216 Q73 238 85 216 Z" fill="#F39C4A" />
            <path d="M66 216 Q73 230 80 216 Z" fill={GOLD} />
            <rect x="56" y="198" width="34" height="20" rx="9" fill={c} stroke={edge(c)} strokeWidth="2" />
            <path d="M62 204 H84" stroke={shade(c, -0.25)} strokeWidth="3" strokeLinecap="round" />
          </g>,
        ),
    },
  },
  {
    id: 'lightbulb',
    name: 'l’ampoule',
    g: 'f',
    slot: 'head',
    price: 15,
    colors: ['jaune', 'rose', 'ciel', 'vert'],
    only: 'robot',
    parts: {
      head: ({ c }) => (
        <g>
          <rect x="91" y="46" width="18" height="16" rx="3" fill="#9AA0B0" />
          <path d="M91 51 H109 M91 56 H109" stroke="#6F8BA6" strokeWidth="2" />
          <circle cx="100" cy="30" r="17" fill={c} stroke={edge(c)} strokeWidth="2" />
          <path d="M94 34 L97 26 L100 34 L103 26 L106 34" stroke={shade(c, -0.35)} strokeWidth="2" fill="none" strokeLinejoin="round" />
          <circle cx="93" cy="23" r="4" fill="#fff" opacity="0.7" />
        </g>
      ),
    },
  },
  {
    id: 'twinantennas',
    name: 'les antennes doubles',
    g: 'fp',
    slot: 'head',
    price: 15,
    colors: ['rouge', 'vert', 'violet', 'jaune', 'bleu'],
    only: 'robot',
    parts: {
      head: ({ c }) => (
        <g>
          <path d="M84 62 L70 30 M116 62 L130 30" stroke="#6F8BA6" strokeWidth="4" strokeLinecap="round" />
          <circle cx="68" cy="25" r="9" fill={c} />
          <circle cx="132" cy="25" r="9" fill={shade(c, -0.12)} />
          <circle cx="65" cy="22" r="3" fill={shade(c, 0.55)} />
          <circle cx="129" cy="22" r="3" fill={shade(c, 0.4)} />
        </g>
      ),
    },
  },
  {
    id: 'siren',
    name: 'le gyrophare',
    g: 'm',
    slot: 'head',
    price: 18,
    colors: ['rouge', 'bleu', 'orange', 'vert'],
    only: 'robot',
    parts: {
      head: ({ c }) => (
        <g>
          <path d="M72 30 L80 36 M128 30 L120 36 M100 12 V20" stroke={c} strokeWidth="4" strokeLinecap="round" />
          <path d="M84 58 Q84 26 100 26 Q116 26 116 58 Z" fill={c} stroke={edge(c)} strokeWidth="2" />
          <path d="M92 50 Q92 36 100 34" stroke={shade(c, 0.55)} strokeWidth="4" fill="none" strokeLinecap="round" />
          <rect x="80" y="54" width="40" height="10" rx="4" fill="#3A3D52" />
        </g>
      ),
    },
  },
  {
    id: 'stareyes',
    name: 'les yeux étoiles',
    g: 'mp',
    slot: 'eyes',
    price: 15,
    colors: ['jaune', 'rose', 'ciel', 'vert'],
    only: 'robot',
    parts: {
      eyes: ({ c }) => (
        <g>
          <circle cx="74" cy="96" r="24" fill="#2D3047" />
          <circle cx="126" cy="96" r="24" fill="#2D3047" />
          {star(74, 97, 15, c)}
          {star(126, 97, 15, c)}
        </g>
      ),
    },
  },
  {
    id: 'pixeleyes',
    name: 'les yeux pixels',
    g: 'mp',
    slot: 'eyes',
    price: 15,
    colors: ['vert', 'ciel', 'rose', 'orange'],
    only: 'robot',
    parts: {
      eyes: ({ c }) => (
        <g>
          <rect x="50" y="74" width="48" height="44" rx="10" fill="#2D3047" />
          <rect x="102" y="74" width="48" height="44" rx="10" fill="#2D3047" />
          <rect x="64" y="86" width="20" height="20" fill={c} />
          <rect x="116" y="86" width="20" height="20" fill={c} />
          <rect x="66" y="88" width="7" height="7" fill="#fff" />
          <rect x="118" y="88" width="7" height="7" fill="#fff" />
        </g>
      ),
    },
  },
  {
    id: 'radareyes',
    name: 'les yeux radar',
    g: 'mp',
    slot: 'eyes',
    price: 15,
    colors: ['vert', 'rouge', 'ciel', 'violet'],
    only: 'robot',
    parts: {
      eyes: ({ c }) => (
        <g>
          <circle cx="74" cy="96" r="24" fill="#2D3047" />
          <circle cx="126" cy="96" r="24" fill="#2D3047" />
          <g fill="none" stroke={c} strokeWidth="3">
            <circle cx="74" cy="96" r="16" />
            <circle cx="126" cy="96" r="16" />
            <circle cx="74" cy="96" r="9" />
            <circle cx="126" cy="96" r="9" />
          </g>
          <circle cx="74" cy="96" r="3.5" fill={c} />
          <circle cx="126" cy="96" r="3.5" fill={c} />
        </g>
      ),
    },
  },
  {
    id: 'gearbody',
    name: 'le corps à engrenages',
    g: 'm',
    slot: 'body',
    price: 20,
    colors: ['dore', 'argent', 'marron', 'vert'],
    only: 'robot',
    parts: {
      body: ({ c, clip }) => (
        <g>
          <g clipPath={clip}>
            <rect x="30" y="56" width="140" height="160" fill={c} />
          </g>
          <circle cx="100" cy="170" r="26" fill="#2D3047" stroke={shade(c, -0.3)} strokeWidth="4" />
          <g fill={GOLD}>
            {Array.from({ length: 8 }, (_, i) => (
              <rect key={i} x="96" y="152" width="8" height="10" rx="2" transform={`rotate(${i * 45} 100 170)`} />
            ))}
            <circle cx="100" cy="170" r="12" />
          </g>
          <circle cx="100" cy="170" r="4" fill="#2D3047" />
          <circle cx="60" cy="150" r="3.5" fill={shade(c, -0.3)} />
          <circle cx="140" cy="150" r="3.5" fill={shade(c, -0.3)} />
        </g>
      ),
    },
  },
  {
    id: 'speakerbody',
    name: 'le corps haut-parleur',
    g: 'm',
    slot: 'body',
    price: 20,
    colors: ['noir', 'rouge', 'bleu', 'violet'],
    only: 'robot',
    parts: {
      body: ({ c, clip }) => (
        <g>
          <g clipPath={clip}>
            <rect x="30" y="56" width="140" height="160" fill={c} />
          </g>
          <circle cx="100" cy="170" r="26" fill={shade(c, -0.3)} />
          <g fill="none" stroke={shade(c, 0.35)} strokeWidth="3">
            <circle cx="100" cy="170" r="19" />
            <circle cx="100" cy="170" r="11" />
          </g>
          <circle cx="100" cy="170" r="5" fill={shade(c, 0.35)} />
          <path d="M134 140 V126 L144 124 V136" stroke="#fff" strokeWidth="3" fill="none" strokeLinecap="round" />
          <circle cx="131" cy="141" r="4" fill="#fff" />
          <circle cx="141" cy="137" r="4" fill="#fff" />
        </g>
      ),
    },
  },
  {
    id: 'heartcore',
    name: 'le cœur lumineux',
    g: 'm',
    slot: 'body',
    price: 20,
    colors: ['argent', 'ciel', 'violet', 'vert'],
    only: 'robot',
    parts: {
      body: ({ c, clip }) => (
        <g>
          <g clipPath={clip}>
            <rect x="30" y="56" width="140" height="160" fill={c} />
          </g>
          <rect x="68" y="142" width="64" height="52" rx="16" fill="#2D3047" stroke={shade(c, -0.3)} strokeWidth="4" />
          <path d="M100 183.0 Q74.5 166.5 85.0 154.5 Q94.0 147.0 100 159.0 Q106.0 147.0 115.0 154.5 Q125.5 166.5 100 183.0 Z" fill="#F28AB2" />
          <path d="M100 176.0 Q86.4 167.2 92.0 160.8 Q96.8 156.8 100 163.2 Q103.2 156.8 108.0 160.8 Q113.6 167.2 100 176.0 Z" fill="#FDE7EF" />
        </g>
      ),
    },
  },
  {
    id: 'treads',
    name: 'les chenilles',
    g: 'fp',
    slot: 'feet',
    price: 18,
    colors: ['jaune', 'rouge', 'vert', 'bleu'],
    only: 'robot',
    parts: {
      feet: ({ c }) =>
        pair(
          <g>
            <rect x="52" y="198" width="42" height="24" rx="12" fill="#3A3D52" />
            <circle cx="62" cy="210" r="5" fill={c} />
            <circle cx="73" cy="210" r="5" fill={c} />
            <circle cx="84" cy="210" r="5" fill={c} />
          </g>,
        ),
    },
  },
  {
    id: 'hoverpads',
    name: 'les pieds planants',
    g: 'mp',
    slot: 'feet',
    price: 18,
    colors: ['ciel', 'violet', 'rose', 'vert'],
    only: 'robot',
    parts: {
      feet: ({ c }) =>
        pair(
          <g>
            <ellipse cx="73" cy="226" rx="16" ry="4" fill={c} opacity="0.45" />
            <ellipse cx="73" cy="212" rx="21" ry="10" fill="#C9CBD2" stroke="#9AA0B0" strokeWidth="2" />
            <ellipse cx="73" cy="216" rx="14" ry="4" fill={c} />
          </g>,
        ),
    },
  },
  {
    id: 'suctioncups',
    name: 'les ventouses',
    g: 'fp',
    slot: 'feet',
    price: 15,
    colors: ['rouge', 'orange', 'violet', 'vert'],
    only: 'robot',
    parts: {
      feet: ({ c }) =>
        pair(
          <g>
            <rect x="66" y="198" width="14" height="10" rx="3" fill="#9AA0B0" />
            <path d="M54 222 Q56 206 73 204 Q90 206 92 222 Z" fill={c} stroke={edge(c)} strokeWidth="2" strokeLinejoin="round" />
            <path d="M62 214 Q73 208 84 214" stroke={shade(c, 0.45)} strokeWidth="3" fill="none" strokeLinecap="round" />
          </g>,
        ),
    },
  },
  // ─── Réservés à la renarde ───
  {
    id: 'tailribbon',
    name: 'le ruban de queue',
    g: 'm',
    slot: 'back',
    price: 12,
    colors: ['rose', 'violet', 'bleu', 'vert', 'jaune'],
    only: 'fox',
    parts: {
      feet: ({ c }) => (
        <g>
          <path d="M168 160 Q178 154 190 160 L188 170 Q178 164 166 170 Z" fill={c} stroke={edge(c)} strokeWidth="2" strokeLinejoin="round" />
          <path d="M166 166 L158 158 Q156 166 160 174 Z" fill={c} stroke={edge(c)} strokeWidth="2" strokeLinejoin="round" />
          <circle cx="166" cy="166" r="4.5" fill={shade(c, -0.2)} />
        </g>
      ),
    },
  },
]

export const ITEM_BY_ID: Record<string, Item> = Object.fromEntries(ITEMS.map((i) => [i.id, i]))

// ─── Clés de sauvegarde « id:couleur » ─────────────────────────────
export const keyOf = (id: string, color: ColorId) => `${id}:${color}`
export function parseKey(key: string): { item: Item; color: ColorId } | null {
  const [id, color] = key.split(':')
  const item = ITEM_BY_ID[id]
  if (!item) return null
  if (color === undefined) return { item, color: item.colors[0] } // ancienne sauvegarde : « hat »
  return item.colors.includes(color as ColorId) ? { item, color: color as ColorId } : null
}
/** Normalise une clé (ancienne ou nouvelle) ; null si l'objet n'existe plus. */
export function normalizeKey(key: unknown): string | null {
  if (typeof key !== 'string') return null
  const p = parseKey(key)
  return p ? keyOf(p.item.id, p.color) : null
}

/** Nom prononcé : « le bonnet à pompon rouge », « les bottes de pluie vertes ». */
export function itemName(key: string): string {
  const p = parseKey(key)
  if (!p) return ''
  const idx = { m: 0, f: 1, mp: 2, fp: 3 }[p.item.g]
  return `${p.item.name} ${COLORS[p.color].words[idx]}`
}

/** Pronom complément pour parler de l'objet : « le », « la », « les ». */
export function itemPronoun(key: string): string {
  const g = parseKey(key)?.item.g
  return g === 'f' ? 'la' : g === 'mp' || g === 'fp' ? 'les' : 'le'
}

/** Tous les objets et toutes les couleurs (pour les coffres et les statistiques). */
export const ALL_KEYS = ITEMS.flatMap((i) => i.colors.map((c) => keyOf(i.id, c)))

/** Objets « pour tous » (sans compagnon réservé) : le badge Collectionneur ne compte qu'eux. */
export const SHARED_ITEMS = ITEMS.filter((i) => !i.only)

/** Garde une seule chose portée par emplacement (la dernière gagne). */
export function onePerSlot(keys: string[]): string[] {
  const bySlot = new Map<Slot, string>()
  for (const k of keys) {
    const p = parseKey(k)
    if (p) bySlot.set(p.item.slot, keyOf(p.item.id, p.color))
  }
  return [...bySlot.values()]
}

// ─── Dessin ────────────────────────────────────────────────────────
/** Dessine un calque pour les objets portés (clés « id:couleur »). */
export function renderLayer(layer: Layer, keys: string[], clip: string, companion?: CompanionId) {
  const parsed = keys
    .map(parseKey)
    .filter((p): p is NonNullable<typeof p> => !!p && (!companion || fits(p.item, companion)))
  parsed.sort((a, b) => SLOT_ORDER.indexOf(a.item.slot) - SLOT_ORDER.indexOf(b.item.slot))
  return parsed.map(({ item, color }) => {
    const draw = item.parts[layer]
    return draw ? <g key={`${item.id}-${layer}`}>{draw({ c: COLORS[color].hex, clip })}</g> : null
  })
}
