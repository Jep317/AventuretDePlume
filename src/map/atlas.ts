import { useEffect, useRef, useState, type RefObject } from 'react'
import { JEU_3D } from '../enLigne'

/**
 * La carte au téléphone : les îles côte à côte et l'île de Plume dessous, sur une grande mer qu'on fait glisser au doigt dans tous
 * les sens, qu'on pince pour s'approcher, et qu'on voit en entier d'un seul bouton.
 */
const PETIT = '(max-width: 700px), (max-height: 600px)'

export function usePetitEcran(): boolean {
  const [oui, setOui] = useState(() => matchMedia(PETIT).matches)
  useEffect(() => {
    const m = matchMedia(PETIT)
    const h = () => setOui(m.matches)
    h()
    m.addEventListener('change', h)
    return () => m.removeEventListener('change', h)
  }, [])
  return JEU_3D && oui
}

export interface Vue { x: number; y: number; z: number }
interface Taille { w: number; h: number }
/** Mer visible autour des îles (px d'écran). */
const MARGE = 70
/** Place des compteurs en haut de l'écran. */
export const HAUT = 64

/** L'échelle où une île se lit et se touche bien. */
export function echelleDePres(e: Taille): number {
  return Math.min(0.92, Math.max(0.64, e.h / 620), e.w / 430)
}
/** Place, en bas, du nom des îles vues de loin. */
const NOMS = 44
/** L'échelle où tout tient. */
export function echelleDeLoin(e: Taille, m: Taille): number {
  return Math.min((e.w - 20) / m.w, (e.h - HAUT - NOMS) / m.h)
}
/** Garde les îles à l'écran : au milieu si elles y tiennent, sinon un peu de mer autour, pas plus. */
export function borner(v: Vue, e: Taille, m: Taille): Vue {
  const un = (p: number, ecran: number, monde: number, haut: number) =>
    monde <= ecran - haut ? haut + (ecran - haut - monde) * (haut ? 0.35 : 0.5) : Math.min(haut + MARGE, Math.max(ecran - monde - MARGE, p))
  return { x: un(v.x, e.w, m.w * v.z, 0), y: un(v.y, e.h, m.h * v.z, HAUT), z: v.z }
}
/** Change d'échelle en gardant sous le doigt le point qui y était. */
export function zoomer(v: Vue, z: number, px: number, py: number): Vue {
  return { x: px - ((px - v.x) * z) / v.z, y: py - ((py - v.y) * z) / v.z, z }
}

export interface Atlas {
  /** Va montrer ce point du monde, de près. */
  aller(x: number, y: number, vite?: boolean): void
  loin(): void
}

/** `cadre` : l'écran ; `monde` : ce qu'on déplace. `depart` : le point du monde à montrer en arrivant. */
export function useAtlas(actif: boolean, cadre: RefObject<HTMLElement | null>, monde: RefObject<HTMLElement | null>, depart: () => [number, number] | null) {
  const api = useRef<Atlas | null>(null)
  const [deLoin, setDeLoin] = useState(false)
  useEffect(() => {
    const E = cadre.current
    const M = monde.current
    if (!actif || !E || !M) return
    let v: Vue = { x: 0, y: 0, z: 1 }
    let anim = 0
    const e = (): Taille => ({ w: E.clientWidth, h: E.clientHeight })
    const m = (): Taille => ({ w: M.offsetWidth, h: M.offsetHeight })
    const limites = () => ({ loin: echelleDeLoin(e(), m()), pres: echelleDePres(e()) })
    const vuDeLoin = () => {
      const { loin, pres } = limites()
      return v.z < (loin + pres) / 2
    }
    const poser = (n: Vue) => {
      v = borner(n, e(), m())
      M.style.transform = `translate(${v.x}px, ${v.y}px) scale(${v.z})`
      M.style.setProperty('--loupe', String(1 / v.z))
      E.style.setProperty('--mer', `${v.x}px ${v.y}px`)
      setDeLoin(vuDeLoin())
    }
    const stop = () => cancelAnimationFrame(anim)
    const glisser = (but: Vue, vite?: boolean) => {
      stop()
      const de = v
      const a = borner(but, e(), m())
      if (vite || matchMedia('(prefers-reduced-motion: reduce)').matches) return poser(a)
      const t0 = performance.now()
      const pas = (t: number) => {
        const u = Math.min(1, Math.max(0, (t - t0) / 480))
        const k = 1 - (1 - u) ** 3
        poser({ x: de.x + (a.x - de.x) * k, y: de.y + (a.y - de.y) * k, z: de.z + (a.z - de.z) * k })
        if (u < 1) anim = requestAnimationFrame(pas)
      }
      anim = requestAnimationFrame(pas)
    }
    const aller = (x: number, y: number, vite?: boolean) => {
      const { w, h } = e()
      const z = limites().pres
      glisser({ x: w / 2 - x * z, y: HAUT + (h - HAUT) * 0.55 - y * z, z }, vite)
    }
    api.current = { aller, loin: () => glisser({ x: 0, y: 0, z: limites().loin }) }

    // Les doigts.
    const doigts = new Map<number, { x: number; y: number }>()
    let bouge = false
    let debut = { x: 0, y: 0 }
    let elan = { x: 0, y: 0, t: 0 }
    const milieu = () => {
      const p = [...doigts.values()]
      const r = E.getBoundingClientRect()
      return {
        x: p.reduce((s, q) => s + q.x, 0) / p.length - r.left,
        y: p.reduce((s, q) => s + q.y, 0) / p.length - r.top,
        d: p.length > 1 ? Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y) : 0,
      }
    }
    const down = (ev: PointerEvent) => {
      if (ev.pointerType === 'mouse' && ev.button !== 0) return
      stop()
      if (!doigts.size) {
        bouge = false
        debut = { x: ev.clientX, y: ev.clientY }
        elan = { x: 0, y: 0, t: 0 }
      }
      doigts.set(ev.pointerId, { x: ev.clientX, y: ev.clientY })
    }
    const move = (ev: PointerEvent) => {
      if (!doigts.has(ev.pointerId)) return
      if (doigts.size === 1 && !bouge && Math.hypot(ev.clientX - debut.x, ev.clientY - debut.y) < 9) return
      const a = milieu()
      doigts.set(ev.pointerId, { x: ev.clientX, y: ev.clientY })
      const b = milieu()
      bouge = true
      let n: Vue = { x: v.x + b.x - a.x, y: v.y + b.y - a.y, z: v.z }
      if (a.d > 0 && b.d > 0) {
        const { loin, pres } = limites()
        n = zoomer(n, Math.min(Math.max(pres * 1.6, loin), Math.max(loin, (n.z * b.d) / a.d)), b.x, b.y)
      }
      const dt = Math.max(1, ev.timeStamp - elan.t)
      if (elan.t) elan = { x: elan.x * 0.6 + ((b.x - a.x) / dt) * 0.4, y: elan.y * 0.6 + ((b.y - a.y) / dt) * 0.4, t: ev.timeStamp }
      else elan.t = ev.timeStamp
      poser(n)
    }
    const up = (ev: PointerEvent) => {
      if (!doigts.delete(ev.pointerId) || doigts.size || !bouge || ev.timeStamp - elan.t > 80) return
      // La carte continue un peu sur sa lancée.
      let der = performance.now()
      const pas = (t: number) => {
        const dt = Math.min(40, t - der)
        der = t
        const f = Math.exp(-dt / 260)
        elan.x *= f
        elan.y *= f
        poser({ x: v.x + elan.x * dt, y: v.y + elan.y * dt, z: v.z })
        if (Math.hypot(elan.x, elan.y) > 0.03) anim = requestAnimationFrame(pas)
      }
      anim = requestAnimationFrame(pas)
    }
    // Un glissement n'ouvre rien ; vu de loin, toucher la carte s'en approche (les étapes y sont trop petites).
    const click = (ev: MouseEvent) => {
      const clavier = ev.detail === 0
      if (bouge && !clavier) {
        ev.stopPropagation()
        ev.preventDefault()
        bouge = false
      } else if (!clavier && vuDeLoin()) {
        ev.stopPropagation()
        ev.preventDefault()
        const r = E.getBoundingClientRect()
        aller((ev.clientX - r.left - v.x) / v.z, (ev.clientY - r.top - v.y) / v.z)
      }
    }
    const wheel = (ev: WheelEvent) => {
      ev.preventDefault()
      stop()
      if (!ev.ctrlKey) return poser({ ...v, x: v.x - ev.deltaX, y: v.y - ev.deltaY })
      const { loin, pres } = limites()
      const r = E.getBoundingClientRect()
      poser(zoomer(v, Math.min(pres * 1.6, Math.max(loin, v.z * Math.exp(-ev.deltaY / 200))), ev.clientX - r.left, ev.clientY - r.top))
    }
    E.addEventListener('pointerdown', down)
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up)
    window.addEventListener('pointercancel', up)
    E.addEventListener('click', click, true)
    E.addEventListener('wheel', wheel, { passive: false })

    const p = depart()
    if (p) aller(p[0], p[1], true)
    else poser(v)
    // Le téléphone tourne : on garde au milieu ce qui y était.
    let avant = e()
    const ro = new ResizeObserver(() => {
      const n = e()
      if (n.w === avant.w && n.h === avant.h) return poser(v)
      const x = (avant.w / 2 - v.x) / v.z, y = (HAUT + (avant.h - HAUT) * 0.55 - v.y) / v.z
      const l = vuDeLoin()
      avant = n
      if (l) glisser({ x: 0, y: 0, z: limites().loin }, true)
      else aller(x, y, true)
    })
    ro.observe(E)
    ro.observe(M)
    return () => {
      stop()
      ro.disconnect()
      api.current = null
      M.style.transform = ''
      E.removeEventListener('pointerdown', down)
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', up)
      window.removeEventListener('pointercancel', up)
      E.removeEventListener('click', click, true)
      E.removeEventListener('wheel', wheel)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [actif])
  return { api, deLoin }
}
