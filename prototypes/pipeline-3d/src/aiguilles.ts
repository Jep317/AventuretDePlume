// Geste commun « tourner les aiguilles » (lot RP de la rive est, 21/12 : l'horloge du ponton, défi panneau-des-marees ;
// resservira à l'horloge détraquée et à celle de la gare). Une horloge de l'atelier déclare son cadran (étiquette
// « cadran », zone « cadran ») et deux accroches au centre (« heures », « minutes ») où le décor accroche deux aiguilles
// (objets à part, pointe vers -z, tournant sur leur origine : src/decor.ts, `sur` + `accroche`).
//   - `chiffres` : écrit les douze chiffres sur l'étiquette du cadran (en imprimerie : comme tout écrit, par le jeu) ;
//   - `regler` / `tourner` : met l'heure d'un coup ou en tournant (une démonstration, un retour en arrière) ;
//   - `saisir` : l'enfant fait tourner la GRANDE aiguille au doigt ou à la souris ; la petite suit, comme sur une vraie
//     horloge (un tour de la grande = une heure). Au lâcher, la grande se cale sur le pas (30 min : heures et
//     demi-heures ; 60 : heures seules ; 5 : les minutes). Rien ne désigne la réponse : à la souris, le cadran
//     s'éclaire à peine quand on le survole ; au doigt, rien.
// L'heure est tenue en minutes sur 12 h (0 à 719) ; `valeur(apresMidi)` la rend comme le défi l'attend (« 16:00 »).
import { CanvasTexture, Mesh, MeshBasicMaterial, PlaneGeometry, Plane, Quaternion, Raycaster, SRGBColorSpace, Vector2, Vector3, type PerspectiveCamera } from 'three'
import { poser } from './etiquette'
import type { Objet } from './tableau'

export interface OptionsAiguilles {
  /** Le pas où la grande aiguille se cale au lâcher (minutes) : 30 par défaut (heures et demi-heures). */
  pas?: number
}

const TOUR = 720            // minutes en 12 heures

export class Aiguilles {
  /** L'heure affichée, en minutes depuis midi ou minuit (0 à 719). */
  minutes = 0
  private readonly q0h: Quaternion
  private readonly q0m: Quaternion
  private readonly centre: Vector3
  private readonly normale: Vector3
  private readonly haut: Vector3
  private readonly rayon: number
  private readonly lueur: Mesh
  private animation: { de: number; a: number; t0: number; duree: number; fin: () => void } | null = null
  /** Appelé à chaque changement d'heure par l'enfant (pendant qu'il tourne, et au lâcher avec `fini`). */
  quandTourne: ((minutes: number, fini: boolean) => void) | null = null

  constructor(readonly horloge: Objet, readonly heures: Objet, readonly grande: Objet, readonly o: OptionsAiguilles = {}) {
    this.q0h = heures.racine.quaternion.clone()
    this.q0m = grande.racine.quaternion.clone()
    const e = horloge.fiche.etiquettes?.find((x) => x.nom === 'cadran')
    const z = horloge.fiche.zones?.cadran
    if (!e || !z) throw new Error(`« ${horloge.id} » n'a pas de cadran (étiquette et zone « cadran »).`)
    this.centre = new Vector3(...e.centre)
    this.normale = new Vector3(...e.normale).normalize()
    this.haut = new Vector3(...(e.haut ?? [0, 1, 0])).normalize()
    this.rayon = z.demi[0]
    // la lueur du survol (souris seulement) : un disque blanc très léger posé sur le cadran
    this.lueur = new Mesh(new PlaneGeometry(this.rayon * 2, this.rayon * 2), new MeshBasicMaterial({ map: disque(), transparent: true, opacity: 0.22, depthWrite: false }))
    poser(this.lueur, { ...e, largeur: this.rayon * 2, hauteur: this.rayon * 2 }, 0.012)
    this.lueur.visible = false
    horloge.racine.add(this.lueur)
  }

  /** Écrit les douze chiffres sur le cadran (police chargée par la page). */
  chiffres(police = 'Andika', encre = '#23232B'): Mesh {
    const e = this.horloge.fiche.etiquettes!.find((x) => x.nom === 'cadran')!
    const N = 512, c = document.createElement('canvas')
    c.width = c.height = N
    const g = c.getContext('2d')!
    g.fillStyle = encre
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    g.font = `${N * 0.12}px '${police}'`
    for (let h = 1; h <= 12; h++) {
      const a = (h / 12) * Math.PI * 2
      g.fillText(String(h), N / 2 + Math.sin(a) * N * 0.4, N / 2 - Math.cos(a) * N * 0.4 + N * 0.01)
    }
    const t = new CanvasTexture(c)
    t.colorSpace = SRGBColorSpace
    const m = new Mesh(new PlaneGeometry(e.largeur, e.hauteur), new MeshBasicMaterial({ map: t, transparent: true, depthWrite: false }))
    this.horloge.racine.add(poser(m, e, 0.0008))
    return m
  }

  /** Met les aiguilles à `minutes` (sur 12 h ; 16 h = 4 h = 240). */
  regler(minutes: number): void {
    this.minutes = ((Math.round(minutes) % TOUR) + TOUR) % TOUR
    this.montrer(this.minutes)
  }

  /** Tourne les aiguilles jusqu'à `minutes`, dans le sens des aiguilles d'une montre (durée en s, horloge de la page). */
  tourner(minutes: number, duree = 1.5): Promise<void> {
    let a = ((minutes % TOUR) + TOUR) % TOUR
    while (a < this.minutes) a += TOUR
    return new Promise((fin) => { this.animation = { de: this.minutes, a, t0: -1, duree, fin } })
  }

  /** L'heure, comme le défi l'attend : « 04:00 », ou « 16:00 » si `apresMidi`. */
  valeur(apresMidi = false): string {
    const m = Math.round(this.minutes)
    const h = Math.floor(m / 60) % 12 + (apresMidi ? 12 : 0), mm = m % 60
    return `${String(h).padStart(2, '0')}:${String(mm).padStart(2, '0')}`
  }

  /** À chaque image (t : l'horloge de la page, en s) : fait avancer une rotation demandée par `tourner`. */
  image(t: number): void {
    const an = this.animation
    if (!an) return
    if (an.t0 < 0) an.t0 = t
    const k = Math.min(1, (t - an.t0) / an.duree), d = k * k * (3 - 2 * k)
    this.minutes = an.de + (an.a - an.de) * d
    this.montrer(this.minutes)
    if (k >= 1) { this.animation = null; this.regler(an.a); an.fin() }
  }

  private montrer(m: number): void {
    // une aiguille tourne autour de son y (la normale du cadran) ; dans le sens des aiguilles = angle négatif
    const y = new Vector3(0, 1, 0)
    this.heures.racine.quaternion.copy(this.q0h).multiply(new Quaternion().setFromAxisAngle(y, -(m / TOUR) * Math.PI * 2))
    this.grande.racine.quaternion.copy(this.q0m).multiply(new Quaternion().setFromAxisAngle(y, -((m % 60) / 60) * Math.PI * 2))
  }

  /** L'angle (0 = midi, dans le sens des aiguilles, en tours) du point du cadran sous le rayon, ou null s'il le manque. */
  private angle(rayon: Raycaster, marge = 1.25): number | null {
    const M = this.horloge.racine.matrixWorld
    this.horloge.racine.updateMatrixWorld(true)
    const c = this.centre.clone().applyMatrix4(M)
    const n = this.normale.clone().transformDirection(M)
    const h = this.haut.clone().transformDirection(M)
    const droite = new Vector3().crossVectors(h, n)
    const p = rayon.ray.intersectPlane(new Plane().setFromNormalAndCoplanarPoint(n, c), new Vector3())
    if (!p) return null
    const d = p.sub(c)
    const s = this.horloge.racine.getWorldScale(new Vector3()).x
    if (d.length() > this.rayon * s * marge) return null
    return ((Math.atan2(d.dot(droite), d.dot(h)) / (Math.PI * 2)) + 1) % 1
  }

  /** Le cadran se tourne au doigt ou à la souris sur `toile` : rend de quoi arrêter. Pendant qu'on tourne, la caméra
   *  ne bouge pas (`orbite.enabled`). */
  saisir(toile: HTMLElement, camera: PerspectiveCamera, orbite?: { enabled: boolean }): () => void {
    const rayon = new Raycaster(), ndc = new Vector2()
    const viser = (e: PointerEvent) => {
      const b = toile.getBoundingClientRect()
      ndc.set(((e.clientX - b.left) / b.width) * 2 - 1, -((e.clientY - b.top) / b.height) * 2 + 1)
      rayon.setFromCamera(ndc, camera)
      return rayon
    }
    let prise: { avant: number; id: number } | null = null
    const bas = (e: PointerEvent) => {
      const a = this.angle(viser(e))
      if (a === null || this.animation) return
      prise = { avant: a, id: e.pointerId }
      if (orbite) orbite.enabled = false
      toile.setPointerCapture?.(e.pointerId)
      e.stopPropagation()
      // la grande aiguille vient là où l'on a posé le doigt (dans le même tour)
      this.vers(a)
    }
    const bouge = (e: PointerEvent) => {
      if (!prise) { if (e.pointerType === 'mouse') this.lueur.visible = this.angle(viser(e)) !== null; return }
      if (e.pointerId !== prise.id) return
      const a = this.angle(viser(e), 4)
      if (a !== null) this.vers(a)
    }
    const haut = (e: PointerEvent) => {
      if (!prise || e.pointerId !== prise.id) return
      prise = null
      if (orbite) orbite.enabled = true
      const pas = this.o.pas ?? 30
      this.regler(Math.round(this.minutes / pas) * pas)
      this.quandTourne?.(this.minutes, true)
    }
    toile.addEventListener('pointerdown', bas, { capture: true })
    toile.addEventListener('pointermove', bouge)
    toile.addEventListener('pointerup', haut)
    toile.addEventListener('pointercancel', haut)
    return () => {
      toile.removeEventListener('pointerdown', bas, { capture: true })
      toile.removeEventListener('pointermove', bouge)
      toile.removeEventListener('pointerup', haut)
      toile.removeEventListener('pointercancel', haut)
      this.lueur.visible = false
    }
  }

  /** La grande aiguille va à l'angle `a` (tours) par le plus court chemin ; la petite suit (on passe les heures). */
  private vers(a: number): void {
    const avant = ((this.minutes % 60) + 60) % 60 / 60
    let d = a - avant
    if (d > 0.5) d -= 1
    if (d < -0.5) d += 1
    this.minutes = ((this.minutes + d * 60) % TOUR + TOUR) % TOUR
    this.montrer(this.minutes)
    this.quandTourne?.(this.minutes, false)
  }
}

/** Un disque blanc flou (la lueur du survol). */
function disque(): CanvasTexture {
  const c = document.createElement('canvas')
  c.width = c.height = 64
  const g = c.getContext('2d')!
  const r = g.createRadialGradient(32, 32, 4, 32, 32, 32)
  r.addColorStop(0, 'rgba(255,255,255,1)')
  r.addColorStop(0.8, 'rgba(255,255,255,0.8)')
  r.addColorStop(1, 'rgba(255,255,255,0)')
  g.fillStyle = r
  g.fillRect(0, 0, 64, 64)
  return new CanvasTexture(c)
}

