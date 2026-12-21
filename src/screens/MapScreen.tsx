import { useEffect, useMemo, useRef, useState } from 'react'
import type { Dictee } from '../engine/types'
import type { Go } from '../App'
import { say, sayText } from '../audio/voice'
import { Btn, FullscreenBtn, GemCounter, PlumeSays, StarCounter, Stars } from '../components/ui'
import { BackIcon, ChestIcon, GearIcon, HangerIcon } from '../components/Icons'
import { markIntroSeen, progressOf, useSave } from '../state/store'
import { ChestModal } from './ChestModal'
import { Plume } from '../components/Plume'
import { layoutArchipelago, type MapLayout } from '../map/layout'
import { ISLANDS, islandOf } from '../map/islands'
import { HomeIsland, HouseEmblem } from '../map/HomeIsland'
import { LECTURE_ACTIVITIES, NodeSymbol, activitySpeech, kindOf, toLayout } from '../map/activities'
import { LAYERS, borderOf, islandShape, sceneZoom, sceneryOf, seedOf } from '../map/scenery'

/** Dernière activité ouverte : au retour sur la carte, Plume s'y trouve (et son île est montrée). */
const LAST_KEY = 'plume.lastActivity'
let lastOpened: string | undefined = (() => {
  try {
    return localStorage.getItem(LAST_KEY) ?? undefined
  } catch {
    return undefined
  }
})()

/** Durée du saut de Plume d'une étape à l'autre (ms). */
const HOP = 650

/**
 * La carte : les îles sont côte à côte, chacune avec son propre chemin (pas de trajet entre elles).
 * Sur téléphone on glisse d'une île à l'autre ; sur grand écran on les voit ensemble.
 */
export function MapScreen({ go }: { go: Go }) {
  const saved = useSave((s) => s.dictees)
  const dictees = useMemo(() => [...saved, ...LECTURE_ACTIVITIES], [saved])
  const save = useSave((s) => s)
  const pending = useSave((s) => s.pendingChests)
  const [text, setText] = useState('')
  const [chest, setChest] = useState(false)
  const rowRef = useRef<HTMLDivElement>(null)

  // Chaque île est calculée à part, à partir des seules données (voir map/layout.ts).
  const maps = useMemo(
    () =>
      // Une île sans activité n'est pas encore montrée (elle apparaîtra avec son contenu).
      ISLANDS.map((isl) => ({ isl, acts: dictees.filter((d) => islandOf(d.island).id === isl.id) }))
        .filter((x, i) => x.acts.length > 0 || i === 0)
        .map(({ isl, acts }) => ({ isl, L: layoutArchipelago([isl], acts.map(toLayout)) })),
    [dictees],
  )

  // Activité en cours : commencée sans étoile, sinon la première sans étoile (ordre de l'année).
  const ps = saved.map((d) => progressOf(save, d.id))
  let ci = ps.findIndex((p) => p.gauge > 0 && p.bestStars === 0)
  if (ci < 0) ci = ps.findIndex((p) => p.bestStars === 0)
  if (ci < 0) ci = 0
  const current = lastOpened && dictees.some((d) => d.id === lastOpened) ? lastOpened : saved[ci]?.id

  // Montre l'île et l'activité en cours.
  useEffect(() => {
    const el = rowRef.current?.querySelector<HTMLElement>(`[data-id="${current}"]`)
    const col = el?.closest<HTMLElement>('.map-inner')
    const row = rowRef.current
    if (el && col && row) {
      row.scrollLeft = col.offsetLeft - (row.clientWidth - col.clientWidth) / 2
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

  const showIsland = (id: string) => {
    const row = rowRef.current
    const col = row?.querySelector<HTMLElement>(`[data-island="${id}"]`)
    if (id === 'home') {
      const home = document.querySelector<HTMLElement>('[data-island="home"]')
      if (home) window.scrollTo({ top: home.getBoundingClientRect().top + window.scrollY - 120, behavior: 'smooth' })
      setText(sayText('Voici l’île de Plume, avec la maison des compagnons !'))
      return
    }
    const m = maps.find((x) => x.isl.id === id)
    const def = islandOf(id)
    if (row && col) {
      row.scrollTo({ left: col.offsetLeft - (row.clientWidth - col.clientWidth) / 2, behavior: 'smooth' })
      const top = col.getBoundingClientRect().top + window.scrollY
      window.scrollTo({ top: top - 120, behavior: 'smooth' })
    }
    setText(sayText(m?.L.islands[0]?.empty && def.soon ? def.soon : def.welcome))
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
            <Btn
              label={pending > 1 ? 'Ouvrir les coffres' : 'Ouvrir le coffre'}
              onClick={() => setChest(true)}
              variant="accent"
              className="chest-btn"
            >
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

      <div className="map">
        <div className="archipelago" ref={rowRef}>
          {maps.map(({ isl, L }) => (
            <IslandMap
              key={isl.id}
              L={L}
              current={current}
              all={dictees}
              onOpen={(id) => {
                lastOpened = id
                try {
                  localStorage.setItem(LAST_KEY, id)
                } catch {
                  /* sans importance */
                }
                go(LECTURE_ACTIVITIES.some((a) => a.id === id) ? { name: 'reading', id } : { name: 'level', id })
              }}
              onSign={() => showIsland(isl.id)}
            />
          ))}
        </div>
        {/* L'île de Plume (maison des compagnons) sous les îles, pas à côté (Jérémie, 20/12). */}
        <div className="home-row">
          <HomeIsland onOpen={() => go({ name: 'house' })} />
        </div>
      </div>
      <IslandNav ids={maps.map((m) => m.isl.id)} onPick={showIsland} />
      <MapArrows />
      {chest && <ChestModal onClose={() => setChest(false)} />}
    </main>
  )
}

/** Une île : terre, lisière, scènes, chemin, étapes, et Plume si elle s'y trouve. */
function IslandMap({
  L,
  all: dictees,
  current,
  onOpen,
  onSign,
}: {
  L: MapLayout
  all: Dictee[]
  current?: string
  onOpen: (id: string) => void
  onSign: () => void
}) {
  const save = useSave((s) => s)
  const isl = L.islands[0]
  const def = islandOf(isl?.id)
  const scenery = useMemo(() => sceneryOf(L), [L])
  const byId = useMemo(() => new Map(dictees.map((d) => [d.id, d])), [dictees])
  const plumeRef = useRef<HTMLDivElement>(null)
  const flying = useRef(false)
  const [plumeAt, setPlumeAt] = useState(current)
  const plumeNode = L.nodes.find((n) => n.id === plumeAt)

  // Largeur réelle de l'île : la lisière est dessinée en px pour ne pas être déformée.
  const innerRef = useRef<HTMLDivElement>(null)
  const [W, setW] = useState(0)
  useEffect(() => {
    const el = innerRef.current
    if (!el) return
    const ro = new ResizeObserver(() => setW(Math.round(el.clientWidth)))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  const border = useMemo(() => (W ? borderOf(L, W) : []), [L, W])
  const zoom = sceneZoom(W)

  /** Plume saute jusqu'à l'étape choisie (sur son île), puis l'activité s'ouvre. */
  const open = (id: string) => {
    if (flying.current) return
    const to = L.nodes.find((n) => n.id === id)
    const el = plumeRef.current
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    if (!to || !el || !plumeNode || to.id === plumeNode.id || reduce || !el.animate) {
      onOpen(id)
      return
    }
    flying.current = true
    const midTop = Math.min(to.y, plumeNode.y) - 40
    const anim = el.animate(
      [
        { left: `${plumeNode.x}%`, top: `${plumeNode.y}px` },
        { left: `${(plumeNode.x + to.x) / 2}%`, top: `${midTop}px`, offset: 0.5 },
        { left: `${to.x}%`, top: `${to.y}px` },
      ],
      { duration: HOP, easing: 'ease-in-out', fill: 'forwards' },
    )
    el.classList.add('flying')
    anim.onfinish = () => {
      flying.current = false
      setPlumeAt(id)
      onOpen(id)
    }
  }

  if (!isl) return null
  const s = seedOf(isl.id)
  return (
    <div className="map-inner" data-island={isl.id} ref={innerRef} style={{ height: L.height }}>
      <svg className="map-bg" viewBox={`0 0 100 ${L.height}`} preserveAspectRatio="none" aria-hidden="true">
        <path d={islandShape(isl.top, isl.bottom, LAYERS.lagoon, s, 30)} className="map-lagoon" />
        <path d={islandShape(isl.top, isl.bottom, LAYERS.shore, s, 10)} fill={def.shore} />
        <path d={islandShape(isl.top, isl.bottom, LAYERS.ridge, s)} fill={def.ridge} />
        <path d={islandShape(isl.top, isl.bottom, LAYERS.land, s, -6)} fill={def.land} />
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

      {W > 0 && (
        <svg className="map-land" viewBox={`0 0 ${W} ${L.height}`} width={W} height={L.height} aria-hidden="true">
          {border.map((b) => (
            <def.Border key={b.i} x={b.x} y={b.y} k={b.k} i={b.i} />
          ))}
        </svg>
      )}

      {scenery.scenes.map((c) => {
        const Scene = def.scenes[c.i % def.scenes.length]
        return (
          <div key={`scene-${c.i}`} className="map-place" style={{ left: `${c.x}%`, top: c.y, scale: zoom }}>
            <Scene />
          </div>
        )
      })}
      {(isl.empty ? [] : isl.decor).map((p, k) => (
        <div key={`decor-${k}`} className="map-decor" style={{ left: `${p.x}%`, top: p.y }}>
          <def.Decor i={k} />
        </div>
      ))}
      <button type="button" className="map-sign" style={{ left: `${isl.sign.x}%`, top: isl.sign.y }} aria-label={def.name} onClick={onSign}>
        <def.Emblem />
      </button>

      {L.nodes.map((n) => {
        const d = byId.get(n.id)
        if (!d) return null
        const p = progressOf(save, d.id)
        const started = p.gauge > 0 || p.bestStars > 0
        return (
          <button
            key={d.id}
            data-id={d.id}
            type="button"
            className={`map-node ${n.role} kind-${kindOf(d)} ${p.bestStars > 0 ? 'done' : started ? 'current' : 'new'}`}
            style={{ left: `${n.x}%`, top: n.y }}
            aria-label={activitySpeech(d)}
            onClick={() => open(d.id)}
          >
            <NodeSymbol d={d} />
            <Stars count={p.bestStars} size={n.role === 'branch' ? 16 : 20} blue={!!p.blueStar} />
          </button>
        )
      })}

      {plumeNode && (
        <div ref={plumeRef} className="map-plume" style={{ left: `${plumeNode.x}%`, top: plumeNode.y }}>
          <Plume size={58} mood="smile" talking={false} />
        </div>
      )}
    </div>
  )
}

/** Petits boutons d'île : pour aller directement sur une île de l'archipel. */
function IslandNav({ ids, onPick }: { ids: string[]; onPick: (id: string) => void }) {
  return (
    <nav className="island-nav" aria-label="Îles">
      <Btn label="l’île de Plume" onClick={() => onPick('home')}>
        <HouseEmblem />
      </Btn>
      {ISLANDS.filter((i) => ids.includes(i.id)).reverse().map((isl) => (
        <Btn key={isl.id} label={isl.name} onClick={() => onPick(isl.id)}>
          <isl.Emblem />
        </Btn>
      ))}
    </nav>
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
