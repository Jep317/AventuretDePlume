/**
 * Banc d'essai du micro : fait juger chaque enregistrement par la décision du jeu (la même que dans
 * le navigateur) et écrit un résultat par ligne.
 *
 *   npx tsx bench/run.ts --set synth --out avant            # tout le jeu d'enregistrements
 *   npx tsx bench/run.ts --set ll --shard 0/4 --out avant    # une part sur quatre (à lancer 4 fois en parallèle)
 *   npx tsx bench/run.ts --set synth --only jeremie          # seulement les cas remontés par Jérémie
 *
 * Réglages du jeu : --seuil 0.65 (défaut), --google phrase|rien (texte du navigateur simulé pour les phrases).
 */
import './lib/node-env.ts'
import fs from 'node:fs'
import path from 'node:path'
import { BENCH, readWav, startEngine, stats } from './lib/engine.ts'
import { addBenchTargets, scoreWord, verdictText } from '../src/audio/pronunciada.ts'
import { judgeSegment, sentenceDiag, sentenceTarget, isName } from '../src/audio/sentence.ts'
import { updateSettings } from '../src/state/store.ts'
import { segmentsOf } from '../src/audio/segmenter.ts'

/** Bruits : mots et phrase attendus pendant le bruit (rien ne doit être validé). */
const NOISE_WORDS = ['loup', 'une', 'gros', 'mouche', 'abricot', 'les', 'chaud', 'ogre']
const NOISE_SENTENCE = 'Papa a mis trop de crème fraiche dans sa tarte.'

const arg = (name: string, def?: string) => {
  const i = process.argv.indexOf(`--${name}`)
  return i >= 0 ? process.argv[i + 1] : def
}
const has = (name: string) => process.argv.includes(`--${name}`)

export interface Case {
  id: string
  wav: string
  kind: 'word' | 'sentence' | 'reread' | 'noise'
  item: string
  said: string
  ok: boolean
  cls: string
  label?: string
  voice: string
  variant?: string
  source: string
  jeremie?: boolean
  bad?: number[]
  from?: number
  to?: number
  /** Sons récoltés dans le jeu (harvest-import.ts) : mots déjà validés avant le morceau, texte du navigateur. */
  okBefore?: number[]
  heard?: string
}

const set = arg('set', 'synth')!
const out = arg('out', 'essai')!
const [si, sn] = (arg('shard', '0/1') as string).split('/').map(Number)
const only = arg('only')
const kind = arg('kind')
const google = arg('google', 'phrase')
const limit = Number(arg('limit', '0'))

if (has('sans-garde')) (globalThis as { __benchNoGuard?: boolean }).__benchNoGuard = true
updateSettings({ pronThreshold: Number(arg('seuil', '0.65')), pronCompare: !has('sans-comparaison') })

let cases: Case[] = set.split(',').flatMap((s) => JSON.parse(fs.readFileSync(path.join(BENCH, 'corpus', `${s}.json`), 'utf8')))
if (only === 'jeremie') cases = cases.filter((c) => c.jeremie)
else if (only) cases = cases.filter((c) => c.item === only || c.cls === only || c.id === only)
if (kind) cases = cases.filter((c) => c.kind === kind)
// --max n : un échantillon régulier de n cas, plus tous les cas remontés par Jérémie.
const max = Number(arg('max', '0'))
if (max && cases.length > max) {
  const j = cases.filter((c) => c.jeremie)
  const rest = cases.filter((c) => !c.jeremie)
  const step = rest.length / Math.max(1, max - j.length)
  cases = [...Array.from({ length: Math.max(0, max - j.length) }, (_, k) => rest[Math.floor(k * step)]), ...j]
}
cases = cases.filter((_, i) => i % sn === si)
if (limit) cases = cases.slice(0, limit)

for (const f of fs.readdirSync(path.join(BENCH, 'corpus'))) if (/^targets-.*\.json$/.test(f)) addBenchTargets(JSON.parse(fs.readFileSync(path.join(BENCH, 'corpus', f), 'utf8')).targets)
await startEngine({ cacheOnly: has('cache-only') })
fs.mkdirSync(path.join(BENCH, 'results'), { recursive: true })
const file = path.join(BENCH, 'results', `${out}.${si}of${sn}.jsonl`)
const fd = fs.openSync(file, 'w')
const t0 = Date.now()
let n = 0
for (const c of cases) {
  const samples = readWav(path.join(BENCH, 'corpus', c.wav))
  const res: Record<string, unknown> = { id: c.id, kind: c.kind, item: c.item, cls: c.cls, label: c.label, expected: c.ok, voice: c.voice, variant: c.variant, source: c.source, jeremie: c.jeremie, said: c.said }
  const m0 = stats.ms
  try {
    if (c.kind === 'noise') {
      // Le bruit passe par le découpage du micro, puis chaque morceau est jugé comme un mot lu.
      const gain = Number(arg('gain', '1'))
      const x = gain === 1 ? samples : samples.map((v) => Math.max(-1, Math.min(1, v * gain)))
      const segs = segmentsOf(x, 16000)
      const acc: string[] = []
      const words = [0, 1].map((j) => NOISE_WORDS[(n + j * 3) % NOISE_WORDS.length])
      for (const sg of segs.slice(0, 3))
        for (const w of words) {
          const v = await scoreWord(sg.samples, w)
          if (v?.ok) acc.push(`${w} ${Math.round(v.prob * 100)} % (${sg.info.voiced.toFixed(2)} s)`)
          if (v && !v.omitted && v.prob >= 0.65) (res.raw ??= [] as unknown[]), (res.raw as unknown[]).push({ w, prob: v.prob, sound: v.sound, fault: v.fault?.kind, dur: sg.samples.length / 16000 })
        }
      // Phrase sans l'aide du navigateur : aucun mot ne doit s'allumer.
      const sent: string[] = []
      if (has('phrases'))
        for (const sg of segmentsOf(x, 16000, { endSilence: 1, maxSec: 20 }).slice(0, 2)) {
          const j = await judgeSegment(NOISE_SENTENCE, new Set(), '', sg.samples)
          sent.push(...j.verdicts.filter((v) => v.ok).map((v) => v.text))
          ;(res.covers ??= [] as unknown[]), (res.covers as unknown[]).push({ c: j.cover, a: j.coverAll, h: j.held, ign: j.ignored, ok: j.verdicts.filter((v) => v.ok).map((v) => v.text), dur: sg.samples.length / 16000 })
        }
      res.segments = segs.length
      res.got = acc.length + sent.length > 0
      res.good = !res.got
      res.detail = `${segs.length} morceau(x)${acc.length ? ' · validé : ' + acc.join(', ') : ''}${sent.length ? ' · mots de phrase validés : ' + sent.join(' ') : ''}`
    } else if (c.kind === 'word') {
      const v = await scoreWord(samples, c.item)
      if (!v) throw new Error('mot sans cible')
      res.got = v.ok
      res.sound = v.sound
      res.fault = v.fault?.kind
      res.prob = v.prob
      res.omitted = v.omitted
      res.ph = v.phones.map((q) => [q.ipa, q.gain, q.del, q.other].map((z) => (typeof z === 'number' ? Math.round(z * 100) / 100 : z)))
      res.extra = v.extra
      res.trap = v.trap
      res.detail = verdictText(v, c.item)
      res.good = v.ok === c.ok
    } else {
      const t = sentenceTarget(c.item)!
      const nWords = t.words.length
      const okSet = new Set<number>()
      if (c.kind === 'reread') for (let k = 0; k < nWords; k++) if (k < c.from! || k >= c.to!) okSet.add(k)
      for (const k of c.okBefore ?? []) okSet.add(k)
      const heard = google === 'rien' ? '' : c.heard !== undefined ? c.heard : c.kind === 'reread' ? t.words.slice(c.from, c.to).map((w) => w.text).join(' ') : c.item
      const j = await judgeSegment(c.item, okSet, heard, samples)
      const by = new Map(j.verdicts.map((v) => [v.index, v]))
      const lo = c.kind === 'reread' ? c.from! : 0
      const hi = c.kind === 'reread' ? c.to! : nWords
      const words = []
      for (let k = lo; k < hi; k++) {
        if (okSet.has(k)) continue
        const v = by.get(k)
        words.push({ k, text: t.words[k].text, ok: !!v?.ok, judged: !!v, expected: !(c.bad ?? []).includes(k), name: isName(t, k) })
      }
      res.words = words
      // Mots bien lus refusés (ou pas jugés) et mots faux acceptés.
      res.falseRefused = words.filter((w) => w.expected && !w.ok).map((w) => w.text)
      res.falseAccepted = words.filter((w) => !w.expected && w.ok).map((w) => w.text)
      res.got = words.every((w) => w.ok)
      res.good = !(res.falseRefused as string[]).length && !(res.falseAccepted as string[]).length
      res.cover = j.cover
      res.coverAll = j.coverAll
      res.held = j.held
      res.ignored = j.ignored
      res.detail = `cherché ${j.from}-${j.to} · ${j.ignored ? 'ignoré : ' + j.ignored : sentenceDiag(j.verdicts)}`
    }
  } catch (e) {
    res.error = String((e as Error).message ?? e)
    res.good = false
  }
  res.ms = Math.round(stats.ms - m0)
  fs.writeSync(fd, JSON.stringify(res) + '\n')
  n++
  if (n % 50 === 0) console.error(`[${si}/${sn}] ${n}/${cases.length} · ${Math.round((Date.now() - t0) / 1000)} s · modèle ${stats.misses} notes, cache ${stats.hits}`)
}
console.error(`[${si}/${sn}] fini : ${n} cas en ${Math.round((Date.now() - t0) / 1000)} s (${stats.misses} notes calculées, ${stats.hits} relues)`)
