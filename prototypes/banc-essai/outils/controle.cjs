// Le contrôle commun aux pistes en volume : lit un relevé et dit ce qui se traverse.
// Usage : node outils/controle.cjs <dossier du relevé> [--detail]
//
// Méthode (figée, voir README) :
//  - à chaque image, pour chaque paire de volumes qui ne sont pas voisins par construction, la
//    profondeur de la traversée : jusqu'où la surface de l'un entre dans l'autre ;
//  - pour deux volumes du même personnage, on retire ce qu'ils se recouvrent déjà au repos
//    (première image) : un œil dans une tête n'est pas une traversée ;
//  - comme dans un moteur physique, deux parties reliées par une articulation ne sont pas
//    comparées entre elles (bassin et buste, buste et tête, buste et bras, bras et avant-bras,
//    avant-bras et main, bassin et cuisse, cuisse et jambe, jambe et pied) : leur raccord se
//    juge à l'œil ;
//  - une main et l'objet qu'elle tient ou qu'elle touche pour le prendre ne sont pas comparés.
//
// Lecture stricte (ajoutée le 20/12 à la demande de Jérémie : « il ne faut pas que ça se voie »).
// Les seuils ci-dessus restent calculés pour comparer les relevés entre eux, mais ils ne disent
// pas qu'une scène est propre. La lecture stricte compte toute traversée de plus de 3 mm, même
// sur une seule image, et compare aussi une main avec l'objet qu'elle tient. Restent hors du
// calcul, et donc à regarder en images : les raccords entre parties voisines, et ce qui se
// recouvre déjà au repos.
const fs = require('fs')
const path = require('path')

const dir = process.argv[2]
const DETAIL = process.argv.includes('--detail')
const R = JSON.parse(fs.readFileSync(path.join(dir, 'releve.json'), 'utf8'))
if (R.refus) {
  console.log('Scène refusée par la couche d\'actions :', R.refus)
  fs.writeFileSync(path.join(dir, 'rapport.json'), JSON.stringify({ refus: R.refus }))
  process.exit(2)
}
const buf = fs.readFileSync(path.join(dir, 'releve.bin'))
const D = new Float32Array(buf.buffer, buf.byteOffset, buf.byteLength / 4)
const V = R.volumes
const NV = V.length
const W = R.largeur
const FPS = R.fps
const SEUIL = { profondeur: 0.01, duree: 0.1, prise: 0.005, glisse: 0.005 }
const STRICT = { profondeur: 0.003 }

// ─── Géométrie ───────────────────────────────────────────────────────────────
const rot = (q, v, inv) => {
  // Tourne v par le quaternion q (ou son inverse).
  const x = inv ? -q[0] : q[0], y = inv ? -q[1] : q[1], z = inv ? -q[2] : q[2], w = q[3]
  const tx = 2 * (y * v[2] - z * v[1]), ty = 2 * (z * v[0] - x * v[2]), tz = 2 * (x * v[1] - y * v[0])
  return [v[0] + w * tx + (y * tz - z * ty), v[1] + w * ty + (z * tx - x * tz), v[2] + w * tz + (x * ty - y * tx)]
}
const DIRS = []
for (const x of [-1, 0, 1]) for (const y of [-1, 0, 1]) for (const z of [-1, 0, 1]) if (x || y || z) { const n = Math.hypot(x, y, z); DIRS.push([x / n, y / n, z / n]) }
const BOX = []
for (const x of [-1, 0, 1]) for (const y of [-1, 0, 1]) for (const z of [-1, 0, 1]) if (x || y || z) BOX.push([x, y, z])

/** Un volume à une image : distance signée d'un point à sa surface, points de sa surface, boule qui l'entoure. */
function volume(i, f, coupe) {
  const o = (f * NV + i) * W
  const k = V[i].k
  if (k === 'c') {
    let a = [D[o], D[o + 1], D[o + 2]]
    const b = [D[o + 3], D[o + 4], D[o + 5]]
    const r = D[o + 6]
    if (coupe) a = [a[0] + (b[0] - a[0]) * 0.4, a[1] + (b[1] - a[1]) * 0.4, a[2] + (b[2] - a[2]) * 0.4]
    const ab = [b[0] - a[0], b[1] - a[1], b[2] - a[2]]
    const l2 = ab[0] * ab[0] + ab[1] * ab[1] + ab[2] * ab[2]
    const len = Math.sqrt(l2)
    return {
      c: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], R: len / 2 + r,
      sdf(p) {
        const t = l2 < 1e-12 ? 0 : Math.max(0, Math.min(1, ((p[0] - a[0]) * ab[0] + (p[1] - a[1]) * ab[1] + (p[2] - a[2]) * ab[2]) / l2))
        return Math.hypot(p[0] - a[0] - ab[0] * t, p[1] - a[1] - ab[1] * t, p[2] - a[2] - ab[2] * t) - r
      },
      pts() {
        const u = len < 1e-6 ? [0, 1, 0] : [ab[0] / len, ab[1] / len, ab[2] / len]
        let e = Math.abs(u[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0]
        const d = e[0] * u[0] + e[1] * u[1] + e[2] * u[2]
        e = [e[0] - u[0] * d, e[1] - u[1] * d, e[2] - u[2] * d]
        const n = Math.hypot(...e)
        e = [e[0] / n, e[1] / n, e[2] / n]
        const g = [u[1] * e[2] - u[2] * e[1], u[2] * e[0] - u[0] * e[2], u[0] * e[1] - u[1] * e[0]]
        const out = [[a[0] - u[0] * r, a[1] - u[1] * r, a[2] - u[2] * r], [b[0] + u[0] * r, b[1] + u[1] * r, b[2] + u[2] * r]]
        for (let s = 0; s <= 4; s++) for (let j = 0; j < 6; j++) {
          const cs = Math.cos(j * Math.PI / 3) * r, sn = Math.sin(j * Math.PI / 3) * r
          out.push([a[0] + ab[0] * s / 4 + e[0] * cs + g[0] * sn, a[1] + ab[1] * s / 4 + e[1] * cs + g[1] * sn, a[2] + ab[2] * s / 4 + e[2] * cs + g[2] * sn])
        }
        return out
      },
    }
  }
  if (k === 'y') {
    const c = [D[o], D[o + 1], D[o + 2]], r = D[o + 3], h = D[o + 4]
    return {
      c, R: Math.hypot(r, h),
      sdf(p) {
        const dx = Math.hypot(p[0] - c[0], p[2] - c[2]) - r, dy = Math.abs(p[1] - c[1]) - h
        return Math.min(Math.max(dx, dy), 0) + Math.hypot(Math.max(dx, 0), Math.max(dy, 0))
      },
      pts() {
        const out = [[c[0], c[1] + h, c[2]], [c[0], c[1] - h, c[2]]]
        for (let j = 0; j < 8; j++) for (const y of [-h, 0, h]) out.push([c[0] + Math.cos(j * Math.PI / 4) * r, c[1] + y, c[2] + Math.sin(j * Math.PI / 4) * r])
        return out
      },
    }
  }
  const c = [D[o], D[o + 1], D[o + 2]], q = [D[o + 3], D[o + 4], D[o + 5], D[o + 6]], h = [D[o + 7], D[o + 8], D[o + 9]]
  if (k === 'e') {
    return {
      c, R: Math.max(h[0], h[1], h[2]),
      sdf(p) {
        const l = rot(q, [p[0] - c[0], p[1] - c[1], p[2] - c[2]], true)
        const k0 = Math.hypot(l[0] / h[0], l[1] / h[1], l[2] / h[2])
        const k1 = Math.hypot(l[0] / (h[0] * h[0]), l[1] / (h[1] * h[1]), l[2] / (h[2] * h[2]))
        return k1 < 1e-9 ? -Math.min(h[0], h[1], h[2]) : (k0 * (k0 - 1)) / k1
      },
      pts() {
        return DIRS.map((d) => { const w = rot(q, [d[0] * h[0], d[1] * h[1], d[2] * h[2]], false); return [c[0] + w[0], c[1] + w[1], c[2] + w[2]] })
      },
    }
  }
  return {
    c, R: Math.hypot(h[0], h[1], h[2]),
    sdf(p) {
      const l = rot(q, [p[0] - c[0], p[1] - c[1], p[2] - c[2]], true)
      const x = Math.abs(l[0]) - h[0], y = Math.abs(l[1]) - h[1], z = Math.abs(l[2]) - h[2]
      return Math.hypot(Math.max(x, 0), Math.max(y, 0), Math.max(z, 0)) + Math.min(Math.max(x, y, z), 0)
    },
    pts() {
      return BOX.map((d) => { const w = rot(q, [d[0] * h[0], d[1] * h[1], d[2] * h[2]], false); return [c[0] + w[0], c[1] + w[1], c[2] + w[2]] })
    },
  }
}

function profondeur(A, B) {
  const d = Math.hypot(A.c[0] - B.c[0], A.c[1] - B.c[1], A.c[2] - B.c[2])
  if (d > A.R + B.R) return 0
  let m = 0
  for (const p of (A.P ??= A.pts())) m = Math.min(m, B.sdf(p))
  for (const p of (B.P ??= B.pts())) m = Math.min(m, A.sdf(p))
  return -m
}

// ─── Quelles paires comparer ───────────────────────────────────────────────────
const base = (p) => p.replace(/[LR]$/, '')
const cote = (p) => (/[LR]$/.test(p) ? p.slice(-1) : '')
const VOISINS = [['hips', 'chest'], ['chest', 'head'], ['chest', 'upperArm'], ['upperArm', 'foreArm'], ['foreArm', 'hand'], ['hips', 'thigh'], ['thigh', 'shin'], ['shin', 'foot']]
const ATTACHES = []
/** 0 : ne pas comparer ; 1 : comparer ; 2 : comparer en coupant l'attache du membre de a ; 3 : celle de b. */
function regle(a, b) {
  if (a.genre === 'meuble' && b.genre === 'meuble') return 0
  if (a.genre === 'objet' && b.genre === 'objet') return 1
  if (a.qui !== b.qui) return 1
  if (a.partie === b.partie) return 0
  const pa = base(a.partie), pb = base(b.partie)
  const memeCote = !cote(a.partie) || !cote(b.partie) || cote(a.partie) === cote(b.partie)
  if (memeCote) {
    for (const [x, y] of VOISINS) if ((pa === x && pb === y) || (pa === y && pb === x)) return 0
    for (const [x, y] of ATTACHES) {
      if (pa === y && pb === x) return a.genre === 'membre' ? 2 : 0
      if (pa === x && pb === y) return b.genre === 'membre' ? 3 : 0
    }
  }
  return 1
}
const paires = []
for (let i = 0; i < NV; i++) for (let j = i + 1; j < NV; j++) {
  const r = regle(V[i], V[j])
  if (r) paires.push([i, j, r, V[i].qui === V[j].qui])
}

// ─── Le passage image par image ────────────────────────────────────────────────
const repos = new Map()
const suites = new Map() // paire -> { debut, fin, max, quand }
const traversees = []
function ferme(key, s) {
  traversees.push({ a: V[s.i].id, b: V[s.j].id, debut: s.debut / FPS, duree: (s.fin - s.debut + 1) / FPS, profondeur: s.max, pire: s.quand / FPS })
  suites.delete(key)
}
const suitesS = new Map()
const strictes = []
function fermeS(key, s) {
  strictes.push({ a: V[s.i].id, b: V[s.j].id, debut: s.debut / FPS, duree: (s.fin - s.debut + 1) / FPS, profondeur: s.max, pire: s.quand / FPS, enMain: s.enMain })
  suitesS.delete(key)
}
const vol = new Array(NV)
for (let f = 0; f < R.n; f++) {
  const cache = new Map()
  const get = (i, coupe) => {
    const key = coupe ? -1 - i : i
    let v = cache.get(key)
    if (!v) cache.set(key, (v = volume(i, f, coupe)))
    return v
  }
  const tenus = new Set(R.images[f].prises.map((k) => `${k.acteur}.hand${k.main}|${k.objet}`))
  // Un objet qui entre dans un meuble par une ouverture (une lettre dans la fente d'une boîte) : ses
  // volumes ne montrent pas l'ouverture, la paire n'est pas jugée tant que le geste le dit.
  const passages = new Set((R.images[f].passages || []).map((k) => `${k.objet}|${k.meuble}`))
  for (const [i, j, r, meme] of paires) {
    const a = V[i], b = V[j]
    if (passages.has(`${a.qui}|${b.qui}`) || passages.has(`${b.qui}|${a.qui}`)) continue
    let enMain = false
    if (!meme) {
      if (b.genre === 'objet' && a.partie.startsWith('hand') && tenus.has(`${a.qui}.${a.partie}|${b.qui}`)) enMain = true
      if (a.genre === 'objet' && b.partie.startsWith('hand') && tenus.has(`${b.qui}.${b.partie}|${a.qui}`)) enMain = true
    }
    let d = profondeur(get(i, r === 2), get(j, r === 3))
    const key = i * NV + j
    if (meme) {
      if (f === 0) repos.set(key, d)
      d -= repos.get(key) || 0
    }
    // Lecture stricte : tout ce qui dépasse 3 mm, main et objet tenu compris.
    const ss = suitesS.get(key)
    if (d > STRICT.profondeur) {
      if (ss) {
        ss.fin = f
        if (d > ss.max) { ss.max = d; ss.quand = f }
      } else suitesS.set(key, { i, j, debut: f, fin: f, max: d, quand: f, enMain })
    } else if (ss) fermeS(key, ss)
    if (enMain) continue
    const s = suites.get(key)
    if (d > SEUIL.profondeur) {
      if (s) {
        s.fin = f
        if (d > s.max) { s.max = d; s.quand = f }
      } else suites.set(key, { i, j, debut: f, fin: f, max: d, quand: f })
    } else if (s) ferme(key, s)
  }
}
for (const [key, s] of [...suites]) ferme(key, s)
for (const [key, s] of [...suitesS]) fermeS(key, s)

// ─── Prises, pieds, portée, sauts ──────────────────────────────────────────────
const prises = new Map()
const pieds = new Map()
let sousSol = 0, horsPortee = 0
const glisse = []
R.images.forEach((im, f) => {
  for (const k of im.prises) {
    if (k.tenu === false) continue
    const key = `${k.acteur} main ${k.main} sur ${k.objet}`
    const e = Math.hypot(k.paume[0] - k.point[0], k.paume[1] - k.point[1], k.paume[2] - k.point[2])
    const p = prises.get(key) ?? { max: 0, quand: 0, images: 0 }
    p.images++
    if (e > p.max) { p.max = e; p.quand = f / FPS }
    prises.set(key, p)
  }
  for (const p of im.pieds) {
    const key = `${p.acteur} pied ${p.pied}`
    sousSol = Math.max(sousSol, -p.pos[1])
    horsPortee = Math.max(horsPortee, p.tendu)
    const s = pieds.get(key)
    if (p.pose) {
      if (s) {
        const d = Math.hypot(p.pos[0] - s.pos[0], p.pos[2] - s.pos[2])
        if (d > s.max) { s.max = d; s.quand = f / FPS }
      } else pieds.set(key, { pos: p.pos, max: 0, quand: f / FPS, debut: f / FPS })
    } else if (s) {
      if (s.max > 0.001) glisse.push({ qui: key, debut: s.debut, glisse: s.max, quand: s.quand })
      pieds.delete(key)
    }
  }
  for (const b of im.bras) horsPortee = Math.max(horsPortee, b.L, b.R)
})
for (const [key, s] of pieds) if (s.max > 0.001) glisse.push({ qui: key, debut: s.debut, glisse: s.max, quand: s.quand })
let saut = { d: 0 }
for (let f = 1; f < R.n; f++) for (let i = 0; i < NV; i++) {
  if (V[i].genre === 'meuble') continue
  const o = (f * NV + i) * W, p = ((f - 1) * NV + i) * W
  const d = Math.hypot(D[o] - D[p], D[o + 1] - D[p + 1], D[o + 2] - D[p + 2])
  if (d > saut.d) saut = { d, qui: V[i].id, quand: f / FPS }
}

// ─── Le compte rendu ───────────────────────────────────────────────────────────
const cm = (x) => (x * 100).toFixed(1) + ' cm'
const longues = traversees.filter((t) => t.duree > SEUIL.duree).sort((a, b) => b.profondeur - a.profondeur)
const breves = traversees.filter((t) => t.duree <= SEUIL.duree)
const pirePrise = Math.max(0, ...[...prises.values()].map((p) => p.max))
const pireGlisse = Math.max(0, ...glisse.map((g) => g.glisse))
// Regroupe les traversées par paire de choses (personnage.partie), pour les lire plus facilement.
const groupe = (id) => id.split('.').slice(0, 2).join('.')
const parPaire = new Map()
for (const t of longues) {
  const key = [groupe(t.a), groupe(t.b)].sort().join(' × ')
  const g = parPaire.get(key) ?? { paire: key, fois: 0, duree: 0, profondeur: 0, pire: 0 }
  g.fois++
  g.duree += t.duree
  if (t.profondeur > g.profondeur) { g.profondeur = t.profondeur; g.pire = t.pire }
  parPaire.set(key, g)
}
const groupes = [...parPaire.values()].sort((a, b) => b.profondeur - a.profondeur)
const parPaireS = new Map()
for (const t of strictes) {
  const key = [groupe(t.a), groupe(t.b)].sort().join(' × ')
  const g = parPaireS.get(key) ?? { paire: key, fois: 0, duree: 0, profondeur: 0, pire: 0, enMain: t.enMain }
  g.fois++
  g.duree += t.duree
  if (t.profondeur > g.profondeur) { g.profondeur = t.profondeur; g.pire = t.pire }
  parPaireS.set(key, g)
}
const groupesS = [...parPaireS.values()].sort((a, b) => b.profondeur - a.profondeur)
const rapport = {
  piste: R.piste, duree: R.duree, images: R.n, volumes: NV, paires: paires.length, seuils: SEUIL,
  traversees: { longues: longues.length, breves: breves.length, endroits: groupes.length, pire: longues[0]?.profondeur ?? 0, groupes, liste: longues },
  strict: { seuil: STRICT.profondeur, traversees: strictes.length, endroits: groupesS.length, pire: groupesS[0]?.profondeur ?? 0, groupes: groupesS, liste: strictes },
  prises: { pire: pirePrise, detail: Object.fromEntries(prises) },
  pieds: { glissement: pireGlisse, sousLeSol: sousSol, detail: glisse },
  horsPortee, saut,
  reussi: longues.length === 0 && pirePrise <= SEUIL.prise && pireGlisse <= SEUIL.glisse,
  propre: strictes.length === 0 && pirePrise <= SEUIL.prise && pireGlisse <= SEUIL.glisse,
}
fs.writeFileSync(path.join(dir, 'rapport.json'), JSON.stringify(rapport, null, 1))
console.log(`Piste ${R.piste} : ${R.n} images, ${NV} volumes, ${paires.length} paires comparées.`)
console.log(`Traversées de plus de 1 cm pendant plus de 0,1 s : ${longues.length} (en ${groupes.length} endroits). Plus brèves : ${breves.length}.`)
for (const g of groupes.slice(0, DETAIL ? 200 : 12)) console.log(`  ${cm(g.profondeur).padStart(8)}  ${g.duree.toFixed(2).padStart(5)} s  ${g.paire}  (le pire à ${g.pire.toFixed(2)} s)`)
console.log(`LECTURE STRICTE (plus de 3 mm, même une seule image, objet tenu compris) : ${strictes.length} traversées en ${groupesS.length} endroits.`)
for (const g of groupesS.slice(0, DETAIL ? 200 : 12)) console.log(`  ${cm(g.profondeur).padStart(8)}  ${g.duree.toFixed(2).padStart(5)} s  ${g.paire}${g.enMain ? '  (objet tenu)' : ''}  (le pire à ${g.pire.toFixed(2)} s)`)
console.log(`Écart paume-prise le plus grand : ${cm(pirePrise)} (seuil 0,5 cm).`)
for (const [k, p] of prises) console.log(`  ${cm(p.max).padStart(8)}  ${k}  (à ${p.quand.toFixed(2)} s, tenu ${(p.images / FPS).toFixed(1)} s)`)
console.log(`Pied posé qui glisse : ${cm(pireGlisse)} (seuil 0,5 cm). Pied sous le sol : ${cm(Math.max(0, sousSol))}. Main ou pied hors de portée : ${cm(horsPortee)}.`)
console.log(`Plus grand déplacement d'une image à l'autre : ${cm(saut.d)} (${saut.qui} à ${saut.quand?.toFixed(2)} s).`)
console.log(rapport.reussi ? 'PREUVE A : réussie selon les seuils figés.' : 'PREUVE A : non réussie selon les seuils figés.')
console.log(rapport.propre ? 'Lecture stricte : rien ne se traverse dans ce qui est calculé.' : 'Lecture stricte : des traversées restent.')
