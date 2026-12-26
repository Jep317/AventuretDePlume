import { useEffect, useRef, useState } from 'react'
import { say, stopSpeaking } from '../audio/voice'
import { sfx } from '../audio/sfx'
import { itemName, itemPronoun, parseKey } from '../data/wardrobe'
import { ChestIcon, GemIcon, CheckIcon, CrossIcon, HangerIcon } from '../components/Icons'
import { Plume } from '../components/Plume'
import { Btn, Confetti, Overlay } from '../components/ui'
import { fitsCurrent, getState, openChest, wear, type ChestContent } from '../state/store'
import { announceBadges } from '../state/announce'

/** Nombre maximum de coffres montrés côte à côte. */
const MAX_SHOWN = 3
/** Durée de l'animation d'ouverture (ms). */
const OPEN_MS = 650
/** Temps laissé pour voir le gain avant qu'un coffre ouvert laisse sa place (ms). */
const SWAP_MS = 2600

type Slot =
  | { state: 'closed'; id: number }
  | { state: 'opening'; id: number }
  | { state: 'open'; id: number; content: ChestContent }

/**
 * Ouverture des coffres en attente : 3 au plus côte à côte, les autres
 * attendent dans une pile « +N ». Chaque coffre touché s'ouvre et montre ce
 * qu'il contenait ; s'il reste des coffres dans la pile, le coffre ouvert
 * sort de la rangée (son gain rejoint la ligne des gains, en bas) et un
 * nouveau coffre fermé prend sa place. Plume dit combien il en reste.
 */
export function ChestModal({ onClose }: { onClose: () => void }) {
  const [initial] = useState(() => Math.max(1, getState().pendingChests))
  const nextId = useRef(0)
  const [slots, setSlots] = useState<Slot[]>(() =>
    Array.from({ length: Math.min(MAX_SHOWN, initial) }, () => ({ state: 'closed' as const, id: nextId.current++ })),
  )
  const [reserve, setReserve] = useState(Math.max(0, initial - MAX_SHOWN))
  /** Coffres de la pile pas encore attribués à une place (la pile affichée baisse au remplacement). */
  const reserveRef = useRef(reserve)
  /** Remplacements prévus mais pas encore faits (comptent comme coffres restants). */
  const swapsRef = useRef(0)
  const [gains, setGains] = useState<{ id: number; content: ChestContent }[]>([])
  const timers = useRef<number[]>([])
  const shown = slots.length
  const big = shown > 1 ? 120 : 160

  useEffect(() => {
    say(initial > 1 ? 'newChests' : 'newChest', { n: initial })
    const t = timers.current
    return () => t.forEach((id) => window.clearTimeout(id))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  /** Coffre dont l'objet attend la réponse « mettre maintenant / plus tard ». */
  const [choosing, setChoosing] = useState<{ id: number; key: string } | null>(null)
  const slotsRef = useRef(slots)
  slotsRef.current = slots

  /** Après le gain (et le choix éventuel) : dit ce qui reste, et libère la place si la pile attend. */
  const afterGain = (id: number, content: ChestContent) => {
    const left =
      slotsRef.current.filter((x) => x.id !== id && x.state === 'closed').length + reserveRef.current + swapsRef.current
    if (left === 1) say('chestOneLeft', {}, { queue: true })
    else if (left > 1) say('chestManyLeft', { n: left }, { queue: true })
    else if (initial > 1) say('chestAllOpen', {}, { queue: true })
    // S'il reste des coffres dans la pile, celui-ci laisse sa place.
    if (reserveRef.current > 0) {
      reserveRef.current -= 1
      swapsRef.current += 1
      timers.current.push(
        window.setTimeout(() => {
          swapsRef.current -= 1
          setReserve((n) => n - 1)
          setGains((g) => [...g, { id, content }])
          setSlots((s) => s.map((x) => (x.id === id ? { state: 'closed', id: nextId.current++ } : x)))
        }, SWAP_MS),
      )
    }
  }

  const choose = (now: boolean) => {
    if (!choosing) return
    const { id, key } = choosing
    const pronoun = itemPronoun(key)
    if (now) {
      wear(key)
      say('chestItemWorn', { pronoun })
    } else say('chestItemLater', { pronoun })
    setChoosing(null)
    const slot = slotsRef.current.find((x) => x.id === id)
    if (slot?.state === 'open') afterGain(id, slot.content)
  }

  const open = (i: number) => {
    const slot = slots[i]
    if (choosing || slot.state !== 'closed' || slots.some((s) => s.state === 'opening')) return
    const r = openChest()
    if (!r) return onClose()
    const content = r.content
    const id = slot.id
    setSlots((s) => s.map((x) => (x.id === id ? { state: 'opening', id } : x)))
    timers.current.push(
      window.setTimeout(() => {
        sfx('chest')
        setSlots((s) => s.map((x) => (x.id === id ? { state: 'open', id, content } : x)))
        announceBadges(r.badges)
        if (content.kind === 'item' && !content.equipped && fitsCurrent(getState(), content.key)) {
          // Déjà un objet de cette famille : on demande avant de le mettre.
          say('chestItemChoice', { item: itemName(content.key), pronoun: itemPronoun(content.key) })
          setChoosing({ id, key: content.key })
          return
        }
        if (content.kind === 'item') say('chestItem', { item: itemName(content.key) })
        else say('chestGems', { g: content.amount })
        afterGain(id, content)
      }, OPEN_MS),
    )
  }

  const left = slots.filter((s) => s.state !== 'open').length + reserve
  const lastOpened = slots.some((s) => s.state === 'open') && !choosing

  return (
    <Overlay>
      {left === 0 && <Confetti />}
      {/* Croix : on peut fermer à tout moment, les coffres pas ouverts restent pour plus tard. */}
      <Btn
        label="Fermer"
        onClick={() => {
          stopSpeaking()
          onClose()
        }}
        size="sm"
        className="chest-close"
      >
        <CrossIcon size={28} />
      </Btn>
      <div className="chest-area">
        <div className={`chest-row n${shown}`}>
          {slots.map((s, i) => (
            <div key={s.id} className="chest-slot">
              {s.state === 'open' ? (
                <>
                  <div className="chest-opened">
                    <ChestIcon open size={big} />
                  </div>
                  <div className="chest-prize">
                    <Prize content={s.content} size={shown > 1 ? 120 : 170} bounceKey={`chest${s.id}`} />
                  </div>
                  {choosing?.id === s.id && (
                    <div className="chest-choice">
                      <Btn label="Le mettre maintenant" onClick={() => choose(true)} variant="ok" size="lg">
                        <HangerIcon size={36} />
                        <span>Mettre</span>
                      </Btn>
                      <Btn label="Plus tard" onClick={() => choose(false)} size="lg">
                        <span>Plus tard</span>
                      </Btn>
                    </div>
                  )}
                </>
              ) : (
                <button
                  type="button"
                  className={`chest-big${s.state === 'opening' ? ' opening' : ''}${lastOpened ? ' waiting' : ''}${choosing ? ' blocked' : ''}`}
                  aria-label="Ouvrir le coffre"
                  onClick={() => open(i)}
                >
                  <ChestIcon size={big} />
                </button>
              )}
            </div>
          ))}
        </div>
        {reserve > 0 && (
          <div className="chest-pile" aria-label={`${reserve} coffres qui attendent`}>
            <ChestIcon size={44} />
            <span>+{reserve}</span>
          </div>
        )}
      </div>
      {initial > 1 && (
        <div className="chest-left" aria-live="polite">
          {left === 0 ? 'Tous les coffres sont ouverts !' : left === 1 ? 'Encore 1 coffre à ouvrir' : `${left} coffres à ouvrir`}
        </div>
      )}
      {gains.length > 0 && (
        <div className="chest-gains">
          {gains.map((g) => (
            <div key={g.id} className="chest-gain">
              <Prize content={g.content} size={56} small />
            </div>
          ))}
        </div>
      )}
      {left === 0 && !choosing && (
        <Btn label="Fermer" onClick={onClose} variant="ok" size="lg">
          <CheckIcon size={44} />
        </Btn>
      )}
    </Overlay>
  )
}

/** Contenu d'un coffre : Plume avec l'objet gagné, ou les gemmes. */
function Prize({ content, size, bounceKey, small }: { content: ChestContent; size: number; bounceKey?: string; small?: boolean }) {
  if (content.kind === 'item')
    // Un objet réservé à un compagnon est montré sur lui (ex. le nœud de queue sur le dragon).
    return <Plume mood="joy" size={size} accessories={[content.key]} show={content.key} bounceKey={bounceKey} companion={parseKey(content.key)?.item.only} />
  return (
    <div className={`gem-win${small ? ' tiny' : ''}`}>
      <GemIcon size={small ? 30 : size > 130 ? 90 : 64} />
      <span>+{content.amount}</span>
    </div>
  )
}
