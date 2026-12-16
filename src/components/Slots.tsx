interface Props {
  input: string[]
  locked?: number
  errorIndex?: number | null
  /** Nombre total de cases à afficher (sinon : lettres tapées + une case vide). */
  length?: number
  state?: 'idle' | 'ok' | 'wrong' | 'reveal'
}

/** Emplacements des lettres du mot. */
export function Slots({ input, locked = 0, errorIndex = null, length, state = 'idle' }: Props) {
  const n = Math.max(length ?? 0, input.length + (state === 'ok' || state === 'reveal' ? 0 : 1))
  const cells = Array.from({ length: n }, (_, i) => i)
  return (
    <div className={`slots slots-${state} ${n > 9 ? 'long' : ''}`} aria-live="polite" aria-label={`Ta réponse : ${input.join('')}`}>
      {cells.map((i) => {
        const c = input[i]
        const cls = ['slot']
        if (i < locked) cls.push('locked')
        if (i === errorIndex) cls.push('error')
        if (c === undefined) cls.push(i === input.length ? 'next' : 'empty')
        if (c === ' ') cls.push('space')
        return (
          <span key={i} className={cls.join(' ')}>
            {c && c !== ' ' ? c : ''}
          </span>
        )
      })}
    </div>
  )
}
