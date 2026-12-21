// Le prologue joué d'un bout à l'autre (jouer.html) : chaque tableau jouable (arrivee, tri, tournee) est chargé
// dans un cadre par la page qui les enchaîne. `#partie` dans l'adresse d'un tableau : pas de barre ni de bouton
// d'essai ni de journal, rien que l'image ; à la fin, le tableau prévient la page qui l'enchaîne au lieu d'afficher
// sa fenêtre de fin. `#attendre` : la scène se pose, puis le tableau attend « go » (le toucher de l'enfant dans la
// page qui l'enchaîne : la voix est alors permise dans le cadre).
const params = new URLSearchParams(location.hash.slice(1))
export const ENCHAINE = params.has('partie')
if (ENCHAINE) document.documentElement.classList.add('enchaine')

const vers = (m: Record<string, unknown>) => { if (parent !== window) parent.postMessage({ plume: true, ...m }, '*') }

/** Le tableau est fini : la page qui l'enchaîne passe au suivant. `suite` dit comment il a fini (la page qui enchaîne
 *  choisit le tableau d'après : par exemple le pont dit par où Plume a traversé et la voie de la rivière). */
export function signalerFin(suite?: Record<string, string>): void { vers({ fin: true, suite }) }

/** Attendre le départ donné par la page qui enchaîne (tout de suite sans `#attendre`). */
export function depart(): Promise<void> {
  if (!ENCHAINE || !params.has('attendre')) return Promise.resolve()
  return new Promise((ok) => {
    addEventListener('message', function go(e) {
      if ((e.data as { go?: boolean })?.go) { removeEventListener('message', go); ok() }
    })
    vers({ pret: true })
  })
}
