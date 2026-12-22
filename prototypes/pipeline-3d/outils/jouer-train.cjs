// Robot du petit train (22/12) : il joue la page construite (dist-train/train.html, ou une autre donnée) comme un enfant, à la
// souris ou au doigt : choisir un billet (rien que des mots), se tromper de wagon une fois, relire son billet, monter dans
// le bon, siffler pendant le voyage, puis repartir d'une gare à l'autre et descendre. Il lit les mots des wagons : la page
// ne lui dit jamais lequel est le bon.
// Usage : CHROMIUM=/opt/pw-browsers/chromium node outils/jouer-train.cjs [page.html] [--taille 915x412] [--doigt]
//         [--pont emporte] [--ouvertes mirabou,moulin] [--trajet moulin,rive-est,mirabou] [--captures /tmp/train] [--lent]
const { chromium } = require('playwright')
const path = require('node:path')
const { adresse, heros } = require('./heros.cjs')
const fs = require('node:fs')
const { jouerLeTrain } = require('./train-robot.cjs')
const args = process.argv.slice(2)
const val = (n, d) => (args.includes(n) ? args[args.indexOf(n) + 1] : d)
const page = path.resolve(args[0] && !args[0].startsWith('--') ? args[0] : path.join(__dirname, '../dist-train/train.html'))
const captures = val('--captures', '/tmp/train')
const [width, height] = val('--taille', '1280x720').split('x').map(Number)
const trajet = val('--trajet', 'moulin,rive-est,mirabou').split(',')
fs.mkdirSync(captures, { recursive: true })
;(async () => {
  const b = await chromium.launch({ ...(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {}), args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] })
  const doigt = args.includes('--doigt')
  const p = await b.newPage({ viewport: { width, height }, hasTouch: doigt })
  await require('./heros.cjs').choisir(p)
  await require('./sonde.cjs')(p, 'train')
  const fautes = []
  p.on('pageerror', (e) => fautes.push(e.message))
  p.on('console', (m) => { if (m.type() === 'error') fautes.push(m.text()) })
  await p.goto((heros ? adresse('train') : 'file://' + page) + `#muet${args.includes('--lent') ? '' : '&vite'}${args.includes('--ouvertes') ? '&ouvertes=' + val('--ouvertes') : ''}${args.includes('--pont') ? '&pont=' + val('--pont') : ''}`, { timeout: 120000 })
  try {
    await jouerLeTrain(p, p, trajet, { doigt, captures, erreur: true })
    await p.waitForSelector('#fin:not([hidden])', { timeout: 60000 })
    if (fautes.length) throw new Error('erreurs dans la page : ' + fautes.join(' | '))
    console.log(`OK  ${trajet.join(' → ')}, descente à la dernière gare`)
  } catch (e) {
    await p.screenshot({ path: `${captures}/rate.jpg`, type: 'jpeg' })
    console.log('RATÉ', e.message, fautes.join(' | '))
    console.log(await p.evaluate(() => JSON.stringify(window.train?.etat(), null, 1)).catch(() => 'pas de page'))
    process.exitCode = 1
  }
  await b.close()
})()
