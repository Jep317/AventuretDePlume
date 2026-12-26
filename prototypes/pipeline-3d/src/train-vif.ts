// Ce qui vit sur le petit train (23/12) : les rayons des roues qui tournent, la bielle qui les suit, la fumée et la vapeur.
// Commun à la page du train (train.ts) et au train qui passe le pont (riviere-monde.ts). Les places viennent des accroches de
// l'objet (atelier/objets/petit_train.py) : roue.*, motrice.*, cheminee, purge.*. L'objet garde des roues pleines : une page
// qui n'emploie pas ce module montre un train immobile, mais entier.
import { BoxGeometry, BufferAttribute, Color, CylinderGeometry, InstancedMesh, Matrix4, Mesh, MeshStandardMaterial, Quaternion, Vector3, type BufferGeometry, type Object3D, type WebGLRenderer } from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { GARES, type Gare } from '../../../src/adventure/histoire/train'
import { plaque, poser, type Etiquette } from './etiquette'
import { Fumee } from './fumee'

interface Accroche { nom: string; centre: number[] }
const teinter = (g: BufferGeometry, teinte: string): BufferGeometry => {
  const c = new Color(teinte), n = g.attributes.position.count, t = new Float32Array(3 * n)
  for (let i = 0; i < n; i++) c.toArray(t, 3 * i)
  return g.setAttribute('color', new BufferAttribute(t, 3))
}
/** Huit rayons et leur bague, pour une roue de rayon 1 posée face à z. */
function rayons(): BufferGeometry {
  const l = Array.from({ length: 4 }, (_, i) => teinter(new BoxGeometry(1.72, 0.09, 0.1).rotateZ((i * Math.PI) / 4), '#D9503C'))
  return mergeGeometries([...l, teinter(new CylinderGeometry(0.27, 0.27, 0.16, 14).rotateX(Math.PI / 2), '#E8BC45')])!
}
const Z = new Vector3(0, 0, 1)
const MANIVELLE = 0.5                    // où la bielle prend la roue, en part de son rayon

export class Roues {
  private readonly roues: Vector3[]
  private readonly bielles: { o: Mesh; milieu: Vector3; r: number }[] = []
  private readonly rayons: InstancedMesh
  private chemin = 0
  constructor(racine: Object3D, accroches: readonly Accroche[] = []) {
    const lire = (debut: string) => accroches.filter((a) => a.nom.startsWith(debut)).map((a) => new Vector3(...(a.centre as [number, number, number])))
    const motrices = lire('motrice.')
    this.roues = [...lire('roue.'), ...motrices]
    this.rayons = new InstancedMesh(rayons(), new MeshStandardMaterial({ vertexColors: true, roughness: 0.6 }), this.roues.length)
    this.rayons.frustumCulled = false
    racine.add(this.rayons)
    for (const s of [-1, 1]) {
      const m = motrices.filter((v) => v.z * s > 0).sort((a, b) => a.x - b.x)
      if (m.length < 2) continue
      const a = m[0], b = m[m.length - 1], long = b.x - a.x, r = a.y
      const bouts = [-long / 2, long / 2].map((x) => teinter(new CylinderGeometry(0.042, 0.042, 0.03, 12).rotateX(Math.PI / 2).translate(x, 0, 0), '#E8BC45'))
      const o = new Mesh(mergeGeometries([teinter(new BoxGeometry(long, 0.036, 0.018), '#AEB6BD'), ...bouts])!, new MeshStandardMaterial({ vertexColors: true, roughness: 0.45 }))
      racine.add(o)
      this.bielles.push({ o, milieu: a.clone().add(b).multiplyScalar(0.5).add(new Vector3(0, 0, s * 0.045)), r: r * MANIVELLE })
    }
    this.avancer(0)
  }
  /** Le train a avancé de `d` mètres (vers son propre +x). */
  avancer(d: number): void {
    this.chemin += d
    const m = new Matrix4(), q = new Quaternion()
    this.roues.forEach((c, i) => {
      const r = c.y
      this.rayons.setMatrixAt(i, m.compose(c, q.setFromAxisAngle(Z, -this.chemin / r), new Vector3(r, r, 0.22)))
    })
    this.rayons.instanceMatrix.needsUpdate = true
    for (const b of this.bielles) {
      const a = -this.chemin / (b.r / MANIVELLE)
      b.o.position.set(b.milieu.x + b.r * Math.cos(a), b.milieu.y + b.r * Math.sin(a), b.milieu.z)
    }
  }
}

/** Une accroche de l'objet, dans le monde. */
export function accrocheMonde(racine: Object3D, accroches: readonly Accroche[] | undefined, nom: string): Vector3 {
  const a = accroches?.find((x) => x.nom === nom)
  if (!a) throw new Error(`pas d'accroche « ${nom} » sur le petit train`)
  return racine.localToWorld(new Vector3(...(a.centre as [number, number, number])))
}

/** Dans cet ordre depuis la locomotive : à la gare du village, le wagon du moulin reste derrière la tour, loin du colis
 *  « Roue de moulin » que l'enfant lit (chapitre de l'horloge). */
const NOMS_DES_WAGONS: readonly Gare[] = ['mirabou', 'rive-est', 'moulin']
/** Le nom d'une gare sur chacun des trois wagons (« plaque.1 » à « plaque.3 »), écrit comme pendant le voyage (src/train.ts).
 *  La page l'appelle une fois le décor monté et la police Andika chargée. */
export function nommerLesWagons(renderer: WebGLRenderer, o: { racine: Object3D; fiche: { etiquettes?: readonly Etiquette[] } }): void {
  NOMS_DES_WAGONS.forEach((id, i) => {
    const e = o.fiche.etiquettes?.find((x) => x.nom === `plaque.${i + 1}`)
    if (e) o.racine.add(poser(plaque(renderer, GARES.find((g) => g.id === id)!.nom, 'Andika', e.largeur, e.hauteur, '#2A1E14', null), e))
  })
}

/** Le petit train d'un seul tenant (objet petit_train : la locomotive et ses trois wagons, comme en voyage), là où la page
 *  le pose ou le fait rouler : ses roues suivent son déplacement, il fume (peu à l'arrêt). La fumée vit dans le même groupe que lui : elle se cache avec son lieu. */
export class TrainVivant {
  private readonly roues: Roues
  private readonly fumee: Fumee
  private readonly avant = new Vector3()
  private prochaine = 0
  /** Un « tchou » à chaque bouffée quand il roule, si la page le veut. */
  tchou: (() => void) | null = null
  constructor(private readonly o: { racine: Object3D; fiche: { accroches?: readonly Accroche[] } }) {
    this.roues = new Roues(o.racine, o.fiche.accroches)
    this.fumee = new Fumee(o.racine.parent!, 14)
    this.avant.copy(o.racine.position)
  }
  image(t: number, dt: number): void {
    const { racine, fiche } = this.o
    const d = racine.position.clone().sub(this.avant), pas = d.dot(new Vector3(1, 0, 0).applyQuaternion(racine.quaternion))
    this.avant.copy(racine.position)
    const saute = d.length() > 2                       // reparti de la gare : il n'a pas roulé jusque-là
    if (!saute && Math.abs(pas) > 1e-5) this.roues.avancer(pas)
    const roule = !saute && dt > 0 && Math.abs(pas) / dt > 0.1
    if (racine.visible && t > this.prochaine) {
      this.prochaine = t + (roule ? 0.34 : 1.3)
      const ou = new Vector3(...(fiche.accroches!.find((a) => a.nom === 'cheminee')!.centre as [number, number, number])).multiply(racine.scale).applyQuaternion(racine.quaternion).add(racine.position)
      this.fumee.cheminee(ou, roule ? (d.x / dt) * 0.35 : 0.12, roule ? 1 : 0.6)
      if (roule) this.tchou?.()
    }
    this.fumee.image(racine.visible ? dt : 9)
  }
}
