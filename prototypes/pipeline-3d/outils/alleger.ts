// Allège un modèle de l'atelier pour la page (jamais pour le contrôle, qui lit le fichier fabriqué) :
// quantification (flottants → entiers 8 à 16 bits) puis compression Meshopt (EXT_meshopt_compression).
// Pas de `reorder` (l'ordre des points est gardé), pas de `prune` (il enlève la peau).
import { Logger, WebIO, type Document, type Primitive } from '@gltf-transform/core'
import { ALL_EXTENSIONS, EXTMeshoptCompression } from '@gltf-transform/extensions'
import { quantize, simplify, weld } from '@gltf-transform/functions'
import { MeshoptDecoder, MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer'

let io: Promise<WebIO> | undefined
const lecteur = () => (io ??= (async () => {
  await Promise.all([MeshoptDecoder.ready, MeshoptEncoder.ready, MeshoptSimplifier.ready])
  return new WebIO().setLogger(new Logger(Logger.Verbosity.WARN)).registerExtensions(ALL_EXTENSIONS).registerDependencies({
    'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder,
  })
})())

/** `lisse` : normales sur 12 bits au lieu de 8 (les grands corps ronds et unis montraient des facettes). */
export async function alleger(glb: Uint8Array, lisse = false): Promise<Uint8Array> {
  const lire = await lecteur()
  const doc = await lire.readBinary(glb)
  if (doc.getRoot().listAccessors().length === 0) return glb
  await doc.transform(quantize({
    pattern: lisse ? /^(POSITION|TEXCOORD|JOINTS|WEIGHTS|COLOR|NORMAL)(_\d+)?$/ : /^(POSITION|TEXCOORD|JOINTS|WEIGHTS|COLOR)(_\d+)?$/,
    quantizeNormal: lisse ? 12 : 10,
    patternTargets: /^(POSITION|TEXCOORD|JOINTS|WEIGHTS|COLOR|NORMAL|TANGENT)(_\d+)?$/,
  }))
  ajouterNiveaux(doc)
  doc.createExtension(EXTMeshoptCompression).setRequired(true)
    .setEncoderOptions({ method: lisse ? EXTMeshoptCompression.EncoderMethod.QUANTIZE : EXTMeshoptCompression.EncoderMethod.FILTER })
  return lire.writeBinary(doc)
}

/** L'écart de chaque niveau avec le modèle entier, en part de sa plus grande dimension (0,0025 : 3 mm pour Plume). */
export const NIVEAUX = [0.001, 0.0025, 0.006, 0.012]
/** Combien compte une normale qui tourne, à côté d'un point qui se déplace. */
const POIDS_NORMALE = 0.1

/**
 * Les niveaux de détail d'un personnage (24/12, le pont à 15 images par seconde au téléphone) : les MÊMES points, reliés
 * par moins de triangles. Ils ne pèsent donc que leurs listes de triangles, et la peau, les os, le visage restent les mêmes.
 * Ce qui compte dans l'écart : la place, la normale, l'image, et ce que chaque déformation du visage déplace (la bouche
 * garde ses points). Rangés dans un maillage « niveaux » que rien ne montre ; src/peaux.ts choisit.
 */
function ajouterNiveaux(doc: Document): void {
  const peaux = new Set(doc.getRoot().listNodes().filter((n) => n.getSkin()).flatMap((n) => n.getMesh()?.listPrimitives() ?? []))
  for (const p of peaux) {
    const indices = p.getIndices()
    if (!indices || indices.getCount() < 3 * 1500) continue
    const mesh = doc.createMesh('niveaux')
    for (const { liste, erreur } of niveauxDe(p)) {
      const grand = p.getAttribute('POSITION')!.getCount() > 65535
      mesh.addPrimitive(doc.createPrimitive().setAttribute('POSITION', p.getAttribute('POSITION')!).setExtras({ erreur })
        .setIndices(doc.createAccessor().setType('SCALAR').setArray(grand ? liste : new Uint16Array(liste)).setBuffer(indices.getBuffer())))
    }
  }
}

function niveauxDe(p: Primitive): { liste: Uint32Array; erreur: number }[] {
  const position = p.getAttribute('POSITION')!, normale = p.getAttribute('NORMAL'), uv = p.getAttribute('TEXCOORD_0')
  const formes = p.listTargets().map((t) => t.getAttribute('POSITION')).filter((a) => !!a)
  const n = position.getCount(), P = new Float32Array(n * 3), v: number[] = []
  const bas = [Infinity, Infinity, Infinity], haut = [-Infinity, -Infinity, -Infinity]
  for (let i = 0; i < n; i++) {
    position.getElement(i, v)
    for (let k = 0; k < 3; k++) { P[i * 3 + k] = v[k]; bas[k] = Math.min(bas[k], v[k]); haut[k] = Math.max(haut[k], v[k]) }
  }
  const etendue = Math.max(...haut.map((x, k) => x - bas[k]))
  const large = 5 + 3 * formes.length, A = new Float32Array(n * large)
  for (let i = 0; i < n; i++) {
    if (normale) { normale.getElement(i, v); A.set(v.slice(0, 3), i * large) }
    if (uv) { uv.getElement(i, v); A.set(v.slice(0, 2), i * large + 3) }
    formes.forEach((f, j) => { f.getElement(i, v); for (let k = 0; k < 3; k++) A[i * large + 5 + 3 * j + k] = v[k] / etendue })
  }
  let liste = new Uint32Array(p.getIndices()!.getArray()!)
  // Ce que mesure, sur le corps, toute la largeur de l'image : un décalage de l'image, où l'œil voit les contours, compte double.
  let aire = 0, aireUv = 0
  const a = new Float64Array(3), b = new Float64Array(3)
  for (let t = 0; t < liste.length; t += 3) {
    const [i, j, l] = [liste[t], liste[t + 1], liste[t + 2]], u = (x: number, k: number) => A[x * large + 3 + k]
    for (let k = 0; k < 3; k++) { a[k] = P[j * 3 + k] - P[i * 3 + k]; b[k] = P[l * 3 + k] - P[i * 3 + k] }
    aire += Math.hypot(a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0])
    aireUv += Math.abs((u(j, 0) - u(i, 0)) * (u(l, 1) - u(i, 1)) - (u(l, 0) - u(i, 0)) * (u(j, 1) - u(i, 1)))
  }
  const image = uv && aireUv > 1e-9 ? 2 * Math.sqrt(aire / aireUv) / etendue : 0, w = normale ? POIDS_NORMALE : 0
  const poids = [w, w, w, image, image, ...formes.flatMap(() => [1, 1, 1])]
  // Une arête vive (deux normales au même point) peut disparaître quand elle devient plus fine que l'écart ; une couture de
  // l'image (deux places dans l'image au même point) reste une couture, sinon une couleur coulerait dans une autre.
  const garde = new Uint8Array(n), lieux = new Map<string, number>()
  for (let i = 0; i < n; i++) {
    const cle = `${P[i * 3]},${P[i * 3 + 1]},${P[i * 3 + 2]}`, j = lieux.get(cle)
    if (j === undefined) { lieux.set(cle, i); continue }
    if (Math.abs(A[i * large + 3] - A[j * large + 3]) + Math.abs(A[i * large + 4] - A[j * large + 4]) > 1e-4) garde[i] = garde[j] = 2          // 2 : « protégé » (Meshopt)
  }
  const out: { liste: Uint32Array; erreur: number }[] = []
  // Toujours depuis le modèle entier : l'écart est alors celui avec lui. Un niveau qui n'enlève presque rien ne sert pas.
  let avant = liste.length
  for (const vise of NIVEAUX) {
    const [r, erreur] = MeshoptSimplifier.simplifyWithAttributes(liste, P, 3, A, large, poids, garde, 0, vise, ['Permissive', 'Prune'])
    if (r.length > 0.85 * avant || !r.length) continue
    out.push({ liste: new Uint32Array(r), erreur: Math.max(erreur, vise) })
    avant = r.length
  }
  return out
}

/** Triangles gardés par un personnage de foule (`?leger`, src/foule.ts), et la largeur de son image. */
export const TRIANGLES_FOULE = 8000, IMAGE_FOULE = 1024

/** Un personnage de foule : la même peau, le même squelette, les mêmes mouvements et la même fiche, avec moins de
 *  triangles ; puis allégé comme les autres. Les points d'avant, que plus rien ne lit, sont retirés ici un par un
 *  (`prune` enlèverait aussi la peau). */
export async function legerDeFoule(glb: Uint8Array, triangles = TRIANGLES_FOULE): Promise<Uint8Array> {
  const lire = await lecteur()
  const doc = await lire.readBinary(glb)
  const total = doc.getRoot().listMeshes().flatMap((m) => m.listPrimitives()).reduce((n, p) => n + (p.getIndices()?.getCount() ?? 0) / 3, 0)
  if (total > triangles) await doc.transform(weld(), simplify({ simplifier: MeshoptSimplifier, ratio: triangles / total, error: 0.01 }))
  for (const a of doc.getRoot().listAccessors()) if (a.listParents().every((x) => x === doc.getRoot())) a.dispose()
  return alleger(await lire.writeBinary(doc))
}

/** Relit un modèle allégé en flottants (pour comparer au fichier fabriqué). */
export async function relire(glb: Uint8Array) {
  return (await lecteur()).readBinary(glb)
}
