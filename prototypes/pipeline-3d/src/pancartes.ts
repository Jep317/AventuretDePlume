// Les pancartes de bois d'un lieu (jeu annexe 24) : un poteau, une planche, un texte peint (src/etiquette.ts). Chevrette
// les mélange, l'enfant les range : le décor montre toujours l'état du jeu, sans que la page s'en occupe (`suivre`).
import { BoxGeometry, Group, Mesh, MeshStandardMaterial, Vector3 } from 'three'
import { plaque } from './etiquette'
import { melange, Rangement, textesDe } from './panneaux'
import { LIEUX } from './panneaux.textes'
import type { Rendu } from './rendu'
import type { Objet } from './tableau'

/** Où chaque pancarte est plantée : [x, z, lacet]. */
export type Places = Record<string, [number, number, number]>
const L = 0.98, H = 0.44, HAUT = 0.92

export class Pancartes {
  private readonly objets = new Map<string, { racine: Group; texte: Mesh | null }>()
  constructor(readonly R: Rendu, readonly lieu: string, places: Places, sol: (x: number, z: number) => number) {
    const bois = new MeshStandardMaterial({ color: '#B98552', roughness: 0.9, flatShading: true }), sombre = new MeshStandardMaterial({ color: '#7A5533', roughness: 0.95, flatShading: true })
    const planche = new BoxGeometry(L + 0.08, H + 0.08, 0.05), poteau = new BoxGeometry(0.09, HAUT + 0.5, 0.08)
    for (const { id } of LIEUX[lieu]) {
      const [x, z, lacet] = places[id], g = new Group()
      const p = new Mesh(planche, bois), b = new Mesh(poteau, sombre)
      p.position.set(0, HAUT, 0.05)
      b.position.set(0, HAUT + 0.08 - (HAUT + 0.5) / 2, -0.02)
      for (const m of [p, b]) m.castShadow = m.receiveShadow = true
      g.add(p, b)
      g.position.set(x, sol(x, z), z)
      g.rotation.set(0, lacet, ((id.length % 3) - 1) * 0.04)
      g.name = `pancarte-${id}`
      R.monde.add(g)
      this.objets.set(id, { racine: g, texte: null })
    }
    this.suivre()
  }
  ecrire(textes: Record<string, string>): void {
    for (const [id, t] of Object.entries(textes)) {
      const o = this.objets.get(id)!
      if (o.texte) { o.racine.remove(o.texte); o.texte.geometry.dispose(); const m = o.texte.material as MeshStandardMaterial; m.map?.dispose(); m.dispose() }
      o.texte = plaque(this.R.renderer, t, 'Andika', L, H, '#3B2A1A', '#EBD3A4', 3)
      o.texte.position.set(0, HAUT, 0.077)
      o.racine.add(o.texte)
    }
  }
  /** Relit la trace du jeu : mélangées, ou rangées. */
  suivre(): void { this.ecrire(textesDe(this.lieu, new Rangement(LIEUX[this.lieu].length, !melange(this.lieu)).ordre)) }
  /** Pour toucher (navigation.ts) : `pancarte-<endroit>`. */
  objet(nom: string): Objet | undefined { const o = this.objets.get(nom.replace('pancarte-', '')); return o && nom.startsWith('pancarte-') ? ({ racine: o.racine, fiche: {} } as unknown as Objet) : undefined }
  get noms(): string[] { return [...this.objets.keys()].map((x) => `pancarte-${x}`) }
  /** Le haut de chaque planche à l'écran : ce qui s'y pose descend devant, et laisse voir l'endroit derrière. */
  ancres(canvas: HTMLCanvasElement): Record<string, [number, number]> {
    const c = canvas.getBoundingClientRect(), cam = this.R.camera
    cam.updateMatrixWorld()
    return Object.fromEntries([...this.objets].map(([id, o]) => { const p = new Vector3(0, HAUT + H / 2 + 0.06, 0).applyMatrix4(o.racine.matrixWorld).project(cam); return [id, [c.left + ((p.x + 1) / 2) * c.width, c.top + ((1 - p.y) / 2) * c.height] as [number, number]] }))
  }
}
