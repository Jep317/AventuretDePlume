/**
 * Durée de voix « voisée » (une vraie voix a une hauteur : le signal se répète à 70–400 Hz).
 * Les clics du clavier, les chocs et le souffle n'en ont pas : ils ne doivent jamais être
 * envoyés à l'analyse (Pronunciada validait des mots sans que personne ne parle).
 */
export function voicedSeconds(x: Float32Array, rate = 16000): number {
  const N = Math.round(rate * 0.032)
  const hop = Math.round(N / 2)
  const minLag = Math.floor(rate / 400)
  const maxLag = Math.ceil(rate / 70)
  let peak = 0
  for (let i = 0; i < x.length; i++) peak = Math.max(peak, Math.abs(x[i]))
  if (peak < 1e-4) return 0
  let count = 0
  for (let s = 0; s + N + maxLag <= x.length; s += hop) {
    let e0 = 0
    for (let i = 0; i < N; i++) e0 += x[s + i] * x[s + i]
    // Trame trop faible : silence ou bruit de fond.
    if (Math.sqrt(e0 / N) < Math.max(0.004, peak * 0.05)) continue
    let best = 0
    for (let lag = minLag; lag <= maxLag; lag++) {
      let c = 0
      let e1 = 0
      for (let i = 0; i < N; i++) {
        c += x[s + i] * x[s + i + lag]
        e1 += x[s + i + lag] * x[s + i + lag]
      }
      const r = c / Math.sqrt(e0 * e1 + 1e-12)
      if (r > best) best = r
    }
    if (best > 0.6) count++
  }
  return (count * hop) / rate
}

/** Assez de voix pour être analysé. */
export const MIN_VOICED = 0.06
