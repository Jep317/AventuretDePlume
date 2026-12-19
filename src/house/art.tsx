import type { ReactNode } from 'react'
import type { Deco } from './catalog'
import { Armchair, Bed, Fireplace, Pond, Roof, Sofa, Stove, Swing, Table, Tree, Wallpaper, WOOD } from './furniture'

/**
 * Dessin de la maison des compagnons (repère 1100 × 1110), en coupe : jardin à gauche
 * et devant, rez-de-chaussée (salon, cuisine), étage (chambre, salle de jeux), cage d'escalier
 * au milieu. Chaque meuble est un petit composant : plus tard, un modèle acheté pourra
 * remplacer celui d'origine sans changer la place ni l'activité qui s'y fait.
 *
 * Fond (`HouseBack`) : derrière les compagnons. Premier plan (`HouseFront`) : ce qui passe
 * devant eux (couverture, accoudoirs, assise du canapé, table).
 */

/** Pièces : x gauche, x droit, y haut, y du sol. */
export const ROOMS = {
  bedroom: { x0: 348, x1: 690, y0: 312, y1: 556 },
  playroom: { x0: 770, x1: 1082, y0: 312, y1: 556 },
  living: { x0: 348, x1: 690, y0: 574, y1: 826 },
  kitchen: { x0: 770, x1: 1082, y0: 574, y1: 826 },
  stairs: { x0: 690, x1: 770 },
}


/* ─── Motifs ─── */
function Patterns({ night }: { night: boolean }) {
  return (
    <defs>
      <linearGradient id="sky-day" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#A9DDF0" />
        <stop offset="0.7" stopColor="#D9F1F4" />
        <stop offset="1" stopColor="#F2FAF2" />
      </linearGradient>
      <linearGradient id="sky-night" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#1A2050" />
        <stop offset="1" stopColor="#3B4682" />
      </linearGradient>
      <linearGradient id="grass" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor={night ? '#5B8A54' : '#A9DA7C'} />
        <stop offset="1" stopColor={night ? '#4A7546' : '#8FCB62'} />
      </linearGradient>
      <linearGradient id="pond" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor={night ? '#30588A' : '#8FD0EE'} />
        <stop offset="1" stopColor={night ? '#244672' : '#5FB2DC'} />
      </linearGradient>
      <radialGradient id="lamp" cx="0.5" cy="0.5" r="0.5">
        <stop offset="0" stopColor="#FFE7A0" stopOpacity="0.75" />
        <stop offset="1" stopColor="#FFE7A0" stopOpacity="0" />
      </radialGradient>
      <radialGradient id="fireglow" cx="0.5" cy="0.6" r="0.5">
        <stop offset="0" stopColor="#FFB45A" stopOpacity="0.55" />
        <stop offset="1" stopColor="#FFB45A" stopOpacity="0" />
      </radialGradient>
      <pattern id="floor-planks" width="90" height="18" patternUnits="userSpaceOnUse">
        <rect width="90" height="18" fill={WOOD.mid} />
        <rect y="0" width="90" height="2" fill={WOOD.dark} />
        <rect x="40" y="0" width="2" height="18" fill={WOOD.dark} />
      </pattern>
      <pattern id="floor-check" width="36" height="18" patternUnits="userSpaceOnUse">
        <rect width="36" height="18" fill="#F4EFE6" />
        <rect width="18" height="18" fill="#C9D6E3" />
      </pattern>
      <pattern id="stone" width="60" height="30" patternUnits="userSpaceOnUse">
        <rect width="60" height="30" fill="#BBA894" />
        <rect x="2" y="2" width="26" height="12" rx="3" fill="#CDBBA6" />
        <rect x="32" y="2" width="26" height="12" rx="3" fill="#C4B19C" />
        <rect x="-12" y="17" width="26" height="12" rx="3" fill="#C4B19C" />
        <rect x="17" y="17" width="26" height="12" rx="3" fill="#CDBBA6" />
        <rect x="47" y="17" width="26" height="12" rx="3" fill="#CDBBA6" />
      </pattern>
      <clipPath id="house-in">
        <rect x="348" y="312" width="734" height="514" />
      </clipPath>
      <clipPath id="win-clip">
        <rect x="992" y="342" width="76" height="76" />
      </clipPath>
    </defs>
  )
}

/* ─── Petits éléments réutilisables ─── */
const Flower = ({ x, y, c, s = 1 }: { x: number; y: number; c: string; s?: number }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <path d="M0 0 V-26" stroke="#4E9A4A" strokeWidth="4" />
    <path d="M0 -10 q-10 -4 -12 -12 q8 0 12 8" fill="#6DB36A" />
    {[0, 72, 144, 216, 288].map((a) => (
      <ellipse key={a} cx="0" cy="-35" rx="5" ry="8" fill={c} transform={`rotate(${a} 0 -28)`} />
    ))}
    <circle cx="0" cy="-28" r="4.5" fill="#F7C948" />
  </g>
)

const Tuft = ({ x, y, c }: { x: number; y: number; c: string }) => (
  <path d={`M${x} ${y} q2 -12 6 -14 q-1 8 2 14 q3 -10 8 -12 q-3 8 0 12 z`} fill={c} />
)

const Books = ({ x, y }: { x: number; y: number }) => (
  <g transform={`translate(${x} ${y})`}>
    {['#EE6B6B', '#6FA8E8', '#F7C948', '#7CC35A', '#B79CF0', '#F39C4A'].map((c, i) => (
      <rect key={i} x={i * 11} y={-(28 + (i % 3) * 4)} width="9" height={28 + (i % 3) * 4} rx="1.5" fill={c} />
    ))}
    <rect x="68" y="-26" width="9" height="28" rx="1.5" fill="#2FB3C2" transform="rotate(14 72 0)" />
  </g>
)

const Plant = ({ x, y, s = 1 }: { x: number; y: number; s?: number }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <path d="M0 0 q-14 -30 -26 -40 q18 4 24 24 q-2 -30 6 -44 q8 22 0 44 q10 -22 28 -24 q-10 14 -26 40 z" fill="#5FA85A" />
    <path d="M-2 -10 q-8 -16 -18 -22" stroke="#4A8F46" strokeWidth="2" fill="none" />
    <path d="M-16 0 h32 l-5 26 h-22 z" fill="#E07A4E" />
    <rect x="-18" y="-3" width="36" height="7" rx="3" fill="#C9653D" />
  </g>
)

const Frame = ({ x, y, w, h, children }: { x: number; y: number; w: number; h: number; children: ReactNode }) => (
  <g transform={`translate(${x} ${y})`}>
    <rect x="-4" y="-4" width={w + 8} height={h + 8} rx="4" fill={WOOD.dark} />
    <rect width={w} height={h} fill="#FFF8EA" />
    {children}
  </g>
)

/** Fenêtre avec rideaux ; `sky` dessiné derrière les carreaux. */
const Window = ({ x, y, w, h, night, curtain }: { x: number; y: number; w: number; h: number; night: boolean; curtain: string }) => (
  <g transform={`translate(${x} ${y})`}>
    <rect x="-8" y="-8" width={w + 16} height={h + 16} rx="6" fill="#F4ECDD" />
    <rect width={w} height={h} fill={night ? '#26306A' : '#BFE6F3'} />
    {night ? (
      <circle cx={w * 0.72} cy={h * 0.3} r="6" fill="#FFF4C8" />
    ) : (
      <ellipse cx={w * 0.35} cy={h * 0.35} rx="16" ry="6" fill="#fff" opacity="0.9" />
    )}
    <rect x={w / 2 - 2.5} width="5" height={h} fill="#F4ECDD" />
    <rect y={h / 2 - 2.5} width={w} height="5" fill="#F4ECDD" />
    <rect x="-10" y={h + 4} width={w + 20} height="8" rx="3" fill="#E6D8BF" />
    {/* rideaux */}
    <rect x="-18" y="-16" width={w + 36} height="6" rx="3" fill={WOOD.dark} />
    <path d={`M-16 -12 h22 q-6 ${h * 0.5} 4 ${h + 8} h-26 z`} fill={curtain} />
    <path d={`M${w + 16} -12 h-22 q6 ${h * 0.5} -4 ${h + 8} h26 z`} fill={curtain} />
    <path d={`M-8 -12 q-2 ${h * 0.5} 6 ${h + 6}`} stroke="#fff" strokeOpacity="0.35" strokeWidth="3" fill="none" />
  </g>
)

/* ─── Jardin ─── */
function Garden({ night, swingFree, deco }: { night: boolean; swingFree: boolean; deco: Deco }) {
  const leaf = night ? ['#335E3D', '#3F6E48', '#4C7D52'] : ['#5BA35A', '#6DB36A', '#86C877']
  return (
    <g>
      {/* collines au loin */}
      <path d="M0 760 Q120 640 260 700 T560 690 T860 660 T1100 700 V840 H0 Z" fill={night ? '#3D5F55' : '#BFE3B4'} />
      <path d="M0 800 Q180 720 360 770 T760 760 T1100 760 V840 H0 Z" fill={night ? '#46694F' : '#A9D79A'} />
      {/* herbe */}
      <rect x="0" y="826" width="1100" height="284" fill="url(#grass)" />
      <path d="M0 834 Q275 822 550 834 T1100 834 V846 H0 Z" fill={night ? '#4E7A48' : '#95CE6A'} />
      {[
        [40, 880],
        [180, 905],
        [420, 900],
        [600, 930],
        [770, 900],
        [1050, 920],
        [350, 1060],
        [480, 1000],
        [620, 1090],
        [1060, 1080],
        [30, 1095],
        [240, 1090],
      ].map(([x, y], i) => (
        <Tuft key={i} x={x} y={y} c={night ? '#41693E' : '#7DBF55'} />
      ))}

      {/* clôture */}
      <g fill={night ? '#B8B0A0' : '#FFF8EA'}>
        <rect x="0" y="846" width="320" height="8" rx="3" />
        <rect x="0" y="872" width="320" height="8" rx="3" />
        {Array.from({ length: 8 }, (_, i) => (
          <path key={i} d={`M${10 + i * 40} 896 v-58 l8 -10 l8 10 v58 z`} />
        ))}
      </g>

      <Tree ch={deco.tree} night={night} />
      {swingFree && <SwingRopes deco={deco} />}

      {/* boîte aux lettres */}
      <g transform="translate(655 935)">
        <rect x="-4" y="-60" width="8" height="60" fill={WOOD.dark} />
        <path d="M-24 -86 h40 a12 12 0 0 1 12 12 v18 h-52 z" fill="#2FB3C2" />
        <rect x="-24" y="-60" width="52" height="6" fill="#1E8FA3" />
        <rect x="26" y="-92" width="4" height="24" fill="#EE6B6B" />
        <path d="M30 -92 h14 v10 h-14 z" fill="#EE6B6B" />
      </g>

      {/* potager */}
      <g>
        <rect x="18" y="996" width="220" height="48" rx="8" fill="#7A4E2E" />
        <rect x="18" y="996" width="220" height="12" rx="6" fill="#8F5F3A" />
        <rect x="10" y="1036" width="236" height="14" rx="5" fill={WOOD.mid} />
        <rect x="10" y="988" width="236" height="12" rx="5" fill={WOOD.light} />
        <Flower x={45} y={996} c="#F28AB2" />
        <Flower x={95} y={996} c="#F7C948" s={1.1} />
        <Flower x={145} y={996} c="#B79CF0" />
        <Flower x={200} y={996} c="#EE6B6B" s={1.05} />
        {/* carottes et choux */}
        <g transform="translate(70 1030)">
          <path d="M0 0 l-6 -16 M0 0 l0 -18 M0 0 l6 -16" stroke="#5FA85A" strokeWidth="4" strokeLinecap="round" />
          <path d="M-6 0 h12 l-6 10 z" fill="#F39C4A" />
        </g>
        <g transform="translate(175 1032)">
          <circle r="12" fill="#8CCB6E" />
          <path d="M-8 -2 q8 -10 16 0" stroke="#6DB36A" strokeWidth="3" fill="none" />
        </g>
        {/* arrosoir posé */}
        <g transform="translate(250 1070)">
          <path d="M0 0 h30 v-24 h-30 z" fill="#5FAFD8" />
          <path d="M30 -18 l18 -12" stroke="#5FAFD8" strokeWidth="6" strokeLinecap="round" />
          <path d="M4 -24 q11 -14 22 0" stroke="#3E8BB5" strokeWidth="4" fill="none" />
        </g>
      </g>

      {/* chemin de pierres vers la porte */}
      <g fill={night ? '#8F8A80' : '#E8DFCF'}>
        <ellipse cx="440" cy="870" rx="34" ry="11" />
        <ellipse cx="410" cy="910" rx="30" ry="10" />
        <ellipse cx="450" cy="950" rx="32" ry="11" />
      </g>

      <Pond ch={deco.pond} night={night} />

      {/* buissons et fleurs devant */}
      <g>
        <ellipse cx="1040" cy="860" rx="60" ry="30" fill={leaf[0]} />
        <ellipse cx="1000" cy="852" rx="40" ry="26" fill={leaf[1]} />
        <circle cx="1020" cy="846" r="5" fill="#F7C948" />
        <circle cx="1050" cy="858" r="5" fill="#F28AB2" />
        <Flower x={560} y={980} c="#F28AB2" s={0.8} />
        <Flower x={590} y={990} c="#F7C948" s={0.7} />
        <Flower x={380} y={1100} c="#B79CF0" s={0.8} />
        <Flower x={620} y={880} c="#EE6B6B" s={0.7} />
      </g>
    </g>
  )
}

/** Balançoire : `part` back = cordes et siège derrière le compagnon, front = devant lui. */
export function SwingRopes({ deco, part }: { deco: Deco; part?: 'back' | 'front' }) {
  return (
    <g>
      {part !== 'front' && <Swing.back ch={deco.swing} />}
      {part !== 'back' && <Swing.front ch={deco.swing} />}
    </g>
  )
}

/* ─── Toit et murs ─── */
function Shell({ night, deco }: { night: boolean; deco: Deco }) {
  return (
    <g>
      {/* cheminée sur le toit */}
      <rect x="880" y="140" width="60" height="110" fill="url(#stone)" />
      <rect x="872" y="132" width="76" height="16" rx="4" fill="#9E8C78" />
      <g fill="#fff" opacity={night ? 0.25 : 0.7}>
        <circle cx="918" cy="112" r="14" />
        <circle cx="934" cy="90" r="18" />
        <circle cx="958" cy="64" r="22" />
      </g>
      <Roof ch={deco.roof} />
      {/* grenier : fenêtre ronde */}
      <circle cx="716" cy="226" r="46" fill="#F4ECDD" />
      <circle cx="716" cy="226" r="36" fill={night ? '#FFE7A0' : '#BFE6F3'} />
      <path d="M716 190 v72 M680 226 h72" stroke="#F4ECDD" strokeWidth="6" />
      {/* gouttière */}
      <rect x="330" y="306" width="774" height="10" rx="5" fill="#9AA6B3" />
    </g>
  )
}

/* ─── Chambre ─── */
function Bedroom({ night, deco }: { night: boolean; deco: Deco }) {
  const R = ROOMS.bedroom
  return (
    <g>
      <Wallpaper ch={deco['wp-bedroom']} x={R.x0} y={R.y0} w={R.x1 - R.x0} h={R.y1 - R.y0} />
      <rect x={R.x0} y={R.y1 - 22} width={R.x1 - R.x0} height="22" fill="url(#floor-planks)" />
      <rect x={R.x0} y={R.y1 - 30} width={R.x1 - R.x0} height="8" fill="#FFF8EA" />
      {/* tapis */}
      <ellipse cx="560" cy="548" rx="90" ry="9" fill="#9C86E0" opacity="0.6" />
      {/* fenêtre */}
      <Window x={560} y={346} w={70} h={64} night={night} curtain="#F28AB2" />
      {/* guirlande de fanions */}
      <path d="M352 330 Q440 360 530 330" stroke="#B5896A" strokeWidth="2" fill="none" />
      {['#F7C948', '#6FA8E8', '#7CC35A', '#EE6B6B', '#B79CF0'].map((c, i) => {
        const x = 370 + i * 34
        const y = 334 + Math.sin((i / 4) * Math.PI) * 14
        return <path key={i} d={`M${x} ${y} l14 2 l-8 16 z`} fill={c} />
      })}
      {/* étagère avec livres et peluche */}
      <rect x="420" y="402" width="110" height="8" rx="3" fill={WOOD.dark} />
      <Books x={424} y={402} />
      <g transform="translate(508 402)">
        <circle cx="0" cy="-14" r="11" fill="#D9A15A" />
        <circle cx="-8" cy="-24" r="5" fill="#D9A15A" />
        <circle cx="8" cy="-24" r="5" fill="#D9A15A" />
        <circle cx="-3" cy="-16" r="1.6" fill="#2D3047" />
        <circle cx="3" cy="-16" r="1.6" fill="#2D3047" />
      </g>
      <Bed.back ch={deco.bed} />
      {/* applique au-dessus du lit */}
      <g transform="translate(548 440)">
        <rect x="-3" y="0" width="6" height="18" rx="2" fill="#9AA6B3" />
        <path d="M-14 0 l5 -20 h18 l5 20 z" fill="#F7C948" />
        {night && <circle cx="0" cy="-6" r="80" fill="url(#lamp)" clipPath="url(#house-in)" />}
      </g>
      <Armchair.back ch={deco.armchair} />
      {/* chaussons */}
      <g fill="#F28AB2">
        <ellipse cx="560" cy="552" rx="13" ry="6" />
        <ellipse cx="578" cy="554" rx="13" ry="6" />
      </g>
    </g>
  )
}

/* ─── Salle de jeux ─── */
function Playroom({ night, deco }: { night: boolean; deco: Deco }) {
  const R = ROOMS.playroom
  return (
    <g>
      <Wallpaper ch={deco['wp-playroom']} x={R.x0} y={R.y0} w={R.x1 - R.x0} h={R.y1 - R.y0} />
      <rect x={R.x0} y={R.y1 - 22} width={R.x1 - R.x0} height="22" fill="url(#floor-planks)" />
      <rect x={R.x0} y={R.y1 - 30} width={R.x1 - R.x0} height="8" fill="#FFF8EA" />
      {/* tapis rond */}
      <ellipse cx="880" cy="550" rx="110" ry="11" fill="#F28AB2" opacity="0.55" />
      <ellipse cx="880" cy="550" rx="80" ry="7" fill="#F7C948" opacity="0.5" />
      {/* fenêtre */}
      <Window x={992} y={342} w={76} h={76} night={night} curtain="#7CC35A" />
      {/* cerf-volant au mur */}
      <g transform="translate(800 360)">
        <path d="M0 -34 L24 0 L0 34 L-24 0 Z" fill="#EE6B6B" />
        <path d="M0 -34 L0 34 M-24 0 L24 0" stroke="#fff" strokeWidth="2.5" />
        <path d="M0 34 q10 14 0 28 q-10 14 0 28" stroke="#2D3047" strokeWidth="2" fill="none" />
        <path d="M-4 52 l8 4 l-8 4 z M-4 80 l8 4 l-8 4 z" fill="#F7C948" />
      </g>
      {/* étagère à jouets */}
      <rect x="860" y="410" width="110" height="8" rx="3" fill={WOOD.dark} />
      <g transform="translate(870 410)">
        <rect x="0" y="-22" width="22" height="22" rx="4" fill="#6FA8E8" />
        <text x="11" y="-6" textAnchor="middle" fontSize="15" fontWeight="700" fill="#fff" fontFamily="Andika, sans-serif">
          a
        </text>
        <circle cx="42" cy="-12" r="12" fill="#F39C4A" />
        <path d="M30 -12 h24" stroke="#fff" strokeWidth="2" />
        <path d="M66 0 l10 -26 l10 26 z" fill="#B79CF0" />
        <circle cx="76" cy="-28" r="4" fill="#F7C948" />
      </g>
      {/* coffre à jouets */}
      <g transform="translate(1000 556)">
        <rect x="-36" y="-46" width="72" height="46" rx="6" fill={WOOD.mid} />
        <rect x="-38" y="-54" width="76" height="14" rx="6" fill={WOOD.dark} />
        <rect x="-6" y="-44" width="12" height="12" rx="2" fill="#F7C948" />
        <path d="M-28 -54 l10 -16 l8 16" fill="#EE6B6B" />
        <circle cx="20" cy="-58" r="9" fill="#7CC35A" />
      </g>
      {/* plante */}
      <Plant x={1060} y={530} s={0.6} />
      {/* ballon */}
      <circle cx="950" cy="540" r="12" fill="#fff" stroke="#EE6B6B" strokeWidth="4" />
    </g>
  )
}

/* ─── Salon ─── */
function Living({ night, fire, deco }: { night: boolean; fire: boolean; deco: Deco }) {
  const R = ROOMS.living
  return (
    <g>
      <Wallpaper ch={deco['wp-living']} x={R.x0} y={R.y0} w={R.x1 - R.x0} h={R.y1 - R.y0} />
      <rect x={R.x0} y={R.y1 - 22} width={R.x1 - R.x0} height="22" fill="url(#floor-planks)" />
      <rect x={R.x0} y={R.y1 - 30} width={R.x1 - R.x0} height="8" fill="#FFF8EA" />
      {/* tapis */}
      <ellipse cx="470" cy="820" rx="130" ry="10" fill="#6FA8E8" opacity="0.45" />
      {/* tableau */}
      <Frame x={410} y={610} w={86} h={58}>
        <rect width="86" height="58" fill="#BFE6F3" />
        <path d="M0 58 L26 26 L44 44 L62 20 L86 50 V58 Z" fill="#7CC35A" />
        <path d="M56 28 L62 20 L68 28 Z" fill="#fff" />
        <circle cx="20" cy="14" r="7" fill="#F7C948" />
      </Frame>
      {/* lampadaire */}
      <g>
        <rect x="364" y="660" width="5" height="160" fill="#6E8399" />
        <ellipse cx="366" cy="822" rx="16" ry="5" fill="#6E8399" />
        <path d="M350 668 l8 -34 h18 l8 34 z" fill="#FBE29A" />
        {night && <circle cx="367" cy="660" r="110" fill="url(#lamp)" clipPath="url(#house-in)" />}
      </g>
      <Fireplace.back ch={deco.fireplace} busy={fire} />
      {/* panier à bûches */}
      <g transform="translate(560 826)">
        <path d="M-20 0 l-4 -24 h48 l-4 24 z" fill="#C9A46E" />
        <rect x="-18" y="-34" width="36" height="10" rx="5" fill="#8F5A34" />
        <rect x="-12" y="-42" width="30" height="10" rx="5" fill="#A8703F" />
      </g>
      <Sofa.back ch={deco.sofa} />
    </g>
  )
}

/* ─── Cuisine ─── */
function Kitchen({ night, deco }: { night: boolean; deco: Deco }) {
  const R = ROOMS.kitchen
  return (
    <g>
      <Wallpaper ch={deco['wp-kitchen']} x={R.x0} y={R.y0} w={R.x1 - R.x0} h={R.y1 - R.y0} />
      <rect x={R.x0} y={R.y0 + 96} width={R.x1 - R.x0} height="110" fill="url(#wp-tiles)" />
      <rect x={R.x0} y={R.y1 - 22} width={R.x1 - R.x0} height="22" fill="url(#floor-check)" />
      {/* horloge */}
      <g transform="translate(800 618)">
        <circle r="20" fill="#fff" stroke="#EE6B6B" strokeWidth="5" />
        <path d="M0 0 v-12 M0 0 h9" stroke="#2D3047" strokeWidth="3" strokeLinecap="round" />
      </g>
      {/* étagère : bocaux */}
      <rect x="840" y="640" width="120" height="7" rx="3" fill={WOOD.dark} />
      {['#F7C948', '#EE6B6B', '#7CC35A', '#B79CF0'].map((c, i) => (
        <g key={i} transform={`translate(${852 + i * 28} 640)`}>
          <rect x="-10" y="-26" width="20" height="26" rx="5" fill="#fff" opacity="0.85" />
          <rect x="-8" y="-16" width="16" height="15" rx="4" fill={c} />
          <rect x="-11" y="-30" width="22" height="6" rx="2" fill={c} />
        </g>
      ))}
      {/* ustensiles suspendus */}
      <rect x="980" y="600" width="90" height="5" rx="2" fill="#9AA6B3" />
      <g stroke="#7B8794" strokeWidth="4" strokeLinecap="round" fill="none">
        <path d="M994 605 v30" />
        <circle cx="994" cy="642" r="8" />
        <path d="M1020 605 v40" />
        <path d="M1014 646 h12" />
        <path d="M1046 605 v34" />
      </g>
      <ellipse cx="1046" cy="646" rx="8" ry="10" fill="#7B8794" />
      <Stove.back ch={deco.stove} night={night} />
      {/* lampe suspendue */}
      <path d="M860 574 v40" stroke="#6E8399" strokeWidth="3" />
      <path d="M840 630 q20 -26 40 0 z" fill="#2FB3C2" />
      {night && <circle cx="860" cy="640" r="110" fill="url(#lamp)" clipPath="url(#house-in)" />}
    </g>
  )
}

/* ─── Cage d'escalier ─── */
function Stairs() {
  const S = ROOMS.stairs
  const steps = 10
  return (
    <g>
      <rect x={S.x0} y="312" width={S.x1 - S.x0} height="514" fill="#EFE2CC" />
      {Array.from({ length: steps }, (_, i) => {
        const y = 826 - (i + 1) * 26
        const x = i % 2 === 0 ? S.x0 : S.x0 + 22
        return (
          <g key={i}>
            <rect x={S.x0} y={y} width={S.x1 - S.x0} height="10" rx="3" fill={WOOD.mid} />
            <rect x={x + 8} y={y + 10} width="4" height="16" fill={WOOD.dark} opacity="0.4" />
          </g>
        )
      })}
      {/* rampe */}
      <path d={`M${S.x0 + 6} 826 L${S.x1 - 6} 566`} stroke={WOOD.dark} strokeWidth="6" strokeLinecap="round" />
      {Array.from({ length: 6 }, (_, i) => {
        const t = (i + 0.5) / 6
        const x = S.x0 + 6 + t * (S.x1 - S.x0 - 12)
        const y = 826 - t * 260
        return <rect key={i} x={x - 2} y={y} width="4" height="26" fill={WOOD.dark} />
      })}
      {/* trémie de l'étage */}
      <rect x={S.x0} y="556" width={S.x1 - S.x0} height="18" fill="#EFE2CC" />
      <path d={`M${S.x0} 556 h${S.x1 - S.x0}`} stroke={WOOD.dark} strokeWidth="4" />
      {/* petit tableau d'escalier */}
      <Frame x={712} y={380} w={36} h={44}>
        <circle cx="18" cy="22" r="10" fill="#F28AB2" />
      </Frame>
    </g>
  )
}

export function HouseBack({ night, swingFree, fire, deco }: { night: boolean; swingFree: boolean; fire: boolean; deco: Deco }) {
  const WALL = deco.walls.color.main
  return (
    <g>
      <Patterns night={night} />
      <rect x="0" y="0" width="1100" height="840" fill={night ? 'url(#sky-night)' : 'url(#sky-day)'} />
      {night ? (
        <g>
          <circle cx="90" cy="90" r="40" fill="#FFF4C8" />
          <circle cx="108" cy="80" r="36" fill="#1A2050" />
          {[
            [220, 60],
            [300, 140],
            [180, 200],
            [60, 220],
            [420, 50],
            [560, 90],
            [1000, 60],
            [1060, 150],
          ].map(([x, y], i) => (
            <path key={i} d={`M${x} ${y - 5} l1.5 3.5 l3.5 1.5 l-3.5 1.5 l-1.5 3.5 l-1.5 -3.5 l-3.5 -1.5 l3.5 -1.5 z`} fill="#FFF4C8" />
          ))}
        </g>
      ) : (
        <g>
          <circle cx="90" cy="90" r="52" fill="#F7C948" opacity="0.35" />
          <circle cx="90" cy="90" r="40" fill="#F7C948" />
          {[
            [260, 110, 1],
            [1010, 70, 0.8],
            [480, 60, 0.6],
          ].map(([x, y, k], i) => (
            <g key={i} transform={`translate(${x} ${y}) scale(${k})`} fill="#fff" opacity="0.92">
              <ellipse cx="0" cy="10" rx="62" ry="20" />
              <circle cx="-20" cy="0" r="24" />
              <circle cx="16" cy="-6" r="30" />
            </g>
          ))}
          <path d="M560 160 q8 -8 16 0 q8 -8 16 0 M600 140 q6 -6 12 0 q6 -6 12 0" stroke="#2D3047" strokeWidth="2.5" fill="none" strokeLinecap="round" />
        </g>
      )}
      <Garden night={night} swingFree={swingFree} deco={deco} />
      <Shell night={night} deco={deco} />
      {/* soubassement en pierre */}
      <rect x="334" y="826" width="762" height="22" fill="url(#stone)" />
      <Bedroom night={night} deco={deco} />
      <Playroom night={night} deco={deco} />
      <Living night={night} fire={fire} deco={deco} />
      <Kitchen night={night} deco={deco} />
      <Stairs />
      {/* murs coupés et planchers */}
      <rect x={348} y="556" width={734} height="18" fill={WALL} />
      <rect x={350} y="560" width={730} height="4" fill={deco.walls.color.light} />
      {/* nuit : pièces un peu plus sombres */}
      {night && (
        <g fill="#1A2050" opacity="0.18" pointerEvents="none">
          <rect x="348" y="312" width="734" height="514" />
        </g>
      )}
    </g>
  )
}

export function HouseFront({ night, blocksFree, fire, deco }: { night: boolean; blocksFree: boolean; fire: boolean; deco: Deco }) {
  const WALL = deco.walls.color.main
  return (
    <g pointerEvents="none">
      <Bed.front ch={deco.bed} />
      <Armchair.front ch={deco.armchair} />
      {/* tour de cubes, au repos */}
      {blocksFree && (
        <g transform="translate(900 556)">
          <rect x="-22" y="-34" width="34" height="34" rx="5" fill="#EE6B6B" />
          <rect x="16" y="-34" width="34" height="34" rx="5" fill="#6FA8E8" />
          <rect x="0" y="-66" width="34" height="34" rx="5" fill="#7CC35A" />
        </g>
      )}
      <Sofa.front ch={deco.sofa} />
      <Fireplace.front ch={deco.fireplace} busy={fire} />
      <Table.front ch={deco.table} />
      <Stove.front ch={deco.stove} />
      {/* murs extérieurs */}
      <rect x="341" y="308" width="748" height="525" fill="none" stroke={WALL} strokeWidth="14" />
      {night && <rect x="0" y="0" width="1100" height="1110" fill="#1A2050" opacity="0.06" />}
    </g>
  )
}
