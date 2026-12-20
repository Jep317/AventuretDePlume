/**
 * Exploration : pour chaque enregistrement d'un mot, notes brutes du modèle face au mot attendu
 * (analyse seule) et face à toutes ses variantes à un son près (analyses « tandem »). Sert à choisir
 * les règles et les seuils sur des chiffres, pas à juger le jeu.
 *
 *   npx tsx bench/features.ts --set synth --shard 0/3 --max 1200 --out feat
 */
import './lib/node-env.ts'
import fs from 'node:fs'
import path from 'node:path'
import { BENCH, readWav, startEngine, stats } from './lib/engine.ts'
import { addBenchTargets, buildTarget, scoreAll, tandem, targetOf, type Target } from '../src/audio/pronunciada.ts'
import { variantsOf, ipasOf } from './lib/variants.ts'

const arg = (name: string, def?: string) => {
  const i = process.argv.indexOf(`--${name}`)
  return i >= 0 ? process.argv[i + 1] : def
}
const set = arg('set', 'synth')!
const [si, sn] = (arg('shard', '0/1') as string).split('/').map(Number)
const max = Number(arg('max', '0'))
const CHUNK = Number(arg('chunk', '7'))
const single = !process.argv.includes('--sans-seul')

for (const f of fs.readdirSync(path.join(BENCH, 'corpus'))) if (/^targets-.*\.json$/.test(f)) addBenchTargets(JSON.parse(fs.readFileSync(path.join(BENCH, 'corpus', f), 'utf8')).targets)
let cases = set.split(',').flatMap((s) => JSON.parse(fs.readFileSync(path.join(BENCH, 'corpus', `${s}.json`), 'utf8'))).filter((c: { kind: string }) => c.kind === 'word')
if (max && cases.length > max) {
  // Échantillon stable : les cas de Jérémie d'abord, puis un tirage régulier.
  const j = cases.filter((c: { jeremie?: boolean }) => c.jeremie)
  const rest = cases.filter((c: { jeremie?: boolean }) => !c.jeremie)
  const step = rest.length / Math.max(1, max - j.length)
  cases = [...j, ...Array.from({ length: Math.max(0, max - j.length) }, (_, k) => rest[Math.floor(k * step)])]
}
cases = cases.filter((_: unknown, i: number) => i % sn === si)
await startEngine()
fs.mkdirSync(path.join(BENCH, 'results'), { recursive: true })
const fd = fs.openSync(path.join(BENCH, 'results', `${arg('out', 'feat')}.${si}of${sn}.jsonl`), 'w')
const slim = (w: { prob: number; omitted?: boolean; start?: number; end?: number; score?: number; sounds_prob?: number; present_prob?: number; phones?: { ipa: string; prob: number; llr_sub?: number; llr_del?: number; start?: number; end?: number }[] }) =>
  w && { prob: w.prob, om: !!w.omitted, s: w.start, e: w.end, score: w.score, sp: w.sounds_prob, pp: w.present_prob, ph: (w.phones ?? []).map((p) => [p.ipa, +p.prob.toFixed(4), +(p.llr_sub ?? NaN).toFixed(3), +(p.llr_del ?? NaN).toFixed(3), p.start, p.end]) }
const t0 = Date.now()
let n = 0
for (const c of cases) {
  const t = targetOf(c.item) as Target
  const samples = readWav(path.join(BENCH, 'corpus', c.wav))
  const w = t.words[0]
  const vs = variantsOf(w)
  const rec: Record<string, unknown> = { id: c.id, item: c.item, ok: c.ok, cls: c.cls, label: c.label, said: c.said, voice: c.voice, variant: c.variant, source: c.source, jeremie: c.jeremie, dur: samples.length / 16000, exp: ipasOf(w) }
  if (single) rec.single = slim((await scoreAll(samples, [t]))[0].words[0] as never)
  const out = []
  for (let a = 0; a < vs.length; a += CHUNK) {
    const part = vs.slice(a, a + CHUNK)
    const [r] = await scoreAll(tandem(samples, part.length + 1), [buildTarget(t, [w, ...part.map((v) => v.word)])])
    part.forEach((v, k) => out.push({ type: v.type, label: v.label, at: v.at, ipas: v.ipas, base: slim(r.words[0] as never), r: slim(r.words[k + 1] as never) }))
  }
  rec.variants = out
  fs.writeSync(fd, JSON.stringify(rec) + '\n')
  if (++n % 20 === 0) console.error(`[${si}/${sn}] ${n}/${cases.length} · ${Math.round((Date.now() - t0) / 1000)} s · ${stats.misses} notes`)
}
console.error(`[${si}/${sn}] fini ${n} en ${Math.round((Date.now() - t0) / 1000)} s`)
