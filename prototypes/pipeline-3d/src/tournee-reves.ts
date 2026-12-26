// Dans la tournée, rue de Mirabou : Lucien dort, on souffle un rêve (jeu annexe 19 ; reves.ts).
import { SANS_ANNEXES } from './annexes'
import { params } from './page'
import { dernierReve, jouerReves } from './reves'
import { BulleReve } from './reves-bulle'
import { Vector3 } from 'three'
import { jouerSon } from './farces'
import { COURRIER, type PageTournee } from './tournee-page'

export function monterReves(page: PageTournee) {

  // ─── Les rêves de Lucien (jeu annexe 19) ─────────────────────────────────────────────────────────────────────────
  const bulleReve = new BulleReve()
  function endormir(oui: boolean): void {
    const g = page.decors.get('rue')?.gens.get('lucien')
    page.lucienDort = oui && !!g
    g?.vie.tenir('somnoler', oui ? 1 : 0, oui ? 1.4 : 0.25)
    if (oui) page.humeurs.set('lucien', { endormi: 1 }); else page.humeurs.delete('lucien')
  }
  /** Dans la rue, Lucien dort, et son dernier rêve est encore là. */
  function majReves(): void {
    const rue = page.decors.get('rue'), r = dernierReve()
    if (!rue?.gens.has('lucien') || COURRIER || !page.lettresDeLaRue()) { if (page.lucienDort) { page.lucienDort = false; page.humeurs.delete('lucien') } bulleReve.groupe.removeFromParent(); return }
    if (!SANS_ANNEXES || r) endormir(true)
    rue.groupe.add(bulleReve.groupe)
    bulleReve.taille = 0.8
    if (r) bulleReve.montrer(r.mot, true)
    else bulleReve.fermer()
  }
  async function soufflerUnReve(n: number): Promise<void> {
    const lucie = page.decor!.gens.get('lucie')!, lucien = page.decor!.gens.get('lucien')!, chez = lucie.b.racine.position.clone(), l0 = lucie.b.racine.rotation.y
    let la = false
    page.retourLucie = () => { lucie.b.racine.position.copy(chez); lucie.b.racine.rotation.y = l0; page.retourLucie = null }
    const fait = await page.suspendre(jouerReves({
      dire: page.parole(n), taire: () => page.voix.couper(), jour: page.etat.jour,
      approcher: () => page.suspendre(page.approcherDe(n, 'lucie')),
      // Lucien habite à l'autre bout de la rue : on y va dans un fondu, et Lucie avec nous.
      rejoindre: () => page.suspendre((async () => {
        await page.fondu(1)
        page.encore(n)
        endormir(true)
        const v = page.tete(lucien.b), o = lucie.b.racine
        o.position.set(v.x + 0.78, 0, v.z + 0.62)
        o.rotation.y = -0.75
        page.poserPlume(new Vector3(v.x - 0.8, 0, v.z + 0.85), 1.9)
        page.presX = null
        page.cam.poser([v.x + 0.2, 1.2, v.z + 3.15, v.x + 0.12, 0.92, v.z])
        la = true
        await page.fondu(0)
        page.encore(n)
      })()),
      bulle: async (mot) => { bulleReve.taille = 1; bulleReve.montrer(mot); if (mot && !params.has('muet')) jouerSon('scintille'); await page.suspendre(page.attendre(mot ? 1.1 : 0.7).then(() => page.encore(n))) },
      reveiller: async (oui) => { endormir(!oui); const g = page.decor?.gens.get('lucien'); if (oui) { page.humeurs.set('lucien', { surpris: 0.7 }); void g?.vie.jouer('sursauter') } await page.suspendre(page.attendre(oui ? 0.8 : 1).then(() => page.encore(n))) },
    }))
    page.encore(n)
    page.noter(fait ? 'Lucien a rêvé' : 'le rêve : une autre fois')
    if (la) {
      await page.fondu(1)
      page.encore(n)
      page.retourLucie?.()
      majReves()
      page.poserPlume(new Vector3(page.ici.plume[0], 0, page.ici.plume[1]), page.ici.plume[2])
      page.cam.poser(page.ici.vue)
      await page.fondu(0)
      page.encore(n)
    }
    await page.revenirEnVue(n)
  }

  return { soufflerUnReve, majReves, bulleReve }
}
