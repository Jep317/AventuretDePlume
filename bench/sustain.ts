/**
 * Exploration : durée du son « tenu » dans un morceau (suite de trames proches du niveau le plus fort).
 * Une voyelle tient 100 ms ou plus ; un clic de clavier, quelques dizaines de ms.
 *   npx tsx bench/sustain.ts
 */
import fs from 'node:fs'
import path from 'node:path'
import { BENCH, readWav } from './lib/engine.ts'
import { segmentsOf } from '../src/audio/segmenter.ts'
import { sustained } from '../src/audio/voicing.ts'

const load = (n: string) => JSON.parse(fs.readFileSync(path.join(BENCH, 'corpus', `${n}.json`), 'utf8')) as { wav: string; kind: string; label?: string; ok: boolean; item: string }[]
const q = (xs: number[]) => {
  const s = [...xs].sort((a, b) => a - b)
  return [0, 0.05, 0.25, 0.5, 0.75, 0.95, 1].map((p) => s[Math.min(s.length - 1, Math.floor(p * s.length))]?.toFixed(2)).join(' ')
}
const groups = new Map<string, number[][]>()
const add = (g: string, v: number[]) => groups.set(g, [...(groups.get(g) ?? []), v])
const seen = new Set<string>()
for (const c of load('ll')) {
  if (seen.has(c.wav)) continue
  seen.add(c.wav)
  const x = readWav(path.join(BENCH, 'corpus', c.wav))
  for (const sg of segmentsOf(x, 16000)) add('voix ll', sustained(sg.samples))
}
const synth = load('synth').filter((c) => c.kind === 'word')
for (let i = 0; i < synth.length; i += 12) for (const sg of segmentsOf(readWav(path.join(BENCH, 'corpus', synth[i].wav)), 16000)) add('voix synth', sustained(sg.samples))
for (const c of load('noise')) for (const sg of segmentsOf(readWav(path.join(BENCH, 'corpus', c.wav)), 16000)) add(`bruit ${c.label}`, sustained(sg.samples))
for (const [g, vs] of [...groups].sort()) console.log(g.padEnd(28), String(vs.length).padStart(4), '| -12dB', q(vs.map((v) => v[0])), '| -9dB', q(vs.map((v) => v[1])), '| -15dB', q(vs.map((v) => v[2])))
