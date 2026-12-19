import { edge, GOLD, pair, shade, star, type Item } from '../wardrobeKit'

/**
 * Objets réservés au lapin (`only: 'rabbit'`) : ils ne s'affichent au vestiaire et ne
 * sortent des coffres que pour Caramel. Thème : le potager (carottes, chou, trèfles,
 * pâquerettes), le terrier, les bonds et les œufs de Pâques.
 * Repères (components/Rabbit.tsx) : oreille gauche de (74, 70) à la pointe (66, 4),
 * large de 62 à 88 vers y 36 (la droite est son reflet) ; pieds (72, 212) et (128, 212),
 * crème `#FFF6EA` à coussinet rose `#F4A6B8` (mêmes teintes dans toutes les couleurs) ;
 * queue pompon (154, 196), rayon 15.
 * Ids préfixés par « rabbit » (uniques tous compagnons confondus). Ne jamais renommer un `id` (il est dans la sauvegarde).
 */

const CARROT = '#F39C4A'
const LEAF = '#5C9E3B'
const FOOT = '#FFF6EA'
const PAD = '#F4A6B8'

/** Petite carotte debout, pointe en bas, fanes en haut (centre du haut en x, y). */
const carrot = (x: number, y: number, s = 1, fill = CARROT) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <path d="M-2 0 Q-8 -12 -4 -14 Q0 -8 0 0 Q2 -10 8 -12 Q8 -4 2 0 Z" fill={LEAF} />
    <path d="M-9 2 Q0 -2 9 2 L1 30 Q0 32 -1 30 Z" fill={fill} />
    <path d="M-6 9 H-1 M2 15 H6 M-4 21 H0" stroke={shade(fill, -0.25)} strokeWidth="2" strokeLinecap="round" />
  </g>
)

/** Pâquerette (pétales de la couleur choisie, cœur doré). */
const daisy = (x: number, y: number, r: number, c: string) => (
  <g>
    {Array.from({ length: 6 }, (_, i) => (
      <ellipse key={i} cx={x} cy={y - r * 0.62} rx={r * 0.34} ry={r * 0.55} fill={c} stroke={edge(c)} strokeWidth="1" transform={`rotate(${i * 60} ${x} ${y})`} />
    ))}
    <circle cx={x} cy={y} r={r * 0.36} fill={c === '#F7D038' ? '#E07A5F' : GOLD} />
  </g>
)

/** Trèfle à quatre feuilles. */
const clover = (x: number, y: number, r: number, c: string) => (
  <g>
    {[45, 135, 225, 315].map((a) => (
      <circle key={a} cx={x + r * Math.cos((a * Math.PI) / 180)} cy={y + r * Math.sin((a * Math.PI) / 180)} r={r} fill={c} stroke={edge(c)} strokeWidth="1" />
    ))}
    <circle cx={x} cy={y} r={r * 0.5} fill={shade(c, -0.2)} />
  </g>
)

/** Contour d'un trèfle à quatre feuilles autour de (cx, cy) : lobes en diagonale. */
function cloverOutline(cx: number, cy: number, d: number, r: number) {
  const n = d + Math.sqrt(r * r - d * d) // distance des creux au centre
  const f = (v: number) => v.toFixed(1)
  return (
    `M${f(cx)} ${f(cy - n)} A${r} ${r} 0 1 1 ${f(cx + n)} ${f(cy)} A${r} ${r} 0 1 1 ${f(cx)} ${f(cy + n)} ` +
    `A${r} ${r} 0 1 1 ${f(cx - n)} ${f(cy)} A${r} ${r} 0 1 1 ${f(cx)} ${f(cy - n)} Z`
  )
}

/** Le pied du lapin, redessiné par-dessus un objet qui doit passer dessous (raquette). */
const foot = <g><ellipse cx="72" cy="212" rx="19" ry="9" fill={FOOT} /><ellipse cx="68" cy="212" rx="6" ry="4" fill={PAD} /></g>

export const RABBIT_ITEMS: Item[] = [
  // ─── Sur les oreilles et la tête ───
  {
    id: 'rabbitEarsocks',
    name: 'les chaussettes d’oreilles',
    g: 'fp',
    slot: 'head',
    price: 15,
    colors: ['rouge', 'bleu', 'vert', 'rose', 'violet'],
    only: 'rabbit',
    parts: {
      head: ({ c }) =>
        pair(
          <g>
            <path d="M59 40 Q51 18 63 5 Q82 -2 90 40 Q74 45 59 40 Z" fill={c} stroke={edge(c)} strokeWidth="2" strokeLinejoin="round" />
            <path d="M57 28 Q72 32 87 27 M58 16 Q70 19 83 14" stroke="#fff" strokeWidth="4" fill="none" strokeLinecap="round" />
            <path d="M60 41 Q75 46 89 41" stroke={shade(c, -0.25)} strokeWidth="6" fill="none" strokeLinecap="round" />
            <circle cx="68" cy="6" r="6" fill="#fff" stroke="#E7DCCB" strokeWidth="1.5" />
          </g>,
        ),
    },
  },
  {
    id: 'rabbitEarbows',
    name: 'les nœuds d’oreilles',
    g: 'mp',
    slot: 'head',
    price: 15,
    colors: ['rose', 'rouge', 'ciel', 'jaune', 'violet'],
    only: 'rabbit',
    parts: {
      head: ({ c }) =>
        pair(
          <g transform="rotate(-12 76 36)">
            <path d="M76 36 L58 26 Q54 36 58 46 Z" fill={c} stroke={edge(c)} strokeWidth="2" strokeLinejoin="round" />
            <path d="M76 36 L94 26 Q98 36 94 46 Z" fill={c} stroke={edge(c)} strokeWidth="2" strokeLinejoin="round" />
            <path d="M74 39 L68 52 M78 39 L84 52" stroke={shade(c, -0.2)} strokeWidth="4" strokeLinecap="round" />
            <circle cx="76" cy="36" r="5" fill={shade(c, -0.2)} />
          </g>,
        ),
    },
  },
  {
    id: 'rabbitDaisycrown',
    name: 'la couronne de pâquerettes',
    g: 'f',
    slot: 'head',
    price: 15,
    colors: ['blanc', 'jaune', 'rose', 'violet', 'ciel'],
    only: 'rabbit',
    parts: {
      head: ({ c }) => (
        <g>
          <path d="M54 72 Q100 40 146 72" stroke={LEAF} strokeWidth="4" fill="none" strokeLinecap="round" />
          {[0, 1 / 6, 2 / 6, 3 / 6, 4 / 6, 5 / 6, 1].map((t, i) => {
            const x = (1 - t) ** 2 * 54 + 2 * t * (1 - t) * 100 + t * t * 146
            const y = (1 - t) ** 2 * 72 + 2 * t * (1 - t) * 40 + t * t * 72
            return <g key={i}>{daisy(x, y, i % 2 ? 9 : 11, c)}</g>
          })}
        </g>
      ),
    },
  },
  {
    id: 'rabbitCarrotband',
    name: 'le serre-tête carotte',
    g: 'm',
    slot: 'head',
    price: 15,
    colors: ['vert', 'rose', 'ciel', 'violet', 'jaune'],
    only: 'rabbit',
    parts: {
      head: ({ c }) => (
        <g>
          <path d="M56 74 Q100 30 144 74" stroke={c} strokeWidth="7" fill="none" strokeLinecap="round" />
          <path d="M60 68 Q100 34 140 68" stroke={shade(c, 0.4)} strokeWidth="2" fill="none" strokeLinecap="round" />
          <g transform="rotate(14 100 50)">{carrot(100, 22, 1.1)}</g>
        </g>
      ),
    },
  },
  {
    id: 'rabbitCabbageleaf',
    name: 'la feuille de chou',
    g: 'f',
    slot: 'head',
    price: 15,
    colors: ['vert', 'violet', 'jaune'],
    only: 'rabbit',
    parts: {
      head: ({ c }) => (
        <g>
          <path
            d="M54 70 Q50 56 60 50 Q62 40 74 40 Q80 30 92 34 Q100 26 108 34 Q120 30 126 40 Q138 40 140 50 Q150 56 146 70 Q124 60 100 62 Q76 60 54 70 Z"
            fill={c}
            stroke={edge(c)}
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <path d="M100 62 V38 M100 56 L78 44 M100 56 L122 44 M100 60 L66 56 M100 60 L134 56" stroke={shade(c, 0.45)} strokeWidth="2.5" fill="none" strokeLinecap="round" />
          <path d="M100 64 Q100 70 104 72" stroke={shade(c, -0.25)} strokeWidth="4" fill="none" strokeLinecap="round" />
        </g>
      ),
    },
  },

  // ─── Lunettes ───
  {
    id: 'rabbitCarrotglasses',
    name: 'les lunettes carottes',
    g: 'fp',
    slot: 'eyes',
    price: 15,
    colors: ['orange', 'jaune', 'rouge', 'violet'],
    only: 'rabbit',
    parts: {
      eyes: ({ c }) => (
        <g>
          <path d="M97 94 Q100 89 103 94" stroke={c} strokeWidth="5" fill="none" strokeLinecap="round" />
          <path d="M50 92 L42 88 M150 92 L158 88" stroke={c} strokeWidth="5" strokeLinecap="round" />
          {[74, 126].map((x) => (
            <g key={x}>
              <circle cx={x} cy="96" r="24" fill="none" stroke={c} strokeWidth="7" />
              <circle cx={x} cy="96" r="27" fill="none" stroke={shade(c, -0.25)} strokeWidth="1.5" />
              <circle cx={x} cy="96" r="21" fill="none" stroke={shade(c, 0.45)} strokeWidth="1.5" strokeDasharray="3 5" />
            </g>
          ))}
        </g>
      ),
    },
  },
  {
    id: 'rabbitCloverglasses',
    name: 'les lunettes trèfles',
    g: 'fp',
    slot: 'eyes',
    price: 15,
    colors: ['vert', 'rose', 'jaune', 'ciel'],
    only: 'rabbit',
    parts: {
      eyes: ({ c }) => (
        <g>
          <path d="M96 86 Q100 82 104 86" stroke={c} strokeWidth="4" fill="none" strokeLinecap="round" />
          {[74, 126].map((x) => (
            <path key={x} d={cloverOutline(x, 96, 8, 13)} fill="#fff" fillOpacity="0.12" stroke={c} strokeWidth="5" strokeLinejoin="round" />
          ))}
          <path d="M144 108 Q150 116 154 116" stroke={shade(c, -0.25)} strokeWidth="3" fill="none" strokeLinecap="round" />
        </g>
      ),
    },
  },
  {
    id: 'rabbitBurrowgoggles',
    name: 'les lunettes de terrier',
    g: 'fp',
    slot: 'eyes',
    price: 18,
    colors: ['marron', 'vert', 'orange', 'bleu'],
    only: 'rabbit',
    parts: {
      eyes: ({ c }) => (
        <g>
          <path d="M40 90 H52 V102 H40 Z M148 90 H160 V102 H148 Z" fill={c} stroke={edge(c)} strokeWidth="1.5" />
          <rect x="94" y="90" width="12" height="10" rx="3" fill={c} stroke={edge(c)} strokeWidth="1.5" />
          {[74, 126].map((x) => (
            <g key={x}>
              <circle cx={x} cy="96" r="24" fill="#BFE3F0" fillOpacity="0.3" stroke="#C9CBD2" strokeWidth="7" />
              <circle cx={x} cy="96" r="27.5" fill="none" stroke="#8E929E" strokeWidth="1.5" />
              <path d={`M${x - 14} 84 Q${x - 8} 78 ${x} 77`} stroke="#fff" strokeWidth="3" fill="none" strokeLinecap="round" opacity="0.8" />
            </g>
          ))}
          <ellipse cx="146" cy="76" rx="5" ry="3" fill="#9A5B2E" opacity="0.5" />
        </g>
      ),
    },
  },
  {
    id: 'rabbitEggglasses',
    name: 'les lunettes œufs de Pâques',
    g: 'fp',
    slot: 'eyes',
    price: 15,
    colors: ['rose', 'jaune', 'ciel', 'violet', 'vert'],
    only: 'rabbit',
    parts: {
      eyes: ({ c }) => (
        <g>
          <path d="M98 92 Q100 88 102 92" stroke={c} strokeWidth="5" fill="none" strokeLinecap="round" />
          {[74, 126].map((x) => (
            <g key={x}>
              <path d={`M${x} 68 Q${x + 26} 70 ${x + 25} 100 Q${x + 23} 124 ${x} 124 Q${x - 23} 124 ${x - 25} 100 Q${x - 26} 70 ${x} 68 Z`} fill="none" stroke={c} strokeWidth="7" />
              {[-60, -20, 20, 60, 120, 160, 200, 240].map((a) => (
                <circle key={a} cx={x + 24 * Math.cos((a * Math.PI) / 180)} cy={97 + 27 * Math.sin((a * Math.PI) / 180)} r="2" fill="#fff" />
              ))}
            </g>
          ))}
        </g>
      ),
    },
  },
  {
    id: 'rabbitSleepmask',
    name: 'le masque de nuit',
    g: 'm',
    slot: 'eyes',
    price: 15,
    colors: ['rose', 'ciel', 'violet', 'marine'],
    only: 'rabbit',
    parts: {
      eyes: ({ c }) => (
        <g>
          <path d="M44 92 Q44 70 72 72 Q100 78 128 72 Q156 70 156 92 Q156 116 128 116 Q100 108 72 116 Q44 116 44 92 Z" fill={c} stroke={edge(c)} strokeWidth="2" />
          {[74, 126].map((x) => (
            <g key={x} stroke="#fff" strokeWidth="3" fill="none" strokeLinecap="round">
              <path d={`M${x - 14} 94 Q${x} 104 ${x + 14} 94`} />
              <path d={`M${x - 9} 100 L${x - 12} 106 M${x} 102 V109 M${x + 9} 100 L${x + 12} 106`} />
            </g>
          ))}
          {star(100, 84, 5, GOLD)}
        </g>
      ),
    },
  },

  // ─── Autour du cou ───
  {
    id: 'rabbitBell',
    name: 'la clochette',
    g: 'f',
    slot: 'neck',
    price: 15,
    colors: ['rouge', 'bleu', 'rose', 'vert', 'violet'],
    only: 'rabbit',
    parts: {
      neck: ({ c }) => (
        <g>
          <path d="M58 130 Q100 150 142 130" stroke={c} strokeWidth="8" fill="none" strokeLinecap="round" />
          <path d="M100 142 Q88 144 88 160 L112 160 Q112 144 100 142 Z" fill={GOLD} stroke="#D9A72E" strokeWidth="2" strokeLinejoin="round" />
          <rect x="85" y="158" width="30" height="5" rx="2.5" fill="#E3AE2B" />
          <circle cx="100" cy="166" r="4" fill="#D9A72E" />
          <path d="M93 150 Q94 146 98 145" stroke="#fff" strokeWidth="2" fill="none" strokeLinecap="round" />
        </g>
      ),
    },
  },
  {
    id: 'rabbitClovernecklace',
    name: 'le collier de trèfles',
    g: 'm',
    slot: 'neck',
    price: 15,
    colors: ['vert', 'rose', 'jaune', 'blanc'],
    only: 'rabbit',
    parts: {
      neck: ({ c }) => (
        <g>
          <path d="M58 130 Q100 158 142 130" stroke={LEAF} strokeWidth="2.5" fill="none" />
          {Array.from({ length: 5 }, (_, i) => {
            const t = i / 4
            return <g key={i}>{clover(64 + 72 * t, 133 + 13 * Math.sin(Math.PI * t), i === 2 ? 5.5 : 4.5, c)}</g>
          })}
        </g>
      ),
    },
  },

  // ─── Habits ───
  {
    id: 'rabbitGardenapron',
    name: 'le tablier de jardinier',
    g: 'm',
    slot: 'body',
    price: 18,
    colors: ['vert', 'bleu', 'rouge', 'marron'],
    only: 'rabbit',
    parts: {
      body: ({ c }) => (
        <g>
          <path d="M74 130 L52 118 M126 130 L148 118" stroke={shade(c, -0.2)} strokeWidth="5" strokeLinecap="round" />
          <path d="M72 128 H128 V150 Q144 152 148 160 L142 204 Q100 216 58 204 L52 160 Q56 152 72 150 Z" fill={c} stroke={edge(c)} strokeWidth="2" strokeLinejoin="round" />
          <path d="M56 156 Q100 162 144 156" stroke={shade(c, -0.2)} strokeWidth="3" fill="none" />
          {carrot(91, 156, 0.8)}
          <rect x="106" y="150" width="5" height="22" rx="2" fill="#8D6E63" />
          <path d="M103 146 Q108 138 114 146 L112 152 H105 Z" fill="#C9CBD2" />
          <rect x="80" y="166" width="40" height="26" rx="4" fill={shade(c, -0.15)} stroke={edge(c)} strokeWidth="2" />
          <path d="M80 172 H120" stroke={shade(c, 0.35)} strokeWidth="2" strokeDasharray="3 3" />
        </g>
      ),
    },
  },
  {
    id: 'rabbitCarrotsweater',
    name: 'le pull carotte',
    g: 'm',
    slot: 'body',
    price: 18,
    colors: ['ciel', 'jaune', 'rose', 'blanc', 'violet'],
    only: 'rabbit',
    parts: {
      body: ({ c, clip }) => (
        <g>
          <g clipPath={clip}>
            <rect x="30" y="112" width="140" height="104" fill={c} />
            <path d="M30 200 H170" stroke={shade(c, -0.15)} strokeWidth="10" />
            <path d="M40 196 V206 M52 196 V206 M64 196 V206 M76 196 V206 M88 196 V206 M100 196 V206 M112 196 V206 M124 196 V206 M136 196 V206 M148 196 V206 M160 196 V206" stroke={shade(c, -0.28)} strokeWidth="2" />
          </g>
          <g transform="rotate(-30 100 168)">{carrot(100, 146, 1.4)}</g>
        </g>
      ),
    },
  },
  {
    id: 'rabbitEggshell',
    name: 'la coquille d’œuf',
    g: 'f',
    slot: 'body',
    price: 20,
    colors: ['blanc', 'rose', 'ciel', 'jaune', 'violet'],
    only: 'rabbit',
    parts: {
      body: ({ c }) => (
        <g>
          <path
            d="M32 164 L42 152 L52 164 L62 150 L72 162 L82 148 L92 160 L102 146 L112 160 L122 148 L132 162 L142 150 L152 162 L162 152 L168 160 Q174 202 140 214 Q100 226 60 214 Q26 202 32 164 Z"
            fill={c}
            stroke={edge(c)}
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <path d="M36 186 L48 178 L60 186 L72 178 L84 186 L96 178 L108 186 L120 178 L132 186 L144 178 L156 186 L166 180" stroke={c === '#FFFFFF' ? '#F28AB2' : shade(c, -0.25)} strokeWidth="4" fill="none" strokeLinejoin="round" />
          {[48, 74, 100, 126, 152].map((x, i) => (
            <circle key={x} cx={x} cy={i % 2 ? 202 : 198} r="4" fill={c === '#FFFFFF' ? '#8FD3F4' : '#fff'} />
          ))}
        </g>
      ),
    },
  },
  {
    id: 'rabbitWatchvest',
    name: 'le gilet à montre',
    g: 'm',
    slot: 'body',
    price: 18,
    colors: ['rouge', 'marine', 'vert', 'violet'],
    only: 'rabbit',
    parts: {
      body: ({ c, clip }) => (
        <g>
          <g clipPath={clip}>
            <path d="M30 120 L86 124 L100 168 L100 200 Q60 206 30 196 Z" fill={c} />
            <path d="M170 120 L114 124 L100 168 L100 200 Q140 206 170 196 Z" fill={shade(c, -0.08)} />
            <path d="M86 124 L100 168 L114 124" stroke={shade(c, -0.3)} strokeWidth="3" fill="none" strokeLinejoin="round" />
          </g>
          <circle cx="100" cy="178" r="3.5" fill={GOLD} />
          <circle cx="100" cy="192" r="3.5" fill={GOLD} />
          <path d="M100 178 Q110 186 120 176" stroke={GOLD} strokeWidth="2.5" fill="none" />
          <rect x="114" y="174" width="22" height="7" rx="2" fill={shade(c, -0.25)} />
          <circle cx="126" cy="168" r="10" fill={GOLD} stroke="#D9A72E" strokeWidth="2" />
          <circle cx="126" cy="168" r="7" fill="#FFFDF8" />
          <path d="M126 168 V163 M126 168 L130 170" stroke="#2D3047" strokeWidth="1.5" strokeLinecap="round" />
          <circle cx="126" cy="157" r="2.5" fill="#D9A72E" />
        </g>
      ),
    },
  },
  {
    id: 'rabbitStarpyjama',
    name: 'le pyjama étoilé',
    g: 'm',
    slot: 'body',
    price: 18,
    colors: ['marine', 'ciel', 'violet', 'rose'],
    only: 'rabbit',
    parts: {
      body: ({ c, clip }) => (
        <g>
          <g clipPath={clip}>
            <rect x="30" y="112" width="140" height="104" fill={c} />
            <path d="M100 130 V212" stroke={shade(c, -0.2)} strokeWidth="3" />
          </g>
          {[
            [62, 150, 5],
            [140, 160, 4],
            [74, 190, 4],
            [128, 194, 5],
            [56, 174, 3],
            [148, 138, 3],
          ].map(([x, y, r]) => (
            <g key={`${x}-${y}`}>{star(x, y, r, '#FFFDF8')}</g>
          ))}
          <path d="M124 172 A9 9 0 1 1 116 160 A7 7 0 1 0 124 172 Z" fill={GOLD} />
          {[146, 164, 182].map((y) => (
            <circle key={y} cx="100" cy={y} r="3" fill="#FFFDF8" />
          ))}
        </g>
      ),
    },
  },

  // ─── Aux pieds ───
  {
    id: 'rabbitHopsprings',
    name: 'les ressorts de saut',
    g: 'mp',
    slot: 'feet',
    price: 18,
    colors: ['argent', 'rouge', 'vert', 'bleu', 'jaune'],
    only: 'rabbit',
    parts: {
      feet: ({ c }) =>
        pair(
          <g>
            <path d="M62 219 L82 222 L62 225 L82 228" stroke={c} strokeWidth="3.5" fill="none" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M62 219 L82 222 L62 225 L82 228" stroke={shade(c, 0.5)} strokeWidth="1" fill="none" strokeLinecap="round" />
            <rect x="54" y="215" width="36" height="5" rx="2.5" fill={shade(c, -0.2)} />
          </g>,
        ),
    },
  },
  {
    id: 'rabbitCarrotslippers',
    name: 'les chaussons carottes',
    g: 'mp',
    slot: 'feet',
    price: 15,
    colors: ['orange', 'violet', 'jaune', 'rouge'],
    only: 'rabbit',
    parts: {
      feet: ({ c }) =>
        pair(
          <g>
            <path d="M52 207 Q44 196 38 198 M54 205 Q50 193 45 192 M52 209 Q42 205 38 210" stroke={LEAF} strokeWidth="4" fill="none" strokeLinecap="round" />
            <path d="M48 212 Q48 202 60 203 L92 209 Q97 212 92 215 L60 221 Q48 222 48 212 Z" fill={c} stroke={edge(c)} strokeWidth="2" strokeLinejoin="round" />
            <path d="M78 208 L76 213 M68 206 L66 212 M74 216 L72 219" stroke={shade(c, -0.25)} strokeWidth="2" strokeLinecap="round" />
          </g>,
        ),
    },
  },
  {
    id: 'rabbitGardenclogs',
    name: 'les sabots de jardin',
    g: 'mp',
    slot: 'feet',
    price: 15,
    colors: ['vert', 'jaune', 'rouge', 'bleu', 'rose'],
    only: 'rabbit',
    parts: {
      feet: ({ c }) =>
        pair(
          <g>
            <path d="M50 216 Q48 202 66 201 Q88 200 93 210 L93 219 Q72 225 50 220 Z" fill={c} stroke={edge(c)} strokeWidth="2" strokeLinejoin="round" />
            <path d="M52 218 Q72 222 92 217" stroke={shade(c, -0.25)} strokeWidth="3" fill="none" />
            {daisy(66, 209, 7, '#FFFFFF')}
          </g>,
        ),
    },
  },
  {
    id: 'rabbitSnowshoes',
    name: 'les raquettes à neige',
    g: 'fp',
    slot: 'feet',
    price: 18,
    colors: ['marron', 'bleu', 'rouge', 'vert'],
    only: 'rabbit',
    parts: {
      feet: ({ c }) =>
        pair(
          <g>
            <ellipse cx="68" cy="216" rx="27" ry="11" fill="#fff" fillOpacity="0.5" stroke={c} strokeWidth="4" />
            <path d="M46 212 L90 220 M46 220 L90 212 M54 207 L54 225 M68 205 V227 M82 207 L82 225" stroke={shade(c, -0.1)} strokeWidth="1.5" opacity="0.7" />
            {foot}
            <path d="M64 205 Q70 212 64 220 M78 205 Q84 212 78 220" stroke={c} strokeWidth="4" fill="none" strokeLinecap="round" />
          </g>,
        ),
    },
  },

  // ─── Sur le dos ───
  {
    id: 'rabbitCarrotbasket',
    name: 'la hotte de carottes',
    g: 'f',
    slot: 'back',
    price: 20,
    colors: ['marron', 'jaune', 'rouge', 'vert'],
    only: 'rabbit',
    parts: {
      back: ({ c }) => (
        <g>
          <g transform="rotate(-18 152 88)">{carrot(152, 62, 1.2)}</g>
          <g transform="rotate(10 172 86)">{carrot(172, 64, 1.1)}</g>
          <g transform="rotate(28 186 96)">{carrot(186, 74, 1)}</g>
          <path d="M136 88 Q128 140 142 174 Q166 186 190 170 Q198 130 186 86 Q160 78 136 88 Z" fill={c} stroke={edge(c)} strokeWidth="2" />
          <path d="M136 108 Q162 116 190 106 M134 128 Q162 136 192 126 M136 148 Q162 156 192 146" stroke={shade(c, -0.22)} strokeWidth="3" fill="none" />
          <path d="M150 90 L148 176 M166 90 L166 182 M182 88 L184 176" stroke={shade(c, 0.25)} strokeWidth="2" fill="none" />
          <path d="M138 92 Q162 100 186 90" stroke={shade(c, -0.3)} strokeWidth="5" fill="none" strokeLinecap="round" />
        </g>
      ),
      body: ({ c }) => (
        <g fill={shade(c, -0.2)}>
          <path d="M138 96 Q150 100 152 124 L146 176 L138 174 L143 126 Q140 108 132 102 Z" />
        </g>
      ),
    },
  },
  {
    id: 'rabbitPomponribbon',
    name: 'le ruban de pompon',
    g: 'm',
    slot: 'back',
    price: 15,
    colors: ['rose', 'rouge', 'ciel', 'jaune', 'violet'],
    only: 'rabbit',
    parts: {
      feet: ({ c }) => (
        <g>
          <path d="M160 184 L148 174 Q144 184 148 192 Z" fill={c} stroke={edge(c)} strokeWidth="2" strokeLinejoin="round" />
          <path d="M160 184 L174 176 Q178 186 172 194 Z" fill={c} stroke={edge(c)} strokeWidth="2" strokeLinejoin="round" />
          <path d="M158 187 L154 200 M162 187 L168 199" stroke={shade(c, -0.2)} strokeWidth="4" strokeLinecap="round" />
          <circle cx="160" cy="184" r="4.5" fill={shade(c, -0.2)} />
        </g>
      ),
    },
  },
]
