// Les jeux annexes de là-haut (lot JA2, 22/12), prêtés à la page de la montée (montagne.ts) : les étoiles d'Anatole à
// l'observatoire, les panneaux de Chevrette à l'alpage puis à l'observatoire, la commande de Gisèle à la
// halte, la machine de Noisette et Moka dans la forêt et la chanson de Pépin (JA8). La page garde le moteur et la voix ; chaque jeu garde ses règles (etoiles.ts) ; ici, les gestes que
// les pages des lieux prêtent aux jeux, et quand chacun se propose. L'histoire ne sait rien de ces jeux.
import { annexes, SANS_ANNEXES } from './annexes'
import { JEU as ETOILES, jouerEtoiles } from './etoiles'
import type { Dire } from './panneau'
import { ALPAGE, jouerPanneaux, JEU as PANNEAUX, melange, OBSERVATOIRE, remarque, remarquer, type Ancres } from './panneaux'
import type { Scene } from './pilote'
import { echarpe } from './echarpe'
import { JEU as PELOTES, jouerPelotes, laineEnRoute, livrer } from './pelotes'
import { ANATOLE_PORTE, BOUTONS as MOTS_PELOTES, GISELE_RECOIT, type Couleur } from './pelotes.textes'
import { JEU as CHANSON, jouerChanson, PEPIN_RENCONTRE, type Hote as HoteChanson } from './chanson'
import { JEU as MACHINE, jouerMachine, type Hote as HoteMachine } from './machine'
import { gagnerSouvenir, saitOuvrir } from './passages'
import { peutProposer } from './proposer'

/** Ce que la page du lieu sait faire pour les jeux (montagne-observatoire.ts, montagne-alpage.ts). */
interface SceneAnnexes extends Scene {
  rejoindre(): Promise<void>
  ciel(oui: boolean): Promise<void>
  constellations(mots: string[], neuve: string | null): Promise<void>
  /** Les pancartes : les montrer toutes, où elles sont à l'écran, ce qui y est écrit. */
  pancartes(oui: boolean): Promise<void>
  ancres(): Promise<Ancres> | Ancres
  ecrirePancartes(textes: Record<string, string>): void
  rire?(): Promise<void>
  /** La caisse de laine de la halte : combien de couleurs sont prêtes. */
  remplir(couleurs: readonly Couleur[]): void
  revenir(): Promise<void>
  /** L'atelier des écureuils, dans la forêt. */
  machine: Omit<HoteMachine, 'dire' | 'taire'>
  /** Pépin et sa flûte, à côté du tronc. */
  chanson: Omit<HoteChanson, 'dire' | 'taire'>
}
const HALTE = 'riviere.rive-est'
const FORET = 'foret.murmures'
/** Les endroits que seule une mascotte ouvre, dans la forêt (src/passages.ts) : le ravin (Caramel), la piste (Roussette). */
export const PASSAGES_FORET: readonly string[] = ['ravin', 'piste']
const passagesVus = new Set<string>()
let souffler = false
/** Celui qu'on montre de nous-mêmes, une fois par journée (le sien d'abord) ; ensuite, ils se touchent. Jamais deux de suite :
 *  l'enfant touche autre chose entre les deux (`souffle`). */
export function passageAPresenter(o: OuEnEstOn): string | null {
  if (SANS_ANNEXES || souffler) return null
  const ici = annexesIci(o).filter((j) => PASSAGES_FORET.includes(j) && !passagesVus.has(j))
  return ici.find(saitOuvrir) ?? ici[0] ?? null
}
export const souffle = () => { souffler = false }
/** Tout le monde le voit et en parle ; celle qui sait l'ouvrir en rapporte son souvenir. */
export async function lePassage(id: string, scene: Scene, dire: Dire, long: boolean): Promise<void> {
  passagesVus.add(id)
  souffler = true
  if (await scene.passage!(id, async (qui, texte) => { await dire(qui, texte) }, long)) await gagnerSouvenir(dire)
}
export interface OuEnEstOn {
  lieu: string
  joue(moment: string): boolean
  /** Un fait du moteur est-il vrai ? */
  fait?(cle: string): boolean
}

/** Les jeux qu'on peut aller chercher ici, en touchant (`annexe:<id>`). */
export function annexesIci(o: OuEnEstOn): string[] {
  const ids: string[] = []
  // La laine : tant qu'on n'est pas monté chez Gisèle, et une fois par journée.
  if (o.lieu === HALTE && !o.joue('mot-de-gisele') && !laineEnRoute()) ids.push(PELOTES)
  if (o.lieu === 'montagne.observatoire' && o.joue('au-telescope')) ids.push(ETOILES)
  // La chanson de Pépin, dès qu'on l'a rencontré : elle passe avant les écureuils, il est là, sa flûte à la main.
  if (o.lieu === FORET && o.fait?.(PEPIN_RENCONTRE)) ids.push(CHANSON)
  // Le vieux jardin de l'autre côté du ravin, la piste sous les fougères : une fois le papier bleu ramassé (l'histoire du lieu est finie).
  if (o.lieu === FORET && o.joue('poeme-bleu')) ids.push(MACHINE, ...PASSAGES_FORET)
  if (melange(o.lieu) && (o.lieu === OBSERVATOIRE || (o.lieu === ALPAGE && o.joue('mot-de-gisele')))) ids.push(PANNEAUX)
  return ids
}
/** La mascotte qui joue a son propre passage à montrer ici : il vient d'abord, la machine attend. */
const sonPassage = (o: OuEnEstOn) => { const p = passageAPresenter(o); return !!p && saitOuvrir(p) }
/** Celui qu'un habitant propose de lui-même, une seule fois : l'histoire du lieu est finie, rien n'est en cours. */
export const annexeProposee = (o: OuEnEstOn): string | null => (SANS_ANNEXES ? null : annexesIci(o).find((j) => !PASSAGES_FORET.includes(j) && peutProposer(j) && !(j === MACHINE && sonPassage(o))) ?? null)
/** À la halte, on choisit son chemin par des boutons : la laine y ajoute le sien, si on avait dit « une autre fois ». */
export const boutonIci = (o: OuEnEstOn): { id: string; bouton: string } | null =>
  !SANS_ANNEXES && o.lieu === HALTE && annexesIci(o).includes(PELOTES) ? { id: `annexe:${PELOTES}`, bouton: MOTS_PELOTES.halte } : null

/** Ce qui se dit en passant, une seule fois ; rien ne s'arrête pour ça : Gisèle reçoit sa laine, Anatole montre son
 *  écharpe, Plume voit que Chevrette a recommencé ailleurs. */
export async function remarquerIci(o: OuEnEstOn, dire: Dire): Promise<void> {
  if (o.lieu === ALPAGE && o.joue('mot-de-gisele') && laineEnRoute()) {
    livrer()
    for (const r of GISELE_RECOIT) await dire(r.qui, r.texte)
  }
  if (SANS_ANNEXES) return
  const e = echarpe()
  if (o.lieu === OBSERVATOIRE && o.joue('au-telescope') && e?.tricotee && e.pour === 'anatole' && !annexes.vu('echarpe.anatole')) { annexes.voir('echarpe.anatole'); await dire(ANATOLE_PORTE.qui, ANATOLE_PORTE.texte) }
  const r = remarque(o.lieu)
  if (!r) return
  remarquer()
  await dire(r.qui, r.texte)
}
/** La journée finit : si l'on n'est pas repassé chez Gisèle, elle a quand même eu sa laine. */
export const finDeJournee = () => { if (laineEnRoute()) livrer() }

export async function jouerLaHaut(jeu: string, lieu: string, scene: Scene, dire: Dire, taire: () => void): Promise<void> {
  const s = scene as SceneAnnexes
  if (jeu === ETOILES) await jouerEtoiles({ dire, taire, approcher: () => s.rejoindre(), lever: () => s.ciel(true), montrer: (mots, neuve) => s.constellations(mots, neuve), revenir: () => s.ciel(false) })
  if (jeu === PELOTES) await jouerPelotes({ dire, taire, approcher: () => s.rejoindre(), remplir: (c) => s.remplir(c), revenir: () => s.revenir() })
  // (au retour de l'atelier, l'enfant touche d'abord ce qu'il veut : pas de passage montré dans la foulée)
  if (jeu === MACHINE) { souffler = true; await jouerMachine({ dire, taire, ...s.machine }) }
  if (jeu === CHANSON) { souffler = true; await jouerChanson({ dire, taire, ...s.chanson }) }
  if (jeu === PANNEAUX) await jouerPanneaux(lieu, { dire, taire, approcher: () => (lieu === ALPAGE ? s.rejoindre() : Promise.resolve()), montrer: () => s.pancartes(true), ancres: async () => s.ancres(), ecrire: (t) => s.ecrirePancartes(t), rire: async () => { await s.rire?.() }, revenir: () => s.pancartes(false) })
}

/** Pour essayer un jeu sans rejouer la journée (`#annexe=…`) : où, et ce que la page du lieu doit montrer. */
export const ESSAIS: Record<string, { jeu: string; lieu: string; reglage: Record<string, unknown> }> = {
  ...Object.fromEntries(PASSAGES_FORET.map((id) => [id, { jeu: id, lieu: FORET, reglage: { voie: 'A', poemeRamasse: true } }])),
  [MACHINE]: { jeu: MACHINE, lieu: FORET, reglage: { voie: 'A', poemeRamasse: true } },
  [CHANSON]: { jeu: CHANSON, lieu: FORET, reglage: { voie: 'A', poemeRamasse: true } },
  [PELOTES]: { jeu: PELOTES, lieu: HALTE, reglage: { lieu: HALTE } },
  [PANNEAUX]: { jeu: PANNEAUX, lieu: ALPAGE, reglage: { bilan: 'protege' } },
  'panneaux-observatoire': { jeu: PANNEAUX, lieu: OBSERVATOIRE, reglage: { moment: 'jour', bilan: 'protege', reveille: true } },
  [ETOILES]: { jeu: ETOILES, lieu: 'montagne.observatoire', reglage: { moment: 'soir', bilan: 'protege', reveille: true } },
}
export const registre = () => annexes.lire()
