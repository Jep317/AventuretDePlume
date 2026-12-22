import { coatPanels, edge, GOLD, pair, shade, star, type Item } from '../wardrobeKit'

/**
 * Objets réservés à Plume la chouette (`only: 'owl'`) : ils ne s'affichent au vestiaire et
 * ne sortent des coffres que pour elle. Tous parlent de sa nature : oiseau de nuit (lune,
 * étoiles, lunettes de nuit, pyjama), savante (livre, chapeau de savant, monocle, plume à
 * écrire), oiseau perché (branche, nid, bagues). Règle de Jérémie : seul le robot change de
 * pièces ; pour les autres compagnons, des accessoires portés, jamais une partie du corps
 * (yeux, aigrettes, plumage, pattes, ailes). Repère 200 × 230 de Plume (voir DESIGN.md).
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
    id: 'owlheadlamp',
    name: 'la lampe frontale',
    g: 'f',
    slot: 'head',
    price: 15,
    colors: ['rouge', 'jaune', 'vert', 'bleu'],
    only: 'owl',
    parts: {
      head: ({ c }) => (
        <g>
          <path d="M54 70 Q100 50 146 70" stroke={shade(c, -0.25)} strokeWidth="9" fill="none" strokeLinecap="round" />
          <path d="M88 44 L76 26 M100 42 V22 M112 44 L124 26" stroke={GOLD} strokeWidth="4" strokeLinecap="round" />
          <rect x="84" y="46" width="32" height="24" rx="7" fill={c} stroke={edge(c)} strokeWidth="2" />
          <circle cx="100" cy="58" r="8" fill="#FFF6C8" stroke={GOLD} strokeWidth="3" />
        </g>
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
    id: 'owlmoonglasses',
    name: 'les lunettes lunes',
    g: 'fp',
    slot: 'eyes',
    price: 15,
    colors: ['violet', 'marine', 'argent', 'rose'],
    only: 'owl',
    parts: {
      eyes: ({ c }) => (
        <g>
          <path d="M98 94 Q100 88 102 94" stroke={c} strokeWidth="5" fill="none" strokeLinecap="round" />
          {[74, 126].map((x) => (
            <circle key={x} cx={x} cy="96" r="24" fill="#fff" fillOpacity="0.2" stroke={c} strokeWidth="5" />
          ))}
          {crescent(48, 78, 8, GOLD)}
          {star(154, 76, 6, GOLD)}
        </g>
      ),
    },
  },
  {
    id: 'owlspyglass',
    name: 'la longue-vue',
    g: 'f',
    slot: 'eyes',
    price: 18,
    colors: ['marron', 'dore', 'marine', 'rouge'],
    only: 'owl',
    parts: {
      eyes: ({ c }) => (
        <g transform="rotate(-18 126 96)">
          <rect x="144" y="83" width="20" height="26" rx="3" fill={c} stroke={edge(c)} strokeWidth="2" />
          <rect x="162" y="86" width="18" height="20" rx="3" fill={shade(c, -0.15)} stroke={edge(c)} strokeWidth="2" />
          <rect x="178" y="89" width="14" height="14" rx="3" fill={c} stroke={edge(c)} strokeWidth="2" />
          <path d="M146 86 V106 M164 88 V104" stroke={GOLD} strokeWidth="3" />
          <circle cx="126" cy="96" r="25" fill="none" stroke={GOLD} strokeWidth="5" />
          <path d="M150 96 H146" stroke={GOLD} strokeWidth="6" />
        </g>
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
    id: 'owlvest',
    name: 'le gilet de savant',
    g: 'm',
    slot: 'body',
    price: 18,
    colors: ['vert', 'rouge', 'marine', 'marron', 'violet'],
    only: 'owl',
    parts: {
      body: ({ c }) => (
        <g>
          {pair(<path d="M42 122 Q36 172 64 200 L90 202 Q78 166 84 126 Z" fill={c} stroke={edge(c)} strokeWidth="2" strokeLinejoin="round" />)}
          <g fill={GOLD}>
            <circle cx="84" cy="146" r="3.5" />
            <circle cx="83" cy="164" r="3.5" />
            <circle cx="84" cy="182" r="3.5" />
          </g>
          <path d="M120 160 Q132 170 140 168" stroke={GOLD} strokeWidth="2.5" strokeDasharray="3 2" fill="none" strokeLinecap="round" />
          <circle cx="146" cy="170" r="8" fill={GOLD} stroke="#E0A82E" strokeWidth="2" />
          <path d="M146 166 V170 H149" stroke="#8A5426" strokeWidth="1.5" fill="none" strokeLinecap="round" />
        </g>
      ),
    },
  },
  {
    id: 'owlpajamas',
    name: 'le pyjama étoilé',
    g: 'm',
    slot: 'body',
    price: 18,
    colors: ['ciel', 'rose', 'violet', 'marine'],
    only: 'owl',
    parts: {
      body: ({ c, clip }) => (
        <g>
          <g clipPath={clip}>
            <rect x="30" y="112" width="140" height="110" fill={c} />
          </g>
          <path d="M100 124 V206" stroke={shade(c, -0.2)} strokeWidth="3" />
          <g fill="#fff">
            <circle cx="106" cy="146" r="3" />
            <circle cx="106" cy="166" r="3" />
            <circle cx="106" cy="186" r="3" />
          </g>
          {star(62, 150, 6, GOLD)}
          {star(138, 146, 5, '#fff')}
          {star(80, 182, 5, '#fff')}
          {star(130, 190, 6, GOLD)}
          {crescent(60, 186, 6, '#fff')}
          {crescent(142, 168, 6, GOLD)}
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
    id: 'owllegrings',
    name: 'les bagues de patte',
    g: 'fp',
    slot: 'feet',
    price: 15,
    colors: ['rouge', 'vert', 'bleu', 'jaune', 'dore'],
    only: 'owl',
    parts: {
      feet: ({ c }) => pair(<rect x="70" y="199" width="18" height="9" rx="3" fill={c} stroke={edge(c)} strokeWidth="2" />),
    },
  },
  {
    id: 'owlstarsocks',
    name: 'les chaussettes à étoiles',
    g: 'fp',
    slot: 'feet',
    price: 15,
    colors: ['rose', 'ciel', 'jaune', 'violet'],
    only: 'owl',
    parts: {
      feet: ({ c }) =>
        pair(
          <g>
            <path d="M68 192 H88 V212 Q88 220 80 220 H62 Q56 220 56 214 Q56 208 64 206 L68 205 Z" fill={c} stroke={edge(c)} strokeWidth="2" strokeLinejoin="round" />
            <rect x="66" y="189" width="24" height="7" rx="3" fill="#fff" stroke={edge(c)} strokeWidth="1.5" />
            {star(78, 206, 5, '#fff')}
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
    id: 'owlsatchel',
    name: 'le cartable de savant',
    g: 'm',
    slot: 'back',
    price: 20,
    colors: ['marron', 'rouge', 'vert', 'marine', 'violet'],
    only: 'owl',
    parts: {
      back: ({ c }) => (
        <g>
          <rect x="150" y="124" width="12" height="34" rx="5" fill={PAGE} stroke="#d8cfb8" strokeWidth="1.5" transform="rotate(14 156 140)" />
          <rect x="164" y="128" width="12" height="30" rx="5" fill={PAGE} stroke="#d8cfb8" strokeWidth="1.5" transform="rotate(26 170 142)" />
          <rect x="140" y="146" width="48" height="42" rx="9" fill={c} stroke={edge(c)} strokeWidth="2" />
          <path d="M140 156 H188 V170 Q164 176 140 170 Z" fill={shade(c, -0.18)} />
          <rect x="160" y="166" width="9" height="8" rx="2" fill={GOLD} />
        </g>
      ),
      neck: ({ c }) => <path d="M58 128 Q104 146 150 166" stroke={shade(c, -0.2)} strokeWidth="6" fill="none" strokeLinecap="round" />,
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
  {
    // Le cadeau de la fin du premier jour de l'aventure (la même qu'en 3D : prototypes/pipeline-3d, modele/plume/casquette).
    id: 'casquette',
    name: 'la casquette de Barnabé',
    g: 'f',
    slot: 'head',
    price: 0,
    colors: ['marine'],
    only: 'owl',
    gift: true,
    parts: {
      head: ({ c }) => (
        <g>
          <path d="M54 64 Q50 30 100 26 Q150 30 146 64 Z" fill={c} stroke={edge(c)} strokeWidth="2" />
          <path d="M58 44 Q100 24 142 44" stroke={shade(c, 0.25)} strokeWidth="3" fill="none" strokeLinecap="round" />
          <path d="M54 58 Q100 46 146 58 L146 70 Q100 58 54 70 Z" fill={shade(c, -0.35)} />
          <path d="M54 62 Q100 50 146 62" stroke={GOLD} strokeWidth="3" fill="none" />
          <path d="M56 70 Q100 56 144 70 Q136 88 100 86 Q64 88 56 70 Z" fill={shade(c, -0.5)} />
          <rect x="88" y="36" width="24" height="16" rx="2" fill="#FFF6E0" stroke={GOLD} strokeWidth="2" />
          <path d="M88 37 L100 46 L112 37" stroke={GOLD} strokeWidth="2" fill="none" />
        </g>
      ),
    },
  },
]
