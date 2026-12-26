// Dans la tournée, au quai : les bouteilles à la mer (jeu annexe 10 ; bouteilles.ts).
import { disponible, SANS_ANNEXES } from './annexes'
import { params } from './page'
import { JEU as BOUTEILLES, EN_MER, jouerBouteilles, lues as lettresLues, resteUneLettre } from './bouteilles'
import { jouerSon } from './farces'
import { APRES, COURRIER, type PageTournee } from './tournee-page'

export function monterBouteilles(page: PageTournee) {
  const bouteillesOuvertes = () => !COURRIER && !APRES && page.etat.lieu === 'port.bout-du-quai' && !page.etat.enCours && !page.auMatin && !page.auDodo() && !!page.etat.joues['remettre.l8'] && disponible(BOUTEILLES)
  const bouteilleLa = () => !!page.bouteilles?.aLEau && bouteillesOuvertes()
  /** À chaque visite, une bouteille de plus flotte près du quai, jusqu'à la dernière lettre. */
  function installerBouteille(): void {
    if (page.etat.lieu !== 'port.bout-du-quai') return
    page.bouteilles?.montrer(lettresLues(), !SANS_ANNEXES && !COURRIER && !APRES && resteUneLettre() && disponible(BOUTEILLES))
    page.bouteilleVue = !lettresLues()
  }
  async function repecherLaBouteille(n: number): Promise<void> {
    const b = page.bouteilles!, { eau, pose } = b.o
    const fait = await page.suspendre(jouerBouteilles({
      dire: Object.assign((qui: string, texte: string) => page.direAnnexe(n, qui, texte), { couper: () => page.voix.couper() }),
      taire: () => page.voix.couper(),
      lireEnsemble: (texte) => { page.voix.couper(); void page.voix.dire('plume', texte, { lireEnsemble: true }) },
      approcher: () => page.suspendre(page.versLeCapitaine()),
      repecher: () => page.suspendre((async () => {
        b.aLEau = false
        page.lacet = Math.atan2(eau.x - page.plume.racine.position.x, eau.z - page.plume.racine.position.z)
        if (!params.has('muet')) jouerSon('plouf')
        void page.volants.animer(0.8, (u) => b.flotte.rotation.set(0, u * 6.28, 1.05 * (1 - u)))
        await page.volants.voler(b.flotte, pose, 1.1, 0.7, 1.35)
        page.encore(n)
        page.noter('la bouteille est repêchée')
        void page.feter('joie', 0.6)
        const v = page.tete(page.decor!.gens.get('capitaine')!.b)
        page.lacet = Math.atan2(v.x - page.plume.racine.position.x, v.z - page.plume.racine.position.z)
      })()),
      ranger: (lue) => page.suspendre((async () => {
        await page.volants.voler(b.flotte, lue ? b.placeDe(lettresLues() - 1) : eau, 0.9, 0.35, lue ? 1 : EN_MER)
        page.encore(n)
        if (!lue && !params.has('muet')) jouerSon('ploc')
        b.montrer(lettresLues(), !lue)
        page.noter(lue ? `bouteilles au pied du banc : ${lettresLues()}` : 'la bouteille attend dans l’eau')
      })()),
    }))
    page.bouteilleVue = true
    page.encore(n)
    page.noter(fait ? 'une lettre du vieil ami est lue' : 'la bouteille : une autre fois')
    await page.revenirEnVue(n)
  }

  return { bouteilleLa, repecherLaBouteille, installerBouteille }
}
