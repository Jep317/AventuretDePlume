import { useEffect, useRef, useState } from 'react'
import { say } from '../audio/voice'
import { sfx } from '../audio/sfx'
import { itemName } from '../data/wardrobe'
import { ChestIcon, GemIcon, CheckIcon } from '../components/Icons'
import { Plume } from '../components/Plume'
import { Btn, Confetti, Overlay } from '../components/ui'
import { getState, openChest, type ChestContent } from '../state/store'
import { announceBadges } from '../state/announce'

/** Nombre maximum de coffres montrés côte à côte. */
const MAX_SHOWN = 3
/** Durée de l'animation d'ouverture (ms). */
const OPEN_MS = 650

type Slot = { state: 'closed' } | { state: 'opening' } | { state: 'open'; content: ChestContent }

/**
 * Ouverture des coffres en attente : tous montrés côte à côte (3 au plus).
 * Chaque coffre touché s'ouvre (petite animation), reste ouvert et montre
 * ce qu'il contenait ; Plume dit combien il en reste.
 */
export function ChestModal({ onClose }: { onClose: () => void }) {
  const [slots, setSlots] = useState<Slot[]>(() =>
    Array.from({ length: Math.max(1, Math.min(MAX_SHOWN, getState().pendingChests)) }, () => ({ state: 'closed' as const })),
  )
  const timers = useRef<number[]>([])
  const total = slots.length

  useEffect(() => {
    say(total > 1 ? 'newChests' : 'newChest', { n: total })
    const t = timers.current
    return () => t.forEach((id) => window.clearTimeout(id))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const open = (i: number) => {
    if (slots[i].state !== 'closed' || slots.some((s) => s.state === 'opening')) return
    const r = openChest()
    if (!r) return onClose()
    const content = r.content
    setSlots((s) => s.map((x, j) => (j === i ? { state: 'opening' } : x)))
    timers.current.push(
      window.setTimeout(() => {
        sfx('chest')
        setSlots((s) => s.map((x, j) => (j === i ? { state: 'open', content } : x)))
        if (content.kind === 'item') say('chestItem', { item: itemName(content.key) })
        else say('chestGems', { g: content.amount })
        announceBadges(r.badges)
        const left = slots.filter((x, j) => j !== i && x.state === 'closed').length
        if (left === 1) say('chestOneLeft', {}, { queue: true })
        else if (left > 1) say('chestManyLeft', { n: left }, { queue: true })
        else if (total > 1) say('chestAllOpen', {}, { queue: true })
      }, OPEN_MS),
    )
  }

  const left = slots.filter((s) => s.state !== 'open').length
  const lastOpened = slots.some((s) => s.state === 'open')

  return (
    <Overlay>
      {left === 0 && <Confetti />}
      <div className={`chest-row n${total}`}>
        {slots.map((s, i) => (
          <div key={i} className="chest-slot">
            {s.state === 'open' ? (
              <>
                <div className="chest-opened">
                  <ChestIcon open size={total > 1 ? 120 : 160} />
                </div>
                <div className="chest-prize">
                  {s.content.kind === 'item' ? (
                    <Plume mood="joy" size={total > 1 ? 120 : 170} accessories={[s.content.key]} bounceKey={`chest${i}`} />
                  ) : (
                    <div className="gem-win">
                      <GemIcon size={total > 1 ? 64 : 90} />
                      <span>+{s.content.amount}</span>
                    </div>
                  )}
                </div>
              </>
            ) : (
              <button
                type="button"
                className={`chest-big${s.state === 'opening' ? ' opening' : ''}${lastOpened ? ' waiting' : ''}`}
                aria-label="Ouvrir le coffre"
                onClick={() => open(i)}
              >
                <ChestIcon size={total > 1 ? 120 : 160} />
              </button>
            )}
          </div>
        ))}
      </div>
      {total > 1 && (
        <div className="chest-left" aria-live="polite">
          {left === 0 ? 'Tous les coffres sont ouverts !' : left === 1 ? 'Encore 1 coffre à ouvrir' : `${left} coffres à ouvrir`}
        </div>
      )}
      {left === 0 && (
        <Btn label="Fermer" onClick={onClose} variant="ok" size="lg">
          <CheckIcon size={44} />
        </Btn>
      )}
    </Overlay>
  )
}
