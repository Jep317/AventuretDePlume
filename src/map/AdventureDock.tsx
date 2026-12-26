/**
 * MAQUETTE (21/12) : l'entrée de l'aventure depuis l'île de Plume.
 * Un ponton au pied de la maison, le bateau d'Ondine la loutre amarré, un panneau « Aventure ».
 * Rien ici n'est branché sur le moteur de l'aventure : c'est un aperçu à faire valider.
 */
import { useEffect, useId, useRef, useState } from 'react'
import { Plume } from '../components/Plume'
import { PATIENCE, troisPossible } from '../trois/chargement'
import { CADRE_PONTON, type Ponton } from '../trois/ponton'

/** Ce que dit Plume tant que le bateau n'est pas arrivé. */
export const PAS_ENCORE = 'Le bateau n’est pas encore là… Continue tes dictées, il arrivera bientôt !'

export type DockState = 'avant' | 'premiere' | 'ensuite' | 'courrier'

const WOOD = '#B98A5E'
const WOOD_D = '#8D6E63'
const WOOD_L = '#D4A877'
const VIOLET = '#9B6FE0'


/** Couleurs prises sur les modèles 3D (ondine.png, bateau_loutres.py). */
const FUR = '#8B5A36'
const FUR_D = '#6E4326'
const CREAM = '#EFDCB8'
const BERET = '#2E4A80'
const STRIPE = '#2E4A80'
const SHIRT = '#F7F2E6'
const SCARF = '#D9503C'
const BOAT = {
  hull: '#3F8F8C', trim: '#F3EEDC', bottom: '#B8473A', deck: '#C79B68', lath: '#8E6A42',
  cabin: '#F1E4C6', roof: '#C0533A', port: '#5E8FB0', frame: '#6B4B30', mast: '#8E6A42',
  flag: '#F2C443', buoy: '#F3EEDC', red: '#D04A3A', rope: '#D8BE86',
}

/**
 * Ondine la loutre, de face, de la tête aux cuisses (repère 0 0 80 110), d'après son modèle 3D :
 * béret bleu marine à pompon rouge, grands yeux bruns, museau crème, foulard rouge, marinière
 * à rayures bleu marine, pantalon bleu marine.
 */
export function Ondine({ wave = false, joy = false }: { wave?: boolean; joy?: boolean }) {
  const clip = `ondine-shirt-${useId().replace(/:/g, '')}`
  return (
    <g>
      <defs>
        <clipPath id={clip}>
          <path d="M14 104 Q12 64 40 58 Q68 64 66 104 Z" />
        </clipPath>
      </defs>
      {/* bras gauche (côté de la barre), manche rayée, patte brune */}
      <path d="M20 66 Q10 76 12 88" stroke={SHIRT} strokeWidth="10" strokeLinecap="round" fill="none" />
      <path d="M17 70 l-7 3 M14 77 l-7 2 M13 84 l-7 0" stroke={STRIPE} strokeWidth="2.4" />
      <circle cx="12" cy="91" r="5.4" fill={FUR} />
      {/* bras droit : le long du corps, ou qui salue */}
      {wave ? (
        <g className="ondine-wave">
          <path d="M60 66 Q72 54 70 38" stroke={SHIRT} strokeWidth="10" strokeLinecap="round" fill="none" />
          <path d="M63 60 l7 4 M67 53 l7 2 M69 46 l7 1" stroke={STRIPE} strokeWidth="2.4" />
          <circle cx="70" cy="34" r="6" fill={FUR} />
        </g>
      ) : (
        <g>
          <path d="M60 66 Q70 76 68 88" stroke={SHIRT} strokeWidth="10" strokeLinecap="round" fill="none" />
          <path d="M63 70 l7 3 M66 77 l7 2 M67 84 l7 0" stroke={STRIPE} strokeWidth="2.4" />
          <circle cx="68" cy="91" r="5.4" fill={FUR} />
        </g>
      )}
      {/* pantalon, puis marinière à rayures droites */}
      <rect x="18" y="94" width="44" height="16" rx="6" fill={STRIPE} />
      <path d="M14 104 Q12 64 40 58 Q68 64 66 104 Z" fill={SHIRT} />
      <g clipPath={`url(#${clip})`} stroke={STRIPE} strokeWidth="3.2">
        {[68, 75, 82, 89, 96, 103].map((y) => (
          <path key={y} d={`M10 ${y} H70`} />
        ))}
      </g>
      {/* foulard rouge en triangle */}
      <path d="M26 58 H54 L40 72 Z" fill={SCARF} />
      {/* tête : oreilles roses dedans */}
      <circle cx="20" cy="20" r="6.5" fill={FUR} />
      <circle cx="60" cy="20" r="6.5" fill={FUR} />
      <circle cx="20" cy="20" r="3.4" fill="#E9A3A0" />
      <circle cx="60" cy="20" r="3.4" fill="#E9A3A0" />
      <ellipse cx="40" cy="35" rx="23" ry="22" fill={FUR} />
      <ellipse cx="40" cy="46" rx="15" ry="10.5" fill={CREAM} />
      {/* grands yeux : blanc, iris brun, reflet */}
      {joy ? (
        <g stroke="#22160F" strokeWidth="3" strokeLinecap="round" fill="none">
          <path d="M24 33 q6 -6 12 0" />
          <path d="M44 33 q6 -6 12 0" />
        </g>
      ) : (
        <g>
          <ellipse cx="30" cy="32" rx="7.6" ry="8" fill="#fff" />
          <ellipse cx="50" cy="32" rx="7.6" ry="8" fill="#fff" />
          <circle cx="31" cy="33" r="5" fill="#7A4A22" />
          <circle cx="49" cy="33" r="5" fill="#7A4A22" />
          <circle cx="31" cy="33" r="2.8" fill="#22160F" />
          <circle cx="49" cy="33" r="2.8" fill="#22160F" />
          <circle cx="32.6" cy="31.2" r="1.6" fill="#fff" />
          <circle cx="50.6" cy="31.2" r="1.6" fill="#fff" />
        </g>
      )}
      <g stroke={FUR_D} strokeWidth="2.4" strokeLinecap="round" fill="none">
        <path d="M24 22 q6 -3 11 0" />
        <path d="M45 22 q5 -3 11 0" />
      </g>
      <circle cx="22" cy="44" r="3.6" fill="#F2A0A0" opacity="0.7" />
      <circle cx="58" cy="44" r="3.6" fill="#F2A0A0" opacity="0.7" />
      <ellipse cx="40" cy="42" rx="4.6" ry="3.4" fill="#1F1713" />
      <path d="M33 47 q3.5 4 7 0 q3.5 4 7 0" stroke="#1F1713" strokeWidth="2" fill="none" strokeLinecap="round" />
      <g stroke="#FFFDF8" strokeWidth="1" strokeLinecap="round" opacity="0.9">
        <path d="M30 46 L16 43" />
        <path d="M30 49 L17 50" />
        <path d="M50 46 L64 43" />
        <path d="M50 49 L63 50" />
      </g>
      {/* béret bleu marine un peu penché, pompon rouge */}
      <path d="M20 19 Q22 6 42 7 Q60 8 60 18 Q42 13 20 19 Z" fill={BERET} />
      <circle cx="40" cy="5" r="4.2" fill={SCARF} />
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


/**
 * Le bateau des loutres de profil, d'après bateau_loutres.py (repère 0 0 170 150, proue à droite) :
 * coque rouge en bas, bande turquoise, liseré crème, pont en lattes, cabine crème au toit rouge avec
 * une bouée et deux hublots, mât et fanion jaune, barre franche à l'arrière tenue par Ondine.
 */
function Boat({ state }: { state: DockState }) {
  const here = state !== 'avant'
  return (
    <g className={`dock-boat ${state === 'premiere' ? 'arrives' : ''}`} style={{ opacity: here ? 1 : 0 }}>
      <g className="dock-bob">
        {/* mât et fanion jaune */}
        <rect x="112" y="10" width="4.5" height="80" rx="2" fill={BOAT.mast} />
        <path d="M112 12 H90 V24 H112 Z" fill={BOAT.flag} className="dock-flag" />
        {/* cabine, toit rouge, bouée entre deux hublots */}
        <rect x="68" y="50" width="38" height="42" fill={BOAT.cabin} />
        <rect x="64" y="44" width="46" height="8" rx="1.5" fill={BOAT.roof} />
        <circle cx="76" cy="70" r="4" fill={BOAT.port} stroke={BOAT.frame} strokeWidth="1.5" />
        <circle cx="98" cy="70" r="4" fill={BOAT.port} stroke={BOAT.frame} strokeWidth="1.5" />
        <circle cx="87" cy="70" r="8" fill="none" stroke={BOAT.buoy} strokeWidth="4.5" />
        <path d="M87 62 v3.5 M87 74.5 v3.5 M79 70 h3.5 M91.5 70 h3.5" stroke={BOAT.red} strokeWidth="4.5" />
        {/* Ondine debout à l'arrière (ses jambes sont cachées par la coque) */}
        <g transform="translate(14 22) scale(0.62)">
          <Ondine wave={state === 'premiere' || state === 'courrier'} joy={state === 'premiere'} />
        </g>
        {/* barre franche : du poteau de poupe à la patte d'Ondine */}
        <path d="M8 90 L22 78" stroke={BOAT.lath} strokeWidth="3" strokeLinecap="round" />
        <circle cx="22" cy="78" r="2.6" fill={BOAT.frame} />
        <rect x="5" y="80" width="4" height="12" rx="1.5" fill={BOAT.frame} />
        {/* pont vu un peu de dessus, lattes */}
        <path d="M4 88 H156 L166 92 H4 Z" fill={BOAT.deck} />
        {/* coque : liseré crème, bande turquoise, fond rouge ; proue en pointe à droite */}
        <path d="M4 92 H166 L162 100 H4 Z" fill={BOAT.trim} />
        <path d="M4 97 H164 L158 110 H4 Z" fill={BOAT.hull} />
        <path d="M4 108 H159 L152 124 H6 Z" fill={BOAT.bottom} />
        <path d="M4 101 H162" stroke={BOAT.trim} strokeWidth="1.6" />
        <circle cx="150" cy="89" r="2" fill={BOAT.frame} />
      </g>
      {state === 'premiere' && (
        <g className="dock-letter" transform="translate(30 -8)">
          <Letter />
        </g>
      )}
    </g>
  )
}


/** Le ponton, le panneau « Aventure » et le bateau. Repère 0 0 340 300. */
export function AdventureDock({ state, onOpen }: { state: DockState; onOpen: () => void }) {
  // Le ponton en 3D prend la place du dessin 2D, montré seulement si la 3D manque ou tarde trop.
  const canvas = useRef<HTMLCanvasElement>(null)
  const ponton = useRef<Ponton | null>(null)
  const [pret, setPret] = useState(false)
  const [dessin, setDessin] = useState(() => !troisPossible())
  useEffect(() => {
    if (!troisPossible()) return
    let fini = false
    const tard = setTimeout(() => setDessin(true), PATIENCE)
    void import('../trois/ponton').then(async (m) => {
      const p = await m.monterPonton(canvas.current!, state, (oui) => {
        if (fini) return
        setPret(oui)
        if (!oui) setDessin(true)
      })
      if (fini) return p.detruire()
      ponton.current = p
    }).catch((e) => {
      console.warn('ponton en 3D impossible', e)
      if (!fini) setDessin(true)
    })
    return () => {
      fini = true
      clearTimeout(tard)
      ponton.current?.detruire()
      ponton.current = null
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  useEffect(() => ponton.current?.regler(state), [state, pret])
  const C = CADRE_PONTON
  return (
    <button
      type="button"
      className={`adventure-dock dock-${state} ${pret ? 'relief' : dessin ? '' : 'waiting'}`}
      onClick={onOpen}
      aria-label="L'aventure : monter dans le bateau d'Ondine"
    >
      <svg viewBox="-8 0 372 300" width="372" height="300" aria-hidden="true">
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
          <path d="M156 182 Q156 200 160 210" stroke="#E7D3A8" strokeWidth="3" fill="none" strokeLinecap="round" />
        )}
        {/* caisse et lanterne sur le ponton */}
        <rect x="92" y="96" width="22" height="20" rx="3" fill="#C98F55" />
        <path d="M92 106 h22 M103 96 v20" stroke="#A9733F" strokeWidth="2" />
        <rect x="126" y="62" width="14" height="18" rx="4" fill="#F7C948" className="dock-lantern" />
        <rect x="128" y="56" width="10" height="6" rx="2" fill={WOOD_D} />

        {/* bateau amarré à droite du ponton */}
        <g transform="translate(150 106) scale(1.22)">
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
      <canvas ref={canvas} className="dock-3d" style={{ left: C.x + 8, top: C.y, width: C.l, height: C.h }} aria-hidden="true" />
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
      ? [{ who: 'plume', text: PAS_ENCORE }]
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
            <svg viewBox="0 0 80 112" width="120" height="168" aria-hidden="true">
              <Ondine wave={step === 0} joy={state === 'premiere' && step === 2} />
            </svg>
          ) : (
            <Plume size={110} mood={state === 'avant' ? 'encourage' : 'surprised'} talking={false} />
          )}
        </div>
        <p className="intro-line">
          <b>{l.who === 'ondine' ? 'Ondine' : 'Plume'} :</b> {l.text}
        </p>
        {state !== 'avant' && <p className="intro-note">Réplique proposée, à relire.</p>}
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
