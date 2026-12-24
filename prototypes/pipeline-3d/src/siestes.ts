// Jeu annexe 21, les siestes du chat (dans toute l'île ; lot JA11). Son carnet, sur le banc de la place, dit où il a dormi chaque jour
// de la semaine. Tant qu'un endroit n'est pas trouvé, le chat y dort : on l'y touche, et l'on choisit la phrase du carnet qui va avec.
// Une page de lieu n'a que trois choses à faire (tournee.ts, pont.ts, rive-est.ts) :
//   - `new LeChat(R)`, puis `installer(groupe, lieu)` quand Plume arrive, `image(t)` à chaque image ;
//   - ouvrir le touchable TOUCHER quand `leChat.la`, et appeler `trouverLeChat` quand on le touche ;
//   - `boutonCarnet(…)` : le carnet à portée de main partout, tant que le jeu est ouvert.
// Trace (`siestes`) : les jours trouvés, dans l'ordre ; absente : le carnet n'est pas encore lu.
import { BoxGeometry, Group, Mesh, MeshStandardMaterial, Vector3, type Object3D } from 'three'
import { annexes, SANS_ANNEXES, type Trace } from './annexes'
import { gagnerTimbre } from './album'
import { choisirCarte } from './cartes'
import type { ObjetLieu, Touchable } from './navigation'
import { chargerObjets } from './objets-volants'
import { bouton, element, ouvrirPanneau, type Dire } from './panneau'
import { proposer } from './proposer'
import { octets, type Rendu } from './rendu'
import * as T from './siestes.textes'
import { CARNET, JOURS, type Jour } from './siestes.textes'
import FICHE_CHAT from '../modele/objets/place_chat.json'

export const JEU = 'siestes'
export const TOUCHER: Touchable = { vers: `annexe:${JEU}`, objets: ['chat.sieste'], devant: true }
const estSiestes = (t: Trace): t is Jour[] => Array.isArray(t) && t.every((x) => (JOURS as readonly unknown[]).includes(x))
/** Les jours trouvés (null : le carnet n'est pas encore lu). */
export const trouvees = (): Jour[] | null => annexes.trace(JEU, estSiestes)
export const enCours = (): boolean => { const t = trouvees(); return !SANS_ANNEXES && !!t && t.length < JOURS.length }
/** Le jour qu'il reste à trouver dans ce lieu. */
export const jourIci = (lieu: string): Jour | null => (enCours() ? JOURS.find((j) => CARNET[j].lieu === lieu && !trouvees()!.includes(j)) ?? null : null)
/** Pendant le jeu, le banc de la place est vide : il dort ailleurs. */
export const bancVide = (): boolean => enCours() && !jourIci('village.place')
/** Trois phrases, dans l'ordre de la semaine : la bonne, et deux autres (d'abord celles qui restent à trouver). */
export function propositions(bon: Jour): Jour[] {
  const autres = JOURS.filter((j) => j !== bon), t = trouvees() ?? [], k = JOURS.indexOf(bon)
  const tour = [...autres.slice(k), ...autres.slice(0, k)]
  const choisies = [...tour.filter((j) => !t.includes(j)), ...tour.filter((j) => t.includes(j))].slice(0, 2)
  return JOURS.filter((j) => j === bon || choisies.includes(j))
}

// ─── Le chat qui dort ───────────────────────────────────────────────────────────────────────────────
const GLB = import.meta.glob('../modele/objets/place_chat{,_tete,_pattes,_queue}.glb', { query: '?inline', import: 'default', eager: true }) as Record<string, string>
const PNG = import.meta.glob('../modele/objets/place_chat{,_tete,_pattes,_queue}.png', { query: '?inline', import: 'default', eager: true }) as Record<string, string>
const FICHES = import.meta.glob('../modele/objets/place_chat{,_tete,_pattes,_queue}.json', { import: 'default', eager: true }) as Record<string, unknown>
const MORCEAUX = ['tete', 'pattes', 'queue'] as const
/** Où il dort dans chaque lieu : [x, y, z], le lacet, la taille. */
export const COINS: Record<string, { en: [number, number, number]; lacet: number; echelle?: number; vue?: number[] }> = {
  'village.boulangerie': { en: [-0.1, 0, 0.42], lacet: 0.15, vue: [-0.35, 2.5, 3.9, -0.05, -0.72, 0.4] },
  'village.poste': { en: [-1.4, 0.4, 0.78], lacet: 0.2 },
  'village.rue-de-mirabou': { en: [-2.8, 0, -1.35], lacet: 0.3, echelle: 1.2, vue: [-3.7, 1.6, 1.5, -2.65, -0.95, -1.4] },
  'port.bout-du-quai': { en: [-4.8, 0.26, 0.8], lacet: 0.2 },
  'riviere.rive-ouest': { en: [-7.95, 0, 2.1], lacet: 0.2, echelle: 1.25 },
  'riviere.rive-est': { en: [0.7, 0.32, -1.4], lacet: 0.1, echelle: 1.3 },
}
export class LeChat {
  readonly groupe = new Group()
  private corps: Group | null = null
  private bouts: Record<string, Object3D> = {}
  private pret: Promise<void> | null = null
  private lieu = ''
  constructor(private readonly R: Rendu) { this.groupe.visible = false; this.groupe.name = 'chat.sieste' }
  private async charger(): Promise<void> {
    const res = { glb: async (c: string) => octets(GLB['../modele/' + c]), fiche: async (c: string) => FICHES['../modele/' + c] }
    const neuf = await chargerObjets(this.R, res, (c) => PNG['../modele/' + c], ['place_chat', ...MORCEAUX.map((m) => `place_chat_${m}`)])
    this.corps = neuf('place_chat')
    for (const a of (FICHE_CHAT as unknown as { accroches: { nom: string; centre: [number, number, number] }[] }).accroches) {
      const o = (this.bouts[a.nom] = neuf(`place_chat_${a.nom}`))
      o.position.set(...a.centre)
      this.corps.add(o)
    }
    this.groupe.add(this.corps)
  }
  /** Plume arrive dans un lieu : il y dort, s'il reste à l'y trouver ; `sol` : la hauteur du terrain, s'il n'est pas plat. */
  async installer(monde: Object3D, lieu: string, sol: (x: number, z: number) => number = () => 0): Promise<void> {
    this.lieu = lieu
    const coin = COINS[lieu]
    this.groupe.visible = false
    if (!coin || !jourIci(lieu)) return
    await (this.pret ??= this.charger())
    if (this.lieu !== lieu) return
    monde.add(this.groupe)
    this.groupe.position.set(coin.en[0], coin.en[1] + sol(coin.en[0], coin.en[2]), coin.en[2])
    this.groupe.rotation.y = coin.lacet
    this.groupe.scale.setScalar(coin.echelle ?? 0.95)
    this.groupe.visible = true
  }
  /** Il dort ici, et on ne l'a pas encore trouvé. */
  get la(): boolean { return this.groupe.visible && !!jourIci(this.lieu) }
  /** Pour toucher (navigation.ts). */
  objet(nom: string): ObjetLieu | undefined { return nom === 'chat.sieste' ? { racine: this.groupe } : undefined }
  /** Où regarder pour le voir de près, depuis l'œil de la page : lui en haut de l'image, le carnet s'ouvre dessous. */
  vue(oeil: Vector3): number[] {
    if (COINS[this.lieu]?.vue) return COINS[this.lieu].vue!
    const p = this.groupe.localToWorld(new Vector3(0.2, 0.14, 0)), d = oeil.clone().sub(p).setY(0).normalize()
    return [p.x + d.x * 1.9, p.y + 0.85, p.z + d.z * 1.9, p.x, p.y - 0.55, p.z]
  }
  image(t: number): void {
    if (!this.groupe.visible || !this.corps) return
    this.corps.scale.y = 1 + 0.03 * Math.sin(t * 1.6)
    this.bouts.tete?.rotation.set(0, 0, -0.18 + 0.03 * Math.sin(t * 1.6))
    this.bouts.queue?.rotation.set(0, 0.3 * Math.sin(t * 1.3) + 0.1 * Math.sin(t * 3.1), 0)
  }
}
/** Le petit carnet rouge, posé sur le banc près de lui. */
export function petitCarnet(): Group {
  const g = new Group(), boite = (l: number, h: number, p: number, couleur: string) => new Mesh(new BoxGeometry(l, h, p), new MeshStandardMaterial({ color: couleur, roughness: 0.85, flatShading: true }))
  const dos = boite(0.17, 0.035, 0.22, '#B4452F'), pages = boite(0.155, 0.022, 0.226, '#F7EFDA'), ruban = boite(0.018, 0.038, 0.225, '#E9C255')
  dos.position.y = 0.0175
  pages.position.set(0.012, 0.0175, 0.002)
  ruban.position.set(0.045, 0.0185, 0)
  for (const m of [dos, pages, ruban]) m.castShadow = true
  g.add(dos, pages, ruban)
  return g
}

// ─── Le jeu ─────────────────────────────────────────────────────────────────────────────────────────
export interface HoteSiestes {
  dire: Dire
  taire(): void
  lireEnsemble(texte: string): void
  noter(quoi: string): void
  /** L'image s'approche du chat. */
  approcher?(): Promise<unknown>
  /** Il quitte le banc de la place (dimanche trouvé). */
  partir?(): Promise<unknown>
}
const dit = (h: HoteSiestes, r: { qui: string; texte: string }) => Promise.resolve(h.dire(r.qui, r.texte))
/** On a trouvé le chat : quelle phrase du carnet va avec cet endroit ? Vrai si la phrase est trouvée. */
/** Son carnet, sur le banc de la place : Plume le propose ; on lit, puis la première sieste, juste là. Vrai si le jeu est ouvert. */
export async function lireSonCarnet(h: HoteSiestes): Promise<boolean> {
  if (!trouvees()) {
    if (!(await proposer({ jeu: JEU, qui: 'plume', repliques: T.PROPOSER.map((r) => r.texte), oui: T.OUI, dire: h.dire, taire: h.taire, approcher: h.approcher && (async () => { await h.approcher!() }) }))) { await dit(h, T.PLUS_TARD); return false }
    annexes.noter(JEU, [])
  }
  await ouvrirLeCarnet(h)
  return trouverLeChat('village.place', h)
}
export async function trouverLeChat(lieu: string, h: HoteSiestes): Promise<boolean> {
  const bon = jourIci(lieu)
  if (!bon) return false
  const cartes = propositions(bon).map((j) => ({ id: j, texte: CARNET[j].phrase })), ecartees: string[] = []
  await h.approcher?.()
  if (bon !== 'dimanche') await dit(h, T.LE_VOILA)
  if (trouvees()!.length < 2) await dit(h, T.ICI)
  for (;;) {
    const c = await choisirCarte({ titre: T.TITRE, cartes, prendre: T.PRENDRE, classe: 'titres carnet-chat en-bas', classeCarte: 'ligne-carnet', lireEnsemble: h.lireEnsemble, dire: h.dire, ecartees })
    h.taire()
    if (!c) return false
    if (c.id === bon) break
    ecartees.push(c.id)
    await dit(h, T.RELIS)
  }
  const t = [...trouvees()!, bon]
  annexes.noter(JEU, t)
  h.noter(`sieste trouvée : ${bon}`)
  const reste = JOURS.length - t.length
  if (bon === 'dimanche') { await dit(h, T.DIMANCHE[0]); await h.partir?.(); await dit(h, T.DIMANCHE[1]) }
  else if (reste) await dit(h, T.RESTE[reste])
  else {
    for (const r of T.TOUTES) await dit(h, r)
    await ouvrirLeCarnet(h)
    await gagnerTimbre(JEU, h.dire)
  }
  majBouton?.()
  return true
}
/** Le carnet : une page de quatre lignes, puis l'autre ; on touche une ligne pour la lire avec Plume. */
export function ouvrirLeCarnet(h: Pick<HoteSiestes, 'dire' | 'lireEnsemble'>): Promise<void> {
  const t = trouvees() ?? [], fini = t.length === JOURS.length
  const lignes = [...JOURS.map((j) => ({ texte: CARNET[j].phrase, vu: t.includes(j) })), ...(fini ? [{ texte: T.DERNIERE, vu: false }] : [])]
  let k = fini ? 1 : 0, choisie = ''
  return new Promise((ok) => {
    const p = ouvrirPanneau({ titre: T.TITRE_CARNET, classe: 'titres carnet-chat', dire: h.dire, sortie: '◀ Fermer', arreter: () => { p.fermer(); ok() } })
    const page = element('div', 'cartes'), boutons = element('div', 'annexe-boutons')
    const avant = bouton('◀', () => { k = 0; peindre() }), apres = bouton('▶', () => { k = 1; peindre() }), avec = bouton('Lire avec Plume', () => h.lireEnsemble(choisie))
    avant.setAttribute('aria-label', 'Page d’avant')
    apres.setAttribute('aria-label', 'Page d’après')
    boutons.append(avant, avec, apres)
    p.corps.append(page, boutons)
    function peindre(): void {
      choisie = ''
      avec.disabled = true
      avant.disabled = !k
      apres.disabled = !!k
      page.replaceChildren(...lignes.slice(k * 4, k * 4 + 4).map((l) => {
        const b = bouton('', () => { choisie = l.texte; avec.disabled = false; page.querySelectorAll('button').forEach((x) => x.classList.toggle('choisi', x === b)) }, `ligne-carnet ${l.vu ? 'vue' : ''}`)
        b.textContent = (l.vu ? '✓ ' : '') + l.texte
        return b
      }))
    }
    peindre()
    if (!fini && !(t.includes('vendredi') && t.includes('samedi'))) p.note(T.PLUS_LOIN)
  })
}

// ─── Le carnet à portée de main ─────────────────────────────────────────────────────────────────────
let majBouton: (() => void) | null = null
/** Le touchable du carnet (la page l'ouvre par `ouvrirLeCarnet`). */
export const LIRE_LE_CARNET = 'annexe:carnet-chat'
/** Le bouton du carnet, dans la page d'un lieu, tant qu'il reste des siestes à trouver ; `ouvrir` : la page rend LIRE_LE_CARNET. */
export function boutonCarnet(ouvrir: () => void): void {
  const b = document.createElement('button')
  b.id = 'carnet-chat'
  b.textContent = T.BOUTON_CARNET
  b.setAttribute('aria-label', 'Le carnet du chat')
  b.onclick = ouvrir
  document.body.append(b)
  majBouton = () => { b.hidden = !enCours() || !trouvees()!.length }
  majBouton()
}
