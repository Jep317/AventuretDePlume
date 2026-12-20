/**
 * Pronunciada dans Node, pour le banc d'essai : même paquet (WebAssembly) et même modèle que le jeu.
 * Chaque note brute (enregistrement, cible) est gardée sur disque : régler un seuil ou une règle
 * ne relance pas le modèle, seules les nouvelles comparaisons coûtent du temps.
 */
import { createHash } from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { useBenchScorer, type SentenceScore } from '../../src/audio/pronunciada.ts'

export const BENCH = path.dirname(path.dirname(fileURLToPath(import.meta.url)))
const MODELS = path.join(BENCH, 'models')
const CACHE = path.join(BENCH, 'cache')

const cache = new Map<string, SentenceScore>()
let shard: number | null = null
export const stats = { hits: 0, misses: 0, ms: 0 }

function loadCache() {
  if (!fs.existsSync(CACHE)) fs.mkdirSync(CACHE, { recursive: true })
  for (const f of fs.readdirSync(CACHE)) {
    if (!f.endsWith('.jsonl')) continue
    for (const line of fs.readFileSync(path.join(CACHE, f), 'utf8').split('\n')) {
      if (!line) continue
      try {
        const [k, v] = JSON.parse(line)
        cache.set(k, v)
      } catch {
        /* ligne coupée par un arrêt : ignorée */
      }
    }
  }
}

interface Scorer {
  score(samples: Float32Array, target: object): SentenceScore
}
let scorer: Scorer | null = null

/** Charge le modèle (bench/models, voir bench/fetch-model.sh) et branche le jeu dessus. */
export async function startEngine(opts: { cacheOnly?: boolean } = {}) {
  loadCache()
  if (!opts.cacheOnly) {
    const { createScorer } = (await import('pronunciada')) as unknown as {
      createScorer(o: { lang: string; model: Uint8Array; bundle: Uint8Array }): Promise<Scorer>
    }
    const model = new Uint8Array(fs.readFileSync(path.join(MODELS, 'model.onnx')))
    const bundle = new Uint8Array(fs.readFileSync(path.join(MODELS, 'pronunciada-fr.bin')))
    scorer = await createScorer({ lang: 'fr', model, bundle })
  }
  shard = fs.openSync(path.join(CACHE, `notes-${process.pid}.jsonl`), 'a')
  useBenchScorer((samples, targets) =>
    targets.map((t) => {
      const h = createHash('sha1')
      h.update(new Uint8Array(samples.buffer, samples.byteOffset, samples.byteLength))
      h.update(JSON.stringify(t))
      const key = h.digest('hex')
      const hit = cache.get(key)
      if (hit) {
        stats.hits++
        return structuredClone(hit)
      }
      if (!scorer) throw new Error('note absente du cache (relancer sans --cache-only)')
      const t0 = performance.now()
      const r = scorer.score(samples, t)
      stats.ms += performance.now() - t0
      stats.misses++
      cache.set(key, r)
      fs.writeSync(shard!, JSON.stringify([key, r]) + '\n')
      return structuredClone(r)
    }),
  )
}

/** WAV mono 16 bits → Float32Array (16 kHz attendu). */
export function readWav(file: string): Float32Array {
  const b = fs.readFileSync(file)
  let at = 12
  let fmt = { rate: 0, channels: 0, bits: 0 }
  while (at < b.length - 8) {
    const id = b.toString('ascii', at, at + 4)
    const size = b.readUInt32LE(at + 4)
    if (id === 'fmt ') fmt = { channels: b.readUInt16LE(at + 10), rate: b.readUInt32LE(at + 12), bits: b.readUInt16LE(at + 22) }
    if (id === 'data') {
      if (fmt.rate !== 16000 || fmt.channels !== 1 || fmt.bits !== 16) throw new Error(`${file} : attendu 16 kHz mono 16 bits`)
      const n = Math.min(size, b.length - at - 8) >> 1
      const out = new Float32Array(n)
      for (let i = 0; i < n; i++) out[i] = b.readInt16LE(at + 8 + 2 * i) / 32768
      return out
    }
    at += 8 + size + (size % 2)
  }
  throw new Error(`${file} : pas de données`)
}
