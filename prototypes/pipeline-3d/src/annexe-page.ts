// Une page de jeu annexe (lot JA10, 24/12) : ce que les jeux qui ont leur propre décor ont en commun (chef de halte, vide-grenier,
// heure du bain). La page d'un lieu l'ouvre par-dessus elle (src/ouvrir-page.ts) ; elle finit par un message, réussi ou non.
//   - la voix et la bulle ; « Arrêter » toujours là (un jeu annexe n'oblige jamais) ;
//   - les autres personnages marchent (`marcher`) ; Plume, elle, est menée par LieuPilote ;
//   - un écrit reste sous les yeux pendant que l'enfant cherche (`tenirEcrit`) : Plume ne le lit que s'il le demande ;
//   - le fondu, l'essai de la page seule (« Rejouer »), ce que le robot demande (outils/jouer-ja10.cjs).
// `#cadre` : ouverte par une autre page. `#fois=n` : la énième partie (les textes changent d'une fois à l'autre). `#vite`, `#muet`.
import { Vector3 } from 'three'
import andika from '../../../node_modules/@fontsource/andika/files/andika-latin-400-normal.woff2?inline'
import { AVENTURE } from '../../../src/adventure/histoire'
import type { Emotion } from '../../../src/adventure/noyau/emotions'
import { gagnerTimbre } from './album'
import { annexes } from './annexes'
import { insecable } from './etiquette'
import { avance, enRoute, type Trajet } from './envolee'
import { LieuPilote, VITE, type OptionsLieu } from './lieu-pilote'
import type { DeclLieu } from './navigation'
import type { Dire } from './panneau'
import type { Personnage } from './personnage'
import { octets } from './rendu'
import type { Objet } from './tableau'
import { Voix } from './voix'
import './page.css'
import './panneau.css'
import './annexe-page.css'

export interface Replique { qui: string; texte: string; emotion?: Emotion }
export const params = new URLSearchParams(location.hash.slice(1))
const CADRE = params.has('cadre') && parent !== window
const REGLAGES: Record<string, { pitch: number; rate: number }> = {
  plume: { pitch: 1.1, rate: 1 }, hector: { pitch: 0.8, rate: 0.95 }, lucien: { pitch: 1.05, rate: 0.85 }, milo: { pitch: 1.4, rate: 1.1 }, mila: { pitch: 1.45, rate: 1.1 },
  augustin: { pitch: 0.95, rate: 0.95 }, perle: { pitch: 1, rate: 0.88 }, 'mamie-berenice': { pitch: 0.8, rate: 0.85 }, echo: { pitch: 1.25, rate: 0.8 },
  firmin: { pitch: 0.85, rate: 1 }, brindille: { pitch: 1.3, rate: 1.05 }, copeau: { pitch: 0.6, rate: 0.85 },
}
const $ = <T extends HTMLElement>(s: string) => document.querySelector<T>(s)!
const nomDe = (id: string) => AVENTURE.personnages.find((p) => p.id === id)?.nom ?? ({ plume: 'Plume', echo: 'L’écho', copeau: 'Copeau' }[id] ?? id)

/** La police des écrits du décor, à charger avant de monter le monde. */
export async function chargerPolice(): Promise<void> {
  const p = new FontFace('Andika', octets(andika))
  await p.load()
  ;(document.fonts as unknown as { add(f: FontFace): void }).add(p)
}

/** Le téléphone est debout : l'image est étroite, on recule. */
export const DEBOUT = innerWidth < innerHeight

export interface OptionsPage extends Omit<OptionsLieu, 'lieu'> {
  /** Les mêmes vues, téléphone debout. */
  vuesDebout: Record<string, number[]>
  /** Le jeu (src/annexes.ts). */
  jeu: string
  titre: string
  /** La première vue aussi est prise telle quelle (sous terre, reculer ferait passer derrière les murs). */
  telles?: boolean
  /** Où Plume se tient en attendant. */
  place: [number, number, number]
}

export class PageAnnexe {
  readonly L: LieuPilote
  readonly voix: Voix
  readonly journal: string[] = []
  /** L'horloge que l'enfant règle (pour le robot). */
  cadran: Objet | null = null
  /** La énième partie de ce jeu (0 : la première) : elle choisit les textes. */
  readonly fois: number
  private readonly trajets = new Map<Personnage, { s: Trajet; t: number; tenir: () => void }>()
  /** Les bruits s'entendent. */
  readonly sons = !params.has('muet')
  private noir = 1
  private noirVise = 1
  private bulles = 0
  private fini = false

  constructor(readonly o: OptionsPage) {
    this.fois = Number(params.get('fois') ?? annexes.lire().reussis[o.jeu] ?? 0)
    document.documentElement.classList.add('train', 'annexe-page')
    document.body.insertAdjacentHTML('beforeend', `<div id="fondu"></div><button id="arreter">◀ Arrêter</button><div id="ecrit-tenu" hidden><span></span><button>Lire avec Plume</button></div>
      <button id="encore" title="Réentendre" aria-label="Réentendre">🔊</button><div id="tri-haut"><div id="bulle" hidden><b id="qui"></b><span id="dit"></span></div></div><div id="fin" hidden><p></p><button id="rejouer">↻ Rejouer</button></div>`)
    this.voix = new Voix({ reglages: REGLAGES, muet: params.has('muet'), permis: () => true })
    const lieu = { lieu: o.jeu, titre: o.titre, vue: Object.values(o.vues)[0], plume: o.place, touchables: [] } as unknown as DeclLieu
    o.R.orbit.maxDistance = 60        // l'enfant ne tourne pas la caméra : les vues des pages, debout surtout, reculent autant qu'il faut
    this.L = new LieuPilote({ ...o, vues: DEBOUT ? o.vuesDebout : o.vues, lieu, image: (t, dt) => { this.avancer(dt); o.image(t, dt) } })
    this.L.lireAvec = (t) => this.lireEnsemble(t)
    $('#encore').onclick = () => void this.voix.reentendre()
    $('#arreter').onclick = () => void this.finir(false)
    $('#rejouer').onclick = () => location.reload()
    addEventListener('error', (e) => this.noter('Erreur : ' + e.message))
    addEventListener('unhandledrejection', (e) => this.noter('Erreur : ' + String((e.reason as Error)?.message ?? e.reason)))
  }

  /** L'enfant a arrêté. */
  get arretee(): boolean { return this.fini }
  noter(s: string): void { this.journal.push(s) }

  // ─── Dire ───
  /** `ecrit` : ce que montre la bulle, quand un mot doit s'écouter seulement. */
  async dire(r: Replique, consigne = false, ecrit = r.texte): Promise<void> {
    if (this.fini) return
    const { voix } = this
    if (voix.occupee && !(await voix.place())) return
    const moi = ++this.bulles
    $('#bulle').hidden = false
    $('#qui').textContent = nomDe(r.qui) + ' : '
    $('#dit').textContent = insecable(ecrit)
    this.noter(`${r.qui} : ${r.texte}`)
    if (voix.saute(r.qui, r.texte, consigne)) { $('#bulle').hidden = true; return }      // l'enfant est passé à la suite
    this.L.parle = r.qui
    await voix.dire(r.qui, r.texte, { consigne })
    if (moi !== this.bulles) return
    this.L.parle = null
    $('#bulle').hidden = true
  }
  async direTout(l: readonly Replique[]): Promise<void> { for (const r of l) await this.dire(r) }
  /** La voix de la page, pour les panneaux (payer, écrire un mot, le timbre). */
  readonly direPanneau: Dire = Object.assign((qui: string, texte: string) => this.dire({ qui, texte }), { couper: () => this.voix.couper() })
  lireEnsemble(texte: string): void { this.voix.couper(); void this.voix.dire('plume', texte, { lireEnsemble: true }) }

  /** Un écrit que l'enfant garde sous les yeux pendant qu'il cherche (null : on le range). */
  tenirEcrit(texte: string | null): void {
    const b = $('#ecrit-tenu')
    b.hidden = !texte
    if (!texte) return
    b.querySelector('span')!.textContent = insecable(texte)
    b.querySelector('button')!.onclick = () => { this.noter('lire avec Plume'); this.lireEnsemble(texte.replace(/\n/g, ' ')) }
  }

  // ─── Les autres marchent ───
  /** `id` va par ces points [x, z], au sol du lieu ; il garde le lacet de l'arrivée, ou prend `lacet`. */
  marcher(id: string, points: [number, number][], lacet?: number): Promise<void> {
    const b = this.o.autres![id], vie = this.L.vies.get(b)!
    const pts = [b.racine.position.clone(), ...points.map(([x, z]) => this.L.auSol(x, z))]
    return new Promise<void>((tenir) => this.trajets.set(b, { s: enRoute(pts, b, vie, { vole: false }), t: 0, tenir })).then(() => { if (lacet !== undefined) b.racine.rotation.y = lacet })
  }
  /** Un saut d'un seul élan (monter dans un wagon, en descendre, entrer dans l'eau). */
  async sauter(b: Personnage, a: Vector3, haut = 0.22, duree = 0.42): Promise<void> {
    const de = b.racine.position.clone(), t0 = this.L.horloge
    for (let k = 0; k < 1;) {
      await this.L.attendre(0.001)
      k = Math.min(1, (this.L.horloge - t0) / duree)
      b.racine.position.lerpVectors(de, a, k)
      b.racine.position.y += haut * Math.sin(Math.PI * k)
    }
  }
  poser(id: string, x: number, z: number, lacet: number): void {
    const b = this.o.autres![id]
    b.racine.position.copy(this.L.auSol(x, z))
    b.racine.rotation.y = lacet
  }
  private avancer(dt: number): void {
    for (const [b, m] of this.trajets) {
      m.t += avance(m.s, dt)
      const a = m.s.a(m.t)
      b.racine.position.copy(a.pos)
      b.racine.rotation.y = a.lacet
      if (a.fini) { this.trajets.delete(b); m.tenir() }
    }
    this.voix.image(dt)
    this.noir += Math.sign(this.noirVise - this.noir) * Math.min(Math.abs(this.noirVise - this.noir), dt / 0.35)
    $('#fondu').style.opacity = String(this.noir)
  }

  // ─── Commencer, finir ───
  async fondu(vers: 0 | 1): Promise<void> { this.noirVise = vers; await this.L.attendre(0.4 * VITE) }
  demarrer(vue: string, partie: () => Promise<boolean>): void {
    this.L.poser(this.o.place)
    if (this.o.telles) this.o.cam.poser(this.L.o.vues[vue], true)
    else this.L.poserVue(vue)
    this.L.demarrer()
    void this.fondu(0).then(partie).then((r) => this.finir(r))
  }
  /** Le timbre et les gemmes d'un jeu réussi. */
  async gagner(): Promise<void> { await gagnerTimbre(this.o.jeu, this.direPanneau) }
  async finir(reussi: boolean): Promise<void> {
    if (this.fini) return
    this.fini = true
    this.voix.couper()
    this.noter(reussi ? 'jeu réussi' : 'jeu arrêté')
    this.tenirEcrit(null)
    $('#arreter').hidden = true
    this.noirVise = 1
    await this.L.attendre(0.4 * VITE)
    if (CADRE) return void parent.postMessage({ annexe: this.o.jeu, reussi }, '*')
    $('#fin p').textContent = reussi ? 'C’est réussi !' : 'À bientôt !'
    $('#fin').hidden = false
  }

  /** Ce que le robot lit (outils/jouer-ja10.cjs). */
  robot(etat: () => Record<string, unknown>): void {
    (window as unknown as { annexePage: unknown }).annexePage = {
      etat: () => ({ ...etat(), fini: this.fini, fois: this.fois, ouverts: this.L.pret ? this.L.ouverts : [], bulle: $('#bulle').hidden ? null : $('#dit').textContent, ecrit: $('#ecrit-tenu').hidden ? null : $('#ecrit-tenu span').textContent, journal: [...this.journal] }),
      ou: (id: string) => this.L.ou(id),
      /** Le centre du cadran à l'écran, et où poser le doigt pour viser midi et trois heures. */
      cadran: () => {
        const h = this.cadran
        if (!h) return null
        const z = h.fiche.zones!.cadran, r = z.demi[0] * 0.7
        return [[0, 0], [0, r], [r, 0]].map(([x, y]) => { const p = new Vector3(z.centre[0] + x, z.centre[1] + y, z.centre[2]).applyMatrix4(h.racine.matrixWorld).project(this.o.R.camera); return [((p.x + 1) / 2) * innerWidth, ((1 - p.y) / 2) * innerHeight] })
      },
      L: this.L, R: this.o.R,
    }
  }
}
