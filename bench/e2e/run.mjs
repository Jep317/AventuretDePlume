/**
 * Essai du jeu entier dans un vrai navigateur (Chromium sans écran) : le micro est remplacé par un
 * fichier son fabriqué à partir d'enregistrements du banc (« lo », puis « loup » bien lu, bruit de
 * clavier…). Tout tourne comme chez l'enfant : découpage du micro, modèle Pronunciada téléchargé,
 * fils d'analyse, écran de lecture. On vérifie ce qui est validé, quand, et ce que voit le parent.
 *
 *   npm run build && (cd dist && python3 -m http.server 4173 &)
 *   node bench/e2e/run.mjs              # tous les scénarios
 *   node bench/e2e/run.mjs clavier      # un seul
 *
 * Les scénarios sont dans bench/e2e/scenarios.mjs. Le modèle (52 Mo) est gardé dans bench/e2e/.profil.
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { createRequire } from 'node:module'
import { scenarios } from './scenarios.mjs'

const require = createRequire(import.meta.url)
const { chromium } = require('playwright')
const HERE = path.dirname(fileURLToPath(import.meta.url))
const BENCH = path.dirname(HERE)
const URL = process.env.PLUME_URL ?? 'http://localhost:4173/'
// Navigateur déjà installé sur la machine (sinon celui de Playwright).
const CHROME = process.env.PLUME_CHROME ?? (fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined)
const only = process.argv.slice(2).filter((a) => !a.startsWith('--'))
const verbose = process.argv.includes('--detail')

function readWav16k(file) {
  const b = fs.readFileSync(file)
  let o = 12
  while (b.toString('ascii', o, o + 4) !== 'data') o += 8 + b.readUInt32LE(o + 4)
  const n = b.readUInt32LE(o + 4) / 2
  const x = new Float32Array(n)
  for (let i = 0; i < n; i++) x[i] = b.readInt16LE(o + 8 + 2 * i) / 32768
  return x
}
/** Piste du micro (48 kHz) : silences et enregistrements 16 kHz mis bout à bout. Renvoie aussi l'heure de chaque morceau. */
function buildTrack(parts) {
  const R = 48000
  const chunks = []
  const marks = []
  let t = 0
  for (const p of parts) {
    if (p.silence) {
      chunks.push(new Float32Array(Math.round(p.silence * R)))
      t += p.silence
      continue
    }
    const x = readWav16k(path.join(BENCH, 'corpus', p.wav))
    const y = new Float32Array(x.length * 3)
    const g = p.gain ?? 1
    for (let i = 0; i < y.length; i++) {
      const k = i / 3
      const a = Math.floor(k)
      y[i] = g * (x[a] + (x[Math.min(x.length - 1, a + 1)] - x[a]) * (k - a))
    }
    marks.push({ at: t, label: p.label ?? p.wav })
    chunks.push(y)
    t += y.length / R
  }
  const n = chunks.reduce((s, c) => s + c.length, 0)
  const buf = Buffer.alloc(44 + 2 * n)
  buf.write('RIFF', 0)
  buf.writeUInt32LE(36 + 2 * n, 4)
  buf.write('WAVEfmt ', 8)
  buf.writeUInt32LE(16, 16)
  buf.writeUInt16LE(1, 20)
  buf.writeUInt16LE(1, 22)
  buf.writeUInt32LE(R, 24)
  buf.writeUInt32LE(2 * R, 28)
  buf.writeUInt16LE(2, 32)
  buf.writeUInt16LE(16, 34)
  buf.write('data', 36)
  buf.writeUInt32LE(2 * n, 40)
  let o = 44
  for (const c of chunks) for (let i = 0; i < c.length; i++, o += 2) buf.writeInt16LE(Math.max(-32768, Math.min(32767, Math.round(c[i] * 32767))), o)
  return { buf, marks, seconds: t }
}

async function runScenario(sc) {
  const track = buildTrack(sc.audio)
  const wav = path.join(HERE, '.piste.wav')
  fs.writeFileSync(wav, track.buf)
  const ctx = await chromium.launchPersistentContext(path.join(HERE, '.profil'), {
    headless: true,
    ...(CHROME ? { executablePath: CHROME } : {}),
    args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream', `--use-file-for-fake-audio-capture=${wav}%noloop`, '--autoplay-policy=no-user-gesture-required'],
    permissions: ['microphone'],
  })
  const page = ctx.pages()[0] ?? (await ctx.newPage())
  const logs = []
  page.on('pageerror', (e) => logs.push('ERREUR PAGE ' + e.message))
  try {
    await page.goto(URL)
    await page.waitForFunction(() => window.__plumeDebug && window.__plumeGo, null, { timeout: 30000 })
    await page.evaluate((flags) => Object.assign(window, flags), sc.flags ?? {})
    await page.evaluate((settings) => window.__plumeDebug.updateSettings({ micOn: true, engine: 'pronunciada', pronThreshold: 0.65, pronCompare: true, pronGoogle: false, ...settings }), sc.settings ?? {})
    const loaded = await page.evaluate(() => window.__plumeDebug.loadPronunciada())
    if (!loaded) throw new Error('le modèle ne s’est pas chargé')
    // Le deuxième fil d'analyse se charge en arrière-plan : on lui laisse le temps (sauf scénario à un fil).
    if (!sc.flags?.__pronOneThread) await page.waitForFunction(() => window.__plumeDebug.analysisThreads() >= 2, null, { timeout: 60000 }).catch(() => {})
    const threads = await page.evaluate(() => window.__plumeDebug.analysisThreads())
    await page.evaluate((id) => window.__plumeGo({ name: 'reading', id }), sc.lecture)
    await page.waitForSelector('.mic-chip.listening', { timeout: 20000 })
    const t0 = Date.now()
    // Journal : à chaque changement, l'heure (depuis l'ouverture du micro), le rang du mot en cours et la ligne du parent.
    const events = []
    let prev = ''
    const end = t0 + (track.seconds + (sc.tail ?? 8)) * 1000
    while (Date.now() < end) {
      const snap = await page.evaluate(() => ({
        progress: document.querySelector('.fs-progress')?.getAttribute('aria-label') ?? '',
        info: document.querySelector('.engine-info')?.textContent ?? '',
        words: [...document.querySelectorAll('.reading-sentence span[data-w]')].map((s) => (s.className === 'heard' ? 'V' : s.className === 'retry' ? 'O' : s.className === 'pending' ? 'p' : '.')).join(''),
        over: !!document.querySelector('.result-stars'),
        bubble: document.querySelector('.bubble')?.textContent ?? '',
      }))
      const key = JSON.stringify(snap)
      if (key !== prev) {
        prev = key
        events.push({ t: (Date.now() - t0) / 1000, ...snap })
      }
      if (snap.over) break
      await page.waitForTimeout(100)
    }
    const index = (e) => (e.over ? Infinity : Number((e.progress.match(/^(\d+)/) ?? [0, 0])[1]) - 1)
    const result = { events, marks: track.marks, threads, index, validatedAt: (i) => events.find((e) => index(e) > i)?.t, final: events[events.length - 1], logs }
    const problems = sc.check(result) ?? []
    return { problems, result }
  } finally {
    await ctx.close()
  }
}

let failed = 0
for (const sc of scenarios) {
  if (only.length && !only.some((o) => sc.name.includes(o))) continue
  process.stdout.write(`▶ ${sc.name} … `)
  try {
    const { problems, result } = await runScenario(sc)
    console.log(problems.length ? `RATÉ (${result.threads} fil(s))` : `ok (${result.threads} fil(s))`)
    for (const p of problems) console.log('   ✗ ' + p)
    if (problems.length || verbose) {
      for (const m of result.marks) console.log(`   son ${m.at.toFixed(1)} s : ${m.label}`)
      for (const e of result.events) console.log(`   ${e.t.toFixed(1)} s · ${e.progress}${e.words ? ' · ' + e.words : ''} · ${e.info.slice(0, 260)}${e.bubble ? ' · bulle : ' + e.bubble.slice(0, 160) : ''}`)
      for (const l of result.logs) console.log('   ' + l)
    }
    if (problems.length) failed++
  } catch (e) {
    failed++
    console.log('ERREUR ' + (e?.message ?? e))
  }
}
process.exit(failed ? 1 : 0)
