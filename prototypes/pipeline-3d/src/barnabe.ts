// Barnabé en un seul maillage à squelette, tel que l'a fabriqué blender/barnabe.py.
//
// Ce fichier ne dessine rien : il lit le modèle (glTF) et sa fiche, puis offre les gestes de
// base dont une scène a besoin. Les mouvements du corps viennent du modèle (« repos »,
// « pencher ») ; les contacts sont posés ici, au moment de jouer : une main ou un pied est
// amené sur un point par cinématique inverse, les doigts se ferment autour d'une charnière.
// Rien ici ne dépend d'un écran : le contrôle sans navigateur (outils/controle.ts) s'en sert aussi.
import { AnimationClip, Bone, Group, Interpolant, Matrix4, Object3D, Quaternion, SkinnedMesh, Vector3 } from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'

type V3 = [number, number, number]
export type Cote = 'L' | 'R'

export interface FicheVolume {
  id: string
  os: string
  partie: string
  genre: 'corps' | 'membre' | 'doigt' | 'souple'
  k: 'e' | 'c'
  couleur: number
  c?: V3
  r: V3 | number
  R?: number[]
  a?: V3
  b?: V3
}
interface FicheDoigt { base: V3; dir: V3; axe: V3; len: [number, number]; r: number; os: [string, string] }
export interface FicheMain {
  os: string
  poignet: V3
  doigts: V3
  paume: V3
  centre: V3
  demiEpaisseur: number
  chaine: FicheDoigt[]
  pouce: { base: V3; dir: V3; len: number; r: number; os: string }
}
export interface Fiche {
  os: Record<string, { tete: V3; bout: V3; parent: string | null }>
  charnieres: Record<string, { axe: V3; de: number; a: number }>
  mains: Record<Cote, FicheMain>
  bras: Record<Cote, { epaule: V3; coude: V3; poignet: V3; charniere: V3; os: [string, string, string] }>
  pieds: Record<Cote, { cheville: V3; hanche: V3; genou: V3; os: [string, string, string] }>
  yeux: Record<Cote, { centre: V3; regard: V3 }>
  bonnet: { dir: V3; chutes: number[]; os: string[]; rayons: number[] }
  volumes: FicheVolume[]
  brasAuRepos: number
  mesures: { points: number; triangles: number; os: number; image: [number, number]; formes: number; blender: string; secondes: number }
}

const v3 = (a: V3) => new Vector3(a[0], a[1], a[2])
const _m = new Matrix4()
const _q = new Quaternion()
const _q2 = new Quaternion()
const _v = new Vector3()
const _v2 = new Vector3()

/** Le repère (x, y, z = x × y) d'une chaîne : sa charnière, son os. */
function repere(charniere: Vector3, le_long: Vector3, out: Quaternion): Quaternion {
  const z = _v.crossVectors(charniere, le_long).normalize()
  const x = _v2.crossVectors(le_long, z).normalize()
  return out.setFromRotationMatrix(_m.makeBasis(x, le_long, z))
}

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

/** Une main posée sur un objet : la fermeture de chaque doigt et du pouce (0 ouvert, 1 fermé). */
export interface Fermeture { doigts: number[]; pouce: number }

export class Barnabe {
  /** À placer dans la scène : sa position et son orientation sont celles du personnage. */
  readonly racine = new Group()
  readonly peau: SkinnedMesh
  readonly os: Record<string, Bone> = {}
  readonly fiche: Fiche
  /** L'orientation de chaque os au repos, dans le repère du personnage. */
  private readonly repos: Record<string, Quaternion> = {}
  private readonly reposLocal: Record<string, Quaternion> = {}
  private readonly reposParent: Record<string, Quaternion> = {}
  private readonly pistes: { os: Bone; repos?: Interpolant; pencher?: Interpolant; depart?: Quaternion }[] = []
  private readonly bassin: { repos?: Interpolant; pencher?: Interpolant; depart?: Vector3; base: Vector3 }
  readonly dureeRepos: number
  readonly dureePencher: number
  private readonly bras: Record<Cote, Chaine>
  private readonly jambes: Record<Cote, Chaine>
  private readonly mainRepos: Record<Cote, Quaternion> = { L: new Quaternion(), R: new Quaternion() }
  readonly longueurBras: number
  /** Ce qui a manqué de portée au dernier appel (0 : la cible était atteinte). */
  manque = { L: 0, R: 0, piedL: 0, piedR: 0 }
  /** Les volumes de contrôle : les formes d'origine, accrochées chacune à son os. */
  readonly volumes: { v: FicheVolume; os: Bone; local: Matrix4; a: Vector3; b: Vector3 }[] = []

  constructor(scene: Group, clips: AnimationClip[], fiche: Fiche) {
    this.fiche = fiche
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
    for (const [nom, b] of Object.entries(this.os)) {
      this.repos[nom] = b.getWorldQuaternion(new Quaternion())
      this.reposLocal[nom] = b.quaternion.clone()
      this.reposParent[nom] = b.parent!.getWorldQuaternion(new Quaternion())
    }
    for (const v of fiche.volumes) {
      const os = this.os[v.os]
      const inv = new Matrix4().copy(os.matrixWorld).invert()
      const local = new Matrix4()
      if (v.k === 'e') {
        const R = v.R!
        local.makeBasis(new Vector3(R[0], R[3], R[6]), new Vector3(R[1], R[4], R[7]), new Vector3(R[2], R[5], R[8])).setPosition(v3(v.c!)).premultiply(inv)
      }
      this.volumes.push({ v, os, local, a: v.a ? v3(v.a).applyMatrix4(inv) : new Vector3(), b: v.b ? v3(v.b).applyMatrix4(inv) : new Vector3() })
    }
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
    // Les mouvements du corps. « repos » tourne en boucle ; « pencher » s'ajoute par-dessus,
    // et la scène choisit de combien (0 : debout, 1 : penché à fond). Seuls comptent les tours
    // des os et le déplacement du bassin. Les poses sont relues à chaque image, sans mémoire :
    // la même heure donne toujours la même pose, quoi que la scène ait posé avant.
    const repos = clips.find((c) => c.name === 'repos')
    const pencher = clips.find((c) => c.name === 'pencher')
    if (!repos || !pencher) throw new Error('Le modèle doit contenir les mouvements « repos » et « pencher ».')
    this.dureeRepos = repos.duration
    this.dureePencher = pencher.duration
    const piste = (c: AnimationClip, nom: string) => (c.tracks.find((k) => k.name === nom) as unknown as { createInterpolant(r?: unknown): Interpolant } | undefined)?.createInterpolant(undefined)
    for (const [nom, os] of Object.entries(this.os)) {
      const p = piste(pencher, `${nom}.quaternion`)
      this.pistes.push({ os, repos: piste(repos, `${nom}.quaternion`), pencher: p, depart: p ? new Quaternion().fromArray(p.evaluate(0) as unknown as number[]).invert() : undefined })
    }
    const hp = piste(pencher, 'hips.position')
    this.bassin = { repos: piste(repos, 'hips.position'), pencher: hp, depart: hp ? new Vector3().fromArray(hp.evaluate(0) as unknown as number[]) : undefined, base: this.os.hips.position.clone() }
  }

  /** Charge le modèle depuis ses octets (aucune image n'est dedans : la page pose la sienne). */
  static async lire(glb: ArrayBuffer, fiche: Fiche): Promise<Barnabe> {
    const gltf = await new GLTFLoader().parseAsync(glb, '')
    return new Barnabe(gltf.scene, gltf.animations, fiche)
  }

  /** Les mouvements du corps à l'instant t, penché de u (0 à 1). À appeler avant tout le reste. */
  corps(t: number, u: number): void {
    const tr = ((t % this.dureeRepos) + this.dureeRepos) % this.dureeRepos
    const tp = Math.min(Math.max(u, 0), 1) * this.dureePencher
    for (const k of this.pistes) {
      if (k.repos) k.os.quaternion.fromArray(k.repos.evaluate(tr) as unknown as number[])
      else k.os.quaternion.copy(this.reposLocal[k.os.name])
      if (k.pencher && tp > 0) k.os.quaternion.multiply(_q.copy(k.depart!).multiply(_q2.fromArray(k.pencher.evaluate(tp) as unknown as number[])))
    }
    const h = this.os.hips.position
    if (this.bassin.repos) h.fromArray(this.bassin.repos.evaluate(tr) as unknown as number[])
    else h.copy(this.bassin.base)
    if (this.bassin.pencher && tp > 0) h.add(_v.fromArray(this.bassin.pencher.evaluate(tp) as unknown as number[]).sub(this.bassin.depart!))
    this.racine.updateMatrixWorld(true)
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
    const tour = this.orientation(m.os).multiply(_q.copy(this.repos[m.os]).invert())
    const repere = tour.clone().multiply(_q.copy(this.mainRepos[cote]).invert())
    const centre = v3(m.centre).sub(v3(m.poignet)).applyQuaternion(tour).add(this.position(m.os))
    const br = this.fiche.bras[cote]
    return { centre, repere, coude: this.position(br.os[1]).sub(this.position(br.os[0])).normalize() }
  }

  /**
   * Pose une main : le milieu de sa paume vient en `centre`, tournée selon `repere` (voir
   * repereMain). Le coude part du côté de `pole`. Tout est dans le repère du personnage.
   */
  poserMain(cote: Cote, centre: Vector3, repere: Quaternion, pole: Vector3): void {
    const m = this.fiche.mains[cote]
    const tour = repere.clone().multiply(this.mainRepos[cote])
    const poignet = centre.clone().sub(v3(m.centre).sub(v3(m.poignet)).applyQuaternion(tour))
    this.manque[cote] = this.ik(this.bras[cote], poignet, pole)
    this.orienter(this.os[m.os], tour.multiply(this.repos[m.os]))
  }

  /** Où sont le milieu de la paume et sa normale, là, maintenant (repère du personnage). */
  paume(cote: Cote): { centre: Vector3; normale: Vector3 } {
    const m = this.fiche.mains[cote]
    const tour = this.orientation(m.os).multiply(_q.copy(this.repos[m.os]).invert())
    return { centre: v3(m.centre).sub(v3(m.poignet)).applyQuaternion(tour).add(this.position(m.os)), normale: v3(m.paume).applyQuaternion(tour) }
  }

  /** Garde un pied posé là où il était au repos : la jambe suit le bassin. */
  poserPieds(): void {
    for (const c of ['L', 'R'] as const) {
      const p = this.fiche.pieds[c]
      const r = this.ik(this.jambes[c], v3(p.cheville), new Vector3(0, 0, 1))
      if (c === 'L') this.manque.piedL = r
      else this.manque.piedR = r
      this.orienter(this.os[p.os[2]], this.repos[p.os[2]])
    }
  }

  /** Tourne un os autour d'un axe donné au repos, à partir de sa pose de repos ou de sa pose du moment. */
  private tourner(nom: string, axe: Vector3, angle: number, depuisRepos: boolean): void {
    const b = this.os[nom]
    const p0 = this.reposParent[nom]
    const d = _q.copy(p0).invert().multiply(_q2.setFromAxisAngle(axe, angle)).multiply(p0)
    b.quaternion.copy(d.multiply(depuisRepos ? this.reposLocal[nom] : b.quaternion))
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
  fermeturePour(cote: Cote, rayon: number, jeu: number): Fermeture {
    const m = this.fiche.mains[cote]
    const H = this.fiche.charnieres
    const centre = v3(m.centre).addScaledVector(v3(m.paume), rayon + m.demiEpaisseur + jeu)
    const seg = (a: Vector3, b: Vector3) => {
      const ab = b.clone().sub(a)
      const t = Math.min(Math.max(centre.clone().sub(a).dot(ab) / ab.lengthSq(), 0), 1)
      return a.clone().addScaledVector(ab, t).distanceTo(centre)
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
      pouce = g
    }
    return { doigts, pouce }
  }

  /** Les paupières : 0 comme au repos (déjà lourdes), 1 fermées. */
  paupieres(k: number): void {
    for (const c of ['L', 'R'] as const) {
      const h = this.fiche.charnieres['lid' + c]
      this.tourner('lid' + c, _v.set(h.axe[0], h.axe[1], h.axe[2]), h.a * k, true)
    }
  }

  /** Ajoute un tour à un os, par-dessus le mouvement du corps (axe dans le repère du personnage au repos). */
  ajouter(nom: string, axe: Vector3, angle: number): void {
    this.tourner(nom, axe, angle, false)
  }

  /**
   * Tourne la tête vers un point (repère du personnage), dans les limites du cou : elle ne se
   * baisse pas plus que `bas`, sinon le museau entrerait dans le col.
   */
  regarder(cible: Vector3, poids: number, lacetMax = 0.6, haut = 0.3, bas = 0.5): void {
    const buste = this.orientation('chest').multiply(_q.copy(this.repos.chest).invert())
    const inv = buste.clone().invert()
    const oeil = new Vector3(0, 0.17, 0.08).applyQuaternion(buste).add(this.position('head'))
    const vers = cible.clone().sub(oeil).normalize().applyQuaternion(inv)
    const dev = this.regard().applyQuaternion(inv)
    const lacet = Math.max(-lacetMax, Math.min(lacetMax, Math.atan2(vers.x, vers.z))) - Math.atan2(dev.x, dev.z)
    const tangage = Math.max(-haut, Math.min(bas, Math.asin(-vers.y))) - Math.asin(Math.max(-1, Math.min(1, -dev.y)))
    this.tourner('head', _v.set(1, 0, 0), tangage * poids, false)
    this.tourner('head', _v.set(0, 1, 0), lacet * poids, false)
  }

  /**
   * La pointe du bonnet retombe : chaque morceau suit la tête, puis penche vers le sol, et
   * s'écarte de la tête et des oreilles plutôt que d'y entrer.
   */
  bonnet(): void {
    const B = this.fiche.bonnet
    const tete = this.orientation('head').multiply(_q.copy(this.repos.head).invert())
    const inv = tete.clone().invert()
    const cou = this.position('head')
    const cou0 = v3(this.fiche.os.head.tete)
    const base = v3(B.dir).applyQuaternion(tete)
    const gene = this.fiche.volumes.filter((v) => v.k === 'e' && (v.id === 'tete' || v.id.startsWith('oreille') || v.id === 'bonnet'))
    B.os.forEach((nom, i) => {
      const o = this.fiche.os[nom]
      const long = v3(o.bout).distanceTo(v3(o.tete))
      const porte = v3(o.bout).sub(v3(o.tete)).normalize().applyQuaternion(tete)
      const veut = base.clone().add(_v.set(0, -B.chutes[i], 0)).normalize()
      // Le bout du morceau (et le pompon pour le dernier), vu dans le repère de la tête au repos.
      const depart = this.position(nom)
      const gras = B.rayons[i] + 0.004
      const plus = i === B.os.length - 1 ? 0.03 : 0
      for (let tour = 0; tour < 3; tour++) {
        const bout = depart.clone().addScaledVector(veut, long + plus).sub(cou).applyQuaternion(inv).add(cou0)
        let bouge = false
        for (const g of gene) {
          const r = g.r as V3
          const c = g.c!
          // les oreilles sont des disques tournés : on les compte comme des boules, c'est plus sûr
          const rx = g.id === 'tete' || g.id === 'bonnet' ? r[0] + gras : Math.max(...r) + gras
          const ry = g.id === 'tete' || g.id === 'bonnet' ? r[1] + gras : rx
          const rz = g.id === 'tete' || g.id === 'bonnet' ? r[2] + gras : rx
          const n = Math.hypot((bout.x - c[0]) / rx, (bout.y - c[1]) / ry, (bout.z - c[2]) / rz)
          if (n < 1 && !(g.id === 'bonnet' && i === 0)) {
            bout.set(c[0] + (bout.x - c[0]) / n, c[1] + (bout.y - c[1]) / n, c[2] + (bout.z - c[2]) / n)
            bouge = true
          }
        }
        if (!bouge) break
        veut.copy(bout.sub(cou0).applyQuaternion(tete).add(cou).sub(depart).normalize())
      }
      const q = new Quaternion().setFromUnitVectors(porte, veut).multiply(tete)
      this.orienter(this.os[nom], q.multiply(this.repos[nom]))
    })
  }

  /** La direction dans laquelle regarde la tête, là, maintenant. */
  regard(out = new Vector3()): Vector3 {
    return out.set(0, 0, 1).applyQuaternion(this.orientation('head').multiply(_q.copy(this.repos.head).invert()))
  }
}
