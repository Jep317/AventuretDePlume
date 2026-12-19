import { coatPanels, edge, GOLD, pair, scallops, shade, star, type Item } from '../wardrobeKit'

/**
 * Objets réservés à la licorne (`only: 'unicorn'`) : ils ne s'affichent au vestiaire et
 * ne sortent des coffres que pour Paillette. Ils vont avec sa nature : la corne (que
 * qu'un chapeau cache ou qu'une parure entoure avec `keepTop`), la crinière, la queue, les
 * sabots, la magie, les étoiles, les nuages et l'arc-en-ciel.
 * Règle de Jérémie : contrairement au robot, aucun objet ne remplace ni ne modifie une
 * partie de son corps (corne, yeux, cils, pelage, sabots…) : seulement des accessoires.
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
  // ─── Tête (rien ne remplace la corne : chapeau par-dessus, ou parure autour) ───
  {
    id: 'unifairyhat',
    name: 'le chapeau de fée',
    g: 'm',
    slot: 'head',
    price: 18,
    colors: ['rose', 'violet', 'ciel', 'dore', 'blanc'],
    only: 'unicorn',
    parts: {
      head: ({ c }) => (
        <g>
          <path d="M100 4 Q138 14 148 44 Q154 64 146 84 Q138 56 114 36 Z" fill="#fff" opacity="0.8" stroke="#E3D6F2" strokeWidth="2" />
          <path d="M72 66 L100 2 L128 66 Z" fill={c} stroke={edge(c)} strokeWidth="2" strokeLinejoin="round" />
          <rect x="66" y="58" width="68" height="11" rx="5.5" fill={shade(c, -0.2)} />
          {star(98, 34, 5, GOLD)}
          {star(108, 50, 4, GOLD)}
          {star(88, 50, 3.5, '#fff')}
        </g>
      ),
    },
  },
  {
    id: 'unihornbow',
    name: 'le nœud de corne',
    g: 'm',
    slot: 'head',
    price: 15,
    colors: ['rose', 'violet', 'ciel', 'rouge', 'jaune'],
    only: 'unicorn',
    keepTop: true,
    parts: {
      head: ({ c }) => (
        <g>
          <path d="M98 58 Q90 72 84 78 M102 58 Q110 72 116 78" stroke={shade(c, -0.15)} strokeWidth="4" fill="none" strokeLinecap="round" />
          <path d="M100 56 L82 44 Q78 56 82 66 Z" fill={c} stroke={edge(c)} strokeWidth="2" strokeLinejoin="round" />
          <path d="M100 56 L118 44 Q122 56 118 66 Z" fill={c} stroke={edge(c)} strokeWidth="2" strokeLinejoin="round" />
          <circle cx="100" cy="56" r="5" fill={shade(c, -0.2)} />
        </g>
      ),
    },
  },
  {
    id: 'unimoontiara',
    name: 'le diadème de lune',
    g: 'm',
    slot: 'head',
    price: 18,
    colors: ['ciel', 'rose', 'violet', 'argent'],
    only: 'unicorn',
    keepTop: true,
    parts: {
      head: ({ c }) => (
        <g>
          <path d="M60 72 Q100 54 140 72" stroke={GOLD} strokeWidth="4" fill="none" strokeLinecap="round" />
          {crescent(78, 58, 8, c)}
          {star(122, 58, 8, c, { stroke: edge(c), strokeWidth: 1.5 })}
          <circle cx="66" cy="68" r="3" fill={c} />
          <circle cx="134" cy="68" r="3" fill={c} />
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
    id: 'unicloudglasses',
    name: 'les lunettes nuages',
    g: 'fp',
    slot: 'eyes',
    price: 16,
    colors: ['ciel', 'rose', 'violet', 'blanc'],
    only: 'unicorn',
    parts: {
      eyes: ({ c }) => (
        <g>
          <path d="M96 92 Q100 88 104 92" stroke={edge(c)} strokeWidth="4" fill="none" strokeLinecap="round" />
          {pair(
            <g>
              <circle cx="74" cy="96" r="22" fill={shade(c, 0.6)} opacity="0.35" />
              <g fill={c} stroke={edge(c)} strokeWidth="1.5">
                {Array.from({ length: 8 }, (_, i) => {
                  const a = (Math.PI * 2 * i) / 8
                  return <circle key={i} cx={+(74 + 24 * Math.cos(a)).toFixed(1)} cy={+(96 + 24 * Math.sin(a)).toFixed(1)} r="8" />
                })}
              </g>
            </g>,
          )}
        </g>
      ),
    },
  },
  {
    id: 'unimoonglasses',
    name: 'les lunettes lune',
    g: 'fp',
    slot: 'eyes',
    price: 15,
    colors: ['violet', 'rose', 'ciel', 'dore'],
    only: 'unicorn',
    parts: {
      eyes: ({ c }) => (
        <g>
          <path d="M98 92 Q100 88 102 92" stroke={c} strokeWidth="4" fill="none" />
          <path d="M38 90 L50 92 M162 90 L150 92" stroke={c} strokeWidth="4" strokeLinecap="round" />
          {pair(<circle cx="74" cy="96" r="25" fill={shade(c, 0.6)} fillOpacity="0.3" stroke={c} strokeWidth="5" />)}
          {crescent(52, 74, 8, GOLD)}
          {star(148, 74, 8, GOLD)}
        </g>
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
    name: 'le manteau étoilé',
    g: 'm',
    slot: 'body',
    price: 20,
    colors: ['marine', 'violet', 'ciel', 'rose'],
    only: 'unicorn',
    parts: {
      body: ({ c }) => (
        <g>
          {coatPanels(c, shade(c, -0.25))}
          <path d="M44 124 Q60 116 80 126 M156 124 Q140 116 120 126" stroke={shade(c, 0.35)} strokeWidth="8" fill="none" strokeLinecap="round" />
          {star(58, 152, 5, GOLD)}
          {star(66, 186, 4, '#fff')}
          {star(142, 156, 5, '#fff')}
          {crescent(136, 188, 6, GOLD)}
          <circle cx="84" cy="150" r="3" fill={GOLD} />
          <circle cx="116" cy="150" r="3" fill={GOLD} />
        </g>
      ),
    },
  },
  {
    id: 'unirainbowshirt',
    name: 'le tee-shirt arc-en-ciel',
    g: 'm',
    slot: 'body',
    price: 18,
    colors: ['ciel', 'blanc', 'rose', 'violet', 'jaune'],
    only: 'unicorn',
    parts: {
      body: ({ c, clip }) => (
        <g>
          <g clipPath={clip}>
            <rect x="30" y="128" width="140" height="98" fill={c} stroke={edge(c)} strokeWidth="3" />
          </g>
          <path d="M80 131 Q100 142 120 131" stroke={shade(c, -0.18)} strokeWidth="5" fill="none" strokeLinecap="round" />
          <g fill="none" strokeWidth="6">
            <path d="M74 186 A26 26 0 0 1 126 186" stroke="#F28AB2" />
            <path d="M80 186 A20 20 0 0 1 120 186" stroke="#F7D038" />
            <path d="M86 186 A14 14 0 0 1 114 186" stroke="#A4D66E" />
            <path d="M92 186 A8 8 0 0 1 108 186" stroke="#8FD3F4" />
          </g>
          {cloud(74, 188, 0.85, '#FFFFFF')}
          {cloud(126, 188, 0.85, '#FFFFFF')}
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
  // ─── Chaussures (portées par-dessus les sabots) ───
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
    id: 'unicrystalshoes',
    name: 'les souliers de cristal',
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
    id: 'unicloudslippers',
    name: 'les chaussons nuages',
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
    id: 'uniwingedanklets',
    name: 'les bracelets ailés',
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
      // Bretelles : c'est un costume d'ailes, pas de vraies ailes.
      body: ({ c }) => (
        <g stroke={shade(c, -0.3)} strokeWidth="6" fill="none" strokeLinecap="round">
          <path d="M58 122 Q66 154 60 186" />
          <path d="M142 122 Q134 154 140 186" />
        </g>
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
