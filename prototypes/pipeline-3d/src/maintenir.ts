// Geste commun « maintenir appuyé » (lot RS, 21/12) : l'enfant garde le doigt (ou le bouton de la souris) sur une
// chose tant que l'action se fait : pousser le radeau jusqu'à l'eau, tenir les lianes pendant que les écureuils
// tressent, et ensuite tirer la corde de la cloche des grottes (deuxième usage prévu, d'où le module commun).
//   - une JAUGE discrète : un fin anneau qui se remplit près du doigt (au-dessus du doigt sur un écran tactile, pour
//     qu'il ne la cache pas) ; rien ne brille sur la chose, rien ne désigne quoi toucher (règle de Jérémie, 21/12) ;
//   - si l'on lâche avant la fin, l'avance redescend doucement (on peut reprendre), sans gronder ;
//   - la page dit ce qui se touche (`touche`) et ce que fait l'avance (`avance(p)`, p de 0 à 1) ; `fini()` à 1.
// Pendant l'appui, la caméra ne tourne pas (OrbitControls coupé), puis elle est rendue telle qu'elle était.
export interface OptionsMaintenir {
  /** Le temps qu'il faut garder appuyé (s). */
  duree: number
  /** Le temps pour redescendre de 1 à 0 quand on lâche (s) ; 0 : l'avance reste où elle est. */
  retour?: number
  /** Le doigt est-il sur la chose ? (coordonnées de l'écran, en pixels du canvas) */
  touche(x: number, y: number): boolean
  /** À chaque image : l'avance (0 à 1). */
  avance?(p: number): void
  /** Quand l'avance arrive à 1 (une fois). */
  fini?(): void
  /** Ce qui empêche la caméra de tourner pendant l'appui (OrbitControls). */
  orbite?: { enabled: boolean }
}

export class Maintenir {
  /** L'avance, de 0 à 1. */
  p = 0
  private actif = false
  private appui: number | null = null
  private avant = 0
  private boucle = 0
  private finie = false
  private readonly jauge: HTMLDivElement
  private readonly arc: SVGCircleElement
  private readonly orbiteAvant: boolean

  constructor(readonly canvas: HTMLElement, readonly o: OptionsMaintenir) {
    this.orbiteAvant = o.orbite?.enabled ?? true
    this.jauge = document.createElement('div')
    Object.assign(this.jauge.style, { position: 'fixed', width: '46px', height: '46px', marginLeft: '-23px', marginTop: '-23px', pointerEvents: 'none', opacity: '0', transition: 'opacity .25s', zIndex: '5' })
    const R = 19, L = 2 * Math.PI * R
    this.jauge.innerHTML = `<svg viewBox="0 0 46 46" width="46" height="46"><circle cx="23" cy="23" r="${R}" fill="none" stroke="rgba(255,250,240,.55)" stroke-width="4"/><circle cx="23" cy="23" r="${R}" fill="none" stroke="#fffaf0" stroke-width="4" stroke-linecap="round" stroke-dasharray="${L}" stroke-dashoffset="${L}" transform="rotate(-90 23 23)" style="filter:drop-shadow(0 0 2px rgba(60,40,20,.5))"/></svg>`
    this.arc = this.jauge.querySelectorAll('circle')[1] as SVGCircleElement
    document.body.appendChild(this.jauge)
    canvas.addEventListener('pointerdown', this.bas)
    window.addEventListener('pointerup', this.haut)
    window.addEventListener('pointercancel', this.haut)
    canvas.addEventListener('pointermove', this.bouge)
  }

  /** On peut maintenir (ou plus). Remet l'avance à 0 quand on arme. */
  armer(oui = true): void {
    this.actif = oui
    if (oui) { this.p = 0; this.finie = false; this.dessiner() }
    else { this.lacher(); this.jauge.style.opacity = '0' }
  }

  /** Retire le geste de la page. */
  defaire(): void {
    this.armer(false)
    this.canvas.removeEventListener('pointerdown', this.bas)
    window.removeEventListener('pointerup', this.haut)
    window.removeEventListener('pointercancel', this.haut)
    this.canvas.removeEventListener('pointermove', this.bouge)
    cancelAnimationFrame(this.boucle)
    this.jauge.remove()
  }

  private readonly bas = (e: PointerEvent): void => {
    if (!this.actif || this.finie) return
    const r = this.canvas.getBoundingClientRect()
    if (!this.o.touche(e.clientX - r.left, e.clientY - r.top)) return
    this.appui = e.pointerId
    if (this.o.orbite) this.o.orbite.enabled = false
    this.placer(e)
    this.jauge.style.opacity = '1'
    this.avant = performance.now()
    cancelAnimationFrame(this.boucle)
    this.boucle = requestAnimationFrame(this.image)
  }
  private readonly bouge = (e: PointerEvent): void => { if (e.pointerId === this.appui) this.placer(e) }
  private readonly haut = (e: PointerEvent): void => { if (e.pointerId === this.appui) this.lacher() }

  private lacher(): void {
    if (this.appui === null) return
    this.appui = null
    if (this.o.orbite) this.o.orbite.enabled = this.orbiteAvant
  }

  private placer(e: PointerEvent): void {
    const dessus = e.pointerType === 'mouse' ? 0 : 58          // au doigt, la jauge est au-dessus du doigt
    this.jauge.style.left = `${e.clientX}px`
    this.jauge.style.top = `${e.clientY - dessus}px`
  }

  private readonly image = (): void => {
    const t = performance.now(), dt = Math.min(0.25, (t - this.avant) / 1000)
    this.avant = t
    if (this.appui !== null) this.p = Math.min(1, this.p + dt / this.o.duree)
    else if (this.o.retour) this.p = Math.max(0, this.p - dt / this.o.retour)
    this.dessiner()
    this.o.avance?.(this.p)
    if (this.p >= 1 && !this.finie) {
      this.finie = true
      this.lacher()
      this.o.fini?.()
      setTimeout(() => (this.jauge.style.opacity = '0'), 250)
      return
    }
    if (this.appui === null && (this.p <= 0 || !this.o.retour)) { this.jauge.style.opacity = '0'; return }
    this.boucle = requestAnimationFrame(this.image)
  }

  private dessiner(): void {
    const L = Number(this.arc.getAttribute('stroke-dasharray'))
    this.arc.setAttribute('stroke-dashoffset', String(L * (1 - this.p)))
  }

  /** Pour le robot : appuyer `s` secondes (sans doigt réel), puis lâcher. */
  async essayer(s: number): Promise<void> {
    const t0 = performance.now()
    this.appui = -1
    this.avant = t0
    this.boucle = requestAnimationFrame(this.image)
    await new Promise((r) => setTimeout(r, s * 1000))
    this.lacher()
  }
}
