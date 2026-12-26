// Dans la tournée (lot JA9) : la gazette de Margot (reporter.ts) et l'album du Capitaine (photos-capitaine.ts).
import { disponible } from './annexes'
import { params } from './page'
import { jouerReporter, journaux } from './reporter'
import { TITRES } from './reporter.textes'
import { coiffer, uneAuPanneau, VENUS, VUE_LENDEMAIN, VUE_MARGOT, VUE_UNE } from './reporter-place'
import journalBanc from './attente/journal-banc.webp'
import journalQuai from './attente/journal-quai.webp'
import journalBoulangerie from './attente/journal-boulangerie.webp'
import journalRue from './attente/journal-rue.webp'
import { jouerPhotos, JEU as PHOTOS_CAPITAINE } from './photos-capitaine'
import photoVictor from './attente/photo-victor.webp'
import photoOlga from './attente/photo-olga.webp'
import photoFanal from './attente/photo-fanal.webp'
import photoBerenice from './attente/photo-berenice.webp'
import photoCapitaine from './attente/photo-capitaine.webp'
import photoFete from './attente/photo-fete.webp'
import { Mesh, Vector3, type PerspectiveCamera } from 'three'
import { vueDePres } from './lire'
import { jouerSon } from './farces'
import { APRES, COURRIER, ENQUETE, type PageTournee } from './tournee-page'

export function monterGazette(page: PageTournee) {
  let uneAffichee: Mesh | null = null
  const gazetteLa = () => !COURRIER && page.etat.lieu === 'village.place' && !page.auMatin && !page.auDodo() && page.lettresDeLaRue()
  const gazetteOuverte = () => page.perchee && !page.etat.enCours && gazetteLa()
  const IMAGES_JOURNAL = { banc: journalBanc, quai: journalQuai, boulangerie: journalBoulangerie, rue: journalRue }
  /** En arrivant quelque part : Margot attend un reporter sur la place, et la une est au panneau. */
  async function installerMargot(): Promise<void> {
    page.albumPhotos?.ouvrir(false)
    if (page.albumPhotos && !disponible(PHOTOS_CAPITAINE)) page.albumPhotos.ferme.racine.visible = ENQUETE          // l'histoire l'attend
    uneAffichee?.removeFromParent()
    uneAffichee = null
    if (page.perchee) page.margot.effacer()
    page.perchee = gazetteLa()
    if (!page.perchee) return
    const o = page.margot.b.racine
    o.visible = true
    o.position.copy(page.MARGELLE)
    o.rotation.set(0, 0.25, 0)
    await afficherLaUne()
  }
  async function afficherLaUne(): Promise<void> {
    const j = journaux().at(-1), o = page.decors.get('place')!.T.meubles.get('panneau')!
    if (!j) return
    const u = await uneAuPanneau(page.R.renderer, o, IMAGES_JOURNAL[j.id], TITRES[j.id].vrai)
    uneAffichee?.removeFromParent()
    o.racine.add((uneAffichee = u))
  }
  async function jouerLaGazette(n: number): Promise<void> {
    const place = page.decor!, enlever: (() => void)[] = []
    let bouge = false
    const fait = await page.suspendre(jouerReporter({
      dire: Object.assign((qui: string, texte: string) => page.direAnnexe(n, qui, texte), { couper: () => page.voix.couper() }),
      taire: () => page.voix.couper(),
      lireEnsemble: (texte) => { page.voix.couper(); void page.voix.dire('plume', texte, { lireEnsemble: true }) },
      approcher: () => page.suspendre((async () => { void page.cam.aller(VUE_MARGOT, 1.4); await page.rejoindreMargot(); page.encore(n) })()),
      images: IMAGES_JOURNAL,
      lendemain: (casseroles) => page.suspendre((async () => {
        await page.fondu(1)
        page.encore(n)
        page.noter(casseroles ? 'le lendemain : les casseroles' : 'le lendemain : on a lu le journal')
        bouge = true
        page.coinSouhaits?.liberer()
        page.inviter('rosalie', await page.decorDe('village.boulangerie'), place, new Vector3(), 0)
        page.encore(n)
        if (page.theatre?.a('hector')) page.preter('hector')
        page.aTable.delete('hector')
        for (const [i, [id, [x, z, l]]] of Object.entries(VENUS).entries()) {
          const b = place.gens.get(id)?.b
          if (!b) continue
          b.racine.position.set(x, 0, z)
          b.racine.rotation.set(0, l, 0)
          b.racine.updateMatrixWorld(true)
          if (casseroles) { enlever.push(coiffer(b, i)); page.humeurs.set(id, { peur: 0.7 }) } else page.humeurs.set(id, { content: 0.6 })
        }
        page.cam.poser(VUE_LENDEMAIN)
        await page.attendre(0.5)
        await page.fondu(0)
        page.encore(n)
      })()),
      rassurer: () => { for (const f of enlever.splice(0)) f(); for (const id of Object.keys(VENUS)) { page.humeurs.set(id, { content: 1 }); page.seRejouir(id) } },
      // (De la place, l'arbre cache le panneau : on va le voir.)
      afficher: () => page.suspendre((async () => { await afficherLaUne(); await page.cam.aller(VUE_UNE, 1.4, { brute: true }); page.encore(n); page.noter('la une est au panneau') })()),
    }))
    for (const f of enlever) f()
    page.encore(n)
    page.noter(fait ? 'un numéro de la gazette est sorti' : 'la gazette : une autre fois')
    if (!bouge) return page.revenirEnVue(n)
    // Chacun rentre chez soi, dans le noir.
    for (const id of Object.keys(VENUS)) page.humeurs.delete(id)
    await page.fondu(1)
    page.encore(n)
    await page.arriver(n, page.etat.lieu, null)
    page.majDecor()
  }
  /** L'album est sur le banc quand l'histoire l'a montré (annexes.ts, `apres`), et que le Capitaine a eu sa lettre. */
  const photosOuvertes = () => !COURRIER && !APRES && page.etat.lieu === 'port.bout-du-quai' && !page.etat.enCours && !page.auDodo() && !!page.etat.joues['remettre.l8'] && disponible(PHOTOS_CAPITAINE)
  async function jouerLesPhotos(n: number): Promise<void> {
    const a = page.albumPhotos!, images = { victor: photoVictor, olga: photoOlga, fanal: photoFanal, berenice: photoBerenice, capitaine: photoCapitaine, fete: photoFete }
    // La photo et sa légende, ensemble : la vue de la photo, descendue de la moitié de ce qui les sépare.
    const versPage = () => {
      const v = [...vueDePres(a.livre, 'photo', page.R.camera as PerspectiveCamera, 1.95)], l = vueDePres(a.livre, 'legende', page.R.camera as PerspectiveCamera)
      for (let i = 0; i < 3; i++) { const bas = (l[i + 3] - v[i + 3]) * 0.45; v[i] += bas; v[i + 3] += bas }
      return page.cam.aller(v, 1.2, { brute: true })
    }
    const fait = await page.suspendre(jouerPhotos({
      dire: Object.assign((qui: string, texte: string) => page.direAnnexe(n, qui, texte), { couper: () => page.voix.couper() }),
      taire: () => page.voix.couper(),
      lireEnsemble: (texte) => { page.voix.couper(); void page.voix.dire('plume', texte, { lireEnsemble: true }) },
      approcher: () => page.suspendre(page.versLeCapitaine()),
      images,
      montrer: (p) => page.suspendre((async () => { await a.montrerPhoto(images[p]); a.ouvrir(true); await versPage(); page.encore(n) })()),
      coller: (l) => page.suspendre((async () => { a.ecrire(l, 'legende'); page.noter(`légende : ${l}`); if (!params.has('muet')) jouerSon('scintille'); await page.attendre(0.9); page.encore(n) })()),
      reculer: () => page.suspendre(page.versLeCapitaine()),
    }))
    page.encore(n)
    a.ouvrir(false)
    page.noter(fait ? 'une page de l’album a ses légendes' : 'l’album du Capitaine : une autre fois')
    await page.revenirEnVue(n)
  }

  return { gazetteOuverte, photosOuvertes, jouerLaGazette, jouerLesPhotos, installerMargot }
}
