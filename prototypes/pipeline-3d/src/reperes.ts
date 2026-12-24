// Les ronds dorés qui montrent où toucher POUR SE DÉPLACER (Jérémie, 23/12 : « sur téléphone, on ne sait vraiment pas où
// cliquer pour naviguer […] laisse en surbrillance, ou que parfois ça clignote »). Commun à tous les tableaux :
// src/navigation.ts en pose un sur chaque chemin que le moteur ouvre ; aucune page ne les dessine.
//   - Seulement les chemins (`estChemin`) : une lettre, une boîte, un défi n'en ont jamais (on ne désigne pas la réponse).
//   - Au doigt, toujours là, et ils battent doucement ; à la souris, MONTRE s à l'arrivée, puis RAPPEL s toutes les CYCLE s.
//   - Leur flèche suit le chemin. Ils gardent la même taille à l'écran, si loin que soit le chemin ; un chemin hors du
//     cadre a le sien collé au bord : il se touche là (la caméra ne se tourne plus à la main).
//   - À la souris, le chemin survolé montre son rond, un peu plus gros (`survole`).
//   - Une étiquette collée au rond dit où il mène (Jérémie, 24/12 : « Je ne sais pas où vont ces flèches ») : src/chemins-noms.ts.
//   - Pendant que Plume parle d'un chemin, le sien sautille (`parler`).
import { hautDesBoutons } from './boutons'
import { CanvasTexture, Group, Mesh, MeshBasicMaterial, PerspectiveCamera, PlaneGeometry, Sprite, SpriteMaterial, SRGBColorSpace, Vector3 } from 'three'

/** Secondes à la souris : montrés à l'arrivée ; puis montrés à nouveau, à chaque cycle. */
export const MONTRE = 6, RAPPEL = 3, CYCLE = 12
/** Le rayon à l'écran (points), au doigt et à la souris ; la marge gardée au bord. */
const RAYON_DOIGT = 22, RAYON_SOURIS = 19, BORD = 34, COIN = 240
/** Le bouton de pause (src/pause.ts) : son milieu, depuis les deux bords ; son rayon. */
const PAUSE = { coin: 36, rayon: 24 }

type Trait = (g: CanvasRenderingContext2D) => void
const dessin = (peindre: Trait, cote = 128): CanvasTexture => {
  const c = document.createElement('canvas')
  c.width = c.height = cote
  const g = c.getContext('2d')!
  g.scale(cote / 128, cote / 128)
  peindre(g)
  const t = new CanvasTexture(c)
  t.colorSpace = SRGBColorSpace
  return t
}
const unRond: Trait = (g) => {
  g.beginPath(); g.arc(64, 64, 58, 0, Math.PI * 2)
  g.fillStyle = '#FFC93C'; g.fill()
  g.lineWidth = 9; g.strokeStyle = '#FFFFFF'; g.stroke()
  g.beginPath(); g.arc(64, 64, 62.5, 0, Math.PI * 2)
  g.lineWidth = 2.5; g.strokeStyle = 'rgba(90,55,20,.75)'; g.stroke()
}
// Vers la droite : la page la tourne.
const uneFleche: Trait = (g) => {
  g.beginPath(); g.moveTo(34, 64); g.lineTo(92, 64); g.moveTo(68, 38); g.lineTo(94, 64); g.lineTo(68, 90)
  g.lineWidth = 15; g.lineCap = g.lineJoin = 'round'; g.strokeStyle = '#5A3714'; g.stroke()
}
/** La taille de la flèche dans son rond. */
const FLECHE = 0.8
let images: { rond: CanvasTexture; fleche: CanvasTexture; onde: CanvasTexture; couche: CanvasTexture } | null = null
const lesImages = () => (images ??= {
  rond: dessin(unRond),
  fleche: dessin(uneFleche),
  onde: dessin((g) => { g.beginPath(); g.arc(64, 64, 56, 0, Math.PI * 2); g.lineWidth = 9; g.strokeStyle = '#FFE08A'; g.stroke() }),
  // Le même rond et sa flèche, d'une pièce : vu de biais, il lui faut plus de points.
  couche: Object.assign(dessin((g) => { unRond(g); g.translate(64 * (1 - FLECHE), 64 * (1 - FLECHE)); g.scale(FLECHE, FLECHE); uneFleche(g) }, 512), { anisotropy: 8 }),
})

/** L'étiquette du rond : hauteur de la plaque et des lettres (points), marge autour du mot, espace avec le rond. */
const PLAQUE = 30, LETTRES = 19, MARGE = 10, ECART = 5
interface Etiquette { s: Sprite; large: number; /** Où elle est collée au rond (rang dans `PLACES`). */ cote: number; /** Son milieu à l'écran. */ x: number; y: number }
/** Une petite plaque de bois clair, comme les écriteaux du décor. */
function plaque(nom: string): Etiquette {
  const police = (g: CanvasRenderingContext2D) => { g.font = `600 ${LETTRES}px Andika, sans-serif` }
  const mesure = document.createElement('canvas').getContext('2d')!
  police(mesure)
  const large = Math.ceil(mesure.measureText(nom).width) + 2 * MARGE, fin = 3
  const c = document.createElement('canvas')
  c.width = large * fin; c.height = PLAQUE * fin
  const g = c.getContext('2d')!
  g.scale(fin, fin)
  g.beginPath(); g.roundRect(1.5, 1.5, large - 3, PLAQUE - 3, 8)
  g.fillStyle = '#FFF6E5'; g.fill()
  g.lineWidth = 2; g.strokeStyle = '#7A5230'; g.stroke()
  police(g)
  g.fillStyle = '#3B2A1A'; g.textAlign = 'center'; g.textBaseline = 'alphabetic'
  g.fillText(nom, large / 2, PLAQUE / 2 + LETTRES * 0.34)
  const t = new CanvasTexture(c)
  t.colorSpace = SRGBColorSpace
  const s = new Sprite(new SpriteMaterial({ map: t, transparent: true, depthTest: false, depthWrite: false, fog: false, toneMapped: false, opacity: 0 }))
  s.renderOrder = 23
  s.frustumCulled = false
  s.visible = false
  return { s, large, cote: 0, x: 0, y: 0 }
}
/** Où l'étiquette se colle au rond, par ordre de préférence : dessous, dessus, à droite, à gauche. */
const PLACES: [number, number][] = [[0, 1], [0, -1], [1, 0], [-1, 0]]

/** De combien grossit le rond du chemin survolé. */
const GROSSI = 0.3

/** Un rond couché à plat sur le sol : son milieu `au` [x, z], ce que sa flèche montre `vers` [x, z]. */
export interface RondAuSol { au: [number, number]; vers: [number, number] }
/** Couché, il s'écrase : un peu plus large que les ronds debout, il paraît de la même taille. */
const COUCHE = 1.25
/** Et étiré dans la profondeur, comme les flèches peintes sur les routes : sa flèche se lit mieux de biais. */
const ETIRE = 1.4

/** Un rond : où il va (`vers`), le point du chemin (monde), un second point plus loin dans le même sens (la flèche). */
interface Repere { vers: string; lieu: () => Vector3; loin: Vector3 | null; o: Group; rond: Sprite; fleche: Sprite; onde: Sprite; regle: boolean; /** Montré par son bouton : de 0 à 1. */ seul: number; /** Survolé : de 0 à 1, en douceur. */ vif: number; sol: { m: Mesh<PlaneGeometry, MeshBasicMaterial>; bouts: { x: number; y: number }[] } | null; nom: Etiquette | null; x: number; y: number }

export class Reperes {
  readonly groupe = new Group()
  private liste: Repere[] = []
  private debut: number | null = null
  private avant = 0
  private force = 0
  private parle: string | null = null
  /** Le chemin que la souris survole. */
  survole: string | null = null
  /** Les chemins du bouton écrit survolé : leur rond seul se montre (src/liens-boutons.ts). */
  designes: readonly string[] = []
  /** Rien ne se montre (on lit de près : la page est pleine de mots). */
  caches: () => boolean = () => false

  /** `lieu` : le point du chemin dans le monde ; `loin` : plus avant sur ce chemin ; `regle` : la place est réglée à la main
   *  (`rond` du fichier de lieu), on ne l'écarte que de la pause elle-même, pas de tout le coin ; `nom` : où il mène, écrit à côté. */
  poser(vers: string, lieu: () => Vector3, loin: Vector3 | null, regle = false, auSol?: RondAuSol, nom?: string | null): void {
    const { rond, fleche, onde } = lesImages()
    const s = (map: CanvasTexture, ordre: number) => {
      const x = new Sprite(new SpriteMaterial({ map, transparent: true, depthTest: false, depthWrite: false, fog: false, toneMapped: false, opacity: 0 }))
      x.renderOrder = ordre
      x.frustumCulled = false
      return x
    }
    const r: Repere = { vers, lieu, loin, o: new Group(), rond: s(rond, 21), fleche: s(fleche, 22), onde: s(onde, 20), regle, seul: 0, vif: 0, sol: auSol ? this.coucher(auSol) : null, nom: nom ? plaque(nom) : null, x: NaN, y: NaN }
    r.o.visible = false
    r.o.add(r.onde, r.rond, r.fleche)
    this.groupe.add(r.o)
    if (r.nom) this.groupe.add(r.nom.s)
    this.liste.push(r)
    this.debut = null
  }
  /** Le rond couché : posé sur le sol, dans le décor (un panneau ou quelqu'un devant lui le cache un peu, comme un vrai). */
  private coucher(f: RondAuSol): NonNullable<Repere['sol']> {
    const m = new Mesh(new PlaneGeometry(2, 2).rotateX(-Math.PI / 2), new MeshBasicMaterial({ map: lesImages().couche, transparent: true, depthWrite: false, fog: false, toneMapped: false, opacity: 0, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }))
    m.position.set(f.au[0], 0.03, f.au[1])
    m.rotation.y = Math.atan2(f.au[1] - f.vers[1], f.vers[0] - f.au[0])
    m.renderOrder = 4
    m.visible = false
    this.groupe.add(m)
    return { m, bouts: [] }
  }
  /** Enlève les ronds, sauf celui de `garder` (le chemin que Plume prend). */
  retirer(garder?: string): void {
    for (const r of this.liste) if (r.vers !== garder) { r.o.removeFromParent(); r.nom?.s.removeFromParent(); r.nom?.s.material.map?.dispose(); r.nom?.s.material.dispose(); r.sol?.m.removeFromParent(); r.sol?.m.geometry.dispose(); r.sol?.m.material.dispose(); for (const s of [r.rond, r.fleche, r.onde]) s.material.dispose() }
    this.liste = this.liste.filter((r) => r.vers === garder)
    if (!this.liste.length) this.force = 0
  }
  parler(vers: string | null): void { this.parle = vers }
  private forceDe(r: Repere): number { return Math.max(this.force, r.seul) }
  /** Ce qu'on voit en ce moment (points de l'écran), pour toucher et pour le robot. */
  get vus(): { vers: string; x: number; y: number }[] { return this.liste.filter((r) => this.forceDe(r) > 0.05 && (r.o.visible || r.sol?.m.visible)).map(({ vers, x, y }) => ({ vers, x, y })) }
  /** Les étiquettes qu'on voit : leur mot est à l'image, leur cadre en points (pour le robot). */
  get etiquettes(): { vers: string; x: number; y: number; large: number; haut: number }[] { return this.liste.flatMap((r) => (r.nom?.s.visible && this.forceDe(r) > 0.05 ? [{ vers: r.vers, x: r.nom.x, y: r.nom.y, large: r.nom.large, haut: PLAQUE }] : [])) }
  /** Le rond sous ce point de l'écran. */
  sous(x: number, y: number, doigt: boolean): string | null {
    const marge = (doigt ? RAYON_DOIGT : RAYON_SOURIS) + 4
    let mieux: { d: number; vers: string } | null = null
    for (const r of this.liste) if (this.forceDe(r) > 0.05 && (r.o.visible || r.sol?.m.visible)) {
      // Un rond couché se touche d'un bord à l'autre, et peu au-delà : des panneaux à toucher sont tout près.
      const [a, b] = r.sol?.m.visible ? r.sol.bouts : [r, r], vx = b.x - a.x, vy = b.y - a.y
      const u = Math.min(1, Math.max(0, ((x - a.x) * vx + (y - a.y) * vy) / (vx * vx + vy * vy || 1))), d = Math.hypot(a.x + u * vx - x, a.y + u * vy - y)
      if (d <= (r.sol?.m.visible ? 16 : marge) && (!mieux || d < mieux.d)) mieux = { d, vers: r.vers } }
    return mieux?.vers ?? null
  }
  /** L'étiquette sous ce point de l'écran. */
  sousLEtiquette(x: number, y: number): string | null { return this.etiquettes.find((e) => Math.abs(x - e.x) <= e.large / 2 && Math.abs(y - e.y) <= e.haut / 2)?.vers ?? null }

  image(t: number, camera: PerspectiveCamera, doigt: boolean): void {
    const dt = Math.min(0.1, Math.max(0, t - this.avant))
    this.avant = t
    if (!this.liste.length) return
    this.debut ??= t
    const age = t - this.debut
    const montre = !this.caches() && (doigt || !!this.parle || !!this.survole || age < MONTRE || (age - MONTRE) % CYCLE > CYCLE - RAPPEL)
    this.force += Math.sign((montre ? 1 : 0) - this.force) * Math.min(Math.abs((montre ? 1 : 0) - this.force), dt * 4)
    for (const r of this.liste) {
      const designe = !this.caches() && this.designes.includes(r.vers)
      r.seul = Math.min(1, Math.max(0, r.seul + (designe ? 1 : -1) * dt * 4))
      r.vif += ((designe || r.vers === this.survole ? 1 : 0) - r.vif) * Math.min(1, dt * 12)
    }
    const L = innerWidth, l = innerHeight
    camera.updateMatrixWorld()
    // La bulle de celui qui parle ne couvre pas un rond : il descend juste dessous.
    const b = document.querySelector<HTMLElement>('#bulle'), bulle = b && !b.hidden ? b.getBoundingClientRect() : null
    const oeil = new Vector3(), bas = Math.max(BORD, hautDesBoutons() + RAYON_DOIGT + 4)
    const px = (v: Vector3) => { v.project(camera); return { x: ((v.x + 1) / 2) * L, y: ((1 - v.y) / 2) * l } }
    // Un rond couché qui sort de l’image, ou que les boutons du bas couvrent, laisse la place au rond debout, au bord.
    for (const r of this.liste) if (r.sol) {
      const { m } = r.sol, dit = this.parle === r.vers
      // La même taille à l'écran que les autres, si loin et si tourné qu'il soit : sa largeur mesurée à 1 cm, puis mis à l'échelle.
      m.scale.setScalar(0.01)
      m.updateWorldMatrix(true, false)
      const p = (x: number, z: number) => px(m.localToWorld(new Vector3(x, 0, z)))
      const milieu = p(0, 0), large = 2 * COUCHE * (doigt ? RAYON_DOIGT : RAYON_SOURIS) * (dit ? 1.2 + 0.08 * Math.sin(t * 10) : 1.04 + 0.04 * Math.sin(t * 3.2) + GROSSI * r.vif)
      const ax = Math.abs(p(1, 0).x - p(-1, 0).x), az = Math.abs(p(0, 1).x - p(0, -1).x)
      const k = Math.min(2, (0.01 * large) / Math.max(1e-6, Math.hypot(ax, az)))
      m.scale.set(ax < az ? k * ETIRE : k, 1, ax < az ? k : k * ETIRE)
      r.sol.bouts = [-1, 1].map((cote) => ({ x: milieu.x + (cote * large) / 2, y: milieu.y }))
      m.visible = this.forceDe(r) > 0.01 && r.sol.bouts.every((b) => b.x > 0 && b.x < L && b.y > 0 && b.y < l - hautDesBoutons())
      m.material.opacity = this.forceDe(r) * (dit ? 1 : 0.93 + 0.07 * Math.sin(t * 3.2))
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
      // Une porte (`loin` est à son seuil) : la profondeur s'écrase à l'image ; relevée, la flèche dit « on entre », pas « à droite ».
      else if (r.loin && Math.hypot(r.loin.x - p.x, r.loin.z - p.z) < 0.01) s.a = Math.PI / 2                 // juste au-dessus de la chose : vers le bas
      else if (r.loin) { const f = r.loin.clone().project(camera), d = p.clone().setY(r.loin.y).project(camera), porte = r.loin.y < p.y - 0.2 ? 3 : 1; s.a = Math.atan2(((-(f.y - d.y) * porte) / 2) * l, ((f.x - d.x) / 2) * L) }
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
      r.o.visible = this.forceDe(r) > 0.01
      // Posé juste devant l'œil, sur la ligne du point : même taille partout, rien ne le cache.
      r.o.position.set((x - L / 2) * parPoint, (l / 2 - y + saut) * parPoint, -distance).applyMatrix4(camera.matrixWorld)
      const d = 2 * (doigt ? RAYON_DOIGT : RAYON_SOURIS) * parPoint * (dit ? 1.25 : 1 + 0.08 * bat + GROSSI * r.vif)
      r.rond.scale.setScalar(d)
      r.fleche.scale.setScalar(d * FLECHE)
      r.fleche.material.rotation = -a
      const u = (t / (dit ? 0.9 : 2.4)) % 1
      r.onde.scale.setScalar(d * (1 + 0.9 * u))
      r.rond.material.opacity = r.fleche.material.opacity = this.forceDe(r) * (dit ? 1 : 0.86 + 0.14 * bat)
      r.onde.material.opacity = this.forceDe(r) * (1 - u) * 0.9
    }
    this.nommer(camera, distance, parPoint, doigt, bulle)
  }
  /** Pose les étiquettes : chacune garde son côté du rond tant qu'elle n'y couvre ni un rond, ni une autre, ni un bouton, ni la bulle. */
  private nommer(camera: PerspectiveCamera, distance: number, parPoint: number, doigt: boolean, bulle: DOMRect | null): void {
    const L = innerWidth, l = innerHeight, rayon = (doigt ? RAYON_DOIGT : RAYON_SOURIS) * 1.1
    const vus = this.liste.filter((r) => r.o.visible || r.sol?.m.visible)
    type Cadre = [number, number, number, number]            // milieu x, y ; demi-largeur, demi-hauteur
    const pris: Cadre[] = vus.map((r) => [r.x, r.y, r.sol?.m.visible ? rayon * COUCHE : rayon, rayon])
    // La bulle, et la feuille du calendrier (le courrier du jour) : elle couvrait « Le bout du quai ».
    const j = document.querySelector<HTMLElement>('#jour'), jour = j && !j.hidden ? j.getBoundingClientRect() : null
    for (const c of [bulle, jour]) if (c) pris.push([c.x + c.width / 2, c.y + c.height / 2, c.width / 2, c.height / 2])
    for (const r of this.liste) if (r.nom && !vus.includes(r)) r.nom.s.visible = false
    for (const r of vus) {
      const e = r.nom
      if (!e) continue
      const demi = e.large / 2, sol = r.sol?.m.visible ? COUCHE : 1
      const cadre = (cote: number): Cadre => {
        const [cx, cy] = PLACES[cote]
        const x = r.x + cx * (rayon * sol + ECART + demi), y = r.y + cy * (rayon + ECART + PLAQUE / 2)
        return [cy ? Math.min(L - demi - 6, Math.max(demi + 6, x)) : x, y, demi, PLAQUE / 2]
      }
      // Hors de l'image, le nom ne se lit plus : pire que de mordre un peu sur un rond (« Le village », au pont réparé).
      const gene = ([x, y, a, b]: Cadre) => (x - a < 4 || x + a > L - 4 || y - b < 4 ? 2000 : y + b > l - hautDesBoutons() - 2 || (y + b > l - 66 && (x + a > L - 66 || x - a < COIN - 40)) ? 100 : 0)
        + pris.reduce((n, [X, Y, A, B]) => n + Math.max(0, Math.min(a + A - Math.abs(x - X), 60)) * Math.max(0, Math.min(b + B - Math.abs(y - Y), 60)), 0)
      let c = cadre(e.cote)
      if (gene(c) > 0) {
        e.cote = PLACES.map((_, k) => ({ k, g: gene(cadre(k)) })).sort((a, b) => a.g - b.g || a.k - b.k)[0].k
        c = cadre(e.cote)
      }
      pris.push(c)
      ;[e.x, e.y] = c
      const k = 1 + 0.12 * Math.max(r.vif, this.parle === r.vers ? 1 : 0)
      e.s.visible = this.forceDe(r) > 0.01
      e.s.position.set((e.x - L / 2) * parPoint, (l / 2 - e.y) * parPoint, -distance).applyMatrix4(camera.matrixWorld)
      e.s.scale.set(e.large * k * parPoint, PLAQUE * k * parPoint, 1)
      e.s.material.opacity = this.forceDe(r)
    }
  }
}
