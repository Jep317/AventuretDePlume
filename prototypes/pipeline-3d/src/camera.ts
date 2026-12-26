// La caméra qui se déplace d'elle-même : un travelling d'une vue à une autre (position puis point visé),
// adouci au départ et à l'arrivée. Né au quai vivant (lot C du 21/12) : plan large, puis rapproché pour le jeu.
// Une vue : [x, y, z, visé x, visé y, visé z] (comme Rendu.cadrer), plus, dans une pièce (`ouvrir`), l'angle en
// 7e nombre s'il change d'une vue à l'autre (le plan large de la poste est en grand angle). Le temps est celui
// de la page (`image(dt)`).
// L'enfant ne la tourne pas (rendu.ts, CAMERA_FIXE, 23/12). Là où elle est libre, la tourner au doigt arrête le travelling
// en cours (l'adulte garde la main).
// Au téléphone couché (22/12, critique CR5), elle se rapproche d'elle-même quand l'enfant peut toucher (`repos`, le
// calcul est dans serrer.ts), et suit Plume qui traverse un lieu trop large pour l'écran (`suivre`).
import { Box3, Raycaster, Vector3, type Mesh, type Object3D } from 'three'
import { lisse } from './gestes'
import { farcesMontrees } from './farces'
import { PLUME_MIN, CIBLE_MIN, mesurerRepos } from './cadrage'
import { Navigation } from './navigation'
import { hautDesBoutons } from './boutons'
import { ECRAN_BAS, serrer } from './serrer'
import type { Rendu } from './rendu'

export type Vue = number[]

/** La part de la hauteur de l'image qu'a Plume dans une vue. */
const part = (v: Vue, p: { pieds: Vector3; taille: number }, fov: number): number => {
  const o = new Vector3().fromArray(v), n = new Vector3().fromArray(v, 3).sub(o).normalize()
  return p.taille / (2 * Math.tan((fov * Math.PI) / 360) * p.pieds.clone().sub(o).dot(n))
}

export class Camera {
  private de: Vue | null = null
  private vers: Vue | null = null
  private t = 0
  private duree = 1
  private tenir: (() => void) | null = null
  /** Si vrai, la caméra ne bouge plus d'elle-même (l'adulte a pris la main ou choisi une vue). */
  libre = false
  /** Dans une pièce : l'angle (degrés) donné pour un écran 16/10, ouvert sur un écran plus étroit (null : on recule). */
  private angle: number | null = null
  /** La vue demandée par la page (avant de se rapprocher pour un téléphone) et la dernière posée d'ici. */
  private demande: Vue | null = null
  private posee: Vue | null = null
  /** Au repos : ce qui était ouvert et où était Plume quand on s'est rapproché ; depuis quand rien ne change. */
  private signe = ''
  private calme = 0
  /** La caméra a été tournée au doigt : on ne se rapproche plus avant la prochaine vue demandée. */
  private main = false
  private fait = ''
  private taillePlume = 0
  private readonly rayon = new Raycaster()

  /** La main vient de prendre la caméra (la page cesse ce qu'elle suivait). */
  surPrise: (() => void) | null = null

  constructor(readonly R: Rendu) {
    // Seul un doigt qui GLISSE (ou la molette) prend la caméra. Un simple toucher (il coupe une réplique, il touche une chose)
    // laisse finir le mouvement en cours : sinon l'image restait à mi-chemin, ce qu'on doit toucher hors de l'écran (23/12).
    const prise = () => { this.arreter(); this.main = true; this.surPrise?.() }
    let appui: { x: number; y: number } | null = null, tourne = false
    addEventListener('pointerdown', (e) => { appui = { x: e.clientX, y: e.clientY } }, true)
    for (const fin of ['pointerup', 'pointercancel']) addEventListener(fin, () => { appui = null; tourne = false }, true)
    addEventListener('pointermove', (e) => { if (tourne && appui && Math.hypot(e.clientX - appui.x, e.clientY - appui.y) > 8) { tourne = false; prise() } }, true)
    R.orbit.addEventListener('start', () => { if (appui) tourne = true; else prise() })
    addEventListener('resize', () => this.ouverture())
  }

  /** La vue du moment. */
  vue(): Vue {
    const p = this.R.camera.position, c = this.R.orbit.target
    return this.angle === null ? [p.x, p.y, p.z, c.x, c.y, c.z] : [p.x, p.y, p.z, c.x, c.y, c.z, this.angle]
  }
  private cadrer(v: Vue): void {
    if (this.angle !== null && v[6] !== undefined && v[6] !== this.angle) { this.angle = v[6]; this.ouverture() }
    this.R.cadrer(v)
    this.posee = this.vue()
  }
  /** La vue que la page a demandée : celle du moment, sauf si on s'en est rapproché pour un téléphone. */
  demandee(): Vue {
    const v = this.vue()
    if (this.vers && this.demande) return this.demande
    // Tournée au doigt, ou posée par la page sans passer par ici : c'est elle qui compte maintenant.
    return !this.demande || !this.posee || v.some((x, i) => Math.abs(x - (this.posee![i] ?? x)) > 0.02) ? v : this.demande
  }

  // ─── Au téléphone couché ───
  /** Rien de solide entre deux points ? (les personnages ne comptent pas : ils bougent) ; sinon à quelle distance. */
  private obstacle(de: Vector3, a: Vector3): number | null {
    const d = a.clone().sub(de), long = d.length()
    if (long < 0.05) return null
    this.rayon.set(de, d.normalize())
    this.rayon.far = long
    this.rayon.camera = this.R.camera
    const murs: Object3D[] = []
    const voir = (o: Object3D) => {
      if (!o.visible || o.name.startsWith('perso:')) return
      const m = o as Mesh
      if (m.isMesh && [m.material].flat().every((x) => x.visible && !x.transparent)) murs.push(o)
      o.children.forEach(voir)
    }
    voir(this.R.monde)
    return this.rayon.intersectObjects(murs, false)[0]?.distance ?? null
  }
  private plume(): { pieds: Vector3; taille: number } | null {
    const p = this.R.monde.getObjectByName('perso:plume')
    for (let o: Object3D | null | undefined = p; o; o = o.parent) if (!o.visible) return null
    if (!p) return null
    this.taillePlume ||= new Box3().setFromObject(p).getSize(new Vector3()).y
    return { pieds: p.getWorldPosition(new Vector3()), taille: this.taillePlume }
  }
  /** L'enfant peut toucher, plus rien ne bouge : si Plume ou une chose à toucher est trop petite, l'œil avance. */
  /** On lit des mots de près (src/choix-de-pres.ts) : la vue est déjà réglée, on n'y touche plus ; de même pendant la montée en
   *  balançoire (montagne-foret.ts), où avancer l'œil le mettrait dans les fougères. */
  figee = false
  private repos(dt: number): void {
    if (this.figee) { this.signe = this.fait = ''; return }
    const zones = Navigation.montrees(), p = zones.length ? this.plume() : null
    if (!p) { this.signe = this.fait = ''; return }
    const v0 = this.demandee()
    const signe = [...zones.map((z) => z.vers), Math.round(hautDesBoutons()), ...[...p.pieds.toArray(), ...v0].map((x) => x.toFixed(1))].join(' ')
    if (signe !== this.signe) { this.signe = signe; this.calme = 0 }
    this.calme += dt
    if (this.calme < 0.25 || this.fait === signe) return
    this.fait = signe
    const c = this.R.camera, points = zones.map(({ zone }) => { zone.updateWorldMatrix(true, false); zone.geometry.computeBoundingBox(); return zone.localToWorld(zone.geometry.boundingBox!.getCenter(new Vector3())) })
    // On juge et on calcule toujours depuis la vue demandée (une chose de plus peut s'être ouverte, plus loin).
    const d = c.clone()
    d.position.fromArray(v0)
    d.lookAt(v0[3], v0[4], v0[5])
    const m = mesurerRepos(this.R.monde, d)
    const petite = !!m?.cibles.some((x) => x.dedans && Math.max(x.large, x.haut) < CIBLE_MIN)
    const assez = !!m && m.plume >= PLUME_MIN && !petite
    const quoi = { vue: v0, fov: c.fov, aspect: c.aspect, ...p, points, but: petite ? 0.22 : 0.2, couvert: hautDesBoutons() / innerHeight }
    let v = assez ? null : serrer(quoi)
    // Une farce au bord de la vue y reste si cela ne coûte presque rien à la taille de Plume (gardées une à une).
    if (v) for (const f of farcesMontrees()) {
      const avec = serrer({ ...quoi, points: [...quoi.points, f] })
      if (avec && part(avec, p, c.fov) >= Math.max(PLUME_MIN, 0.88 * part(v, p, c.fov))) { quoi.points = [...quoi.points, f]; v = avec }
    }
    // Un décor sur le passage de l'œil, ou qui cacherait Plume de là-bas, ou l'œil au ras du sol : on avance moins, on n'efface rien.
    const oeil = new Vector3().fromArray(v0), tete = p.pieds.clone().setY(p.pieds.y + p.taille * 0.8)
    if (v) {
      const plein = v
      v = [1, 0.85, 0.7, 0.55, 0.4].map((k) => plein.map((x, i) => v0[i] + (x - v0[i]) * k)).find((w) => {
        const o = new Vector3().fromArray(w)
        return this.obstacle(o, tete) === null && this.obstacle(oeil, o) === null && this.obstacle(o, o.clone().setY(o.y - 0.7)) === null
      }) ?? null
    }
    const but = v ?? v0
    if (this.vue().some((x, i) => Math.abs(x - (but[i] ?? x)) > 0.05)) void this.glisser(but, 0.9)
  }
  /** Suivre Plume pendant qu'elle marche (null : fini). Seulement au téléphone, et si elle est trop petite. */
  suivre = false
  private vu = 0
  private cache = false
  private pas(dt: number): void {
    const p = this.plume()
    if (!p) return
    const c = this.R.camera, v0 = this.demandee(), v = this.vue()
    const w = serrer({ vue: v0, fov: c.fov, aspect: c.aspect, ...p, points: [], but: 0.24 })
    if (!w) return
    // Un décor entre l'œil et Plume : on attend de l'avoir passé (regardé trois fois par seconde, pas à chaque image).
    if ((this.vu -= dt) <= 0) { this.vu = 0.3; this.cache = this.obstacle(new Vector3().fromArray(w), p.pieds.clone().setY(p.pieds.y + p.taille * 0.8)) !== null }
    if (this.cache) return
    const k = Math.min(1, dt * 1.6), demande = v0
    this.cadrer(v.map((x, i) => x + ((w[i] ?? x) - x) * k))
    this.demande = demande
  }

  /**
   * Dans une pièce, reculer ferait passer l'œil derrière les murs : on ouvre l'angle à la place (au plus 90°),
   * pour garder la même largeur de pièce qu'un écran 16/10 (né au décor de la poste, lot B ; commun au lot D).
   * `angle` : l'angle pour un écran large ; null revient à la règle du recul.
   */
  ouvrir(angle: number | null): void {
    this.angle = angle
    this.ouverture()
  }
  /** Recalcule l'angle (après un changement de taille de l'écran). */
  ouverture(): void {
    if (this.angle === null) return
    const c = this.R.camera, l = 1.6
    c.fov = c.aspect >= l ? this.angle : Math.min(90, (2 * Math.atan((Math.tan((this.angle * Math.PI) / 360) * l) / c.aspect) * 180) / Math.PI)
    c.updateProjectionMatrix()
  }

  /**
   * Une vue réglée pour un écran large (16/9) garde à peu près ce qu'elle montre sur un écran plus étroit
   * (téléphone debout) : l'œil recule sur sa ligne de visée, au plus de 2,4 fois (sauf dans une pièce : `ouvrir`).
   */
  ajuster(v: Vue): Vue {
    if (this.angle !== null) return v
    const a = this.R.camera.aspect
    const k = Math.min(2.4, Math.max(1, 1.78 / a))
    if (k === 1) return v
    const c = new Vector3().fromArray(v, 3)
    const p = new Vector3().fromArray(v).sub(c).multiplyScalar(k).add(c)
    return [p.x, p.y, p.z, v[3], v[4], v[5]]
  }

  /** Va à la vue tout de suite (`brute` : sans l'ajuster à l'écran). */
  poser(v: Vue, brute = false): void {
    this.arreter()
    if (this.libre) return
    this.main = false
    this.demande = brute ? v : this.ajuster(v)
    this.cadrer(this.demande)
  }

  /** Va de la vue du moment (ou de `depuis`) à `v` en `duree` secondes ; tenue à l'arrivée. `brute` : sans l'ajuster à l'écran. */
  aller(v: Vue, duree: number, o: { depuis?: Vue; brute?: boolean } = {}): Promise<void> {
    this.arreter()
    if (this.libre) return Promise.resolve()
    this.main = false
    this.demande = o.brute ? v : this.ajuster(v)
    return this.glisser(this.demande, duree, o.depuis)
  }
  private glisser(v: Vue, duree: number, depuis = this.vue()): Promise<void> {
    this.de = depuis
    this.vers = v
    this.t = 0
    this.duree = Math.max(duree, 1e-3)
    return new Promise((r) => (this.tenir = r))
  }

  arreter(): void {
    this.de = this.vers = null
    const t = this.tenir
    this.tenir = null
    t?.()
  }

  image(dt: number): void {
    if (!this.de || !this.vers) {
      const bas = innerHeight < ECRAN_BAS && !this.libre && !this.main
      if (bas) { if (this.suivre && !this.figee) this.pas(dt); else this.repos(dt) }
      this.R.bouge = !!this.de || (bas && this.fait !== this.signe)
      return
    }
    this.R.bouge = true
    this.t += dt
    const k = lisse(Math.min(this.t / this.duree, 1))
    const p = new Vector3().fromArray(this.de).lerp(new Vector3().fromArray(this.vers), k)
    const c = new Vector3().fromArray(this.de, 3).lerp(new Vector3().fromArray(this.vers, 3), k)
    const a0 = this.de[6], a1 = this.vers[6] ?? a0
    this.cadrer(a0 === undefined || a1 === undefined ? [p.x, p.y, p.z, c.x, c.y, c.z] : [p.x, p.y, p.z, c.x, c.y, c.z, a0 + (a1 - a0) * k])
    if (this.t >= this.duree) this.arreter()
  }
}
