// Les commandes du goûter. Les trois premiers goûters sont écrits à la main (gouter.textes.ts) ; ensuite, chaque goûter est
// nouveau et les calculs montent (Jérémie, 26/12 : « faire varier les calculs. S'il le fait plusieurs fois, il est à l'aise ») :
// des sommes de 7 à 12 aux goûters 4 à 6, de 10 à 19 à partir du 7e.
// Et ce n'est pas toujours la même histoire (Jérémie, 26/12 : « trois brioches, puis au dernier moment il en enlève une ») :
// un client change d'avis quand son plateau est prêt, un autre n'a pas assez, deux amis partagent. La monnaie à rendre ne
// revient qu'une fois par goûter, au plus. PROGRAMME dit qui fait quoi.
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

type Avis = 'enlever' | 'ajouter' | 'echanger' | null
type Compte = 'somme' | 'monnaie' | 'manque' | 'moitie'
/** Les goûters 4, 5 et 6, puis ceux qui tournent. Pour chaque client : son changement d'avis, et ce qu'il y a à compter. */
const PROGRAMME: [Avis, Compte][][] = [
  [['enlever', 'somme'], [null, 'manque'], [null, 'monnaie']],
  [['ajouter', 'somme'], [null, 'manque'], ['enlever', 'somme']],
  [[null, 'monnaie'], ['echanger', 'somme'], [null, 'manque']],
]
const PROGRAMME_AISE: [Avis, Compte][][] = [
  [['echanger', 'somme'], [null, 'moitie'], [null, 'monnaie']],
  [['enlever', 'manque'], [null, 'somme'], ['ajouter', 'moitie']],
  [[null, 'manque'], ['enlever', 'monnaie'], ['echanger', 'somme']],
  [['ajouter', 'somme'], [null, 'moitie'], ['enlever', 'manque']],
]
const pieces = (veut: Client['veut']) => LISTE.reduce((s, g) => s + (veut[g] ?? 0), 0)
const avec = (veut: Client['veut'], g: Gourmandise, n: number): Client['veut'] => { const { [g]: avant = 0, ...reste } = veut; return avant + n ? { ...reste, [g]: avant + n } : reste }

/** Le changement d'avis se prépare à l'envers : de ce que le client veut finalement (`fin`) à ce qu'il demande d'abord. */
function changer(fin: Client['veut'], avis: NonNullable<Avis>, h: () => number): { avant: Client['veut']; billet: string } | null {
  const l = melanger(LISTE, h), a = (g: Gourmandise) => fin[g] ?? 0
  if (avis === 'enlever') {
    const g = pieces(fin) < PIECES_MAX && (l.find((x) => a(x) === 2) ?? l.find((x) => a(x) < 2 && (a(x) || Object.keys(fin).length < 3)))
    return g ? { avant: avec(fin, g, 1), billet: a(g) ? `Finalement, ${dire(g, 1)} de moins, s’il te plaît.` : `Finalement, je ne veux plus de ${GOURMANDISES[g].nom}.` } : null
  }
  if (avis === 'ajouter') {
    const g = l.find((x) => a(x) && pieces(fin) > 2), n = g && a(g) > 1 && pieces(fin) > 3 ? 2 : 1
    return g ? { avant: avec(fin, g, -n), billet: `Ajoute ${a(g) > n ? 'encore' : 'aussi'} ${dire(g, n)}, s’il te plaît.` } : null
  }
  const g = l.find((x) => a(x) === 1), autre = l.find((x) => !a(x))!
  if (!g) return null
  const { le } = GOURMANDISES[autre]
  return { avant: avec(avec(fin, g, -1), autre, 1), billet: `À la place ${le.startsWith('le ') ? `du ${le.slice(3)}` : `de ${le}`}, je veux ${dire(g, 1)}.` }
}

/** Ce que le client veut quand il paie. */
export const voulu = (c: Client): Client['veut'] => c.change?.veut ?? c.veut
/** Ce que l'enfant doit trouver, en gemmes. */
export function aCompter(c: Client): { sorte: Compte; prix: number; cible: number } {
  const prix = prixDe(voulu(c))
  if (c.partage) return { sorte: 'moitie', prix, cible: prix / 2 }
  if (!c.donne) return { sorte: 'somme', prix, cible: prix }
  return c.donne > prix ? { sorte: 'monnaie', prix, cible: c.donne - prix } : { sorte: 'manque', prix, cible: prix - c.donne }
}

/** Les trois clients du goûter de rang `fois` (0 : le premier). */
export function clientsDuGouter(fois: number): Client[] {
  if (fois < GOUTERS.length) return GOUTERS[fois]
  const h = hasard(fois), rang = fois - GOUTERS.length, aise = rang >= PROGRAMME.length
  const [bas, haut] = aise ? [10, 19] : [7, 12], sac = aise ? 10 : 5
  const programme = aise ? PROGRAMME_AISE[(rang - PROGRAMME.length) % PROGRAMME_AISE.length] : PROGRAMME[rang]
  const sommes = new Set<number>()
  return melanger(Object.keys(AMI), h).slice(0, 3).map((qui, i) => {
    const [avis, compte] = programme[i]
    // Trois sommes différentes dans un même goûter : on recompte à chaque fois.
    const possibles = DEMANDES.filter((v) => {
      const p = prixDe(v)
      return Object.keys(v).length <= (aise || i === 2 ? 3 : 2) && p >= bas && p <= haut && !sommes.has(p) && (compte !== 'manque' || p > sac) && (compte !== 'moitie' || p % 2 === 0)
    })
    for (const veut of melanger(possibles, h)) {
      const c = avis && changer(veut, avis, h)
      if (avis && !c) continue
      sommes.add(prixDe(veut))
      const debut = c ? c.avant : veut
      return {
        qui, veut: debut, billet: ecrire(melanger(Object.entries(debut) as [Gourmandise, number][], h), qui, h),
        ...(c ? { change: { billet: c.billet, veut } } : {}),
        ...(compte === 'monnaie' ? { donne: 20 } : compte === 'manque' ? { donne: sac } : compte === 'moitie' ? { partage: AMI[qui] } : {}),
      }
    }
    throw new Error(`Pas de commande pour ${avis}, ${compte}`)
  })
}
