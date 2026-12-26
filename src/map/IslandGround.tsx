import { useEffect, useRef, useState } from 'react'
import { lire } from '../trois/chargement'
import { FINESSE, TACTILE, webgl } from '../trois/moteur'
import { BORD, peindreIle, type PlanIle } from '../trois/ile'
import { CUITES } from './cuites'
import { JEU_3D } from '../enLigne'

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

const RESERVE = 'plume-iles-1'

/** Le nom de ce dessin : il change dès que l'île change. */
export function nomIle(id: string, p: PlanIle): string {
  const arrondi = (_: string, v: unknown) => (typeof v === 'number' ? Math.round(v * 10) / 10 : typeof v === 'function' ? undefined : v)
  const { theme: _theme, ...places } = p
  let h = 2166136261
  for (const c of JSON.stringify(places, arrondi)) h = Math.imul(h ^ c.charCodeAt(0), 16777619)
  return `${id}-${(h >>> 0).toString(36)}`
}

async function lireImage(b: Blob): Promise<HTMLImageElement> {
  const img = new Image()
  img.alt = ''
  img.src = URL.createObjectURL(b)
  await img.decode()
  return img
}
/** La réserve d'images de l'appareil ; absente hors https ou si le navigateur l'interdit. */
async function ouvrirReserve(): Promise<Cache | null> {
  try {
    return await caches.open(RESERVE)
  } catch {
    return null
  }
}
/** Une île livrée toute dessinée avec le jeu (public/trois/carte, fabriquée par outils/cuire-iles.cjs). */
const livree = async (nom: string) => lireImage(await (await lire(`carte/${nom}.webp`)).blob())

/**
 * L'île en image ordinaire (pas un canvas : la carte graphique d'un téléphone saturé les vide). Livrée avec le jeu,
 * sinon déjà peinte sur cet appareil, sinon peinte ici, en rendant la main à la page.
 */
async function photo(id: string, plan: PlanIle, encore: () => boolean): Promise<HTMLImageElement> {
  const nom = nomIle(id, plan)
  const cuire = (window as unknown as { __cuire?: Record<string, Blob> }).__cuire
  if (TACTILE && !cuire && CUITES.includes(nom)) {
    try {
      return await livree(nom)
    } catch {
      /* hors ligne : on la peint */
    }
  }
  const reserve = cuire ? null : await ouvrirReserve()
  const cle = `./ile-${nom}-${FINESSE}`
  const gardee = await reserve?.match(cle).catch(() => undefined)
  if (gardee) return lireImage(await gardee.blob())
  const c = document.createElement('canvas')
  await peindreIle(c, plan, Math.min(FINESSE, devicePixelRatio || 1), encore)
  const b = await new Promise<Blob | null>((r) => c.toBlob(r, 'image/webp', 0.88))
  c.width = c.height = 0
  if (!b) throw new Error('image refusée')
  if (cuire) cuire[nom] = b
  // une seule par île dans la réserve de l'appareil
  void (async () => {
    for (const k of (await reserve?.keys()) ?? []) if (k.url.includes(`/ile-${id}-`)) await reserve!.delete(k)
    await reserve?.put(cle, new Response(b))
  })().catch(() => {})
  return lireImage(b)
}

let can: boolean | null = null
/** Peut-on peindre les îles en relief ici ? (`#2d` garde l'ancienne carte, pour comparer.) */
export function reliefPossible(): boolean {
  if (can === null) {
    can = JEU_3D && !/(^|[#&])2d\b/.test(location.hash) && webgl()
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
      const nom = nomIle(id, plan)
      if (TACTILE && !CUITES.includes(nom)) {
        // Un téléphone met longtemps à peindre : en attendant, la même île telle que livrée (la maison aux couleurs
        // d'origine), sinon l'ancienne carte. Jamais une mer vide.
        const proche = id === 'home' ? CUITES.find((c) => c.startsWith('home-')) : undefined
        const attendre = () => { if (!gone && !box1.firstChild) setFlat(true) }
        if (proche) livree(proche).then((i) => { if (!done.has(key)) show(i) }, attendre)
        else setTimeout(attendre, 1500)
      }
      const paint = async () => {
        if (gone) return
        try {
          const img = await photo(id, plan, () => !gone)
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
