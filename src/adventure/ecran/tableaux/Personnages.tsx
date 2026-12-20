import type { ReactNode } from 'react'
import { renderLayer } from '../../../data/wardrobe'

/**
 * Essai : des personnages en volume pour l'aventure (demande de Jérémie, 20/12).
 *
 * Cahier des charges tiré du jeu, du vestiaire et de l'aventure :
 * - le jeu : la même Plume partout, reconnaissable de 60 à 300 px, des humeurs
 *   lisibles (yeux, bec, ailes), rien qui clignote sans raison ;
 * - le vestiaire : plus de deux cents objets sont dessinés sur des repères
 *   fixes (corps = ellipse 100, 132, 64 × 78 ; yeux en 74 et 126, y 96 ; crâne
 *   vers y 60 ; pattes vers 74 et 126, y 204 à 218 ; pivots des ailes 48, 128
 *   et 152, 128). Ces repères ne bougent pas : aucun objet n'est à redessiner ;
 * - l'aventure : des tableaux avec de la profondeur. Le personnage doit avoir
 *   du volume (lumière qui vient d'en haut à gauche, ombres, matière), une
 *   expression chaleureuse, et rester de la même famille que les habitants.
 *
 * Solution essayée : même silhouette, mêmes repères, nouveau rendu. Le volume
 * est posé PAR-DESSUS les habits (une ombre et une lumière découpées sur le
 * corps) : un manteau du vestiaire prend donc du relief sans être retouché.
 *
 * Repère 200 × 230, comme les compagnons. Ce sont des groupes `<g>`, à placer
 * dans un tableau.
 */
const INK = '#2D3047'
const flip = (el: ReactNode) => <g transform="translate(200 0) scale(-1 1)">{el}</g>

/** Lumière et ombre posées sur un corps rond : à dessiner après les habits. */
function Volume({ clip, id }: { clip: string; id: string }) {
  return (
    <g clipPath={clip} pointerEvents="none">
      <ellipse cx="140" cy="150" rx="78" ry="92" fill={`url(#${id}-ombre)`} />
      <ellipse cx="100" cy="214" rx="70" ry="20" fill={INK} opacity="0.16" />
      <ellipse cx="66" cy="112" rx="26" ry="44" fill="#fff" opacity="0.14" transform="rotate(14 66 112)" />
    </g>
  )
}

function Defs({ id }: { id: string }) {
  return (
    <defs>
      <clipPath id={`${id}-corps`}>
        <ellipse cx="100" cy="132" rx="64" ry="78" />
      </clipPath>
      <radialGradient id={`${id}-ombre`} cx="0.72" cy="0.6" r="0.6">
        <stop offset="0" stopColor={INK} stopOpacity="0.34" />
        <stop offset="1" stopColor={INK} stopOpacity="0" />
      </radialGradient>
      <radialGradient id={`${id}-oeil`} cx="0.5" cy="0.72" r="0.62">
        <stop offset="0" stopColor="#fff" stopOpacity="0.55" />
        <stop offset="0.6" stopColor="#fff" stopOpacity="0" />
      </radialGradient>
    </defs>
  )
}

/** Un œil en volume : blanc ombré par la paupière, iris éclairé par le bas, deux reflets, paupière qui cligne. */
function Eye({ cx, id, iris, lid, look = 0 }: { cx: number; id: string; iris: string; lid: string; look?: number }) {
  return (
    <g>
      <circle cx={cx} cy="96" r="22.5" fill="#1F2133" />
      <circle cx={cx} cy="96" r="19.5" fill="#fff" />
      <path d={`M${cx - 19.5} 96 A19.5 19.5 0 0 1 ${cx + 19.5} 96 Q${cx} 84 ${cx - 19.5} 96 Z`} fill={INK} opacity="0.14" />
      <circle cx={cx + look} cy="98" r="14.5" fill={iris} />
      <circle cx={cx + look} cy="98" r="14.5" fill={`url(#${id}-oeil)`} />
      <circle cx={cx + look} cy="98" r="8.5" fill="#1B1410" />
      <circle cx={cx + look - 5} cy="91" r="5" fill="#fff" />
      <circle cx={cx + look + 6} cy="104" r="2.4" fill="#fff" opacity="0.85" />
      <ellipse className="tp-cligne" cx={cx} cy="96" rx="21" ry="21" fill={lid} style={{ transformOrigin: `${cx}px 76px` }} />
    </g>
  )
}

// ─── Plume ──────────────────────────────────────────────────────────
const P = {
  body: '#2FB3C2',
  light: '#63D0DA',
  dark: '#1E8FA3',
  deep: '#17788A',
  tuft: '#2A6FB0',
  tuftLight: '#4C93D6',
  face: '#FDF1D6',
  faceShade: '#F1DDB4',
  belly: '#FBE29A',
  bellyLight: '#FFF2C2',
  scallop: '#E7B85C',
  wingTip: '#8BCF4E',
  beak: '#F59A2A',
  beakLight: '#FFC366',
  beakDark: '#D97B12',
  feet: '#F2A33A',
  feetDark: '#D4862A',
  cheek: '#F7A4A0',
}

/** Plume en volume. `accessoires` : les clés du vestiaire (« cap:bleu »), posées sur les mêmes repères qu'avant. */
export function PlumeVolume({ accessoires = [], regard = 0 }: { accessoires?: string[]; regard?: number }) {
  const id = 'pv'
  const clip = `url(#${id}-corps)`
  const layer = (l: Parameters<typeof renderLayer>[0]) => renderLayer(l, accessoires, clip, 'owl')
  const tuft = (
    <g>
      <path d="M54 72 L44 38 Q64 44 80 60 Z" fill={P.tuft} />
      <path d="M56 66 L50 46 Q62 50 72 60 Z" fill={P.tuftLight} />
    </g>
  )
  // Aile gauche : trois rangs de plumes, le bout vert. La droite est son reflet, un peu plus dans l'ombre.
  const wing = (
    <g>
      <path d="M46 110 Q14 140 26 190 Q44 182 58 160 Z" fill={P.deep} />
      <path d="M46 114 Q22 140 30 180 Q44 174 54 158 Z" fill={P.dark} />
      <path d="M44 124 Q30 142 34 166 Q44 160 50 150 Z" fill={P.body} opacity="0.7" />
      <path d="M26 190 Q27 172 34 164 Q40 170 37 180 Q44 172 46 178 Q40 186 26 190 Z" fill={P.wingTip} />
    </g>
  )
  const foot = (
    <g>
      <path d="M74 202 q-12 8 -8 16 q5 2 7 -3 q3 5 8 2 q4 4 8 -1 q4 -8 -5 -14 Z" fill={P.feet} />
      <path d="M68 216 q3 -5 5 -1 M80 217 q2 -5 5 -1" stroke={P.feetDark} strokeWidth="2" fill="none" strokeLinecap="round" />
      <ellipse cx="76" cy="205" rx="7" ry="3" fill="#FFC870" opacity="0.7" />
    </g>
  )
  return (
    <g>
      <Defs id={id} />
      <defs>
        <radialGradient id="pv-plumage" cx="72" cy="92" r="140" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor={P.light} />
          <stop offset="0.5" stopColor={P.body} />
          <stop offset="1" stopColor={P.dark} />
        </radialGradient>
        <radialGradient id="pv-ventre" cx="88" cy="150" r="60" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor={P.bellyLight} />
          <stop offset="1" stopColor={P.belly} />
        </radialGradient>
        <linearGradient id="pv-visage" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#FFF9EA" />
          <stop offset="1" stopColor={P.faceShade} />
        </linearGradient>
        <linearGradient id="pv-bec" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={P.beakLight} />
          <stop offset="1" stopColor={P.beakDark} />
        </linearGradient>
      </defs>
      {layer('back')}
      {/* Queue, aigrettes, ailes */}
      <path d="M128 196 Q152 214 170 200 Q160 188 144 184 Z" fill={P.deep} />
      {tuft}
      {flip(tuft)}
      <g className="wing wing-left">{wing}</g>
      <g className="wing wing-right">
        {flip(wing)}
        <path d="M156 112 Q182 140 170 186 Q156 178 144 160 Z" fill={INK} opacity="0.12" />
      </g>
      {/* Corps : un plumage éclairé, un peu ébouriffé sur les côtés */}
      <path d="M38 120 l-8 6 l9 3 l-9 8 l11 2 Z M162 120 l8 6 l-9 3 l9 8 l-11 2 Z" fill={P.dark} />
      <ellipse cx="100" cy="132" rx="64" ry="78" fill="url(#pv-plumage)" />
      <ellipse cx="100" cy="166" rx="43" ry="43" fill="url(#pv-ventre)" />
      <g clipPath={clip}>
        {[146, 160, 174, 188, 202].map((y, r) => (
          <g key={y} stroke={P.scallop} strokeWidth="2.6" fill="none" strokeLinecap="round" opacity={r === 4 ? 0.5 : 0.95}>
            {[0, 1, 2, 3, 4].map((i) => {
              const x = 62 + i * 16 + (r % 2 ? 8 : 0)
              return Math.abs(x + 6 - 100) < 40 - (r === 0 ? 14 : 0) ? <path key={i} d={`M${x} ${y} q6 7 12 0`} /> : null
            })}
          </g>
        ))}
      </g>
      {layer('body')}
      <Volume clip={clip} id={id} />
      {/* Le masque du visage, en relief sur le plumage */}
      <g clipPath={clip}>
        <path d="M100 76 Q84 62 68 66 Q40 72 40 102 Q42 130 70 136 Q88 138 100 130 Q112 138 130 136 Q158 130 160 102 Q160 72 132 66 Q116 62 100 76 Z" fill={INK} opacity="0.18" />
      </g>
      <path d="M100 70 Q84 56 68 60 Q40 66 40 96 Q42 124 70 130 Q88 132 100 124 Q112 132 130 130 Q158 124 160 96 Q160 66 132 60 Q116 56 100 70 Z" fill="url(#pv-visage)" />
      <path d="M100 70 Q84 56 68 60 Q46 65 42 86" stroke="#fff" strokeWidth="3" fill="none" strokeLinecap="round" opacity="0.8" />
      <g fill={P.cheek} opacity="0.5">
        <ellipse cx="54" cy="118" rx="10" ry="6" />
        <ellipse cx="146" cy="118" rx="10" ry="6" />
      </g>
      <Eye cx={74} id={id} iris="#8A5426" lid={P.face} look={regard} />
      <Eye cx={126} id={id} iris="#8A5426" lid={P.face} look={regard} />
      {/* Sourcils doux */}
      <path d="M58 70 Q72 62 88 68 M112 68 Q128 62 142 70" stroke={P.tuft} strokeWidth="4.5" fill="none" strokeLinecap="round" />
      {/* Bec bombé, petit sourire aux commissures */}
      <path d="M90 119 Q100 131 110 119 Q100 124 90 119 Z" fill="#8A3B2A" />
      <path d="M88 110 Q100 100 112 110 Q107 123 100 129 Q93 123 88 110 Z" fill="url(#pv-bec)" />
      <path d="M93 109 Q100 104 105 108" stroke="#FFE2A8" strokeWidth="2.5" fill="none" strokeLinecap="round" />
      {layer('neck')}
      {layer('eyes')}
      {layer('head')}
      {foot}
      {flip(foot)}
      {layer('feet')}
    </g>
  )
}

// ─── Barnabé ────────────────────────────────────────────────────────
const B = { fur: '#7C7F8C', furLight: '#A3A6B2', furDark: '#5E616E', white: '#FFFDF8', whiteShade: '#E6E1D6', vest: '#457B9D', vestDark: '#35627F' }

/** Barnabé le blaireau, de la même famille : un corps rond, le visage dessus, bougon mais attachant. */
export function BarnabeVolume() {
  const id = 'bv'
  const clip = `url(#${id}-corps)`
  const ear = (
    <g>
      <circle cx="50" cy="60" r="19" fill={INK} />
      <circle cx="51" cy="63" r="10" fill="#F4A6A6" />
      <path d="M36 52 A19 19 0 0 1 58 43" stroke="#4A4E6A" strokeWidth="3" fill="none" strokeLinecap="round" />
    </g>
  )
  // Bras court, la patte posée sur l'accoudoir.
  const arm = (
    <g>
      <path d="M46 116 Q14 144 24 188 Q44 184 60 160 Z" fill={B.furDark} />
      <path d="M44 124 Q26 146 30 174 Q42 168 50 154 Z" fill={B.fur} opacity="0.8" />
      <path d="M24 188 Q23 172 32 164 Q46 170 44 182 Q34 190 24 188 Z" fill={INK} />
      <path d="M29 185 v-7 M35 186 v-8" stroke="#4A4E6A" strokeWidth="2" strokeLinecap="round" />
    </g>
  )
  const stripe = <path d="M56 62 Q43 96 54 127 Q73 137 92 126 Q86 98 94 56 Q74 51 56 62 Z" fill={INK} />
  // Sourcil broussailleux et froncé.
  const brow = <path d="M52 68 Q72 66 93 83" stroke={B.white} strokeWidth="8" strokeLinecap="round" fill="none" />
  return (
    <g>
      <Defs id={id} />
      <defs>
        <radialGradient id="bv-poil" cx="70" cy="96" r="140" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor={B.furLight} />
          <stop offset="0.55" stopColor={B.fur} />
          <stop offset="1" stopColor={B.furDark} />
        </radialGradient>
        <linearGradient id="bv-blanc" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fff" />
          <stop offset="1" stopColor={B.whiteShade} />
        </linearGradient>
      </defs>
      {ear}
      {flip(ear)}
      {arm}
      {flip(arm)}
      {/* Poil hérissé sur les côtés */}
      <path d="M38 112 l-10 4 l9 5 l-10 7 l11 4 l-8 8 l12 1 Z M162 112 l10 4 l-9 5 l10 7 l-11 4 l8 8 l-12 1 Z" fill={B.furDark} />
      <ellipse cx="100" cy="132" rx="64" ry="78" fill="url(#bv-poil)" />
      <g clipPath={clip}>
        <ellipse cx="100" cy="174" rx="44" ry="46" fill="#D5D8DF" />
        <path d="M84 168 l5 6 l5 -6 M100 180 l5 6 l5 -6 M90 192 l5 6 l5 -6" stroke="#B4B7C2" strokeWidth="2.4" fill="none" strokeLinecap="round" />
        {/* Gilet de facteur, une lettre dans la poche */}
        <path d="M28 136 Q58 122 82 138 L88 216 L26 216 Z" fill={B.vest} />
        <path d="M172 136 Q142 122 118 138 L112 216 L174 216 Z" fill={B.vest} />
        <path d="M82 138 L88 216 M118 138 L112 216" stroke={B.vestDark} strokeWidth="3.5" fill="none" />
        <path d="M82 138 Q70 150 58 146 M118 138 Q130 150 142 146" stroke={B.vestDark} strokeWidth="3" fill="none" />
        <circle cx="79" cy="162" r="4.5" fill="#F7C948" />
        <circle cx="82" cy="188" r="4.5" fill="#F7C948" />
        <rect x="124" y="150" width="22" height="16" fill="#FFFDF8" transform="rotate(-6 135 158)" />
        <rect x="139" y="151" width="5" height="5" fill="#E07A5F" transform="rotate(-6 135 158)" />
        <path d="M122 158 h26 v12 q-13 8 -26 0 Z" fill={B.vestDark} />
      </g>
      <Volume clip={clip} id={id} />
      {/* Tête blanche aux deux bandes, en relief */}
      <g clipPath={clip}>
        <path d="M38 102 Q38 60 100 58 Q162 60 162 102 Q162 142 100 144 Q38 142 38 102 Z" fill={INK} opacity="0.2" />
        <path d="M38 96 Q38 54 100 52 Q162 54 162 96 Q162 136 100 138 Q38 136 38 96 Z" fill="url(#bv-blanc)" />
        {stripe}
        {flip(stripe)}
        <path d="M62 64 Q54 90 60 116" stroke="#4A4E6A" strokeWidth="4" fill="none" strokeLinecap="round" opacity="0.7" />
      </g>
      {/* Joues en bataille */}
      <path d="M40 104 l-12 2 l10 6 l-10 6 l13 2 Z M160 104 l12 2 l-10 6 l10 6 l-13 2 Z" fill={B.white} />
      <Eye cx={74} id={id} iris="#9A6B3F" lid={INK} />
      <Eye cx={126} id={id} iris="#9A6B3F" lid={INK} />
      {/* Paupières lourdes, sourcils froncés : bougon, pas méchant */}
      <path d="M52 86 Q74 76 97 92 L97 74 L52 74 Z" fill={INK} />
      <path d="M148 86 Q126 76 103 92 L103 74 L148 74 Z" fill={INK} />
      {brow}
      {flip(brow)}
      {/* Museau qui avance */}
      <ellipse cx="100" cy="131" rx="25" ry="15" fill={INK} opacity="0.16" />
      <ellipse cx="100" cy="127" rx="24" ry="16" fill="#fff" />
      <ellipse cx="100" cy="118" rx="12.5" ry="8.5" fill="#1F2133" />
      <ellipse cx="96" cy="115" rx="4" ry="2.2" fill="#fff" opacity="0.6" />
      <path d="M100 126 V131 M89 136 Q94 131 100 131 Q106 131 111 136" stroke={INK} strokeWidth="3" strokeLinecap="round" fill="none" />
      <g fill="#F7A4A0" opacity="0.45">
        <ellipse cx="62" cy="124" rx="8" ry="5" />
        <ellipse cx="138" cy="124" rx="8" ry="5" />
      </g>
      {/* La patte qui reste au sol */}
      <ellipse cx="70" cy="214" rx="22" ry="10" fill={INK} />
      <path d="M58 212 v-5 M68 211 v-6 M78 212 v-5" stroke="#4A4E6A" strokeWidth="2.4" strokeLinecap="round" />
    </g>
  )
}
