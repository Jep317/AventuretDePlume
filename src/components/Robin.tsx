import { CompanionFrame, paletteArt, mirror, type CompanionArt, type CompanionProps } from './CompanionKit'
import type { Mood } from './Plume'

/**
 * Rubis, le petit rouge-gorge. Dos brun, visage et poitrine orange-rouge,
 * bas du ventre crème, petit bec fin, queue en éventail à droite, pattes fines.
 */
const B = {
  body: '#9A6B4A',
  dark: '#7A5136',
  breast: '#F26B4A',
  cream: '#FFF3E2',
  beak: '#3A2A22',
  leg: '#5A3A2A',
}
const BASE = B

function Beak({ mood, talking, B }: { mood: Mood; talking: boolean; B: typeof BASE }) {
  const open = mood === 'joy' || mood === 'smile' || mood === 'encourage'
  return (
    <g>
      {mood === 'surprised' && <ellipse cx="100" cy="127" rx="4" ry="5" fill="#8A3B2A" />}
      {mood !== 'surprised' && (open || talking) && <path className="beak-mouth" d="M93 117 Q100 130 107 117 Z" fill="#8A3B2A" />}
      <path d="M92 110 Q100 106 108 110 L100 122 Z" fill={B.beak} />
    </g>
  )
}

const leg = (B: typeof BASE) => (
  <g stroke={B.leg} strokeWidth="4" strokeLinecap="round" fill="none">
    <path d="M76 200 V214" />
    <path d="M76 214 L66 220 M76 214 L76 222 M76 214 L86 220" />
  </g>
)

const make = (B: typeof BASE): CompanionArt => ({
  id: 'robin',
  body: B.body,
  eyes: { outline: '#2B2B3A', iris: '#3A2A22', pupil: '#120C08', brow: B.dark, face: B.breast },
  behind: (
    <g>
      <path d="M146 186 L190 204 Q194 190 186 180 Z" fill={B.dark} />
      <path d="M150 194 L184 200" stroke={B.body} strokeWidth="3" strokeLinecap="round" />
    </g>
  ),
  arm: (
    <g>
      <path d="M44 112 Q18 140 30 186 Q44 178 56 160 Z" fill={B.dark} />
      <path d="M30 186 Q32 172 38 164" stroke={B.body} strokeWidth="3" fill="none" strokeLinecap="round" />
    </g>
  ),
  belly: (
    <g>
      <ellipse cx="100" cy="150" rx="50" ry="46" fill={B.breast} />
      <ellipse cx="100" cy="188" rx="30" ry="20" fill={B.cream} />
    </g>
  ),
  face: (
    <path d="M100 66 Q140 62 154 90 Q160 120 132 132 Q100 140 68 132 Q40 120 46 90 Q60 62 100 66 Z" fill={B.breast} />
  ),
  mouth: (mood, talking) => <Beak mood={mood} talking={talking} B={B} />,
  feet: (
    <g>
      {leg(B)}
      {mirror(leg(B))}
    </g>
  ),
})

/** Couleurs en plus (15 gemmes chacune). */
const VARIANTS: Record<string, Partial<typeof BASE>> = {
  bleu: { body: '#6F95C9', dark: '#4F74A6' },
  jaune: { breast: '#F7C948' },
  rose: { breast: '#F28AB2', body: '#8E7A8F', dark: '#6E5B70' },
}

const artOf = paletteArt(BASE, VARIANTS, make)
export const Robin = ({ color, ...p }: CompanionProps) => <CompanionFrame art={artOf(color)} {...p} />
