// Jeu annexe 10, les bouteilles à la mer (au bout du quai ; lot JA11) : une bouteille flotte près du quai, on la repêche, et l'enfant
// remet dans l'ordre les morceaux de la lettre. Un épisode par visite, six en tout ; les bouteilles lues restent au pied du banc.
// Ici, la règle du jeu et les bouteilles ; la mise en scène est à la page (tournee.ts, `HoteBouteilles`).
// Trace (`bouteilles`) : combien de lettres sont lues.
import { CylinderGeometry, Group, LatheGeometry, Mesh, MeshStandardMaterial, Vector2, Vector3 } from 'three'
import { annexes, type Trace } from './annexes'
import { gagnerTimbre } from './album'
import * as T from './bouteilles.textes'
import { composerPhrase } from './etiquettes-phrase'
import { bouton, element, ouvrirPanneau, type Dire } from './panneau'
import { proposer } from './proposer'

export const JEU = 'bouteilles'
export const estNombre = (t: Trace): t is number => typeof t === 'number'
/** Combien de lettres sont lues (0 à 6). */
export const lues = (): number => Math.min(T.LETTRES.length, annexes.trace(JEU, estNombre) ?? 0)
export const resteUneLettre = (): boolean => lues() < T.LETTRES.length

/** Les morceaux mélangés, toujours de la même façon, jamais déjà dans l'ordre. */
export function melanger(morceaux: readonly string[], graine: number): string[] {
  const l = [...morceaux]
  for (let i = l.length - 1; i > 0; i--) { const j = (graine * 7 + i * 5) % (i + 1); [l[i], l[j]] = [l[j], l[i]] }
  return l.every((x, i) => x === morceaux[i]) ? [...l.slice(1), l[0]] : l
}

export interface HoteBouteilles {
  dire: Dire
  taire(): void
  lireEnsemble(texte: string): void
  /** Plume vient près du Capitaine. */
  approcher(): Promise<void>
  /** La bouteille sort de l'eau et se pose devant eux. */
  repecher(): Promise<void>
  /** On la range au pied du banc, avec les autres (`lue`), ou elle retourne flotter. */
  ranger(lue: boolean): Promise<void>
}
/** Joue l'épisode du jour ; vrai si la lettre est lue. */
export async function jouerBouteilles(h: HoteBouteilles): Promise<boolean> {
  const dit = async (r: { qui: string; texte: string }) => { await h.dire(r.qui, r.texte) }
  const k = lues(), lettre = T.LETTRES[k]
  if (!k) {
    if (!(await proposer({ jeu: JEU, qui: 'capitaine', repliques: T.PROPOSER.map((r) => r.texte), dire: h.dire, taire: h.taire }))) { await dit(T.PLUS_TARD); return false }
  }
  // (D'abord l'image large : la bouteille se voit dans l'eau.)
  await h.repecher()
  await h.approcher()
  if (!k) { for (const r of T.MELANGE) await dit(r); await dit(T.CONSIGNE) }
  for (const [i, x] of lettre.phrases.entries()) {
    const r = await composerPhrase({ titre: T.TITRE, etiquettes: melanger(x, k * 2 + i + 1), bonnes: [[...x]], grand: true, dire: h.dire })
    h.taire()
    if (!r) { await dit(T.ON_LA_GARDE); await h.ranger(false); return false }
  }
  for (const x of lettre.phrases) await h.dire('capitaine', T.phraseDe(x))
  await dit(lettre.apres)
  annexes.noter(JEU, k + 1)
  await h.ranger(true)
  if (resteUneLettre()) await dit(T.REVIENS)
  await gagnerTimbre(JEU, h.dire)
  return true
}
/** Les lettres déjà lues, l'une après l'autre. */
export function relireLesLettres(o: { dire: Dire; lireEnsemble(texte: string): void }): Promise<void> {
  let i = 0
  const n = lues()
  return new Promise((ok) => {
    const p = ouvrirPanneau({ titre: T.TITRE_RELIRE, classe: 'lettres', dire: o.dire, sortie: '◀ Fermer', arreter: () => { p.fermer(); ok() } })
    const texte = element('p', 'lettre-lue'), page = element('p'), boutons = element('div', 'annexe-boutons')
    const avant = bouton('◀', () => { i--; peindre() }), apres = bouton('▶', () => { i++; peindre() })
    avant.setAttribute('aria-label', 'La lettre d’avant')
    apres.setAttribute('aria-label', 'La lettre d’après')
    const lettre = () => T.LETTRES[i].phrases.map(T.phraseDe)
    boutons.append(avant, page, apres, bouton('Lire avec Plume', () => o.lireEnsemble(lettre().join(' '))))
    p.corps.append(texte, boutons)
    function peindre(): void { texte.textContent = lettre().join('\n'); page.textContent = `${i + 1} / ${n}`; avant.disabled = !i; apres.disabled = i >= n - 1 }
    peindre()
  })
}

// ─── Les bouteilles ─────────────────────────────────────────────────────────────────────────────────
/** Une bouteille de verre, son bouchon et son papier roulé ; debout, le fond à l'origine (26 cm de haut). */
export function bouteille(teinte = '#6FB58A'): Group {
  const g = new Group()
  const verre = new MeshStandardMaterial({ color: teinte, roughness: 0.15, metalness: 0.05, transparent: true, opacity: 0.55, depthWrite: false })
  const profil = [[0, 0.004], [0.044, 0], [0.05, 0.012], [0.05, 0.13], [0.043, 0.16], [0.02, 0.19], [0.018, 0.235], [0.023, 0.24], [0.021, 0.25]].map(([x, y]) => new Vector2(x, y))
  const corps = new Mesh(new LatheGeometry(profil, 14), verre)
  const bouchon = new Mesh(new CylinderGeometry(0.018, 0.016, 0.04, 8), new MeshStandardMaterial({ color: '#B98552', roughness: 0.95, flatShading: true }))
  const papier = new Mesh(new CylinderGeometry(0.02, 0.02, 0.13, 10), new MeshStandardMaterial({ color: '#F6E9C8', roughness: 0.9 }))
  bouchon.position.y = 0.255
  papier.position.set(0.005, 0.082, 0)
  papier.rotation.z = 0.12
  corps.castShadow = bouchon.castShadow = papier.castShadow = true
  corps.renderOrder = 2
  g.add(papier, corps, bouchon)
  return g
}
/** Plus grande dans l'eau : on la voit de loin. */
export const EN_MER = 2.2
const TEINTES = ['#6FB58A', '#7FB2C9', '#C9A24E', '#6FB58A', '#B07FA8', '#7FB2C9']
export interface PlacesBouteilles {
  /** Où elle flotte, à la surface. */
  eau: Vector3
  /** Où elle se pose quand on l'a repêchée. */
  pose: Vector3
  /** La première de la rangée des bouteilles lues, et d'une à l'autre. */
  rang: Vector3
  pas: Vector3
}
/** Celle qui flotte et celles qu'on a lues, posées en rang. */
export class LesBouteilles {
  readonly groupe = new Group()
  readonly flotte = new Group()
  readonly rangee = new Group()
  /** Elle est dans l'eau (elle danse sur les vagues). */
  aLEau = false
  constructor(readonly o: PlacesBouteilles) { this.groupe.add(this.flotte, this.rangee) }
  private vetir(k: number): void { this.flotte.clear(); this.flotte.add(bouteille(TEINTES[k % TEINTES.length])) }
  placeDe(k: number): Vector3 { return this.o.rang.clone().addScaledVector(this.o.pas, k) }
  /** `n` lues, en rang ; `flotte` : une autre est dans l'eau. */
  montrer(n: number, flotte: boolean): void {
    this.rangee.clear()
    for (let i = 0; i < n; i++) { const b = bouteille(TEINTES[i]); b.position.copy(this.placeDe(i)); b.rotation.y = i * 1.7; this.rangee.add(b) }
    this.rangee.visible = n > 0
    this.flotte.visible = this.aLEau = flotte
    if (flotte) { this.vetir(n); this.flotte.scale.setScalar(EN_MER) }
    this.image(0)
  }
  image(t: number): void {
    if (!this.aLEau) return
    this.flotte.position.copy(this.o.eau).add(new Vector3(0.05 * Math.sin(t * 0.5), 0.012 * Math.sin(t * 1.7) - 0.02, 0.04 * Math.cos(t * 0.4)))
    this.flotte.rotation.set(0.15 * Math.sin(t * 1.3), 0.5 + 0.35 * Math.sin(t * 0.3), 1.05 + 0.12 * Math.sin(t * 1.1))
  }
}
