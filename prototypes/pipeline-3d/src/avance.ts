// Lire d'avance la suite (lien ★ aux fichiers partagés, vite.config.ts PAGES=…) : pendant que l'enfant joue un tableau,
// la page qui enchaîne (jouer.html) lit tranquillement les fichiers des tableaux suivants, dans l'ordre du jeu
// (`lien.json`, écrit à la construction). Le navigateur les garde : quand le tableau suivant arrive, il n'a plus rien
// à attendre du réseau. Rien n'est décodé ni montré ici, seulement lu. Sans `lien.json` (aperçu en un seul fichier),
// en mode « économie de données », ou si l'hébergeur interdit de garder les fichiers, il ne se passe rien.
import { HEROS, ROLE } from './heros'

declare global { interface Window { plumeAvance?(page: string, combien: number, encore: () => boolean): Promise<void> } }
type Lien = { pages: { page: string; fichiers: string[] }[] }
let lien: Promise<Lien | null> | undefined
const lus = new Set<string>()
let tour = 0                       // change à chaque appel : la lecture en cours s'arrête d'elle-même
let garde: boolean | undefined     // le navigateur a-t-il le droit de garder ce qu'il lit ? (vu à la première réponse)

/** Un tableau se charge : on lui laisse toute la ligne. */
export function suspendre(): void { tour++ }

/** Le tableau `page` vient de partir : lire d'avance ceux d'après. */
export async function lireDAvance(page: string, delai = 3000): Promise<void> {
  const moi = ++tour
  if ((navigator as { connection?: { saveData?: boolean } }).connection?.saveData) return
  // Le lien rangé en paquets (outils/lien-claude.cjs) : ceux des pages qui suivent (une nuit en enchaîne six), pas toute l'aventure.
  if (window.plumeAvance) { await new Promise((ok) => setTimeout(ok, delai)); return window.plumeAvance(page.split('#')[0], 6, () => moi === tour) }
  lien ??= fetch('lien.json').then((r) => (r.ok ? (r.json() as Promise<Lien>) : null)).catch(() => null)
  const l = await lien
  if (!l) return
  const i = l.pages.findIndex((p) => p.page === page.split('#')[0])
  for (const f of l.pages[i]?.fichiers ?? []) lus.add(f)          // ceux-là, le tableau en cours les a lus lui-même
  const file = [...new Set(l.pages.slice(i + 1).flatMap((p) => p.fichiers))].filter((f) => !lus.has(f) && !(HEROS !== ROLE && /\/plume-[\w-]+\.(webp|glbz)$/.test(f)))   // une mascotte joue : pas le modèle de Plume
  await new Promise((ok) => setTimeout(ok, delai))
  const un = async (): Promise<void> => {
    while (file.length && moi === tour && garde !== false) {
      const f = file.shift()!
      try {
        const r = await fetch(f, { priority: 'low' } as RequestInit)
        if (garde === undefined) {
          const cc = r.headers.get('cache-control') ?? ''
          garde = !/no-store/.test(cc) && (/max-age=[1-9]/.test(cc) || r.headers.has('etag') || r.headers.has('last-modified'))
        }
        await r.arrayBuffer()
        if (r.ok) lus.add(f)
      } catch { /* hors ligne : tant pis, le tableau lira lui-même */ }
    }
  }
  await Promise.all(Array.from({ length: 6 }, un))   // six à la fois : chaque fichier attend le fil du programme, pris par le jeu
}
