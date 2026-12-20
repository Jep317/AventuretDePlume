/**
 * Résumé d'un passage du banc d'essai, ou comparaison de deux passages.
 *
 *   npx tsx bench/report.ts avant            # tableau par famille de cas
 *   npx tsx bench/report.ts avant apres      # avant / après, et les cas qui ont changé
 *   npx tsx bench/report.ts apres --liste    # détail des cas ratés
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const BENCH = path.dirname(fileURLToPath(import.meta.url))
type R = { id: string; kind: string; item: string; cls: string; label?: string; expected: boolean; got?: boolean; good: boolean; source: string; variant?: string; voice: string; jeremie?: boolean; detail?: string; falseRefused?: string[]; falseAccepted?: string[]; words?: { expected: boolean; ok: boolean; name?: boolean }[]; error?: string; said?: string }

function load(name: string): Map<string, R> {
  const dir = path.join(BENCH, 'results')
  const m = new Map<string, R>()
  for (const f of fs.readdirSync(dir)) {
    if (!f.startsWith(name + '.') || !f.endsWith('.jsonl')) continue
    for (const l of fs.readFileSync(path.join(dir, f), 'utf8').split('\n')) if (l) { const r = JSON.parse(l) as R; m.set(r.id, r) }
  }
  return m
}

const names = process.argv.slice(2).filter((a) => !a.startsWith('--'))
const list = process.argv.includes('--liste')
const runs = names.map(load)

/** Famille d'un cas : source, mot ou phrase, bonne lecture ou classe d'erreur. */
const family = (r: R) => `${r.source.padEnd(7)} ${r.kind.padEnd(8)} ${(r.expected ? 'bonne lecture' : 'erreur : ' + r.cls).padEnd(22)}`

function table(m: Map<string, R>) {
  const g = new Map<string, { n: number; good: number }>()
  const add = (k: string, good: boolean) => { const x = g.get(k) ?? { n: 0, good: 0 }; x.n++; if (good) x.good++; g.set(k, x) }
  for (const r of m.values()) {
    add(family(r), r.good)
    if (r.jeremie) add(`cas de Jérémie  ${r.kind.padEnd(8)} ${(r.label ?? r.cls).padEnd(22)}`, r.good)
  }
  return g
}

const tabs = runs.map(table)
const keys = [...new Set(tabs.flatMap((t) => [...t.keys()]))].sort()
console.log(`${'famille'.padEnd(48)} ${names.map((n) => n.padStart(18)).join(' ')}`)
for (const k of keys) {
  const cells = tabs.map((t) => { const x = t.get(k); return x ? `${x.good}/${x.n} (${Math.round((100 * x.good) / x.n)} %)`.padStart(18) : ''.padStart(18) })
  console.log(`${k.padEnd(48)} ${cells.join(' ')}`)
}
// Mots de phrases : bien lus refusés, faux acceptés (compte par mot).
for (const [i, m] of runs.entries()) {
  let okW = 0, okRef = 0, badW = 0, badAcc = 0
  for (const r of m.values()) for (const w of r.words ?? []) { if (w.expected) { okW++; if (!w.ok) okRef++ } else { badW++; if (w.ok) badAcc++ } }
  if (okW) console.log(`${names[i]} · mots de phrases bien lus refusés : ${okRef}/${okW} (${((100 * okRef) / okW).toFixed(1)} %) · mots faux acceptés : ${badAcc}/${badW}`)
}
if (runs.length === 2) {
  const [a, b] = runs
  const worse: R[] = [], better: R[] = []
  for (const [id, rb] of b) { const ra = a.get(id); if (!ra) continue; if (ra.good && !rb.good) worse.push(rb); if (!ra.good && rb.good) better.push(rb) }
  console.log(`\nmieux : ${better.length} · moins bien : ${worse.length}`)
  for (const r of worse.slice(0, 60)) console.log(`  MOINS BIEN ${r.source} ${r.kind} « ${r.item} » ${r.expected ? 'bonne lecture' : r.label} (${r.voice} ${r.variant ?? ''}) → ${r.detail}`)
}
if (list) for (const r of runs[runs.length - 1].values()) if (!r.good) console.log(`RATÉ ${r.source} ${r.kind} « ${r.item} » ${r.expected ? 'bonne lecture refusée' : 'erreur acceptée : ' + r.label} (${r.voice} ${r.variant ?? ''}) dit [${r.said}] → ${r.error ?? r.detail}`)
