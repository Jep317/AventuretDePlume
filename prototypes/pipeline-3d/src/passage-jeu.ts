// Le déroulé commun du passage d'une mascotte (src/passages.ts), sorti des grottes au deuxième passage :
//   - `veutOuvrir` : deux boutons écrits (faire son geste, continuer), ou toucher l'endroit lui-même ; une relance ;
//   - `choisirEnLisant` : un écrit, trois objets, un seul est le bon. Les mots restent à l'écran pendant tout le choix, avec
//     « Lire avec Plume » ; aucun « J'ai lu » : toucher un objet suffit. Une erreur : on le dit, sans désigner.
// La page prête ses gestes (PageJeu) ; le décor, les paroles et ce qui se passe autour restent à chaque passage.
import { cacherBoutons, montrerBoutons } from './boutons'
import { insecable } from './etiquette'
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
  /** « Lire avec Plume » : la voix lit ces mots avec l'enfant ; null : elle se tait. */
  lireAvec(texte: string | null): void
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

interface Lecture3 {
  /** Les objets à toucher : l'id de chacun, et son nom dans le décor de la page. */
  objets: { id: string; objet: string }[]
  bon: string
  /** Ce qui est écrit dans le décor : l'enfant l'a sous les yeux pendant tout le choix. */
  texte: string
  /** Dire la consigne (les mots sont déjà là : toucher un objet la coupe, et vaut réponse). */
  consigne(): Promise<void>
  /** Ce qu'on dit quand ce n'est pas le bon ; puis si l'enfant ne touche rien. */
  relis: { qui: string; texte: string }
  relance: { qui: string; texte: string }
}

let mots: { boite: HTMLElement; texte: HTMLElement; avec: HTMLButtonElement } | null = null
/** Les mots à lire, en bas de l'image, et « Lire avec Plume » à côté. Le bandeau laisse passer le toucher : seul le bouton le prend. */
function bandeau(): NonNullable<typeof mots> {
  if (mots) return mots
  const st = document.createElement('style')
  st.textContent = `
#mots-passage { position: fixed; left: 50%; bottom: max(14px, env(safe-area-inset-bottom)); transform: translateX(-50%); z-index: 6; display: flex; align-items: center;
  gap: 14px; width: max-content; max-width: calc(100vw - 32px); box-sizing: border-box; padding: 8px 10px 8px 18px; border-radius: 12px; border: 2px solid #7A5230; background: #FFF6E5; color: #2A1E14; pointer-events: none; }
#mots-passage[hidden] { display: none; }
#mots-passage p { margin: 0; font: 400 28px/1.3 Andika, sans-serif; }
#mots-passage button { flex: none; font: 600 17px Andika, sans-serif; min-height: 48px; padding: 5px 14px; border-radius: 12px; border: 2px solid #7A5230; background: #fff; color: #3B2A1A; cursor: pointer; pointer-events: auto; }
/* Au téléphone : entre les ronds du coin (à gauche) et la pause (à droite). */
@media (max-height: 480px) {
  .enchaine #mots-passage { left: var(--coin, 236px); right: 76px; transform: none; width: auto; max-width: none; justify-content: space-between; bottom: max(8px, env(safe-area-inset-bottom)); }
  #mots-passage p { font-size: 24px; line-height: 1.2; }
}
/* Un petit téléphone : la phrase longue ne doit pas monter sur les objets à toucher. */
@media (max-height: 480px) and (max-width: 760px) {
  #mots-passage { gap: 8px; padding: 4px 6px 4px 12px; }
  #mots-passage p { font-size: 18px; line-height: 1.15; }
  #mots-passage button { font-size: 14px; padding: 4px 8px; }
}
`
  document.head.append(st)
  const boite = document.createElement('div'), texte = document.createElement('p'), avec = document.createElement('button')
  boite.id = 'mots-passage'
  boite.hidden = true
  avec.type = 'button'
  avec.textContent = 'Lire avec Plume'
  boite.append(texte, avec)
  document.body.append(boite)
  return (mots = { boite, texte, avec })
}
export const motsVisibles = () => !!mots && !mots.boite.hidden
/** La page recommence, ou quitte le passage : les mots s'en vont. */
export function cacherMots(): void { if (mots) mots.boite.hidden = true }

/** L'enfant lit et choisit dans la même image : le bon objet touché dit qu'il a lu, rien d'autre à valider (Jérémie, 26/12). */
export async function choisirEnLisant(p: PageJeu, o: Lecture3): Promise<void> {
  const b = bandeau(), parVers = new Map(o.objets.map((x) => ['choix:' + x.id, x]))
  b.texte.textContent = insecable(o.texte)
  b.avec.onclick = () => { p.noter('lire avec Plume'); p.lireAvec(o.texte) }
  b.boite.hidden = false
  try {
    await o.consigne()
    for (;;) {
      const attente = p.toucher(o.objets.map((x) => ({ vers: 'choix:' + x.id, objets: [x.objet] })))
      relancer(attente, DELAIS.map((apres) => ({ apres, dire: () => p.dire(o.relance) })), () => p.occupee())
      const id = parVers.get((await attente).vers)!.id
      p.lireAvec(null)
      p.noter(`touché : ${id}`)
      if (id === o.bon) return
      await p.dire(o.relis, 'non')
    }
  } finally { cacherMots() }
}
