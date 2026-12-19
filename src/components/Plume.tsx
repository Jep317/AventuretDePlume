import { useId, useLayoutEffect, useRef, useState } from 'react'
import { SLOTS, renderLayer, type Slot } from '../data/wardrobe'
import { useSave } from '../state/store'
import { useSpeaking } from '../audio/voice'

export type Mood = 'neutral' | 'smile' | 'joy' | 'encourage' | 'surprised' | 'sad'

interface Props {
  mood?: Mood
  size?: number
  /** Objets portés (clés « id:couleur ») ; par défaut ceux que l'enfant a choisis. */
  accessories?: string[]
  /** Petit rebond (à changer de valeur pour rejouer l'animation). */
  bounceKey?: number | string
  className?: string
  talking?: boolean
  /** Plume tient une baguette magique dans l'aile droite et l'agite (analyse en cours). */
  wand?: boolean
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
export function Plume({ mood = 'neutral', size = 160, accessories, bounceKey, className = '', talking, wand }: Props) {
  const equipped = useSave((s) => s.equipped)
  const acc = accessories ?? equipped
  const speaking = useSpeaking()
  const isTalking = talking ?? speaking
  const clipId = `plume-body-${useId().replace(/:/g, '')}`
  const clip = `url(#${clipId})`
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
      <defs>
        <clipPath id={clipId}>
          <ellipse cx="100" cy="132" rx="64" ry="78" />
        </clipPath>
      </defs>
      {/* Objets portés derrière Plume (sac, cape…) */}
      {renderLayer('back', acc, clip)}

      {/* Aigrettes */}
      <path d="M54 72 L44 38 Q64 44 80 60 Z" fill={C.tuft} />
      <path d="M146 72 L156 38 Q136 44 120 60 Z" fill={C.tuft} />

      {/* Ailes (arrière quand levées) */}
      <g className="wing wing-left" style={{ transformOrigin: '48px 128px', transform: wingsUp ? 'rotate(35deg)' : 'none' }}>
        <path d="M44 112 Q18 140 30 186 Q44 178 56 160 Z" fill={C.bodyDark} />
        <path d="M30 186 Q32 168 40 160 Q46 172 44 180 Z" fill={C.wingTip} />
      </g>
      {!wand && (
        <g
          className="wing wing-right"
          style={{ transformOrigin: '152px 128px', transform: wingsUp || oneWingUp ? 'rotate(-35deg)' : 'none' }}
        >
          <path d="M156 112 Q182 140 170 186 Q156 178 144 160 Z" fill={C.bodyDark} />
          <path d="M170 186 Q168 168 160 160 Q154 172 156 180 Z" fill={C.wingTip} />
        </g>
      )}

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

      {/* Habits (manteau, pull…) et bretelles */}
      {renderLayer('body', acc, clip)}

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

      {renderLayer('neck', acc, clip)}
      {renderLayer('eyes', acc, clip)}
      {renderLayer('head', acc, clip)}

      {/* Pattes */}
      <g fill={C.feet}>
        <path d="M74 204 q-8 10 -2 14 q4 -6 8 -4 q2 -6 8 -2 q4 -8 -4 -10 Z" />
        <path d="M126 204 q8 10 2 14 q-4 -6 -8 -4 q-2 -6 -8 -2 q-4 -8 4 -10 Z" />
      </g>
      {renderLayer('feet', acc, clip)}

      {/* Aile droite levée, devant, qui tient la baguette (le tout s'agite ensemble) */}
      {wand && (
        <g className="wing-wand">
          <g className="wand-stick">
            <line x1="166" y1="178" x2="184" y2="226" stroke="#6b4423" strokeWidth="7" strokeLinecap="round" />
            <line x1="167" y1="181" x2="171" y2="191" stroke="#c99a62" strokeWidth="2.5" strokeLinecap="round" />
            <g className="wand-star" style={{ transformOrigin: '186px 232px' }}>
              <path
                d="M186 216 l4.6 9.6 10.4 1.4 -7.6 7.2 1.9 10.4 -9.3 -5 -9.3 5 1.9 -10.4 -7.6 -7.2 10.4 -1.4 z"
                fill="#ffd23f"
                stroke="#e09b00"
                strokeWidth="2"
                strokeLinejoin="round"
              />
            </g>
            <g className="wand-sparks" fill="#ffe680">
              <circle cx="206" cy="222" r="3.5" />
              <circle cx="196" cy="252" r="2.8" />
              <circle cx="172" cy="246" r="2.2" />
            </g>
          </g>
          <path d="M156 112 Q182 140 170 186 Q156 178 144 160 Z" fill={C.bodyDark} />
          {/* Bout de l'aile refermé sur le manche */}
          <path d="M160 172 Q172 168 176 182 Q170 192 160 186 Z" fill={C.wingTip} />
        </g>
      )}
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

/**
 * Vignette d'un objet seul, cadrée automatiquement sur le dessin
 * (avec, en option, l'ombre de Plume en fond pour montrer où il se porte).
 */
export function ItemThumb({ itemKey, slot, size = 64, ghost = false }: { itemKey: string; slot: Slot; size?: number; ghost?: boolean }) {
  const clipId = `thumb-body-${useId().replace(/:/g, '')}`
  const clip = `url(#${clipId})`
  const art = useRef<SVGGElement>(null)
  const [view, setView] = useState(() => SLOTS.find((s) => s.id === slot)!.view)
  useLayoutEffect(() => {
    try {
      const b = art.current?.getBBox()
      if (!b || !b.width) return
      const side = Math.max(b.width, b.height) + 8
      const v = `${(b.x + b.width / 2 - side / 2).toFixed(1)} ${(b.y + b.height / 2 - side / 2).toFixed(1)} ${side.toFixed(1)} ${side.toFixed(1)}`
      setView((old) => (old === v ? old : v))
    } catch {
      /* getBBox indisponible : on garde le cadrage de l'emplacement */
    }
  }, [itemKey])
  return (
    <svg viewBox={view} width={size} height={size} className="item-thumb" aria-hidden="true">
      <defs>
        <clipPath id={clipId}>
          <ellipse cx="100" cy="132" rx="64" ry="78" />
        </clipPath>
      </defs>
      {ghost && (
        <g fill="#2B2B3A" opacity="0.07">
          <ellipse cx="100" cy="132" rx="64" ry="78" />
        </g>
      )}
      <g ref={art}>
        {(['back', 'body', 'neck', 'eyes', 'head', 'feet'] as const).map((l) => (
          <g key={l}>{renderLayer(l, [itemKey], clip)}</g>
        ))}
      </g>
    </svg>
  )
}
