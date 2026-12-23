// Geste commun « maintenir appuyé » (lot RS, 21/12) : l'enfant garde le doigt (ou le bouton de la souris) sur une
// chose tant que l'action se fait : pousser le radeau jusqu'à l'eau, tenir les lianes pendant que les écureuils
// tressent, et ensuite tirer la corde de la cloche des grottes (deuxième usage prévu, d'où le module commun).
//   - une JAUGE discrète : un fin anneau qui se remplit près du doigt (au-dessus du doigt sur un écran tactile, pour
//     qu'il ne la cache pas) ; rien ne brille sur la chose, rien ne désigne quoi toucher (règle de Jérémie, 21/12) ;
//   - si l'on lâche avant la fin, l'avance redescend doucement (on peut reprendre), sans gronder ;
//   - la page dit ce qui se touche (`touche`) et ce que fait l'avance (`avance(p)`, p de 0 à 1) ; `fini()` à 1.
//   - rester appuyé ne va pas de soi (Jérémie, 23/12 : « c'est bien, mais pas instinctif ») : qui a touché puis lâché trop
//     tôt voit l'anneau rester là, à demi rempli, qui se resserre et s'élargit comme un doigt qui appuie ; `aide` le montre
//     dès que le geste est armé (à n'armer qu'une fois la chose choisie par l'enfant) et fait dire la consigne du geste.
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
  /** Montrer le geste dès qu'il est armé : `ou` (points de l'écran) porte l'anneau ; `dire` : la consigne, en commençant,
   *  puis quand l'enfant a lâché trop tôt (pas plus d'une fois toutes les 5 s). */
  aide?: { ou(): { x: number; y: number }; dire(): void }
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
  /** L'anneau reste à l'écran sans doigt : il montre qu'on appuie. */
  private invite = false
  private dit = -Infinity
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
    if (oui) {
      this.p = 0
      this.finie = false
      this.dessiner()
      if (this.o.aide) { this.inviter(); this.consigne() }
    } else { this.lacher(); this.invite = false; this.jauge.style.opacity = '0' }
  }

  /** Le doigt déjà posé quand on arme : le même appui choisit la chose et commence à la pousser. */
  reprendre(e: PointerEvent): void { this.bas(e) }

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

  private consigne(): void {
    if (!this.o.aide || performance.now() - this.dit < 5000) return
    this.dit = performance.now()
    this.o.aide.dire()
  }
  private inviter(): void {
    this.invite = true
    this.jauge.style.opacity = '1'
    this.avant = performance.now()
    cancelAnimationFrame(this.boucle)
    this.boucle = requestAnimationFrame(this.image)
  }

  private readonly bas = (e: PointerEvent): void => {
    if (!this.actif || this.finie) return
    const r = this.canvas.getBoundingClientRect()
    if (!this.o.touche(e.clientX - r.left, e.clientY - r.top)) return
    this.appui = e.pointerId
    this.invite = false
    this.jauge.style.transform = ''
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
    if (this.actif && !this.finie && this.p < 1) { this.inviter(); this.consigne() }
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
    if (this.invite) {
      const q = this.o.aide?.ou()
      if (q) { this.jauge.style.left = `${q.x}px`; this.jauge.style.top = `${q.y}px` }
      // Un doigt qui appuie : l'anneau se resserre d'un coup, tient, puis se rouvre.
      const u = (t / 1600) % 1
      this.jauge.style.transform = `scale(${(1.35 - 0.45 * Math.min(1, u < 0.75 ? u / 0.15 : (1 - u) / 0.25)).toFixed(3)})`
    }
    this.o.avance?.(this.p)
    if (this.p >= 1 && !this.finie) {
      this.finie = true
      this.lacher()
      this.o.fini?.()
      setTimeout(() => (this.jauge.style.opacity = '0'), 250)
      return
    }
    if (this.appui === null && !this.invite && (this.p <= 0 || !this.o.retour)) { this.jauge.style.opacity = '0'; return }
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
