// Robot du port dans la nuit de tempête (lot TQ) : la nuit et le vent, la porte qui claque, le toit qui s'envole, la
// barre mise ; le NŒUD D'AMARRAGE fait À LA SOURIS (ou au doigt) en suivant les quatre étapes d'Ondine (deux tours
// autour de la bitte, croiser, tirer), après un essai à un seul tour et un à trois, qui glissent ; le bateau qui
// dérive ; le matin (toit tombé sur le quai, bateau échoué dans la crique). Captures dans le dossier donné.
// Usage : CHROMIUM=/opt/pw-browsers/chromium node outils/jouer-port.cjs [dossier] [--taille 915x412] [--doigt]
const { chromium } = require('playwright')
const path = require('path')
const fs = require('fs')
;(async () => {
  const args = process.argv.slice(2)
  const dir = args.find((a) => !a.startsWith('--') && !/^\d+x\d+$/.test(a)) ?? '/tmp/port'
  const taille = (args.includes('--taille') ? args[args.indexOf('--taille') + 1] : '1280x720').split('x').map(Number)
  const doigt = args.includes('--doigt')
  fs.mkdirSync(dir, { recursive: true })
  const b = await chromium.launch({ ...(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {}), args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] })
  const p = await b.newPage({ viewport: { width: taille[0], height: taille[1] }, hasTouch: doigt })
  await require('./sonde.cjs')(p, 'port')
  const erreurs = []
  p.on('pageerror', (e) => erreurs.push(e.message))
  p.on('console', (m) => { if ((m.type() === 'warning' || m.type() === 'error') && !m.text().includes('GL Driver')) erreurs.push(m.text()) })
  await p.goto(require('./heros.cjs').adresse('ponton', path.resolve('dist-ponton/ponton.html')) + '#nuit')
  await p.waitForFunction(() => window.essai, null, { timeout: 120000 })
  const etat = () => p.evaluate(() => window.essai.etatPort())
  const verifier = (ok, quoi, e) => { if (!ok) throw new Error(quoi + ' : ' + JSON.stringify(e)) }
  let n = 0, t = 2
  const photo = async (nom) => { await p.waitForTimeout(200); await p.screenshot({ path: path.join(dir, `${String(++n).padStart(2, '0')}-${nom}.png`) }) }
  const voir = (v, dt = 0.1) => p.evaluate(([x, v]) => window.essai.voir(x, v), [(t += dt), v])
  // 1. La nuit, la tempête : le port en grand, la remise dont la porte claque
  await voir('ponton:large'); await photo('nuit-large')
  let e = await etat()
  verifier(e.nuit && e.vent > 0.3 && e.bateau === 'amarre', 'la page devrait s\'ouvrir la nuit, dans la tempête', e)
  await p.evaluate(() => window.essai.port({ porte: 'claque' }))
  await voir('ponton:remise'); await photo('porte-claque')
  // 2. Le toit s'envole : il se soulève, puis il n'est plus là
  await p.evaluate(() => window.essai.port({ toit: 'envole' }))
  await voir('ponton:remise', 0.9); await photo('toit-se-souleve')
  await voir('ponton:remise', 1.5); await photo('toit-emporte')
  await voir('ponton:remise', 3)
  e = await etat()
  verifier(!e.toitVisible, 'le toit envolé ne devrait plus être là', e)
  await voir('ponton:dedans'); await photo('dedans-lentille')
  // 3. L'autre suite : toit en place, la barre mise sur ses crochets
  await p.evaluate(() => window.essai.port({ toit: 'pose', porte: 'fermee' }))
  await voir('ponton:remise'); await photo('barre-mise')
  e = await etat()
  verifier(e.toitVisible && e.barre, 'la remise fermée devrait avoir son toit et sa barre', e)
  // 4. Le nœud d'Ondine : la corde, un toucher sur la bitte par tour, puis la corde pour tirer
  await p.evaluate(() => window.essai.faireNoeud())
  await voir('')
  await photo('noeud-avant')
  const cdp = doigt ? await p.context().newCDPSession(p) : null
  const toucher = async (quoi) => {
    const [x, y] = (await p.evaluate(() => window.essai.ecranNoeud()))[quoi]
    if (doigt) {
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] })
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
    } else await p.mouse.click(x, y)
    await p.waitForTimeout(260)       // un vrai toucher après l'autre (le rebond d'un double toucher ne compte pas)
    await voir('')
  }
  // la bitte d'abord : rien ne se noue, une aide dit de prendre la corde
  await toucher('bitte')
  e = await etat()
  verifier(!e.cordeTenue && e.etape === 0 && (await p.textContent('#aide-geste')) === 'Touche la corde.', 'la bitte sans la corde : une aide', e)
  await toucher('corde')
  e = await etat()
  verifier(e.cordeTenue && e.etape === 0, 'Plume devrait tenir la corde', e)
  await photo('corde-tenue')
  // laisser le nœud se faire (l'horloge de la page est à la main du robot)
  const tourner = async (n) => { for (let i = 0; i < n; i++) await toucher('bitte'); for (let k = 0; k < 12 * n; k++) await voir('', 0.1) }
  const tirer = async () => { await toucher('corde'); for (let k = 0; k < 90 && !(await etat()).issue; k++) await voir('', 0.1); return etat() }
  await tourner(1); await photo('un-tour')
  e = await tirer()
  verifier(e.issue === 'trop-peu' && e.noeud.tours === 0 && !e.cordeTenue, 'un seul tour : le nœud glisse, la corde retombe', e)
  await photo('glisse')
  await p.evaluate(() => window.essai.faireNoeud())
  await toucher('corde'); await tourner(3); await photo('trois-tours')
  e = await tirer()
  verifier(e.issue === 'trop' && e.noeud.tours === 0, 'trois tours : le nœud glisse aussi', e)
  await p.evaluate(() => window.essai.faireNoeud())
  await toucher('corde'); await tourner(2); await photo('deux-tours')
  e = await tirer()
  verifier(e.etape === 4 && e.noeud.serre === 1 && e.noeud.croise === 1 && e.noeud.tours === 2, 'deux tours, puis tirer : le nœud tient', e)
  await photo('noeud-fait')
  await voir('ponton:large'); await photo('amarre-tempete')
  // 5. L'autre suite : mal amarré, il tire ; la corde lâche, il dérive et s'en va
  await p.evaluate(() => window.essai.port({ bateau: 'lache' }))
  await voir('ponton:large', 1); await photo('mal-amarre')
  await p.evaluate(() => window.essai.port({ bateau: 'derive' }))
  await voir('ponton:large', 5); await photo('derive')
  await voir('ponton:large', 16)
  e = await etat()
  verifier(!e.bateauVisible, 'le bateau qui a dérivé devrait être parti', e)
  // 6. Le matin : le toit tombé sur le quai, le bateau échoué dans la crique
  await p.evaluate(() => window.essai.matin())
  await voir('ponton:large'); await photo('matin-port')
  await voir('ponton:remise'); await photo('matin-remise')
  await voir('plage:large'); await photo('matin-crique')
  const ep = await p.evaluate(() => window.essai.etat())
  verifier(ep.bateauPose, 'au matin, le bateau devrait être échoué (posé) dans la crique', ep)
  if (erreurs.length) throw new Error(erreurs.join(' ; '))
  console.log(`Port de nuit : OK (${doigt ? 'au doigt' : 'à la souris'}, ${taille.join('x')} : porte qui claque, toit envolé, barre mise ; nœud : un tour et trois tours glissent, deux tiennent ; bateau qui dérive ; matin).`)
  await b.close()
})().catch((e) => { console.error(e); process.exit(1) })
