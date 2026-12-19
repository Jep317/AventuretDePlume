import { edge, GOLD, pair, shade, star, type Item } from '../wardrobeKit'

/**
 * Objets réservés au dragon (`only: 'dragon'`) : ils ne s'affichent au vestiaire et ne
 * sortent des coffres que pour ce compagnon. Dessins dans le repère 200 × 230 de
 * Plume ; repères propres au compagnon dans components/ et DESIGN.md.
 * Ne jamais renommer un `id` (il est dans la sauvegarde).
 */
export const DRAGON_ITEMS: Item[] = [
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
  // ─── Pièces de dragon (réservées au dragon : elles remplacent une partie de lui) ───
  // Cornes et crête : elles recouvrent celles du dragon (bout des cornes (57, 32),
  // crête de x 72 à 128, y 40 à 66), qui ne sont pas cachées par les objets de tête.
  {
    id: 'crystalhorns',
    name: 'les cornes de cristal',
    g: 'fp',
    slot: 'head',
    price: 18,
    colors: ['ciel', 'rose', 'violet', 'vert'],
    only: 'dragon',
    parts: {
      head: ({ c }) =>
        pair(
          <g>
            <path d="M60 74 L46 40 L54 18 L66 36 L82 66 Z" fill={c} stroke={edge(c)} strokeWidth="2" strokeLinejoin="round" />
            <path d="M54 18 L60 46 L60 74 M46 40 L60 46 L82 66" stroke={shade(c, 0.45)} strokeWidth="2.5" fill="none" strokeLinejoin="round" />
            <path d="M52 30 L55 40" stroke="#fff" strokeWidth="3" strokeLinecap="round" />
          </g>,
        ),
    },
  },
  {
    id: 'curlyhorns',
    name: 'les cornes bouclées',
    g: 'fp',
    slot: 'head',
    price: 18,
    colors: ['marron', 'dore', 'blanc', 'argent'],
    only: 'dragon',
    parts: {
      head: ({ c }) =>
        pair(
          <g>
            <path d="M70 70 Q54 52 58 34 Q62 16 44 16 Q24 18 24 40 Q26 58 44 56 Q54 52 50 42" stroke={edge(c)} strokeWidth="20" fill="none" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M70 70 Q54 52 58 34 Q62 16 44 16 Q24 18 24 40 Q26 58 44 56 Q54 52 50 42" stroke={c} strokeWidth="16" fill="none" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M58 60 L66 55 M53 47 L63 45" stroke={shade(c, -0.18)} strokeWidth="3" strokeLinecap="round" />
            <path d="M50 26 Q38 26 38 38 Q39 46 46 45" stroke={shade(c, -0.25)} strokeWidth="3" fill="none" strokeLinecap="round" />
          </g>,
        ),
    },
  },
  {
    id: 'hornrings',
    name: 'les anneaux de cornes',
    g: 'mp',
    slot: 'head',
    price: 15,
    colors: ['dore', 'argent', 'rose', 'violet', 'ciel'],
    only: 'dragon',
    parts: {
      head: ({ c }) =>
        pair(
          <g>
            <ellipse cx="62" cy="52" rx="10" ry="4.5" transform="rotate(-24 62 52)" fill={c} stroke={edge(c)} strokeWidth="2" />
            <ellipse cx="58" cy="40" rx="7" ry="3.5" transform="rotate(-24 58 40)" fill={c} stroke={edge(c)} strokeWidth="2" />
            <circle cx="63" cy="53" r="3" fill="#E8505B" />
            <circle cx="62" cy="52" r="1.2" fill="#fff" />
          </g>,
        ),
    },
  },
  {
    id: 'flamecrest',
    name: 'la crête de flammes',
    g: 'f',
    slot: 'head',
    price: 18,
    colors: ['orange', 'rouge', 'jaune', 'ciel', 'violet'],
    only: 'dragon',
    keepTop: true,
    parts: {
      head: ({ c }) => (
        <g>
          {pair(<path d="M68 70 Q62 54 74 38 Q76 50 82 50 Q84 58 92 64 Z" fill={shade(c, -0.12)} />)}
          <path d="M86 66 Q80 50 92 38 Q92 48 98 46 Q96 32 104 20 Q108 34 112 38 Q122 50 114 66 Z" fill={c} />
          <path d="M92 66 Q90 52 100 42 Q102 52 106 50 Q112 58 108 66 Z" fill={shade(c, 0.5)} />
          <path d="M96 66 Q96 58 100 54 Q104 58 104 66 Z" fill={shade(c, 0.8)} />
        </g>
      ),
    },
  },
  {
    id: 'gemcrest',
    name: 'la crête de gemmes',
    g: 'f',
    slot: 'head',
    price: 18,
    colors: ['rouge', 'vert', 'bleu', 'violet', 'rose'],
    only: 'dragon',
    keepTop: true,
    parts: {
      head: ({ c }) => (
        <g>
          {pair(
            <g>
              <path d="M76 45 L90 56 L89 66 L70 69 L67 56 Z" fill={shade(c, -0.1)} stroke={edge(c)} strokeWidth="2" strokeLinejoin="round" />
              <path d="M67 56 L78 58 L90 56 M78 58 L80 67" stroke={shade(c, 0.4)} strokeWidth="2" fill="none" />
            </g>,
          )}
          <path d="M100 32 L114 47 L112 65 L88 65 L86 47 Z" fill={c} stroke={edge(c)} strokeWidth="2" strokeLinejoin="round" />
          <path d="M86 47 H114 M93 47 L100 65 L107 47 M93 47 L100 32 L107 47" stroke={shade(c, 0.4)} strokeWidth="2" fill="none" strokeLinejoin="round" />
          <path d="M92 40 L95 37" stroke="#fff" strokeWidth="3" strokeLinecap="round" />
        </g>
      ),
    },
  },
  // Yeux : ils se posent sur les yeux du dragon (74, 96) et (126, 96), rayon 23 avec le contour.
  {
    id: 'embereyes',
    name: 'les yeux de braise',
    g: 'mp',
    slot: 'eyes',
    price: 15,
    colors: ['dore', 'vert', 'rouge', 'violet', 'ciel'],
    only: 'dragon',
    parts: {
      eyes: ({ c }) =>
        pair(
          <g>
            <circle cx="74" cy="96" r="23" fill="#2B2B3A" />
            <circle cx="74" cy="96" r="19" fill={c} />
            <circle cx="74" cy="96" r="12" fill={shade(c, 0.35)} />
            <ellipse cx="74" cy="96" rx="4" ry="13" fill="#22160F" />
            <circle cx="67" cy="87" r="4.5" fill="#fff" />
          </g>,
        ),
    },
  },
  {
    id: 'gemeyes',
    name: 'les yeux diamants',
    g: 'mp',
    slot: 'eyes',
    price: 15,
    colors: ['rose', 'ciel', 'vert', 'violet', 'rouge'],
    only: 'dragon',
    parts: {
      eyes: ({ c }) =>
        pair(
          <g>
            <circle cx="74" cy="96" r="23" fill="#2B2B3A" />
            <circle cx="74" cy="96" r="19" fill="#fff" />
            <path d="M74 82 L86 92 L74 110 L62 92 Z" fill={c} />
            <path d="M62 92 H86 M68 92 L74 82 L80 92 L74 110 L68 92" stroke={shade(c, 0.45)} strokeWidth="2" fill="none" strokeLinejoin="round" />
            <circle cx="70" cy="88" r="2" fill="#fff" />
          </g>,
        ),
    },
  },
  {
    id: 'sparkleeyes',
    name: 'les yeux étincelles',
    g: 'mp',
    slot: 'eyes',
    price: 15,
    colors: ['jaune', 'orange', 'rose', 'ciel'],
    only: 'dragon',
    parts: {
      eyes: ({ c }) =>
        pair(
          <g>
            <circle cx="74" cy="96" r="23" fill="#2B2B3A" />
            <circle cx="74" cy="96" r="19" fill="#fff" />
            {star(74, 97, 13, c, { stroke: edge(c), strokeWidth: 1.5 })}
            <circle cx="64" cy="86" r="2.5" fill={c} />
            <circle cx="85" cy="107" r="2" fill={c} />
          </g>,
        ),
    },
  },
  {
    id: 'flightgoggles',
    name: 'les lunettes de vol',
    g: 'fp',
    slot: 'eyes',
    price: 15,
    colors: ['marron', 'rouge', 'vert', 'noir'],
    only: 'dragon',
    parts: {
      eyes: ({ c }) => (
        <g>
          <path d="M38 94 H48 M152 94 H162 M98 92 Q100 88 102 92" stroke={shade(c, -0.25)} strokeWidth="6" strokeLinecap="round" fill="none" />
          {pair(
            <g>
              <circle cx="74" cy="96" r="26" fill={c} />
              <circle cx="74" cy="96" r="20" fill="rgba(255,255,255,0.18)" stroke={shade(c, 0.35)} strokeWidth="3" />
              <circle cx="52" cy="96" r="2.5" fill={GOLD} />
              <path d="M62 84 Q66 80 70 80" stroke="#fff" strokeWidth="3" strokeLinecap="round" fill="none" />
            </g>,
          )}
        </g>
      ),
    },
  },
  // Corps : ventre (100, 164) rayon 42, ou tout le corps découpé à sa forme.
  {
    id: 'scalearmor',
    name: 'l’armure d’écailles',
    g: 'f',
    slot: 'body',
    price: 20,
    colors: ['dore', 'argent', 'bleu', 'rouge', 'violet'],
    only: 'dragon',
    parts: {
      body: ({ c, clip }) => (
        <g>
          <g clipPath={clip}>
            <rect x="30" y="56" width="140" height="160" fill={c} />
            <g stroke={shade(c, -0.18)} strokeWidth="3" fill="none" strokeLinecap="round">
              {[128, 150, 172, 194].map((y, r) =>
                [0, 1, 2, 3, 4, 5, 6].map((i) => {
                  const x = 30 + i * 24 + (r % 2 ? 12 : 0)
                  return <path key={`${r}-${i}`} d={`M${x} ${y} Q${x + 12} ${y + 14} ${x + 24} ${y}`} />
                }),
              )}
            </g>
          </g>
          <ellipse cx="100" cy="164" rx="38" ry="40" fill={shade(c, 0.5)} />
          <g stroke={shade(c, 0.15)} strokeWidth="3" fill="none" strokeLinecap="round">
            <path d="M68 146 Q100 154 132 146" />
            <path d="M63 164 Q100 172 137 164" />
            <path d="M68 182 Q100 190 132 182" />
          </g>
        </g>
      ),
    },
  },
  {
    id: 'treasurebelly',
    name: 'le ventre trésor',
    g: 'm',
    slot: 'body',
    price: 20,
    colors: ['rouge', 'vert', 'bleu', 'violet'],
    only: 'dragon',
    parts: {
      body: ({ c }) => (
        <g>
          <ellipse cx="100" cy="164" rx="42" ry="42" fill="#FBE29A" />
          <g fill={GOLD} stroke="#D49B1E" strokeWidth="2">
            <circle cx="78" cy="150" r="8" />
            <circle cx="124" cy="146" r="8" />
            <circle cx="82" cy="186" r="8" />
            <circle cx="120" cy="184" r="8" />
            <circle cx="100" cy="196" r="6" />
          </g>
          <path d="M100 146 L114 160 L100 182 L86 160 Z" fill={c} stroke={edge(c)} strokeWidth="2" strokeLinejoin="round" />
          <path d="M86 160 H114 M93 160 L100 146 L107 160 L100 182 L93 160" stroke={shade(c, 0.45)} strokeWidth="2" fill="none" strokeLinejoin="round" />
          <path d="M66 168 L72 162 L78 168 L72 176 Z M128 166 L134 160 L140 166 L134 174 Z" fill={shade(c, 0.25)} />
        </g>
      ),
    },
  },
  {
    id: 'firebelly',
    name: 'le ventre de feu',
    g: 'm',
    slot: 'body',
    price: 20,
    colors: ['orange', 'rouge', 'ciel', 'violet', 'vert'],
    only: 'dragon',
    parts: {
      body: ({ c }) => (
        <g>
          <ellipse cx="100" cy="164" rx="42" ry="42" fill={shade(c, 0.6)} />
          <path d="M100 202 Q70 198 74 170 Q78 182 86 180 Q80 158 96 136 Q98 156 108 160 Q112 148 108 140 Q128 160 126 182 Q124 200 100 202 Z" fill={c} />
          <path d="M100 200 Q84 196 88 180 Q92 186 96 184 Q94 170 102 160 Q106 174 112 176 Q116 196 100 200 Z" fill={shade(c, 0.45)} />
          <path d="M100 198 Q94 194 96 188 Q100 190 102 182 Q108 192 100 198 Z" fill={shade(c, 0.8)} />
        </g>
      ),
    },
  },
  {
    id: 'starbelly',
    name: 'le ventre étoilé',
    g: 'm',
    slot: 'body',
    price: 20,
    colors: ['marine', 'violet', 'noir', 'bleu'],
    only: 'dragon',
    parts: {
      body: ({ c }) => (
        <g>
          <ellipse cx="100" cy="164" rx="42" ry="42" fill={c} />
          <path d="M84 140 A14 14 0 1 0 98 158 A11 11 0 1 1 84 140 Z" fill={GOLD} />
          {star(120, 152, 8, '#fff')}
          {star(110, 186, 6, GOLD)}
          {star(78, 182, 5, '#fff')}
          <g fill="#fff">
            <circle cx="132" cy="172" r="2" />
            <circle cx="90" cy="196" r="1.8" />
            <circle cx="70" cy="162" r="1.8" />
            <circle cx="104" cy="138" r="1.6" />
          </g>
        </g>
      ),
    },
  },
  // Pattes : sur les pattes du dragon (74, 210) et (126, 210), griffes vers y 215–218.
  {
    id: 'bigclaws',
    name: 'les grandes griffes',
    g: 'fp',
    slot: 'feet',
    price: 15,
    colors: ['dore', 'argent', 'noir', 'rose'],
    only: 'dragon',
    parts: {
      feet: ({ c }) =>
        pair(
          <g fill={c} stroke={edge(c)} strokeWidth="1.5" strokeLinejoin="round">
            <path d="M58 211 Q60 225 66 224 Q67 217 67 211 Z" />
            <path d="M68 212 Q71 228 76 226 Q77 219 77 212 Z" />
            <path d="M78 211 Q82 226 87 223 Q87 216 86 210 Z" />
          </g>,
        ),
    },
  },
  {
    id: 'crystalclaws',
    name: 'les griffes de cristal',
    g: 'fp',
    slot: 'feet',
    price: 18,
    colors: ['ciel', 'rose', 'violet', 'vert'],
    only: 'dragon',
    parts: {
      feet: ({ c }) =>
        pair(
          <g>
            <g fill={c} stroke={edge(c)} strokeWidth="1.5" strokeLinejoin="round">
              <path d="M58 212 L62 208 L67 213 L62 226 Z" />
              <path d="M68 213 L72 208 L77 213 L72 228 Z" />
              <path d="M78 212 L83 208 L87 212 L82 225 Z" />
            </g>
            <path d="M62 210 V220 M72 210 V222 M83 210 V219" stroke="#fff" strokeWidth="1.6" strokeLinecap="round" />
          </g>,
        ),
    },
  },
  {
    id: 'emberpaws',
    name: 'les pattes de braise',
    g: 'fp',
    slot: 'feet',
    price: 18,
    colors: ['orange', 'rouge', 'violet', 'ciel'],
    only: 'dragon',
    parts: {
      feet: ({ c }) =>
        pair(
          <g>
            <ellipse cx="74" cy="211" rx="17" ry="11" fill="#4A3B45" />
            <path d="M62 208 L68 212 L66 218 M74 204 L76 212 L72 218 M84 208 L80 214 L86 218" stroke={c} strokeWidth="2.6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
            <g fill={shade(c, 0.4)}>
              <circle cx="63" cy="217" r="3.5" />
              <circle cx="73" cy="220" r="3.5" />
              <circle cx="83" cy="218" r="3.5" />
            </g>
          </g>,
        ),
    },
  },
  {
    id: 'eggshells',
    name: 'les coquilles d’œuf',
    g: 'fp',
    slot: 'feet',
    price: 15,
    colors: ['blanc', 'vert', 'ciel', 'rose', 'jaune'],
    only: 'dragon',
    parts: {
      feet: ({ c }) =>
        pair(
          <g>
            <path d="M54 206 L60 200 L65 207 L71 199 L77 206 L83 199 L88 206 L94 201 Q96 222 74 224 Q52 222 54 206 Z" fill={c} stroke={edge(c)} strokeWidth="2" strokeLinejoin="round" />
            <g fill={shade(c, -0.15)}>
              <circle cx="64" cy="214" r="3" />
              <circle cx="80" cy="218" r="2.5" />
              <circle cx="86" cy="210" r="2" />
            </g>
          </g>,
        ),
    },
  },
  {
    id: 'cloudpaws',
    name: 'les petits nuages',
    g: 'mp',
    slot: 'feet',
    price: 18,
    colors: ['blanc', 'ciel', 'rose', 'violet'],
    only: 'dragon',
    parts: {
      feet: ({ c }) =>
        pair(
          <g fill={c} stroke={edge(c)} strokeWidth="1.5">
            <circle cx="60" cy="216" r="8" />
            <circle cx="88" cy="216" r="8" />
            <circle cx="70" cy="210" r="10" />
            <circle cx="80" cy="212" r="9" />
            <path d="M56 220 H92 V224 H56 Z" stroke="none" />
          </g>,
        ),
    },
  },
  // Dos : grandes ailes derrière les petites (calque `back`), bouts de queue (calque `feet`,
  // le bout de la queue est de x 176 à 198, y 164 à 190).
  {
    id: 'bigwings',
    name: 'les grandes ailes',
    g: 'fp',
    slot: 'back',
    price: 20,
    colors: ['vert', 'rouge', 'bleu', 'violet', 'orange'],
    only: 'dragon',
    parts: {
      back: ({ c }) =>
        pair(
          <g>
            <path d="M64 120 L46 64 Q30 36 4 30 Q12 50 4 66 Q18 74 8 92 Q22 98 16 116 Q32 118 36 134 Z" fill={c} />
            <path d="M46 64 Q30 36 4 30 M46 64 L8 64 M48 80 L10 92 M50 98 L18 116" stroke={shade(c, -0.28)} strokeWidth="3.5" fill="none" strokeLinecap="round" />
            <circle cx="4" cy="30" r="3.5" fill={shade(c, -0.28)} />
          </g>,
        ),
    },
  },
  {
    id: 'crystalwings',
    name: 'les ailes de cristal',
    g: 'fp',
    slot: 'back',
    price: 20,
    colors: ['ciel', 'rose', 'violet', 'vert'],
    only: 'dragon',
    parts: {
      back: ({ c }) =>
        pair(
          <g stroke={edge(c)} strokeWidth="2" strokeLinejoin="round">
            <path d="M62 116 L30 40 L18 56 Z" fill={c} />
            <path d="M60 120 L4 58 L2 82 Z" fill={shade(c, 0.3)} />
            <path d="M58 124 L4 104 L12 124 Z" fill={c} />
            <path d="M56 128 L14 140 L26 150 Z" fill={shade(c, 0.3)} />
            <path d="M28 48 L34 60 M10 70 L20 78" stroke="#fff" strokeWidth="3" strokeLinecap="round" />
          </g>,
        ),
    },
  },
  {
    id: 'flametail',
    name: 'la flamme de queue',
    g: 'f',
    slot: 'back',
    price: 15,
    colors: ['orange', 'rouge', 'jaune', 'ciel', 'violet'],
    only: 'dragon',
    parts: {
      feet: ({ c }) => (
        <g>
          <path d="M180 194 Q166 182 176 166 Q180 174 184 172 Q182 158 192 146 Q192 160 198 166 Q202 184 180 194 Z" fill={c} />
          <path d="M182 190 Q174 182 180 172 Q184 178 188 176 Q188 166 192 160 Q198 174 194 182 Q190 190 182 190 Z" fill={shade(c, 0.45)} />
          <path d="M184 188 Q180 184 184 178 Q186 182 190 180 Q192 186 184 188 Z" fill={shade(c, 0.8)} />
        </g>
      ),
    },
  },
  {
    id: 'startail',
    name: 'l’étoile de queue',
    g: 'f',
    slot: 'back',
    price: 15,
    colors: ['jaune', 'rose', 'ciel', 'violet', 'dore'],
    only: 'dragon',
    parts: {
      feet: ({ c }) => (
        <g>
          <circle cx="187" cy="177" r="13" fill={c} />
          {star(187, 176, 20, c)}
          <circle cx="181" cy="171" r="3.5" fill={shade(c, 0.6)} />
        </g>
      ),
    },
  },
]
