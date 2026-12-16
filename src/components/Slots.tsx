import type { CSSProperties } from 'react'

interface Props {
  input: string[]
  locked?: number
  errorIndex?: number | null
  /** Nombre total de cases à afficher (sinon : lettres tapées + une case vide). */
  length?: number
  state?: 'idle' | 'ok' | 'wrong' | 'reveal'
  /** Case d'écriture au milieu de la réponse (correction d'un mot) : position d'insertion. */
  cursor?: number | null
  /** Cases du mot en cours de correction (affichées en orange) : [début, fin). */
  fixing?: [number, number] | null
}

/**
 * Emplacements des lettres du mot.
 * Les cases rétrécissent pour que tout tienne sur une ligne ; si c'est vraiment
 * trop long, on ne passe à la ligne qu'entre deux mots (jamais au milieu d'un mot).
 */
const HOLE = '\u0000'

export function Slots({ input: typed, locked = 0, errorIndex = null, length, state = 'idle', cursor = null, fixing = null }: Props) {
  // Correction au milieu : une case vide s'insère à la position d'écriture.
  const input = cursor == null ? typed : [...typed.slice(0, cursor), HOLE, ...typed.slice(cursor)]
  const n = Math.max(length ?? 0, input.length + (state === 'ok' || state === 'reveal' || cursor != null ? 0 : 1))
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
    if (fixing && i >= fixing[0] && i <= fixing[1] && c !== HOLE) cls.push('error')
    if (c === HOLE) cls.push('next', 'error')
    else if (c === undefined) cls.push(i === input.length ? 'next' : 'empty')
    if (c === ' ') cls.push('space')
    return (
      <span key={i} className={cls.join(' ')} style={{ '--i': Math.min(i, 5) } as CSSProperties}>
        {c && c !== ' ' && c !== HOLE ? c : ''}
      </span>
    )
  }

  return (
    <div
      className={`slots slots-${state}`}
      style={{ '--n': n - spaces, '--s': spaces } as CSSProperties}
      aria-live="polite"
      aria-label={`Ta réponse : ${typed.join('')}`}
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
