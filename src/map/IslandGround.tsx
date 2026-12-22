import { useEffect, useRef, useState } from 'react'
import { FINESSE, webgl } from '../trois/moteur'
import { BORD, peindreIle, type PlanIle } from '../trois/ile'

/** Les îles déjà peintes (revenir sur la carte est immédiat). */
const done = new Map<string, HTMLImageElement>()
/** Les îles à peindre, une à la fois : d'abord celle que l'enfant a sous les yeux. */
const todo: { box: HTMLElement; paint: () => Promise<void> }[] = []
let busy = false
function next(): void {
  if (busy || !todo.length) return
  busy = true
  setTimeout(async () => {
    const seen = todo.findIndex(({ box }) => {
      const r = box.getBoundingClientRect()
      const x = innerWidth / 2, y = innerHeight / 2
      return r.left < x && r.right > x && r.top < y && r.bottom > y
    })
    await todo.splice(Math.max(0, seen), 1)[0]?.paint()
    busy = false
    next()
  }, 30)
}

/**
 * L'île peinte, en image ordinaire (pas un canvas) : la carte graphique d'un téléphone saturé vide les canvas, alors
 * qu'une image est relue d'elle-même.
 */
async function photo(plan: PlanIle): Promise<HTMLImageElement> {
  const c = document.createElement('canvas')
  await peindreIle(c, plan, Math.min(FINESSE, devicePixelRatio || 1))
  const b = await new Promise<Blob | null>((r) => c.toBlob(r, 'image/webp', 0.92))
  c.width = c.height = 0
  if (!b) throw new Error('image refusée')
  const img = new Image()
  img.alt = ''
  img.src = URL.createObjectURL(b)
  await img.decode()
  return img
}

let can: boolean | null = null
/** Peut-on peindre les îles en relief ici ? (`#2d` garde l'ancienne carte, pour comparer.) */
export function reliefPossible(): boolean {
  if (can === null) {
    can = !/(^|[#&])2d\b/.test(location.hash) && webgl()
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
    const show = (c: HTMLImageElement) => {
      if (gone || !box.current) return
      Object.assign(c.style, { position: 'absolute', left: `${-BORD}px`, top: `${-BORD}px`, width: `${plan.W + 2 * BORD}px`, height: `${plan.H + 2 * BORD}px` })
      box.current.replaceChildren(c)
      setReady(true)
    }
    const old = done.get(key)
    if (old) show(old)
    else {
      let tries = 0
      const box1 = box.current
      const paint = async () => {
        if (gone) return
        try {
          const img = await photo(plan)
          for (const k of [...done.keys()]) if (k.startsWith(`${id}|`)) {
            URL.revokeObjectURL(done.get(k)!.src)
            done.delete(k)
          }
          done.set(key, img)
          show(img)
        } catch (e) {
          if (gone) return
          // Le moteur a été repris : on réessaie un peu plus tard ; au deuxième raté, l'ancienne carte en attendant.
          console.warn('carte en relief impossible', e)
          if (++tries > 1) setFlat(true)
          if (tries < 4) setTimeout(() => { todo.push({ box: box1, paint }); next() }, 2500 * tries)
        }
      }
      todo.push({ box: box1, paint })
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
