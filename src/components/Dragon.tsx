import { useId, type ReactNode } from 'react'
import { renderLayer } from '../data/wardrobe'
import { COMPANION_BY_ID } from '../data/companions'
import { useSpeaking } from '../audio/voice'
import { Eyes, type EyePalette, type Mood } from './Plume'

/**
 * Pistache, le petit dragon. Même repère (200 × 230) et mêmes points d'ancrage
 * que Plume : corps, yeux, cou, pattes au même endroit, pour que tous les objets
 * du vestiaire lui aillent. À la place des aigrettes : deux cornes ; à la place
 * des ailes de chouette : des ailes de dragon ; en plus : une queue à droite.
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
  mouth: '#8A3B2A',
  outline: '#2B2B3A',
  cheek: '#F7A4A0',
}

const DRAGON_EYES: EyePalette = { outline: D.outline, iris: '#C77D1A', pupil: '#22160F', brow: D.bodyDark, face: D.face }

interface Props {
  mood?: Mood
  size?: number
  accessories?: string[]
  bounceKey?: number | string
  className?: string
  talking?: boolean
}

/** Aile gauche (pivot à l'épaule) ; l'aile droite est son reflet. */
const wing = (
  <g>
    <path d="M52 114 Q30 96 14 82 Q8 104 16 122 Q24 118 28 128 Q28 140 38 142 Q42 152 54 158 Z" fill={D.bodyDark} />
    <path d="M14 82 Q12 98 16 110 Q24 104 26 94 Z" fill={D.spike} />
  </g>
)
const mirror = (el: ReactNode) => <g transform="translate(200 0) scale(-1 1)">{el}</g>

export function Dragon({ mood = 'neutral', size = 160, accessories = [], bounceKey, className = '', talking }: Props) {
  const speaking = useSpeaking()
  const isTalking = talking ?? speaking
  const clipId = `dragon-body-${useId().replace(/:/g, '')}`
  const clip = `url(#${clipId})`
  const acc = accessories
  const wingsUp = mood === 'joy'
  const oneWingUp = mood === 'encourage'
  const c = COMPANION_BY_ID.dragon

  return (
    <svg
      key={bounceKey}
      className={`plume dragon ${bounceKey !== undefined ? 'plume-bounce' : ''} ${className}`}
      viewBox="0 0 200 230"
      width={size}
      height={size * 1.15}
      role="img"
      aria-label={`${c.name} ${c.kind}`}
    >
      <defs>
        <clipPath id={clipId}>
          <ellipse cx="100" cy="132" rx="64" ry="78" />
        </clipPath>
      </defs>
      {renderLayer('back', acc, clip, 'dragon')}

      {/* Queue (derrière le corps, dépasse à droite) */}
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

      {/* Ailes */}
      <g className="wing wing-left" style={{ transformOrigin: '48px 128px', transform: wingsUp ? 'rotate(35deg)' : 'none' }}>
        {wing}
      </g>
      <g className="wing wing-right" style={{ transformOrigin: '152px 128px', transform: wingsUp || oneWingUp ? 'rotate(-35deg)' : 'none' }}>
        {mirror(wing)}
      </g>

      {/* Corps et ventre rayé */}
      <ellipse cx="100" cy="132" rx="64" ry="78" fill={D.body} />
      <ellipse cx="100" cy="164" rx="42" ry="42" fill={D.belly} />
      <g stroke={D.stripe} strokeWidth="3" fill="none" strokeLinecap="round">
        <path d="M66 148 Q100 156 134 148" />
        <path d="M62 166 Q100 174 138 166" />
        <path d="M68 184 Q100 192 132 184" />
      </g>

      {renderLayer('body', acc, clip, 'dragon')}

      {/* Visage */}
      <path d="M100 62 Q146 60 156 92 Q160 124 132 132 Q100 138 68 132 Q40 124 44 92 Q54 60 100 62 Z" fill={D.face} />

      {(mood === 'smile' || mood === 'joy' || mood === 'encourage') && (
        <g fill={D.cheek} opacity="0.55">
          <ellipse cx="56" cy="118" rx="9" ry="5" />
          <ellipse cx="144" cy="118" rx="9" ry="5" />
        </g>
      )}

      <Eyes mood={mood} pal={DRAGON_EYES} />
      <Snout mood={mood} talking={isTalking} />

      {renderLayer('neck', acc, clip, 'dragon')}
      {renderLayer('eyes', acc, clip, 'dragon')}
      {renderLayer('head', acc, clip, 'dragon')}

      {/* Pattes à trois griffes */}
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
      {renderLayer('feet', acc, clip, 'dragon')}
    </svg>
  )
}

/** Museau : narines, et une bouche qui sourit ou s'ouvre quand il parle. */
function Snout({ mood, talking }: { mood: Mood; talking: boolean }) {
  const open = mood === 'joy' || mood === 'smile' || mood === 'encourage'
  return (
    <g className={talking ? 'beak-talk' : ''}>
      <ellipse cx="100" cy="118" rx="24" ry="15" fill={D.snout} />
      <ellipse cx="92" cy="113" rx="3" ry="2.2" fill={D.nostril} />
      <ellipse cx="108" cy="113" rx="3" ry="2.2" fill={D.nostril} />
      {mood === 'surprised' ? (
        <ellipse cx="100" cy="125" rx="5" ry="6" fill={D.mouth} />
      ) : open || talking ? (
        <path className="beak-mouth" d="M88 121 Q100 136 112 121 Q100 125 88 121 Z" fill={D.mouth} />
      ) : (
        <path d="M89 122 Q100 130 111 122" stroke={D.mouth} strokeWidth="3" fill="none" strokeLinecap="round" />
      )}
    </g>
  )
}
