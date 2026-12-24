// Le déroulé commun du passage d'une mascotte (src/passages.ts), sorti des grottes au deuxième passage :
//   - `veutOuvrir` : deux boutons écrits (faire son geste, continuer), ou toucher l'endroit lui-même ; une relance ;
//   - `choisirEnLisant` : un écrit lu de près, trois objets, un seul est le bon. Une erreur : on le dit, sans désigner ;
//     deux erreurs : les mots se relisent de près. Un bouton permet de les relire quand on veut.
// La page prête ses gestes (PageJeu) ; le décor, les paroles et ce qui se passe autour restent à chaque passage.
import { cacherBoutons, montrerBoutons } from './boutons'
import type { Touchable } from './navigation'
import { DELAIS, relancer } from './relance'

export interface PageJeu {
  /** Dit une réplique ; `geste` : ce que fait celui qui parle. */
  dire(r: { qui: string; texte: string }, geste?: string): Promise<void>
  /** Ouvre ces choses au toucher ; rend celle que l'enfant a touchée. */
  toucher(t: Touchable[]): Promise<Touchable>
  /** Plus rien ne se touche (l'enfant a répondu autrement). */
  fermer(): void
  /** La page parle, lit ou marche : la relance attend. */
  occupee(): boolean
  /** Rien ne se touche pendant une relecture (`oui`), puis tout redevient touchable. */
  pause(oui: boolean): void
  noter(s: string): void
}

/** L'enfant veut-il faire le geste de sa mascotte ? `objets` : l'endroit, qui se touche aussi. */
export async function veutOuvrir(p: PageJeu, o: { objets: string[]; faire: string; continuer: string; relance: { qui: string; texte: string } }): Promise<boolean> {
  const boutons = montrerBoutons([{ id: 'ouvrir', texte: o.faire, vers: ['passage'] }, { id: 'continuer', texte: o.continuer }])
  const image = p.toucher([{ vers: 'passage', objets: o.objets, devant: true }])
  const choix = Promise.race([boutons, image.then(() => 'ouvrir')])
  relancer(choix, [{ apres: DELAIS[0], dire: () => p.dire(o.relance) }], () => p.occupee())
  const c = await choix
  cacherBoutons()
  p.fermer()
  return c === 'ouvrir'
}

export interface Lecture3 {
  /** Les objets à toucher : l'id de chacun, et son nom dans le décor de la page. */
  objets: { id: string; objet: string }[]
  bon: string
  /** Lire les mots de près (tenu quand l'enfant a lu). */
  lire(): Promise<void>
  /** Ce qu'on dit quand ce n'est pas le bon ; puis si l'enfant ne touche rien. */
  relis: { qui: string; texte: string }
  relance: { qui: string; texte: string }
  /** Le mot du bouton pour relire. */
  bouton: string
}

let relire: HTMLButtonElement | null = null
/** Le bouton « relire », en haut à gauche (celui de la page si elle en a un). */
function boutonRelire(): HTMLButtonElement {
  if (relire) return relire
  const b = document.createElement('button')
  b.id = 'relire-passage'
  b.type = 'button'
  b.hidden = true
  const st = document.createElement('style')
  st.textContent = '#relire-passage { position: fixed; left: max(12px, env(safe-area-inset-left)); top: 64px; z-index: 6; font: 600 18px Andika, sans-serif; min-height: 48px; padding: 8px 14px; border-radius: 12px; border: 2px solid #7A5230; background: #FFF6E5; color: #3B2A1A; } #relire-passage[hidden] { display: none; }'
  document.head.append(st)
  document.body.append(b)
  return (relire = b)
}

/** L'enfant lit, puis choisit ; tenu quand il a touché le bon objet. */
export async function choisirEnLisant(p: PageJeu, o: Lecture3): Promise<void> {
  const b = boutonRelire()
  b.textContent = o.bouton
  const parVers = new Map(o.objets.map((x) => ['choix:' + x.id, x]))
  for (let rates = 0; ; ) {
    let enLecture = false
    const attente = p.toucher(o.objets.map((x) => ({ vers: 'choix:' + x.id, objets: [x.objet] })))
    b.onclick = () => { if (enLecture || p.occupee()) return; enLecture = true; b.hidden = true; p.pause(true); void o.lire().then(() => { enLecture = false; b.hidden = false; p.pause(false) }) }
    b.hidden = false
    relancer(attente, DELAIS.map((apres) => ({ apres, dire: () => p.dire(o.relance) })), () => enLecture || p.occupee())
    const id = parVers.get((await attente).vers)!.id
    b.hidden = true
    p.noter(`touché : ${id}`)
    if (id === o.bon) return
    await p.dire(o.relis, 'non')
    if (++rates % 2 === 0) await o.lire()
  }
}
