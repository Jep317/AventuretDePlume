/**
 * Hasard déterminé par la partie : la même graine donne toujours le même
 * mélange. Une partie rechargée est identique, un bug se reproduit.
 */
function hash(text: string): number {
  let h = 2166136261
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return h >>> 0
}

/** Empreinte courte d'un texte (pour comparer deux états sans les garder en entier). */
export const fingerprint = (text: string): string => hash(text).toString(36) + text.length.toString(36)

function mulberry32(seed: number): () => number {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** Mélange `items` d'après la graine de la partie et le nom du mélange. */
export function shuffle<T>(items: readonly T[], graine: number, nom: string): T[] {
  const next = mulberry32((graine ^ hash(nom)) >>> 0)
  const out = [...items]
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(next() * (i + 1))
    ;[out[i], out[j]] = [out[j], out[i]]
  }
  return out
}

/** Suite de nombres entre 0 et 1, toujours la même pour une graine (le robot-joueur se rejoue à l'identique). */
export const randomOf = (graine: number): (() => number) => mulberry32(graine)
