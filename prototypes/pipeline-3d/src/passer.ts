// Couper une réplique et passer à la suite (Jérémie, 22/12 : « les répliques bloquent trop le jeu »). Commun à toutes
// les pages, à la souris comme au doigt : la voix de la page (src/voix.ts) s'y branche, aucune page ne l'appelle.
//   - Un toucher sur l'image finit la réplique en cours ET celles qui la suivent de près (l'ÉLAN) : on arrive tout droit
//     à ce que l'enfant peut faire (Jérémie, 23/12 : « pas je clique pour passer au dialogue suivant »). Une réplique que
//     ce toucher vient de faire dire n'est pas coupée par lui.
//   - S'il a touché une chose qui va s'ouvrir juste après (une clé pendant qu'on dit « prends la petite clé »), ce toucher
//     est GARDÉ, et vaut dès que l'enfant a la main (`donnerLaMain`) : un seul toucher coupe et agit.
//   - Une consigne sautée ainsi, si le toucher ne visait rien d'utile, se dit quand l'enfant a déjà la main ; elle tient alors
//     au moins TENUE_CONSIGNE, pour que celui qui tapote un dialogue s'arrête sur elle ; « Lire avec Plume » ne se coupe que par ses boutons.
//   - Une consigne coupée n'est pas perdue : elle reste écrite à la place de la bulle, avec 🔊, jusqu'à ce que
//     l'enfant agisse (`signalerAgi`), qu'une autre scène parle, ou 20 s (les relances prennent la suite).
//   - Le coin bas droit ne coupe rien : c'est là que le toucher fait paraître la pause (src/pause.ts).
//   - Une page de lieu dans un cadre (src/pilote.ts) n'a pas de voix : elle transmet ses touchers à la page du moteur.

/** Secondes avant qu'une réplique se laisse couper : le rebond d'un double toucher ; une consigne. */
export const TENUE = 0.35, TENUE_CONSIGNE = 1.5
/** Secondes (de la page) entre deux répliques d'un même dialogue ; au-delà, c'est une autre scène : elle se dit. */
export const ELAN = 1.2
const COIN = 96                  // points : le bouton de pause et sa marge
const RAPPEL = 20                // secondes

/** Ce que la voix sait faire pour nous. */
export interface APasser {
  /** La réplique en cours (un objet neuf à chacune), ou null. */
  readonly ligne: object | null
  /** `main` : l'enfant pouvait déjà toucher. Rend vrai si le dialogue est sauté jusqu'à ce qu'il ait la main. */
  passer(main: boolean): boolean
  agi(): void
  /** L'enfant a la main ; `fait` : son toucher gardé vaut réponse, il n'y a plus rien à lui dire. */
  main(fait: boolean): void
}
interface Relais { appui(): void; lever(main: boolean): boolean; agi(): void; main(fait: boolean): void }
type Fenetre = Window & { plumePasser?: Relais }

/** L'enfant vient d'agir (il a touché une chose utile, pris un bouton écrit) : ce qu'on lui disait de faire est fait. */
export function signalerAgi(): void { if (typeof window !== 'undefined') relais()?.agi() }

/** La voix qui écoute : celle de cette page, ou celle de la page du moteur si nous sommes un lieu dans son cadre. */
function relais(): Relais | undefined {
  const w = window as Fenetre
  if (w.plumePasser) return w.plumePasser
  try { return (parent as Fenetre).plumePasser } catch { return undefined }
}

// ─── Le toucher gardé ───
/** Ce que la 3D prête à ce module (qui n'en dépend pas) : le rayon d'un point de l'écran, et si quelque chose se touche. */
let viser: ((x: number, y: number) => unknown) | null = null
export function preterRayon(f: (x: number, y: number) => unknown): void { viser = f }
const ouvertures: (() => boolean)[] = []
/** Dit si quelque chose se touche en ce moment (la navigation, les boutons écrits). */
export function preterOuverture(f: () => boolean): void { ouvertures.push(f) }
const GARDE = 5                  // secondes : au-delà, l'enfant ne pense plus à ce toucher
let garde: { rayon: unknown; t: number } | null = null
/**
 * La page vient d'ouvrir ce qui se touche. `essai` : ce que le toucher gardé (son rayon, de là où était la caméra) aurait
 * fait ici, ou null s'il ne visait rien d'ouvert.
 */
export function donnerLaMain(essai?: (rayon: unknown) => (() => void) | null): void {
  if (typeof window === 'undefined') return
  const g = garde
  garde = null
  const faire = g?.rayon && performance.now() / 1000 - g.t < GARDE ? essai?.(g.rayon) ?? null : null
  if (faire) setTimeout(faire, 30)       // la page finit d'abord d'ouvrir
  relais()?.main(!!faire)
}

let branche = false
/** Écouter les touchers de cette page (une seule fois, quel que soit le nombre de voix). */
export function ecouterTouchers(): void {
  if (branche || typeof window === 'undefined') return
  branche = true
  let appui: { x: number; y: number; rayon: unknown; main: boolean } | null = null
  addEventListener('pointerdown', (e) => {
    const t = e.target as Element
    const image = t instanceof HTMLCanvasElement || (!!t.closest?.('.fin-journee') && !t.closest('button'))
    appui = image && !(e.clientX > innerWidth - COIN && e.clientY > innerHeight - COIN) ? { x: e.clientX, y: e.clientY, rayon: viser?.(e.clientX, e.clientY), main: ouvertures.some((f) => f()) } : null
    if (appui) relais()?.appui()
  }, true)
  // Après la page (elle écoute sur l'image) : si elle a déjà coupé ou fait parler quelqu'un, rien à faire de plus.
  addEventListener('pointerup', (e) => {
    if (appui && Math.hypot(e.clientX - appui.x, e.clientY - appui.y) <= 8 && relais()?.lever(appui.main) && !appui.main) garde = { rayon: appui.rayon, t: performance.now() / 1000 }
    appui = null
  })
}

export function brancherVoix(v: APasser, jeuEnCours: () => boolean): void {
  let vue: object | null = null
  ;(window as Fenetre).plumePasser = {
    appui() { vue = v.ligne },
    lever(main) { const saute = vue === v.ligne && !jeuEnCours() && v.passer(main); vue = null; return saute },
    agi() { v.agi() },
    main(fait) { v.main(fait) },
  }
  ecouterTouchers()
}

// ─── La consigne coupée, gardée à l'écran ───
let boite: HTMLElement | null = null
let minuterie: ReturnType<typeof setTimeout> | undefined
/** Écrit la consigne sous la place de la bulle (elle s'efface tant qu'une bulle est là) ; null : l'enlève. */
export function rappeler(nom: string | null, texte = '', redire?: () => void): void {
  clearTimeout(minuterie)
  if (!nom) { boite?.remove(); boite = null; return }
  const bulle = document.querySelector('#tri-haut > #bulle')
  if (!bulle) return
  boite?.remove()
  boite = document.createElement('div')
  boite.id = 'rappel'
  const b = document.createElement('button')
  b.type = 'button'
  b.textContent = '🔊'
  b.title = 'Réentendre'
  b.setAttribute('aria-label', 'Réentendre')
  b.onclick = () => redire?.()
  const qui = document.createElement('b')
  qui.textContent = nom
  boite.append(b, qui, texte)
  bulle.after(boite)
  minuterie = setTimeout(() => rappeler(null), RAPPEL * 1000)
}
