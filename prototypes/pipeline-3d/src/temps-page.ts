// Le temps d'une page : on attend d'après son horloge, pas celle du téléphone. Une page ralentie ou accélérée (#vite) garde donc
// ses attentes en ordre, et une page en pause n'avance pas.

/** Attendre `s` secondes de l'horloge de la page (`heure`). La page appelle `image()` après avoir avancé son horloge. */
export class Attentes {
  private liste: { fin: number; tenir: () => void }[] = []
  constructor(private readonly heure: () => number) {}
  readonly attendre = (s: number): Promise<void> => new Promise((tenir) => this.liste.push({ fin: this.heure() + s, tenir }))
  image(): void {
    const prets = this.liste.filter((a) => this.heure() >= a.fin)
    this.liste = this.liste.filter((a) => this.heure() < a.fin)
    for (const a of prets) a.tenir()
  }
  /** L'horloge avance, mais pas ces attentes (l'enfant relit un papier au milieu d'un geste). */
  retarder(dt: number): void { for (const a of this.liste) a.fin += dt }
  /** Une partie recommence : plus personne n'attend. */
  liberer(): void {
    for (const a of this.liste) a.tenir()
    this.liste = []
  }
}

/** Faire quelque chose pendant `d` secondes : `f` reçoit l'avancée, de 0 à 1, à chaque image. */
export class Durees {
  private liste: { t: number; d: number; f: (u: number) => void; tenir: () => void }[] = []
  readonly pendant = (d: number, f: (u: number) => void): Promise<void> => new Promise((tenir) => this.liste.push({ t: 0, d, f, tenir }))
  get nombre(): number { return this.liste.length }
  image(dt: number): void {
    for (const k of this.liste) { k.t += dt; k.f(Math.min(1, k.t / k.d)) }
    const finies = this.liste.filter((k) => k.t >= k.d)
    this.liste = this.liste.filter((k) => k.t < k.d)
    for (const k of finies) k.tenir()
  }
}
