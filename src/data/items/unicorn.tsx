import { edge, GOLD, pair, scallops, shade, star, type Item } from '../wardrobeKit'

/**
 * Objets réservés à la licorne (`only: 'unicorn'`) : ils ne s'affichent au vestiaire et
 * ne sortent des coffres que pour Paillette. Ils vont avec sa nature : la corne (que
 * certains remplacent, d'autres décorent avec `keepTop`), la crinière, la queue, les
 * sabots, la magie, les étoiles, les nuages et l'arc-en-ciel.
 * Repères de Paillette (components/Unicorn.tsx) : corne (92–108, 22–62), oreilles
 * (58–80, 38–70) et leur reflet, crinière à gauche (28–102, 56–134), queue à droite
 * (146–194, 160–214), museau (100, 120), sabots (58–88 et 112–142, 202–218).
 * Ne jamais renommer un `id` (il est dans la sauvegarde).
 */

/** Petite fleur à 5 pétales, cœur doré. */
const flower = (x: number, y: number, r: number, c: string) => (
  <g>
    {Array.from({ length: 5 }, (_, i) => {
      const a = (Math.PI * 2 * i) / 5 - Math.PI / 2
      return <circle key={i} cx={+(x + r * Math.cos(a)).toFixed(1)} cy={+(y + r * Math.sin(a)).toFixed(1)} r={r * 0.75} fill={c} />
    })}
    <circle cx={x} cy={y} r={r * 0.6} fill={GOLD} />
  </g>
)
/** Croissant de lune tourné vers la droite, centré en (x, y). */
const crescent = (x: number, y: number, r: number, c: string) => (
  <path
    d={`M${x + r * 0.35} ${y - r} A${r} ${r} 0 1 0 ${x + r * 0.35} ${y + r} A${r * 0.78} ${r * 0.78} 0 1 1 ${x + r * 0.35} ${y - r} Z`}
    fill={c}
    stroke={edge(c)}
    strokeWidth="1.5"
    strokeLinejoin="round"
  />
)
/** Petit nuage gonflé posé sur (x, y). */
const cloud = (x: number, y: number, s: number, c: string) => (
  <g fill={c} stroke={edge(c)} strokeWidth="2">
    <circle cx={x - 9 * s} cy={y} r={7 * s} />
    <circle cx={x + 9 * s} cy={y} r={7 * s} />
    <circle cx={x} cy={y - 4 * s} r={9 * s} />
    <rect x={x - 9 * s} y={y - 2 * s} width={18 * s} height={9 * s} stroke="none" />
  </g>
)
/** Petit nœud (barrette). */
const bow = (x: number, y: number, c: string) => (
  <g transform={`translate(${x} ${y}) scale(1.35) translate(${-x} ${-y})`}>
    <path d={`M${x} ${y} L${x - 9} ${y - 6} L${x - 9} ${y + 6} Z`} fill={c} stroke={edge(c)} strokeWidth="1.5" strokeLinejoin="round" />
    <path d={`M${x} ${y} L${x + 9} ${y - 6} L${x + 9} ${y + 6} Z`} fill={c} stroke={edge(c)} strokeWidth="1.5" strokeLinejoin="round" />
    <circle cx={x} cy={y} r="3" fill={shade(c, -0.2)} />
  </g>
)

export const UNICORN_ITEMS: Item[] = [
  // ─── Cornes (elles remplacent la corne dorée) et parures de corne ───
  {
    id: 'unitwistedhorn',
    name: 'la corne torsadée',
    g: 'f',
    slot: 'head',
    price: 15,
    colors: ['rose', 'ciel', 'violet', 'dore', 'blanc'],
    only: 'unicorn',
    parts: {
      head: ({ c }) => (
        <g>
          <path d="M90 64 L100 16 L110 64 Z" fill={c} stroke={edge(c)} strokeWidth="2" strokeLinejoin="round" />
          <path d="M92 57 L108 50 M94 46 L106 40 M96 36 L104 31 M98 27 L101.5 25" stroke={shade(c, -0.25)} strokeWidth="3" strokeLinecap="round" />
        </g>
      ),
    },
  },
  {
    id: 'unicrystalhorn',
    name: 'la corne de cristal',
    g: 'f',
    slot: 'head',
    price: 18,
    colors: ['ciel', 'rose', 'violet', 'blanc'],
    only: 'unicorn',
    parts: {
      head: ({ c }) => (
        <g>
          <path d="M90 64 L100 12 L110 64 Z" fill={c} stroke={edge(c)} strokeWidth="2" strokeLinejoin="round" />
          <path d="M100 12 L110 64 L100 64 Z" fill={shade(c, -0.15)} />
          <path d="M95 56 L99 30" stroke="#fff" strokeWidth="2.5" strokeLinecap="round" opacity="0.8" />
          {star(118, 22, 6, '#fff', { stroke: edge(c), strokeWidth: 1.5 })}
          {star(82, 36, 4, '#fff', { stroke: edge(c), strokeWidth: 1.2 })}
        </g>
      ),
    },
  },
  {
    id: 'unimoonhorn',
    name: 'la corne de lune',
    g: 'f',
    slot: 'head',
    price: 18,
    colors: ['jaune', 'argent', 'rose', 'ciel'],
    only: 'unicorn',
    parts: {
      head: ({ c }) => (
        <g>
          <path d="M92 64 L100 26 L108 64 Z" fill={GOLD} />
          <path d="M94 54 L106 50 M96 44 L104 40" stroke="#E3AE2B" strokeWidth="3" strokeLinecap="round" />
          {crescent(98, 14, 12, c)}
        </g>
      ),
    },
  },
  {
    id: 'uniflowercrown',
    name: 'la couronne de fleurs',
    g: 'f',
    slot: 'head',
    price: 15,
    colors: ['rose', 'blanc', 'violet', 'ciel', 'jaune'],
    only: 'unicorn',
    keepTop: true,
    parts: {
      head: ({ c }) => (
        <g>
          <path d="M56 72 Q100 48 144 72" stroke="#2FA36B" strokeWidth="5" fill="none" strokeLinecap="round" />
          <ellipse cx="70" cy="60" rx="7" ry="3.5" fill="#57C28A" transform="rotate(-30 70 60)" />
          <ellipse cx="130" cy="60" rx="7" ry="3.5" fill="#57C28A" transform="rotate(30 130 60)" />
          {flower(60, 68, 7, c)}
          {flower(82, 58, 7, shade(c, -0.12))}
          {flower(118, 58, 7, shade(c, -0.12))}
          {flower(140, 68, 7, c)}
        </g>
      ),
    },
  },
  {
    id: 'unihornrings',
    name: 'les anneaux de corne',
    g: 'mp',
    slot: 'head',
    price: 15,
    colors: ['dore', 'argent', 'rose', 'ciel'],
    only: 'unicorn',
    keepTop: true,
    parts: {
      head: ({ c }) => (
        <g fill="none" stroke={c} strokeWidth="3.5">
          <ellipse cx="100" cy="54" rx="9" ry="3.5" />
          <ellipse cx="100" cy="43" rx="7" ry="3" />
          <ellipse cx="100" cy="32" rx="5" ry="2.5" />
          {star(100, 20, 6, c, { stroke: edge(c), strokeWidth: 1.5 })}
        </g>
      ),
    },
  },
  // ─── Yeux ───
  {
    id: 'unistarryeyes',
    name: 'les yeux étoilés',
    g: 'mp',
    slot: 'eyes',
    price: 15,
    colors: ['violet', 'rose', 'ciel', 'jaune'],
    only: 'unicorn',
    parts: {
      eyes: ({ c }) =>
        pair(
          <g>
            <circle cx="74" cy="96" r="22" fill="#fff" stroke="#2B2B3A" strokeWidth="4" />
            {star(74, 97, 15, c, { stroke: edge(c), strokeWidth: 2 })}
            <circle cx="68" cy="90" r="3" fill="#fff" />
          </g>,
        ),
    },
  },
  {
    id: 'uniballmask',
    name: 'le masque de bal',
    g: 'm',
    slot: 'eyes',
    price: 18,
    colors: ['violet', 'rose', 'dore', 'ciel', 'noir'],
    only: 'unicorn',
    parts: {
      eyes: ({ c }) => (
        <g>
          <path d="M48 74 Q34 58 42 46 Q50 62 58 72 Z" fill={GOLD} />
          <path d="M54 72 Q48 52 60 44 Q60 62 64 72 Z" fill={shade(c, 0.4)} />
          <path
            fillRule="evenodd"
            d="M38 92 Q42 72 70 74 Q90 76 100 86 Q110 76 130 74 Q158 72 162 92 Q160 116 130 116 Q110 116 100 106 Q90 116 70 116 Q40 116 38 92 Z M56 96 a18 15 0 1 0 36 0 a18 15 0 1 0 -36 0 Z M108 96 a18 15 0 1 0 36 0 a18 15 0 1 0 -36 0 Z"
            fill={c}
            stroke={edge(c)}
            strokeWidth="2"
          />
          {star(44, 104, 5, GOLD)}
          {star(156, 104, 5, GOLD)}
          <circle cx="100" cy="96" r="4" fill={GOLD} />
        </g>
      ),
    },
  },
  {
    id: 'unilonglashes',
    name: 'les grands cils',
    g: 'mp',
    slot: 'eyes',
    price: 15,
    colors: ['violet', 'rose', 'noir', 'ciel', 'dore'],
    only: 'unicorn',
    parts: {
      eyes: ({ c }) =>
        pair(
          <g stroke={c} strokeWidth="4" fill="none" strokeLinecap="round">
            <path d="M57 84 Q46 78 42 66" />
            <path d="M63 78 Q56 68 56 56" />
            <path d="M71 75 Q68 64 72 52" />
            <path d="M54 90 Q74 68 96 88" stroke={shade(c, 0.45)} strokeWidth="5" />
          </g>,
        ),
    },
  },
  {
    id: 'uniglittercheeks',
    name: 'les paillettes de joues',
    g: 'fp',
    slot: 'eyes',
    price: 15,
    colors: ['dore', 'rose', 'ciel', 'violet', 'argent'],
    only: 'unicorn',
    parts: {
      eyes: ({ c }) =>
        pair(
          <g>
            {star(50, 120, 6.5, c, { stroke: edge(c), strokeWidth: 1.2 })}
            {star(62, 128, 4, c, { stroke: edge(c), strokeWidth: 1 })}
            <circle cx="60" cy="116" r="2" fill={c} />
            <circle cx="46" cy="130" r="1.8" fill={c} />
          </g>,
        ),
    },
  },
  // ─── Autour du cou ───
  {
    id: 'uniflowergarland',
    name: 'la guirlande de fleurs',
    g: 'f',
    slot: 'neck',
    price: 16,
    colors: ['rose', 'blanc', 'jaune', 'violet', 'rouge'],
    only: 'unicorn',
    parts: {
      neck: ({ c }) => (
        <g>
          <path d="M50 128 Q100 160 150 128" stroke="#2FA36B" strokeWidth="5" fill="none" strokeLinecap="round" />
          {flower(54, 132, 7, c)}
          {flower(76, 145, 7, shade(c, -0.12))}
          {flower(100, 150, 8, c)}
          {flower(124, 145, 7, shade(c, -0.12))}
          {flower(146, 132, 7, c)}
        </g>
      ),
    },
  },
  {
    id: 'unimoonpendant',
    name: 'le pendentif lune',
    g: 'm',
    slot: 'neck',
    price: 15,
    colors: ['jaune', 'argent', 'ciel', 'rose'],
    only: 'unicorn',
    parts: {
      neck: ({ c }) => (
        <g>
          <path d="M64 130 Q100 158 136 130" stroke={GOLD} strokeWidth="2.5" fill="none" />
          <circle cx="100" cy="148" r="3" fill={GOLD} />
          {crescent(98, 164, 13, c)}
          {star(104, 164, 4, GOLD)}
        </g>
      ),
    },
  },
  {
    id: 'unicloudcollar',
    name: 'la collerette nuage',
    g: 'f',
    slot: 'neck',
    price: 16,
    colors: ['ciel', 'blanc', 'rose', 'violet'],
    only: 'unicorn',
    parts: {
      neck: ({ c }) => (
        <g fill={c} stroke={edge(c)} strokeWidth="2">
          <circle cx="54" cy="132" r="10" />
          <circle cx="146" cy="132" r="10" />
          <circle cx="70" cy="142" r="11" />
          <circle cx="130" cy="142" r="11" />
          <circle cx="88" cy="148" r="11" />
          <circle cx="112" cy="148" r="11" />
          <circle cx="100" cy="146" r="10" stroke="none" />
        </g>
      ),
    },
  },
  // ─── Habits ───
  {
    id: 'unistarcoat',
    name: 'le pelage étoilé',
    g: 'm',
    slot: 'body',
    price: 20,
    colors: ['marine', 'violet', 'ciel', 'rose'],
    only: 'unicorn',
    parts: {
      body: ({ c, clip }) => (
        <g>
          <g clipPath={clip}>
            <rect x="30" y="126" width="140" height="100" fill={c} />
            <ellipse cx="100" cy="166" rx="40" ry="40" fill={shade(c, 0.3)} />
          </g>
          {star(60, 150, 6, GOLD)}
          {star(142, 158, 7, GOLD)}
          {star(84, 182, 5, '#fff')}
          {star(118, 150, 5, '#fff')}
          {star(104, 196, 6, GOLD)}
          {star(72, 202, 4, '#fff')}
          {crescent(132, 184, 7, '#fff')}
        </g>
      ),
    },
  },
  {
    id: 'unirainbowbelly',
    name: 'le ventre arc-en-ciel',
    g: 'm',
    slot: 'body',
    price: 18,
    colors: ['ciel', 'blanc', 'rose', 'violet'],
    only: 'unicorn',
    parts: {
      body: ({ c }) => (
        <g>
          <g fill="none" strokeWidth="7">
            <path d="M68 190 A32 32 0 0 1 132 190" stroke="#F28AB2" />
            <path d="M75 190 A25 25 0 0 1 125 190" stroke="#F7D038" />
            <path d="M82 190 A18 18 0 0 1 118 190" stroke="#A4D66E" />
            <path d="M89 190 A11 11 0 0 1 111 190" stroke="#8FD3F4" />
          </g>
          {cloud(70, 192, 1, c)}
          {cloud(130, 192, 1, c)}
        </g>
      ),
    },
  },
  {
    id: 'unichestgem',
    name: 'le cristal du cœur',
    g: 'm',
    slot: 'body',
    price: 18,
    colors: ['rose', 'violet', 'ciel', 'rouge', 'vert'],
    only: 'unicorn',
    parts: {
      body: ({ c }) => (
        <g>
          <circle cx="100" cy="166" r="22" fill={GOLD} />
          <path d="M100 182 Q80 168 84 156 Q90 146 100 156 Q110 146 116 156 Q120 168 100 182 Z" fill={c} stroke={edge(c)} strokeWidth="2" strokeLinejoin="round" />
          <path d="M100 156 L100 182 M84 158 L100 166 L116 158" stroke={shade(c, -0.2)} strokeWidth="1.5" fill="none" />
          <path d="M88 158 Q90 152 95 154" stroke="#fff" strokeWidth="2.5" fill="none" strokeLinecap="round" />
          {star(128, 146, 5, '#fff', { stroke: shade(c, -0.1), strokeWidth: 1 })}
          {star(72, 186, 4, '#fff', { stroke: shade(c, -0.1), strokeWidth: 1 })}
        </g>
      ),
    },
  },
  {
    id: 'uniballgown',
    name: 'la robe de bal',
    g: 'f',
    slot: 'body',
    price: 20,
    colors: ['rose', 'violet', 'ciel', 'blanc', 'dore'],
    only: 'unicorn',
    parts: {
      body: ({ c, clip }) => (
        <g>
          <g clipPath={clip}>
            <path d="M30 138 Q100 128 170 138 L170 222 L30 222 Z" fill={c} />
            <path d={scallops(30, 170, 196, 7, 9)} stroke={shade(c, 0.45)} strokeWidth="5" fill="none" />
            <path d="M30 138 Q100 128 170 138" stroke={shade(c, -0.18)} strokeWidth="4" fill="none" />
          </g>
          {flower(100, 140, 6, shade(c, 0.5))}
          {star(70, 170, 4, GOLD)}
          {star(130, 174, 4, GOLD)}
          {star(100, 184, 4, GOLD)}
        </g>
      ),
    },
  },
  // ─── Sabots ───
  {
    id: 'unihorseshoes',
    name: 'les fers à cheval',
    g: 'mp',
    slot: 'feet',
    price: 15,
    colors: ['argent', 'dore', 'rose', 'ciel'],
    only: 'unicorn',
    parts: {
      feet: ({ c }) =>
        pair(
          <g>
            <path d="M58 212 Q58 224 73 224 Q88 224 88 212" stroke={c} strokeWidth="6" fill="none" strokeLinecap="round" />
            <g fill={shade(c, -0.35)}>
              <circle cx="62" cy="219" r="1.3" />
              <circle cx="73" cy="223" r="1.3" />
              <circle cx="84" cy="219" r="1.3" />
            </g>
          </g>,
        ),
    },
  },
  {
    id: 'unicrystalhooves',
    name: 'les sabots de cristal',
    g: 'mp',
    slot: 'feet',
    price: 18,
    colors: ['ciel', 'rose', 'violet', 'blanc'],
    only: 'unicorn',
    parts: {
      feet: ({ c }) =>
        pair(
          <g>
            <path d="M58 200 L88 200 L92 212 L84 222 L62 222 L54 212 Z" fill={c} stroke={edge(c)} strokeWidth="2" strokeLinejoin="round" />
            <path d="M54 212 L92 212 M66 200 L62 222 M80 200 L84 222" stroke={shade(c, -0.15)} strokeWidth="1.5" />
            <path d="M62 204 L68 204" stroke="#fff" strokeWidth="2.5" strokeLinecap="round" />
          </g>,
        ),
    },
  },
  {
    id: 'unicloudhooves',
    name: 'les sabots nuages',
    g: 'mp',
    slot: 'feet',
    price: 16,
    colors: ['ciel', 'blanc', 'rose', 'violet'],
    only: 'unicorn',
    parts: {
      feet: ({ c }) =>
        pair(
          <g fill={c} stroke={edge(c)} strokeWidth="2">
            <circle cx="58" cy="216" r="8" />
            <circle cx="88" cy="216" r="8" />
            <circle cx="73" cy="212" r="11" />
            <rect x="58" y="214" width="30" height="10" rx="5" stroke="none" />
          </g>,
        ),
    },
  },
  {
    id: 'uniwingedhooves',
    name: 'les sabots ailés',
    g: 'mp',
    slot: 'feet',
    price: 18,
    colors: ['ciel', 'blanc', 'dore', 'rose'],
    only: 'unicorn',
    parts: {
      feet: ({ c }) =>
        pair(
          <g>
            <path d="M58 208 Q44 196 34 200 Q40 204 38 208 Q46 208 44 212 Q52 212 58 214 Z" fill={c} stroke={edge(c)} strokeWidth="2" strokeLinejoin="round" />
            <rect x="58" y="210" width="30" height="8" rx="4" fill={GOLD} />
          </g>,
        ),
    },
  },
  // ─── Sur le dos (ailes, crinière, queue) ───
  {
    id: 'unipegasuswings',
    name: 'les ailes de pégase',
    g: 'fp',
    slot: 'back',
    price: 20,
    colors: ['ciel', 'blanc', 'rose', 'violet', 'dore'],
    only: 'unicorn',
    parts: {
      back: ({ c }) =>
        pair(
          <g>
            <path
              d="M66 118 Q50 70 16 60 Q2 60 6 72 Q12 80 18 82 Q4 86 10 96 Q16 102 24 102 Q12 110 20 118 Q28 122 36 120 Q30 130 42 132 Q54 132 66 134 Z"
              fill={c}
              stroke={edge(c)}
              strokeWidth="2.5"
              strokeLinejoin="round"
            />
            <path d="M58 116 Q40 86 16 78 M54 122 Q38 104 22 98 M52 128 Q42 118 32 114" stroke={shade(c, -0.15)} strokeWidth="2.5" fill="none" strokeLinecap="round" />
          </g>,
        ),
    },
  },
  {
    id: 'unimanebows',
    name: 'les barrettes de crinière',
    g: 'fp',
    slot: 'back',
    price: 15,
    colors: ['rose', 'violet', 'ciel', 'jaune', 'rouge'],
    only: 'unicorn',
    parts: {
      head: ({ c }) => (
        <g>
          {bow(38, 82, c)}
          {bow(32, 106, c)}
          {bow(36, 128, c)}
        </g>
      ),
    },
  },
  {
    id: 'unitailstars',
    name: 'les étoiles de queue',
    g: 'fp',
    slot: 'back',
    price: 15,
    colors: ['dore', 'argent', 'rose', 'ciel'],
    only: 'unicorn',
    parts: {
      head: ({ c }) => (
        <g>
          {star(184, 160, 8, c, { stroke: edge(c), strokeWidth: 1.5 })}
          {star(192, 178, 6.5, c, { stroke: edge(c), strokeWidth: 1.5 })}
          {star(194, 197, 7, c, { stroke: edge(c), strokeWidth: 1.5 })}
        </g>
      ),
    },
  },
]
