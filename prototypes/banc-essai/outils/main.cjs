// Où est un objet dans le repère d'une main, à des instants donnés (pour régler une prise).
// Usage : node outils/main.cjs <page.html> <acteur> <L|R> <objet> t1 t2 ...
const { chromium } = require('playwright')
const path = require('path')
;(async () => {
  const [page_, qui, main, objet, ...ts] = process.argv.slice(2)
  const b = await chromium.launch({ executablePath: process.env.CHROME || '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] })
  const p = await b.newPage({ viewport: { width: 480, height: 270 } })
  await p.goto('file://' + path.resolve(page_) + '#pause&q=leger')
  await p.waitForFunction(() => window.banc, null, { timeout: 30000 })
  for (const t of ts) {
    const r = await p.evaluate(([t, qui, main, objet]) => {
      window.banc.voir(Number(t), 'suivie')
      const c = window.banc.persos[qui]
      const h = main === 'L' ? c.parts.handL : c.parts.handR
      h.updateWorldMatrix(true, false)
      const o = window.banc.objets[objet]
      o.updateWorldMatrix(true, false)
      const l = h.worldToLocal(o.getWorldPosition(h.position.clone()))
      const f = main === 'L' ? c.parts.foreArmL : c.parts.foreArmR
      return { objet: l.toArray().map((x) => +x.toFixed(3)), grip: main === 'L' ? c.pose?.gripL : c.pose?.gripR, doigts: h.children.filter((x) => x.userData.bend).map((x) => +x.userData.bend.rotation.x.toFixed(2)) }
    }, [t, qui, main, objet])
    console.log(t, JSON.stringify(r))
  }
  await b.close()
})()
