/**
 * Exploration (3), phrases de vraies voix (Common Voice) : chaque phrase est notée telle quelle (A) et
 * « avec confusions » (B). Puis des erreurs sont fabriquées en changeant ce que le jeu attend : la
 * personne dit « pour », le jeu attend « tour » → pour lui, elle a dit /p/ au lieu de /t/.
 *
 *   npx tsx bench/features3.ts --shard 0/3 --max 300 --out f3
 */
import './lib/node-env.ts'
import fs from 'node:fs'
import path from 'node:path'
import { BENCH, readWav, startEngine, stats } from './lib/engine.ts'
import { addBenchTargets, buildTarget, scoreAll, targetOf, type Target, type TWord } from '../src/audio/pronunciada.ts'
import { CONFUSIONS, SILENT_LETTER, confused } from '../src/audio/confusions.ts'
import { isName } from '../src/audio/sentence.ts'

const arg = (name: string, def?: string) => {
  const i = process.argv.indexOf(`--${name}`)
  return i >= 0 ? process.argv[i + 1] : def
}
const [si, sn] = (arg('shard', '0/1') as string).split('/').map(Number)
const max = Number(arg('max', '0'))
for (const f of fs.readdirSync(path.join(BENCH, 'corpus'))) if (/^targets-.*\.json$/.test(f)) addBenchTargets(JSON.parse(fs.readFileSync(path.join(BENCH, 'corpus', f), 'utf8')).targets)
let cases = (JSON.parse(fs.readFileSync(path.join(BENCH, 'corpus', `${arg('set', 'cv-sent')}.json`), 'utf8')) as { id: string; item: string; wav: string; kind: string; ok: boolean; voice: string }[]).filter((c) => c.kind === 'sentence' && c.ok)
if (max) cases = cases.slice(0, max)
cases = cases.filter((_, i) => i % sn === si)

const VOW = new Set(['a', 'e', 'i', 'o', 'u', 'y', 'ɛ', 'ɔ', 'ə', 'ø', 'œ', 'ɑ', 'ɑ̃', 'ɛ̃', 'ɔ̃', 'œ̃'])
const phonesOf = (w: TWord) => w.syllables.flatMap((sy, s) => sy.phones.map((ph, p) => ({ ph, s, p })))
type W = { prob: number; omitted?: boolean; start?: number; end?: number; phones?: { ipa: string; prob: number; llr_sub?: number; llr_del?: number }[] }
const slim = (w: W) => w && { prob: +w.prob.toFixed(4), om: !!w.omitted, s: w.start, e: w.end, ph: (w.phones ?? []).map((p) => [p.ipa, +p.prob.toFixed(3), +(p.llr_sub ?? NaN).toFixed(3), +(p.llr_del ?? NaN).toFixed(3)]) }
// Générateur pseudo-aléatoire fixe : les mêmes erreurs à chaque passage (le cache des notes sert).
let seed = 12345
const rnd = () => ((seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff)
const pick = <T,>(xs: T[]) => xs[Math.floor(rnd() * xs.length)]
/** Sons q pour lesquels p (le son dit) fait partie des confusions de q. */
const REV: Record<string, string[]> = {}
for (const [q, ps] of Object.entries(CONFUSIONS)) for (const p of ps) if (p.length <= 2 && !/^[aeio]n$|ɛn/.test(p)) (REV[p] ??= []).push(q)
const ALL_C = ['p', 'b', 't', 'd', 'k', 'g', 'f', 'v', 's', 'z', 'ʃ', 'ʒ', 'm', 'n', 'l', 'ʁ']
const ALL_V = ['a', 'e', 'i', 'o', 'u', 'y', 'ɛ', 'ɔ̃', 'ɑ̃', 'ɛ̃']

await startEngine()
fs.mkdirSync(path.join(BENCH, 'results'), { recursive: true })
const fd = fs.openSync(path.join(BENCH, 'results', `${arg('out', 'f3')}.${si}of${sn}.jsonl`), 'w')
const t0 = Date.now()
let n = 0
for (const c of cases) {
  const t = targetOf(c.item) as Target
  if (!t) continue
  seed = parseInt(c.id.slice(0, 6), 16)
  const samples = readWav(path.join(BENCH, 'corpus', c.wav))
  const cfs = t.words.map((w, k) => (isName(t, k) ? null : confused(w)))
  const B = buildTarget(t, t.words.map((w, k) => cfs[k]?.word ?? w))
  // Erreurs fabriquées : jusqu'à 4 mots, un type d'erreur chacun.
  const cand = t.words.map((_, k) => k).filter((k) => !isName(t, k) && phonesOf(t.words[k]).length >= 3)
  const muts: { k: number; type: string; label: string; A: Target; B: Target }[] = []
  const types = ['confusion', 'autre', 'oubli', 'ajout']
  for (const type of types) {
    const ks = cand.filter((k) => !muts.some((m) => Math.abs(m.k - k) < 1))
    if (!ks.length) break
    for (let tries = 0; tries < 8; tries++) {
      const k = pick(ks)
      const w = structuredClone(t.words[k])
      const ps = phonesOf(w)
      let label = ''
      let extra: string | undefined
      if (type === 'confusion' || type === 'autre') {
        const { ph } = pick(ps)
        const said = ph.ipa
        const pool = type === 'confusion' ? (REV[said] ?? []) : (VOW.has(said) ? ALL_V : ALL_C).filter((q) => q !== said && !(CONFUSIONS[q] ?? []).includes(said) && !(CONFUSIONS[said] ?? []).includes(q))
        const alts = new Set(((ph.alts ?? []) as [string, number][]).map((a) => a[0]))
        const ok = pool.filter((q) => !alts.has(q))
        if (!ok.length) continue
        const q = pick(ok)
        ph.ipa = q
        ph.alts = []
        label = `attendu /${q}/, dit /${said}/ (${VOW.has(said) ? 'voyelle' : 'consonne'})`
      } else if (type === 'oubli') {
        // Le jeu attend un son de plus que ce qui est dit (consonne ajoutée dans le mot attendu).
        const at = Math.floor(rnd() * (ps.length + 1))
        const q = pick(ALL_C)
        const where = at < ps.length ? ps[at] : null
        const neighbours = [ps[at - 1]?.ph.ipa, ps[at]?.ph.ipa]
        if (neighbours.includes(q)) continue
        const sy = where ? w.syllables[where.s] : w.syllables[w.syllables.length - 1]
        sy.phones.splice(where ? where.p : sy.phones.length, 0, { ipa: q, nucleus: false, alts: [], tense: null, length: null })
        label = `attendu /${q}/ en plus (place ${at}), pas dit`
      } else {
        // Le jeu attend le mot sans sa consonne finale, et vérifie si elle est dite (lettre muette).
        const last = ps[ps.length - 1]
        if (VOW.has(last.ph.ipa) || !Object.values(SILENT_LETTER).includes(last.ph.ipa) || ps.length < 3) continue
        const nextIpa = t.words[k + 1] ? phonesOf(t.words[k + 1])[0]?.ph.ipa : undefined
        if (nextIpa === last.ph.ipa) continue
        extra = last.ph.ipa
        w.syllables[last.s].phones.splice(last.p, 1)
        if (!w.syllables[last.s].phones.length) continue
        label = `/${extra}/ final dit, pas attendu`
      }
      const words = t.words.map((x, j) => (j === k ? w : x))
      const cf = confused(w, extra ? { extra } : { noSilent: true })
      muts.push({ k, type, label, A: buildTarget(t, words), B: buildTarget(t, words.map((x, j) => (j === k ? cf.word : (cfs[j]?.word ?? x)))) })
      break
    }
  }
  const rs = await scoreAll(samples, [t, B, ...muts.flatMap((m) => [m.A, m.B])])
  const rec = {
    id: c.id,
    item: c.item,
    voice: c.voice,
    dur: samples.length / 16000,
    words: t.words.map((w, k) => ({ k, text: w.text, name: isName(t, k), n: phonesOf(w).length, extra: cfs[k]?.extra ?? 0, A: slim(rs[0].words[k] as W), B: slim(rs[1].words[k] as W) })),
    muts: muts.map((m, j) => ({ k: m.k, type: m.type, label: m.label, text: t.words[m.k].text, A: slim(rs[2 + 2 * j].words[m.k] as W), B: slim(rs[3 + 2 * j].words[m.k] as W) })),
  }
  fs.writeSync(fd, JSON.stringify(rec) + '\n')
  if (++n % 20 === 0) console.error(`[${si}/${sn}] ${n}/${cases.length} · ${Math.round((Date.now() - t0) / 1000)} s · ${stats.misses} notes`)
}
console.error(`[${si}/${sn}] fini ${n} en ${Math.round((Date.now() - t0) / 1000)} s`)
