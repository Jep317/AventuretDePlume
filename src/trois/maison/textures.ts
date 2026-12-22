import { CanvasTexture, RepeatWrapping, SRGBColorSpace } from 'three'
import type { Choice } from '../../house/catalog'
import { hasard, melange } from '../modeler'

/** Les matières peintes de la maison : papiers peints, parquets, carrelage, couette. */
function toile(l: number, h: number, peindre: (g: CanvasRenderingContext2D) => void, rx = 1, ry = 1): CanvasTexture {
  const c = document.createElement('canvas')
  c.width = l
  c.height = h
  peindre(c.getContext('2d')!)
  const t = new CanvasTexture(c)
  t.colorSpace = SRGBColorSpace
  t.wrapS = t.wrapT = RepeatWrapping
  t.repeat.set(rx, ry)
  t.anisotropy = 4
  return t
}

/** Un mur entier : le papier peint, la frise en haut, le lambris en bas. */
export function papier(ch: Choice, lambris = '#fffaf0'): CanvasTexture {
  const { main, dark, light } = ch.color
  const motif = melange(dark, '#7a5a6a', 0.12)
  return toile(1024, 600, (g) => {
    g.fillStyle = main
    g.fillRect(0, 0, 1024, 600)
    const m = ch.model.id
    if (m === 'rayures') for (let x = 0; x < 1024; x += 64) {
      g.fillStyle = dark
      g.fillRect(x, 0, 32, 600)
      g.fillStyle = light
      g.fillRect(x + 34, 0, 4, 600)
      g.fillRect(x + 58, 0, 4, 600)
    }
    else if (m !== 'uni') for (let j = 0; j < 12; j++) for (let i = 0; i < 17; i++) {
      const x = i * 64 + (j % 2) * 32, y = j * 52 + 20
      g.save()
      g.translate(x, y)
      g.fillStyle = motif
      if (m === 'pois') {
        g.beginPath(); g.arc(0, 0, 11, 0, 7); g.fill()
        g.fillStyle = light
        g.beginPath(); g.arc(-3, -3, 4, 0, 7); g.fill()
      } else if (m === 'feuilles') {
        g.rotate((i + j) % 2 ? 0.6 : -0.6)
        g.strokeStyle = motif
        g.lineWidth = 2.5
        g.beginPath(); g.moveTo(0, 20); g.lineTo(0, -18); g.stroke()
        for (const [a, b] of [[-9, -8], [9, -4], [-9, 6], [9, 10]]) { g.beginPath(); g.ellipse(a, b, 9, 4.5, a > 0 ? -0.6 : 0.6, 0, 7); g.fill() }
      } else {
        g.beginPath()
        for (let k = 0; k < 10; k++) { const r = k % 2 ? 6 : 14, a = (k * Math.PI) / 5 - Math.PI / 2; g.lineTo(Math.cos(a) * r, Math.sin(a) * r) }
        g.fill()
      }
      g.restore()
    }
    else for (let i = 0; i < 700; i++) {
      g.fillStyle = i % 2 ? light : dark
      g.globalAlpha = 0.25
      g.fillRect((i * 137) % 1024, (i * 79) % 600, 18, 3)
      g.globalAlpha = 1
    }
    // frise et lambris
    g.fillStyle = lambris
    g.fillRect(0, 0, 1024, 22)
    g.fillStyle = melange(lambris, '#9a7a5a', 0.25)
    g.fillRect(0, 22, 1024, 4)
    g.fillStyle = lambris
    g.fillRect(0, 424, 1024, 176)
    for (let x = 0; x < 1024; x += 48) {
      const d = g.createLinearGradient(x, 0, x + 48, 0)
      d.addColorStop(0, 'rgba(120,85,50,.35)')
      d.addColorStop(0.08, 'rgba(255,255,255,.5)')
      d.addColorStop(0.2, 'rgba(255,255,255,0)')
      g.fillStyle = d
      g.fillRect(x, 440, 48, 160)
    }
    g.fillStyle = melange(lambris, '#ffffff', 0.5)
    g.fillRect(0, 420, 1024, 14)
    g.fillStyle = 'rgba(110,75,45,.3)'
    g.fillRect(0, 434, 1024, 5)
  })
}

export const parquet = (a = '#d9a468', b = '#b97f45'): CanvasTexture => {
  const r = hasard(7)
  return toile(1024, 640, (g) => {
    for (let j = 0; j < 8; j++) for (let i = -1; i < 5; i++) {
      const x = i * 256 + (j % 2) * 128 + (j % 3) * 30, y = j * 80
      g.fillStyle = melange(a, b, r() * 0.75)
      g.fillRect(x, y, 256, 80)
      g.strokeStyle = 'rgba(90,50,20,.16)'
      g.lineWidth = 2
      for (let k = 0; k < 4; k++) { const v = y + 10 + r() * 60; g.beginPath(); g.moveTo(x + r() * 60, v); g.bezierCurveTo(x + 90, v + 6, x + 160, v - 6, x + 190 + r() * 60, v); g.stroke() }
      g.fillStyle = 'rgba(80,45,20,.5)'
      g.fillRect(x, y, 256, 3)
      g.fillRect(x, y, 3, 80)
      g.fillStyle = 'rgba(255,240,210,.3)'
      g.fillRect(x + 3, y + 3, 253, 3)
    }
  })
}
export const carrelage = (a: string, b: string, nx: number, ny: number): CanvasTexture => toile(256, 256, (g) => {
  for (const [i, j] of [[0, 0], [1, 0], [0, 1], [1, 1]]) {
    g.fillStyle = (i + j) % 2 ? a : b
    g.fillRect(i * 128, j * 128, 128, 128)
    const d = g.createLinearGradient(i * 128, j * 128, i * 128 + 128, j * 128 + 128)
    d.addColorStop(0, 'rgba(255,255,255,.35)')
    d.addColorStop(0.5, 'rgba(255,255,255,0)')
    g.fillStyle = d
    g.fillRect(i * 128, j * 128, 128, 128)
    g.strokeStyle = 'rgba(120,110,100,.45)'
    g.lineWidth = 4
    g.strokeRect(i * 128, j * 128, 128, 128)
  }
}, nx, ny)
/** Une couette en patchwork. */
export const patchwork = (main: string, dark: string, light: string): CanvasTexture => toile(512, 512, (g) => {
  const c = [main, light, '#fff6e6', dark, '#ffd98a', light]
  for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) {
    g.fillStyle = c[(i * 2 + j * 3) % c.length]
    g.fillRect(i * 64, j * 64, 64, 64)
    g.fillStyle = 'rgba(255,255,255,.55)'
    if ((i + j) % 2) { g.beginPath(); g.arc(i * 64 + 32, j * 64 + 32, 11, 0, 7); g.fill() }
    g.setLineDash([6, 5])
    g.strokeStyle = 'rgba(255,255,255,.8)'
    g.lineWidth = 2.5
    g.strokeRect(i * 64 + 5, j * 64 + 5, 54, 54)
  }
})
export const tapis = (c: string[], rond: boolean): CanvasTexture => toile(512, 512, (g) => {
  if (rond) for (let k = 0; k < 9; k++) { g.fillStyle = c[k % c.length]; g.beginPath(); g.arc(256, 256, 256 - k * 28, 0, 7); g.fill() }
  else {
    g.fillStyle = c[0]
    g.fillRect(0, 0, 512, 512)
    g.lineWidth = 16
    for (let k = 0; k < 4; k++) { g.strokeStyle = c[(k + 1) % c.length]; g.strokeRect(20 + k * 34, 20 + k * 34, 472 - k * 68, 472 - k * 68) }
    g.fillStyle = c[1]
    g.save(); g.translate(256, 256); g.rotate(Math.PI / 4); g.fillRect(-70, -70, 140, 140); g.fillStyle = c[2]; g.fillRect(-40, -40, 80, 80); g.restore()
  }
  g.globalAlpha = 0.12
  g.fillStyle = '#5a3a2a'
  for (let y = 0; y < 512; y += 8) g.fillRect(0, y, 512, 3)
})
/** Un petit tableau : portrait d'un compagnon, paysage… */
export const tableau = (k: number): CanvasTexture => toile(128, 128, (g) => {
  const d = g.createLinearGradient(0, 0, 0, 128)
  const [a, b] = [['#bfe6f7', '#fff3d6'], ['#ffd7b0', '#ff9f9f'], ['#2d3a6a', '#7a6bc0'], ['#d9f2d0', '#fff8e0']][k % 4]
  d.addColorStop(0, a)
  d.addColorStop(1, b)
  g.fillStyle = d
  g.fillRect(0, 0, 128, 128)
  g.fillStyle = ['#7cc35a', '#4a7fb5', '#1f2850', '#f28ab2'][k % 4]
  g.beginPath(); g.moveTo(0, 100); g.quadraticCurveTo(34, 62, 70, 96); g.quadraticCurveTo(98, 70, 128, 92); g.lineTo(128, 128); g.lineTo(0, 128); g.fill()
  g.fillStyle = ['#ffd23f', '#fff1c4', '#fff6c9', '#ffffff'][k % 4]
  g.beginPath(); g.arc(92, 34, 14, 0, 7); g.fill()
})
export const ciel = (nuit: boolean): CanvasTexture => toile(8, 512, (g) => {
  const d = g.createLinearGradient(0, 0, 0, 512)
  for (const [u, c] of nuit ? ([[0, '#141a45'], [0.5, '#2b3575'], [0.8, '#5a57a3'], [1, '#8d78b8']] as const) : ([[0, '#4fa9e2'], [0.5, '#93d2f3'], [0.8, '#d3eefb'], [1, '#fff4dc']] as const)) d.addColorStop(u, c)
  g.fillStyle = d
  g.fillRect(0, 0, 8, 512)
})
