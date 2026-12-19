import { CompanionFrame, paletteArt, SimpleMouth, type CompanionArt, type CompanionProps } from './CompanionKit'

/**
 * Pistache, le petit dragon. À la place des aigrettes : deux cornes et une crête ;
 * à la place des ailes de chouette : des ailes de dragon ; en plus : une queue à droite.
 * Repères pour les objets réservés au dragon : bout des cornes (57, 32) et (143, 32),
 * queue qui passe par (176, 196).
 */
const D = {
  body: '#7CC35A',
  bodyDark: '#5A9E43',
  face: '#C4E8A6',
  snout: '#D8F0C2',
  nostril: '#4E8A3A',
  belly: '#FBE29A',
  stripe: '#E7B85C',
  horn: '#FFF1CC',
  hornDark: '#E6CF95',
  spike: '#F4956A',
}
const BASE = D

const make = (D: typeof BASE): CompanionArt => ({
  id: 'dragon',
  body: D.body,
  eyes: { outline: '#2B2B3A', iris: '#C77D1A', pupil: '#22160F', brow: D.bodyDark, face: D.face },
  behind: (
    <g>
      {/* Queue (dépasse à droite) */}
      <path d="M130 196 Q170 214 184 186" stroke={D.body} strokeWidth="15" fill="none" strokeLinecap="round" />
      <path d="M184 190 L176 176 Q186 164 198 170 Q196 184 184 190 Z" fill={D.spike} />
      {/* Crête et cornes */}
      <g fill={D.spike}>
        <path d="M90 60 L100 40 L110 60 Z" />
        <path d="M72 66 L76 50 L88 60 Z" />
        <path d="M128 66 L124 50 L112 60 Z" />
      </g>
      <path d="M62 72 Q50 54 56 28 Q68 44 78 64 Z" fill={D.horn} />
      <path d="M138 72 Q150 54 144 28 Q132 44 122 64 Z" fill={D.horn} />
      <path d="M58 46 Q64 50 70 52 M142 46 Q136 50 130 52" stroke={D.hornDark} strokeWidth="3" fill="none" strokeLinecap="round" />
    </g>
  ),
  arm: (
    <g>
      <path d="M52 114 Q30 96 14 82 Q8 104 16 122 Q24 118 28 128 Q28 140 38 142 Q42 152 54 158 Z" fill={D.bodyDark} />
      <path d="M14 82 Q12 98 16 110 Q24 104 26 94 Z" fill={D.spike} />
    </g>
  ),
  belly: (
    <g>
      <ellipse cx="100" cy="164" rx="42" ry="42" fill={D.belly} />
      <g stroke={D.stripe} strokeWidth="3" fill="none" strokeLinecap="round">
        <path d="M66 148 Q100 156 134 148" />
        <path d="M62 166 Q100 174 138 166" />
        <path d="M68 184 Q100 192 132 184" />
      </g>
    </g>
  ),
  face: <path d="M100 62 Q146 60 156 92 Q160 124 132 132 Q100 138 68 132 Q40 124 44 92 Q54 60 100 62 Z" fill={D.face} />,
  mouth: (mood, talking) => (
    <g>
      <ellipse cx="100" cy="118" rx="24" ry="15" fill={D.snout} />
      <ellipse cx="92" cy="113" rx="3" ry="2.2" fill={D.nostril} />
      <ellipse cx="108" cy="113" rx="3" ry="2.2" fill={D.nostril} />
      <SimpleMouth mood={mood} talking={talking} />
    </g>
  ),
  feet: (
    <g>
      <ellipse cx="74" cy="210" rx="15" ry="9" fill={D.bodyDark} />
      <ellipse cx="126" cy="210" rx="15" ry="9" fill={D.bodyDark} />
      <g fill={D.horn}>
        <circle cx="63" cy="215" r="3.5" />
        <circle cx="72" cy="218" r="3.5" />
        <circle cx="81" cy="217" r="3.5" />
        <circle cx="137" cy="215" r="3.5" />
        <circle cx="128" cy="218" r="3.5" />
        <circle cx="119" cy="217" r="3.5" />
      </g>
    </g>
  ),
})

/** Couleurs en plus (15 gemmes chacune) : seules les teintes qui changent. */
const VARIANTS: Record<string, Partial<typeof BASE>> = {
  bleu: { body: '#6FA8E8', bodyDark: '#4D86C9', face: '#C5DDF7', snout: '#DCEBFB', nostril: '#3C6AA0' },
  rouge: { body: '#EE6B6B', bodyDark: '#C94D4D', face: '#F8C4C0', snout: '#FBD9D6', nostril: '#A83E3E', spike: '#F7C948' },
  violet: { body: '#A88BE0', bodyDark: '#8466C7', face: '#DDD0F7', snout: '#EAE2FB', nostril: '#6A4FA8', spike: '#7FD3C4' },
}

const artOf = paletteArt(BASE, VARIANTS, make)
export const Dragon = ({ color, ...p }: CompanionProps) => <CompanionFrame art={artOf(color)} {...p} />
