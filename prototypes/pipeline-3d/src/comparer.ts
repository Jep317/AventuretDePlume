// Comparer deux choses posées côte à côte (lot EG du mystère, 24/12) : deux écritures d'abord, les montres de l'horloge
// détraquée ensuite. Rien ici ne sait ce que l'on compare, ni ce qui est juste.
//   - `poser` : une chose quitte sa place et va, en arc, sur l'emplacement libre. Les deux sont agrandies DU MÊME facteur :
//     de grosses lettres restent plus grosses que des petites, une petite montre plus petite qu'une grande ;
//   - quand les deux sont là, la caméra se met en face et n'en bouge plus ;
//   - la loupe : on touche une chose, elle vient en grand devant l'autre ; on touche encore, elle retourne à côté. Les deux
//     sont vues par la MÊME loupe (même grossissement), réglée pour que la plus petite des écritures se lise ;
//   - `demander` : deux boutons écrits. La page dit si la réponse est bonne (le moteur la juge) ; sinon l'aide suivante, une
//     par une, puis on redemande. Jamais « tu as faux », rien ne brille, aucune des deux choses ni aucun bouton n'est désigné ;
//   - `ranger` : chaque chose revient exactement d'où elle venait.
import { Box3, MathUtils, Matrix4, PointLight, Quaternion, Vector3, type Mesh, type Object3D, type Raycaster } from 'three'
import { montrerBoutons, type Option } from './boutons'
import type { Camera, Vue } from './camera'
import { hauteurEcran, SEUIL } from './lisible'
import { relancer, type Relance } from './relance'
import type { Objet } from './tableau'

/** Un rectangle tourné quelque part : la face d'une chose (dans son repère) ou un emplacement (dans le monde), en mètres. */
export interface Rectangle { centre: Vector3; normale: Vector3; haut: Vector3; largeur: number; hauteur: number }
/** `profondeur` : l'épaisseur de la chose (une feuille : rien ; un réveil : ce qui vient vers l'œil paraît plus grand). */
/** `entiere` : la loupe montre la chose entière (une montre ouverte : son cadran et son petit mot), pas seulement son premier écrit. */
/** `changer` : la chose prend l'allure qu'elle a pendant qu'on la compare (une feuille neutre : src/feuille.ts), puis la sienne. */
export interface AComparer { id: string; racine: Object3D; face: Rectangle; profondeur: number; entiere?: boolean; changer?(compare: boolean): void }
export type Cote = 0 | 1

/** Les noms des deux étiquettes vierges qu'un meuble déclare pour servir d'emplacements. */
export const COTES = ['comparer.gauche', 'comparer.droite'] as const

type Etiquette = NonNullable<Objet['fiche']['etiquettes']>[number]
function etiquette(o: Objet, nom: string): Etiquette {
  const e = o.fiche.etiquettes?.find((x) => x.nom === nom)
  if (!e) throw new Error(`« ${o.id} » n'a pas d'étiquette « ${nom} ».`)
  return e
}

/** Les emplacements d'un meuble, là où il est maintenant. */
export function emplacementsDe(o: Objet, noms: readonly [string, string] = COTES): [Rectangle, Rectangle] {
  o.racine.updateWorldMatrix(true, false)
  const M = o.racine.matrixWorld, s = o.racine.getWorldScale(new Vector3()).x
  const un = (nom: string): Rectangle => {
    const e = etiquette(o, nom)
    return {
      centre: new Vector3(...e.centre).applyMatrix4(M),
      normale: new Vector3(...e.normale).transformDirection(M), haut: new Vector3(...(e.haut ?? [0, 1, 0])).transformDirection(M),
      largeur: e.largeur * s, hauteur: e.hauteur * s,
    }
  }
  return [un(noms[0]), un(noms[1])]
}

/** Une chose à comparer : on regarde le côté qui porte l'étiquette `nom` (le texte d'un papier, le cadran d'une montre),
 *  et la chose entière doit tenir dans l'emplacement. */
export function aComparer(o: Objet, nom: string): AComparer {
  const e = etiquette(o, nom)
  const normale = new Vector3(...e.normale).normalize(), haut = new Vector3(...(e.haut ?? [0, 1, 0])).normalize()
  // La boîte de la chose, dans son repère, tournée selon la face : x à droite, y en haut, z vers celui qui regarde.
  o.racine.updateWorldMatrix(true, true)
  const versFace = base(normale, haut).invert().multiply(o.racine.matrixWorld.clone().invert())
  const b = new Box3()
  o.racine.traverse((m) => {
    const g = (m as Mesh).geometry
    if (!(m as Mesh).isMesh || !m.visible || !g) return
    g.computeBoundingBox()
    b.union(g.boundingBox!.clone().applyMatrix4(new Matrix4().multiplyMatrices(versFace, m.matrixWorld)))
  })
  const c = b.getCenter(new Vector3()), t = b.getSize(new Vector3())
  // Le dos de la chose, pas son milieu : c'est lui qui se pose sur l'emplacement.
  c.z = b.min.z
  return { id: o.id, racine: o.racine, face: { centre: c.applyMatrix4(base(normale, haut)), normale, haut, largeur: t.x, hauteur: t.y }, profondeur: t.z }
}
const base = (n: Vector3, haut: Vector3) => new Matrix4().makeBasis(new Vector3().crossVectors(haut, n), haut, n)

/** Le facteur commun : la plus gênée des choses remplit la place. `tailles` : [largeur, hauteur, épaisseur] ; `d` : la distance
 *  de l'œil au fond, car le devant d'une chose épaisse, plus près, paraît plus grand. */
export function facteurCommun(tailles: [number, number, number?][], place: [number, number], d = Infinity): number {
  return Math.min(...tailles.flatMap(([l, h, e = 0]) => [place[0] / (l + (place[0] * e) / d), place[1] / (h + (place[1] * e) / d)]))
}

/** Les bords de l'écran pris par la page (points) : la bulle en haut, les deux boutons en bas, les ronds du coin à gauche. */
export interface Bords { gauche: number; droite: number; haut: number; bas: number }
export function bordsDePage(): Bords {
  const enchaine = document.documentElement.classList.contains('enchaine')     // (src/enchaine.ts)
  return { gauche: enchaine ? 136 : 24, droite: 24, haut: innerHeight <= 480 ? 56 : 76, bas: innerHeight <= 480 ? (enchaine ? 56 : 96) : 124 }
}

/** L'œil en face des deux emplacements, assez près pour qu'ils remplissent la partie libre de l'écran. Rend la vue, les
 *  points d'écran par mètre sur les emplacements, et la distance. */
export function vueEnFace(places: [Rectangle, Rectangle], fov: number, ecran: { l: number; h: number }, bords: Bords): { vue: Vue; ppm: number; d: number; milieu: Vector3 } {
  const n = places[0].normale, haut = places[0].haut, droite = new Vector3().crossVectors(haut, n)
  // Les emplacements dans le plan qui leur fait face.
  let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity
  for (const p of places) {
    const x = p.centre.dot(droite), y = p.centre.dot(haut)
    x0 = Math.min(x0, x - p.largeur / 2); x1 = Math.max(x1, x + p.largeur / 2)
    y0 = Math.min(y0, y - p.hauteur / 2); y1 = Math.max(y1, y + p.hauteur / 2)
  }
  const ppm = Math.min(Math.max(120, ecran.l - bords.gauche - bords.droite) / (x1 - x0), Math.max(80, ecran.h - bords.haut - bords.bas) / (y1 - y0))
  const d = ecran.h / (2 * ppm * Math.tan(MathUtils.degToRad(fov / 2)))
  const milieu = droite.clone().multiplyScalar((x0 + x1) / 2).addScaledVector(haut, (y0 + y1) / 2).addScaledVector(n, places[0].centre.dot(n))
  // Le milieu des emplacements au milieu de la partie libre, pas de l'écran.
  const vise = milieu.clone().addScaledVector(droite, -(bords.gauche - bords.droite) / 2 / ppm).addScaledVector(haut, (bords.haut - bords.bas) / 2 / ppm)
  const o = vise.clone().addScaledVector(n, d)
  return { vue: [o.x, o.y, o.z, vise.x, vise.y, vise.z], ppm, d, milieu }
}

interface Pose { p: Vector3; q: Quaternion; s: number }
interface Posee {
  x: AComparer
  cote: Cote
  /** D'où elle vient : son porteur et sa place chez lui, sa taille dans le monde. */
  chez: { parent: Object3D; p: Vector3; q: Quaternion; e: Vector3 }
  taille: number
  de: Pose
  vers: Pose
  t: number
  /** La hauteur de l'arc du trajet (0 : sans arc). */
  arc: number
  /** Elle rentre chez elle. */
  part: boolean
  arrivee: (() => void)[]
}

export interface Demande {
  /** Les deux réponses, toujours dans le même ordre d'une question à l'autre. */
  boutons: [Option, Option]
  /** La réponse est-elle bonne ? (le moteur, ou la règle du banc) */
  juger: (id: string) => boolean | Promise<boolean>
  /** Après une réponse qui ne va pas : la première, puis la suivante ; la dernière se répète. Elles disent quoi regarder,
   *  jamais la réponse. */
  aides: (() => Promise<void>)[]
  /** Si l'enfant ne touche rien (src/relance.ts). */
  relances?: Relance[]
  occupe?: () => boolean
}
export interface Reponse { id: string; essais: number }

const LOUPE_AU_PLUS = 6, LOUPE_AU_MOINS = 1
/** De combien la chose passe devant l'autre quand elle est sous la loupe, en part de la distance de l'œil. */
const DEVANT = 0.18
const ECLAT = 1.1

export class Comparer {
  private posees: Posee[] = []
  private avant: { vue: Vue; proche: number; haut: number } | null = null
  /** Une lumière à la place de l'œil, la même pour les deux : un mur que la fenêtre rase laisse les papiers gris. */
  private readonly lampe = new PointLight('#FFF3DC', 0, 2, 0)
  private face: ReturnType<typeof vueEnFace> | null = null
  private loupe: Cote | null = null
  private readonly retour: HTMLButtonElement
  private readonly recadrer = () => { if (this.avant) { this.viser(); this.cam.poser(this.face!.vue, true); this.lampe.position.fromArray(this.face!.vue) } }

  constructor(private readonly cam: Camera, private readonly places: [Rectangle, Rectangle], private readonly bords: () => Bords = bordsDePage, private readonly duree = 0.8,
    /** La lumière sur les deux choses : 0 dehors, où le soleil suffit (les feuilles sortaient toutes blanches). */
    private readonly eclat = ECLAT) {
    const b = (this.retour = document.createElement('button'))
    b.id = 'comparer-les-deux'
    b.type = 'button'
    b.textContent = 'Voir les deux'
    b.hidden = true
    Object.assign(b.style, { position: 'fixed', right: 'max(12px, env(safe-area-inset-right))', top: 'max(12px, env(safe-area-inset-top))', zIndex: '7', fontSize: '18px', padding: '8px 14px' })
    b.onclick = () => this.regarder(null)
    document.body.append(b)
    cam.R.monde.add(this.lampe)
  }

  /** Les deux choses sont posées, et arrivées. */
  get pret(): boolean { return this.la().length === 2 && this.posees.every((p) => p.t >= 1) }
  /** Ce qui est posé, à gauche puis à droite. */
  get ids(): [string | null, string | null] { return [0, 1].map((c) => this.la().find((p) => p.cote === c)?.x.id ?? null) as [string | null, string | null] }
  private la(): Posee[] { return this.posees.filter((p) => !p.part) }

  /** Pose une chose sur l'emplacement libre (gauche, puis droite), ou sur celui de `voulu` (deux montres gardent leur côté, quel que
   *  soit l'ordre où l'enfant les prend). Rend faux si la place est prise ou si elle y est déjà. */
  async poser(x: AComparer, voulu?: Cote): Promise<boolean> {
    if (this.posees.some((p) => p.x.id === x.id)) return false
    const la = this.la(), cote = ([0, 1] as const).find((c) => (voulu ?? c) === c && !la.some((p) => p.cote === c))
    if (cote === undefined) return false
    const r = x.racine, parent = r.parent
    if (!parent) throw new Error(`« ${x.id} » n'est pas dans l'image.`)
    const chez = { parent, p: r.position.clone(), q: r.quaternion.clone(), e: r.scale.clone() }
    this.cam.R.monde.attach(r)
    const de = lire(r)
    const p: Posee = { x, cote, chez, taille: de.s, de, vers: de, t: 0, arc: 0.1, part: false, arrivee: [] }
    this.posees.push(p)
    x.changer?.(true)
    this.viser()
    const arrivee = this.attendre(p)
    if (la.length) await Promise.all([arrivee, this.approcher()])
    else await arrivee
    return true
  }

  /** Reprend une chose : elle retourne d'où elle vient, l'emplacement est libre ; la caméra aussi revient d'où elle venait
   *  (ou va à `vue`), pour en choisir une autre. */
  async reprendre(id: string, vue?: Vue): Promise<void> {
    const p = this.la().find((y) => y.x.id === id)
    if (!p) return
    this.regarder(null)
    p.part = true
    p.arc = 0.1
    this.versChezElle(p)
    this.viser()
    await Promise.all([this.attendre(p), this.eloigner(vue)])
  }

  /** Tout revient à sa place, la caméra aussi. */
  async ranger(vue?: Vue): Promise<void> {
    await Promise.all(this.la().map((p) => this.reprendre(p.x.id, vue)))
  }

  /** Met une des deux choses sous la loupe (null : les deux côte à côte). */
  regarder(cote: Cote | null): void {
    if (cote === this.loupe || (cote !== null && !this.pret)) return
    this.loupe = cote
    this.retour.hidden = cote === null
    for (const p of this.la()) p.arc = 0
    this.viser()
  }

  /** L'enfant a touché l'image : la loupe s'ouvre sur la chose touchée ; ouverte, elle se ferme. Rend faux si ce toucher
   *  ne regardait pas la comparaison. */
  toucher(rayon: Raycaster): boolean {
    if (!this.avant) return false
    if (this.loupe !== null) { this.regarder(null); return true }
    const cote = this.sous(rayon)
    if (cote === null || !this.pret) return false
    this.regarder(cote)
    return true
  }
  /** La chose sous le doigt. */
  sous(rayon: Raycaster): Cote | null {
    const la = this.la(), t = rayon.intersectObjects(la.map((p) => p.x.racine), true)[0]
    for (let o: Object3D | null = t?.object ?? null; o; o = o.parent) { const p = la.find((y) => y.x.racine === o); if (p) return p.cote }
    return null
  }

  /** Pose la question jusqu'à la bonne réponse. Rend null si la page a retiré les boutons (`cacherBoutons`). */
  async demander(d: Demande): Promise<Reponse | null> {
    for (let essais = 1; ; essais++) {
      const choix = montrerBoutons(d.boutons)
      relancer(choix, d.relances ?? [], d.occupe)
      const id = await choix
      if (id === null) return null
      if (await d.juger(id)) return { id, essais }
      this.regarder(null)                      // l'aide parle des deux
      await d.aides[Math.min(essais, d.aides.length) - 1]?.()
    }
  }

  image(dt: number): void {
    this.lampe.intensity = MathUtils.clamp(this.lampe.intensity + (this.avant ? dt : -dt) * this.eclat, 0, this.eclat)
    for (const p of this.posees) {
      if (p.t >= 1) continue
      p.t = Math.min(1, p.t + dt / this.duree)
      const k = MathUtils.smoothstep(p.t, 0, 1), r = p.x.racine
      r.position.lerpVectors(p.de.p, p.vers.p, k).addScaledVector(this.places[p.cote].normale, Math.sin(Math.PI * k) * p.arc)
      r.quaternion.slerpQuaternions(p.de.q, p.vers.q, k)
      r.scale.setScalar(MathUtils.lerp(p.de.s, p.vers.s, k))
      if (p.t < 1) continue
      if (p.part) {
        p.chez.parent.add(r)
        r.position.copy(p.chez.p)
        r.quaternion.copy(p.chez.q)
        r.scale.copy(p.chez.e)
        p.x.changer?.(false)
      }
      for (const f of p.arrivee.splice(0)) f()
    }
    this.posees = this.posees.filter((p) => !p.part || p.t < 1)
  }

  /** Pour les robots : ce qui est posé, la taille de chaque écriture à l'écran, la loupe. */
  etat() {
    const c = this.cam.R.camera
    c.updateMatrixWorld()
    return {
      ids: this.ids, pret: this.pret, loupe: this.loupe, ouvert: !!this.avant,
      choses: this.la().map((p) => ({ id: p.x.id, cote: p.cote, facteur: p.x.racine.scale.x / p.taille, px: ecritDe(p.x).map((m) => Math.round(hauteurEcran(m, c) * 10) / 10) })),
    }
  }

  // ─── Où va chaque chose ───
  private attendre(p: Posee): Promise<void> { return new Promise((ok) => (p.t >= 1 ? ok() : p.arrivee.push(ok))) }
  private mesurer(): void {
    const c = this.cam.R.camera
    this.face = vueEnFace(this.places, c.fov, { l: innerWidth, h: innerHeight }, this.bords())
  }
  private async approcher(): Promise<void> {
    if (!this.avant) {
      this.avant = { vue: this.cam.demandee(), proche: this.cam.R.orbit.minDistance, haut: this.cam.R.orbit.maxPolarAngle }
      addEventListener('resize', this.recadrer)
    }
    this.cam.figee = true
    this.cam.R.orbit.minDistance = 0.1
    this.cam.R.orbit.maxPolarAngle = Math.PI       // bien en face : la caméra commune reste un peu au-dessus de l'horizontale
    this.mesurer()
    this.lampe.position.fromArray(this.face!.vue)
    await this.cam.aller(this.face!.vue, 1.1, { brute: true })
  }

  private async eloigner(vue?: Vue): Promise<void> {
    const avant = this.avant
    if (!avant) return
    this.avant = null
    removeEventListener('resize', this.recadrer)
    await this.cam.aller(vue ?? avant.vue, 1.1, { brute: true })
    if (this.avant) return                     // on compare déjà autre chose
    this.cam.R.orbit.minDistance = avant.proche
    this.cam.R.orbit.maxPolarAngle = avant.haut
    this.cam.figee = false
  }

  /** Recalcule où vont les choses posées (une de plus, une de moins, la loupe). */
  private viser(): void {
    const la = this.la()
    if (!la.length) return
    const [a, b] = this.places
    this.mesurer()
    const f = this.face!
    const k = facteurCommun(la.map((p) => taille(p, 1)), [Math.min(a.largeur, b.largeur), Math.min(a.hauteur, b.hauteur)], f.d)
    const grossir = this.loupe !== null ? this.grossissement(la, k) : 1
    for (const p of la) {
      const e = this.places[p.cote]
      const q = new Quaternion().setFromRotationMatrix(base(e.normale, e.haut).multiply(base(p.x.face.normale, p.x.face.haut).invert()))
      const sous = this.loupe === p.cote, s = p.taille * k * (sous ? grossir : 1)
      // Sous la loupe : ce qu'on y regarde (l'écrit, sinon toute la face) au milieu des deux places, devant l'autre chose.
      const centre = sous ? this.regard(p.x) : p.x.face.centre
      const ou = sous ? f.milieu.clone().addScaledVector(e.normale, f.d * DEVANT) : e.centre.clone().addScaledVector(e.normale, 0.002)
      this.envoyer(p, { p: ou.sub(centre.clone().multiplyScalar(s).applyQuaternion(q)), q, s })
    }
  }
  private regard(x: AComparer): Vector3 {
    const m = x.entiere ? null : ecritDe(x)[0]
    if (!m) return x.face.centre
    x.racine.updateWorldMatrix(true, true)
    return x.racine.worldToLocal(m.getWorldPosition(new Vector3()))
  }
  /** Le grossissement de la loupe, le même pour les deux : la plus petite écriture passe le seuil de lecture (src/lisible.ts) ;
   *  sans écriture (une montre), la plus grande des deux choses remplit la partie libre de l'écran. */
  private grossissement(la: Posee[], k: number): number {
    const f = this.face!, b = this.bords(), ppm = f.ppm / (1 - DEVANT)
    const hauts = la.filter((p) => !p.x.entiere).flatMap((p) => ecritDe(p.x).map((m) => (m.userData.ecrit as { haut: number }).haut * p.taille * k * ppm))
    const remplir = facteurCommun(la.map((p) => taille(p, k * ppm)), [innerWidth - b.gauche - b.droite, innerHeight - b.haut - b.bas], f.d * (1 - DEVANT) * ppm)
    return MathUtils.clamp(hauts.length ? Math.max(remplir, (SEUIL * 1.15) / Math.min(...hauts)) : remplir, LOUPE_AU_MOINS, LOUPE_AU_PLUS)
  }
  private envoyer(p: Posee, vers: Pose): void {
    p.de = lire(p.x.racine)
    p.vers = vers
    p.t = 0
  }
  private versChezElle(p: Posee): void {
    p.chez.parent.updateWorldMatrix(true, false)
    const m = p.chez.parent.matrixWorld.clone().multiply(new Matrix4().compose(p.chez.p, p.chez.q, p.chez.e))
    const pos = new Vector3(), q = new Quaternion(), e = new Vector3()
    m.decompose(pos, q, e)
    this.envoyer(p, { p: pos, q, s: e.x })
  }
}

/** Largeur, hauteur et épaisseur d'une chose posée, à `k` fois sa vraie taille. */
const taille = (p: Posee, k: number): [number, number, number] => [p.x.face.largeur * p.taille * k, p.x.face.hauteur * p.taille * k, p.x.profondeur * p.taille * k]
const lire = (r: Object3D): Pose => ({ p: r.position.clone(), q: r.quaternion.clone(), s: r.scale.x })
/** Les plaques écrites d'une chose (etiquette.ts), celles qu'on voit. */
function ecritDe(x: AComparer): Mesh[] {
  const l: Mesh[] = []
  x.racine.traverseVisible((o) => { if ((o.userData.ecrit as { texte?: string } | undefined)?.texte) l.push(o as Mesh) })
  return l
}
