// Les commandes du goûter. Les trois premiers goûters sont écrits à la main (gouter.textes.ts) ; ensuite, chaque goûter est
// nouveau et les calculs montent (Jérémie, 26/12 : « faire varier les calculs. S'il le fait plusieurs fois, il est à l'aise ») :
//   - goûters 4 à 6 : des sommes de 7 à 12, des billets courts, et le dernier client donne un sac de vingt ;
//   - à partir du 7e : des sommes de 10 à 19, et les deux derniers donnent un sac de vingt.
// Le rang du goûter fixe le tirage : qui s'arrête au milieu retrouve les mêmes billets.
import { GOURMANDISES, GOUTERS, LISTE, type Client, type Gourmandise } from './gouter.textes'

/** Le plateau garde une place de reste : on doit pouvoir se tromper. */
const PIECES_MAX = 4
const NOMBRES = ['', '', 'deux', 'trois']
/** Qui commande, et pour qui il peut aussi commander. */
const AMI: Record<string, string> = { hector: 'Milo', milo: 'Mila', mila: 'Milo', lucie: 'Lucien', lucien: 'Lucie' }

/** Un tirage qui dépend seulement de la graine. */
function hasard(graine: number): () => number {
  let a = (graine * 0x9e3779b1) >>> 0
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), a | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
}
const melanger = <X>(l: readonly X[], h: () => number): X[] => l.map((x) => [h(), x] as const).sort((a, b) => a[0] - b[0]).map(([, x]) => x)
const dire = (g: Gourmandise, n: number) => (n === 1 ? GOURMANDISES[g].un : `${NOMBRES[n]} ${GOURMANDISES[g].plusieurs}`)
const majuscule = (t: string) => t[0].toUpperCase() + t.slice(1)
export const prixDe = (veut: Client['veut']): number => LISTE.reduce((s, g) => s + (veut[g] ?? 0) * GOURMANDISES[g].prix, 0)

/** Les tournures d'un billet : ce qu'on demande, sans jamais répéter deux fois la même chose de la même façon. */
function ecrire(veut: [Gourmandise, number][], qui: string, h: () => number): string {
  const [a, b, c] = veut.map(([g, n]) => dire(g, n)), ami = AMI[qui]
  if (c) return h() < 0.5 ? majuscule(`${a}, ${b} et ${c}, s’il te plaît.`) : majuscule(`${a} et ${b} pour moi, et ${c} pour ${ami}.`)
  if (b) return h() < 0.5 ? majuscule(`${a} pour moi et ${b} pour ${ami}.`) : majuscule(`${a} et ${b}, s’il te plaît.`)
  const [g, n] = veut[0]
  if (n === 2 && h() < 0.5) return majuscule(`${dire(g, 1)} pour moi, et la même chose pour ${ami}.`)
  const non = melanger(LISTE.filter((x) => x !== g), h)[0]
  return majuscule(`${a}, mais pas de ${GOURMANDISES[non].nom}.`)
}
/** Tout ce qu'on peut demander : une à trois sortes, quatre gourmandises au plus. */
const DEMANDES: Client['veut'][] = (() => {
  const out: Client['veut'][] = []
  const ajouter = (k: number, veut: Client['veut'], sortes: number, pieces: number): void => {
    if (pieces > 1) out.push(veut)
    if (sortes === 3) return
    for (let i = k; i < LISTE.length; i++) for (let n = 1; n <= 3 && pieces + n <= PIECES_MAX; n++) ajouter(i + 1, { ...veut, [LISTE[i]]: n }, sortes + 1, pieces + n)
  }
  ajouter(0, {}, 0, 0)
  return out
})()

/** Les trois clients du goûter de rang `fois` (0 : le premier). */
export function clientsDuGouter(fois: number): Client[] {
  if (fois < GOUTERS.length) return GOUTERS[fois]
  const h = hasard(fois), aise = fois >= 2 * GOUTERS.length
  const [bas, haut] = aise ? [10, 19] : [7, 12]
  const sommes = new Set<number>()
  return melanger(Object.keys(AMI), h).slice(0, 3).map((qui, i) => {
    // Trois sommes différentes dans un même goûter : on recompte à chaque fois.
    const veut = melanger(DEMANDES.filter((v) => { const p = prixDe(v); return Object.keys(v).length <= (aise || i === 2 ? 3 : 2) && p >= bas && p <= haut && !sommes.has(p) }), h)[0]
    sommes.add(prixDe(veut))
    const billet = ecrire(melanger(Object.entries(veut) as [Gourmandise, number][], h), qui, h)
    return { qui, billet, veut, ...(i === 2 || (aise && i === 1) ? { donne: 20 } : {}) }
  })
}
