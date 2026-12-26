import { useEffect, useRef, useState } from 'react'
import type { Go } from '../App'
import { say, sayText } from '../audio/voice'
import { sfx } from '../audio/sfx'
import { BADGES } from '../data/rewards'
import { COLORS, COLOR_PRICE, ITEMS, SLOTS, fits, itemName, keyOf, onePerSlot, type Item, type Slot } from '../data/wardrobe'
import { COMPANIONS, COMPANION_BY_ID, COMPANION_COLOR_PRICE, baseColor, colorKey, type CompanionId } from '../data/companions'
import { Btn, GemCounter, Overlay, PlumeSays, RepeatBtn, FullscreenBtn } from '../components/ui'
import { CheckIcon, ChestIcon, CrossIcon, GemIcon, HomeIcon, LockIcon } from '../components/Icons'
import { ItemThumb, Plume, type Mood } from '../components/Plume'
import { buyCompanion, buyCompanionColor, buyItem, chooseCompanion, chooseCompanionColor, priceOf, takeOff, useSave, wear } from '../state/store'
import { receiveAdventureGifts } from '../state/adventureGifts'
import { announceBadges } from '../state/announce'
import { ChestModal } from './ChestModal'

const cap = (t: string) => t.charAt(0).toUpperCase() + t.slice(1)

/**
 * Vestiaire de Plume : une rangée de familles (chapeaux, lunettes…), les objets de
 * la famille choisie, et en bas les couleurs de l'objet touché.
 */
export function CollectionScreen({ go }: { go: Go }) {
  const owned = useSave((s) => s.owned)
  const equipped = useSave((s) => s.equipped)
  const gems = useSave((s) => s.gems)
  const badges = useSave((s) => s.badges)
  const pending = useSave((s) => s.pendingChests)
  const companion = useSave((s) => s.companion)
  const companions = useSave((s) => s.companions)
  const companionColors = useSave((s) => s.companionColors)
  const colorOf = useSave((s) => s.colorOf)
  const [text, setText] = useState('')
  const [mood, setMood] = useState<Mood>('smile')
  const [bounce, setBounce] = useState(0)
  const [chest, setChest] = useState(false)
  const [slot, setSlot] = useState<Slot | 'friends'>('head')
  /** Compagnon en attente de confirmation d'achat. */
  const [adopt, setAdopt] = useState<CompanionId | null>(null)
  /** Couleur de compagnon en attente de confirmation d'achat. */
  const [repaint, setRepaint] = useState<string | null>(null)
  const [selected, setSelected] = useState<string | null>(null)
  const colorHintSaid = useRef(false)
  /** Achat en attente de confirmation (clé « id:couleur »). */
  const [confirm, setConfirm] = useState<string | null>(null)

  useEffect(() => {
    receiveAdventureGifts()
    setText(say('collectionIntro'))
  }, [])

  const hasColor = (item: Item, c: string) => owned.includes(`${item.id}:${c}`)
  const hasItem = (item: Item) => item.colors.some((c) => hasColor(item, c))
  const wornKey = (item: Item) => equipped.find((k) => k.startsWith(item.id + ':'))
  /** Couleur montrée sur la vignette : celle portée, sinon la première gagnée, sinon celle de départ. */
  const shownKey = (item: Item) => wornKey(item) ?? keyOf(item.id, item.colors.find((c) => hasColor(item, c)) ?? item.colors[0])

  // Le prix d'une couleur pas encore à soi n'est dit en entier qu'une fois par
  // visite : l'enfant essaie souvent toutes les couleurs, et le prix reste à l'écran.
  const lockedSaid = useRef(false)
  const sayLocked = (id: 'colorLocked' | 'companionColorLocked', g: number) => {
    const full = !lockedSaid.current
    lockedSaid.current = true
    react('encourage', full ? say(id, { g }) : say('colorLockedAgain'))
  }

  const react = (m: Mood, t: string) => {
    setMood(m)
    setText(t)
    setBounce((b) => b + 1)
  }

  const pickSlot = (s: Slot) => {
    setSlot(s)
    setSelected(null)
    setText(say('slotPick', { slot: SLOTS.find((x) => x.id === s)!.name }))
  }

  const tapItem = (item: Item) => {
    if (!hasItem(item)) {
      if (gems >= item.price) askBuy(keyOf(item.id, item.colors[0]))
      else react('encourage', say('notEnoughGems'))
      return
    }
    const worn = wornKey(item)
    if (worn && selected === item.id) {
      takeOff(item.id)
      react('smile', say('removeItem'))
      return
    }
    const key = shownKey(item)
    wear(key)
    setSelected(item.id)
    const name = cap(itemName(key))
    if (item.colors.length > 1 && !colorHintSaid.current) {
      colorHintSaid.current = true
      react('joy', say('wearItemColors', { item: name }))
    } else react('joy', say('wearItem', { item: name }))
  }

  /** Plume demande gentiment de confirmer avant de dépenser des gemmes. */
  const askBuy = (key: string) => {
    setConfirm(key)
    setMood('joy')
    setText(say('confirmBuy', { item: itemName(key), g: priceOf(owned, key) }))
  }

  const confirmBuy = () => {
    const key = confirm
    setConfirm(null)
    if (!key) return
    const r = buyItem(key)
    if (r.ok) {
      sfx('chest')
      setSelected(key.split(':')[0])
      react('joy', say('buyItem', { item: itemName(key) }))
      announceBadges(r.badges)
    }
  }

  const cancelBuy = () => {
    setConfirm(null)
    react('smile', say('cancelBuy'))
  }

  const tapColor = (item: Item, c: (typeof item.colors)[number]) => {
    const key = keyOf(item.id, c)
    if (owned.includes(key)) {
      wear(key)
      react('joy', say('wearItem', { item: cap(itemName(key)) }))
    } else if (gems >= COLOR_PRICE) askBuy(key)
    else sayLocked('colorLocked', COLOR_PRICE)
  }

  const tapCompanion = (id: CompanionId) => {
    const c = COMPANION_BY_ID[id]
    const vars = { name: c.name, kind: c.kind, g: c.price }
    if (id === companion) return react('smile', say('companionCurrent'))
    if (companions.includes(id)) {
      chooseCompanion(id)
      return react('joy', say('companionSwitch'))
    }
    if (gems < c.price) return react('encourage', say('companionTooExpensive', vars))
    setAdopt(id)
    setMood('joy')
    setText(say('companionConfirm', vars))
  }

  const confirmAdopt = () => {
    const id = adopt
    setAdopt(null)
    if (id && buyCompanion(id)) {
      sfx('chest')
      react('joy', say('companionBought'))
    }
  }

  const cur = COMPANION_BY_ID[companion]
  const curColor = colorOf[companion] ?? baseColor(companion)
  const ownsColor = (c: string) => c === baseColor(companion) || companionColors.includes(colorKey(companion, c))
  const colorWord = (c: string) => cur.colors.find((x) => x.id === c)?.word ?? ''

  const tapCompanionColor = (c: string) => {
    if (ownsColor(c)) {
      chooseCompanionColor(companion, c)
      return react('joy', say('companionColorWear', { color: colorWord(c) }))
    }
    if (gems < COMPANION_COLOR_PRICE) return sayLocked('companionColorLocked', COMPANION_COLOR_PRICE)
    setRepaint(c)
    setMood('joy')
    setText(say('companionColorConfirm', { color: colorWord(c), g: COMPANION_COLOR_PRICE }))
  }

  const confirmRepaint = () => {
    const c = repaint
    setRepaint(null)
    if (c && buyCompanionColor(companion, c)) {
      sfx('chest')
      react('joy', say('companionColorWear', { color: colorWord(c) }))
    }
  }

  const cancelRepaint = () => {
    setRepaint(null)
    react('smile', say('cancelBuy'))
  }

  const cancelAdopt = () => {
    setAdopt(null)
    react('smile', say('cancelBuy'))
  }

  const sel = ITEMS.find((i) => i.id === selected)
  const selItem = sel && hasItem(sel) && sel.slot === slot ? sel : undefined
  // Les objets réservés à un autre compagnon ne sont pas montrés.
  const items = ITEMS.filter((i) => i.slot === slot && fits(i, companion) && (!i.gift || hasItem(i)))

  return (
    <main className="screen collection-screen">
      <header className="topbar">
        <Btn label="Retour à la carte" onClick={() => go({ name: 'map' })}>
          <HomeIcon size={36} />
        </Btn>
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
          <GemCounter />
          <FullscreenBtn discreet />
        </div>
      </header>

      <div className="wardrobe-stage">
        <PlumeSays mood={mood} text={text} size={130} bounceKey={bounce} />
        <nav className="slot-tabs" aria-label="Familles d’objets">
          {SLOTS.map((s) => {
            const icon = ITEMS.find((i) => i.id === s.icon)!
            return (
              <button
                key={s.id}
                type="button"
                className={`slot-tab ${slot === s.id ? 'active' : ''}`}
                aria-label={s.name}
                aria-pressed={slot === s.id}
                onClick={() => {
                  sfx('tap')
                  pickSlot(s.id)
                }}
              >
                <ItemThumb itemKey={keyOf(icon.id, icon.colors[0])} slot={s.id} size={46} ghost={s.id === 'body'} />
              </button>
            )
          })}
          <button
            type="button"
            className={`slot-tab friends-tab ${slot === 'friends' ? 'active' : ''}`}
            aria-label="Les compagnons"
            aria-pressed={slot === 'friends'}
            onClick={() => {
              sfx('tap')
              setSlot('friends')
              setSelected(null)
              setText(say('companionsPick'))
            }}
          >
            <Plume companion={companion === 'owl' ? 'dragon' : 'owl'} accessories={[]} size={40} talking={false} mood="smile" />
          </button>
        </nav>
      </div>

      {slot === 'friends' && (
        <section className="items companions">
          {COMPANIONS.map((c) => {
            const has = companions.includes(c.id)
            const can = gems >= c.price
            return (
              <button
                key={c.id}
                type="button"
                className={`item companion ${has ? 'owned' : 'locked'} ${c.id === companion ? 'on' : ''} ${!has && can ? 'affordable' : ''}`}
                aria-label={has ? `${c.name} ${c.kind}` : `${c.name} ${c.kind}, ${c.price} gemmes`}
                onClick={() => tapCompanion(c.id)}
              >
                <span className={has ? '' : 'silhouette'}>
                  <Plume companion={c.id} size={76} mood="smile" talking={false} />
                </span>
                {has ? (
                  <span className="companion-name">{c.name}</span>
                ) : (
                  <span className="price">
                    {can ? <GemIcon size={22} /> : <LockIcon size={18} />}
                    {c.price}
                  </span>
                )}
              </button>
            )
          })}
        </section>
      )}

      {slot === 'friends' && (
        <div className="color-bar" key={companion}>
          {cur.colors.map((c) => {
            const got = ownsColor(c.id)
            return (
              <button
                key={c.id}
                type="button"
                className={`swatch ${got ? 'got' : 'locked'} ${c.id === curColor ? 'on' : ''} ${!got && gems >= COMPANION_COLOR_PRICE ? 'affordable' : ''}`}
                style={{ '--sw': c.hex } as React.CSSProperties}
                aria-label={got ? `${cur.name} en ${c.word}` : `${cur.name} en ${c.word}, ${COMPANION_COLOR_PRICE} gemmes`}
                onClick={() => tapCompanionColor(c.id)}
              >
                {!got && (
                  <span className="swatch-price">
                    {gems >= COMPANION_COLOR_PRICE ? <GemIcon size={16} /> : <LockIcon size={14} />}
                    {COMPANION_COLOR_PRICE}
                  </span>
                )}
              </button>
            )
          })}
        </div>
      )}

      <section className="items" hidden={slot === 'friends'}>
        {items.map((item) => {
          const has = hasItem(item)
          const on = !!wornKey(item)
          const can = gems >= item.price
          return (
            <button
              key={item.id}
              type="button"
              className={`item ${has ? 'owned' : 'locked'} ${on ? 'on' : ''} ${!has && can ? 'affordable' : ''} ${selItem?.id === item.id ? 'selected' : ''}`}
              aria-label={has ? item.name : `${item.name}, ${item.price} gemmes`}
              onClick={() => tapItem(item)}
            >
              <span className={has ? '' : 'silhouette'}>
                <ItemThumb itemKey={shownKey(item)} slot={item.slot} size={76} ghost={item.slot === 'body'} />
              </span>
              {has ? (
                <span className="color-dots" aria-hidden="true">
                  {item.colors.map((c) => (
                    <i
                      key={c}
                      className={hasColor(item, c) ? 'got' : ''}
                      style={hasColor(item, c) ? { background: COLORS[c].hex } : undefined}
                    />
                  ))}
                </span>
              ) : (
                <span className="price">
                  {can ? <GemIcon size={22} /> : <LockIcon size={18} />}
                  {item.price}
                </span>
              )}
            </button>
          )
        })}
      </section>

      {selItem && (
        <div className="color-bar" key={selItem.id}>
          {selItem.colors.map((c) => {
            const key = keyOf(selItem.id, c)
            const got = owned.includes(key)
            const on = equipped.includes(key)
            return (
              <button
                key={c}
                type="button"
                className={`swatch ${got ? 'got' : 'locked'} ${on ? 'on' : ''} ${!got && gems >= COLOR_PRICE ? 'affordable' : ''}`}
                style={{ '--sw': COLORS[c].hex } as React.CSSProperties}
                aria-label={got ? itemName(key) : `${itemName(key)}, ${COLOR_PRICE} gemmes`}
                onClick={() => tapColor(selItem, c)}
              >
                {!got && (
                  <span className="swatch-price">
                    {gems >= COLOR_PRICE ? <GemIcon size={16} /> : <LockIcon size={14} />}
                    {COLOR_PRICE}
                  </span>
                )}
              </button>
            )
          })}
        </div>
      )}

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
      {repaint && (
        <Overlay onClose={cancelRepaint}>
          <div className="confirm-buy">
            <Plume color={repaint} mood="joy" size={170} bounceKey={repaint} />
            <div className="confirm-price" aria-label={`${COMPANION_COLOR_PRICE} gemmes`}>
              <GemIcon size={44} />
              <span>{COMPANION_COLOR_PRICE}</span>
              <RepeatBtn size="sm" />
            </div>
            <div className="overlay-actions">
              <Btn label="Non, je garde mes gemmes" onClick={cancelRepaint} size="lg">
                <CrossIcon size={44} />
              </Btn>
              <Btn label="Oui, je l’achète" onClick={confirmRepaint} variant="ok" size="lg">
                <CheckIcon size={44} />
              </Btn>
            </div>
          </div>
        </Overlay>
      )}
      {adopt && (
        <Overlay onClose={cancelAdopt}>
          <div className="confirm-buy">
            <Plume companion={adopt} mood="joy" size={170} bounceKey={adopt} accessories={[]} />
            <div className="confirm-price" aria-label={`${COMPANION_BY_ID[adopt].price} gemmes`}>
              <GemIcon size={44} />
              <span>{COMPANION_BY_ID[adopt].price}</span>
              <RepeatBtn size="sm" />
            </div>
            <div className="overlay-actions">
              <Btn label="Non, je garde mes gemmes" onClick={cancelAdopt} size="lg">
                <CrossIcon size={44} />
              </Btn>
              <Btn label="Oui, je l’adopte" onClick={confirmAdopt} variant="ok" size="lg">
                <CheckIcon size={44} />
              </Btn>
            </div>
          </div>
        </Overlay>
      )}
      {confirm && (
        <Overlay onClose={cancelBuy}>
          <div className="confirm-buy">
            <Plume mood="joy" size={170} bounceKey={confirm} show={confirm} accessories={onePerSlot([...equipped, confirm])} />
            <div className="confirm-price" aria-label={`${priceOf(owned, confirm)} gemmes`}>
              <GemIcon size={44} />
              <span>{priceOf(owned, confirm)}</span>
              <RepeatBtn size="sm" />
            </div>
            <div className="overlay-actions">
              <Btn label="Non, je garde mes gemmes" onClick={cancelBuy} size="lg">
                <CrossIcon size={44} />
              </Btn>
              <Btn label="Oui, je l’achète" onClick={confirmBuy} variant="ok" size="lg">
                <CheckIcon size={44} />
              </Btn>
            </div>
          </div>
        </Overlay>
      )}
    </main>
  )
}
