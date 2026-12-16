import { useEffect, useState } from 'react'
import { say } from '../audio/voice'
import { sfx } from '../audio/sfx'
import { ACCESSORIES } from '../data/rewards'
import { ChestIcon, GemIcon, CheckIcon } from '../components/Icons'
import { Plume } from '../components/Plume'
import { Btn, Confetti, Overlay } from '../components/ui'
import { openChest, type ChestContent } from '../state/store'
import { announceBadges } from '../state/announce'

/** Ouverture d'un coffre surprise. */
export function ChestModal({ onClose }: { onClose: () => void }) {
  const [content, setContent] = useState<ChestContent | null>(null)
  useEffect(() => {
    say('newChest')
  }, [])

  const open = () => {
    const r = openChest()
    if (!r) return onClose()
    sfx('chest')
    setContent(r.content)
    if (r.content.kind === 'item') {
      const item = ACCESSORIES.find((a) => a.id === (r.content as { id: string }).id)!
      say('chestItem', { item: item.name })
    } else say('chestGems', { g: r.content.amount })
    announceBadges(r.badges)
  }

  return (
    <Overlay>
      {!content ? (
        <button type="button" className="chest-big" aria-label="Ouvrir le coffre" onClick={open}>
          <ChestIcon size={180} />
        </button>
      ) : (
        <div className="chest-content">
          <Confetti />
          {content.kind === 'item' ? (
            <Plume mood="joy" size={170} accessories={[content.id]} bounceKey="chest" />
          ) : (
            <div className="gem-win">
              <GemIcon size={90} />
              <span>+{content.amount}</span>
            </div>
          )}
          <Btn label="Fermer" onClick={onClose} variant="ok" size="lg">
            <CheckIcon size={44} />
          </Btn>
        </div>
      )}
    </Overlay>
  )
}
