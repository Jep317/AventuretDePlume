// Ce qui coûte, mesuré SUR le téléphone (24/12 : la danse et la forêt tenaient à 20 et 22 images par seconde, sans qu'on sache pourquoi).
// Posé en tête d'une page d'essai par outils/lien-prive.cjs --mesure. Un bouton « Mesurer » : la même vue est dessinée de
// plusieurs façons, trois secondes chacune, et un tableau dit la durée d'une image à chaque fois. Rien n'est changé dans le jeu : les façons
// se font en laissant passer ou non les commandes envoyées à la carte graphique.
//   moins de points → si c'est bien plus rapide, ce sont les points à peindre ; moitié des triangles → les triangles ;
//   rien dessiné → ce qui reste est le calcul (processeur).
(() => {
  const vrai = window.requestAnimationFrame.bind(window)
  let somme = 0, prevu = false, calculs = []
  window.requestAnimationFrame = (f) => vrai((t) => {
    const d = performance.now()
    try { f(t) } finally { somme += performance.now() - d; if (!prevu) { prevu = true; setTimeout(() => { calculs.push(somme); somme = 0; prevu = false }, 0) } }
  })
  // Ce qui passe : `peau` dit si l'on dessine un personnage, `ombre` si c'est la carte des ombres.
  let peau = false, ombre = false, passe = () => 1
  const P = WebGL2RenderingContext.prototype, G = { drawElements: 1, drawArrays: 2, drawElementsInstanced: 1, drawArraysInstanced: 2 }
  for (const n in G) { const o = P[n]; P[n] = function (...a) { const k = passe(); if (!k) return; if (k < 1 && a[0] === 4) a[G[n]] = Math.floor(a[G[n]] * k / 3) * 3; return o.apply(this, a) } }
  const attendre = (ms) => new Promise((r) => setTimeout(r, ms))
  const mediane = (l) => [...l].sort((a, b) => a - b)[l.length >> 1] ?? 0
  async function duree(ms) {
    await attendre(700)
    calculs = []
    let n = 0, debut = 0, fin = 0
    await new Promise((ok) => { const f = (t) => { if (!debut) debut = t; else n++; fin = t; t - debut < ms ? vrai(f) : ok() }; vrai(f) })
    return { image: (fin - debut) / n, calcul: mediane(calculs) }
  }
  addEventListener('load', async () => {
    while (!(window.rendu?.renderer.info.render.frame > 2)) await attendre(300)
    const pret = performance.now()
    const R = window.rendu, r = R.renderer, gl = r.getContext(), b = document.createElement('button')
    b.textContent = 'Mesurer (30 secondes)'
    b.style.cssText = 'position:fixed;right:12px;top:12px;z-index:2147483000;font:bold 18px sans-serif;padding:14px 18px;border:0;border-radius:12px;background:#f2c443;color:#3a2608'
    document.body.append(b)
    b.onclick = async () => {
      b.disabled = true
      b.textContent = 'Un instant…'
      await attendre(pret + 14000 - performance.now())          // la cadence a fini de baisser la finesse et les ombres (src/rendu.ts)
      R.monde.traverse((o) => { if (o.isSkinnedMesh) { const a = o.onBeforeRender, z = o.onAfterRender; o.onBeforeRender = function (...x) { peau = true; a.apply(this, x) }; o.onAfterRender = function (...x) { peau = false; z.apply(this, x) } } })
      const s = r.shadowMap.render; r.shadowMap.render = function (...x) { ombre = true; try { return s.apply(this, x) } finally { ombre = false } }
      const pr = r.getPixelRatio(), taille = (k) => { r.setPixelRatio(k); const e = r.domElement; r.setSize(e.clientWidth || innerWidth, e.clientHeight || innerHeight, false) }
      const essais = [
        ['Comme dans le jeu', () => {}],
        ['Quatre fois moins de points', () => taille(pr / 2), () => taille(pr)],
        ['Moitié des triangles', () => { passe = () => 0.5 }],
        ['Sans les personnages', () => { passe = () => (peau ? 0 : 1) }],
        ['Sans le décor', () => { passe = () => (peau || ombre ? 1 : 0) }],
        ['Sans les ombres qui bougent', () => { passe = () => (ombre ? 0 : 1) }],
        ['Rien dessiné', () => { passe = () => 0 }],
        ['Comme dans le jeu (encore)', () => {}],
      ], lignes = []
      for (const [nom, avant, apres] of essais) {
        b.textContent = `${lignes.length + 1} sur ${essais.length}`
        avant()
        const d = await duree(2500)
        passe = () => 1; apres?.()
        lignes.push([nom, d])
      }
      r.info.autoReset = false; r.info.reset(); await attendre(0); await new Promise((ok) => vrai(() => vrai(ok)))
      const c = r.info.render.calls, t = r.info.render.triangles; r.info.autoReset = true
      const carte = gl.getExtension('WEBGL_debug_renderer_info')
      const e = document.createElement('div')
      e.style.cssText = 'position:fixed;inset:0;z-index:2147483600;background:#141a26;color:#fff;font:15px/1.45 sans-serif;padding:10px 16px;overflow:auto'
      const p = document.createElement('table'); p.style.cssText = 'border-spacing:14px 0'
      for (const l of [['', 'images/s', 'durée', 'calcul'], ...lignes.map(([n, d]) => [n, (1000 / d.image).toFixed(0), d.image.toFixed(1) + ' ms', d.calcul.toFixed(1) + ' ms'])]) {
        const tr = p.insertRow(); l.forEach((x, i) => { const td = tr.insertCell(); td.textContent = x; if (i) td.style.textAlign = 'right' })
      }
      const bas = document.createElement('div')
      bas.textContent = `${document.title} · ${gl.drawingBufferWidth}×${gl.drawingBufferHeight}, écran ×${devicePixelRatio}, lissage ${gl.getParameter(gl.SAMPLES)} · ${c} commandes, ${t} triangles (deux images) · ${carte ? gl.getParameter(carte.UNMASKED_RENDERER_WEBGL) : ''}`
      const titre = document.createElement('b'); titre.textContent = 'Fini. Fais une capture de cet écran.'
      e.append(titre, p, bas)
      document.body.append(e)
      b.remove()
    }
  })
})()
