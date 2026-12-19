import { CompanionFrame, SimpleMouth, type CompanionArt, type CompanionProps } from './CompanionKit'

/**
 * Gribouille, le petit tricératops. Pour ne pas ressembler au dragon :
 * grande collerette derrière la tête, trois cornes (deux au-dessus des yeux,
 * une sur le nez), pas de crête ni de ventre rayé, gros pieds ronds,
 * petite queue à GAUCHE (le dragon a la sienne à droite).
 */
const K = {
  body: '#9C8BE0',
  dark: '#7A68C7',
  frill: '#F6B183',
  frillEdge: '#EE9A68',
  dot: '#FBE29A',
  snout: '#B9ADEE',
  belly: '#D9D0F7',
  horn: '#FFF1CC',
  nail: '#FFF1CC',
}

/** Corne en cône, base (x, y) de largeur w, pointe (tx, ty). */
const horn = (x: number, y: number, w: number, tx: number, ty: number) => (
  <path d={`M${x - w / 2} ${y} Q${tx - 2} ${(y + ty) / 2} ${tx} ${ty} Q${tx + 2} ${(y + ty) / 2} ${x + w / 2} ${y} Z`} fill={K.horn} />
)

const frillScallops = Array.from({ length: 9 }, (_, i) => {
  const a = Math.PI * (1.05 + (0.9 * i) / 8) // de gauche à droite par le haut
  return { x: 100 + 70 * Math.cos(a), y: 86 + 58 * Math.sin(a) }
})

const ART: CompanionArt = {
  id: 'dino',
  body: K.body,
  eyes: { outline: '#2B2B3A', iris: '#3E9A47', pupil: '#1C2A16', brow: K.dark, face: K.body },
  behind: (
    <g>
      {/* Petite queue à gauche */}
      <path d="M74 198 Q40 214 20 200" stroke={K.body} strokeWidth="16" fill="none" strokeLinecap="round" />
      {/* Collerette */}
      <g fill={K.frillEdge}>
        {frillScallops.map((p, i) => (
          <circle key={i} cx={p.x.toFixed(1)} cy={p.y.toFixed(1)} r="11" />
        ))}
      </g>
      <ellipse cx="100" cy="88" rx="70" ry="58" fill={K.frill} />
      <g fill={K.dot}>
        <circle cx="46" cy="70" r="5" />
        <circle cx="66" cy="44" r="5" />
        <circle cx="100" cy="36" r="5" />
        <circle cx="134" cy="44" r="5" />
        <circle cx="154" cy="70" r="5" />
      </g>
    </g>
  ),
  arm: <path d="M52 126 Q36 130 34 146 Q40 152 46 146 Q50 140 58 142 Z" fill={K.dark} />,
  belly: <ellipse cx="100" cy="166" rx="40" ry="40" fill={K.belly} />,
  // Visage de la couleur du corps : il cache seulement le haut de la barbe.
  face: <path d="M100 62 Q146 60 156 92 Q160 124 132 132 Q100 138 68 132 Q40 124 44 92 Q54 60 100 62 Z" fill={K.body} />,
  overFace: (
    <g>
      {horn(70, 74, 12, 62, 42)}
      {horn(130, 74, 12, 138, 42)}
    </g>
  ),
  mouth: (mood, talking) => (
    <g>
      <ellipse cx="100" cy="119" rx="25" ry="14" fill={K.snout} />
      {horn(100, 110, 10, 100, 94)}
      <SimpleMouth mood={mood} talking={talking} y={123} />
    </g>
  ),
  feet: (
    <g>
      <rect x="58" y="198" width="32" height="20" rx="10" fill={K.dark} />
      <rect x="110" y="198" width="32" height="20" rx="10" fill={K.dark} />
      <g fill={K.nail}>
        <ellipse cx="66" cy="215" rx="4" ry="3" />
        <ellipse cx="74" cy="216" rx="4" ry="3" />
        <ellipse cx="82" cy="215" rx="4" ry="3" />
        <ellipse cx="118" cy="215" rx="4" ry="3" />
        <ellipse cx="126" cy="216" rx="4" ry="3" />
        <ellipse cx="134" cy="215" rx="4" ry="3" />
      </g>
    </g>
  ),
}

export const Dino = (p: CompanionProps) => <CompanionFrame art={ART} {...p} />
