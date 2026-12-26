import { useEffect, useRef, useState, type MutableRefObject, type ReactNode } from 'react'
import { useSpeaking } from '../audio/voice'
import type { CompanionId } from '../data/companions'
import { PATIENCE } from '../trois/chargement'
import { CADRE, Portrait } from '../trois/portraits'
import type { Mood } from './Plume'

/**
 * Le compagnon en 3D, posé exactement à la place de son dessin (`children`, le SVG) : le dessin garde la place et la
 * taille (les feuilles de style ne changent pas), mais ne se voit que si la 3D échoue ou tarde trop : sinon on verrait
 * d'abord le dessin, puis la 3D. En attendant, une ombre douce au sol.
 */
export function Plume3D({ id, color, outfit, mood, talking, bounceKey, show, handle, children }: {
  id: CompanionId
  color: string
  outfit: string[]
  mood: Mood
  talking?: boolean
  bounceKey?: number | string
  /** L'objet à montrer en arrivant (au dos : la mascotte se tourne). */
  show?: string
  /** Pour lui faire jouer un numéro depuis l'écran (la carte). */
  handle?: MutableRefObject<Portrait | null>
  children: ReactNode
}) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const portrait = useRef<Portrait | null>(null)
  const [ready, setReady] = useState(false)
  const [drawn, setDrawn] = useState(false)
  const speaking = useSpeaking()
  const talks = talking ?? speaking
  const worn = outfit.join(',')
  useEffect(() => {
    const p = new Portrait(canvas.current!, { id, couleur: color, tenue: worn ? worn.split(',') : [], mood, parle: talks, montre: show }, (ok) => {
      setReady(ok)
      if (!ok) setDrawn(true)
    })
    portrait.current = p
    if (handle) handle.current = p
    const late = setTimeout(() => setDrawn(true), PATIENCE)
    return () => {
      clearTimeout(late)
      p.detruire()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- créé une fois ; la suite passe par regler()
  }, [])
  useEffect(() => {
    void portrait.current?.regler({ id, couleur: color, tenue: worn ? worn.split(',') : [], mood, parle: talks })
  }, [id, color, worn, mood, talks])
  // Une réaction à chaque rebond demandé par l'écran, et quand l'humeur change.
  const first = useRef(true)
  useEffect(() => {
    if (first.current && (bounceKey === undefined || bounceKey === 0)) {
      first.current = false
      return
    }
    first.current = false
    portrait.current?.reagir()
  }, [bounceKey, mood])
  return (
    <span className={`plume3d ${ready ? 'ready' : drawn ? '' : 'waiting'}`}>
      {children}
      <canvas
        ref={canvas}
        aria-hidden="true"
        style={{ width: `${CADRE.l * 100}%`, height: `${CADRE.h * 100}%`, left: `${(1 - CADRE.l) * 50}%`, bottom: `${-(CADRE.bas - 0.05) * 100}%` }}
      />
    </span>
  )
}
