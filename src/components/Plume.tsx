import type { AccessoryId } from '../data/rewards'
import { useSave } from '../state/store'
import { useSpeaking } from '../audio/voice'

export type Mood = 'neutral' | 'smile' | 'joy' | 'encourage' | 'surprised' | 'sad'

interface Props {
  mood?: Mood
  size?: number
  /** Accessoires à afficher ; par défaut ceux que l'enfant a équipés. */
  accessories?: AccessoryId[]
  /** Petit rebond (à changer de valeur pour rejouer l'animation). */
  bounceKey?: number | string
  className?: string
  talking?: boolean
}

const C = {
  body: '#2FB3C2',
  bodyDark: '#1E8FA3',
  tuft: '#2A6FB0',
  face: '#FDF1D6',
  belly: '#FBE29A',
  scallop: '#E7B85C',
  wingTip: '#8BCF4E',
  beak: '#F59A2A',
  beakDark: '#D97B12',
  feet: '#F2A33A',
  iris: '#8A5426',
  pupil: '#22160F',
  outline: '#2B2B3A',
  cheek: '#F7A4A0',
}

/**
 * Plume, la chouette. Un seul dessin SVG, identique sur tous les écrans ;
 * seules les expressions (yeux, sourcils, bec, ailes) et les accessoires changent.
 */
export function Plume({ mood = 'neutral', size = 160, accessories, bounceKey, className = '', talking }: Props) {
  const equipped = useSave((s) => s.equipped)
  const acc = accessories ?? equipped
  const speaking = useSpeaking()
  const isTalking = talking ?? speaking
  const has = (a: AccessoryId) => acc.includes(a)
  const wingsUp = mood === 'joy'
  const oneWingUp = mood === 'encourage'

  return (
    <svg
      key={bounceKey}
      className={`plume ${bounceKey !== undefined ? 'plume-bounce' : ''} ${className}`}
      viewBox="0 0 200 230"
      width={size}
      height={size * 1.15}
      role="img"
      aria-label="Plume la chouette"
    >
      {/* Sac à dos (derrière) */}
      {has('bag') && (
        <g>
          <rect x="138" y="118" width="38" height="54" rx="12" fill="#D9423E" />
          <rect x="143" y="140" width="28" height="22" rx="6" fill="#B8322F" />
          <rect x="154" y="146" width="7" height="6" rx="1.5" fill="#F3D27A" />
        </g>
      )}

      {/* Aigrettes */}
      <path d="M54 72 L44 38 Q64 44 80 60 Z" fill={C.tuft} />
      <path d="M146 72 L156 38 Q136 44 120 60 Z" fill={C.tuft} />

      {/* Ailes (arrière quand levées) */}
      <g className="wing wing-left" style={{ transformOrigin: '48px 128px', transform: wingsUp ? 'rotate(35deg)' : 'none' }}>
        <path d="M44 112 Q18 140 30 186 Q44 178 56 160 Z" fill={C.bodyDark} />
        <path d="M30 186 Q32 168 40 160 Q46 172 44 180 Z" fill={C.wingTip} />
      </g>
      <g
        className="wing wing-right"
        style={{ transformOrigin: '152px 128px', transform: wingsUp || oneWingUp ? 'rotate(-35deg)' : 'none' }}
      >
        <path d="M156 112 Q182 140 170 186 Q156 178 144 160 Z" fill={C.bodyDark} />
        <path d="M170 186 Q168 168 160 160 Q154 172 156 180 Z" fill={C.wingTip} />
      </g>

      {/* Corps */}
      <ellipse cx="100" cy="132" rx="64" ry="78" fill={C.body} />
      {/* Ventre */}
      <ellipse cx="100" cy="164" rx="42" ry="42" fill={C.belly} />
      <g stroke={C.scallop} strokeWidth="3" fill="none" strokeLinecap="round">
        <path d="M80 150 q6 6 12 0" />
        <path d="M100 150 q6 6 12 0" />
        <path d="M70 168 q6 6 12 0" />
        <path d="M90 168 q6 6 12 0" />
        <path d="M110 168 q6 6 12 0" />
        <path d="M80 186 q6 6 12 0" />
        <path d="M100 186 q6 6 12 0" />
      </g>

      {/* Bretelles du sac */}
      {has('bag') && (
        <g fill="#D9423E">
          <path d="M138 96 Q150 100 152 124 L146 176 L138 174 L143 126 Q140 108 132 102 Z" />
          <rect x="140" y="140" width="10" height="8" rx="2" fill="#C9CBD2" />
        </g>
      )}

      {/* Masque du visage */}
      <path
        d="M100 70 Q84 56 68 60 Q40 66 40 96 Q42 124 70 130 Q88 132 100 124 Q112 132 130 130 Q158 124 160 96 Q160 66 132 60 Q116 56 100 70 Z"
        fill={C.face}
      />

      {/* Joues */}
      {(mood === 'smile' || mood === 'joy' || mood === 'encourage') && (
        <g fill={C.cheek} opacity="0.55">
          <ellipse cx="56" cy="118" rx="9" ry="5" />
          <ellipse cx="144" cy="118" rx="9" ry="5" />
        </g>
      )}

      <Eyes mood={mood} />

      {/* Bec */}
      <Beak mood={mood} talking={isTalking} />

      {/* Écharpe */}
      {has('scarf') && (
        <g>
          <path d="M50 128 Q100 150 150 128 L152 142 Q100 166 48 142 Z" fill="#E8505B" />
          <path d="M66 136 l4 16 M84 141 l2 17 M104 143 l0 17 M124 140 l-2 17" stroke="#F7C948" strokeWidth="5" />
          <path d="M120 146 L132 188 L118 190 L110 150 Z" fill="#E8505B" />
          <path d="M118 182 h15 M116 172 h13" stroke="#F7C948" strokeWidth="4" />
        </g>
      )}

      {/* Lunettes */}
      {has('glasses') && (
        <g fill="rgba(255,255,255,0.18)" stroke="#3D3F8F" strokeWidth="5">
          <circle cx="74" cy="96" r="26" />
          <circle cx="126" cy="96" r="26" />
          <path d="M98 92 Q100 88 102 92" fill="none" />
          <path d="M48 92 L38 88 M152 92 L162 88" />
        </g>
      )}

      {/* Chapeau de magicien */}
      {has('hat') && (
        <g transform="rotate(-8 100 60)">
          <path d="M66 62 Q100 -14 112 2 Q118 30 136 62 Z" fill="#7B5CC4" />
          <ellipse cx="100" cy="62" rx="46" ry="10" fill="#6346AE" />
          <path d="M70 56 Q100 64 132 56 L134 62 Q100 70 68 62 Z" fill="#F7C948" />
          <path d="M104 22 l3 7 7 1 -5 5 1 7 -6 -3 -6 3 1 -7 -5 -5 7 -1 Z" fill="#F7C948" />
        </g>
      )}

      {/* Pattes */}
      <g fill={C.feet}>
        <path d="M74 204 q-8 10 -2 14 q4 -6 8 -4 q2 -6 8 -2 q4 -8 -4 -10 Z" />
        <path d="M126 204 q8 10 2 14 q-4 -6 -8 -4 q-2 -6 -8 -2 q-4 -8 4 -10 Z" />
      </g>
    </svg>
  )
}

function Eyes({ mood }: { mood: Mood }) {
  if (mood === 'joy') {
    return (
      <g stroke={C.outline} strokeWidth="6" fill="none" strokeLinecap="round">
        <path d="M58 100 Q74 82 90 100" />
        <path d="M110 100 Q126 82 142 100" />
      </g>
    )
  }
  const big = mood === 'surprised'
  const r = big ? 23 : 21
  const ir = big ? 13 : 15
  const pr = big ? 7 : 9
  return (
    <g>
      {[74, 126].map((cx) => (
        <g key={cx}>
          <circle cx={cx} cy="96" r={r} fill="#fff" stroke={C.outline} strokeWidth="4" />
          <circle cx={cx} cy="98" r={ir} fill={C.iris} />
          <circle cx={cx} cy="98" r={pr} fill={C.pupil} />
          <circle cx={cx - 3} cy="91" r="4.5" fill="#fff" />
          <circle cx={cx + 6} cy="104" r="2" fill="#fff" opacity="0.8" />
        </g>
      ))}
      {/* Paupières / sourcils selon l'humeur */}
      {mood === 'sad' && (
        <g>
          <path d="M52 84 Q70 74 92 84 L92 78 L52 78 Z" fill={C.face} />
          <path d="M108 84 Q130 74 148 84 L148 78 L108 78 Z" fill={C.face} />
          <path d="M56 70 Q72 66 88 76" stroke={C.tuft} strokeWidth="5" fill="none" strokeLinecap="round" />
          <path d="M144 70 Q128 66 112 76" stroke={C.tuft} strokeWidth="5" fill="none" strokeLinecap="round" />
        </g>
      )}
      {mood === 'surprised' && (
        <g stroke={C.tuft} strokeWidth="5" fill="none" strokeLinecap="round">
          <path d="M58 64 Q74 56 90 64" />
          <path d="M110 64 Q126 56 142 64" />
        </g>
      )}
      {mood === 'encourage' && (
        <g stroke={C.tuft} strokeWidth="5" fill="none" strokeLinecap="round">
          <path d="M60 70 Q74 64 88 70" />
          <path d="M112 70 Q126 64 140 70" />
        </g>
      )}
    </g>
  )
}

function Beak({ mood, talking }: { mood: Mood; talking: boolean }) {
  const open = mood === 'joy' || mood === 'smile' || mood === 'encourage'
  if (mood === 'surprised') {
    return (
      <g>
        <path d="M92 110 Q100 104 108 110 L100 120 Z" fill={C.beak} />
        <ellipse cx="100" cy="126" rx="6" ry="7" fill="#8A3B2A" />
      </g>
    )
  }
  return (
    <g className={talking ? 'beak-talk' : ''}>
      {(open || talking) && <path className="beak-mouth" d="M90 118 Q100 136 110 118 Z" fill="#8A3B2A" />}
      <path d="M89 110 Q100 102 111 110 Q106 122 100 128 Q94 122 89 110 Z" fill={C.beak} />
      <path d="M94 112 Q100 108 106 112" stroke={C.beakDark} strokeWidth="2" fill="none" strokeLinecap="round" />
    </g>
  )
}
