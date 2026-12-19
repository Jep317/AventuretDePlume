import { edge, GOLD, pair, shade, type Item } from '../wardrobeKit'

/**
 * Objets réservés au rouge-gorge (`only: 'robin'`) : des choses d'oiseau du jardin
 * (nid, baies, branches, feuilles, graines, chant, hiver). Choix de Jérémie : seulement
 * des accessoires portés, aucun objet ne remplace une partie de son corps (contrairement au robot).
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
    id: 'robinMushroom',
    name: 'le chapeau champignon',
    g: 'm',
    slot: 'head',
    price: 15,
    colors: ['rouge', 'orange', 'marron', 'violet'],
    only: 'robin',
    parts: {
      head: ({ c }) => (
        <g>
          <path d="M60 70 Q100 78 140 70 L138 62 Q100 70 62 62 Z" fill="#FFF3E2" />
          <path d="M48 64 Q50 18 100 16 Q150 18 152 64 Q100 74 48 64 Z" fill={c} />
          <g fill="#fff">
            <circle cx="78" cy="38" r="7" />
            <circle cx="112" cy="30" r="8" />
            <circle cx="134" cy="50" r="5" />
            <circle cx="64" cy="56" r="4.5" />
            <circle cx="100" cy="54" r="5" />
          </g>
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
    id: 'robinDewglasses',
    name: 'les lunettes gouttes de rosée',
    g: 'fp',
    slot: 'eyes',
    price: 15,
    colors: ['ciel', 'bleu', 'vert', 'violet'],
    only: 'robin',
    parts: {
      eyes: ({ c }) => (
        <g>
          {[74, 126].map((x) => (
            <g key={x}>
              <path d={`M${x} 64 Q${x - 18} 84 ${x - 23} 100 A23 23 0 0 0 ${x + 23} 100 Q${x + 18} 84 ${x} 64 Z`} fill="rgba(255,255,255,0.18)" stroke={c} strokeWidth="5" strokeLinejoin="round" />
              <path d={`M${x - 12} 92 Q${x - 10} 84 ${x - 5} 78`} stroke="#fff" strokeWidth="3" fill="none" strokeLinecap="round" />
            </g>
          ))}
          <path d="M97 98 Q100 92 103 98" stroke={c} strokeWidth="4" fill="none" strokeLinecap="round" />
          <path d="M51 96 L38 92 M149 96 L162 92" stroke={shade(c, -0.25)} strokeWidth="4" strokeLinecap="round" />
        </g>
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
    id: 'robinSnowsweater',
    name: 'le pull à flocons',
    g: 'm',
    slot: 'body',
    price: 20,
    colors: ['rouge', 'vert', 'bleu', 'marine'],
    only: 'robin',
    parts: {
      body: ({ c, clip }) => (
        <g>
          <g clipPath={clip}>
            <rect x="30" y="122" width="140" height="100" fill={c} />
            <rect x="30" y="192" width="140" height="10" fill={shade(c, -0.2)} />
            <g fill="#fff">
              {[50, 70, 90, 110, 130, 150].map((x) => (
                <circle key={x} cx={x} cy="197" r="2.5" />
              ))}
            </g>
            <g stroke="#fff" strokeWidth="2.5" strokeLinecap="round">
              {[
                [76, 150, 9], [124, 150, 9], [100, 172, 11], [58, 176, 7], [142, 176, 7],
              ].map(([x, y, r]) => (
                <path key={`${x}-${y}`} d={`M${x - r} ${y} H${x + r} M${x - r * 0.5} ${y - r * 0.87} L${x + r * 0.5} ${y + r * 0.87} M${x + r * 0.5} ${y - r * 0.87} L${x - r * 0.5} ${y + r * 0.87}`} />
              ))}
            </g>
          </g>
          <path d="M44 124 Q100 142 156 124" stroke={shade(c, -0.2)} strokeWidth="8" fill="none" strokeLinecap="round" />
        </g>
      ),
    },
  },
  {
    id: 'robinApron',
    name: 'le tablier de jardinier',
    g: 'm',
    slot: 'body',
    price: 18,
    colors: ['vert', 'bleu', 'orange', 'jaune'],
    only: 'robin',
    parts: {
      body: ({ c }) => (
        <g>
          <path d="M74 128 Q100 112 126 128" stroke={shade(c, -0.25)} strokeWidth="4" fill="none" strokeLinecap="round" />
          <path d="M44 156 Q72 162 74 156 M156 156 Q128 162 126 156" stroke={shade(c, -0.25)} strokeWidth="4" fill="none" strokeLinecap="round" />
          <path d="M74 128 H126 V154 Q132 156 134 164 L130 204 Q100 212 70 204 L66 164 Q68 156 74 154 Z" fill={c} />
          <rect x="88" y="152" width="13" height="18" rx="2" fill="#FFF3E2" transform="rotate(-8 94 161)" />
          <circle cx="94" cy="158" r="3" fill="#F28AB2" />
          <path d="M94 161 V166" stroke="#5C9E3B" strokeWidth="1.5" />
          <rect x="80" y="164" width="40" height="24" rx="5" fill={shade(c, -0.18)} />
          <path d="M84 170 H116" stroke={shade(c, 0.35)} strokeWidth="2" strokeDasharray="3 3" />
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
    id: 'robinSeedbag',
    name: 'le sac de graines',
    g: 'm',
    slot: 'back',
    price: 18,
    colors: ['marron', 'dore', 'vert', 'rouge'],
    only: 'robin',
    parts: {
      back: ({ c }) => (
        <g transform="translate(10 -40)">
          <g fill="#3A2A22">
            <ellipse cx="156" cy="104" rx="4" ry="6" transform="rotate(-20 156 104)" />
            <ellipse cx="166" cy="100" rx="4" ry="6" transform="rotate(10 166 100)" />
            <ellipse cx="176" cy="106" rx="4" ry="6" transform="rotate(30 176 106)" />
          </g>
          <path d="M162 98 V104 M172 102 L170 108" stroke="#fff" strokeWidth="1.2" />
          <path d="M146 118 Q132 168 152 178 Q170 186 186 174 Q196 142 178 116 Q166 108 146 118 Z" fill={c} />
          <path d="M146 118 Q162 126 178 116" stroke={shade(c, -0.3)} strokeWidth="5" fill="none" strokeLinecap="round" />
          <path d="M150 140 Q162 144 180 138 M148 158 Q164 162 184 156" stroke={shade(c, -0.15)} strokeWidth="2" fill="none" strokeLinecap="round" />
          <circle cx="166" cy="150" r="7" fill={GOLD} />
          <circle cx="166" cy="150" r="3" fill="#5A3A2A" />
        </g>
      ),
      body: ({ c }) => (
        <g fill={shade(c, -0.25)}>
          <path d="M138 96 Q150 100 152 124 L146 176 L138 174 L143 126 Q140 108 132 102 Z" />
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
