// Le geste commun des robots pour les farces (lot F0, 22/12) : dans le lieu qu'on voit, toucher chaque farce visible
// À L'ÉCRAN (souris : le survol doit l'éclairer ; téléphone : un tapotement), vérifier qu'elle part, et qu'aucun objet
// utile du lieu n'a bougé. La page doit offrir, sur son objet de robot (window.tournee, window.pont…) :
//   farces() → { noms, jouees, ouvertes? } ; ouFarce(nom) → { x, y } ou null (hors de l'écran) ;
//   poses?() → { id: "x,y,z" } des objets qui ne sont pas des farces (pour voir que rien d'utile ne bouge).
// Usage dans un robot :  const { toucherLesFarces } = require('./farces-robot.cjs')
//                        bilan.push(await toucherLesFarces(p, 'tournee', { mobile, capture, minimum: 3, lieu: 'rue' }))
async function toucherLesFarces(p, api, { mobile = false, capture = null, minimum = 1, lieu = '', attente = 250 } = {}) {
  // Une relance peut être en train de se dire (les farces attendent la fin d'une réplique) : on la laisse finir (longtemps sur une
  // machine chargée : le temps du jeu y passe plus lentement).
  // Entre deux répliques d'une même liste (les chemins que Plume dit), elles s'ouvrent un instant : on attend qu'elles le restent.
  const ouvertes = async () => {
    for (let i = 0, de_suite = 0; i < 320 && de_suite < 3; i++) {
      de_suite = (await p.evaluate((a) => window[a].farces().ouvertes, api)) === false ? 0 : de_suite + 1
      if (de_suite < 3) await p.waitForTimeout(250)
    }
  }
  await ouvertes()
  const f0 = await p.evaluate((a) => window[a].farces(), api)
  if (f0.ouvertes === false) throw new Error(`${lieu} : les farces sont fermées (une réplique, un défi, le noir ?)`)
  const avant = await p.evaluate((a) => (window[a].poses ? window[a].poses() : {}), api)
  const vues = [], cachees = []
  for (const nom of f0.noms) {
    const o = await p.evaluate(([a, x]) => window[a].ouFarce(x), [api, nom])
    if (!o) continue
    // Sous un bouton de la page (« Prendre le petit train ») ou la barre d'essai : l'enfant ne la touche pas non plus.
    const dessus = await p.evaluate(({ x, y }) => {
      for (let w = window; ; w = w.parent) {   // et les pages du dessus : leurs boutons couvrent le cadre
        const e = w.document.elementFromPoint(x, y)
        if (!e || (e.id !== 'vue' && e.tagName !== 'IFRAME')) return e ? e.id || e.className || e.tagName : 'hors de la page'
        if (w === w.parent) return ''
        const r = w.frameElement.getBoundingClientRect(); x += r.left; y += r.top
      }
    }, o)
    if (dessus) { cachees.push(`${nom} (${dessus})`); continue }
    const dejaJouees = (await p.evaluate((a) => window[a].farces(), api)).jouees.length   // celles d'une autre vue du même lieu comptent aussi
    await ouvertes()   // une relance a pu commencer depuis la farce d'avant : elle ferme les farces, donc le survol
    if (!mobile) {
      // Machine chargée : une relance peut commencer entre deux images et fermer les farces ; on repose alors la souris.
      for (let i = 0; i < 4; i++) {
        await p.mouse.move(o.x + (i % 2), o.y)
        await p.waitForTimeout(80)
        if ((await p.evaluate(() => document.querySelector('#vue').style.cursor)) === 'pointer') break
        await p.waitForTimeout(300); await ouvertes()
      }
      if ((await p.evaluate(() => document.querySelector('#vue').style.cursor)) !== 'pointer') throw new Error(`${lieu} : le survol de la farce « ${nom} » ne l'éclaire pas`)
      await p.mouse.click(o.x, o.y)
    } else await p.touchscreen.tap(o.x, o.y)
    await p.waitForTimeout(attente)
    let f = await p.evaluate((a) => window[a].farces(), api)
    if (f.jouees.length === dejaJouees && !f.jouees.includes(nom)) {   // rien n'est parti : une relance a commencé juste avant le toucher (et a pu déjà finir) ; on retouche après
      await ouvertes()
      if (mobile) await p.touchscreen.tap(o.x, o.y); else await p.mouse.click(o.x, o.y)
      await p.waitForTimeout(attente)
      f = await p.evaluate((a) => window[a].farces(), api)
    }
    // Une autre farce plus petite sous le doigt a pu partir à sa place : c'est une faute de placement.
    if (!f.jouees.includes(nom)) throw new Error(`${lieu} : la farce « ${nom} » n'est pas partie (jouées : ${f.jouees})`)
    vues.push(nom)
    if (vues.length === Math.min(3, f0.noms.length) && capture) await capture(`farces-${lieu || api}`)
  }
  if (!mobile) await p.mouse.move(2, 2)
  const apres = await p.evaluate((a) => (window[a].poses ? window[a].poses() : {}), api)
  const bouges = Object.keys(avant).filter((id) => apres[id] !== avant[id])
  if (bouges.length) throw new Error(`${lieu} : une farce a déplacé ${bouges.join(', ')}`)
  if (vues.length < minimum) throw new Error(`${lieu} : trop peu de farces dans l'écran (${vues.length} sur ${f0.noms.length} : ${vues} ; cachées : ${cachees})`)
  return `farces ${lieu} : ${vues.join(', ')} (${vues.length}/${f0.noms.length} dans l'écran${cachees.length ? ', cachées : ' + cachees.join(', ') : ''} ; rien d'utile n'a bougé)`
}
module.exports = { toucherLesFarces }
