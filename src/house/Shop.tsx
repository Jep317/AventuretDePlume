import { useState } from 'react'
import { sayText } from '../audio/voice'
import { sfx } from '../audio/sfx'
import { GemIcon } from '../components/Icons'
import { buyHouseItem, chooseHouseItem, useSave } from '../state/store'
import { FURNITURE, FURNITURE_BY_ID, housePrice, ownsHouse, type Choice, type Deco, type Furniture, type FurnitureId, type Model, type Pal } from './catalog'
import { FurnitureArt } from './furniture'

/** Vignette : le meuble seul, cadré sur sa zone de la maison. */
function Thumb({ f, ch, size = 64 }: { f: Furniture; ch: Choice; size?: number }) {
  const [x, y, w, h] = f.box
  return (
    <svg viewBox={`${x} ${y} ${w} ${h}`} width={size} height={size} preserveAspectRatio="xMidYMid meet" aria-hidden="true">
      <FurnitureArt id={f.id} ch={ch} />
    </svg>
  )
}

const sayChoice = (f: Furniture, m: Model, c: Pal, price: number) => {
  const color = m.colors.length > 1 ? ` ${c.word}` : ''
  sayText(`${f.name} ${m.name}${color}. ${price ? `${price} gemmes.` : 'Il est à toi !'}`)
}

/**
 * Boutique de la maison : on choisit un meuble, puis un modèle et une couleur.
 * Ce qui est à l'enfant se met tout de suite ; le reste s'essaie dans la maison
 * (`onTry`) et s'achète avec le gros bouton.
 */
export function HouseShop({ deco, onTry, onFocus }: { deco: Deco; onTry: (t: { f: FurnitureId; v: string } | null) => void; onFocus?: (f: FurnitureId) => void }) {
  const owned = useSave((s) => s.houseOwned)
  const gems = useSave((s) => s.gems)
  const [fid, setFid] = useState<FurnitureId | null>(null)
  const [trial, setTrial] = useState<{ m: Model; c: Pal } | null>(null)
  const f = fid ? FURNITURE_BY_ID[fid] : null
  const cur = f ? (trial ?? { m: deco[f.id].model, c: deco[f.id].color }) : null

  const pickFurniture = (id: FurnitureId) => {
    sfx('tap')
    setFid(id)
    onFocus?.(id)
    setTrial(null)
    onTry(null)
    sayText(`${FURNITURE_BY_ID[id].name[0].toUpperCase()}${FURNITURE_BY_ID[id].name.slice(1)} : choisis un modèle.`)
  }

  const pick = (m: Model, c: Pal) => {
    if (!f) return
    sfx('tap')
    const price = housePrice(owned, f, m, c)
    sayChoice(f, m, c, price)
    if (price === 0) {
      chooseHouseItem(f.id, m.id, c.id)
      setTrial(null)
      onTry(null)
    } else {
      setTrial({ m, c })
      onTry({ f: f.id, v: `${m.id}:${c.id}` })
    }
  }

  const buy = () => {
    if (!f || !trial) return
    const price = housePrice(owned, f, trial.m, trial.c)
    if (gems < price) {
      sayText(`Il te manque ${price - gems} gemmes. Fais des exercices pour en gagner !`)
      return
    }
    if (buyHouseItem(f.id, trial.m.id, trial.c.id)) {
      sfx('gem')
      sayText('Super, c’est à toi !')
      setTrial(null)
      onTry(null)
    }
  }

  const trialPrice = f && trial ? housePrice(owned, f, trial.m, trial.c) : 0

  return (
    <div className="house-shop">
      <div className="shop-row shop-furniture" role="list">
        {FURNITURE.map((x) => (
          <button
            key={x.id}
            type="button"
            className={`shop-tile ${fid === x.id ? 'is-on' : ''}`}
            onClick={() => pickFurniture(x.id)}
            aria-label={x.name}
            title={x.name}
          >
            <Thumb f={x} ch={deco[x.id]} size={58} />
          </button>
        ))}
      </div>

      {f && cur && (
        <>
          <div className="shop-row shop-models">
            {f.models.map((m) => {
              const color = m.id === cur.m.id ? cur.c : (m.colors.find((c) => ownsHouse(owned, f, m.id, c.id)) ?? m.colors[0])
              const price = housePrice(owned, f, m, color)
              return (
                <button
                  key={m.id}
                  type="button"
                  className={`shop-tile big ${m.id === cur.m.id ? 'is-on' : ''}`}
                  onClick={() => pick(m, color)}
                  aria-label={`${f.name} ${m.name}`}
                >
                  <Thumb f={f} ch={{ model: m, color }} size={84} />
                  <span className="shop-price">{price ? <><GemIcon size={16} /> {price}</> : '✓'}</span>
                </button>
              )
            })}
          </div>
          {cur.m.colors.length > 1 && (
            <div className="shop-row shop-colors">
              {cur.m.colors.map((c) => {
                const mine = ownsHouse(owned, f, cur.m.id, c.id)
                return (
                  <button
                    key={c.id}
                    type="button"
                    className={`shop-dot ${c.id === cur.c.id ? 'is-on' : ''} ${mine ? 'mine' : ''}`}
                    style={{ background: f.id.startsWith('wp-') ? c.dark : c.main }}
                    onClick={() => pick(cur.m, c)}
                    aria-label={c.word}
                  >
                    {mine ? '' : '·'}
                  </button>
                )
              })}
            </div>
          )}
          {trial && (
            <button type="button" className={`shop-buy ${gems < trialPrice ? 'is-short' : ''}`} onClick={buy} aria-label={`Acheter pour ${trialPrice} gemmes`}>
              <span>Acheter</span>
              <GemIcon size={26} />
              <span>{trialPrice}</span>
            </button>
          )}
        </>
      )}
    </div>
  )
}
