// Les colis à étiqueter du courrier du jour (src/adventure/courrier/jeu.ts) : un colis attend par terre, à la poste, avec
// une étiquette blanche ; l'enfant y écrit le mot que dicte Barnabé (src/ecrire.ts) ; le mot se pose sur l'étiquette, en
// lettres attachées, et le colis va en trois bonds contre le comptoir, où il reste jusqu'au soir.
// Le mot ne se voit donc qu'une fois écrit par l'enfant. Le modèle est celui du décor (cloné).
import { type Group, type Mesh, type Object3D, type WebGLRenderer } from 'three'
import { plaque, poser } from './etiquette'
import { jouerSon } from './farces'
import type { ObjetLieu } from './navigation'
import type { Vue } from './camera'

// Repère de la poste : où il attend (à 14 cm de l'aile de Plume ; `A_COTE` : le gros colis de d9-3 est déjà par terre), où il va.
const ICI = { x: 0.88, z: 0.36, lacet: -0.12 }, A_COTE = { x: 0.4, z: 0.48, lacet: -0.05 }, RANGE = { x: 1.2, z: -0.38, lacet: -0.3 }
const TAILLE = 1.35, HAUT = 0.2 * TAILLE
/** Le gros colis du petit mot d9-3, une fois rangé : les autres se posent dessus. */
const GROS = { x: 0.98, haut: 0.2 * 1.7 }
export type GrosColis = 'par-terre' | 'range' | null
const ETIQUETTE = { nom: 'mot', centre: [0, 0.1, 0.11] as [number, number, number], largeur: 0.26, hauteur: 0.13, normale: [0, 0, 1] as [number, number, number] }
const lisse = (u: number) => { const x = Math.min(1, Math.max(0, u)); return x * x * (3 - 2 * x) }

interface Fait { id: string; mot: string }

export class ColisDuCourrier {
  private poses = new Map<string, { o: Group; papier: Mesh; mot: string }>()
  private la = ICI
  private attend: string | null = null
  private jeu: { t: number; duree: number; image: (u: number) => void; tenir: () => void } | null = null
  constructor(private renderer: WebGLRenderer, private muet: boolean) {}

  /** Celui qui attend son étiquette (« colis »), pour la navigation. */
  objet(nom: string): ObjetLieu | undefined { const p = nom === 'colis-a-etiqueter' && this.attend ? this.poses.get(this.attend) : undefined; return p && { racine: p.o } }

  /** Les mots posés sur les étiquettes (robots). */
  get mots(): string[] { return [...this.poses.values()].flatMap((p) => (p.mot ? [p.mot] : [])) }

  /** Met la poste d'accord avec le moteur : le premier colis qui attend, et ceux étiquetés aujourd'hui (`gros` : où est le gros colis). */
  maj(poste: { groupe: Object3D } | undefined, neuf: (() => Group) | null, attendent: readonly string[], faits: readonly Fait[], gros: GrosColis): void {
    if (this.jeu || !poste || !neuf) return
    this.attend = attendent[0] ?? null
    this.la = gros === 'par-terre' ? A_COTE : ICI
    const la = new Set([...(this.attend ? [this.attend] : []), ...faits.map((f) => f.id)])
    for (const [id, p] of this.poses) if (!la.has(id)) { p.o.removeFromParent(); jeter(p.papier); this.poses.delete(id) }
    for (const id of la) if (!this.poses.has(id)) {
      const o = neuf(), papier = this.papier('')
      o.name = `colis-${id}`
      o.scale.setScalar(TAILLE)
      o.add(papier)
      poste.groupe.add(o)
      this.poses.set(id, { o, papier, mot: '' })
    }
    if (this.attend) { const { o } = this.poses.get(this.attend)!; o.position.set(this.la.x, 0, this.la.z); o.rotation.set(0, this.la.lacet, 0) }
    faits.forEach((f, i) => {
      this.ecrire(f.id, f.mot)
      const { o } = this.poses.get(f.id)!
      o.position.set(gros === 'range' ? GROS.x : RANGE.x, this.etage(i, gros), RANGE.z)
      o.rotation.set(0, RANGE.lacet + 0.12 * (i % 3), 0)
    })
  }
  private etage(i: number, gros: GrosColis): number { return (gros === 'range' ? GROS.haut : 0) + i * HAUT }
  private papier(mot: string): Mesh { return poser(plaque(this.renderer, mot, 'Playwrite FR Trad', ETIQUETTE.largeur, ETIQUETTE.hauteur, '#2B3A67', '#FFFDF6'), ETIQUETTE, 0.002) }
  private ecrire(id: string, mot: string): void {
    const p = this.poses.get(id)!
    if (p.mot === mot) return
    p.o.remove(p.papier)
    jeter(p.papier)
    p.mot = mot
    p.o.add((p.papier = this.papier(mot)))
  }

  /** De près, pendant que le mot se pose. */
  vue(): Vue { const { x, z } = this.la; return [x + 0.06, 0.5, z + 1.1, x + 0.02, 0.18, z] }

  /** L'étiquette reçoit le mot de l'enfant : elle grossit un peu, et se pose. */
  poserLeMot(id: string, mot: string): Promise<void> {
    if (!this.poses.has(id)) return Promise.resolve()
    this.ecrire(id, mot)
    const { papier } = this.poses.get(id)!
    let colle = false
    return this.lancer(1.5, (u) => {
      const k = lisse(u / 0.4)
      papier.scale.setScalar(1 + 0.35 * (1 - k))
      papier.position.z = ETIQUETTE.centre[2] + 0.002 + 0.12 * (1 - k)
      if (u > 0.4 && !colle) { colle = true; this.son('toc') }
    })
  }
  /** Trois petits bonds jusqu'au comptoir, sur les colis déjà faits (`rang`). */
  ranger(id: string, rang: number, gros: GrosColis): Promise<void> {
    const p = this.poses.get(id)
    if (!p) return Promise.resolve()
    const { o } = p, de = this.la, x1 = gros === 'range' ? GROS.x : RANGE.x, y1 = this.etage(rang, gros)
    let pose = -1
    return this.lancer(2.1, (u) => {
      const x = Math.min(2.999, u * 3), i = Math.floor(x), w = x - i, k = (i + lisse(w)) / 3
      if (i !== pose) { pose = i; this.son('toc') }
      // Le dernier bond monte sur la pile.
      const base = i === 2 ? y1 * lisse(w * 1.6) : 0
      o.position.set(de.x + (x1 - de.x) * k, base + 0.2 * Math.sin(Math.PI * w), de.z + (RANGE.z - de.z) * k)
      o.rotation.set(0, de.lacet + (RANGE.lacet + 0.12 * (rang % 3) - de.lacet) * k, 0.07 * Math.sin(Math.PI * 2 * w))
    }).then(() => this.son('pouf'))
  }
  private son(s: Parameters<typeof jouerSon>[0]): void { if (!this.muet) jouerSon(s) }
  private lancer(duree: number, image: (u: number) => void): Promise<void> { return new Promise((tenir) => (this.jeu = { t: 0, duree, image, tenir })) }
  image(dt: number): void {
    const j = this.jeu
    if (!j) return
    j.t += dt
    j.image(Math.min(1, j.t / j.duree))
    if (j.t >= j.duree) { this.jeu = null; j.tenir() }
  }
  /** La page recommence : rien ne reste en l'air. */
  vider(): void { this.jeu = null; for (const p of this.poses.values()) { p.o.removeFromParent(); jeter(p.papier) } this.poses.clear(); this.attend = null }
}
function jeter(m: Mesh): void { const x = m.material as unknown as { map?: { dispose(): void } | null; dispose(): void }; x.map?.dispose(); x.dispose(); m.geometry.dispose() }
