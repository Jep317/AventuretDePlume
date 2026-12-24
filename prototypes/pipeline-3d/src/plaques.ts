// Des plaques de bois à lire et à toucher, plantées devant l'enfant (l'écho farceur, jeu 9) : elles se retournent pour changer de
// mot, disent non en se balançant, et celle qui est mise de côté se tourne vers le mur. Tous les mots sont écrits à la même taille.
import { BoxGeometry, Group, Mesh, MeshStandardMaterial } from 'three'
import { plaque } from './etiquette'
import type { Rendu } from './rendu'

export class Plaques {
  readonly groupe = new Group()
  readonly racines: Group[] = []
  /** Ce qui se touche : la planche (pas son poteau). */
  get planches(): Group[] { return this.tetes.map((t) => t.g) }
  mots: string[] = []
  private readonly tetes: { g: Group; texte: Mesh | null; tour: number; vise: number; secoue: number; saute: number }[] = []
  private attente: { reste: number; tenir: () => void } | null = null

  constructor(readonly R: Rendu, n: number, readonly o: { largeur: number; hauteur: number; haut: number }) {
    const bois = new MeshStandardMaterial({ color: '#C79A64', roughness: 0.9, flatShading: true }), sombre = new MeshStandardMaterial({ color: '#7A5533', roughness: 0.95, flatShading: true })
    const planche = new BoxGeometry(o.largeur + 0.07, o.hauteur + 0.07, 0.05), poteau = new BoxGeometry(0.08, o.haut + 0.1, 0.07)
    for (let i = 0; i < n; i++) {
      const racine = new Group(), g = new Group(), p = new Mesh(planche, bois), b = new Mesh(poteau, sombre)
      racine.name = `plaque.${i}`
      b.position.set(0, (o.haut - 0.1) / 2, -0.06)
      g.position.y = o.haut
      g.add(p)
      for (const m of [p, b]) m.castShadow = m.receiveShadow = true
      racine.add(b, g)
      this.racines.push(racine)
      this.tetes.push({ g, texte: null, tour: 0, vise: 0, secoue: 0, saute: 0 })
      this.groupe.add(racine)
    }
    R.monde.add(this.groupe)
  }
  /** Où chaque plaque est plantée : [x, y, z, lacet]. */
  poser(places: [number, number, number, number][]): void { places.forEach(([x, y, z, l], i) => { this.racines[i].position.set(x, y, z); this.racines[i].rotation.y = l }) }
  private tourner(vise: number): Promise<void> {
    for (const t of this.tetes) t.vise = vise
    return new Promise((tenir) => (this.attente = { reste: 0.5, tenir }))
  }
  /** Les plaques se retournent, et montrent ces mots (un mot vide : la planche nue). */
  async ecrire(mots: string[]): Promise<void> {
    if (this.mots.length) await this.tourner(Math.PI)
    this.mots = mots
    mots.forEach((m, i) => {
      const t = this.tetes[i]
      if (t.texte) { t.g.remove(t.texte); t.texte.geometry.dispose(); const x = t.texte.material as MeshStandardMaterial; x.map?.dispose(); x.dispose() }
      t.texte = m ? plaque(this.R.renderer, m, 'Andika', this.o.largeur, this.o.hauteur, '#2E2013', '#F0DDB4', 1, undefined, mots) : null
      if (t.texte) { t.texte.position.z = 0.027; t.g.add(t.texte) }
    })
    await this.tourner(0)
  }
  /** Mise de côté : elle tourne le dos. */
  ranger(i: number): void { this.tetes[i].vise = Math.PI }
  bouger(i: number, comment: 'non' | 'juste'): void { this.tetes[i][comment === 'non' ? 'secoue' : 'saute'] = 1 }
  image(dt: number): void {
    for (const t of this.tetes) {
      t.tour += Math.sign(t.vise - t.tour) * Math.min(Math.abs(t.vise - t.tour), dt * 9)
      t.secoue = Math.max(0, t.secoue - dt * 1.4)
      t.saute = Math.max(0, t.saute - dt * 1.6)
      t.g.rotation.set(0, t.tour + 0.22 * t.secoue * Math.sin(t.secoue * 22), 0)
      t.g.position.y = this.o.haut + 0.1 * Math.sin(Math.PI * t.saute)
    }
    if (this.attente && (this.attente.reste -= dt) <= 0) { const a = this.attente; this.attente = null; a.tenir() }
  }
}
