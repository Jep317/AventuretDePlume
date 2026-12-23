// L'entrée « le matin après la tempête » de la page du pont (pont.html#apres-tempete, lot TJ-R) : la page fabrique
// elle-même, par le moteur, une partie qui y mène, comme le test du moteur (src/adventure/histoire/tempete.test.ts) :
// la découverte du pont, puis (avec le vieux plan) le grenier recollé, puis les grottes avec Mamie jusqu'à la rive est
// (la dispute reste ouverte : voie « aucune ») ; le soir, le baromètre ; la nuit, Augustin, Firmin et les castors posés
// à la rivière, la veille de Plume à la rivière ; puis on dort : le matin, sur la place du village.
// Rien n'est posé à la main dans l'état : tout passe par begin / step / play. Les grottes sont de la tranche 3 : on
// fabrique la partie avec l'histoire ENTIÈRE ; la page continue ensuite avec sa tranche (l'état reste valable).
import { begin, listActions, play, step, waiting } from '../../../src/adventure/noyau/actions'
import { CHANTIER_A_TROIS, CRANS_DU_CHANTIER } from '../../../src/adventure/histoire/chantier'
import { issueAt, type Geste } from '../../../src/adventure/noyau/gestes'
import type { Contexte, Etat, Histoire } from '../../../src/adventure/noyau/types'

export function apresLaTempete(h: Histoire, ctx: Contexte, depart: Etat, avecPlan: boolean, morceaux: Record<string, string>): Etat {
  let e = depart
  /** Dérouler jusqu'au prochain geste ou choix (comme le test du moteur). */
  const jusqua = () => { while (waiting(h, e, ctx) && !['geste', 'choix'].includes(waiting(h, e, ctx)!.pas.t)) e = step(h, e, ctx) }
  const jouer = (m: string) => {
    const a = listActions(h, e, ctx).find((x) => x.type === 'jouer' && x.moment === m)
    if (!a) throw new Error(`après la tempête : le moteur ne propose pas « ${m} »`)
    e = begin(h, e, ctx, a)
    jusqua()
  }
  const aller = (...vers: string[]) => { for (const v of vers) { e = begin(h, e, ctx, { type: 'aller', vers: v }); jusqua() } }
  const geste = (issue: string) => { e = step(h, e, ctx, issue); jusqua() }

  if (e.lieu !== 'riviere.rive-ouest') aller(...(e.lieu === 'village.place' ? [] : ['village.place']), 'riviere.rive-ouest')
  if (avecPlan) {
    // Le grenier d'abord : les six morceaux recollés, le plan donne la passe (aucune voie encore).
    aller('riviere.grenier')
    jouer('au-grenier')
    for (const [morceau, debut] of Object.entries(morceaux)) {
      jouer(`recoller.${morceau.slice(8)}`)
      geste(issueAt(h, waiting(h, e, ctx)!.pas as Geste, debut))
    }
    aller('riviere.rive-ouest')
  }
  // Par les grottes, avec Mamie : la rive est sans prendre parti.
  aller('grottes.entree'); jouer('entree-des-grottes'); geste('trois')
  aller('grottes.galerie'); jouer('la-galerie'); geste('sortie')
  if (e.lieu !== 'riviere.rive-est') aller('riviere.rive-est')
  // Le soir, le baromètre : l'alerte ramène Plume à la poste.
  while (e.moment !== 'soir') { e = play(h, e, ctx, { type: 'attendre', jusqua: 'soir' }); jusqua() }
  jouer('le-barometre'); geste('tempete'); geste('envoyee'); geste('ondine')
  // La nuit : les deux voisins à la rivière ; Plume y va veiller avec eux.
  for (const aide of ['augustin', 'firmin']) { jouer(`placer.${aide}`); geste('riviere') }
  jouer('partir-en-veille'); geste('riviere')
  jouer('veille.riviere'); geste('fait')
  if (!e.faits['tempete.passee']) e = play(h, e, ctx, { type: 'dormir' })
  jusqua()
  if (e.lieu !== 'village.place') aller('village.place')
  if (!e.faits['tempete.voisins-ensemble']) throw new Error('après la tempête : Augustin et Firmin n’ont pas travaillé ensemble')
  return e
}

/** Le chantier à trois joué d'un trait, tous les bons morceaux dans l'ordre (`jusqu` : combien au plus). */
export function construireATrois(h: Histoire, ctx: Contexte, depart: Etat, jusqu = CRANS_DU_CHANTIER): Etat {
  let e = depart, poses = 0
  const jusqua = () => { while (waiting(h, e, ctx) && !['geste', 'choix'].includes(waiting(h, e, ctx)!.pas.t)) e = step(h, e, ctx) }
  const jouer = (moment: string) => { e = begin(h, e, ctx, { type: 'jouer', moment, branches: [] }); jusqua() }
  for (const P of CHANTIER_A_TROIS) {
    if (poses >= jusqu) break
    if (e.lieu !== P.lieu) { e = begin(h, e, ctx, { type: 'aller', vers: P.lieu }); jusqua() }
    jouer(P.plan)
    for (const { bon } of P.etapes) if (poses < jusqu) { jouer(`chantier.${bon}`); e = step(h, e, ctx, bon); jusqua(); poses++ }
  }
  return e
}

/** `#firmin` (essai) : depuis le matin d'après la tempête, le vieux plan en main, la passe proposée aux deux voisins : ils
 *  sont réconciliés, Plume est sur la rive ouest. `crans` : le chantier à trois arrêté là (sans lui : tout est construit). */
export function reconcilier(h: Histoire, ctx: Contexte, depart: Etat, crans?: number): Etat {
  let e = depart
  const jusqua = () => { while (waiting(h, e, ctx) && !['geste', 'choix'].includes(waiting(h, e, ctx)!.pas.t)) e = step(h, e, ctx) }
  if (e.lieu !== 'riviere.rive-ouest') { e = begin(h, e, ctx, { type: 'aller', vers: 'riviere.rive-ouest' }); jusqua() }
  const a = listActions(h, e, ctx).find((x) => x.type === 'jouer' && x.moment === 'proposer-la-passe')
  if (!a) throw new Error('réconcilier : le moteur ne propose pas la passe')
  e = begin(h, e, ctx, a); jusqua()
  e = step(h, e, ctx, 'une-passe'); jusqua()
  e = construireATrois(h, ctx, e, crans)
  if (!e.faits['voisins.reconcilies']) throw new Error('réconcilier : les voisins ne le sont pas')
  return e
}
