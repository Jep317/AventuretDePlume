/**
 * La voix de Plume valide-t-elle des mots toute seule ? Ses répliques (bench/plume-synth.py), dites par
 * des voix de synthèse, passent par le découpage du micro puis par la décision du jeu, comme si le
 * micro restait ouvert pendant qu'elle parle et que l'enfant ne disait rien.
 *
 *   npx tsx bench/plume-voice.ts --shard 0/4 --out plume       # à lancer pour 0/4 … 3/4
 *   npx tsx bench/plume-voice.ts --bilan plume                 # tableau
 */
import './lib/node-env.ts'
import fs from 'node:fs'
import path from 'node:path'
import { BENCH, readWav, startEngine, stats } from './lib/engine.ts'
import { scoreWord } from '../src/audio/pronunciada.ts'
import { judgeSegment, sentenceTarget } from '../src/audio/sentence.ts'
import { updateSettings } from '../src/state/store.ts'
import { segmentsOf } from '../src/audio/segmenter.ts'
import { tokens } from '../src/engine/reading.ts'

const arg = (name: string, def?: string) => {
  const i = process.argv.indexOf(`--${name}`)
  return i >= 0 ? process.argv[i + 1] : def
}
const WORDS = ['loup', 'une', 'mouche', 'abricot']
const SENTENCES = [
  'Le livre d’Idrissa est près de la fenêtre.',
  'Le soir, maman me lit une histoire sous les étoiles.',
  'Mon ballon est dans le jardin de Colin, à côté du sapin.',
  'Je vais rentrer chez moi en passant par le parc.',
  'Papa a mis trop de crème fraiche dans sa tarte.',
]
interface PCase { id: string; wav: string; line: string; text: string; voice: string; reads: boolean }

const out = arg('out', 'plume')!
const results = path.join(BENCH, 'results')
if (arg('bilan')) {
  const rows = fs.readdirSync(results).filter((f) => f.startsWith(`${arg('bilan')}.`) && f.endsWith('.jsonl')).flatMap((f) => fs.readFileSync(path.join(results, f), 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l)))
  const by = new Map<string, { n: number; w: number; s: number; sw: number; sAdv: number; ex: string[] }>()
  for (const r of rows) {
    const k = r.reads ? 'Plume lit l’élément' : r.line.startsWith('conseil') ? 'conseils' : 'consignes et rappels'
    const b = by.get(k) ?? { n: 0, w: 0, s: 0, sw: 0, sAdv: 0, ex: [] }
    b.n++
    if (r.words.length) b.w++
    if (r.sent.some((x: { ok: string[] }) => x.ok.length)) b.s++
    b.sw += r.sent.reduce((n: number, x: { ok: string[] }) => n + x.ok.length, 0)
    b.sAdv += r.sent.reduce((n: number, x: { okRule: string[] }) => n + x.okRule.length, 0)
    if (b.ex.length < 6 && (r.words.length || r.sent.some((x: { ok: string[] }) => x.ok.length)))
      b.ex.push(`${r.id} : ${r.words.join(', ')} ${r.sent.filter((x: { ok: string[] }) => x.ok.length).map((x: { item: string; ok: string[] }) => `[${x.item.slice(0, 14)}… : ${x.ok.join(' ')}]`).join(' ')}`)
    by.set(k, b)
  }
  for (const [k, b] of by) {
    console.log(`${k} : ${b.n} répliques · un mot seul validé dans ${b.w} · des mots de phrase validés dans ${b.s} (${b.sw} mots ; ${b.sAdv} avec la règle « pas les mots que Plume dit »)`)
    b.ex.forEach((e) => console.log('   ' + e))
  }
  process.exit(0)
}

const [si, sn] = (arg('shard', '0/1') as string).split('/').map(Number)
updateSettings({ pronThreshold: Number(arg('seuil', '0.65')), pronCompare: true })
let cases: PCase[] = JSON.parse(fs.readFileSync(path.join(BENCH, 'corpus', 'plume.json'), 'utf8'))
cases = cases.filter((_, i) => i % sn === si)
await startEngine()
fs.mkdirSync(results, { recursive: true })
const fd = fs.openSync(path.join(results, `${out}.${si}of${sn}.jsonl`), 'w')
const t0 = Date.now()
let n = 0
for (const c of cases) {
  const x = readWav(path.join(BENCH, 'corpus', c.wav))
  const said = new Set(tokens(c.text))
  // Mots seuls : chaque morceau de la voix de Plume est jugé contre des mots du jeu.
  const words: string[] = []
  const wsegs = segmentsOf(x, 16000)
  for (const sg of wsegs)
    for (const w of c.reads && WORDS.includes(c.text) ? [c.text] : WORDS) {
      const v = await scoreWord(sg.samples, w)
      if (v?.ok) words.push(`${w} ${Math.round(v.prob * 100)} %`)
    }
  // Phrases : les morceaux à la suite, les mots validés le restent (comme dans le jeu).
  const sent: { item: string; ok: string[]; okRule: string[]; ignored: string[] }[] = []
  const ssegs = segmentsOf(x, 16000, { endSilence: 1, maxSec: 20 })
  for (const s of SENTENCES) {
    const t = sentenceTarget(s)!
    for (const heard of ['', c.text]) {
      const ok = new Set<number>()
      const okRule = new Set<number>()
      const ignored: string[] = []
      for (const sg of ssegs) {
        const j = await judgeSegment(s, ok, heard, sg.samples)
        if (j.ignored) ignored.push(j.ignored)
        for (const v of j.verdicts) if (v.ok) ok.add(v.index)
        // Règle du jeu pendant un conseil : un mot que Plume dit ne peut pas être validé.
        const j2 = await judgeSegment(s, okRule, heard, sg.samples)
        for (const v of j2.verdicts) if (v.ok && !tokens(v.text).some((w) => said.has(w))) okRule.add(v.index)
      }
      sent.push({ item: s + (heard ? ' (guidé)' : ''), ok: [...ok].sort((a, b) => a - b).map((k) => t.words[k].text), okRule: [...okRule].sort((a, b) => a - b).map((k) => t.words[k].text), ignored })
    }
  }
  fs.writeSync(fd, JSON.stringify({ ...c, wsegs: wsegs.length, ssegs: ssegs.map((s) => +(s.samples.length / 16000).toFixed(1)), words, sent }) + '\n')
  n++
  console.error(`[${si}/${sn}] ${n}/${cases.length} ${c.id} · ${Math.round((Date.now() - t0) / 1000)} s · ${stats.misses} notes`)
}
