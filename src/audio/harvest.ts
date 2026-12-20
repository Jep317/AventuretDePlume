/**
 * Récolte des sons de lecture (option de l'espace parent, désactivée par défaut).
 *
 * Quand le parent l'active, chaque morceau que le micro juge (moteur Pronunciada) est gardé SUR
 * L'APPAREIL, dans IndexedDB, avec ce qui était attendu et ce que le micro a décidé. Rien n'est
 * envoyé nulle part : le parent peut écouter, dire « bien lu » ou « erreur », exporter un fichier
 * .zip (lu par bench/harvest-import.ts) ou tout effacer.
 *
 * Le jeu n'appelle qu'une fonction, `keepClip`, qui ne fait rien quand l'option est coupée.
 */

/** Ce que le parent a dit en réécoutant : bien lu, erreur, ou à ignorer (bruit, autre personne…). */
export type ClipLabel = 'bien' | 'erreur' | 'ignorer'

export interface ClipMeta {
  id: string
  /** Date du morceau (ISO). */
  at: string
  kind: 'word' | 'sentence'
  /** Exercice (id de lectures.ts) et position dans l'exercice. */
  exercise: string
  index: number
  /** Mot ou phrase attendu. */
  item: string
  /** Combien de morceaux pour cet élément jusqu'ici, celui-ci compris (dans cette visite de l'exercice). */
  attempt: number
  /** Durée (s). */
  seconds: number
  /** Décision du jeu : accepté (mot), ou tous les mots cherchés acceptés (phrase). */
  ok: boolean
  /** Résumé lisible (verdictText, sentenceDiag…). */
  summary: string
  /** Détail brut de la décision (notes par son, erreur trouvée, mesures de bruit…). */
  verdict: unknown
  /** Phrases : mots déjà validés avant ce morceau, partie cherchée, texte entendu par le navigateur. */
  okBefore?: number[]
  from?: number
  to?: number
  heard?: string
  /** Morceau ignoré par le jeu (bruit), avec la raison. */
  ignored?: string
  /** Commencé pendant un conseil de Plume (sa voix peut s'y entendre). */
  inAdvice?: boolean
  /** Réglages au moment du morceau. */
  threshold?: number
  build?: string
  label?: ClipLabel
}

// ─── Option ────────────────────────────────────────────────────────
const KEY = 'plume.harvest'
let on = typeof localStorage !== 'undefined' && localStorage.getItem(KEY) === '1'
const listeners = new Set<() => void>()
export const harvestOn = () => on
export function setHarvestOn(v: boolean) {
  on = v
  try {
    if (v) localStorage.setItem(KEY, '1')
    else localStorage.removeItem(KEY)
  } catch {
    // stockage indisponible : l'option ne dure que le temps de la visite
  }
  listeners.forEach((f) => f())
}
export const onHarvestChange = (f: () => void) => (listeners.add(f), () => void listeners.delete(f))

/** Place maximale (octets de son) : au-delà, les plus anciens morceaux sont effacés. ~100 min de voix. */
export const MAX_BYTES = 200 * 1024 * 1024
export const RATE = 16000

// ─── Stockage (IndexedDB) ──────────────────────────────────────────
const DB = 'plume-sons'
let dbp: Promise<IDBDatabase> | null = null
function db(): Promise<IDBDatabase> {
  dbp ??= new Promise((res, rej) => {
    const r = indexedDB.open(DB, 1)
    r.onupgradeneeded = () => {
      r.result.createObjectStore('meta', { keyPath: 'id' })
      r.result.createObjectStore('audio')
    }
    r.onsuccess = () => res(r.result)
    r.onerror = () => {
      dbp = null
      rej(r.error)
    }
  })
  return dbp
}
function tx<T>(stores: string[], mode: IDBTransactionMode, run: (t: IDBTransaction) => IDBRequest<T> | void): Promise<T | undefined> {
  return db().then(
    (d) =>
      new Promise((res, rej) => {
        const t = d.transaction(stores, mode)
        const r = run(t)
        t.oncomplete = () => res(r ? r.result : undefined)
        t.onerror = () => rej(t.error)
        t.onabort = () => rej(t.error)
      }),
  )
}

/** Son 16 kHz en entiers 16 bits (deux fois plus petit, même format que le banc). */
export function toInt16(x: Float32Array): Int16Array {
  const out = new Int16Array(x.length)
  for (let i = 0; i < x.length; i++) out[i] = Math.max(-32768, Math.min(32767, Math.round(x[i] * 32767)))
  return out
}

const attempts = new Map<string, number>()
let seq = 0

/**
 * Garde un morceau jugé (sans effet si l'option est coupée). Ne bloque jamais le jeu : erreurs ignorées.
 * `meta` : tout sauf id, date, durée et numéro d'essai, calculés ici.
 */
export function keepClip(samples16k: Float32Array, meta: Omit<ClipMeta, 'id' | 'at' | 'seconds' | 'attempt' | 'build'>) {
  if (!on || typeof indexedDB === 'undefined' || !samples16k.length) return
  const k = `${meta.exercise}#${meta.index}`
  const attempt = (attempts.get(k) ?? 0) + 1
  attempts.set(k, attempt)
  const now = new Date()
  const id = `${now.toISOString().replace(/[-:]/g, '').replace(/\..*/, '')}-${(seq++ % 1000).toString().padStart(3, '0')}`
  const full: ClipMeta = {
    ...meta,
    id,
    at: now.toISOString(),
    seconds: Math.round((samples16k.length / RATE) * 100) / 100,
    attempt,
    build: typeof __BUILD__ === 'string' ? __BUILD__ : undefined,
  }
  // JSON aller-retour : le verdict ne garde que des données simples (pas de fonctions ni de Set).
  const safe = JSON.parse(JSON.stringify(full)) as ClipMeta
  const pcm = toInt16(samples16k).buffer
  void tx(['meta', 'audio'], 'readwrite', (t) => {
    t.objectStore('meta').put(safe)
    t.objectStore('audio').put(pcm, id)
  })
    .then(trim)
    .catch(() => {})
}

/** Efface les plus anciens morceaux au-delà de MAX_BYTES. */
async function trim() {
  const all = await listClips()
  let bytes = all.reduce((s, c) => s + c.seconds * RATE * 2, 0)
  const drop: string[] = []
  for (const c of all) {
    if (bytes <= MAX_BYTES) break
    bytes -= c.seconds * RATE * 2
    drop.push(c.id)
  }
  if (drop.length) await deleteClips(drop)
}

/** Tous les morceaux, du plus ancien au plus récent. */
export async function listClips(): Promise<ClipMeta[]> {
  if (typeof indexedDB === 'undefined') return []
  const all = ((await tx(['meta'], 'readonly', (t) => t.objectStore('meta').getAll())) ?? []) as ClipMeta[]
  return all.sort((a, b) => (a.id < b.id ? -1 : 1))
}

export async function clipSamples(id: string): Promise<Int16Array | null> {
  const b = (await tx(['audio'], 'readonly', (t) => t.objectStore('audio').get(id))) as ArrayBuffer | undefined
  return b ? new Int16Array(b) : null
}

export async function setLabel(id: string, label: ClipLabel | undefined) {
  const m = (await tx(['meta'], 'readonly', (t) => t.objectStore('meta').get(id))) as ClipMeta | undefined
  if (!m) return
  if (label) m.label = label
  else delete m.label
  await tx(['meta'], 'readwrite', (t) => void t.objectStore('meta').put(m))
}

export async function deleteClips(ids: string[]) {
  await tx(['meta', 'audio'], 'readwrite', (t) => {
    for (const id of ids) {
      t.objectStore('meta').delete(id)
      t.objectStore('audio').delete(id)
    }
  })
}

export async function clearClips() {
  await tx(['meta', 'audio'], 'readwrite', (t) => {
    t.objectStore('meta').clear()
    t.objectStore('audio').clear()
  })
}

// ─── Fichiers ──────────────────────────────────────────────────────
/** WAV 16 kHz mono 16 bits (le format que lit bench/lib/engine.ts). */
export function wavBytes(pcm: Int16Array, rate = RATE): Uint8Array {
  const out = new Uint8Array(44 + pcm.length * 2)
  const v = new DataView(out.buffer)
  const str = (at: number, s: string) => [...s].forEach((c, i) => v.setUint8(at + i, c.charCodeAt(0)))
  str(0, 'RIFF')
  v.setUint32(4, 36 + pcm.length * 2, true)
  str(8, 'WAVE')
  str(12, 'fmt ')
  v.setUint32(16, 16, true)
  v.setUint16(20, 1, true)
  v.setUint16(22, 1, true)
  v.setUint32(24, rate, true)
  v.setUint32(28, rate * 2, true)
  v.setUint16(32, 2, true)
  v.setUint16(34, 16, true)
  str(36, 'data')
  v.setUint32(40, pcm.length * 2, true)
  for (let i = 0; i < pcm.length; i++) v.setInt16(44 + 2 * i, pcm[i], true)
  return out
}

const CRC = (() => {
  const t = new Uint32Array(256)
  for (let n = 0; n < 256; n++) {
    let c = n
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
    t[n] = c >>> 0
  }
  return t
})()
export function crc32(b: Uint8Array): number {
  let c = 0xffffffff
  for (let i = 0; i < b.length; i++) c = CRC[(c ^ b[i]) & 0xff] ^ (c >>> 8)
  return (c ^ 0xffffffff) >>> 0
}

/** Archive .zip sans compression (le son se compresse mal ; aucun module à ajouter). */
export function makeZip(files: { name: string; data: Uint8Array }[], date = new Date()): Uint8Array {
  const enc = new TextEncoder()
  const dosTime = (date.getHours() << 11) | (date.getMinutes() << 5) | (date.getSeconds() >> 1)
  const dosDate = ((date.getFullYear() - 1980) << 9) | ((date.getMonth() + 1) << 5) | date.getDate()
  const parts: Uint8Array[] = []
  const central: Uint8Array[] = []
  let offset = 0
  for (const f of files) {
    const name = enc.encode(f.name)
    const crc = crc32(f.data)
    const head = new Uint8Array(30 + name.length)
    const h = new DataView(head.buffer)
    h.setUint32(0, 0x04034b50, true)
    h.setUint16(4, 20, true)
    h.setUint16(6, 0x0800, true) // noms en UTF-8
    h.setUint16(8, 0, true)
    h.setUint16(10, dosTime, true)
    h.setUint16(12, dosDate, true)
    h.setUint32(14, crc, true)
    h.setUint32(18, f.data.length, true)
    h.setUint32(22, f.data.length, true)
    h.setUint16(26, name.length, true)
    head.set(name, 30)
    const cen = new Uint8Array(46 + name.length)
    const c = new DataView(cen.buffer)
    c.setUint32(0, 0x02014b50, true)
    c.setUint16(4, 20, true)
    c.setUint16(6, 20, true)
    c.setUint16(8, 0x0800, true)
    c.setUint16(10, 0, true)
    c.setUint16(12, dosTime, true)
    c.setUint16(14, dosDate, true)
    c.setUint32(16, crc, true)
    c.setUint32(20, f.data.length, true)
    c.setUint32(24, f.data.length, true)
    c.setUint16(28, name.length, true)
    c.setUint32(42, offset, true)
    cen.set(name, 46)
    parts.push(head, f.data)
    central.push(cen)
    offset += head.length + f.data.length
  }
  const size = central.reduce((s, c) => s + c.length, 0)
  const end = new Uint8Array(22)
  const e = new DataView(end.buffer)
  e.setUint32(0, 0x06054b50, true)
  e.setUint16(8, files.length, true)
  e.setUint16(10, files.length, true)
  e.setUint32(12, size, true)
  e.setUint32(16, offset, true)
  const all = [...parts, ...central, end]
  const out = new Uint8Array(all.reduce((s, p) => s + p.length, 0))
  let at = 0
  for (const p of all) {
    out.set(p, at)
    at += p.length
  }
  return out
}

/** Archive à exporter : sons/<id>.wav + sons.json (liste des morceaux avec leur décision). */
export async function exportZip(): Promise<{ data: Uint8Array; count: number }> {
  const clips = await listClips()
  const files: { name: string; data: Uint8Array }[] = []
  const kept: ClipMeta[] = []
  for (const c of clips) {
    const pcm = await clipSamples(c.id)
    if (!pcm) continue
    files.push({ name: `sons/${c.id}.wav`, data: wavBytes(pcm) })
    kept.push(c)
  }
  const manifest = { format: 'plume-sons', version: 1, exportedAt: new Date().toISOString(), clips: kept }
  files.unshift({ name: 'sons.json', data: new TextEncoder().encode(JSON.stringify(manifest, null, 1)) })
  return { data: makeZip(files), count: kept.length }
}
