// Une scène pilotée (lot TJ, nuit de tempête, 21/12) : une page de lieu chargée dans un cadre par une page qui tient le
// moteur et enchaîne les lieux (nuit.html). Dans l'adresse : `#partie&pilote` (src/enchaine.ts enlève la barre d'essai).
// La page du lieu ne décide rien : elle montre l'état que la page du moteur lui donne (`regler`), met en scène un pas
// « temps » du moteur (`temps`, d'après le début du texte, comme pont.ts), fait jouer un geste à l'enfant et rend son
// issue (`geste`), anime celui qui parle (`parle`). Les deux pages sont de la même origine : la page du moteur appelle
// directement `window.scene` du cadre (pas de messages à traduire), et les promesses passent telles quelles.
// Première scène pilotée : la poste quartier général, le ponton, la boulangerie de nuit, le barrage de nuit.
import { ecouterTouchers } from './passer'
import { Raycaster, Vector2, Vector3, type Camera, type Object3D } from 'three'

export const PILOTEE = new URLSearchParams(location.hash.slice(1)).has('pilote')
if (PILOTEE) {
  // Rien que l'image : la barre d'essai, le journal, les mesures et la légende du haut sont à la page du moteur.
  document.documentElement.classList.add('enchaine', 'pilote')
  const st = document.createElement('style')
  st.textContent = '.pilote #barre, .pilote #journal, .pilote #mesures, .pilote #haut, .pilote #quoi, .pilote #fin { display: none !important; }'
  document.head.append(st)
  ecouterTouchers()                 // la voix est à la page du moteur : un toucher ici coupe sa réplique (src/passer.ts)
}

/** La voix de la page du moteur, prêtée à la page du lieu : tenue quand c'est dit. */
export type Paroles = (qui: string, texte: string) => Promise<void>

export interface Scene {
  /** L'état du lieu d'après le moteur (propre à chaque lieu : moment, bilans, voie, aides présents…). */
  regler(e: Record<string, unknown>): void | Promise<void>
  /** Mettre en scène un pas « temps » du moteur ; tenu quand c'est fini (par défaut : un temps court). */
  temps?(montre: string): Promise<void>
  /** L'enfant fait le geste demandé sur `sur` (l'ancre du moteur) ; rend l'issue. `texte` : l'écrit à lire pendant le
   *  geste, s'il y en a un (le nœud d'Ondine) : la page l'écrit en grand. `essai` : 1, puis 2 après une aide… */
  geste?(sur: string, texte?: string, essai?: number): Promise<string>
  /** La page du moteur prête sa voix : dire comment faire pendant un geste. `consigne` : à redire si l'enfant tourne en rond. */
  preterVoix?(dire: (qui: string, texte: string, consigne?: boolean) => Promise<void>): void
  /** Pendant un geste en plusieurs touchers (le nœud) : la page dit à chaque toucher utile ce que l'enfant a touché. */
  surGeste?: (quoi: string) => void
  /** Qui parle (null : personne) : la page anime sa bouche ou un petit geste. */
  parle?(qui: string | null): void
  /** L'enfant a-t-il la main (la poste, entre deux veilles) ? Les farces du lieu ne s'ouvrent qu'alors (lot F5 des farces :
   *  jamais pendant une veille, un défi, ni le noir). Sans appel, elles restent fermées. */
  farces?(ouvertes: boolean): void
  /** Ce que la page du moteur écoute (la poste : un portrait posé, la porte touchée). */
  surPlacer?: (aide: string, lieu: string | null) => boolean
  surPorte?: () => void
  /** La poste : l'enfant touche le plan du mur (la page du moteur ouvre le grand plan à lire). */
  surPlan?: () => void
  // Les lieux de plein air (la montée, lot JLM : src/lieu-pilote.ts) :
  /** Plume arrive par la sortie `depuis` (le lieu d'où elle vient), ou paraît à sa place d'attente. */
  arriver?(depuis: string | null): Promise<void>
  /** L'enfant touche l'un des ids ouverts par le moteur (une sortie, une chose) ; Plume y va ; rend l'id. */
  toucher?(ids: string[]): Promise<string>
  /** Plume parle de ce chemin : son rond doré sautille (null : elle a fini). */
  parlerChemin?(vers: string | null): void
  /** Le bouton écrit survolé (page du moteur) désigne ces choses : leur flèche se montre (src/liens-boutons.ts). */
  designer?(vers: readonly string[]): void
  /** La page du moteur écoute ce que la souris survole dans l'image, pour éclairer le bouton qui vaut la même chose. */
  surSurvol?(f: ((vers: string | null) => void) | null): void
  /** Oublier le toucher attendu (l'enfant a pris un bouton écrit). */
  cesser?(): void
  /** Lire de près l'écrit de `sur` (le texte vient des fiches) ; tenu quand l'enfant a touché « J'ai lu ». */
  lire?(sur: string, texte: string): Promise<void>
  /** Un geste qui rend une valeur (les aiguilles : « 19:00 ») que le moteur juge. */
  valeur?(sur: string): Promise<string>
  /** La descente en luge : l'enfant la lance et la joue ; tenu à l'arrivée. `surRelance` : redire comment faire. */
  descendre?(): Promise<void>
  surRelance?(f: () => void): void
  /** Planer d'un courant d'air à l'autre (l'alpage) : « aller » vers l'observatoire, « retour » ; tenu à la fin du vol. */
  planer?(sens: string): Promise<void>
  /** Plume s'en va par la sortie `vers` (quand la page du moteur a demandé comment avant qu'elle ne parte). */
  partir?(vers: string): Promise<void>
  /** L'endroit fermé que seule une mascotte ouvre (src/passages.ts) : on en parle, et celle qui sait y entre ; `long` : les
   *  mots à lire en version longue. Rend vrai si le souvenir est trouvé (la page du moteur le donne). */
  passage?(id: string, dire: Paroles, long: boolean): Promise<boolean>
  /** « Lire avec Plume » : la page du moteur donne la voix. */
  lireAvec?(f: (texte: string) => void): void
  /** Pour le robot : où toucher un id ouvert. */
  ou?(id: string): [number, number] | null
  /** Pour le robot : ce que la page sait d'elle-même, et où est une chose à l'écran (pixels). */
  etat?(): unknown
  ecran?(nom: string): [number, number] | null
}

declare global { interface Window { scene?: Scene } }

/** La page du lieu est prête : la page du moteur peut la régler et la jouer. */
export function piloter(s: Scene): void {
  window.scene = s
  if (parent !== window) parent.postMessage({ plume: true, scene: true }, '*')
}

export const attendre = (s: number) => new Promise<void>((ok) => setTimeout(ok, s * 1000))

let boite: HTMLDivElement | null = null
/** Une petite légende posée en bas de l'image, entre les boutons, pendant un geste (les étapes d'Ondine…) ; null : l'enlever.
 *  En haut, c'est la place de la bulle (bulle.css).
 *  `aLire` : c'est un écrit que l'enfant doit lire pendant le geste (le nœud d'Ondine, lot CR3) : en grand (28 points au
 *  moins sur un téléphone couché, règle du carnet), en haut et au milieu : personne ne parle pendant un geste.
 *  `phrase` : celle qui se fait en ce moment (0, la première), en couleur, pour relire en regardant. */
export function legende(texte: string | null, aLire = false, phrase = -1): void {
  if (!boite) {
    boite = document.createElement('div')
    Object.assign(boite.style, { position: 'fixed', left: '50%', transform: 'translateX(-50%)', bottom: 'max(16px, env(safe-area-inset-bottom))', zIndex: '6', width: 'max-content', maxWidth: 'min(620px, calc(100% - 380px))', pointerEvents: 'none',
      padding: '5px 14px', borderRadius: '10px', background: 'rgba(255,250,240,.9)', color: '#3a2a1a', font: '600 clamp(14px, 2.4vmin, 18px) Andika, system-ui, sans-serif', textAlign: 'center', boxShadow: '0 2px 8px rgba(40,25,10,.25)' })
    document.body.append(boite)
  }
  boite.hidden = !texte
  boite.replaceChildren(...(texte ?? '').split(/(?<=[.!?] )/).map((t, i) => {
    const s = document.createElement('span')
    s.textContent = t
    if (i === phrase) s.style.color = '#B5483A'
    return s
  }))
  Object.assign(boite.style, aLire
    ? { font: '600 clamp(20px, 6.8vh, 34px)/1.2 Andika, system-ui, sans-serif', maxWidth: 'min(880px, calc(100% - 24px))', top: 'max(8px, env(safe-area-inset-top))', bottom: 'auto', textWrap: 'balance' }
    : { font: '600 clamp(14px, 2.4vmin, 18px) Andika, system-ui, sans-serif', maxWidth: 'min(620px, calc(100% - 380px))', top: 'auto', bottom: 'max(16px, env(safe-area-inset-bottom))', textWrap: 'wrap' })
}
/** L'écrit à lire se range sous ce que la page du moteur écrit en haut (la bulle, la consigne gardée) : à appeler
 *  régulièrement quand on peut parler pendant qu'il est là. */
export function legendeSousLaBulle(): void {
  if (!boite || parent === window) return
  const bas = Math.max(0, ...Array.from(parent.document.querySelectorAll('#tri-haut > *')).map((e) => e.getBoundingClientRect().bottom))
  boite.style.top = bas ? `${Math.round(bas + 6)}px` : 'max(8px, env(safe-area-inset-top))'
}
let aide: HTMLDivElement | null = null
/** Une aide courte pour le GESTE, en bas de l'image, sous un écrit à lire (« Touche la corde. ») ; null : l'enlever. */
export function aideDuGeste(texte: string | null): void {
  if (!aide) {
    aide = document.createElement('div')
    aide.id = 'aide-geste'
    Object.assign(aide.style, { position: 'fixed', left: '50%', transform: 'translateX(-50%)', bottom: 'max(12px, env(safe-area-inset-bottom))', zIndex: '6', width: 'max-content', maxWidth: 'calc(100% - 200px)', pointerEvents: 'none',
      padding: '5px 16px', borderRadius: '999px', background: 'rgba(58,42,26,.88)', color: '#fffaf0', font: '600 clamp(20px, 6.8vh, 30px)/1.2 Andika, system-ui, sans-serif', textAlign: 'center' })
    document.body.append(aide)
  }
  aide.hidden = !texte
  aide.textContent = texte ?? ''
}
/** Où est un point du monde à l'écran (pixels de la page), pour le robot. */
export function aLEcran(p: Vector3, camera: Camera, canvas: HTMLElement): [number, number] {
  const s = p.clone().project(camera)
  const r = canvas.getBoundingClientRect()
  return [r.left + ((s.x + 1) / 2) * r.width, r.top + ((1 - s.y) / 2) * r.height]
}
/** Attend qu'une condition soit vraie (vérifiée toutes les 100 ms). */
export const quand = (f: () => boolean) => new Promise<void>((ok) => { const i = setInterval(() => { if (f()) { clearInterval(i); ok() } }, 100) })
/** Pour « maintenir » (src/maintenir.ts) : le doigt (pixels du canvas) est-il sur l'un de ces objets ? */
export function surObjets(canvas: HTMLElement, camera: Camera, objets: () => Object3D[]): (x: number, y: number) => boolean {
  const r = new Raycaster()
  return (x, y) => {
    r.setFromCamera(new Vector2((x / canvas.clientWidth) * 2 - 1, -(y / canvas.clientHeight) * 2 + 1), camera)
    return r.intersectObjects(objets(), true).length > 0
  }
}

/** Les cadres des lieux, pour une page qui tient le moteur (sortie de nuit.ts au deuxième usage, la montée, lot JLM ;
 *  nuit.ts garde encore sa copie) : une page par lieu, chargée une fois dans `boite`, puis endormie (display: none :
 *  elle ne dessine plus) quand on en montre une autre ; y revenir est immédiat. */
export class Cadres {
  private readonly cadres = new Map<string, { c: HTMLIFrameElement; s: Scene }>()
  /** `surToucher` : l'enfant a touché l'un des lieux (la page du moteur ne reçoit pas ce qui se touche dans un cadre). */
  constructor(readonly boite: HTMLElement, readonly suffixe = '', readonly surToucher?: () => void) {}
  private eveiller(c: HTMLIFrameElement): void {
    for (const { c: x } of this.cadres.values()) {
      x.classList.toggle('dort', x !== c)
      const h = x.contentDocument?.documentElement
      if (h) { if (x !== c) h.dataset.dort = '1'; else delete h.dataset.dort }
    }
  }
  /** La scène de la page `page` (chargée s'il le faut), réveillée ; les autres s'endorment. */
  charger(page: string, titre = ''): Promise<Scene> {
    const deja = this.cadres.get(page)
    if (deja) { this.eveiller(deja.c); return Promise.resolve(deja.s) }
    return new Promise((ok) => {
      const c = document.createElement('iframe')
      c.allow = 'autoplay; fullscreen'
      c.title = titre
      c.className = 'cache'
      c.src = `${page}#partie&pilote${this.suffixe}`
      const ecoute = (e: MessageEvent) => {
        if (e.source !== c.contentWindow || !(e.data as { scene?: boolean })?.scene) return
        removeEventListener('message', ecoute)
        c.className = ''
        this.cadres.set(page, { c, s: c.contentWindow!.scene! })
        this.eveiller(c)
        if (this.surToucher) c.contentWindow!.addEventListener('pointerdown', this.surToucher, true)
        ok(c.contentWindow!.scene!)
      }
      addEventListener('message', ecoute)
      this.boite.append(c)
    })
  }
}
