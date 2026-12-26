// Jeu annexe 1, le goûter (la boulangerie de Rosalie, lot JA1). Rosalie a les pattes dans la pâte : Plume passe derrière
// le comptoir. Trois clients, chacun son billet : l'enfant LIT, touche les assiettes, compte ce qu'il faut payer (le
// dernier donne un sac de dix : on rend la monnaie). Quand on revient, d'autres situations : gouter-commandes.ts. Puis une gourmandise au choix, à manger ou à offrir ; ensuite on
// peut revenir servir, ou acheter avec ses gemmes. Dans son panier, Plume garde jusqu'à trois gourmandises ; le carnet de
// Rosalie dit, sans nommer la gourmandise, ce que chacun aime.
// Trace (`boulangerie`) : le panier, qui a reçu quoi, les péchés mignons trouvés. La plus offerte ira sur la table de la
// fête finale : `plusOfferte()`.
// Comme le mot doux, le jeu ne connaît pas la page : elle lui prête ses gestes (HoteGouter), et la boutique en 3D
// (Boutique, src/boutique.ts).
import { annexes, type Trace } from './annexes'
import { gagnerTimbre } from './album'
import { cacherBoutons, montrerBoutons } from './boutons'
import { bouton, element, ouvrirPanneau, trembler, type Dire } from './panneau'
import { acheter, composerSomme, gemmes, rendreMonnaie } from './payer'
import { devantLesSorties, proposer } from './proposer'
import { NOM } from './objets-trouves.textes'
import { DELAIS, relancer } from './relance'
import * as T from './gouter.textes'
import { aCompter, clientsDuGouter, voulu } from './gouter-commandes'
import { GOURMANDISES, GOUTS, LISTE, type Client, type Gourmandise, type Replique } from './gouter.textes'

/** Le visage des clients, pour le panneau où ils paient. */
const PORTRAITS = import.meta.glob('../modele/portraits/{hector,lucie,lucien,mila,milo}.jpg', { query: '?inline', import: 'default', eager: true }) as Record<string, string>

export const JEU = 'boulangerie'
const PANIER_MAX = 3
export const PLATEAU_MAX = 5

// ─── La trace ────────────────────────────────────────────────────────────────────────────────────────────────────
type TraceGouter = { panier: Gourmandise[]; offerts: { [g: string]: number }; trouves: string[] }
const connue = (x: unknown): x is Gourmandise => typeof x === 'string' && x in GOURMANDISES
export const estGouter = (t: Trace): t is TraceGouter => {
  const x = t as Partial<TraceGouter> | null
  return !!x && typeof x === 'object' && !Array.isArray(x) && Array.isArray(x.panier) && x.panier.every(connue) && Array.isArray(x.trouves) &&
    !!x.offerts && typeof x.offerts === 'object' && Object.entries(x.offerts).every(([k, n]) => connue(k) && typeof n === 'number')
}
const traceGouter = (): TraceGouter => annexes.trace(JEU, estGouter) ?? { panier: [], offerts: {}, trouves: [] }
export const panier = (): Gourmandise[] => traceGouter().panier
/** La gourmandise la plus offerte (pour la table de la fête finale), ou null. */
export const plusOfferte = (): Gourmandise | null => (Object.entries(traceGouter().offerts).sort((a, b) => b[1] - a[1])[0]?.[0] as Gourmandise | undefined) ?? null

// ─── Le plateau (sans écran : essayé dans gouter.test.ts) ────────────────────────────────────────────────────────
type Verdict = 'juste' | 'vide' | 'relire' | 'trop' | 'manque' | 'autre' | 'garde'
/** Ce qui est posé sur le plateau, et ce que vaut ce plateau. Les aides montent d'une erreur à l'autre : relire ; puis ce
 *  qui ne va pas (en trop, il manque, pas demandé) ; puis ce qui est bon reste et le reste s'en va. On finit toujours. */
export class Plateau {
  poses: Gourmandise[] = []
  erreurs = 0
  constructor(readonly veut: Client['veut'], readonly max = PLATEAU_MAX) {}
  poser(g: Gourmandise): boolean { if (this.poses.length >= this.max) return false; this.poses.push(g); return true }
  retirer(k: number): void { this.poses.splice(k, 1) }
  private combien(g: Gourmandise): number { return this.poses.filter((x) => x === g).length }
  valider(): Verdict {
    if (!this.poses.length) return 'vide'
    const autre = this.poses.some((g) => !this.veut[g])
    const trop = LISTE.some((g) => !!this.veut[g] && this.combien(g) > this.veut[g]!)
    const manque = LISTE.some((g) => this.combien(g) < (this.veut[g] ?? 0))
    if (!autre && !trop && !manque) return 'juste'
    if (++this.erreurs === 1) return 'relire'
    if (this.erreurs === 2) return autre ? 'autre' : trop ? 'trop' : 'manque'
    const vus: Partial<Record<Gourmandise, number>> = {}
    this.poses = this.poses.filter((g) => (vus[g] = (vus[g] ?? 0) + 1) <= (this.veut[g] ?? 0))
    return 'garde'
  }
}

// ─── Ce que la page prête ────────────────────────────────────────────────────────────────────────────────────────
/** L'intérieur de la boulangerie, tel que le jeu s'en sert (src/boutique.ts). */
export interface Boutique {
  /** L'enfant touche une assiette (le nom), une place du plateau (son rang). `annuler` : on n'attend plus. */
  toucher(places: number): { choix: Promise<Gourmandise | number | null>; annuler(): void }
  plateau(poses: readonly Gourmandise[]): void
  /** Le plateau part vers le client, qui se réjouit. */
  donner(qui: string): Promise<void>
  /** Le client servi s'en va, le suivant monte au comptoir. */
  suivant(): Promise<void>
  /** Plume mange la gourmandise, en trois bouchées. */
  manger(g: Gourmandise): Promise<void>
  sortir(): Promise<void>
}
interface HoteGouter {
  dire: Dire
  taire(): void
  approcher(): Promise<void>
  /** Lire un billet en voix lente avec Plume (aide demandée). */
  lireEnsemble(texte: string): void
  entrer(clients: string[]): Promise<Boutique>
  /** Le panier a changé (le bouton du panier). */
  panierChange(): void
}
const dit = (h: { dire: Dire }, r: Replique) => Promise.resolve(h.dire(r.qui, r.texte))

/** « 2 baguettes à 2 💎 + 1 sablé à 1 💎 » : de quoi compter, sans le total. */
function addition(veut: Client['veut']): (string | HTMLElement)[] {
  return LISTE.filter((g) => veut[g]).flatMap((g, i) => {
    const n = veut[g]!, x = GOURMANDISES[g]
    return [`${i ? '+ ' : ''}${n} ${n > 1 ? x.plusieurs : x.nom} à`, gemmes(x.prix)]
  })
}

// ─── Un client ───────────────────────────────────────────────────────────────────────────────────────────────────
/** Le billet du client, sous les étiquettes du comptoir : on le lit pendant qu'on remplit le plateau. Il clignote quand il
 *  arrive (panneau.css), pour qu'on le voie. En haut, à l'écart des assiettes : partir, l'aide à la lecture, le mot de Plume. */
function ouvrirBillet(h: HoteGouter, texte: string, avant: string | null, valider: () => void, arreter: () => void) {
  const e = element('div', 'billet au-comptoir'), haut = element('div', 'billet-haut')
  const note = element('p', 'billet-note'), lignes = element('div', 'billet-boutons')
  note.hidden = true
  lignes.append(bouton('◀ Arrêter', arreter), bouton('Lire avec Plume', () => h.lireEnsemble(texte)))
  haut.append(lignes, ...(avant ? [element('p', 'billet-avant', `Avant : ${avant}`)] : []), note)
  e.append(element('p', 'billet-texte', texte), bouton('C’est prêt !', valider, 'vert'))
  document.body.append(haut, e)
  return { note: (t: string) => { note.textContent = t; note.hidden = !t }, trembler: () => trembler(e), fermer: () => { e.remove(); haut.remove() } }
}
/** Un billet, un plateau (celui-là, `p.poses` peut déjà être garni) ; faux si l'enfant a arrêté. */
async function preparer(h: HoteGouter, b: Boutique, p: Plateau, texte: string, avant: string | null): Promise<boolean> {
  let agir: (x: 'valider' | 'arreter') => void = () => {}
  const billet = ouvrirBillet(h, texte, avant, () => agir('valider'), () => agir('arreter'))
  const aider = (r: Replique) => { billet.note(r.texte); h.taire(); void dit(h, r) }
  try {
    for (;;) {
      b.plateau(p.poses)
      const t = b.toucher(p.poses.length)
      const fait = Promise.race([t.choix, new Promise<'valider' | 'arreter'>((r) => (agir = r))])
      relancer(fait, [{ apres: DELAIS[0], dire: () => dit(h, T.RELANCE_LIRE) }])
      const x = await fait
      t.annuler()
      if (x === 'arreter' || x === null) return false
      if (typeof x === 'number') { p.retirer(x); billet.note(''); continue }
      if (x !== 'valider') { if (p.poser(x)) billet.note(''); else aider(T.NOTES.plein); continue }
      const v = p.valider()
      if (v === 'juste') return true
      billet.trembler()
      aider(T.NOTES[v])
    }
  } finally { billet.fermer(); h.taire() }
}
/** Le client paie : une somme, la monnaie, ce qui manque ou la moitié. Faux si l'enfant a arrêté. */
async function encaisser(h: HoteGouter, c: Client): Promise<boolean> {
  const { sorte, prix, cible } = aCompter(c), nom = NOM[c.qui]
  const client = { nom, portrait: PORTRAITS[`../modele/portraits/${c.qui}.jpg`] }
  void dit(h, sorte === 'somme' ? T.PAYER : sorte === 'manque' ? T.MANQUE : sorte === 'moitie' ? T.MOITIE : (c.donne! > 10 ? T.MONNAIE_VINGT : T.MONNAIE)[c.qui])
  try {
    if (sorte === 'monnaie') return await rendreMonnaie({ prix, donne: c.donne!, client, dire: h.dire })
    const [titre, comptoir] = sorte === 'somme' ? ['Combien cela coûte-t-il ?', addition(voulu(c))]
      : sorte === 'manque' ? ['Combien manque-t-il ?', ['Prix : ', gemmes(prix), `${nom} te donne : `, gemmes(c.donne!)]]
      : ['Combien paie chacun ?', ['Prix : ', gemmes(prix), `${nom} et ${c.partage} paient la même chose.`]]
    return await composerSomme({ titre, client, cible, comptoir, dire: h.dire })
  } finally { h.taire() }
}
/** Sert un client ; faux si l'enfant a arrêté. */
async function servir(h: HoteGouter, b: Boutique, c: Client): Promise<boolean> {
  const p = new Plateau(c.veut)
  if (!(await preparer(h, b, p, c.billet, null))) return false
  if (c.change) {
    // Au dernier moment, il change d'avis : le plateau reste comme il est, à l'enfant de le corriger.
    void dit(h, T.CHANGE[c.qui])
    const q = new Plateau(c.change.veut)
    q.poses = p.poses
    if (!(await preparer(h, b, q, c.change.billet, c.billet))) return false
  }
  if (!(await encaisser(h, c))) return false
  await b.donner(c.qui)
  await dit(h, T.SERVI[c.qui])
  return true
}

// ─── Choisir une gourmandise, la manger ou l'offrir ──────────────────────────────────────────────────────────────
/** Une petite barre pour partir pendant qu'on choisit une assiette. */
async function choisirAssiette(h: HoteGouter, b: Boutique, sortie: string | null): Promise<Gourmandise | null> {
  const t = b.toucher(0)
  const boutons = sortie ? montrerBoutons([{ id: 'sortir', texte: sortie }]) : new Promise<null>(() => {})
  const fait = Promise.race([t.choix, boutons.then(() => null)])
  relancer(fait, DELAIS.map((apres) => ({ apres, dire: () => dit(h, T.RELANCE_CHOISIR) })))
  const x = await fait
  t.annuler()
  if (sortie) cacherBoutons()
  return typeof x === 'string' ? x : null
}
async function mangerOuOffrir(h: HoteGouter, b: Boutique, g: Gourmandise): Promise<void> {
  const x = GOURMANDISES[g]
  const place = panier().length < PANIER_MAX
  if (!place) await dit(h, T.PANIER_PLEIN)
  const r = place ? await montrerBoutons([{ id: 'manger', texte: `Je mange ${x.le} !` }, { id: 'offrir', texte: 'Je veux l’offrir.' }]) : 'manger'
  b.plateau([])
  if (r === 'offrir') {
    const t = traceGouter()
    annexes.noter(JEU, { ...t, panier: [...t.panier, g] })
    h.panierChange()
    await dit(h, T.A_QUI)
    return
  }
  await b.manger(g)
  await dit(h, T.MIAM[LISTE.indexOf(g) % T.MIAM.length])
}

/** Joue le jeu (proposé par Rosalie, devant sa boutique) ; vrai si un goûter a été servi. */
export async function jouerGouter(h: HoteGouter): Promise<boolean> {
  const fois = annexes.lire().reussis[JEU] ?? 0
  let quoi: 'servir' | 'acheter' = 'servir'
  if (!fois) {
    if (!(await proposer({ jeu: JEU, qui: 'rosalie', repliques: T.PROPOSER.map((r) => r.texte), dire: h.dire, taire: () => h.taire(), approcher: () => h.approcher() }))) {
      await dit(h, T.PLUS_TARD)
      return false
    }
  } else {
    const venir = h.approcher()
    void dit(h, T.REVENIR)
    const r = await devantLesSorties(() => montrerBoutons([{ id: 'servir', texte: 'Je sers les clients' }, { id: 'acheter', texte: 'Je choisis une gourmandise' }, { id: 'non', texte: 'Une autre fois' }]))
    await venir
    h.taire()
    if (r !== 'servir' && r !== 'acheter') { await dit(h, T.PLUS_TARD); return false }
    quoi = r
  }
  if (quoi === 'acheter') {
    const b = await h.entrer([])
    void dit(h, T.ACHETER)
    for (;;) {
      const g = await choisirAssiette(h, b, '◀ Sortir')
      h.taire()
      if (!g) break
      b.plateau([g])
      if (await acheter({ quoi: GOURMANDISES[g].le, prix: GOURMANDISES[g].prix, dire: h.dire })) await mangerOuOffrir(h, b, g)
      b.plateau([])
    }
    await dit(h, T.AU_REVOIR)
    await b.sortir()
    return false
  }
  const clients = clientsDuGouter(fois)
  const b = await h.entrer(clients.map((c) => c.qui))
  await dit(h, T.ENTREE)
  for (const c of clients) {
    if (!(await servir(h, b, c))) { b.plateau([]); await dit(h, T.PLUS_TARD); await b.sortir(); return false }
    await b.suivant()
  }
  void dit(h, T.FINI)
  const g = (await choisirAssiette(h, b, null))!
  h.taire()
  b.plateau([g])
  await mangerOuOffrir(h, b, g)
  await gagnerTimbre(JEU, h.dire)
  await b.sortir()
  return true
}

// ─── Offrir ──────────────────────────────────────────────────────────────────────────────────────────────────────
interface HoteOffrir { dire: Dire; approcher(): Promise<void>; /** La gourmandise passe de Plume à l'habitant, qui la goûte. */ remettre(g: Gourmandise, joie: boolean): Promise<void>; panierChange(): void }
export const aUnGout = (qui: string) => qui in GOUTS
/** Offre une gourmandise du panier à `qui`. `autre` : un bouton de plus (Mila et ses mots doux). Rend « autre » s'il est
 *  choisi. */
export async function offrir(h: HoteOffrir, qui: string, autre?: string): Promise<'offert' | 'non' | 'autre'> {
  const uniques = [...new Set(panier())]
  const r = await devantLesSorties(() => montrerBoutons([...uniques.map((g) => ({ id: g as string, texte: `J’offre ${GOURMANDISES[g].le}` })), ...(autre ? [{ id: 'autre', texte: autre }] : []), { id: 'non', texte: 'Plus tard' }]))
  if (r === 'autre') return 'autre'
  if (!connue(r)) return 'non'
  const t = traceGouter(), k = t.panier.indexOf(r), bien = GOUTS[qui].aime === r
  annexes.noter(JEU, { panier: t.panier.filter((_, i) => i !== k), offerts: { ...t.offerts, [r]: (t.offerts[r] ?? 0) + 1 }, trouves: bien && !t.trouves.includes(qui) ? [...t.trouves, qui] : t.trouves })
  await h.approcher()
  h.panierChange()
  await h.remettre(r, bien)
  const c = T.CADEAUX[qui]
  if (bien) for (const x of c.bien) await dit(h, x)
  else await dit(h, c.gentil)
  return 'offert'
}
/** Le panier de Plume et le carnet de Rosalie : les indices à lire, un cœur quand on a trouvé. */
export function ouvrirCarnet(): Promise<void> {
  const t = traceGouter()
  return new Promise((rendre) => {
    const p = ouvrirPanneau({ titre: 'Le carnet de Rosalie', classe: 'carnet', sortie: '◀ Fermer', arreter: () => { p.fermer(); rendre() } })
    if (t.panier.length) p.corps.append(element('p', 'carnet-panier', `Dans ton panier : ${t.panier.map((g) => GOURMANDISES[g].un).join(', ')}.`))
    const l = element('ul', 'carnet-indices')
    for (const [qui, g] of Object.entries(GOUTS)) {
      const li = element('li', t.trouves.includes(qui) ? 'trouve' : '', g.indice)
      l.append(li)
    }
    p.corps.append(l)
    if (t.panier.length) p.note('Touche quelqu’un du village pour lui offrir ta gourmandise.')
  })
}
