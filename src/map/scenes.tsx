/**
 * Scènes de paysage des îles (`viewBox 0 0 120 90`, sol vers y 80), posées à côté des étapes
 * à la place des anciens dessins liés aux mots. Chaque île a sa famille de scènes, qui se
 * répètent dans l'ordre : ensemble elles forment un paysage continu (bocage, plage).
 */

export const GRASS = { light: '#A4D66E', mid: '#8BCF4E', dark: '#77B85A', stem: '#5C9E3B' }
export const SAND = { dune: '#E7BE85', top: '#F2CC8F', pale: '#F8E6C2' }
const WATER = { deep: '#8ECAE6', light: '#BFE3F0' }
const WOOD = '#8D6E63'
const PINK = '#F28482'
const SUN = '#F7C948'
const LILAC = '#B79CF0'

const Svg = ({ children }: { children: React.ReactNode }) => (
  <svg viewBox="0 0 120 90" width={120} height={90} aria-hidden="true">
    {children}
  </svg>
)

const Shadow = ({ x, y, rx }: { x: number; y: number; rx: number }) => (
  <ellipse cx={x} cy={y} rx={rx} ry={rx / 5} fill="#2D3047" opacity="0.06" />
)

/** Arbre rond (trois boules), pied en (x, y). */
export const Tree = ({ x, y, k = 1, fruit }: { x: number; y: number; k?: number; fruit?: string }) => (
  <g>
    <Shadow x={x} y={y} rx={15 * k} />
    <rect x={x - 3 * k} y={y - 24 * k} width={6 * k} height={24 * k} rx={2 * k} fill={WOOD} />
    <circle cx={x - 7 * k} cy={y - 30 * k} r={12 * k} fill={GRASS.mid} />
    <circle cx={x + 6 * k} cy={y - 35 * k} r={13 * k} fill={GRASS.light} />
    <circle cx={x + 5 * k} cy={y - 22 * k} r={9 * k} fill={GRASS.dark} />
    {fruit && (
      <g fill={fruit}>
        <circle cx={x - 9 * k} cy={y - 30 * k} r={2.6 * k} />
        <circle cx={x + 8 * k} cy={y - 38 * k} r={2.6 * k} />
        <circle cx={x + 2 * k} cy={y - 27 * k} r={2.6 * k} />
      </g>
    )}
  </g>
)

/** Buisson, pied en (x, y). */
export const Bush = ({ x, y, k = 1, flower }: { x: number; y: number; k?: number; flower?: string }) => (
  <g>
    <Shadow x={x} y={y} rx={16 * k} />
    <ellipse cx={x - 7 * k} cy={y - 7 * k} rx={10 * k} ry={8 * k} fill={GRASS.mid} />
    <ellipse cx={x + 4 * k} cy={y - 10 * k} rx={11 * k} ry={10 * k} fill={GRASS.light} />
    <ellipse cx={x + 12 * k} cy={y - 5 * k} rx={7 * k} ry={6 * k} fill={GRASS.dark} />
    {flower && <circle cx={x + 3 * k} cy={y - 15 * k} r={2.8 * k} fill={flower} />}
  </g>
)

/** Fleur sur sa tige, pied en (x, y). */
const Flower = ({ x, y, c, h = 10 }: { x: number; y: number; c: string; h?: number }) => (
  <g>
    <path d={`M${x} ${y} V${y - h}`} stroke={GRASS.stem} strokeWidth="2" strokeLinecap="round" />
    <circle cx={x} cy={y - h} r="3.6" fill={c} />
  </g>
)

/** Palmier, pied en (x, y) ; `f` = -1 pour le pencher à gauche. */
export const Palm = ({ x, y, k = 1, f = 1 }: { x: number; y: number; k?: number; f?: number }) => {
  const tx = x - 5 * k * f
  const ty = y - 40 * k
  return (
    <g>
      <Shadow x={x} y={y} rx={14 * k} />
      <path d={`M${x} ${y} Q${x + 3 * k * f} ${y - 22 * k} ${tx} ${ty}`} stroke="#A0785A" strokeWidth={5 * k} fill="none" strokeLinecap="round" />
      <path
        d={`M${tx} ${ty} q${-17 * k} ${-3 * k} ${-24 * k} ${7 * k} M${tx} ${ty} q${17 * k} ${-5 * k} ${24 * k} ${5 * k}`}
        stroke={GRASS.stem}
        strokeWidth={6 * k}
        fill="none"
        strokeLinecap="round"
      />
      <path
        d={`M${tx} ${ty} q${-7 * k} ${-13 * k} ${-19 * k} ${-15 * k} M${tx} ${ty} q${8 * k} ${-13 * k} ${20 * k} ${-12 * k}`}
        stroke={GRASS.mid}
        strokeWidth={6 * k}
        fill="none"
        strokeLinecap="round"
      />
      <circle cx={tx - 2 * k} cy={ty + 4 * k} r={3 * k} fill={WOOD} />
      <circle cx={tx + 4 * k} cy={ty + 4 * k} r={3 * k} fill={WOOD} />
    </g>
  )
}

/** Tache de sol douce sous une scène. */
const Ground = ({ c, d = 'M6 80 Q8 56 36 52 Q58 40 84 50 Q114 54 114 80 Q60 90 6 80 Z' }: { c: string; d?: string }) => (
  <path d={d} fill={c} />
)

const MEADOW = '#D9F0C8'

/** Île des dictées : un bocage (bosquet, étang, champ fleuri, colline, verger, haie). */
export const MEADOW_SCENES: (() => React.JSX.Element)[] = [
  // Bosquet
  () => (
    <Svg>
      <Ground c={MEADOW} />
      <Tree x={36} y={76} k={1} />
      <Tree x={84} y={79} k={0.85} />
      <Tree x={60} y={70} k={1.2} />
      <Bush x={100} y={82} k={0.6} flower={SUN} />
    </Svg>
  ),
  // Étang
  () => (
    <Svg>
      <Ground c={MEADOW} />
      <ellipse cx="62" cy="66" rx="40" ry="15" fill={WATER.deep} />
      <ellipse cx="54" cy="62" rx="18" ry="5" fill={WATER.light} />
      <circle cx="80" cy="69" r="5" fill={GRASS.dark} />
      <circle cx="84" cy="66" r="2.6" fill={PINK} />
      <path d="M22 72 Q20 56 16 48 M27 72 Q27 54 29 44 M32 73 Q34 60 39 54" stroke={GRASS.stem} strokeWidth="3" fill="none" strokeLinecap="round" />
      <ellipse cx="29" cy="45" rx="2.6" ry="6" fill={WOOD} />
      <Bush x={104} y={80} k={0.6} />
    </Svg>
  ),
  // Champ fleuri
  () => (
    <Svg>
      <Ground c={MEADOW} />
      <path d="M14 78 Q60 62 108 76" stroke={GRASS.light} strokeWidth="9" fill="none" strokeLinecap="round" />
      <path d="M22 64 Q60 50 98 62" stroke={GRASS.light} strokeWidth="8" fill="none" strokeLinecap="round" />
      {[
        [20, 77, PINK],
        [34, 73, SUN],
        [48, 70, LILAC],
        [62, 70, PINK],
        [76, 71, SUN],
        [90, 73, LILAC],
        [102, 76, PINK],
        [30, 61, LILAC],
        [44, 57, PINK],
        [58, 55, SUN],
        [72, 56, LILAC],
        [86, 59, PINK],
      ].map(([x, y, c], i) => (
        <Flower key={i} x={x as number} y={y as number} c={c as string} h={8} />
      ))}
    </Svg>
  ),
  // Colline
  () => (
    <Svg>
      <path d="M4 82 Q30 30 66 46 Q92 30 116 82 Z" fill={GRASS.light} />
      <path d="M22 82 Q52 52 86 60 Q104 64 112 82 Z" fill={GRASS.mid} opacity="0.55" />
      <Tree x={64} y={46} k={0.7} />
      <Flower x={34} y={70} c={SUN} h={7} />
      <Flower x={42} y={74} c={PINK} h={7} />
    </Svg>
  ),
  // Verger avec une petite barrière
  () => (
    <Svg>
      <Ground c={MEADOW} />
      <Tree x={38} y={74} k={1} fruit={PINK} />
      <Tree x={80} y={72} k={1.05} fruit={SUN} />
      <g stroke={WOOD} strokeWidth="3" strokeLinecap="round">
        <path d="M14 84 V72 M30 85 V73 M50 85 V73 M70 85 V73 M90 84 V72 M106 83 V71" />
        <path d="M12 77 Q60 81 108 76" fill="none" />
      </g>
    </Svg>
  ),
  // Haie fleurie
  () => (
    <Svg>
      <Ground c={MEADOW} />
      <Bush x={30} y={78} k={1} flower={PINK} />
      <Bush x={62} y={74} k={1.15} flower={SUN} />
      <Bush x={94} y={79} k={0.9} flower={LILAC} />
      <Flower x={46} y={84} c={SUN} h={6} />
      <Flower x={78} y={84} c={PINK} h={6} />
    </Svg>
  ),
]

const BEACH = SAND.pale

/** Île des syllabes : une île de sable (palmiers, dunes, mare, lettres, coquillages, rochers). */
export const BEACH_SCENES: (() => React.JSX.Element)[] = [
  // Palmeraie
  () => (
    <Svg>
      <Ground c={BEACH} />
      <path d="M18 80 Q34 60 58 62 Q86 58 104 80 Z" fill={SAND.dune} />
      <Palm x={44} y={74} k={1} f={-1} />
      <Palm x={78} y={76} k={0.85} />
    </Svg>
  ),
  // Dunes
  () => (
    <Svg>
      <path d="M4 82 Q26 46 58 52 Q80 56 92 82 Z" fill={SAND.dune} />
      <path d="M44 82 Q70 58 96 62 Q112 66 116 82 Z" fill={SAND.top} />
      <ellipse cx="42" cy="54" rx="13" ry="4" fill={SAND.top} />
      <path d="M24 74 Q20 64 25 56 Q30 64 28 74 Z" fill={GRASS.mid} />
      <path d="M28 74 Q32 64 40 62 Q38 70 30 75 Z" fill={GRASS.dark} />
    </Svg>
  ),
  // Mare entre les rochers
  () => (
    <Svg>
      <Ground c={BEACH} />
      <ellipse cx="58" cy="68" rx="34" ry="13" fill={WATER.deep} />
      <ellipse cx="50" cy="65" rx="14" ry="4" fill={WATER.light} />
      <ellipse cx="26" cy="64" rx="12" ry="9" fill="#D8C3A0" />
      <ellipse cx="92" cy="72" rx="10" ry="7" fill="#D8C3A0" />
      <ellipse cx="84" cy="62" rx="7" ry="5" fill="#E6D5B5" />
    </Svg>
  ),
  // Cubes de lettres
  () => (
    <Svg>
      <Ground c={BEACH} />
      <rect x="28" y="46" width="28" height="28" rx="5" fill="#8ECAE6" />
      <rect x="58" y="50" width="24" height="24" rx="5" fill={SUN} />
      <rect x="44" y="24" width="22" height="22" rx="5" fill={PINK} />
      {[
        [42, 67, 'b', 18],
        [70, 68, 'a', 16],
        [55, 41, 'o', 15],
      ].map(([x, y, t, s]) => (
        <text key={t as string} x={x} y={y} textAnchor="middle" fontSize={s} fontWeight="700" fill="#fff" fontFamily="Andika, sans-serif">
          {t}
        </text>
      ))}
      <path d="M90 78 Q90 64 98 64 Q106 64 106 78 Q98 81 90 78 Z" fill="#F4A6A6" />
    </Svg>
  ),
  // Étoile de mer et coquillages
  () => (
    <Svg>
      <Ground c={BEACH} />
      <path
        d="M56 50 L61 62 L74 63 L64 71 L68 84 L56 76 L44 84 L48 71 L38 63 L51 62 Z"
        fill="#F39C4A"
        stroke="#F39C4A"
        strokeWidth="4"
        strokeLinejoin="round"
      />
      <path d="M84 80 Q84 64 94 64 Q104 64 104 80 Q94 83 84 80 Z" fill="#F4A6A6" />
      <path d="M89 80 Q89 70 94 66 M94 81 V66 M99 80 Q99 70 94 66" stroke={PINK} strokeWidth="1.8" fill="none" strokeLinecap="round" />
      <ellipse cx="22" cy="76" rx="7" ry="4" fill="#FFFDF8" />
    </Svg>
  ),
  // Rochers et herbes
  () => (
    <Svg>
      <Ground c={BEACH} />
      <path d="M26 80 Q26 56 46 54 Q66 54 68 80 Z" fill="#D8C3A0" />
      <path d="M60 80 Q62 64 76 64 Q90 64 90 80 Z" fill="#E6D5B5" />
      <path d="M92 80 Q88 66 94 56 Q100 66 97 80 Z" fill={GRASS.mid} />
      <path d="M96 80 Q100 68 108 66 Q106 74 99 81 Z" fill={GRASS.dark} />
      <Palm x={20} y={80} k={0.6} f={-1} />
    </Svg>
  ),
]

/** Lisière de la prairie : surtout des arbres, quelques buissons. */
export const MeadowBorder = ({ x, y, k, i }: { x: number; y: number; k: number; i: number }) =>
  i % 4 === 3 ? <Bush x={x} y={y} k={k * 1.1} flower={[PINK, SUN, LILAC][i % 3]} /> : <Tree x={x} y={y} k={k} />

/** Bord de l'île de sable : palmiers et petites dunes. */
export const BeachBorder = ({ x, y, k, i }: { x: number; y: number; k: number; i: number }) =>
  i % 3 === 1 ? (
    <g>
      <path d={`M${x - 22 * k} ${y} Q${x - 10 * k} ${y - 22 * k} ${x + 2 * k} ${y - 22 * k} Q${x + 16 * k} ${y - 20 * k} ${x + 22 * k} ${y} Z`} fill={SAND.dune} />
      <ellipse cx={x} cy={y - 21 * k} rx={9 * k} ry={3.5 * k} fill={SAND.top} />
    </g>
  ) : (
    <Palm x={x} y={y} k={k * 0.95} f={i % 2 ? 1 : -1} />
  )
