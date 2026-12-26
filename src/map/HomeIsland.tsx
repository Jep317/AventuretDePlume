import { Plume } from '../components/Plume'
import { useSave } from '../state/store'
import { COMPANION_BY_ID, type CompanionId } from '../data/companions'
import { decoOf } from '../house/catalog'
import { Tree, Bush } from './scenes'
import { LAYERS, islandShape, seedOf } from './scenery'
import { useEffect, useMemo, useRef, useState } from 'react'
import { DALLES, PAS, detour, maisonDeLaCarte } from '../trois/maison/dehors'
import { THEMES, type PlanIle } from '../trois/ile'
import { IslandGround, reliefPossible } from './IslandGround'
import { EN_LIGNE } from '../enLigne'
import { sayText } from '../audio/voice'
import { AdventureDock, AdventureIntro, PAS_ENCORE, type DockState } from './AdventureDock'

/**
 * Build du prologue jouable (VITE_PROLOGUE_3D = adresse de la page 3D) : le bateau est là (1re fois), sans la barre
 * « Maquette » ni la fenêtre aux répliques non relues ; toucher le bateau ouvre le prologue en 3D.
 */
const PROLOGUE_3D: string | undefined = import.meta.env.VITE_PROLOGUE_3D

/** Hauteur de l'île de Plume sur la carte (px). */
const HOME_H = 860
const TOP = 40
/** Bas de la terre : la maquette ajoute de la mer sous l'île pour le ponton et le bateau. */
const BOTTOM = 620

/** Petite maison vue de face, emblème et dessin de l'île de Plume. */
export const HouseEmblem = ({ size = 44 }: { size?: number }) => (
  <svg viewBox="0 0 44 44" width={size} height={size} aria-hidden="true">
    <path d="M6 20 L22 6 L38 20 Z" fill="#D9603A" />
    <rect x="10" y="19" width="24" height="19" rx="2" fill="#FCEBCF" />
    <rect x="19" y="27" width="7" height="11" rx="3" fill="#C98F55" />
    <path d="M14 26 h3 v3 h-3 z" fill="#2FB3C2" />
    <path d="M31 25 c-2 -3 -6 -1 -4 2 l4 4 l4 -4 c2 -3 -2 -5 -4 -2 z" fill="#F0628F" />
  </svg>
)

function HouseFacade({ roof, dark }: { roof: string; dark: string }) {
  return (
    <svg viewBox="0 0 240 230" width="240" height="230" aria-hidden="true">
      <ellipse cx="120" cy="222" rx="110" ry="9" fill="#2D3047" opacity="0.08" />
      <rect x="166" y="34" width="24" height="44" fill="#BBA894" />
      <rect x="162" y="28" width="32" height="9" rx="3" fill="#9E8C78" />
      <circle cx="184" cy="16" r="8" fill="#fff" opacity="0.8" />
      <circle cx="194" cy="4" r="6" fill="#fff" opacity="0.6" />
      <rect x="34" y="96" width="172" height="124" rx="4" fill="#FCEBCF" />
      <rect x="34" y="210" width="172" height="12" fill="#BBA894" />
      <path d="M18 104 L120 22 L222 104 Z" fill={roof} />
      <path d="M14 106 L120 18 L226 106" stroke={dark} strokeWidth="9" fill="none" strokeLinejoin="round" strokeLinecap="round" />
      <circle cx="120" cy="72" r="15" fill="#F4ECDD" />
      <circle cx="120" cy="72" r="11" fill="#BFE6F3" />
      {/* fenêtres avec volets */}
      {[58, 146].map((x) => (
        <g key={x}>
          <rect x={x - 10} y="118" width="10" height="34" fill="#2FB3C2" />
          <rect x={x + 36} y="118" width="10" height="34" fill="#2FB3C2" />
          <rect x={x} y="118" width="36" height="34" fill="#BFE6F3" stroke="#F4ECDD" strokeWidth="4" />
          <path d={`M${x + 18} 118 v34 M${x} 135 h36`} stroke="#F4ECDD" strokeWidth="3" />
          <rect x={x - 4} y="154" width="44" height="7" rx="3" fill="#E07A4E" />
          <circle cx={x + 6} cy="152" r="4" fill="#F28AB2" />
          <circle cx={x + 18} cy="151" r="4" fill="#F7C948" />
          <circle cx={x + 30} cy="152" r="4" fill="#B79CF0" />
        </g>
      ))}
      {/* porte */}
      <path d="M102 220 V176 q0 -18 18 -18 q18 0 18 18 V220 z" fill="#C98F55" />
      <circle cx="130" cy="192" r="3" fill="#F7C948" />
      <path d="M114 172 c-3 -4 -9 -1 -6 3 l6 6 l6 -6 c3 -4 -3 -7 -6 -3 z" fill="#F0628F" />
      {/* marche */}
      <rect x="96" y="218" width="48" height="6" rx="3" fill="#E8DFCF" />
    </svg>
  )
}

/** Les compagnons qui attendent devant la maison : en toucher un propose de jouer avec lui. */
function Friends({ who, size, onPick }: { who: CompanionId[]; size: number; onPick: (id: CompanionId) => void }) {
  if (!who.length) return null
  return (
    <div className={`home-friends ${who.length > 5 ? 'many' : ''}`}>
      {who.map((c) => (
        <button key={c} type="button" className="home-friend" data-friend={c} aria-label={`Changer de mascotte : ${COMPANION_BY_ID[c].name}`} onClick={() => onPick(c)}>
          <Plume companion={c} size={size} mood="smile" talking={false} />
        </button>
      ))}
    </div>
  )
}

/** L'île de Plume : la maison des compagnons. Toucher la maison l'ouvre ; toucher un compagnon, devant, propose d'en changer. */
export function HomeIsland({ onOpen, onFriend }: { onOpen: () => void; onFriend: (id: CompanionId) => void }) {
  const hearts = useSave((s) => s.hearts)
  const chosen = useSave((s) => s.houseChosen)
  const deco = useMemo(() => decoOf(chosen), [chosen])
  const roof = deco.roof.color
  const garden = useSave((s) => s.garden)
  const visits = useSave((s) => s.houseVisits)
  const pousse = garden ? Math.min(4, 1 + visits - garden.planted) : 0
  // l'île n'est repeinte que si le dehors de la maison a changé
  const cle = [...(['walls', 'roof', 'tree', 'swing', 'pond'] as const).map((f) => `${deco[f].model.id}:${deco[f].color.id}`), pousse, garden?.kind].join(',')
  const owned = useSave((s) => s.companions)
  const current = useSave((s) => s.companion)
  const s = seedOf('home')
  // Le compagnon choisi se promène déjà sur la carte : on ne le montre pas une 2e fois ici.
  const shown = owned.filter((c) => c !== current)
  const reussie = useSave((s) => Object.values(s.progress).some((p) => p.bestStars > 0))
  const [dock, setDock] = useState<DockState>(EN_LIGNE && !reussie ? 'avant' : 'premiere')
  const [intro, setIntro] = useState(false)
  const relief = reliefPossible()
  const box = useRef<HTMLDivElement>(null)
  const [W, setW] = useState(0)
  useEffect(() => {
    const el = box.current
    if (!el) return
    const ro = new ResizeObserver(() => setW(Math.round(el.clientWidth)))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  const plan = useMemo<PlanIle | null>(() => {
    if (!relief || !W) return null
    // les dalles du jardin continuent jusqu'au ponton, au même pas
    const k = Math.min(38, W * 0.065), y0 = 312, pas = PAS * k * Math.SQRT1_2
    const path: [number, number][] = []
    for (let i = DALLES, y = y0 + (1.5 + i * PAS) * k * Math.SQRT1_2; y < 582; i++, y += pas) path.push([W / 2 + detour(i) * k - 66 * Math.min(1, (i - DALLES) / 11) ** 1.6, y])
    return {
      W, H: HOME_H, top: TOP, bottom: BOTTOM, graine: s, theme: THEMES.home,
      plats: [{ x: W / 2, y: 490, r: 70 }, { x: W * 0.82, y: 70, r: 34 }],
      chemins: [{ pts: path, petit: false, dalles: true }],
      scenes: [],
      lisiere: [], montagne: { x: W * 0.2, y: 120 },
      maison: { x: W / 2, y: y0, k, cle, faire: () => maisonDeLaCarte(deco, pousse, garden?.kind) },
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `cle` résume deco, pousse et garden
  }, [relief, W, s, cle])
  const ouvrir = () => {
    if (PROLOGUE_3D && dock !== 'avant') return location.assign(PROLOGUE_3D)
    if (dock === 'avant') sayText(PAS_ENCORE)
    setIntro(true)
  }
  const ponton = (
    <>
      <AdventureDock state={dock} onOpen={ouvrir} />
      {intro && <AdventureIntro state={dock} onClose={() => setIntro(false)} />}
      {!PROLOGUE_3D && <div className="dock-maquette">
        <b>Maquette</b>
        {(
          [
            ['avant', 'Avant'],
            ['premiere', '1re fois'],
            ['ensuite', 'Ensuite'],
            ['courrier', 'Courrier'],
          ] as const
        ).map(([k, t]) => (
          <button key={k} type="button" className={dock === k ? 'on' : ''} onClick={() => setDock(k)}>
            {t}
          </button>
        ))}
      </div>}
    </>
  )
  const terre = (
    <svg className="map-bg" viewBox={`0 0 100 ${HOME_H}`} preserveAspectRatio="none" aria-hidden="true">
      <path d={islandShape(TOP, BOTTOM, LAYERS.lagoon, s, 30)} className="map-lagoon" />
      <path d={islandShape(TOP, BOTTOM, LAYERS.shore, s, 10)} fill="#F3E3BC" />
      <path d={islandShape(TOP, BOTTOM, LAYERS.ridge, s)} fill="#B4D99A" />
      <path d={islandShape(TOP, BOTTOM, LAYERS.land, s, -6)} fill="#C9E8B4" />
    </svg>
  )
  if (relief)
    return (
      <div className="map-inner home-island relief" data-island="home" ref={box} style={{ height: HOME_H }}>
        <IslandGround id="home" plan={plan}>
          {terre}
          <div className="home-decor" style={{ left: '50%', top: 350, transform: 'translate(-50%, -100%)' }}>
            <HouseFacade roof={roof.main} dark={roof.dark} />
          </div>
        </IslandGround>
        <button type="button" className="home-house" onClick={onOpen} aria-label="La maison des compagnons">
          <span className={`home-hearts ${hearts ? '' : 'empty'}`}>
            <span>♥</span> {hearts}
          </span>
        </button>
        <Friends who={shown} size={88} onPick={onFriend} />
        <div className="home-sign" aria-hidden="true">
          <HouseEmblem size={38} />
          <span className="map-name">l’île de Plume</span>
        </div>
        {ponton}
      </div>
    )
  return (
    <div className="map-inner home-island" data-island="home" style={{ height: HOME_H }}>
      {terre}
      <div className="home-decor" style={{ left: '20%', top: 130 }}>
        <svg viewBox="0 0 120 150" width="110" height="138" aria-hidden="true">
          <Tree x={60} y={140} k={2.2} fruit="#EE5A5A" />
        </svg>
      </div>
      <div className="home-decor" style={{ left: '82%', top: 380 }}>
        <svg viewBox="0 0 120 90" width="100" height="75" aria-hidden="true">
          <Bush x={60} y={80} k={2} flower="#F28AB2" />
        </svg>
      </div>
      <button type="button" className="home-house" onClick={onOpen} aria-label="La maison des compagnons">
        <HouseFacade roof={roof.main} dark={roof.dark} />
        <span className={`home-hearts ${hearts ? '' : 'empty'}`}>
          <span>♥</span> {hearts}
        </span>
      </button>
      <Friends who={shown} size={shown.length > 3 ? 44 : 54} onPick={onFriend} />
      <div className="home-sign" aria-hidden="true">
        <HouseEmblem size={38} />
      </div>
      {ponton}
    </div>
  )
}
