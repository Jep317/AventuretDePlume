// Composer un nombre avec des paquets (commun aux jeux annexes, lot JA0) : payer en gemmes, et compter toute autre chose
// (des pelotes par paniers de dix : `unites`, lot JA2). Payer en gemmes : la seule monnaie du jeu, en petits sacs de 1, 2, 5 et 10. On pose
// des sacs sur le comptoir jusqu'à la somme, on en reprend un en le touchant, on valide. Trois usages :
//   - `composerSomme` : faire une somme (encaisser un client, compter une commande) ;
//   - `acheter` : la même chose avec SES gemmes (la bourse du jeu, src/annexes.ts), qui sont dépensées à la fin ;
//   - `rendreMonnaie` : le client a donné trop, on lui rend la différence.
// L'écran ne dit pas le total d'avance (c'est à l'enfant de compter). Aides : trop ou pas assez ; puis le total s'écrit ;
// puis Plume arrange les sacs et en pose un bon. L'enfant finit toujours, sans rien perdre.
// Les paquets peuvent aussi avoir une variété (la couleur des pelotes) : la réserve les offre toutes, et l'enfant peut se tromper.
import { annexes } from './annexes'
import { NOTES_PAYER as NOTES } from './annexes.textes'
import { bouton, element, ouvrirPanneau, trembler, type Dire } from './panneau'

const SACS = [10, 5, 2, 1] as const
/** Ce que vaut un sac (ou un paquet, un panier…). */
type Sac = number

/** Le plus petit nombre de sacs pour une somme (`sortes` : du plus gros au plus petit, qui vaut 1). */
export function enSacs(n: number, sortes: readonly number[] = SACS): Sac[] {
  const out: Sac[] = []
  for (const s of sortes) while (n >= s) { out.push(s); n -= s }
  return out
}
/** Les sacs posés (sans écran : essayé dans payer.test.ts). */
export class Somme {
  poses: Sac[] = []
  /** La variété de chaque paquet posé (absente : la bonne). */
  varietes: string[] = []
  erreurs = 0
  erreursVariete = 0
  constructor(readonly cible: number, readonly sortes: readonly number[] = SACS, readonly variete = '') {
    if (!Number.isSafeInteger(cible) || cible < 1) throw new Error(`Une somme est un entier d'au moins 1 (${cible})`)
  }
  get total(): number { return this.poses.reduce((a, b) => a + b, 0) }
  poser(s: Sac, variete = this.variete): boolean {
    if (this.poses.length >= 20) return false
    this.varietes[this.poses.push(s) - 1] = variete
    return true
  }
  retirer(k: number): void { this.poses.splice(k, 1); this.varietes.splice(k, 1) }
  varieteDe(k: number): string { return this.varietes[k] ?? this.variete }
  /** Le total s'écrit après deux erreurs. */
  get totalMontre(): boolean { return this.erreurs >= 2 }
  /** La variété d'abord, le compte ensuite. À la troisième erreur de variété, les mauvais paquets s'en vont ; les bons restent. */
  valider(): 'vide' | 'juste' | 'trop' | 'pas-assez' | 'variete' | 'variete-rangee' {
    if (!this.poses.length) return 'vide'
    if (this.poses.some((_, k) => this.varieteDe(k) !== this.variete)) {
      if (++this.erreursVariete < 3) return 'variete'
      this.poses = this.poses.filter((_, k) => this.varieteDe(k) === this.variete)
      this.varietes = []
      return 'variete-rangee'
    }
    if (this.total === this.cible) return 'juste'
    const r = this.total > this.cible ? 'trop' : 'pas-assez'
    if (++this.erreurs >= 3) this.arranger()
    return r
  }
  /** Garde ce qui peut rester (les plus gros sacs d'abord), puis pose un bon sac ; le dernier geste reste à l'enfant. */
  private arranger(): void {
    const garde: Sac[] = []
    let t = 0
    for (const s of [...this.poses].sort((a, b) => b - a)) if (t + s <= this.cible) { garde.push(s); t += s }
    const manque = enSacs(this.cible - t, this.sortes)
    if (manque.length > 1) garde.push(manque[0])
    this.poses = garde
    this.varietes = []
  }
}

export const GEMME = '<svg class="gemme" viewBox="0 0 24 22" aria-hidden="true"><path d="M5 1h14l4 7-11 13L1 8z" fill="#4FC3D9"/><path d="M5 1l3 7h8l3-7z" fill="#A9E8F2"/><path d="M8 8h8l-4 13z" fill="#2E9DB8"/><path d="M1 8h7l4 13zM23 8h-7l-4 13z" fill="#3BB1CA"/></svg>'
/** « 7 💎 » dessiné pareil sur tous les appareils. */
export function gemmes(n: number): HTMLSpanElement {
  const s = element('span', 'gemmes')
  s.innerHTML = `${n} ${GEMME}`
  s.setAttribute('aria-label', `${n} gemme${n > 1 ? 's' : ''}`)
  return s
}
/** Ce qu'on compte, quand ce ne sont pas des gemmes. */
export interface Unites {
  sortes: readonly number[]
  /** Le dessin d'un paquet de `v` (html), et comment il se dit (« panier de 10 »). */
  dessin(v: number): string
  nom(v: number, variete?: string): string
  /** Les variétés offertes dans la réserve, avec leur teinte (lue par la page dans `--teinte`), et ce qui se dit quand elle est fausse. */
  varietes?: { liste: readonly { id: string; teinte: string }[]; fausse: string; rangee: string }
  /** Le total écrit après deux erreurs. */
  total(n: number): string
  notes: Record<'vide' | 'trop' | 'pas-assez' | 'arrange' | 'juste', string>
}
function sac(v: Sac, faire: () => void, u?: Unites, variete?: string): HTMLButtonElement {
  const b = bouton('', faire, `sac sac-${v}`)
  b.dataset.sac = String(v)
  b.setAttribute('aria-label', u ? u.nom(v, variete) : `sac de ${v}`)
  const teinte = u?.varietes?.liste.find((x) => x.id === variete)?.teinte
  if (variete && teinte) { b.dataset.variete = variete; b.style.setProperty('--teinte', teinte) }
  b.innerHTML = u ? u.dessin(v) : `<svg viewBox="0 0 48 52" aria-hidden="true"><path d="M17 13C6 20 2 32 4 41c2 8 38 8 40 0 2-9-2-21-13-28z" fill="currentColor"/><path d="M15 4c5 3 13 3 18 0l-3 9H18z" fill="currentColor"/><path d="M16 13h16" stroke="#5B3A1E" stroke-width="3" stroke-linecap="round"/></svg><b>${v}</b>`
  return b
}

/** Celui qui paie. Le panneau le cache : son portrait et son nom sont dans le panneau. */
export interface Payeur { nom: string; portrait: string }
function titreDe(titre: string, c?: Payeur): string | (string | Node)[] {
  if (!c) return titre
  const i = element('img', 'payer-client')
  i.src = c.portrait
  i.alt = c.nom
  return [i, titre]
}

interface OptionsSomme {
  titre: string
  client?: Payeur
  cible: number
  /** Ce qui est écrit sur le comptoir (le prix, ce que le client a donné). */
  comptoir: (string | HTMLElement)[]
  dire: Dire
  /** Ce sont SES gemmes : la bourse s'écrit à côté des sacs, et on ne pose pas plus qu'elle ne contient. */
  bourse?: number
  /** Ce ne sont pas des gemmes (la réserve offre alors ces paquets-là). */
  unites?: Unites
  /** La variété demandée, parmi `unites.varietes`. */
  variete?: string
  /** Une aide écrite à partir de la deuxième erreur (« quinze », c'est 15). */
  indice?: string
  classe?: string
  /** Ce n'est pas SA bourse : comment elle s'appelle. */
  nomBourse?: string
  /** Le compte est jugé ailleurs (par l'histoire, avec sa réplique) : on rend la somme posée, juste ou non, et le panneau se ferme. */
  poser?: (somme: number) => void
  /** Pas de bouton pour arrêter (un pas de l'histoire, commencé par l'enfant). */
  sansArreter?: boolean
}
/** Fait composer la somme ; vrai quand le compte est bon, faux si l'enfant a arrêté. */
export function composerSomme(o: OptionsSomme): Promise<boolean> {
  const s = new Somme(o.cible, o.unites?.sortes, o.variete), u = o.unites, notes = u?.notes ?? NOTES
  let fini = false
  return new Promise((rendre) => {
    const finir = (r: boolean) => { p.fermer(); rendre(r) }
    const p = ouvrirPanneau({ titre: titreDe(o.titre, o.client), classe: `payer ${o.classe ?? ''}`, dire: o.dire, arreter: o.sansArreter ? undefined : () => finir(false) })
    const prix = element('p', 'payer-prix')
    prix.append(...o.comptoir)
    const comptoir = element('div', 'comptoir'), total = element('p', 'payer-total'), reserve = element('div', 'reserve'), boutons = element('div', 'annexe-boutons')
    const offrir = (ou: HTMLElement, variete?: string) => { for (const v of s.sortes) ou.append(sac(v, () => { if (!fini && s.poser(v, variete)) { p.note(''); peindre() } }, u, variete)) }
    if (u?.varietes) for (const x of u.varietes.liste) { const g = element('div', 'reserve-variete'); offrir(g, x.id); reserve.append(g) }
    else offrir(reserve)
    if (o.bourse !== undefined) { const b = element('p', 'payer-bourse', o.nomBourse ?? 'Ta bourse : '); b.append(gemmes(o.bourse)); reserve.append(b) }
    const valider = bouton('Valider', () => {
      if (fini) return finir(true)
      if (o.poser && s.poses.length) { o.poser(s.total); return finir(s.total === s.cible) }
      const r = s.valider()
      fini = r === 'juste'
      if (!fini) trembler(comptoir)
      const deVariete = r === 'variete' || r === 'variete-rangee'
      const note = deVariete ? (r === 'variete' ? u!.varietes!.fausse : u!.varietes!.rangee) : notes[r !== 'vide' && !fini && s.erreurs >= 3 ? 'arrange' : r]
      p.note(!deVariete && !fini && s.erreurs >= 2 && o.indice ? `${note} ${o.indice}` : note)
      void p.dire(['plume', note])
      peindre()
    }, 'vert')
    boutons.append(valider)
    p.corps.append(prix, comptoir, total, reserve, boutons)
    function peindre(): void {
      comptoir.replaceChildren(...s.poses.map((v, k) => sac(v, () => { if (!fini) { s.retirer(k); p.note(''); peindre() } }, u, u?.varietes && s.varieteDe(k))))
      comptoir.classList.toggle('juste', fini)
      if (o.bourse !== undefined) { const b0 = o.bourse; reserve.querySelectorAll<HTMLButtonElement>('.sac').forEach((b) => { b.disabled = s.total + Number(b.dataset.sac) > b0 }) }
      total.hidden = !s.totalMontre && !fini
      total.replaceChildren(...(u ? [u.total(s.total)] : ['Total : ', gemmes(s.total)]))
      if (fini) { valider.textContent = 'Continuer ▶'; reserve.hidden = true }
    }
    peindre()
  })
}

/** Acheter avec ses gemmes ; elles ne partent qu'à la fin, quand le compte est bon. */
export async function acheter(o: { quoi: string; prix: number; dire: Dire }): Promise<boolean> {
  const bourse = annexes.gemmes()
  if (bourse < o.prix) { await o.dire('plume', NOTES.pauvre); return false }
  return (await composerSomme({ titre: `Paie ${o.quoi}.`, cible: o.prix, comptoir: ['Prix : ', gemmes(o.prix)], bourse, dire: o.dire })) && annexes.depenser(o.prix)
}
/** Rendre la monnaie à un client qui a donné trop. */
export function rendreMonnaie(o: { prix: number; donne: number; client?: Payeur; dire: Dire }): Promise<boolean> {
  if (o.donne <= o.prix) throw new Error('Il n’y a rien à rendre')
  const nom = o.client?.nom
  return composerSomme({ titre: nom ? `Rends la monnaie à ${nom}.` : 'Rends la monnaie.', client: o.client, cible: o.donne - o.prix, comptoir: ['Prix : ', gemmes(o.prix), `${nom ?? 'On'} te donne : `, gemmes(o.donne)], dire: o.dire })
}
