// Les papiers du tableau d'enquête (né dans src/enquete.ts, commun depuis « Qui écrit en violet ? », lot JE1) : les poser sur
// la tablette ou dans une case, les envoyer en arc, tenir celui qu'on vient de lire, savoir ce qu'on touche.
//   - une place s'écrit « qui.2 », « tablette.1 » (ou « sol » et « cache », que la page place elle-même) ;
//   - jusqu'à trois papiers, une case les met l'un sous l'autre, aux accroches de l'atelier ; au-delà, ils se serrent sur deux
//     colonnes, un peu plus petits. La tablette partage sa largeur entre ses papiers dès qu'il y en a plus de quatre.
// Rien ici ne sait quelle case est la bonne, et rien ne brille d'avance.
import { AdditiveBlending, Box3, BoxGeometry, Matrix4, Mesh, MeshBasicMaterial, Quaternion, Vector3, type Object3D, type Raycaster, type WebGLRenderer } from 'three'
import { orienter } from './decor'
import { ecrire, type Style } from './lire'
import type { Objet } from './tableau'

export type Case = 'qui' | 'comment' | 'pourquoi'
export const CASES: Case[] = ['qui', 'comment', 'pourquoi']
/** Combien une case et la tablette en tiennent à leur vraie taille. */
export const PLACES = 3, TABLETTE = 4

export interface Papier { id: string; o: Objet; demi: number; large: number; style: Style; texte: string; ou: string; de: { p: Vector3; q: Quaternion; s: number }; t: number }
export interface Zone { nom: string; zone: Mesh; lueur: Mesh }

/** La demi-largeur et la demi-hauteur d'un papier couché (x et z, dans son propre repère, sans sa taille). */
function demis(o: Objet): [number, number] {
  o.racine.updateMatrixWorld(true)
  const inv = o.racine.matrixWorld.clone().invert(), b = new Box3()
  o.racine.traverse((m) => {
    const g = (m as Mesh).geometry
    if (!(m as Mesh).isMesh || !g) return
    g.computeBoundingBox()
    b.union(g.boundingBox!.clone().applyMatrix4(new Matrix4().multiplyMatrices(inv, m.matrixWorld)))
  })
  return [(b.max.x - b.min.x) / 2, (b.max.z - b.min.z) / 2]
}
const balance = new Quaternion(), axeY = new Vector3(0, 1, 0)

export class Papiers {
  readonly liste: Papier[] = []
  readonly zones: Zone[]
  tenu: Papier | null = null

  constructor(private readonly renderer: WebGLRenderer, readonly tableau: Objet) {
    this.zones = Object.entries(tableau.fiche.zones!).map(([nom, z]) => {
      const g = new BoxGeometry(2 * z.demi[0], 2 * z.demi[1], 2 * z.demi[2])
      const zone = new Mesh(g, new MeshBasicMaterial({ visible: false }))
      const lueur = new Mesh(g, new MeshBasicMaterial({ color: '#FFD36B', transparent: true, opacity: 0.14, blending: AdditiveBlending, depthWrite: false }))
      zone.position.set(...z.centre)
      lueur.position.copy(zone.position)
      lueur.visible = false
      tableau.racine.add(zone, lueur)
      return { nom, zone, lueur }
    })
  }

  ajouter(id: string, o: Objet, texte: string, style: Style, ou: string, lignes = 3): Papier {
    const [large, demi] = demis(o)
    const p: Papier = { id, o, demi, large, style, texte, ou, de: { p: o.position.clone(), q: o.tour.clone(), s: o.racine.scale.x }, t: 1 }
    ecrire(this.renderer, o, 'texte', texte, style, lignes)
    this.liste.push(p)
    return p
  }
  de(id: string): Papier | undefined { return this.liste.find((p) => p.id === id) }

  // ─── Les places ───
  private dans(prefixe: string): Papier[] {
    const rang = (p: Papier) => Number(p.ou.split('.')[1])
    return this.liste.filter((p) => p.ou.startsWith(prefixe + '.')).sort((a, b) => rang(a) - rang(b))
  }
  /** La première place libre (« qui.1 »…), ou rien si les `n` places sont prises. */
  libre(prefixe: string, n = Infinity): string | null {
    for (let k = 1; k <= n; k++) if (!this.liste.some((p) => p.ou === `${prefixe}.${k}`)) return `${prefixe}.${k}`
    return null
  }
  /** Envoie un papier à une place du tableau, en arc (`vite` : il y est déjà). Ses voisins se serrent s'il le faut. */
  envoyer(p: Papier, ou: string, vite = false): void {
    if (p.o.racine.parent !== this.tableau.racine) this.tableau.racine.attach(p.o.racine)
    const avant = p.ou
    this.partir(p)
    p.ou = ou
    for (const pre of new Set([avant.split('.')[0], ou.split('.')[0]])) this.serrer(pre, p)
    if (vite) for (const x of this.liste) x.t = 1
  }
  private partir(p: Papier): void { p.de = { p: p.o.position.clone(), q: p.o.tour.clone(), s: p.o.racine.scale.x }; p.t = 0 }
  /** Les papiers d'un même endroit dont la place a bougé y glissent. */
  private serrer(prefixe: string, sauf: Papier): void {
    for (const x of this.dans(prefixe)) if (x !== sauf && x.t >= 1 && x.o.racine.visible && this.cible(x).p.distanceTo(x.o.position) > 0.004) this.partir(x)
  }
  private accroche(nom: string) { return this.tableau.fiche.accroches!.find((a) => a.nom === nom)! }
  /** Où va un papier, tourné comment, à quelle taille. Sur la tablette, l'accroche est le bas du papier (il s'y appuie) : on le
   *  monte de sa demi-hauteur le long de « haut ». */
  cible(p: Papier): { p: Vector3; q: Quaternion; s: number } {
    const [prefixe, rang] = p.ou.split('.'), voisins = this.dans(prefixe), n = voisins.length, i = voisins.indexOf(p)
    if (prefixe === 'tablette') {
      const a = this.accroche('tablette.1'), c = new Vector3(...a.centre), z = this.tableau.fiche.zones!.tablette.demi[0]
      const large = (2 * z) / Math.max(n, 1), s = n > TABLETTE ? Math.min(1, (large - 0.012) / (2 * p.large)) : 1
      if (Number(rang) <= TABLETTE && n <= TABLETTE) c.fromArray(this.accroche(p.ou).centre)
      else c.x = -z + (i + 0.5) * large
      c.addScaledVector(new Vector3(...a.haut).normalize(), p.demi * s + 0.002)
      return { p: c, q: orienter(new Quaternion(), a), s }
    }
    if (n <= PLACES && Number(rang) <= PLACES) return { p: new Vector3(...this.accroche(p.ou).centre), q: orienter(new Quaternion(), this.accroche(p.ou)), s: 1 }
    // Une case serrée : deux colonnes, autant de rangs qu'il faut.
    const a = this.accroche(`${prefixe}.1`), z = this.tableau.fiche.zones![`case.${prefixe}`]
    const rangs = Math.max(PLACES, Math.ceil(n / 2)), l = z.demi[0], h = (2 * z.demi[1]) / rangs
    const s = Math.min(1, (l - 0.008) / (2 * p.large), (h - 0.008) / (2 * p.demi))
    return { p: new Vector3(z.centre[0] + (i % 2 ? l / 2 : -l / 2), z.centre[1] + z.demi[1] - (Math.floor(i / 2) + 0.5) * h, a.centre[2] + 0.001 * i), q: orienter(new Quaternion(), a), s }
  }
  get immobiles(): boolean { return this.liste.every((p) => p.t >= 1) }

  /** Une image de la vie des papiers posés au tableau (pas « sol » ni « cache »). */
  bouger(p: Papier, dt: number, t: number): void {
    const c = this.cible(p)
    if (p.t < 1) {
      p.t = Math.min(1, p.t + dt / 0.8)
      const u = p.t * p.t * (3 - 2 * p.t)
      p.o.position.lerpVectors(p.de.p, c.p, u)
      p.o.position.z += Math.sin(Math.PI * u) * 0.1                // il quitte le mur (ou le sol) en arc
      p.o.tour.slerpQuaternions(p.de.q, c.q, u)
      p.o.racine.scale.setScalar(p.de.s + (c.s - p.de.s) * u)
      return
    }
    // Tenu : il se décolle un peu de sa place et se balance autour de sa normale.
    const tenu = this.tenu === p
    p.o.position.copy(c.p).addScaledVector(new Vector3(0, 1, 0).applyQuaternion(c.q), tenu ? 0.02 : 0)
    p.o.tour.copy(c.q)
    p.o.racine.scale.setScalar(c.s)
    if (tenu) p.o.tour.multiply(balance.setFromAxisAngle(axeY, Math.sin(t * 6) * 0.12))
  }

  // ─── Ce qu'on touche ───
  /** Le papier sous le rayon (le rayon touche aussi ce qui est caché : seulement ceux qu'on voit). */
  sous(r: Raycaster): Papier | undefined {
    const h = r.intersectObjects(this.liste.filter((p) => p.o.racine.visible).map((p) => p.o.racine), true)[0]
    let o: Object3D | null = h?.object ?? null
    while (o && !this.liste.some((p) => p.o.racine === o)) o = o.parent
    return o ? this.liste.find((p) => p.o.racine === o) : undefined
  }
  /** La case (« case.qui »…) ou la « tablette » sous le rayon. */
  zone(r: Raycaster): Zone | undefined {
    const z = this.tableau.racine.visible ? r.intersectObjects(this.zones.map((x) => x.zone), false)[0] : undefined
    return z && this.zones.find((x) => x.zone === z.object)
  }
  /** Où est une place, dans le monde. */
  ou(nom: string): Vector3 | null {
    if (nom.startsWith('papier.')) return this.de(nom.slice(7))?.o.racine.localToWorld(new Vector3(0, 0.002, 0)) ?? null
    return this.zones.find((z) => z.nom === nom)?.zone.getWorldPosition(new Vector3()) ?? null
  }
}
