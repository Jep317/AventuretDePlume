/**
 * Un morceau contient-il un son « tenu », comme une voyelle ? Une touche de clavier, un clic de souris
 * ou un choc sont des sons très courts : leur niveau retombe en quelques dizaines de millisecondes.
 * Une voyelle reste près de son niveau le plus fort pendant 100 ms ou plus.
 *
 * `sustained` rend la plus longue durée (s) pendant laquelle le niveau reste à moins de 12, 9 et
 * 15 dB du maximum du morceau (trames de 10 ms).
 */
export function sustained(x: Float32Array, rate = 16000): [number, number, number] {
  const F = Math.round(rate * 0.01)
  const e: number[] = []
  for (let i = 0; i + F <= x.length; i += F) {
    let s = 0
    for (let k = 0; k < F; k++) s += x[i + k] * x[i + k]
    e.push(Math.sqrt(s / F))
  }
  if (!e.length) return [0, 0, 0]
  const top = Math.max(...e)
  const run = (ratio: number) => {
    let best = 0
    let cur = 0
    for (const v of e) {
      cur = v >= top * ratio ? cur + 1 : 0
      if (cur > best) best = cur
    }
    return best * 0.01
  }
  return [run(0.25), run(0.355), run(0.178)]
}

/**
 * Durée (s) de son net en dehors du mot reconnu : trames de 20 ms au-dessus de 10 % du niveau le plus
 * fort, avant `start` ou après `end` (avec 0,1 s de marge). Un mot bien lu occupe presque tout le
 * morceau ; dans un bruit long (clavier) ou une phrase sur autre chose, le modèle trouve parfois un
 * court passage qui ressemble au mot : le reste du morceau le trahit.
 */
export function soundOutside(x: Float32Array, start: number, end: number, rate = 16000): number {
  const F = Math.round(rate * 0.02)
  const e: number[] = []
  for (let i = 0; i + F <= x.length; i += F) {
    let s = 0
    for (let k = 0; k < F; k++) s += x[i + k] * x[i + k]
    e.push(Math.sqrt(s / F))
  }
  const top = Math.max(0, ...e)
  let n = 0
  e.forEach((v, i) => {
    const t = (i + 0.5) * 0.02
    if (v > top * 0.1 && (t < start - 0.1 || t > end + 0.1)) n++
  })
  return n * 0.02
}

/** Durée (s) de son net dans le morceau : trames de 20 ms au-dessus de 10 % du niveau le plus fort. */
export function netSound(x: Float32Array, rate = 16000): number {
  return soundOutside(x, Infinity, -Infinity, rate)
}

/**
 * Durée (s) de voix « chantée » : trames de 30 ms (pas de 10 ms) assez fortes (≥ 20 % du niveau le plus
 * fort) et périodiques comme une voix (autocorrélation ≥ 0,6 pour une hauteur de 80 à 500 Hz). Une lecture
 * en a toujours (voyelles) ; un grincement de chaise, une toux, un souffle, un murmure presque pas.
 * Mesuré sur 204 morceaux de voix d'enfant (21/12) : vraies lectures 0,16 s au moins (médiane 0,49 s),
 * fausses tentatives jugées à tort médiane 0,15 s.
 */
export function voicedTime(x: Float32Array, rate = 16000): number {
  const N = Math.round(rate * 0.03)
  const hop = Math.round(rate * 0.01)
  const lo = Math.floor(rate / 500)
  const hi = Math.floor(rate / 80)
  const win = new Float32Array(N)
  for (let i = 0; i < N; i++) win[i] = 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / (N - 1))
  const energy: number[] = []
  for (let s = 0; s + N <= x.length; s += hop) {
    let e = 0
    for (let i = 0; i < N; i++) e += x[s + i] * x[s + i]
    energy.push(Math.sqrt(e / N))
  }
  const top = Math.max(0, ...energy)
  if (!top) return 0
  const w = new Float32Array(N)
  let n = 0
  energy.forEach((e, f) => {
    if (e < top * 0.2) return
    const s = f * hop
    for (let i = 0; i < N; i++) w[i] = x[s + i] * win[i]
    let r0 = 0
    for (let i = 0; i < N; i++) r0 += w[i] * w[i]
    if (!r0) return
    let best = 0
    for (let k = lo; k < hi; k++) {
      let r = 0
      for (let i = 0; i + k < N; i++) r += w[i] * w[i + k]
      if (r > best) best = r
    }
    if (best / r0 > 0.6) n++
  })
  return n * 0.01
}
