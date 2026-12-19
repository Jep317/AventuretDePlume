import { useId, type ReactNode } from 'react'
import { parseKey, renderLayer } from '../data/wardrobe'
import { COMPANION_BY_ID, type CompanionId } from '../data/companions'
import { useSpeaking } from '../audio/voice'
import { Eyes, type EyePalette, type Mood } from './Plume'

/**
 * Boîte à outils commune à tous les compagnons achetés (dragon, robot…).
 * Le cadre garde le repère et les ancrages de Plume (corps, yeux, cou, pattes,
 * pivots des bras), pour que chaque objet du vestiaire aille à tous ;
 * chaque compagnon ne fournit que ses morceaux à lui.
 */
export interface CompanionProps {
  mood?: Mood
  size?: number
  accessories?: string[]
  bounceKey?: number | string
  className?: string
  talking?: boolean
  /** Couleur du compagnon (id de CompanionColor) ; absente = couleur d'origine. */
  color?: string
}

export interface CompanionArt {
  id: CompanionId
  /** Couleur du corps (ellipse cx 100, cy 132, rx 64, ry 78). */
  body: string
  eyes: EyePalette
  /** Derrière le corps : queue, oreilles, cornes, antenne… */
  behind?: ReactNode
  /** Bras, aile ou patte GAUCHE (pivot 48, 128) ; la droite est son reflet. */
  arm: ReactNode
  /** Ventre et motifs posés sur le corps (sous les habits). */
  belly: ReactNode
  /** Visage plus clair : doit couvrir x 40–160, y 60–134 (il cache le haut de la barbe). */
  face: ReactNode
  /** Museau, nez, bouche : reçoit l'humeur et « parle ». */
  mouth: (mood: Mood, talking: boolean) => ReactNode
  /** Pattes ou pieds (vers (74, 204–218) et (126, 204–218)). */
  feet: ReactNode
  /**
   * Ce qui dépasse en haut de la tête et passerait à travers un chapeau (antenne) :
   * caché quand le compagnon porte un objet de tête (une autre antenne la remplace),
   * sauf un objet marqué `keepTop` (l'étoile se pose sur l'antenne).
   */
  top?: ReactNode
  /** Petit détail par-dessus le visage, sous les objets (taches, boulons…). */
  overFace?: ReactNode
}

export const mirror = (el: ReactNode) => <g transform="translate(200 0) scale(-1 1)">{el}</g>

/** Joues roses des humeurs gaies. */
const Cheeks = ({ mood, color = '#F7A4A0' }: { mood: Mood; color?: string }) =>
  mood === 'smile' || mood === 'joy' || mood === 'encourage' ? (
    <g fill={color} opacity="0.55">
      <ellipse cx="56" cy="118" rx="9" ry="5" />
      <ellipse cx="144" cy="118" rx="9" ry="5" />
    </g>
  ) : null

/** Bouche ordinaire (fermée, sourire, « o », animée quand le compagnon parle). */
export function SimpleMouth({ mood, talking, color = '#8A3B2A', y = 122 }: { mood: Mood; talking: boolean; color?: string; y?: number }) {
  const open = mood === 'joy' || mood === 'smile' || mood === 'encourage'
  if (mood === 'surprised') return <ellipse cx="100" cy={y + 3} rx="5" ry="6" fill={color} />
  if (open || talking)
    return <path className="beak-mouth" d={`M88 ${y - 1} Q100 ${y + 14} 112 ${y - 1} Q100 ${y + 3} 88 ${y - 1} Z`} fill={color} />
  return <path d={`M89 ${y} Q100 ${y + 8} 111 ${y}`} stroke={color} strokeWidth="3" fill="none" strokeLinecap="round" />
}

export function CompanionFrame({ art, mood = 'neutral', size = 160, accessories = [], bounceKey, className = '', talking }: CompanionProps & { art: CompanionArt }) {
  const speaking = useSpeaking()
  const isTalking = talking ?? speaking
  const clipId = `${art.id}-body-${useId().replace(/:/g, '')}`
  const clip = `url(#${clipId})`
  const acc = accessories
  const wingsUp = mood === 'joy'
  const oneWingUp = mood === 'encourage'
  const c = COMPANION_BY_ID[art.id]
  const hatOn = acc.some((k) => {
    const p = parseKey(k)
    return p?.item.slot === 'head' && !p.item.keepTop
  })
  const layer = (l: Parameters<typeof renderLayer>[0]) => renderLayer(l, acc, clip, art.id)

  return (
    <svg
      key={bounceKey}
      className={`plume ${art.id} ${bounceKey !== undefined ? 'plume-bounce' : ''} ${className}`}
      viewBox="0 0 200 230"
      width={size}
      height={size * 1.15}
      role="img"
      aria-label={`${c.name} ${c.kind}`}
    >
      <defs>
        <clipPath id={clipId}>
          <ellipse cx="100" cy="132" rx="64" ry="78" />
        </clipPath>
      </defs>
      {layer('back')}
      {!hatOn && art.top}
      {art.behind}
      <g className="wing wing-left" style={{ transformOrigin: '48px 128px', transform: wingsUp ? 'rotate(35deg)' : 'none' }}>
        {art.arm}
      </g>
      <g className="wing wing-right" style={{ transformOrigin: '152px 128px', transform: wingsUp || oneWingUp ? 'rotate(-35deg)' : 'none' }}>
        {mirror(art.arm)}
      </g>
      <ellipse cx="100" cy="132" rx="64" ry="78" fill={art.body} />
      {art.belly}
      {layer('body')}
      {art.face}
      {art.overFace}
      <Cheeks mood={mood} />
      <Eyes mood={mood} pal={art.eyes} />
      <g className={isTalking ? 'beak-talk' : ''}>{art.mouth(mood, isTalking)}</g>
      {layer('neck')}
      {layer('eyes')}
      {layer('head')}
      {art.feet}
      {layer('feet')}
    </svg>
  )
}

/**
 * Dessin d'un compagnon dans une de ses couleurs : la palette d'origine,
 * complétée par les teintes de la variante. Calculé une fois par couleur.
 */
export function paletteArt<P extends object>(base: P, variants: Record<string, Partial<P>>, make: (p: P) => CompanionArt) {
  const cache = new Map<string, CompanionArt>()
  return (color?: string) => {
    const k = color && variants[color] ? color : ''
    let a = cache.get(k)
    if (!a) cache.set(k, (a = make({ ...base, ...(k ? variants[k] : {}) })))
    return a
  }
}
