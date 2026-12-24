// La marelle de Lulu, à la craie sur le dallage de la place (jeu annexe 20, lot JA7) : une case par mot, deux rangs au
// plus (tout se lit d'un coup d'œil sur un téléphone couché), « Terre » à gauche, « Ciel » au fond. Que des traits et des
// mots à plat, dessinés par le code : rien à fabriquer dans l'atelier.
import { Group, Mesh, MeshStandardMaterial, PlaneGeometry, Vector3, CanvasTexture, SRGBColorSpace, type WebGLRenderer } from 'three'
import { plaque } from './etiquette'
import { CIEL, TERRE } from './marelle.textes'

/** Où elle est tracée (repère de la place) : le milieu du dessin. La partie libre du dallage, devant à droite. */
export const EN: [number, number] = [1.35, 2.5]
export const CASE = { l: 0.7, h: 0.46 }
const BOUT = { l: 0.92, h: 0.34 }, Y = 0.02
const CRAIES = ['#FFFDF4', '#FFE9A6', '#FFD3DC', '#CFEBFF', '#D9F5CF', '#FFDDB8']
/** Le milieu de chaque case (repère du dessin) ; le premier rang est le plus loin de nous. */
export function places(n: number): [number, number][] {
  const loin = Math.ceil(n / 2), rang = (k: number, z: number): [number, number][] => Array.from({ length: k }, (_, i) => [(i - (k - 1) / 2) * CASE.l, z])
  return [...rang(loin, -CASE.h / 2), ...rang(n - loin, CASE.h / 2)]
}
/** Terre est à gauche, pas devant : Plume y attend sans cacher les mots. */
const TERRE_EN: [number, number] = [-1.55, 0.2], CIEL_EN: [number, number] = [0, -CASE.h - BOUT.h / 2]
/** L'image pendant le jeu : au-dessus, un peu en arrière, pour que Plume ne cache pas les mots derrière elle. */
export const VUE = [EN[0] - 0.3, 3.5, EN[1] + 1.0, EN[0] - 0.3, 0, EN[1] - 0.08, 31]
/** Lulu se voit dans l'image large de la place, au bord de sa marelle ; pour jouer, elle vient à côté des cases. */
export const LULU: [number, number, number] = [1.95, 0.15, -0.1], LULU_JOUE: [number, number, number] = [EN[0] + 1.35, EN[1] - 0.45, -0.7]

/** Un cadre à la craie, un peu tremblé (`arrondi` : le Ciel et la Terre). */
function cadre(renderer: WebGLRenderer, l: number, h: number, couleur: string, arrondi: boolean): Mesh {
  const c = document.createElement('canvas'), px = 512, py = Math.round((px * h) / l)
  c.width = px
  c.height = py
  const g = c.getContext('2d')!, m = 16
  g.strokeStyle = couleur
  g.lineJoin = g.lineCap = 'round'
  for (let k = 0; k < 4; k++) {
    g.globalAlpha = 0.4
    g.lineWidth = 9 - k
    g.beginPath()
    const d = (i: number) => Math.sin(k * 2.7 + i * 1.9) * 3
    if (arrondi) g.roundRect(m + d(0), m + d(1), px - 2 * m + d(2), py - 2 * m + d(3), py * 0.42)
    else { g.moveTo(m + d(0), m + d(1)); g.lineTo(px - m + d(2), m + d(3)); g.lineTo(px - m + d(4), py - m + d(5)); g.lineTo(m + d(6), py - m + d(7)); g.closePath() }
    g.stroke()
  }
  const t = new CanvasTexture(c)
  t.colorSpace = SRGBColorSpace
  t.anisotropy = renderer.capabilities.getMaxAnisotropy()
  return new Mesh(new PlaneGeometry(l, h), new MeshStandardMaterial({ map: t, transparent: true, roughness: 1, depthWrite: false }))
}
interface Case { groupe: Group; mats: MeshStandardMaterial[]; en: [number, number] }

export class MarelleCraie {
  readonly groupe = new Group()
  /** Ce qui se touche (navigation.ts) : `marelle#0`… et `marelle#ciel`. */
  readonly zones: Record<string, { centre: [number, number, number]; demi: [number, number, number] }> = {}
  private mots: Case[] = []

  constructor(private readonly renderer: WebGLRenderer) {
    this.groupe.position.set(EN[0], 0, EN[1])
    this.dessiner(CIEL, CIEL_EN, BOUT, '#CFEBFF', true)
    this.dessiner(TERRE, TERRE_EN, BOUT, '#FFDDB8', true)
    this.zones.ciel = { centre: [CIEL_EN[0], 0.02, CIEL_EN[1]], demi: [BOUT.l / 2, 0.02, BOUT.h / 2] }
    this.tracer(['', '', '', ''])
  }
  private dessiner(texte: string, en: [number, number], t: { l: number; h: number }, couleur: string, arrondi = false, famille: string[] = []): Case {
    const g = new Group(), traits = [cadre(this.renderer, t.l, t.h, couleur, arrondi)]
    if (texte) traits.push(plaque(this.renderer, texte, 'Andika', t.l * 0.9, t.h * 0.72, '#FFFFFF', null, 1, 'craie', famille, true))
    for (const [i, m] of traits.entries()) { m.rotation.x = -Math.PI / 2; m.position.y = i * 0.002; m.receiveShadow = true; g.add(m) }
    g.position.set(en[0], Y, en[1])
    this.groupe.add(g)
    const c = { groupe: g, mats: traits.map((m) => m.material as MeshStandardMaterial), en }
    for (const m of c.mats) { m.transparent = true; m.depthWrite = false }
    return c
  }
  /** Les cases d'une phrase (des cases vides : la marelle au repos). */
  tracer(mots: string[]): void {
    for (const c of this.mots) c.groupe.removeFromParent()
    const l = places(mots.length)
    this.mots = mots.map((m, i) => this.dessiner(m, l[i], CASE, CRAIES[i % CRAIES.length], false, mots))
    for (const k of Object.keys(this.zones)) if (k !== 'ciel') delete this.zones[k]
    l.forEach(([x, z], i) => { this.zones[i] = { centre: [x, 0.02, z], demi: [CASE.l / 2 - 0.01, 0.02, CASE.h / 2 - 0.01] } })
  }
  /** Où Plume pose les pattes (repère de la place) : au bas de la case, pour laisser lire la rangée d'après. -1 : Ciel ; -2 : Terre. */
  pas(k: number): Vector3 {
    const [x, z] = k === -1 ? CIEL_EN : k === -2 ? TERRE_EN : this.mots[k].en
    return new Vector3(EN[0] + x, 0, EN[1] + z + (k < 0 ? 0 : 0.1))
  }
  /** À moitié effacées : ce qui a déjà été essayé. */
  ecarter(l: number[]): void { this.mots.forEach((c, i) => c.mats.forEach((m) => (m.opacity = l.includes(i) ? 0.25 : 1))) }
  /** La case frémit (u de 0 à 1). */
  fremir(k: number, u: number): void { const c = this.mots[k]; if (c) c.groupe.rotation.y = 0.12 * Math.sin(u * Math.PI * 6) * (1 - u) }
}
