import { useSyncExternalStore } from 'react'
import { BADGES } from '../data/rewards'
import { say } from '../audio/voice'
import { sfx } from '../audio/sfx'

/** Annonces de badges : bandeau discret + annonce vocale après la réplique en cours. */
let toasts: { key: number; id: string }[] = []
const ls = new Set<() => void>()
let k = 0
const emit = () => ls.forEach((l) => l())

export function announceBadges(ids: string[]) {
  for (const id of ids) {
    const b = BADGES.find((x) => x.id === id)
    if (!b) continue
    const key = ++k
    toasts = [...toasts, { key, id }]
    emit()
    say('badge', { badge: b.name }, { queue: true })
    setTimeout(() => sfx('gem'), 300)
    setTimeout(() => {
      toasts = toasts.filter((t) => t.key !== key)
      emit()
    }, 4500)
  }
}

export function useToasts() {
  return useSyncExternalStore(
    (l) => {
      ls.add(l)
      return () => ls.delete(l)
    },
    () => toasts,
  )
}
