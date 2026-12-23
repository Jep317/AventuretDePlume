// Filme une page du lien AVEC le son des voix, à vitesse vraie quelle que soit la lenteur de la machine : l'horloge de la
// page avance image par image (page.clock), et les voix sont rejouées sur cette horloge puis mélangées au film. Pour
// juger une bouche, un geste ou un enchaînement sur la parole (né le 23/12 avec src/bouche.ts).
// Usage : [CHROMIUM=…] node outils/filmer-parole.cjs <page> <sortie.mp4> [--lien dossier] [--plus '&x'] [--de 0] [--duree 12] [--ips 25] [--taille 960x540]
//   --de : secondes de page passées avant de filmer (les voix y sont jouées aussi). Écrit aussi <sortie>.json (les voix, la bouche).
const { chromium } = require('playwright')
const fs = require('node:fs'), os = require('node:os'), path = require('node:path')
const { execFileSync } = require('node:child_process')
const args = process.argv.slice(2), val = (n, d) => (args.includes(n) ? args[args.indexOf(n) + 1] : d)
const [page, sortie] = args, IPS = Number(val('--ips', 25)), DE = Number(val('--de', 0)), DUREE = Number(val('--duree', 12))
const lien = path.resolve(val('--lien', path.join(__dirname, '../apercus/prologue'))), [L, H] = val('--taille', '960x540').split('x').map(Number)
;(async () => {
  const s = require('./serveur.cjs').servir(lien)
  const b = await chromium.launch({ ...(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {}), args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] })
  const p = await (await b.newContext({ viewport: { width: L, height: H } })).newPage()
  p.on('pageerror', (e) => console.error('ERREUR', String(e)))
  // Les durées des sons : celles des index.
  const durees = {}
  for (const d of fs.readdirSync(path.join(lien, 'voix'), { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name + '/').concat(''))
    for (const e of Object.values(JSON.parse(fs.readFileSync(path.join(lien, 'voix', d, 'index.json'))))) durees['voix/' + d + e.fichier] = e.duree
  await p.clock.install()
  await p.addInitScript((durees) => {
    // Le lecteur des voix suit l'horloge de la page.
    const de = new WeakMap(), P = HTMLMediaElement.prototype, vrai = P.play
    window.voixFilmees = []
    const cle = (el) => (/voix\/.*\.mp3/.exec(el.src) || [])[0]
    P.play = function () {
      const k = cle(this)
      if (!k) return vrai.call(this)
      const v = { k, t: performance.now() / 1000, a: null, vitesse: this.playbackRate }
      window.voixFilmees.push(v); de.set(this, v)
      setTimeout(() => { if (de.get(this) === v && v.a === null) { v.a = performance.now() / 1000; this.onended?.(new Event('ended')) } }, (durees[k] / v.vitesse) * 1000)
      return Promise.resolve()
    }
    P.pause = function () { const v = de.get(this); if (v && v.a === null) v.a = performance.now() / 1000 }
    const t = Object.getOwnPropertyDescriptor(P, 'currentTime')
    Object.defineProperty(P, 'currentTime', { configurable: true, set: t.set, get() { const v = de.get(this); return v ? ((v.a ?? performance.now() / 1000) - v.t) * v.vitesse : t.get.call(this) } })
    const pa = Object.getOwnPropertyDescriptor(P, 'paused')
    Object.defineProperty(P, 'paused', { configurable: true, get() { const v = de.get(this); return v ? v.a !== null : pa.get.call(this) } })
  }, durees)
  await p.goto(`${s.base.replace(/\/$/, '')}/${page}.html#sans-relance${val('--plus', '')}`)
  // Le chargement prend du temps vrai : on laisse les fichiers venir, l'horloge n'avance qu'un peu.
  for (let i = 0; i < 40; i++) { await p.clock.runFor(50); await new Promise((ok) => setTimeout(ok, 150)); if (await p.$('#aller:not([hidden]):not([disabled])')) break }
  await p.evaluate(() => { const a = document.querySelector('#aller'); if (a && !a.hidden) a.click() })
  // Dès ici l'horloge n'avance que sur ordre (sans cela elle suit aussi le temps vrai).
  await p.clock.pauseAt(await p.evaluate(() => Date.now() + 1000))
  const pas = 1000 / IPS, dossier = fs.mkdtempSync(path.join(os.tmpdir(), 'film-'))
  for (let t = 0; t < DE; t += 0.1) { await p.clock.fastForward(100); await p.evaluate(() => 0) }
  const debut = await p.evaluate(() => performance.now() / 1000), bouches = []
  const N = Math.round(DUREE * IPS)
  for (let i = 0; i < N; i++) {
    await p.clock.fastForward(pas)
    bouches.push(await p.evaluate(() => [performance.now() / 1000, window.plumeBouche ? window.plumeBouche() : null]))
    await p.screenshot({ path: path.join(dossier, String(i).padStart(5, '0') + '.jpg'), type: 'jpeg', quality: 88 })
  }
  const voix = await p.evaluate(() => window.voixFilmees)
  await b.close(); s.fermer?.()
  // Le film et ses voix, chacune à son instant.
  const fin = debut + DUREE, sons = voix.filter((v) => (v.a ?? fin) > debut && v.t < fin)
  const entrees = [], filtres = []
  sons.forEach((v, i) => {
    entrees.push('-i', path.join(lien, v.k))
    const saut = Math.max(0, debut - v.t), long = Math.min(v.a ?? fin, fin) - Math.max(v.t, debut)
    filtres.push(`[${i + 1}:a]asetrate=24000*${v.vitesse},aresample=48000,atrim=${saut}:${saut + long},asetpts=PTS-STARTPTS,adelay=${Math.round(Math.max(0, v.t - debut) * 1000)}:all=1[s${i}]`)
  })
  filtres.push(`${sons.map((_, i) => `[s${i}]`).join('')}amix=inputs=${sons.length || 1}:normalize=0,apad[a]`)
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-framerate', String(IPS), '-i', path.join(dossier, '%05d.jpg'), ...entrees,
    ...(sons.length ? ['-filter_complex', filtres.join(';'), '-map', '0:v', '-map', '[a]', '-c:a', 'aac', '-b:a', '128k'] : []),
    '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '21', '-t', String(DUREE), '-movflags', '+faststart', sortie])
  fs.writeFileSync(sortie + '.json', JSON.stringify({ debut, voix, bouches }))
  fs.rmSync(dossier, { recursive: true, force: true })
  console.log(sortie, sons.map((v) => `${v.k} à ${(v.t - debut).toFixed(2)}`).join(', '))
  process.exit(0)
})()
