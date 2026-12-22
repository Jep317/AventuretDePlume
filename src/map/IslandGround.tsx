import { useEffect, useRef, useState } from 'react'
import { BORD, peindreIle, type PlanIle } from '../trois/ile'

/** Les îles déjà peintes (revenir sur la carte est immédiat). */
const done = new Map<string, HTMLCanvasElement>()
/** Les îles à peindre, une à la fois : d'abord celle que l'enfant a sous les yeux. */
const todo: { box: HTMLElement; paint: () => void }[] = []
let busy = false
function next(): void {
  if (busy || !todo.length) return
  busy = true
  setTimeout(() => {
    busy = false
    const seen = todo.findIndex(({ box }) => {
      const r = box.getBoundingClientRect()
      const x = innerWidth / 2, y = innerHeight / 2
      return r.left < x && r.right > x && r.top < y && r.bottom > y
    })
    todo.splice(Math.max(0, seen), 1)[0]?.paint()
    next()
  }, 30)
}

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

/** Le sol d'une île en vue oblique, peint une fois (trois/ile.ts), l'une après l'autre. `children` : l'ancienne carte, seulement
 *  si le relief est impossible. En attendant : la mer, et rien de l'île (`.waiting`, app.css). */
export function IslandGround({ id, plan, children }: { id: string; plan: PlanIle | null; children?: React.ReactNode }) {
  const box = useRef<HTMLDivElement>(null)
  const [ready, setReady] = useState(false)
  const [flat, setFlat] = useState(() => !reliefPossible())
  useEffect(() => {
    if (!plan || !box.current) return
    const key = `${id}|${plan.W}|${plan.H}|${plan.maison?.cle ?? ''}`
    let gone = false
    const show = (c: HTMLCanvasElement) => {
      if (gone || !box.current) return
      Object.assign(c.style, { position: 'absolute', left: `${-BORD}px`, top: `${-BORD}px`, width: `${plan.W + 2 * BORD}px`, height: `${plan.H + 2 * BORD}px` })
      box.current.replaceChildren(c)
      setReady(true)
    }
    const old = done.get(key)
    if (old) show(old)
    else {
      todo.push({ box: box.current, paint: () => {
        if (gone) return
        const c = document.createElement('canvas')
        try {
          peindreIle(c, plan)
          for (const k of done.keys()) if (k.startsWith(`${id}|`)) done.delete(k)
          done.set(key, c)
          show(c)
        } catch (e) {
          console.warn('carte en relief impossible', e)
          if (!gone) setFlat(true)
        }
      } })
      next()
    }
    return () => {
      gone = true
    }
  }, [id, plan])
  return (
    <>
      {flat && !ready && children}
      <div ref={box} className={`map-ground ${ready ? 'ready' : flat ? '' : 'waiting'}`} aria-hidden="true" />
    </>
  )
}
