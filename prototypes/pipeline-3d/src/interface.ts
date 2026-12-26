// L'interface commune à TOUTES les pages (vite.config.ts l'ajoute en tête de chacune, aucune page à modifier) :
// les lettres de l'école partout, les mêmes icônes sur tous les téléphones (interface.css) et le visage de qui parle
// dans la bulle. Le visage suit le NOM écrit dans #qui : toute page qui pose la bulle commune l'a d'office.
import './interface.css'

// Une image par personnage (96 px), faite de son portrait (src/portraits.ts) : un nouveau personnage en ajoute une ici.
const VISAGES = Object.fromEntries(Object.entries(import.meta.glob('./visages-bulle/*.webp', { query: '?inline', import: 'default', eager: true }) as Record<string, string>)
  .map(([chemin, image]) => [chemin.slice(chemin.lastIndexOf('/') + 1, -5), image]))

/** « Le capitaine Écaille : » → l'image du capitaine ; undefined pour une voix sans visage (« Au loin »). */
export const visageDe = (nom: string): string | undefined =>
  nom.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().split(/[^a-z]+/).map((mot) => VISAGES[mot]).find(Boolean)

const qui = document.querySelector('#bulle #qui')
if (qui) {
  const bulle = qui.closest<HTMLElement>('#bulle')!
  const montrer = () => {
    const image = visageDe(qui.textContent ?? '')
    bulle.classList.toggle('avec-visage', !!image)
    bulle.style.setProperty('--visage', image ? `url("${image}")` : 'none')
  }
  new MutationObserver(montrer).observe(qui, { childList: true, characterData: true, subtree: true })
  montrer()
}
