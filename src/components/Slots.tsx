import type { CSSProperties } from 'react'

interface Props {
  input: string[]
  locked?: number
  errorIndex?: number | null
  /** Nombre total de cases à afficher (sinon : lettres tapées + une case vide). */
  length?: number
  state?: 'idle' | 'ok' | 'wrong' | 'reveal'
}

/**
 * Emplacements des lettres du mot.
 * Les cases rétrécissent pour que tout tienne sur une ligne ; si c'est vraiment
 * trop long, on ne passe à la ligne qu'entre deux mots (jamais au milieu d'un mot).
 */
export function Slots({ input, locked = 0, errorIndex = null, length, state = 'idle' }: Props) {
  const n = Math.max(length ?? 0, input.length + (state === 'ok' || state === 'reveal' ? 0 : 1))
  const cells = Array.from({ length: n }, (_, i) => i)
  const spaces = cells.filter((i) => input[i] === ' ').length

  // Regroupe les cases par mot ; les espaces restent entre les groupes.
  const groups: number[][] = [[]]
  for (const i of cells) {
    if (input[i] === ' ') groups.push([i], [])
    else groups[groups.length - 1].push(i)
  }

  const cell = (i: number) => {
    const c = input[i]
    const cls = ['slot']
    if (i < locked) cls.push('locked')
    if (i === errorIndex) cls.push('error')
    if (c === undefined) cls.push(i === input.length ? 'next' : 'empty')
    if (c === ' ') cls.push('space')
    return (
      <span key={i} className={cls.join(' ')} style={{ '--i': Math.min(i, 5) } as CSSProperties}>
        {c && c !== ' ' ? c : ''}
      </span>
    )
  }

  return (
    <div
      className={`slots slots-${state}`}
      style={{ '--n': n - spaces, '--s': spaces } as CSSProperties}
      aria-live="polite"
      aria-label={`Ta réponse : ${input.join('')}`}
    >
      {groups.map((g, gi) =>
        g.length === 1 && input[g[0]] === ' ' ? (
          cell(g[0])
        ) : g.length ? (
          <span key={`w${gi}`} className="slot-word">
            {g.map(cell)}
          </span>
        ) : null,
      )}
    </div>
  )
}
