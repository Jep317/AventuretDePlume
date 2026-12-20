// Le contrôle de l'essai, sans navigateur : rejoue la scène à 60 images par seconde et dit ce
// qui se traverse. Deux lectures, pour ne pas se raconter d'histoires :
//
//  1. LES VOLUMES, comme sur le banc d'essai. Les formes d'origine de Barnabé, accrochées à leurs
//     os, la table et la pomme sont écrites dans le format commun, et c'est le même programme
//     (banc-essai/outils/controle.cjs) qui les juge : mêmes seuils, même lecture stricte. Les
//     chiffres se comparent donc à ceux des trois pistes du banc.
//
//  2. LA PEAU, point par point. Les volumes ne sont qu'un résumé : ce que l'on voit, c'est la
//     peau. Chaque point de la peau est donc replacé à chaque image, puis comparé à la table, à
//     la pomme, au sol, et aux formes des parties du corps qui ne sont pas ses voisines.
//     Ce qui se recouvre déjà à la première image (Barnabé debout) est retiré, comme sur le banc.
//
// Usage : npx tsx outils/controle.ts [dossier de sortie] [--detail]
import { execFileSync } from 'node:child_process'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { Vector3 } from 'three'
import { Barnabe, type Fiche } from '../src/barnabe'
import { Releve } from '../src/releve'
import { Scene, type Essai } from '../src/scene'

const ici = (p: string) => new URL(p, import.meta.url)
const dir = process.argv[2] && !process.argv[2].startsWith('--') ? process.argv[2] : '/tmp/pipeline-3d/releve'
const DETAIL = process.argv.includes('--detail')
mkdirSync(dir, { recursive: true })
const t0 = performance.now()
const buf = readFileSync(ici('../modele/barnabe.glb'))
const fiche = JSON.parse(readFileSync(ici('../modele/barnabe.json'), 'utf8')) as Fiche
const essai = JSON.parse(readFileSync(process.env.SCENE ?? ici('../scene/essai.json'), 'utf8')) as Essai
const b = await Barnabe.lire(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength) as ArrayBuffer, fiche)
const scene = new Scene(b, essai)
const releve = new Releve(b, scene)
const FPS = 60
const N = Math.floor(scene.duree * FPS)
const NV = releve.desc.length

// ─── La peau : de quel os dépend chaque point, à quelle partie du corps il appartient ───────────
const geo = b.peau.geometry
const pos = geo.attributes.position
const sIdx = geo.attributes.skinIndex
const sW = geo.attributes.skinWeight
const NP = pos.count
const os = b.peau.skeleton.bones
const partieDeLos: Record<string, string> = {}
for (const v of fiche.volumes) partieDeLos[v.os] = v.partie
for (const nom of Object.keys(fiche.os)) {
  if (partieDeLos[nom]) continue
  partieDeLos[nom] = /^(ear|brow|lid)/.test(nom) ? 'head' : /^cap/.test(nom) ? 'souple' : /^(finger|thumb)/.test(nom) ? 'hand' + nom.slice(-1) : nom === 'tail' ? 'hips' : nom
}
const partie: string[] = []
for (let i = 0; i < NP; i++) {
  let best = 0
  let w = -1
  for (let k = 0; k < 4; k++) if (sW.getComponent(i, k) > w) { w = sW.getComponent(i, k); best = sIdx.getComponent(i, k) }
  partie.push(partieDeLos[os[best].name] ?? os[best].name)
}
const base = (p: string) => p.replace(/[LR]$/, '')
const cote = (p: string) => (/[LR]$/.test(p) ? p.slice(-1) : '')
const VOISINS = [['hips', 'chest'], ['chest', 'head'], ['chest', 'upperArm'], ['upperArm', 'foreArm'], ['foreArm', 'hand'], ['hips', 'thigh'], ['thigh', 'shin'], ['shin', 'foot'], ['head', 'souple']]
function voisins(a: string, c: string): boolean {
  if (a === c) return true
  const memeCote = !cote(a) || !cote(c) || cote(a) === cote(c)
  if (!memeCote) return false
  return VOISINS.some(([x, y]) => (base(a) === x && base(c) === y) || (base(a) === y && base(c) === x))
}
// Les parties qui bougent dans cette scène : ce sont leurs points que l'on compare au reste du corps.
const MOBILES = /^(upperArm|foreArm|hand|head|souple)/
const mobiles: number[] = []
for (let i = 0; i < NP; i++) if (MOBILES.test(partie[i])) mobiles.push(i)
const idV = releve.desc.map((d) => d.id)
const PARTIES = [...new Set(partie)]
const PI = Uint8Array.from(partie.map((p) => PARTIES.indexOf(p)))
const VOIS = new Uint8Array(PARTIES.length * NV)
PARTIES.forEach((p, a) => releve.desc.forEach((d, j) => (VOIS[a * NV + j] = d.qui === 'barnabe' && voisins(p, d.partie) ? 1 : 0)))
const corpsV = releve.desc.map((d, i) => (d.qui === 'barnabe' ? i : -1)).filter((i) => i >= 0)
const tableV = releve.desc.map((d, i) => (d.qui === 'table' ? i : -1)).filter((i) => i >= 0)
const pommeV = releve.desc.findIndex((d) => d.qui === 'pomme')

// ─── Distances signées (préparées une fois par image) ──────────────────────────────────────────
const D = new Float32Array(NV * 10)
const K = releve.desc.map((d) => d.k)
const ROT = new Float32Array(NV * 9)     // l'inverse de l'orientation de chaque volume
const BOULE = new Float32Array(NV * 4)   // la boule qui l'entoure
function preparer(): void {
  for (let i = 0; i < NV; i++) {
    const o = i * 10
    if (K[i] === 'c') {
      BOULE[i * 4] = (D[o] + D[o + 3]) / 2
      BOULE[i * 4 + 1] = (D[o + 1] + D[o + 4]) / 2
      BOULE[i * 4 + 2] = (D[o + 2] + D[o + 5]) / 2
      BOULE[i * 4 + 3] = Math.hypot(D[o + 3] - D[o], D[o + 4] - D[o + 1], D[o + 5] - D[o + 2]) / 2 + D[o + 6]
      continue
    }
    const x = -D[o + 3], y = -D[o + 4], z = -D[o + 5], w = D[o + 6]
    const r = i * 9
    ROT[r] = 1 - 2 * (y * y + z * z); ROT[r + 1] = 2 * (x * y - z * w); ROT[r + 2] = 2 * (x * z + y * w)
    ROT[r + 3] = 2 * (x * y + z * w); ROT[r + 4] = 1 - 2 * (x * x + z * z); ROT[r + 5] = 2 * (y * z - x * w)
    ROT[r + 6] = 2 * (x * z - y * w); ROT[r + 7] = 2 * (y * z + x * w); ROT[r + 8] = 1 - 2 * (x * x + y * y)
    BOULE[i * 4] = D[o]
    BOULE[i * 4 + 1] = D[o + 1]
    BOULE[i * 4 + 2] = D[o + 2]
    BOULE[i * 4 + 3] = K[i] === 'e' ? Math.max(D[o + 7], D[o + 8], D[o + 9]) : Math.hypot(D[o + 7], D[o + 8], D[o + 9])
  }
}
/** Distance signée d'un point à un volume ; 1 si le point est hors de la boule qui l'entoure. */
function sdf(i: number, x: number, y: number, z: number): number {
  const q = i * 4
  const ex = x - BOULE[q], ey = y - BOULE[q + 1], ez = z - BOULE[q + 2]
  const R = BOULE[q + 3]
  if (ex * ex + ey * ey + ez * ez > R * R) return 1
  const o = i * 10
  if (K[i] === 'c') {
    const ax = D[o], ay = D[o + 1], az = D[o + 2]
    const bx = D[o + 3] - ax, by = D[o + 4] - ay, bz = D[o + 5] - az
    const l2 = bx * bx + by * by + bz * bz
    const t = l2 < 1e-12 ? 0 : Math.max(0, Math.min(1, ((x - ax) * bx + (y - ay) * by + (z - az) * bz) / l2))
    return Math.hypot(x - ax - bx * t, y - ay - by * t, z - az - bz * t) - D[o + 6]
  }
  const r = i * 9
  const lx = ROT[r] * ex + ROT[r + 1] * ey + ROT[r + 2] * ez
  const ly = ROT[r + 3] * ex + ROT[r + 4] * ey + ROT[r + 5] * ez
  const lz = ROT[r + 6] * ex + ROT[r + 7] * ey + ROT[r + 8] * ez
  const hx = D[o + 7], hy = D[o + 8], hz = D[o + 9]
  if (K[i] === 'e') {
    const k0 = Math.hypot(lx / hx, ly / hy, lz / hz)
    const k1 = Math.hypot(lx / (hx * hx), ly / (hy * hy), lz / (hz * hz))
    return k1 < 1e-9 ? -Math.min(hx, hy, hz) : (k0 * (k0 - 1)) / k1
  }
  const dx = Math.abs(lx) - hx, dy = Math.abs(ly) - hy, dz = Math.abs(lz) - hz
  return Math.hypot(Math.max(dx, 0), Math.max(dy, 0), Math.max(dz, 0)) + Math.min(Math.max(dx, dy, dz), 0)
}

// ─── Le passage image par image ────────────────────────────────────────────────────────────────
interface Suite { quoi: string; debut: number; fin: number; max: number; quand: number }
const ouvertes = new Map<string, Suite>()
const finies: Suite[] = []
const SEUIL = 0.003
function note(quoi: string, f: number, d: number): void {
  const s = ouvertes.get(quoi)
  if (s && s.fin >= f - 1) {
    s.fin = f
    if (d > s.max) { s.max = d; s.quand = f }
  } else {
    if (s) finies.push(s)
    ouvertes.set(quoi, { quoi, debut: f, fin: f, max: d, quand: f })
  }
}
const bin = new Float32Array(N * NV * 10)
const images: unknown[] = []
const W = new Float32Array(NP * 3)
// La peau telle qu'elle est rangée dans le modèle (les os sont attachés à une peau sans décalage).
const PA = Float32Array.from(pos.array as ArrayLike<number>)
const IA = Uint16Array.from(sIdx.array as ArrayLike<number>)
const WA = Float32Array.from(sW.array as ArrayLike<number>)
if (sW.normalized) for (let i = 0; i < WA.length; i++) WA[i] /= (sW.array as Uint8Array | Uint16Array).BYTES_PER_ELEMENT === 1 ? 255 : 65535
const repos = new Map<number, number>()
const pied0: Record<string, Vector3> = {}
let glisse = 0
let pirePrise = 0
let pireTendu = 0
const tmp = new Vector3()
const cheville = { L: fiche.pieds.L.os[2], R: fiche.pieds.R.os[2] }
for (let f = 0; f < N; f++) {
  const e = scene.poser(f / FPS)
  b.racine.updateMatrixWorld(true)
  b.peau.skeleton.update()
  releve.ecrire(D)
  bin.set(D, f * NV * 10)
  // ce que le contrôle commun attend : prises, pieds, bras
  const pieds = (['L', 'R'] as const).map((c) => {
    const p = tmp.setFromMatrixPosition(b.os[cheville[c]].matrixWorld).clone()
    p.y -= 0.05
    pied0[c] ??= p.clone()
    glisse = Math.max(glisse, Math.hypot(p.x - pied0[c].x, p.z - pied0[c].z))
    return { acteur: 'barnabe', pied: c, pos: p.toArray(), pose: true, tendu: c === 'L' ? b.manque.piedL : b.manque.piedR }
  })
  pireTendu = Math.max(pireTendu, b.manque.L, b.manque.R, b.manque.piedL, b.manque.piedR)
  const prises = e.tenu ? [{ acteur: 'barnabe', main: essai.barnabe.main, objet: 'pomme', paume: e.paume.toArray(), point: e.prise.toArray(), tenu: true }] : []
  if (e.tenu) pirePrise = Math.max(pirePrise, e.paume.distanceTo(e.prise))
  images.push({ prises, pieds, bras: [{ L: b.manque.L, R: b.manque.R }] })
  // la peau, point par point
  preparer()
  const B = b.peau.skeleton.boneMatrices!
  for (let i = 0; i < NP; i++) {
    const px = PA[i * 3], py = PA[i * 3 + 1], pz = PA[i * 3 + 2]
    let x = 0, y = 0, z = 0
    for (let k = 0; k < 4; k++) {
      const w = WA[i * 4 + k]
      if (w === 0) continue
      const o = IA[i * 4 + k] * 16
      x += w * (B[o] * px + B[o + 4] * py + B[o + 8] * pz + B[o + 12])
      y += w * (B[o + 1] * px + B[o + 5] * py + B[o + 9] * pz + B[o + 13])
      z += w * (B[o + 2] * px + B[o + 6] * py + B[o + 10] * pz + B[o + 14])
    }
    W[i * 3] = x
    W[i * 3 + 1] = y
    W[i * 3 + 2] = z
  }
  // 2a. la peau contre la table, la pomme et le sol
  let table = 0, pom = 0, sol = 0
  let ouT = '', ouP = ''
  for (let i = 0; i < NP; i++) {
    const x = W[i * 3], y = W[i * 3 + 1], z = W[i * 3 + 2]
    if (-y > sol) sol = -y
    if (y < 0.62 && y > 0.4) for (const j of tableV) { const d = -sdf(j, x, y, z); if (d > table) { table = d; ouT = partie[i] } }
    const d = -sdf(pommeV, x, y, z)
    if (d > pom) { pom = d; ouP = partie[i] }
  }
  if (table > SEUIL) note(`peau (${ouT}) × table`, f, table)
  if (pom > SEUIL) note(`peau (${ouP}) × pomme${e.tenu ? ' tenue' : ''}`, f, pom)
  if (sol > SEUIL) note('peau × sol', f, sol)
  // 2b. la peau des parties qui bougent contre les autres parties du corps
  const pire = new Map<string, number>()
  for (const i of mobiles) {
    const x = W[i * 3], y = W[i * 3 + 1], z = W[i * 3 + 2]
    for (const j of corpsV) {
      let d = -sdf(j, x, y, z)
      if (d <= 0) continue
      if (VOIS[PI[i] * NV + j]) continue
      const key = i * NV + j
      if (f === 0) { repos.set(key, d); continue }
      d -= repos.get(key) ?? 0
      if (d > SEUIL) {
        const quoi = `peau (${partie[i]}) × ${idV[j].split('.').slice(1).join('.')}`
        if (d > (pire.get(quoi) ?? 0)) pire.set(quoi, d)
      }
    }
  }
  for (const [quoi, d] of pire) note(quoi, f, d)
}
for (const s of ouvertes.values()) finies.push(s)
writeFileSync(`${dir}/releve.bin`, Buffer.from(bin.buffer))
writeFileSync(`${dir}/releve.json`, JSON.stringify({ piste: 'pipeline 3D (un maillage à squelette)', duree: scene.duree, volumes: releve.desc, fps: FPS, n: N, largeur: 10, images }))

// ─── Le compte rendu ───────────────────────────────────────────────────────────────────────────
const cm = (x: number) => (x * 100).toFixed(1) + ' cm'
console.log(`Scène rejouée : ${N} images, ${NP} points de peau, ${NV} volumes (${((performance.now() - t0) / 1000).toFixed(1)} s de calcul, sans navigateur).`)
console.log(`Décidé par la scène : penché à ${Math.round(scene.choix.penche * 100)} %, bras déplié à ${Math.round(scene.choix.portee * 100)} %, doigts fermés à ${scene.choix.fermeture.doigts.map((g) => Math.round(g * 100)).join(', ')} %, pouce à ${Math.round(scene.choix.fermeture.pouce * 100)} %.`)
console.log('\n── 1. Les volumes, jugés par le contrôle commun du banc d\'essai ──')
try {
  process.stdout.write(execFileSync('node', [ici('../../banc-essai/outils/controle.cjs').pathname, dir, ...(DETAIL ? ['--detail'] : [])], { encoding: 'utf8' }))
} catch (err) {
  process.stdout.write((err as { stdout?: string }).stdout ?? String(err))
}
console.log('\n── 2. La peau, point par point (plus de 3 mm, même une seule image) ──')
const groupes = new Map<string, { quoi: string; fois: number; duree: number; max: number; quand: number }>()
for (const s of finies) {
  const g = groupes.get(s.quoi) ?? { quoi: s.quoi, fois: 0, duree: 0, max: 0, quand: 0 }
  g.fois++
  g.duree += (s.fin - s.debut + 1) / FPS
  if (s.max > g.max) { g.max = s.max; g.quand = s.quand / FPS }
  groupes.set(s.quoi, g)
}
const liste = [...groupes.values()].sort((x, y) => y.max - x.max)
console.log(`${finies.length} traversées en ${liste.length} endroits.`)
for (const g of liste.slice(0, DETAIL ? 200 : 14)) console.log(`  ${cm(g.max).padStart(8)}  ${g.duree.toFixed(2).padStart(5)} s  ${g.quoi}  (le pire à ${g.quand.toFixed(2)} s)`)
console.log(`Paume sur la prise : écart le plus grand ${cm(pirePrise)}. Pied posé qui glisse : ${cm(glisse)}. Main ou pied hors de portée : ${cm(pireTendu)}.`)
const rapportVolumes = JSON.parse(readFileSync(`${dir}/rapport.json`, 'utf8'))
const bilan = { images: N, points: NP, traversees: finies.length, endroits: liste, prise: pirePrise, glisse, horsPortee: pireTendu, choix: scene.choix, volumes: { figes: rapportVolumes.traversees?.longues, endroitsFiges: rapportVolumes.traversees?.endroits, stricts: rapportVolumes.strict?.traversees, endroitsStricts: rapportVolumes.strict?.endroits } }
writeFileSync(`${dir}/rapport-peau.json`, JSON.stringify(bilan, null, 1))
// Le dernier contrôle est rangé à côté de la scène : la page l'affiche tel quel.
if (process.argv.includes('--ecrire')) writeFileSync(ici('../scene/controle.json'), JSON.stringify({ ...bilan, endroits: bilan.endroits.map((g) => ({ quoi: g.quoi, max: g.max, duree: g.duree, quand: g.quand })), saut: rapportVolumes.saut?.d, priseVolumes: rapportVolumes.prises?.pire, secondes: Math.round((performance.now() - t0) / 100) / 10 }, null, 1) + '\n')

