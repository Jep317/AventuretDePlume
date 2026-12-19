import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import type { Go } from '../App'
import { Btn, GemCounter } from '../components/ui'
import { BackIcon } from '../components/Icons'
import { Plume, type Mood } from '../components/Plume'
import { COMPANIONS, COMPANION_BY_ID, type CompanionId } from '../data/companions'
import { sayText, stopSpeaking } from '../audio/voice'
import { sfx } from '../audio/sfx'
import { getState, setHouseLast, setState, spendHeart, useSave } from '../state/store'
import { HouseShop } from '../house/Shop'
import { decoOf, type FurnitureId } from '../house/catalog'
import { HouseBack, HouseFront, SwingRopes } from '../house/art'

/**
 * La maison des compagnons (récompense des exercices).
 * Maison en coupe : jardin, rez-de-chaussée, étage. À chaque ouverture, chaque
 * compagnon prend une nouvelle place avec son activité animée. Toucher = une phrase
 * (gratuit) ; nourrir / balle / câlin / action spéciale = 1 cœur.
 */

type Activity = 'sleep' | 'read' | 'blocks' | 'window' | 'sofa' | 'fire' | 'snack' | 'cook' | 'swing' | 'water' | 'bubbles' | 'pond'

interface Spot {
  id: Activity
  /** Pied du compagnon, dans le repère de la maison (1100 × 1110). */
  x: number
  y: number
  floor: 'up' | 'down' | 'garden'
  label: string
  /** Ce que dit le compagnon quand on le touche. */
  me: string
  mood?: Mood
}

const SPOTS: Spot[] = [
  { id: 'sleep', x: 462, y: 556, floor: 'up', label: 'fait la sieste', me: 'Chut… je fais une petite sieste.', mood: 'joy' },
  { id: 'read', x: 625, y: 552, floor: 'up', label: 'lit un livre', me: 'Je lis une histoire passionnante !', mood: 'smile' },
  { id: 'blocks', x: 840, y: 556, floor: 'up', label: 'construit une tour', me: 'Je construis une très haute tour !', mood: 'smile' },
  { id: 'window', x: 1030, y: 556, floor: 'up', label: 'regarde par la fenêtre', me: 'Je regarde les oiseaux par la fenêtre.' },
  { id: 'sofa', x: 452, y: 798, floor: 'down', label: 'boit un chocolat chaud', me: 'Je bois un bon chocolat chaud.', mood: 'smile' },
  { id: 'fire', x: 572, y: 826, floor: 'down', label: 'se chauffe près du feu', me: 'Je me réchauffe près du feu.', mood: 'smile' },
  { id: 'snack', x: 850, y: 804, floor: 'down', label: 'goûte', me: 'C’est l’heure du goûter !', mood: 'smile' },
  { id: 'cook', x: 968, y: 826, floor: 'down', label: 'fait la cuisine', me: 'Je prépare une bonne soupe.' },
  { id: 'swing', x: 250, y: 772, floor: 'garden', label: 'fait de la balançoire', me: 'Youpi, la balançoire !', mood: 'joy' },
  { id: 'water', x: 300, y: 1080, floor: 'garden', label: 'arrose les fleurs', me: 'J’arrose les fleurs du jardin.' },
  { id: 'bubbles', x: 540, y: 1080, floor: 'garden', label: 'fait des bulles', me: 'Regarde mes bulles !', mood: 'smile' },
  { id: 'pond', x: 700, y: 1080, floor: 'garden', label: 'regarde les poissons', me: 'Je regarde les poissons du bassin.' },
]
const SPOT_BY_ID = Object.fromEntries(SPOTS.map((s) => [s.id, s])) as Record<Activity, Spot>

/** Ce que chaque compagnon aime : places plus probables, nourriture, jeu, action spéciale. */
const LIKES: Record<CompanionId, { prefer: Activity[]; food: string; foodWord: string; ball: string; special: { icon: string; label: string; line: string } }> = {
  owl: {
    prefer: ['read', 'window'],
    food: '🍰',
    foodWord: 'Une part de gâteau aux noix, miam !',
    ball: 'Je l’attrape au vol !',
    special: { icon: '📖', label: 'Lire une histoire', line: 'Il était une fois une petite chouette qui adorait les mots.' },
  },
  dragon: {
    prefer: ['fire', 'cook'],
    food: '🫑',
    foodWord: 'Des poivrons ! C’est mon régal.',
    ball: 'Hop, un coup de queue !',
    special: { icon: '🔥', label: 'Souffler une flamme', line: 'Fffff ! Une toute petite flamme, pour réchauffer la maison.' },
  },
  robot: {
    prefer: ['blocks', 'window'],
    food: '🛢️',
    foodWord: 'Un peu d’huile… Je brille comme un sou neuf !',
    ball: 'Balle détectée. Attrapée !',
    special: { icon: '🔋', label: 'Se recharger', line: 'Recharge en cours… Batterie pleine ! Bip bip !' },
  },
  dino: {
    prefer: ['water', 'snack'],
    food: '🌿',
    foodWord: 'Des fougères toutes fraîches, merci !',
    ball: 'Je la pousse avec mes cornes !',
    special: { icon: '🥕', label: 'Creuser au potager', line: 'Regarde ce que j’ai trouvé : une carotte géante !' },
  },
  fox: {
    prefer: ['pond', 'swing'],
    food: '🍎',
    foodWord: 'Une pomme bien croquante, merci !',
    ball: 'Je saute très haut !',
    special: { icon: '🐚', label: 'Chercher un trésor', line: 'J’ai creusé… et j’ai trouvé un joli coquillage !' },
  },
}

type ActionKind = 'feed' | 'ball' | 'hug' | 'special'
interface Doing {
  kind: ActionKind
  key: number
}

/** Aperçu (build avec VITE_HOUSE_PREVIEW) : tous les compagnons, des cœurs, boutons d'essai. */
const PREVIEW = !!import.meta.env.VITE_HOUSE_PREVIEW

/** Tire une place pour chaque compagnon : jamais la même que la fois d'avant, préférences, nuit. */
function shuffle(who: CompanionId[], last: Partial<Record<CompanionId, Activity>>, night: boolean): Record<string, Activity> {
  const free = new Set<Activity>(SPOTS.map((s) => s.id))
  const out: Record<string, Activity> = {}
  const order = [...who].sort(() => Math.random() - 0.5)
  for (const c of order) {
    const cands = [...free].filter((a) => a !== last[c])
    const weight = (a: Activity) => {
      let w = 1
      if (LIKES[c].prefer.includes(a)) w *= 3
      if (night) {
        if (a === 'sleep') w *= 5
        else if (SPOT_BY_ID[a].floor === 'up') w *= 2
        else if (SPOT_BY_ID[a].floor === 'garden') w *= 0.1
      }
      return w
    }
    const total = cands.reduce((t, a) => t + weight(a), 0)
    let r = Math.random() * total
    let pick = cands[0]
    for (const a of cands) {
      r -= weight(a)
      if (r <= 0) {
        pick = a
        break
      }
    }
    out[c] = pick
    free.delete(pick)
  }
  return out
}

const SIZE = 120
const H = SIZE * 1.15

export function HouseScreen({ go }: { go: Go }) {
  const owned = useSave((s) => s.companions)
  const hearts = useSave((s) => s.hearts)
  const who = PREVIEW ? COMPANIONS.map((c) => c.id) : owned
  useEffect(() => {
    if (PREVIEW && getState().hearts < 10) setState((s) => ({ ...s, hearts: 10, gems: Math.max(s.gems, 300) }))
  }, [])
  const [night, setNight] = useState(() => {
    const h = new Date().getHours()
    return h >= 19 || h < 7
  })
  const [visit, setVisit] = useState(0)
  const places = useMemo(() => {
    const last = getState().houseLast as Partial<Record<CompanionId, Activity>>
    return shuffle(who, last, night)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visit, night])
  useEffect(() => setHouseLast(places), [places])
  const chosen = useSave((s) => s.houseChosen)
  const [shop, setShop] = useState(false)
  const [tryOn, setTry] = useState<{ f: FurnitureId; v: string } | null>(null)
  const deco = useMemo(() => decoOf(tryOn ? { ...chosen, [tryOn.f]: tryOn.v } : chosen), [chosen, tryOn])
  const toggleShop = () => {
    setShop((v) => !v)
    setTry(null)
    setSelected(null)
    if (!shop) sayText('Choisis ce que tu veux changer dans la maison.')
  }
  const [selected, setSelected] = useState<CompanionId | null>(null)
  const [doing, setDoing] = useState<Partial<Record<CompanionId, Doing>>>({})
  const timers = useRef<number[]>([])
  useEffect(() => () => timers.current.forEach((t) => clearTimeout(t)), [])

  useEffect(() => {
    sayText('Bienvenue dans la maison des compagnons ! Touche un compagnon pour lui parler.')
  }, [])

  const touch = (c: CompanionId) => {
    sfx('tap')
    setSelected(c)
    const comp = COMPANION_BY_ID[c]
    const spot = SPOT_BY_ID[places[c]]
    sayText(`Coucou, c’est ${comp.name} ! ${spot.me}`)
  }

  const act = (kind: ActionKind) => {
    if (!selected) return
    // Le câlin est gratuit (choix de Jérémie) ; les autres actions coûtent un cœur.
    if (kind !== 'hug' && !spendHeart()) {
      sayText('Tu n’as plus de cœurs. Pour en gagner, fais un exercice !')
      return
    }
    const c = selected
    sfx('tap')
    const key = Date.now()
    setDoing((d) => ({ ...d, [c]: { kind, key } }))
    const likes = LIKES[c]
    const line =
      kind === 'feed' ? likes.foodWord : kind === 'ball' ? likes.ball : kind === 'hug' ? 'Oh, un câlin ! Merci, ça fait du bien.' : likes.special.line
    stopSpeaking()
    timers.current.push(window.setTimeout(() => sayText(line), kind === 'feed' || kind === 'ball' ? 900 : 300))
    timers.current.push(
      window.setTimeout(() => {
        setDoing((d) => (d[c]?.key === key ? { ...d, [c]: undefined } : d))
      }, 4200),
    )
  }

  // Ordre de dessin : de haut en bas, pour que ceux du jardin passent devant.
  const drawn = [...who].sort((a, b) => SPOT_BY_ID[places[a]].y - SPOT_BY_ID[places[b]].y)
  const occupied = new Set(Object.values(places))

  return (
    <main className={`screen house-screen ${night ? 'is-night' : ''}`}>
      <header className="topbar">
        <Btn label="Retour à la carte" onClick={() => go({ name: 'map' })}>
          <BackIcon size={34} />
        </Btn>
        <div className={`house-hearts ${hearts ? '' : 'empty'}`} aria-label={`${hearts} cœurs`}>
          <span className="on">♥</span>
          <span className="house-hearts-n">{hearts}</span>
        </div>
        {shop && <GemCounter />}
        <Btn label={shop ? 'Fermer la boutique' : 'Décorer la maison'} variant={shop ? 'primary' : 'soft'} onClick={toggleShop}>
          <BrushIcon />
        </Btn>
      </header>

      <div className="house-wrap">
        <svg className="house" viewBox="0 0 1100 1110" role="img" aria-label="La maison des compagnons">
          <HouseBack deco={deco} night={night} swingFree={!occupied.has('swing')} fire={occupied.has('fire')} />
          {drawn.map((c) => {
            const a = places[c]
            const s = SPOT_BY_ID[a]
            const d = doing[c]
            const body = (
              <g
                className={`resident act-${a} ${d ? `doing doing-${d.kind}` : ''} ${selected === c ? 'is-selected' : ''}`}
                key={d?.key ?? 'idle'}
                onClick={() => touch(c)}
              >
                <g transform={`translate(${s.x - SIZE / 2} ${s.y - H})`}>
                  <g className="resident-body">
                    <Plume companion={c} size={SIZE} mood={d ? 'joy' : (s.mood ?? 'neutral')} />
                    {!d && <HandProp a={a} />}
                  </g>
                  {d && <ActionFx kind={d.kind} who={c} />}
                </g>
              </g>
            )
            return (
              <g key={c}>
                {a === 'swing' ? (
                  <g className="swinging">
                    <SwingRopes deco={deco} part="back" />
                    {body}
                    <SwingRopes deco={deco} part="front" />
                  </g>
                ) : (
                  body
                )}
                {!d && <SceneFx a={a} />}
              </g>
            )
          })}
          <HouseFront deco={deco} night={night} blocksFree={!occupied.has('blocks')} fire={occupied.has('fire')} />
        </svg>
      </div>

      {shop ? (
        <HouseShop deco={deco} onTry={setTry} />
      ) : (
      <div className="house-panel">
        {selected ? (
          <>
            <div className="house-who">
              <strong>{COMPANION_BY_ID[selected].name}</strong> {SPOT_BY_ID[places[selected]].label}
            </div>
            <div className="house-actions">
              <ActionBtn icon={LIKES[selected].food} label="Nourrir" onClick={() => act('feed')} off={hearts <= 0} />
              <ActionBtn icon="⚽" label="Jouer à la balle" onClick={() => act('ball')} off={hearts <= 0} />
              <ActionBtn icon="💗" label="Câlin" onClick={() => act('hug')} off={false} free />
              <ActionBtn icon={LIKES[selected].special.icon} label={LIKES[selected].special.label} onClick={() => act('special')} off={hearts <= 0} />
            </div>
          </>
        ) : (
          <div className="house-who">Touche un compagnon.</div>
        )}
      </div>
      )}

      {PREVIEW && <div className="house-proto">
        <span>Aperçu :</span>
        <button type="button" onClick={() => (setSelected(null), setDoing({}), setVisit((v) => v + 1))}>
          Nouvelle visite
        </button>
        <button type="button" onClick={() => setNight((n) => !n)}>
          {night ? 'Passer au jour' : 'Passer à la nuit'}
        </button>
        <button type="button" onClick={() => setState((s) => ({ ...s, hearts: 10 }))}>
          Remettre 10 cœurs
        </button>
      </div>}
    </main>
  )
}

const BrushIcon = () => (
  <svg viewBox="0 0 40 40" width="34" height="34" aria-hidden="true">
    <path d="M26 4 l10 10 l-14 14 l-10 -10 z" fill="#2FB3C2" />
    <path d="M22 28 l-10 -10 l-4 4 l10 10 z" fill="#9AA6B3" />
    <path d="M8 22 q-6 2 -4 10 q-2 4 -2 6 q8 0 12 -6 z" fill="#F28AB2" />
  </svg>
)

function ActionBtn({ icon, label, onClick, off, free }: { icon: string; label: string; onClick: () => void; off: boolean; free?: boolean }) {
  return (
    <button type="button" className={`house-act ${off ? 'is-off' : ''}`} onClick={onClick} aria-label={label} title={label}>
      <span className="house-act-icon">{icon}</span>
      <span className="house-act-cost">{free ? 'gratuit' : '♥ 1'}</span>
    </button>
  )
}

/* ─── Objets tenus (repère du compagnon 200 × 230) ─── */
function HandProp({ a }: { a: Activity }) {
  const inner = ((): ReactNode => {
    switch (a) {
      case 'sofa':
        return (
          <svg viewBox="0 0 200 230" width={SIZE} height={H} className="hand" overflow="visible">
            <g className="lift">
              <path d="M136 160 h30 v28 q0 8 -8 8 h-14 q-8 0 -8 -8 z" fill="#E8736B" />
              <path d="M166 166 q12 0 12 10 q0 10 -12 10" stroke="#E8736B" strokeWidth="5" fill="none" />
              <rect x="138" y="160" width="26" height="6" fill="#7A4A2A" />
              <g className="steam" stroke="#fff" strokeWidth="3" fill="none" opacity="0.8" strokeLinecap="round">
                <path d="M145 152 q-5 -8 0 -16" />
                <path d="M156 152 q5 -8 0 -16" />
              </g>
            </g>
          </svg>
        )
      case 'snack':
        return (
          <svg viewBox="0 0 200 230" width={SIZE} height={H} className="hand" overflow="visible">
            <g className="lift">
              <circle cx="152" cy="176" r="15" fill="#D9A15A" stroke="#B07A38" strokeWidth="3" />
              <circle cx="147" cy="171" r="2.5" fill="#6B3E1E" />
              <circle cx="157" cy="180" r="2.5" fill="#6B3E1E" />
              <circle cx="152" cy="168" r="2" fill="#6B3E1E" />
            </g>
          </svg>
        )
      case 'read':
        return (
          <svg viewBox="0 0 200 230" width={SIZE} height={H} className="hand" overflow="visible">
            <path d="M60 150 L100 160 L140 150 L140 196 L100 206 L60 196 Z" fill="#fff" stroke="#6B8CC7" strokeWidth="4" />
            <line x1="100" y1="160" x2="100" y2="206" stroke="#6B8CC7" strokeWidth="3" />
            <g stroke="#B8C4DA" strokeWidth="3">
              <line x1="70" y1="166" x2="92" y2="171" />
              <line x1="70" y1="176" x2="92" y2="181" />
              <line x1="108" y1="171" x2="130" y2="166" />
              <line x1="108" y1="181" x2="130" y2="176" />
            </g>
            <path className="page" d="M100 160 L140 150 L140 196 L100 206 Z" fill="#FFF8E6" stroke="#6B8CC7" strokeWidth="2" />
          </svg>
        )
      case 'water':
        return (
          <svg viewBox="0 0 200 230" width={SIZE} height={H} className="hand" overflow="visible">
            <g className="tilt">
              <path d="M30 170 h40 v34 h-40 z" fill="#5FAFD8" />
              <path d="M30 178 L4 160" stroke="#5FAFD8" strokeWidth="8" strokeLinecap="round" />
              <path d="M70 176 q14 0 14 12 q0 12 -14 12" stroke="#3E8BB5" strokeWidth="5" fill="none" />
            </g>
          </svg>
        )
      case 'bubbles':
        return (
          <svg viewBox="0 0 200 230" width={SIZE} height={H} className="hand" overflow="visible">
            <line x1="160" y1="190" x2="176" y2="140" stroke="#C78BD9" strokeWidth="5" strokeLinecap="round" />
            <circle cx="180" cy="128" r="12" fill="none" stroke="#C78BD9" strokeWidth="4" />
          </svg>
        )
      case 'blocks':
        return (
          <svg viewBox="0 0 200 230" width={SIZE} height={H} className="hand" overflow="visible">
            <g className="lift">
              <rect x="150" y="160" width="26" height="26" rx="4" fill="#F7C948" stroke="#D9A82E" strokeWidth="3" />
            </g>
          </svg>
        )
      default:
        return null
    }
  })()
  return inner ? <g className="hand-prop">{inner}</g> : null
}

/* ─── Effets autour d'une activité (repère de la maison) ─── */
function SceneFx({ a }: { a: Activity }) {
  const s = SPOT_BY_ID[a]
  switch (a) {
    case 'sleep':
      return (
        <g className="zzz" fontFamily="Andika, sans-serif" fontWeight="700" fill="#7A8BC7">
          <text x={s.x + 40} y={s.y - 120} fontSize="26">
            z
          </text>
          <text x={s.x + 40} y={s.y - 120} fontSize="34">
            z
          </text>
          <text x={s.x + 40} y={s.y - 120} fontSize="42">
            Z
          </text>
        </g>
      )
    case 'blocks':
      return (
        <g className="tower" transform="translate(900 556)">
          {['#EE6B6B', '#6FA8E8', '#7CC35A', '#F7C948'].map((c, i) => (
            <rect key={i} className={`cube c${i}`} x={-20} y={-36 * (i + 1)} width="36" height="36" rx="5" fill={c} stroke="rgba(0,0,0,.15)" strokeWidth="3" />
          ))}
        </g>
      )
    case 'window':
      return (
        <g clipPath="url(#win-clip)">
          <g className="bird">
            <path d="M0 0 q10 -10 20 0 q10 -10 20 0" stroke="#2D3047" strokeWidth="4" fill="none" strokeLinecap="round" />
          </g>
        </g>
      )
    case 'fire':
      return (
        <g className="flames" transform="translate(639 808)">
          <path className="f1" d="M-26 0 Q-30 -40 -8 -62 Q-6 -36 4 -30 Q10 -54 22 -66 Q34 -30 26 0 Z" fill="#F39C4A" />
          <path className="f2" d="M-14 0 Q-16 -26 0 -42 Q4 -22 14 -20 Q18 -12 14 0 Z" fill="#F7C948" />
        </g>
      )
    case 'cook':
      return (
        <g transform="translate(1035 694)">
          <g className="steam" stroke="#fff" strokeWidth="5" fill="none" opacity="0.85" strokeLinecap="round">
            <path d="M-14 -8 q-8 -14 0 -28" />
            <path d="M6 -10 q8 -14 0 -28" />
          </g>
          <g className="spoon">
            <line x1="0" y1="10" x2="-24" y2="-30" stroke="#B07A38" strokeWidth="6" strokeLinecap="round" />
          </g>
        </g>
      )
    case 'water':
      return (
        <g className="drops" fill="#5FAFD8">
          {[0, 1, 2].map((i) => (
            <ellipse key={i} className={`drop d${i}`} cx={s.x - 70 + i * 10} cy={s.y - 70} rx="4" ry="7" />
          ))}
        </g>
      )
    case 'bubbles':
      return (
        <g className="bubbles" fill="rgba(255,255,255,.35)" stroke="#9FD3EE" strokeWidth="3">
          {[0, 1, 2, 3].map((i) => (
            <circle key={i} className={`bub b${i}`} cx={s.x + 64 + i * 6} cy={s.y - 90} r={8 + (i % 3) * 4} />
          ))}
        </g>
      )
    case 'pond':
      return (
        <g className="fish" transform="translate(900 1000)">
          <g className="fish-jump">
            <path d="M0 0 q16 -12 32 0 q-16 12 -32 0 z M32 0 l12 -9 v18 z" fill="#F39C4A" />
          </g>
        </g>
      )
    default:
      return null
  }
}

/* ─── Effets des actions (repère du compagnon, un peu au-dessus) ─── */
function ActionFx({ kind, who }: { kind: ActionKind; who: CompanionId }) {
  const L = LIKES[who]
  switch (kind) {
    case 'feed':
      return (
        <text className="fx-food" x={SIZE / 2} y={H * 0.55} fontSize="40" textAnchor="middle">
          {L.food}
        </text>
      )
    case 'ball':
      return (
        <g className="fx-ball">
          <circle cx="0" cy="0" r="16" fill="#fff" stroke="#2D3047" strokeWidth="3" />
          <path d="M-6 -6 l6 -4 l6 4 l-2 7 h-8 z" fill="#2D3047" />
        </g>
      )
    case 'hug':
      return (
        <g className="fx-hearts" fill="#F28AB2" fontSize="30">
          {[0, 1, 2].map((i) => (
            <text key={i} className={`h h${i}`} x={SIZE / 2 - 30 + i * 30} y={H * 0.3}>
              ♥
            </text>
          ))}
        </g>
      )
    case 'special':
      return (
        <g className={`fx-special fx-${who}`}>
          {who === 'robot' ? (
            <g transform={`translate(${SIZE + 4} ${H * 0.3})`}>
              <rect x="0" y="0" width="22" height="44" rx="4" fill="#fff" stroke="#2D3047" strokeWidth="3" />
              <rect x="6" y="-6" width="10" height="6" fill="#2D3047" />
              <rect className="charge" x="3" y="3" width="16" height="38" fill="#7CC35A" />
            </g>
          ) : (
            [0, 1, 2].map((i) => (
              <text key={i} className={`sp sp${i}`} x={SIZE / 2 - 34 + i * 34} y={H * 0.25} fontSize="34" textAnchor="middle">
                {L.special.icon}
              </text>
            ))
          )}
        </g>
      )
  }
}

