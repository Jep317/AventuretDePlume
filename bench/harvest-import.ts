/**
 * Sons récoltés dans le jeu (espace parent › Sons de lecture › Exporter) → jeu d'enregistrements `harvest`.
 *
 *   npx tsx bench/harvest-import.ts ~/Téléchargements/plume-sons-202612201530.zip [autre.zip…]
 *   npx tsx bench/run.ts --set harvest --out enfant
 *   npx tsx bench/report.ts enfant --liste
 *
 * Les sons vont dans bench/corpus/harvest/ (hors git : voix d'enfant, ne jamais les committer) et la
 * liste des cas dans bench/corpus/harvest.json. Plusieurs exports se cumulent ; un même morceau
 * exporté deux fois garde l'avis du parent le plus récent.
 *
 * Vérité d'un cas :
 *  - avis du parent « bien » / « erreur » : c'est la vérité (source `enfant`) ;
 *  - « ignorer » (bruit, autre voix) : rien ne doit être validé (source `enfant`, classe `bruit`) ;
 *  - sans avis : la décision du jeu à l'époque sert de référence (source `enf-?`) : le rapport montre alors
 *    seulement ce qui a CHANGÉ depuis, pas si c'était juste.
 * Phrase avec « erreur » : on ne sait pas quel mot ; les mots que le jeu avait refusés sont comptés faux.
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import type { ClipMeta } from '../src/audio/harvest.ts'

const BENCH = path.dirname(fileURLToPath(import.meta.url))
const CORPUS = path.join(BENCH, 'corpus')
const OUT = path.join(CORPUS, 'harvest')

/** Lit une archive .zip sans compression (celle que fait le jeu). */
function readZip(file: string): Map<string, Buffer> {
  const b = fs.readFileSync(file)
  let end = b.length - 22
  while (end >= 0 && b.readUInt32LE(end) !== 0x06054b50) end--
  if (end < 0) throw new Error(`${file} : pas une archive zip`)
  const n = b.readUInt16LE(end + 10)
  let at = b.readUInt32LE(end + 16)
  const out = new Map<string, Buffer>()
  for (let k = 0; k < n; k++) {
    if (b.readUInt32LE(at) !== 0x02014b50) throw new Error(`${file} : archive abîmée`)
    const method = b.readUInt16LE(at + 10)
    const size = b.readUInt32LE(at + 20)
    const nameLen = b.readUInt16LE(at + 28)
    const extra = b.readUInt16LE(at + 30)
    const comment = b.readUInt16LE(at + 32)
    const local = b.readUInt32LE(at + 42)
    const name = b.toString('utf8', at + 46, at + 46 + nameLen)
    if (method !== 0) throw new Error(`${file} : « ${name} » est compressé (archive refaite à la main ?) : décompresser puis passer le dossier`)
    const start = local + 30 + b.readUInt16LE(local + 26) + b.readUInt16LE(local + 28)
    out.set(name, b.subarray(start, start + size))
    at += 46 + nameLen + extra + comment
  }
  return out
}

/** Archive .zip ou dossier déjà décompressé. */
function readExport(p: string): Map<string, Buffer> {
  if (fs.statSync(p).isFile()) return readZip(p)
  const out = new Map<string, Buffer>()
  out.set('sons.json', fs.readFileSync(path.join(p, 'sons.json')))
  for (const f of fs.readdirSync(path.join(p, 'sons'))) out.set(`sons/${f}`, fs.readFileSync(path.join(p, 'sons', f)))
  return out
}

type V = { index: number; text: string; ok: boolean }
function caseOf(c: ClipMeta) {
  const known = c.label === 'bien' || c.label === 'erreur'
  const base = {
    id: `harvest-${c.id}`,
    wav: `harvest/${c.id}.wav`,
    item: c.item,
    said: c.label === 'bien' ? c.item : '',
    voice: 'enfant',
    source: c.label ? 'enfant' : 'enf-?',
    label: c.label ?? `jeu : ${c.ok ? 'accepté' : 'refusé'}`,
    variant: c.exercise,
    harvest: { at: c.at, attempt: c.attempt, build: c.build, threshold: c.threshold, gameOk: c.ok, summary: c.summary, inAdvice: c.inAdvice },
  }
  if (c.kind === 'word') {
    const ok = c.label === 'ignorer' ? false : known ? c.label === 'bien' : c.ok
    return { ...base, kind: 'word', ok, cls: c.label === 'ignorer' ? 'bruit' : ok ? 'bonne' : known ? 'erreur-enfant' : 'refusé-par-le-jeu' }
  }
  const vs = (Array.isArray(c.verdict) ? c.verdict : []) as V[]
  const before = new Set(c.okBefore ?? [])
  let bad: number[]
  if (c.label === 'bien') bad = []
  else if (c.label === 'ignorer') bad = Array.from({ length: 60 }, (_, k) => k).filter((k) => !before.has(k))
  else bad = vs.filter((v) => !v.ok && !before.has(v.index)).map((v) => v.index)
  return {
    ...base,
    kind: 'sentence',
    ok: !bad.length,
    cls: c.label === 'ignorer' ? 'bruit' : bad.length ? (known ? 'erreur-enfant' : 'refusé-par-le-jeu') : 'bonne',
    bad,
    okBefore: c.okBefore ?? [],
    heard: c.heard ?? '',
  }
}

const inputs = process.argv.slice(2)
if (!inputs.length) {
  console.error('usage : npx tsx bench/harvest-import.ts <export.zip | dossier> [...]')
  process.exit(1)
}
fs.mkdirSync(OUT, { recursive: true })
const listFile = path.join(CORPUS, 'harvest.json')
const cases = new Map<string, ReturnType<typeof caseOf>>()
if (fs.existsSync(listFile)) for (const c of JSON.parse(fs.readFileSync(listFile, 'utf8'))) cases.set(c.id, c)
let added = 0
for (const p of inputs) {
  const files = readExport(p)
  const m = JSON.parse(files.get('sons.json')!.toString('utf8')) as { format: string; clips: ClipMeta[] }
  if (m.format !== 'plume-sons') throw new Error(`${p} : pas un export de sons de Plume`)
  for (const c of m.clips) {
    const wav = files.get(`sons/${c.id}.wav`)
    if (!wav) continue
    fs.writeFileSync(path.join(OUT, `${c.id}.wav`), wav)
    if (!cases.has(`harvest-${c.id}`)) added++
    cases.set(`harvest-${c.id}`, caseOf(c))
  }
}
const all = [...cases.values()].sort((a, b) => (a.id < b.id ? -1 : 1))
fs.writeFileSync(listFile, JSON.stringify(all, null, 1))
const count = (f: (c: (typeof all)[number]) => boolean) => all.filter(f).length
console.error(
  `${added} nouveau(x) morceau(x), ${all.length} en tout : ${count((c) => c.kind === 'word')} mots, ${count((c) => c.kind === 'sentence')} phrases · ` +
    `${count((c) => c.source === 'enfant')} avec l'avis du parent, ${count((c) => c.source !== 'enfant')} sans.`,
)
