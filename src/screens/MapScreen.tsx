import { useEffect, useRef, useState } from 'react'
import type { Go } from '../App'
import { say } from '../audio/voice'
import { Btn, GemCounter, PlumeSays, StarCounter, Stars } from '../components/ui'
import { BackIcon, ChestIcon, FullscreenIcon, GearIcon, HangerIcon, LockIcon } from '../components/Icons'
import { markIntroSeen, progressOf, useSave } from '../state/store'
import { ChestModal } from './ChestModal'
import { PLACES, placeOf } from '../components/Places'
import { Plume } from '../components/Plume'

const STEP = 150 // espacement vertical entre deux étapes (px)
const XS = [30, 70, 38, 66]

export function MapScreen({ go }: { go: Go }) {
  const dictees = useSave((s) => s.dictees)
  const save = useSave((s) => s)
  const pending = useSave((s) => s.pendingChests)
  const [text, setText] = useState('')
  const [chest, setChest] = useState(false)
  const mapRef = useRef<HTMLDivElement>(null)

  // Dictée en cours : commencée sans étoile, sinon la première sans étoile.
  const ps = dictees.map((d) => progressOf(save, d.id))
  let current = ps.findIndex((p) => p.gauge > 0 && p.bestStars === 0)
  if (current < 0) current = ps.findIndex((p) => p.bestStars === 0)
  if (current < 0) current = 0

  // Centre la carte sur la dictée en cours.
  useEffect(() => {
    const k = current
    const el = mapRef.current?.querySelector<HTMLElement>(`[data-k="${k}"]`)
    if (el) {
      const r = el.getBoundingClientRect()
      window.scrollTo({ top: window.scrollY + r.top - window.innerHeight * 0.55 })
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    const first = dictees[0]
    if (!save.seenIntro && first) {
      setText(say('mapFirstTime', { n: first.number }))
      markIntroSeen()
    } else setText(say('mapWelcome'))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Étapes de bas en haut, puis une étape « à venir ». La carte défile si besoin.
  const nodes = [...dictees.map((d) => ({ d })), { d: null }]
  const H = nodes.length * STEP + 60
  const pos = nodes.map((_, i) => [XS[i % XS.length], H - 70 - i * STEP] as const)

  return (
    <main className="screen map-screen">
      <header className="topbar">
        <div className="counters">
          <StarCounter />
          <GemCounter />
        </div>
        <div className="top-actions">
          {pending > 0 && (
            <Btn label="Ouvrir un coffre" onClick={() => setChest(true)} variant="accent" className="chest-btn">
              <ChestIcon size={40} />
              <span className="badge-count">{pending}</span>
            </Btn>
          )}
          <FullscreenBtn />
          <Btn label="Collection" onClick={() => go({ name: 'collection' })}>
            <HangerIcon size={36} />
          </Btn>
          <Btn label="Réglages" onClick={() => go({ name: 'settings' })}>
            <GearIcon size={34} />
          </Btn>
        </div>
      </header>

      <PlumeSays mood="smile" text={text} size={110} />

      <div className="map" ref={mapRef}>
        <div className="map-inner" style={{ height: H }}>
          <svg className="map-bg" viewBox={`0 0 100 ${H}`} preserveAspectRatio="none" aria-hidden="true">
            <polyline
              points={pos.map(([x, y]) => `${x},${y}`).join(' ')}
              fill="none"
              stroke="#E6D2AE"
              strokeWidth="10"
              strokeDasharray="2 16"
              strokeLinecap="round"
              strokeLinejoin="round"
              vectorEffect="non-scaling-stroke"
            />
          </svg>
          {nodes.map((n, i) => {
            const [x, y] = pos[i]
            if (!n.d)
              return (
                <div key="soon" className="map-node soon" style={{ left: `${x}%`, top: y }} aria-label="Bientôt">
                  <LockIcon size={30} />
                </div>
              )
            const p = progressOf(save, n.d.id)
            const started = p.gauge > 0 || p.bestStars > 0
            const place = PLACES[placeOf(n.d, i)]
            const px = x < 50 ? x + 36 : x - 36
            return [
              <div key={n.d.id + '-place'} className="map-place" style={{ left: `${px}%`, top: y }}>
                <place.Art />
              </div>,
              i === current && (
                <div key="plume" className="map-plume" style={{ left: `${x}%`, top: y }}>
                  <Plume size={58} mood="smile" talking={false} />
                </div>
              ),
              <button
                key={n.d.id}
                data-k={i}
                type="button"
                className={`map-node ${p.bestStars > 0 ? 'done' : started ? 'current' : 'new'}`}
                style={{ left: `${x}%`, top: y }}
                aria-label={`Dictée numéro ${n.d.number}`}
                onClick={() => go({ name: 'level', id: n.d!.id })}
              >
                <span className="node-num">{n.d.number}</span>
                <Stars count={p.bestStars} size={20} />
              </button>,
            ]
          })}
        </div>
      </div>
      <MapArrows />
      {chest && <ChestModal onClose={() => setChest(false)} />}
    </main>
  )
}

/** Plein écran (non disponible sur iPhone : y utiliser « Ajouter à l'écran d'accueil »). */
function FullscreenBtn() {
  const [on, setOn] = useState(() => !!document.fullscreenElement)
  useEffect(() => {
    const h = () => setOn(!!document.fullscreenElement)
    document.addEventListener('fullscreenchange', h)
    return () => document.removeEventListener('fullscreenchange', h)
  }, [])
  if (!document.fullscreenEnabled) return null
  return (
    <Btn
      label={on ? 'Quitter le plein écran' : 'Plein écran'}
      onClick={() => {
        if (document.fullscreenElement) void document.exitFullscreen()
        else void document.documentElement.requestFullscreen().catch(() => {})
      }}
    >
      <FullscreenIcon size={32} exit={on} />
    </Btn>
  )
}

/** Grosses flèches pour monter / descendre sur la carte (en plus du glissement du doigt). */
function MapArrows() {
  const [can, setCan] = useState({ up: false, down: false })
  useEffect(() => {
    const upd = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight
      setCan({ up: window.scrollY > 20, down: window.scrollY < max - 20 })
    }
    upd()
    const t = setTimeout(upd, 300)
    window.addEventListener('scroll', upd, { passive: true })
    window.addEventListener('resize', upd)
    return () => {
      clearTimeout(t)
      window.removeEventListener('scroll', upd)
      window.removeEventListener('resize', upd)
    }
  }, [])
  const move = (dir: number) => window.scrollBy({ top: dir * window.innerHeight * 0.5, behavior: 'smooth' })
  return (
    <div className="map-arrows">
      {can.up && (
        <Btn label="Monter" variant="primary" onClick={() => move(-1)}>
          <BackIcon size={34} className="rot-up" />
        </Btn>
      )}
      {can.down && (
        <Btn label="Descendre" variant="primary" onClick={() => move(1)}>
          <BackIcon size={34} className="rot-down" />
        </Btn>
      )}
    </div>
  )
}
