import { useEffect, useState } from 'react'
import { sayLetter } from '../audio/voice'
import { sfx } from '../audio/sfx'

const ABC = [
  ['a', 'b', 'c', 'd', 'e', 'f', 'g'],
  ['h', 'i', 'j', 'k', 'l', 'm', 'n'],
  ['o', 'p', 'q', 'r', 's', 't', 'u'],
  ['v', 'w', 'x', 'y', 'z'],
]
const AZERTY = [
  ['a', 'z', 'e', 'r', 't', 'y', 'u', 'i', 'o', 'p'],
  ['q', 's', 'd', 'f', 'g', 'h', 'j', 'k', 'l', 'm'],
  ['w', 'x', 'c', 'v', 'b', 'n'],
]
const ACCENTS = ['é', 'è', 'ê', 'à', 'ç', 'ù']
const MORE = ['â', 'î', 'ô', 'û', 'ë', 'ï', 'œ', "'", '-']
const VOWELS = new Set(['a', 'e', 'i', 'o', 'u', 'y', 'é', 'è', 'ê', 'ë', 'à', 'â', 'î', 'ï', 'ô', 'û', 'ù', 'œ'])
export const ALL_KEYS = new Set([...ABC.flat(), ...ACCENTS, ...MORE, ' '])

interface Props {
  onKey: (c: string) => void
  onBackspace: () => void
  onEnter: () => void
  layout: 'abc' | 'azerty'
  /** Affiche la touche espace (si une dictée contient des mots composés). */
  space?: boolean
  disabled?: boolean
}

/**
 * Clavier visuel : 26 lettres (ordre alphabétique par défaut, plus facile à 7 ans),
 * lettres accentuées fréquentes, et un panneau « autres signes ».
 * Le clavier physique fonctionne aussi.
 */
export function Keyboard({ onKey, onBackspace, onEnter, layout, space, disabled }: Props) {
  const [more, setMore] = useState(false)
  const rows = layout === 'azerty' ? AZERTY : ABC

  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if (disabled || e.ctrlKey || e.metaKey || e.altKey) return
      const t = e.target as HTMLElement
      if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA')) return
      if (e.key === 'Backspace') {
        e.preventDefault()
        onBackspace()
      } else if (e.key === 'Enter') {
        e.preventDefault()
        onEnter()
      } else {
        const k = e.key.toLowerCase()
        if (k === ' ' && !space) return
        if (ALL_KEYS.has(k) || k === '’') {
          e.preventDefault()
          onKey(k === '’' ? "'" : k)
        }
      }
    }
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  }, [onKey, onBackspace, onEnter, disabled, space])

  const press = (c: string) => {
    if (disabled) return
    sfx('tap')
    sayLetter(c)
    onKey(c)
  }

  const key = (c: string) => (
    <button
      key={c}
      type="button"
      className={`key ${VOWELS.has(c) ? 'vowel' : ''}`}
      onClick={() => press(c)}
      disabled={disabled}
      aria-label={c === "'" ? 'apostrophe' : c === '-' ? 'trait d’union' : c}
    >
      {c}
    </button>
  )

  return (
    <div className={`keyboard layout-${layout}`}>
      {rows.map((r, i) => (
        <div className="key-row" key={i}>
          {r.map(key)}
          {layout === 'abc' && i === 3 && (
            <button
              type="button"
              className={`key key-more ${more ? 'on' : ''}`}
              aria-label="Autres signes"
              onClick={() => setMore((m) => !m)}
              disabled={disabled}
            >
              â…
            </button>
          )}
        </div>
      ))}
      <div className="key-row accents">
        {ACCENTS.map(key)}
        {layout === 'azerty' && (
          <button type="button" className={`key key-more ${more ? 'on' : ''}`} aria-label="Autres signes" onClick={() => setMore((m) => !m)}>
            â…
          </button>
        )}
      </div>
      {/* Deux rangées : 9 touches sur une seule débordent d'un téléphone en vertical. */}
      {more && <div className="key-row accents more">{MORE.slice(0, 5).map(key)}</div>}
      {more && <div className="key-row accents more">{MORE.slice(5).map(key)}</div>}
      {space && (
        <div className="key-row">
          <button type="button" className="key key-space" aria-label="espace" onClick={() => press(' ')} disabled={disabled}>
            ␣
          </button>
        </div>
      )}
    </div>
  )
}
