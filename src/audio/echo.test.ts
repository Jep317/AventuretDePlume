import { describe, expect, it } from 'vitest'
import { EchoWatch } from './echo'

/** Trames de 43 ms (comme le micro du jeu) de `from` à `to` (ms), au niveau donné ; seuil de voix 0,008. */
function feed(w: EchoWatch, from: number, to: number, level: (t: number) => number) {
  for (let t = from; t < to; t += 43) w.frame(t, level(t), 0.008)
}

describe('le micro entend-il Plume ? (echo.ts)', () => {
  it('ne sait pas tant que Plume n’a pas parlé', () => {
    const w = new EchoWatch()
    feed(w, 0, 3000, () => 0.002)
    expect(w.state).toBe('unknown')
  })

  it('calme avant, puis du son dès que Plume parle : il l’entend (en moins d’une seconde)', () => {
    const w = new EchoWatch()
    feed(w, 0, 1000, () => 0.002)
    w.utterStart(1000)
    feed(w, 1000, 1400, (t) => (t > 1100 ? 0.2 : 0.002))
    expect(w.state).toBe('yes')
  })

  it('calme avant, et rien ne bouge pendant qu’elle parle : il ne l’entend pas', () => {
    const w = new EchoWatch()
    feed(w, 0, 1000, () => 0.002)
    w.utterStart(1000)
    feed(w, 1000, 2400, () => 0.0021)
    expect(w.state).toBe('unknown')
    feed(w, 2400, 2700, () => 0.002)
    expect(w.state).toBe('no')
  })

  it('un écho faible, sous le seuil de voix, mais qui fait monter le niveau : pas de « non »', () => {
    const w = new EchoWatch()
    feed(w, 0, 1000, () => 0.001)
    w.utterStart(1000)
    feed(w, 1000, 4000, () => 0.005)
    w.utterEnd(4000)
    expect(w.state).toBe('unknown')
  })

  it('du bruit juste avant : rien n’est conclu sur le début de la parole', () => {
    const w = new EchoWatch()
    feed(w, 0, 1000, (t) => (t > 800 ? 0.1 : 0.002))
    w.utterStart(1000)
    feed(w, 1000, 1600, () => 0.1)
    expect(w.state).toBe('unknown')
  })

  it('l’enfant lit un mot par-dessus Plume (micro sans écho) : toujours « non »', () => {
    const w = new EchoWatch()
    feed(w, 0, 1000, () => 0.002)
    w.utterStart(1000)
    feed(w, 1000, 3000, () => 0.002)
    expect(w.state).toBe('no')
    // Un mot de 0,5 s à 3 s, Plume parle jusqu'à 6 s.
    feed(w, 3000, 6000, (t) => (t < 3500 ? 0.15 : 0.002))
    w.utterEnd(6000)
    expect(w.state).toBe('no')
    // Parole suivante : l'enfant lit encore, au milieu.
    w.utterStart(8000)
    feed(w, 6000, 12000, (t) => (t > 9500 && t < 10000 ? 0.15 : 0.002))
    w.utterEnd(12000)
    expect(w.state).toBe('no')
  })

  it('l’écho apparaît en cours de route (casque débranché) : « oui » dès la parole suivante', () => {
    const w = new EchoWatch()
    feed(w, 0, 1000, () => 0.002)
    w.utterStart(1000)
    feed(w, 1000, 4000, () => 0.002)
    w.utterEnd(4000)
    expect(w.state).toBe('no')
    feed(w, 4000, 6000, () => 0.002)
    w.utterStart(6000)
    feed(w, 6000, 6500, (t) => (t > 6150 ? 0.2 : 0.002))
    expect(w.state).toBe('yes')
  })

  it('écho sans calme avant (pièce bruyante) : « oui » à la fin de la parole, par la part de son', () => {
    const w = new EchoWatch()
    feed(w, 0, 1000, () => 0.002)
    w.utterStart(1000)
    feed(w, 1000, 4000, () => 0.002)
    w.utterEnd(4000)
    expect(w.state).toBe('no')
    feed(w, 4000, 6000, (t) => (t > 5800 ? 0.1 : 0.002))
    w.utterStart(6000)
    feed(w, 6000, 9000, (t) => (Math.floor(t / 400) % 4 ? 0.2 : 0.002))
    w.utterEnd(9000)
    expect(w.state).toBe('yes')
  })

  it('après un « oui », une parole dans le calme sans que le niveau bouge remet « non »', () => {
    const w = new EchoWatch()
    feed(w, 0, 1000, () => 0.002)
    w.utterStart(1000)
    feed(w, 1000, 2000, () => 0.2)
    w.utterEnd(2000)
    expect(w.state).toBe('yes')
    feed(w, 2000, 5000, () => 0.002)
    w.utterStart(5000)
    feed(w, 5000, 7000, () => 0.002)
    expect(w.state).toBe('no')
  })

  it('un autre micro : tout est à mesurer de nouveau', () => {
    const w = new EchoWatch()
    feed(w, 0, 1000, () => 0.002)
    w.utterStart(1000)
    feed(w, 1000, 3000, () => 0.002)
    expect(w.state).toBe('no')
    w.reset()
    expect(w.state).toBe('unknown')
  })
})
