import { CompanionFrame, SimpleMouth, type CompanionArt, type CompanionProps } from './CompanionKit'

/**
 * Gribouille, le petit dinosaure. Plaques jaunes sur la tête, queue à GAUCHE
 * (le dragon a la sienne à droite), petits bras, taches sur le corps.
 */
const K = {
  body: '#9C8BE0',
  dark: '#7A68C7',
  face: '#D9D0F7',
  snout: '#E8E2FB',
  spot: '#8676D6',
  belly: '#FBE29A',
  stripe: '#E7B85C',
  plate: '#F7C948',
  nail: '#FFF1CC',
}

const ART: CompanionArt = {
  id: 'dino',
  body: K.body,
  eyes: { outline: '#2B2B3A', iris: '#3E9A47', pupil: '#1C2A16', brow: K.dark, face: K.face },
  behind: (
    <g>
      <path d="M72 196 Q34 214 14 194" stroke={K.body} strokeWidth="18" fill="none" strokeLinecap="round" />
      <g fill={K.plate}>
        <path d="M40 198 Q38 184 50 190 Z" />
        <path d="M24 190 Q20 178 32 182 Z" />
        <path d="M80 66 Q80 46 94 56 Z" />
        <path d="M92 58 Q100 34 108 58 Z" />
        <path d="M106 56 Q120 46 120 66 Z" />
      </g>
    </g>
  ),
  arm: <path d="M52 126 Q36 130 34 146 Q40 152 46 146 Q50 140 58 142 Z" fill={K.dark} />,
  belly: (
    <g>
      <g fill={K.spot}>
        <circle cx="52" cy="160" r="6" />
        <circle cx="148" cy="168" r="5" />
        <circle cx="60" cy="186" r="4" />
        <circle cx="140" cy="190" r="4" />
      </g>
      <ellipse cx="100" cy="164" rx="42" ry="42" fill={K.belly} />
      <g stroke={K.stripe} strokeWidth="3" fill="none" strokeLinecap="round">
        <path d="M66 148 Q100 156 134 148" />
        <path d="M62 166 Q100 174 138 166" />
        <path d="M68 184 Q100 192 132 184" />
      </g>
    </g>
  ),
  face: <path d="M100 62 Q146 60 156 92 Q160 124 132 132 Q100 138 68 132 Q40 124 44 92 Q54 60 100 62 Z" fill={K.face} />,
  mouth: (mood, talking) => (
    <g>
      <ellipse cx="100" cy="118" rx="27" ry="15" fill={K.snout} />
      <circle cx="91" cy="112" r="2.4" fill={K.dark} />
      <circle cx="109" cy="112" r="2.4" fill={K.dark} />
      <SimpleMouth mood={mood} talking={talking} />
    </g>
  ),
  feet: (
    <g>
      <ellipse cx="74" cy="210" rx="16" ry="9" fill={K.dark} />
      <ellipse cx="126" cy="210" rx="16" ry="9" fill={K.dark} />
      <g fill={K.nail}>
        <circle cx="63" cy="215" r="3.5" />
        <circle cx="72" cy="218" r="3.5" />
        <circle cx="81" cy="217" r="3.5" />
        <circle cx="137" cy="215" r="3.5" />
        <circle cx="128" cy="218" r="3.5" />
        <circle cx="119" cy="217" r="3.5" />
      </g>
    </g>
  ),
}

export const Dino = (p: CompanionProps) => <CompanionFrame art={ART} {...p} />
