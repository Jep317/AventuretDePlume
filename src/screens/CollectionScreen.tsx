import { useEffect, useState } from 'react'
import type { Go } from '../App'
import { say, sayText } from '../audio/voice'
import { sfx } from '../audio/sfx'
import { ACCESSORIES, BADGES } from '../data/rewards'
import { Btn, GemCounter, PlumeSays } from '../components/ui'
import { ChestIcon, GemIcon, HomeIcon, LockIcon } from '../components/Icons'
import { Plume, type Mood } from '../components/Plume'
import { buyAccessory, toggleEquip, useSave } from '../state/store'
import { announceBadges } from '../state/announce'
import { ChestModal } from './ChestModal'

/** Collection : accessoires de Plume et badges. */
export function CollectionScreen({ go }: { go: Go }) {
  const owned = useSave((s) => s.owned)
  const equipped = useSave((s) => s.equipped)
  const gems = useSave((s) => s.gems)
  const badges = useSave((s) => s.badges)
  const pending = useSave((s) => s.pendingChests)
  const [text, setText] = useState('')
  const [mood, setMood] = useState<Mood>('smile')
  const [bounce, setBounce] = useState(0)
  const [chest, setChest] = useState(false)

  useEffect(() => {
    setText(say('collectionIntro'))
  }, [])

  const tapItem = (id: (typeof ACCESSORIES)[number]['id']) => {
    const a = ACCESSORIES.find((x) => x.id === id)!
    setBounce((b) => b + 1)
    if (owned.includes(id)) {
      const wearing = equipped.includes(id)
      toggleEquip(id)
      setMood(wearing ? 'smile' : 'joy')
      setText(say(wearing ? 'removeItem' : 'wearItem'))
      return
    }
    if (gems >= a.price) {
      const r = buyAccessory(id)
      if (r.ok) {
        sfx('chest')
        setMood('joy')
        setText(say('buyItem', { item: a.name }))
        announceBadges(r.badges)
      }
    } else {
      setMood('encourage')
      setText(say('notEnoughGems'))
    }
  }

  return (
    <main className="screen collection-screen">
      <header className="topbar">
        <Btn label="Retour à la carte" onClick={() => go({ name: 'map' })}>
          <HomeIcon size={36} />
        </Btn>
        <div className="top-actions">
          {pending > 0 && (
            <Btn label="Ouvrir un coffre" onClick={() => setChest(true)} variant="accent" className="chest-btn">
              <ChestIcon size={40} />
              <span className="badge-count">{pending}</span>
            </Btn>
          )}
          <GemCounter />
        </div>
      </header>

      <PlumeSays mood={mood} text={text} size={150} bounceKey={bounce} />

      <section className="items">
        {ACCESSORIES.map((a) => {
          const has = owned.includes(a.id)
          const on = equipped.includes(a.id)
          const can = gems >= a.price
          return (
            <button
              key={a.id}
              type="button"
              className={`item ${has ? 'owned' : 'locked'} ${on ? 'on' : ''} ${!has && can ? 'affordable' : ''}`}
              aria-label={has ? a.name : `${a.name}, ${a.price} gemmes`}
              onClick={() => tapItem(a.id)}
            >
              <Plume size={78} accessories={[a.id]} mood="neutral" talking={false} className={has ? '' : 'silhouette'} />
              {!has && (
                <span className="price">
                  {can ? <GemIcon size={22} /> : <LockIcon size={18} />}
                  {a.price}
                </span>
              )}
            </button>
          )
        })}
      </section>

      <h2 className="section-title" aria-label="Badges">
        🏅
      </h2>
      <section className="badges">
        {BADGES.map((b) => {
          const has = badges.includes(b.id)
          return (
            <button
              key={b.id}
              type="button"
              className={`badge ${has ? 'has' : ''}`}
              aria-label={b.name}
              onClick={() => {
                setText(sayText(has ? `${b.name} ! ${b.description}` : `Badge à gagner : ${b.description}`))
              }}
            >
              <span>{has ? b.icon : '?'}</span>
            </button>
          )
        })}
      </section>
      {chest && <ChestModal onClose={() => setChest(false)} />}
    </main>
  )
}
