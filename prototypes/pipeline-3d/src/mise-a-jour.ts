// L'écran « À suivre ! » resté ouvert (onglet, application installée) pendant que la suite est mise en ligne : la page garde
// l'ancienne version, et l'enfant attendrait pour rien (le fils de Jérémie, 26/12). On regarde donc si le site a changé en
// arrivant sur cet écran et chaque fois qu'on y revient ; si oui, la page se recharge et propose « Reprendre ».

const DEJA = 'plume.version-essayee'
/** Le script principal d'une page construite (son nom change à chaque version) ; null : pas une telle page. */
export const versionDe = (html: string): string | null => html.match(/<script\b[^>]*\bsrc="([^"]*\/jouer-[^"]+\.js)"/)?.[1] ?? null

/** Recharge la page si le site en a une plus neuve. Une même version n'est essayée qu'une fois : jamais de rechargement en boucle. */
async function chercher(): Promise<void> {
  try {
    const ici = versionDe(document.documentElement.outerHTML)
    // `reload` : le navigateur remplace aussi la page qu'il gardait.
    const r = ici ? await fetch(location.pathname, { cache: 'reload' }) : null
    const la = r?.ok ? versionDe(await r.text()) : null
    if (!la || la === ici || sessionStorage.getItem(DEJA) === la) return
    sessionStorage.setItem(DEJA, la)
    location.reload()
  } catch { /* sans réseau : on attend */ }
}
let veille = false
/** À l'écran « À suivre ! ». `encore` : y est-on toujours ? (le courrier s'ouvre de là) */
export function guetterLaSuite(encore: () => boolean): void {
  void chercher()
  if (veille) return
  veille = true
  const revoir = () => { if (document.visibilityState === 'visible' && encore()) void chercher() }
  document.addEventListener('visibilitychange', revoir)
  addEventListener('pageshow', (e) => { if (e.persisted) revoir() })
  addEventListener('online', revoir)
}
