// Ôter ce qu'on a sur la tête (un objet du vestiaire) et le ranger dans sa sacoche, avant d'être coiffé d'autre chose
// (Jérémie, 26/12 : « il faudrait d'abord lui enlever avant de mettre la casquette de facteur »). Rien de propre à un
// objet : la pièce portée est figée là où elle est, donc sans saut, et ses mesures disent où les mains la prennent.
// La page appelle `image(dt)` après vivre(), et `annuler()` si la scène est interrompue.
import { Box3, BufferAttribute, BufferGeometry, Matrix4, Mesh, Quaternion, Vector3, type MeshStandardMaterial, type Object3D, type SkinnedMesh } from 'three'
import { mainAuCote } from './deux-mains'
import type { Cote, Personnage } from './personnage'

/** Plus petit que cela (mètres du monde) : un nœud, une fleur, une barrette se prennent d'une seule main. */
const PETIT = 0.09
interface Etape { duree: number; de: Vector3; vers: () => Vector3; qDe: Quaternion; q: () => Quaternion; taille: [number, number]; avance: number; t: number; fini?: boolean; tenir: () => void }

/** Ce qu'il porte sur la tête (null : rien). */
export const surSaTete = (b: Personnage): string | null => [...b.pieces.values()].find((p) => p.fiche.emplacement === 'tete')?.fiche.id ?? null

/** Une pièce portée, seule, exactement là où elle est : son milieu est l'origine, ses axes ceux de la tête. */
function figer(b: Personnage, peau: SkinnedMesh): Mesh {
  b.racine.updateMatrixWorld(true)
  peau.skeleton.update()
  const q = b.racine.getWorldQuaternion(new Quaternion()).multiply(b.tour('head')), inverse = q.clone().invert()
  const p0 = peau.geometry.getAttribute('position'), n0 = peau.geometry.getAttribute('normal'), os = peau.geometry.getAttribute('skinIndex')
  const pos = new Float32Array(p0.count * 3), nor = new Float32Array(p0.count * 3), v = new Vector3()
  const tours = peau.skeleton.bones.map((o, i) => new Matrix4().multiplyMatrices(o.matrixWorld, peau.skeleton.boneInverses[i]).multiply(peau.bindMatrix))
  for (let i = 0; i < p0.count; i++) {
    peau.localToWorld(peau.getVertexPosition(i, v)).applyQuaternion(inverse).toArray(pos, i * 3)
    if (n0) v.fromBufferAttribute(n0, i).transformDirection(tours[os.getX(i)]).applyQuaternion(inverse).toArray(nor, i * 3)
  }
  const geo = new BufferGeometry()
  geo.setAttribute('position', new BufferAttribute(pos, 3))
  if (n0) geo.setAttribute('normal', new BufferAttribute(nor, 3))
  const uv = peau.geometry.getAttribute('uv')
  if (uv) geo.setAttribute('uv', uv)
  if (peau.geometry.index) geo.setIndex(peau.geometry.index)
  const milieu = new Box3().setFromBufferAttribute(geo.getAttribute('position') as BufferAttribute).getCenter(new Vector3())
  geo.translate(-milieu.x, -milieu.y, -milieu.z)
  geo.computeBoundingBox()
  const m = new Mesh(geo, peau.material as MeshStandardMaterial)
  m.castShadow = m.receiveShadow = true
  m.position.copy(milieu.applyQuaternion(q))
  m.quaternion.copy(q)
  return m
}

/** De la tête aux mains, il passe devant le visage : le chemin s'écarte d'autant (en mètres), sinon il traverse le front et le bec. */
const DEVANT_LE_VISAGE = 0.24

export class OterChapeau {
  private m: Mesh | null = null
  private id: string | null = null
  private etape: Etape | null = null
  private readonly mains = new Map<Cote, { k: number; cible: number }>()
  /** Le bord, là où les mains le prennent : son rayon et sa hauteur sous le milieu. */
  private rayon = 0
  private bord = 0

  constructor(private readonly b: Personnage, private readonly monde: Object3D) {}

  /**
   * Il l'ôte et le range dans sa sacoche ; rien ne se passe s'il n'a rien sur la tête. `devant` : où il le regarde un
   * instant ; `suite()` lève si la scène est interrompue.
   */
  async oter(devant: () => Vector3, attendre: (s: number) => Promise<void>, suite: () => void): Promise<void> {
    const id = surSaTete(this.b)
    if (!id) return
    const b = this.b, axe = () => new Vector3(0, 1, 0).applyQuaternion(this.surTete())
    this.id = id
    this.m = figer(b, b.pieces.get(id)!.peau)
    const boite = this.m.geometry.boundingBox!, haut = boite.max.y - boite.min.y, a = this.m.geometry.getAttribute('position')
    this.bord = boite.min.y + haut * 0.2
    let min = Infinity, max = -Infinity
    for (let i = 0; i < a.count; i++) if (a.getY(i) < boite.min.y + haut * 0.35) { min = Math.min(min, a.getX(i)); max = Math.max(max, a.getX(i)) }
    this.rayon = (max - min) / 2
    const petit = Math.max(max - min, haut) < PETIT * 2
    const cote: Cote = b.duMonde(this.m.position.clone()).x >= 0 ? 'L' : 'R'
    for (const c of petit ? [cote] : (['L', 'R'] as const)) this.mains.set(c, { k: 0, cible: 1 })
    // Figé, il prend la place de celui qui est porté, au même endroit ; celui-ci, caché, tient encore les aigrettes couchées.
    const porteIci = b.pieces.get(id)!.peau
    porteIci.visible = false
    this.monde.add(this.m)
    const depart = b.duMonde(this.m.position.clone()).sub(b.position('head')).applyQuaternion(b.tour('head').invert())
    const porte = () => b.versMonde(depart.clone().applyQuaternion(b.tour('head')).add(b.position('head')))
    await this.aller(porte, 0.45)
    suite()
    // Droit au-dessus de la tête d'abord, puis devant lui, puis dans la sacoche, où il disparaît en y entrant.
    await this.aller(() => porte().addScaledVector(axe(), Math.max(0.12, haut * 0.55)), 0.45)
    suite()
    b.retirer(id)
    porteIci.visible = true
    await this.aller(devant, 0.6, () => b.racine.getWorldQuaternion(new Quaternion()), 1, DEVANT_LE_VISAGE)
    suite()
    await attendre(0.35)
    suite()
    if (this.mains.size > 1) this.mains.get('R')!.cible = 0
    await this.aller(() => this.sacoche(), 0.6, () => b.racine.getWorldQuaternion(new Quaternion()), 0.12)
    suite()
    this.m.removeFromParent()
    for (const x of this.mains.values()) x.cible = 0
    await attendre(0.35)
    suite()
    this.m = null
    this.mains.clear()
  }

  /** Après vivre() : l'objet suit son chemin, les mains vont à lui. */
  image(dt: number): void {
    const m = this.m, e = this.etape
    if (!m) return
    if (e) {
      e.t += dt
      const u = Math.min(1, e.t / e.duree), s = u * u * (3 - 2 * u)
      m.position.lerpVectors(e.de, e.vers(), s)
      if (e.avance) m.position.addScaledVector(new Vector3(0, 0, 1).applyQuaternion(this.b.racine.getWorldQuaternion(new Quaternion())), e.avance * Math.sin(Math.PI * s))
      m.quaternion.slerpQuaternions(e.qDe, e.q(), s)
      m.scale.setScalar(e.taille[0] + (e.taille[1] - e.taille[0]) * u ** 3)
      if (u >= 1 && !e.fini) { e.fini = true; e.tenir() }
    }
    m.updateMatrixWorld(true)
    const prise = m.localToWorld(new Vector3(0, this.bord, 0))
    for (const [c, x] of this.mains) {
      x.k += Math.sign(x.cible - x.k) * Math.min(Math.abs(x.cible - x.k), dt / 0.35)
      mainAuCote(this.b, c, prise, this.rayon * m.scale.x, x.k)
    }
  }

  /** Interrompu ou nouvelle partie : il a de nouveau son objet sur la tête. */
  annuler(): void {
    this.m?.removeFromParent()
    this.m = this.etape = null
    this.mains.clear()
    if (this.id) {
      const p = this.b.pieces.get(this.id)
      if (p) p.peau.visible = true
      else this.b.remettre(this.id)
    }
    this.id = null
  }

  private surTete(): Quaternion { return this.b.racine.getWorldQuaternion(new Quaternion()).multiply(this.b.tour('head')) }
  private sacoche(): Vector3 {
    const s = this.b.volumes.find((v) => v.piece === 'sacoche')
    return s ? this.b.versMonde(this.b.pointPorte(s.v.os, new Vector3(...s.v.c!))) : this.b.versMonde(this.b.position('hips'))
  }
  private aller(vers: () => Vector3, duree: number, q = () => this.surTete(), taille = 1, avance = 0): Promise<void> {
    const m = this.m!
    return new Promise((tenir) => { this.etape = { duree, de: m.position.clone(), vers, qDe: m.quaternion.clone(), q, taille: [m.scale.x, taille], avance, t: 0, tenir } })
  }
}
