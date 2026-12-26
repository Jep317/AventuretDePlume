// Au pont : traverser sur le dos de Firmin (Jérémie, 22/12), seulement une fois les voisins réconciliés (dos-firmin.ts).
import { Vector3 } from 'three'
import { PAROLES_FIRMIN } from '../../../src/adventure/histoire/pont'
import { jouerSon } from './farces'
import { DosDeFirmin, DUREE as DUREE_DOS, PLONGEON, type Bord } from './dos-firmin'
import { hauteur, niveau } from './riviere-relief'
import type { PagePont } from './pont-page'

export function monterFirmin(page: PagePont) {

  // ─── Traverser sur le dos de Firmin (22/12, demande de Jérémie) : seulement une fois les voisins réconciliés ────────
  // Pour le plaisir (src/dos-firmin.ts) : Firmin attend au bord, Plume saute sur son dos, il nage en arc en aval du pont, et
  // plonge une fois pour rire. Dans les deux sens, autant de fois qu'on veut ; le pont reste là pour qui préfère marcher.
  const dosFirmin = new DosDeFirmin(page.firmin, page.plume, niveau, page.M('poisson').racine.clone())
  page.ouest.add(dosFirmin.groupe)
  const firminPorte = () => !!page.etat.faits['voisins.reconcilies']
  page.cam.surPrise = () => { page.suivi = null }      // l'adulte prend la main : la caméra ne suit plus
  /** Du sentier jusqu'au bord de l'eau, à pied sur la pente de la berge (le sol des lieux est plat au-dessus d'elle). */
  const PENTE: Record<Bord, [number, number][]> = { ouest: [[-7.3, 1.5], [-7.55, 2.6], [-7.0, 4.9], [-6.1, 5.7], [-5.1, 6.0], [-4.3, 5.8]], est: [[6.3, 2.2], [5.8, 4.0], [4.95, 5.1], [4.25, 5.4]] }
  const surPente = (l: [number, number][]) => l.map(([x, z]) => new Vector3(x, hauteur(x, z), z))
  const deFirmin = (cle: keyof typeof PAROLES_FIRMIN) => page.dire(PAROLES_FIRMIN[cle].qui, PAROLES_FIRMIN[cle].texte)
  /** Firmin vient attendre au bord où est Plume. */
  async function firminAuBord(bord: Bord, d = 2.2): Promise<void> {
    const q = dosFirmin.quai(bord)
    if (page.firmin.racine.position.distanceTo(q) > 0.05) await page.nager(page.firmin, q, d)
    page.lacets.set(page.firmin, dosFirmin.cap(bord))
  }
  async function surLeDosDeFirmin(): Promise<void> {
    const bord: Bord = page.plume.racine.position.x > 0 ? 'est' : 'ouest', autre: Bord = bord === 'est' ? 'ouest' : 'est'
    const premiere = page.traverseesFirmin++ === 0
    page.noter(`sur le dos de Firmin : de la rive ${bord} à la rive ${autre}`)
    page.gens.get('firmin')!.vie.tenir('bouder', 0)
    page.humeurs.set('firmin', { content: 1 })
    void page.voir(bord === 'ouest' ? 'dos-ouest' : 'dos-est', 1.6)
    await Promise.all([firminAuBord(bord), page.sautiller(page.plume, surPente(PENTE[bord]), 0.4)])
    page.tourner(page.plume, page.firmin.racine.position)
    if (premiere) { await deFirmin('promets'); await deFirmin('jamais') } else await deFirmin('encoreUnTour')
    await page.sautiller(page.plume, [dosFirmin.dos()], 2)
    dosFirmin.partir(bord)
    jouerSon('ploc')
    page.suivi = { depuis: page.cam.vue(), t: 0 }
    // Jusqu'au milieu ; un poisson saute devant eux, Firmin en profite.
    const jusqua = (de: number, a: number, d: number) => page.pendant(d, (k) => (dosFirmin.u = de + (a - de) * k))
    const adoucir = (de: number, a: number, d: number, bout: 'debut' | 'fin') => page.pendant(d, (k) => (dosFirmin.u = de + (a - de) * (bout === 'debut' ? k * k : 1 - (1 - k) ** 2)))
    await adoucir(0, 0.08, DUREE_DOS * 0.16, 'debut')
    await jusqua(0.08, PLONGEON - 0.08, DUREE_DOS * (PLONGEON - 0.16))
    dosFirmin.poissonSaute()
    jouerSon('ploc')
    await Promise.all([adoucir(PLONGEON - 0.08, PLONGEON, DUREE_DOS * 0.16, 'fin'), deFirmin('poisson')])
    // Le plongeon : la queue claque, il disparaît ; Plume, assise sur l'eau, tourne doucement et l'appelle.
    void page.gens.get('firmin')!.vie.jouer('plonger')
    await page.attendre(0.45)
    jouerSon('plouf')
    page.humeurs.set('plume', { surpris: 1 })
    void page.gens.get('plume')!.vie.jouer('sursauter', 0.6)
    await page.pendant(0.9, (k) => dosFirmin.plonger(k))
    await page.attendre(0.7)
    await deFirmin('appelle')
    jouerSon('plouf')
    await page.pendant(1.1, (k) => dosFirmin.remonter(k))
    jouerSon('scintille')
    page.humeurs.set('plume', { content: 1 })
    void page.gens.get('plume')!.vie.jouer('battre')
    page.jouerTous(page.ENFANTS.filter((id) => page.ICI(page.B(id))), 'applaudir')      // sur le pont, les enfants ont tout vu
    await deFirmin('coucou')
    void page.gens.get('plume')!.vie.jouer('joie', 0.7)
    await deFirmin('rit')
    await adoucir(PLONGEON, PLONGEON + 0.08, DUREE_DOS * 0.16, 'debut')
    await jusqua(PLONGEON + 0.08, 0.92, DUREE_DOS * (0.84 - PLONGEON))
    await adoucir(0.92, 1, DUREE_DOS * 0.16, 'fin')
    await deFirmin('terminus')
    page.suivi = null
    dosFirmin.arriver()
    void page.voir(autre === 'ouest' ? 'dos-ouest' : 'dos-est', 1.4)
    await page.sautiller(page.plume, surPente([...PENTE[autre]].reverse()), 0.4)
    page.humeurs.delete('plume')
    if (autre === 'est') await page.sautiller(page.plume, [page.auSol(6.6, 0.95)], 0.4)
    else await page.sautiller(page.plume, [page.auSol(...page.CARREFOUR)], 0.4)
    dosFirmin.ranger()
    page.aLEst = autre === 'est'
  }

  return { firminPorte, firminAuBord, deFirmin, surLeDosDeFirmin, dosFirmin }
}
