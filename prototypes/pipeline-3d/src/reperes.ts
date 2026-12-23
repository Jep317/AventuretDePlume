// Les ronds dorés qui montrent où toucher POUR SE DÉPLACER (Jérémie, 23/12 : « sur téléphone, on ne sait vraiment pas où
// cliquer pour naviguer […] laisse en surbrillance, ou que parfois ça clignote »). Commun à tous les tableaux :
// src/navigation.ts en pose un sur chaque chemin que le moteur ouvre ; aucune page ne les dessine.
//   - Seulement les chemins (`estChemin`) : une lettre, une boîte, un défi n'en ont jamais (on ne désigne pas la réponse).
//   - Au doigt, toujours là, et ils battent doucement ; à la souris, MONTRE s à l'arrivée, puis RAPPEL s toutes les CYCLE s.
//   - Leur flèche suit le chemin. Ils gardent la même taille à l'écran, si loin que soit le chemin ; un chemin hors du
//     cadre a le sien collé au bord : il se touche là (la caméra ne se tourne plus à la main).
//   - Pendant que Plume parle d'un chemin, le sien sautille (`parler`).
import { hautDesBoutons } from './boutons'
import { CanvasTexture, Group, PerspectiveCamera, Sprite, SpriteMaterial, SRGBColorSpace, Vector3 } from 'three'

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
let images: { rond: CanvasTexture; fleche: CanvasTexture; onde: CanvasTexture; pain: CanvasTexture } | null = null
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
  // Une miche dorée, trois entailles.
  pain: dessin((g) => {
    g.beginPath(); g.ellipse(64, 66, 56, 34, -0.18, 0, Math.PI * 2)
    g.fillStyle = '#C9772B'; g.fill(); g.lineWidth = 8; g.strokeStyle = '#5A3714'; g.stroke()
    g.lineWidth = 9; g.lineCap = 'round'; g.strokeStyle = '#FFE7B8'
    for (const x of [36, 62, 88]) { g.beginPath(); g.moveTo(x - 5, 84 - x * 0.12); g.lineTo(x + 9, 54 - x * 0.12); g.stroke() }
  }),
})

/** Un petit dessin sur le rond, quand sa place ne dit pas assez où il mène. */
export type Signe = 'pain'

/** Un rond : où il va (`vers`), le point du chemin (monde), un second point plus loin dans le même sens (la flèche). */
interface Repere { vers: string; lieu: () => Vector3; loin: Vector3 | null; o: Group; rond: Sprite; fleche: Sprite; onde: Sprite; signe: Sprite | null; regle: boolean; x: number; y: number }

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
  poser(vers: string, lieu: () => Vector3, loin: Vector3 | null, regle = false, signe?: Signe): void {
    const { rond, fleche, onde } = lesImages()
    const s = (map: CanvasTexture, ordre: number) => {
      const x = new Sprite(new SpriteMaterial({ map, transparent: true, depthTest: false, depthWrite: false, fog: false, toneMapped: false, opacity: 0 }))
      x.renderOrder = ordre
      x.frustumCulled = false
      return x
    }
    const r: Repere = { vers, lieu, loin, o: new Group(), rond: s(rond, 21), fleche: s(fleche, 22), onde: s(onde, 20), signe: signe ? s(lesImages()[signe], 22) : null, regle, x: NaN, y: NaN }
    r.o.visible = false
    r.o.add(r.onde, r.rond, r.fleche)
    if (r.signe) r.o.add(r.signe)
    this.groupe.add(r.o)
    this.liste.push(r)
    this.debut = null
  }
  /** Enlève les ronds, sauf celui de `garder` (le chemin que Plume prend). */
  retirer(garder?: string): void {
    for (const r of this.liste) if (r.vers !== garder) { r.o.removeFromParent(); for (const s of [r.rond, r.fleche, r.onde, r.signe]) s?.material.dispose() }
    this.liste = this.liste.filter((r) => r.vers === garder)
    if (!this.liste.length) this.force = 0
  }
  parler(vers: string | null): void { this.parle = vers }
  /** Ce qu'on voit en ce moment (points de l'écran), pour toucher et pour le robot. */
  get vus(): { vers: string; x: number; y: number }[] { return this.force > 0.05 ? this.liste.filter((r) => r.o.visible).map(({ vers, x, y }) => ({ vers, x, y })) : [] }
  /** Le rond sous ce point de l'écran. */
  sous(x: number, y: number, doigt: boolean): string | null {
    const marge = (doigt ? RAYON_DOIGT : RAYON_SOURIS) + 4
    let mieux: { d: number; vers: string } | null = null
    for (const r of this.vus) { const d = Math.hypot(r.x - x, r.y - y); if (d <= marge && (!mieux || d < mieux.d)) mieux = { d, vers: r.vers } }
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
    const points = this.liste.map((r) => {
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
    const haut = new Vector3()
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
      r.fleche.scale.setScalar(d * (r.signe ? 0.56 : 0.8))
      if (r.signe) {                                  // le dessin en haut, la flèche dessous
        haut.setFromMatrixColumn(camera.matrixWorld, 1)
        r.signe.scale.setScalar(d * 0.56)
        r.signe.position.copy(haut).multiplyScalar(d * 0.17)
        r.fleche.position.copy(haut).multiplyScalar(-d * 0.21)
        r.signe.material.opacity = this.force
      }
      r.fleche.material.rotation = -a
      const u = (t / (dit ? 0.9 : 2.4)) % 1
      r.onde.scale.setScalar(d * (1 + 0.9 * u))
      r.rond.material.opacity = r.fleche.material.opacity = this.force * (dit ? 1 : 0.86 + 0.14 * bat)
      r.onde.material.opacity = this.force * (1 - u) * 0.9
    }
  }
}
