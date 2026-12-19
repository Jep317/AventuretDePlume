import type { Dictee } from '../engine/types'

/**
 * Lieux de la carte : chaque dictée est un endroit visité par Plume,
 * inspiré d'un mot de la liste. Dessins volontairement simples (aplats doux).
 */
export type PlaceId = 'farm' | 'street' | 'garden' | 'harbor' | 'beach' | 'kennel' | 'mountain' | 'forest' | 'castle' | 'island' | 'bedroom' | 'school'

interface Place {
  name: string // prononcé par Plume : « Bienvenue à la ferme de l'âne ! »
  welcome: string
  Art: () => React.JSX.Element
}

const V = { w: 120, h: 90 }
const Svg = ({ children }: { children: React.ReactNode }) => (
  <svg viewBox={`0 0 ${V.w} ${V.h}`} width={V.w} height={V.h} aria-hidden="true">
    <ellipse cx="60" cy="82" rx="54" ry="8" fill="#000" opacity="0.06" />
    {children}
  </svg>
)

export const PLACES: Record<PlaceId, Place> = {
  farm: {
    name: 'la ferme de l’âne',
    welcome: 'Bienvenue à la ferme de l’âne !',
    Art: () => (
      <Svg>
        <rect x="14" y="40" width="46" height="40" fill="#E07A5F" />
        <path d="M10 42 L37 18 L64 42 Z" fill="#B85C46" />
        <rect x="29" y="56" width="16" height="24" fill="#F4E1C1" />
        <path d="M29 56 L45 80 M45 56 L29 80" stroke="#E07A5F" strokeWidth="2.5" />
        {/* âne */}
        <ellipse cx="88" cy="62" rx="17" ry="10" fill="#9C8F86" />
        <rect x="76" y="66" width="4" height="14" rx="2" fill="#8A7E76" />
        <rect x="96" y="66" width="4" height="14" rx="2" fill="#8A7E76" />
        <ellipse cx="106" cy="50" rx="7" ry="10" fill="#9C8F86" transform="rotate(25 106 50)" />
        <path d="M101 40 l-2 -10 l5 8 M107 40 l3 -10 l1 10" stroke="#9C8F86" strokeWidth="4" strokeLinecap="round" />
        <circle cx="108" cy="49" r="1.5" fill="#2D3047" />
      </Svg>
    ),
  },
  street: {
    name: 'la petite rue',
    welcome: 'Bienvenue dans la petite rue !',
    Art: () => (
      <Svg>
        <rect x="8" y="34" width="30" height="46" fill="#F2CC8F" />
        <path d="M5 36 L23 18 L41 36 Z" fill="#E07A5F" />
        <rect x="18" y="58" width="10" height="22" fill="#8D6E63" />
        <rect x="42" y="26" width="34" height="54" fill="#A8DADC" />
        <path d="M39 28 L59 10 L79 28 Z" fill="#457B9D" />
        <rect x="48" y="36" width="9" height="9" fill="#fff" />
        <rect x="62" y="36" width="9" height="9" fill="#fff" />
        <rect x="53" y="58" width="12" height="22" fill="#8D6E63" />
        <rect x="80" y="40" width="30" height="40" fill="#F4A6A6" />
        <path d="M77 42 L95 26 L113 42 Z" fill="#C9596B" />
        <rect x="90" y="60" width="10" height="20" fill="#8D6E63" />
        <circle cx="104" cy="12" r="7" fill="#F7C948" />
      </Svg>
    ),
  },
  garden: {
    name: 'le jardin fleuri',
    welcome: 'Bienvenue au jardin fleuri !',
    Art: () => (
      <Svg>
        <path d="M8 80 Q60 60 112 80 Z" fill="#8BCF4E" />
        {[
          [24, 54, '#F28482'],
          [46, 44, '#F7C948'],
          [70, 50, '#B79CF0'],
          [94, 42, '#F28482'],
        ].map(([x, y, c], i) => (
          <g key={i}>
            <path d={`M${x} ${y} V78`} stroke="#5C9E3B" strokeWidth="3" />
            {[0, 72, 144, 216, 288].map((a) => (
              <circle key={a} cx={Number(x) + 7 * Math.cos((a * Math.PI) / 180)} cy={Number(y) + 7 * Math.sin((a * Math.PI) / 180)} r="5" fill={c as string} />
            ))}
            <circle cx={x} cy={y} r="4" fill="#FFF3B0" />
          </g>
        ))}
        <circle cx="82" cy="72" r="7" fill="#E63946" />
        <path d="M75 72 h14" stroke="#fff" strokeWidth="2" />
      </Svg>
    ),
  },
  harbor: {
    name: 'le port des bateaux',
    welcome: 'Bienvenue au port des bateaux !',
    Art: () => (
      <Svg>
        <path d="M2 66 Q30 58 60 66 T118 66 V84 H2 Z" fill="#8ECAE6" />
        <path d="M10 74 q8 -4 16 0 M70 76 q8 -4 16 0" stroke="#fff" strokeWidth="2.5" fill="none" strokeLinecap="round" />
        <path d="M30 60 H90 L80 72 H40 Z" fill="#E07A5F" />
        <rect x="58" y="14" width="4" height="46" fill="#8D6E63" />
        <path d="M62 16 L88 54 H62 Z" fill="#FFFDF8" />
        <path d="M58 22 L38 52 H58 Z" fill="#F7C948" />
      </Svg>
    ),
  },
  beach: {
    name: 'la plage des vacances',
    welcome: 'Bienvenue à la plage des vacances !',
    Art: () => (
      <Svg>
        <path d="M2 70 Q60 56 118 70 V84 H2 Z" fill="#F6DFAE" />
        <path d="M70 62 Q90 58 118 62 V70 Q92 66 70 70 Z" fill="#8ECAE6" />
        <rect x="38" y="30" width="3.5" height="44" fill="#8D6E63" transform="rotate(-10 40 52)" />
        <path d="M14 36 Q36 6 66 28 Z" fill="#F28482" />
        <path d="M26 30 Q36 14 46 26" stroke="#fff" strokeWidth="3" fill="none" />
        <circle cx="98" cy="18" r="10" fill="#F7C948" />
        <path d="M80 76 a8 6 0 0 1 16 0 Z" fill="#E9C46A" />
      </Svg>
    ),
  },
  kennel: {
    name: 'la niche du chien',
    welcome: 'Bienvenue à la niche du chien !',
    Art: () => (
      <Svg>
        <rect x="14" y="42" width="44" height="38" fill="#E9A15D" />
        <path d="M8 44 L36 20 L64 44 Z" fill="#C0392B" />
        <path d="M26 80 V62 a10 10 0 0 1 20 0 V80 Z" fill="#5D4037" />
        {/* chien */}
        <ellipse cx="88" cy="64" rx="16" ry="10" fill="#D7B98E" />
        <rect x="76" y="68" width="5" height="12" rx="2" fill="#C9A878" />
        <rect x="95" y="68" width="5" height="12" rx="2" fill="#C9A878" />
        <circle cx="104" cy="52" r="10" fill="#D7B98E" />
        <ellipse cx="97" cy="50" rx="4" ry="8" fill="#8D6E63" />
        <circle cx="107" cy="50" r="1.6" fill="#2D3047" />
        <circle cx="113" cy="55" r="2.2" fill="#2D3047" />
        <path d="M72 60 q-8 -6 -6 -14" stroke="#D7B98E" strokeWidth="4" fill="none" strokeLinecap="round" />
      </Svg>
    ),
  },
  mountain: {
    name: 'la montagne enneigée',
    welcome: 'Bienvenue à la montagne ! Il fait froid, on met son anorak.',
    Art: () => (
      <Svg>
        <path d="M4 80 L44 20 L84 80 Z" fill="#8FA9C9" />
        <path d="M31 40 L44 20 L57 40 L50 36 L44 42 L38 36 Z" fill="#fff" />
        <path d="M50 80 L84 34 L118 80 Z" fill="#A9BFDB" />
        <path d="M74 48 L84 34 L94 48 L88 45 L84 50 L80 45 Z" fill="#fff" />
        {[18, 102, 60].map((x, i) => (
          <circle key={i} cx={x} cy={12 + i * 6} r="2.2" fill="#fff" stroke="#C9D6E8" />
        ))}
      </Svg>
    ),
  },
  forest: {
    name: 'la forêt',
    welcome: 'Bienvenue dans la forêt ! On joue dehors, dans la nature.',
    Art: () => (
      <Svg>
        {[
          [24, 1],
          [58, 1.25],
          [94, 1],
        ].map(([x, s], i) => (
          <g key={i} transform={`translate(${x} 80) scale(${s})`}>
            <rect x="-3" y="-14" width="6" height="14" fill="#8D6E63" />
            <path d="M-16 -12 L0 -52 L16 -12 Z" fill="#5C9E3B" />
          </g>
        ))}
      </Svg>
    ),
  },
  castle: {
    name: 'le château',
    welcome: 'Bienvenue au château !',
    Art: () => (
      <Svg>
        <rect x="26" y="34" width="68" height="46" fill="#D8CFE8" />
        <rect x="18" y="22" width="18" height="58" fill="#C3B6DC" />
        <rect x="84" y="22" width="18" height="58" fill="#C3B6DC" />
        <path d="M16 24 L27 8 L38 24 Z M82 24 L93 8 L104 24 Z" fill="#9D85C8" />
        <path d="M52 80 V60 a8 8 0 0 1 16 0 V80 Z" fill="#7D6AA8" />
      </Svg>
    ),
  },
  island: {
    name: 'l’île au trésor',
    welcome: 'Bienvenue sur l’île au trésor !',
    Art: () => (
      <Svg>
        <path d="M2 72 Q60 62 118 72 V84 H2 Z" fill="#8ECAE6" />
        <ellipse cx="60" cy="70" rx="40" ry="10" fill="#F6DFAE" />
        <path d="M60 68 Q62 46 56 30" stroke="#8D6E63" strokeWidth="5" fill="none" />
        <path d="M56 30 q-20 -2 -26 10 M56 30 q20 -4 26 8 M56 30 q-6 -14 -18 -16 M56 30 q8 -14 20 -12" stroke="#5C9E3B" strokeWidth="6" fill="none" strokeLinecap="round" />
        <rect x="74" y="60" width="16" height="10" rx="2" fill="#A9652E" />
      </Svg>
    ),
  },
  bedroom: {
    name: 'la chambre',
    welcome: 'Bienvenue dans la chambre ! Le chien y apporte une branche.',
    Art: () => (
      <Svg>
        {/* lit */}
        <rect x="10" y="34" width="8" height="46" rx="2" fill="#A9652E" />
        <rect x="16" y="52" width="72" height="18" rx="3" fill="#5B8DD6" />
        <rect x="20" y="44" width="20" height="10" rx="4" fill="#fff" />
        <rect x="86" y="46" width="6" height="34" rx="2" fill="#A9652E" />
        <rect x="18" y="70" width="4" height="10" fill="#8D6E63" />
        <rect x="82" y="70" width="4" height="10" fill="#8D6E63" />
        {/* branche */}
        <path d="M96 78 L114 62 M106 70 l6 4 M102 74 l-2 -7" stroke="#8D6E63" strokeWidth="3" fill="none" strokeLinecap="round" />
        <ellipse cx="113" cy="76" rx="3" ry="2" fill="#5C9E3B" />
        <ellipse cx="100" cy="66" rx="3" ry="2" fill="#5C9E3B" />
      </Svg>
    ),
  },
  school: {
    name: 'l’école',
    welcome: 'Bienvenue à l’école ! On entre dans la classe.',
    Art: () => (
      <Svg>
        <rect x="22" y="36" width="76" height="44" fill="#F2D7A6" />
        <path d="M16 38 L60 14 L104 38 Z" fill="#C0392B" />
        <circle cx="60" cy="28" r="5" fill="#fff" stroke="#2D3047" strokeWidth="1.5" />
        <path d="M60 25 V28 H62" stroke="#2D3047" strokeWidth="1.2" fill="none" />
        <rect x="52" y="58" width="16" height="22" fill="#5D4037" />
        {[30, 76].map((x) => (
          <rect key={x} x={x} y="46" width="14" height="12" fill="#BFE3F2" stroke="#fff" strokeWidth="2" />
        ))}
      </Svg>
    ),
  },
}

/** Lieux des dictées fournies avec le jeu. */
const DEFAULT_PLACES: Record<string, PlaceId> = {
  d1: 'farm',
  d2: 'street',
  d3: 'garden',
  d4: 'harbor',
  d5: 'beach',
  d6: 'kennel',
  d7: 'mountain',
  d8: 'forest',
  d9: 'bedroom',
  d10: 'school',
}
const FALLBACK: PlaceId[] = ['forest', 'castle', 'island']

export function placeOf(d: Dictee, index: number): PlaceId {
  // Une liste en plus partage le lieu de l'activité dont elle part.
  return (d.place as PlaceId | undefined) ?? DEFAULT_PLACES[d.id] ?? DEFAULT_PLACES[d.branchOf ?? ''] ?? FALLBACK[index % FALLBACK.length]
}
