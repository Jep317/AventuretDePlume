import { useEffect, useRef, useState } from 'react'
import { BORD, peindreIle, type PlanIle } from '../trois/ile'

/** Les îles déjà peintes (revenir sur la carte est immédiat). */
const done = new Map<string, HTMLCanvasElement>()
let queue: Promise<void> = Promise.resolve()

let can: boolean | null = null
/** Peut-on peindre les îles en relief ici ? (`#2d` garde l'ancienne carte, pour comparer.) */
export function reliefPossible(): boolean {
  if (can === null) {
    try {
      can = !/(^|[#&])2d\b/.test(location.hash) && !!document.createElement('canvas').getContext('webgl2')
    } catch {
      can = false
    }
  }
  return can
}

/** Le sol d'une île en vue oblique, peint une fois (trois/ile.ts), l'une après l'autre. `children` : en attendant. */
export function IslandGround({ id, plan, children }: { id: string; plan: PlanIle | null; children?: React.ReactNode }) {
  const box = useRef<HTMLDivElement>(null)
  const [ready, setReady] = useState(false)
  useEffect(() => {
    if (!plan || !box.current) return
    const key = `${id}|${plan.W}|${plan.H}|${plan.maison?.toit ?? ''}`
    let gone = false
    const show = (c: HTMLCanvasElement) => {
      if (gone || !box.current) return
      Object.assign(c.style, { position: 'absolute', left: `${-BORD}px`, top: `${-BORD}px`, width: `${plan.W + 2 * BORD}px`, height: `${plan.H + 2 * BORD}px` })
      box.current.replaceChildren(c)
      setReady(true)
    }
    const old = done.get(key)
    if (old) show(old)
    else
      queue = queue.then(async () => {
        await new Promise((r) => setTimeout(r, 30))
        if (gone) return
        const c = document.createElement('canvas')
        try {
          peindreIle(c, plan)
          for (const k of done.keys()) if (k.startsWith(`${id}|`)) done.delete(k)
          done.set(key, c)
          show(c)
        } catch (e) {
          console.warn('carte en relief impossible', e)
        }
      })
    return () => {
      gone = true
    }
  }, [id, plan])
  return (
    <>
      {!ready && children}
      <div ref={box} className={`map-ground ${ready ? 'ready' : ''}`} aria-hidden="true" />
    </>
  )
}
