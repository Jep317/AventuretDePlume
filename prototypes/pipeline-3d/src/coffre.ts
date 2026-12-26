// Le coffre de gemmes que l'enfant ouvre d'un toucher (né avec la fin d'une journée, src/fin-journee.ts ; commun depuis la carte
// postale de la fête) : les gemmes volent une à une vers la bourse. L'écran est celui de src/fin-journee.css.
import { annexes } from './annexes'
import { COFFRE } from './fin-journee.dessins'
import { bouton, element } from './panneau'
import { GEMME } from './payer'
import { sortie } from './reglages-parent'

interface PourLeCoffre {
  ecran: HTMLElement
  scene: HTMLElement
  bourse: HTMLElement
  /** Le nombre écrit dans la bourse. */
  compte: HTMLElement
  vite?: boolean
  son: (f: number, dans: number) => void
  /** Ce qui se dit quand le coffre s'ouvre. */
  dire: () => Promise<void> | void
}

/** Le coffre s'ouvre au toucher (tout seul au bout d'un moment) ; les gemmes en sortent et vont à la bourse. */
export async function ouvrirLeCoffre({ ecran, scene, bourse, compte, vite, son, dire }: PourLeCoffre, n: number, donner: () => void): Promise<void> {
  const attendre = (s: number) => new Promise<void>((ok) => setTimeout(ok, s * 1000 * (vite ? 0.1 : 1)))
  const avant = annexes.gemmes()
  const b = bouton('', () => {}, 'fj-coffre')
  b.innerHTML = COFFRE
  b.setAttribute('aria-label', 'Ouvre le coffre')
  scene.replaceChildren(rayons(), b)
  const touche = new Promise<void>((ok) => { b.onclick = () => ok(); void attendre(12).then(ok) })
  ecran.dataset.etape = 'coffre'
  await touche
  b.disabled = true
  b.classList.add('ouvert')
  donner()
  ;[523, 659, 784, 1047, 1319].forEach((f, i) => son(f, i * 0.08))
  const dit = Promise.resolve(dire())
  await attendre(0.5)
  const de = b.getBoundingClientRect(), vers = bourse.getBoundingClientRect()
  // Quarante gemmes à l'image au plus : au-delà, les notes se couvrent et le téléphone peine ; le compte, lui, monte jusqu'à n.
  const vols = Math.min(n, 40)
  let arrivees = 0
  await Promise.all(Array.from({ length: vols }, async (_, i) => {
    await attendre(i * Math.min(0.16, 2 / vols))
    const g = element('i', 'fj-gemme')
    g.innerHTML = GEMME
    const x0 = de.left + de.width / 2, y0 = de.top + de.height * 0.35
    const x1 = vers.left + vers.height / 2, y1 = vers.top + vers.height / 2
    const ecart = ((i * 0.618) % 1 - 0.5) * innerWidth * 0.5, haut = innerHeight * (0.12 + ((i * 0.37) % 1) * 0.2)
    ecran.append(g)
    await g.animate([
      { transform: `translate(${x0}px, ${y0}px) scale(0.3)`, easing: 'cubic-bezier(0.1, 0.7, 0.4, 1)' },
      { transform: `translate(${x0 + ecart}px, ${haut}px) scale(1.25) rotate(${ecart > 0 ? 40 : -40}deg)`, offset: 0.45, easing: 'cubic-bezier(0.6, 0, 0.9, 0.5)' },
      { transform: `translate(${x1}px, ${y1}px) scale(0.6)` },
    ], { duration: 1500 * (vite ? 0.1 : 1), fill: 'both' }).finished.catch(() => {})
    g.remove()
    compte.textContent = String(avant + Math.round((++arrivees * n) / vols))
    son(880 + (i % 5) * 110, 0)
    bourse.classList.remove('gagne')
    void bourse.offsetWidth
    bourse.classList.add('gagne')
  }))
  compte.textContent = String(annexes.gemmes())
  const plus = element('p', 'fj-plus')
  plus.innerHTML = `+ ${n} ${GEMME}`
  b.after(plus)
  await dit
}

export const rayons = () => element('div', 'fj-rayons')

let sons: AudioContext | null = null
/** Une petite note de clochette (sans fichier). */
export function note(f: number, dans: number): void {
  try {
    sons ??= new AudioContext()
    const t = sons.currentTime + dans, o = sons.createOscillator(), g = sons.createGain()
    o.type = 'sine'
    o.frequency.value = f
    g.gain.setValueAtTime(0.0001, t)
    g.gain.exponentialRampToValueAtTime(0.07, t + 0.015)
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.35)
    o.connect(g).connect(sortie(sons))
    o.start(t)
    o.stop(t + 0.4)
  } catch { /* pas de son ici : l'image suffit */ }
}
