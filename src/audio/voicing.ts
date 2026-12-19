/**
 * Voix « voisée » : une vraie voix a une hauteur (le signal se répète à 70–400 Hz) qui dure.
 * Les clics du clavier, les chocs et le souffle n'en ont pas, ou seulement par éclats très
 * brefs (un clic qui résonne) : ils ne doivent jamais être envoyés à l'analyse.
 * - `total` : durée de toutes les trames voisées (s) ;
 * - `run` : plus longue suite de trames voisées à hauteur proche (s).
 * Mots courts d'adultes (Lingua Libre, 18 mots) : total 0,11–0,35 s, suite 0,11–0,30 s.
 * Clavier de Jérémie (19/12) : total 0,38 s : le total seul ne suffit pas.
 */
export function voicing(x: Float32Array, rate = 16000): { total: number; run: number } {
  const N = Math.round(rate * 0.032)
  const hop = Math.round(N / 2)
  const minLag = Math.floor(rate / 400)
  const maxLag = Math.ceil(rate / 70)
  let peak = 0
  for (let i = 0; i < x.length; i++) peak = Math.max(peak, Math.abs(x[i]))
  if (peak < 1e-4) return { total: 0, run: 0 }
  let count = 0
  let run = 0
  let best = 0
  let prevLag = 0
  for (let s = 0; s + N + maxLag <= x.length; s += hop) {
    let e0 = 0
    for (let i = 0; i < N; i++) e0 += x[s + i] * x[s + i]
    let bestR = 0
    let bestLag = 0
    // Trame trop faible : silence ou bruit de fond.
    if (Math.sqrt(e0 / N) >= Math.max(0.004, peak * 0.05))
      for (let lag = minLag; lag <= maxLag; lag++) {
        let c = 0
        let e1 = 0
        for (let i = 0; i < N; i++) {
          c += x[s + i] * x[s + i + lag]
          e1 += x[s + i + lag] * x[s + i + lag]
        }
        const r = c / Math.sqrt(e0 * e1 + 1e-12)
        if (r > bestR) {
          bestR = r
          bestLag = lag
        }
      }
    if (bestR > 0.6) {
      count++
      run = run && Math.abs(bestLag - prevLag) / prevLag < 0.2 ? run + 1 : 1
      prevLag = bestLag
      best = Math.max(best, run)
    } else {
      run = 0
      prevLag = 0
    }
  }
  return { total: (count * hop) / rate, run: (best * hop) / rate }
}

export const MIN_VOICED = 0.08
export const MIN_RUN = 0.096
/** Assez de voix pour être analysé. */
export const isVoice = (v: { total: number; run: number }) => v.total >= MIN_VOICED && v.run >= MIN_RUN
