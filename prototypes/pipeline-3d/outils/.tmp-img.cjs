const { lancerNavigateur } = require('./robot.cjs'); const path = require('path')
;(async () => {
  const b = await lancerNavigateur()
  const erreurs = []
  for (const [n, f, h] of [['sommet','fete-sommet',''],['nuit','nuit',''],['montagne','montagne',''],['fete','preparatifs',''],['horloge','horloge','']]) {
    const p = await b.newPage({ viewport: { width: 915, height: 412 }, isMobile: true, hasTouch: true })
    p.on('pageerror', (e) => erreurs.push(n + ' ' + e.message))
    await p.goto('file://' + path.resolve(`dist-${f}/${f}.html`) + '#muet' + h); await p.waitForSelector('#aller:not([hidden])', { timeout: 180000 }); await p.waitForTimeout(2500)
    await p.screenshot({ path: `/tmp/s/f-${n}.jpg`, quality: 85 }); await p.close()
  }
  console.log(erreurs.join('\n') || 'aucune erreur'); await b.close()
})()
