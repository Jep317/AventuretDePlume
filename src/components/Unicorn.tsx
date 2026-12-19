import { CompanionFrame, paletteArt, mirror, type CompanionArt, type CompanionProps } from './CompanionKit'

/**
 * Paillette, la petite licorne. Crinière et queue arc-en-ciel pastel, petites
 * oreilles, corne dorée (cachée sous un chapeau, comme l'antenne du robot),
 * museau rose, cils, sabots.
 */
const U = {
  body: '#F7F2FB',
  dark: '#E3D6F2',
  snout: '#F9DDE8',
  nostril: '#D98CA8',
  hoof: '#B79CF0',
  inner: '#F4A6B8',
}
const BASE = U
const MANE = ['#F28AB2', '#B79CF0', '#8FD3F4', '#A4D66E', '#F7D038']

const earShape = (U: typeof BASE) => (
  <g>
    <path d="M62 70 L58 38 Q72 46 80 62 Z" fill={U.dark} />
    <path d="M64 64 L62 46 Q70 52 75 61 Z" fill={U.inner} />
  </g>
)

const make = (U: typeof BASE): CompanionArt => ({
  id: 'unicorn',
  body: U.body,
  eyes: { outline: '#2B2B3A', iris: '#7B5CC4', pupil: '#24173F', brow: '#B79CF0', face: U.body },
  top: (
    <g>
      <path d="M92 62 L100 22 L108 62 Z" fill="#F7C948" />
      <path d="M94 52 L106 48 M96 42 L104 38" stroke="#E3AE2B" strokeWidth="3" strokeLinecap="round" />
    </g>
  ),
  behind: (
    <g strokeWidth="10" strokeLinecap="round" fill="none">
      {/* Queue arc-en-ciel */}
      <path d="M146 190 Q178 186 184 160" stroke={MANE[0]} />
      <path d="M148 197 Q184 198 192 176" stroke={MANE[1]} />
      <path d="M148 204 Q182 214 194 196" stroke={MANE[2]} />
      {earShape(U)}
      {mirror(earShape(U))}
      {/* Crinière qui descend à gauche */}
      <path d="M102 56 Q60 36 32 74" stroke={MANE[0]} />
      <path d="M96 60 Q50 52 28 94" stroke={MANE[1]} />
      <path d="M90 66 Q44 72 28 114" stroke={MANE[2]} />
      <path d="M86 74 Q44 94 34 134" stroke={MANE[3]} />
    </g>
  ),
  arm: <path d="M46 114 Q22 140 30 178 Q44 172 56 156 Z" fill={U.dark} />,
  belly: <ellipse cx="100" cy="166" rx="40" ry="40" fill="#FFFFFF" />,
  face: <path d="M100 62 Q146 60 156 92 Q160 124 132 132 Q100 138 68 132 Q40 124 44 92 Q54 60 100 62 Z" fill={U.body} />,
  overFace: (
    <g stroke="#2B2B3A" strokeWidth="3" strokeLinecap="round">
      <path d="M54 82 L48 76 M58 77 L54 70 M146 82 L152 76 M142 77 L146 70" />
    </g>
  ),
  mouth: (mood, talking) => {
    const open = mood === 'joy' || mood === 'smile' || mood === 'encourage'
    return (
      <g>
        <ellipse cx="100" cy="120" rx="24" ry="14" fill={U.snout} />
        <ellipse cx="92" cy="115" rx="2.6" ry="2" fill={U.nostril} />
        <ellipse cx="108" cy="115" rx="2.6" ry="2" fill={U.nostril} />
        {mood === 'surprised' ? (
          <ellipse cx="100" cy="126" rx="4" ry="5" fill="#8A3B2A" />
        ) : open || talking ? (
          <path className="beak-mouth" d="M90 122 Q100 134 110 122 Q100 125 90 122 Z" fill="#8A3B2A" />
        ) : (
          <path d="M91 123 Q100 129 109 123" stroke="#8A3B2A" strokeWidth="3" fill="none" strokeLinecap="round" />
        )}
      </g>
    )
  },
  feet: (
    <g fill={U.hoof}>
      <rect x="58" y="202" width="30" height="16" rx="8" />
      <rect x="112" y="202" width="30" height="16" rx="8" />
    </g>
  ),
})

/** Couleurs en plus (15 gemmes chacune). */
const VARIANTS: Record<string, Partial<typeof BASE>> = {
  rose: { body: '#F9D3E3', dark: '#EEB6CD', snout: '#FBE6EF' },
  bleu: { body: '#D3E6F9', dark: '#B3CEEB', snout: '#F9DDE8' },
  violet: { body: '#DCCFF5', dark: '#C3B0EC', hoof: '#F28AB2' },
}

const artOf = paletteArt(BASE, VARIANTS, make)
export const Unicorn = ({ color, ...p }: CompanionProps) => <CompanionFrame art={artOf(color)} {...p} />
