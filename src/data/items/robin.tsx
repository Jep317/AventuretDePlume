import { edge, GOLD, pair, shade, type Item } from '../wardrobeKit'

/**
 * Objets réservés au rouge-gorge (`only: 'robin'`) : des choses d'oiseau du jardin
 * (plumes, nid, baies, branches, feuilles, chant, hiver). Comme les pièces du robot,
 * certains remplacent une partie de lui (huppe, sourcils de plumes, plumage, queue).
 * Repères de Rubis (components/Robin.tsx) : visage orange de x 46 à 154 et de y 62 à 134,
 * bec de (92,106) à (108,122), poitrine (100,150) rx 50 ry 46, queue à droite vers (190,204),
 * pattes fines en x 76 et 124, de y 200 à 214, doigts jusqu'à y 222.
 * Ids préfixés par « robin » (uniques tous compagnons confondus). Ne jamais renommer un `id` (il est dans la sauvegarde).
 */

/** Point d'une courbe quadratique (début, contrôle, fin) à t entre 0 et 1. */
const onCurve = (t: number, [x0, y0]: number[], [x1, y1]: number[], [x2, y2]: number[]) => {
  const u = 1 - t
  return [u * u * x0 + 2 * u * t * x1 + t * t * x2, u * u * y0 + 2 * u * t * y1 + t * t * y2]
}

/** Petite feuille pointue (pour le manteau et la branche). */
const leaf = (x: number, y: number, r: number, angle: number, fill: string) => (
  <path
    key={`${x}-${y}`}
    d={`M${x} ${y - r} Q${x + r * 0.75} ${y} ${x} ${y + r} Q${x - r * 0.75} ${y} ${x} ${y - r} Z`}
    fill={fill}
    transform={`rotate(${angle} ${x} ${y})`}
  />
)

/** Note de musique (croche). */
const note = (x: number, y: number, fill: string) => (
  <g key={`${x}-${y}`} fill={fill}>
    <ellipse cx={x} cy={y} rx="5.5" ry="4.2" transform={`rotate(-20 ${x} ${y})`} />
    <rect x={x + 3.6} y={y - 20} width="2.6" height="20" rx="1" />
    <path d={`M${x + 6} ${y - 20} Q${x + 14} ${y - 14} ${x + 11} ${y - 6} Q${x + 11} ${y - 13} ${x + 6} ${y - 14} Z`} />
  </g>
)

export const ROBIN_ITEMS: Item[] = [
  // ─── Sur la tête ───
  {
    id: 'robincrest',
    name: 'la huppe',
    g: 'f',
    slot: 'head',
    price: 15,
    colors: ['rouge', 'orange', 'bleu', 'violet', 'jaune'],
    only: 'robin',
    parts: {
      head: ({ c }) => (
        <g>
          <path d="M96 64 Q66 52 58 26 Q82 34 102 60 Z" fill={shade(c, -0.18)} />
          <path d="M104 64 Q134 52 142 26 Q118 34 98 60 Z" fill={shade(c, -0.18)} />
          <path d="M100 66 Q82 40 100 8 Q118 40 100 66 Z" fill={c} />
          <path d="M100 60 Q96 38 100 18" stroke={shade(c, 0.4)} strokeWidth="3" fill="none" strokeLinecap="round" />
        </g>
      ),
    },
  },
  {
    id: 'robinNesthat',
    name: 'le chapeau nid',
    g: 'm',
    slot: 'head',
    price: 18,
    colors: ['marron', 'dore', 'vert'],
    only: 'robin',
    parts: {
      head: ({ c }) => (
        <g>
          <ellipse cx="84" cy="46" rx="10" ry="12" fill="#BFE3F0" />
          <ellipse cx="116" cy="46" rx="10" ry="12" fill="#BFE3F0" />
          <ellipse cx="100" cy="40" rx="10" ry="12" fill="#D8F0F8" />
          <circle cx="97" cy="36" r="2" fill="#7FB3C9" />
          <circle cx="119" cy="42" r="1.8" fill="#7FB3C9" />
          <path d="M52 48 Q56 74 100 74 Q144 74 148 48 Q100 58 52 48 Z" fill={c} />
          <g stroke={shade(c, -0.3)} strokeWidth="3" fill="none" strokeLinecap="round">
            <path d="M60 56 Q100 68 140 56" />
            <path d="M68 66 Q100 72 132 64" />
            <path d="M146 50 L160 42" />
            <path d="M54 50 L42 46" />
          </g>
        </g>
      ),
    },
  },
  {
    id: 'robinHollysprig',
    name: 'le brin de houx',
    g: 'm',
    slot: 'head',
    price: 15,
    colors: ['vert', 'dore', 'argent', 'blanc'],
    only: 'robin',
    parts: {
      head: ({ c }) => (
        <g>
          {[1, -1].map((s) => (
            <g key={s} transform={s < 0 ? 'translate(200 0) scale(-1 1)' : undefined}>
              <path
                d="M100 62 L90 62 L86 55 L78 56 L75 48 L67 48 L64 40 L56 38 L60 32 L70 36 L76 32 L80 40 L88 38 L90 46 L97 46 Z"
                fill={c}
                stroke={edge(c)}
                strokeWidth="2"
                strokeLinejoin="round"
              />
              <path d="M98 58 Q80 50 62 36" stroke={shade(c, -0.3)} strokeWidth="2" fill="none" strokeLinecap="round" />
            </g>
          ))}
          <circle cx="92" cy="46" r="8" fill="#D7263D" />
          <circle cx="108" cy="46" r="8" fill="#D7263D" />
          <circle cx="100" cy="36" r="8" fill="#E8505B" />
          <circle cx="97" cy="33" r="2.4" fill="#fff" opacity="0.8" />
          <circle cx="89" cy="43" r="2.2" fill="#fff" opacity="0.7" />
        </g>
      ),
    },
  },
  {
    id: 'robinAcorncap',
    name: 'le chapeau gland',
    g: 'm',
    slot: 'head',
    price: 15,
    colors: ['marron', 'dore', 'vert', 'orange'],
    only: 'robin',
    parts: {
      head: ({ c }) => (
        <g>
          <path d="M100 30 Q98 18 106 10" stroke={shade(c, -0.4)} strokeWidth="6" fill="none" strokeLinecap="round" />
          <path d="M56 66 Q58 28 100 26 Q142 28 144 66 Q100 76 56 66 Z" fill={c} />
          <g stroke={shade(c, -0.25)} strokeWidth="2.5" fill="none" strokeLinecap="round">
            <path d="M70 62 L92 34 M88 66 L114 32 M108 68 L132 40" />
            <path d="M130 62 L108 34 M112 66 L86 32 M92 68 L68 40" />
          </g>
          <path d="M56 66 Q100 76 144 66" stroke={shade(c, -0.35)} strokeWidth="4" fill="none" strokeLinecap="round" />
        </g>
      ),
    },
  },
  {
    id: 'robinLeafbrella',
    name: 'la feuille parapluie',
    g: 'f',
    slot: 'head',
    price: 15,
    colors: ['vert', 'orange', 'rouge', 'jaune'],
    only: 'robin',
    parts: {
      head: ({ c }) => (
        <g>
          <path d="M100 64 Q106 54 100 40" stroke={shade(c, -0.35)} strokeWidth="4" fill="none" strokeLinecap="round" />
          <path d="M34 50 Q70 4 100 8 Q130 4 166 50 Q132 38 100 42 Q68 38 34 50 Z" fill={c} />
          <path d="M100 42 V10" stroke={shade(c, -0.25)} strokeWidth="3" strokeLinecap="round" />
          <g stroke={shade(c, -0.18)} strokeWidth="2.5" fill="none" strokeLinecap="round">
            <path d="M100 34 Q80 24 66 24 M100 34 Q120 24 134 24" />
            <path d="M100 22 Q88 14 80 14 M100 22 Q112 14 120 14" />
          </g>
        </g>
      ),
    },
  },
  // ─── Autour des yeux ───
  {
    id: 'robinFeathermask',
    name: 'le masque à plumes',
    g: 'm',
    slot: 'eyes',
    price: 18,
    colors: ['violet', 'bleu', 'rose', 'vert', 'dore'],
    only: 'robin',
    parts: {
      eyes: ({ c }) => (
        <g>
          <path d="M48 82 Q30 66 34 44 Q46 56 54 78 Z" fill={shade(c, -0.2)} />
          <path d="M56 76 Q48 54 58 36 Q64 56 64 74 Z" fill={shade(c, 0.25)} />
          <path
            fillRule="evenodd"
            d="M40 94 Q42 72 74 72 Q92 72 100 82 Q108 72 126 72 Q158 72 160 94 Q158 120 126 120 Q108 120 100 110 Q92 120 74 120 Q42 120 40 94 Z M51 96 a23 23 0 1 0 46 0 a23 23 0 1 0 -46 0 Z M103 96 a23 23 0 1 0 46 0 a23 23 0 1 0 -46 0 Z"
            fill={c}
          />
          <circle cx="100" cy="84" r="3.5" fill={GOLD} />
          <circle cx="46" cy="100" r="2.5" fill={GOLD} />
          <circle cx="154" cy="100" r="2.5" fill={GOLD} />
        </g>
      ),
    },
  },
  {
    id: 'robinCherryglasses',
    name: 'les lunettes cerises',
    g: 'fp',
    slot: 'eyes',
    price: 15,
    colors: ['rouge', 'rose', 'violet', 'noir'],
    only: 'robin',
    parts: {
      eyes: ({ c }) => (
        <g>
          <path d="M80 72 Q90 56 100 52 Q110 56 120 72" stroke="#5C9E3B" strokeWidth="4" fill="none" strokeLinecap="round" />
          <path d="M100 52 Q112 40 124 46 Q112 54 100 52 Z" fill="#77B85A" />
          <circle cx="74" cy="96" r="25" fill="rgba(255,255,255,0.18)" stroke={c} strokeWidth="7" />
          <circle cx="126" cy="96" r="25" fill="rgba(255,255,255,0.18)" stroke={c} strokeWidth="7" />
          <path d="M58 80 Q64 74 72 73" stroke={shade(c, 0.55)} strokeWidth="3" fill="none" strokeLinecap="round" />
          <path d="M110 80 Q116 74 124 73" stroke={shade(c, 0.55)} strokeWidth="3" fill="none" strokeLinecap="round" />
          <path d="M49 92 L38 88 M151 92 L162 88" stroke={shade(c, -0.25)} strokeWidth="4" strokeLinecap="round" />
        </g>
      ),
    },
  },
  {
    id: 'robinFeatherbrows',
    name: 'les sourcils de plumes',
    g: 'mp',
    slot: 'eyes',
    price: 15,
    colors: ['blanc', 'jaune', 'noir', 'ciel'],
    only: 'robin',
    parts: {
      eyes: ({ c }) =>
        pair(
          <g>
            <path d="M94 70 Q72 58 48 66 Q38 66 30 60 Q36 72 46 74 Q70 66 94 76 Z" fill={c} stroke={edge(c)} strokeWidth="1.5" strokeLinejoin="round" />
            <path d="M46 70 Q38 70 33 64" stroke={shade(c, -0.25)} strokeWidth="2" fill="none" strokeLinecap="round" />
          </g>,
        ),
    },
  },
  {
    id: 'robinBinoculars',
    name: 'les jumelles',
    g: 'fp',
    slot: 'eyes',
    price: 18,
    colors: ['noir', 'vert', 'marron', 'rouge'],
    only: 'robin',
    parts: {
      eyes: ({ c }) => (
        <g>
          <path d="M52 108 Q58 152 100 152 Q142 152 148 108" stroke={shade(c, -0.2)} strokeWidth="3" fill="none" />
          <rect x="90" y="86" width="20" height="18" rx="5" fill={shade(c, -0.25)} />
          {[74, 126].map((x) => (
            <g key={x}>
              <path fillRule="evenodd" d={`M${x - 26} 96 a26 26 0 1 0 52 0 a26 26 0 1 0 -52 0 Z M${x - 19} 96 a19 19 0 1 0 38 0 a19 19 0 1 0 -38 0 Z`} fill={c} />
              <circle cx={x} cy="96" r="19" fill="rgba(255,255,255,0.18)" stroke={shade(c, 0.35)} strokeWidth="2.5" />
              <path d={`M${x - 12} 86 Q${x - 7} 80 ${x} 79`} stroke="#fff" strokeWidth="3" fill="none" strokeLinecap="round" />
            </g>
          ))}
        </g>
      ),
    },
  },
  // ─── Autour du cou ───
  {
    id: 'robinWormfriend',
    name: 'le ver copain',
    g: 'm',
    slot: 'neck',
    price: 15,
    colors: ['rose', 'orange', 'vert', 'violet'],
    only: 'robin',
    parts: {
      neck: ({ c }) => (
        <g>
          <path d="M144 130 Q100 152 58 134 Q48 140 52 156" stroke={c} strokeWidth="13" fill="none" strokeLinecap="round" />
          <path d="M146 128 Q152 124 154 118" stroke={c} strokeWidth="9" fill="none" strokeLinecap="round" />
          <g stroke={shade(c, -0.2)} strokeWidth="2" strokeLinecap="round">
            {[0.2, 0.35, 0.5, 0.65, 0.8].map((t) => {
              const [x, y] = onCurve(t, [144, 130], [100, 152], [58, 134])
              return <path key={t} d={`M${x.toFixed(1)} ${(y - 5).toFixed(1)} V${(y + 5).toFixed(1)}`} />
            })}
          </g>
          <circle cx="52" cy="158" r="10" fill={c} />
          <circle cx="48.5" cy="156" r="1.8" fill="#2B2B3A" />
          <circle cx="55.5" cy="156" r="1.8" fill="#2B2B3A" />
          <path d="M48 161 Q52 164 56 161" stroke="#2B2B3A" strokeWidth="1.6" fill="none" strokeLinecap="round" />
        </g>
      ),
    },
  },
  {
    id: 'robinBerrynecklace',
    name: 'le collier de baies',
    g: 'm',
    slot: 'neck',
    price: 15,
    colors: ['rouge', 'violet', 'bleu', 'orange'],
    only: 'robin',
    parts: {
      neck: ({ c }) => (
        <g>
          <path d="M58 130 Q100 162 142 130" stroke="#6B4A2E" strokeWidth="2" fill="none" />
          {[0.08, 0.22, 0.36, 0.5, 0.64, 0.78, 0.92].map((t, i) => {
            const [x, y] = onCurve(t, [58, 130], [100, 162], [142, 130])
            const r = i === 3 ? 8 : 6
            return (
              <g key={t}>
                <circle cx={x} cy={y} r={r} fill={i % 2 ? shade(c, -0.15) : c} />
                <circle cx={x - r * 0.35} cy={y - r * 0.35} r={r * 0.3} fill="#fff" opacity="0.7" />
              </g>
            )
          })}
          <path d="M96 150 Q100 142 106 144 Q102 150 96 150 Z" fill="#77B85A" />
        </g>
      ),
    },
  },
  // ─── Plumage ───
  {
    id: 'robinSpeckled',
    name: 'le plumage tacheté',
    g: 'm',
    slot: 'body',
    price: 18,
    colors: ['marron', 'noir', 'dore', 'blanc'],
    only: 'robin',
    parts: {
      body: ({ c, clip }) => (
        <g clipPath={clip}>
          {[
            [80, 140], [100, 134], [120, 140], [68, 158], [90, 156], [110, 156], [132, 158],
            [78, 176], [100, 174], [122, 176], [88, 194], [112, 194], [60, 178], [140, 178],
          ].map(([x, y]) => (
            <path key={`${x}-${y}`} d={`M${x} ${y - 6} Q${x + 5} ${y + 2} ${x} ${y + 5} Q${x - 5} ${y + 2} ${x} ${y - 6} Z`} fill={c} stroke={edge(c)} strokeWidth="1" />
          ))}
        </g>
      ),
    },
  },
  {
    id: 'robinFeatherheart',
    name: 'le cœur de plumes',
    g: 'm',
    slot: 'body',
    price: 18,
    colors: ['rouge', 'rose', 'violet', 'dore'],
    only: 'robin',
    parts: {
      body: ({ c }) => (
        <g>
          <path d="M100 196 Q60 170 62 146 Q64 126 82 126 Q94 126 100 140 Q106 126 118 126 Q136 126 138 146 Q140 170 100 196 Z" fill={c} />
          <g stroke={shade(c, -0.22)} strokeWidth="2.5" fill="none" strokeLinecap="round">
            <path d="M74 150 q6 6 12 0 q6 6 12 0 q6 6 12 0 q6 6 12 0" />
            <path d="M80 166 q5 5 10 0 q5 5 10 0 q5 5 10 0 q5 5 10 0" />
            <path d="M90 180 q5 5 10 0 q5 5 10 0" />
          </g>
          <path d="M74 136 Q80 130 88 132" stroke={shade(c, 0.5)} strokeWidth="3.5" fill="none" strokeLinecap="round" />
        </g>
      ),
    },
  },
  {
    id: 'robinLeafcoat',
    name: 'le manteau de feuilles',
    g: 'm',
    slot: 'body',
    price: 20,
    colors: ['orange', 'rouge', 'jaune', 'vert'],
    only: 'robin',
    parts: {
      body: ({ c, clip }) => {
        const tones = [c, shade(c, -0.15), shade(c, 0.2)]
        const leaves = []
        for (let row = 0; row < 6; row++) {
          const y = 128 + row * 16
          for (let col = 0; col < 9; col++) {
            const x = 36 + col * 16 + (row % 2) * 8
            leaves.push(leaf(x, y, 12, (col + row) % 2 ? 20 : -20, tones[(col + row * 2) % 3]))
          }
        }
        return (
          <g>
            <g clipPath={clip}>{leaves}</g>
            <path d="M44 124 Q100 140 156 124" stroke={shade(c, -0.3)} strokeWidth="5" fill="none" strokeLinecap="round" />
          </g>
        )
      },
    },
  },
  {
    id: 'robinSongbib',
    name: 'le plastron à notes',
    g: 'm',
    slot: 'body',
    price: 18,
    colors: ['blanc', 'jaune', 'ciel', 'rose'],
    only: 'robin',
    parts: {
      body: ({ c }) => (
        <g>
          <ellipse cx="100" cy="162" rx="36" ry="34" fill={c} stroke={edge(c)} strokeWidth="3" />
          {note(88, 160, '#2D3047')}
          {note(110, 176, '#2D3047')}
          {note(112, 152, shade(c, -0.45))}
        </g>
      ),
    },
  },
  // ─── Pattes ───
  {
    id: 'robinPerch',
    name: 'la branche perchoir',
    g: 'f',
    slot: 'feet',
    price: 18,
    colors: ['marron', 'noir', 'argent', 'dore'],
    only: 'robin',
    parts: {
      feet: ({ c }) => (
        <g>
          <path d="M22 222 Q100 214 178 222" stroke={c} strokeWidth="9" fill="none" strokeLinecap="round" />
          <path d="M150 219 Q160 208 172 206" stroke={c} strokeWidth="4" fill="none" strokeLinecap="round" />
          <path d="M40 222 Q100 216 160 222" stroke={shade(c, -0.25)} strokeWidth="2" fill="none" strokeLinecap="round" />
          {leaf(174, 202, 7, 60, '#77B85A')}
          {leaf(30, 214, 7, -50, '#8BCF4E')}
          <g stroke="#5A3A2A" strokeWidth="4" strokeLinecap="round">
            <path d="M68 219 Q66 224 70 225 M84 219 Q86 224 82 225" />
            <path d="M116 219 Q114 224 118 225 M132 219 Q134 224 130 225" />
          </g>
        </g>
      ),
    },
  },
  {
    id: 'robinSnowshoes',
    name: 'les raquettes à neige',
    g: 'fp',
    slot: 'feet',
    price: 18,
    colors: ['bleu', 'rouge', 'vert', 'marron'],
    only: 'robin',
    parts: {
      feet: ({ c }) =>
        pair(
          <g>
            <ellipse cx="74" cy="221" rx="20" ry="7" fill="#F4F8FB" stroke={c} strokeWidth="4" />
            <path d="M60 221 H88 M68 216 V226 M76 215 V227 M84 216 V226" stroke={shade(c, 0.35)} strokeWidth="1.5" />
            <path d="M68 218 Q76 212 84 218" stroke={c} strokeWidth="3.5" fill="none" strokeLinecap="round" />
          </g>,
        ),
    },
  },
  {
    id: 'robinNutboots',
    name: 'les bottes coquilles de noix',
    g: 'fp',
    slot: 'feet',
    price: 15,
    colors: ['marron', 'dore', 'orange'],
    only: 'robin',
    parts: {
      feet: ({ c }) =>
        pair(
          <g>
            <path d="M60 224 Q58 204 76 202 Q94 204 92 224 Z" fill={c} />
            <path d="M76 204 V222" stroke={shade(c, -0.3)} strokeWidth="2.5" strokeLinecap="round" />
            <path d="M66 210 Q70 214 66 218 M86 210 Q82 214 86 218" stroke={shade(c, -0.22)} strokeWidth="2" fill="none" strokeLinecap="round" />
            <path d="M58 224 H94" stroke={shade(c, -0.35)} strokeWidth="3" strokeLinecap="round" />
          </g>,
        ),
    },
  },
  {
    id: 'robinLegrings',
    name: 'les bagues de pattes',
    g: 'fp',
    slot: 'feet',
    price: 15,
    colors: ['argent', 'dore', 'rouge', 'bleu', 'vert'],
    only: 'robin',
    parts: {
      feet: ({ c }) =>
        pair(
          <g>
            <rect x="70" y="202" width="12" height="7" rx="2.5" fill={c} stroke={edge(c)} strokeWidth="1.5" />
            <path d="M72 205.5 H80" stroke={shade(c, 0.5)} strokeWidth="1.5" strokeLinecap="round" />
          </g>,
        ),
    },
  },
  // ─── Sur le dos ───
  {
    id: 'robinFantail',
    name: 'la roue de plumes',
    g: 'f',
    slot: 'back',
    price: 20,
    colors: ['marron', 'rouge', 'bleu', 'vert', 'dore'],
    only: 'robin',
    parts: {
      back: ({ c }) => (
        <g>
          {[-60, -45, -30, -15, 0, 15, 30, 45, 60].map((a, i) => (
            <g key={a} transform={`rotate(${a} 100 150)`}>
              <path d="M100 150 Q66 92 100 32 Q134 92 100 150 Z" fill={i % 2 ? shade(c, -0.15) : c} />
              <circle cx="100" cy="54" r="10" fill={shade(c, 0.45)} />
              <circle cx="100" cy="54" r="5" fill={GOLD} />
            </g>
          ))}
        </g>
      ),
    },
  },
  {
    id: 'robinBirdhouse',
    name: 'la cabane à oiseaux',
    g: 'f',
    slot: 'back',
    price: 20,
    colors: ['rouge', 'bleu', 'vert', 'jaune'],
    only: 'robin',
    parts: {
      back: ({ c }) => (
        <g>
          <rect x="146" y="78" width="44" height="54" rx="6" fill={c} />
          <path d="M140 82 L168 54 L196 82 Z" fill={shade(c, -0.3)} stroke={shade(c, -0.3)} strokeWidth="4" strokeLinejoin="round" />
          <circle cx="172" cy="100" r="9" fill="#5A3A2A" />
          <rect x="163" y="114" width="18" height="4" rx="2" fill="#8D6E63" />
          <circle cx="168" cy="64" r="3" fill={GOLD} />
        </g>
      ),
      body: ({ c }) => (
        <g fill={shade(c, -0.15)}>
          <path d="M138 96 Q150 100 152 124 L146 176 L138 174 L143 126 Q140 108 132 102 Z" />
        </g>
      ),
    },
  },
]
