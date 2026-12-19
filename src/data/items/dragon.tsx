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
  // ─── Accessoires de dragon (réservés au dragon) ───
  // Jérémie : on ne change AUCUNE partie du corps d'un compagnon (cornes, yeux, ventre,
  // pattes, ailes, queue restent les siens) ; seulement des accessoires qui vont à sa nature.
  // Repères : bout des cornes (57, 32) et (143, 32), crête de x 72 à 128 (y 40 à 66),
  // queue qui passe par (164, 202) et (175, 197), bout de queue de x 176 à 198 (y 164 à 190).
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
    id: 'hornstars',
    name: 'les étoiles de cornes',
    g: 'fp',
    slot: 'head',
    price: 15,
    colors: ['jaune', 'rose', 'ciel', 'violet', 'dore'],
    only: 'dragon',
    parts: {
      head: ({ c }) =>
        pair(
          <g>
            {star(56, 28, 11, c, { stroke: edge(c), strokeWidth: 2 })}
            <circle cx="53" cy="25" r="2" fill="#fff" />
          </g>,
        ),
    },
  },
  {
    id: 'hornbells',
    name: 'les clochettes de cornes',
    g: 'fp',
    slot: 'head',
    price: 15,
    colors: ['dore', 'argent', 'rouge', 'bleu'],
    only: 'dragon',
    parts: {
      head: ({ c }) =>
        pair(
          <g>
            <path d="M58 42 Q50 44 46 50" stroke="#E8505B" strokeWidth="3" fill="none" strokeLinecap="round" />
            <path d="M38 64 Q38 50 46 50 Q54 50 54 64 Z" fill={c} stroke={edge(c)} strokeWidth="2" strokeLinejoin="round" />
            <circle cx="46" cy="66" r="3" fill={shade(c, -0.3)} />
            <path d="M42 56 Q42 53 45 52" stroke="#fff" strokeWidth="2" fill="none" strokeLinecap="round" />
          </g>,
        ),
    },
  },
  {
    id: 'horngarland',
    name: 'la guirlande de fleurs',
    g: 'f',
    slot: 'head',
    price: 18,
    colors: ['rose', 'jaune', 'blanc', 'violet', 'rouge'],
    only: 'dragon',
    keepTop: true,
    parts: {
      head: ({ c }) => (
        <g>
          <path d="M62 50 Q100 72 138 50" stroke="#5C9E3B" strokeWidth="3" fill="none" strokeLinecap="round" />
          {[
            [64, 52],
            [82, 60],
            [100, 63],
            [118, 60],
            [136, 52],
          ].map(([x, y]) => (
            <g key={x}>
              <circle cx={x} cy={y - 4} r="4" fill={c} />
              <circle cx={x + 4} cy={y} r="4" fill={c} />
              <circle cx={x} cy={y + 4} r="4" fill={c} />
              <circle cx={x - 4} cy={y} r="4" fill={c} />
              <circle cx={x} cy={y} r="2.6" fill={GOLD} />
            </g>
          ))}
        </g>
      ),
    },
  },
  {
    id: 'treasuretiara',
    name: 'le diadème de trésor',
    g: 'm',
    slot: 'head',
    price: 18,
    colors: ['dore', 'argent', 'rose'],
    only: 'dragon',
    keepTop: true,
    parts: {
      head: ({ c }) => (
        <g>
          <path d="M70 66 Q100 56 130 66 L128 72 Q100 64 72 72 Z" fill={c} stroke={edge(c)} strokeWidth="2" strokeLinejoin="round" />
          <path d="M100 60 L107 52 L100 44 L93 52 Z" fill="#E8505B" stroke="#B83A45" strokeWidth="1.5" strokeLinejoin="round" />
          <circle cx="83" cy="65" r="3.5" fill="#2E86DE" />
          <circle cx="117" cy="65" r="3.5" fill="#2FA36B" />
          <circle cx="98" cy="50" r="1.4" fill="#fff" />
        </g>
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
  {
    id: 'treasuremonocle',
    name: 'le monocle du trésor',
    g: 'm',
    slot: 'eyes',
    price: 15,
    colors: ['dore', 'argent', 'noir'],
    only: 'dragon',
    parts: {
      eyes: ({ c }) => (
        <g>
          <circle cx="126" cy="96" r="24" fill="rgba(255,255,255,0.18)" stroke={c} strokeWidth="5" />
          <path d="M148 106 Q156 130 146 150" stroke={c} strokeWidth="2.5" fill="none" strokeLinecap="round" />
          <circle cx="146" cy="152" r="4" fill={c} stroke={edge(c)} strokeWidth="1.5" />
          <path d="M112 84 Q116 80 121 79" stroke="#fff" strokeWidth="3" strokeLinecap="round" fill="none" />
        </g>
      ),
    },
  },
  {
    id: 'forgeglasses',
    name: 'les lunettes de forgeron',
    g: 'fp',
    slot: 'eyes',
    price: 15,
    colors: ['vert', 'bleu', 'violet', 'rouge'],
    only: 'dragon',
    parts: {
      eyes: ({ c }) => (
        <g>
          <path d="M98 94 Q100 90 102 94" stroke="#5A5D70" strokeWidth="4" fill="none" strokeLinecap="round" />
          {pair(
            <g>
              <circle cx="74" cy="96" r="24" fill={c} opacity="0.35" stroke="#5A5D70" strokeWidth="5" />
              <path d="M50 88 L40 84 L40 108 L50 104" fill="#5A5D70" />
              <path d="M62 86 Q66 82 71 81" stroke="#fff" strokeWidth="3" strokeLinecap="round" fill="none" />
            </g>,
          )}
        </g>
      ),
    },
  },
  {
    id: 'treasurenecklace',
    name: 'le collier de trésor',
    g: 'm',
    slot: 'neck',
    price: 15,
    colors: ['rouge', 'vert', 'bleu', 'violet'],
    only: 'dragon',
    parts: {
      neck: ({ c }) => (
        <g>
          <path d="M60 128 Q100 150 140 128" stroke="#D49B1E" strokeWidth="3" fill="none" />
          <g fill={GOLD} stroke="#D49B1E" strokeWidth="1.5">
            <circle cx="70" cy="135" r="5" />
            <circle cx="84" cy="141" r="5" />
            <circle cx="116" cy="141" r="5" />
            <circle cx="130" cy="135" r="5" />
          </g>
          <path d="M100 138 L110 148 L100 162 L90 148 Z" fill={c} stroke={edge(c)} strokeWidth="2" strokeLinejoin="round" />
          <path d="M96 146 L99 142" stroke="#fff" strokeWidth="2" strokeLinecap="round" />
        </g>
      ),
    },
  },
  {
    id: 'eggpendant',
    name: 'le pendentif œuf',
    g: 'm',
    slot: 'neck',
    price: 15,
    colors: ['vert', 'rose', 'ciel', 'jaune', 'violet'],
    only: 'dragon',
    parts: {
      neck: ({ c }) => (
        <g>
          <path d="M66 128 Q100 148 134 128" stroke="#8D6E63" strokeWidth="2.5" fill="none" />
          <ellipse cx="100" cy="153" rx="10" ry="13" fill={c} stroke={edge(c)} strokeWidth="2" />
          <g fill={shade(c, -0.18)}>
            <circle cx="96" cy="148" r="2.5" />
            <circle cx="104" cy="156" r="2" />
            <circle cx="97" cy="160" r="1.6" />
          </g>
          <path d="M95 146 Q96 143 99 142" stroke="#fff" strokeWidth="2" fill="none" strokeLinecap="round" />
        </g>
      ),
    },
  },
  {
    id: 'pilotscarf',
    name: 'l’écharpe de pilote',
    g: 'f',
    slot: 'neck',
    price: 15,
    colors: ['blanc', 'rouge', 'jaune', 'ciel'],
    only: 'dragon',
    parts: {
      neck: ({ c }) => (
        <g>
          <path d="M58 124 Q100 146 142 124 L144 134 Q100 158 56 134 Z" fill={c} stroke={edge(c)} strokeWidth="2" strokeLinejoin="round" />
          <path d="M132 134 Q160 132 178 120 Q172 132 180 140 Q160 146 136 144 Z" fill={c} stroke={edge(c)} strokeWidth="2" strokeLinejoin="round" />
          <path d="M150 138 L172 130" stroke={shade(c, -0.15)} strokeWidth="2" strokeLinecap="round" />
        </g>
      ),
    },
  },
  {
    id: 'forgeapron',
    name: 'le tablier de forgeron',
    g: 'm',
    slot: 'body',
    price: 18,
    colors: ['marron', 'noir', 'rouge', 'vert'],
    only: 'dragon',
    parts: {
      body: ({ c }) => (
        <g>
          <path d="M80 132 L76 126 M120 132 L124 126" stroke={shade(c, -0.25)} strokeWidth="4" strokeLinecap="round" />
          <path d="M78 132 H122 L124 156 Q140 160 138 196 Q100 212 62 196 Q60 160 76 156 Z" fill={c} />
          <path d="M60 160 Q100 168 140 160" stroke={shade(c, -0.25)} strokeWidth="4" fill="none" />
          <rect x="86" y="170" width="28" height="18" rx="4" fill={shade(c, -0.15)} />
          <path d="M100 174 Q93 180 100 186 Q107 180 100 174 Z" fill="#F39C4A" />
        </g>
      ),
    },
  },
  {
    id: 'treasurebelt',
    name: 'la ceinture à trésor',
    g: 'f',
    slot: 'body',
    price: 18,
    colors: ['marron', 'rouge', 'bleu', 'violet'],
    only: 'dragon',
    parts: {
      body: ({ c, clip }) => (
        <g>
          <g clipPath={clip}>
            <path d="M30 172 Q100 186 170 172 L170 184 Q100 198 30 184 Z" fill={c} />
          </g>
          <rect x="90" y="174" width="20" height="16" rx="3" fill="none" stroke={GOLD} strokeWidth="3.5" />
          <path d="M122 180 Q114 186 116 200 Q118 210 130 210 Q142 210 144 198 Q146 186 136 180 Z" fill={shade(c, 0.25)} stroke={edge(c)} strokeWidth="2" />
          <path d="M122 182 Q130 186 136 182" stroke={GOLD} strokeWidth="3" fill="none" strokeLinecap="round" />
          <circle cx="126" cy="178" r="3" fill="#E8505B" />
          <circle cx="133" cy="177" r="3" fill="#2FA36B" />
        </g>
      ),
    },
  },
  {
    id: 'flightharness',
    name: 'le harnais de vol',
    g: 'm',
    slot: 'body',
    price: 18,
    colors: ['rouge', 'bleu', 'orange', 'vert', 'noir'],
    only: 'dragon',
    parts: {
      body: ({ c, clip }) => (
        <g>
          <g clipPath={clip} stroke={c} strokeWidth="8" strokeLinecap="round" fill="none">
            <path d="M48 130 L140 200" />
            <path d="M152 130 L60 200" />
          </g>
          <circle cx="100" cy="166" r="11" fill={GOLD} stroke="#D49B1E" strokeWidth="2" />
          <circle cx="100" cy="166" r="5" fill="#fff" />
        </g>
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
    id: 'anklets',
    name: 'les bracelets de chevilles',
    g: 'mp',
    slot: 'feet',
    price: 15,
    colors: ['dore', 'argent', 'rose', 'ciel'],
    only: 'dragon',
    parts: {
      feet: ({ c }) =>
        pair(
          <g>
            <path d="M61 204 Q74 210 87 204" stroke={c} strokeWidth="5" fill="none" strokeLinecap="round" />
            <circle cx="74" cy="208" r="3.5" fill="#E8505B" stroke={edge(c)} strokeWidth="1.5" />
          </g>,
        ),
    },
  },
  {
    id: 'lavaboots',
    name: 'les bottes volcan',
    g: 'fp',
    slot: 'feet',
    price: 18,
    colors: ['noir', 'marron', 'violet', 'rouge'],
    only: 'dragon',
    parts: {
      feet: ({ c }) =>
        pair(
          <g>
            <path d="M60 196 H88 V212 Q90 222 80 223 H60 Q54 222 56 214 Z" fill={c} stroke={edge(c)} strokeWidth="2" strokeLinejoin="round" />
            <path d="M60 200 Q66 192 70 200 Q74 190 78 200 Q82 192 88 200 L88 204 H60 Z" fill="#F39C4A" />
            <path d="M64 200 Q66 196 68 200 M74 200 Q75 196 77 200" stroke={GOLD} strokeWidth="2" fill="none" strokeLinecap="round" />
          </g>,
        ),
    },
  },
  {
    id: 'taillantern',
    name: 'la lanterne de queue',
    g: 'f',
    slot: 'back',
    price: 18,
    colors: ['rouge', 'vert', 'bleu', 'violet', 'dore'],
    only: 'dragon',
    parts: {
      feet: ({ c }) => (
        <g>
          <path d="M175 198 L178 208" stroke="#5A5D70" strokeWidth="2.5" strokeLinecap="round" />
          <rect x="170" y="208" width="16" height="4" rx="2" fill={c} />
          <rect x="171" y="211" width="14" height="14" rx="3" fill="#FCE38A" stroke={c} strokeWidth="2.5" />
          <path d="M178 214 Q174 219 178 222 Q182 219 178 214 Z" fill="#F39C4A" />
          <rect x="170" y="224" width="16" height="4" rx="2" fill={c} />
        </g>
      ),
    },
  },
  {
    id: 'tailrings',
    name: 'les anneaux de queue',
    g: 'mp',
    slot: 'back',
    price: 15,
    colors: ['dore', 'argent', 'rose', 'violet', 'ciel'],
    only: 'dragon',
    parts: {
      feet: ({ c }) => (
        <g fill={c} stroke={edge(c)} strokeWidth="1.5">
          <rect x="149" y="197" width="7" height="19" rx="3" transform="rotate(-12 152 206)" />
          <rect x="166" y="191" width="7" height="19" rx="3" transform="rotate(-38 169 200)" />
          <circle cx="170" cy="201" r="2.2" fill="#E8505B" stroke="none" />
        </g>
      ),
    },
  },
  {
    id: 'treasuresack',
    name: 'le sac à trésor',
    g: 'm',
    slot: 'back',
    price: 18,
    colors: ['marron', 'rouge', 'bleu', 'vert'],
    only: 'dragon',
    parts: {
      back: ({ c }) => (
        <g>
          <path d="M140 86 Q130 60 148 50 Q170 42 178 64 Q184 86 160 96 Z" fill={c} />
          <path d="M146 54 Q160 44 172 52" stroke={shade(c, -0.25)} strokeWidth="4" fill="none" strokeLinecap="round" />
          <circle cx="152" cy="46" r="5" fill={GOLD} stroke="#D49B1E" strokeWidth="1.5" />
          <circle cx="164" cy="43" r="5" fill={GOLD} stroke="#D49B1E" strokeWidth="1.5" />
          <path d="M156 40 L161 34 L166 40 L161 46 Z" fill="#E8505B" />
        </g>
      ),
      body: ({ c, clip }) => (
        <g clipPath={clip}>
          <path d="M156 96 Q120 150 60 196" stroke={shade(c, -0.2)} strokeWidth="7" fill="none" />
        </g>
      ),
    },
  },
]
