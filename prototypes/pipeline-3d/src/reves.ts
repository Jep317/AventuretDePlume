// Jeu annexe 19, les rêves de Lucien (rue de Mirabou, lot JA5). Lucien dort debout sur son seuil ; Lucie chuchote : le mot
// qu'on écrit dans sa bulle, il en rêve. L'objet du mot (src/mots-objets.ts) apparaît dans la bulle, au-dessus de lui ;
// Lucie le réveille, il raconte de travers. Son dernier rêve reste dans sa bulle quand on repasse dans la rue (la trace :
// { mot, jour }). Aucun choix n'est faux. Le jeu ne connaît pas la page : elle lui prête ses gestes (Hote).
import { annexes, type Trace } from './annexes'
import { gagnerTimbre } from './album'
import { choisirPuisEcrire, neufsDabord } from './image-mot'
import { estMot, type MotObjet } from './mots-objets'
import type { Dire } from './panneau'
import { proposer } from './proposer'
import * as T from './reves.textes'

export const JEU = 'reves'
export type Reve = { mot: MotObjet; jour: number; faits: string[] }
export const estReve = (t: Trace): t is Reve => { const r = t as Partial<Reve> | null; return !!r && typeof r === 'object' && estMot(r.mot) && typeof r.jour === 'number' && Array.isArray(r.faits) && r.faits.every((x) => typeof x === 'string') }
export const dernierReve = (): Reve | null => annexes.trace(JEU, estReve)

export interface Hote {
  dire: Dire
  taire(): void
  jour: number
  /** Plume va voir Lucie devant chez elle. */
  approcher(): Promise<void>
  /** Toutes les deux vont près de Lucien, qui dort. */
  rejoindre(): Promise<void>
  /** La bulle se gonfle au-dessus de lui, vide (on va y écrire), puis l'objet y apparaît. */
  bulle(mot: MotObjet | null): Promise<void>
  /** Il se réveille (il s'étire) ou se rendort. */
  reveiller(oui: boolean): Promise<void>
}
/** Joue le jeu ; vrai s'il a été réussi. */
export async function jouerReves(h: Hote): Promise<boolean> {
  const dire = (r: { qui: string; texte: string }) => h.dire(r.qui, r.texte), avant = dernierReve()
  if (!(await proposer({ jeu: JEU, qui: 'lucie', repliques: (avant ? T.REPROPOSER : T.PROPOSER).map((r) => r.texte), dire: h.dire, taire: () => h.taire(), approcher: () => h.approcher(), oui: avant ? 'Un autre rêve !' : undefined }))) {
    await dire(T.PLUS_TARD)
    return false
  }
  await h.rejoindre()
  await h.bulle(null)
  const redire = () => void h.dire(T.CHOISIR.qui, T.CHOISIR.texte)
  redire()
  const x = await choisirPuisEcrire({ titre: T.ECRIT.choisir, ecrire: T.ECRIT.ecrire, qui: 'lucie', mots: neufsDabord(T.REVES, avant?.faits ?? []), dire: h.dire, reentendre: redire })
  h.taire()
  if (!x) { if (avant) await h.bulle(avant.mot); await dire(T.PLUS_TARD); return false }
  const faits = [...new Set([...(avant?.faits ?? []), x.mot])]
  annexes.noter(JEU, { mot: x.mot, jour: h.jour, faits: faits.length >= T.REVES.length ? [x.mot] : faits })
  await h.bulle(x.mot)
  await dire(T.IL_REVE)
  await dire(T.REVEIL)
  await h.reveiller(true)
  await dire(T.RACONTE[x.mot])
  await dire(T.DE_TRAVERS)
  await dire(T.RENDORT)
  await h.reveiller(false)
  await gagnerTimbre(JEU, h.dire)
  return true
}
