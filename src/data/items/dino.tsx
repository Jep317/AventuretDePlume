import { edge, GOLD, pair, shade, star, type Item } from '../wardrobeKit'

/**
 * Objets réservés au tricératops (`only: 'dino'`) : ils ne s'affichent au vestiaire et ne
 * sortent des coffres que pour Gribouille. Dessins dans le repère 200 × 230 de Plume ;
 * repères propres à Gribouille (components/Dino.tsx) :
 * - cornes du front : base (70, 74) → pointe (62, 42) et son reflet ; corne du nez (100, 110) → (100, 94) ;
 * - collerette : ellipse (100, 88) rx 70 ry 58 derrière la tête (festons r 11 sur son bord) ;
 *   un objet posé sur la collerette se dessine dans le calque `body`, hors de l'ellipse du corps ;
 * - queue à GAUCHE, bout vers (20, 200) : objets de queue dans le calque `feet` ;
 * - pieds : rectangles (58, 198) et (110, 198) de 32 × 20, griffes à y 215.
 * Règle de Jérémie : seul le robot change de pièces ; Gribouille ne porte que des ACCESSOIRES,
 * aucun objet ne remplace ni ne modifie une partie de son corps (cornes, collerette, yeux, griffes, queue).
 * Ne jamais renommer un `id` (il est dans la sauvegarde).
 */

/** Point de la collerette à l'angle a (degrés), à r fois son rayon. */
const onFrill = (a: number, r = 1) => {
  const t = (a * Math.PI) / 180
  return { x: 100 + 70 * r * Math.cos(t), y: 88 + 58 * r * Math.sin(t) }
}
const pt = (p: { x: number; y: number }) => `${p.x.toFixed(1)} ${p.y.toFixed(1)}`

/** Fronde de fougère de (x0, y0) à (x1, y1), n paires de folioles. */
const frond = (x0: number, y0: number, x1: number, y1: number, n: number, c: string) => {
  const ang = (Math.atan2(y1 - y0, x1 - x0) * 180) / Math.PI
  const leaves = Array.from({ length: n }, (_, i) => {
    const k = (i + 1) / (n + 1)
    const x = x0 + (x1 - x0) * k
    const y = y0 + (y1 - y0) * k
    const len = 9 * (1 - k * 0.55)
    return (
      <g key={i} transform={`translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${ang.toFixed(1)})`}>
        <ellipse cx={-2} cy={-len / 1.6} rx="3" ry={len / 1.6} transform="rotate(-35)" fill={c} />
        <ellipse cx={-2} cy={len / 1.6} rx="3" ry={len / 1.6} transform="rotate(35)" fill={shade(c, -0.12)} />
      </g>
    )
  })
  return (
    <g>
      <path d={`M${x0} ${y0} L${x1} ${y1}`} stroke={shade(c, -0.3)} strokeWidth="2.5" strokeLinecap="round" />
      {leaves}
      <circle cx={x1} cy={y1} r="3" fill={c} />
    </g>
  )
}

/** Petite fleur à 5 pétales. */
const flower = (x: number, y: number, r: number, c: string, heart = GOLD) => (
  <g>
    {Array.from({ length: 5 }, (_, i) => {
      const a = (i * 2 * Math.PI) / 5 - Math.PI / 2
      return <circle key={i} cx={(x + r * 0.62 * Math.cos(a)).toFixed(1)} cy={(y + r * 0.62 * Math.sin(a)).toFixed(1)} r={r * 0.5} fill={c} stroke={edge(c)} strokeWidth="1.2" />
    })}
    <circle cx={x} cy={y} r={r * 0.36} fill={heart} />
  </g>
)

/** Feuille en amande, pointe vers le bas, centrée en (x, y). */
const leaf = (x: number, y: number, w: number, h: number, c: string, rot = 0) => (
  <g transform={`translate(${x} ${y}) rotate(${rot})`}>
    <path d={`M0 ${-h / 2} Q${w / 2} 0 0 ${h / 2} Q${-w / 2} 0 0 ${-h / 2} Z`} fill={c} stroke={edge(c)} strokeWidth="1.5" />
    <path d={`M0 ${-h / 2 + 2} V${h / 2 - 3}`} stroke={shade(c, -0.25)} strokeWidth="1.2" />
  </g>
)

export const DINO_ITEMS: Item[] = [
  // ─── Sur la tête ───
  {
    id: 'dinoeggshell',
    name: 'la coquille d’œuf',
    g: 'f',
    slot: 'head',
    price: 15,
    colors: ['blanc', 'ciel', 'vert', 'rose', 'jaune'],
    only: 'dino',
    parts: {
      head: ({ c }) => (
        <g>
          <path d="M74 66 Q70 22 100 16 Q130 22 126 66 L118 57 L109 68 L100 57 L91 68 L82 57 Z" fill={c} stroke={edge(c)} strokeWidth="2.5" strokeLinejoin="round" />
          <g fill={shade(c, -0.14)}>
            <ellipse cx="90" cy="32" rx="5" ry="3.5" />
            <ellipse cx="112" cy="40" rx="6" ry="4" />
            <ellipse cx="95" cy="50" rx="3.5" ry="3" />
          </g>
          <path d="M84 30 Q90 22 98 21" stroke="#fff" strokeWidth="3" fill="none" strokeLinecap="round" opacity="0.8" />
        </g>
      ),
    },
  },
  {
    id: 'dinoferncrown',
    name: 'la couronne de fougères',
    g: 'f',
    slot: 'head',
    price: 15,
    colors: ['vert', 'jaune', 'orange', 'rouge', 'rose'],
    only: 'dino',
    parts: {
      head: ({ c }) => (
        <g>
          {frond(90, 62, 74, 24, 5, c)}
          {frond(110, 62, 126, 24, 5, c)}
          {frond(100, 62, 100, 14, 6, c)}
          <ellipse cx="100" cy="63" rx="20" ry="6" fill={shade(c, -0.25)} />
          <circle cx="100" cy="62" r="4" fill={GOLD} />
        </g>
      ),
    },
  },
  {
    id: 'dinohornrings',
    name: 'les anneaux de cornes',
    g: 'mp',
    slot: 'head',
    price: 15,
    colors: ['dore', 'argent', 'rose', 'ciel', 'vert'],
    only: 'dino',
    parts: {
      // Glissés sur ses trois cornes (elles restent les siennes).
      head: ({ c }) => (
        <g fill={c} stroke={edge(c)} strokeWidth="1.5">
          {pair(
            <g>
              <ellipse cx="66.5" cy="62" rx="7.5" ry="3.2" />
              <ellipse cx="64.5" cy="52" rx="5.8" ry="2.6" />
            </g>,
          )}
          <ellipse cx="100" cy="104" rx="5.5" ry="2.4" />
          <g fill="#fff" stroke="none" opacity="0.8">
            <circle cx="63" cy="61" r="1.3" />
            <circle cx="133" cy="61" r="1.3" />
          </g>
        </g>
      ),
    },
  },
  {
    id: 'dinoleafhat',
    name: 'la feuille parapluie',
    g: 'f',
    slot: 'head',
    price: 15,
    colors: ['vert', 'jaune', 'orange', 'rouge'],
    only: 'dino',
    parts: {
      head: ({ c }) => (
        <g>
          <path d="M28 48 Q100 -22 172 48 Q100 22 28 48 Z" fill={c} stroke={edge(c)} strokeWidth="2.5" strokeLinejoin="round" />
          <path d="M34 46 Q100 0 168 46" stroke={shade(c, -0.25)} strokeWidth="2.5" fill="none" />
          <g stroke={shade(c, -0.25)} strokeWidth="2" strokeLinecap="round">
            <path d="M62 24 L56 36" />
            <path d="M82 15 L78 30" />
            <path d="M118 15 L122 30" />
            <path d="M138 24 L144 36" />
            <path d="M62 24 L54 14" />
            <path d="M100 11 L100 2" />
            <path d="M138 24 L146 14" />
          </g>
          <path d="M28 48 Q20 50 22 58 Q26 62 30 58" stroke={shade(c, -0.3)} strokeWidth="3" fill="none" strokeLinecap="round" />
        </g>
      ),
    },
  },
  // ─── Sur les yeux ───
  {
    id: 'dinoamberglasses',
    name: 'les lunettes d’ambre',
    g: 'fp',
    slot: 'eyes',
    price: 15,
    colors: ['orange', 'dore', 'jaune', 'marron'],
    only: 'dino',
    parts: {
      eyes: ({ c }) => (
        <g>
          {pair(<circle cx="74" cy="96" r="24" fill={c} opacity="0.45" />)}
          {pair(<circle cx="74" cy="96" r="24" fill="none" stroke={shade(c, -0.35)} strokeWidth="5" />)}
          <path d="M98 92 Q100 88 102 92" stroke={shade(c, -0.35)} strokeWidth="4" fill="none" />
          {/* Petit moustique pris dans l'ambre */}
          <g transform="translate(140 108)">
            <ellipse cx="0" cy="0" rx="3" ry="1.6" fill="#3A3D52" />
            <ellipse cx="-1" cy="-3" rx="2.4" ry="1.2" fill="#fff" opacity="0.8" transform="rotate(-30)" />
            <ellipse cx="1" cy="-3" rx="2.4" ry="1.2" fill="#fff" opacity="0.8" transform="rotate(30)" />
          </g>
          {pair(<path d="M60 84 Q66 78 74 77" stroke="#fff" strokeWidth="3" fill="none" strokeLinecap="round" opacity="0.7" />)}
        </g>
      ),
    },
  },
  {
    id: 'dinofossilloupe',
    name: 'la loupe de fouilles',
    g: 'f',
    slot: 'eyes',
    price: 15,
    colors: ['marron', 'dore', 'rouge', 'vert', 'noir'],
    only: 'dino',
    parts: {
      eyes: ({ c }) => (
        <g>
          <path d="M144 114 L166 146" stroke={c} strokeWidth="9" strokeLinecap="round" />
          <path d="M144 114 L166 146" stroke={shade(c, 0.25)} strokeWidth="3" strokeLinecap="round" />
          <circle cx="126" cy="96" r="26" fill="#BFE6FA" opacity="0.35" />
          <circle cx="126" cy="96" r="26" fill="none" stroke={GOLD} strokeWidth="6" />
          <circle cx="126" cy="96" r="26" fill="none" stroke={shade(GOLD, -0.25)} strokeWidth="1.5" />
          <path d="M110 86 Q116 76 126 75" stroke="#fff" strokeWidth="3.5" fill="none" strokeLinecap="round" opacity="0.8" />
        </g>
      ),
    },
  },
  {
    id: 'dinoleafglasses',
    name: 'les lunettes feuilles',
    g: 'fp',
    slot: 'eyes',
    price: 15,
    colors: ['vert', 'jaune', 'orange', 'rose'],
    only: 'dino',
    parts: {
      eyes: ({ c }) => (
        <g>
          {pair(
            <g>
              <path d="M46 108 Q50 68 96 76 Q96 118 46 108 Z" fill={c} opacity="0.18" />
              <path d="M46 108 Q50 68 96 76 Q96 118 46 108 Z" fill="none" stroke={c} strokeWidth="5" strokeLinejoin="round" />
              <path d="M46 108 L40 114" stroke={shade(c, -0.3)} strokeWidth="3" strokeLinecap="round" />
            </g>,
          )}
          <path d="M96 84 Q100 80 104 84" stroke={c} strokeWidth="4" fill="none" />
        </g>
      ),
    },
  },
  {
    id: 'dinoboneglasses',
    name: 'les lunettes en os',
    g: 'fp',
    slot: 'eyes',
    price: 15,
    colors: ['blanc', 'jaune', 'rose', 'ciel'],
    only: 'dino',
    parts: {
      eyes: ({ c }) => (
        <g>
          {pair(<circle cx="74" cy="96" r="24" fill="none" stroke={edge(c)} strokeWidth="9" />)}
          {pair(<circle cx="74" cy="96" r="24" fill="none" stroke={c} strokeWidth="5.5" />)}
          {/* Pont en forme d'os */}
          <rect x="93" y="87" width="14" height="6" fill={c} stroke={edge(c)} strokeWidth="1.5" />
          {pair(
            <g fill={c} stroke={edge(c)} strokeWidth="1.5">
              <circle cx="92" cy="86" r="3.6" />
              <circle cx="92" cy="94" r="3.6" />
            </g>,
          )}
        </g>
      ),
    },
  },
  // ─── Sur le corps ───
  {
    id: 'dinoknobarmor',
    name: 'la cuirasse à bosses',
    g: 'f',
    slot: 'body',
    price: 20,
    colors: ['marron', 'vert', 'argent', 'orange'],
    only: 'dino',
    parts: {
      body: ({ c, clip }) => (
        <g clipPath={clip}>
          <rect x="30" y="126" width="140" height="100" fill={c} />
          <path d="M30 128 Q100 146 170 128" stroke={shade(c, -0.25)} strokeWidth="4" fill="none" />
          {[
            [62, 152], [86, 156], [114, 156], [138, 152],
            [50, 176], [74, 180], [100, 182], [126, 180], [150, 176],
            [62, 202], [86, 206], [114, 206], [138, 202],
          ].map(([x, y]) => (
            <g key={`${x}-${y}`}>
              <circle cx={x} cy={y} r="8" fill={shade(c, -0.2)} />
              <circle cx={x - 1} cy={y - 2} r="5.5" fill={shade(c, 0.2)} />
            </g>
          ))}
        </g>
      ),
    },
  },
  {
    id: 'dinoskeletonpj',
    name: 'le pyjama squelette',
    g: 'm',
    slot: 'body',
    price: 20,
    colors: ['noir', 'marine', 'violet', 'vert'],
    only: 'dino',
    parts: {
      body: ({ c, clip }) => (
        <g clipPath={clip}>
          <rect x="30" y="126" width="140" height="100" fill={c} />
          <g fill="#F4F1E6">
            {[146, 160, 174, 188, 202].map((y) => (
              <rect key={y} x="94" y={y - 5} width="12" height="9" rx="3" />
            ))}
          </g>
          <g stroke="#F4F1E6" strokeWidth="5" fill="none" strokeLinecap="round">
            {[148, 162, 176].map((y, i) => (
              <g key={y}>
                <path d={`M92 ${y} Q${70 - i * 2} ${y - 6} ${62 + i * 3} ${y + 10}`} />
                <path d={`M108 ${y} Q${130 + i * 2} ${y - 6} ${138 - i * 3} ${y + 10}`} />
              </g>
            ))}
          </g>
          <path d="M78 204 Q100 192 122 204 Q114 214 100 210 Q86 214 78 204 Z" fill="#F4F1E6" />
        </g>
      ),
    },
  },
  {
    id: 'dinogardenapron',
    name: 'le tablier de jardinier',
    g: 'm',
    slot: 'body',
    price: 18,
    colors: ['vert', 'bleu', 'rouge', 'jaune', 'marron'],
    only: 'dino',
    parts: {
      body: ({ c, clip }) => (
        <g>
          <g clipPath={clip}>
            <path d="M62 132 L52 150 L54 216 L146 216 L148 150 L138 132" stroke={shade(c, -0.2)} strokeWidth="6" fill="none" />
          </g>
          <path d="M68 136 H132 L136 204 Q100 214 64 204 Z" fill={c} stroke={edge(c)} strokeWidth="2.5" strokeLinejoin="round" />
          <rect x="82" y="164" width="36" height="26" rx="5" fill={shade(c, -0.12)} stroke={edge(c)} strokeWidth="2" />
          {/* Une petite pousse dans la poche */}
          <path d="M100 166 V150" stroke="#2FA36B" strokeWidth="3" strokeLinecap="round" />
          <ellipse cx="93" cy="149" rx="7" ry="4" fill="#5CC08A" transform="rotate(-25 93 149)" />
          <ellipse cx="107" cy="146" rx="7" ry="4" fill="#5CC08A" transform="rotate(25 107 146)" />
          <circle cx="74" cy="142" r="3" fill={GOLD} />
          <circle cx="126" cy="142" r="3" fill={GOLD} />
        </g>
      ),
    },
  },
  {
    id: 'dinoleafskirt',
    name: 'le pagne de feuilles',
    g: 'm',
    slot: 'body',
    price: 18,
    colors: ['vert', 'jaune', 'orange', 'rouge'],
    only: 'dino',
    parts: {
      body: ({ c, clip }) => (
        <g>
          {[46, 58, 70, 82, 94, 106, 118, 130, 142, 154].map((x, i) => (
            <g key={x}>{leaf(x, 196, 16, 30, i % 2 ? shade(c, -0.1) : c, (x - 100) / 4)}</g>
          ))}
          <g clipPath={clip}>
            <rect x="30" y="176" width="140" height="9" fill={shade(c, -0.35)} />
          </g>
        </g>
      ),
    },
  },
  // ─── Aux pieds ───
  {
    id: 'dinoeggslippers',
    name: 'les chaussons coquilles',
    g: 'mp',
    slot: 'feet',
    price: 15,
    colors: ['blanc', 'ciel', 'rose', 'vert', 'jaune'],
    only: 'dino',
    parts: {
      feet: ({ c }) =>
        pair(
          <g>
            <path d="M53 206 L59 199 L65 207 L71 198 L77 207 L83 198 L89 207 L95 201 Q98 226 74 226 Q50 226 53 206 Z" fill={c} stroke={edge(c)} strokeWidth="2" strokeLinejoin="round" />
            <ellipse cx="66" cy="216" rx="3.5" ry="2.5" fill={shade(c, -0.14)} />
            <ellipse cx="84" cy="218" rx="3" ry="2.2" fill={shade(c, -0.14)} />
          </g>,
        ),
    },
  },
  {
    id: 'dinorockshoes',
    name: 'les chaussures de pierre',
    g: 'fp',
    slot: 'feet',
    price: 18,
    colors: ['argent', 'marron', 'noir', 'violet'],
    only: 'dino',
    parts: {
      feet: ({ c }) =>
        pair(
          <g>
            <path d="M52 205 L60 195 L86 193 L96 201 L95 222 L74 226 L55 223 Z" fill={c} stroke={edge(c)} strokeWidth="2.5" strokeLinejoin="round" />
            <path d="M60 195 L66 206 L86 193 M66 206 L64 222" stroke={shade(c, -0.25)} strokeWidth="2" fill="none" />
            <path d="M74 204 L84 212 L80 222" stroke={shade(c, -0.25)} strokeWidth="2" fill="none" />
            <ellipse cx="78" cy="196" rx="7" ry="3" fill="#5CC08A" />
          </g>,
        ),
    },
  },
  {
    id: 'dinonailpolish',
    name: 'le vernis à griffes',
    g: 'm',
    slot: 'feet',
    price: 15,
    colors: ['rouge', 'rose', 'violet', 'bleu', 'dore'],
    only: 'dino',
    parts: {
      feet: ({ c }) =>
        pair(
          <g>
            {[66, 74, 82].map((x, i) => (
              <g key={x}>
                <ellipse cx={x} cy={i === 1 ? 216 : 215} rx="4.6" ry="3.6" fill={c} stroke={edge(c)} strokeWidth="1" />
                <circle cx={x - 1.5} cy={i === 1 ? 214.6 : 213.6} r="1.2" fill="#fff" />
              </g>
            ))}
          </g>,
        ),
    },
  },
  {
    id: 'dinoleafanklets',
    name: 'les bracelets de feuilles',
    g: 'mp',
    slot: 'feet',
    price: 15,
    colors: ['vert', 'jaune', 'orange', 'rouge'],
    only: 'dino',
    parts: {
      feet: ({ c }) =>
        pair(
          <g>
            <rect x="56" y="197" width="36" height="7" rx="3.5" fill={shade(c, -0.3)} />
            {leaf(54, 204, 10, 18, c, 30)}
            {leaf(94, 204, 10, 18, c, -30)}
            {leaf(74, 196, 9, 14, shade(c, 0.15), 90)}
          </g>,
        ),
    },
  },
  // ─── Collerette et queue ───
  {
    id: 'dinofrillclips',
    name: 'les barrettes étoiles',
    g: 'fp',
    slot: 'back',
    price: 15,
    colors: ['jaune', 'rose', 'ciel', 'violet', 'blanc'],
    only: 'dino',
    parts: {
      // Pincées sur le bord de la collerette.
      body: ({ c }) => (
        <g>
          {[200, 228, 256, 284, 312, 340].map((a) => {
            const p = onFrill(a, 0.96)
            return <g key={a}>{star(p.x, p.y, 8, c, { stroke: edge(c), strokeWidth: 1.5 })}</g>
          })}
        </g>
      ),
    },
  },
  {
    id: 'dinofrillflowers',
    name: 'les fleurs de collerette',
    g: 'fp',
    slot: 'back',
    price: 18,
    colors: ['rose', 'blanc', 'rouge', 'violet', 'jaune'],
    only: 'dino',
    parts: {
      body: ({ c }) => (
        <g>
          {[205, 237, 270, 303, 335].map((a, i) => {
            const p = onFrill(a, 0.88)
            return <g key={a}>{flower(p.x, p.y, i === 2 ? 14 : 11, c, c === '#F7D038' ? '#F39C4A' : GOLD)}</g>
          })}
        </g>
      ),
    },
  },
  {
    id: 'dinofrillbow',
    name: 'le nœud de collerette',
    g: 'm',
    slot: 'back',
    price: 15,
    colors: ['rose', 'rouge', 'violet', 'bleu', 'jaune'],
    only: 'dino',
    parts: {
      // Noué en haut de la collerette, à gauche.
      body: ({ c }) => (
        <g transform="translate(66 44) rotate(-28)" stroke={edge(c)} strokeWidth="2" strokeLinejoin="round">
          <path d="M-4 2 L-10 20 L-4 17 L-1 23 Z" fill={shade(c, -0.12)} />
          <path d="M4 2 L10 20 L4 17 L1 23 Z" fill={shade(c, -0.12)} />
          <path d="M-3 0 Q-22 -16 -24 -2 Q-22 12 -3 2 Z" fill={c} />
          <path d="M3 0 Q22 -16 24 -2 Q22 12 3 2 Z" fill={c} />
          <ellipse cx="0" cy="1" rx="5" ry="5.5" fill={shade(c, -0.1)} />
        </g>
      ),
    },
  },
  {
    id: 'dinofrillgarland',
    name: 'la guirlande de collerette',
    g: 'f',
    slot: 'back',
    price: 18,
    colors: ['rouge', 'vert', 'bleu', 'violet', 'rose'],
    only: 'dino',
    parts: {
      body: ({ c }) => {
        const angles = Array.from({ length: 9 }, (_, i) => 196 + i * 18.5)
        const wire = angles.map((a) => pt(onFrill(a, 0.94))).join(' L')
        return (
          <g>
            <path d={`M${wire}`} stroke="#3A6B4A" strokeWidth="2.5" fill="none" strokeLinejoin="round" />
            {angles.map((a, i) => {
              const p = onFrill(a, 1.04)
              const col = i % 2 ? GOLD : c
              return (
                <g key={a} transform={`rotate(${(a + 90).toFixed(1)} ${p.x.toFixed(1)} ${p.y.toFixed(1)})`}>
                  <rect x={p.x - 2.5} y={p.y + 3} width="5" height="4" fill="#3A6B4A" />
                  <ellipse cx={p.x} cy={p.y - 3} rx="5.5" ry="7.5" fill={col} stroke={edge(col)} strokeWidth="1.2" />
                  <circle cx={p.x - 1.8} cy={p.y - 6} r="1.6" fill="#fff" opacity="0.8" />
                </g>
              )
            })}
          </g>
        )
      },
    },
  },
  {
    id: 'dinotailbell',
    name: 'le grelot de queue',
    g: 'm',
    slot: 'back',
    price: 15,
    colors: ['rouge', 'vert', 'bleu', 'violet'],
    only: 'dino',
    parts: {
      // Ruban noué près du bout de la queue (à gauche), dans le calque des pieds.
      feet: ({ c }) => (
        <g>
          <rect x="25" y="194" width="8" height="19" rx="3" fill={c} stroke={edge(c)} strokeWidth="1.5" transform="rotate(19 29 204)" />
                    <path d="M27 221 Q27 211 33 211 Q39 211 39 221 Z" fill={GOLD} stroke={shade(GOLD, -0.3)} strokeWidth="1.5" />
          <rect x="25" y="220" width="16" height="3" rx="1.5" fill={shade(GOLD, -0.2)} />
          <circle cx="33" cy="224.5" r="1.8" fill={shade(GOLD, -0.4)} />
        </g>
      ),
    },
  },
]
