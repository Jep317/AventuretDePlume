// Jouer le petit train depuis n'importe quel robot : `cadre` est la page du train (la page elle-même, ou le cadre #cadre-train
// ouvert par le pont, la rive est, la montagne), `p` la page du navigateur (souris, doigt).
const fs = require('node:fs')
const path = require('node:path')
const NOMS = { mirabou: 'Mirabou', moulin: 'Le Moulin', 'rive-est': 'Rive est' }
/** Le cadre du train ouvert par la page hôte. */
async function cadreDuTrain(p) {
  const c = await p.waitForSelector('#cadre-train', { timeout: 60000, state: 'attached' })
  const f = await c.contentFrame()
  await f.waitForFunction(() => window.train, null, { timeout: 120000 })
  return f
}
async function jouerLeTrain(p, cadre, trajet, o = {}) {
  let n = 0
  const etat = () => cadre.evaluate(() => window.train.etat())
  const attendre = (f, a) => cadre.waitForFunction(f, a, { timeout: 120000 })
  const capture = async (nom) => { if (o.captures) await p.screenshot({ path: `${o.captures}/${String(++n).padStart(2, '0')}-${nom}.jpg`, type: 'jpeg', quality: 82 }) }
  const appuyer = (x, y) => (o.doigt ? p.touchscreen.tap(x, y) : p.mouse.click(x, y))
  const wagon = async (i) => {
    const e = await etat()
    const q = await cadre.evaluate((k) => window.train.ou(k), i)
    if (!q) throw new Error(`le wagon « ${e.mots[i]} » n'est pas dans l'écran`)
    const [x, y] = Array.isArray(q) ? q : [q.x, q.y]
    await appuyer(x, y)
    await attendre(([v, k]) => window.train.etat().journal.slice(k).includes('wagon touché : ' + v), [e.mots[i], e.journal.length])
  }
  await attendre(() => window.train && window.train.etat().billets.length)
  let erreur = o.erreur
  for (const vers of trajet) {
    await attendre(() => window.train.etat().billets.length)
    const avant = await etat()
    await capture(`billets-${avant.ici}`)
    const t = await cadre.textContent(`#billets [data-gare="${vers}"]`)
    if (t.trim() !== NOMS[vers]) throw new Error(`le billet dit « ${t} »`)
    await cadre.click(`#billets [data-gare="${vers}"]`)
    await attendre(() => window.train.etat().attente === 'wagon' && !window.train.etat().grand)
    const { mots } = await etat()
    if (mots.filter((m) => m === NOMS[vers]).length !== 1) throw new Error(`les wagons : ${mots}`)
    await capture(`wagons-${avant.ici}`)
    if (erreur) {
      for (const i of [0, 1, 2].filter((k) => mots[k] !== NOMS[vers])) {
        await wagon(i)
        await p.waitForTimeout(700)
        await capture(`surprise-${mots[i].replace(/ /g, '-')}`)
        await attendre(() => window.train.etat().attente === 'wagon')
      }
      await cadre.click('#mon-billet')
      await attendre(() => window.train.etat().grand)
      await capture('billet-relu')
      await cadre.click('#billet-grand')
      await attendre(() => !window.train.etat().grand)
    }
    await wagon(mots.indexOf(NOMS[vers]))
    await attendre(() => window.train.etat().attente === 'voyage')
    const v = p.viewportSize()
    const siffles = (await etat()).sifflets
    for (const [k, nom] of [[0.3, 'berge'], [0.52, 'le-long'], [0.7, 'fenetre'], [0.88, 'arrivee']]) {
      await attendre((x) => { const e = window.train.etat(); return e.plan === null || e.plan >= x }, k)
      if (nom === 'berge') await appuyer(v.width * 0.6, v.height * 0.4)
      await capture(`voyage-${vers}-${nom}`)
    }
    if ((await etat()).sifflets <= siffles) throw new Error('le train ne siffle pas quand on touche')
    await attendre((g) => window.train.etat().ici === g && window.train.etat().attente === 'billet', vers)
    console.log(`OK  billet ${NOMS[vers]}, wagons [${mots.join(', ')}], voyage, arrivée`)
    erreur = o.erreurs
  }
  if (!(await etat()).descendre) throw new Error('on ne peut pas descendre ici')
  await capture('descendre')
  await cadre.click('#descendre')
}
/** La page du train à côté de la page d'un robot (dist-pont, dist-rive-est), comme dans le lien d'essai. */
function poserLeTrain(dossier) {
  const t = path.join(__dirname, '../dist-train/train.html')
  if (fs.existsSync(t)) fs.mkdirSync(path.join(__dirname, '..', dossier), { recursive: true })
  if (fs.existsSync(t)) fs.copyFileSync(t, path.join(__dirname, '..', dossier, 'train.html'))
}
module.exports = { jouerLeTrain, cadreDuTrain, poserLeTrain }
