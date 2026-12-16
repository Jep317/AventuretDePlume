/**
 * Les îles de l'archipel, de bas en haut. Pour ajouter une île : ajouter une entrée ici,
 * puis donner `island: '<id>'` aux activités concernées. La carte se recalcule seule.
 */
export interface Island {
  id: string
  /** Nom prononcé par Plume. */
  name: string
  welcome: string
  /** Couleurs de la terre (aplat) et de son rivage. */
  land: string
  shore: string
  /** Petit symbole du panneau de l'île. */
  Emblem: () => React.JSX.Element
  /** Décor discret posé dans les coins libres de l'île. */
  Decor: ((p: { i: number }) => React.JSX.Element)
  /** Phrase quand l'île n'a pas encore d'activité. */
  soon?: string
}

const S = ({ children, w = 90, h = 80 }: { children: React.ReactNode; w?: number; h?: number }) => (
  <svg viewBox={`0 0 ${w} ${h}`} width={w} height={h} aria-hidden="true">
    {children}
  </svg>
)

export const ISLANDS: Island[] = [
  {
    id: 'dictees',
    name: 'l’île des dictées',
    welcome: 'Voici l’île des dictées !',
    land: '#C9E8B4',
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
        // Arbre rond
        <S>
          <ellipse cx="45" cy="74" rx="26" ry="5" fill="#000" opacity="0.06" />
          <rect x="41" y="44" width="8" height="30" rx="3" fill="#A0785A" />
          <circle cx="45" cy="34" r="22" fill="#8BCF4E" />
          <circle cx="32" cy="42" r="13" fill="#7BC043" />
        </S>
      ) : (
        // Buisson fleuri
        <S h={50}>
          <ellipse cx="45" cy="44" rx="30" ry="5" fill="#000" opacity="0.06" />
          <ellipse cx="45" cy="34" rx="30" ry="14" fill="#8BCF4E" />
          <circle cx="32" cy="28" r="4" fill="#F28482" />
          <circle cx="52" cy="25" r="4" fill="#F7C948" />
          <circle cx="62" cy="33" r="4" fill="#F28482" />
        </S>
      ),
  },
  {
    id: 'syllabes',
    name: 'l’île des syllabes',
    welcome: 'Voici l’île des syllabes !',
    land: '#F5DDB0',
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
        // Palmier
        <S>
          <ellipse cx="45" cy="74" rx="24" ry="5" fill="#000" opacity="0.06" />
          <path d="M46 74 Q50 50 42 26" stroke="#A0785A" strokeWidth="6" fill="none" strokeLinecap="round" />
          <path
            d="M42 26 q-20 -4 -28 8 M42 26 q20 -6 28 6 M42 26 q-8 -16 -22 -18 M42 26 q10 -16 24 -14"
            stroke="#5C9E3B"
            strokeWidth="7"
            fill="none"
            strokeLinecap="round"
          />
        </S>
      ) : (
        // Cubes de lettres
        <S h={60}>
          <ellipse cx="45" cy="54" rx="30" ry="5" fill="#000" opacity="0.06" />
          <rect x="16" y="26" width="28" height="28" rx="5" fill="#8ECAE6" />
          <rect x="46" y="30" width="24" height="24" rx="5" fill="#F7C948" />
          <text x="30" y="47" textAnchor="middle" fontSize="18" fontWeight="700" fill="#fff" fontFamily="Andika, sans-serif">
            b
          </text>
          <text x="58" y="48" textAnchor="middle" fontSize="16" fontWeight="700" fill="#fff" fontFamily="Andika, sans-serif">
            a
          </text>
        </S>
      ),
  },
]

export const islandOf = (id: string | undefined) => ISLANDS.find((i) => i.id === id) ?? ISLANDS[0]
