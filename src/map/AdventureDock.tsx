/**
 * MAQUETTE (21/12) : l'entrée de l'aventure depuis l'île de Plume.
 * Un ponton au pied de la maison, le bateau d'Ondine la loutre amarré, un panneau « Aventure ».
 * Rien ici n'est branché sur le moteur de l'aventure : c'est un aperçu à faire valider.
 */
import { useEffect, useState } from 'react'
import { Plume } from '../components/Plume'

export type DockState = 'avant' | 'premiere' | 'ensuite' | 'courrier'

const WOOD = '#B98A5E'
const WOOD_D = '#8D6E63'
const WOOD_L = '#D4A877'
const OTTER = '#9A6744'
const OTTER_D = '#7A4E33'
const MUZZLE = '#F1D9B5'
const NAVY = '#2D3A6B'
const VIOLET = '#9B6FE0'

/** Ondine la loutre, buste (repère 0 0 80 90, bas du buste en y 90). */
export function Ondine({ wave = false, joy = false }: { wave?: boolean; joy?: boolean }) {
  return (
    <g>
      {/* bras qui salue (derrière la tête) */}
      {wave && (
        <g className="ondine-wave">
          <path d="M60 70 Q72 52 70 36" stroke={OTTER} strokeWidth="11" strokeLinecap="round" fill="none" />
          <circle cx="70" cy="34" r="7" fill={OTTER_D} />
        </g>
      )}
      {/* buste : marinière */}
      <path d="M16 90 Q16 60 40 58 Q64 60 64 90 Z" fill="#FFFDF8" />
      <g stroke="#3D6FC4" strokeWidth="4">
        <path d="M18 70 L62 66" />
        <path d="M17 79 L63 75" />
        <path d="M16 88 L64 84" />
      </g>
      {/* foulard rouge */}
      <path d="M26 60 Q40 68 54 60 L50 66 Q40 72 30 66 Z" fill="#E04B4B" />
      <path d="M42 66 L50 80 L40 76 Z" fill="#C53A3A" />
      {/* tête */}
      <circle cx="24" cy="22" r="6" fill={OTTER_D} />
      <circle cx="56" cy="22" r="6" fill={OTTER_D} />
      <ellipse cx="40" cy="36" rx="24" ry="22" fill={OTTER} />
      <ellipse cx="40" cy="46" rx="15" ry="11" fill={MUZZLE} />
      {/* yeux (style des yeux de Plume : ronds, reflets) */}
      {joy ? (
        <g stroke="#22160F" strokeWidth="3" strokeLinecap="round" fill="none">
          <path d="M27 34 q4 -5 8 0" />
          <path d="M45 34 q4 -5 8 0" />
        </g>
      ) : (
        <g>
          <circle cx="31" cy="34" r="4.6" fill="#22160F" />
          <circle cx="49" cy="34" r="4.6" fill="#22160F" />
          <circle cx="32.6" cy="32.4" r="1.6" fill="#fff" />
          <circle cx="50.6" cy="32.4" r="1.6" fill="#fff" />
        </g>
      )}
      <circle cx="25" cy="44" r="3.4" fill="#F7A4A0" opacity="0.6" />
      <circle cx="55" cy="44" r="3.4" fill="#F7A4A0" opacity="0.6" />
      <ellipse cx="40" cy="42" rx="4.4" ry="3.2" fill="#3A2A22" />
      <path d="M35 49 q5 5 10 0" stroke="#3A2A22" strokeWidth="2.2" fill="none" strokeLinecap="round" />
      <g stroke="#FFFDF8" strokeWidth="1.2" strokeLinecap="round" opacity="0.9">
        <path d="M30 46 L18 44" />
        <path d="M30 49 L19 50" />
        <path d="M50 46 L62 44" />
        <path d="M50 49 L61 50" />
      </g>
      {/* béret à pompon */}
      <path d="M18 22 Q22 6 42 8 Q62 10 62 22 Q40 16 18 22 Z" fill={NAVY} />
      <circle cx="44" cy="6" r="4.5" fill="#E04B4B" />
    </g>
  )
}

/** Lettre violette (repère 0 0 36 26). */
const Letter = () => (
  <g>
    <rect x="0" y="0" width="36" height="26" rx="4" fill={VIOLET} />
    <path d="M2 3 L18 15 L34 3" stroke="#7A4FC4" strokeWidth="3" fill="none" strokeLinejoin="round" />
    <circle cx="18" cy="15" r="4" fill="#F7C948" />
  </g>
)

/** Le bateau d'Ondine (repère 0 0 170 150, ligne de flottaison vers y 118). */
function Boat({ state }: { state: DockState }) {
  const here = state !== 'avant'
  return (
    <g className={`dock-boat ${state === 'premiere' ? 'arrives' : ''}`} style={{ opacity: here ? 1 : 0 }}>
      <g className="dock-bob">
        {/* mât et fanion violet */}
        <rect x="60" y="6" width="5" height="78" rx="2" fill={WOOD_D} />
        <path d="M65 8 L96 16 L65 25 Z" fill={VIOLET} />
        {/* cabine */}
        <rect x="88" y="52" width="46" height="40" rx="6" fill="#FFFDF8" />
        <path d="M84 54 L138 54 L134 44 L88 44 Z" fill="#2FB3C2" />
        <circle cx="111" cy="70" r="8" fill="#BFE6F3" stroke="#F4ECDD" strokeWidth="3" />
        {/* Ondine à la barre */}
        <g transform="translate(14 22) scale(0.82)">
          <Ondine wave={state === 'premiere' || state === 'courrier'} joy={state === 'premiere'} />
        </g>
        {/* barre (roue) */}
        <g transform="translate(64 84)">
          <circle r="11" fill="none" stroke={WOOD_D} strokeWidth="3.5" />
          <g stroke={WOOD_D} strokeWidth="3" strokeLinecap="round">
            <path d="M0 -15 V15 M-15 0 H15 M-10.6 -10.6 L10.6 10.6 M-10.6 10.6 L10.6 -10.6" />
          </g>
          <circle r="3.4" fill={WOOD_L} />
        </g>
        {/* coque */}
        <path d="M4 90 H166 Q160 122 136 126 H34 Q12 122 4 90 Z" fill="#E86A5A" />
        <path d="M4 90 H166 Q165 97 163 102 H7 Q5 97 4 90 Z" fill="#FFFDF8" />
        <path d="M8 108 H162" stroke="#C9503F" strokeWidth="3" />
        <circle cx="150" cy="96" r="2.5" fill={WOOD_D} />
        {/* bouée accrochée */}
        <circle cx="30" cy="108" r="9" fill="none" stroke="#FFFDF8" strokeWidth="5" />
        <path d="M30 99 v4 M30 113 v4 M21 108 h4 M35 108 h4" stroke="#E04B4B" strokeWidth="5" />
      </g>
      {/* lettre au-dessus du bateau (première fois) ou pastille courrier */}
      {state === 'premiere' && (
        <g className="dock-letter" transform="translate(96 0)">
          <Letter />
        </g>
      )}
    </g>
  )
}

/** Le ponton, le panneau « Aventure » et le bateau. Repère 0 0 340 300. */
export function AdventureDock({ state, onOpen }: { state: DockState; onOpen: () => void }) {
  return (
    <button
      type="button"
      className={`adventure-dock dock-${state}`}
      onClick={onOpen}
      aria-label="L'aventure : monter dans le bateau d'Ondine"
    >
      <svg viewBox="-8 0 348 300" width="348" height="300" aria-hidden="true">
        {/* rides de l'eau */}
        <g stroke="#fff" strokeWidth="3" strokeLinecap="round" fill="none" opacity="0.7" className="dock-ripples">
          <path d="M150 268 q10 -5 20 0 q10 5 20 0" />
          <path d="M40 240 q8 -4 16 0 q8 4 16 0" />
          <path d="M270 280 q8 -4 16 0 q8 4 16 0" />
        </g>
        {/* ponton (planches) qui part de la plage vers la mer */}
        <ellipse cx="118" cy="252" rx="34" ry="5" fill="#2D3047" opacity="0.06" />
        {[96, 140].map((x) => (
          <rect key={x} x={x - 4} y="150" width="9" height="108" rx="3" fill={WOOD_D} />
        ))}
        {Array.from({ length: 9 }, (_, i) => (
          <rect key={i} x="88" y={44 + i * 22} width="60" height="18" rx="4" fill={i % 2 ? WOOD : WOOD_L} />
        ))}
        {/* poteaux d'amarrage et cordage vers le bateau */}
        <rect x="148" y="176" width="10" height="26" rx="4" fill={WOOD_D} />
        <circle cx="153" cy="176" r="6" fill={WOOD} />
        {state !== 'avant' && (
          <path d="M156 182 Q170 200 186 196" stroke="#E7D3A8" strokeWidth="3" fill="none" strokeLinecap="round" />
        )}
        {/* caisse et lanterne sur le ponton */}
        <rect x="92" y="96" width="22" height="20" rx="3" fill="#C98F55" />
        <path d="M92 106 h22 M103 96 v20" stroke="#A9733F" strokeWidth="2" />
        <rect x="126" y="62" width="14" height="18" rx="4" fill="#F7C948" className="dock-lantern" />
        <rect x="128" y="56" width="10" height="6" rx="2" fill={WOOD_D} />

        {/* bateau amarré à droite du ponton */}
        <g transform="translate(160 132)">
          <Boat state={state} />
        </g>
        {/* au loin : rien avant que l'aventure soit ouverte, sinon un petit phare */}
        {state === 'avant' && (
          <g opacity="0.8">
            <path d="M226 230 q16 -14 32 0 Z" fill="#B4D99A" />
            <rect x="238" y="208" width="8" height="18" fill="#FFFDF8" />
            <rect x="237" y="204" width="10" height="5" fill="#E04B4B" />
          </g>
        )}

        {/* panneau « Aventure » à l'entrée du ponton */}
        <g className={state === 'premiere' ? 'dock-sign glow' : 'dock-sign'}>
          <rect x="22" y="40" width="8" height="70" rx="3" fill={WOOD_D} />
          <rect x="64" y="40" width="8" height="70" rx="3" fill={WOOD_D} />
          <rect x="-6" y="14" width="108" height="40" rx="10" fill={WOOD_L} stroke={WOOD_D} strokeWidth="4" />
          <text x="48" y="41" textAnchor="middle" fontFamily="Andika, sans-serif" fontWeight="700" fontSize="18" fill="#5A3A22">
            Aventure
          </text>
          {/* petite boussole en clou du panneau */}
          <circle cx="48" cy="9" r="9" fill="#FFFDF8" stroke={WOOD_D} strokeWidth="3" />
          <path d="M48 2 L51 9 L48 16 L45 9 Z" fill="#E04B4B" />
        </g>
      </svg>
      {state === 'courrier' && (
        <span className="dock-mail">
          <svg viewBox="0 0 36 26" width="26" height="19" aria-hidden="true">
            <Letter />
          </svg>
          1
        </span>
      )}
      {state === 'premiere' && <span className="dock-tap" aria-hidden="true" />}
    </button>
  )
}

/**
 * Fenêtre de la première fois. Les répliques sont PROPOSÉES, pas relues par Jérémie :
 * elles ne vont nulle part ailleurs que dans cette maquette.
 */
export function AdventureIntro({ state, onClose }: { state: DockState; onClose: () => void }) {
  const [step, setStep] = useState(0)
  useEffect(() => setStep(0), [state])
  const lines =
    state === 'avant'
      ? [{ who: 'plume', text: 'Le bateau n’est pas encore là… Continue tes dictées, il arrivera bientôt !' }]
      : state === 'premiere'
        ? [
            { who: 'ondine', text: 'Ohé, Plume ! Je suis Ondine. J’ai une lettre pour toi : une lettre toute violette !' },
            { who: 'plume', text: 'Pour moi ? Mais qui l’a écrite ?' },
            { who: 'ondine', text: 'Mystère ! Elle vient de mon île. Tu montes à bord ?' },
          ]
        : state === 'courrier'
          ? [{ who: 'ondine', text: 'Du courrier est arrivé sur l’île ! On y va ?' }]
          : [{ who: 'ondine', text: 'On repart, Plume ? Ton aventure t’attend.' }]
  const last = step >= lines.length - 1
  const l = lines[Math.min(step, lines.length - 1)]
  return (
    <div className="overlay" onClick={onClose}>
      <div className="overlay-card adventure-intro" onClick={(e) => e.stopPropagation()}>
        <div className="intro-who">
          {l.who === 'ondine' ? (
            <svg viewBox="0 -6 80 96" width="120" height="144" aria-hidden="true">
              <Ondine wave={step === 0} joy={state === 'premiere' && step === 2} />
            </svg>
          ) : (
            <Plume size={110} mood={state === 'avant' ? 'encourage' : 'surprised'} talking={false} />
          )}
        </div>
        <p className="intro-line">
          <b>{l.who === 'ondine' ? 'Ondine' : 'Plume'} :</b> {l.text}
        </p>
        <p className="intro-note">Réplique proposée, à relire.</p>
        <div className="overlay-actions">
          {state === 'avant' ? (
            <button type="button" className="btn btn-primary" onClick={onClose}>
              D’accord
            </button>
          ) : !last ? (
            <button type="button" className="btn btn-primary" onClick={() => setStep(step + 1)}>
              Suite ▶
            </button>
          ) : (
            <button type="button" className="btn btn-ok" onClick={() => setStep(99)}>
              {state === 'premiere' ? '⛵ Monter à bord' : '⛵ C’est parti'}
            </button>
          )}
        </div>
        {step === 99 && (
          <p className="intro-next">
            Ici, l’écran se fond et la traversée en mer commence (ouverture du prologue en 3D, Ondine à la barre).
            {state === 'courrier' && ' Le bateau dépose Plume directement à la poste pour le courrier du jour.'}
            {state === 'ensuite' && ' L’aventure reprend au dernier tableau joué.'}
          </p>
        )}
      </div>
    </div>
  )
}
