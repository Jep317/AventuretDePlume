// Des boutons écrits pour un vrai choix (règle de Jérémie, 22/12) : quitter un tableau, sauter du temps, choisir
// entre deux suites. Une rangée de gros boutons en bas de l'image, au-dessus de tout ; le texte vient des fiches
// quand il y en a (option.bouton). Premier usage : le bateau (qui conduit) ; commun depuis le pont et la poste.
import { designer, relier } from './liens-boutons'
import { donnerLaMain, preterOuverture, signalerAgi } from './passer'

const STYLE = `
#choix-ecrit { position: fixed; left: 50%; bottom: max(64px, env(safe-area-inset-bottom)); transform: translateX(-50%);
  display: flex; flex-wrap: wrap; justify-content: center; gap: 14px; z-index: 7; width: max-content; max-width: 94vw; }
#choix-ecrit[hidden] { display: none; }
#choix-ecrit button { font: 600 20px Andika, sans-serif; padding: 10px 18px; border-radius: 12px; border: 2px solid #7A5230;
  background: #FFF6E5; color: #3B2A1A; cursor: pointer; box-shadow: 0 3px 0 #7A5230; }
/* Au téléphone couché : plus bas et moins hauts, pour ne pas couvrir ce qui se touche dans l'image (la coccinelle et le
   poteau de la halte, 22/12). La page d'essai garde sa barre au-dessous. */
@media (max-height: 480px) {
  #choix-ecrit { bottom: 50px; gap: 10px; }
  .enchaine #choix-ecrit { bottom: max(10px, env(safe-area-inset-bottom)); }
  #choix-ecrit button { font-size: 17px; padding: 5px 14px; }
}
/* Sur un petit écran, à droite des ronds du coin (maison, plein écran, musique ; un lieu piloté en a un
   de plus, réentendre : src/lieu-pilote.ts) : ils se couvraient. */
@media (max-height: 480px) and (max-width: 760px) {
  .enchaine #choix-ecrit { left: var(--coin, 180px); right: 12px; transform: none; width: auto; max-width: none; }
}
/* Posés sur les choses de l'image (\`ou\`) : une petite pointe montre laquelle. */
#choix-ecrit.sur-place { inset: 0; transform: none; display: block; width: auto; max-width: none; pointer-events: none; }
#choix-ecrit.sur-place[hidden] { display: none; }
#choix-ecrit.sur-place button { position: absolute; min-height: 48px; white-space: nowrap; pointer-events: auto; box-shadow: none; }
#choix-ecrit.sur-place button::after { content: ''; position: absolute; left: 50%; top: 100%; width: 14px; height: 14px; margin: -7px 0 0 -8px; transform: rotate(45deg);
  background: inherit; border: solid #7A5230; border-width: 0 2px 2px 0; }
#choix-ecrit button:active { transform: translateY(2px); box-shadow: 0 1px 0 #7A5230; }
`

let boite: HTMLDivElement | null = null
let fermer: ((id: string | null) => void) | null = null

function monter(): HTMLDivElement {
  if (boite) return boite
  const s = document.createElement('style')
  s.textContent = STYLE
  document.head.append(s)
  boite = document.createElement('div')
  boite.id = 'choix-ecrit'
  boite.hidden = true
  document.body.append(boite)
  preterOuverture(boutonsVisibles)
  return boite
}

/** `vers` : ce qui, dans l'image, vaut ce bouton (src/liens-boutons.ts), quand ce n'est ni son id ni `option:<id>`. */
export interface Option { id: string; texte: string; vers?: string[] }

/**
 * Montre les boutons ; la promesse rend l'id touché. `cacherBoutons()` les retire sans choix (la page a reçu un toucher
 * dans l'image qui vaut une des options) : la promesse rend alors `null`.
 * `ou` : le point de l'image (points) que montre chaque bouton. Les boutons se posent alors sur les choses elles-mêmes, au lieu de la
 * rangée du bas : pas besoin d'un rond et d'un nom en plus (Jérémie, 25/12, les cachettes : « trop chargé »). La caméra ne bouge pas.
 */
export function montrerBoutons(options: Option[], ou?: (id: string) => { x: number; y: number }): Promise<string | null> {
  const b = monter()
  fermer?.(null)
  b.classList.toggle('sur-place', !!ou)
  b.innerHTML = ''
  // Placés par leur coin, sans `transform` : avec lui, Chrome donne le toucher du doigt à l'image derrière (vu le 25/12).
  const poser = () => b.querySelectorAll<HTMLElement>('button').forEach((e) => {
    if (!ou) return
    const { x, y } = ou(e.dataset.choix!)
    e.style.left = `${Math.round(x - e.offsetWidth / 2)}px`
    e.style.top = `${Math.round(y - e.offsetHeight - 12)}px`
  })
  return new Promise((rendre) => {
    fermer = (id) => { removeEventListener('resize', poser); designer([]); b.hidden = true; b.innerHTML = ''; fermer = null; rendre(id) }
    for (const o of options) {
      const e = document.createElement('button')
      e.type = 'button'
      e.dataset.choix = o.id
      e.textContent = o.texte
      e.onclick = (ev) => { ev.stopPropagation(); signalerAgi(); fermer?.(o.id) }
      b.append(e)
      relier(e, o.vers ?? [o.id, `option:${o.id}`])
    }
    b.hidden = false
    poser()
    if (ou) addEventListener('resize', poser)
    donnerLaMain()
  })
}
export function cacherBoutons(): void { fermer?.(null) }
/** Ce que les boutons (ou, sur la page d'essai, la barre) couvrent en bas de l'image (points) : la caméra n'y met rien
 *  d'utile (src/camera.ts). */
export const hautDesBoutons = () => (boutonsVisibles() && !boite!.classList.contains('sur-place') ? innerHeight - boite!.getBoundingClientRect().top : document.querySelector<HTMLElement>('#barre')?.offsetHeight ?? 0)
export const boutonsVisibles = () => !!boite && !boite.hidden
