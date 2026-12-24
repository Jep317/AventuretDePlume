// Le robot des visites de l'enquête (lot JE2) : la page construite (dist-tournee/tournee.html#enquete), EN TOUCHANT L'ÉCRAN.
//   rosalie   : de la place à la boulangerie, le carnet (un mot hors sujet, deux aides, les mûres), puis la comparaison
//               (une erreur, la loupe, « Pas la même ») ;
//   poste     : dans un cadre, comme jouer.html : entrer à la poste finit la page (« vers: poste ») ; on reprend au point gardé, sur la place ;
//   capitaine : au bout du quai, la page (une aide, la dernière gardienne), l'album s'ouvre au jeu 17, un chemin fermé.
// Partout : les mots de la page se lisent (28 points), le moteur apprend les indices, Plume se voit à la fin.
// Usage : [CHROMIUM=…] node outils/jouer-visites.cjs rosalie|capitaine|poste [--version P1|P3|P5] [--taille 960x540 | --pixel7] [--captures dossier] [--vite 8]
const { chromium, devices } = require('playwright')
const path = require('node:path')
const fs = require('node:fs')
const args = process.argv.slice(2), partie = args[0]
const val = (n, d) => (args.includes(n) ? args[args.indexOf(n) + 1] : d)
const dossier = val('--captures', '/tmp/visites'), version = val('--version', 'P1')
const [w, h] = val('--taille', '960x540').split('x').map(Number)
fs.mkdirSync(dossier, { recursive: true })
if (!['rosalie', 'capitaine', 'poste'].includes(partie)) throw new Error('rosalie, capitaine ou poste ?')
let rater
;(async () => {
  const b = await chromium.launch({ ...(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {}), args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
  const ctx = await b.newContext(args.includes('--pixel7') ? { ...devices['Pixel 7 landscape'], deviceScaleFactor: 1 } : { viewport: { width: w, height: h } })
  const p = await ctx.newPage()
  await require('./heros.cjs').choisir(p)
  p.setDefaultTimeout(45000)
  await require('./sonde.cjs')(p, 'visites-' + partie)
  const fautes = []
  p.on('pageerror', (e) => fautes.push(String(e)))
  let n = 0
  const capture = (nom) => p.screenshot({ path: `${dossier}/${partie}-${String(++n).padStart(2, '0')}-${nom}.jpg`, quality: 80, type: 'jpeg' })
  const etat = () => p.evaluate(() => ({ ...window.tournee.etat(), visite: window.tournee.visite() }))
  const verif = (c, m) => { if (!c) throw new Error(m) }
  rater = async () => { await capture('rate'); const e = await etat(); return JSON.stringify({ fautes, lieu: e.lieu, pret: e.pret, ouverts: e.ouverts, visite: { ...e.visite, sait: 0, ecrits: 0 }, journal: e.journal.slice(-14) }, null, 1) }
  const dit = (x) => p.waitForFunction((x) => window.tournee?.etat().journal.some((l) => l.includes(x)), x)
  const pose = async (f, a) => {           // un point de l'écran qui ne bouge plus
    let o = null, avant = null, fixe = 0
    for (let k = 0; k < 90; k++) { avant = o; await p.waitForTimeout(150); o = await p.evaluate(f, a); fixe = o && avant && Math.hypot(o.x - avant.x, o.y - avant.y) < 1 ? fixe + 1 : 0; if (fixe > 3) return o }
    throw new Error('ne se pose pas : ' + a)
  }
  const toucher = async (vers) => {
    await p.waitForFunction((v) => { const e = window.tournee?.etat(); return e?.pret && e.ouverts.includes(v) }, vers)
    const o = await pose((x) => window.tournee.ou(x), vers)
    await p.mouse.click(o.x, o.y)
  }
  const mot = async (m) => {
    await p.waitForFunction(() => window.tournee?.visite().lit)
    const o = await pose((x) => window.tournee.visite().mots.find((y) => y.mot.toLowerCase().startsWith(x)), m)
    await p.mouse.click(o.x, o.y)
  }
  const page = path.resolve(__dirname, '../dist-tournee/tournee.html')
  if (partie === 'poste') {
    // La page qui enchaîne : elle donne le départ (avec le point de reprise), garde les points, attend la fin.
    const url = `${require('./heros.cjs').adresse('tournee', page)}#enquete&partie&attendre&vite=8&muet&calme`
    await p.route('**/cadre.html', (r) => r.fulfill({ contentType: 'text/html', body: '<body style="margin:0"><script>window.recu=[];addEventListener("message",e=>{recu.push(e.data);if(e.data.pret)document.querySelector("iframe").contentWindow.postMessage({go:true,point:window.point||null},"*")})</script></body>' }))
    await p.goto(new URL('cadre.html', url).href)
    const ouvrir = async (point) => {
      await p.evaluate(([u, pt]) => { window.recu = []; window.point = pt; document.body.innerHTML = ''; const f = document.createElement('iframe'); f.style = 'border:0;width:100vw;height:100vh'; f.src = u; document.body.append(f) }, [url, point])
      const f = await (await p.waitForSelector('iframe')).contentFrame()
      await f.waitForFunction(() => window.tournee?.etat().pret)
      return f
    }
    let f = await ouvrir(null)
    verif((await f.evaluate(() => window.tournee.etat().lieu)) === 'village.place', 'pas sur la place')
    const o = await (async () => { await p.waitForTimeout(1500); return f.evaluate(() => window.tournee.ou('village.poste')) })()
    await p.mouse.click(o.x, o.y)
    await p.waitForFunction(() => window.recu.some((m) => m.fin))
    const r = await p.evaluate(() => ({ fin: window.recu.find((m) => m.fin), point: window.recu.filter((m) => m.point).at(-1).point }))
    verif(r.fin.suite.vers === 'poste' && r.point.etat.lieu === 'village.poste', 'la fin : ' + JSON.stringify(r.fin))
    r.point.etat.lieu = 'village.place'          // la page de la poste a fait ressortir Plume
    r.point.etat.sait.push('indice.terre-fraiche')
    f = await ouvrir(r.point)
    verif(await f.evaluate(() => window.tournee.visite().sait.includes('indice.terre-fraiche') && window.tournee.etat().lieu === 'village.place'), 'la partie n’est pas reprise')
    verif(!fautes.length, fautes.join(' | '))
    console.log('poste : OK')
    process.exit(0)
  }
  await p.goto(`${require('./heros.cjs').adresse('tournee', page)}#enquete&vite=${val('--vite', '8')}&muet&calme&version=${version}`)
  const apprend = async (i) => verif((await etat()).visite.sait.includes(i), `pas appris : ${i}`)
  const lisible = async () => {
    const de = partie === 'rosalie' ? 'carnet' : 'album', e = (await etat()).visite, m = e.ecrits.find((x) => x.de === de && x.texte.length > 20)
    const { width, height } = p.viewportSize()
    verif(m && (m.px * Math.max(412, height)) / height >= 28, `trop petit : ${JSON.stringify(m)}`)          // la page suit la hauteur ; 412 : le téléphone, hors du navigateur
    verif(e.mots.every((x) => x.x > 0 && x.y > 0 && x.x < width && x.y < height), 'un mot hors de l’écran')
    return m
  }
  if (partie === 'rosalie') {
    await p.waitForFunction(() => window.tournee?.etat().pret)
    await capture('place')
    await toucher('village.boulangerie')
    await p.waitForFunction(() => window.tournee.etat().lieu === 'village.boulangerie' && window.tournee.etat().pret)
    await p.waitForTimeout(500)
    await capture('chez-rosalie')
    await toucher('jouer:chez-rosalie')
    await p.waitForFunction(() => window.tournee.visite().pattes > 0.9)
    await capture('pattes')
    await p.waitForFunction(() => window.tournee?.visite().lit)
    await capture('carnet')
    console.log('écrits', JSON.stringify(await lisible()))
    await mot('mes')
    await p.waitForTimeout(250)
    await capture('mot-souligne')
    await mot('tarte')
    await dit('qu’est-ce qu’il y a dedans')
    await mot('pattes')
    await dit('Mais par quoi')
    await mot('mûres')
    await dit('Ce sont mes mûres')
    await capture('part')
    await toucher('jouer:comparer.rosalie')
    await p.waitForSelector('[data-choix="la-meme"]')
    await p.waitForTimeout(400)
    await capture('comparer')
    console.log('comparer', JSON.stringify((await etat()).visite.compare))
    await p.click('[data-choix="la-meme"]')
    await dit('la loupe les montre en grand')
    await p.waitForSelector('[data-choix="pas-la-meme"]')
    await p.click('[data-choix="pas-la-meme"]')
    await dit('Rosalie écrit tout petit')
    await p.waitForFunction(() => window.tournee.etat().pret)
    await apprend('indice.rosalie-ecartee')
    await p.waitForTimeout(400)
    await capture('fin')
    await toucher('village.place')
    await dit('le Capitaine est au bout du quai')
  } else {
    await toucher('port.quai')
    await toucher('port.bout-du-quai')
    await p.waitForFunction(() => window.tournee.etat().lieu === 'port.bout-du-quai' && window.tournee.etat().pret)
    await p.waitForTimeout(500)
    await capture('bout-du-quai')
    await toucher('jouer:la-page-des-gardiens')
    await dit('mon vieil album')
    await capture('capitaine')
    await p.waitForFunction(() => window.tournee?.visite().lit)
    await capture('page')
    console.log('écrits', JSON.stringify(await lisible()))
    await mot('victor')
    await dit('Et qui est venu après')
    await mot('bérénice')
    await dit('Un gardien doit savoir lire')
    await capture('regle')
    await p.waitForFunction(() => window.tournee.etat().pret)
    await apprend('indice.regle-des-gardiens')
    await apprend('indice.derniere-gardienne')
    verif((await etat()).ouverts.includes('annexe:album-capitaine'), 'le jeu 17 ne s’ouvre pas')
    await p.waitForTimeout(400)
    await capture('fin')
  }
  const v = await p.evaluate(() => window.tournee.plume())
  verif(Math.abs(v.x) < 0.95 && Math.abs(v.y) < 0.95, 'Plume hors de l’image')
  verif(!fautes.length, 'erreur dans la page : ' + fautes.join(' | '))
  console.log(`${partie} ${version} : OK`)
  await b.close()
  process.exit(0)
})().catch(async (e) => { console.error('RATÉ', e.message.split('\n')[0], await rater?.().catch(() => '')); process.exit(1) })
