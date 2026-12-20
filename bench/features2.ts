/**
 * Exploration (2) : mot exact (A) et mot « avec confusions » (B) notés sur le même son, de plusieurs
 * façons de présenter un mot court au modèle : seul (6 passages internes), après une phrase porteuse,
 * ou répété. Sert à choisir la façon la plus rapide qui garde la justesse, puis les seuils.
 *
 *   npx tsx bench/features2.ts --set synth --shard 0/2 --max 600 --out f2 --modes single,c1,c2,tan
 */
import './lib/node-env.ts'
import fs from 'node:fs'
import path from 'node:path'
import { BENCH, readWav, startEngine, stats } from './lib/engine.ts'
import { addBenchTargets, buildTarget, scoreAll, tandem, targetOf, type Target, type TWord } from '../src/audio/pronunciada.ts'
import { confused } from '../src/audio/confusions.ts'

const arg = (name: string, def?: string) => {
  const i = process.argv.indexOf(`--${name}`)
  return i >= 0 ? process.argv[i + 1] : def
}
const set = arg('set', 'synth')!
const [si, sn] = (arg('shard', '0/1') as string).split('/').map(Number)
const max = Number(arg('max', '0'))
const modes = arg('modes', 'single,c1,tan')!.split(',')
for (const f of fs.readdirSync(path.join(BENCH, 'corpus'))) if (/^targets-.*\.json$/.test(f)) addBenchTargets(JSON.parse(fs.readFileSync(path.join(BENCH, 'corpus', f), 'utf8')).targets)
const carriers = JSON.parse(fs.readFileSync(path.join(BENCH, 'assets', 'carriers.json'), 'utf8')) as Record<string, Target>
const carWav: Record<string, Float32Array> = {}
for (const k of Object.keys(carriers)) carWav[k] = readWav(path.join(BENCH, 'assets', `${k}.wav`))

let cases = set.split(',').flatMap((s) => JSON.parse(fs.readFileSync(path.join(BENCH, 'corpus', `${s}.json`), 'utf8'))).filter((c: { kind: string }) => c.kind === 'word')
if (max && cases.length > max) {
  const j = cases.filter((c: { jeremie?: boolean; voice: string }) => c.jeremie && ['fr1', 'fr2', 'fr4', 'fr6'].includes(c.voice))
  const rest = cases.filter((c: { jeremie?: boolean }) => !c.jeremie)
  const step = rest.length / Math.max(1, max - j.length)
  cases = [...Array.from({ length: Math.max(0, max - j.length) }, (_, k) => rest[Math.floor(k * step)]), ...j]
}
cases = cases.filter((_: unknown, i: number) => i % sn === si)

const rms = (x: Float32Array) => {
  // Niveau de la voix : moyenne des trames au-dessus de -35 dB du maximum.
  const F = 320
  const e: number[] = []
  for (let i = 0; i + F <= x.length; i += F) {
    let s = 0
    for (let k = 0; k < F; k++) s += x[i + k] * x[i + k]
    e.push(s / F)
  }
  const top = Math.max(...e, 1e-12)
  const loud = e.filter((v) => v > top * 10 ** -3.5)
  return Math.sqrt(loud.reduce((a, b) => a + b, 0) / Math.max(1, loud.length))
}
/** Phrase porteuse (au niveau de la voix du morceau), silence, puis le morceau. */
function after(car: Float32Array, x: Float32Array, gap = 0.25) {
  const g = Math.round(16000 * gap)
  const k = Math.min(4, rms(x) / Math.max(1e-6, rms(car)))
  const out = new Float32Array(car.length + g + x.length + 4800)
  for (let i = 0; i < car.length; i++) out[i] = Math.max(-1, Math.min(1, car[i] * k))
  out.set(x, car.length + g)
  return out
}
type W = { prob: number; omitted?: boolean; start?: number; end?: number; phones?: { ipa: string; prob: number; llr_sub?: number; llr_del?: number }[] }
const slim = (w: W) => w && { prob: +w.prob.toFixed(4), om: !!w.omitted, s: w.start, e: w.end, ph: (w.phones ?? []).map((p) => [p.ipa, +p.prob.toFixed(3), +(p.llr_sub ?? NaN).toFixed(3), +(p.llr_del ?? NaN).toFixed(3)]) }

await startEngine()
fs.mkdirSync(path.join(BENCH, 'results'), { recursive: true })
const fd = fs.openSync(path.join(BENCH, 'results', `${arg('out', 'f2')}.${si}of${sn}.jsonl`), 'w')
const t0 = Date.now()
let n = 0
for (const c of cases) {
  const t = targetOf(c.item) as Target
  if (!t) continue
  const samples = readWav(path.join(BENCH, 'corpus', c.wav))
  const w = t.words[0]
  const cf = confused(w)
  const A = (ws: TWord[]) => buildTarget(t, ws)
  const rec: Record<string, unknown> = { id: c.id, item: c.item, ok: c.ok, cls: c.cls, label: c.label, said: c.said, voice: c.voice, variant: c.variant, source: c.source, jeremie: c.jeremie, dur: samples.length / 16000, extra: cf.extra }
  for (const m of modes) {
    if (m === 'single') {
      const [a, b] = await scoreAll(samples, [A([w]), A([cf.word])])
      rec[m] = { A: slim(a.words[0] as W), B: slim(b.words[0] as W) }
    } else if (m in carriers) {
      const x = after(carWav[m], samples)
      const cw = carriers[m].words
      const [a, b] = await scoreAll(x, [A([...cw, w]), A([...cw, cf.word])])
      rec[m] = { A: slim(a.words[cw.length] as W), B: slim(b.words[cw.length] as W), car: Math.min(...a.words.slice(0, cw.length).map((q) => q.prob)) }
    } else if (m === 'tan') {
      const x = tandem(samples, 2)
      const [a, b, ab] = await scoreAll(x, [A([w, w]), A([cf.word, cf.word]), A([w, cf.word])])
      rec[m] = { A: slim(a.words[0] as W), B: slim(b.words[0] as W), A2: slim(a.words[1] as W), B2: slim(b.words[1] as W), mixA: slim(ab.words[0] as W), mixB: slim(ab.words[1] as W) }
    }
  }
  fs.writeSync(fd, JSON.stringify(rec) + '\n')
  if (++n % 20 === 0) console.error(`[${si}/${sn}] ${n}/${cases.length} · ${Math.round((Date.now() - t0) / 1000)} s · ${stats.misses} notes`)
}
console.error(`[${si}/${sn}] fini ${n} en ${Math.round((Date.now() - t0) / 1000)} s`)
