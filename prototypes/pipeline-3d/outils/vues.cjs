// Captures de la page à des instants donnés, pour juger à l'œil.
// Usage : [CHROMIUM=/opt/pw-browsers/chromium] [CAM=px,py,pz,tx,ty,tz] [OPT=fil,os,volumes] [REGLER='{"perso":"plume","mode":"seul","expression":"content"}'] [NOM=prefixe]
//         node outils/vues.cjs <page.html> <dossier> <vue> t1 t2 ...
const { chromium } = require('playwright')
const path = require('path')
const fs = require('fs')
;(async () => {
  const [page_, dir, vue, ...ts] = process.argv.slice(2)
  fs.mkdirSync(dir, { recursive: true })
  const b = await chromium.launch({ ...(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {}), args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] })
  const p = await b.newPage({ viewport: { width: Number(process.env.W || 960), height: Number(process.env.H || 600) }, deviceScaleFactor: Number(process.env.DPR || 1) })
  p.on('pageerror', (e) => console.log('ERR', e.message))
  p.on('console', (m) => m.type() === 'error' && console.log('console', m.text()))
  await p.goto('file://' + path.resolve(page_) + '#pause')
  await p.waitForFunction(() => window.essai, null, { timeout: 90000 })
  if (process.env.REGLER) await p.evaluate((o) => window.essai.regler(o), JSON.parse(process.env.REGLER))
  for (const o of (process.env.OPT || '').split(',').filter(Boolean)) await p.evaluate((o) => window.essai.option(o, true), o)
  if (process.env.NU) await p.addStyleTag({ content: '#barre,#haut,#atelier,#mesures{display:none!important}' })
  for (const t of ts) {
    await p.evaluate(([t, v, cam]) => { window.essai.voir(Number(t), v); if (cam) window.essai.camera(...cam) }, [t, vue, process.env.CAM ? process.env.CAM.split(',').map(Number) : null])
    await p.waitForTimeout(150)
    await p.screenshot({ path: path.join(dir, `${process.env.NOM || vue}-${t}.png`) })
  }
  if (process.env.INFO) console.log(JSON.stringify(await p.evaluate(() => ({ n: window.essai.compter(), choix: window.essai.choix }))))
  await b.close()
})()
