// Les petits bruits des farces (src/farces.ts) sont fabriqués par le navigateur : aucun fichier à écouter. On les joue
// ici dans un son hors ligne et on les garde en mp3, pour la page de relecture. node petits-bruits.cjs <dossier>
const fs = require('node:fs'), path = require('node:path'), { execFileSync } = require('node:child_process')
const { chromium } = require('playwright')
const esbuild = require('esbuild')
module.exports = async function petitsBruits(dossier) {
  fs.mkdirSync(dossier, { recursive: true })
  const src = fs.readFileSync(path.join(__dirname, '../../src/farces.ts'), 'utf8')
  const debut = src.indexOf('function note('), fin = src.indexOf('/** Joue un petit bruit')
  const { code } = esbuild.transformSync(`type Son = string\nconst sortie = (c: BaseAudioContext) => c.destination   // (le réglage du son, src/reglages-parent.ts, ne compte pas ici)\n${src.slice(debut, fin)}\nwindow.SONS = SONS`, { loader: 'ts', format: 'iife' })
  const b = await chromium.launch({ executablePath: process.env.CHROMIUM || '/opt/pw-browsers/chromium' })
  const p = await b.newPage()
  await p.addScriptTag({ content: code })
  const noms = await p.evaluate(() => Object.keys(window.SONS))
  for (const nom of noms) {
    const x = await p.evaluate(async (nom) => {
      const c = new OfflineAudioContext(1, 32000 * 5, 32000)
      window.SONS[nom](c)
      const d = (await c.startRendering()).getChannelData(0)
      let n = d.length; while (n > 1600 && Math.abs(d[n - 1]) < 0.0005) n--
      const o = new Uint8Array(new Int16Array(Array.from(d.subarray(0, n), (v) => Math.max(-1, Math.min(1, v * 2)) * 32767)).buffer)
      let s = ''; for (const v of o) s += String.fromCharCode(v)
      return btoa(s)
    }, nom)
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 's16le', '-ar', '32000', '-ac', '1', '-i', '-', '-b:a', '48k', path.join(dossier, nom + '.mp3')], { input: Buffer.from(x, 'base64') })
  }
  await b.close()
  return noms
}
if (require.main === module) module.exports(process.argv[2]).then((n) => console.log(n.length, 'petits bruits'))
