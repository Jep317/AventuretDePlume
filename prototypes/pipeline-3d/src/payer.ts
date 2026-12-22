// Payer en gemmes (commun aux jeux annexes, lot JA0) : la seule monnaie du jeu, en petits sacs de 1, 2, 5 et 10. On pose
// des sacs sur le comptoir jusqu'à la somme, on en reprend un en le touchant, on valide. Trois usages :
//   - `composerSomme` : faire une somme (encaisser un client, compter une commande) ;
//   - `acheter` : la même chose avec SES gemmes (bourse d'essai, src/annexes.ts), qui sont dépensées à la fin ;
//   - `rendreMonnaie` : le client a donné trop, on lui rend la différence.
// L'écran ne dit pas le total d'avance (c'est à l'enfant de compter). Aides : trop ou pas assez ; puis le total s'écrit ;
// puis Plume arrange les sacs et en pose un bon. L'enfant finit toujours, sans rien perdre.
import { annexes } from './annexes'
import { NOTES_PAYER as NOTES } from './annexes.textes'
import { bouton, element, ouvrirPanneau, trembler, type Dire } from './panneau'

export const SACS = [10, 5, 2, 1] as const
export type Sac = (typeof SACS)[number]

/** Le plus petit nombre de sacs pour une somme. */
export function enSacs(n: number): Sac[] {
  const out: Sac[] = []
  for (const s of SACS) while (n >= s) { out.push(s); n -= s }
  return out
}
/** Les sacs posés (sans écran : essayé dans payer.test.ts). */
export class Somme {
  poses: Sac[] = []
  erreurs = 0
  constructor(readonly cible: number) {
    if (!Number.isSafeInteger(cible) || cible < 1) throw new Error(`Une somme est un entier d'au moins 1 (${cible})`)
  }
  get total(): number { return this.poses.reduce((a, b) => a + b, 0) }
  poser(s: Sac): boolean { if (this.poses.length >= 20) return false; this.poses.push(s); return true }
  retirer(k: number): void { this.poses.splice(k, 1) }
  /** Le total s'écrit après deux erreurs. */
  get totalMontre(): boolean { return this.erreurs >= 2 }
  valider(): 'vide' | 'juste' | 'trop' | 'pas-assez' {
    if (!this.poses.length) return 'vide'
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
    const manque = enSacs(this.cible - t)
    if (manque.length > 1) garde.push(manque[0])
    this.poses = garde
  }
}

const GEMME = '<svg class="gemme" viewBox="0 0 24 22" aria-hidden="true"><path d="M5 1h14l4 7-11 13L1 8z" fill="#4FC3D9"/><path d="M5 1l3 7h8l3-7z" fill="#A9E8F2"/><path d="M8 8h8l-4 13z" fill="#2E9DB8"/><path d="M1 8h7l4 13zM23 8h-7l-4 13z" fill="#3BB1CA"/></svg>'
/** « 7 💎 » dessiné pareil sur tous les appareils. */
export function gemmes(n: number): HTMLSpanElement {
  const s = element('span', 'gemmes')
  s.innerHTML = `${n} ${GEMME}`
  s.setAttribute('aria-label', `${n} gemme${n > 1 ? 's' : ''}`)
  return s
}
function sac(v: Sac, faire: () => void): HTMLButtonElement {
  const b = bouton('', faire, `sac sac-${v}`)
  b.dataset.sac = String(v)
  b.setAttribute('aria-label', `sac de ${v}`)
  b.innerHTML = `<svg viewBox="0 0 48 52" aria-hidden="true"><path d="M17 13C6 20 2 32 4 41c2 8 38 8 40 0 2-9-2-21-13-28z" fill="currentColor"/><path d="M15 4c5 3 13 3 18 0l-3 9H18z" fill="currentColor"/><path d="M16 13h16" stroke="#5B3A1E" stroke-width="3" stroke-linecap="round"/></svg><b>${v}</b>`
  return b
}

export interface OptionsSomme {
  titre: string
  cible: number
  /** Ce qui est écrit sur le comptoir (le prix, ce que le client a donné). */
  comptoir: (string | HTMLElement)[]
  dire: Dire
  /** Ce sont SES gemmes : la bourse s'écrit à côté des sacs, et on ne pose pas plus qu'elle ne contient. */
  bourse?: number
}
/** Fait composer la somme ; vrai quand le compte est bon, faux si l'enfant a arrêté. */
export function composerSomme(o: OptionsSomme): Promise<boolean> {
  const s = new Somme(o.cible)
  let fini = false
  return new Promise((rendre) => {
    const finir = (r: boolean) => { p.fermer(); rendre(r) }
    const p = ouvrirPanneau({ titre: o.titre, classe: 'payer', dire: o.dire, arreter: () => finir(false) })
    const prix = element('p', 'payer-prix')
    prix.append(...o.comptoir)
    const comptoir = element('div', 'comptoir'), total = element('p', 'payer-total'), reserve = element('div', 'reserve'), boutons = element('div', 'annexe-boutons')
    for (const v of SACS) reserve.append(sac(v, () => { if (!fini && s.poser(v)) { p.note(''); peindre() } }))
    if (o.bourse !== undefined) { const b = element('p', 'payer-bourse', 'Ta bourse : '); b.append(gemmes(o.bourse)); reserve.append(b) }
    const valider = bouton('Valider', () => {
      if (fini) return finir(true)
      const r = s.valider()
      fini = r === 'juste'
      if (!fini) trembler(comptoir)
      const note = NOTES[r !== 'vide' && !fini && s.erreurs >= 3 ? 'arrange' : r]
      p.note(note)
      void p.dire(['plume', note])
      peindre()
    }, 'vert')
    boutons.append(valider)
    p.corps.append(prix, comptoir, total, reserve, boutons)
    function peindre(): void {
      comptoir.replaceChildren(...s.poses.map((v, k) => sac(v, () => { if (!fini) { s.retirer(k); p.note(''); peindre() } })))
      comptoir.classList.toggle('juste', fini)
      if (o.bourse !== undefined) { const b0 = o.bourse; reserve.querySelectorAll<HTMLButtonElement>('.sac').forEach((b) => { b.disabled = s.total + Number(b.dataset.sac) > b0 }) }
      total.hidden = !s.totalMontre && !fini
      total.replaceChildren('Total : ', gemmes(s.total))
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
export function rendreMonnaie(o: { prix: number; donne: number; dire: Dire }): Promise<boolean> {
  if (o.donne <= o.prix) throw new Error('Il n’y a rien à rendre')
  return composerSomme({ titre: 'Rends la monnaie.', cible: o.donne - o.prix, comptoir: ['Prix : ', gemmes(o.prix), 'On te donne : ', gemmes(o.donne)], dire: o.dire })
}
