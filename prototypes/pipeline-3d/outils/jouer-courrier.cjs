// Le robot du courrier du jour (src/tournee.ts, `#courrier`), EN TOUCHANT L'ÉCRAN, dans le lien construit (outils/lien.cjs) :
//   - une journée : Barnabé donne trois lettres ; chacune est lue (l'enveloppe), essayée chez une mauvaise personne (elle
//     revient), puis remise (une fois par la boîte aux lettres de la rue) ; retour à la poste, « J'ai fini » ;
//   - la page rechargée au milieu reprend la journée ; la partie de l'histoire et la sauvegarde du jeu ne bougent pas ;
//   - avec toutes les étoiles (`--etoiles`), « Encore du courrier » jusqu'à la dernière lettre.
// Usage : [CHROMIUM=…] node outils/jouer-courrier.cjs [--lien dossier] [--taille 915x412] [--captures dossier] [--etoiles]
const { chromium } = require('playwright')
const path = require('node:path')
const fs = require('node:fs')
const args = process.argv.slice(2)
const val = (n, d) => (args.includes(n) ? args[args.indexOf(n) + 1] : d)
const lien = path.resolve(val('--lien', path.join(__dirname, '../apercus/prologue')))
const captures = val('--captures', '/tmp/courrier')
const [width, height] = val('--taille', '915x412').split('x').map(Number)
const ETOILES = args.includes('--etoiles')
fs.mkdirSync(captures, { recursive: true })
const POUR = { 'd1-2': 'barnabe', 'd2-2': 'capitaine', 'd3-2': 'milo', 'd4-2': 'hector', 'd5-2': 'mila', 'd6-2': 'barnabe', 'd7-2': 'capitaine', 'd7p-2': 'milo', 'd10-2': 'capitaine' }
const LIEU = { barnabe: 'village.poste', capitaine: 'port.bout-du-quai', milo: 'village.rue-de-mirabou', hector: 'village.rue-de-mirabou', mila: 'village.rue-de-mirabou' }
const DICTEES = ['d1', 'd2', 'd3', 'd4', 'd5', 'd6', 'd7', 'd7-plus', 'd8', 'd9', 'd10']
const HISTOIRE = JSON.stringify({ version: 1, tableau: { page: 'pont.html', bouton: 'Aller voir le pont ▶' }, transmis: {}, point: null })
const JEU = JSON.stringify({ temoin: 1, companion: 'owl', progress: ETOILES ? Object.fromEntries(DICTEES.map((d) => [d, { bestStars: 3, words: {} }])) : {} })
const route = (de, a) => {
  if (de === a) return []
  const versPlace = { 'village.place': [], 'port.bout-du-quai': ['port.quai', 'village.place'], 'port.quai': ['village.place'] }[de] ?? ['village.place']
  const depuis = { 'village.place': [], 'port.bout-du-quai': ['port.quai', 'port.bout-du-quai'] }[a] ?? [a]
  return [...versPlace, ...depuis]
}
;(async () => {
  const s = require('./serveur.cjs').servir(lien)
  const b = await chromium.launch({ ...(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {}), args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
  const p = await (await b.newContext({ viewport: { width, height } })).newPage()
  const fautes = []
  p.on('pageerror', (e) => fautes.push(String(e)))
  const verif = (c, m) => { if (!c) throw new Error(m) }
  let k = 0, f
  const vue = (nom) => p.screenshot({ path: `${captures}/${String(++k).padStart(2, '0')}-${nom}.jpg`, type: 'jpeg', quality: 80 })
  const etat = () => f.evaluate(() => window.tournee.etat())
  const attendre = async (cond, quoi, delai = 90000) => {
    for (const fin = Date.now() + delai; Date.now() < fin; ) {
      if (fautes.length) throw new Error('erreur dans la page : ' + fautes.join(' | '))
      const e = await etat().catch(() => null)
      if (e && cond(e)) return e
      await p.waitForTimeout(150)
    }
    const e = await etat().catch(() => null)
    throw new Error(`${quoi} : jamais vu ; ${JSON.stringify({ ...e, journal: e?.journal.slice(-6) })}`)
  }
  const pret = () => attendre((e) => e.pret && e.noir === 0, 'la main à l’enfant')
  const cadre = async () => { for (let i = 0; i < 400; i++) { f = p.frames().find((y) => y.url().includes('/tournee.html')); if (f && (await f.evaluate(() => !!window.tournee).catch(() => false))) return; await p.waitForTimeout(150) } throw new Error('la page du courrier ne vient pas') }
  const toucher = async (vers) => {
    const dedans = (o) => o && o.x > 70 && o.x < width - 110 && o.y > 0 && o.y < height - 50
    let o
    // Hors de l'image (la rue) : longer avec les flèches, comme l'enfant ; d'abord à droite, puis à gauche.
    for (const sens of ['', ...Array(6).fill('d'), ...Array(8).fill('g')]) {
      if (sens) { const fl = `#longer-${sens}`; if (!(await f.isVisible(fl)) || (await f.isDisabled(fl))) continue; await f.click(fl) }
      await p.waitForTimeout(900)                     // la caméra se pose
      o = await f.evaluate((v) => window.tournee.ou(v), vers)
      if (dedans(o)) break
    }
    verif(o && o.x > 0 && o.x < width && o.y > 0 && o.y < height, `${vers} n'est pas dans l'écran`)
    await p.mouse.click(o.x, o.y)
  }
  const aller = async (a) => { if (await f.isVisible('#large')) await f.click('#large'); for (const vers of route((await etat()).lieu, a)) { await toucher(vers); await attendre((e) => e.lieu === vers, `arriver : ${vers}`); await pret() } }
  const lire = async (l) => {
    await f.click(`#sacoche [data-lettre="${l}"]`)
    await attendre((e) => e.lecture, 'la lettre ouverte')
    const t = await f.evaluate(() => { const q = document.querySelector('#lecture').getBoundingClientRect(), x = document.querySelector('#texte-lettre'); return { bas: q.bottom, haut: q.top, police: getComputedStyle(x).fontFamily, taille: parseFloat(getComputedStyle(x).fontSize), texte: x.textContent } })
    verif(t.haut >= 0 && t.bas <= height, `la lettre ne tient pas dans l'écran (${t.haut} à ${t.bas})`)
    verif(t.police.includes('Playwrite') && t.taille >= 18, `écriture : ${t.police} ${t.taille}`)
    return t.texte
  }
  const fermer = async () => { await f.click('#continuer', { force: true }); await pret() }
  // Quelqu'un, sous le doigt : la lettre est dans la main, la page dit ce que ce toucher devient.
  const donnerA = async (l, qui) => { const e = await pret(); const v = e.ouverts.find((x) => x === `jouer:porter.${l}` && POUR[l] === qui) ?? e.ouverts.find((x) => x === `jouer:refuser.${l}.${qui}`); verif(v, `${qui} ne se touche pas (${e.ouverts})`); await toucher(v); await attendre((x) => !x.pret, 'le toucher compris', 8000) }

  try {
    await p.goto(s.base + 'lien.json')
    await p.evaluate(([h, j]) => { localStorage.setItem('plume.aventure.reprise.essai', h); localStorage.setItem('plume.save', j) }, [HISTOIRE, JEU])
    await p.goto(s.base + 'jouer.html#vite=8&muet&sans-relance')
    await p.waitForFunction(() => window.prologue?.etat().pret, null, { timeout: 90000 })
    verif((await p.$$eval('#carte button', (x) => x.map((y) => y.textContent))).includes('📬 Le courrier du jour'), 'le bouton du courrier manque')
    await vue('accueil')
    await p.click('text=📬 Le courrier du jour', { force: true })
    let total = 0, repris = false
    for (let jour = 1; ; jour++) {
      await cadre()
      let e = await attendre((x) => x.pret && x.sacoche.some((o) => o.startsWith('courrier.')), 'le courrier donné')
      const lettres = e.sacoche.filter((o) => o.startsWith('courrier.')).map((o) => o.slice(9))
      verif(lettres.length === 3, `jour ${jour} : ${lettres.length} lettres`)
      await vue(`jour${jour}-recu`)
      verif(!e.ouverts.some((x) => x.startsWith('jouer:')), 'une lettre pas encore lue se donne déjà')
      for (const [i, id] of lettres.entries()) {
        const qui = POUR[id], l = `courrier.${id}`
        const texte = await lire(l)
        await vue(`jour${jour}-lire-${id}`)
        await fermer()
        // La première lettre, d'abord chez quelqu'un d'autre : elle revient, rien n'est perdu.
        if (i === 0) {
          const faux = qui === 'barnabe' ? 'capitaine' : 'barnabe'
          await aller(LIEU[faux])
          await donnerA(id, faux)
          await attendre((x) => x.bulle, 'le refus dit')
          await vue(`jour${jour}-refus-${faux}`)
          e = await pret()
          verif(e.sacoche.includes(l) && e.choisie === l, 'la lettre refusée n’est plus en main')
        }
        await aller(LIEU[qui])
        if (jour === 1 && !repris) {
          // Recharger la page au milieu : la journée reprend, les deux autres sauvegardes n'ont pas bougé.
          repris = true
          await p.reload()
          await p.waitForFunction(() => window.prologue?.etat().pret, null, { timeout: 90000 })
          await p.click('text=📬 Le courrier du jour', { force: true })
          await cadre()
          e = await pret()
          verif(e.lieu === LIEU[qui] && e.sacoche.includes(l) && e.lues.includes(l), `reprise : ${JSON.stringify([e.lieu, e.sacoche, e.lues])}`)
          await lire(l)
          await fermer()
        }
        if (qui === 'milo') {
          // Par sa boîte aux lettres : on lit le nom, puis on y glisse la lettre.
          await toucher('lire:milo')
          await attendre((x) => x.boite?.glisser, 'glisser la lettre')
          await vue(`jour${jour}-boite`)
          await f.click('#boite-glisser')
        } else await donnerA(id, qui)
        await attendre((x) => !x.sacoche.includes(l), `${id} remise`)
        await attendre((x) => x.bulle, 'le merci dit')
        verif(!(await f.$(`#sacoche [data-lettre="${l}"]`)), 'la lettre remise se voit encore dans la sacoche')
        await vue(`jour${jour}-merci-${qui}`)
        total++
        console.log(`✓ jour ${jour}, ${id} → ${qui} : ${texte.slice(0, 40)}…`)
        if (i < 2) await pret()
      }
      if ((await etat()).lieu !== 'village.poste') { await pret(); await aller('village.poste').catch(async (x) => { if ((await etat()).lieu !== 'village.poste') throw x }) }
      e = await attendre((x) => x.boutons.includes('fini'), 'le choix de la fin')
      await vue(`jour${jour}-fin`)
      const encore = e.boutons.includes('encore')
      verif(encore === (ETOILES && jour < 3), `« encore » : ${encore} au jour ${jour}`)
      await f.click(`#choix-ecrit button[data-choix="${encore ? 'encore' : 'fini'}"]`)
      if (!encore) break
      await attendre((x) => x.jour === jour + 1, 'le lendemain')
    }
    await p.waitForFunction(() => window.prologue.etat().fin, null, { timeout: 30000 })
    await vue('a-bientot')
    const g = await p.evaluate(() => [localStorage.getItem('plume.aventure.reprise.essai'), localStorage.getItem('plume.save'), !!localStorage.getItem('plume.aventure.courrier.essai')])
    verif(g[0] === HISTOIRE && g[1] === JEU && g[2], 'une autre sauvegarde a changé')
    verif(total === (ETOILES ? 9 : 3), `${total} lettres remises`)
    // Revenir : l'histoire est toujours là ; et le courrier, sans lettre qui attend, le dit et se quitte.
    await p.click('text=▶ Continuer l’histoire')
    await p.waitForFunction(() => window.prologue?.etat().page?.startsWith('pont.html') && window.prologue.etat().pret, null, { timeout: 90000 })
    await p.click('text=📬 Le courrier du jour', { force: true })
    await cadre()
    const e = await attendre((x) => x.boutons.includes('fini'), 'plus de courrier : le dire et pouvoir finir')
    verif(!e.boutons.includes('encore') && e.jour > 1, 'il ne devrait plus rien rester')
    await vue('plus-rien')
    verif(!fautes.length, fautes.join(' | '))
    console.log(`OK : ${total} lettres, ${k} captures dans ${captures}`)
  } catch (x) { await vue('echec').catch(() => {}); console.error('✗', x.message); process.exitCode = 1 }
  await b.close()
  process.exit()
})()
