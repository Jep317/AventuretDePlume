/**
 * Sonde : note un enregistrement contre des suites de sons au choix (pour comprendre le modèle).
 *   npx tsx bench/probe.ts ll trop trou "t ʁ o" "t ʁ u" "t ʁ y"
 * (jeu, mot attendu, mot dit, puis les suites de sons à essayer)
 */
import './lib/node-env.ts'
import fs from 'node:fs'
import path from 'node:path'
import { BENCH, readWav, startEngine } from './lib/engine.ts'
import { scoreAll, trimSilence, type Target } from '../src/audio/pronunciada.ts'

const [set, item, said, ...seqs] = process.argv.slice(2)
const cases = JSON.parse(fs.readFileSync(path.join(BENCH, 'corpus', `${set}.json`), 'utf8')) as { wav: string; item: string; said: string; voice: string; kind: string }[]
const pick = cases.filter((c) => c.kind === 'word' && c.item === item && c.said === said)
await startEngine()
const target = (seq: string): Target => ({ lang: 'fr', text: 'x', words: [{ text: 'x', syllables: [{ phones: seq.split(' ').map((p) => { const [ipa, ...alts] = p.split('|'); return { ipa, alts: alts.map((a) => [a === '_' ? '' : a, 0] as [string, number]) } }) }] }] }) as unknown as Target
for (const c of pick) {
  const x = trimSilence(readWav(path.join(BENCH, 'corpus', c.wav)))
  const rs = await scoreAll(x, seqs.map(target))
  console.log(`${c.voice} dit « ${c.said} »`)
  rs.forEach((r, i) => {
    const w = r.words[0]
    console.log(`  [${seqs[i]}] ${(w.prob * 100).toFixed(0)} %${w.omitted ? ' (omis)' : ''} · ${(w.phones ?? []).map((p) => `${p.ipa} ${(p.prob * 100).toFixed(0)} sub ${p.llr_sub?.toFixed(1)} del ${p.llr_del?.toFixed(1)}`).join(' · ')}`)
  })
}
process.exit(0)
