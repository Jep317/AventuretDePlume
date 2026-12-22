import { useEffect, useMemo, useRef, useState } from 'react'
import { Raycaster, Vector2, Vector3 } from 'three'
import type { Go } from '../App'
import { sfx } from '../audio/sfx'
import { sayText, stopSpeaking, useSpeaking } from '../audio/voice'
import { BackIcon } from '../components/Icons'
import { Btn, GemCounter } from '../components/ui'
import { COMPANIONS, COMPANION_BY_ID, baseColor, type CompanionId } from '../data/companions'
import { decoOf, type FurnitureId } from '../house/catalog'
import { HERE, LIKES, PLANTS, PLANT_ICON, PREVIEW, SPOT_BY_ID, shuffle, type Activity } from '../house/life'
import { HouseShop } from '../house/Shop'
import { addPhoto, getState, harvest, plantSeed, setHouseLast, setState, spendHeart, startHouseVisit, useSave } from '../state/store'
import { CACHETTES, Jeux } from '../trois/maison/actions'
import { Theatre, TOUR, type Vue } from '../trois/maison/theatre'
import { ActionBtn, BrushIcon, HouseScreen } from './HouseScreen'

/**
 * La maison des compagnons en 3D : on se promène d'une pièce à l'autre, et chaque action est une petite scène de
 * dessin animé (src/trois/maison). Mêmes cœurs, mêmes activités, même sauvegarde que l'écran dessiné, qui reste le
 * repli si la 3D n'est pas possible.
 */
const PIECES: Record<Vue, { icon: string; name: string }> = {
  tout: { icon: '🏡', name: 'Toute la maison' },
  chambre: { icon: '🛏️', name: 'La chambre' },
  jeux: { icon: '🧸', name: 'La salle de jeux' },
  cuisine: { icon: '🍳', name: 'La cuisine' },
  salon: { icon: '🛋️', name: 'Le salon' },
  arbre: { icon: '🌳', name: 'La balançoire' },
  jardin: { icon: '🌷', name: 'Le jardin' },
  potager: { icon: '🥕', name: 'Le potager magique' },
}
const PIECE_DE: Record<FurnitureId, Vue> = {
  walls: 'tout', roof: 'tout', tree: 'arbre', swing: 'arbre', pond: 'jardin', bed: 'chambre', armchair: 'chambre', 'wp-bedroom': 'chambre',
  'wp-playroom': 'jeux', sofa: 'salon', fireplace: 'salon', 'wp-living': 'salon', table: 'cuisine', stove: 'cuisine', 'wp-kitchen': 'cuisine',
}
const CACHE_OU: Record<string, string> = {
  sofa: 'derrière le canapé', armchair: 'derrière le fauteuil', tree: 'derrière l’arbre', chest: 'dans le coffre à jouets', bush: 'dans le buisson', bed: 'sous la couette',
}
/** Quand la scène est devenue une farce, la phrase suit. */
const ICI: Partial<Record<Activity, string>> = {
  read: 'Et le petit dragon trouva enfin… Aïe, mon nez !',
  cook: 'Mmm, cette soupe est… Oh là là, ça pique !',
  water: 'Tiens, il n’y a plus d’eau ? Je regarde…',
}
const GATEAU = [
  { icon: '🥣', label: 'Verser la farine', next: 'Maintenant, mélange bien !' },
  { icon: '🥄', label: 'Mélanger', next: 'Parfait ! Mets le gâteau au four.' },
  { icon: '🔥', label: 'Enfourner', next: '' },
]

export function House3D({ go }: { go: Go }) {
  const [failed, setFailed] = useState(false)
  return failed ? <HouseScreen go={go} /> : <House go={go} onFail={() => setFailed(true)} />
}

function House({ go, onFail }: { go: Go; onFail: () => void }) {
  const owned = useSave((s) => s.companions)
  const hearts = useSave((s) => s.hearts)
  const garden = useSave((s) => s.garden)
  const visits = useSave((s) => s.houseVisits)
  const photos = useSave((s) => s.photos)
  const chosen = useSave((s) => s.houseChosen)
  const speaking = useSpeaking()
  const [who] = useState<CompanionId[]>(() => (PREVIEW ? COMPANIONS.map((c) => c.id) : owned))
  const [night, setNight] = useState(() => {
    const h = new Date().getHours()
    return h >= 19 || h < 7
  })
  const [visit, setVisit] = useState(0)
  const places = useMemo(() => {
    return shuffle(who, getState().houseLast as Partial<Record<CompanionId, Activity>>, night)
    // eslint-disable-next-line react-hooks/exhaustive-deps -- une nouvelle visite, ou la nuit qui tombe
  }, [visit, night])
  const [tryOn, setTry] = useState<{ f: FurnitureId; v: string } | null>(null)
  const deco = useMemo(() => decoOf(tryOn ? { ...chosen, [tryOn.f]: tryOn.v } : chosen), [chosen, tryOn])
  const [panel, setPanel] = useState<'play' | 'shop' | 'album'>('play')
  const [view, setView] = useState<Vue>('tout')
  const [selected, setSelected] = useState<CompanionId | null>(null)
  const [playing, setPlaying] = useState(false)
  const [baking, setBaking] = useState<number | null>(null)
  const [hide, setHide] = useState<{ who: CompanionId; spot: string; tries: number } | null>(null)
  const [flash, setFlash] = useState(0)
  const [ready, setReady] = useState(0)
  const box = useRef<HTMLDivElement>(null)
  const stage = useRef<{ T: Theatre; J: Jeux } | null>(null)
  const grown = garden ? Math.min(4, 1 + visits - garden.planted) : 0

  useEffect(() => {
    if (PREVIEW && getState().hearts < 10) setState((s) => ({ ...s, hearts: 20, gems: Math.max(s.gems, 300) }))
    sayText('Bienvenue dans la maison des compagnons ! Touche un compagnon, ou une pièce pour y entrer.')
  }, [])
  useEffect(() => {
    startHouseVisit()
  }, [visit])
  useEffect(() => setHouseLast(places), [places])

  // Le théâtre : créé une fois, les compagnons entrent l'un après l'autre.
  const latest = useRef({ places, deco, night })
  useEffect(() => {
    latest.current = { places, deco, night }
  })
  useEffect(() => {
    const canvas = document.createElement('canvas')
    box.current!.prepend(canvas)
    let T: Theatre
    try {
      T = new Theatre(canvas, latest.current.deco, latest.current.night)
    } catch {
      canvas.remove()
      onFail()
      return
    }
    stage.current = { T, J: new Jeux(T) }
    if (import.meta.env.DEV) (window as unknown as { __maison: unknown }).__maison = stage.current
    const size = new ResizeObserver(() => T.dimension())
    size.observe(canvas)
    let gone = false
    void (async () => {
      const s = getState()
      for (const c of who) {
        try {
          await T.entrer(c, s.colorOf[c] ?? baseColor(c), c === s.companion ? s.equipped : (s.outfits[c] ?? []))
        } catch {
          if (!gone && T.habitants.size === 0) return onFail()
          continue
        }
        if (gone) return
        T.installer(c, latest.current.places[c])
        setReady((n) => n + 1)
      }
      if (!gone) setReady(who.length)
    })()
    return () => {
      gone = true
      size.disconnect()
      T.detruire()
      canvas.remove()
      stage.current = null
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- une seule fois
  }, [])

  useEffect(() => {
    const T = stage.current?.T
    for (const [c, a] of Object.entries(places)) T?.installer(c as CompanionId, a)
  }, [places])
  useEffect(() => stage.current?.T.decor.regler(night), [night])
  useEffect(() => stage.current?.T.meubler(deco), [deco])
  useEffect(() => stage.current?.T.decor.pousser(grown, garden?.kind ?? ''), [grown, garden?.kind])
  useEffect(() => {
    const a = selected && stage.current?.T.habitants.get(selected)?.a
    if (a) a.parle = speaking
  }, [speaking, selected])

  const busy = playing || !!hide || baking !== null || ready < who.length

  const pay = () => {
    if (spendHeart()) return true
    sayText('Tu n’as plus de cœurs. Pour en gagner, fais un exercice !')
    return false
  }
  /** La caméra va dans une pièce ; avec un compagnon choisi, tout près de lui. */
  const look = (v: Vue, c: CompanionId | null = null) => {
    const T = stage.current?.T
    if (!T) return
    T.voir(v)
    setView(v)
    const h = c && T.habitants.get(c)
    if (h) T.approcherActeur(h.a, 2.7, 2.0)
  }
  const roomOf = (c: CompanionId): Vue => stage.current?.T.habitants.get(c)?.lieu?.vue ?? 'tout'

  const goRoom = (v: Vue) => {
    if (playing || baking !== null) return
    sfx('tap')
    setSelected(null)
    look(v)
    if (!hide) sayText(`${PIECES[v].name}.`)
  }
  const step = (d: number) => goRoom(TOUR[(TOUR.indexOf(view) + d + TOUR.length) % TOUR.length])

  /** Joue une scène, puis rend la caméra là où elle était. */
  const play = async (f: (J: Jeux) => Promise<unknown>, back: () => void) => {
    const s = stage.current
    if (!s) return
    setPlaying(true)
    try {
      await f(s.J)
    } finally {
      if (stage.current === s) {
        back()
        setPlaying(false)
      }
    }
  }

  const touch = (c: CompanionId) => {
    if (busy) return
    sfx('tap')
    setSelected(c)
    setPanel('play')
    setTry(null)
    look(roomOf(c), c)
    sayText(`Coucou, c’est ${COMPANION_BY_ID[c].name} ! ${SPOT_BY_ID[places[c]].me}`)
  }

  const act = (kind: 'feed' | 'ball' | 'hug' | 'special' | 'here') => {
    const c = selected
    if (!c || busy) return
    // Le câlin est gratuit (choix de Jérémie) ; les autres actions coûtent un cœur.
    if (kind !== 'hug' && !pay()) return
    sfx('tap')
    stopSpeaking()
    const L = LIKES[c]
    const a = places[c]
    const say = { feed: L.foodWord, ball: L.ball, hug: 'Oh, un câlin ! Merci, ça fait du bien.', special: L.special.line, here: ICI[a] ?? HERE[a].line }[kind]
    window.setTimeout(() => sayText(say), kind === 'here' ? 100 : 900)
    void play((J) => ({ feed: () => J.nourrir(c), ball: () => J.balle(c), hug: () => J.calin(c), special: () => J.special(c), here: () => J.ici(c) })[kind](), () => look(roomOf(c), c))
  }

  const doGarden = () => {
    if (busy) return
    const before = grown
    if (!garden) {
      if (!pay()) return
      const p = PLANTS[Math.floor(Math.random() * PLANTS.length)]
      sayText('Tu plantes une graine magique ! Elle va grandir un peu à chacune de tes visites.')
      void play((J) => J.potager(1, p.kind, 0), () => (plantSeed(p.kind), look(view)))
    } else if (grown < 4) {
      sayText(grown === 1 ? 'La graine dort encore. Reviens à ta prochaine visite !' : 'Ça pousse ! Encore un peu de patience, reviens à ta prochaine visite.')
      void play((J) => J.potager(grown, garden.kind, before), () => look(view))
    } else {
      const p = PLANTS.find((x) => x.kind === garden.kind) ?? PLANTS[0]
      window.setTimeout(() => sayText(`Bravo ! Tu as récolté ${p.name} ! Tu peux planter une nouvelle graine.`), 3600)
      void play((J) => J.potager(4, garden.kind, 4), () => (harvest(), look(view)))
    }
  }

  const startCake = () => {
    if (busy || !pay()) return
    setSelected(null)
    setBaking(0)
    sayText('Faisons un gâteau ! D’abord, verse la farine.')
    void play((J) => J.gateauDebut(), () => {})
  }
  const bake = () => {
    if (playing || baking === null) return
    sfx('tap')
    const n = baking
    void play(async (J) => {
      await J.gateau(n)
      if (n < 2) {
        sayText(GATEAU[n].next)
        setBaking(n + 1)
        return
      }
      sayText('Le gâteau est prêt ! Tout le monde vient goûter. Miam !')
      await J.gateauFin()
      setBaking(null)
      look('tout')
    }, () => {})
  }

  const startHide = () => {
    if (busy || !pay()) return
    const c = who[Math.floor(Math.random() * who.length)]
    const spots = Object.keys(CACHETTES)
    const spot = spots[Math.floor(Math.random() * spots.length)]
    setSelected(null)
    setView('tout')
    sayText(`${COMPANION_BY_ID[c].name} va se cacher ! Trouve où. Regarde bien, un petit bout dépasse…`)
    void play((J) => J.cacher(c, spot), () => setHide({ who: c, spot, tries: 0 }))
  }
  const search = (x: number, y: number) => {
    const T = stage.current?.T
    if (!hide || !T || playing) return
    // la cachette la plus proche du doigt, si on touche vraiment à côté
    let best = '', d = 1e9
    for (const [id, k] of Object.entries(CACHETTES)) {
      const p = T.ecran(new Vector3(...k.touche)), q = T.ecran(new Vector3(k.touche[0], k.touche[1] + 0.62, k.touche[2]))
      const r = Math.hypot(p.x - x, p.y - y) / Math.max(38, Math.hypot(p.x - q.x, p.y - q.y))
      if (r < 1 && r < d) {
        d = r
        best = id
      }
    }
    if (!best) return
    if (best === hide.spot) {
      sfx('success')
      const h = hide
      setHide(null)
      const e = COMPANION_BY_ID[h.who].g === 'f' ? 'e' : ''
      sayText(`Bravo, tu m’as trouvé${e} ! J’étais ${CACHE_OU[best]}.`)
      void play((J) => J.trouver(), () => look('tout'))
    } else {
      sfx('error')
      setHide({ ...hide, tries: hide.tries + 1 })
      sayText(hide.tries >= 1 ? 'Pas ici… Entre dans les pièces, et cherche un petit bout qui bouge !' : 'Pas ici ! Cherche encore.')
    }
  }

  const startParty = () => {
    if (busy || !pay()) return
    setSelected(null)
    sfx('fanfare')
    sayText('C’est la fête ! Tout le monde danse !')
    void play((J) => J.fete(), () => look('tout'))
  }
  const takePhoto = () => {
    if (busy || !pay()) return
    setSelected(null)
    sayText('Tout le monde en place… Souriez !')
    void play(
      (J) =>
        J.photo(() => {
          setFlash((f) => f + 1)
          addPhoto({ t: Date.now(), places, night, deco: { ...chosen } })
        }),
      () => {
        look('tout')
        sayText('La photo est rangée dans ton album.')
      },
    )
  }

  const setPanelTo = (p: 'shop' | 'album') => {
    if (busy) return
    const open = panel !== p
    setPanel(open ? p : 'play')
    setTry(null)
    setSelected(null)
    look('tout')
    if (open && p === 'shop') sayText('Choisis ce que tu veux changer dans la maison.')
    if (open && p === 'album') sayText(photos.length ? 'Voici ton album de photos.' : 'Ton album est vide. Prends une photo de groupe !')
  }

  /** Toucher l'image : un compagnon, une cachette, ou la pièce où l'on veut entrer. */
  const onTap = (e: React.PointerEvent) => {
    const T = stage.current?.T
    if (!T || playing || baking !== null) return
    const r = T.canvas.getBoundingClientRect()
    const x = e.clientX - r.left, y = e.clientY - r.top
    if (hide) return search(x, y)
    const c = T.toucher(x, y)
    if (c) return touch(c)
    if (selected) {
      sfx('tap')
      setSelected(null)
      look(view)
    } else if (view === 'tout') {
      const ray = new Raycaster()
      ray.setFromCamera(new Vector2((x / r.width) * 2 - 1, 1 - (y / r.height) * 2), T.camera)
      const { origin: o, direction: d } = ray.ray
      const at = (t: number) => o.clone().addScaledVector(d, t)
      const p = at(-o.z / d.z)
      const sol = d.y < 0 ? at(-o.y / d.y) : null
      if (sol && sol.z > 1.2) goRoom(sol.x > 3.7 ? 'potager' : sol.x < -3.9 ? 'arbre' : 'jardin')
      else if (Math.abs(p.x) < 3.45 && p.y < 4.15) goRoom(p.y > 2.05 ? (p.x < 0 ? 'chambre' : 'jeux') : p.x < 0 ? 'salon' : 'cuisine')
      else if (p.x < -3.45) goRoom('arbre')
      else if (p.x > 3.45 && p.y < 2) goRoom('potager')
    }
  }

  const nav = !playing && baking === null
  return (
    <main className={`screen house-screen house-3d ${night ? 'is-night' : ''}`}>
      <header className="topbar">
        <Btn label="Retour à la carte" onClick={() => go({ name: 'map' })}>
          <BackIcon size={34} />
        </Btn>
        <div className={`house-hearts ${hearts ? '' : 'empty'}`} aria-label={`${hearts} cœurs`}>
          <span className="on">♥</span>
          <span className="house-hearts-n">{hearts}</span>
        </div>
        {panel === 'shop' && <GemCounter />}
        <Btn label={panel === 'album' ? 'Fermer l’album' : 'Album photo'} variant={panel === 'album' ? 'primary' : 'soft'} onClick={() => setPanelTo('album')}>
          <span className="emoji-ico">📒</span>
        </Btn>
        <Btn label={panel === 'shop' ? 'Fermer la boutique' : 'Décorer la maison'} variant={panel === 'shop' ? 'primary' : 'soft'} onClick={() => setPanelTo('shop')}>
          <BrushIcon />
        </Btn>
      </header>

      <div className={`house-wrap house-stage ${panel}`} ref={box} onPointerUp={onTap} role="img" aria-label={`La maison des compagnons : ${PIECES[view].name}`}>
        {ready < who.length && <div className="stage-wait">Les compagnons arrivent… {ready} / {who.length}</div>}
        {flash > 0 && <div className="photo-flash" key={flash} />}
      </div>
      <nav className={`house-rooms ${nav ? '' : 'is-off'}`} aria-label="Les pièces">
        <button type="button" className="room-arrow" onClick={() => step(-1)} aria-label="Pièce d’avant">‹</button>
        {TOUR.map((v) => (
          <button key={v} type="button" className={`room ${v === view ? 'is-on' : ''}`} onClick={() => goRoom(v)} aria-label={PIECES[v].name} title={PIECES[v].name}>
            {PIECES[v].icon}
          </button>
        ))}
        <button type="button" className="room-arrow" onClick={() => step(1)} aria-label="Pièce d’après">›</button>
      </nav>

      {panel === 'shop' ? (
        <HouseShop deco={deco} onTry={setTry} onFocus={(f) => look(PIECE_DE[f])} />
      ) : panel === 'album' ? (
        <Album who={who} print={(p, l, h) => {
          const s = stage.current
          if (!s) return null
          s.T.meubler(decoOf(p.deco))
          s.T.decor.regler(p.night)
          const u = s.J.tirage(who.filter((c) => p.places[c]), l, h)
          s.T.meubler(deco)
          s.T.decor.regler(night)
          return u
        }} />
      ) : (
        <div className={`house-panel ${playing ? 'is-playing' : ''}`}>
          {baking !== null ? (
            <div className="house-actions">
              <button type="button" className="house-act big" onClick={bake} aria-label={GATEAU[baking].label}>
                <span className="house-act-icon">{GATEAU[baking].icon}</span>
                <span className="house-act-cost">{baking + 1} / 3</span>
              </button>
            </div>
          ) : hide ? (
            <div className="house-who">Trouve {COMPANION_BY_ID[hide.who].name} !</div>
          ) : selected ? (
            <>
              <div className="house-who house-who-row">
                <button type="button" className="house-all" onClick={() => goRoom('tout')} aria-label="Revenir à tout le monde">
                  <span aria-hidden="true">←</span> Tout le monde
                </button>
                <span>
                  <strong>{COMPANION_BY_ID[selected].name}</strong> {SPOT_BY_ID[places[selected]].label}
                </span>
              </div>
              <div className="house-actions">
                <ActionBtn icon={HERE[places[selected]].icon} label={HERE[places[selected]].label} onClick={() => act('here')} off={hearts <= 0} />
                <ActionBtn icon={LIKES[selected].food} label="Nourrir" onClick={() => act('feed')} off={hearts <= 0} />
                <ActionBtn icon="⚽" label="Jouer à la balle" onClick={() => act('ball')} off={hearts <= 0} />
                <ActionBtn icon="💗" label="Câlin" onClick={() => act('hug')} off={false} free />
                <ActionBtn icon={LIKES[selected].special.icon} label={LIKES[selected].special.label} onClick={() => act('special')} off={hearts <= 0} />
              </div>
            </>
          ) : (
            <>
              <div className="house-who">Touche un compagnon ou une pièce, ou choisis une activité.</div>
              <div className="house-actions">
                <ActionBtn
                  icon={!garden ? '🌱' : grown < 4 ? '🌿' : (PLANT_ICON[garden.kind] ?? '🌻')}
                  label={!garden ? 'Planter une graine' : grown < 4 ? 'Voir le jardin' : 'Récolter'}
                  onClick={doGarden}
                  off={!garden && hearts <= 0}
                  free={!!garden}
                />
                <ActionBtn icon="🎂" label="Faire un gâteau" onClick={startCake} off={hearts <= 0} />
                <ActionBtn icon="🙈" label="Cache-cache" onClick={startHide} off={hearts <= 0} />
                <ActionBtn icon="🎉" label="Faire la fête" onClick={startParty} off={hearts <= 0} />
                <ActionBtn icon="📷" label="Photo de groupe" onClick={takePhoto} off={hearts <= 0} />
              </div>
            </>
          )}
        </div>
      )}

      {PREVIEW && (
        <div className="house-proto">
          <span>Aperçu :</span>
          <button type="button" disabled={busy} onClick={() => (setSelected(null), look('tout'), setVisit((v) => v + 1))}>
            Nouvelle visite
          </button>
          <button type="button" disabled={busy} onClick={() => (setSelected(null), look('tout'), setNight((n) => !n))}>
            {night ? 'Passer au jour' : 'Passer à la nuit'}
          </button>
          <button type="button" onClick={() => setState((s) => ({ ...s, hearts: 20 }))}>
            Remettre 20 cœurs
          </button>
        </div>
      )}
    </main>
  )
}

type Photo = ReturnType<typeof getState>['photos'][number]
/** Les photos ne gardent que qui, quand et le décor : on les retire dans la maison 3D, une par image. */
function Album({ who, print }: { who: CompanionId[]; print: (p: Photo, l: number, h: number) => string | null }) {
  const photos = useSave((s) => s.photos)
  const [done, setDone] = useState<Record<number, string>>({})
  const make = useRef(print)
  useEffect(() => {
    make.current = print
  })
  const next = [...photos].reverse().find((p) => !done[p.t])
  useEffect(() => {
    if (!next) return
    const id = window.setTimeout(() => {
      const u = make.current(next, 480, 340)
      if (u) setDone((d) => ({ ...d, [next.t]: u }))
    }, 60)
    return () => clearTimeout(id)
  }, [next])
  if (!photos.length || !who.length)
    return (
      <div className="house-panel">
        <div className="house-who">Ton album est vide. Prends une photo de groupe avec 📷 !</div>
      </div>
    )
  return (
    <div className="house-album">
      {[...photos].reverse().map((p) => (
        <figure key={p.t} className="album-photo">
          {done[p.t] ? <img src={done[p.t]} alt="Photo de groupe" /> : <div className="album-wait" />}
          <figcaption>{new Date(p.t).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })}</figcaption>
        </figure>
      ))}
    </div>
  )
}
