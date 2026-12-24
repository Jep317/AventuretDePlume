// Dans la tournée, au bout du quai : la vieille machine et l'atelier du phare, le passage de Boulon (passage-machine.ts).
import { annexes, SANS_ANNEXES } from './annexes'
import { $, params, VERSION } from './page'
import type { PageJeu } from './passage-jeu'
import { laVieilleMachine, type PageMachine } from './passage-machine'
import { Mesh, Vector3 } from 'three'
import { ecrire as ecrireSur } from './lire'
import type { Touchable } from './navigation'
import { monterVie } from './place-vie'
import { jouerSon, monterFarces } from './farces'
import type { PageTournee } from './tournee-page'

export function monterPhare(page: PageTournee) {
  const VERS_MACHINE = params.has('machine')
  /** Elle se présente d'elle-même une seule fois, quand il n'y a plus rien à faire ici pour la tournée. */
  const machineAPresenter = () => !params.has('annexe') && page.etat.lieu === 'port.bout-du-quai' && !page.etat.enCours && !page.machinePresentee &&
    (VERS_MACHINE || (!SANS_ANNEXES && !!page.etat.joues['lettre-du-filet'] && !page.aDonnerIci().length && !annexes.vu('passage.machine')))
  let ecritDuCoin: Mesh | null = null
  /** Ce que la page prête au passage d'une mascotte (src/passage-jeu.ts) : l'horloge de Rubis, la machine de Boulon. */
  const pagePassage = (n: number): PageJeu => ({
    dire: async (x, geste) => { if (geste) void page.decor?.gens.get(x.qui)?.vie.jouer(geste); await page.dire(n, x.qui, x.texte) },
    toucher: async (t) => {
      page.nav.montrer({ ...page.ici, touchables: t }, new Set(t.map((x) => x.vers)), page.objetIci)
      page.ouvertsVus = t.map((x) => x.vers)
      page.pret = true
      const x = await new Promise<Touchable>((f) => (page.touche = f))
      page.encore(n)
      page.nav.cacher()
      return x
    },
    fermer: () => { page.nav.cacher(); page.pret = false; page.touche = null },
    occupee: () => !!page.voix.parle || !$('#lecture-pres').hidden,
    pause: (oui) => { page.pret = !oui },
    noter: page.noter,
  })
  const pageMachine = (n: number): PageMachine => {
    const versLe = (r?: Vector3) => { if (r) page.lacet = Math.atan2(r.x - page.plume.racine.position.x, r.z - page.plume.racine.position.z) }
    return {
      ...pagePassage(n),
      machine: page.machine!,
      dire: async (r, geste) => { if (geste) void (r.qui === 'plume' ? page.viePlume : page.decor?.gens.get(r.qui)?.vie)?.jouer(geste); await page.direAnnexe(n, r.qui, r.texte) },
      aller: async (points, r) => { await page.suspendre(page.sautiller([page.plume.racine.position.clone().setY(0), ...points]).then(() => page.encore(n))); versLe(r) },
      vue: (v, duree = 1.4) => page.cam.aller(v, duree, { brute: true }),
      attendre: (s) => page.suspendre(page.attendre(s).then(() => page.encore(n))),
      lire: async (o, texte, style) => {
        const [ensemble, lu] = [$('#passage-ensemble'), $('#passage-lu')]
        const montrer = (oui: boolean) => { ensemble.hidden = lu.hidden = !oui; $('#boite-revenir').hidden = oui }
        montrer(true)
        $('#ecrit').hidden = false
        await page.lecture.approcher(o, 'pres', texte, style)
        ensemble.onclick = () => { page.voix.couper(); void page.voix.dire('plume', texte, { lireEnsemble: true }) }
        await new Promise<void>((f) => (lu.onclick = () => f()))
        page.voix.couper()
        page.noter("l'enfant a lu")
        await page.suspendre(page.lecture.revenir().then(() => page.encore(n)))
        montrer(false)
      },
      entrer: async (c, texte) => {
        await page.suspendre(page.fondu(1).then(() => page.encore(n)))
        ecritDuCoin ??= ecrireSur(page.R.renderer, c.ecrit, 'mots', texte, c.style, 3)
        for (const x of page.decors.values()) x.groupe.visible = false
        page.coin = c
        page.R.monde.add(c.groupe)
        c.groupe.visible = true
        page.decor = { ...page.decor!, groupe: c.groupe, interieur: !c.dehors, objet: (nom) => c.objets[nom], poses: [], gens: new Map(), vie: monterVie([]), farces: monterFarces(() => undefined, c.groupe, []) }
        page.ici = { lieu: 'coin', titre: '', vue: c.vues.large, angle: c.vues.large[6], plume: [c.places.entree.x, c.places.entree.z, 0], touchables: [] }
        document.body.classList.add('en-boutique')
        page.ambiance(page.decor, page.ici)
        page.cam.poser(page.ici.vue)
        page.poserPlume(c.places.entree, 0)
        await page.suspendre(page.fondu(0).then(() => page.encore(n)))
      },
      sortir: async () => {
        await page.suspendre(page.fondu(1).then(() => page.encore(n)))
        page.coin!.groupe.visible = false
        page.coin = null
        document.body.classList.remove('en-boutique')
        await page.suspendre(page.arriver(n, page.etat.lieu, null))
        page.majDecor()
      },
      geste: (nom) => void page.viePlume.jouer(nom),
      son: (nom) => { if (!params.has('muet')) jouerSon(nom) },
      mains: () => page.plume.racine.localToWorld(new Vector3(0, page.plume.fiche.taille * 0.45, page.plume.fiche.taille * 0.4)),
      direPanneau: Object.assign((qui: string, texte: string) => page.direAnnexe(n, qui, texte), { couper: () => page.voix.couper() }),
      tendre: (u) => page.viePlume.tenir('montrerL', u, 0.4),
      main: () => page.plume.versMonde(page.plume.paume('L').centre),
      descendre: async (y, duree) => {
        const de = page.plume.racine.position.y
        for (let t0 = page.horloge; page.horloge - t0 < duree;) { await page.suspendre(page.attendre(0).then(() => page.encore(n))); page.plume.racine.position.y = de + (y - de) * Math.min(1, (page.horloge - t0) / duree) }
      },
    }
  }
  async function devantLaMachine(n: number): Promise<void> {
    page.machinePresentee = true
    annexes.voir('passage.machine')
    await page.suspendre(laVieilleMachine(pageMachine(n), VERSION === 'P5'))
    page.encore(n)
    await page.revenirEnVue(n)
  }

  return { devantLaMachine, pagePassage, machineAPresenter, VERS_MACHINE }
}
