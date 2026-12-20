import { BEACH_SCENES, BeachBorder, GRASS, MEADOW_SCENES, MeadowBorder, SAND } from './scenes'

/**
 * Les îles de l'archipel, de bas en haut. Pour ajouter une île : ajouter une entrée ici,
 * puis donner `island: '<id>'` aux activités concernées. La carte se recalcule seule.
 */
export interface Island {
  id: string
  /** Nom prononcé par Plume. */
  name: string
  welcome: string
  /** Couleurs de la terre (aplat), de sa bordure intérieure (un ton plus soutenu) et de son rivage. */
  land: string
  ridge: string
  shore: string
  /** Petit symbole du panneau de l'île. */
  Emblem: () => React.JSX.Element
  /** Décor discret posé dans les coins libres de l'île (`viewBox 0 0 90 80`). */
  Decor: ((p: { i: number }) => React.JSX.Element)
  /** Scène de paysage posée à côté de chaque étape (`viewBox 0 0 120 90`), dans l'ordre. */
  scenes: (() => React.JSX.Element)[]
  /** Lisière de l'île (arbres, palmiers…), dessinée en px réels, pied en (x, y). */
  Border: (p: { x: number; y: number; k: number; i: number }) => React.JSX.Element
  /** Phrase quand l'île n'a pas encore d'activité. */
  soon?: string
}

const S = ({ children, w = 90, h = 80 }: { children: React.ReactNode; w?: number; h?: number }) => (
  <svg viewBox={`0 0 ${w} ${h}`} width={w} height={h} aria-hidden="true">
    {children}
  </svg>
)

/** Ombre au sol commune aux décors. */
const Shadow = ({ cx, cy, rx, ry = 5 }: { cx: number; cy: number; rx: number; ry?: number }) => (
  <ellipse cx={cx} cy={cy} rx={rx} ry={ry} fill="#2D3047" opacity="0.06" />
)


export const ISLANDS: Island[] = [
  {
    id: 'dictees',
    name: 'l’île des dictées',
    welcome: 'Voici l’île des dictées !',
    land: '#C9E8B4',
    ridge: '#B4D99A',
    shore: '#F3E3BC',
    Emblem: () => (
      // Plume d'écriture
      <S w={44} h={44}>
        <path d="M34 6 C18 10 10 24 12 36 C22 32 32 22 34 6 Z" fill="#2FB3C2" />
        <path d="M12 36 L28 14" stroke="#1E8FA3" strokeWidth="2.5" strokeLinecap="round" />
        <path d="M12 36 L8 41" stroke="#2D3047" strokeWidth="3" strokeLinecap="round" />
      </S>
    ),
    Decor: ({ i }) =>
      i % 2 === 0 ? (
        // Arbre rond, feuillage en trois boules
        <S>
          <g transform="translate(5 -24) scale(0.72)">
            <Shadow cx={55} cy={137} rx={34} ry={7} />
            <path d="M49 130 L49 77 L62 77 L62 130 Z" fill="#8D6E63" />
            <circle cx="43" cy="70" r="24" fill={GRASS.mid} />
            <circle cx="68" cy="62" r="25" fill={GRASS.light} />
            <circle cx="64" cy="85" r="19" fill={GRASS.dark} />
          </g>
        </S>
      ) : (
        // Buisson avec une fleur jaune
        <S h={60}>
          <g transform="translate(1 -56) scale(0.8)">
            <Shadow cx={55} cy={137} rx={34} ry={7} />
            <ellipse cx="36" cy="111" rx="24" ry="17" fill={GRASS.mid} />
            <ellipse cx="61" cy="101" rx="27" ry="22" fill={GRASS.light} />
            <ellipse cx="81" cy="116" rx="18" ry="13" fill={GRASS.dark} />
            <circle cx="58" cy="91" r="4.5" fill="#F7C948" />
            <circle cx="32" cy="104" r="3.5" fill="#F28482" />
          </g>
        </S>
      ),
    scenes: MEADOW_SCENES,
    Border: MeadowBorder,
  },
  {
    id: 'lecture',
    name: 'l’île de la lecture',
    welcome: 'Voici l’île de la lecture ! Ici, tu lis à voix haute, et je t’écoute.',
    land: '#E2D8F3',
    ridge: '#D2C3EC',
    shore: '#F3E3BC',
    Emblem: () => (
      // Livre ouvert
      <S w={44} h={44}>
        <path d="M22 12 Q13 6 4 9 V34 Q13 32 22 37 Q31 32 40 34 V9 Q31 6 22 12 Z" fill="#9B7FD9" />
        <path d="M22 12 Q14 9 8 11 V31 Q15 30 22 33 Q29 30 36 31 V11 Q30 9 22 12 Z" fill="#FFFDF8" />
        <path d="M22 12 V33" stroke="#9B7FD9" strokeWidth="2" />
        <path d="M11 16 H18 M11 21 H18 M26 16 H33 M26 21 H33" stroke="#C9A878" strokeWidth="2" strokeLinecap="round" />
      </S>
    ),
    Decor: ({ i }) =>
      i % 2 === 0 ? (
        // Pile de livres
        <S h={60}>
          <Shadow cx={45} cy={55} rx={30} />
          <rect x="20" y="40" width="50" height="12" rx="3" fill="#F28482" />
          <rect x="24" y="28" width="44" height="12" rx="3" fill="#8ECAE6" />
          <rect x="18" y="16" width="48" height="12" rx="3" fill="#F7C948" />
          <path d="M24 22 H60 M28 34 H62 M26 46 H64" stroke="#fff" strokeWidth="2" opacity="0.6" />
        </S>
      ) : (
        // Arbre rond
        <S>
          <g transform="translate(5 -24) scale(0.72)">
            <Shadow cx={55} cy={137} rx={34} ry={7} />
            <path d="M49 130 L49 77 L62 77 L62 130 Z" fill="#8D6E63" />
            <circle cx="43" cy="70" r="24" fill={GRASS.mid} />
            <circle cx="68" cy="62" r="25" fill={GRASS.light} />
            <circle cx="64" cy="85" r="19" fill={GRASS.dark} />
          </g>
        </S>
      ),
    scenes: MEADOW_SCENES,
    Border: MeadowBorder,
  },
  {
    id: 'syllabes',
    name: 'l’île des syllabes',
    welcome: 'Voici l’île des syllabes !',
    land: '#F5DDB0',
    ridge: '#EBCB94',
    shore: '#FBEFD2',
    soon: 'Voici l’île des syllabes ! Bientôt, on y lira des syllabes ensemble.',
    Emblem: () => (
      // Bulle « ba »
      <S w={44} h={44}>
        <path d="M6 8 H38 a4 4 0 0 1 4 4 V28 a4 4 0 0 1 -4 4 H18 L10 40 V32 H6 a4 4 0 0 1 -4 -4 V12 a4 4 0 0 1 4 -4 Z" fill="#B79CF0" />
        <text x="22" y="26" textAnchor="middle" fontSize="16" fontWeight="700" fill="#fff" fontFamily="Andika, sans-serif">
          ba
        </text>
      </S>
    ),
    Decor: ({ i }) =>
      i % 2 === 0 ? (
        // Palmier sur une petite dune
        <S>
          <Shadow cx={45} cy={75} rx={28} />
          <path d="M18 74 Q26 58 45 57 Q64 58 72 74 Z" fill={SAND.dune} />
          <path d="M30 73 Q38 63 48 65 Q58 62 64 73 Z" fill={SAND.top} />
          <path d="M46 64 Q50 44 42 24" stroke="#A0785A" strokeWidth="6" fill="none" strokeLinecap="round" />
          <path d="M42 24 q-20 -4 -28 8 M42 24 q20 -6 28 6" stroke="#5C9E3B" strokeWidth="7" fill="none" strokeLinecap="round" />
          <path d="M42 24 q-8 -16 -22 -18 M42 24 q10 -16 24 -14" stroke={GRASS.mid} strokeWidth="7" fill="none" strokeLinecap="round" />
          <circle cx="39" cy="28" r="3.5" fill="#8D6E63" />
          <circle cx="46" cy="29" r="3.5" fill="#8D6E63" />
        </S>
      ) : (
        // Cubes de lettres posés sur le sable
        <S h={60}>
          <Shadow cx={45} cy={55} rx={32} />
          <path d="M10 56 Q22 44 45 44 Q68 44 80 56 Z" fill={SAND.top} />
          <rect x="16" y="24" width="28" height="28" rx="5" fill="#8ECAE6" />
          <rect x="46" y="28" width="24" height="24" rx="5" fill="#F7C948" />
          <text x="30" y="45" textAnchor="middle" fontSize="18" fontWeight="700" fill="#fff" fontFamily="Andika, sans-serif">
            b
          </text>
          <text x="58" y="46" textAnchor="middle" fontSize="16" fontWeight="700" fill="#fff" fontFamily="Andika, sans-serif">
            a
          </text>
        </S>
      ),
    scenes: BEACH_SCENES,
    Border: BeachBorder,
  },
]

export const islandOf = (id: string | undefined) => ISLANDS.find((i) => i.id === id) ?? ISLANDS[0]
