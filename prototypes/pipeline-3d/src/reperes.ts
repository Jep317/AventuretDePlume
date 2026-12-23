// Les ronds dorés qui montrent où toucher POUR SE DÉPLACER (Jérémie, 23/12 : « sur téléphone, on ne sait vraiment pas où
// cliquer pour naviguer […] laisse en surbrillance, ou que parfois ça clignote »). Commun à tous les tableaux :
// src/navigation.ts en pose un sur chaque chemin que le moteur ouvre ; aucune page ne les dessine.
//   - Seulement les chemins (`estChemin`) : une lettre, une boîte, un défi n'en ont jamais (on ne désigne pas la réponse).
//   - Au doigt, toujours là, et ils battent doucement ; à la souris, MONTRE s à l'arrivée, puis RAPPEL s toutes les CYCLE s.
//   - Leur flèche suit le chemin. Ils gardent la même taille à l'écran, si loin que soit le chemin ; un chemin hors du
//     cadre a le sien collé au bord : il se touche là (la caméra ne se tourne plus à la main).
//   - Pendant que Plume parle d'un chemin, le sien sautille (`parler`).
import { hautDesBoutons } from './boutons'
import { CanvasTexture, Group, Mesh, MeshBasicMaterial, PerspectiveCamera, PlaneGeometry, Sprite, SpriteMaterial, SRGBColorSpace, Vector3 } from 'three'

/** Secondes à la souris : montrés à l'arrivée ; puis montrés à nouveau, à chaque cycle. */
export const MONTRE = 6, RAPPEL = 3, CYCLE = 12
/** Le rayon à l'écran (points), au doigt et à la souris ; la marge gardée au bord. */
const RAYON_DOIGT = 22, RAYON_SOURIS = 19, BORD = 34, COIN = 240
/** Le bouton de pause (src/pause.ts) : son milieu, depuis les deux bords ; son rayon. */
const PAUSE = { coin: 36, rayon: 24 }

const dessin = (peindre: (g: CanvasRenderingContext2D) => void): CanvasTexture => {
  const c = document.createElement('canvas')
  c.width = c.height = 128
  peindre(c.getContext('2d')!)
  const t = new CanvasTexture(c)
  t.colorSpace = SRGBColorSpace
  return t
}
let images: { rond: CanvasTexture; fleche: CanvasTexture; onde: CanvasTexture; peinte: CanvasTexture } | null = null
const lesImages = () => (images ??= {
  rond: dessin((g) => {
    g.beginPath(); g.arc(64, 64, 58, 0, Math.PI * 2)
    g.fillStyle = '#FFC93C'; g.fill()
    g.lineWidth = 9; g.strokeStyle = '#FFFFFF'; g.stroke()
    g.beginPath(); g.arc(64, 64, 62.5, 0, Math.PI * 2)
    g.lineWidth = 2.5; g.strokeStyle = 'rgba(90,55,20,.75)'; g.stroke()
  }),
  // Vers la droite : la page la tourne.
  fleche: dessin((g) => {
    g.beginPath(); g.moveTo(34, 64); g.lineTo(92, 64); g.moveTo(68, 38); g.lineTo(94, 64); g.lineTo(68, 90)
    g.lineWidth = 15; g.lineCap = g.lineJoin = 'round'; g.strokeStyle = '#5A3714'; g.stroke()
  }),
  onde: dessin((g) => { g.beginPath(); g.arc(64, 64, 56, 0, Math.PI * 2); g.lineWidth = 9; g.strokeStyle = '#FFE08A'; g.stroke() }),
  // Une grosse flèche pleine, vers la droite, aux couleurs du rond.
  peinte: dessin((g) => {
    g.beginPath(); g.moveTo(10, 44); g.lineTo(66, 44); g.lineTo(66, 14); g.lineTo(118, 64); g.lineTo(66, 114); g.lineTo(66, 84); g.lineTo(10, 84); g.closePath()
    g.lineJoin = 'round'
    g.lineWidth = 17; g.strokeStyle = '#5A3714'; g.stroke()
    g.lineWidth = 11; g.strokeStyle = '#FFFFFF'; g.stroke()
    g.fillStyle = '#FFC93C'; g.fill()
  }),
})

/** Une flèche peinte sur le sol, à la place du rond : de `de` à `a` [x, z], large de `large` m. */
export interface FlecheAuSol { de: [number, number]; a: [number, number]; large: number }

/** Un rond : où il va (`vers`), le point du chemin (monde), un second point plus loin dans le même sens (la flèche). */
interface Repere { vers: string; lieu: () => Vector3; loin: Vector3 | null; o: Group; rond: Sprite; fleche: Sprite; onde: Sprite; regle: boolean; sol: { m: Mesh<PlaneGeometry, MeshBasicMaterial>; f: FlecheAuSol; bouts: { x: number; y: number }[] } | null; x: number; y: number }

export class Reperes {
  readonly groupe = new Group()
  private liste: Repere[] = []
  private debut: number | null = null
  private avant = 0
  private force = 0
  private parle: string | null = null
  /** Rien ne se montre (on lit de près : la page est pleine de mots). */
  caches: () => boolean = () => false

  /** `lieu` : le point du chemin dans le monde ; `loin` : plus avant sur ce chemin ; `regle` : la place est réglée à la main
   *  (`rond` du fichier de lieu), on ne l'écarte que de la pause elle-même, pas de tout le coin. */
  poser(vers: string, lieu: () => Vector3, loin: Vector3 | null, regle = false, auSol?: FlecheAuSol): void {
    const { rond, fleche, onde } = lesImages()
    const s = (map: CanvasTexture, ordre: number) => {
      const x = new Sprite(new SpriteMaterial({ map, transparent: true, depthTest: false, depthWrite: false, fog: false, toneMapped: false, opacity: 0 }))
      x.renderOrder = ordre
      x.frustumCulled = false
      return x
    }
    const r: Repere = { vers, lieu, loin, o: new Group(), rond: s(rond, 21), fleche: s(fleche, 22), onde: s(onde, 20), regle, sol: auSol ? this.peindre(auSol) : null, x: NaN, y: NaN }
    r.o.visible = false
    r.o.add(r.onde, r.rond, r.fleche)
    this.groupe.add(r.o)
    this.liste.push(r)
    this.debut = null
  }
  /** La flèche peinte : posée sur le sol, dans le décor (un panneau ou quelqu'un devant elle la cache un peu, comme une vraie). */
  private peindre(f: FlecheAuSol): NonNullable<Repere['sol']> {
    const dx = f.a[0] - f.de[0], dz = f.a[1] - f.de[1]
    const m = new Mesh(new PlaneGeometry(Math.hypot(dx, dz), f.large).rotateX(-Math.PI / 2), new MeshBasicMaterial({ map: lesImages().peinte, transparent: true, depthWrite: false, fog: false, toneMapped: false, opacity: 0, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }))
    m.rotation.y = Math.atan2(-dz, dx)
    m.renderOrder = 4
    m.visible = false
    this.groupe.add(m)
    return { m, f, bouts: [] }
  }
  /** Enlève les ronds, sauf celui de `garder` (le chemin que Plume prend). */
  retirer(garder?: string): void {
    for (const r of this.liste) if (r.vers !== garder) { r.o.removeFromParent(); r.sol?.m.removeFromParent(); r.sol?.m.geometry.dispose(); r.sol?.m.material.dispose(); for (const s of [r.rond, r.fleche, r.onde]) s.material.dispose() }
    this.liste = this.liste.filter((r) => r.vers === garder)
    if (!this.liste.length) this.force = 0
  }
  parler(vers: string | null): void { this.parle = vers }
  /** Ce qu'on voit en ce moment (points de l'écran), pour toucher et pour le robot. */
  get vus(): { vers: string; x: number; y: number }[] { return this.force > 0.05 ? this.liste.filter((r) => r.o.visible || r.sol?.m.visible).map(({ vers, x, y }) => ({ vers, x, y })) : [] }
  /** Le rond sous ce point de l'écran. */
  sous(x: number, y: number, doigt: boolean): string | null {
    const marge = (doigt ? RAYON_DOIGT : RAYON_SOURIS) + 4
    let mieux: { d: number; vers: string } | null = null
    if (this.force > 0.05) for (const r of this.liste) if (r.o.visible || r.sol?.m.visible) {
      // Une flèche peinte se touche sur toute sa longueur.
      const [a, b] = r.sol?.m.visible ? r.sol.bouts : [r, r], vx = b.x - a.x, vy = b.y - a.y
      const u = Math.min(1, Math.max(0, ((x - a.x) * vx + (y - a.y) * vy) / (vx * vx + vy * vy || 1))), d = Math.hypot(a.x + u * vx - x, a.y + u * vy - y)
      if (d <= marge && (!mieux || d < mieux.d)) mieux = { d, vers: r.vers } }
    return mieux?.vers ?? null
  }

  image(t: number, camera: PerspectiveCamera, doigt: boolean): void {
    const dt = Math.min(0.1, Math.max(0, t - this.avant))
    this.avant = t
    if (!this.liste.length) return
    this.debut ??= t
    const age = t - this.debut
    const montre = !this.caches() && (doigt || !!this.parle || age < MONTRE || (age - MONTRE) % CYCLE > CYCLE - RAPPEL)
    this.force += Math.sign((montre ? 1 : 0) - this.force) * Math.min(Math.abs((montre ? 1 : 0) - this.force), dt * 4)
    const L = innerWidth, l = innerHeight
    camera.updateMatrixWorld()
    // La bulle de celui qui parle ne couvre pas un rond : il descend juste dessous.
    const b = document.querySelector<HTMLElement>('#bulle'), bulle = b && !b.hidden ? b.getBoundingClientRect() : null
    const oeil = new Vector3(), bas = Math.max(BORD, hautDesBoutons() + RAYON_DOIGT + 4)
    const px = (v: Vector3) => { v.project(camera); return { x: ((v.x + 1) / 2) * L, y: ((1 - v.y) / 2) * l } }
    // Une flèche peinte dont un bout sort de l'image laisse la place au rond, au bord.
    for (const r of this.liste) if (r.sol) {
      const { m, f } = r.sol, dit = this.parle === r.vers, long = m.geometry.parameters.width, glisse = 0.09 * Math.sin(t * (dit ? 7 : 3.2))
      m.position.set((f.de[0] + f.a[0]) / 2 + (glisse * (f.a[0] - f.de[0])) / long, 0.03, (f.de[1] + f.a[1]) / 2 + (glisse * (f.a[1] - f.de[1])) / long)
      r.sol.bouts = [f.de, f.a].map(([x, z]) => px(this.groupe.localToWorld(new Vector3(x, 0, z))))
      m.visible = this.force > 0.01 && r.sol.bouts.every((b) => b.x > 0 && b.x < L && b.y > 0 && b.y < l)
      m.material.opacity = this.force * (dit ? 1 : 0.88 + 0.12 * Math.sin(t * 3.2))
      if (m.visible) { r.x = (r.sol.bouts[0].x + r.sol.bouts[1].x) / 2; r.y = (r.sol.bouts[0].y + r.sol.bouts[1].y) / 2; r.o.visible = false }
    }
    const points = this.liste.filter((r) => !r.sol?.m.visible).map((r) => {
      const p = r.lieu(), q = p.clone().project(camera)
      oeil.copy(p).applyMatrix4(camera.matrixWorldInverse)
      const devant = oeil.z < -camera.near
      // Derrière l'œil : du côté où il est, à mi-hauteur.
      const x = devant ? ((q.x + 1) / 2) * L : oeil.x < 0 ? 0 : L
      const y = devant ? ((1 - q.y) / 2) * l : l * 0.6
      const s = { r, x: Math.min(L - BORD, Math.max(BORD, x)), y: Math.min(l - BORD, Math.max(BORD, y)), a: 0 }
      // Les boutons du bas ne le couvrent pas ; le coin bas droit est à la pause, le bas gauche aux ronds de la page (maison…).
      s.y = Math.min(s.y, l - bas)
      if (bulle && s.x > bulle.left - RAYON_DOIGT && s.x < bulle.right + RAYON_DOIGT && s.y < bulle.bottom + RAYON_DOIGT && s.y > bulle.top - RAYON_DOIGT) s.y = bulle.bottom + RAYON_DOIGT + 4
      const dy = Math.abs(s.y - (l - PAUSE.coin)), libre = PAUSE.rayon + RAYON_DOIGT + 3
      if (r.regle && s.x > L / 2) { if (dy < libre) s.x = Math.min(s.x, L - PAUSE.coin - Math.sqrt(libre * libre - dy * dy)) } else if ((s.x > L - 100 || s.x < COIN) && s.y > l - 100) s.y = l - 100
      if (Math.hypot(s.x - x, s.y - y) > 60 || !devant) s.a = Math.atan2(y - s.y, x - s.x)               // hors du cadre : vers le bord
      else if (r.loin) { const f = r.loin.clone().project(camera); s.a = Math.atan2((-(f.y - q.y) / 2) * l, ((f.x - q.x) / 2) * L) }
      else s.a = Math.atan2(y - l / 2, x - L / 2)                                                       // vers l'extérieur de l'image
      return s
    })
    // Deux ronds qui se couvrent s'écartent, de côté.
    const ecart = 2 * RAYON_DOIGT + 6
    for (let tour = 0; tour < 3; tour++) for (let i = 0; i < points.length; i++) for (let k = i + 1; k < points.length; k++) {
      const a = points[i], b = points[k]
      if (Math.abs(a.y - b.y) >= ecart || Math.abs(a.x - b.x) >= ecart) continue
      const m = (ecart - Math.abs(a.x - b.x)) / 2, sens = a.x <= b.x ? 1 : -1
      a.x = Math.min(L - BORD, Math.max(BORD, a.x - sens * m)); b.x = Math.min(L - BORD, Math.max(BORD, b.x + sens * m))
    }
    const distance = Math.max(0.5, camera.near * 4)
    const parPoint = (2 * distance * Math.tan((camera.fov * Math.PI) / 360)) / camera.zoom / l
    const bat = 0.5 + 0.5 * Math.sin(t * 3.2)
    for (const { r, x, y, a } of points) {
      const dit = this.parle === r.vers
      const saut = dit ? Math.abs(Math.sin(t * 5)) * 12 : 0
      r.x = x; r.y = y
      r.o.visible = this.force > 0.01
      // Posé juste devant l'œil, sur la ligne du point : même taille partout, rien ne le cache.
      r.o.position.set((x - L / 2) * parPoint, (l / 2 - y + saut) * parPoint, -distance).applyMatrix4(camera.matrixWorld)
      const d = 2 * (doigt ? RAYON_DOIGT : RAYON_SOURIS) * parPoint * (dit ? 1.25 : 1 + 0.08 * bat)
      r.rond.scale.setScalar(d)
      r.fleche.scale.setScalar(d * 0.8)
      r.fleche.material.rotation = -a
      const u = (t / (dit ? 0.9 : 2.4)) % 1
      r.onde.scale.setScalar(d * (1 + 0.9 * u))
      r.rond.material.opacity = r.fleche.material.opacity = this.force * (dit ? 1 : 0.86 + 0.14 * bat)
      r.onde.material.opacity = this.force * (1 - u) * 0.9
    }
  }
}
