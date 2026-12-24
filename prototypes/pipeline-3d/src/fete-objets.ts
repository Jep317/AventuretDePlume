// Ce qui brille, roule et vacille dans les objets de la fête (lot FD3, 24/12) : l'atelier fabrique les formes
// (atelier/objets/_fete.py), la page leur donne la lumière. Rien n'est propre à un lieu : la place, la montée et le sommet
// prennent ce dont ils ont besoin.
//   - `Etincelles` : des points de lumière dessinés d'un seul coup (les éclats de la guirlande, les lucioles) ;
//   - `eclats`, `Bocal`, `Flamme` : la guirlande qui scintille, le bocal de lucioles, la flamme des gardiens ;
//   - `LUMIERES`, `couleurDeLanterne` : la couleur de chaque lumière au choix, et celle de deux lumières mêlées ;
//   - `rouler` : les roues de la charrette, d'après le chemin parcouru ;
//   - `encadrer` : l'image de la fête dans son cadre (la carte postale).
import {
  AdditiveBlending, BufferAttribute, BufferGeometry, Color, CylinderGeometry, DoubleSide, Mesh, MeshStandardMaterial, PlaneGeometry, PointLight,
  Points, Quaternion, ShaderMaterial, Vector3, type Object3D, type Texture,
} from 'three'
import { orienter } from './decor'
import { poser } from './etiquette'
import { halo, Lueur } from './lueur'
import type { Objet } from './tableau'

// ─── Des points de lumière ───────────────────────────────────────────────────────────────────────────────────────
const SOMMET = /* glsl */ `
attribute vec3 teinte;
attribute float eclat;
uniform float taille, hauteur;
varying vec3 vTeinte;
void main() {
  vec4 v = modelViewMatrix * vec4(position, 1.0);
  vTeinte = teinte * min(1.0, eclat);
  gl_PointSize = max(1.0, taille * (0.6 + 0.4 * eclat) * hauteur * projectionMatrix[1][1] / -v.z * 0.5);
  gl_Position = projectionMatrix * v;
}`
const COULEUR = /* glsl */ `
uniform sampler2D rond;
varying vec3 vTeinte;
void main() {
  float a = texture2D(rond, gl_PointCoord).a;
  gl_FragColor = vec4(vTeinte * a + vec3(0.6) * vTeinte * a * a, a);
  #include <colorspace_fragment>
}`
/** Un nuage de points lumineux, un seul dessin quel que soit leur nombre. `taille` : le diamètre d'un point (m). */
export class Etincelles {
  readonly o: Points
  private readonly places: BufferAttribute
  private readonly forces: BufferAttribute

  constructor(readonly n: number, taille: number, couleurs: readonly string[]) {
    const g = new BufferGeometry(), teintes = new Float32Array(n * 3)
    for (let k = 0; k < n; k++) new Color(couleurs[k % couleurs.length]).toArray(teintes, k * 3)
    this.places = new BufferAttribute(new Float32Array(n * 3), 3)
    this.forces = new BufferAttribute(new Float32Array(n), 1)
    g.setAttribute('position', this.places)
    g.setAttribute('teinte', new BufferAttribute(teintes, 3))
    g.setAttribute('eclat', this.forces)
    const m = new ShaderMaterial({ vertexShader: SOMMET, fragmentShader: COULEUR, uniforms: { rond: { value: halo() }, taille: { value: taille }, hauteur: { value: 1 } }, blending: AdditiveBlending, transparent: true, depthWrite: false })
    this.o = new Points(g, m)
    this.o.frustumCulled = false                       // les points bougent : leur boîte de départ ne vaut plus
    this.o.onBeforeRender = (r) => { m.uniforms.hauteur.value = r.domElement.height }
  }

  /** Le point `k` : où il est (repère de `o`), et sa force (0 éteint, 1 plein). */
  poser(k: number, x: number, y: number, z: number, force: number): void {
    this.places.setXYZ(k, x, y, z)
    this.forces.setX(k, force)
    this.places.needsUpdate = this.forces.needsUpdate = true
  }
}

const hasard = (k: number): number => { const s = Math.sin(k * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s) }

/** Les éclats de toutes les guirlandes (fete_guirlande_eclats) scintillent, chacun à son tour. À ajouter au même parent
 *  que la scène (`o`) une fois les guirlandes en place ; `avancer(t)` à chaque image ; `force` : 1 la nuit, moins le jour. */
export function eclats(guirlandes: readonly Objet[], parent: Object3D): { o: Points; force: number; avancer(t: number): void } {
  const places = guirlandes.flatMap((g) => {
    g.racine.updateWorldMatrix(true, false)
    return (g.fiche.accroches ?? []).filter((a) => a.nom.startsWith('eclat.')).map((a) => parent.worldToLocal(g.racine.localToWorld(new Vector3(...a.centre))))
  })
  const e = new Etincelles(places.length, 0.17, ['#FFFFFF', '#FFE9B8', '#FFC4D6'])
  const s = {
    o: e.o, force: 1,
    avancer(t: number) {
      // Une lueur légère toujours, et de temps en temps un éclair bref : un miroir qui tourne au bout de son fil.
      places.forEach((p, k) => e.poser(k, p.x, p.y, p.z, s.force * (0.12 + 0.95 * Math.max(0, Math.sin(t * (0.9 + 0.8 * hasard(k)) + 6.28 * hasard(k + 50))) ** 10)))
    },
  }
  s.avancer(0)
  return s
}

// ─── Les lumières de la Lanterne ─────────────────────────────────────────────────────────────────────────────────
/** Les trois lumières que l'enfant peut choisir, et leur couleur ; la flamme des gardiens est toujours là. */
export const LUMIERES = {
  lentille: { objet: 'fete_lentille', couleur: '#FFFFFF' },
  miroir: { objet: 'fete_miroir', couleur: '#FF86AE' },
  lucioles: { objet: 'fete_lucioles', couleur: '#BFE84A' },
} as const
export type Lumiere = keyof typeof LUMIERES
export const COULEUR_FLAMME = '#FFB84A'
/** La couleur de la Grande Lanterne pour une ou deux lumières : deux couleurs se mêlent à parts égales, dans n'importe quel
 *  ordre ; sans choix (une trace perdue), celle de la flamme. */
export function couleurDeLanterne(choix: readonly Lumiere[]): Color {
  const uniques = [...new Set(choix)]
  if (!uniques.length) return new Color(COULEUR_FLAMME)
  const c = new Color(0, 0, 0)
  for (const x of uniques) c.add(new Color(LUMIERES[x].couleur))
  return c.multiplyScalar(1 / uniques.length)
}

/** Le bocal de lucioles : son verre, et les lucioles qui y tournent (fete_lucioles). */
export class Bocal {
  /** 1 la nuit ; un peu moins le jour. */
  force = 1
  private readonly e = new Etincelles(9, 0.085, ['#D8FF6A', '#F2FF9A', '#BFE84A'])

  constructor(o: Objet) {
    const a = o.fiche.accroches!.find((x) => x.nom === 'bocal')!, haut = 0.37, rayon = 0.13     // _fete.py : BOCAL_H, BOCAL_R
    const verre = new Mesh(new CylinderGeometry(rayon, rayon, haut, 28, 1, true), new MeshStandardMaterial({ color: '#D7F0EA', transparent: true, opacity: 0.24, roughness: 0.08, side: DoubleSide, depthWrite: false }))
    verre.position.set(a.centre[0], a.centre[1] + haut / 2, a.centre[2])
    this.e.o.position.set(a.centre[0], a.centre[1] + haut * 0.52, a.centre[2])
    o.racine.add(verre, this.e.o)
  }

  avancer(t: number): void {
    for (let k = 0; k < this.e.n; k++) {
      const v = 0.35 + 0.4 * hasard(k), p = 6.28 * hasard(k + 20), r = 0.045 + 0.045 * Math.sin(t * v * 0.7 + p)
      this.e.poser(k, r * Math.cos(t * v + p), 0.13 * Math.sin(t * v * 0.8 + 2 * p), r * Math.sin(t * v * 1.1 + p), this.force * (0.35 + 0.65 * Math.max(0, Math.sin(t * (1.1 + hasard(k + 7)) + p))))
    }
  }
}

/** La flamme des gardiens (fete_flamme) : elle luit, vacille, et éclaire autour d'elle. */
export class Flamme {
  /** De 0 (éteinte) à 1 ; plus haut, elle grandit (l'allumage de la Lanterne). */
  force = 1
  private readonly lueur = new Lueur(COULEUR_FLAMME, 0.5)
  private readonly lampe?: PointLight

  /** `portee` : la distance qu'elle éclaire (m) ; 0 : aucune lampe de plus (chaque lampe coûte sur un téléphone). */
  constructor(private readonly o: Objet, portee = 3) {
    o.racine.traverse((x) => {
      const m = (x as Mesh).material as MeshStandardMaterial | undefined
      if (m?.isMeshStandardMaterial) { m.emissive = new Color('#FFFFFF'); m.emissiveMap = m.map; m.emissiveIntensity = 0.9 }
      x.castShadow = false
    })
    this.lueur.o.position.y = 0.1
    o.racine.add(this.lueur.o)
    if (portee > 0) { this.lampe = new PointLight('#FFB25A', 1.6, portee, 2); this.lampe.position.y = 0.16; o.racine.add(this.lampe) }
  }

  avancer(t: number, dt = 1 / 60): void {
    const f = Math.max(0.001, this.force), v = Math.sin(t * 9.3) * 0.05 + Math.sin(t * 5.1 + 1) * 0.06 + Math.sin(t * 14.7) * 0.025
    this.o.racine.scale.set(f * (1 - 0.5 * v), f * (1 + v), f * (1 - 0.5 * v))
    this.o.racine.visible = this.force > 0.01
    this.lueur.battre(t, dt)
    if (this.lampe) this.lampe.intensity = 1.6 * f * (1 + 1.5 * v)
  }
}

// ─── La charrette, la carte postale ──────────────────────────────────────────────────────────────────────────────
const AXE = new Vector3(0, 1, 0)
/** Pose les quatre roues (fete_roue) sur la charrette, tournées comme après `metres` en avant (vers son +x). */
export function rouler(charrette: Objet, roues: readonly Objet[], metres: number, rayon = 0.25): void {
  roues.forEach((r, k) => {
    const a = charrette.fiche.accroches!.find((x) => x.nom === `roue.${k}`)!
    if (r.racine.parent !== charrette.racine) charrette.racine.add(r.racine)
    r.racine.position.set(...a.centre)
    // L'axe de la roue (y) regarde dehors : à gauche et à droite, il est dans l'autre sens, et la roue tourne à l'envers.
    orienter(r.racine.quaternion, a).multiply(new Quaternion().setFromAxisAngle(AXE, (-metres / rayon) * Math.sign(a.normale[2])))
  })
}

/** Met une image dans un cadre (fete_cadre_*), rognée au milieu si elle est plus large ou plus haute que lui. */
export function encadrer(cadre: Objet, image: Texture): Mesh {
  const e = cadre.fiche.etiquettes!.find((x) => x.nom === 'image')!
  const t = image.clone(), i = image.image as { width: number; height: number }, k = (e.largeur / e.hauteur) / (i.width / i.height)
  t.repeat.set(Math.min(1, k), Math.min(1, 1 / k))
  t.offset.set((1 - t.repeat.x) / 2, (1 - t.repeat.y) / 2)
  t.needsUpdate = true
  const m = poser(new Mesh(new PlaneGeometry(e.largeur, e.hauteur), new MeshStandardMaterial({ map: t, roughness: 0.75 })), e)
  cadre.racine.add(m)
  return m
}
