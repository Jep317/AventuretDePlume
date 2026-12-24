// La page qui tient le moteur d'un chapitre et montre ses lieux dans des cadres (src/pilote.ts) : ce que la nuit et la montée
// recopiaient, rendu commun à la troisième page (l'horloge détraquée, lot JH1, 24/12). Les pièces (écran noir, réplique, barre,
// sons) sont dans chapitre.ts, parole.ts et page.ts, que nuit.ts, montagne.ts, descente.ts et preparatifs.ts emploient telles quelles. Ici : l'écran noir et son image, la bulle et la voix, le récit sans voix, les boutons écrits, les relances, le
// son du lieu, les boutons du coin. Rien de l'histoire : la page du chapitre garde son moteur, ses lieux et son déroulé.
// Le HTML attendu : celui de horloge.html (mêmes identifiants que montagne.html).
import andika from '../../../node_modules/@fontsource/andika/files/andika-latin-400-normal.woff2?inline'
import attachee from '../../../node_modules/@fontsource/playwrite-fr-trad/files/playwrite-fr-trad-latin-400-normal.woff2?inline'
import { indexOf } from '../../../src/adventure/noyau/etat'
import type { Histoire } from '../../../src/adventure/noyau/types'
import { mayBeSpoken } from '../../../src/adventure/noyau/voix'
import { SonDesLieux } from './ambiance-lieux'
import { attendreLieu } from './attente'
import { animerSons, brancherBarre, noir, rideau } from './chapitre'
import { $, params, surErreur } from './page'
import { preparerDire, type Dire } from './parole'
import { donnerLaMain, preterOuverture, signalerAgi } from './passer'
import { Cadres, type Scene } from './pilote'
import { chargerPolices } from './polices'
import { DELAIS, relancer } from './relance'
import { Voix } from './voix'
import './jouer.css'
import './nuit.css'

export const VITE = params.has('vite')
const REGLAGES: Record<string, { pitch: number; rate: number }> = {
  plume: { pitch: 1.1, rate: 1 }, barnabe: { pitch: 0.6, rate: 0.9 }, margot: { pitch: 1.35, rate: 1.15 }, hector: { pitch: 0.8, rate: 0.95 },
  rosalie: { pitch: 0.85, rate: 0.95 }, augustin: { pitch: 1.2, rate: 1 }, noisette: { pitch: 1.5, rate: 1.15 }, moka: { pitch: 1.4, rate: 1.15 },
}
export interface PageDeLieu { page: string; titre: string; image: string | null }
export interface Dit { qui: string; texte: string }
export interface Bouton { id: string; bouton: string }

export class PageMoteur {
  readonly journal: string[] = []
  readonly cadres: Cadres
  readonly voix: Voix
  readonly pagesVues: string[] = []
  scene: Scene | null = null
  page = ''
  /** Le lieu à l'image (pour ce qu'on entend). */
  lieu = ''
  private readonly ix
  readonly dire: Dire
  private remettreAZero = () => {}

  static async monter(h: Histoire, moment: () => string): Promise<PageMoteur> {
    await chargerPolices({ Andika: andika, 'Playwrite FR Trad': attachee })
    return new PageMoteur(h, moment)
  }
  private constructor(h: Histoire, moment: () => string) {
    this.ix = indexOf(h)
    this.cadres = new Cadres($('#scene'), VITE ? '&vite' : '', () => this.remettreAZero())
    this.voix = new Voix({ reglages: REGLAGES, muet: params.has('muet'), permis: (t, ens) => mayBeSpoken(h, t, ens) })
    this.dire = preparerDire({
      voix: this.voix, nomDe: (id) => this.nomDe(id), noter: (s) => this.noter(s), attendre: (s) => this.attendre(s), silence: 0.3,
      commence: (qui) => this.scene?.parle?.(qui),
      finit: () => this.scene?.parle?.(null),
    })
    preterOuverture(() => !$('#choix').hidden)
    brancherBarre()
    surErreur((m) => this.noter('Erreur : ' + m))
    const son = new SonDesLieux({ muet: params.has('muet'), parle: () => !!this.voix.parle, lieu: () => this.lieu + (moment() === 'soir' ? '@soir' : '') })
    animerSons(son, this.voix, VITE)
  }
  noter(s: string): void { this.journal.push(s); $('#journal').textContent = this.journal.slice(-14).join('\n') }
  attendre = (s: number) => new Promise<void>((ok) => setTimeout(ok, (VITE ? 0.15 : 1) * s * 1000))

  // ─── L'écran noir ───
  noir = noir
  lever(): void { rideau(false) }
  /** La page d'un lieu (chargée s'il le faut, sous l'écran noir), pas encore réglée. */
  async charger(p: PageDeLieu): Promise<Scene> {
    if (p.page !== this.page) {
      this.noir(p.titre, p.image)
      if (!p.image) attendreLieu($('#carte'), null)     // le ciel du petit jour : jamais un écran noir pendant qu'un lieu se charge
      this.page = p.page
      this.scene = await this.cadres.charger(p.page, p.titre)
      this.scene.lireAvec?.((t) => void this.voix.dire('plume', t, { lireEnsemble: true }))
      this.pagesVues.push(p.page)
    }
    return this.scene!
  }

  // ─── Parler, raconter ───
  nomDe(id: string): string { return this.ix.personnages.get(id)?.nom ?? (id === 'plume' ? 'Plume' : id) }
  get parle(): boolean { return !!this.voix.parle || !$('#bulle').hidden }
  /** Dire pendant que l'enfant a la main : il coupe la réplique en agissant. */
  direLibre = (qui: string, texte: string, consigne = false): Promise<void> => { const d = this.dire(qui, texte, consigne); this.voix.libre(d); return d }
  /** Ce que raconte un pas « temps » : écrit en petit, sans voix, pendant que le lieu le met en scène. */
  async raconter(montre: string, jouer?: () => Promise<void>): Promise<void> {
    this.noter(`(${montre})`)
    const phrase = montre.charAt(0).toUpperCase() + montre.slice(1).replace(/\s*;\s*(.)/g, (_, c: string) => `. ${c.toUpperCase()}`).replace(/[.!…]?$/, (m) => m || '.')
    if (!$('#carte').hidden) { $('#recit-noir').textContent = phrase; return this.attendre(2.4) }
    $('#recit').textContent = phrase
    $('#recit').hidden = false
    await (jouer?.() ?? this.attendre(1.6))
    $('#recit').hidden = true
  }

  // ─── Choisir, relancer ───
  /** Des boutons écrits ; `image` : ce qui se touche aussi dans l'image (le premier des deux gagne). */
  choisir(options: Bouton[], image?: Promise<string>): Promise<string> {
    const boite = $('#choix')
    return new Promise((rendre) => {
      const ok = (id: string) => { signalerAgi(); boite.hidden = true; rendre(id) }
      boite.replaceChildren(...options.map((o) => {
        const b = document.createElement('button')
        b.textContent = o.bouton
        b.dataset.id = o.id
        b.onclick = () => { if (image) this.scene?.cesser?.(); ok(o.id) }
        return b
      }))
      boite.classList.toggle('en-bas', !!image)
      boite.hidden = false
      donnerLaMain()
      void image?.then(ok)              // (`cesser` a oublié ce toucher si l'enfant a pris un bouton)
    })
  }
  /** Les relances d'une attente (src/relance.ts : deux au plus, jamais pendant une parole) ; un toucher dans le lieu les remet
   *  à zéro. `occupe` : en plus, ne pas parler (Plume marche). */
  relancer(attendu: Promise<unknown>, dires: (() => Promise<void>)[], occupe: () => boolean = () => false): void {
    this.remettreAZero = relancer(attendu, dires.map((dire, i) => ({ apres: VITE ? 4 : DELAIS[i], dire })), () => this.parle || occupe())
  }
}
