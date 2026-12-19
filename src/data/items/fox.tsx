import { edge, shade, type Item } from '../wardrobeKit'

/**
 * Objets réservés à la renarde (`only: 'fox'`) : ils ne s'affichent au vestiaire et ne
 * sortent des coffres que pour ce compagnon. Dessins dans le repère 200 × 230 de
 * Plume ; repères propres au compagnon dans components/ et DESIGN.md.
 * Ne jamais renommer un `id` (il est dans la sauvegarde).
 */
export const FOX_ITEMS: Item[] = [
  // ─── Réservés à la renarde ───
  {
    id: 'tailribbon',
    name: 'le ruban de queue',
    g: 'm',
    slot: 'back',
    price: 12,
    colors: ['rose', 'violet', 'bleu', 'vert', 'jaune'],
    only: 'fox',
    parts: {
      feet: ({ c }) => (
        <g>
          <path d="M168 160 Q178 154 190 160 L188 170 Q178 164 166 170 Z" fill={c} stroke={edge(c)} strokeWidth="2" strokeLinejoin="round" />
          <path d="M166 166 L158 158 Q156 166 160 174 Z" fill={c} stroke={edge(c)} strokeWidth="2" strokeLinejoin="round" />
          <circle cx="166" cy="166" r="4.5" fill={shade(c, -0.2)} />
        </g>
      ),
    },
  },
]
