import { edge, GOLD, pair, shade, star, type Item } from '../wardrobeKit'

/**
 * Objets réservés au robot (`only: 'robot'`) : ils ne s'affichent au vestiaire et ne
 * sortent des coffres que pour ce compagnon. Dessins dans le repère 200 × 230 de
 * Plume ; repères propres au compagnon dans components/ et DESIGN.md.
 * Ne jamais renommer un `id` (il est dans la sauvegarde).
 */
export const ROBOT_ITEMS: Item[] = [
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
]
