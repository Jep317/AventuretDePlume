import { CompanionFrame, paletteArt, SimpleMouth, mirror, type CompanionArt, type CompanionProps } from './CompanionKit'

/**
 * Roussette, la petite renarde. Grandes oreilles à bout sombre, masque crème,
 * grosse queue touffue à droite avec le bout blanc.
 * Repère pour les objets de la renarde : bout de la queue (182, 146).
 */
const F = {
  body: '#EE8A3E',
  dark: '#C9682A',
  cream: '#FFF3E2',
  paw: '#5A3A2A',
  nose: '#3A2A22',
}
const BASE = F

const ear = (F: typeof BASE) => (
  <g>
    <path d="M52 86 L46 26 Q72 38 88 64 Z" fill={F.body} />
    <path d="M58 76 L54 42 Q68 50 78 64 Z" fill={F.cream} />
    <path d="M46 26 Q48 38 48 46 Q56 38 62 33 Z" fill={F.paw} />
  </g>
)

const make = (F: typeof BASE): CompanionArt => ({
  id: 'fox',
  body: F.body,
  eyes: { outline: '#2B2B3A', iris: '#C77D1A', pupil: '#22160F', brow: F.dark, face: F.cream },
  behind: (
    <g>
      <path d="M136 204 Q198 210 190 150 Q186 124 168 134 Q178 170 138 186 Z" fill={F.body} />
      <path d="M190 150 Q186 124 168 134 Q172 148 184 156 Z" fill={F.cream} />
      {ear(F)}
      {mirror(ear(F))}
    </g>
  ),
  arm: (
    <g>
      <path d="M46 114 Q22 140 30 180 Q42 176 54 158 Z" fill={F.dark} />
      <path d="M30 180 Q29 168 35 162 Q42 170 40 177 Z" fill={F.paw} />
    </g>
  ),
  belly: <ellipse cx="100" cy="166" rx="40" ry="40" fill={F.cream} />,
  face: (
    <path
      d="M100 84 Q84 70 66 74 Q42 80 40 100 Q46 126 70 132 Q88 136 100 128 Q112 136 130 132 Q154 126 160 100 Q158 80 134 74 Q116 70 100 84 Z"
      fill={F.cream}
    />
  ),
  mouth: (mood, talking) => (
    <g>
      <path d="M92 109 Q100 104 108 109 Q105 116 100 117 Q95 116 92 109 Z" fill={F.nose} />
      <SimpleMouth mood={mood} talking={talking} y={123} />
    </g>
  ),
  feet: (
    <g fill={F.paw}>
      <ellipse cx="74" cy="212" rx="14" ry="8" />
      <ellipse cx="126" cy="212" rx="14" ry="8" />
    </g>
  ),
})

/** Couleurs en plus (15 gemmes chacune) : seules les teintes qui changent. */
const VARIANTS: Record<string, Partial<typeof BASE>> = {
  blanc: { body: '#F4F1EC', dark: '#D8D2C8', cream: '#FFFFFF', paw: '#8A8F9E' },
  gris: { body: '#9AA0B0', dark: '#787E90', cream: '#EEF0F5', paw: '#3D4152' },
  rouge: { body: '#D9603A', dark: '#B04A2A', paw: '#4A2A1E' },
}

const artOf = paletteArt(BASE, VARIANTS, make)
export const Fox = ({ color, ...p }: CompanionProps) => <CompanionFrame art={artOf(color)} {...p} />
