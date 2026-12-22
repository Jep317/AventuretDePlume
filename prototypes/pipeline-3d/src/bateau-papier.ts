// Jeu annexe 23, le bateau de papier (au petit ruisseau, derrière la poste, lot JA5) : le Capitaine l'a plié dans une
// vieille carte ; l'enfant choisit son nom par une image, l'écrit sur la coque, et on le lance. Le ruisseau l'emporte : on le
// RECROISE au pont, puis au port, puis en mer (`Passage`, une ligne par page). La trace : { nom, jour, vus }.
import { BufferAttribute, BufferGeometry, CatmullRomCurve3, Color, DoubleSide, Group, Mesh, MeshStandardMaterial, Object3D, Vector3, type WebGLRenderer } from 'three'
import { annexes, SANS_ANNEXES, type Trace } from './annexes'
import { gagnerTimbre } from './album'
import * as T from './bateau-papier.textes'
import { plaque } from './etiquette'
import { choisirPuisEcrire } from './image-mot'
import type { Dire } from './panneau'

export const JEU = 'bateau-papier'
export type Escale = 'pont' | 'port' | 'mer'
export type BateauLance = { nom: string; jour: number; vus: string[] }
export const estBateau = (t: Trace): t is BateauLance => { const b = t as Partial<BateauLance> | null; return !!b && typeof b === 'object' && typeof b.nom === 'string' && b.nom.length > 0 && typeof b.jour === 'number' && Array.isArray(b.vus) && b.vus.every((x) => typeof x === 'string') }
export const bateauLance = (): BateauLance | null => annexes.trace(JEU, estBateau)
export const majuscule = (mot: string) => mot.charAt(0).toLocaleUpperCase('fr') + mot.slice(1)

// ─── L'objet : une feuille pliée, le nom sur ses deux flancs ─────────────────────────────────────────────────────
/** Le petit bateau (1 unité de long, la proue vers +x, flottaison à y = 0). */
export function bateauDePapier(renderer: WebGLRenderer, nom: string): Group {
  const g = new Group(), papier = new Color('#F6EBCF'), ombre = new Color('#E2D0A4')
  const tri: [number[], number[], number[], Color][] = []
  const A = [-0.52, 0.27, 0], B = [0.52, 0.27, 0], q = (s: number): number[][] => [[-0.26, -0.07, 0.035 * s], [0.26, -0.07, 0.035 * s], [-0.3, 0.19, 0.105 * s], [0.3, 0.19, 0.105 * s], [0, 0.18, 0.12 * s]]
  for (const s of [1, -1]) {
    const [a, b, c, e, m] = q(s)
    tri.push([a, b, m, papier], [a, m, c, papier], [b, e, m, papier], [A, a, c, ombre], [B, e, b, ombre])
  }
  const [a, b] = q(1), [a2, b2] = q(-1)
  tri.push([a, a2, b, ombre], [b, a2, b2, ombre], [A, a, a2, ombre], [B, b2, b, ombre])
  // Le pli du milieu, qui se dresse comme une voile.
  for (const s of [1, -1]) tri.push([[-0.25, 0.1, 0.05 * s], [0.25, 0.1, 0.05 * s], [0, 0.56, 0], s > 0 ? papier : ombre])
  const pos = new Float32Array(tri.length * 9), col = new Float32Array(tri.length * 9)
  tri.forEach(([x, y, z, k], i) => { pos.set([...x, ...y, ...z], i * 9); for (let j = 0; j < 3; j++) col.set([k.r, k.g, k.b], i * 9 + j * 3) })
  const geo = new BufferGeometry()
  geo.setAttribute('position', new BufferAttribute(pos, 3))
  geo.setAttribute('color', new BufferAttribute(col, 3))
  geo.computeVertexNormals()
  const m = new Mesh(geo, new MeshStandardMaterial({ vertexColors: true, flatShading: true, side: DoubleSide, roughness: 0.95 }))
  m.castShadow = true
  g.add(m)
  for (const s of [1, -1]) {
    const p = plaque(renderer, majuscule(nom), 'Andika', 0.5, 0.15, '#7E3A2A', null)
    p.position.set(0, 0.075, 0.088 * s)
    p.rotation.set(0.26, s > 0 ? 0 : Math.PI, 0, 'YXZ')
    g.add(p)
  }
  g.name = 'bateau-papier'
  return g
}
/** Il tangue un peu. */
export function tanguer(b: Object3D, t: number, fort = 1): void { b.rotation.z = 0.07 * fort * Math.sin(t * 2.1); b.rotation.x = 0.06 * fort * Math.sin(t * 1.7 + 1) }

// ─── Le jeu, au bord du ruisseau ─────────────────────────────────────────────────────────────────────────────────
export interface Hote {
  dire: Dire
  taire(): void
  jour: number
  /** Plume va au bord de l'eau, l'image avec elle. */
  approcher(): Promise<void>
  /** Le bateau se pose sur l'eau, le nom se lit ; puis `partir` : le courant l'emporte. */
  poser(nom: string): Promise<{ partir(): Promise<void> }>
  revenir(): Promise<void>
}
export async function jouerBateau(h: Hote): Promise<boolean> {
  const dire = (r: { qui: string; texte: string }) => h.dire(r.qui, r.texte)
  const venir = h.approcher()
  await dire(bateauLance() ? T.REPROPOSER : T.PROPOSER)
  await venir
  const redire = () => void h.dire(T.CHOISIR.qui, T.CHOISIR.texte)
  redire()
  const x = await choisirPuisEcrire({ titre: T.ECRIT.choisir, ecrire: T.ECRIT.ecrire, qui: 'capitaine', mots: T.NOMS, dire: h.dire, reentendre: redire })
  h.taire()
  if (!x) { await h.revenir(); return false }
  annexes.noter(JEU, { nom: x.mot, jour: h.jour, vus: [] })
  const b = await h.poser(x.mot)
  await dire(T.LANCER)
  const loin = b.partir()
  await dire(T.OU_VA_T_IL)
  await loin
  await h.revenir()
  await gagnerTimbre(JEU, h.dire)
  return true
}

// ─── On le recroise ──────────────────────────────────────────────────────────────────────────────────────────────
export interface OptionsPassage {
  renderer: WebGLRenderer
  parent: Object3D
  ou: Escale
  /** Le chemin sur l'eau (repère du parent) ; il le suit une fois, puis reste au bout, à se balancer. */
  chemin: Vector3[]
  /** Combien de secondes il met, et sa taille (1 : un demi-mètre d'enfant, 0,5 m de long environ). */
  duree: number
  taille: number
  /** Plume est-elle libre de parler (rien ne se joue) ? */
  libre: () => boolean
  dire: (qui: string, texte: string) => Promise<void> | void
  /** Le niveau de l'eau à cet instant (la houle, la marée), ajouté au chemin. */
  niveau?: (t: number) => number
  /** La hauteur du sable, là où la mer se retire : à marée basse le bateau s'y pose, penché ; il flotte quand l'eau revient. */
  fond?: (x: number, z: number) => number
}
/** Le bateau qui passe : créé une fois, `image(dt)` à chaque image. Sans bateau lancé, il n'y a rien. Il part quand Plume
 *  est libre ; elle le voit au milieu du chemin, une seule fois par escale. */
export class Passage {
  private b: Group | null = null
  private t = 0
  private dit = false
  private parti = false
  private readonly c: CatmullRomCurve3
  constructor(private readonly o: OptionsPassage) { this.c = new CatmullRomCurve3(o.chemin) }
  /** Le bateau de l'enfant est-il visible ici (robots) ? */
  get visible(): boolean { return !!this.b && !this.parti }
  /** On ne le montre plus ici (il est déjà reparti plus loin). */
  retirer(): void { this.b?.removeFromParent(); this.parti = true }
  image(dt: number): void {
    const { o } = this
    if (this.parti) return
    if (!this.b) {
      const l = SANS_ANNEXES ? null : bateauLance()
      if (!l || (!o.libre() && !l.vus.includes(o.ou))) return
      this.b = bateauDePapier(o.renderer, l.nom)
      this.b.scale.setScalar(o.taille)
      this.dit = l.vus.includes(o.ou)
      if (this.dit) this.t = o.duree                                  // déjà vu ici : il est au bout du chemin
      o.parent.add(this.b)
    }
    this.t += dt
    const u = Math.min(1, this.t / o.duree), k = u * (1.35 - 0.35 * u), p = this.c.getPointAt(Math.min(1, k)), s = this.c.getTangentAt(Math.min(1, k))
    const eau = p.y + (o.niveau?.(this.t) ?? 0) + 0.012 * Math.sin(this.t * 1.9), sable = (o.fond?.(p.x, p.z) ?? -Infinity) + 0.06 * o.taille
    const pose = eau < sable
    if (pose) this.b.rotation.set(0.16, 0, 0.05)
    else tanguer(this.b, this.t)
    this.b.position.set(p.x, Math.max(eau, sable), p.z)
    this.b.rotation.y = Math.atan2(-s.z, s.x) + (pose ? 0 : 0.2 * Math.sin(this.t * 0.5))
    if (!this.dit && u > 0.35 && o.libre()) {
      this.dit = true
      const l = bateauLance()
      if (l) annexes.noter(JEU, { ...l, vus: [...new Set([...l.vus, o.ou])] })
      void Promise.resolve(o.dire(T.REVU[o.ou].qui, T.REVU[o.ou].texte)).catch(() => {})
    }
  }
}
