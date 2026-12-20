/**
 * Sonde (2) : « ou » dit à la place de « o » (grou pour gros). Le modèle note bien /o/ sur un vrai
 * « ou » : l'écart habituel (confusions.ts) ne voit rien. On mesure ici, sur de vraies voix, la note
 * du mot avec la voyelle échangée (cible à part, sans le son attendu) contre celle du mot exact.
 *   npx tsx bench/probe2.ts --shard 0/2 --out o-ou
 */
import './lib/node-env.ts'
import fs from 'node:fs'
import path from 'node:path'
import { BENCH, readWav, startEngine } from './lib/engine.ts'
import { addBenchTargets, buildTarget, scoreAll, targetOf, trimSilence, type Target, type TWord } from '../src/audio/pronunciada.ts'

const arg = (name: string, def?: string) => {
  const i = process.argv.indexOf(`--${name}`)
  return i >= 0 ? process.argv[i + 1] : def
}
const [si, sn] = (arg('shard', '0/1') as string).split('/').map(Number)
const out = arg('out', 'o-ou')!
const PAIRS: Record<string, string[]> = JSON.parse(arg('pairs', '{"o":["u"],"ɔ":["u"],"u":["o","y"],"y":["u","i"],"i":["y","e"],"e":["i","ɛ"],"a":["ɑ̃","o"],"ɑ̃":["a","ɔ̃"],"ɔ̃":["ɑ̃","o"],"ɛ̃":["ɛ","a"]}')!)
for (const f of fs.readdirSync(path.join(BENCH, 'corpus'))) if (/^targets-.*\.json$/.test(f)) addBenchTargets(JSON.parse(fs.readFileSync(path.join(BENCH, 'corpus', f), 'utf8')).targets)
const cases = (JSON.parse(fs.readFileSync(path.join(BENCH, 'corpus', `${arg('set', 'll')}.json`), 'utf8')) as { wav: string; item: string; ok: boolean; voice: string; kind: string; cls: string; said: string; label?: string }[]).filter((c) => c.kind === 'word' && (process.argv.includes('--erreurs') ? c.cls === 'voyelle' : c.ok)).filter((_, i) => i % sn === si)
await startEngine()
const fd = fs.openSync(path.join(BENCH, 'results', `${out}.${si}of${sn}.jsonl`), 'w')
let n = 0
for (const c of cases) {
  const t = targetOf(c.item) as Target | undefined
  if (!t) continue
  const w = t.words[0]
  const flat = w.syllables.flatMap((s) => s.phones)
  const swaps: { slot: number; from: string; to: string }[] = []
  flat.forEach((p, slot) => (PAIRS[p.ipa] ?? []).forEach((to) => swaps.push({ slot, from: p.ipa, to })))
  if (!swaps.length) continue
  const variant = (slot: number, to: string): TWord => {
    const v = structuredClone(w)
    let k = 0
    for (const s of v.syllables) for (const p of s.phones) { if (k === slot) { const [first, ...rest] = to.split('+'); p.ipa = first; p.alts = rest.map((r) => [r, 0]) as never } k++ }
    return v
  }
  const x = trimSilence(readWav(path.join(BENCH, 'corpus', c.wav)))
  const rs = await scoreAll(x, [t, ...swaps.map((s) => buildTarget(t, [variant(s.slot, s.to)]))])
  const a = rs[0].words[0]
  swaps.forEach((s, j) => {
    const v = rs[j + 1].words[0]
    fs.writeSync(fd, JSON.stringify({ item: c.item, ok: c.ok, said: c.said, label: c.label, voice: c.voice, slot: s.slot, last: s.slot === flat.length - 1, from: s.from, to: s.to, prob: a.prob, om: a.omitted, subA: a.phones?.[s.slot]?.llr_sub, subV: v.phones?.[s.slot]?.llr_sub, probV: v.prob, pA: a.phones?.[s.slot]?.prob, pV: v.phones?.[s.slot]?.prob }) + '\n')
  })
  if (++n % 20 === 0) console.error(`[${si}/${sn}] ${n}`)
}
console.error('fini', n)
process.exit(0)
