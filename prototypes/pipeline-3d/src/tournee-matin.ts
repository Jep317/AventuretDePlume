// Dans la tournée, le lendemain matin : la gazette au panneau dit que le pont est tombé, et l'on part vers le moulin (gazette.ts, matin-place.textes.ts).
import { cacherBoutons, montrerBoutons } from './boutons'
import { $, params, VERSION } from './page'
import { plaque, poser as poserPlaque } from './etiquette'
import { DELAIS, relancer } from './relance'
import { finDeJournee } from './fin-journee'
import { choisirImage, lireGazette } from './gazette'
import { BOUTON_JOURNAL, BOUTON_MOULIN, ON_Y_VA, OU_SONT_ILS, REMARQUE } from './matin-place.textes'
import imagePont from './attente/gazette-pont.webp'
import imagePhare from './attente/gazette-phare.webp'
import imageLaPoste from './attente/gazette-poste.webp'
import { Vector3 } from 'three'
import { begin, listActions, step, waiting } from '../../../src/adventure/noyau/actions'
import { textToShow } from '../../../src/adventure/noyau/textes'
import { jalonner, type Touchable } from './navigation'
import { ENCHAINE, garder, signalerFin } from './enchaine'
import { LENDEMAIN_OUVERT } from './parties'
import { souvenirs } from './souvenirs'
import { VITE, type PageTournee } from './tournee-page'

export function monterMatin(page: PageTournee) {

  // ─── Le matin, sur la place (revu le 21/12 : il faut une raison et un chemin pour aller au pont) ─────────────
  const interMatin = document.createElement('p')
  interMatin.hidden = true
  Object.assign(interMatin.style, { position: 'fixed', left: '0', right: '0', top: '42%', margin: '0', textAlign: 'center', color: '#FFF6E5', fontSize: 'clamp(24px, 5vh, 40px)', fontFamily: 'Andika, sans-serif', zIndex: '9', pointerEvents: 'none' })
  document.body.append(interMatin)
  /** « Le lendemain matin… », sur le noir. */
  async function leLendemain(n: number, texte = 'Le lendemain matin…'): Promise<void> {
    interMatin.textContent = texte
    interMatin.hidden = false
    await page.attendre(2.2)
    page.encore(n)
    interMatin.hidden = true
  }
  /** La nuit passe ; Plume sort de l'auberge ; des cris au loin ; Margot ; l'enfant trouve seul le chemin du moulin
   *  (le bras « MOULIN » du poteau ou le chemin : seule sortie ouverte ce matin, rien ne la désigne). */
  async function matin(n: number): Promise<void> {
    await page.attendre(1)
    page.encore(n)
    await page.fondu(1)
    page.encore(n)
    page.noter(`(nuit) jour ${page.etat.jour}, ${page.etat.moment}`)
    await finDeJournee({ jour: 'tournee', etat: page.etat, dire: (q, t) => page.voix.dire(q, t), vite: VITE > 1, muet: params.has('muet') })
    page.encore(n)
    // La récompense est reçue : une partie quittée maintenant reprend au réveil, pas la veille au soir.
    garder(page.etat, { dits: [...page.ditsArrivee], reveil: true })
    if (ENCHAINE && !LENDEMAIN_OUVERT) {     // la suite n'est pas encore en ligne : l'enfant la reprendra à son réveil
      souvenirs.retenir(page.H, page.seance.etat, page.etat)
      return signalerFin({ vers: 'a-suivre' })
    }
    await seReveiller(n)
  }
  /** Le lendemain de la première journée (repris ici quand cette partie s'est ouverte après coup). */
  async function seReveiller(n: number): Promise<void> {
    await leLendemain(n)
    await leMatin(n)
  }
  /** Le matin sur la place : Plume remarque le journal au panneau, l'enfant va le lire ou part au moulin ; puis les cris. */
  async function leMatin(n: number): Promise<void> {
    page.auMatin = true
    await page.decorDe('village.place')
    page.encore(n)
    afficherLeJournal()
    await page.arriver(n, 'village.place', 'dormir')
    page.majDecor()
    const choix = await remarquerLeJournal(n)
    if (choix === 'journal') await laGazette(n)
    const a = listActions(page.H, page.etat, page.seance.ctx).find((x) => x.type === 'jouer' && x.moment === 'des-cris-au-loin')
    if (!a) throw new Error('le moteur ne propose pas « des-cris-au-loin »')
    page.etat = begin(page.H, page.etat, page.seance.ctx, a)
    await page.derouler(n)
    // Il avait déjà choisi le moulin : Plume y part, sans le redemander.
    if (choix === 'moulin') { garder(page.etat, { dits: [...page.ditsArrivee], matin: true }); return partirAuMoulin(n, page.ici.touchables.find((t) => t.vers === MOULIN)!) }
    await versLeMoulin(n)
  }
  const MOULIN = 'riviere.rive-ouest'
  const JOURNAL: Touchable = { vers: 'jouer:gazette-1', objets: ['panneau'] }
  const journalALire = () => listActions(page.H, page.etat, page.seance.ctx).some((x) => x.type === 'jouer' && x.moment === 'gazette-1')
  /** Ce qui se touche ce matin-là : le chemin du moulin (le reste de la place attend), et le journal tant qu'il n'est pas lu. */
  function montrerLeMatin(): Promise<Touchable> {
    const ts = [...(journalALire() ? [JOURNAL] : []), ...page.ici.touchables.filter((t) => t.vers === MOULIN)]
    page.nav.montrer({ ...page.ici, touchables: ts }, new Set(ts.map((t) => t.vers)), (o) => page.decor!.objet(o))
    page.ouvertsVus = ts.map((t) => t.vers)
    page.voirTout()
    page.pret = true
    return new Promise<Touchable>((r) => (page.touche = r))
  }
  function afficherLeJournal(): void {
    const o = page.decors.get('place')!.T.meubles.get('panneau')!, e = o.fiche.etiquettes!.find((x) => x.nom === 'affiche')!
    page.journalAffiche ??= poserPlaque(plaque(page.R.renderer, 'La gazette de Margot', 'Andika', e.largeur, e.hauteur, '#2B2B33', '#FFFDF6', 3), e)
    o.racine.add(page.journalAffiche)
  }
  const DEVANT_LE_PANNEAU = [-2.6, 1.5, -1.4, -5.45, 1.05, -3.6]
  /** Plume remarque le journal neuf ; l'enfant choisit (Jérémie, 23/12 : « il faut qu'il remarque un truc et que l'enfant
   *  choisisse d'y aller ou non ») : deux boutons écrits, ou toucher le panneau ou le chemin dans l'image. */
  async function remarquerLeJournal(n: number): Promise<'journal' | 'moulin'> {
    if (!journalALire()) return 'moulin'
    const c = page.decor!.objet('panneau')!.racine.getWorldPosition(new Vector3()), ou = page.plume.racine.position
    page.lacet = Math.atan2(c.x - ou.x, c.z - ou.z)
    void page.viePlume.jouer('sursauter')
    // On voit ce qu'elle voit : de la place, l'arbre cache presque tout le panneau.
    await page.cam.aller(DEVANT_LE_PANNEAU, 1.4, { brute: true })
    page.encore(n)
    await page.dire(n, REMARQUE.qui, REMARQUE.texte)
    page.lacet = page.ici.plume[2]
    await page.cam.aller(page.planLarge(), 1)
    page.encore(n)
    const touche0 = montrerLeMatin()
    void montrerBoutons([{ id: JOURNAL.vers, texte: BOUTON_JOURNAL }, { id: MOULIN, texte: BOUTON_MOULIN }]).then((id) => { if (id) page.touche?.({ vers: id }) })
    relancer(touche0, DELAIS.map((apres) => ({ apres, dire: () => page.suspendre(page.dire(n, OU_SONT_ILS.qui, OU_SONT_ILS.texte, true)) })), () => !!page.voix.parle)
    page.voix.libre(page.dire(n, ON_Y_VA.qui, ON_Y_VA.texte, true))
    const t = await touche0
    finirLeChoix()
    page.encore(n)
    page.noter(`touché : ${t.vers}`)
    return t.vers === MOULIN ? 'moulin' : 'journal'
  }
  /** Un choix est fait : plus rien ne se touche, la parole en cours s'arrête. */
  function finirLeChoix(): void {
    page.pret = false
    page.touche = null
    cacherBoutons()
    page.nav.cacher()
    page.voix.couper()
    page.bulle(null)
  }
  /** Où Plume parle à Margot posée sur la fontaine : devant son bec, de profil pour nous. */
  const PRES_DE_MARGOT = new Vector3(-0.6, 0, 0.25)
  async function rejoindreMargot(): Promise<void> {
    const ou = page.plume.racine.position.clone().setY(0)
    if (ou.distanceTo(PRES_DE_MARGOT) > 0.1) await page.sautiller(jalonner([ou, ...page.quitter(), PRES_DE_MARGOT], 0.45))
    page.lacet = Math.atan2(page.MARGELLE.x - PRES_DE_MARGOT.x, page.MARGELLE.z - PRES_DE_MARGOT.z)
  }
  /** La première gazette de Margot, au panneau de la place : Plume va la lire, l'enfant répond en touchant une image. */
  async function laGazette(n: number): Promise<void> {
    const a = listActions(page.H, page.etat, page.seance.ctx).find((x) => x.type === 'jouer' && x.moment === 'gazette-1')
    if (!a) return
    page.etat = begin(page.H, page.etat, page.seance.ctx, a)
    await page.derouler(n)
    const texte = textToShow(page.H, page.etat, 'gazette-1', VERSION)?.texte ?? ''
    for (let w = waiting(page.H, page.etat, page.seance.ctx); w?.pas.t === 'geste'; w = waiting(page.H, page.etat, page.seance.ctx)) {
      const c = page.voix.consigne!
      const id = await choisirImage({ question: c.texte, reentendre: () => { page.voix.couper(); void page.voix.dire(c.qui, c.texte) },
        images: [{ id: 'pont', nom: 'le pont', url: imagePont }, { id: 'phare', nom: 'le phare', url: imagePhare }, { id: 'poste', nom: 'la poste', url: imageLaPoste }] })
      page.encore(n)
      page.voix.couper()
      page.noter(`gazette : touché « ${id} »`)
      const aide = w.pas.issues.find((o) => o.id === id)?.aide
      page.etat = step(page.H, page.etat, page.seance.ctx, id)
      if (aide) { await lireLaGazette(texte); page.encore(n); await page.dire(n, c.qui, c.texte, true) }
      else await page.derouler(n)
    }
  }
  const lireLaGazette = (texte: string) => lireGazette({ texte, lireAvec: (t) => void page.voix.dire('plume', t, { lireEnsemble: true }), taire: () => page.voix.couper() })
  /** Ce matin-là, une fois les cris entendus : Plume part au moulin (c'est aussi là qu'une partie reprend). */
  async function versLeMoulin(n: number): Promise<void> {
    garder(page.etat, { dits: [...page.ditsArrivee], matin: true })
    // (Le journal pas encore lu, en reprenant une partie : on peut toujours y aller.)
    for (;;) {
      const t = await montrerLeMatin()
      page.noter(`touché : ${t.vers}`)
      if (t.vers === MOULIN) return partirAuMoulin(n, t)
      finirLeChoix()
      await laGazette(n)
      garder(page.etat, { dits: [...page.ditsArrivee], matin: true })
    }
  }
  async function partirAuMoulin(n: number, t: Touchable): Promise<void> {
    const vers = MOULIN
    page.margot.effacer()
    await page.partir(n, t)
    // (Le pont est dans la tranche suivante : sa page le joue ; ici, le moteur du village s'arrête au départ.)
    if (listActions(page.H, page.etat, page.seance.ctx).some((x) => x.type === 'aller' && x.vers === vers)) page.etat = page.aller(page.etat, { type: 'aller', vers })
    page.noter(`→ ${vers} : Plume part au moulin`)
    if (ENCHAINE) { souvenirs.retenir(page.H, page.seance.etat, page.etat); return signalerFin() }
    $('#quoi').textContent = 'Plume part au moulin (la suite : pont.html).'
  }

  return { rejoindreMargot, lireLaGazette, matin, seReveiller, leLendemain, afficherLeJournal, versLeMoulin, leMatin }
}
