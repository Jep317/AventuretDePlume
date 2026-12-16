import { useEffect, useMemo, useRef, useState } from 'react'
import type { Go } from '../App'
import { say, sayText } from '../audio/voice'
import { Btn, GemCounter, PlumeSays, StarCounter, Stars } from '../components/ui'
import { BackIcon, ChestIcon, FullscreenIcon, GearIcon, HangerIcon } from '../components/Icons'
import { markIntroSeen, progressOf, useSave } from '../state/store'
import { ChestModal } from './ChestModal'
import { PLACES, placeOf } from '../components/Places'
import { Plume } from '../components/Plume'
import { layoutArchipelago } from '../map/layout'
import { ISLANDS, islandOf } from '../map/islands'
import { NodeSymbol, activitySpeech, toLayout } from '../map/activities'
import { LAYERS, islandShape, sceneryOf, seedOf } from '../map/scenery'

/** Durée du vol de Plume (ms) : courte sur une même île, un peu plus longue au-dessus de la mer. */
const FLY = { hop: 650, sea: 1200 }

export function MapScreen({ go }: { go: Go }) {
  const dictees = useSave((s) => s.dictees)
  const save = useSave((s) => s)
  const pending = useSave((s) => s.pendingChests)
  const [text, setText] = useState('')
  const [chest, setChest] = useState(false)
  const mapRef = useRef<HTMLDivElement>(null)
  const plumeRef = useRef<HTMLDivElement>(null)
  const flying = useRef(false)

  // La carte entière est calculée à partir des données (voir map/layout.ts).
  const L = useMemo(() => layoutArchipelago(ISLANDS, dictees.map(toLayout)), [dictees])
  const scenery = useMemo(() => sceneryOf(L), [L])
  const byId = useMemo(() => new Map(dictees.map((d, i) => [d.id, { d, i }])), [dictees])

  // Activité en cours : commencée sans étoile, sinon la première sans étoile (ordre de l'année).
  const ps = dictees.map((d) => progressOf(save, d.id))
  let ci = ps.findIndex((p) => p.gauge > 0 && p.bestStars === 0)
  if (ci < 0) ci = ps.findIndex((p) => p.bestStars === 0)
  if (ci < 0) ci = 0
  const current = dictees[ci]?.id
  const [plumeAt, setPlumeAt] = useState(current)
  const plumeNode = L.nodes.find((n) => n.id === plumeAt) ?? L.nodes[0]

  // Centre la carte sur l'activité en cours.
  useEffect(() => {
    const el = mapRef.current?.querySelector<HTMLElement>(`[data-id="${current}"]`)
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

  /** Plume s'envole jusqu'à l'étape choisie, puis l'activité s'ouvre. */
  const open = (id: string) => {
    if (flying.current) return
    const to = L.nodes.find((n) => n.id === id)
    const el = plumeRef.current
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    if (!to || !el || !plumeNode || to.id === plumeNode.id || reduce || !el.animate) {
      go({ name: 'level', id })
      return
    }
    flying.current = true
    const sea = to.island !== plumeNode.island
    const lift = sea ? 90 : 40
    const midTop = Math.min(to.y, plumeNode.y) - lift
    const anim = el.animate(
      [
        { left: `${plumeNode.x}%`, top: `${plumeNode.y}px` },
        { left: `${(plumeNode.x + to.x) / 2}%`, top: `${midTop}px`, offset: 0.5 },
        { left: `${to.x}%`, top: `${to.y}px` },
      ],
      { duration: sea ? FLY.sea : FLY.hop, easing: 'ease-in-out', fill: 'forwards' },
    )
    el.classList.add('flying')
    if (sea) setText(say('mapFly', { island: islandOf(to.island).name }))
    anim.onfinish = () => {
      flying.current = false
      setPlumeAt(id)
      go({ name: 'level', id })
    }
  }

  const showIsland = (id: string) => {
    const isl = L.islands.find((i) => i.id === id)
    const def = islandOf(id)
    const el = mapRef.current
    if (isl && el) {
      const top = el.getBoundingClientRect().top + window.scrollY
      window.scrollTo({ top: top + (isl.top + isl.bottom) / 2 - window.innerHeight * 0.55, behavior: 'smooth' })
    }
    setText(sayText(isl?.empty && def.soon ? def.soon : def.welcome))
  }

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
        <div className="map-inner" style={{ height: L.height }}>
          <svg className="map-bg" viewBox={`0 0 100 ${L.height}`} preserveAspectRatio="none" aria-hidden="true">
            {L.islands.map((isl) => {
              const def = islandOf(isl.id)
              const s = seedOf(isl.id)
              return (
                <g key={isl.id}>
                  <path d={islandShape(isl.top, isl.bottom, LAYERS.lagoon, s, 30)} className="map-lagoon" />
                  <path d={islandShape(isl.top, isl.bottom, LAYERS.shore, s, 10)} fill={def.shore} />
                  <path d={islandShape(isl.top, isl.bottom, LAYERS.ridge, s)} fill={def.ridge} />
                  <path d={islandShape(isl.top, isl.bottom, LAYERS.land, s, -6)} fill={def.land} />
                </g>
              )
            })}
            {L.paths.map((p, i) => (
              <path
                key={i}
                d={p.d}
                className={`map-path ${p.kind}`}
                fill="none"
                strokeLinecap="round"
                strokeLinejoin="round"
                vectorEffect="non-scaling-stroke"
              />
            ))}
          </svg>

          {scenery.waves.map((w, k) => (
            <svg key={`wave-${k}`} className="map-wave" style={{ left: `${w.x}%`, top: w.y }} viewBox="0 0 44 14" width={44} height={14} aria-hidden="true">
              <path d="M3 9 Q8 3 13 9 Q18 14 23 9 Q28 3 33 9 Q37 13 41 9" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" />
            </svg>
          ))}
          {scenery.details.map((d) => {
            const def = islandOf(d.island)
            return (
              <div key={`${d.island}-detail-${d.i}`} className="map-detail" style={{ left: `${d.x}%`, top: d.y }}>
                <def.Detail i={d.i} />
              </div>
            )
          })}

          {L.islands.map((isl) => {
            const def = islandOf(isl.id)
            return [
              ...isl.decor.map((p, k) => (
                <div key={`${isl.id}-decor-${k}`} className="map-decor" style={{ left: `${p.x}%`, top: p.y }}>
                  <def.Decor i={k} />
                </div>
              )),
              <button
                key={`${isl.id}-sign`}
                type="button"
                className="map-sign"
                style={{ left: `${isl.sign.x}%`, top: isl.sign.y }}
                aria-label={def.name}
                onClick={() => showIsland(isl.id)}
              >
                <def.Emblem />
              </button>,
            ]
          })}

          {L.nodes.map((n) => {
            const e = byId.get(n.id)
            if (!e) return null
            const { d, i } = e
            const p = progressOf(save, d.id)
            const started = p.gauge > 0 || p.bestStars > 0
            const place = PLACES[placeOf(d, i)]
            return [
              n.art && (
                <div key={d.id + '-place'} className="map-place" style={{ left: `${n.art.x}%`, top: n.art.y }}>
                  <place.Art />
                </div>
              ),
              <button
                key={d.id}
                data-id={d.id}
                type="button"
                className={`map-node ${n.role} ${p.bestStars > 0 ? 'done' : started ? 'current' : 'new'}`}
                style={{ left: `${n.x}%`, top: n.y }}
                aria-label={activitySpeech(d)}
                onClick={() => open(d.id)}
              >
                <NodeSymbol d={d} />
                <Stars count={p.bestStars} size={n.role === 'branch' ? 16 : 20} />
              </button>,
            ]
          })}

          {plumeNode && (
            <div ref={plumeRef} className="map-plume" style={{ left: `${plumeNode.x}%`, top: plumeNode.y }}>
              <Plume size={58} mood="smile" talking={false} />
            </div>
          )}
        </div>
      </div>
      <IslandNav onPick={showIsland} />
      <MapArrows />
      {chest && <ChestModal onClose={() => setChest(false)} />}
    </main>
  )
}

/** Petits boutons d'île : pour aller directement sur une île de l'archipel. */
function IslandNav({ onPick }: { onPick: (id: string) => void }) {
  return (
    <nav className="island-nav" aria-label="Îles">
      {[...ISLANDS].reverse().map((isl) => (
        <Btn key={isl.id} label={isl.name} onClick={() => onPick(isl.id)}>
          <isl.Emblem />
        </Btn>
      ))}
    </nav>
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
