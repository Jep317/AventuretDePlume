// Dans la tournée, après la tempête, quand les enfants d'Augustin sont là (lot JA7) : Barnabé doit rire (blagues.ts), et la marelle (marelle.ts).
import { $ } from './page'
import { jouerBlagues } from './blagues'
import { jouerMarelle } from './marelle'
import * as MARELLE_PLACE from './marelle-place'
import { Vector3 } from 'three'
import { jalonner } from './navigation'
import { APRES, type PageTournee } from './tournee-page'

export function monterEnfants(page: PageTournee) {

  // ─── Barnabé doit rire, et la marelle (jeux 11 et 20, lot JA7) : après la tempête, quand les enfants d'Augustin sont là ──
  const blaguesOuvertes = () => APRES && page.jeuxDeLaPoste() && !page.etat.enCours && !!page.decor?.gens.has('lino')
  const marelleOuverte = () => APRES && page.etat.lieu === 'village.place' && !page.etat.enCours && !!page.decor?.gens.has('lulu')
  const VUE_BLAGUES = [0.35, 1.15, 2.6, 0.5, 0.42, 0, 44], VUE_BARNABE = [0.3, 0.95, 1.5, -0.35, 0.6, -0.2, 42]
  async function jouerLesBlagues(n: number): Promise<void> {
    const d = page.decor!, vie = (id: string) => d.gens.get(id)?.vie
    $('#fin-tournee').hidden = true
    const fait = await page.suspendre(jouerBlagues({
      dire: Object.assign((qui: string, texte: string) => page.direAnnexe(n, qui, texte), { couper: () => page.voix.couper() }),
      taire: () => page.voix.couper(),
      lireEnsemble: (texte) => { page.voix.couper(); void page.voix.dire('plume', texte, { lireEnsemble: true }) },
      approcher: async () => {
        void page.cam.aller(VUE_BLAGUES, 1.4)
        await page.suspendre(page.sautiller(jalonner([page.plume.racine.position.clone().setY(0), page.PRES_ETAGERE], 0.36)))
        page.lacet = VERS_LINO
      },
      entrer: async (qui) => {
        void page.cam.aller(VUE_BLAGUES, 1.1)
        page.lacet = page.VERS_PORTE
        if (!page.inviter(qui, await page.decorDe('village.rue-de-mirabou'), d, page.SEUIL, -Math.PI / 2)) return
        page.rhabiller()
        await page.suspendre(page.faireMarcher(qui, [page.DEVANT_PORTE, page.A_L_ACCUEIL], -1.2))
      },
      rire: (qui) => {
        const v = vie(qui)
        if (qui === 'hector') return void v?.jouer('oui')
        void v?.jouer('joie').then(() => { if (qui === 'lucien') { page.humeurs.set('lucien', { endormi: 1 }); void v.jouer('somnoler') } })
        void vie('lino')?.jouer('rire')
      },
      sortir: async (qui) => {
        if (qui === 'lucien') page.humeurs.delete('lucien')
        await page.suspendre(page.faireMarcher(qui, [page.DEVANT_PORTE, page.SEUIL], Math.PI / 2))
        page.rentrer(qui)
      },
      barnabe: async (force) => {
        page.lacet = VERS_BARNABE
        const v = vie('barnabe')
        if (force === 3) {
          void page.cam.aller(VUE_BLAGUES, 0.6)          // tout le monde rit
          page.humeurs.set('barnabe', { content: 1 })
          void v?.jouer('joie')
          void vie('lino')?.jouer('applaudir')
          void page.viePlume.jouer('joie')
          return
        }
        void v?.jouer(force ? 'sursauter' : 'hmpf')
        await page.suspendre(page.cam.aller(VUE_BARNABE, 0.9))
      },
    }))
    page.encore(n)
    page.humeurs.delete('barnabe')
    page.noter(fait ? 'Barnabé a ri' : 'les blagues : une autre fois')
    await page.revenirEnVue(n)
  }
  const VERS_LINO = Math.atan2(page.LINO_ICI[0] - 0.45, page.LINO_ICI[1] - 0.3), VERS_BARNABE = -1.4
  async function jouerLaMarelle(n: number): Promise<void> {
    const m = page.craie!, vers = (k: number) => page.suspendre(page.sautiller([page.plume.racine.position.clone().setY(0), m.pas(k)]))
    const fait = await page.suspendre(jouerMarelle({
      dire: Object.assign((qui: string, texte: string) => page.direAnnexe(n, qui, texte), { couper: () => page.voix.couper() }),
      taire: () => page.voix.couper(),
      approcher: async () => { void page.cam.aller(MARELLE_PLACE.VUE, 1.4); void page.faireMarcher('lulu', [new Vector3(MARELLE_PLACE.LULU_JOUE[0], 0, MARELLE_PLACE.LULU_JOUE[1])], MARELLE_PLACE.LULU_JOUE[2]); await page.suspendre(page.sautiller(jalonner([page.plume.racine.position.clone().setY(0), m.pas(-2)], 0.45))); page.lacet = 0.9 },
      tracer: async (mots) => {
        if (page.plume.racine.position.distanceTo(m.pas(-2)) > 0.1) { await page.suspendre(page.sautiller(jalonner([page.plume.racine.position.clone().setY(0), m.pas(-2)], 0.45))) }
        m.tracer(mots)
        page.lacet = 0.5
        await page.suspendre(page.cam.aller(MARELLE_PLACE.VUE, 0.9, { brute: true }))
      },
      toucher: (l) => { const t = page.toucherZones(l.map((k) => (k < 0 ? 'marelle#ciel' : `marelle#${k}`))); return { choix: t.choix.then((v) => (v === null ? null : v === 'marelle#ciel' ? -1 : Number(v.slice(8)))), annuler: t.annuler } },
      sauter: async (k) => { void page.decor!.gens.get('lulu')?.vie.jouer('applaudir'); await vers(k); page.lacet = 0 },
      trembler: (k) => void page.volants.animer(0.6, (u) => m.fremir(k, u)),
      ecarter: (l) => m.ecarter(l),
      fete: () => { void page.viePlume.jouer('joie'); void page.decor!.gens.get('lulu')?.vie.jouer('joie') },
    }))
    page.encore(n)
    m.tracer(['', '', '', ''])
    page.noter(fait ? 'la marelle est sautée' : 'la marelle : une autre fois')
    // Elle est revenue avant qu'on puisse la toucher : ce qui se touche est mesuré là où elle se tient.
    await Promise.all([page.revenirEnVue(n), page.suspendre(page.faireMarcher('lulu', [new Vector3(MARELLE_PLACE.LULU[0], 0, MARELLE_PLACE.LULU[1])], MARELLE_PLACE.LULU[2]))])
    page.encore(n)
  }

  return { blaguesOuvertes, marelleOuverte, jouerLesBlagues, jouerLaMarelle }
}
