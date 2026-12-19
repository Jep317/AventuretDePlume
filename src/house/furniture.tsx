import { useId, type ReactNode } from 'react'
import type { Choice, FurnitureId, Pal } from './catalog'

/**
 * Dessins des meubles de la maison, un par modèle, dans le repère de la maison (1100 × 1110).
 * Chaque meuble a une partie « derrière » les compagnons (`back`) et une « devant » (`front`),
 * pour qu'un compagnon s'assoie dans le canapé ou se glisse sous la couverture.
 * Les motifs (papier peint, pierres, tuiles…) sont déclarés dans le dessin lui-même, avec un
 * identifiant unique : un meuble se dessine donc aussi seul, en vignette dans la boutique.
 */

export const WOOD = { light: '#E2B47E', mid: '#C98F55', dark: '#A8703F', deep: '#7F5230' }

const uid = () => `p${useId().replace(/[^a-zA-Z0-9]/g, '')}`

interface Props {
  ch: Choice
  night?: boolean
  /** Une activité a lieu ici (feu allumé, balançoire occupée…). */
  busy?: boolean
}

/* ─── Papiers peints ─── */
export function Wallpaper({ ch, x, y, w, h }: { ch: Choice; x: number; y: number; w: number; h: number }) {
  const id = uid()
  const c = ch.color
  let pat: ReactNode
  switch (ch.model.id) {
    case 'pois':
      pat = (
        <pattern id={id} width="34" height="34" patternUnits="userSpaceOnUse">
          <rect width="34" height="34" fill={c.main} />
          <circle cx="8" cy="8" r="3.2" fill={c.dark} />
          <circle cx="25" cy="25" r="3.2" fill={c.dark} />
        </pattern>
      )
      break
    case 'rayures':
      pat = (
        <pattern id={id} width="36" height="36" patternUnits="userSpaceOnUse">
          <rect width="36" height="36" fill={c.main} />
          <rect width="12" height="36" fill={c.dark} />
          <rect x="22" width="2" height="36" fill={c.dark} />
        </pattern>
      )
      break
    case 'feuilles':
      pat = (
        <pattern id={id} width="48" height="48" patternUnits="userSpaceOnUse">
          <rect width="48" height="48" fill={c.main} />
          <path d="M10 18 q7 -12 14 0 q-7 7 -14 0 z" fill={c.dark} />
          <path d="M34 42 q7 -12 14 0 q-7 7 -14 0 z" fill={c.dark} />
          <path d="M17 18 v6 M41 42 v6" stroke={c.dark} strokeWidth="1.5" />
        </pattern>
      )
      break
    case 'etoiles':
      pat = (
        <pattern id={id} width="44" height="44" patternUnits="userSpaceOnUse">
          <rect width="44" height="44" fill={c.main} />
          <path d="M11 4 l2.4 5 l5.4 0.8 l-3.9 3.8 l0.9 5.4 l-4.8 -2.6 l-4.8 2.6 l0.9 -5.4 l-3.9 -3.8 l5.4 -0.8 z" fill={c.dark} />
          <circle cx="33" cy="32" r="2.5" fill={c.dark} />
        </pattern>
      )
      break
    default:
      pat = (
        <pattern id={id} width="40" height="40" patternUnits="userSpaceOnUse">
          <rect width="40" height="40" fill={c.main} />
        </pattern>
      )
  }
  return (
    <g>
      <defs>{pat}</defs>
      <rect x={x} y={y} width={w} height={h} fill={`url(#${id})`} />
      {/* frise en haut */}
      <rect x={x} y={y} width={w} height="6" fill={c.dark} opacity="0.7" />
    </g>
  )
}

/* ─── Lit ─── */
function Quilt({ c, d }: { c: Pal; d: string }) {
  const id = uid()
  return (
    <g>
      <defs>
        <pattern id={id} width="26" height="26" patternUnits="userSpaceOnUse">
          <rect width="26" height="26" fill={c.main} />
          <rect width="13" height="13" fill={c.light} />
          <rect x="13" y="13" width="13" height="13" fill={c.light} />
          <circle cx="19.5" cy="6.5" r="2" fill="#fff" opacity="0.6" />
        </pattern>
      </defs>
      <path d={d} fill={`url(#${id})`} />
    </g>
  )
}

export const Bed = {
  back({ ch }: Props) {
    const c = ch.color
    switch (ch.model.id) {
      case 'bateau':
        return (
          <g>
            {/* mât et voile */}
            <rect x="372" y="380" width="6" height="130" fill={WOOD.dark} />
            <path d="M380 386 q50 30 4 94 z" fill="#fff" stroke="#E7E0CF" strokeWidth="2" />
            <path d="M372 380 l-18 6 l18 6 z" fill={c.main} />
            <rect x="380" y="500" width="160" height="30" rx="8" fill="#fff" />
            <path d="M392 494 q30 -20 64 0 q-32 14 -64 0 z" fill="#fff" stroke="#E7E0CF" strokeWidth="3" />
          </g>
        )
      case 'cabane':
        return (
          <g>
            <path d="M352 444 L454 372 L556 444" stroke={c.dark} strokeWidth="10" fill="none" strokeLinecap="round" strokeLinejoin="round" />
            <rect x="356" y="440" width="10" height="116" fill={c.dark} />
            <rect x="542" y="440" width="10" height="116" fill={c.dark} />
            {/* fanions sous le toit */}
            <path d="M372 448 Q454 470 536 448" stroke="#B5896A" strokeWidth="2" fill="none" />
            {['#F7C948', '#6FA8E8', '#EE6B6B', '#7CC35A'].map((f, i) => (
              <path key={i} d={`M${392 + i * 38} ${456 + (i % 3 === 0 ? 0 : 6)} l12 2 l-7 13 z`} fill={f} />
            ))}
            <rect x="380" y="500" width="160" height="34" rx="8" fill="#fff" />
            <path d="M392 492 q30 -20 64 0 q-32 14 -64 0 z" fill="#fff" stroke="#E7E0CF" strokeWidth="3" />
          </g>
        )
      default:
        return (
          <g>
            <path d="M356 556 V452 q0 -22 22 -22 h8 q22 0 22 22 V556 z" fill={WOOD.mid} />
            <path d="M366 552 V458 q0 -16 16 -16 q16 0 16 16 V552 z" fill={WOOD.light} />
            <circle cx="382" cy="470" r="6" fill={c.main} />
            <rect x="380" y="500" width="160" height="34" rx="8" fill="#fff" />
            <path d="M392 492 q30 -20 64 0 q-32 14 -64 0 z" fill="#fff" stroke="#E7E0CF" strokeWidth="3" />
          </g>
        )
    }
  },
  front({ ch }: Props) {
    const c = ch.color
    switch (ch.model.id) {
      case 'bateau':
        return (
          <g>
            <Quilt c={{ ...c, main: '#fff', light: c.light }} d="M384 506 H540 V524 H384 Z" />
            <path d="M352 512 H560 q-6 34 -40 44 H388 q-30 -8 -36 -44 z" fill={c.main} />
            <path d="M352 512 H560" stroke={c.dark} strokeWidth="8" strokeLinecap="round" />
            <path d="M362 532 H552" stroke="#fff" strokeWidth="4" opacity="0.7" />
            {[410, 456, 502].map((x) => (
              <circle key={x} cx={x} cy="544" r="6" fill="#BFE6F3" stroke={c.dark} strokeWidth="2.5" />
            ))}
          </g>
        )
      case 'cabane':
        return (
          <g>
            <Quilt c={c.id === 'bois-clair' ? { ...c, main: '#7CC35A', light: '#A6DA8A' } : { ...c, main: c.dark }} d="M372 506 H542 q4 0 4 6 V550 q0 6 -6 6 H372 Z" />
            <path d="M366 506 H546" stroke={c.dark} strokeWidth="6" strokeLinecap="round" />
            <rect x="356" y="500" width="10" height="56" fill={c.dark} />
            <rect x="542" y="500" width="10" height="56" fill={c.dark} />
          </g>
        )
      default:
        return (
          <g>
            <Quilt c={c} d="M392 506 H544 q8 0 8 8 V548 q0 8 -8 8 H392 Z" />
            <path d="M392 506 H552" stroke={c.dark} strokeWidth="7" strokeLinecap="round" />
            <path d="M356 556 v-50 h18 v50 z" fill={WOOD.mid} />
            <rect x="538" y="520" width="14" height="36" fill={WOOD.mid} />
          </g>
        )
    }
  },
}

/* ─── Fauteuil de lecture ─── */
export const Armchair = {
  back({ ch }: Props) {
    const c = ch.color
    if (ch.model.id === 'pouf') return <ellipse cx="625" cy="552" rx="62" ry="8" fill="#2D3047" opacity="0.08" />
    return (
      <g>
        <path d="M572 556 V454 q0 -26 26 -26 h44 q26 0 26 26 V556 z" fill={c.main} />
        <path d="M578 556 V470 q0 -18 18 -18 h40 q18 0 18 18 V556 z" fill={c.light} />
        <circle cx="618" cy="472" r="4" fill={c.dark} />
      </g>
    )
  },
  front({ ch }: Props) {
    const c = ch.color
    if (ch.model.id === 'pouf')
      return (
        <g>
          <path d="M566 556 q-10 -40 20 -58 q40 -22 78 0 q30 18 20 58 z" fill={c.main} />
          <path d="M584 508 q30 -18 64 -6" stroke={c.light} strokeWidth="8" fill="none" strokeLinecap="round" opacity="0.8" />
          <path d="M600 556 q4 -20 -4 -34" stroke={c.dark} strokeWidth="3" fill="none" opacity="0.6" />
        </g>
      )
    return (
      <g>
        <rect x="566" y="494" width="24" height="62" rx="11" fill={c.dark} />
        <rect x="660" y="494" width="24" height="62" rx="11" fill={c.dark} />
        <rect x="580" y="530" width="94" height="26" rx="10" fill={c.main} />
      </g>
    )
  },
}

/* ─── Canapé ─── */
export const Sofa = {
  back({ ch }: Props) {
    const c = ch.color
    switch (ch.model.id) {
      case 'nuage':
        return (
          <g fill={c.main}>
            <circle cx="380" cy="736" r="34" />
            <circle cx="430" cy="716" r="40" />
            <circle cx="486" cy="718" r="40" />
            <circle cx="530" cy="738" r="32" />
            <rect x="356" y="730" width="196" height="50" fill={c.main} />
            <circle cx="430" cy="716" r="22" fill={c.light} />
            <circle cx="486" cy="720" r="18" fill={c.light} />
          </g>
        )
      case 'banquette':
        return (
          <g>
            <rect x="356" y="704" width="196" height="12" rx="5" fill={WOOD.dark} />
            {[372, 404, 436, 468, 500, 532].map((x) => (
              <rect key={x} x={x} y="712" width="8" height="60" fill={WOOD.mid} />
            ))}
            <rect x="376" y="722" width="70" height="44" rx="12" fill={c.main} />
            <rect x="460" y="722" width="70" height="44" rx="12" fill={c.light} />
          </g>
        )
      default:
        return (
          <g>
            <rect x="356" y="700" width="194" height="76" rx="22" fill={c.main} />
            <rect x="372" y="712" width="76" height="52" rx="14" fill={c.light} />
            <rect x="458" y="712" width="76" height="52" rx="14" fill={c.light} />
            <rect x="380" y="730" width="34" height="30" rx="8" fill="#F7C948" transform="rotate(-10 397 745)" />
            <rect x="500" y="730" width="34" height="30" rx="8" fill="#F28AB2" transform="rotate(8 517 745)" />
          </g>
        )
    }
  },
  front({ ch }: Props) {
    const c = ch.color
    switch (ch.model.id) {
      case 'nuage':
        return (
          <g fill={c.main}>
            <rect x="362" y="770" width="184" height="30" rx="15" />
            <circle cx="362" cy="770" r="26" />
            <circle cx="546" cy="770" r="26" />
            <circle cx="362" cy="764" r="12" fill={c.light} />
            <circle cx="546" cy="764" r="12" fill={c.light} />
            <rect x="376" y="772" width="156" height="6" rx="3" fill={c.light} opacity="0.7" />
            <ellipse cx="384" cy="814" rx="10" ry="6" fill={c.dark} />
            <ellipse cx="524" cy="814" rx="10" ry="6" fill={c.dark} />
          </g>
        )
      case 'banquette':
        return (
          <g>
            <rect x="360" y="778" width="186" height="14" rx="5" fill={c.main} />
            <rect x="352" y="790" width="202" height="12" rx="4" fill={WOOD.mid} />
            <rect x="352" y="740" width="14" height="62" rx="4" fill={WOOD.dark} />
            <rect x="540" y="740" width="14" height="62" rx="4" fill={WOOD.dark} />
            <rect x="362" y="802" width="10" height="22" fill={WOOD.deep} />
            <rect x="534" y="802" width="10" height="22" fill={WOOD.deep} />
          </g>
        )
      default:
        return (
          <g>
            <rect x="362" y="768" width="182" height="34" rx="12" fill={c.dark} />
            <rect x="370" y="770" width="166" height="8" rx="4" fill={c.light} opacity="0.6" />
            <rect x="346" y="728" width="32" height="80" rx="15" fill={c.dark} />
            <rect x="528" y="728" width="32" height="80" rx="15" fill={c.dark} />
            <rect x="372" y="802" width="10" height="20" rx="3" fill={WOOD.deep} />
            <rect x="524" y="802" width="10" height="20" rx="3" fill={WOOD.deep} />
            <path d="M500 732 q20 -4 28 4 v60 q-14 6 -28 0 z" fill="#F7C948" opacity="0.9" />
          </g>
        )
    }
  },
}

/* ─── Cheminée ─── */
const MantleItems = () => (
  <g transform="translate(606 650)">
    <rect x="0" y="-30" width="26" height="30" rx="6" fill="#F4ECDD" />
    <circle cx="13" cy="-17" r="9" fill="#fff" stroke={WOOD.deep} strokeWidth="2" />
    <path d="M13 -17 v-6 M13 -17 h5" stroke="#2D3047" strokeWidth="2" />
    <rect x="40" y="-22" width="7" height="22" rx="2" fill="#fff" />
    <path d="M43.5 -22 q-4 -6 0 -10 q4 4 0 10" fill="#F7C948" />
    <rect x="58" y="-26" width="20" height="26" rx="2" fill={WOOD.mid} />
    <circle cx="68" cy="-13" r="6" fill="#2FB3C2" />
  </g>
)

export const Fireplace = {
  back({ ch, busy }: Props) {
    const c = ch.color
    const id = uid()
    const glow = busy && <circle cx="639" cy="790" r="90" fill="url(#fireglow)" clipPath="url(#house-in)" />
    if (ch.model.id === 'poele')
      return (
        <g>
          <rect x="632" y="574" width="14" height="160" fill={c.dark} />
          <rect x="628" y="700" width="22" height="10" rx="3" fill={c.dark} />
          <ellipse cx="639" cy="770" rx="44" ry="52" fill={c.main} />
          <ellipse cx="625" cy="748" rx="12" ry="20" fill={c.light} opacity="0.5" />
          <rect x="615" y="760" width="48" height="40" rx="18" fill="#3B2F2A" stroke={c.dark} strokeWidth="4" />
          <rect x="606" y="814" width="8" height="12" fill={c.dark} />
          <rect x="664" y="814" width="8" height="12" fill={c.dark} />
          {glow}
          <rect x="592" y="650" width="94" height="10" rx="4" fill={WOOD.dark} />
          <MantleItems />
        </g>
      )
    const stones =
      ch.model.id === 'briques' ? (
        <pattern id={id} width="40" height="20" patternUnits="userSpaceOnUse">
          <rect width="40" height="20" fill={c.dark} />
          <rect x="1" y="1" width="18" height="8" rx="1.5" fill={c.main} />
          <rect x="21" y="1" width="18" height="8" rx="1.5" fill={c.light} />
          <rect x="-9" y="11" width="18" height="8" rx="1.5" fill={c.light} />
          <rect x="11" y="11" width="18" height="8" rx="1.5" fill={c.main} />
          <rect x="31" y="11" width="18" height="8" rx="1.5" fill={c.main} />
        </pattern>
      ) : (
        <pattern id={id} width="60" height="30" patternUnits="userSpaceOnUse">
          <rect width="60" height="30" fill={c.main} />
          <rect x="2" y="2" width="26" height="12" rx="3" fill={c.light} />
          <rect x="32" y="2" width="26" height="12" rx="3" fill={c.main} stroke={c.dark} strokeOpacity="0.3" />
          <rect x="-12" y="17" width="26" height="12" rx="3" fill={c.main} stroke={c.dark} strokeOpacity="0.3" />
          <rect x="17" y="17" width="26" height="12" rx="3" fill={c.light} />
          <rect x="47" y="17" width="26" height="12" rx="3" fill={c.light} />
        </pattern>
      )
    return (
      <g>
        <defs>{stones}</defs>
        <rect x="592" y="660" width="94" height="166" fill={`url(#${id})`} />
        <rect x="582" y="650" width="114" height="18" rx="4" fill={WOOD.dark} />
        <path d="M610 826 V752 q0 -28 29 -28 q29 0 29 28 V826 z" fill="#3B2F2A" />
        <rect x="612" y="812" width="54" height="8" rx="3" fill="#7A4A2A" />
        <rect x="620" y="804" width="40" height="8" rx="3" fill="#8F5A34" transform="rotate(-6 640 808)" />
        {glow}
        <MantleItems />
      </g>
    )
  },
  front({ ch, busy }: Props) {
    if (busy) return null
    return ch.model.id === 'poele' ? (
      <rect x="626" y="788" width="26" height="6" rx="3" fill="#8F5A34" />
    ) : (
      <rect x="624" y="798" width="30" height="8" rx="4" fill="#8F5A34" />
    )
  },
}

/* ─── Table de la cuisine ─── */
const TableTop = () => (
  <g>
    <path d="M890 752 q14 14 28 0 z" fill="#2FB3C2" />
    <circle cx="898" cy="744" r="7" fill="#EE5A5A" />
    <circle cx="910" cy="745" r="7" fill="#F7C948" />
    <circle cx="904" cy="737" r="6" fill="#7CC35A" />
    <rect x="820" y="738" width="14" height="14" rx="3" fill="#E07A4E" />
    <circle cx="827" cy="732" r="7" fill="#F28AB2" />
  </g>
)

export const Table = {
  back(_: Props) {
    return null
  },
  front({ ch }: Props) {
    const c = ch.color
    const id = uid()
    if (ch.model.id === 'ronde')
      return (
        <g>
          <ellipse cx="862" cy="756" rx="72" ry="10" fill={c.main} />
          <ellipse cx="862" cy="753" rx="66" ry="6" fill={c.light} />
          <rect x="854" y="760" width="16" height="58" fill={c.dark} />
          <ellipse cx="862" cy="822" rx="34" ry="6" fill={c.dark} />
          {/* tabouret */}
          <rect x="790" y="788" width="40" height="8" rx="4" fill={c.dark} />
          <rect x="796" y="796" width="6" height="30" fill={c.dark} />
          <rect x="818" y="796" width="6" height="30" fill={c.dark} />
          <TableTop />
        </g>
      )
    return (
      <g>
        <defs>
          <pattern id={id} width="20" height="20" patternUnits="userSpaceOnUse">
            <rect width="20" height="20" fill="#fff" />
            <rect width="10" height="10" fill={c.main} opacity="0.75" />
            <rect x="10" y="10" width="10" height="10" fill={c.main} opacity="0.75" />
          </pattern>
        </defs>
        <rect x="790" y="756" width="8" height="70" fill={WOOD.dark} />
        <rect x="790" y="760" width="34" height="8" rx="3" fill={WOOD.dark} />
        <path d="M800 756 h124 l8 30 h-140 z" fill={`url(#${id})`} />
        <rect x="796" y="752" width="132" height="8" rx="3" fill={WOOD.light} />
        <rect x="808" y="786" width="10" height="40" fill={WOOD.mid} />
        <rect x="910" y="786" width="10" height="40" fill={WOOD.mid} />
        <TableTop />
      </g>
    )
  },
}

/* ─── Cuisinière ─── */
export const Stove = {
  back({ ch, night }: Props) {
    const c = ch.color
    if (ch.model.id === 'four')
      return (
        <g>
          <rect x="1030" y="574" width="16" height="130" fill={c.dark} />
          <rect x="992" y="716" width="86" height="96" rx="6" fill={c.main} />
          <rect x="988" y="708" width="94" height="12" rx="4" fill={c.dark} />
          <rect x="1002" y="736" width="30" height="34" rx="4" fill="#2D2D36" stroke={c.light} strokeWidth="3" />
          <path d="M1008 762 q9 -16 18 0 z" fill="#F39C4A" opacity={night ? 1 : 0.85} />
          <rect x="1040" y="736" width="28" height="60" rx="4" fill={c.dark} stroke={c.light} strokeWidth="3" />
          <circle cx="1062" cy="766" r="3" fill="#F7C948" />
          <rect x="996" y="812" width="10" height="14" fill={c.dark} />
          <rect x="1064" y="812" width="10" height="14" fill={c.dark} />
        </g>
      )
    return (
      <g>
        <rect x="992" y="720" width="84" height="106" rx="6" fill={c.main} />
        <rect x="988" y="712" width="92" height="12" rx="4" fill={c.dark} />
        <rect x="1002" y="756" width="64" height="50" rx="6" fill="#3B2F2A" />
        <rect x="1008" y="762" width="52" height="30" rx="4" fill={night ? '#5A4A40' : '#6B5A50'} />
        <rect x="1008" y="796" width="52" height="5" rx="2" fill={c.light} />
        {[1004, 1022, 1040, 1058].map((x) => (
          <circle key={x} cx={x + 4} cy="738" r="5" fill="#EE6B6B" />
        ))}
      </g>
    )
  },
  front(_: Props) {
    return (
      <g>
        <rect x="1012" y="694" width="46" height="24" rx="7" fill="#4F5B6B" />
        <rect x="1008" y="692" width="54" height="7" rx="3" fill="#6E7A8A" />
        <rect x="1058" y="698" width="18" height="5" rx="2" fill="#4F5B6B" />
      </g>
    )
  },
}

/* ─── Balançoire (pivot 250, 466) ─── */
export const Swing = {
  back({ ch }: Props) {
    const c = ch.color
    switch (ch.model.id) {
      case 'pneu':
        return (
          <g>
            <path d="M250 470 v240" stroke="#8A6A50" strokeWidth="6" />
            <circle cx="250" cy="472" r="8" fill="#6E5440" />
            <path d="M250 710 l-36 30 M250 710 l36 30" stroke="#8A6A50" strokeWidth="4" />
            <ellipse cx="250" cy="752" rx="56" ry="20" fill="none" stroke={c.dark} strokeWidth="18" />
          </g>
        )
      case 'nacelle':
        return (
          <g>
            <path d="M206 470 v266 M294 470 v266" stroke="#8A6A50" strokeWidth="5" />
            <circle cx="206" cy="472" r="7" fill="#6E5440" />
            <circle cx="294" cy="472" r="7" fill="#6E5440" />
          </g>
        )
      default:
        return (
          <g>
            <path d="M200 470 v278 M300 470 v278" stroke="#8A6A50" strokeWidth="5" />
            <circle cx="200" cy="472" r="7" fill="#6E5440" />
            <circle cx="300" cy="472" r="7" fill="#6E5440" />
            <rect x="182" y="742" width="136" height="16" rx="7" fill={c.dark} />
            <rect x="182" y="742" width="136" height="5" rx="2.5" fill={c.light} />
          </g>
        )
    }
  },
  front({ ch }: Props) {
    const c = ch.color
    switch (ch.model.id) {
      case 'pneu':
        return <path d="M194 752 a56 20 0 0 0 112 0" fill="none" stroke={c.main} strokeWidth="18" strokeLinecap="round" />
      case 'nacelle':
        return (
          <g>
            <path d="M196 730 h108 q-4 44 -54 48 q-50 -4 -54 -48 z" fill={c.main} />
            <path d="M196 730 h108" stroke={c.dark} strokeWidth="8" strokeLinecap="round" />
            {[214, 232, 250, 268, 286].map((x) => (
              <path key={x} d={`M${x} 736 q2 18 ${(250 - x) / 6} 36`} stroke={c.dark} strokeWidth="2.5" fill="none" opacity="0.6" />
            ))}
            <path d="M200 752 q50 10 100 0" stroke={c.light} strokeWidth="3" fill="none" />
          </g>
        )
      default:
        return null
    }
  },
}

/* ─── Bassin ─── */
export function Pond({ ch, night }: Props) {
  const c = ch.color
  return (
    <g>
      <ellipse cx="910" cy="1012" rx="178" ry="56" fill={night ? '#6F7A70' : ch.model.id === 'canards' ? '#C9C2B4' : c.main} />
      <ellipse cx="910" cy="1008" rx="164" ry="46" fill="url(#pond)" />
      <path d="M780 1000 q20 -8 40 0 M960 990 q16 -6 32 0" stroke="#fff" strokeOpacity="0.6" strokeWidth="3" fill="none" />
      <g fill="#6DB36A">
        <path d="M840 1024 a16 8 0 1 0 1 0 l-1 6 z" />
        <path d="M990 1018 a14 7 0 1 0 1 0 l-1 6 z" />
      </g>
      <circle cx="992" cy="1012" r="5" fill="#F28AB2" />
      {ch.model.id === 'fontaine' && (
        <g>
          <ellipse cx="910" cy="1012" rx="40" ry="12" fill={night ? '#8A8478' : c.dark} />
          <rect x="902" y="972" width="16" height="40" fill={night ? '#9A9488' : c.main} />
          <ellipse cx="910" cy="972" rx="26" ry="8" fill={night ? '#8A8478' : c.dark} />
          <path d="M910 966 q-4 -30 -26 -10 M910 966 q4 -30 26 -10 M910 966 v-28" stroke="#9FD3EE" strokeWidth="4" fill="none" strokeLinecap="round" />
        </g>
      )}
      {ch.model.id === 'canards' &&
        [
          [870, 1000, 1],
          [960, 1014, 0.75],
        ].map(([x, y, k], i) => (
          <g key={i} transform={`translate(${x} ${y}) scale(${k})`}>
            <ellipse cx="0" cy="0" rx="20" ry="11" fill={c.main} />
            <circle cx="14" cy="-12" r="9" fill={c.main} />
            <path d="M22 -12 l10 2 l-10 3 z" fill="#F39C4A" />
            <circle cx="16" cy="-14" r="1.8" fill="#2D3047" />
            <path d="M-8 -4 q8 -6 16 0" stroke={c.dark} strokeWidth="2.5" fill="none" />
          </g>
        ))}
      <g stroke="#4E9A4A" strokeWidth="4" strokeLinecap="round">
        <path d="M1060 1000 q4 -40 0 -70" />
        <path d="M1072 1004 q-2 -30 6 -56" />
        <path d="M1048 1006 q-6 -26 -2 -46" />
      </g>
      <g fill="#8A5A36">
        <rect x="1056" y="926" width="8" height="24" rx="4" />
        <rect x="1074" y="944" width="8" height="22" rx="4" />
      </g>
      <ellipse cx="740" cy="1040" rx="18" ry="9" fill={night ? '#7D8079' : '#B9B2A4'} />
      <ellipse cx="1078" cy="1046" rx="16" ry="8" fill={night ? '#7D8079' : '#B9B2A4'} />
    </g>
  )
}

/* ─── Arbre ─── */
export function Tree({ ch, night }: Props) {
  const c = ch.color
  const leaf = night ? ['#335E3D', '#3F6E48', '#4C7D52'] : ['#5BA35A', '#6DB36A', '#86C877']
  const trunk = (
    <g>
      <path d="M108 830 q10 -150 6 -300 q-2 -40 12 -80 h28 q8 60 4 120 q-6 140 14 260 z" fill="#9A6B45" />
      <path d="M126 600 q-10 60 -4 200" stroke="#7F5230" strokeWidth="4" fill="none" opacity="0.6" />
      <path d="M140 828 q-30 -4 -48 4 M150 828 q24 -4 40 4" stroke="#9A6B45" strokeWidth="12" strokeLinecap="round" />
      <path d="M150 480 Q240 452 330 462" stroke="#9A6B45" strokeWidth="20" strokeLinecap="round" fill="none" />
      <path d="M160 474 Q240 452 326 458" stroke="#B48159" strokeWidth="5" strokeLinecap="round" fill="none" />
    </g>
  )
  if (ch.model.id === 'sapin') {
    const g = night ? ['#2E5638', '#36633F'] : [c.dark, c.main]
    return (
      <g>
        {trunk}
        {[
          [450, 170],
          [370, 145],
          [290, 115],
          [215, 85],
        ].map(([y, w], i) => (
          <path key={i} d={`M${130 - w} ${y} L130 ${y - 130} L${130 + w} ${y} Z`} fill={g[i % 2]} />
        ))}
        {c.id === 'noel' && (
          <g>
            <path d="M40 400 Q130 430 220 390 M70 320 Q130 345 200 312 M90 240 Q130 256 175 236" stroke="#F7C948" strokeWidth="4" fill="none" />
            {[
              [60, 405, '#EE6B6B'],
              [150, 414, '#6FA8E8'],
              [205, 394, '#F7C948'],
              [95, 330, '#F28AB2'],
              [180, 318, '#EE6B6B'],
              [120, 248, '#6FA8E8'],
            ].map(([x, y, f], i) => (
              <circle key={i} cx={x} cy={y} r="8" fill={f as string} />
            ))}
            <path d="M130 70 l6 13 l14 1 l-11 9 l4 14 l-13 -8 l-13 8 l4 -14 l-11 -9 l14 -1 z" fill="#F7C948" />
          </g>
        )}
      </g>
    )
  }
  const blossom = ch.model.id === 'cerisier'
  const L = blossom ? (night ? ['#8A6A88', '#9C7A98', '#B08CAA'] : [c.dark, c.main, c.light]) : leaf
  return (
    <g>
      {trunk}
      <circle cx="60" cy="410" r="72" fill={L[0]} />
      <circle cx="210" cy="400" r="80" fill={L[0]} />
      <circle cx="130" cy="330" r="118" fill={L[1]} />
      <circle cx="70" cy="300" r="62" fill={L[2]} />
      <circle cx="190" cy="270" r="66" fill={L[2]} />
      <circle cx="130" cy="230" r="50" fill={L[2]} opacity="0.8" />
      {blossom
        ? [
            [80, 350],
            [170, 320],
            [110, 270],
            [220, 380],
            [50, 400],
            [150, 400],
            [200, 260],
            [60, 300],
            [130, 210],
          ].map(([x, y], i) => (
            <g key={i} fill="#fff">
              {[0, 72, 144, 216, 288].map((a) => (
                <circle key={a} cx={x + 6 * Math.cos((a * Math.PI) / 180)} cy={y + 6 * Math.sin((a * Math.PI) / 180)} r="4.5" />
              ))}
              <circle cx={x} cy={y} r="3" fill="#F7C948" />
            </g>
          ))
        : [
            [80, 350],
            [170, 320],
            [110, 270],
            [220, 380],
            [50, 400],
            [150, 400],
          ].map(([x, y], i) => (
            <g key={i}>
              <circle cx={x} cy={y} r="11" fill={c.main} />
              <circle cx={x - 3} cy={y - 3} r="3" fill="#fff" opacity="0.6" />
              <path d={`M${x} ${y - 10} q3 -6 8 -6`} stroke="#5C3D22" strokeWidth="2" fill="none" />
            </g>
          ))}
      {blossom && !night && (
        <g fill={c.main}>
          <circle cx="40" cy="820" r="4" />
          <circle cx="210" cy="810" r="4" />
          <circle cx="270" cy="826" r="3.5" />
        </g>
      )}
    </g>
  )
}

/* ─── Toit ─── */
export function Roof({ ch }: Props) {
  const c = ch.color
  const id = uid()
  let pat: ReactNode
  switch (ch.model.id) {
    case 'ardoise':
      pat = (
        <pattern id={id} width="36" height="22" patternUnits="userSpaceOnUse">
          <rect width="36" height="22" fill={c.dark} />
          <rect x="1" y="1" width="16" height="20" rx="3" fill={c.main} />
          <rect x="19" y="1" width="16" height="20" rx="3" fill={c.light} />
        </pattern>
      )
      break
    case 'chaume':
      pat = (
        <pattern id={id} width="16" height="40" patternUnits="userSpaceOnUse">
          <rect width="16" height="40" fill={c.main} />
          <path d="M4 0 v40 M11 0 v40" stroke={c.dark} strokeWidth="2" />
          <path d="M0 38 h16" stroke={c.dark} strokeWidth="3" />
        </pattern>
      )
      break
    default:
      pat = (
        <pattern id={id} width="40" height="26" patternUnits="userSpaceOnUse">
          <rect width="40" height="26" fill={c.main} />
          <path d="M0 26 q10 -16 20 0 q10 -16 20 0" fill={c.light} />
          <path d="M0 26 q10 -16 20 0 q10 -16 20 0" fill="none" stroke={c.dark} strokeWidth="2" />
        </pattern>
      )
  }
  const edge = ch.model.id === 'chaume' ? c.dark : c.dark
  return (
    <g>
      <defs>{pat}</defs>
      <path d="M312 314 L716 104 L1118 314 Z" fill={`url(#${id})`} />
      <path
        d="M300 320 L716 98 L1130 320"
        stroke={edge}
        strokeWidth={ch.model.id === 'chaume' ? 22 : 16}
        fill="none"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
    </g>
  )
}

/** Vignette d'un meuble pour la boutique : le meuble seul, cadré par `box`. */
export function FurnitureArt({ id, ch, night = false }: { id: FurnitureId; ch: Choice; night?: boolean }) {
  switch (id) {
    case 'bed':
      return (
        <>
          <Bed.back ch={ch} />
          <Bed.front ch={ch} />
        </>
      )
    case 'armchair':
      return (
        <>
          <Armchair.back ch={ch} />
          <Armchair.front ch={ch} />
        </>
      )
    case 'sofa':
      return (
        <>
          <Sofa.back ch={ch} />
          <Sofa.front ch={ch} />
        </>
      )
    case 'fireplace':
      return (
        <>
          <Fireplace.back ch={ch} />
          <Fireplace.front ch={ch} />
        </>
      )
    case 'table':
      return <Table.front ch={ch} />
    case 'stove':
      return (
        <>
          <Stove.back ch={ch} night={night} />
          <Stove.front ch={ch} />
        </>
      )
    case 'swing':
      return (
        <>
          <Swing.back ch={ch} />
          <Swing.front ch={ch} />
        </>
      )
    case 'pond':
      return <Pond ch={ch} night={night} />
    case 'tree':
      return <Tree ch={ch} night={night} />
    case 'roof':
      return <Roof ch={ch} />
    case 'walls':
      return (
        <g>
          <rect x="341" y="308" width="748" height="525" fill="#FFF8EA" stroke={ch.color.main} strokeWidth="40" />
          <rect x="348" y="556" width="734" height="18" fill={ch.color.main} />
          <rect x="690" y="308" width="16" height="525" fill={ch.color.main} />
        </g>
      )
    default: {
      const box = { 'wp-bedroom': [348, 312, 342, 244], 'wp-playroom': [770, 312, 312, 244], 'wp-living': [348, 574, 342, 252], 'wp-kitchen': [770, 574, 312, 252] }[id]
      return <Wallpaper ch={ch} x={box[0]} y={box[1]} w={box[2]} h={box[3]} />
    }
  }
}
