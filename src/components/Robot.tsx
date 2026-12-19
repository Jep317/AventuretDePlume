import { CompanionFrame, paletteArt, SimpleMouth, type CompanionArt, type CompanionProps } from './CompanionKit'

/**
 * Boulon, le petit robot. Antenne et boulons d'oreilles derrière la tête,
 * bras en tuyau, écran-ventre avec un cœur et trois boutons.
 * Repère pour les objets du robot : boule de l'antenne (100, 26).
 */
const R = {
  body: '#9FB8CF',
  dark: '#6F8BA6',
  visor: '#E6EFF6',
  coral: '#F28482',
  yellow: '#F7C948',
  green: '#8BCF4E',
}
const BASE = R

const make = (R: typeof BASE): CompanionArt => ({
  id: 'robot',
  body: R.body,
  eyes: { outline: '#2B2B3A', iris: '#2E86DE', pupil: '#1A2333', brow: R.dark, face: R.visor },
  top: (
    <g>
      <path d="M100 60 V32" stroke={R.dark} strokeWidth="5" strokeLinecap="round" />
      <circle cx="100" cy="26" r="8" fill={R.coral} />
    </g>
  ),
  behind: (
    <g>
      <rect x="28" y="84" width="18" height="30" rx="7" fill={R.dark} />
      <rect x="154" y="84" width="18" height="30" rx="7" fill={R.dark} />
    </g>
  ),
  arm: (
    <g>
      <path d="M50 122 Q30 132 28 160" stroke={R.dark} strokeWidth="12" fill="none" strokeLinecap="round" />
      <circle cx="28" cy="166" r="10" fill={R.dark} />
    </g>
  ),
  belly: (
    <g>
      <rect x="68" y="142" width="64" height="52" rx="14" fill={R.visor} />
      <path d="M100 168 Q86 158 90 151 Q95 146 100 153 Q105 146 110 151 Q114 158 100 168 Z" fill={R.coral} />
      <circle cx="84" cy="182" r="4.5" fill={R.yellow} />
      <circle cx="100" cy="182" r="4.5" fill={R.coral} />
      <circle cx="116" cy="182" r="4.5" fill={R.green} />
    </g>
  ),
  face: <rect x="40" y="62" width="120" height="72" rx="32" fill={R.visor} />,
  overFace: (
    <g fill={R.body}>
      <circle cx="54" cy="74" r="3" />
      <circle cx="146" cy="74" r="3" />
    </g>
  ),
  mouth: (mood, talking) => <SimpleMouth mood={mood} talking={talking} color="#3D4E63" />,
  feet: (
    <g fill={R.dark}>
      <rect x="56" y="204" width="34" height="15" rx="7" />
      <rect x="110" y="204" width="34" height="15" rx="7" />
    </g>
  ),
})

/** Couleurs en plus (15 gemmes chacune) : seules les teintes qui changent. */
const VARIANTS: Record<string, Partial<typeof BASE>> = {
  dore: { body: '#E3B95A', dark: '#B98D2E', visor: '#FFF3D6' },
  rose: { body: '#F0A3BE', dark: '#C97A96', visor: '#FDE7EF', coral: '#B79CF0' },
  vert: { body: '#8CCB9B', dark: '#5FA06F', visor: '#E3F5E7' },
}

const artOf = paletteArt(BASE, VARIANTS, make)
export const Robot = ({ color, ...p }: CompanionProps) => <CompanionFrame art={artOf(color)} {...p} />
