import type { JSX } from 'react'
import { coatPanels, edge, GOLD, pair, scallops, shade, star, type Item } from '../wardrobeKit'

/** Petite fleur à cinq pétales (queue fleurie). */
const flower = (x: number, y: number, r: number, c: string): JSX.Element => (
  <g>
    {Array.from({ length: 5 }, (_, i) => {
      const a = (Math.PI * 2 * i) / 5 - Math.PI / 2
      return <circle key={i} cx={(x + r * Math.cos(a)).toFixed(1)} cy={(y + r * Math.sin(a)).toFixed(1)} r={r * 0.75} fill={c} stroke={edge(c)} strokeWidth="1.5" />
    })}
    <circle cx={x} cy={y} r={r * 0.6} fill={GOLD} />
  </g>
)

/** Feuille en amande, pointe vers le haut, tournée de `a` degrés autour de (x, y). */
const leaf = (x: number, y: number, a: number, fill: string, vein: string): JSX.Element => (
  <g transform={`rotate(${a} ${x} ${y})`}>
    <path d={`M${x} ${y - 14} Q${x + 9} ${y} ${x} ${y + 12} Q${x - 9} ${y} ${x} ${y - 14} Z`} fill={fill} />
    <path d={`M${x} ${y - 8} V${y + 10}`} stroke={vein} strokeWidth="1.5" strokeLinecap="round" />
  </g>
)

/**
 * Objets réservés à la renarde (`only: 'fox'`) : ils ne s'affichent au vestiaire et ne
 * sortent des coffres que pour ce compagnon. Dessins dans le repère 200 × 230 de
 * Plume ; repères propres au compagnon dans components/ et DESIGN.md.
 * Ne jamais renommer un `id` (il est dans la sauvegarde).
 *
 * Repères de la renarde (components/Fox.tsx) : oreilles pointues vers (46, 26) et
 * (154, 26), base des oreilles vers x 54–88 et 112–146 ; museau et nez vers (100, 110) ;
 * pattes sombres en (74, 212) et (126, 212) ; queue à droite, bout crème vers (182, 146),
 * milieu de la queue vers (174, 180). Les objets de queue se dessinent dans le calque `feet`.
 * Thèmes : la forêt d'automne (feuilles, glands, baies, champignons) et la renarde
 * rusée, petite détective (loupe, chapeau, imperméable).
 */
export const FOX_ITEMS: Item[] = [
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
  // ─── Objets de renarde : la forêt d'automne et la petite détective ───
  // Tête
  {
    id: 'foxLeafcrown',
    name: 'la couronne de feuilles',
    g: 'f',
    slot: 'head',
    price: 15,
    colors: ['rouge', 'dore', 'jaune', 'vert', 'orange'],
    only: 'fox',
    parts: {
      head: ({ c }) => (
        <g>
          <path d="M58 70 Q100 48 142 70" stroke={shade(c, -0.4)} strokeWidth="4" fill="none" strokeLinecap="round" />
          {leaf(64, 60, -55, shade(c, -0.12), shade(c, -0.35))}
          {leaf(136, 60, 55, shade(c, -0.12), shade(c, -0.35))}
          {leaf(80, 50, -28, c, shade(c, -0.3))}
          {leaf(120, 50, 28, c, shade(c, -0.3))}
          {leaf(100, 44, 0, shade(c, 0.15), shade(c, -0.3))}
          <circle cx="90" cy="60" r="4.5" fill="#E8505B" />
          <circle cx="110" cy="60" r="4.5" fill="#E8505B" />
        </g>
      ),
    },
  },
  {
    id: 'foxDeerstalker',
    name: 'le chapeau de détective',
    g: 'm',
    slot: 'head',
    price: 18,
    colors: ['marron', 'vert', 'marine', 'rouge', 'violet'],
    only: 'fox',
    parts: {
      head: ({ c }) => (
        <g>
          <path d="M60 66 Q60 28 100 26 Q140 28 140 66 Z" fill={c} />
          <path d="M80 34 V64 M100 28 V64 M120 34 V64 M64 48 H136" stroke={shade(c, -0.15)} strokeWidth="3" strokeLinecap="round" />
          <path d="M66 64 Q100 82 134 64 Q100 70 66 64 Z" fill={shade(c, -0.25)} />
          <path d="M100 26 Q90 18 86 22 Q88 28 100 26 Q110 18 114 22 Q112 28 100 26 Z" fill={shade(c, -0.3)} />
          <circle cx="100" cy="26" r="3.5" fill={shade(c, -0.35)} />
        </g>
      ),
    },
  },
  {
    id: 'foxEarmuffs',
    name: 'les cache-oreilles',
    g: 'mp',
    slot: 'head',
    price: 15,
    colors: ['rose', 'blanc', 'ciel', 'violet', 'rouge'],
    only: 'fox',
    parts: {
      head: ({ c }) => (
        <g>
          <path d="M60 40 Q100 -2 140 40" stroke={shade(c, -0.3)} strokeWidth="7" fill="none" strokeLinecap="round" />
          {pair(
            <g>
              <circle cx="58" cy="46" r="17" fill={c} stroke={edge(c)} strokeWidth="2" />
              <circle cx="53" cy="41" r="6" fill={shade(c, 0.5)} />
            </g>,
          )}
        </g>
      ),
    },
  },
  {
    id: 'foxAcorncap',
    name: 'le chapeau gland',
    g: 'm',
    slot: 'head',
    price: 15,
    colors: ['marron', 'dore', 'vert', 'rouge'],
    only: 'fox',
    parts: {
      head: ({ c }) => (
        <g>
          <path d="M100 30 Q102 16 112 10" stroke={shade(c, -0.4)} strokeWidth="6" fill="none" strokeLinecap="round" />
          <path d="M56 66 Q56 30 100 28 Q144 30 144 66 Q100 76 56 66 Z" fill={c} />
          <g stroke={shade(c, -0.25)} strokeWidth="3" fill="none" strokeLinecap="round">
            <path d={scallops(76, 124, 40, 4, 7)} />
            <path d={scallops(62, 138, 54, 6, 7)} />
          </g>
        </g>
      ),
    },
  },
  {
    id: 'foxHeadlamp',
    name: 'la lampe frontale',
    g: 'f',
    slot: 'head',
    price: 18,
    colors: ['rouge', 'jaune', 'bleu', 'vert'],
    only: 'fox',
    parts: {
      head: ({ c }) => (
        <g>
          <path d="M100 38 V28 M86 42 L78 34 M114 42 L122 34" stroke={GOLD} strokeWidth="4" strokeLinecap="round" />
          <path d="M54 70 Q100 54 146 70" stroke={shade(c, -0.2)} strokeWidth="9" fill="none" strokeLinecap="round" />
          <rect x="84" y="46" width="32" height="24" rx="8" fill={c} stroke={edge(c)} strokeWidth="2" />
          <circle cx="100" cy="58" r="8" fill="#FFF6C8" stroke={shade(c, -0.3)} strokeWidth="2.5" />
        </g>
      ),
    },
  },
  // Yeux et visage
  {
    id: 'foxMushroomglasses',
    name: 'les lunettes champignons',
    g: 'fp',
    slot: 'eyes',
    price: 15,
    colors: ['rouge', 'orange', 'violet', 'marron'],
    only: 'fox',
    parts: {
      eyes: ({ c }) => (
        <g>
          <path d="M97 92 Q100 88 103 92" stroke="#8D6E63" strokeWidth="5" fill="none" strokeLinecap="round" />
          {pair(
            <g>
              <circle cx="74" cy="96" r="25" fill="rgba(255,255,255,0.18)" stroke="#8D6E63" strokeWidth="5" />
              <path d="M50 78 Q52 58 74 58 Q96 58 98 78 Q74 72 50 78 Z" fill={c} stroke={edge(c)} strokeWidth="2" strokeLinejoin="round" />
              <circle cx="64" cy="68" r="3" fill="#fff" />
              <circle cx="80" cy="65" r="2.5" fill="#fff" />
            </g>,
          )}
        </g>
      ),
    },
  },
  {
    id: 'foxMagnifier',
    name: 'la loupe',
    g: 'f',
    slot: 'eyes',
    price: 15,
    colors: ['dore', 'argent', 'rouge', 'noir'],
    only: 'fox',
    parts: {
      eyes: ({ c }) => (
        <g>
          <path d="M146 118 L166 142" stroke="#8D6E63" strokeWidth="10" strokeLinecap="round" />
          <circle cx="126" cy="96" r="29" fill="rgba(255,255,255,0.18)" stroke={c} strokeWidth="7" />
          <path d="M108 84 Q114 74 124 72" stroke="#fff" strokeWidth="4" fill="none" strokeLinecap="round" opacity="0.7" />
        </g>
      ),
    },
  },
  {
    id: 'foxMoonglasses',
    name: 'les lunettes de lune',
    g: 'fp',
    slot: 'eyes',
    price: 15,
    colors: ['marine', 'violet', 'noir', 'bleu'],
    only: 'fox',
    parts: {
      eyes: ({ c }) => (
        <g>
          <path d="M97 92 Q100 88 103 92" stroke={c} strokeWidth="5" fill="none" strokeLinecap="round" />
          {pair(
            <g>
              <circle cx="74" cy="96" r="25" fill="rgba(255,255,255,0.18)" stroke={c} strokeWidth="5" />
              <path d="M44 74 A12 12 0 1 0 58 62 A9 9 0 1 1 44 74 Z" fill={GOLD} />
            </g>,
          )}
        </g>
      ),
    },
  },
  {
    id: 'foxLeafglasses',
    name: 'les lunettes feuilles',
    g: 'fp',
    slot: 'eyes',
    price: 15,
    colors: ['vert', 'orange', 'rouge', 'dore', 'jaune'],
    only: 'fox',
    parts: {
      eyes: ({ c }) =>
        pair(
          <g>
            <path d="M42 108 L32 118" stroke={shade(c, -0.25)} strokeWidth="4" strokeLinecap="round" />
            <path d="M42 108 Q42 72 82 70 Q102 72 100 96 Q98 124 60 122 Q44 120 42 108 Z" fill="rgba(255,255,255,0.18)" stroke={c} strokeWidth="5" strokeLinejoin="round" />
          </g>,
        ),
    },
  },
  // Cou
  {
    id: 'foxFurruff',
    name: 'la collerette de fourrure',
    g: 'f',
    slot: 'neck',
    price: 15,
    colors: ['rose', 'blanc', 'ciel', 'marron', 'jaune'],
    only: 'fox',
    parts: {
      neck: ({ c }) => (
        <g>
          <path d={`M42 126 Q100 148 158 126 L158 136 ${scallops(158, 42, 140, 6, 16).replace(/^M[\d.]+ [\d.]+/, '')} Z`} fill={c} stroke={edge(c)} strokeWidth="2" strokeLinejoin="round" />
          <path d={scallops(66, 134, 138, 4, 6)} stroke={shade(c, 0.45)} strokeWidth="3" fill="none" strokeLinecap="round" />
        </g>
      ),
    },
  },
  // Habits
  {
    id: 'foxAcornsweater',
    name: 'le pull à gland',
    g: 'm',
    slot: 'body',
    price: 18,
    colors: ['vert', 'jaune', 'ciel', 'rose', 'rouge'],
    only: 'fox',
    parts: {
      body: ({ c, clip }) => (
        <g>
          <g clipPath={clip}>
            <rect x="30" y="118" width="140" height="104" fill={c} />
            <rect x="30" y="198" width="140" height="10" fill={shade(c, -0.2)} />
          </g>
          <path d="M60 124 Q100 140 140 124" stroke={shade(c, -0.2)} strokeWidth="8" fill="none" strokeLinecap="round" />
          <path d="M86 166 Q86 188 100 192 Q114 188 114 166 Z" fill="#C98B4E" />
          <path d="M82 168 Q82 152 100 152 Q118 152 118 168 Z" fill="#8D5A34" />
          <path d="M100 152 V146" stroke="#8D5A34" strokeWidth="4" strokeLinecap="round" />
        </g>
      ),
    },
  },
  {
    id: 'foxLeafcoat',
    name: 'le manteau de feuilles',
    g: 'm',
    slot: 'body',
    price: 20,
    colors: ['vert', 'rouge', 'dore', 'marron', 'orange'],
    only: 'fox',
    parts: {
      body: ({ c, clip }) => (
        <g>
          <g clipPath={clip}>
            <rect x="30" y="118" width="140" height="104" fill={c} />
            <g stroke={shade(c, -0.25)} strokeWidth="3.5" fill="none" strokeLinecap="round">
              <path d={scallops(30, 170, 146, 7, 12)} />
              <path d={scallops(20, 180, 170, 8, 12)} />
              <path d={scallops(30, 170, 194, 7, 12)} />
            </g>
          </g>
          <circle cx="100" cy="158" r="5" fill={GOLD} />
          <circle cx="100" cy="182" r="5" fill={GOLD} />
        </g>
      ),
    },
  },
  {
    id: 'foxBerryapron',
    name: 'le tablier de cueillette',
    g: 'm',
    slot: 'body',
    price: 20,
    colors: ['blanc', 'jaune', 'ciel', 'vert', 'rose'],
    only: 'fox',
    parts: {
      body: ({ c }) => (
        <g>
          <path d="M72 128 L54 116 M128 128 L146 116" stroke={shade(c, -0.15)} strokeWidth="6" strokeLinecap="round" />
          <path d="M70 124 H130 V190 Q130 206 114 206 H86 Q70 206 70 190 Z" fill={c} stroke={edge(c)} strokeWidth="2" />
          <circle cx="90" cy="168" r="6" fill="#E8505B" />
          <circle cx="102" cy="164" r="6" fill="#3D3F8F" />
          <circle cx="112" cy="169" r="6" fill="#E8505B" />
          <rect x="80" y="168" width="40" height="24" rx="8" fill={shade(c, -0.12)} stroke={edge(c)} strokeWidth="2" />
        </g>
      ),
    },
  },
  {
    id: 'foxExplorervest',
    name: 'le gilet d’exploratrice',
    g: 'm',
    slot: 'body',
    price: 20,
    colors: ['vert', 'marron', 'bleu', 'rouge'],
    only: 'fox',
    parts: {
      body: ({ c }) => (
        <g>
          {coatPanels(c, shade(c, -0.25))}
          {pair(
            <g>
              <rect x="50" y="156" width="22" height="20" rx="5" fill={shade(c, -0.15)} />
              <path d="M50 162 H72" stroke={shade(c, -0.3)} strokeWidth="3" />
              <circle cx="61" cy="165" r="2.5" fill={GOLD} />
            </g>,
          )}
        </g>
      ),
    },
  },
  {
    id: 'foxTrenchcoat',
    name: 'l’imperméable de détective',
    g: 'm',
    slot: 'body',
    price: 20,
    colors: ['dore', 'marron', 'marine', 'noir'],
    only: 'fox',
    parts: {
      body: ({ c, clip }) => (
        <g>
          <g clipPath={clip}>
            <rect x="30" y="118" width="140" height="104" fill={c} />
            <rect x="30" y="172" width="140" height="11" fill={shade(c, -0.25)} />
          </g>
          <path d="M100 136 V222" stroke={shade(c, -0.25)} strokeWidth="3" />
          <path d="M72 128 L100 150 L86 160 Z M128 128 L100 150 L114 160 Z" fill={shade(c, -0.15)} />
          <rect x="91" y="170" width="18" height="15" rx="3" fill="none" stroke={GOLD} strokeWidth="3.5" />
          <circle cx="90" cy="198" r="3.5" fill={shade(c, -0.35)} />
          <circle cx="110" cy="198" r="3.5" fill={shade(c, -0.35)} />
        </g>
      ),
    },
  },
  // Pattes
  {
    id: 'foxsocks',
    name: 'les chaussettes de renarde',
    g: 'fp',
    slot: 'feet',
    price: 15,
    colors: ['noir', 'rouge', 'rose', 'vert', 'violet'],
    only: 'fox',
    parts: {
      feet: ({ c }) =>
        pair(
          <g>
            <path d="M60 188 H88 V210 Q88 220 76 220 H66 Q58 220 58 212 Z" fill={c} stroke={edge(c)} strokeWidth="2" strokeLinejoin="round" />
            <rect x="58" y="184" width="32" height="10" rx="5" fill={shade(c, 0.35)} />
          </g>,
        ),
    },
  },
  {
    id: 'foxSnowshoes',
    name: 'les raquettes',
    g: 'fp',
    slot: 'feet',
    price: 18,
    colors: ['marron', 'rouge', 'bleu', 'vert'],
    only: 'fox',
    parts: {
      feet: ({ c }) =>
        pair(
          <g>
            <path d="M54 218 H94 M64 209 V227 M74 207 V229 M84 209 V227" stroke="#D9C7A8" strokeWidth="2.5" strokeLinecap="round" />
            <ellipse cx="74" cy="218" rx="22" ry="11" fill="none" stroke={c} strokeWidth="5" />
          </g>,
        ),
    },
  },
  {
    id: 'foxMushroomboots',
    name: 'les bottes champignons',
    g: 'fp',
    slot: 'feet',
    price: 18,
    colors: ['rouge', 'orange', 'violet', 'marron', 'jaune'],
    only: 'fox',
    parts: {
      feet: ({ c }) =>
        pair(
          <g>
            <rect x="60" y="196" width="30" height="24" rx="9" fill="#FFF3E2" stroke="#E7D9C2" strokeWidth="2" />
            <path d="M52 202 Q54 180 75 180 Q96 180 98 202 Q75 196 52 202 Z" fill={c} stroke={edge(c)} strokeWidth="2" strokeLinejoin="round" />
            <circle cx="66" cy="190" r="3.5" fill="#fff" />
            <circle cx="78" cy="186" r="3" fill="#fff" />
            <circle cx="88" cy="193" r="2.5" fill="#fff" />
          </g>,
        ),
    },
  },
  {
    id: 'foxSlippers',
    name: 'les chaussons de laine',
    g: 'mp',
    slot: 'feet',
    price: 15,
    colors: ['rose', 'blanc', 'ciel', 'violet'],
    only: 'fox',
    parts: {
      feet: ({ c }) =>
        pair(
          <g>
            <path d="M56 218 Q56 198 74 198 Q92 198 92 218 Z" fill={c} stroke={edge(c)} strokeWidth="2" strokeLinejoin="round" />
            <path d="M60 206 Q74 200 88 206" stroke={shade(c, -0.15)} strokeWidth="3" fill="none" strokeLinecap="round" />
            <circle cx="74" cy="198" r="6" fill={shade(c, 0.5)} stroke={edge(c)} strokeWidth="1.5" />
          </g>,
        ),
    },
  },
  {
    id: 'foxStarclips',
    name: 'les barrettes étoiles',
    g: 'fp',
    slot: 'back',
    price: 15,
    colors: ['jaune', 'blanc', 'rose', 'ciel', 'violet'],
    only: 'fox',
    parts: {
      feet: ({ c }) => (
        <g>
          <path d="M164 176 H184 M150 198 H166" stroke={shade(c, -0.35)} strokeWidth="4" strokeLinecap="round" />
          {star(174, 176, 11, c, { stroke: edge(c), strokeWidth: 2 })}
          {star(158, 198, 8, c, { stroke: edge(c), strokeWidth: 2 })}
        </g>
      ),
    },
  },
  {
    id: 'foxTailbell',
    name: 'le grelot de queue',
    g: 'm',
    slot: 'back',
    price: 15,
    colors: ['rouge', 'bleu', 'vert', 'violet'],
    only: 'fox',
    parts: {
      feet: ({ c }) => (
        <g>
          <path d="M160 178 Q174 186 190 180" stroke={c} strokeWidth="7" fill="none" strokeLinecap="round" />
          <path d="M176 186 V190" stroke={shade(c, -0.3)} strokeWidth="3" />
          <circle cx="176" cy="198" r="9" fill={GOLD} stroke="#D9A82A" strokeWidth="2" />
          <path d="M170 200 H182" stroke="#B5852A" strokeWidth="2.5" strokeLinecap="round" />
          <circle cx="173" cy="194" r="2.5" fill="#fff" opacity="0.7" />
        </g>
      ),
    },
  },
  {
    id: 'foxTailflowers',
    name: 'les fleurs de queue',
    g: 'fp',
    slot: 'back',
    price: 18,
    colors: ['rose', 'blanc', 'jaune', 'violet', 'ciel'],
    only: 'fox',
    parts: {
      feet: ({ c }) => (
        <g>
          {flower(186, 170, 7, c)}
          {flower(186, 190, 5, shade(c, -0.1))}
          {flower(170, 200, 6, c)}
        </g>
      ),
    },
  },
  {
    id: 'foxBerrybasket',
    name: 'le panier de baies',
    g: 'm',
    slot: 'back',
    price: 18,
    colors: ['marron', 'dore', 'rouge', 'vert'],
    only: 'fox',
    parts: {
      back: ({ c }) => (
        <g>
          <path d="M152 86 Q174 50 196 86" stroke={shade(c, -0.3)} strokeWidth="5" fill="none" strokeLinecap="round" />
          <circle cx="164" cy="84" r="7" fill="#E8505B" />
          <circle cx="176" cy="80" r="7" fill="#3D3F8F" />
          <circle cx="188" cy="85" r="7" fill="#E8505B" />
          <path d="M148 86 H200 L194 120 Q174 126 154 120 Z" fill={c} />
          <path d="M151 98 H197 M153 110 H195" stroke={shade(c, -0.25)} strokeWidth="3" />
        </g>
      ),
      body: ({ c }) => <path d="M64 196 Q120 176 156 112" stroke={shade(c, -0.3)} strokeWidth="7" fill="none" strokeLinecap="round" />,
    },
  },
]
