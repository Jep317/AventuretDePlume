// Le panneau des jeux annexes, posé sur l'image (commun à écrire un mot, composer une phrase, payer, l'album, le jeu 27).
// Un titre qui dit ce qu'on fait, un bouton pour arrêter à tout moment (un jeu annexe n'oblige jamais), une note de Plume
// (une aide, écrite et dite), et la place du jeu. Un seul panneau à la fois. Fait pour le doigt : un téléphone couché
// (360 px de haut) montre tout sans défiler ; debout, les deux moitiés passent l'une sous l'autre.
import './panneau.css'

/** Dire une réplique (la page la dit avec sa voix et sa bouche) ; le panneau écrit lui-même ce qui doit s'écrire. */
export interface Dire {
  (qui: string, texte: string): Promise<void> | void
  /** Couper ce qui se dit : une aide nouvelle remplace la précédente, au lieu d'attendre derrière elle. */
  couper?: () => void
}

export interface Panneau {
  boite: HTMLDivElement
  /** La place du jeu, sous le titre. */
  corps: HTMLDivElement
  /** Ce que dit Plume pour aider : écrit au bas du panneau (vide : rien). */
  note(texte: string): void
  /** Dit ces répliques l'une après l'autre ; coupe ce que le panneau disait encore (l'enfant peut répondre vite), et se
   *  tait quand le panneau se ferme. */
  dire(...repliques: [qui: string, texte: string][]): Promise<void>
  fermer(): void
}
export interface OptionsPanneau {
  /** Ce qu'on fait ; des morceaux (texte et nœuds) pour une phrase à trous. */
  titre: string | (string | Node)[]
  /** La voix de la page, pour `Panneau.dire`. */
  dire?: Dire
  /** La classe du jeu (panneau.css). */
  classe?: string
  /** Le mot du bouton pour s'en aller ; sans `arreter`, pas de bouton. */
  sortie?: string
  arreter?: () => void
  /** Réentendre la consigne (haut-parleur à côté du titre). */
  reentendre?: () => void
}

let ouvert: Panneau | null = null
export const panneauOuvert = () => !!ouvert
/** Ferme tout sans répondre (la page recommence). */
export const fermerPanneau = () => ouvert?.fermer()

export function ouvrirPanneau(o: OptionsPanneau): Panneau {
  ouvert?.fermer()
  const boite = element('div', `annexe ${o.classe ?? ''}`)
  boite.setAttribute('role', 'dialog')
  const titre = element('p', 'annexe-titre')
  titre.append(...[o.titre].flat())
  boite.setAttribute('aria-label', titre.textContent!)
  const haut = element('div', 'annexe-haut')
  if (o.arreter) haut.append(bouton(o.sortie ?? '◀ Arrêter', () => o.arreter!(), 'annexe-sortie'))
  haut.append(titre)
  if (o.reentendre) { const b = bouton('🔊', o.reentendre, 'annexe-son'); b.setAttribute('aria-label', 'Réécouter'); haut.append(b) }
  const corps = element('div', 'annexe-corps')
  const note = element('p', 'annexe-note')
  note.hidden = true
  note.setAttribute('aria-live', 'polite')
  boite.append(haut, corps, note)
  document.body.append(boite)
  // Le panneau s'ouvre au lever du doigt : le « clic » que le téléphone envoie juste après tomberait sur la touche née sous
  // le doigt (un « p » écrit tout seul). Un clic ne compte que si le doigt s'est posé dans le panneau (detail 0 : clavier).
  let pose = false
  boite.addEventListener('pointerdown', () => { pose = true }, true)
  boite.addEventListener('click', (e) => { if (!pose && e.detail) { e.stopPropagation(); e.preventDefault() } }, true)
  // La bulle de la page se cache : ce qui est dit pendant un jeu (le mot à écrire) ne doit pas se lire derrière.
  document.body.classList.add('annexe-ouverte')
  let parle = 0                                      // la suite de répliques en cours (0 : le panneau se tait)
  let suites = 0
  const taire = () => { if (parle) { parle = 0; o.dire?.couper?.() } }
  const p: Panneau = {
    boite, corps,
    note: (t) => { note.textContent = t; note.hidden = !t },
    dire: async (...repliques) => {
      taire()
      const moi = parle = ++suites
      for (const [qui, texte] of repliques) { if (parle !== moi) return; await o.dire?.(qui, texte) }
      if (parle === moi) parle = 0
    },
    fermer: () => { taire(); boite.remove(); if (ouvert === p) { ouvert = null; document.body.classList.remove('annexe-ouverte') } },
  }
  ouvert = p
  return p
}

export function element<K extends keyof HTMLElementTagNameMap>(nom: K, classe = '', texte = ''): HTMLElementTagNameMap[K] {
  const e = document.createElement(nom)
  if (classe) e.className = classe
  if (texte) e.textContent = texte
  return e
}
export function bouton(texte: string, faire: () => void, classe = ''): HTMLButtonElement {
  const b = element('button', classe, texte)
  b.type = 'button'
  b.onclick = (e) => { e.stopPropagation(); faire() }
  return b
}
/** Un petit tremblement : ce n'est pas encore ça (jamais une punition). */
export function trembler(e: HTMLElement): void {
  e.classList.remove('tremble')
  void e.offsetWidth
  e.classList.add('tremble')
}
