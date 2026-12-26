import { useEffect, useMemo, useRef, useState } from 'react'
import type { Dictee } from '../engine/types'
import type { Go } from '../App'
import { line, say, sayParts, sayText } from '../audio/voice'
import { cry } from '../audio/sfx'
import type { CompanionId } from '../data/companions'
import { Btn, FullscreenBtn, GemCounter, Overlay, PlumeSays, RepeatBtn, StarCounter, Stars } from '../components/ui'
import { BackIcon, CheckIcon, ChestIcon, CrossIcon, GearIcon, HangerIcon } from '../components/Icons'
import { chooseCompanion, markIntroSeen, progressOf, useSave } from '../state/store'
import { ChestModal } from './ChestModal'
import { Plume } from '../components/Plume'
import { DIALOGUES } from '../data/dialogues'
import type { Portrait } from '../trois/portraits'
import { layoutArchipelago, type MapLayout } from '../map/layout'
import { ISLANDS, islandOf } from '../map/islands'
import { HomeIsland, HouseEmblem } from '../map/HomeIsland'
import { LECTURE_ACTIVITIES, NodeSymbol, activitySpeech, kindOf, toLayout } from '../map/activities'
import { IslandGround, reliefPossible } from '../map/IslandGround'
import { useAtlas, usePetitEcran } from '../map/atlas'
import { THEMES, type PlanIle } from '../trois/ile'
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
/** Un bond de Plume le long du chemin, sur la carte en relief (ms). */
const STEP = 420

/**
 * La carte : les îles sont côte à côte, chacune avec son propre chemin (pas de trajet entre elles).
 * Sur téléphone, une seule grande mer qu'on glisse et qu'on pince (map/atlas.ts) ; sur grand écran, la page défile.
 */
export function MapScreen({ go }: { go: Go }) {
  const saved = useSave((s) => s.dictees)
  const dictees = useMemo(() => [...saved, ...LECTURE_ACTIVITIES], [saved])
  const save = useSave((s) => s)
  const pending = useSave((s) => s.pendingChests)
  const [text, setText] = useState('')
  const [chest, setChest] = useState(false)
  /** Le compagnon touché devant la maison, qui demande s'il prend la place de l'autre. */
  const [ami, setAmi] = useState<CompanionId | null>(null)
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

  const petit = usePetitEcran()
  const cadreRef = useRef<HTMLDivElement>(null)
  const mondeRef = useRef<HTMLDivElement>(null)
  /** Le milieu de cet élément, dans le repère de la carte. */
  const placeDe = (sel: string): [number, number] | null => {
    const M = mondeRef.current
    const el = M?.querySelector<HTMLElement>(sel)
    if (!M || !el) return null
    const a = M.getBoundingClientRect()
    const b = el.getBoundingClientRect()
    const z = a.width / M.offsetWidth || 1
    return [(b.left + b.width / 2 - a.left) / z, (b.top + b.height / 2 - a.top) / z]
  }
  const { api: atlas, deLoin } = useAtlas(petit, cadreRef, mondeRef, () => placeDe(`[data-id="${current}"]`))

  // Montre l'île et l'activité en cours.
  useEffect(() => {
    if (petit) return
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

  const askFriend = (id: CompanionId) => {
    setAmi(id)
    sayParts([...(cry(id) ? [{ pause: 550 }] : []), { text: line('companionAsk') }])
  }
  const answerFriend = (yes: boolean) => {
    if (yes && ami) chooseCompanion(ami)
    setAmi(null)
    setText(say(yes ? 'companionSwitch' : 'companionKeep'))
  }

  const showIsland = (id: string) => {
    if (petit) {
      const p = placeDe(id === 'home' ? '.home-house' : `[data-island="${id}"] [data-id="${current}"], [data-island="${id}"] .map-sign`)
      const enCours = id !== 'home' && !!mondeRef.current?.querySelector(`[data-island="${id}"] [data-id="${current}"]`)
      // Le panneau est tout en bas de l'île : on vise les premières étapes, juste au-dessus.
      if (p) atlas.current?.aller(p[0], p[1] + (enCours ? 0 : id === 'home' ? 120 : -130))
    }
    const row = rowRef.current
    const col = row?.querySelector<HTMLElement>(`[data-island="${id}"]`)
    if (id === 'home') {
      const home = document.querySelector<HTMLElement>('[data-island="home"]')
      if (home && !petit) window.scrollTo({ top: home.getBoundingClientRect().top + window.scrollY - 120, behavior: 'smooth' })
      setText(sayText('Voici l’île de Plume, avec la maison des compagnons !' + (save.companions.length > 1 ? ' Touche un ami devant la maison pour changer de mascotte.' : '')))
      return
    }
    const m = maps.find((x) => x.isl.id === id)
    const def = islandOf(id)
    if (row && col && !petit) {
      row.scrollTo({ left: col.offsetLeft - (row.clientWidth - col.clientWidth) / 2, behavior: 'smooth' })
      const top = col.getBoundingClientRect().top + window.scrollY
      window.scrollTo({ top: top - 120, behavior: 'smooth' })
    }
    setText(sayText(m?.L.islands[0]?.empty && def.soon ? def.soon : def.welcome))
  }

  return (
    <main className={`screen map-screen ${petit ? 'atlas' : ''}`}>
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

      <PlumeSays key={petit ? text : ""} mood="smile" text={text} size={110} />

      <div className={`map ${reliefPossible() ? 'sea' : ''} ${petit && deLoin ? 'far' : ''}`} ref={cadreRef}>
        {reliefPossible() && <Sky />}
        <div className="map-world" ref={mondeRef}>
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
          <HomeIsland onOpen={() => go({ name: 'house' })} onFriend={askFriend} />
        </div>
        </div>
      </div>
      <IslandNav ids={maps.map((m) => m.isl.id)} onPick={showIsland} />
      {petit ? (
        <div className="map-arrows">
          <Btn
            label={deLoin ? 'Revenir près de moi' : 'Voir toute la carte'}
            variant="primary"
            onClick={() => {
              const p = placeDe(`[data-id="${current}"]`)
              if (!deLoin) atlas.current?.loin()
              else if (p) atlas.current?.aller(p[0], p[1])
            }}
          >
            {deLoin ? <ZoomIcon plus /> : <ZoomIcon />}
          </Btn>
        </div>
      ) : (
        <MapArrows />
      )}
      {chest && <ChestModal onClose={() => setChest(false)} />}
      {ami && (
        <Overlay onClose={() => answerFriend(false)}>
          <div className="confirm-buy friend-ask">
            <Plume companion={ami} mood="joy" size={150} />
            <div className="friend-ask-side">
              <p>
                {DIALOGUES.companionAsk[0]} <RepeatBtn size="sm" />
              </p>
              <div className="overlay-actions">
                <Btn label="Non" onClick={() => answerFriend(false)} size="lg">
                  <CrossIcon size={36} /> Non
                </Btn>
                <Btn label="Oui" onClick={() => answerFriend(true)} variant="ok" size="lg">
                  <CheckIcon size={36} /> Oui
                </Btn>
              </div>
            </div>
          </div>
        </Overlay>
      )}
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
  const puppet = useRef<Portrait | null>(null)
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
  const relief = reliefPossible()
  // Le plan de l'île en relief : les places calculées, en px.
  const plan = useMemo<PlanIle | null>(() => {
    if (!relief || !W || !L.islands[0]) return null
    const isl = L.islands[0]
    const X = (x: number) => (x / 100) * W
    return {
      W, H: L.height, top: isl.top, bottom: isl.bottom, graine: seedOf(isl.id), theme: THEMES[isl.id] ?? THEMES.dictees,
      plats: [...L.nodes.map((n) => ({ x: X(n.x), y: n.y, r: n.role === 'branch' ? 40 : 50, socle: true })), { x: X(isl.sign.x), y: isl.sign.y, r: 34 }],
      chemins: L.paths.map((p) => ({ pts: p.pts.map(([a, b]): [number, number] => [X(a), b]), petit: p.kind === 'branch' })),
      scenes: scenery.scenes.map((c) => ({ x: X(c.x), y: c.y, i: c.i })),
      lisiere: border,
      montagne: isl.empty ? undefined : { x: X(isl.decor[0].x), y: isl.decor[0].y },
    }
  }, [relief, W, L, scenery, border])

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
    el.classList.add('flying')
    const land = () => {
      flying.current = false
      setPlumeAt(id)
      onOpen(id)
    }
    if (relief && puppet.current?.acteur) {
      hopAlong(el, puppet.current, wayBetween(L, plumeNode.id, id), W, land)
      return
    }
    const midTop = Math.min(to.y, plumeNode.y) - 40
    const anim = el.animate(
      [
        { left: `${plumeNode.x}%`, top: `${plumeNode.y}px` },
        { left: `${(plumeNode.x + to.x) / 2}%`, top: `${midTop}px`, offset: 0.5 },
        { left: `${to.x}%`, top: `${to.y}px` },
      ],
      { duration: HOP, easing: 'ease-in-out', fill: 'forwards' },
    )
    anim.onfinish = land
  }

  if (!isl) return null
  const s = seedOf(isl.id)
  return (
    <div className={`map-inner ${relief ? 'relief' : ''}`} data-island={isl.id} ref={innerRef} style={{ height: L.height }}>
      <IslandGround id={isl.id} plan={plan}>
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
      </IslandGround>
      <button type="button" className="map-sign" style={{ left: `${isl.sign.x}%`, top: isl.sign.y }} aria-label={def.name} onClick={onSign}>
        <def.Emblem />
        <span className="map-name">{def.name}</span>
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
          <Plume size={relief ? 92 : 58} mood="smile" talking={false} handle={puppet} />
        </div>
      )}
    </div>
  )
}

/** Loupe : + s'approcher, − voir tout. */
function ZoomIcon({ plus }: { plus?: boolean }) {
  return (
    <svg viewBox="0 0 40 40" width="38" height="38" fill="none" stroke="#fff" strokeWidth="4.5" strokeLinecap="round" aria-hidden="true">
      <circle cx="17" cy="17" r="11.5" />
      <path d={`M26 26 L35 35 M12 17 h10${plus ? ' M17 12 v10' : ''}`} />
    </svg>
  )
}

/** Des nuages (et leur ombre) passent au-dessus de la mer et des îles. */
function Sky() {
  return (
    <div className="map-sky" aria-hidden="true">
      {[0, 1, 2, 3].map((i) => (
        <svg key={i} viewBox="0 0 240 150" className="map-cloud" style={{ top: `${6 + i * 25}%`, animationDuration: `${95 + i * 23}s`, animationDelay: `${-20 - i * 37}s`, width: 150 + (i % 2) * 60 }}>
          <defs>
            <radialGradient id="nuage" cx="0.4" cy="0.25" r="0.8">
              <stop offset="0.35" stopColor="#ffffff" />
              <stop offset="1" stopColor="#d6e6f2" />
            </radialGradient>
          </defs>
          <g fill="#1f4a63" opacity="0.1" transform="translate(26 62)">
            <ellipse cx="100" cy="56" rx="78" ry="18" />
            <ellipse cx="90" cy="42" rx="44" ry="20" />
          </g>
          <g fill="url(#nuage)" opacity="0.93">
            <circle cx="62" cy="52" r="26" />
            <circle cx="98" cy="36" r="34" />
            <circle cx="138" cy="48" r="28" />
            <circle cx="166" cy="60" r="18" />
            <rect x="36" y="46" width="148" height="32" rx="16" />
          </g>
        </svg>
      ))}
    </div>
  )
}

/** Le chemin de Plume entre deux étapes : quelques points de passage (x en %, y en px), trois bonds au plus. */
function wayBetween(L: MapLayout, from: string, to: string): [number, number][] {
  const a = L.nodes.find((n) => n.id === from)!
  const b = L.nodes.find((n) => n.id === to)!
  // étapes voisines : on suit le chemin dessiné ; sinon, tout droit, en grands bonds
  for (const p of L.paths) {
    const at = (n: { x: number; y: number }) => p.pts.findIndex(([x, y]) => Math.abs(x - n.x) < 0.5 && Math.abs(y - n.y) < 1)
    const i = at(a)
    const j = at(b)
    if (i < 0 || j < 0 || Math.abs(j - i) > 21) continue
    const mid = p.pts[Math.round((i + j) / 2)]
    return [[a.x, a.y], [mid[0], mid[1]], [b.x, b.y]]
  }
  return [[a.x, a.y], [(a.x * 2 + b.x) / 3, (a.y * 2 + b.y) / 3], [(a.x + b.x * 2) / 3, (a.y + b.y * 2) / 3], [b.x, b.y]]
}

/** Plume bondit de point en point, tournée vers où elle va, puis `done`. */
function hopAlong(el: HTMLElement, puppet: Portrait, way: [number, number][], W: number, done: () => void) {
  let k = 0
  const next = () => {
    if (k >= way.length - 1) {
      puppet.tour = 0
      puppet.jouer('saute')
      setTimeout(done, 650)
      return
    }
    const [x0, y0] = way[k]
    const [x1, y1] = way[++k]
    puppet.jouer('bond', Math.atan2(((x1 - x0) / 100) * W, (y1 - y0) * 1.3))
    const up = 34 + Math.hypot(((x1 - x0) / 100) * W, y1 - y0) * 0.18
    const n = 10
    const frames = Array.from({ length: n + 1 }, (_, i) => {
      const u = i / n
      return { left: `${x0 + (x1 - x0) * u}%`, top: `${y0 + (y1 - y0) * u - 4 * up * u * (1 - u)}px` }
    })
    const a = el.animate(frames, { duration: STEP, fill: 'forwards' })
    a.onfinish = next
  }
  next()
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
