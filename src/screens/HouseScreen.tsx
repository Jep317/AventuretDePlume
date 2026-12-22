import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import type { Go } from '../App'
import { Btn, Confetti, GemCounter } from '../components/ui'
import { BackIcon } from '../components/Icons'
import { Plume, type Mood } from '../components/Plume'
import { COMPANIONS, COMPANION_BY_ID, type CompanionId } from '../data/companions'
import { sayText, stopSpeaking } from '../audio/voice'
import { sfx } from '../audio/sfx'
import { addPhoto, getState, harvest, plantSeed, setHouseLast, setState, spendHeart, startHouseVisit, useSave } from '../state/store'
import { HouseShop } from '../house/Shop'
import { decoOf, type Deco, type FurnitureId } from '../house/catalog'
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
  robin: {
    prefer: ['window', 'swing'],
    food: '🫐',
    foodWord: 'Des baies toutes rondes, cui cui, merci !',
    ball: 'Je la renvoie d’un coup d’aile !',
    special: { icon: '🎵', label: 'Chanter une chanson', line: 'Cui cui cui ! Je te chante ma plus jolie chanson.' },
  },
  rabbit: {
    prefer: ['water', 'snack'],
    food: '🥕',
    foodWord: 'Une carotte bien croquante, mon régal !',
    ball: 'Je bondis pour l’attraper !',
    special: { icon: '🐾', label: 'Faire de grands bonds', line: 'Boing, boing ! Regarde comme je saute haut !' },
  },
  unicorn: {
    prefer: ['bubbles', 'pond'],
    food: '🍓',
    foodWord: 'Des fraises sucrées, merci !',
    ball: 'Je la fais rebondir avec ma corne !',
    special: { icon: '🌈', label: 'Faire un arc-en-ciel', line: 'Et hop, des paillettes… et voilà un arc-en-ciel !' },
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

/** Action selon l'endroit (1 cœur) : elle relance l'animation de la place, en plus fort. */
const HERE: Record<Activity, { icon: string; label: string; line: string }> = {
  sleep: { icon: '🌙', label: 'Border', line: 'Merci… bonne nuit. Fais de beaux rêves !' },
  read: { icon: '📖', label: 'Tourner la page', line: 'Et le petit dragon trouva enfin le trésor caché sous la lune.' },
  blocks: { icon: '🧱', label: 'Construire plus haut', line: 'Encore un cube… Regarde comme elle est haute !' },
  window: { icon: '👋', label: 'Faire coucou', line: 'Coucou les oiseaux ! Ils me répondent, tu as vu ?' },
  sofa: { icon: '☕', label: 'Resservir du chocolat', line: 'Encore un peu de chocolat chaud ? Oh oui, merci !' },
  fire: { icon: '🪵', label: 'Ajouter une bûche', line: 'Le feu crépite ! Il fait bien chaud maintenant.' },
  snack: { icon: '🍪', label: 'Donner un biscuit', line: 'Un biscuit au chocolat ! Mon préféré.' },
  cook: { icon: '🥄', label: 'Goûter la soupe', line: 'Mmm… il manque juste une pincée de sel. Parfait !' },
  swing: { icon: '🤲', label: 'Pousser la balançoire', line: 'Plus haut, plus haut ! Youpi, je vole !' },
  water: { icon: '💧', label: 'Arroser encore', line: 'Les fleurs ont bien bu, regarde comme elles se redressent !' },
  bubbles: { icon: '🫧', label: 'Une bulle géante', line: 'Oh, une bulle énorme ! Elle s’envole jusqu’au toit.' },
  pond: { icon: '🐟', label: 'Nourrir les poissons', line: 'Petits poissons, venez manger ! Ils sautent de joie !' },
}

/** Cachettes du cache-cache : où toucher, où dépasse un petit bout du compagnon. */
const HIDES = [
  { id: 'sofa', x: 455, y: 760, peek: [520, 700], label: 'derrière le canapé' },
  { id: 'curtain', x: 600, y: 380, peek: [552, 396], label: 'derrière le rideau' },
  { id: 'tree', x: 135, y: 620, peek: [100, 560], label: 'derrière l’arbre' },
  { id: 'chest', x: 1000, y: 520, peek: [1030, 496], label: 'dans le coffre à jouets' },
  { id: 'bush', x: 1030, y: 855, peek: [1070, 834], label: 'dans le buisson' },
  { id: 'bed', x: 470, y: 525, peek: [546, 500], label: 'sous la couette' },
]

const PLANTS = [
  { kind: 'tournesol', name: 'un tournesol géant' },
  { kind: 'citrouille', name: 'une citrouille énorme' },
  { kind: 'fraisier', name: 'des fraises toutes rouges' },
  { kind: 'arc', name: 'une fleur arc-en-ciel' },
]

interface SceneProps {
  who: CompanionId[]
  places: Record<string, Activity>
  deco: Deco
  night: boolean
  doing?: Partial<Record<CompanionId, Doing>>
  selected?: CompanionId | null
  onTouch?: (c: CompanionId) => void
  /** Toucher la maison en dehors des compagnons. */
  onBackground?: () => void
  /** Animation renforcée d'une place (action selon l'endroit). */
  boost?: { a: Activity; key: number } | null
  hidden?: CompanionId | null
  party?: boolean
  cake?: boolean
  gardenStage?: number
  gardenKind?: string
  still?: boolean
  children?: ReactNode
}

/** La maison et ses habitants. Sert aussi aux photos de l'album (`still` : sans animation). */
function HouseScene({ who, places, deco, night, doing = {}, selected, onTouch, onBackground, boost, hidden, party, cake, gardenStage = 0, gardenKind, still, children }: SceneProps) {
  const drawn = who.filter((c) => places[c] && c !== hidden).sort((a, b) => SPOT_BY_ID[places[a]].y - SPOT_BY_ID[places[b]].y)
  const occupied = new Set(drawn.map((c) => places[c]))
  return (
    <svg
      className={`house ${still ? 'still' : ''} ${party ? 'party' : ''} ${boost ? `boost-${boost.a}` : ''}`}
      viewBox="0 0 1100 1110"
      role="img"
      aria-label="La maison des compagnons"
      onClick={onBackground ? (e) => !(e.target as Element).closest('.resident') && onBackground() : undefined}
    >
      <HouseBack deco={deco} night={night} swingFree={!occupied.has('swing')} fire={occupied.has('fire')} />
      <GardenPlot stage={gardenStage} kind={gardenKind} />
      {drawn.map((c) => {
        const a = places[c]
        const s = SPOT_BY_ID[a]
        const d = doing[c]
        const body = (
          <g
            className={`resident who-${c} act-${a} ${d ? `doing doing-${d.kind}` : ''} ${selected === c ? 'is-selected' : ''}`}
            key={d?.key ?? 'idle'}
            onClick={onTouch ? () => onTouch(c) : undefined}
          >
            <g transform={`translate(${s.x - SIZE / 2} ${s.y - H})`}>
              <g className="resident-body">
                <Plume companion={c} size={SIZE} mood={d?.kind === 'ball' ? 'smile' : d || party ? 'joy' : (s.mood ?? 'neutral')} talking={false} />
                {!d && !party && <HandProp a={a} />}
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
      {cake && <Cake />}
      {boost && <BoostFx a={boost.a} />}
      {party && <PartyFx />}
      {children}
    </svg>
  )
}

export function HouseScreen({ go }: { go: Go }) {
  const owned = useSave((s) => s.companions)
  const hearts = useSave((s) => s.hearts)
  const colorOf = useSave((s) => s.colorOf)
  const garden = useSave((s) => s.garden)
  const visits = useSave((s) => s.houseVisits)
  const photos = useSave((s) => s.photos)
  const who = PREVIEW ? COMPANIONS.map((c) => c.id) : owned
  useEffect(() => {
    if (PREVIEW && getState().hearts < 10) setState((s) => ({ ...s, hearts: 20, gems: Math.max(s.gems, 300) }))
  }, [])
  const [night, setNight] = useState(() => {
    const h = new Date().getHours()
    return h >= 19 || h < 7
  })
  const [visit, setVisit] = useState(0)
  useEffect(() => {
    startHouseVisit()
  }, [visit])
  const places = useMemo(() => {
    const last = getState().houseLast as Partial<Record<CompanionId, Activity>>
    return shuffle(who, last, night)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visit, night])
  useEffect(() => setHouseLast(places), [places])
  const chosen = useSave((s) => s.houseChosen)
  const [panel, setPanel] = useState<'play' | 'shop' | 'album'>('play')
  const [tryOn, setTry] = useState<{ f: FurnitureId; v: string } | null>(null)
  const deco = useMemo(() => decoOf(tryOn ? { ...chosen, [tryOn.f]: tryOn.v } : chosen), [chosen, tryOn])
  const [selected, setSelected] = useState<CompanionId | null>(null)
  const [doing, setDoing] = useState<Partial<Record<CompanionId, Doing>>>({})
  const [boost, setBoost] = useState<{ a: Activity; key: number } | null>(null)
  const [party, setParty] = useState(false)
  const [cake, setCake] = useState(false)
  const [baking, setBaking] = useState(false)
  const [hide, setHide] = useState<{ who: CompanionId; spot: string; tries: number; found: boolean } | null>(null)
  const [wrong, setWrong] = useState<string | null>(null)
  const [flash, setFlash] = useState(0)
  const timers = useRef<number[]>([])
  const later = (fn: () => void, ms: number) => timers.current.push(window.setTimeout(fn, ms))
  useEffect(() => () => timers.current.forEach((t) => clearTimeout(t)), [])

  useEffect(() => {
    sayText('Bienvenue dans la maison des compagnons ! Touche un compagnon pour lui parler.')
  }, [])

  const busy = !!hide || baking || party
  const stage = garden ? Math.min(4, 1 + visits - garden.planted) : 0

  const pay = () => {
    if (spendHeart()) return true
    sayText('Tu n’as plus de cœurs. Pour en gagner, fais un exercice !')
    return false
  }

  const setPanelTo = (p: 'play' | 'shop' | 'album') => {
    setPanel((cur) => (cur === p ? 'play' : p))
    setTry(null)
    setSelected(null)
    if (p === 'shop' && panel !== 'shop') sayText('Choisis ce que tu veux changer dans la maison.')
    if (p === 'album' && panel !== 'album') sayText(photos.length ? 'Voici ton album de photos.' : 'Ton album est vide. Prends une photo de groupe !')
  }

  const touch = (c: CompanionId) => {
    if (busy) return
    sfx('tap')
    setSelected(c)
    setPanel('play')
    sayText(`Coucou, c’est ${COMPANION_BY_ID[c].name} ! ${SPOT_BY_ID[places[c]].me}`)
  }

  /** Revenir aux activités pour tout le monde (bouton, ou toucher la maison hors des compagnons). */
  const backToAll = () => {
    if (!selected || busy) return
    sfx('tap')
    setSelected(null)
  }

  const act = (kind: ActionKind) => {
    if (!selected) return
    // Le câlin est gratuit (choix de Jérémie) ; les autres actions coûtent un cœur.
    if (kind !== 'hug' && !pay()) return
    const c = selected
    sfx('tap')
    const key = Date.now()
    setDoing((d) => ({ ...d, [c]: { kind, key } }))
    const likes = LIKES[c]
    const line =
      kind === 'feed' ? likes.foodWord : kind === 'ball' ? likes.ball : kind === 'hug' ? 'Oh, un câlin ! Merci, ça fait du bien.' : likes.special.line
    stopSpeaking()
    later(() => sayText(line), kind === 'feed' || kind === 'ball' ? 900 : 300)
    later(() => setDoing((d) => (d[c]?.key === key ? { ...d, [c]: undefined } : d)), 4200)
  }

  const actHere = () => {
    if (!selected || !pay()) return
    const a = places[selected]
    sfx('success')
    setBoost({ a, key: Date.now() })
    stopSpeaking()
    sayText(HERE[a].line)
    later(() => setBoost(null), 5000)
  }

  const doGarden = () => {
    if (busy) return
    if (!garden) {
      if (!pay()) return
      const p = PLANTS[Math.floor(Math.random() * PLANTS.length)]
      plantSeed(p.kind)
      sfx('success')
      sayText('Tu as planté une graine magique ! Elle va grandir un peu à chacune de tes visites.')
    } else if (stage < 4) {
      sayText(stage === 1 ? 'La graine dort encore. Reviens à ta prochaine visite !' : 'Ça pousse ! Encore un peu de patience, reviens à ta prochaine visite.')
    } else {
      const p = PLANTS.find((x) => x.kind === garden.kind) ?? PLANTS[0]
      sfx('chest')
      setParty(true)
      later(() => setParty(false), 2600)
      sayText(`Bravo ! Tu as récolté ${p.name} ! Tu peux planter une nouvelle graine.`)
      harvest()
    }
  }

  const startCake = () => {
    if (busy || cake || !pay()) return
    setSelected(null)
    setBaking(true)
    sayText('Faisons un gâteau ! D’abord, verse la farine.')
  }
  const cakeDone = () => {
    setBaking(false)
    setCake(true)
    sfx('fanfare')
    const k = Date.now()
    setDoing(Object.fromEntries(who.map((c) => [c, { kind: 'feed' as const, key: k }])))
    sayText('Le gâteau est prêt ! Tout le monde vient goûter. Miam !')
    later(() => setDoing({}), 4200)
  }

  const startHide = () => {
    if (busy || !pay()) return
    const c = who[Math.floor(Math.random() * who.length)]
    const spot = HIDES[Math.floor(Math.random() * HIDES.length)].id
    setSelected(null)
    setHide({ who: c, spot, tries: 0, found: false })
    sayText(`${COMPANION_BY_ID[c].name} s’est caché${COMPANION_BY_ID[c].g === 'f' ? 'e' : ''} ! Trouve où. Regarde bien, un petit bout dépasse…`)
  }
  const look = (id: string) => {
    if (!hide || hide.found) return
    if (id === hide.spot) {
      sfx('success')
      setHide({ ...hide, found: true })
      sayText(`Bravo, tu m’as trouvé${COMPANION_BY_ID[hide.who].g === 'f' ? 'e' : ''} ! J’étais ${HIDES.find((h) => h.id === id)!.label}.`)
      later(() => setHide(null), 3200)
    } else {
      sfx('error')
      setWrong(id)
      later(() => setWrong(null), 600)
      setHide({ ...hide, tries: hide.tries + 1 })
      sayText(hide.tries >= 1 ? 'Pas ici… Cherche un petit bout de couleur qui dépasse !' : 'Pas ici ! Cherche encore.')
    }
  }

  const startParty = () => {
    if (busy || !pay()) return
    setSelected(null)
    setParty(true)
    sfx('fanfare')
    later(() => sfx('fanfare'), 1600)
    sayText('C’est la fête ! Tout le monde danse !')
    later(() => setParty(false), 6000)
  }

  const takePhoto = () => {
    if (busy || !pay()) return
    setSelected(null)
    setFlash((f) => f + 1)
    sfx('chest')
    addPhoto({ t: Date.now(), places, night, deco: { ...chosen } })
    sayText('Clic ! Souriez ! La photo est rangée dans ton album.')
  }

  const hidden = hide && !hide.found ? hide.who : null
  const hideSpot = hide ? HIDES.find((h) => h.id === hide.spot)! : null
  const bodyColor = (c: CompanionId) => {
    const comp = COMPANION_BY_ID[c]
    return (comp.colors.find((x) => x.id === colorOf[c]) ?? comp.colors[0]).hex
  }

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
        {panel === 'shop' && <GemCounter />}
        <Btn label={panel === 'album' ? 'Fermer l’album' : 'Album photo'} variant={panel === 'album' ? 'primary' : 'soft'} onClick={() => setPanelTo('album')}>
          <span className="emoji-ico">📒</span>
        </Btn>
        <Btn label={panel === 'shop' ? 'Fermer la boutique' : 'Décorer la maison'} variant={panel === 'shop' ? 'primary' : 'soft'} onClick={() => setPanelTo('shop')}>
          <BrushIcon />
        </Btn>
      </header>

      <div className="house-wrap">
        <HouseScene
          who={who}
          places={places}
          deco={deco}
          night={night}
          doing={doing}
          selected={selected}
          onTouch={touch}
          onBackground={backToAll}
          boost={boost}
          hidden={hidden}
          party={party}
          cake={cake}
          gardenStage={stage}
          gardenKind={garden?.kind}
        >
          {hide && hideSpot && (
            <g>
              {!hide.found && (
                <g className="peek" transform={`translate(${hideSpot.peek[0]} ${hideSpot.peek[1]})`}>
                  <path d="M-10 10 Q-6 -14 0 -18 Q6 -14 10 10 Z" fill={bodyColor(hide.who)} stroke="rgba(0,0,0,.2)" strokeWidth="2" />
                </g>
              )}
              {hide.found && (
                <g className="found" transform={`translate(${hideSpot.x - SIZE / 2} ${hideSpot.y - H * 0.8})`}>
                  <Plume companion={hide.who} size={SIZE} mood="joy" talking={false} />
                </g>
              )}
              {!hide.found &&
                HIDES.map((h) => (
                  <circle key={h.id} className={`hide-spot ${wrong === h.id ? 'wrong' : ''}`} cx={h.x} cy={h.y} r="70" onClick={() => look(h.id)} />
                ))}
            </g>
          )}
        </HouseScene>
        {flash > 0 && <div className="photo-flash" key={flash} />}
        {party && <Confetti count={40} />}
        {baking && <CakeMaker onDone={cakeDone} />}
      </div>

      {panel === 'shop' ? (
        <HouseShop deco={deco} onTry={setTry} />
      ) : panel === 'album' ? (
        <Album who={who} />
      ) : (
        <div className="house-panel">
          {selected ? (
            <>
              <div className="house-who house-who-row">
                <button type="button" className="house-all" onClick={backToAll} aria-label="Revenir à tout le monde">
                  <span aria-hidden="true">←</span> Tout le monde
                </button>
                <span>
                  <strong>{COMPANION_BY_ID[selected].name}</strong> {SPOT_BY_ID[places[selected]].label}
                </span>
              </div>
              <div className="house-actions">
                <ActionBtn icon={HERE[places[selected]].icon} label={HERE[places[selected]].label} onClick={actHere} off={hearts <= 0} />
                <ActionBtn icon={LIKES[selected].food} label="Nourrir" onClick={() => act('feed')} off={hearts <= 0} />
                <ActionBtn icon="⚽" label="Jouer à la balle" onClick={() => act('ball')} off={hearts <= 0} />
                <ActionBtn icon="💗" label="Câlin" onClick={() => act('hug')} off={false} free />
                <ActionBtn icon={LIKES[selected].special.icon} label={LIKES[selected].special.label} onClick={() => act('special')} off={hearts <= 0} />
              </div>
            </>
          ) : hide ? (
            <div className="house-who">Trouve {COMPANION_BY_ID[hide.who].name} !</div>
          ) : (
            <>
              <div className="house-who">Touche un compagnon, ou choisis une activité.</div>
              <div className="house-actions">
                <ActionBtn
                  icon={!garden ? '🌱' : stage < 4 ? '🌿' : PLANT_ICON[garden.kind] ?? '🌻'}
                  label={!garden ? 'Planter une graine' : stage < 4 ? 'Voir le jardin' : 'Récolter'}
                  onClick={doGarden}
                  off={!garden && hearts <= 0}
                  free={!!garden}
                />
                <ActionBtn icon="🎂" label="Faire un gâteau" onClick={startCake} off={hearts <= 0 || cake} />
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
          <button type="button" onClick={() => (setSelected(null), setDoing({}), setHide(null), setVisit((v) => v + 1))}>
            Nouvelle visite
          </button>
          <button type="button" onClick={() => setNight((n) => !n)}>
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

const PLANT_ICON: Record<string, string> = { tournesol: '🌻', citrouille: '🎃', fraisier: '🍓', arc: '🌈' }

/* ─── Jardin magique (devant la cuisine) ─── */
function GardenPlot({ stage, kind }: { stage: number; kind?: string }) {
  return (
    <g transform="translate(830 912)" pointerEvents="none">
      <ellipse cx="0" cy="8" rx="56" ry="14" fill="#7A4E2E" />
      <ellipse cx="0" cy="4" rx="50" ry="10" fill="#8F5F3A" />
      {[-40, -20, 0, 20, 40].map((x) => (
        <rect key={x} x={x - 3} y="6" width="6" height="14" rx="2" fill="#E2B47E" />
      ))}
      {stage >= 1 && <ellipse cx="0" cy="2" rx="14" ry="6" fill="#6B4226" />}
      {stage >= 2 && (
        <g className="sprout">
          <path d="M0 2 V-22" stroke="#4E9A4A" strokeWidth="5" strokeLinecap="round" />
          <path d="M0 -14 q-16 -4 -18 -16 q14 0 18 12 M0 -18 q14 -6 18 -18 q-14 2 -18 14" fill="#6DB36A" />
        </g>
      )}
      {stage === 3 && (
        <g>
          <path d="M0 -20 V-50" stroke="#4E9A4A" strokeWidth="5" />
          <path d="M0 -34 q-18 -2 -22 -14 q16 0 22 10" fill="#6DB36A" />
          <circle cx="0" cy="-56" r="9" fill="#9CCB6E" />
          <path d="M-5 -60 q5 -10 10 0" stroke="#4E9A4A" strokeWidth="3" fill="none" />
        </g>
      )}
      {stage >= 4 && <GrownPlant kind={kind} />}
    </g>
  )
}

function GrownPlant({ kind }: { kind?: string }) {
  switch (kind) {
    case 'citrouille':
      return (
        <g className="grown">
          <path d="M-30 -6 q-20 -20 10 -26" stroke="#4E9A4A" strokeWidth="4" fill="none" />
          <ellipse cx="-18" cy="-18" rx="22" ry="22" fill="#E8862E" />
          <ellipse cx="18" cy="-18" rx="22" ry="22" fill="#E8862E" />
          <ellipse cx="0" cy="-20" rx="24" ry="26" fill="#F39C4A" />
          <path d="M0 -44 q4 -10 10 -12" stroke="#5C3D22" strokeWidth="5" strokeLinecap="round" />
          <path d="M-12 -40 q-4 20 0 40 M12 -40 q4 20 0 40" stroke="#D9823A" strokeWidth="3" fill="none" />
        </g>
      )
    case 'fraisier':
      return (
        <g className="grown">
          <ellipse cx="0" cy="-14" rx="40" ry="20" fill="#5FA85A" />
          {[
            [-22, -10],
            [0, -4],
            [22, -12],
            [-8, -22],
            [14, -26],
          ].map(([x, y], i) => (
            <g key={i} transform={`translate(${x} ${y})`}>
              <path d="M-8 -4 q8 22 16 0 z" fill="#EE4B5A" />
              <path d="M-7 -5 l7 -5 l7 5 z" fill="#4E9A4A" />
              <circle cx="-2" cy="2" r="1.2" fill="#FBE08A" />
              <circle cx="3" cy="5" r="1.2" fill="#FBE08A" />
            </g>
          ))}
        </g>
      )
    case 'arc':
      return (
        <g className="grown">
          <path d="M0 0 V-70" stroke="#4E9A4A" strokeWidth="6" />
          <path d="M0 -30 q-22 -4 -26 -18 q18 0 26 12" fill="#6DB36A" />
          {['#EE6B6B', '#F39C4A', '#F7C948', '#7CC35A', '#6FA8E8', '#B79CF0'].map((c, i) => (
            <ellipse key={i} cx="0" cy="-90" rx="9" ry="20" fill={c} transform={`rotate(${i * 60} 0 -78)`} />
          ))}
          <circle cx="0" cy="-78" r="9" fill="#fff" />
        </g>
      )
    default:
      return (
        <g className="grown">
          <path d="M0 0 V-110" stroke="#4E9A4A" strokeWidth="7" />
          <path d="M0 -40 q-26 -4 -30 -20 q22 0 30 14 M0 -64 q26 -6 30 -22 q-22 2 -30 16" fill="#6DB36A" />
          {Array.from({ length: 14 }, (_, i) => (
            <ellipse key={i} cx="0" cy="-146" rx="8" ry="20" fill="#F7C948" transform={`rotate(${i * (360 / 14)} 0 -124)`} />
          ))}
          <circle cx="0" cy="-124" r="17" fill="#8A5426" />
          <circle cx="-5" cy="-128" r="2" fill="#5C3D22" />
          <circle cx="5" cy="-120" r="2" fill="#5C3D22" />
        </g>
      )
  }
}

/* ─── Gâteau : 3 gestes ─── */
function CakeMaker({ onDone }: { onDone: () => void }) {
  const [step, setStep] = useState(0)
  const STEPS = [
    { icon: '🥣', label: 'Verser la farine', next: 'Maintenant, mélange bien !' },
    { icon: '🥄', label: 'Mélanger', next: 'Parfait ! Mets le gâteau au four.' },
    { icon: '🔥', label: 'Enfourner', next: '' },
  ]
  const go = () => {
    sfx('tap')
    const s = STEPS[step]
    if (step === 2) {
      setStep(3)
      setTimeout(onDone, 1800)
      return
    }
    sayText(s.next)
    setStep(step + 1)
  }
  return (
    <div className="cake-maker">
      <svg viewBox="0 0 200 160" width="220" height="176" aria-hidden="true" className={`cake-step-${step}`}>
        <rect x="0" y="0" width="200" height="160" rx="18" fill="#FFF8EA" />
        {step < 3 ? (
          <g>
            {/* farine qui tombe */}
            <g className="flour">
              <path d="M120 10 l30 -4 l4 30 l-30 4 z" fill="#F4ECDD" stroke="#D9CDB7" strokeWidth="3" />
              {[0, 1, 2, 3].map((i) => (
                <circle key={i} className={`grain g${i}`} cx={128 + i * 4} cy="44" r="3" fill="#fff" />
              ))}
            </g>
            <ellipse cx="100" cy="98" rx="62" ry="12" fill="#E7D3A8" />
            <path d="M38 98 q0 50 62 50 q62 0 62 -50 z" fill="#6FA8E8" />
            <ellipse cx="100" cy="98" rx="62" ry="12" fill="none" stroke="#4F86C6" strokeWidth="4" />
            {step >= 1 && <ellipse cx="100" cy="98" rx="50" ry="8" fill="#F4ECDD" />}
            {step >= 2 && <ellipse cx="100" cy="98" rx="50" ry="8" fill="#E8C48A" />}
            <g className="spoon2">
              <rect x="96" y="40" width="8" height="60" rx="4" fill="#C98F55" />
            </g>
          </g>
        ) : (
          <g className="oven">
            <rect x="40" y="30" width="120" height="110" rx="10" fill="#F4ECDD" stroke="#D9CDB7" strokeWidth="4" />
            <rect x="56" y="54" width="88" height="66" rx="8" fill="#3B2F2A" />
            <rect x="64" y="62" width="72" height="50" rx="6" fill="#F39C4A" opacity="0.6" className="oven-glow" />
            <path d="M80 104 h40 v-16 q-20 -14 -40 0 z" fill="#E8C48A" />
          </g>
        )}
      </svg>
      {step < 3 && (
        <button type="button" className="house-act big" onClick={go} aria-label={STEPS[step].label}>
          <span className="house-act-icon">{STEPS[step].icon}</span>
          <span className="house-act-cost">{step + 1} / 3</span>
        </button>
      )}
    </div>
  )
}

function Cake() {
  return (
    <g transform="translate(862 752)" className="cake-on-table" pointerEvents="none">
      <ellipse cx="0" cy="0" rx="34" ry="6" fill="#fff" />
      <rect x="-26" y="-30" width="52" height="30" rx="6" fill="#E8C48A" />
      <rect x="-26" y="-34" width="52" height="12" rx="6" fill="#F8B8D0" />
      <path d="M-26 -24 q6 8 12 0 q6 8 13 0 q6 8 13 0 q6 8 14 0" fill="#F8B8D0" />
      <circle cx="0" cy="-40" r="6" fill="#EE4B5A" />
      <rect x="-1" y="-52" width="2" height="8" fill="#4E9A4A" />
    </g>
  )
}

/* ─── Effets des actions selon l'endroit ─── */
function BoostFx({ a }: { a: Activity }) {
  const s = SPOT_BY_ID[a]
  switch (a) {
    case 'pond':
      return (
        <g pointerEvents="none">
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <circle key={i} className={`crumb c${i}`} cx={860 + i * 18} cy="930" r="4" fill="#D9A15A" />
          ))}
          {[0, 1, 2].map((i) => (
            <g key={i} className={`fish-big f${i}`} transform={`translate(${840 + i * 60} 1010)`}>
              <path d="M0 0 q16 -12 32 0 q-16 12 -32 0 z M32 0 l12 -9 v18 z" fill={['#F39C4A', '#EE6B6B', '#F7C948'][i]} />
            </g>
          ))}
        </g>
      )
    case 'bubbles':
      return <circle className="giant-bubble" cx={s.x + 80} cy={s.y - 110} r="40" fill="rgba(255,255,255,.3)" stroke="#9FD3EE" strokeWidth="4" pointerEvents="none" />
    case 'blocks':
      return (
        <g transform="translate(900 556)" pointerEvents="none">
          {['#B79CF0', '#F39C4A', '#2FB3C2'].map((c, i) => (
            <rect key={i} className={`cube-extra e${i}`} x={-20} y={-36 * (i + 5)} width="36" height="36" rx="5" fill={c} stroke="rgba(0,0,0,.15)" strokeWidth="3" />
          ))}
        </g>
      )
    case 'water':
      return (
        <g pointerEvents="none">
          {[45, 95, 145, 200].map((x, i) => (
            <circle key={x} className={`sparkle s${i}`} cx={x} cy={950} r="6" fill="#fff" />
          ))}
        </g>
      )
    default:
      return (
        <g pointerEvents="none" fontSize="34">
          {[0, 1, 2].map((i) => (
            <text key={i} className={`note n${i}`} x={s.x - 40 + i * 40} y={s.y - H} textAnchor="middle" fill="#F28AB2">
              {a === 'sleep' ? '★' : a === 'fire' ? '✦' : '♪'}
            </text>
          ))}
        </g>
      )
  }
}

function PartyFx() {
  return (
    <g pointerEvents="none">
      <path d="M348 330 Q540 380 715 330 Q900 380 1082 330" stroke="#B5896A" strokeWidth="3" fill="none" />
      {Array.from({ length: 16 }, (_, i) => {
        const x = 360 + i * 46
        const y = 338 + Math.abs(Math.sin((i / 8) * Math.PI)) * 30
        return <path key={i} d={`M${x} ${y} l18 2 l-10 20 z`} fill={['#F7C948', '#6FA8E8', '#7CC35A', '#EE6B6B', '#B79CF0', '#F28AB2'][i % 6]} />
      })}
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <text key={i} className={`note n${i % 3}`} x={400 + i * 120} y={480 + (i % 2) * 260} fontSize="40" fill="#9C86E0">
          ♫
        </text>
      ))}
    </g>
  )
}

/* ─── Album photo ─── */
function Album({ who }: { who: CompanionId[] }) {
  const photos = useSave((s) => s.photos)
  if (!photos.length)
    return (
      <div className="house-panel">
        <div className="house-who">Ton album est vide. Prends une photo de groupe avec 📷 !</div>
      </div>
    )
  return (
    <div className="house-album">
      {[...photos].reverse().map((p) => (
        <figure key={p.t} className="album-photo">
          <HouseScene
            who={who.filter((c) => p.places[c])}
            places={p.places as Record<string, Activity>}
            deco={decoOf(p.deco)}
            night={p.night}
            still
          />
          <figcaption>{new Date(p.t).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })}</figcaption>
        </figure>
      ))}
    </div>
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
        <g>
          {/* ombre au sol qui suit la balle */}
          <ellipse className="fx-ball-shadow" cx={SIZE / 2} cy={H - 4} rx="26" ry="7" fill="#2D3047" opacity="0.18" />
          <g className="fx-ball">
            <g className="fx-ball-spin">
              <circle r="26" fill="#fff" />
              <path d="M0 0 L0 -26 A26 26 0 0 1 22.5 -13 Z" fill="#EE6B6B" />
              <path d="M0 0 L22.5 13 A26 26 0 0 1 0 26 Z" fill="#F7C948" />
              <path d="M0 0 L-22.5 13 A26 26 0 0 1 -22.5 -13 Z" fill="#6FA8E8" />
              <circle r="6" fill="#fff" />
              <circle r="26" fill="none" stroke="#2D3047" strokeWidth="2.5" opacity="0.5" />
              <ellipse cx="-9" cy="-12" rx="7" ry="4" fill="#fff" opacity="0.7" transform="rotate(-30 -9 -12)" />
            </g>
          </g>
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

