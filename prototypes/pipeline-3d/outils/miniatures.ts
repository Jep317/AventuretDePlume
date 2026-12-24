// Les miniatures de l'île vue de loin (22/12, Jérémie : « même dessin et bonne position ») : chaque bâtiment de l'île
// en petit vient du VRAI modèle de son lieu (modele/objets), jamais d'un second dessin : si la poste change, on
// relance l'outil et sa miniature change avec elle. Vu de 30 à 80 m, un modèle de 3 000 triangles et son image de
// 1024 × 1024 ne servent à rien : on lit la couleur de l'image à chaque point, on la garde AU POINT (plus d'image),
// et on simplifie la forme (meshoptimizer, qui tient compte des couleurs : les fenêtres et les volets restent).
// Usage : npx tsx outils/miniatures.ts → modele/ile/miniatures.glb (une forme par objet, à son nom), et
// modele/ile/decors.glb : tous les objets posés dehors par les fichiers de décor (scene/*.decor.json), pour la carte à
// survoler (src/survol.ts), avec leurs accroches. `npx tsx outils/miniatures.ts decors` ne refait que le second.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { Document, NodeIO } from '@gltf-transform/core'
import { MeshoptSimplifier } from 'meshoptimizer'
import sharp from 'sharp'
import { DECORS, EN_PLUS, montreEnVrai, type EntreeDecor } from '../src/survol-lieux'

/** Les objets et le nombre de triangles à garder. */
const OBJETS: Record<string, number> = {
  place_poste: 900, place_auberge: 700, place_maison: 550, boulangerie: 800, place_fontaine: 250,
  rue_maison_a: 550, rue_maison_b: 550, rue_maison_c: 600, train_gare: 700, gare_tour: 350,
  quai: 500, quai_rive: 600, quai_cabane: 116, quai_barque: 180, quai_phare: 450, ponton_jetee: 350,
  moulin: 800, moulin_roue: 350, pont: 600, pont_casse: 250, hutte: 450, hutte_barrage: 450,
  halte_quai: 200, halte_abri: 144, halte_lanterne: 700, halte_observatoire: 600, alpage_ferme: 800,
  grottes_bouche: 900, murmures_cabane: 800, plage_debarcadere: 250, train_loco: 450, train_wagon: 250, voie_pont: 900, halte_pont: 1100,
}
/** Côté le plus long d'un triangle avant de lire les couleurs (m) : plus petit qu'un point d'écran à 30 m. */
const MAILLE = 0.22
/** Un grand sol plat (ou un quai qui porte des maisons, un pont dont l'arche doit rester ronde) garde plus de triangles : sinon il se bosselle et les maisons fondent. */
const PLAT = /_sol$|^ponton_quai$|^(voie|halte)_pont$/

/** Ce qui n'entre pas dans la miniature : l'eau dessinée sous le quai (l'île a la sienne) ; tout triangle
 *  entièrement sous cette hauteur est laissé. */
const SANS_EAU: Record<string, number> = { quai: -0.2, quai_rive: -0.2 }

const io = new NodeIO()
await MeshoptSimplifier.ready
const lineaire = (v: number) => { const c = v / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4 }

async function fabriquer(objets: Record<string, number>, fichier: string, scene_: string): Promise<void> {
  const sortie = new Document()
  const tampon = sortie.createBuffer()
  const scene = sortie.createScene(scene_)
  const matiere = sortie.createMaterial('miniature').setRoughnessFactor(0.9).setMetallicFactor(0)
  for (const [nom, cible] of Object.entries(objets)) {
    const doc = await io.read(`modele/objets/${nom}.glb`)
    const { data, info } = await sharp(`modele/objets/${nom}.png`).removeAlpha().raw().toBuffer({ resolveWithObject: true })
    const lire = (u: number, v: number): [number, number, number] => {
      // une moyenne sur 3 × 3 points de l'image : un détail plus fin ne se verrait pas
      const s = [0, 0, 0]
      const x0 = Math.min(info.width - 2, Math.max(1, Math.floor(u * info.width))), y0 = Math.min(info.height - 2, Math.max(1, Math.floor(v * info.height)))
      for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) for (let k = 0; k < 3; k++) s[k] += lineaire(data[((y0 + j) * info.width + x0 + i) * 3 + k]) / 9
      return s as [number, number, number]
    }
    const points: number[] = [], couleurs: number[] = [], index: number[] = []
    const connus = new Map<string, number>()
    const point = (p: number[], c: number[]): number => {
      const cle = [...p.map((v) => Math.round(v * 500)), ...c.map((v) => Math.round(Math.sqrt(v) * 14))].join()
      let i = connus.get(cle)
      if (i === undefined) { connus.set(cle, (i = points.length / 3)); points.push(...p); couleurs.push(...c) }
      return i
    }
    type S = { p: number[]; uv: number[] }
    const milieu = (a: S, b: S): S => ({ p: a.p.map((v, i) => (v + b.p[i]) / 2), uv: a.uv.map((v, i) => (v + b.uv[i]) / 2) })
    const cote = (a: S, b: S) => Math.hypot(a.p[0] - b.p[0], a.p[1] - b.p[1], a.p[2] - b.p[2])
    const tri = (a: S, b: S, c: S): void => {
      const l = [cote(a, b), cote(b, c), cote(c, a)], m = Math.max(...l)
      if (m > MAILLE) {                       // on coupe le côté le plus long en deux
        if (m === l[0]) { const d = milieu(a, b); tri(a, d, c); tri(d, b, c) }
        else if (m === l[1]) { const d = milieu(b, c); tri(a, b, d); tri(a, d, c) }
        else { const d = milieu(c, a); tri(a, b, d); tri(d, b, c) }
        return
      }
      // la couleur se lit un peu en dedans du triangle : au bord, elle bave du morceau voisin de l'image
      const g = [0, 1].map((k) => (a.uv[k] + b.uv[k] + c.uv[k]) / 3)
      const ids = [a, b, c].map((s) => point(s.p, lire(s.uv[0] * 0.7 + g[0] * 0.3, s.uv[1] * 0.7 + g[1] * 0.3)))
      if (new Set(ids).size === 3) index.push(...ids)
    }
    for (const n of doc.getRoot().listNodes()) {
      const mesh = n.getMesh()
      if (!mesh) continue
      const M = n.getWorldMatrix()
      for (const pr of mesh.listPrimitives()) {
        const P = pr.getAttribute('POSITION')!, U = pr.getAttribute('TEXCOORD_0')!, I = pr.getIndices()
        const s = (k: number): S => {
          const i = I ? I.getScalar(k) : k, p = P.getElement(i, [0, 0, 0])
          return { p: [0, 1, 2].map((r) => M[r] * p[0] + M[4 + r] * p[1] + M[8 + r] * p[2] + M[12 + r]), uv: U.getElement(i, [0, 0]) }
        }
        const n3 = (I ?? P).getCount()
        for (let k = 0; k < n3; k += 3) {
          const [a, b, c] = [s(k), s(k + 1), s(k + 2)]
          if (Math.max(a.p[1], b.p[1], c.p[1]) < (SANS_EAU[nom] ?? -Infinity)) continue
          tri(a, b, c)
        }
      }
    }
    if (!index.length) { console.log(`${nom} : rien à garder à cette échelle`); continue }
    const pos = new Float32Array(points), col = new Float32Array(couleurs)
    const [garde, erreur] = MeshoptSimplifier.simplifyWithAttributes(new Uint32Array(index), pos, 3, col, 3, [0.6, 0.6, 0.6], null, Math.min(cible * 3, index.length), PLAT.test(nom) ? 0.02 : 0.2, ['Permissive'])   // (un sol plat ne garde que ses couleurs : écart plus serré)
    // on ne garde que les points qui servent encore
    const neuf = new Map<number, number>(), p2: number[] = [], c2: number[] = []
    const ix = Array.from(garde, (i) => {
      let j = neuf.get(i)
      if (j === undefined) { neuf.set(i, (j = p2.length / 3)); p2.push(...pos.subarray(i * 3, i * 3 + 3)); c2.push(...col.subarray(i * 3, i * 3 + 3)) }
      return j
    })
    const acc = (t: 'VEC3' | 'SCALAR', a: Float32Array | Uint16Array) => sortie.createAccessor().setType(t).setArray(a as Float32Array<ArrayBuffer>).setBuffer(tampon)
    const prim = sortie.createPrimitive().setMaterial(matiere).setIndices(acc('SCALAR', new Uint16Array(ix)))
      .setAttribute('POSITION', acc('VEC3', new Float32Array(p2))).setAttribute('COLOR_0', acc('VEC3', new Float32Array(c2)))
    const noeud = sortie.createNode(nom).setMesh(sortie.createMesh(nom).addPrimitive(prim))
    const accroches = (JSON.parse(readFileSync(`modele/objets/${nom}.json`, 'utf8')) as { accroches?: unknown[] }).accroches
    if (accroches?.length) noeud.setExtras({ accroches })
    scene.addChild(noeud)
    console.log(`${nom} : ${index.length / 3} → ${ix.length / 3} triangles (écart ${erreur.toFixed(3)})`)
  }
  mkdirSync('modele/ile', { recursive: true })
  const glb = await io.writeBinary(sortie)
  writeFileSync(fichier, glb)
  console.log(`${fichier} : ${Object.keys(objets).length} objets, ${Math.round(glb.length / 1024)} ko`)
}

/** Ce que les décors posent dehors : chaque objet une fois ; plus il est grand, plus on lui garde de triangles. */
function objetsDesDecors(): Record<string, number> {
  const o: Record<string, number> = {}
  for (const { fichiers } of DECORS) for (const f of fichiers) {
    if (!existsSync(`scene/${f}.json`)) continue
    const d = JSON.parse(readFileSync(`scene/${f}.json`, 'utf8')) as { decor?: EntreeDecor[]; meubles?: EntreeDecor[] }
    for (const e of [...(d.decor ?? []), ...(d.meubles ?? [])]) if (montreEnVrai(e) && existsSync(`modele/objets/${e.objet}.glb`)) o[e.objet] = 0
  }
  for (const e of Object.values(EN_PLUS).flat()) o[e.objet] = 0
  for (const nom of Object.keys(o)) {
    if (PLAT.test(nom)) { o[nom] = 2500; continue }
    if (nom === 'sommet_lanterne') { o[nom] = 4000; continue }          // une cage à barreaux sous un dôme : à 1 100, le toit fond
    const m = (JSON.parse(readFileSync(`modele/objets/${nom}.json`, 'utf8')) as { mesures: { triangles: number } }).mesures.triangles
    o[nom] = Math.round(Math.min(m, 160 + 0.22 * m, 1100))
  }
  return o
}
if (process.argv[2] !== 'decors') await fabriquer(OBJETS, 'modele/ile/miniatures.glb', 'ile')
await fabriquer(objetsDesDecors(), 'modele/ile/decors.glb', 'decors')
