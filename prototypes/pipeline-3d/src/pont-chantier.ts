// Au pont, le chantier à trois (Jérémie, 23/12) : le barrage bas, puis le pont des piétons, morceau par morceau.
import { Vector3, type Object3D } from 'three'
import { leave, step, waiting } from '../../../src/adventure/noyau/actions'
import type { Geste } from '../../../src/adventure/noyau/gestes'
import { CHANTIER_A_TROIS } from '../../../src/adventure/histoire/chantier'
import { ChantierATrois } from './chantier-a-trois'
import { ecrire } from './lire'
import { Personnage } from './personnage'
import { EAU, hauteur } from './riviere-relief'
import type { Objet } from './tableau'
import type { Cle, PagePont } from './pont-page'

export function monterChantiers(page: PagePont) {
  /** Les voisins sont d'accord et tout n'est pas construit (une partie reprise au milieu y revient toute seule). */
  const chantierEnCours = () => page.voie() === 'partagee' && page.etat.faits['pont.etat'] !== 'repare'
  const outilsATrois = (TT: { get(id: string): Objet }, eau: () => number, solDe: (x: number, z: number) => number, chef: 'firmin' | 'augustin') => ({
    meuble: (id: string) => TT.get(id), sol: solDe, eau, pendant: page.pendant, nager: page.nager, tourner: page.tourner,
    fond: (b: Personnage, f: 'nager' | 'pousser') => { const id = b === page.B('brindille') ? 'brindille' : 'copeau'; if (f === 'pousser') page.fonds.set(id, f); else page.fonds.delete(id) },
    hisse: () => { void page.gens.get('firmin')!.vie.jouer('diriger'); if (chef === 'augustin') void page.gens.get('augustin')!.vie.jouer('pencher') },
    brindille: page.B('brindille'), copeau: page.B('copeau'),
  })
  const CHANTIERS: Record<string, ChantierATrois> = {
    'riviere.hutte': new ChantierATrois('riviere.hutte', outilsATrois({ get: page.HM }, () => page.HU.barrage.niveauAval, page.HU.sol, 'firmin')),
    'riviere.rive-ouest': new ChantierATrois('riviere.rive-ouest', outilsATrois({ get: page.M }, () => EAU, hauteur, 'augustin')),
  }
  /** Où chacun se tient pendant qu'on construit. */
  async function auChantier(lieu: Cle): Promise<void> {
    if (lieu === 'riviere.hutte') {
      await page.changerDeLieu(lieu, 'h-trois', [-4.95, 1.75, 1.9], [], [['firmin', page.FIRMIN_H.x, page.FIRMIN_H.z, 0.6], ['augustin', -4.6, -1.0, 1.2]])
      for (const [id, p] of Object.entries(page.AIDES)) page.amener(id, lieu, p.clone().setY(page.HU.barrage.niveauAval), 0, true)
      page.planHutte.racine.visible = true
      return
    }
    const eau = (x: number, z: number) => new Vector3(x, EAU, z)
    await page.fondu(1)
    page.ambiance(lieu)
    page.amener('brindille', lieu, eau(-2.7, 3.4), 2.6, true)
    page.amener('copeau', lieu, eau(2.6, 3.4), -2.7, true)
    page.amener('firmin', lieu, eau(-3.2, 2.0), 2.2, true)
    page.amener('augustin', lieu, page.PLACES.augustinPoutre.clone(), 0.1)
    page.amener('plume', lieu, page.PLACES.plumeAttente.clone(), 0.3)
    page.M('plan-ouest').racine.visible = true
    page.etatDuPont()
    page.cam.poser(page.VUES.trois)
    await page.fondu(0)
  }
  async function chantierATrois(): Promise<void> {
    for (const id of ['augustin', 'firmin']) page.humeurs.set(id, { content: 1 })
    for (const P of CHANTIER_A_TROIS) {
      const reste = P.etapes.map((e) => e.bon).filter((id) => !page.joue(`chantier.${id}`))
      if (!reste.length) continue
      const lieu = P.lieu as Cle, C = CHANTIERS[lieu], vue = lieu === 'riviere.hutte' ? 'h-trois' : 'trois'
      const plan = page.PLAN_DU_CHANTIER(P.defi)
      // Le même papier porte le nouveau plan, à la place de l'ancien.
      const vieux: Object3D[] = []
      plan.objet.racine.traverse((x) => { if (x.userData.ecrit) vieux.push(x) })
      for (const x of vieux) x.removeFromParent()
      ecrire(page.R.renderer, plan.objet, plan.nom, plan.texte, plan.style, 5)
      C.disposer(true, P.etapes.map((e) => e.bon).filter((id) => !reste.includes(id)))
      await auChantier(lieu)
      if (page.etat.lieu !== lieu) page.passer(lieu)
      // Rien ne se dit du morceau à prendre : le plan le dit, et l'enfant le lit (il se relit quand on veut).
      if (!page.joue(P.plan)) { page.jouer(P.plan); await page.derouler() }
      page.montrerRelire(plan)
      // Tout s'éclaire une fois, d'un coup : on voit ce qui se touche, pas ce qu'il faut prendre.
      page.nav.toutEclairer(4)
      while (reste.length) {
        page.garderIci('rive')
        void page.voir(vue, 1.0)
        const id = (await page.attendreToucher(C.restants().map((x) => ({ vers: `piece:${x}`, objets: [`piece.${x}`] })))).vers.slice(6)
        page.jouer(`chantier.${reste[0]}`)
        const o = (waiting(page.H, page.etat, page.ctx)!.pas as Geste).issues.find((x) => x.id === id)!
        page.noter(`touché : le morceau « ${id} » → ${o.aide ? 'aide' : 'juste'}`)
        page.etat = step(page.H, page.etat, page.ctx, id)
        if (o.aide) {
          await C.refuser(id)
          // On renvoie au texte : le bouton du plan s'allume pendant qu'on le dit, et un peu après.
          page.papierARelire.allumer()
          const aide = page.aides.erreur(P.defi, o.dit!)
          await page.dire(aide.qui, aide.texte, true, 'non')
          if (aide.relire) await page.lireDePres(plan)
          void page.attendre(3).then(() => page.papierARelire.eteindre())
          if (page.etat.enCours) page.etat = leave(page.H, page.etat, page.ctx)
          continue
        }
        page.aides.reussi(P.defi)
        reste.shift()
        if (!reste.length) page.montrerRelire(null)
        await C.poser(id, () => { page.etatDuPont(); if (lieu === 'riviere.hutte') page.voirBarrage() })
        page.jouerTous(['firmin', 'augustin', 'plume'], 'joie')
        await page.attendre(0.6)
        await page.derouler()
      }
      C.disposer(false)
      ;(lieu === 'riviere.hutte' ? page.planHutte : page.M('plan-ouest')).racine.visible = false
      await page.attendre(0.8)
    }
    page.etatDuPont()
    await traverserLesPietons()
  }
  /** « Passe la première ! » : Plume traverse le pont des piétons (pas de train : les rails pendent toujours). */
  async function traverserLesPietons(): Promise<void> {
    void page.voir('traverse', 2.4)
    await page.sautiller(page.plume, page.MILIEU_DU_PASSAGE(), 0.4)
    void page.gens.get('plume')!.vie.jouer('joie')
    page.jouerTous(page.ENFANTS.filter((id) => page.ICI(page.B(id))), 'applaudir')
    await page.attendre(2)
  }

  return { CHANTIERS, chantierATrois, chantierEnCours }
}
