import { edge, pair, shade, type Item } from '../wardrobeKit'

/**
 * Objets réservés au dragon (`only: 'dragon'`) : ils ne s'affichent au vestiaire et ne
 * sortent des coffres que pour ce compagnon. Dessins dans le repère 200 × 230 de
 * Plume ; repères propres au compagnon dans components/ et DESIGN.md.
 * Ne jamais renommer un `id` (il est dans la sauvegarde).
 */
export const DRAGON_ITEMS: Item[] = [
  // ─── Réservés au dragon (cornes, queue : voir components/Dragon.tsx) ───
  {
    id: 'hornpompoms',
    name: 'les pompons de cornes',
    g: 'mp',
    slot: 'head',
    price: 12,
    colors: ['rose', 'jaune', 'ciel', 'violet', 'blanc'],
    only: 'dragon',
    parts: {
      head: ({ c }) => (
        <g>
          {pair(
            <g>
              <path d="M58 44 Q54 52 60 58" stroke={shade(c, -0.25)} strokeWidth="4" fill="none" strokeLinecap="round" />
              <circle cx="57" cy="32" r="11" fill={c} stroke={edge(c)} strokeWidth="2" />
              <circle cx="53" cy="28" r="3.5" fill={shade(c, 0.55)} />
            </g>,
          )}
        </g>
      ),
    },
  },
  {
    id: 'tailbow',
    name: 'le nœud de queue',
    g: 'm',
    slot: 'back',
    price: 12,
    colors: ['rouge', 'rose', 'bleu', 'jaune', 'violet'],
    only: 'dragon',
    parts: {
      feet: ({ c }) => (
        <g>
          <path d="M176 196 L162 186 Q158 196 162 206 Z" fill={c} stroke={edge(c)} strokeWidth="2" strokeLinejoin="round" />
          <path d="M176 196 L190 186 Q194 196 190 206 Z" fill={c} stroke={edge(c)} strokeWidth="2" strokeLinejoin="round" />
          <path d="M174 198 L168 214 M178 198 L184 214" stroke={shade(c, -0.2)} strokeWidth="4" strokeLinecap="round" />
          <circle cx="176" cy="196" r="5" fill={shade(c, -0.2)} />
        </g>
      ),
    },
  },
]
