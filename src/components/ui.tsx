import { useEffect, useState, type ReactNode } from 'react'
import { sfx } from '../audio/sfx'
import { repeatLast, sayText } from '../audio/voice'
import { line } from '../data/dialogues'
import { useSave } from '../state/store'
import { EarIcon, FullscreenIcon, GemIcon, StarIcon } from './Icons'
import { Plume, type Mood } from './Plume'

type BtnProps = {
  onClick: () => void
  label: string // pour l'accessibilité (lecteur d'écran) et l'info-bulle
  children: ReactNode
  variant?: 'primary' | 'ok' | 'soft' | 'warn' | 'ghost' | 'accent'
  size?: 'sm' | 'md' | 'lg' | 'xl'
  disabled?: boolean
  className?: string
  silent?: boolean
}

/** Gros bouton tactile. */
export function Btn({ onClick, label, children, variant = 'soft', size = 'md', disabled, className = '', silent }: BtnProps) {
  return (
    <button
      type="button"
      className={`btn btn-${variant} btn-${size} ${className}`}
      aria-label={label}
      title={label}
      disabled={disabled}
      onClick={() => {
        if (!silent) sfx('tap')
        onClick()
      }}
    >
      {children}
    </button>
  )
}

/** Bouton « réécouter la consigne » (oreille). */
export function RepeatBtn({ size = 'md' }: { size?: 'sm' | 'md' }) {
  return (
    <Btn label="Réécouter la consigne" onClick={repeatLast} size={size} variant="ghost" className="repeat-btn" silent>
      <EarIcon size={size === 'sm' ? 26 : 34} />
    </Btn>
  )
}

/** Plume avec une bulle de dialogue (la bulle n'est jamais indispensable : tout est dit à voix haute). */
export function PlumeSays({
  mood,
  text,
  size = 120,
  bounceKey,
  compact,
}: {
  mood: Mood
  text?: string
  size?: number
  bounceKey?: number | string
  compact?: boolean
}) {
  const showText = useSave((s) => s.settings.showBubbles)
  return (
    <div className={`plume-says ${compact ? 'compact' : ''}`}>
      <Plume mood={mood} size={size} bounceKey={bounceKey} />
      {text && (
        <div className="bubble">
          {showText && <p>{text}</p>}
          <RepeatBtn size="sm" />
        </div>
      )}
    </div>
  )
}

/** `onEnd` : quand la jauge est pleine, la coupe au bout devient un bouton (lancer le défi). */
export function Gauge({ value, label = 'Jauge d’entraînement', onEnd }: { value: number; label?: string; onEnd?: () => void }) {
  const full = value >= 100
  return (
    <div className={`gauge ${full ? 'full' : ''}`} role="progressbar" aria-label={label} aria-valuenow={Math.round(value)} aria-valuemin={0} aria-valuemax={100}>
      <div className="gauge-track">
        <div className="gauge-fill" style={{ width: `${Math.max(4, value)}%` }} />
      </div>
      {full && onEnd ? (
        <button type="button" className="gauge-end gauge-go" aria-label="Défi final" onClick={() => { sfx('tap'); onEnd() }}>
          🏆
        </button>
      ) : (
        <span className="gauge-end">🏆</span>
      )}
    </div>
  )
}

/** Étoiles d'or ; l'étoile bleue (dictée complète) se pose devant, au milieu, un peu plus bas. */
export function Stars({ count, size = 28, max = 3, blue = false }: { count: number; size?: number; max?: number; blue?: boolean }) {
  return (
    <span className={`stars${blue ? ' with-blue' : ''}`} aria-label={`${count} étoile${count > 1 ? 's' : ''} sur ${max}${blue ? ', et l’étoile bleue' : ''}`}>
      {Array.from({ length: max }, (_, i) => (
        <StarIcon key={i} size={size} filled={i < count} />
      ))}
      {blue && <StarIcon className="blue-star" size={Math.round(size * 1.4)} color="blue" />}
    </span>
  )
}

export function GemCounter({ bump }: { bump?: number }) {
  const gems = useSave((s) => s.gems)
  return (
    <div className="counter" aria-label={`${gems} gemmes`}>
      <GemIcon size={30} />
      <span key={bump} className={bump ? 'pop' : ''}>
        {gems}
      </span>
    </div>
  )
}

export function StarCounter() {
  const total = useSave((s) => Object.values(s.progress).reduce((n, p) => n + (p.bestStars || 0) + (p.blueStar ? 1 : 0), 0))
  return (
    <div className="counter" aria-label={`${total} étoiles`}>
      <StarIcon size={30} />
      <span>{total}</span>
    </div>
  )
}

/** Fenêtre au premier plan (célébrations, coffres…). */
export function Overlay({ children, onClose }: { children: ReactNode; onClose?: () => void }) {
  return (
    <div className="overlay" onClick={(e) => e.target === e.currentTarget && onClose?.()}>
      <div className="overlay-card">{children}</div>
    </div>
  )
}

/** Quelques confettis doux, une seule fois (pas d'animation permanente). */
export function Confetti({ count = 24 }: { count?: number }) {
  const [pieces] = useState(() =>
    Array.from({ length: count }, (_, i) => ({
      left: Math.random() * 100,
      delay: Math.random() * 0.4,
      color: ['#F7C948', '#5BC8E8', '#8BCF4E', '#F7A4A0', '#B79CF0'][i % 5],
      rot: Math.random() * 360,
    })),
  )
  const [done, setDone] = useState(false)
  useEffect(() => {
    const t = setTimeout(() => setDone(true), 2200)
    return () => clearTimeout(t)
  }, [])
  if (done) return null
  return (
    <div className="confetti" aria-hidden="true">
      {pieces.map((p, i) => (
        <i key={i} style={{ left: `${p.left}%`, animationDelay: `${p.delay}s`, background: p.color, rotate: `${p.rot}deg` }} />
      ))}
    </div>
  )
}

/** Plein écran (non disponible sur iPhone : y utiliser « Ajouter à l'écran d'accueil »). */
export function FullscreenBtn({ discreet }: { discreet?: boolean }) {
  const [on, setOn] = useState(() => !!document.fullscreenElement)
  useEffect(() => {
    const h = () => setOn(!!document.fullscreenElement)
    document.addEventListener('fullscreenchange', h)
    return () => document.removeEventListener('fullscreenchange', h)
  }, [])
  if (!document.fullscreenEnabled) return null
  return (
    <Btn
      variant={discreet ? 'ghost' : 'soft'}
      size={discreet ? 'sm' : 'md'}
      className={discreet ? 'fs-discreet' : ''}
      label={on ? 'Quitter le plein écran' : 'Plein écran'}
      onClick={() => {
        if (document.fullscreenElement) void document.exitFullscreen()
        else void document.documentElement.requestFullscreen().catch(() => {})
      }}
    >
      <FullscreenIcon size={discreet ? 24 : 32} exit={on} />
    </Btn>
  )
}

/**
 * Petit repère « plusieurs » posé sur le bouton Écouter quand le mot de la liste est déjà au pluriel
 * (trois petits ronds = il y en a plusieurs). Ne montre aucune lettre. Le toucher redit l'avertissement.
 */
export function PluralTag() {
  return (
    <button type="button" className="plural-tag" aria-label="Mot au pluriel" title="Mot au pluriel" onClick={() => sayText(line('plural'))}>
      <svg viewBox="0 0 40 28" width="34" height="24" aria-hidden="true">
        <circle cx="10" cy="18" r="7" fill="#f4a261" />
        <circle cx="30" cy="18" r="7" fill="#7cb7e8" />
        <circle cx="20" cy="9" r="7" fill="#9bd08f" />
      </svg>
    </button>
  )
}
