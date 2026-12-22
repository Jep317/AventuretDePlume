// Les arbres qui se traversent dans un décor (22/12, Jérémie : « collision des arbres ») : pour chaque page, les paires
// d'arbres visibles dont les triangles se coupent vraiment (feuillage ou bois), d'après ce qui est dessiné.
// Juge indépendant de separerArbres (src/arbres.ts), qui travaille sur des silhouettes simplifiées.
// Usage : CHROMIUM=/opt/pw-browsers/chromium node outils/arbres-croises.cjs dist-halte/halte.html … [--liste] ; code 1 s'il en reste.
const { chromium } = require('playwright')
const path = require('path')

/** Dans la page : relève les arbres (userData.arbre) et teste les arêtes de l'un contre les triangles de l'autre. */
function relever() {
  const { monde, camera } = window.rendu
  const vecteur = camera.position.constructor, matrice = camera.matrixWorld.constructor
  monde.updateMatrixWorld(true)
  const arbres = []
  const visible = (o) => { for (; o; o = o.parent) if (!o.visible) return false; return true }
  const ajouter = (genre, geo, M) => {
    const P = geo.attributes.position, I = geo.index, n = I ? I.count : P.count, t = new Float32Array(n * 3), v = new vecteur()
    const b = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9]
    for (let i = 0; i < n; i++) {
      v.fromBufferAttribute(P, I ? I.getX(i) : i).applyMatrix4(M)
      const c = [v.x, v.y, v.z]
      for (let k = 0; k < 3; k++) { t[i * 3 + k] = c[k]; b[k] = Math.min(b[k], c[k]); b[k + 3] = Math.max(b[k + 3], c[k]) }
    }
    arbres.push({ genre, t, b, x: M.elements[12], z: M.elements[14] })
  }
  monde.traverse((o) => {
    if (!o.isMesh || !o.userData.arbre || !visible(o)) return
    if (!o.isInstancedMesh) return ajouter(o.userData.arbre, o.geometry, o.matrixWorld)
    const M = new matrice()
    for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, M); ajouter(o.userData.arbre, o.geometry, M.premultiply(o.matrixWorld)) }
  })
  /** Les triangles de T qui touchent la boîte b. */
  const dans = (T, b) => {
    const l = []
    for (let i = 0; i < T.length; i += 9) {
      let ok = true
      for (let k = 0; k < 3 && ok; k++) ok = Math.max(T[i + k], T[i + 3 + k], T[i + 6 + k]) >= b[k] && Math.min(T[i + k], T[i + 3 + k], T[i + 6 + k]) <= b[k + 3]
      if (ok) l.push(i)
    }
    return l
  }
  /** L'arête p → q de A coupe-t-elle le triangle j de B ? (Möller-Trumbore) */
  const coupe = (A, p, q, B, j) => {
    const dx = A[q] - A[p], dy = A[q + 1] - A[p + 1], dz = A[q + 2] - A[p + 2]
    const ax = B[j + 3] - B[j], ay = B[j + 4] - B[j + 1], az = B[j + 5] - B[j + 2], bx = B[j + 6] - B[j], by = B[j + 7] - B[j + 1], bz = B[j + 8] - B[j + 2]
    const hx = dy * bz - dz * by, hy = dz * bx - dx * bz, hz = dx * by - dy * bx, d = ax * hx + ay * hy + az * hz
    if (Math.abs(d) < 1e-9) return false
    const sx = A[p] - B[j], sy = A[p + 1] - B[j + 1], sz = A[p + 2] - B[j + 2], u = (sx * hx + sy * hy + sz * hz) / d
    if (u < 0 || u > 1) return false
    const cx = sy * az - sz * ay, cy = sz * ax - sx * az, cz = sx * ay - sy * ax, w = (dx * cx + dy * cy + dz * cz) / d
    if (w < 0 || u + w > 1) return false
    const t = (bx * cx + by * cy + bz * cz) / d
    return t >= 0 && t <= 1
  }
  const croises = (A, B, la, lb) => { let n = 0; for (const i of la) for (const [p, q] of [[i, i + 3], [i + 3, i + 6], [i + 6, i]]) if (lb.some((j) => coupe(A, p, q, B, j))) { n++; break } return n }
  const paires = []
  arbres.sort((a, b) => a.b[0] - b.b[0])
  arbres.forEach((a, i) => {
    for (let k = i + 1; k < arbres.length && arbres[k].b[0] <= a.b[3]; k++) {
      const c = arbres[k]
      const b = [0, 1, 2].map((d) => Math.max(a.b[d], c.b[d])).concat([3, 4, 5].map((d) => Math.min(a.b[d], c.b[d])))
      if (b[0] > b[3] || b[1] > b[4] || b[2] > b[5]) continue
      const la = dans(a.t, b), lb = dans(c.t, b)
      const n = croises(a.t, c.t, la, lb) + croises(c.t, a.t, lb, la)
      if (n) paires.push({ entre: [a.genre, c.genre].sort().join(' × '), n, a: [a.x, a.z], c: [c.x, c.z] })
    }
  })
  const compte = {}
  for (const a of arbres) compte[a.genre] = (compte[a.genre] ?? 0) + 1
  return { compte, paires }
}

;(async () => {
  const pages = process.argv.slice(2).filter((a) => a.includes('.html')), liste = process.argv.includes('--liste')
  const b = await chromium.launch({ ...(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {}), args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] })
  let reste = 0
  for (const f of pages) {
    const p = await b.newPage({ viewport: { width: 320, height: 200 } })
    p.on('pageerror', (e) => console.log('ERREUR', f, e.message))
    const [fichier, ancre] = f.split('#')
    await p.goto('file://' + path.resolve(fichier) + (ancre ? '#' + ancre : ''))
    // la page est montée quand elle a dessiné des arbres et que leur nombre ne bouge plus
    let avant = -1
    for (let i = 0; i < 60; i++) {
      const n = await p.evaluate(() => { let n = 0; window.rendu?.monde.traverse((o) => { if (o.userData.arbre) n++ }); return n })
      if (n && n === avant) break
      avant = n
      await p.waitForTimeout(1500)
    }
    const r = await p.evaluate(relever), par = {}
    for (const x of r.paires) par[x.entre] = (par[x.entre] ?? 0) + 1
    reste += r.paires.length
    console.log(`${path.basename(f)} : ${r.paires.length} paires qui se traversent`, JSON.stringify(par), 'arbres', JSON.stringify(r.compte))
    if (liste) for (const x of r.paires.sort((a, b) => b.n - a.n)) console.log('  ', x.entre, x.n, 'triangles', x.a.map((v) => v.toFixed(1)).join(' '), '|', x.c.map((v) => v.toFixed(1)).join(' '))
    await p.close()
  }
  await b.close()
  process.exit(reste ? 1 : 0)
})()
