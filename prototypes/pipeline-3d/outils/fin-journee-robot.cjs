// Ce que les robots de l'histoire font des écrans du lot CR4 (de vrais touchers) :
//   - `passerLaFin(page ou cadre, jour, photo)` : la fin de journée (src/fin-journee.ts) : ouvrir le coffre, Continuer ;
//     vérifie les gemmes, le carnet, et que tout tient dans l'écran avec des mots d'au moins 22 points (28 pour ce que dit Plume) ;
//   - `lireLaGazette(cadre, photo)` : la gazette du matin, une mauvaise image, la gazette relue, la bonne ;
//   - `mettreAuTableau(page, cadre de enquete.html, photo)` : le soir, les papiers rapportés, une mauvaise case d'abord.
const GEMMES = { tournee: 20, traversee: 20, nuit: 30, 'la-haut': 40, enquete: 50, horloge: 60 }
const verifier = (ok, quoi, plus) => { if (!ok) throw new Error(`${quoi}${plus === undefined ? '' : ' : ' + JSON.stringify(plus)}`) }
const { cle } = require('./heros.cjs')   // la bourse du jeu ; sans lui, une bourse d'essai par mascotte
const bourse = (f) => f.evaluate((k) => JSON.parse(localStorage.getItem('plume.save') ?? '{}').gems ?? JSON.parse(localStorage.getItem(k) ?? '{"gemmes":30}').gemmes, cle('plume.aventure.annexes.essai'))
/** Ce qui dépasse de l'écran, ou s'écrit trop petit. */
const defauts = (f) => f.evaluate(async () => {
  // Les dessins qui se collent (agrandis un instant, fj-colle) dépassent leur place : on juge l'écran posé.
  await Promise.all((document.querySelector('.fin-journee')?.getAnimations({ subtree: true }) ?? []).filter((a) => a.effect.getComputedTiming().endTime < 1e5).map((a) => a.finished.catch(() => {})))
  return [...document.querySelectorAll('.fin-journee :is(.fj-parole, .fj-bourse, .fj-coffre, .fj-carnet, .fj-case p, .fj-casquette, .fj-continuer)')].flatMap((e) => {
  const r = e.getBoundingClientRect(), n = e.className || e.textContent, t = parseFloat(getComputedStyle(e).fontSize), l = []
  if (r.left < -1 || r.top < -1 || r.right > innerWidth + 1 || r.bottom > innerHeight + 1) l.push(`${n} sort de l'écran`)
  if (e.scrollWidth > e.clientWidth + 2) l.push(`${n} déborde`)
  if (e.matches('p, .fj-bourse, .fj-continuer') && t < (e.matches('.fj-parole') ? 28 : 22) && innerWidth > 700) l.push(`${n} : ${t} points`)
  return l
  })
})
async function passerLaFin(f, jour, photo = async () => {}) {
  const etape = (e, t = 120000) => f.waitForFunction((x) => document.querySelector('.fin-journee')?.dataset.etape === x, e, { timeout: t })
  const continuer = async (nom) => {
    await f.waitForSelector('.fj-continuer', { timeout: 60000 })
    await photo(`fin-${jour}-${nom}`)
    const d = await defauts(f)
    verifier(!d.length, `fin de journée (${jour}, ${nom})`, d)
    await f.click('.fj-continuer', { force: true })
  }
  await f.waitForSelector(`.fin-journee[data-jour="${jour}"]`, { timeout: 240000 })
  // Machine chargée, page accélérée : le coffre a pu s'ouvrir seul avant cette lecture ; les gemmes y sont alors déjà.
  // Les deux se lisent d'un seul coup : entre deux lectures, le coffre pourrait s'ouvrir.
  const avant = await f.evaluate(([k, m, gain]) => {
    const essai = JSON.parse(localStorage.getItem(k) ?? '{"gemmes":30}')
    return (JSON.parse(localStorage.getItem('plume.save') ?? '{}').gems ?? essai.gemmes) - ((essai.vus ?? []).includes(m) ? gain : 0)
  }, [cle('plume.aventure.annexes.essai'), `fin:${jour}`, GEMMES[jour]])
  // En accéléré, le coffre s'ouvre tout seul au bout de 1,2 s : une machine chargée peut ne jamais le voir fermé.
  await f.waitForFunction(() => ['coffre', 'gemmes'].includes(document.querySelector('.fin-journee')?.dataset.etape), null, { timeout: 120000 })
  await photo(`fin-${jour}-coffre`)
  await f.evaluate(() => { const c = document.querySelector('.fj-coffre'); if (c && !c.disabled) c.click(); else console.log('coffre déjà ouvert tout seul') })
  await continuer('gemmes')
  verifier((await bourse(f)) === avant + GEMMES[jour], `${GEMMES[jour]} gemmes dans la bourse`, [avant, await bourse(f)])
  if (jour === 'tournee') await continuer('casquette')
  // La rivière passée (la fin de la partie 2 en ligne) : Plume dit ce qui reste à faire, sans carnet.
  if (jour === 'traversee') { await etape('suite'); await continuer('suite'); return f.waitForSelector('.fin-journee', { state: 'detached', timeout: 30000 }) }
  // L'horloge ne met rien dans le carnet : la journée finit sur les gemmes.
  if (jour === 'horloge') return f.waitForSelector('.fin-journee', { state: 'detached', timeout: 30000 })
  await etape('carnet-rempli')
  verifier(await f.evaluate(() => document.querySelectorAll('.fj-case').length === 4 && document.querySelectorAll('.fj-case.neuve').length > 0), 'le carnet a quatre cases et quelque chose de neuf')
  // Toucher une case remplie redit pourquoi elle l'est ; une case vide ne se touche pas.
  const cases = await f.evaluate(() => [...document.querySelectorAll('.fj-case')].map((k) => ({ id: k.dataset.case, remplie: k.matches('.pleine, .piste'), ouverte: !k.disabled })))
  verifier(cases.every((c) => c.remplie === c.ouverte), 'seules les cases remplies se touchent', cases)
  await photo(`fin-${jour}-carnet-rempli`)
  const premiere = cases.find((c) => c.remplie).id
  const dit = () => f.evaluate(() => document.querySelector('.fj-parole').textContent.replace(/\u00a0/g, ' '))
  const der = await dit()
  await f.click(`.fj-case[data-case="${premiere}"]`, { force: true })
  await f.waitForFunction(() => !document.querySelector('.fj-case.pleine, .fj-case.piste').disabled, null, { timeout: 60000 })
  verifier(cases.filter((c) => c.remplie).length === 1 || (await dit()) !== der, 'la case touchée dit pourquoi elle est remplie', [premiere, der])
  await continuer('carnet')
  await f.waitForSelector('.fin-journee', { state: 'detached', timeout: 30000 })
}
/** « La suite » tant que le texte continue (les longs), puis « J'ai lu ». */
async function fermerLaGazette(f) {
  for (let k = 0; k < 8 && (await f.$('.annexe.gazette .vert')); k++) { await f.click('.annexe.gazette .vert', { force: true }).catch(() => {}); await new Promise((r) => setTimeout(r, 300)) }
}
async function lireLaGazette(f, photo = async () => {}) {
  const lu = async () => { await f.waitForSelector('.annexe.gazette', { timeout: 240000 }); await photo('gazette'); await fermerLaGazette(f) }
  const image = async (id) => { await f.waitForSelector('.carte-image', { timeout: 60000 }); await photo('gazette-question'); await f.click(`[data-image="${id}"]`, { force: true }) }
  // Plume remarque le journal ; l'enfant choisit d'aller le lire (23/12 ; l'autre choix : outils/jouer-matin.cjs).
  await f.waitForSelector('[data-choix="jouer:gazette-1"]', { timeout: 240000 })
  await photo('journal-remarque')
  await f.click('[data-choix="jouer:gazette-1"]', { force: true })
  await lu()
  await image('phare')
  await lu()
  await image('pont')
}
async function mettreAuTableau(p, c, photo = async () => {}) {
  const etat = () => c.evaluate(() => window.scene.etat())
  const toucher = async (nom) => { const [x, y] = await c.evaluate((n) => window.scene.ecran(n), nom); await p.mouse.click(x, y) }
  const JUSTE = { poeme: 'qui', mot: 'qui', 'carte.1': 'pourquoi' }
  const epingler = async (id, caseDe) => {
    await c.waitForFunction(() => { const e = window.scene.etat(); return e.attendu === 'papiers' && e.immobiles }, null, { timeout: 60000 })
    await p.waitForTimeout(400)
    if ((await etat()).tenu !== id) {
      await toucher(`papier.${id}`)
      await c.waitForFunction(() => window.scene.etat().lecture, null, { timeout: 60000 })
      await photo(`tableau-${id}`)
      await c.click('#j-ai-lu', { force: true })
      await c.waitForFunction((x) => window.scene.etat().tenu === x, id, { timeout: 60000 })
      await p.waitForTimeout(300)
    }
    await toucher(`case.${caseDe}`)
  }
  await c.waitForFunction(() => window.scene.etat().attendu === 'papiers', null, { timeout: 60000 })
  const la = Object.entries((await etat()).papiers).filter(([, ou]) => ou.startsWith('tablette.')).map(([id]) => id)
  verifier(la.length >= 2 && la.every((id) => JUSTE[id]), 'les papiers rapportés sont sur la tablette', la)
  await photo('tableau-du-soir')
  await epingler(la[0], 'comment')                       // pas la bonne case : Barnabé demande, le papier revient
  for (const id of la) await epingler(id, JUSTE[id])
}
module.exports = { fermerLaGazette, passerLaFin, lireLaGazette, mettreAuTableau }
