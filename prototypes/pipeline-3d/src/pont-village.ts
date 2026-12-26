// Au pont, quand on rentre au village : le soir, la nuit de tempête, la boulangerie le lendemain, et les étiquettes du plan sur la rive.
import { BoxGeometry, CylinderGeometry, Group, Mesh, MeshStandardMaterial, Vector3 } from 'three'
import { play } from '../../../src/adventure/noyau/actions'
import { ENCHAINE, signalerFin } from './enchaine'
import { $ } from './page'
import { souvenirs } from './souvenirs'
import { plaque } from './etiquette'
import { POLICES } from './lire'
import type { PagePont } from './pont-page'

export function monterVillage(page: PagePont) {

  // ─── Le village (le soir, la nuit, la boulangerie le lendemain), le plan d'Augustin (T4), la réconciliation (T5) ────
  /** Le chemin du village : la journée s'achève ; Plume dort au village ; le lendemain matin elle passe devant la
   * boulangerie (Rosalie, sans farine si le moulin ralentit), puis revient au pont. */
  async function auVillage(): Promise<void> {
    // En promenade, le village est à côté, dans sa page (jouer.ts) ; ni nuit, ni lendemain.
    if (page.PROMENADE && ENCHAINE) { await page.fondu(1); signalerFin({ vers: 'village' }); return new Promise<void>(() => {}) }
    while (page.etat.moment !== 'soir') page.etat = play(page.H, page.etat, page.ctx, { type: 'attendre', jusqua: page.etat.moment === 'matin' ? 'apres-midi' : 'soir' })
    // TJ-R : après la halte, le soir, Margot annonce la tempête et le moteur ramène Plume à la poste (la nuit commence) :
    // cette page ne montre pas la nuit ; elle finit là, au lieu de dormir par-dessus la tempête.
    if (page.etat.faits['tempete.commencee'] && !page.etat.faits['tempete.passee']) return nuitDeTempete()
    page.passer(...(page.etat.lieu === 'riviere.rive-ouest' ? [] : ['riviere.rive-ouest']), 'village.place')
    page.etat = play(page.H, page.etat, page.ctx, { type: 'dormir' })
    page.noter(`(nuit) jour ${page.etat.jour}, ${page.etat.moment} ; roue : ${page.monde.roue}`)
    await page.changerDeLieu('village.boulangerie', 'b-large', [-1.4, 1.6, 0.6], ['Le soir, Plume rentre au village.', 'Le lendemain matin…'])
    page.B('rosalie').racine.visible = true
    await page.sautiller(page.plume, [page.auSol(-0.4, 0.95)], 0.35)
    page.tourner(page.plume, page.B('rosalie').racine.position)
    await page.arriver('village.boulangerie')
    await page.attendre(1.2)
    page.passer('village.place')
    await page.revenirAuPont(['Plume retourne au pont.'])
  }
  /** Le soir de la tempête annoncée : la page s'arrête (la nuit se joue à la poste, dans sa page). */
  async function nuitDeTempete(): Promise<void> {
    page.noter(`(soir) tempête annoncée ; Plume rentre à la poste (${page.etat.lieu})`)
    await page.fondu(1)
    await page.intertitre('Le soir, le vent se lève : une tempête arrive !')
    if (ENCHAINE) { souvenirs.retenir(page.H, page.DEPART, page.etat); return signalerFin() }
    $('#fin p').textContent = 'Une tempête arrive ! Plume rentre à la poste.'
    $('#fin').hidden = false
    await new Promise<void>(() => {})
  }
  /** Les trois étiquettes de la réconciliation : de petits écriteaux de bois, plantés devant la souche, en attachée.
   *  Deuxième usage au lot J1 (la passe, devant le tas de poutres) : le lieu, le premier écriteau, le pas, le regard. */
  const ETIQUETTES = ['un-trou', 'une-passe', 'un-mur']
  function planterEtiquettes(ou = { groupe: page.HU.groupe as Group, sol: page.HU.sol, en: [-5.85, -0.4] as [number, number], pas: [0.4, -0.05] as [number, number], regard: page.VUES['h-plan'] }): void {
    const mots = (page.ix.defis.get('vieux-plan')!.attendu as { parmi: string[] }).parmi
    const bois = new MeshStandardMaterial({ color: '#B98A5A', roughness: 0.85 })
    ETIQUETTES.forEach((id, k) => {
      if (!mots.includes(id)) throw new Error(`étiquette inconnue : ${id}`)
      page.ajouts[`etiquette.${id}`]?.removeFromParent()
      const g = new Group()
      const x = ou.en[0] + k * ou.pas[0], z = ou.en[1] + k * ou.pas[1]
      g.position.set(x, ou.sol(x, z), z)
      const pied = new Mesh(new CylinderGeometry(0.012, 0.014, 0.22, 8), bois)
      pied.position.y = 0.11
      const planchette = new Mesh(new BoxGeometry(0.3, 0.11, 0.016), bois)
      planchette.position.y = 0.26
      const ecrit = plaque(page.R.renderer, id.replace('-', ' '), POLICES.attachee, 0.27, 0.09, '#2B1A0E', null, 1, undefined, ETIQUETTES.map((x) => x.replace('-', ' ')))
      ecrit.position.set(0, 0.26, 0.0095)
      for (const m of [pied, planchette]) { m.castShadow = true; m.receiveShadow = true }
      g.add(pied, planchette, ecrit)
      g.lookAt(new Vector3(ou.regard[0], g.position.y, ou.regard[2]))
      ou.groupe.add(g)
      page.ajouts[`etiquette.${id}`] = g
    })
  }

  return { planterEtiquettes, ETIQUETTES, auVillage }
}
