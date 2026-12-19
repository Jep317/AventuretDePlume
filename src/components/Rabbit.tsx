import { CompanionFrame, paletteArt, mirror, type CompanionArt, type CompanionProps } from './CompanionKit'
import type { Mood } from './Plume'

/**
 * Caramel, le petit lapin. Grandes oreilles (elles dépassent des chapeaux),
 * museau crème avec nez rose et deux dents, queue pompon, grands pieds.
 */
const L = {
  body: '#E2C9A6',
  dark: '#C9AD86',
  cream: '#FFF6EA',
  pink: '#F4A6B8',
  nose: '#E87D99',
}
const BASE = L

const ear = (L: typeof BASE) => (
  <g>
    <path d="M74 70 Q52 20 66 4 Q86 0 92 64 Z" fill={L.body} />
    <path d="M78 62 Q62 24 70 12 Q82 14 86 60 Z" fill={L.pink} />
  </g>
)

function Mouth({ mood, talking, L }: { mood: Mood; talking: boolean; L: typeof BASE }) {
  const open = mood === 'joy' || mood === 'smile' || mood === 'encourage'
  return (
    <g>
      <ellipse cx="88" cy="120" rx="13" ry="10" fill={L.cream} />
      <ellipse cx="112" cy="120" rx="13" ry="10" fill={L.cream} />
      {mood === 'surprised' ? (
        <ellipse cx="100" cy="128" rx="4" ry="5" fill="#8A3B2A" />
      ) : (
        (open || talking) && <path className="beak-mouth" d="M92 120 Q100 134 108 120 Z" fill="#8A3B2A" />
      )}
      <rect x="95" y="121" width="10" height="8" rx="2" fill="#fff" stroke="#E7DCCB" strokeWidth="1" />
      <path d="M100 121 V129" stroke="#E7DCCB" strokeWidth="1" />
      <path d="M94 110 Q100 106 106 110 Q104 116 100 117 Q96 116 94 110 Z" fill={L.nose} />
    </g>
  )
}

const make = (L: typeof BASE): CompanionArt => ({
  id: 'rabbit',
  body: L.body,
  eyes: { outline: '#2B2B3A', iris: '#8A5426', pupil: '#22160F', brow: L.dark, face: L.body },
  behind: (
    <g>
      <circle cx="154" cy="196" r="15" fill="#FFFFFF" />
      {ear(L)}
      {mirror(ear(L))}
    </g>
  ),
  arm: <path d="M48 118 Q28 136 34 168 Q46 164 56 152 Z" fill={L.dark} />,
  belly: <ellipse cx="100" cy="166" rx="40" ry="40" fill={L.cream} />,
  face: <path d="M100 62 Q146 60 156 92 Q160 124 132 132 Q100 138 68 132 Q40 124 44 92 Q54 60 100 62 Z" fill={L.body} />,
  mouth: (mood, talking) => <Mouth mood={mood} talking={talking} L={L} />,
  feet: (
    <g>
      <ellipse cx="72" cy="212" rx="19" ry="9" fill={L.cream} />
      <ellipse cx="128" cy="212" rx="19" ry="9" fill={L.cream} />
      <ellipse cx="68" cy="212" rx="6" ry="4" fill={L.pink} />
      <ellipse cx="132" cy="212" rx="6" ry="4" fill={L.pink} />
    </g>
  ),
})

/** Couleurs en plus (15 gemmes chacune). */
const VARIANTS: Record<string, Partial<typeof BASE>> = {
  blanc: { body: '#F6F4F0', dark: '#DDD8CF' },
  gris: { body: '#B9BDC8', dark: '#979CAA' },
  chocolat: { body: '#9A6B4A', dark: '#7A5136' },
}

const artOf = paletteArt(BASE, VARIANTS, make)
export const Rabbit = ({ color, ...p }: CompanionProps) => <CompanionFrame art={artOf(color)} {...p} />
