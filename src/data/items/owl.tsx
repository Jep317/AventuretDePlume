import { coatPanels, edge, GOLD, pair, shade, star, type Item } from '../wardrobeKit'

/**
 * Objets réservés à Plume la chouette (`only: 'owl'`) : ils ne s'affichent au vestiaire et
 * ne sortent des coffres que pour elle. Tous parlent de sa nature : oiseau de nuit (lune,
 * étoiles, lunettes de nuit), savante (livre, chapeau de savant, monocle, plume à écrire),
 * plumes, serres et branche. Plusieurs remplacent une partie d'elle (aigrettes, yeux,
 * plastron, plumage, pattes). Repère 200 × 230 de Plume (voir DESIGN.md).
 * Ne jamais renommer un `id` (il est dans la sauvegarde) ; préfixe « owl » pour ne pas croiser les objets des autres compagnons.
 */

/** Croissant de lune ouvert vers la droite, de hauteur 2r, centré en (x, y). */
const crescent = (x: number, y: number, r: number, fill: string, extra: Record<string, unknown> = {}) => {
  const inner = r * 1.25
  return (
    <path
      d={`M${x + r * 0.35} ${y - r} A${r} ${r} 0 1 0 ${x + r * 0.35} ${y + r} A${inner} ${inner} 0 0 1 ${x + r * 0.35} ${y - r} Z`}
      fill={fill}
      {...extra}
    />
  )
}

const FEET = '#F2A33A'
const INK = '#2B2B3A'
const PAGE = '#FFF8E8'
const BARK = '#8A5A33'

export const OWL_ITEMS: Item[] = [
  // ─── Tête ───
  {
    id: 'owltufts',
    name: 'les grandes aigrettes',
    g: 'fp',
    slot: 'head',
    price: 15,
    colors: ['violet', 'marine', 'marron', 'rose', 'dore'],
    only: 'owl',
    parts: {
      head: ({ c }) =>
        pair(
          <g>
            <path d="M50 80 Q30 44 24 8 Q50 22 68 40 Q80 52 86 62 Z" fill={c} stroke={edge(c)} strokeWidth="2" strokeLinejoin="round" />
            <path d="M56 72 Q42 46 32 20" stroke={shade(c, 0.4)} strokeWidth="3" fill="none" strokeLinecap="round" />
            <path d="M64 64 Q56 50 46 36" stroke={shade(c, 0.4)} strokeWidth="3" fill="none" strokeLinecap="round" />
          </g>,
        ),
    },
  },
  {
    id: 'owlmortarboard',
    name: 'le chapeau de savant',
    g: 'm',
    slot: 'head',
    price: 18,
    colors: ['noir', 'marine', 'violet', 'rouge'],
    only: 'owl',
    parts: {
      head: ({ c }) => (
        <g>
          <path d="M66 66 Q66 40 100 38 Q134 40 134 66 Z" fill={shade(c, -0.15)} />
          <path d="M100 14 L164 32 L100 50 L36 32 Z" fill={c} stroke={edge(c)} strokeWidth="2" strokeLinejoin="round" />
          <path d="M100 32 Q138 34 150 36 V62" stroke={GOLD} strokeWidth="3" fill="none" strokeLinecap="round" />
          <path d="M145 60 H155 L157 74 H143 Z" fill={GOLD} />
          <circle cx="100" cy="32" r="5" fill={GOLD} />
        </g>
      ),
    },
  },
  {
    id: 'owlnightcap',
    name: 'le bonnet de nuit',
    g: 'm',
    slot: 'head',
    price: 15,
    colors: ['ciel', 'marine', 'violet', 'rose'],
    only: 'owl',
    parts: {
      head: ({ c }) => (
        <g>
          <path d="M58 68 Q58 26 100 22 Q142 18 164 40 Q180 62 174 88 Q162 62 140 50 Q142 58 142 68 Z" fill={c} />
          {star(84, 42, 5, '#fff')}
          {star(118, 34, 4, GOLD)}
          {star(150, 48, 4, '#fff')}
          <rect x="54" y="58" width="92" height="15" rx="7.5" fill={shade(c, 0.55)} />
          <circle cx="174" cy="92" r="10" fill="#fff" stroke="#e4e0d6" strokeWidth="2" />
        </g>
      ),
    },
  },
  {
    id: 'owlmoonclip',
    name: 'le croissant de lune',
    g: 'm',
    slot: 'head',
    price: 15,
    colors: ['jaune', 'argent', 'dore', 'ciel'],
    only: 'owl',
    parts: {
      head: ({ c }) => (
        <g>
          {crescent(96, 30, 25, c, { stroke: edge(c), strokeWidth: 2, strokeLinejoin: 'round' })}
          {star(120, 18, 7, GOLD)}
          {star(126, 44, 4, '#fff')}
        </g>
      ),
    },
  },
  {
    id: 'owlfeatherplume',
    name: 'le panache',
    g: 'm',
    slot: 'head',
    price: 18,
    colors: ['rouge', 'vert', 'ciel', 'rose', 'dore'],
    only: 'owl',
    parts: {
      head: ({ c }) => (
        <g>
          {[-28, 28, 0].map((a) => (
            <g key={a} transform={`rotate(${a} 100 62)`}>
              <ellipse cx="100" cy="30" rx="9" ry="28" fill={a ? shade(c, -0.12) : c} />
              <path d="M100 60 V8" stroke={shade(c, 0.45)} strokeWidth="2.5" strokeLinecap="round" />
            </g>
          ))}
          <circle cx="100" cy="60" r="8" fill={GOLD} stroke="#E0A82E" strokeWidth="2" />
        </g>
      ),
    },
  },

  // ─── Yeux ───
  {
    id: 'owlmonocle',
    name: 'le monocle',
    g: 'm',
    slot: 'eyes',
    price: 15,
    colors: ['dore', 'argent', 'noir', 'marron'],
    only: 'owl',
    parts: {
      eyes: ({ c }) => (
        <g>
          <path d="M148 108 Q162 142 134 156" stroke={c} strokeWidth="2.5" strokeDasharray="4 3" fill="none" strokeLinecap="round" />
          <circle cx="126" cy="96" r="26" fill="#fff" fillOpacity="0.25" stroke={c} strokeWidth="5" />
          <path d="M112 84 Q118 78 126 78" stroke="#fff" strokeWidth="3" fill="none" strokeLinecap="round" opacity="0.8" />
        </g>
      ),
    },
  },
  {
    id: 'owlnightgoggles',
    name: 'les lunettes de nuit',
    g: 'fp',
    slot: 'eyes',
    price: 18,
    colors: ['vert', 'ciel', 'violet', 'rose'],
    only: 'owl',
    parts: {
      eyes: ({ c }) => (
        <g>
          <path d="M38 94 H162" stroke="#3A3D52" strokeWidth="8" strokeLinecap="round" />
          {[74, 126].map((x) => (
            <g key={x}>
              <circle cx={x} cy="96" r="27" fill="#3A3D52" />
              <circle cx={x} cy="96" r="19" fill={c} />
              <circle cx={x} cy="96" r="11" fill={shade(c, 0.45)} />
              <circle cx={x - 7} cy="89" r="4.5" fill="#fff" opacity="0.85" />
            </g>
          ))}
          <rect x="94" y="88" width="12" height="12" rx="3" fill="#3A3D52" />
        </g>
      ),
    },
  },
  {
    id: 'owlstareyes',
    name: 'les yeux étoilés',
    g: 'mp',
    slot: 'eyes',
    price: 15,
    colors: ['jaune', 'rose', 'ciel', 'violet', 'dore'],
    only: 'owl',
    parts: {
      eyes: ({ c }) => (
        <g>
          {[74, 126].map((x) => (
            <g key={x}>
              <circle cx={x} cy="96" r="21" fill="#fff" stroke={INK} strokeWidth="4" />
              {star(x, 98, 16, c, { stroke: edge(c), strokeWidth: 2 })}
              <circle cx={x - 3} cy="93" r="3" fill="#fff" />
            </g>
          ))}
        </g>
      ),
    },
  },
  {
    id: 'owlbrows',
    name: 'les sourcils de grand-duc',
    g: 'mp',
    slot: 'eyes',
    price: 15,
    colors: ['marron', 'noir', 'orange', 'blanc'],
    only: 'owl',
    parts: {
      eyes: ({ c }) =>
        pair(
          <path
            d="M44 84 Q50 62 92 68 L98 78 Q86 72 80 77 Q72 72 64 78 Q56 75 44 84 Z"
            fill={c}
            stroke={edge(c)}
            strokeWidth="2"
            strokeLinejoin="round"
          />,
        ),
    },
  },

  // ─── Cou ───
  {
    id: 'owlfeatherruff',
    name: 'la collerette de plumes',
    g: 'f',
    slot: 'neck',
    price: 15,
    colors: ['blanc', 'rose', 'ciel', 'dore', 'violet'],
    only: 'owl',
    parts: {
      neck: ({ c }) => (
        <g>
          {Array.from({ length: 9 }, (_, i) => {
            const t = i / 8
            const x = 56 + 88 * t
            const y = 134 + 12 * Math.sin(Math.PI * t)
            return (
              <ellipse
                key={i}
                cx={x}
                cy={y}
                rx="9"
                ry="14"
                transform={`rotate(${(t - 0.5) * -60} ${x} ${y})`}
                fill={i % 2 ? shade(c, -0.1) : c}
                stroke={edge(c)}
                strokeWidth="1.5"
              />
            )
          })}
          <circle cx="100" cy="146" r="6" fill={GOLD} stroke="#E0A82E" strokeWidth="2" />
        </g>
      ),
    },
  },
  {
    id: 'owlmoonlocket',
    name: 'le médaillon lune',
    g: 'm',
    slot: 'neck',
    price: 15,
    colors: ['dore', 'argent', 'ciel', 'violet'],
    only: 'owl',
    parts: {
      neck: ({ c }) => (
        <g>
          <path d="M64 128 Q100 152 136 128" stroke={shade(c, -0.35)} strokeWidth="3" fill="none" strokeLinecap="round" />
          <circle cx="100" cy="154" r="14" fill={c} stroke={edge(c)} strokeWidth="2.5" />
          {crescent(98, 154, 8, '#fff', { opacity: 0.9 })}
          {star(105, 150, 3, '#fff')}
        </g>
      ),
    },
  },

  // ─── Corps ───
  {
    id: 'owlfeatherbelly',
    name: 'le plastron de plumes',
    g: 'm',
    slot: 'body',
    price: 18,
    colors: ['blanc', 'rose', 'ciel', 'dore', 'orange'],
    only: 'owl',
    parts: {
      body: ({ c }) => (
        <g>
          <ellipse cx="100" cy="164" rx="43" ry="43" fill={c} />
          <g stroke={shade(c, -0.25)} strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round">
            {[
              [84, 144],
              [104, 144],
              [74, 162],
              [94, 162],
              [114, 162],
              [74, 180],
              [94, 180],
              [114, 180],
              [84, 196],
              [104, 196],
            ].map(([x, y]) => (
              <path key={`${x}-${y}`} d={`M${x} ${y} l6 6 l6 -6`} />
            ))}
          </g>
        </g>
      ),
    },
  },
  {
    id: 'owlsnowyplumage',
    name: 'le plumage moucheté',
    g: 'm',
    slot: 'body',
    price: 18,
    colors: ['blanc', 'dore', 'argent', 'ciel'],
    only: 'owl',
    parts: {
      body: ({ c, clip }) => (
        <g>
          <g clipPath={clip}>
            <rect x="30" y="50" width="140" height="170" fill={c} />
          </g>
          <ellipse cx="100" cy="164" rx="42" ry="42" fill={shade(c, 0.45)} />
          <g fill={shade(c, -0.45)}>
            {[
              [52, 140],
              [148, 140],
              [60, 166],
              [140, 166],
              [56, 190],
              [144, 190],
              [86, 154],
              [114, 154],
              [100, 172],
              [80, 186],
              [120, 186],
              [100, 198],
            ].map(([x, y]) => (
              <path key={`${x}-${y}`} d={`M${x - 5} ${y} q5 5 10 0 q-5 2 -10 0 Z`} stroke={shade(c, -0.45)} strokeWidth="3" strokeLinejoin="round" />
            ))}
          </g>
        </g>
      ),
    },
  },
  {
    id: 'owlbigbook',
    name: 'le grand livre',
    g: 'm',
    slot: 'body',
    price: 15,
    colors: ['rouge', 'bleu', 'vert', 'violet', 'marron'],
    only: 'owl',
    parts: {
      body: ({ c }) => (
        <g>
          <path d="M50 152 Q76 144 100 154 Q124 144 150 152 V202 Q124 194 100 204 Q76 194 50 202 Z" fill={c} stroke={edge(c)} strokeWidth="2" strokeLinejoin="round" />
          <path d="M55 150 Q78 142 100 152 V197 Q78 188 55 195 Z" fill={PAGE} stroke="#d8cfb8" strokeWidth="1.5" />
          <path d="M145 150 Q122 142 100 152 V197 Q122 188 145 195 Z" fill={PAGE} stroke="#d8cfb8" strokeWidth="1.5" />
          <g stroke="#c9bfa6" strokeWidth="2.5" strokeLinecap="round">
            <path d="M62 160 Q78 155 92 160 M62 170 Q78 165 92 170 M62 180 Q74 176 84 179" />
            <path d="M108 160 Q122 155 138 160 M108 170 Q122 165 138 170 M108 180 Q120 176 130 179" />
          </g>
          <path d="M118 150 V170 L123 165 L128 170 V147" fill={GOLD} />
        </g>
      ),
    },
  },
  {
    id: 'owlscholargown',
    name: 'la toge de savant',
    g: 'f',
    slot: 'body',
    price: 20,
    colors: ['noir', 'marine', 'violet', 'rouge'],
    only: 'owl',
    parts: {
      body: ({ c }) => (
        <g>
          {coatPanels(c, GOLD)}
          <path d="M48 128 Q60 146 54 170 M152 128 Q140 146 146 170" stroke={shade(c, -0.25)} strokeWidth="3" fill="none" strokeLinecap="round" />
          {star(64, 186, 6, GOLD)}
          {star(136, 186, 6, GOLD)}
        </g>
      ),
    },
  },
  {
    id: 'owlquill',
    name: 'la plume à écrire',
    g: 'f',
    slot: 'body',
    price: 15,
    colors: ['blanc', 'rose', 'ciel', 'jaune', 'violet'],
    only: 'owl',
    parts: {
      body: ({ c }) => (
        <g>
          <path d="M70 202 L150 122" stroke="#7A6A55" strokeWidth="3" strokeLinecap="round" />
          <g transform="rotate(45 124 148) translate(124 148) scale(1.25) translate(-124 -148)">
            <path d="M124 104 Q140 124 136 160 Q130 178 124 184 Q118 178 112 160 Q108 124 124 104 Z" fill={c} stroke={edge(c)} strokeWidth="2" strokeLinejoin="round" />
            <path d="M124 110 V182" stroke={shade(c, -0.25)} strokeWidth="2" />
            <path d="M112 150 l6 -4 M136 150 l-6 -4 M114 166 l5 -4 M134 166 l-5 -4" stroke={shade(c, -0.25)} strokeWidth="2" strokeLinecap="round" />
          </g>
          <rect x="52" y="186" width="26" height="20" rx="5" fill={INK} />
          <rect x="58" y="180" width="14" height="8" rx="2" fill="#555A73" />
        </g>
      ),
    },
  },

  // ─── Pattes ───
  {
    id: 'owlbranch',
    name: 'la branche',
    g: 'f',
    slot: 'feet',
    price: 15,
    colors: ['vert', 'rose', 'orange', 'jaune'],
    only: 'owl',
    parts: {
      feet: ({ c }) => (
        <g>
          <path d="M2 216 Q60 208 100 214 Q150 220 198 208" stroke={BARK} strokeWidth="11" fill="none" strokeLinecap="round" />
          <path d="M160 214 Q170 200 184 198" stroke={BARK} strokeWidth="5" fill="none" strokeLinecap="round" />
          <g fill={c} stroke={edge(c)} strokeWidth="1.5">
            <ellipse cx="18" cy="204" rx="10" ry="5" transform="rotate(-30 18 204)" />
            <ellipse cx="34" cy="224" rx="10" ry="5" transform="rotate(20 34 224)" />
            <ellipse cx="186" cy="192" rx="10" ry="5" transform="rotate(-40 186 192)" />
            <ellipse cx="174" cy="194" rx="9" ry="4.5" transform="rotate(30 174 194)" />
          </g>
          {pair(<path d="M70 210 q-2 8 4 10 q0 -5 5 -5 q2 6 6 4 q2 -6 6 -3 q1 -6 -4 -8 Z" fill={FEET} />)}
        </g>
      ),
    },
  },
  {
    id: 'owltalons',
    name: 'les grandes serres',
    g: 'fp',
    slot: 'feet',
    price: 15,
    colors: ['dore', 'argent', 'noir', 'rose'],
    only: 'owl',
    parts: {
      feet: ({ c }) =>
        pair(
          <g fill={c} stroke={edge(c)} strokeWidth="1.5" strokeLinejoin="round">
            <path d="M68 216 Q64 226 72 228 Q69 223 75 219 Z" />
            <path d="M77 212 Q74 222 81 224 Q78 219 83 215 Z" />
            <path d="M86 210 Q84 220 91 221 Q88 216 92 212 Z" />
          </g>,
        ),
    },
  },
  {
    id: 'owlfeatherfeet',
    name: 'les chaussettes de plumes',
    g: 'fp',
    slot: 'feet',
    price: 15,
    colors: ['blanc', 'ciel', 'rose', 'dore'],
    only: 'owl',
    parts: {
      feet: ({ c }) =>
        pair(
          <g>
            <g fill={FEET}>
              <ellipse cx="70" cy="219" rx="4" ry="3.5" />
              <ellipse cx="79" cy="220" rx="4" ry="3.5" />
              <ellipse cx="88" cy="218" rx="4" ry="3.5" />
            </g>
            <g fill={c} stroke={edge(c)} strokeWidth="1.5">
              <circle cx="68" cy="203" r="8" />
              <circle cx="88" cy="203" r="8" />
              <circle cx="78" cy="198" r="8" />
              <circle cx="72" cy="211" r="8" />
              <circle cx="85" cy="211" r="8" />
            </g>
          </g>,
        ),
    },
  },
  {
    id: 'owlnest',
    name: 'le petit nid',
    g: 'm',
    slot: 'feet',
    price: 18,
    colors: ['marron', 'dore', 'orange', 'vert'],
    only: 'owl',
    parts: {
      feet: ({ c }) => (
        <g>
          <path d="M30 206 Q100 196 170 206 Q166 230 100 230 Q34 230 30 206 Z" fill={c} stroke={edge(c)} strokeWidth="2" strokeLinejoin="round" />
          <g stroke={shade(c, -0.3)} strokeWidth="2.5" fill="none" strokeLinecap="round">
            <path d="M40 212 Q80 222 124 210 M70 224 Q110 216 158 214 M48 220 Q66 214 84 218" />
          </g>
          <g stroke={shade(c, 0.35)} strokeWidth="2.5" fill="none" strokeLinecap="round">
            <path d="M58 208 Q96 216 140 208 M96 226 Q124 222 150 222" />
          </g>
          <path d="M28 206 l-8 -6 M172 206 l8 -7 M36 214 l-10 2" stroke={shade(c, -0.3)} strokeWidth="2.5" strokeLinecap="round" />
        </g>
      ),
    },
  },

  // ─── Dos ───
  {
    id: 'owlbigwings',
    name: 'les grandes ailes',
    g: 'fp',
    slot: 'back',
    price: 20,
    colors: ['marron', 'blanc', 'dore', 'marine', 'violet'],
    only: 'owl',
    parts: {
      back: ({ c }) =>
        pair(
          <g strokeLinejoin="round">
            <path
              d="M64 116 Q30 66 6 88 Q-2 120 10 146 Q4 160 18 168 Q14 182 30 186 Q32 200 48 194 Q60 170 66 150 Z"
              fill={c}
              stroke={edge(c)}
              strokeWidth="2"
            />
            <path d="M10 146 Q36 142 60 134 M18 168 Q42 160 62 146 M30 186 Q48 174 64 154" stroke={shade(c, -0.22)} strokeWidth="3" fill="none" strokeLinecap="round" />
            <path d="M18 98 Q36 88 56 108" stroke={shade(c, 0.4)} strokeWidth="4" fill="none" strokeLinecap="round" />
          </g>,
        ),
    },
  },
  {
    id: 'owlfullmoon',
    name: 'la pleine lune',
    g: 'f',
    slot: 'back',
    price: 18,
    colors: ['jaune', 'argent', 'blanc', 'ciel'],
    only: 'owl',
    parts: {
      back: ({ c }) => (
        <g>
          <circle cx="150" cy="64" r="46" fill={c} stroke={edge(c)} strokeWidth="2" />
          <g fill={shade(c, -0.12)}>
            <circle cx="170" cy="50" r="9" />
            <circle cx="176" cy="80" r="6" />
            <circle cx="160" cy="96" r="5" />
          </g>
          {star(30, 46, 7, GOLD)}
          {star(16, 84, 4, '#fff', { stroke: '#d8d4ca', strokeWidth: 1 })}
          {star(46, 22, 4, GOLD)}
        </g>
      ),
    },
  },
  {
    id: 'owlnightcape',
    name: 'la cape de nuit',
    g: 'f',
    slot: 'back',
    price: 20,
    colors: ['marine', 'violet', 'noir', 'bleu'],
    only: 'owl',
    parts: {
      back: ({ c }) => (
        <g>
          <path d="M56 104 L16 218 Q100 236 184 218 L144 104 Z" fill={c} />
          {star(32, 204, 6, GOLD)}
          {star(168, 200, 5, '#fff')}
          {star(40, 166, 4, '#fff')}
          {star(160, 156, 6, GOLD)}
          {crescent(176, 180, 6, '#fff')}
        </g>
      ),
      neck: ({ c }) => (
        <g>
          <path d="M60 126 Q100 142 140 126" stroke={c} strokeWidth="8" fill="none" strokeLinecap="round" />
          {crescent(100, 136, 10, GOLD, { stroke: '#E0A82E', strokeWidth: 2 })}
        </g>
      ),
    },
  },
]
