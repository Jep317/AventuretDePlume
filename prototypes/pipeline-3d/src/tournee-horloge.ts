// Dans la tournée, à la poste : l'horloge à oiseau et sa chambre, le passage de Rubis (horloge-chambre.ts).
import { montrerBoutons } from './boutons'
import { $, params } from './page'
import { gagnerSouvenir } from './passages'
import { HORLOGE } from './passages.textes'
import { choisirEnLisant, veutOuvrir } from './passage-jeu'
import { BONNE_CLE } from './horloge-chambre'
import { aLeSouvenir, saitOuvrir } from './passages'
import { Vector3 } from 'three'
import { jalonner } from './navigation'
import { jouerSon } from './farces'
import type { PageTournee } from './tournee-page'

export function monterHorloge(page: PageTournee) {
  const VUE_HORLOGE = [1.2, 1.3, 0.9, -0.15, 1.0, -1.0, 56], DEVANT_HORLOGE = new Vector3(0.56, 0, -0.18)          // plus près, ses ailes entraient dans le comptoir (Jérémie, 24/12)
  /** On en parle une fois par partie, à la fin du tri, juste avant que Margot arrive (`temps`) ; ensuite, on touche l'horloge quand on veut. */
  const horlogeAPresenter = () => page.etat.lieu === 'village.poste' && !!page.decor?.gens.has('barnabe') && !page.ditsArrivee.has('passage.horloge')
  /** Margot met une seconde et demie à entrer : elle part quand il reste ce temps à dire, et parle aussitôt après. */
  const SUR_LES_DERNIERS_MOTS = 1.2
  /** `coupee` : quelqu'un arrive sur les derniers mots (Margot). On rend la main pendant la dernière réplique, sans revenir
   *  au plan large ; ce qui est rendu est tenu quand elle est finie. */
  async function lHorloge(n: number, coupee = false): Promise<{ dite: Promise<void> }> {
    const premiere = !page.ditsArrivee.has('passage.horloge'), d = page.decor!, T = HORLOGE, dis = (x: { qui: string; texte: string }) => page.dire(n, x.qui, x.texte)
    let dite: Promise<void> = Promise.resolve()
    const finir = async (x: { qui: string; texte: string }): Promise<void> => {
      if (!coupee) return dis(x)
      let fini = false
      dite = page.suspendre(dis(x)).then(() => { fini = true })
      do { await page.attendre(0.05); page.encore(n) } while (!fini && !(page.voix.ligne?.texte === x.texte && page.voix.reste < SUR_LES_DERNIERS_MOTS))
    }
    page.ditsArrivee.add('passage.horloge')
    const vers = d.T.meubles.get('coucou')!.racine.getWorldPosition(new Vector3())
    void page.cam.aller(VUE_HORLOGE, 1.4)
    await page.sautiller(jalonner([page.plume.racine.position.clone().setY(0), DEVANT_HORLOGE], 0.36))
    page.encore(n)
    page.lacet = Math.atan2(vers.x - DEVANT_HORLOGE.x, vers.z - DEVANT_HORLOGE.z) + 0.85      // de profil pour nous, les yeux vers l'oiseau
    d.farces.jouer('coucou')                                  // l'oiseau sort, sans un chant
    if (!saitOuvrir('horloge')) {
      if (premiere) await dis(T.vu)
      await finir(T.attend)
      page.noter('l’horloge reste muette')
    } else if (aLeSouvenir()) {
      await chanterADeux(n)
      await finir(T.encore)
    } else {
      if (premiere) await dis(T.vu)
      await dis(T.demande)
      const oui = await veutOuvrir(page.pagePassage(n), { objets: ['coucou'], faire: 'Chanter ma chanson', continuer: 'Plus tard', relance: T.relance })
      page.encore(n)
      if (oui) await laChambre(n)
      else { page.noter('l’horloge : plus tard'); await finir(T.plusTard) }
    }
    if (!coupee) await page.revenirEnVue(n)
    return { dite }
  }
  /** Rubis chante, l'oiseau sort et répond. */
  async function chanterADeux(n: number): Promise<void> {
    const c = page.chambre!
    page.regardChant = c.porte()
    page.chante = page.horloge
    if (!params.has('muet')) jouerSon('chanson')
    void page.viePlume.jouer('balancer')
    c.chanter(page.tete(page.plume), c.porte(), 2.8)
    await page.attendre(2.9)
    page.encore(n)
    page.chante = null
    page.decor!.farces.jouer('coucou')
    if (!params.has('muet')) jouerSon('chanson')
    c.chanter(c.porte(), page.tete(page.plume), 2.8)
  }
  async function laChambre(n: number): Promise<void> {
    const c = page.chambre!, T = HORLOGE, dis = (x: { qui: string; texte: string }) => page.dire(n, x.qui, x.texte)
    await dis(T.pret)
    await chanterADeux(n)
    void page.decor!.gens.get('barnabe')?.vie.jouer('joie', 0.5)
    await dis(T.repond)
    await page.attendre(0.9)                                        // l'oiseau rentre chez lui
    page.encore(n)
    page.noter('la petite porte de l’horloge s’ouvre')
    c.ouvrir(true)
    if (!params.has('muet')) jouerSon('grince')
    page.cam.figee = true
    try {
      await page.attendre(0.5)
      const chezLui = () => page.cam.aller(c.vue, 1.6, { brute: true })
      void chezLui()
      await dis(T.porte)
      await dis(T.mots)
      const lire = async () => {
        $('#ecrit').textContent = page.MOTS_HORLOGE
        $('#ecrit').hidden = false
        const boite = $('#lecture-pres'), boutons = boite.querySelector<HTMLElement>('.boutons')!
        boite.className = 'lecture-pres papier imprimerie'
        boutons.style.display = 'none'
        boite.hidden = false
        try {
          while ((await montrerBoutons([{ id: 'ensemble', texte: 'Lire avec Plume' }, { id: 'lu', texte: 'J’ai lu' }])) === 'ensemble') { page.voix.couper(); void page.voix.dire('plume', page.MOTS_HORLOGE, { lireEnsemble: true }) }
          page.voix.couper()
          page.encore(n)
          page.noter('l’enfant a lu les mots de l’horloge')
        } finally { boite.hidden = true; boutons.style.display = '' }
      }
      await lire()
      await dis(T.consigne)
      await choisirEnLisant(page.pagePassage(n), { objets: c.cles.map((id) => ({ id, objet: `cle.${id}#tout` })), bon: BONNE_CLE, lire, relis: T.relis, relance: T.relanceCles, bouton: '📜 Les mots' })
      page.encore(n)
      if (!params.has('muet')) jouerSon('scintille')
      void page.cam.aller(VUE_HORLOGE, 1.1)
      c.donner(BONNE_CLE, page.tete(page.plume).setY(page.plume.racine.position.y + 0.5).add(new Vector3(0, 0, 0.1)))
      await page.attendre(1.5)
      page.encore(n)
      void page.viePlume.jouer('joie')
      await dis(T.trouve)
      await gagnerSouvenir(Object.assign((qui: string, texte: string) => page.direAnnexe(n, qui, texte), { couper: () => page.voix.couper() }))
      page.encore(n)
      page.noter('le souvenir est rapporté')
    } finally { page.cam.figee = false; c.ouvrir(false); page.regardChant = null }
  }

  return { lHorloge, horlogeAPresenter }
}
