// Fait jouer n'importe quel robot par un enfant pressé : dès qu'un personnage parle, l'image est touchée, ce qui coupe
// sa réplique (src/passer.ts). Se charge avant le robot, sans le changer :
//   NODE_OPTIONS="--require $PWD/outils/toucher-pendant.cjs" node outils/jouer-pont.cjs --voie A
// Quand l'enfant reçoit la main après une réplique coupée, on regarde ce qui le guide encore (bulle, consigne gardée,
// boutons écrits, 🔊) ; s'il n'y a rien, la réplique est dite PERDUE à la fin.
//   POINT=0.62,0.09   où toucher, en parts de l'écran (défaut : le ciel ; au casier, prendre un bord : 0.03,0.5)
//   HASARD=1          toucher n'importe où : le robot peut alors échouer sans que le jeu ait tort, lire ses captures
//   VITE=2            le #vite du robot (défaut 2 : à 6, une réplique est finie avant d'être coupée) ; VITE=0 : à vitesse
//                     réelle, à prendre pour la nuit et la montagne (leur #vite va toujours 8 fois plus vite)
const Module = require('node:module')
const VITE = process.env.VITE ?? '2', HASARD = !!process.env.HASARD
const POINT = (process.env.POINT ?? '0.62,0.09').split(',').map(Number)
const PATIENCE = VITE === '0' ? 2500 : 1500    // l'enfant ne touche pas la chose utile dans l'instant : on voit ce qui le guide
const DOIGT = 77                               // notre pointeur, inventé
const vus = []                                 // { k: 'dit' | 'coupe' | 'main' | 'guide', t, page, … }

function dansLaPage([POINT, HASARD, DOIGT]) {
  // Un pointeur inventé ne se capture pas : la page n'a pas à le savoir.
  for (const f of ['setPointerCapture', 'releasePointerCapture']) {
    const vrai = Element.prototype[f]
    Element.prototype[f] = function (id) { if (id !== DOIGT) vrai.call(this, id) }
  }
  const T = (window.__touche = { main: 0, agis: 0 })
  const noter = (k, o) => console.log('TOUCHE ' + JSON.stringify({ k, t: Math.round(performance.now()), page: location.pathname.split('/').pop(), ...o }))
  const lu = (s) => { const e = document.querySelector(s); return e && e.getClientRects().length ? e.textContent.slice(0, 140) : '' }
  let relais
  Object.defineProperty(window, 'plumePasser', {
    configurable: true,
    get: () => relais,
    set: (r) => {
      const { main, agi, lever } = r
      r.main = (fait) => {
        T.main = performance.now()
        noter('main', { fait })
        main(fait)
        const n = T.agis
        if (!fait) setTimeout(() => noter('guide', { agi: n !== T.agis, guide: lu('#bulle') || lu('#rappel') || lu('#choix-ecrit') || lu('#reentendre') }), 1200)
      }
      r.agi = () => { T.agis++; agi() }
      r.lever = (x) => { const saute = lever(x); if (saute) noter('coupe'); return saute }
      relais = r
    },
  })
  const dit = () => (lu('#bulle') ? lu('#dit') : '')
  let vue = '', depuis = 0, touchee = ''
  setInterval(() => {
    const x = dit()
    if (x !== vue) { vue = x; depuis = performance.now(); touchee = ''; if (x) noter('dit', { x }) }
    if (!x || x === touchee || performance.now() - depuis < 420) return
    touchee = x
    let [cx, cy] = HASARD ? [0.15 + Math.random() * 0.7, 0.2 + Math.random() * 0.6] : POINT
    cx *= innerWidth; cy *= innerHeight
    let w = window, e = document.elementFromPoint(cx, cy)
    if (e?.tagName === 'IFRAME') { const r = e.getBoundingClientRect(); w = e.contentWindow; cx -= r.left; cy -= r.top; e = w.document.elementFromPoint(cx, cy) }   // un lieu piloté
    if (e?.tagName !== 'CANVAS') return
    const o = { bubbles: true, cancelable: true, composed: true, clientX: cx, clientY: cy, pointerId: DOIGT, isPrimary: true, pointerType: 'mouse', button: 0 }
    e.dispatchEvent(new w.PointerEvent('pointerdown', { ...o, buttons: 1 }))
    e.dispatchEvent(new w.PointerEvent('pointerup', o))
    e.dispatchEvent(new w.MouseEvent('click', o))
  }, 60)
}

function preparer(p) {
  p.on('console', (m) => { if (m.text().startsWith('TOUCHE ')) vus.push(JSON.parse(m.text().slice(7))) })
  const aller = p.goto.bind(p)
  p.goto = (u, o) => aller(u.replace(/([#&])vite(=\d+)?(?=&|$)/, VITE === '0' ? '$1normal' : `$1vite=${VITE}`), o)
  p.patienter = async () => {
    for (let k = 0; k < 20; k++) {
      const reste = await Promise.all(p.frames().map((f) => f.evaluate((l) => (window.__touche?.main ? Math.max(0, l - (performance.now() - window.__touche.main)) : 0), PATIENCE).catch(() => 0)))
      if (!Math.max(...reste)) return
      await p.waitForTimeout(Math.max(...reste))
    }
  }
  // On patiente AVANT que le robot cherche où est la chose : après, la caméra pourrait avoir bougé.
  const Cadre = Object.getPrototypeOf(p.mainFrame()), evaluer = Cadre.evaluate
  if (!Cadre.patiente) {
    Cadre.patiente = true
    Cadre.evaluate = async function (f, ...a) { if (/\.(ou|ecran|lettre|ouVie)\(/.test(String(f))) await this.page().patienter?.(); return evaluer.call(this, f, ...a) }
  }
  return p
}

process.on('exit', () => {
  if (!vus.length) return
  const perdues = []
  let dite = null, coupee = false, main = null
  for (const e of vus) {
    if (e.k === 'dit') { dite = e; coupee = false; main = null }
    else if (e.k === 'coupe') coupee = !!dite
    else if (e.k === 'main') main ??= e
    else if (coupee && main && !main.fait && !e.agi && !e.guide) { perdues.push(`${e.page} : ${dite.x}`); coupee = false }
  }
  const n = (k) => vus.filter((e) => e.k === k).length
  console.log(`Touché pendant qu'on parle : ${n('dit')} répliques, ${n('coupe')} coupées, la main donnée ${n('main')} fois ; ${perdues.length} perdues${perdues.map((x) => '\n  PERDUE ? ' + x).join('')}`)
})

const charger = Module._load
Module._load = function (nom, ...a) {
  const m = charger.call(this, nom, ...a)
  if (nom === 'playwright' && !m.touchePendant) {
    m.touchePendant = true
    const lancer = m.chromium.launch.bind(m.chromium)
    m.chromium.launch = async (o) => {
      const b = await lancer(o), contexte = b.newContext.bind(b)
      b.newContext = async (x) => {
        const c = await contexte(x), page = c.newPage.bind(c)
        await c.addInitScript(dansLaPage, [POINT, HASARD, DOIGT])
        c.newPage = async () => preparer(await page())
        return c
      }
      b.newPage = async (x) => (await b.newContext(x)).newPage()
      return b
    }
  }
  return m
}
