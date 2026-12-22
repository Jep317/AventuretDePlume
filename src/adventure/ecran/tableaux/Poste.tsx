import type { KeyboardEvent, ReactNode } from 'react'
import { Eyes, Plume, type EyePalette } from '../../../components/Plume'
import type { Case } from '../../noyau/types'
import { BarnabeVolume, PlumeVolume } from './Personnages'

/**
 * Tableau d'essai : l'intérieur de la poste de Mirabou.
 * Direction de Jérémie (20/12) : un tableau avec de la profondeur et du détail,
 * dans le style du jeu, pas un dessin à plat. La profondeur vient ici de la
 * perspective (un point de fuite), de plans superposés (un premier plan sombre
 * qui encadre, le fond clair vu par la fenêtre et la porte), de la lumière et
 * des ombres portées. Tout reste du SVG, sans image.
 *
 * En plein écran (paysage), l'image couvre l'écran : sur un téléphone très
 * allongé, le haut et le bas sont rognés. Tout ce qui compte tient donc entre
 * y 90 et y 810 ; le bas de l'image reçoit les bulles et les boutons.
 *
 * Repère 1600 × 900. Point de fuite (800, 300). Mur du fond de x 300 à 1300,
 * de y 130 à 600. Au sol, à la hauteur y, l'échelle vaut (y − 300) / 300.
 */
export interface TableauProps {
  /** Ce que l'enfant peut toucher maintenant : éléments, personnages, et « vers:lieu » pour une sortie. */
  actifs: Set<string>
  onTouch?: (id: string) => void
  /** Les cases du casier, telles que les fiches les nomment. */
  cases: Case[]
  /** Les cases où une lettre est déjà rangée. */
  rangees: string[]
  /** Le bureau est encore couvert de lettres ; la sacoche y attend. */
  enVrac: boolean
  /** Version détaillée (par défaut) ; `false` : le premier jet, plus dépouillé, pour comparer. */
  riche?: boolean
  /** Personnages en volume (essai) ; `false` : les dessins à plat du jeu. */
  volume?: boolean
  /** Le compagnon de l'enfant et sa tenue (clés du vestiaire). */
  compagnon?: string
  tenue?: string[]
}

const VP = { x: 800, y: 300 }
const INK = '#2D3047'
const WOOD = { clair: '#C99A68', moyen: '#A9794F', sombre: '#86593A', nuit: '#5B3F2B' }

/** Un point rapproché du point de fuite : `k` = 1 sur place, 0 au point de fuite. */
const toward = (x: number, y: number, k: number) => `${(VP.x + (x - VP.x) * k).toFixed(1)},${(VP.y + (y - VP.y) * k).toFixed(1)}`

function Zone({ id, actifs, onTouch, label, children }: { id: string; actifs: Set<string>; onTouch?: (id: string) => void; label: string; children: ReactNode }) {
  const on = actifs.has(id) && !!onTouch
  if (!on) return <g>{children}</g>
  const key = (e: KeyboardEvent) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      onTouch(id)
    }
  }
  return (
    <g className="tp-zone" role="button" tabIndex={0} aria-label={label} data-ancre={id} onClick={() => onTouch(id)} onKeyDown={key}>
      {children}
    </g>
  )
}

/** Un colis ficelé, vu de face avec son dessus. */
function Parcel({ x, y, w, h, top = 10, fill = '#D2A46C' }: { x: number; y: number; w: number; h: number; top?: number; fill?: string }) {
  return (
    <g>
      <polygon points={`${x},${y} ${x + w},${y} ${x + w - top * 0.6},${y - top} ${x + top * 0.6},${y - top}`} fill="#E3BC88" />
      <rect x={x} y={y} width={w} height={h} fill={fill} />
      <rect x={x} y={y + h - 6} width={w} height="6" fill={INK} opacity="0.12" />
      <path d={`M${x + w / 2} ${y - top} V${y + h} M${x} ${y + h * 0.45} H${x + w}`} stroke="#F6EBD6" strokeWidth="3" fill="none" />
    </g>
  )
}

/** Une case du casier : on voit ses parois s'enfoncer vers le point de fuite. */
function Hole({ x, y, w, h, lettre }: { x: number; y: number; w: number; h: number; lettre: boolean }) {
  const k = 0.8
  const a = toward(x, y, k)
  const b = toward(x + w, y, k)
  const c = toward(x + w, y + h, k)
  const d = toward(x, y + h, k)
  return (
    <g>
      <polygon points={`${x},${y} ${x + w},${y} ${b} ${a}`} fill={WOOD.nuit} />
      <polygon points={`${x},${y} ${a} ${d} ${x},${y + h}`} fill="#6E4C33" />
      <polygon points={`${x + w},${y} ${b} ${c} ${x + w},${y + h}`} fill="#6E4C33" />
      <polygon points={`${x},${y + h} ${x + w},${y + h} ${c} ${d}`} fill="#9A6E48" />
      <polygon points={`${a} ${b} ${c} ${d}`} fill="#573C2A" />
      {lettre && (
        <g>
          <polygon points={`${x + w * 0.3},${y + h - 4} ${x + w * 0.72},${y + h - 8} ${x + w * 0.7},${y + h * 0.3} ${x + w * 0.28},${y + h * 0.34}`} fill="#FFFDF8" />
          <path d={`M${x + w * 0.29} ${y + h * 0.35} L${x + w * 0.5} ${y + h * 0.58} L${x + w * 0.7} ${y + h * 0.31}`} stroke="#D9CFBA" strokeWidth="2.5" fill="none" />
          <rect x={x + w * 0.58} y={y + h * 0.62} width="12" height="14" fill="#E07A5F" transform={`rotate(-4 ${x + w * 0.6} ${y + h * 0.7})`} />
        </g>
      )}
    </g>
  )
}

const BADGER_EYES: EyePalette = { outline: '#1F2133', iris: '#9A6B3F', pupil: '#1B1410', brow: '#FFFDF8', face: INK }

/**
 * Barnabé le blaireau, bâti comme les compagnons du jeu : un seul corps rond
 * (ellipse 100, 132, 64 × 78), le visage posé dessus, des bras courts, les
 * mêmes yeux. Bougon : paupières basses, sourcils froncés. Repère 200 × 230.
 */
function Barnabe() {
  const flip = (el: ReactNode) => <g transform="translate(200 0) scale(-1 1)">{el}</g>
  const ear = (
    <g>
      <circle cx="50" cy="62" r="18" fill={INK} />
      <circle cx="51" cy="64" r="9" fill="#F4A6A6" />
    </g>
  )
  const arm = (
    <g>
      <path d="M46 118 Q18 146 28 186 Q44 182 58 160 Z" fill="#666976" />
      <path d="M28 186 Q29 170 36 164 Q44 173 42 181 Z" fill={INK} />
    </g>
  )
  const stripe = <path d="M56 62 Q43 96 54 127 Q73 137 92 126 Q86 98 94 56 Q74 51 56 62 Z" fill={INK} />
  return (
    <g>
      <defs>
        <clipPath id="tp-barnabe">
          <ellipse cx="100" cy="132" rx="64" ry="78" />
        </clipPath>
      </defs>
      {ear}
      {flip(ear)}
      {arm}
      {flip(arm)}
      <ellipse cx="100" cy="132" rx="64" ry="78" fill="#7C7F8C" />
      <g clipPath="url(#tp-barnabe)">
        <ellipse cx="100" cy="172" rx="44" ry="46" fill="#C9CCD4" />
        {/* Gilet de facteur */}
        <path d="M30 134 Q58 124 82 138 L88 216 L28 216 Z" fill="#457B9D" />
        <path d="M170 134 Q142 124 118 138 L112 216 L172 216 Z" fill="#457B9D" />
        <path d="M82 138 L88 216 M118 138 L112 216" stroke="#35627F" strokeWidth="3" fill="none" />
        <circle cx="79" cy="160" r="4" fill="#F7C948" />
        <circle cx="82" cy="186" r="4" fill="#F7C948" />
        <path d="M124 150 h22 v12 q-11 8 -22 0 Z" fill="#35627F" />
        {/* Visage blanc aux deux bandes */}
        <path d="M38 96 Q38 54 100 52 Q162 54 162 96 Q162 136 100 138 Q38 136 38 96 Z" fill="#FFFDF8" />
        {stripe}
        {flip(stripe)}
        <ellipse cx="100" cy="200" rx="64" ry="14" fill={INK} opacity="0.1" />
      </g>
      <Eyes mood="neutral" pal={BADGER_EYES} />
      <polygon points="50,72 98,72 98,93 50,83" fill={INK} />
      <polygon points="150,72 102,72 102,93 150,83" fill={INK} />
      <path d="M54 70 L92 84" stroke="#FFFDF8" strokeWidth="6" strokeLinecap="round" />
      <path d="M146 70 L108 84" stroke="#FFFDF8" strokeWidth="6" strokeLinecap="round" />
      <ellipse cx="100" cy="127" rx="23" ry="15" fill="#FFFDF8" />
      <ellipse cx="100" cy="119" rx="11.5" ry="8" fill={INK} />
      <ellipse cx="96" cy="116" rx="3.5" ry="2" fill="#fff" opacity="0.5" />
      <path d="M89 135 Q100 129 111 135" stroke={INK} strokeWidth="3.5" strokeLinecap="round" fill="none" />
      {/* La patte qui reste au sol */}
      <ellipse cx="70" cy="214" rx="21" ry="9" fill={INK} />
    </g>
  )
}

export function Poste({ actifs, onTouch, cases, rangees, enVrac, riche = true, volume = true, compagnon = 'owl', tenue }: TableauProps) {
  const zone = { actifs, onTouch }
  // Casier : 3 colonnes × 2 rangées, une plaque sous chaque case.
  const CX = 620
  const CY = 180
  const cell = (i: number) => ({ x: CX + 14 + (i % 3) * 155.3, y: CY + 14 + Math.floor(i / 3) * 132, w: 141, h: 98 })

  return (
    <svg className="tp" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" role="img" aria-label="La poste de Mirabou">
      <defs>
        <linearGradient id="tp-mur" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#E9CF9F" />
          <stop offset="1" stopColor="#F6E4BC" />
        </linearGradient>
        <linearGradient id="tp-mur-g" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#B9935F" />
          <stop offset="1" stopColor="#E2C594" />
        </linearGradient>
        <linearGradient id="tp-mur-d" x1="1" y1="0" x2="0" y2="0">
          <stop offset="0" stopColor="#C4A06C" />
          <stop offset="1" stopColor="#E8CD9D" />
        </linearGradient>
        <linearGradient id="tp-sol" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#B88656" />
          <stop offset="1" stopColor="#D5A673" />
        </linearGradient>
        <linearGradient id="tp-plafond" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#6B4A36" />
          <stop offset="1" stopColor="#9B7556" />
        </linearGradient>
        <linearGradient id="tp-ciel" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#9FD6EE" />
          <stop offset="1" stopColor="#E6F6F8" />
        </linearGradient>
        <linearGradient id="tp-rayon" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#FFF3C4" stopOpacity="0.55" />
          <stop offset="1" stopColor="#FFF3C4" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="tp-rayon-d" x1="1" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#FFF6D6" stopOpacity="0.6" />
          <stop offset="1" stopColor="#FFF6D6" stopOpacity="0" />
        </linearGradient>
        <radialGradient id="tp-lampe" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#FFE9A6" stopOpacity="0.75" />
          <stop offset="1" stopColor="#FFE9A6" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="tp-bords" cx="0.5" cy="0.45" r="0.75">
          <stop offset="0.55" stopColor={INK} stopOpacity="0" />
          <stop offset="1" stopColor={INK} stopOpacity="0.5" />
        </radialGradient>
        <clipPath id="tp-fenetre">
          <polygon points="60,187 225,213 225,418 60,452" />
        </clipPath>
        <clipPath id="tp-porte">
          <polygon points="1390,266 1545,257 1545,747 1390,654" />
        </clipPath>
        <pattern id="tp-papier" width="56" height="56" patternUnits="userSpaceOnUse">
          <path d="M28 8 L34 18 L28 28 L22 18 Z" fill="#C99A5B" opacity="0.22" />
          <circle cx="0" cy="42" r="3" fill="#C99A5B" opacity="0.2" />
          <circle cx="56" cy="42" r="3" fill="#C99A5B" opacity="0.2" />
        </pattern>
        <linearGradient id="tp-vitre" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity="0.5" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
      </defs>

      {/* ── La pièce : plafond, murs, sol ── */}
      <polygon points="0,0 1600,0 1600,28 1300,130 300,130 0,28" fill="url(#tp-plafond)" />
      <polygon points="94,60 1506,60 1460,76 140,76" fill="#5B3F2B" />
      <polygon points="212,100 1388,100 1356,111 244,111" fill="#6A4A35" />
      <rect x="300" y="130" width="1000" height="470" fill="url(#tp-mur)" />
      {riche && (
        <g>
          <rect x="300" y="130" width="1000" height="342" fill="url(#tp-papier)" />
          <rect x="300" y="130" width="1000" height="26" fill={INK} opacity="0.08" />
          <polygon points="150,80 1450,80 1420,90 180,90" fill="#5F4331" />
          <path d="M300 130 L360 130 M300 130 L300 196 M300 130 L346 176 M318 130 Q322 152 300 150 M338 130 Q344 172 300 172" stroke="#fff" strokeWidth="1.6" fill="none" opacity="0.55" />
        </g>
      )}
      <polygon points="0,28 300,130 300,600 0,780" fill="url(#tp-mur-g)" />
      <polygon points="1600,28 1300,130 1300,600 1600,780" fill="url(#tp-mur-d)" />
      {/* Lambris */}
      <rect x="300" y="480" width="1000" height="120" fill="#B98A5E" />
      <rect x="300" y="472" width="1000" height="12" fill="#D2A678" />
      {Array.from({ length: 19 }, (_, i) => (
        <rect key={i} x={350 + i * 50} y="486" width="3" height="110" fill="#9B6F48" opacity="0.6" />
      ))}
      <polygon points="0,588 300,480 300,600 0,780" fill="#9C7149" />
      <polygon points="0,576 300,472 300,484 0,594" fill="#B88D60" />
      <polygon points="1600,588 1300,480 1300,600 1600,780" fill="#A87B51" />
      <polygon points="1600,576 1300,472 1300,484 1600,594" fill="#C39869" />
      {/* Angles de la pièce, un peu plus sombres */}
      <rect x="296" y="130" width="8" height="470" fill={INK} opacity="0.1" />
      <rect x="1296" y="130" width="8" height="470" fill={INK} opacity="0.1" />
      {riche && (
        <g>
          <rect x="300" y="586" width="1000" height="14" fill="#8E6540" />
          {[50, 100, 150, 200, 250].map((x) => (
            <line key={x} x1={x} y1={594 - x * 0.37} x2={x} y2={780 - x * 0.6} stroke="#7E5837" strokeWidth="3" opacity="0.55" />
          ))}
          {[1350, 1400, 1450, 1500, 1550].map((x) => (
            <line key={x} x1={x} y1={594 - (1600 - x) * 0.37} x2={x} y2={780 - (1600 - x) * 0.6} stroke="#8A6340" strokeWidth="3" opacity="0.5" />
          ))}
          {Array.from({ length: 10 }, (_, i) => (
            <rect key={i} x={318 + i * 100} y="500" width="64" height="70" rx="4" fill="none" stroke="#9B6F48" strokeWidth="2.5" opacity="0.5" />
          ))}
        </g>
      )}

      {/* Sol en planches qui filent vers le fond */}
      <polygon points="300,600 1300,600 1600,780 1600,900 0,900 0,780" fill="url(#tp-sol)" />
      {Array.from({ length: 11 }, (_, i) => {
        const xb = 300 + i * 100
        return <line key={i} x1={xb} y1="600" x2={VP.x + (xb - VP.x) * 2} y2="900" stroke="#8E6540" strokeWidth={i % 2 ? 2 : 3} opacity="0.55" />
      })}
      <rect x="300" y="596" width="1000" height="10" fill={INK} opacity="0.14" />
      <path d="M420 640 H506 M640 668 H742 M900 632 H980 M1010 700 H1128 M1150 650 H1226 M700 846 H872 M1040 820 H1230 M240 760 H400" stroke="#8E6540" strokeWidth="2.5" opacity="0.5" />
      {riche && (
        <g stroke="#9A6E45" strokeWidth="2" fill="none" opacity="0.45" strokeLinecap="round">
          <path d="M452 622 Q470 618 500 624 M700 624 Q740 618 770 626 M980 640 Q1020 634 1060 642 M1180 626 Q1210 622 1240 628" />
          <path d="M360 706 Q420 696 470 708 M610 742 Q680 732 730 746 M1060 760 Q1140 750 1200 764 M1320 800 Q1380 790 1440 806" />
          <path d="M180 846 Q260 832 330 850 M560 870 Q650 858 720 874 M940 880 Q1040 868 1120 884" />
          <g fill="#7E5837" stroke="none">
            <circle cx="424" cy="644" r="2.5" />
            <circle cx="644" cy="672" r="2.5" />
            <circle cx="904" cy="636" r="2.5" />
            <circle cx="1014" cy="704" r="3" />
            <circle cx="704" cy="850" r="3.5" />
            <circle cx="1044" cy="824" r="3.5" />
          </g>
        </g>
      )}

      {/* ── Fenêtre (mur de gauche) : le village au loin, clair et pâle ── */}
      <g clipPath="url(#tp-fenetre)">
        <rect x="40" y="170" width="200" height="300" fill="url(#tp-ciel)" />
        <ellipse cx="90" cy="250" rx="34" ry="10" fill="#fff" opacity="0.9" />
        <ellipse cx="190" cy="282" rx="26" ry="8" fill="#fff" opacity="0.8" />
        <ellipse cx="170" cy="372" rx="150" ry="40" fill="#C6DDE6" />
        <ellipse cx="50" cy="384" rx="90" ry="30" fill="#CFE6D4" />
        <ellipse cx="120" cy="430" rx="170" ry="70" fill="#CFE8B4" />
        <ellipse cx="210" cy="445" rx="120" ry="60" fill="#B6DC96" />
        <polygon points="84,372 116,348 148,372" fill="#E59A82" />
        <rect x="90" y="372" width="52" height="40" fill="#FBF1DC" />
        <polygon points="150,384 176,364 202,384" fill="#D98A72" />
        <rect x="155" y="384" width="42" height="36" fill="#F7E9CE" />
        <circle cx="72" cy="392" r="20" fill="#9FCF7C" />
        <rect x="69" y="404" width="6" height="20" fill="#A98566" />
        {riche && (
          <g>
            <circle cx="196" cy="226" r="20" fill="#FFF3C4" opacity="0.9" />
            <path d="M100 286 q6 -6 12 0 q6 -6 12 0 M160 256 q5 -5 10 0 q5 -5 10 0" stroke="#5E7C91" strokeWidth="2" fill="none" strokeLinecap="round" />
            <rect x="104" y="384" width="12" height="14" fill="#BFE3F0" />
            <rect x="170" y="394" width="10" height="12" fill="#BFE3F0" />
            <rect x="128" y="352" width="8" height="14" fill="#D98A72" />
            <circle cx="218" cy="402" r="16" fill="#8CC56C" />
          </g>
        )}
      </g>
      <polygon points="60,187 225,213 225,418 60,452" fill="none" stroke={WOOD.sombre} strokeWidth="12" strokeLinejoin="round" />
      <path d="M142.5 200 V435 M60 319.5 L225 315.5" stroke={WOOD.sombre} strokeWidth="7" />
      {riche && (
        <g>
          <polygon points="70,200 112,206 80,300 70,300" fill="url(#tp-vitre)" />
          <polygon points="152,214 188,220 160,300 152,298" fill="url(#tp-vitre)" />
          <polygon points="60,187 225,213 225,222 60,198" fill={INK} opacity="0.14" />
        </g>
      )}
      <polygon points="38,456 236,420 262,436 34,480" fill={WOOD.clair} />
      <polygon points="34,480 262,436 262,446 34,492" fill={WOOD.sombre} />
      {/* Rideaux */}
      <path d="M44 160 Q70 250 52 330 Q40 400 50 462 L26 470 L26 150 Z" fill="#E07A5F" />
      <path d="M44 160 Q70 250 52 330" stroke="#B85C46" strokeWidth="4" fill="none" />
      <path d="M240 196 Q222 270 236 330 Q246 380 238 424 L262 420 L262 192 Z" fill="#D46E55" />
      <polygon points="20,140 270,186 270,204 20,164" fill={WOOD.sombre} />
      {riche && (
        <g>
          <path d="M30 170 Q52 240 40 320 M34 300 Q44 380 36 440" stroke="#B85C46" strokeWidth="3" fill="none" opacity="0.7" />
          <path d="M250 210 Q236 280 248 340 M252 330 Q256 380 250 416" stroke="#B85C46" strokeWidth="3" fill="none" opacity="0.7" />
          <path d="M24 336 Q44 350 58 332" stroke="#F7C948" strokeWidth="6" fill="none" strokeLinecap="round" />
          <path d="M232 334 Q248 346 262 332" stroke="#F7C948" strokeWidth="6" fill="none" strokeLinecap="round" />
          {[50, 100, 150, 200, 250].map((x) => (
            <circle key={x} cx={x} cy={150 + x * 0.184} r="7" fill="none" stroke="#C9A227" strokeWidth="3" />
          ))}
          {/* Arrosoir sur le rebord */}
          <polygon points="84,436 122,430 120,458 88,464" fill="#8ECAE6" />
          <path d="M122 440 L146 428 M84 444 Q66 446 72 460" stroke="#6FAFD0" strokeWidth="5" fill="none" strokeLinecap="round" />
          <circle cx="182" cy="384" r="5" fill="#F7C948" />
          <circle cx="212" cy="376" r="5" fill="#F28482" />
          <circle cx="194" cy="370" r="3" fill="#FFFDF8" />
        </g>
      )}
      {/* Pot de fleurs sur le rebord */}
      <polygon points="182,404 214,398 210,430 188,434" fill="#B85C46" />
      <circle cx="190" cy="392" r="10" fill="#77B85A" />
      <circle cx="206" cy="386" r="11" fill="#8BCF4E" />
      <circle cx="198" cy="378" r="6" fill="#F28482" />

      {/* ── Porte ouverte (mur de droite) : la place au soleil ── */}
      <g clipPath="url(#tp-porte)">
        <rect x="1380" y="240" width="180" height="520" fill="url(#tp-ciel)" />
        <ellipse cx="1470" cy="560" rx="150" ry="60" fill="#CFE8B4" />
        <polygon points="1380,600 1560,600 1560,760 1380,760" fill="#F3E2BE" />
        <polygon points="1400,470 1452,430 1504,470" fill="#E59A82" />
        <rect x="1408" y="470" width="88" height="110" fill="#FBF1DC" />
        <rect x="1440" y="520" width="24" height="60" fill="#C9A27A" />
        <rect x="1418" y="490" width="20" height="20" fill="#BFE3F0" />
        <circle cx="1528" cy="470" r="46" fill="#9FCF7C" />
        <circle cx="1506" cy="500" r="30" fill="#8CC56C" />
        <rect x="1522" y="500" width="10" height="100" fill="#A98566" />
        <ellipse cx="1430" cy="640" rx="26" ry="6" fill="#E2CDA2" />
        <ellipse cx="1500" cy="676" rx="34" ry="7" fill="#E2CDA2" />
        <ellipse cx="1440" cy="700" rx="30" ry="6" fill="#E2CDA2" />
        {riche && (
          <g>
            <ellipse cx="1470" cy="604" rx="40" ry="9" fill="#B9C2CC" />
            <rect x="1436" y="584" width="68" height="20" fill="#C9D1DA" />
            <ellipse cx="1470" cy="584" rx="34" ry="7" fill="#8ECAE6" />
            <rect x="1466" y="556" width="8" height="28" fill="#B9C2CC" />
            <path d="M1470 556 Q1456 562 1454 580 M1470 556 Q1484 562 1486 580" stroke="#BFE3F0" strokeWidth="3" fill="none" />
            <rect x="1470" y="492" width="16" height="16" fill="#BFE3F0" />
            <path d="M1408 470 H1496" stroke="#D98A72" strokeWidth="5" />
            {[
              [1404, 622],
              [1468, 632],
              [1528, 644],
              [1410, 668],
              [1474, 660],
              [1532, 706],
              [1478, 722],
              [1420, 726],
            ].map(([x, y]) => (
              <ellipse key={`${x}-${y}`} cx={x} cy={y} rx="20" ry="5" fill="#DCC69A" />
            ))}
            <circle cx="1520" cy="596" r="10" fill="#F28482" />
            <circle cx="1536" cy="602" r="9" fill="#F7C948" />
            <rect x="1512" y="604" width="34" height="18" fill="#B85C46" />
            <path d="M1400 300 q8 -8 16 0 q8 -8 16 0" stroke="#5E7C91" strokeWidth="2.5" fill="none" strokeLinecap="round" />
          </g>
        )}
      </g>
      <Zone id="vers:village.place" {...zone} label="Sortir sur la place">
        <polygon points="1390,266 1545,257 1545,747 1390,654" fill="#fff" fillOpacity="0.01" stroke={WOOD.sombre} strokeWidth="14" strokeLinejoin="round" />
        {/* Le battant, ouvert vers l'intérieur */}
        <polygon points="1390,266 1336,284 1336,626 1390,654" fill={WOOD.moyen} />
        <polygon points="1380,292 1346,302 1346,440 1380,446" fill={WOOD.sombre} opacity="0.55" />
        <polygon points="1380,470 1346,462 1346,606 1380,624" fill={WOOD.sombre} opacity="0.55" />
        <circle cx="1346" cy="452" r="7" fill="#F7C948" />
        {riche && (
          <g>
            <rect x="1378" y="300" width="12" height="20" fill="#5B5E6B" />
            <rect x="1378" y="590" width="12" height="20" fill="#5B5E6B" />
            <polygon points="1374,372 1352,378 1352,390 1374,386" fill="#C9A227" />
            <path d="M1402 244 Q1380 222 1362 240" stroke="#5B5E6B" strokeWidth="4" fill="none" />
            <path d="M1352 240 Q1362 222 1372 240 L1376 252 H1348 Z" fill="#F7C948" />
            <circle cx="1362" cy="256" r="4" fill="#C9A227" />
          </g>
        )}
      </Zone>
      <polygon points="1390,654 1545,747 1545,760 1390,664" fill="#8A8D96" />
      {/* Paillasson */}
      <polygon points="1352,668 1420,706 1330,742 1268,696" fill="#8FA87A" />
      <polygon points="1352,668 1420,706 1330,742 1268,696" fill="none" stroke="#6F8A5C" strokeWidth="4" />
      {riche && (
        <g>
          <polygon points="1348,684 1392,708 1334,730 1296,700" fill="none" stroke="#6F8A5C" strokeWidth="2.5" strokeDasharray="8 6" />
          {/* Bottes de pluie près de la porte */}
          <ellipse cx="1286" cy="648" rx="34" ry="7" fill={INK} opacity="0.18" />
          <path d="M1262 596 h20 v38 q16 0 18 12 h-38 Z" fill="#F7C948" />
          <path d="M1290 602 h18 v34 q14 0 16 10 h-34 Z" fill="#E0A82E" />
        </g>
      )}

      {/* ── Lumière : par la fenêtre et par la porte ── */}
      <polygon points="225,213 225,418 372,862 770,790 590,634" fill="url(#tp-rayon)" opacity="0.3" />
      {/* Les quatre carreaux de la fenêtre, posés en lumière sur le plancher */}
      <g fill="#FFF0BE" opacity="0.34">
        <polygon points="322,668 452,654 500,722 350,742" />
        <polygon points="468,652 590,634 660,700 518,720" />
        <polygon points="356,760 508,740 566,826 372,862" />
        <polygon points="526,738 670,716 770,790 584,822" />
      </g>
      <polygon points="1390,654 1545,747 1290,884 1110,706" fill="url(#tp-rayon-d)" opacity="0.6" />

      {/* ── Mur du fond : étagères, casier, panneau, pendule ── */}
      {/* Étagères aux colis */}
      <g>
        <rect x="332" y="262" width="250" height="14" fill={INK} opacity="0.12" />
        <rect x="328" y="250" width="258" height="12" fill={WOOD.moyen} />
        <rect x="332" y="392" width="250" height="14" fill={INK} opacity="0.12" />
        <rect x="328" y="380" width="258" height="12" fill={WOOD.moyen} />
        <Parcel x={340} y={200} w={70} h={50} />
        <Parcel x={352} y={166} w={46} h={26} top={8} fill="#C8915A" />
        <Parcel x={424} y={214} w={54} h={36} top={8} fill="#DDB57F" />
        {/* Balance */}
        <path d="M500 250 H560 M530 250 V196 M504 204 H556" stroke="#8C8F9C" strokeWidth="5" strokeLinecap="round" fill="none" />
        <path d="M494 204 Q504 226 514 204 Z M546 204 Q556 226 566 204 Z" fill="#B5B8C4" />
        <circle cx="530" cy="194" r="6" fill="#F7C948" />
        {/* Registres, pot à tampons, rouleau */}
        <rect x="340" y="320" width="18" height="60" fill="#457B9D" />
        <rect x="360" y="312" width="20" height="68" fill="#E07A5F" />
        <rect x="382" y="326" width="16" height="54" fill="#77B85A" />
        <polygon points="400,380 416,318 432,322 420,380" fill="#F2CC8F" />
        <rect x="452" y="344" width="44" height="36" rx="6" fill="#A8DADC" />
        <rect x="462" y="324" width="6" height="24" fill={WOOD.sombre} />
        <rect x="478" y="318" width="6" height="30" fill={WOOD.sombre} />
        <ellipse cx="540" cy="368" rx="30" ry="12" fill="#F6EBD6" />
        <ellipse cx="540" cy="368" rx="9" ry="4" fill="#D9CFBA" />
        {/* Trousseau de clés */}
        <circle cx="356" cy="430" r="5" fill={INK} />
        <path d="M356 434 V452" stroke="#C9A227" strokeWidth="3" />
        <circle cx="356" cy="458" r="7" fill="none" stroke="#C9A227" strokeWidth="3" />
        {riche && (
          <g>
            <path d="M346 262 v22 l-14 -22 Z M566 262 v22 l14 -22 Z M346 392 v22 l-14 -22 Z M566 392 v22 l14 -22 Z" fill={WOOD.sombre} />
            <rect x="328" y="250" width="258" height="3" fill="#D2A678" />
            <rect x="328" y="380" width="258" height="3" fill="#D2A678" />
            {/* Pelote de ficelle, clochette, encres */}
            <circle cx="494" cy="236" r="14" fill="#F2CC8F" />
            <path d="M482 232 Q494 224 506 234 M482 240 Q494 232 506 242" stroke="#D9A85E" strokeWidth="2.5" fill="none" />
            <rect x="340" y="336" width="18" height="6" fill="#F6DFAE" />
            <rect x="360" y="330" width="20" height="6" fill="#F6DFAE" />
            <rect x="382" y="342" width="16" height="5" fill="#FFFDF8" />
            <rect x="504" y="352" width="14" height="28" rx="3" fill="#2D3047" />
            <rect x="507" y="344" width="8" height="10" fill="#8D6E63" />
            <rect x="522" y="358" width="12" height="22" rx="3" fill="#B85C46" />
            <rect x="524" y="351" width="8" height="9" fill="#8D6E63" />
            {/* Boîte aux lettres murale et cadre aux timbres */}
            <rect x="408" y="412" width="112" height="52" rx="3" fill="#FFFDF8" stroke={WOOD.sombre} strokeWidth="6" />
            {['#E07A5F', '#8ECAE6', '#F7C948', '#77B85A', '#B79CF0', '#F28482', '#457B9D', '#F2CC8F'].map((c, i) => (
              <rect key={c} x={418 + (i % 4) * 24} y={420 + Math.floor(i / 4) * 20} width="18" height="15" fill={c} />
            ))}
            <rect x="536" y="406" width="46" height="60" rx="5" fill="#F7C948" />
            <rect x="536" y="406" width="46" height="14" rx="5" fill="#E0A82E" />
            <rect x="544" y="430" width="30" height="5" rx="2.5" fill={INK} />
            <rect x="536" y="462" width="46" height="6" fill={INK} opacity="0.14" />
          </g>
        )}
      </g>

      {/* Le casier de tri */}
      <Zone id="casier-de-tri" {...zone} label="Le casier de tri">
        <rect x={CX + 10} y={CY + 296} width="470" height="12" fill={INK} opacity="0.14" />
        <polygon points={`${CX - 12},${CY} ${CX + 492},${CY} ${CX + 480},${CY - 20} ${CX},${CY - 20}`} fill={WOOD.clair} />
        <rect x={CX} y={CY} width="480" height="290" rx="4" fill={WOOD.moyen} />
        <rect x={CX} y={CY} width="480" height="8" fill={WOOD.sombre} opacity="0.5" />
        {cases.slice(0, 6).map((c, i) => {
          const r = cell(i)
          return (
            <g key={c.id}>
              <Hole {...r} lettre={rangees.includes(c.id)} />
              <rect x={r.x + 8} y={r.y + r.h + 6} width={r.w - 16} height="24" rx="5" fill="#F6DFAE" />
              <text x={r.x + r.w / 2} y={r.y + r.h + 25} textAnchor="middle" fontFamily="Andika, sans-serif" fontWeight="700" fontSize="20" fill={INK}>
                {c.etiquette ?? ''}
              </text>
            </g>
          )
        })}
      </Zone>
      {riche && (
        <g>
          {/* Sur le casier : registres, globe, lampe-tempête, cactus */}
          <rect x={CX + 30} y={CY - 34} width="74" height="14" fill="#457B9D" />
          <rect x={CX + 36} y={CY - 46} width="62" height="12" fill="#E07A5F" />
          <rect x={CX + 42} y={CY - 56} width="52" height="10" fill="#F2CC8F" />
          <circle cx={CX + 196} cy={CY - 46} r="24" fill="#8ECAE6" />
          <path d={`M${CX + 180} ${CY - 56} q10 -6 18 2 q10 2 6 14 q-10 6 -16 -2 Z`} fill="#A4D66E" />
          <path d={`M${CX + 172} ${CY - 46} A24 24 0 0 0 ${CX + 220} ${CY - 46}`} stroke={WOOD.sombre} strokeWidth="4" fill="none" />
          <rect x={CX + 190} y={CY - 24} width="12" height="6" fill={WOOD.sombre} />
          <rect x={CX + 330} y={CY - 30} width="34" height="10" rx="3" fill="#5B5E6B" />
          <path d={`M${CX + 334} ${CY - 30} q-6 -22 13 -30 q19 8 13 30 Z`} fill="#FFF3C4" stroke="#5B5E6B" strokeWidth="3" />
          <path d={`M${CX + 340} ${CY - 60} q7 -14 14 0`} stroke="#5B5E6B" strokeWidth="3" fill="none" />
          <circle cx={CX + 347} cy={CY - 40} r="5" fill="#F39C4A" />
          <polygon points={`${CX + 410},${CY - 20} ${CX + 446},${CY - 20} ${CX + 441},${CY - 42} ${CX + 415},${CY - 42}`} fill="#B85C46" />
          <ellipse cx={CX + 428} cy={CY - 56} rx="12" ry="18" fill="#77B85A" />
          <ellipse cx={CX + 414} cy={CY - 48} rx="6" ry="9" fill="#8BCF4E" />
          <circle cx={CX + 428} cy={CY - 74} r="4" fill="#F28482" />
          {/* Veines du bois et vis des plaques */}
          <path d={`M${CX + 6} ${CY + 40} V${CY + 250} M${CX + 474} ${CY + 30} V${CY + 260}`} stroke={WOOD.sombre} strokeWidth="2" opacity="0.4" />
          {cases.slice(0, 6).map((c, i) => {
            const r = cell(i)
            return (
              <g key={c.id} fill="#C9A227">
                <circle cx={r.x + 15} cy={r.y + r.h + 18} r="2.5" />
                <circle cx={r.x + r.w - 15} cy={r.y + r.h + 18} r="2.5" />
              </g>
            )
          })}
          {/* Le meuble à petits tiroirs, sous le casier */}
          <rect x={CX - 8} y="592" width="496" height="12" fill={INK} opacity="0.16" />
          <polygon points={`${CX - 10},488 ${CX + 490},488 ${CX + 480},474 ${CX},474`} fill="#D9AE7E" />
          <rect x={CX - 10} y="488" width="500" height="108" fill={WOOD.moyen} />
          <rect x={CX - 10} y="488" width="500" height="6" fill={WOOD.sombre} opacity="0.4" />
          {Array.from({ length: 12 }, (_, i) => {
            const x = CX + 2 + (i % 6) * 81
            const y = 500 + Math.floor(i / 6) * 46
            return (
              <g key={i}>
                <rect x={x} y={y} width="70" height="38" rx="3" fill={WOOD.clair} />
                <rect x={x} y={y + 32} width="70" height="6" rx="3" fill={WOOD.sombre} opacity="0.25" />
                <rect x={x + 22} y={y + 8} width="26" height="10" rx="2" fill="#F6DFAE" />
                <circle cx={x + 35} cy={y + 27} r="4" fill="#C9A227" />
              </g>
            )
          })}
        </g>
      )}

      {/* Panneau de liège, pendule, patère */}
      <g>
        <rect x="1132" y="232" width="150" height="124" fill={INK} opacity="0.12" />
        <rect x="1126" y="224" width="150" height="124" rx="4" fill="#C9965E" stroke={WOOD.sombre} strokeWidth="8" />
        <rect x="1140" y="238" width="44" height="54" fill="#FFFDF8" transform="rotate(-4 1162 265)" />
        <rect x="1196" y="240" width="60" height="38" fill="#F6EBD6" transform="rotate(3 1226 259)" />
        <rect x="1190" y="290" width="46" height="44" fill="#BFE3F0" transform="rotate(-2 1213 312)" />
        <rect x="1146" y="302" width="34" height="30" fill="#F4A6A6" transform="rotate(5 1163 317)" />
        {[
          [1160, 242],
          [1226, 244],
          [1212, 294],
          [1164, 304],
        ].map(([x, y]) => (
          <circle key={`${x}`} cx={x} cy={y} r="4" fill="#D9534F" />
        ))}
        <circle cx="1204" cy="180" r="30" fill={WOOD.sombre} />
        <circle cx="1204" cy="180" r="23" fill="#FFFDF8" />
        <path d="M1204 180 V164 M1204 180 L1215 186" stroke={INK} strokeWidth="4" strokeLinecap="round" />
        <rect x="1150" y="392" width="110" height="10" rx="5" fill={WOOD.sombre} />
        <circle cx="1172" cy="404" r="6" fill="#C9A227" />
        <circle cx="1236" cy="404" r="6" fill="#C9A227" />
        <path d="M1172 408 Q1150 440 1160 470 Q1180 480 1192 468 Q1196 436 1172 408 Z" fill="#457B9D" />
        <path d="M1236 408 Q1232 428 1236 446" stroke="#8D6E63" strokeWidth="4" fill="none" />
        <ellipse cx="1236" cy="452" rx="16" ry="9" fill="#E07A5F" />
        {riche && (
          <g>
            <g stroke="#B9B2A0" strokeWidth="2" strokeLinecap="round">
              <path d="M1148 252 h28 M1148 262 h24 M1148 272 h28 M1204 252 h44 M1204 262 h36 M1198 304 h30 M1198 314 h24" />
            </g>
            {[0, 90, 180, 270].map((a) => (
              <rect key={a} x="1202.5" y="160" width="3" height="6" fill={INK} transform={`rotate(${a} 1204 180)`} />
            ))}
            <rect x="1194" y="208" width="20" height="30" fill={WOOD.sombre} />
            <path d="M1204 214 V232" stroke="#C9A227" strokeWidth="3" />
            <circle cx="1204" cy="234" r="5" fill="#F7C948" />
            {/* La casquette du facteur, à la patère */}
            <path d="M1218 446 Q1236 420 1256 446 Z" fill="#457B9D" />
            <path d="M1214 448 Q1238 456 1266 446 L1262 440 Q1238 446 1218 442 Z" fill="#2D3047" />
            <rect x="1232" y="434" width="10" height="7" rx="2" fill="#F7C948" />
            <path d="M1172 408 Q1150 440 1160 470" stroke="#35627F" strokeWidth="3" fill="none" />
          </g>
        )}
      </g>

      {/* Plante verte dans son pot */}
      <g>
        <ellipse cx="1240" cy="612" rx="44" ry="9" fill={INK} opacity="0.2" />
        <path d="M1240 560 Q1200 500 1206 452 M1240 560 Q1250 490 1282 464 M1240 560 Q1230 506 1244 430" stroke="#5C9E3B" strokeWidth="6" fill="none" strokeLinecap="round" />
        <ellipse cx="1204" cy="456" rx="16" ry="30" fill="#77B85A" transform="rotate(-18 1204 456)" />
        <ellipse cx="1284" cy="468" rx="16" ry="30" fill="#8BCF4E" transform="rotate(32 1284 468)" />
        <ellipse cx="1244" cy="432" rx="15" ry="32" fill="#6DAF4C" />
        <ellipse cx="1218" cy="508" rx="13" ry="24" fill="#8BCF4E" transform="rotate(-40 1218 508)" />
        <ellipse cx="1266" cy="516" rx="13" ry="24" fill="#77B85A" transform="rotate(38 1266 516)" />
        <polygon points="1206,548 1274,548 1264,610 1216,610" fill="#B85C46" />
        <rect x="1200" y="540" width="80" height="14" rx="5" fill="#D46E55" />
        <polygon points="1240,554 1274,548 1264,610 1240,610" fill={INK} opacity="0.12" />
      </g>

      {/* ── Tapis ── */}
      <ellipse cx="860" cy="770" rx="400" ry="78" fill="#B85C46" />
      <ellipse cx="860" cy="770" rx="372" ry="68" fill="#E07A5F" />
      <ellipse cx="860" cy="770" rx="300" ry="50" fill="none" stroke="#F6DFAE" strokeWidth="6" strokeDasharray="18 14" />
      {riche && (
        <g>
          <ellipse cx="860" cy="770" rx="340" ry="60" fill="none" stroke="#B85C46" strokeWidth="5" />
          <ellipse cx="860" cy="770" rx="236" ry="38" fill="#D46E55" />
          <ellipse cx="860" cy="770" rx="236" ry="38" fill="none" stroke="#F2CC8F" strokeWidth="4" />
          <path d="M700 770 l24 -12 l24 12 l-24 12 Z M836 770 l24 -14 l24 14 l-24 14 Z M972 770 l24 -12 l24 12 l-24 12 Z" fill="#F6DFAE" opacity="0.85" />
          <path d="M462 760 l-18 -4 M460 772 l-20 0 M462 784 l-18 6 M1258 760 l18 -4 M1260 772 l20 0 M1258 784 l18 6" stroke="#F6DFAE" strokeWidth="4" strokeLinecap="round" />
        </g>
      )}

      {/* ── Le bureau de Barnabé ── */}
      <Zone id="bureau" {...zone} label="Le bureau">
        <ellipse cx="510" cy="706" rx="200" ry="18" fill={INK} opacity="0.22" />
        <polygon points="640,550 672,500 672,624 640,700" fill={WOOD.sombre} />
        <rect x="340" y="550" width="300" height="150" fill={WOOD.moyen} />
        <rect x="340" y="550" width="300" height="10" fill={WOOD.sombre} opacity="0.45" />
        <rect x="356" y="574" width="126" height="48" rx="4" fill={WOOD.clair} />
        <rect x="498" y="574" width="126" height="48" rx="4" fill={WOOD.clair} />
        <rect x="356" y="634" width="268" height="50" rx="4" fill={WOOD.clair} />
        <circle cx="419" cy="598" r="6" fill="#C9A227" />
        <circle cx="561" cy="598" r="6" fill="#C9A227" />
        <circle cx="490" cy="659" r="6" fill="#C9A227" />
        <polygon points="340,550 640,550 672,500 432,500" fill="#D9AE7E" />
        <polygon points="340,550 640,550 644,544 346,544" fill="#E8C596" />
        {/* Encrier et plume d'écriture */}
        <ellipse cx="462" cy="520" rx="13" ry="6" fill="#35627F" />
        <rect x="449" y="504" width="26" height="16" rx="3" fill="#457B9D" />
        <path d="M462 506 Q470 470 496 452 Q494 482 468 508 Z" fill="#FFFDF8" />
        <path d="M463 507 Q476 478 494 456" stroke="#D9CFBA" strokeWidth="2" fill="none" />
        {/* Lampe de bureau */}
        <ellipse cx="620" cy="524" rx="20" ry="7" fill="#5C9E3B" />
        <path d="M620 522 V482" stroke="#5C9E3B" strokeWidth="6" />
        <polygon points="592,484 648,484 636,456 604,456" fill="#77B85A" />
        <ellipse cx="620" cy="500" rx="60" ry="30" fill="url(#tp-lampe)" />
        {riche && (
          <g>
            <path d="M350 566 H630 M350 628 H630 M350 690 H630" stroke={WOOD.sombre} strokeWidth="2" opacity="0.35" />
            <rect x="416" y="606" width="6" height="9" rx="3" fill={WOOD.nuit} />
            <rect x="558" y="606" width="6" height="9" rx="3" fill={WOOD.nuit} />
            <path d="M648 560 V690 M660 540 V664" stroke={WOOD.nuit} strokeWidth="2" opacity="0.35" />
            {/* Tampon et son encreur */}
            <polygon points="560,508 606,508 612,520 554,520" fill="#35627F" />
            <rect x="572" y="494" width="22" height="12" rx="3" fill={WOOD.sombre} />
            <rect x="578" y="480" width="10" height="16" rx="4" fill="#B85C46" />
          </g>
        )}
        {enVrac && (
          <g>
            <polygon points="484,530 536,526 540,542 488,546" fill="#FFFDF8" />
            <polygon points="516,514 566,520 562,536 512,530" fill="#F6EBD6" />
            <polygon points="548,530 598,524 602,540 552,546" fill="#FFFDF8" />
            <rect x="584" y="527" width="8" height="8" fill="#E07A5F" />
            <rect x="522" y="530" width="8" height="8" fill="#77B85A" />
            {/* La sacoche qui attend */}
            <path d="M366 536 Q362 498 390 494 L432 494 Q452 498 450 536 Z" fill="#8D5B3A" />
            <path d="M364 512 Q408 530 452 512 L450 500 Q408 486 366 500 Z" fill="#A66E47" />
            <rect x="400" y="508" width="16" height="14" rx="3" fill="#F7C948" />
            <path d="M376 496 Q408 452 440 496" stroke="#6E452B" strokeWidth="7" fill="none" strokeLinecap="round" />
          </g>
        )}
      </Zone>

      {riche && (
        <g>
          {/* Corbeille à papier */}
          <ellipse cx="290" cy="742" rx="44" ry="9" fill={INK} opacity="0.2" />
          <polygon points="254,664 326,664 316,740 264,740" fill="#C9965E" />
          <path d="M262 664 L270 740 M278 664 L282 740 M296 664 L296 740 M312 664 L308 740 M256 688 H324 M260 714 H320" stroke="#A9794F" strokeWidth="3" fill="none" />
          <ellipse cx="290" cy="664" rx="36" ry="8" fill="#8E6540" />
          <path d="M270 660 l10 -16 l12 8 l8 -12 l12 18 Z" fill="#FFFDF8" />
          <path d="M280 650 l10 6 M298 648 l4 10" stroke="#D9CFBA" strokeWidth="2" />
          <path d="M338 742 l10 -8 l12 6 l-4 10 l-12 2 Z" fill="#F6EBD6" />
        </g>
      )}

      {/* ── Barnabé, sur son fauteuil, la patte bandée posée devant lui sur un tabouret ── */}
      <Zone id="barnabe" {...zone} label="Barnabé">
        <ellipse cx="800" cy="708" rx="170" ry="20" fill={INK} opacity="0.22" />
        {/* Fauteuil */}
        <path d="M686 708 V516 Q686 448 796 448 Q906 448 906 516 V708 Z" fill="#9C4F3C" />
        <path d="M704 702 V520 Q704 468 796 468 Q888 468 888 520 V702 Z" fill="#B85C46" />
        {riche && (
          <g>
            <path d="M704 560 Q796 540 888 560" stroke="#9C4F3C" strokeWidth="3" fill="none" opacity="0.6" />
            {[
              [740, 506],
              [796, 496],
              [852, 506],
              [724, 548],
              [868, 548],
            ].map(([x, y]) => (
              <circle key={`${x}-${y}`} cx={x} cy={y} r="5" fill="#8A4433" />
            ))}
            <path d="M700 470 Q760 452 800 452" stroke="#D07560" strokeWidth="5" fill="none" strokeLinecap="round" opacity="0.7" />
          </g>
        )}
        <rect x="672" y="600" width="38" height="106" rx="16" fill="#9C4F3C" />
        <rect x="882" y="600" width="38" height="106" rx="16" fill="#9C4F3C" />
        <rect x="676" y="600" width="30" height="20" rx="10" fill="#B85C46" />
        <rect x="886" y="600" width="30" height="20" rx="10" fill="#B85C46" />
        <g transform="translate(696 474)">{volume ? <BarnabeVolume /> : <Barnabe />}</g>
        {/* Tabouret, juste devant lui */}
        <ellipse cx="884" cy="758" rx="60" ry="10" fill={INK} opacity="0.2" />
        <path d="M846 716 L838 754 M922 716 L930 754 M884 718 V760" stroke={WOOD.sombre} strokeWidth="9" strokeLinecap="round" />
        <ellipse cx="884" cy="716" rx="52" ry="12" fill={WOOD.clair} />
        <ellipse cx="884" cy="710" rx="52" ry="12" fill="#E3BC88" />
        {riche && <ellipse cx="884" cy="707" rx="42" ry="8" fill="#8FA87A" />}
        {/* La patte allongée : la cuisse, le bandage, le bout de la patte dressé */}
        <path d="M818 690 Q842 684 862 690" stroke="#666976" strokeWidth="36" strokeLinecap="round" fill="none" />
        <path d="M852 688 Q868 686 884 692" stroke="#FFFDF8" strokeWidth="40" strokeLinecap="round" fill="none" />
        <path d="M850 670 Q844 690 852 708 M866 668 Q860 690 868 710 M882 670 Q876 692 884 712" stroke="#D9CFBA" strokeWidth="3" fill="none" strokeLinecap="round" />
        <ellipse cx="906" cy="680" rx="15" ry="25" fill={INK} transform="rotate(8 906 680)" />
        <circle cx="898" cy="658" r="7" fill={INK} />
        <circle cx="909" cy="654" r="7" fill={INK} />
        <circle cx="919" cy="660" r="6.5" fill={INK} />
        <ellipse cx="909" cy="684" rx="6" ry="9" fill="#F4A6A6" transform="rotate(8 909 684)" />
        <path d="M872 672 L884 686" stroke="#C9A227" strokeWidth="3" strokeLinecap="round" />
      </Zone>

      {/* ── Le compagnon de l'enfant ── */}
      <ellipse cx="1176" cy="800" rx="104" ry="17" fill={INK} opacity="0.2" />
      <ellipse cx="1168" cy="798" rx="70" ry="10" fill={INK} opacity="0.2" />
      {volume && compagnon === 'owl' ? (
        <g transform="translate(1054 548) scale(1.12)">
          <PlumeVolume accessoires={tenue} regard={-3} />
        </g>
      ) : (
        <g transform="translate(1054 548)">
          <Plume flat size={224} accessories={tenue} />
        </g>
      )}

      {/* ── Suspension ── */}
      <path d="M600 0 V70" stroke={INK} strokeWidth="5" />
      <ellipse cx="600" cy="170" rx="300" ry="180" fill="url(#tp-lampe)" opacity="0.45" />
      <polygon points="560,70 640,70 682,122 518,122" fill="#5C9E3B" />
      <polygon points="560,70 600,70 600,122 518,122" fill="#77B85A" />
      <rect x="554" y="62" width="92" height="12" rx="6" fill="#4A8530" />
      <ellipse cx="600" cy="124" rx="38" ry="10" fill="#FFF3C4" />
      {riche && (
        <g>
          <path d="M572 80 L548 114" stroke="#A9D98B" strokeWidth="5" strokeLinecap="round" opacity="0.8" />
          {[
            [330, 330, 3],
            [392, 420, 2.5],
            [450, 520, 3],
            [520, 470, 2],
            [468, 600, 3.5],
            [560, 690, 3],
            [640, 740, 2.5],
            [410, 700, 2],
            [300, 520, 2.5],
          ].map(([x, y, r]) => (
            <circle key={`${x}-${y}`} cx={x} cy={y} r={r} fill="#FFF8DC" opacity="0.75" />
          ))}
        </g>
      )}

      {/* ── Premier plan, plus sombre : il encadre et creuse l'image ── */}
      {/* Sac de courrier */}
      <g>
        <polygon points="70,652 150,612 172,640 96,684" fill="#FFFDF8" />
        <polygon points="134,640 222,628 228,664 142,676" fill="#F6EBD6" />
        <rect x="196" y="636" width="14" height="14" fill="#E07A5F" />
        <polygon points="30,668 92,626 112,656 54,700" fill="#E9E2D0" />
        <path d="M-30 900 Q-50 716 40 676 Q150 640 250 690 Q318 770 296 900 Z" fill="#A98660" />
        <path d="M150 668 Q226 700 246 790 Q262 850 250 900 L296 900 Q318 770 250 690 Q200 664 150 668 Z" fill="#8C6C4A" />
        <path d="M20 700 Q130 660 262 706" stroke="#6E5236" strokeWidth="9" fill="none" strokeLinecap="round" />
        <path d="M60 760 Q120 744 150 790 M96 820 Q150 806 190 846" stroke="#8C6C4A" strokeWidth="5" fill="none" strokeLinecap="round" />
        <path d="M-10 880 Q-20 760 46 706" stroke="#C4A57E" strokeWidth="14" fill="none" strokeLinecap="round" opacity="0.7" />
        <rect x="70" y="800" width="86" height="64" rx="8" fill="#BFA07A" transform="rotate(-8 113 832)" />
        <rect x="70" y="800" width="86" height="64" rx="8" fill="none" stroke="#6E5236" strokeWidth="3" strokeDasharray="9 7" transform="rotate(-8 113 832)" />
        <path d="M232 700 Q262 716 268 748" stroke="#6E5236" strokeWidth="7" fill="none" strokeLinecap="round" />
        <path d="M-30 900 Q-50 716 40 676 Q150 640 250 690 Q318 770 296 900 Z" fill={INK} opacity="0.12" />
      </g>
      {/* Colis empilés */}
      <g>
        <polygon points="1396,800 1600,800 1600,764 1432,764" fill="#D9B07C" />
        <rect x="1396" y="800" width="204" height="100" fill="#B98C58" />
        <path d="M1500 764 V900 M1396 846 H1600" stroke="#EADBC0" strokeWidth="5" fill="none" />
        <polygon points="1486,726 1600,726 1600,704 1508,704" fill="#E3BC88" />
        <rect x="1486" y="726" width="114" height="40" fill="#C99A64" />
        <rect x="1504" y="734" width="40" height="22" fill="#FFFDF8" />
        <rect x="1568" y="732" width="16" height="18" fill="#E07A5F" />
        <rect x="1416" y="816" width="60" height="22" fill="#FFFDF8" transform="rotate(-4 1446 827)" />
        <path d="M1500 764 Q1486 744 1470 752 Q1482 760 1500 764 Q1520 742 1536 754 Q1520 762 1500 764" fill="#EADBC0" />
        <polygon points="1396,800 1600,800 1600,900 1396,900" fill={INK} opacity="0.16" />
        <polygon points="1486,704 1600,704 1600,766 1486,766" fill={INK} opacity="0.12" />
      </g>

      {riche && (
        <g>
          {/* Une plante qui retombe du coin, tout près de nous */}
          <path d="M1600 0 Q1500 40 1470 130 M1600 20 Q1540 90 1548 190 M1600 0 Q1420 10 1380 70" stroke="#3F7A3A" strokeWidth="7" fill="none" strokeLinecap="round" />
          {[
            [1470, 130, 26, 40, 20],
            [1500, 78, 22, 36, -30],
            [1548, 190, 26, 42, 8],
            [1560, 110, 22, 34, 40],
            [1380, 70, 24, 38, 60],
            [1440, 34, 20, 32, 80],
            [1524, 30, 20, 30, 10],
          ].map(([x, y, rx, ry, a]) => (
            <ellipse key={`${x}-${y}`} cx={x} cy={y} rx={rx} ry={ry} fill={a % 20 === 0 ? '#4E8F45' : '#3F7A3A'} transform={`rotate(${a} ${x} ${y})`} />
          ))}
          <path d="M1470 100 V160 M1548 156 V226 M1380 44 L1380 100" stroke="#2F5E2E" strokeWidth="3" opacity="0.5" />
          {/* Le cachet de la poste sur le sac, une ficelle autour des lettres */}
          <circle cx="206" cy="786" r="30" fill="none" stroke="#6E5236" strokeWidth="5" opacity="0.7" />
          <path d="M190 786 H214 L224 780 V792 L214 788" fill="none" stroke="#6E5236" strokeWidth="4" strokeLinejoin="round" opacity="0.7" />
          <path d="M84 634 L150 664 M140 618 L112 678" stroke="#C9A227" strokeWidth="3" />
          <rect x="84" y="644" width="12" height="12" fill="#77B85A" />
          <path d="M146 648 h40 M146 656 h30" stroke="#B9B2A0" strokeWidth="2" />
        </g>
      )}

      {/* Bords assombris */}
      <rect x="0" y="0" width="1600" height="900" fill="url(#tp-bords)" pointerEvents="none" />
    </svg>
  )
}
