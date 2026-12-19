import { useEffect, useRef, useState, type RefObject } from 'react'
import { Plume } from './Plume'

/**
 * Pendant que Pronunciada analyse (après un silence), une petite Plume tient une baguette
 * magique au-dessus du mot en cours d'examen, et une jauge se remplit sous la carte.
 * Le modèle ne dit pas où il en est : la baguette avance au rythme estimé d'après les
 * analyses précédentes, puis attend sur le dernier mot. Rien ne s'affiche si l'analyse est
 * courte (moins de 0,3 s), pour ne pas faire clignoter l'écran.
 */
export interface Seek {
  /** Mots examinés (phrase) : de `from` à `to` exclu ; absent pour un mot seul. */
  from?: number
  to?: number
  start: number
  /** Durée estimée (ms). */
  est: number
}

const SHOW_AFTER = 300

export function AnalysisWand({ card, seek }: { card: RefObject<HTMLElement | null>; seek: Seek | null }) {
  const [pos, setPos] = useState<{ x: number; y: number; p: number } | null>(null)
  const raf = useRef(0)

  useEffect(() => {
    if (!seek) {
      setPos(null)
      return
    }
    const tick = () => {
      const el = card.current
      const elapsed = performance.now() - seek.start
      if (el && elapsed >= SHOW_AFTER) {
        // Progression : rapide au début, ralentit et ne finit jamais seule (95 % au plus).
        const p = Math.min(0.95, elapsed / Math.max(400, seek.est))
        let target: HTMLElement | null = null
        if (seek.from !== undefined && seek.to !== undefined && seek.to > seek.from) {
          const k = Math.min(seek.to - 1, seek.from + Math.floor(p * (seek.to - seek.from)))
          target = el.querySelector<HTMLElement>(`[data-w="${k}"]`)
        } else target = el.querySelector<HTMLElement>('.reading-word')
        if (target) {
          const c = el.getBoundingClientRect()
          const r = target.getBoundingClientRect()
          setPos({ x: r.left - c.left + r.width / 2, y: r.top - c.top, p })
        }
      }
      raf.current = requestAnimationFrame(tick)
    }
    raf.current = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf.current)
  }, [seek, card])

  if (!seek || !pos) return null
  return (
    <>
      <div className="wand-seek" style={{ left: pos.x, top: pos.y }} aria-hidden="true">
        <Plume mood="smile" size={56} talking={false} />
        <svg className="wand" viewBox="0 0 40 40" width="42" height="42">
          <line x1="6" y1="6" x2="28" y2="30" stroke="#7a4f2a" strokeWidth="3.5" strokeLinecap="round" />
          <path
            className="wand-star"
            d="M30 24 l2.2 4.6 5 .7-3.6 3.5.9 5-4.5-2.4-4.5 2.4.9-5-3.6-3.5 5-.7z"
            fill="#ffd23f"
            stroke="#e0a800"
            strokeWidth="1"
          />
        </svg>
      </div>
      <div className="wand-gauge" aria-hidden="true">
        <span style={{ width: `${Math.round(pos.p * 100)}%` }} />
      </div>
    </>
  )
}
