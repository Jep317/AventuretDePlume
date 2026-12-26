// Un personnage fabriqué par l'atelier (atelier/fabriquer.py), tel que le jeu s'en sert.
//
// Ce fichier ne dessine rien et ne connaît aucun personnage en particulier : il lit un modèle
// (glTF) et sa fiche, puis offre ce dont un tableau a besoin.
//   - Les mouvements du corps viennent du modèle (la bibliothèque de l'atelier) : `mouvoir`.
//   - Les contacts sont posés ici, au moment de jouer : une main ou un pied est amené sur un
//     point par cinématique inverse, les doigts se ferment autour de leurs charnières.
//   - Le visage : paupières, regard, sourcils, mâchoire, retouches de forme, expressions.
//   - Les pièces portées (vêtements en relief, accessoires) s'accrochent au squelette : `porter`.
// Rien ici ne dépend d'un écran : le contrôle sans navigateur s'en sert aussi.
import { lireNiveaux } from './peaux'
import { AnimationClip, Bone, BufferAttribute, Group, Interpolant, Matrix4, Object3D, Quaternion, Skeleton, SkinnedMesh, Vector3 } from 'three'
import { chargeur } from './chargeur'
import { vaA } from './heros'
import { FROLEMENT, profondeur, solidesProches, type Morceau, type Portee } from './solides'

export type V3 = [number, number, number]
export type Cote = 'L' | 'R'

export interface FicheVolume {
  id: string
  os: string
  partie: string
  genre: 'corps' | 'membre' | 'doigt' | 'souple' | 'objet' | 'meuble'
  k: 'e' | 'c' | 'b'
  couleur: number
  c?: V3
  r: V3 | number
  R?: number[]
  a?: V3
  b?: V3
  /** Boudin aplati : son vrai rayon, de combien il est aplati (0 à 1) et dans quel sens. */
  plein?: number
  plat?: number
  face?: V3
}
/** r : le rayon des formes ; rPeau : celui de la peau fondue, plus gros de 1 à 3 mm (mesuré par l'atelier). */
interface FicheDoigt { base: V3; dir: V3; axe: V3; len: [number, number]; r: number; rPeau?: number; os: [string, string] }
export interface FicheMain {
  os: string
  poignet: V3
  doigts: V3
  paume: V3
  travers: V3
  centre: V3
  demiEpaisseur: number
  chaine: FicheDoigt[]
  /** L'œuf de la paume : son centre et ses rayons le long de travers, doigts, paume. */
  forme?: { centre: V3; rayons: V3 }
  pouce: { base: V3; dir: V3; len: number; r: number; rPeau?: number; os: string }
}
export interface FicheSouple { nom: string; os: string[]; dir: V3; chutes: number[]; rayons: number[]; evite: string[]; parent: string; bout: number }
export interface Expression { paupieres?: number; rieurs?: number; fronce?: number; peine?: number; sourcils?: [number, number]; machoire?: number; retouches?: Record<string, number> }
type FicheOs = Record<string, { tete: V3; bout: V3; parent: string | null }>
export interface Fiche {
  id: string
  nom: string
  genre: 'personnage'
  images: Record<string, string>
  os: FicheOs
  charnieres: Record<string, { axe: V3; de: number; a: number }>
  mains: Record<Cote, FicheMain>
  bras: Record<Cote, { epaule: V3; coude: V3; poignet: V3; charniere: V3; os: [string, string, string] }>
  pieds: Record<Cote, { cheville: V3; hanche: V3; genou: V3; os: [string, string, string] }>
  yeux: Record<Cote, { centre: V3; regard: V3; pivot: V3; haut: V3; os: string; libre: number }>
  visage: { machoire?: { os: string }; sourcils?: { os: [string, string]; haut: number; penche: number; axe: Record<Cote, V3> } }
  expressions: Record<string, Expression>
  retouches: string[]
  ancres: Record<string, { os: string; centre?: V3; rayons?: V3; rayon?: number }>
  amplitudes: { os: string; axe: V3; de: number; a: number }[]
  cou: { lacet: number; haut: number; bas: number }
  /** La vitesse de ses syllabes quand il parle (1 par défaut) : à passer à Personnage.parole. */
  parole?: { rythme: number }
  souples: FicheSouple[]
  /** pieds 'libres' : ni la fabrique ni poserPieds ne les gardent au sol (nage) ; fond : le mouvement de fond sur lequel il se joue. */
  mouvements: { nom: string; genre: 'boucle' | 'pose' | 'geste'; duree: number; quoi: string; pieds?: 'libres'; fond?: string }[]
  volumes: FicheVolume[]
  brasAuRepos: number
  taille: number
  mesures: { points: number; triangles: number; os: number; image: [number, number]; formes: number; blender: string; glb: number; png: number; secondes: number }
  controle: { erreurs: string[]; avis: string[]; imageRemplie: number }
}
export interface FichePiece {
  id: string
  nom: string
  genre: 'piece'
  images: Record<string, string>
  pour: string
  emplacement: string
  osEnPlus: FicheOs
  souples: FicheSouple[]
  volumes: FicheVolume[]
  /** Un objet du vestiaire du jeu : ses couleurs (la première est `images['']`, les autres `images[couleur]`). */
  couleurs?: string[]
  /** Ce que la pièce recouvre et qui dépasserait : la peau des formes `prend` est ramenée sous celles de `dans` (ouvrage.py `tasser`). */
  tasse?: { prend: FicheVolume[]; dans: FicheVolume[]; marge: number }[]
  /** Les os que la pièce tient couchés (les aigrettes sous un chapeau) : ajouté à la pose, tant qu'elle est portée. */
  plie?: { os: string; axe: V3; angle: number }[]
  mesures: Fiche['mesures']
  controle: Fiche['controle']
}

/** Une couche de mouvement posée sur le repos : un geste à son instant t, ou une pose dosée par u (0 à 1). */
/** Les mouvements naturels du lot 2 (22/12) : le banc mouvements.html les éteint pour montrer « avant » ; `BUSTE=0` devant
 *  outils/controle.ts rejoue un tableau sans le buste qui accompagne, pour comparer. */
export const NATUREL = { buste: (globalThis as { process?: { env: Record<string, string | undefined> } }).process?.env.BUSTE !== '0', vol: true, demiTour: true }

export interface Couche { nom: string; t?: number; u?: number; poids?: number }

const v3 = (a: V3) => new Vector3(a[0], a[1], a[2])
const _m = new Matrix4()
const _q = new Quaternion()
const _q2 = new Quaternion()
const _v = new Vector3()
const _v2 = new Vector3()
const UN = new Quaternion()

/** Où est `p` par rapport à un volume de fiche : `k` < 1 dedans, et le point `vers` d'où il s'éloigne en grandissant. */
function dansVolume(v: FicheVolume, p: Vector3, vers: Vector3, grossir = 0): number {
  if (v.k === 'c') {
    const a = v3(v.a!), ab = v3(v.b!).sub(a)
    vers.copy(a).addScaledVector(ab, Math.min(1, Math.max(0, p.clone().sub(a).dot(ab) / ab.lengthSq())))
    return p.distanceTo(vers) / ((v.plein ?? (v.r as number)) + grossir)
  }
  const R = v.R!, r = v.r as V3
  vers.set(v.c![0], v.c![1], v.c![2])
  const d = p.clone().sub(vers)
  return Math.hypot((d.x * R[0] + d.y * R[3] + d.z * R[6]) / (r[0] + grossir), (d.x * R[1] + d.y * R[4] + d.z * R[7]) / (r[1] + grossir), (d.x * R[2] + d.y * R[5] + d.z * R[8]) / (r[2] + grossir))
}

/** Les sommets d'une pièce au repos, dans le repère du personnage (la peau allégée est quantifiée : l'échelle est dans l'os). */
function sommetsAuRepos(e: PiecePortee): Float32Array {
  const [nom, repos] = [...e.reposSource][0]
  const sq = e.peau.skeleton
  const m = new Matrix4().multiplyMatrices(repos, sq.boneInverses[sq.bones.findIndex((b) => b.name === nom)]).multiply(e.peau.bindMatrix)
  const pos = e.peau.geometry.getAttribute('position')
  const out = new Float32Array(pos.count * 3), p = new Vector3()
  for (let i = 0; i < pos.count; i++) p.fromBufferAttribute(pos, i).applyMatrix4(m).toArray(out, i * 3)
  return out
}

/** Le repère (x, y, z = x × y) d'une chaîne : sa charnière, son os. */
function repere(charniere: Vector3, le_long: Vector3, out: Quaternion): Quaternion {
  const z = _v.crossVectors(charniere, le_long).normalize()
  const x = _v2.crossVectors(le_long, z).normalize()
  return out.setFromRotationMatrix(_m.makeBasis(x, le_long, z))
}

/** Assis (Personnage.asseoir) : le bassin descend de `bassin`, les chevilles vont en `pieds` (repère du personnage). */
interface Assise { bassin: Vector3; pieds: Record<'L' | 'R', Vector3>; suivre: ('L' | 'R')[]; dos: number }

/** Deux os bout à bout (bras et avant-bras, cuisse et jambe), tels qu'ils sont au repos. */
interface Chaine {
  a: Bone
  b: Bone
  l1: number
  l2: number
  /** L'inverse du repère de chaque os au repos. */
  fa0: Quaternion
  fb0: Quaternion
}
type Piste = Pick<Interpolant, 'evaluate'>
interface Clip { duree: number; genre: string; libres: boolean; os: Map<string, { val: Piste; depart: Quaternion }>; bassin?: { val: Piste; depart: Vector3 }; pas?: (t: number) => Pas }

/** Où va chaque pied (par rapport à sa place de repos, repère du personnage) et de combien sa pointe baisse. */
export type Pas = Record<Cote, { ou: Vector3; pointe: number }>
/** Un mouvement que le personnage apprend dans la page (Personnage.apprendre) : à chaque image clé, `poser` met le corps en
 *  place à partir de la pose debout (ajouter, poserMain, fermer, decalerBassin, emprunter…) et rend ses pieds s'ils bougent.
 *  Une boucle finit sur la même pose que son début ; un geste et une pose partent de la pose debout. */
export interface Appris { nom: string; genre: 'boucle' | 'pose' | 'geste'; duree: number; images: [number, (b: Personnage) => Partial<Pas> | void][] }
interface Volume { v: FicheVolume; os: Bone; local: Matrix4; a: Vector3; b: Vector3; f?: Vector3; piece?: string }

interface PiecePortee { peau: SkinnedMesh; fiche: FichePiece; os: Bone[]; parents: Bone[]; reposSource: Map<string, Matrix4>; dehors?: Float32Array }

/** Une main posée sur un objet : la fermeture de chaque doigt et du pouce (0 ouvert, 1 fermé). */
export interface Fermeture { doigts: number[]; pouce: number }

/** Une pièce portée, lue de ses fichiers : à donner à `Personnage.porter`. */
export class Piece {
  constructor(readonly scene: Group, readonly fiche: FichePiece) {}

  static async lire(glb: ArrayBuffer, fiche: FichePiece): Promise<Piece> {
    const gltf = await chargeur().parseAsync(glb, '')
    await lireNiveaux(gltf)
    return new Piece(gltf.scene, fiche)
  }
}

/** La part du chemin de la main que fait l'épaule, et le plus que le buste tourne pour ça (radians). */
const PART_BUSTE = 0.2, TOUR_BUSTE = 0.22, TETE_DROITE = 0.6, PENCHE_BUSTE = 0.5

export class Personnage {
  /** À placer dans la scène : sa position et son orientation sont celles du personnage. */
  readonly racine = new Group()
  readonly peau: SkinnedMesh
  readonly os: Record<string, Bone> = {}
  readonly fiche: Fiche
  readonly id: string
  /** L'orientation de chaque os au repos, dans le repère du personnage. */
  private readonly repos: Record<string, Quaternion> = {}
  private readonly reposLocal: Record<string, Quaternion> = {}
  private readonly reposParent: Record<string, Quaternion> = {}
  private readonly reposPos: Record<string, Vector3> = {}
  private readonly clips = new Map<string, Clip>()
  private readonly pistes: { os: Bone; nom: string }[] = []
  private readonly bassinBase: Vector3
  /** Des sommets de la peau au repos vers le repère du personnage (la peau allégée est quantifiée : l'échelle est dans l'os). */
  readonly peauAuRepos: Matrix4
  /** La peau telle que fabriquée, gardée dès qu'une pièce en tasse une partie. */
  private peauNue: Float32Array | null = null
  private readonly bras: Record<Cote, Chaine>
  private readonly jambes: Record<Cote, Chaine>
  private readonly mainRepos: Record<Cote, Quaternion> = { L: new Quaternion(), R: new Quaternion() }
  readonly longueurBras: number
  /** Ce qui a manqué de portée au dernier appel (0 : la cible était atteinte). */
  manque = { L: 0, R: 0, piedL: 0, piedR: 0 }
  /** Les volumes de contrôle : les formes d'origine, accrochées chacune à son os (pièces portées comprises). */
  readonly volumes: Volume[] = []
  /** Les pièces portées en ce moment. */
  readonly pieces = new Map<string, PiecePortee>()
  /** Les pièces retirées, gardées pour être remises. */
  readonly rangees = new Map<string, PiecePortee>()
  /** Les chapeaux écartés par un autre : ils reviennent quand celui-ci est retiré. */
  private readonly ecartees = new Map<string, string>()
  private souples: (FicheSouple & { ignore: boolean[][]; epais: number[] })[] = []
  /** Assis (Personnage.asseoir) : null s'il est debout. */
  assise: Assise | null = null
  /** Le mouvement du moment laisse les pieds libres (nage) : poserPieds() ne les remet pas au sol. */
  piedsLibres = false
  /** Où le mouvement du moment met les pieds (la danse, un pied qui bat la mesure) : poserPieds() les y pose. */
  private pasDuGeste: Pas | null = null

  constructor(scene: Group, clips: AnimationClip[], fiche: Fiche) {
    this.fiche = fiche
    this.id = fiche.id
    this.racine.name = 'perso:' + fiche.id
    this.racine.userData.sonde = { nom: fiche.id, genre: 'perso' }          // src/sonde.ts
    this.racine.userData.personnage = () => this                              // src/ecart.ts (une fonction : une copie de la racine ne la garde pas)
    this.racine.add(scene)
    scene.updateMatrixWorld(true)
    let peau: SkinnedMesh | undefined
    scene.traverse((o) => {
      if ((o as Bone).isBone) this.os[o.name] = o as Bone
      if ((o as SkinnedMesh).isSkinnedMesh) peau = o as SkinnedMesh
    })
    if (!peau) throw new Error('Le modèle ne contient pas de peau à squelette.')
    this.peau = peau
    this.peau.frustumCulled = false
    for (const [nom, b] of Object.entries(this.os)) this.noterRepos(nom, b)
    this.peauAuRepos = new Matrix4().multiplyMatrices(peau.skeleton.bones[0].matrixWorld, peau.skeleton.boneInverses[0]).multiply(peau.bindMatrix)
    this.ajouterVolumes(fiche.volumes, (nom) => this.os[nom].matrixWorld)
    const chaine = (na: string, nb: string, A: V3, B: V3, C: V3, charniere?: V3): Chaine => {
      const dA = v3(B).sub(v3(A))
      const dB = v3(C).sub(v3(B))
      const l1 = dA.length()
      const l2 = dB.length()
      dA.normalize()
      dB.normalize()
      const h = charniere ? v3(charniere) : new Vector3().crossVectors(dA, dB).normalize()
      return { a: this.os[na], b: this.os[nb], l1, l2, fa0: repere(h, dA, new Quaternion()).invert(), fb0: repere(h, dB, new Quaternion()).invert() }
    }
    const B = fiche.bras
    const P = fiche.pieds
    this.bras = { L: chaine(B.L.os[0], B.L.os[1], B.L.epaule, B.L.coude, B.L.poignet, B.L.charniere), R: chaine(B.R.os[0], B.R.os[1], B.R.epaule, B.R.coude, B.R.poignet, B.R.charniere) }
    this.jambes = { L: chaine(P.L.os[0], P.L.os[1], P.L.hanche, P.L.genou, P.L.cheville), R: chaine(P.R.os[0], P.R.os[1], P.R.hanche, P.R.genou, P.R.cheville) }
    this.longueurBras = this.bras.R.l1 + this.bras.R.l2
    for (const c of ['L', 'R'] as const) {
      const m = fiche.mains[c]
      this.mainRepos[c] = this.repereMain(v3(m.doigts), v3(m.paume), new Quaternion()).invert()
    }
    // Les mouvements du corps. Seuls comptent les tours des os et le déplacement du bassin. Les
    // poses sont relues à chaque image, sans mémoire : la même heure donne toujours la même pose,
    // quoi que le tableau ait posé avant.
    const genre = new Map(fiche.mouvements.map((m) => [m.nom, m.genre]))
    const libres = new Set(fiche.mouvements.filter((m) => m.pieds === 'libres').map((m) => m.nom))
    for (const c of clips) {
      const clip: Clip = { duree: c.duration, genre: genre.get(c.name) ?? 'geste', libres: libres.has(c.name), os: new Map() }
      for (const k of c.tracks) {
        const [nom, quoi] = k.name.split('.')
        const val = (k as unknown as { createInterpolant(r?: unknown): Interpolant }).createInterpolant(undefined)
        if (quoi === 'quaternion') clip.os.set(nom, { val, depart: new Quaternion().fromArray(val.evaluate(0) as unknown as number[]).invert() })
        else if (quoi === 'position' && nom === 'hips') clip.bassin = { val, depart: new Vector3().fromArray(val.evaluate(0) as unknown as number[]) }
      }
      this.clips.set(c.name, clip)
    }
    for (const [nom, os] of Object.entries(this.os)) this.pistes.push({ os, nom })
    this.bassinBase = this.os.hips.position.clone()
    this.ajouterSouples(fiche.souples)
  }

  private noterRepos(nom: string, b: Bone, monde?: Quaternion, parent?: Quaternion): void {
    this.repos[nom] = monde ?? b.getWorldQuaternion(new Quaternion())
    this.reposLocal[nom] = b.quaternion.clone()
    this.reposParent[nom] = parent ?? b.parent!.getWorldQuaternion(new Quaternion())
    this.reposPos[nom] = b.position.clone()
    // À chaque tour, three.js recalcule aussi les trois angles de l'os (`rotation`) : personne ne les lit, et cela coûtait
    // un dixième des poses de la danse (24/12). Un os se tourne par son `quaternion`.
    b.quaternion._onChange(() => {})
  }

  private ajouterVolumes(liste: FicheVolume[], repos: (os: string) => Matrix4, piece?: string): void {
    for (const v of liste) {
      const os = this.os[v.os]
      const inv = new Matrix4().copy(repos(v.os)).invert()
      const local = new Matrix4()
      if (v.k !== 'c') {
        const R = v.R!
        local.makeBasis(new Vector3(R[0], R[3], R[6]), new Vector3(R[1], R[4], R[7]), new Vector3(R[2], R[5], R[8])).setPosition(v3(v.c!)).premultiply(inv)
      }
      this.volumes.push({ v, os, local, a: v.a ? v3(v.a).applyMatrix4(inv) : new Vector3(), b: v.b ? v3(v.b).applyMatrix4(inv) : new Vector3(), f: v.a && v.face ? v3(v.a).add(v3(v.face)).applyMatrix4(inv) : undefined, piece })
    }
  }

  private ajouterSouples(liste: FicheSouple[]): void {
    for (const s of liste) {
      // Un morceau qui part de l'intérieur d'un volume (la pointe sort du bonnet) n'a pas à l'éviter.
      const ignore = s.os.map((nom) => s.evite.map((id) => {
        const g = this.fiche.volumes.concat([...this.pieces.values()].flatMap((p) => p.fiche.volumes)).find((v) => v.id === id)
        if (!g || g.k !== 'e') return true
        const o = this.ficheOs(nom).tete
        const r = g.r as V3
        return Math.hypot((o[0] - g.c![0]) / r[0], (o[1] - g.c![1]) / r[1], (o[2] - g.c![2]) / r[2]) < 1
      }))
      this.souples.push({ ...s, ignore, epais: s.os.map(() => 0) })
    }
  }

  private ficheOs(nom: string): { tete: V3; bout: V3; parent: string | null } {
    if (this.fiche.os[nom]) return this.fiche.os[nom]
    for (const p of this.pieces.values()) if (p.fiche.osEnPlus[nom]) return p.fiche.osEnPlus[nom]
    throw new Error(`os inconnu : ${nom}`)
  }

  /** Charge le modèle depuis ses octets (aucune image n'est dedans : la page pose la sienne). */
  static async lire(glb: ArrayBuffer, fiche: Fiche): Promise<Personnage> {
    const gltf = await chargeur().parseAsync(glb, '')
    await lireNiveaux(gltf)
    return new Personnage(gltf.scene, gltf.animations, fiche)
  }

  // ─── Les pièces portées ────────────────────────────────────────────────────────────────────

  /**
   * Accroche une pièce au squelette : sa peau suit les os du personnage, ses os en plus (ce qui
   * pend) viennent se ranger sous leur parent, ses volumes de contrôle s'ajoutent aux siens.
   */
  porter(piece: Piece): SkinnedMesh {
    const f = piece.fiche
    if (!vaA(f.pour, this.id)) throw new Error(`La pièce « ${f.id} » a été taillée pour ${f.pour}, pas pour ${this.id}.`)
    if (this.pieces.has(f.id)) return this.pieces.get(f.id)!.peau
    piece.scene.updateMatrixWorld(true)
    let peau: SkinnedMesh | undefined
    const source: Record<string, Bone> = {}
    piece.scene.traverse((o) => {
      if ((o as Bone).isBone) source[o.name] = o as Bone
      if ((o as SkinnedMesh).isSkinnedMesh) peau = o as SkinnedMesh
    })
    if (!peau) throw new Error(`La pièce « ${f.id} » n'a pas de peau.`)
    const nouveaux: Bone[] = []
    const adopter = (nom: string): Bone => {
      if (this.os[nom]) return this.os[nom]
      const s = source[nom]
      const parent = adopter(s.parent!.name)
      const b = new Bone()
      b.name = nom
      b.position.copy(s.position)
      b.quaternion.copy(s.quaternion)
      b.scale.copy(s.scale)
      parent.add(b)
      this.os[nom] = b
      this.noterRepos(nom, b, s.getWorldQuaternion(new Quaternion()), s.parent!.getWorldQuaternion(new Quaternion()))
      this.pistes.push({ os: b, nom })
      nouveaux.push(b)
      return b
    }
    const sq = peau.skeleton
    const os = sq.bones.map((b) => adopter(b.name))
    const reposSource = new Map(Object.entries(source).map(([nom, b]) => [nom, b.matrixWorld.clone()]))
    peau.removeFromParent()
    peau.bind(new Skeleton(os, sq.boneInverses), this.peau.bindMatrix)
    peau.frustumCulled = false
    peau.name = f.id
    this.accrocher({ peau, fiche: f, os: nouveaux, parents: nouveaux.map((b) => b.parent as Bone), reposSource })
    return peau
  }

  private accrocher(e: PiecePortee): void {
    // Une seule chose sur la tête : ce que l'histoire y pose (la casquette de factrice) écarte le chapeau du vestiaire.
    if (e.fiche.emplacement === 'tete') for (const [id, x] of this.pieces) if (x.fiche.emplacement === 'tete') { this.retirer(id); this.ecartees.set(e.fiche.id, id) }
    e.os.forEach((b, i) => {
      e.parents[i].add(b)
      this.os[b.name] = b
      if (!this.pistes.some((k) => k.os === b)) this.pistes.push({ os: b, nom: b.name })
    })
    this.peau.parent!.add(e.peau)
    e.peau.position.copy(this.peau.position)
    e.peau.quaternion.copy(this.peau.quaternion)
    e.peau.scale.copy(this.peau.scale)
    this.pieces.set(e.fiche.id, e)
    this.rangees.delete(e.fiche.id)
    this.ajouterVolumes(e.fiche.volumes, (nom) => e.reposSource.get(nom)!, e.fiche.id)
    this.ajouterSouples(e.fiche.souples ?? [])
    if (e.fiche.tasse) this.tasser()
    this.epaissir()
  }

  /**
   * Ce qui pend (écharpe, barbe, cape) n'évite que le corps : l'habit porté dessous l'épaissit. Pour chaque morceau, de
   * combien l'habit (emplacement « corps ») dépasse, au repos, des volumes que la chaîne évite, autour du bout du morceau.
   */
  private epaissir(): void {
    const habits = [...this.pieces.values()].filter((p) => p.fiche.emplacement === 'corps')
    const p = new Vector3(), c = new Vector3()
    for (const S of this.souples) {
      S.epais.fill(0)
      const gene = S.evite.map((id) => this.fiche.volumes.find((v) => v.id === id)).filter((v): v is FicheVolume => v?.k === 'e')
      for (const h of habits) {
        if (!gene.length || (h.fiche.souples ?? []).some((x) => x.nom === S.nom)) continue
        h.dehors ??= sommetsAuRepos(h)
        S.os.forEach((nom, i) => {
          const o = this.ficheOs(nom), a = v3(o.tete), b = v3(o.bout), m = a.clone().lerp(b, 0.5), loin = a.distanceTo(b) / 2 + 0.09
          for (let k = 0; k < h.dehors!.length; k += 3) {
            if (p.fromArray(h.dehors!, k).distanceTo(m) > loin) continue
            let e = Infinity
            for (const v of gene) { const n = dansVolume(v, p, c); e = Math.min(e, p.distanceTo(c) * (1 - 1 / n)) }
            S.epais[i] = Math.max(S.epais[i], e)
          }
        })
      }
    }
  }

  /** Ramène sous les pièces portées ce qu'elles recouvrent (FichePiece.tasse) ; sans elles, la peau est celle d'origine. */
  private tasser(): void {
    const tas = [...this.pieces.values()].flatMap((p) => p.fiche.tasse ?? [])
    const geo = this.peau.geometry
    let pos = geo.getAttribute('position') as BufferAttribute
    if (!this.peauNue) {
      if (!tas.length) return
      // Des flottants, quel que soit le format reçu : un sommet déplacé ne doit pas être arrondi.
      this.peauNue = new Float32Array(pos.count * 3)
      for (let i = 0; i < pos.count; i++) for (let k = 0; k < 3; k++) this.peauNue[i * 3 + k] = pos.getComponent(i, k)
      pos = new BufferAttribute(this.peauNue.slice(), 3)
      geo.setAttribute('position', pos)
    } else (pos.array as Float32Array).set(this.peauNue)
    const inv = this.peauAuRepos.clone().invert()
    const p = new Vector3(), c = new Vector3(), pres = new Vector3()
    for (const t of tas) for (let i = 0; i < pos.count; i++) {
      p.fromArray(this.peauNue, i * 3).applyMatrix4(this.peauAuRepos)
      if (!t.prend.some((v) => dansVolume(v, p, c, 0.008) < 1)) continue
      let k = Infinity
      for (const v of t.dans) { const x = dansVolume(v, p, c, -t.marge); if (x < k) { k = x; pres.copy(c) } }
      if (k <= 1) continue
      p.sub(pres).divideScalar(k).add(pres).applyMatrix4(inv).toArray(pos.array, i * 3)
    }
    pos.needsUpdate = true
  }

  /** Retire une pièce portée : elle est rangée, prête à être remise (`remettre`). */
  retirer(id: string): void {
    const p = this.pieces.get(id)
    if (!p) return
    p.peau.removeFromParent()
    for (const b of p.os) {
      b.removeFromParent()
      delete this.os[b.name]
      const i = this.pistes.findIndex((k) => k.os === b)
      if (i >= 0) this.pistes.splice(i, 1)
    }
    for (let i = this.volumes.length - 1; i >= 0; i--) if (this.volumes[i].piece === id) this.volumes.splice(i, 1)
    const noms = new Set((p.fiche.souples ?? []).map((s) => s.nom))
    this.souples = this.souples.filter((s) => !noms.has(s.nom))
    this.pieces.delete(id)
    if (p.fiche.tasse) this.tasser()
    this.epaissir()
    const ecartee = this.ecartees.get(id)
    if (ecartee) { this.ecartees.delete(id); this.remettre(ecartee) }
    this.rangees.set(id, p)
  }

  /** Remet une pièce rangée. */
  remettre(id: string): void {
    const p = this.rangees.get(id)
    if (p) this.accrocher(p)
  }

  // ─── Les mouvements du corps ───────────────────────────────────────────────────────────────

  /** S'il a ce mouvement : fabriqué par l'atelier, ou appris. */
  sait(nom: string): boolean { return this.clips.has(nom) }

  /** 'boucle', 'pose' ou 'geste'. */
  genre(nom: string): string | undefined { return this.clips.get(nom)?.genre }

  /**
   * Ajoute un mouvement à sa bibliothèque, sans rien refabriquer : les images clés sont posées une fois sur son propre corps
   * et gardées ; il se joue ensuite comme les autres (mouvoir, Vivant, Foule), sur le modèle entier et sur le léger. D'une
   * image clé à la suivante, le corps part et arrive en douceur. Un mouvement déjà su est gardé tel quel.
   */
  apprendre(m: Appris): void {
    if (this.clips.has(m.nom)) return
    const { assise, obstacles } = this
    this.assise = null
    this.obstacles = undefined
    const jambes = new Set((['L', 'R'] as const).flatMap((c) => this.fiche.pieds[c].os as string[]))
    // Ses os à lui, pas ceux d'une pièce portée (elle peut être retirée) ; les jambes suivent les pieds (poserPieds).
    const noms = Object.keys(this.fiche.os).filter((n) => this.os[n] && !jambes.has(n))
    const h = this.os.hips.position
    this.mouvoir(0)
    const debout = new Map(noms.map((n) => [n, this.os[n].quaternion.clone()])), bassin0 = h.clone()
    const cles = m.images.map(([t, poser]) => {
      this.mouvoir(0)
      const pas = poser(this) ?? {}
      return { t, os: new Map(noms.map((n) => [n, this.os[n].quaternion.clone()])), bassin: h.clone(), pas }
    })
    this.mouvoir(0)
    this.assise = assise
    this.obstacles = obstacles
    const ou = (t: number): [number, number] => {
      let i = 0
      while (i < cles.length - 2 && t >= cles[i + 1].t) i++
      const u = Math.min(1, Math.max(0, (t - cles[i].t) / (cles[i + 1].t - cles[i].t)))
      return [i, u * u * (3 - 2 * u)]
    }
    const clip: Clip = { duree: m.duree, genre: m.genre, libres: false, os: new Map() }
    for (const n of noms) {
      const q0 = debout.get(n)!, l = cles.map((c) => c.os.get(n)!)
      if (l.every((q) => q.angleTo(q0) < 1e-4)) continue
      const q = new Quaternion(), out = [0, 0, 0, 1]
      clip.os.set(n, { depart: q0.clone().invert(), val: { evaluate: (t: number) => { const [i, u] = ou(t); return q.slerpQuaternions(l[i], l[i + 1], u).toArray(out) } } as Piste })
    }
    if (cles.some((c) => c.bassin.distanceTo(bassin0) > 1e-5)) {
      const p = new Vector3(), out = [0, 0, 0]
      clip.bassin = { depart: bassin0, val: { evaluate: (t: number) => { const [i, u] = ou(t); return p.lerpVectors(cles[i].bassin, cles[i + 1].bassin, u).toArray(out) } } as Piste }
    }
    if (cles.some((c) => c.pas.L || c.pas.R)) {
      const zero = { ou: new Vector3(), pointe: 0 }
      clip.pas = (t) => {
        const [i, u] = ou(t)
        const pied = (c: Cote) => { const a = cles[i].pas[c] ?? zero, b = cles[i + 1].pas[c] ?? zero; return { ou: a.ou.clone().lerp(b.ou, u), pointe: a.pointe + (b.pointe - a.pointe) * u } }
        return { L: pied('L'), R: pied('R') }
      }
    }
    this.clips.set(m.nom, clip)
  }

  /** Pour une image clé (apprendre) : amène des os vers la pose qu'ils ont dans un autre de ses mouvements, à l'instant t.
   *  Cette pose est déjà réglée pour son corps (un ventre rond, des bras courts) ; k de 0 à 1 : de combien il y va. */
  emprunter(nom: string, t: number, os: readonly string[], k = 1): void {
    const clip = this.clips.get(nom)
    if (!clip) throw new Error(`${this.fiche.nom} n'a pas le mouvement « ${nom} ».`)
    for (const n of os) {
      const p = clip.os.get(n)
      if (!p) continue
      _q.copy(p.depart).multiply(_q2.fromArray(p.val.evaluate(t) as unknown as number[]))
      this.os[n].quaternion.multiply(_q2.copy(UN).slerp(_q, k))
    }
    this.racine.updateMatrixWorld(true)
  }

  /** La durée d'un mouvement de la bibliothèque. */
  duree(nom: string): number {
    const c = this.clips.get(nom)
    if (!c) throw new Error(`${this.fiche.nom} n'a pas le mouvement « ${nom} ».`)
    return c.duree
  }

  /**
   * Met le corps dans sa pose de l'instant t : le mouvement de fond (en boucle), puis les couches
   * posées par-dessus. Une pose se dose par u (0 à 1), un geste se lit à son instant t.
   * À appeler avant tout le reste (mains, pieds, visage).
   */
  /** `entier` faux : ce qui suit ne lira que des os (position, tour), et remettra tout le corps à jour à la fin (vivre). */
  mouvoir(t: number, couches: Couche[] = [], fond = 'repos', entier = true): void {
    const f = this.clips.get(fond)
    if (!f) throw new Error(`${this.fiche.nom} n'a pas le mouvement « ${fond} ».`)
    this.piedsLibres = f.libres
    this.pasDuGeste = null
    this.posees = {}
    this.busteLibre = null
    this.suivis = []
    const tr = ((t % f.duree) + f.duree) % f.duree
    for (const k of this.pistes) {
      const p = f.os.get(k.nom)
      if (p) k.os.quaternion.fromArray(p.val.evaluate(tr) as unknown as number[])
      else k.os.quaternion.copy(this.reposLocal[k.nom])
      const r = this.reposPos[k.nom]
      if (k.os.position.x !== r.x || k.os.position.y !== r.y || k.os.position.z !== r.z) k.os.position.copy(r)
    }
    const h = this.os.hips.position
    if (f.bassin) h.fromArray(f.bassin.val.evaluate(tr) as unknown as number[])
    else h.copy(this.bassinBase)
    this.brasSans.clear()
    this.ailesVues = false
    const libre = !!this.obstacles && couches.some((c) => GESTES_LIBRES.has(c.nom))
    if (libre) for (const c of ['L', 'R'] as const) for (const nom of this.fiche.bras[c].os) this.brasSans.set(nom, this.os[nom].quaternion.clone())
    for (const c of couches) {
      const clip = this.clips.get(c.nom)
      if (!clip) throw new Error(`${this.fiche.nom} n'a pas le mouvement « ${c.nom} ».`)
      const poids = c.poids ?? 1
      const tc = c.u !== undefined ? Math.min(Math.max(c.u, 0), 1) * clip.duree : Math.min(Math.max(c.t ?? 0, 0), clip.duree)
      if (tc <= 0 || poids <= 0) continue
      if (clip.libres) this.piedsLibres = true
      if (clip.pas) {
        const p = clip.pas(tc)
        this.pasDuGeste ??= { L: { ou: new Vector3(), pointe: 0 }, R: { ou: new Vector3(), pointe: 0 } }
        for (const k of ['L', 'R'] as const) { this.pasDuGeste[k].ou.addScaledVector(p[k].ou, poids); this.pasDuGeste[k].pointe += p[k].pointe * poids }
      }
      for (const [nom, p] of clip.os) {
        const os = this.os[nom]
        if (!os) continue
        if (this.assise && nom === 'hips') continue   // assis, le bassin ne bascule pas (il entrerait dans l'assise) : le buste penche seul
        _q.copy(p.depart).multiply(_q2.fromArray(p.val.evaluate(tc) as unknown as number[]))
        if (poids < 1) _q.copy(_q2.copy(UN).slerp(_q, poids))
        os.quaternion.multiply(_q)
        if (libre && !GESTES_LIBRES.has(c.nom)) this.brasSans.get(nom)?.multiply(_q)
      }
      // Assis, le bassin reste sur l'assise : on garde les tours du mouvement, pas son déplacement.
      if (clip.bassin && !this.assise) h.addScaledVector(_v.fromArray(clip.bassin.val.evaluate(tc) as unknown as number[]).sub(clip.bassin.depart), poids)
    }
    if (this.assise) {
      // Assis : le bassin descend sur l'assise (déplacement donné dans le repère du personnage, ramené dans celui du
      // parent du bassin), le buste se cale un peu en arrière, la queue se relève le long du dossier.
      const par = this.os.hips.parent!
      par.updateWorldMatrix(true, false)
      _m.copy(par.matrixWorld).invert().multiply(this.racine.matrixWorld)
      const o = _v2.set(0, 0, 0).applyMatrix4(_m)
      h.add(_v.copy(this.assise.bassin).applyMatrix4(_m).sub(o))
      this.ajouter('chest', _v.set(1, 0, 0), -this.assise.dos)
      if (this.os.tail) this.ajouter('tail', _v.set(1, 0, 0), -0.7)
    }
    for (const e of this.pieces.values()) for (const x of e.fiche.plie ?? []) this.ajouter(x.os, _v.set(x.axe[0], x.axe[1], x.axe[2]), x.angle)
    if (entier) this.racine.updateMatrixWorld(true)
    else this.racine.updateWorldMatrix(true, false)
  }

  /**
   * S'asseoir (ou se relever, avec `null`) : le bassin descend jusqu'à ce que le bas du corps (les volumes du bassin)
   * touche l'assise, à `hauteur` du sol où il se tient, plus `jeu`. Chaque cheville va où on la pose (repère du
   * personnage : un pied sur un tabouret) ; sinon le pied se pose au sol, sous le genou plié. `suivre` : les pieds dont
   * la plante suit la jambe (une jambe tendue, posée sur le talon) au lieu de rester à plat. `dos` : de combien le
   * buste se cale en arrière. Ensuite mouvoir() et poserPieds() font le reste : tous les gestes (donner, tenir, la vie)
   * se jouent assis sans rien savoir de la chaise.
   */
  asseoir(o: { hauteur: number; jeu?: number; pieds?: Partial<Record<Cote, Vector3>>; suivre?: Cote[]; dos?: number } | null): void {
    if (!o) { this.assise = null; return }
    let bas = Infinity
    for (const v of this.fiche.volumes) {
      if (v.os !== 'hips' || v.genre !== 'corps') continue
      bas = Math.min(bas, v.k === 'c' ? Math.min(v.a![1], v.b![1]) - (v.r as number) : v.c![1] - (v.r as V3)[1])
    }
    const descend = o.hauteur + (o.jeu ?? 0.002) - bas
    const pieds = {} as Record<Cote, Vector3>
    for (const c of ['L', 'R'] as const) {
      const P = this.fiche.pieds[c]
      const cuisse = v3(P.genou).distanceTo(v3(P.hanche))
      pieds[c] = o.pieds?.[c]?.clone() ?? new Vector3(P.cheville[0], P.cheville[1], P.cheville[2] + cuisse * 0.95)
    }
    this.assise = { bassin: new Vector3(0, Math.min(0, descend), 0), pieds, suivre: o.suivre ?? [], dos: o.dos ?? 0 }
  }

  /** Un point du repère du personnage vers le monde, et l'inverse. */
  versMonde(p: Vector3): Vector3 {
    return p.applyMatrix4(this.racine.matrixWorld)
  }

  duMonde(p: Vector3): Vector3 {
    return p.applyMatrix4(_m.copy(this.racine.matrixWorld).invert())
  }

  /** Où est un os, dans le repère du personnage. */
  position(nom: string, out = new Vector3()): Vector3 {
    const b = this.os[nom]
    b.updateWorldMatrix(true, false)
    return this.duMonde(out.setFromMatrixPosition(b.matrixWorld))
  }

  /** L'orientation d'un os dans le repère du personnage. */
  orientation(nom: string, out = new Quaternion()): Quaternion {
    const b = this.os[nom]
    b.updateWorldMatrix(true, false)
    b.matrixWorld.decompose(_v, out, _v2)
    return out.premultiply(_q.copy(this.racine.quaternion).invert())
  }

  /** De combien un os a tourné depuis le repos, dans le repère du personnage. */
  tour(nom: string, out = new Quaternion()): Quaternion {
    return this.orientation(nom, out).multiply(_q.copy(this.repos[nom]).invert())
  }

  private orienter(b: Bone, monde: Quaternion): void {
    // L'orientation voulue dans le repère du personnage, ramenée dans celui du parent.
    const p = b.parent as Object3D
    p.updateWorldMatrix(true, false)
    p.matrixWorld.decompose(_v, _q, _v2)
    _q.premultiply(_q2.copy(this.racine.quaternion).invert())
    b.quaternion.copy(_q.invert().multiply(monde))
  }

  private ik(c: Chaine, cible: Vector3, pole: Vector3): number {
    const pA = this.position(c.a.name)
    const v = cible.clone().sub(pA)
    const loin = v.length()
    const d = Math.min(Math.max(loin, Math.abs(c.l1 - c.l2) + 1e-4), (c.l1 + c.l2) * 0.9999)
    const n = v.normalize()
    const a = (c.l1 * c.l1 + d * d - c.l2 * c.l2) / (2 * d)
    const h = Math.sqrt(Math.max(c.l1 * c.l1 - a * a, 0))
    const m = pole.clone().addScaledVector(n, -pole.dot(n)).normalize()
    const pB = pA.clone().addScaledVector(n, a).addScaledVector(m, h)
    const dA = pB.clone().sub(pA).normalize()
    const dB = pA.clone().addScaledVector(n, d).sub(pB).normalize()
    const H = new Vector3().crossVectors(m, n).normalize()
    const wa = repere(H, dA, new Quaternion()).multiply(c.fa0).multiply(this.repos[c.a.name])
    const wb = repere(H, dB, new Quaternion()).multiply(c.fb0).multiply(this.repos[c.b.name])
    this.orienter(c.a, wa)
    c.b.quaternion.copy(wa.invert().multiply(wb))
    return Math.max(0, loin - (c.l1 + c.l2))
  }

  // ─── Les mains et les pieds ────────────────────────────────────────────────────────────────

  /** Le repère d'une main : ses doigts pointent vers `doigts`, sa paume regarde vers `paume`. */
  repereMain(doigts: Vector3, paume: Vector3, out = new Quaternion()): Quaternion {
    const y = doigts.clone().normalize()
    const z = paume.clone().addScaledVector(y, -paume.dot(y)).normalize()
    const x = new Vector3().crossVectors(y, z)
    return out.setFromRotationMatrix(_m.makeBasis(x, y, z))
  }

  /** Le repère de la main telle que le corps la porte en ce moment (à lire avant de poser la main). */
  mainLibre(cote: Cote): { centre: Vector3; repere: Quaternion; coude: Vector3 } {
    const m = this.fiche.mains[cote]
    const tour = this.tour(m.os)
    const repere = tour.clone().multiply(_q.copy(this.mainRepos[cote]).invert())
    const centre = v3(m.centre).sub(v3(m.poignet)).applyQuaternion(tour).add(this.position(m.os))
    const br = this.fiche.bras[cote]
    return { centre, repere, coude: this.position(br.os[1]).sub(this.position(br.os[0])).normalize() }
  }

  /** Où viendrait le poignet si le milieu de la paume était posé en `centre`, tournée selon `repere`. */
  poignetPour(cote: Cote, centre: Vector3, repere: Quaternion): Vector3 {
    const m = this.fiche.mains[cote]
    const tour = repere.clone().multiply(this.mainRepos[cote])
    return centre.clone().sub(v3(m.centre).sub(v3(m.poignet)).applyQuaternion(tour))
  }

  /** Les mains posées depuis le dernier mouvoir(), et le buste tel qu'il était avant de les accompagner. */
  private posees: Partial<Record<Cote, { centre: Vector3; repere: Quaternion; pole: Vector3 }>> = {}
  private busteLibre: Quaternion | null = null
  /** Le buste tel qu'on l'a laissé : s'il a changé depuis, le corps a été reposé (une autre image) et on repart de rien. */
  private readonly busteSuivi = new Quaternion()
  /** Ce que la tête et un bras libre ont tourné pour ne pas suivre le buste (à défaire avant de recommencer). */
  private suivis: { os: Bone; q: Quaternion; tour?: boolean }[] = []

  /**
   * Pose une main : le milieu de sa paume vient en `centre`, tournée selon `repere` (voir
   * repereMain). Le coude part du côté de `pole`. Tout est dans le repère du personnage.
   * Le buste accompagne la main (22/12) : plus elle s'éloigne de sa place de repos, plus l'épaule la suit ; une main déjà
   * posée à cette image est reposée, pour rester où elle était. `suivre` faux : le buste ne bouge pas (un geste réglé
   * au millimètre sur la place des épaules : porter à deux mains, donner de la main à la main). Assis, il ne bouge pas
   * non plus (le dos est contre le dossier).
   */
  poserMain(cote: Cote, centre: Vector3, repere: Quaternion, pole: Vector3, suivre = true): void {
    const suit = suivre && NATUREL.buste && !!this.os.chest && !this.assise
    if (suit) {
      if (this.busteLibre && !this.os.chest.quaternion.equals(this.busteSuivi)) { this.posees = {}; this.busteLibre = null; this.suivis = [] }
      this.posees[cote] = { centre: centre.clone(), repere: repere.clone(), pole: pole.clone() }
      this.accompagner()
    }
    for (const c of ['L', 'R'] as const) {
      const p = c === cote ? { centre, repere, pole } : suit ? this.posees[c] : undefined
      if (!p) continue
      const m = this.fiche.mains[c]
      const tour = p.repere.clone().multiply(this.mainRepos[c])
      const poignet = p.centre.clone().sub(v3(m.centre).sub(v3(m.poignet)).applyQuaternion(tour))
      this.manque[c] = this.ik(this.bras[c], poignet, p.pole)
      this.orienter(this.os[m.os], tour.multiply(this.repos[m.os]))
    }
  }

  /**
   * Le buste suit les mains posées : chaque épaule fait une part du chemin de sa main (de sa place de repos, portée par
   * le buste, à là où on la pose). Une main en avant tourne le buste, deux mains en avant le penchent, une main basse
   * baisse l'épaule. Rien quand la main est à sa place : un geste commence et finit sans à-coup. La tête n'en suit
   * qu'une part (les yeux restent droits) ; un bras libre garde sa direction (il entrerait dans le ventre).
   */
  private accompagner(): void {
    const buste = this.os.chest
    if (this.busteLibre) buste.quaternion.copy(this.busteLibre)
    else this.busteLibre = buste.quaternion.clone()
    for (const x of this.suivis) { if (x.tour) x.os.quaternion.premultiply(x.q.invert()); else x.os.quaternion.copy(x.q) }
    this.suivis = []
    this.busteSuivi.copy(buste.quaternion)
    buste.updateWorldMatrix(true, true)
    // Une main libre reste où elle était (un bras qui suivrait le buste entrerait dans le ventre).
    const libres = (['L', 'R'] as const).filter((c) => !this.posees[c]).map((c) => ({ c, ...this.mainLibre(c) }))
    const pivot = this.position('chest')
    const w = new Vector3()
    for (const c of ['L', 'R'] as const) {
      const p = this.posees[c]
      if (!p) continue
      const br = this.fiche.bras[c]
      const r = this.position(br.os[0]).sub(pivot)
      const va = this.poignetPour(c, p.centre, p.repere).sub(this.pointPorte('chest', v3(br.poignet)))
      w.addScaledVector(r.clone().cross(va), PART_BUSTE / Math.max(1e-6, r.lengthSq()))
    }
    // Surtout tourner : pencher et baisser l'épaule comptent moitié moins (la tête et le ventre sont tout près).
    w.x *= PENCHE_BUSTE
    w.z *= PENCHE_BUSTE
    const angle = w.length()
    if (angle < 1e-4) return
    // Jamais plus que ce que le buste peut tourner : la part diminue en approchant de la limite.
    const q = new Quaternion().setFromAxisAngle(w.normalize(), TOUR_BUSTE * Math.tanh(angle / TOUR_BUSTE))
    const inverse = q.clone().invert()
    this.orienter(buste, q.multiply(this.orientation('chest')))
    this.busteSuivi.copy(buste.quaternion)
    const W = this.orientation('chest'), Wi = W.clone().invert()
    const defaire = (nom: string, part: number) => {
      const os = this.os[nom]
      if (!os) return
      const d = Wi.clone().multiply(new Quaternion().slerp(inverse, part)).multiply(W)
      os.quaternion.premultiply(d)
      this.suivis.push({ os, q: d, tour: true })
    }
    defaire('head', TETE_DROITE)
    buste.updateWorldMatrix(true, true)
    for (const l of libres) {
      const m = this.fiche.mains[l.c]
      for (const nom of [...this.fiche.bras[l.c].os]) this.suivis.push({ os: this.os[nom], q: this.os[nom].quaternion.clone() })
      const tour = l.repere.clone().multiply(this.mainRepos[l.c])
      this.ik(this.bras[l.c], l.centre.clone().sub(v3(m.centre).sub(v3(m.poignet)).applyQuaternion(tour)), l.coude)
      this.orienter(this.os[m.os], tour.multiply(this.repos[m.os]))
    }
  }

  /** Le repère à donner à `poserMain` pour que la main ait tourné de `tour` depuis le repos (repère du personnage). */
  repereDepuisTour(cote: Cote, tour: Quaternion): Quaternion {
    return tour.clone().multiply(_q.copy(this.mainRepos[cote]).invert())
  }

  /** Où est maintenant un point porté par un os, donné tel qu'il est au repos (repère du personnage). */
  pointPorte(nom: string, auRepos: Vector3): Vector3 {
    const t = v3(this.ficheOs(nom).tete)
    return auRepos.clone().sub(t).applyQuaternion(this.tour(nom)).add(this.position(nom))
  }

  /** L'angle du poignet, là, maintenant : entre l'avant-bras et les doigts (0 : la main prolonge le bras). */
  poignet(cote: Cote): number {
    const br = this.fiche.bras[cote]
    const m = this.fiche.mains[cote]
    const avant = this.position(br.os[2]).sub(this.position(br.os[1])).normalize()
    const doigts = v3(m.doigts).applyQuaternion(this.tour(m.os))
    return Math.acos(Math.max(-1, Math.min(1, avant.dot(doigts))))
  }

  /** Où sont le milieu de la paume et sa normale, là, maintenant (repère du personnage). */
  paume(cote: Cote): { centre: Vector3; normale: Vector3 } {
    const m = this.fiche.mains[cote]
    const tour = this.tour(m.os)
    return { centre: v3(m.centre).sub(v3(m.poignet)).applyQuaternion(tour).add(this.position(m.os)), normale: v3(m.paume).applyQuaternion(tour) }
  }

  /** Garde les pieds posés là où ils étaient au repos : la jambe suit le bassin. */
  poserPieds(pas: Partial<Pas> | null = this.pasDuGeste): void {
    if (this.piedsLibres) return                 // dans l'eau : les jambes jouent le mouvement
    const A = this.assise
    for (const c of ['L', 'R'] as const) {
      const p = this.fiche.pieds[c]
      // Assis, une jambe tendue vers un appui plie à peine : son genou regarde vers le haut.
      const pole = A ? new Vector3(0, A.pieds[c].y > p.cheville[1] + 0.05 ? 1 : 0.3, 1).normalize() : new Vector3(0, 0, 1)
      // `pas` : la marche, un saut (src/marche.ts) : le pied quitte sa place de repos, sa pointe baisse ou se lève.
      const m = A ? undefined : pas?.[c]
      const r = this.ik(this.jambes[c], A ? A.pieds[c] : m ? v3(p.cheville).add(m.ou) : v3(p.cheville), pole)
      if (c === 'L') this.manque.piedL = r
      else this.manque.piedR = r
      if (A?.suivre.includes(c)) continue          // la plante suit la jambe (posée sur le talon)
      this.orienter(this.os[p.os[2]], this.repos[p.os[2]])
      if (m && m.pointe) this.tourner(p.os[2], _v.set(1, 0, 0), m.pointe, false)
    }
  }

  /** Déplace le bassin (repère du personnage) par-dessus le mouvement : la marche le fait monter, descendre, passer d'un
   *  pied sur l'autre. Assis, il reste sur l'assise. */
  decalerBassin(d: Vector3): void {
    if (this.assise) return
    const par = this.os.hips.parent!
    par.updateWorldMatrix(true, false)
    _m.copy(par.matrixWorld).invert().multiply(this.racine.matrixWorld)
    const o = _v2.set(0, 0, 0).applyMatrix4(_m)
    this.os.hips.position.add(_v.copy(d).applyMatrix4(_m).sub(o))
  }

  /** Tourne un os autour d'un axe donné au repos, à partir de sa pose de repos ou de sa pose du moment. */
  private tourner(nom: string, axe: Vector3, angle: number, depuisRepos: boolean): void {
    const b = this.os[nom]
    const p0 = this.reposParent[nom]
    const d = _q.copy(p0).invert().multiply(_q2.setFromAxisAngle(axe, angle)).multiply(p0)
    b.quaternion.copy(d.multiply(depuisRepos ? this.reposLocal[nom] : b.quaternion))
  }

  /** Ajoute un tour à un os, par-dessus le mouvement du corps (axe dans le repère du personnage au repos). */
  ajouter(nom: string, axe: Vector3, angle: number): void {
    if (this.os[nom]) this.tourner(nom, axe, angle, false)
  }

  /** Ferme les doigts d'une main : chaque doigt et le pouce ont leur propre fermeture (0 à 1). */
  fermer(cote: Cote, f: Fermeture): void {
    const m = this.fiche.mains[cote]
    const H = this.fiche.charnieres
    m.chaine.forEach((d, i) => {
      for (const nom of d.os) {
        const h = H[nom]
        this.tourner(nom, _v.set(h.axe[0], h.axe[1], h.axe[2]), (h.a - h.de) * f.doigts[i], true)
      }
    })
    const h = H[m.pouce.os]
    this.tourner(m.pouce.os, _v.set(h.axe[0], h.axe[1], h.axe[2]), h.a * f.pouce, true)
  }

  /**
   * De combien fermer chaque doigt pour qu'il vienne se poser sur une chose ronde tenue contre la
   * paume, sans y entrer. Tout se déduit de la forme de la main écrite dans la fiche.
   */
  fermeturePour(cote: Cote, rayon: number, jeu: number, appui?: { doigts: Vector3; paume: Vector3; hauteur: number; dessus: number }): Fermeture {
    const m = this.fiche.mains[cote]
    const H = this.fiche.charnieres
    const centre = v3(m.centre).addScaledVector(v3(m.paume), rayon + m.demiEpaisseur + jeu)
    const seg = (a: Vector3, b: Vector3) => {
      const ab = b.clone().sub(a)
      const t = Math.min(Math.max(centre.clone().sub(a).dot(ab) / ab.lengthSq(), 0), 1)
      return a.clone().addScaledVector(ab, t).distanceTo(centre)
    }
    // Quand l'objet est posé sur un appui, les doigts ne passent pas dessous : à quelle hauteur
    // au-dessus de l'appui serait ce point de la main (donné au repos), la main étant sur la prise ?
    const tr = v3(m.travers), dg = v3(m.doigts), pm = v3(m.paume), c0 = v3(m.centre)
    const droite = tr.clone().dot(dg.clone().cross(pm)) > 0
    const T2 = appui ? (droite ? appui.doigts.clone().cross(appui.paume) : appui.paume.clone().cross(appui.doigts)) : null
    const auDessus = (p: Vector3, r: number) => {
      if (!appui || !T2) return true
      const q = p.clone().sub(c0)
      return appui.hauteur + q.dot(tr) * T2.y + q.dot(dg) * appui.doigts.y + q.dot(pm) * appui.paume.y - r >= appui.dessus - 0.001
    }
    const doigts = m.chaine.map((d) => {
      const h1 = H[d.os[0]]
      const h2 = H[d.os[1]]
      let garde = 0
      for (let g = 0; g <= 1.0001; g += 0.01) {
        const a1 = (h1.a - h1.de) * g
        const a2 = a1 + (h2.a - h2.de) * g
        const axe = v3(d.axe)
        // Au repos les doigts sont déjà un peu ouverts : on part de leurs os tels qu'ils sont.
        const o = this.fiche.os
        const p0 = v3(o[d.os[0]].tete)
        const d1 = v3(o[d.os[0]].bout).sub(p0).applyAxisAngle(axe, a1)
        const p1 = p0.clone().add(d1)
        const p2 = p1.clone().add(v3(o[d.os[1]].bout).sub(v3(o[d.os[1]].tete)).applyAxisAngle(axe, a2))
        if (Math.min(seg(p0, p1), seg(p1, p2)) < rayon + d.r + jeu) break
        if (g > 0 && !(auDessus(p1, d.r) && auDessus(p2, d.r))) break
        garde = g
      }
      return garde
    })
    const hp = H[m.pouce.os]
    let pouce = 0
    for (let g = 0; g <= 1.0001; g += 0.01) {
      const p0 = v3(m.pouce.base)
      const p1 = p0.clone().add(v3(m.pouce.dir).multiplyScalar(m.pouce.len).applyAxisAngle(v3(hp.axe), hp.a * g))
      if (seg(p0, p1) < rayon + m.pouce.r + jeu) break
      if (g > 0 && !auDessus(p1, m.pouce.r)) break
      pouce = g
    }
    return { doigts, pouce }
  }

  // ─── Le visage ─────────────────────────────────────────────────────────────────────────────

  /** Les paupières : 0 comme au repos, 1 fermées, en dessous de 0 plus ouvertes. */
  paupieres(k: number): void {
    for (const c of ['L', 'R'] as const) {
      const h = this.fiche.charnieres['lid' + c]
      if (h) this.tourner('lid' + c, _v.set(h.axe[0], h.axe[1], h.axe[2]), h.a * Math.max(k, -0.6), true)
    }
  }

  /** Les yeux rieurs : la paupière du bas monte (0 cachée, 1 au plus haut). Sans effet sur un modèle qui n'en a pas. */
  rieurs(k: number): void { this.volet('lidBas', k) }

  /** Le regard fâché : une paupière au bord en biais descend sur l'œil (0 rangée, 1 en place). Sans effet sur un modèle qui n'en a pas. */
  fronce(k: number): void { this.volet('lidFronce', k) }

  /** Le regard triste : l'inverse, la paupière tombe vers la tempe. Sans effet sur un modèle qui n'en a pas. */
  peine(k: number): void { this.volet('lidPeine', k) }

  /** Une paupière d'expression, rangée hors de l'œil : son os la ramène en place (k de 0 à 1). */
  private volet(os: string, k: number): void {
    for (const c of ['L', 'R'] as const) {
      const h = this.fiche.charnieres[os + c]
      if (h) this.tourner(os + c, _v.set(h.axe[0], h.axe[1], h.axe[2]), h.a * Math.min(Math.max(k, 0), 1), true)
    }
  }

  /**
   * L'ouverture de la bouche de quelqu'un qui parle, à l'instant t (0 fermée, 1 grande ouverte) :
   * des syllabes d'environ un cinquième de seconde, d'ouvertures inégales, et une courte pause
   * toutes les deux secondes environ. Commun à tous les personnages : chacun l'ouvre selon sa
   * propre charnière (fiche.charnieres.jaw). Seul réglage propre à un personnage : son rythme
   * (fiche.parole.rythme, 1 par défaut ; plus grand, il parle plus vite).
   */
  static parole(t0: number, rythme = 1): number {
    const t = t0 * rythme
    const phrase = t % 2.4
    if (phrase > 2.0) return 0                                            // la respiration
    const s = Math.floor(t * 4.6)                                           // la syllabe
    const u = t * 4.6 - s
    const ouverture = 0.55 + 0.45 * Math.abs(Math.sin(s * 12.9898) * 43758.5453 % 1)
    const fin = Math.min(1, (2.0 - phrase) / 0.12)                           // la dernière se referme
    return ouverture * Math.sin(Math.PI * u) ** 2 * fin
  }

  /** La mâchoire : 0 fermée, 1 ouverte en grand. */
  machoire(k: number): void {
    const h = this.fiche.charnieres.jaw
    if (h) this.tourner('jaw', _v.set(h.axe[0], h.axe[1], h.axe[2]), h.a * Math.min(Math.max(k, 0), 1), true)
  }

  /** Les sourcils : hauteur (-1 froncés, 1 levés) et penché (1 : l'air triste, -1 : l'air fâché). */
  sourcils(hauteur: number, penche: number): void {
    const s = this.fiche.visage.sourcils
    if (!s) return
    ;(['L', 'R'] as const).forEach((c, i) => {
      const nom = s.os[i]
      const b = this.os[nom]
      const inv = _q.copy(this.reposParent[nom]).invert()
      b.position.copy(this.reposPos[nom]).add(_v.set(0, hauteur * s.haut, 0).applyQuaternion(inv))
      const a = s.axe[c]
      this.tourner(nom, _v2.set(a[0], a[1], a[2]), (c === 'L' ? 1 : -1) * penche * s.penche, true)
    })
  }

  /** Une retouche de forme (sourire, moue…), dosée de 0 à 1. */
  retouche(nom: string, k: number): void {
    const i = this.peau.morphTargetDictionary?.[nom]
    if (i !== undefined && this.peau.morphTargetInfluences) this.peau.morphTargetInfluences[i] = k
  }

  /**
   * Le visage : un mélange d'expressions de la fiche (nom -> poids), plus ce qui s'y ajoute sur le
   * moment (un clin d'œil, la bouche qui parle).
   */
  exprimer(melange: Record<string, number>, plus: { paupieres?: number; machoire?: number } = {}): void {
    let lid = 0, h = 0, a = 0, jaw = 0, ris = 0, fr = 0, pe = 0
    const r: Record<string, number> = {}
    for (const n of this.fiche.retouches) r[n] = 0
    for (const [nom, w] of Object.entries(melange)) {
      const e = this.fiche.expressions[nom]
      if (!e || w === 0) continue
      lid += (e.paupieres ?? 0) * w
      ris += (e.rieurs ?? 0) * w
      fr += (e.fronce ?? 0) * w
      pe += (e.peine ?? 0) * w
      h += (e.sourcils?.[0] ?? 0) * w
      a += (e.sourcils?.[1] ?? 0) * w
      jaw += (e.machoire ?? 0) * w
      for (const [n, k] of Object.entries(e.retouches ?? {})) r[n] = (r[n] ?? 0) + k * w
    }
    const clin = plus.paupieres ?? 0
    this.paupieres(lid + (1 - lid) * clin)
    this.rieurs(ris * (1 - clin))
    this.fronce(fr)
    this.peine(pe)
    this.sourcils(h, a)
    this.machoire(Math.max(jaw, plus.machoire ?? 0))
    for (const [n, k] of Object.entries(r)) this.retouche(n, k)
  }

  /**
   * Les yeux se tournent vers un point (repère du personnage), ENSEMBLE : une seule direction est
   * calculée depuis le milieu des deux yeux, dans le repère de la tête, puis bornée doucement
   * (côté et haut/bas séparément) à ce que l'œil le moins libre peut montrer. Les deux yeux font
   * ensuite la même rotation à partir de leur repos : ils ne louchent pas et ne divergent jamais,
   * même quand leurs axes s'écartent (yeux de chouette, d'oiseau) ou que la cible est trop loin.
   */
  yeux(cible: Vector3 | null, poids = 1): void {
    const Y = this.fiche.yeux
    const cotes = (['L', 'R'] as const).filter((c) => Y[c] && this.os[Y[c].os])
    if (!cible || poids <= 0) { for (const c of cotes) this.os[Y[c].os].quaternion.copy(this.reposLocal[Y[c].os]); return }
    const tete = this.tour('head')
    const inv = tete.clone().invert()
    const milieu = new Vector3()
    for (const c of cotes) milieu.add(this.position(Y[c].os))
    milieu.divideScalar(Math.max(cotes.length, 1))
    const vers = cible.clone().sub(milieu).applyQuaternion(inv)
    if (vers.z < 0.05 * vers.length()) vers.z = 0.05 * vers.length()      // jamais vers l'arrière
    // Les limites : un œil de dessin animé reste près du centre. Côté : au plus `libre` ;
    // haut et bas : moins (les paupières et le masque cachent vite le bas de l'iris).
    const libre = Math.min(...cotes.map((c) => Y[c].libre), 0.4) * poids
    const doux = (x: number, m: number) => (m > 0 ? m * Math.tanh(x / m) : 0)
    const lacet = doux(Math.atan2(vers.x, vers.z), libre)
    const tangage = doux(Math.atan2(vers.y, Math.hypot(vers.x, vers.z)), libre * 0.6)
    const q = new Quaternion().setFromAxisAngle(_v.set(0, 1, 0), lacet).multiply(new Quaternion().setFromAxisAngle(_v2.set(1, 0, 0), -tangage))
    for (const c of cotes) this.orienter(this.os[Y[c].os], tete.clone().multiply(q).multiply(this.repos[Y[c].os]))
  }

  /**
   * Tourne la tête vers un point (repère du personnage), dans les limites du cou : elle ne se
   * baisse pas plus que `bas`, sinon le menton entrerait dans le col.
   */
  regarder(cible: Vector3, poids: number, lacetMax = 0.6, haut = 0.3, bas = 0.5): void {
    const buste = this.tour('chest')
    const inv = buste.clone().invert()
    const y = this.fiche.yeux
    const o = this.fiche.os.head.tete
    const entre = new Vector3((y.L.centre[0] + y.R.centre[0]) / 2 - o[0], (y.L.centre[1] + y.R.centre[1]) / 2 - o[1], (y.L.centre[2] + y.R.centre[2]) / 2 - o[2])
    const oeil = entre.multiplyScalar(0.85).applyQuaternion(buste).add(this.position('head'))
    const vers = cible.clone().sub(oeil).normalize().applyQuaternion(inv)
    const dev = this.regard().applyQuaternion(inv)
    const lacet = Math.max(-lacetMax, Math.min(lacetMax, Math.atan2(vers.x, vers.z))) - Math.atan2(dev.x, dev.z)
    const tangage = Math.max(-haut, Math.min(bas, Math.asin(-vers.y))) - Math.asin(Math.max(-1, Math.min(1, -dev.y)))
    this.tourner('head', _v.set(1, 0, 0), tangage * poids, false)
    this.tourner('head', _v.set(0, 1, 0), lacet * poids, false)
  }

  /** La direction dans laquelle regarde la tête, là, maintenant. */
  regard(out = new Vector3()): Vector3 {
    return out.set(0, 0, 1).applyQuaternion(this.tour('head'))
  }

  // ─── Ce qui pend ───────────────────────────────────────────────────────────────────────────

  /**
   * Les chaînes souples (pointe de bonnet, pan d'écharpe) : chaque morceau suit l'os qui le porte,
   * puis penche vers le sol, et s'écarte des volumes qu'il doit éviter plutôt que d'y entrer.
   * À appeler après avoir posé le corps et la tête.
   */
  pendre(): void {
    for (const S of this.souples) {
      const tete = this.tour(S.parent)
      const inv = tete.clone().invert()
      const cou = this.position(S.parent)
      const cou0 = v3(this.ficheOs(S.parent).tete)
      const base = v3(S.dir).applyQuaternion(tete)
      const gene = S.evite.map((id) => this.volumes.find((v) => v.v.id === id)?.v)
      S.os.forEach((nom, i) => {
        const o = this.ficheOs(nom)
        const long = v3(o.bout).distanceTo(v3(o.tete))
        const porte = v3(o.bout).sub(v3(o.tete)).normalize().applyQuaternion(tete)
        const veut = base.clone().add(_v.set(0, -S.chutes[i], 0)).normalize()
        // Le bout du morceau (et ce qu'il porte pour le dernier), vu dans le repère du parent au repos.
        const depart = this.position(nom)
        const gras = S.rayons[i] + 0.007 + S.epais[i]
        const plus = i === S.os.length - 1 ? S.bout : 0
        for (let tour = 0; tour < 5; tour++) {
          const bout = depart.clone().addScaledVector(veut, long + plus).sub(cou).applyQuaternion(inv).add(cou0)
          let bouge = false
          gene.forEach((g, j) => {
            if (!g || g.k !== 'e' || S.ignore[i][j]) return
            const r = g.r as V3
            const c = g.c!
            // un œuf tourné (oreille) est compté comme une boule : c'est plus sûr
            const droit = !g.R || (Math.abs(g.R[0] - 1) < 1e-6 && Math.abs(g.R[4] - 1) < 0.03)
            const gros = Math.max(...r) + gras
            const rx = droit ? r[0] + gras : gros
            const ry = droit ? r[1] + gras : gros
            const rz = droit ? r[2] + gras : gros
            const n = Math.hypot((bout.x - c[0]) / rx, (bout.y - c[1]) / ry, (bout.z - c[2]) / rz)
            if (n < 1) {
              bout.set(c[0] + (bout.x - c[0]) / n, c[1] + (bout.y - c[1]) / n, c[2] + (bout.z - c[2]) / n)
              bouge = true
            }
          })
          if (!bouge) break
          veut.copy(bout.sub(cou0).applyQuaternion(tete).add(cou).sub(depart).normalize())
        }
        const q = new Quaternion().setFromUnitVectors(porte, veut).multiply(tete)
        this.orienter(this.os[nom], q.multiply(this.repos[nom]))
      })
    }
    this.rangerQueue()
    this.rangerBras()
  }

  // ─── La queue qui se range (22/12, règle des traversées) ─────────────────────────────────────────────────────

  /** Ce que la queue évite : les solides des meubles et du décor (donnés par le tableau, src/solides.ts). */
  obstacles?: () => { mesh: Object3D; morceaux: Morceau[] }[]
  private pointsQueue?: number[]
  private porteeQueue?: Portee[]
  private porteeBras?: Record<Cote, Portee[]>
  /** Les os qui portent ces points de la peau, et jusqu'où chacun les porte. */
  private portees(points: number[]): Portee[] {
    const { position, skinIndex: si, skinWeight: sw } = this.peau.geometry.attributes, sq = this.peau.skeleton
    const loin = new Map<number, number>()
    for (const i of points) for (let j = 0; j < 4; j++) {
      if (sw.getComponent(i, j) <= 0) continue
      const k = si.getComponent(i, j)
      loin.set(k, Math.max(loin.get(k) ?? 0, _v.fromBufferAttribute(position, i).applyMatrix4(this.peau.bindMatrix).applyMatrix4(sq.boneInverses[k]).length()))
    }
    return [...loin].map(([k, r]) => ({ os: sq.bones[k], r }))
  }
  /** Le tour ajouté à la queue à la dernière image (levée, côté), gardé tant qu'il sert : pas de queue qui clignote. */
  private queueTour: [number, number] = [0, 0]

  /**
   * Une queue rigide (un seul os) passe derrière le personnage, là où il ne regarde pas : devant un mur, sur un seuil,
   * assis contre un dossier, elle y entre (Mila, Lucien, Margot, le Capitaine, Barnabé : relevé de la sonde du 22/12).
   * Après la pose, si la peau de la queue entre de plus de 5 mm dans un solide proche, la queue se relève et s'écarte
   * du plus petit tour qui la sort (essais rangés du plus petit au plus grand). Appelé par pendre().
   */
  rangerQueue(): void {
    const os = this.os.tail
    if (!os || !this.obstacles) return
    const solides = this.obstacles()
    if (!solides.length) return
    const peau = this.peau
    if (!this.pointsQueue) {
      const si = peau.geometry.attributes.skinIndex, sw = peau.geometry.attributes.skinWeight
      const k = peau.skeleton.bones.indexOf(os)
      const l: number[] = []
      for (let i = 0; i < si.count; i++) for (let j = 0; j < 4; j++) if (si.getComponent(i, j) === k && sw.getComponent(i, j) > 0.5) l.push(i)
      const pas = Math.max(1, Math.ceil(l.length / 60))
      this.pointsQueue = l.filter((_, i) => i % pas === 0)
    }
    if (!this.pointsQueue.length) return
    // Rien à portée de la queue telle qu'elle est : elle est libre, sans rien mesurer.
    this.porteeQueue ??= this.portees(this.pointsQueue)
    os.updateMatrixWorld(true)
    const proches = solidesProches(solides, this.porteeQueue)
    if (!proches.length) { this.queueTour = [0, 0]; return }
    const q0 = os.quaternion.clone()
    const p = new Vector3(), loc = new Vector3(), inv = new Matrix4()
    const pire = (a: number, b: number, parmi = solides): number => {
      os.quaternion.copy(q0)
      if (a) this.ajouter('tail', _v.set(1, 0, 0), a)
      if (b) this.ajouter('tail', _v.set(0, 1, 0), b)
      os.updateMatrixWorld(true)
      let d = 0
      const pts = this.pointsQueue!.map((i) => peau.getVertexPosition(i, new Vector3()).applyMatrix4(peau.matrixWorld))
      for (const s of parmi) {
        inv.copy(s.mesh.matrixWorld).invert()
        const e = s.mesh.matrixWorld.getMaxScaleOnAxis()
        for (const w of pts) {
          loc.copy(p.copy(w)).applyMatrix4(inv)
          for (const m of s.morceaux) d = Math.max(d, profondeur(loc, m) * e)
        }
      }
      return d
    }
    const libre = (a: number, b: number) => pire(a, b) < FROLEMENT
    let choix: [number, number] = [0, 0]
    if (pire(0, 0, proches) >= FROLEMENT) {
      if (this.queueTour.some((x) => x) && libre(...this.queueTour)) choix = this.queueTour
      else {
        let mieux = Infinity
        for (const c of ESSAIS_QUEUE) {
          const d = pire(c[0], c[1])
          if (d < FROLEMENT) { choix = c; break }
          if (d < mieux) { mieux = d; choix = c }
        }
      }
    }
    this.queueTour = choix
    os.quaternion.copy(q0)
    if (choix[0]) this.ajouter('tail', _v.set(1, 0, 0), choix[0])
    if (choix[1]) this.ajouter('tail', _v.set(0, 1, 0), choix[1])
    os.updateMatrixWorld(true)
  }

  // ─── Le bras qui se retient (22/12, collisions de Barnabé au casier, d'Hector à sa boîte, de Milo à la table) ───

  /** Les bras sans les gestes libres du moment (mouvoir le tient à jour ; vide s'il n'y en a pas). */
  private readonly brasSans = new Map<string, Quaternion>()
  private pointsBras?: Record<Cote, number[]>

  /**
   * Un geste libre (joie, hausser les épaules, s'étirer…) ne sait pas ce qu'il y a autour : la main entrait dans le meuble
   * d'à côté. Si la peau de l'avant-bras ou de la main entre de plus de 5 mm dans un solide proche, ce bras-là, et lui
   * seul, revient vers sa pose sans le geste, du moins qu'il faut pour en sortir. Appelé par pendre() ; les gestes qui
   * visent quelque chose (donner, montrer, poser) ne sont pas touchés.
   * Les ailes d'un oiseau vont plus loin (24/12) : au repos, elles s'écartent du corps deux fois plus que lui. Là où c'est
   * étroit, elles se serrent contre lui, geste ou pas, du moins qu'il faut (repliAiles) ; pas l'aile qui tient ou montre.
   */
  rangerBras(): void {
    const ailes = this.clips.has('battre') && !this.ailesVues      // une fois par pose : pendre() revient après une main posée
    this.ailesVues = true
    if ((!this.brasSans.size && !ailes) || !this.obstacles) return
    const solides = this.obstacles()
    if (!solides.length) return
    const peau = this.peau
    this.pointsBras ??= { L: this.peauDuBras('L'), R: this.peauDuBras('R') }
    this.porteeBras ??= { L: this.portees(this.pointsBras.L), R: this.portees(this.pointsBras.R) }
    const proches = { L: solidesProches(solides, this.porteeBras.L), R: solidesProches(solides, this.porteeBras.R) }
    if (!proches.L.length && !proches.R.length && !this.repliAiles.L && !this.repliAiles.R) return
    const inverses = (l: { mesh: Object3D }[]) => l.map((s) => new Matrix4().copy(s.mesh.matrixWorld).invert())
    const invProches = { L: inverses(proches.L), R: inverses(proches.R) }
    let inv: Matrix4[] | null = null
    const loc = new Vector3(), w = new Vector3()
    for (const c of ['L', 'R'] as const) {
      if (!proches[c].length) { this.serrerAile(c, 0); continue }
      const noms = this.fiche.bras[c].os
      const geste = noms.map((n) => this.os[n].quaternion.clone())
      const poser = (k: number) => {
        noms.forEach((n, i) => this.os[n].quaternion.slerpQuaternions(geste[i], this.brasSans.get(n)!, k))
        this.os[noms[0]].updateMatrixWorld(true)
      }
      const pire = (k: number): number => {
        if (k > 0) poser(k)
        // Le bras tel qu'il est : seulement ce qui est à sa portée ; déplacé, tout ce qu'il y a autour.
        const parmi = k > 0 ? solides : proches[c], I = k > 0 ? (inv ??= inverses(solides)) : invProches[c]
        let d = 0
        for (const i of this.pointsBras![c]) {
          peau.getVertexPosition(i, w).applyMatrix4(peau.matrixWorld)
          parmi.forEach((s, j) => {
            loc.copy(w).applyMatrix4(I[j])
            for (const m of s.morceaux) d = Math.max(d, profondeur(loc, m) * s.mesh.matrixWorld.getMaxScaleOnAxis())
          })
        }
        return d
      }
      const serrer = () => {
        if (!ailes || this.posees[c]) { this.repliAiles[c] = 0; return }
        const os = this.os[noms[0]], q0 = os.quaternion.clone()
        const plie = (a: number): number => {
          os.quaternion.copy(q0)
          if (a) this.ajouter(noms[0], _v.set(0, 0, 1), c === 'L' ? -a : a)
          os.updateMatrixWorld(true)
          return pire(0)
        }
        let a = 0
        const large = pire(0)
        if (large >= FROLEMENT) {
          a = REPLI
          const serre = plie(a)
          if (serre >= large) a = 0      // serrée, elle n'y gagne rien (le bout touche le sol) : elle reste comme elle est
          else if (serre < FROLEMENT) for (let bas = 0, n = 0; n < 4; n++) { const milieu = (bas + a) / 2; if (plie(milieu) < FROLEMENT) a = milieu; else bas = milieu }
          os.quaternion.copy(q0)
          os.updateMatrixWorld(true)
        }
        this.serrerAile(c, a)
      }
      let mieux = this.brasSans.size ? pire(0) : 0
      if (mieux < FROLEMENT) { serrer(); continue }
      let k = 0
      for (let e = 1; e <= 8; e++) {
        const d = pire(e / 8)
        if (d < mieux) { mieux = d; k = e / 8 }
        if (d < FROLEMENT) break
      }
      // Au plus juste entre le dernier essai qui touche et le premier qui ne touche plus : le bras glisse sans saccade.
      if (mieux < FROLEMENT) for (let bas = k - 1 / 8, n = 0; n < 4; n++) { const milieu = (bas + k) / 2; if (pire(milieu) < FROLEMENT) k = milieu; else bas = milieu }
      poser(k)
      serrer()
    }
  }

  /** De combien chaque aile est serrée contre le corps (radians), gardé d'une image à l'autre : elle se serre vite et se
   *  rouvre doucement, sans saccade. */
  private ailesVues = false
  private readonly repliAiles: Record<Cote, number> = { L: 0, R: 0 }
  private serrerAile(c: Cote, vise: number): void {
    const a = this.repliAiles[c], b = Math.abs(vise - a) < 0.01 ? vise : a + (vise - a) * (vise > a ? 0.6 : 0.12)
    this.repliAiles[c] = b
    if (!b || this.posees[c]) return
    const nom = this.fiche.bras[c].os[0]
    this.ajouter(nom, _v.set(0, 0, 1), c === 'L' ? -b : b)
    this.os[nom].updateMatrixWorld(true)
  }

  /** Des points de la peau de l'avant-bras et de la main (150 au plus). */
  private peauDuBras(c: Cote): number[] {
    const { skinIndex: si, skinWeight: sw } = this.peau.geometry.attributes
    const dans = new Set<number>()
    this.os[this.fiche.bras[c].os[1]].traverse((o) => { const k = this.peau.skeleton.bones.indexOf(o as Bone); if (k >= 0) dans.add(k) })
    const l: number[] = []
    for (let i = 0; i < si.count; i++) {
      let poids = 0
      for (let j = 0; j < 4; j++) if (dans.has(si.getComponent(i, j))) poids += sw.getComponent(i, j)
      if (poids > 0.5) l.push(i)
    }
    const pas = Math.max(1, Math.ceil(l.length / 150))
    return l.filter((_, i) => i % pas === 0)
  }
}

/** Les gestes de la bibliothèque que l'on fait en l'air, sans rien viser (l'accroupi de chaque petit saut, les ailes qui
 *  battent en vol ou sur place) : leurs bras évitent les meubles (rangerBras). */
const GESTES_LIBRES = new Set(['saluer', 'joie', 'hausser', 'etirer', 'sursauter', 'incliner', 'trepigner', 'balancer', 'accroupir', 'battre'])

/** Le plus qu'une aile se serre contre le corps (radians) : la limite de l'épaule (fiche, `amplitudes`). */
const REPLI = 0.5

/** Les tours essayés pour sortir une queue d'un solide (levée autour de x, négatif = vers le haut ; côté autour de y),
 *  du plus petit au plus grand. */
const ESSAIS_QUEUE: [number, number][] = (() => {
  const l: [number, number][] = []
  for (const a of [0, -0.35, -0.7, -1.05, -1.4]) for (const b of [0, 0.5, -0.5, 1, -1]) if (a || b) l.push([a, b])
  return l.sort((x, y) => Math.abs(x[0]) + Math.abs(x[1]) - Math.abs(y[0]) - Math.abs(y[1]))
})()
