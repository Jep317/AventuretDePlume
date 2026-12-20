/**
 * Exploration : le découpage du micro laisse-t-il passer les mots dits doucement ?
 * Chaque mot de vraie voix est rejoué à plusieurs niveaux, après 1,5 s de bruit de fond léger.
 *   npx tsx bench/vad.ts
 */
import fs from 'node:fs'
import path from 'node:path'
import { BENCH, readWav } from './lib/engine.ts'
import { segmentsOf } from '../src/audio/segmenter.ts'

const cases = (JSON.parse(fs.readFileSync(path.join(BENCH, 'corpus', 'll.json'), 'utf8')) as { wav: string; ok: boolean; item: string }[]).filter((c) => c.ok)
const rms = (x: Float32Array) => Math.sqrt(x.reduce((s, v) => s + v * v, 0) / x.length)
let seed = 7
const rnd = () => ((seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff) * 2 - 1
const noises = JSON.parse(fs.readFileSync(path.join(BENCH, 'corpus', 'noise.json'), 'utf8')) as { wav: string; label: string }[]
for (const opts of [{}, { minVoiced: 0.08 }, { floor: 0.008, minVoiced: 0.08 }, { floor: 0.006, minVoiced: 0.08 }, { floor: 0.006, minVoiced: 0.12 }]) {
  console.log('== réglage', JSON.stringify(opts))
  let ns = 0
  for (const c of noises) ns += segmentsOf(readWav(path.join(BENCH, 'corpus', c.wav)), 16000, opts).length
  console.log(`   bruits : ${ns} morceaux pour ${noises.length} enregistrements`)
 for (const floor of [0.001, 0.004]) {
  for (const level of [0.1, 0.05, 0.03, 0.02]) {
    let got = 0
    let cut = 0
    const lost: string[] = []
    for (const c of cases) {
      const w = readWav(path.join(BENCH, 'corpus', c.wav))
      // Niveau du mot : la trame de 40 ms la plus forte ramenée à `level`.
      let top = 0
      for (let i = 0; i + 640 <= w.length; i += 320) top = Math.max(top, rms(w.subarray(i, i + 640)))
      const g = level / Math.max(top, 1e-6)
      const x = new Float32Array(24000 + w.length + 8000)
      for (let i = 0; i < x.length; i++) x[i] = rnd() * floor * 1.7
      for (let i = 0; i < w.length; i++) x[24000 + i] += w[i] * g
      const segs = segmentsOf(x, 16000, opts)
      if (segs.length) got++
      else lost.push(c.item)
      if (segs.length > 1) cut++
    }
    console.log(`bruit de fond ${floor} · voix (pointe) ${level} : ${got}/${cases.length} mots entendus, ${cut} coupés en deux${lost.length ? ' · perdus : ' + [...new Set(lost)].slice(0, 6).join(' ') : ''}`)
  }
}
}
