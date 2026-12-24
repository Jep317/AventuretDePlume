// Un bouton écrit et sa flèche dans l'image vont ensemble (Jérémie, 24/12, la halte : « quand tu passes sur Vers l'alpage,
// affichage de la flèche ; quand tu passes sur une flèche, surbrillance du bouton avec le mot »). À la souris seulement :
//   - sur le bouton : le rond doré de son chemin se montre et grossit (sans rond : la chose elle-même s'éclaire) ;
//   - sur la flèche, ou sur ce qui vaut le même choix dans l'image : le bouton s'éclaire.
// Commun : src/boutons.ts relie ses boutons tout seul quand l'id du bouton est le `vers` de la chose ; sinon la page le
// dit (`vers`). Navigation lit `designees()` à chaque image et dit ce qu'elle survole (`direSurvol`). Quand les boutons et
// l'image sont dans deux pages (src/pilote.ts), la page du moteur passe `montrer` et écoute par `surSurvol`.

let voulues: readonly string[] = []
let survolee: string | null = null
let ecoute: ((vers: string | null) => void) | null = null
const relies = new Map<HTMLElement, readonly string[]>()

/** Ce que désigne le bouton survolé (des `vers` de Navigation). */
export const designees = () => voulues
export const designer = (vers: readonly string[]): void => { voulues = vers }

const eclairer = (b: HTMLElement, vers: readonly string[]) => b.classList.toggle('designe', survolee !== null && vers.includes(survolee))
/** La souris survole cette chose dans l'image (null : rien) : son bouton s'éclaire. */
export function direSurvol(vers: string | null): void {
  if (vers === survolee) return
  survolee = vers
  for (const [b, l] of relies) if (b.isConnected) eclairer(b, l); else relies.delete(b)
  ecoute?.(vers)
}
/** La page du moteur écoute ce qui se survole dans l'image de cette page. */
export function surSurvol(f: ((vers: string | null) => void) | null): void { ecoute = f }

let style = false
/** Relie un bouton (déjà dans la page) aux choses de l'image qui valent le même choix. */
export function relier(b: HTMLElement, vers: readonly string[], montrer: (vers: readonly string[]) => void = designer): void {
  if (!style) {
    style = true
    const s = document.createElement('style')
    s.textContent = 'button.designe { background: #FFE49A !important; outline: 4px solid #FFC93C; outline-offset: 2px; }'
    document.head.append(s)
  }
  relies.set(b, vers)
  eclairer(b, vers)
  b.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') montrer(vers) })
  b.addEventListener('pointerleave', () => montrer([]))
}
