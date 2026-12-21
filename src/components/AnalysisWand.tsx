import { useEffect, useRef, useState, type RefObject } from 'react'
import { Plume } from './Plume'

/**
 * Pendant que Pronunciada analyse (après un silence), une petite Plume tient une baguette
 * magique au-dessus de la carte, en face du mot en cours d'examen (surligné), et une jauge se remplit sous la carte.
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
const SIZE = 64
/** Échelle du dessin de Plume (repère 200 de large). */
const K = SIZE / 200
/** Bout de la baguette dans le repère de Plume, aile levée au milieu de son mouvement. */
const TIP = { x: 228, y: 196 }

export function AnalysisWand({ card, seek }: { card: RefObject<HTMLElement | null>; seek: Seek | null }) {
  const [pos, setPos] = useState<{ x: number; y: number; p: number } | null>(null)
  const raf = useRef(0)
  const lit = useRef<HTMLElement | null>(null)

  useEffect(() => {
    if (!seek) {
      setPos(null)
      return
    }
    const tick = () => {
      const el = card.current
      const elapsed = performance.now() - seek.start
      if (el && elapsed >= SHOW_AFTER) {
        // Progression régulière jusqu'à 80 % à la durée estimée, puis de plus en plus lente
        // (jamais bloquée, jamais finie seule).
        const x = elapsed / Math.max(400, seek.est)
        const p = Math.min(0.97, x < 1 ? 0.8 * x : 1 - 0.2 * Math.exp(-(x - 1) * 1.5))
        let target: HTMLElement | null = null
        if (seek.from !== undefined && seek.to !== undefined && seek.to > seek.from) {
          const k = Math.min(seek.to - 1, seek.from + Math.floor(p * (seek.to - seek.from)))
          target = el.querySelector<HTMLElement>(`[data-w="${k}"]`)
        } else target = el.querySelector<HTMLElement>('.reading-word')
        if (target) {
          const c = el.getBoundingClientRect()
          const r = target.getBoundingClientRect()
          // Plume reste au-dessus de la carte (jamais sur une ligne du texte) ; le mot examiné
          // est surligné doucement.
          if (lit.current !== target) {
            lit.current?.classList.remove('wand-lit')
            target.classList.add('wand-lit')
            lit.current = target
          }
          setPos({ x: r.left - c.left + r.width / 2, y: 0, p })
        }
      }
      raf.current = requestAnimationFrame(tick)
    }
    raf.current = requestAnimationFrame(tick)
    return () => {
      cancelAnimationFrame(raf.current)
      lit.current?.classList.remove('wand-lit')
      lit.current = null
    }
  }, [seek, card])

  if (!seek || !pos) return null
  return (
    <>
      {/* Le bout de la baguette (point TIP du dessin) touche le haut de la carte, au-dessus du mot. */}
      <div className="wand-seek" style={{ left: pos.x - TIP.x * K, top: pos.y - TIP.y * K - 2 }} aria-hidden="true">
        <Plume mood="smile" size={SIZE} talking={false} wand />
      </div>
      <div className="wand-gauge" aria-hidden="true">
        <span style={{ width: `${Math.round(pos.p * 100)}%` }} />
      </div>
    </>
  )
}
