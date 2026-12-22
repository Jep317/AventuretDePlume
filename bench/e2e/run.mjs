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
import http from 'node:http'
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

/**
 * Scénarios « plume » : la voix de Plume existe vraiment (répliques de bench/plume-synth.py à la place
 * de la synthèse du navigateur) et, avec `echo`, elle revient dans le micro comme sur un appareil
 * dont le haut-parleur est repris par le micro. Le micro est alors fabriqué dans la page : la piste
 * du scénario, plus la voix de Plume au moment où elle parle.
 */
function plumeSetup(cfg) {
  const log = (window.__bancVoix = [])
  let ac = null
  let dest = null
  let t0 = 0
  const buffers = new Map()
  const load = async (url) => {
    if (!buffers.has(url)) buffers.set(url, await ac.decodeAudioData(await (await fetch(url)).arrayBuffer()))
    return buffers.get(url)
  }
  const ready = (async () => {
    ac = new AudioContext()
    dest = ac.createMediaStreamDestination()
    // Un souffle très léger : un vrai micro ne rend jamais un silence parfait.
    const hiss = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate)
    const h = hiss.getChannelData(0)
    for (let i = 0; i < h.length; i++) h[i] = (Math.random() * 2 - 1) * 0.0015
    const hs = ac.createBufferSource()
    hs.buffer = hiss
    hs.loop = true
    hs.connect(dest)
    hs.start()
    await Promise.all([load(cfg.base + '/__banc/piste.wav'), ...cfg.lines.map((l) => load(l.url))])
  })()
  navigator.mediaDevices.getUserMedia = async () => {
    await ready
    if (!t0) {
      t0 = performance.now()
      window.__bancMicAt = t0
      const src = ac.createBufferSource()
      src.buffer = buffers.get(cfg.base + '/__banc/piste.wav')
      src.connect(dest)
      src.start()
    }
    return dest.stream
  }
  const norm = (t) => t.replace(/\s+/g, ' ').trim()
  let cur = null
  const fake = {
    speaking: false,
    pending: false,
    paused: false,
    getVoices: () => [],
    addEventListener() {},
    removeEventListener() {},
    cancel() {
      const c = cur
      cur = null
      c?.stop()
    },
    speak(u) {
      const line = cfg.lines.find((l) => norm(l.text) === norm(u.text))
      const buf = buffers.get((line ?? cfg.lines[0]).url)
      // Réplique sans enregistrement (variantes) : la voix de la première, coupée à la durée du texte.
      const seconds = line ? buf.duration : Math.min(buf.duration, 0.3 + u.text.length * 0.065)
      let over = false
      let src = null
      const me = {
        stop() {
          if (over) return
          over = true
          clearTimeout(timer)
          try {
            src?.stop()
          } catch {
            /* pas encore lancée */
          }
          fake.speaking = false
          log.push({ t: (performance.now() - t0) / 1000, fin: u.text.slice(0, 40) })
          u.onend?.({})
        },
      }
      cur?.stop()
      cur = me
      fake.speaking = true
      let timer = setTimeout(() => {
        if (over) return
        log.push({ t: (performance.now() - t0) / 1000, dit: u.text.slice(0, 40), secondes: seconds })
        if (cfg.echo && ac && dest) {
          src = ac.createBufferSource()
          src.buffer = buf
          const g = ac.createGain()
          g.gain.value = cfg.gain ?? 0.7
          src.connect(g).connect(dest)
          src.start(0, 0, seconds)
        }
        u.onstart?.({})
        timer = setTimeout(() => {
          if (cur === me) cur = null
          me.stop()
        }, seconds * 1000)
      }, 80)
    },
  }
  Object.defineProperty(window, 'speechSynthesis', { value: fake, configurable: true })
}

async function runScenario(sc) {
  const missing = sc.audio.find((p) => p.missing)
  if (missing) throw new Error(`enregistrement absent : ${missing.missing}`)
  const track = buildTrack(sc.audio)
  const wav = path.join(HERE, '.piste.wav')
  fs.writeFileSync(wav, track.buf)
  const ctx = await chromium.launchPersistentContext(path.join(HERE, '.profil'), {
    headless: true,
    ...(CHROME ? { executablePath: CHROME } : {}),
    args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream', `--use-file-for-fake-audio-capture=${wav}%noloop`, '--autoplay-policy=no-user-gesture-required'],
    permissions: ['microphone'],
    // Sans le service worker du jeu : si le serveur local est arrêté, il servirait en silence un ancien build gardé.
    serviceWorkers: 'block',
  })
  const page = ctx.pages()[0] ?? (await ctx.newPage())
  const logs = []
  let sounds = null
  page.on('pageerror', (e) => logs.push('ERREUR PAGE ' + e.message))
  if (process.env.PLUME_DEBUG) {
    page.on('console', (m) => console.log('   console', m.type(), m.text().slice(0, 300)))
    page.on('requestfailed', (r) => console.log('   requête ratée', r.url().slice(0, 120), r.failure()?.errorText))
    page.on('response', (r) => r.status() >= 400 && console.log('   réponse', r.status(), r.url().slice(0, 120)))
  }
  try {
    if (sc.plume) {
      const voice = sc.plume.voice ?? 'fr_FR-siwis-medium'
      const lines = JSON.parse(fs.readFileSync(path.join(BENCH, 'corpus', 'plume.json'), 'utf8'))
        .filter((l) => l.voice === voice)
        .map((l) => ({ text: l.text, url: `/__banc/${l.wav}` }))
      // Les sons sont servis par un petit serveur à part (le service worker du jeu ne les connaît pas).
      sounds = http.createServer((req, res) => {
        const rel = decodeURIComponent(req.url.split('/__banc/')[1] ?? '')
        const file = path.join(BENCH, 'corpus', rel)
        const body = rel === 'piste.wav' ? track.buf : rel.startsWith('plume/') && fs.existsSync(file) ? fs.readFileSync(file) : null
        res.writeHead(body ? 200 : 404, { 'Content-Type': 'audio/wav', 'Access-Control-Allow-Origin': '*', 'Cache-Control': 'no-store' })
        res.end(body ?? '')
      })
      await new Promise((r) => sounds.listen(0, '127.0.0.1', r))
      const base = `http://127.0.0.1:${sounds.address().port}`
      await page.addInitScript(plumeSetup, { echo: !!sc.plume.echo, gain: sc.plume.gain, base, lines: lines.map((l) => ({ ...l, url: base + l.url })) })
    }
    // Adresse toujours nouvelle : sinon le navigateur de test peut garder un ancien build en cache.
    await page.goto(URL + (URL.includes('?') ? '&' : '?') + 'banc=' + Date.now())
    await page.waitForFunction(() => window.__plumeDebug && window.__plumeGo, null, { timeout: 30000 })
    // Sans écran, la reconnaissance du navigateur n'écrit jamais rien : le jeu s'en passe (comme avant pronGoogle: false).
    await page.evaluate((flags) => Object.assign(window, { __plumeNoGoogle: true }, flags), sc.flags ?? {})
    await page.evaluate((settings) => window.__plumeDebug.updateSettings({ micOn: true, ...settings }), sc.settings ?? {})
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
    const todo = [...(sc.actions ?? [])]
    while (Date.now() < end) {
      // Gestes du scénario (toucher un bouton à une heure donnée).
      while (todo.length && (Date.now() - t0) / 1000 >= todo[0].at) {
        const a = todo.shift()
        await page.click(a.click).catch((e) => logs.push('geste raté : ' + e.message.split('\n')[0]))
      }
      const snap = await page.evaluate(() => ({
        progress: document.querySelector('.fs-progress')?.getAttribute('aria-label') ?? '',
        info: document.querySelector('.engine-info')?.textContent ?? '',
        words: [...document.querySelectorAll('.reading-sentence span[data-w]')].map((s) => (s.className === 'heard' ? 'V' : s.className === 'retry' ? 'O' : s.className === 'pending' ? 'p' : '.')).join(''),
        over: !!document.querySelector('.result-stars'),
        bubble: document.querySelector('.bubble')?.textContent ?? '',
        skip: !!document.querySelector('button[aria-label="J’ai lu, on passe à la suite"]'),
        gauge: !!document.querySelector('.wand-gauge'),
        lit: [...document.querySelectorAll('.reading-sentence span[data-w].wand-lit')].map((x) => Number(x.dataset.w)),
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
    const voice = sc.plume ? await page.evaluate(() => window.__bancVoix) : []
    const result = { events, marks: track.marks, threads, index, validatedAt: (i) => events.find((e) => index(e) > i)?.t, final: events[events.length - 1], logs, voice }
    const problems = sc.check(result) ?? []
    return { problems, result }
  } finally {
    sounds?.close()
    await ctx.close()
  }
}

// Le jeu doit être servi (npm run build puis http.server dans dist) : sinon on s'arrête tout de suite.
await fetch(URL).then((r) => {
  if (!r.ok) throw new Error(`${URL} répond ${r.status}`)
}).catch((e) => {
  console.error(`Le jeu n’est pas servi à ${URL} (${e.message}). Lancer : npm run build && (cd dist && python3 -m http.server 4173 &)`)
  process.exit(2)
})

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
      for (const e of result.events) console.log(`   ${e.t.toFixed(1)} s · ${e.progress}${e.words ? ' · ' + e.words : ''}${e.gauge ? ' · jauge' : ''}${e.lit?.length ? ' · baguette sur ' + e.lit.join(',') : ''} · ${e.info.slice(0, 260)}${e.bubble ? ' · bulle : ' + e.bubble.slice(0, 160) : ''}`)
      for (const v of result.voice) console.log(`   Plume ${v.t.toFixed(1)} s : ${v.dit ? `dit « ${v.dit}… » (${v.secondes.toFixed(1)} s)` : `se tait (« ${v.fin}… »)`}`)
      for (const l of result.logs) console.log('   ' + l)
    }
    if (problems.length) failed++
  } catch (e) {
    failed++
    console.log('ERREUR ' + (e?.message ?? e))
  }
}
process.exit(failed ? 1 : 0)
