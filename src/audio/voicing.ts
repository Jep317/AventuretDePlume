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
