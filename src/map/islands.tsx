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
  /** Tout petit détail de paysage (`viewBox 0 0 40 32`), quelques-uns par île. */
  Detail: ((p: { i: number }) => React.JSX.Element)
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

/** Herbes du paysage (communes aux deux îles). */
const GRASS = { light: '#A4D66E', mid: '#8BCF4E', dark: '#77B85A' }
/** Sable (île des syllabes). */
const SAND = { dune: '#E7BE85', top: '#F2CC8F' }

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
    Detail: ({ i }) =>
      [
        // Touffe d'herbe
        <S w={40} h={32} key="g">
          <path d="M12 28 Q11 16 6 10 M20 28 Q20 14 21 6 M28 28 Q29 17 34 12" stroke={GRASS.mid} strokeWidth="4" fill="none" strokeLinecap="round" />
          <path d="M16 28 Q15 20 12 15 M24 28 Q25 20 28 16" stroke={GRASS.dark} strokeWidth="3.5" fill="none" strokeLinecap="round" />
        </S>,
        // Trois fleurs
        <S w={40} h={32} key="f">
          <path d="M11 28 V18 M20 28 V13 M29 28 V19" stroke="#5C9E3B" strokeWidth="2.5" strokeLinecap="round" />
          <circle cx="11" cy="16" r="4.5" fill="#F28482" />
          <circle cx="20" cy="11" r="5" fill="#F7C948" />
          <circle cx="29" cy="17" r="4.5" fill="#B79CF0" />
        </S>,
        // Petit massif
        <S w={40} h={32} key="b">
          <ellipse cx="14" cy="22" rx="10" ry="7" fill={GRASS.mid} />
          <ellipse cx="25" cy="19" rx="11" ry="9" fill={GRASS.light} />
          <circle cx="24" cy="14" r="2.5" fill="#F7C948" />
        </S>,
      ][i % 3],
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
    Detail: ({ i }) =>
      [
        // Petite dune
        <S w={40} h={32} key="d">
          <path d="M3 29 Q9 14 21 14 Q33 15 37 29 Z" fill={SAND.dune} />
          <ellipse cx="20" cy="15" rx="10" ry="4" fill={SAND.top} />
        </S>,
        // Coquillage
        <S w={40} h={32} key="c">
          <path d="M8 26 Q8 8 20 8 Q32 8 32 26 Q20 30 8 26 Z" fill="#F4A6A6" />
          <path d="M14 26 Q14 14 20 10 M20 27 V10 M26 26 Q26 14 20 10" stroke="#F28482" strokeWidth="2" fill="none" strokeLinecap="round" />
        </S>,
        // Herbes des dunes
        <S w={40} h={32} key="h">
          <path d="M14 29 Q10 18 16 6 Q22 18 19 29 Z" fill={GRASS.mid} />
          <path d="M18 29 Q22 16 32 14 Q30 24 21 30 Z" fill={GRASS.dark} />
        </S>,
      ][i % 3],
  },
]

export const islandOf = (id: string | undefined) => ISLANDS.find((i) => i.id === id) ?? ISLANDS[0]
