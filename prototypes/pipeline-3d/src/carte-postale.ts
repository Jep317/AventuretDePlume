// Jeu annexe 18, la carte postale (la poste, lot JA4). Plume écrit à ses amis restés sur les îles : un ami, une image, une
// phrase à remettre dans l'ordre, deux mots à écrire. La carte part ; Barnabé en accroche une pareille à son mur. La
// réponse est là à la PROCHAINE arrivée à la poste (`courrierPourMoi`), et rejoint le mur ; le mur se relit.
// Trace (`carte-postale`) : les dernières cartes, et si l'ami a répondu. Le jeu ne connaît pas la page (HoteCarte).
import { annexes, type Trace } from './annexes'
import { gagnerTimbre } from './album'
import { choisirCarte } from './cartes'
import * as T from './carte-postale.textes'
import { AMIS, IMAGES, NOM_AMI, type Ami, type Image, type Replique } from './carte-postale.textes'
import { ecrireMot } from './ecrire'
import { composerPhrase } from './etiquettes-phrase'
import { HEROS, NOM_HEROS } from './heros'
import { bouton, element, ouvrirPanneau, type Dire } from './panneau'
import { proposer } from './proposer'
import phare from './attente/gazette-phare.webp'
import village from './attente/poste-dehors.webp'
import sansVillage from './attente/mascottes/poste-dehors.webp'
import poste from './attente/gazette-poste.webp'
import ponton from './attente/ponton.webp'
import sansPonton from './attente/mascottes/ponton.webp'

export const JEU = 'carte-postale'
/** Ce que le mur garde. */
export const GARDEES = 3
const moi = HEROS === 'plume'
export const URL_IMAGE: Record<Image, string> = { phare, village: moi ? village : sansVillage, poste, ponton: moi ? ponton : sansPonton }

// ─── La trace ────────────────────────────────────────────────────────────────────────────────────────────────────
export type Carte = { a: Ami; image: Image; recu: boolean }
export type TraceCartes = { cartes: Carte[] }
export const estCartes = (t: Trace): t is TraceCartes => {
  const x = t as Partial<TraceCartes> | null
  return !!x && typeof x === 'object' && !Array.isArray(x) && Array.isArray(x.cartes) &&
    x.cartes.every((c) => !!c && typeof c === 'object' && c.a in AMIS && c.image in IMAGES && typeof c.recu === 'boolean')
}
export const cartes = (): Carte[] => annexes.trace(JEU, estCartes)?.cartes ?? []
/** La carte qui attend sa réponse, ou null. */
export const courrierPourMoi = (): Carte | null => cartes().find((c) => !c.recu) ?? null

/** Trois amis et trois images par fois : ils tournent, celui à qui on vient d'écrire laisse sa place. */
export function choixDuJour(fois: number, heros: string): { amis: Ami[]; images: Image[] } {
  const trois = <X>(l: X[], k: number) => [0, 1, 2].map((i) => l[(k + i) % l.length])
  return { amis: trois((Object.keys(AMIS) as Ami[]).filter((a) => a !== heros), fois * 3), images: trois(Object.keys(IMAGES) as Image[], fois) }
}
/** Les morceaux de la phrase, jamais dans le bon ordre. */
export const melanger = (p: readonly string[], fois: number): string[] => [[2, 0, 3, 1], [3, 1, 0, 2], [1, 3, 2, 0]][fois % 3].map((i) => p[i])

// ─── Ce que la page prête ────────────────────────────────────────────────────────────────────────────────────────
export interface HoteCarte {
  dire: Dire
  taire(): void
  lireEnsemble(texte: string): void
  /** Plume vient près de Barnabé. */
  approcher(): Promise<void>
  /** La carte s'en va dans le casier. */
  poster(c: Carte): Promise<void>
  /** Le mur montre ce que dit la trace ; `c` y vole. */
  accrocher(c: Carte): Promise<void>
}

// ─── La carte, lue de près ───────────────────────────────────────────────────────────────────────────────────────
/** L'image à gauche, le texte à droite : ce que Plume a écrit, ou ce que son ami a répondu. */
function dessiner(c: Carte, reponse: boolean): { e: HTMLElement; texte: string } {
  const e = element('div', `carte-postale${reponse ? ' reponse' : ''}`), image = element('div', 'carte-dessin'), corps = element('div', 'carte-texte')
  const lignes = reponse ? [`${moi ? 'Chère Plume' : AMIS[HEROS as Ami].cher},`, AMIS[c.a].reponse] : T.texteDe(c.a, c.image)
  if (!reponse) { image.style.backgroundImage = `url("${URL_IMAGE[c.image]}")`; e.append(image) }
  corps.append(...lignes.map((l) => element('p', '', l)), element('p', 'carte-signe', reponse ? NOM_AMI(c.a) : NOM_HEROS))
  e.append(corps)
  return { e, texte: lignes.join(' ') }
}
/** Une carte à lire ; rendu quand l'enfant continue. */
function montrer(h: Pick<HoteCarte, 'dire' | 'taire' | 'lireEnsemble'>, titre: string, c: Carte, reponse: boolean, suite: string): Promise<void> {
  return new Promise((rendre) => {
    const p = ouvrirPanneau({ titre, classe: 'postale', dire: h.dire }), { e, texte } = dessiner(c, reponse), b = element('div', 'annexe-boutons')
    b.append(bouton('Lire avec Plume', () => { h.taire(); h.lireEnsemble(texte) }), bouton(suite, () => { h.taire(); p.fermer(); rendre() }, 'vert'))
    p.corps.append(e, b)
  })
}
/** Le mur de près : ses cartes et leurs réponses, une par une. */
export function relireLeMur(h: Pick<HoteCarte, 'dire' | 'taire' | 'lireEnsemble'>): Promise<void> {
  const pages = cartes().slice(-GARDEES).reverse().flatMap((c) => [{ c, r: false }, ...(c.recu ? [{ c, r: true }] : [])])
  if (!pages.length) return Promise.resolve()
  let k = 0
  return new Promise((rendre) => {
    const p = ouvrirPanneau({ titre: 'Mes cartes', classe: 'postale', sortie: '◀ Fermer', arreter: () => { h.taire(); p.fermer(); rendre() } })
    const place = element('div'), pied = element('div', 'album-pages'), nom = element('p')
    const avant = bouton('◀', () => { k--; peindre() }), apres = bouton('▶', () => { k++; peindre() })
    avant.setAttribute('aria-label', 'Carte d’avant')
    apres.setAttribute('aria-label', 'Carte d’après')
    pied.append(avant, nom, apres)
    p.corps.append(place, pied)
    function peindre(): void {
      h.taire()
      place.replaceChildren(dessiner(pages[k].c, pages[k].r).e)
      nom.textContent = `${k + 1} sur ${pages.length}`
      avant.disabled = k === 0
      apres.disabled = k === pages.length - 1
    }
    peindre()
  })
}

/** La réponse est arrivée : Barnabé la tend, l'enfant la lit, elle rejoint le mur. */
export async function lireLaReponse(h: HoteCarte): Promise<void> {
  const c = courrierPourMoi()
  if (!c) return
  await h.dire(T.COURRIER.qui, T.COURRIER.texte)
  await montrer(h, `${NOM_AMI(c.a)} a répondu !`, c, true, 'J’ai lu')
  const recue = { ...c, recu: true }
  annexes.noter(JEU, { cartes: cartes().map((x) => (x.recu ? x : { ...x, recu: true })) })
  void h.dire(T.CHAUD.qui, T.CHAUD.texte)
  await h.accrocher(recue)
}

/** Écrire la carte ; null si l'enfant a arrêté. */
async function ecrire(h: HoteCarte): Promise<Carte | null> {
  const demander = (r: Replique) => { h.taire(); void h.dire(r.qui, r.texte) }
  const fois = annexes.lire().reussis[JEU] ?? 0, jour = choixDuJour(fois, HEROS)
  const commun = { classe: 'theatre', classeCarte: 'carte-theatre', lireEnsemble: h.lireEnsemble }
  demander(T.QUESTIONS.ami)
  const ami = await choisirCarte({ ...commun, titre: 'À qui veux-tu écrire ?', prendre: 'Je lui écris', cartes: jour.amis.map((id) => ({ id, texte: AMIS[id].cher })) })
  if (!ami) return null
  demander(T.QUESTIONS.image)
  const image = await choisirCarte({
    ...commun, titre: 'Quelle image ?', prendre: 'Je prends celle-là', cartes: jour.images.map((id) => ({ id, texte: IMAGES[id].legende })), classeCarte: 'carte-theatre carte-a-image',
    orner: (c, b) => { const i = element('span', 'vignette'); i.style.backgroundImage = `url("${URL_IMAGE[c.id]}")`; b.prepend(i) },
  })
  if (!image) return null
  const { phrase, trous } = IMAGES[image.id]
  demander(T.QUESTIONS.phrase)
  if (!(await composerPhrase({ titre: 'Remets la phrase dans l’ordre.', etiquettes: melanger(phrase, fois), bonnes: [[...phrase]], dire: h.dire }))) return null
  for (const [k, t] of trous.entries()) {
    h.taire()
    const [avant, apres] = t.split(T.MOT).filter((_, i) => i !== 1), trou = element('span', 'trou', '\u00A0')
    trou.setAttribute('aria-label', 'mot à écrire')
    if (!(await ecrireMot({ mot: T.motDe(t), qui: 'barnabe', dire: h.dire, titre: [avant, trou, apres], ...(k ? {} : { avant: T.QUESTIONS.mot.texte }) }))) return null
  }
  h.taire()
  return { a: ami.id, image: image.id, recu: false }
}

/** Joue le jeu ; vrai si une carte est partie. */
export async function jouerCartePostale(h: HoteCarte): Promise<boolean> {
  const demande = cartes().length ? T.REPROPOSER : T.PROPOSER
  const oui = await proposer({ jeu: JEU, qui: 'barnabe', repliques: demande.map((r) => r.texte), dire: h.dire, taire: () => h.taire(), approcher: () => h.approcher(), oui: 'J’écris une carte !' })
  const c = oui ? await ecrire(h) : null
  h.taire()
  if (!c) { await h.dire(T.PLUS_TARD.qui, T.PLUS_TARD.texte); return false }
  void h.dire(T.RELIRE.qui, T.RELIRE.texte)
  await montrer(h, 'Ma carte postale', c, false, 'Je la poste !')
  await h.poster(c)
  // Une carte encore sans réponse (écrite pendant la même visite) garde sa place : les réponses viendront ensemble.
  annexes.noter(JEU, { cartes: [...cartes(), c].slice(-6) })
  await h.dire(T.PARTIE.qui, T.PARTIE.texte)
  void h.dire(T.GARDEE.qui, T.GARDEE.texte)
  await h.accrocher(c)
  await gagnerTimbre(JEU, h.dire)
  return true
}
