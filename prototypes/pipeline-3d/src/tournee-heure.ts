// Le courrier du jour : le colis à étiqueter, l'heure et les jours qui passent, la fin d'une journée (colis.ts, ecrire.ts).
import { montrerBoutons } from './boutons'
import { $ } from './page'
import { begin, listActions } from '../../../src/adventure/noyau/actions'
import { dictatedWord } from '../../../src/adventure/noyau/textes'
import type { Etat } from '../../../src/adventure/noyau/types'
import { colisDuJour, estPetitMot, jourDeLaSemaine, jourPasse, jusquAuCourrier, semaineProchaine, motsFaitsAujourdhui, journeeFinie, lettresEnMain, PAROLES_DU_COURRIER as PAROLES } from '../../../src/adventure/courrier/jeu'
import type { GrosColis } from './colis'
import { ecrireMot } from './ecrire'
import { COURRIER, type PageTournee } from './tournee-page'

export function monterHeure(page: PageTournee) {
  /** Tout est remis : hors de la poste, Plume dit d'y revenir (une fois) ; à la poste, Barnabé est content, et l'enfant
   *  choisit : un autre jour de courrier (s'il en attend), ou finir. null : la journée continue. */
  async function finDuCourrier(n: number): Promise<'encore' | 'fini' | null> {
    const parler = (r: { qui: string; texte: string }, consigne = false) => page.dire(n, r.qui, r.texte, consigne)
    const finie = journeeFinie(page.etat)
    const reste1 = lettresEnMain(page.etat)
    if (reste1.some((l) => !estPetitMot(l))) return null
    // Il ne reste qu'un petit mot : il peut attendre demain. Demandé en revenant à la poste, pas juste après l'avoir reçu,
    // et pas s'il est déjà en main (l'enfant est en train de le faire).
    if (reste1.length) {
      if (page.etat.lieu !== 'village.poste' || page.arriveeCourrier < 1 || page.motDemande === page.arriveeCourrier || page.choisie) return null
      page.motDemande = page.arriveeCourrier
      const jour = page.etat.moment !== 'soir'
      await parler(jour ? PAROLES.MOT_RESTE_JOUR : PAROLES.MOT_RESTE, true)
      const id = await montrerBoutons([{ id: 'mot', texte: '✉️ Je le fais maintenant' }, ...(jour ? [{ id: 'soir', texte: '🌙 J’attends le soir' }] : []), { id: 'fini', texte: 'Demain. J’ai fini' }])
      page.encore(n)
      page.noter(`courrier : ${id}`)
      if (id === 'soir') { await passerLHeure(n); return 'encore' }
      if (id !== 'fini') return null
      return page.finirLeCourrier(n)
    }
    if (page.etat.lieu !== 'village.poste') {
      if (page.ditRentrer !== page.etat.jour) { page.ditRentrer = page.etat.jour; await parler(PAROLES.RENTRER, true) }
      return null
    }
    // Un colis attend son étiquette : Barnabé le demande (sauf s'il vient de l'annoncer), avant de finir la journée.
    const aEcrire = listActions(page.H, page.etat, page.seance.ctx).find((a) => a.type === 'jouer' && page.estEtiquetage(a.moment))
    if (aEcrire) {
      if (page.colisAnnonce) page.colisAnnonce = false
      else await parler(PAROLES.COLIS_RESTE, true)
      const id = await montrerBoutons([{ id: 'colis', texte: '🏷️ J’écris l’étiquette' }, { id: 'fini', texte: 'Plus tard. J’ai fini' }])
      page.encore(n)
      page.noter(`courrier : ${id}`)
      if (id === 'fini') return page.finirLeCourrier(n)
      if (id === 'colis') await commencerEtiquette(n, (aEcrire as { moment: string }).moment)
      return 'encore'
    }
    const recues = new Set(page.etat.journal.flatMap((x) => x.evenements).map((v) => v.avec?.quoi))
    const reste = (page.seance.ctx.arrivages ?? []).some((id) => !recues.has(id))
    if (finie) await parler(PAROLES.BILAN)
    if (!reste) await parler(PAROLES.PLUS_RIEN)
    const id = await montrerBoutons([...(reste ? [{ id: 'encore', texte: '📬 Encore du courrier' }] : []), { id: 'fini', texte: 'J’ai fini' }])
    page.encore(n)
    page.noter(`courrier : ${id}`)
    if (id !== 'encore') return page.finirLeCourrier(n)
    await page.fondu(1)
    page.encore(n)
    page.arriveeCourrier = 0
    page.motDemande = -1
    await passerLesJours(n, jusquAuCourrier(page.etat, page.seance.ctx))
    await page.arriver(n, page.etat.lieu, 'village.place')
    page.majDecor()
    return 'encore'
  }
  /** Le gros colis du petit mot d9-3 : par terre, ou déjà rangé contre le comptoir. */
  const grosColisLa = (): GrosColis => (motsFaitsAujourdhui(page.etat).includes('courrier.d9-3') ? 'range' : page.etat.sacoche.includes('courrier.d9-3') ? 'par-terre' : null)
  async function commencerEtiquette(n: number, moment: string): Promise<void> {
    const a = listActions(page.H, page.etat, page.seance.ctx).find((x) => x.type === 'jouer' && x.moment === moment)
    if (!a) return
    await page.voix.place()
    page.encore(n)
    page.noter(`le moment « ${moment} » commence`)
    page.etat = begin(page.H, page.etat, page.seance.ctx, a)
    await page.derouler(n)
    page.sacoche()
    await page.revenirEnVue(n)
  }
  /** Rend faux si l'enfant a arrêté : le colis attend, avec le même mot. */
  async function etiqueter(n: number, id: string, defi: string): Promise<boolean> {
    const mot = dictatedWord(page.H, page.etat, defi)
    if (!mot) throw new Error(`Aucun mot à dicter pour ${id}`)
    const premier = !Object.keys(page.etat.joues).some(page.estEtiquetage)
    void page.cam.aller(page.colis.vue(), 1.2)
    const reussi = await page.suspendre(ecrireMot({
      // (`impose` : le mot déjà dicté reste celui du colis, même si le parent l'a retiré de ses dictées depuis.)
      mot, impose: true, qui: 'barnabe', titre: 'Écris le mot sur l’étiquette.', ...(premier ? { avant: PAROLES.MOT_SECRET.texte } : {}),
      dire: Object.assign((qui: string, texte: string) => page.direAnnexe(n, qui, texte), { couper: () => page.voix.couper() }),
    }))
    page.encore(n)
    page.noter(`l'étiquette de ${id} : ${reussi ?? 'arrêtée'}`)
    if (!reussi) return false
    await page.colis.poserLeMot(id, mot)
    page.encore(n)
    void page.feter('joie', 0.6)
    await page.attendre(0.8)
    page.encore(n)
    void page.cam.aller(page.planLarge(), 1.2)
    await page.colis.ranger(id, colisDuJour(page.etat).length, grosColisLa())
    page.encore(n)
    return true
  }
  const boutonHeure = document.createElement('button')
  boutonHeure.id = 'heure'
  boutonHeure.type = 'button'
  boutonHeure.hidden = true
  if (COURRIER) document.body.append(boutonHeure)
  boutonHeure.onclick = () => { if (!page.pret || !page.touche || page.aLu) return; const f = page.touche; page.touche = null; page.pret = false; f({ vers: 'heure' }) }
  /** À chaque image : là quand l'enfant a la main et qu'un petit mot lu attend. */
  function majHeure(): void {
    const la = page.pret && !!page.touche && !page.aLu && !page.lue && lettresEnMain(page.etat).some((l) => estPetitMot(l) && page.lues.has(l))
    if (boutonHeure.hidden === la) boutonHeure.hidden = !la
    const jour = $('#jour'), feuille = `${jourDeLaSemaine(page.etat)}|${page.etat.moment === 'soir' ? 'soir 🌙' : page.etat.moment === 'matin' ? 'matin ☀️' : 'après-midi'}`
    if (jour.dataset.jour !== feuille) { jour.dataset.jour = feuille; jour.replaceChildren(...feuille.split('|').map((x, i) => Object.assign(document.createElement(i ? 'span' : 'b'), { textContent: x }))) }
    jour.hidden = page.noir > 0.5 || !!page.aLu || !!page.lue || !$('#horloge-du-mot').hidden
    const texte = jourPasse(page.etat) ? '📅 Attendre la semaine prochaine' : page.etat.moment === 'soir' ? '☀️ Attendre demain matin' : '🌙 Attendre le soir'
    if (boutonHeure.textContent !== texte) boutonHeure.textContent = texte
  }
  async function passerLHeure(n: number): Promise<void> {
    const parler = (r: { qui: string; texte: string }) => page.dire(n, r.qui, r.texte, true)
    const semaine = jourPasse(page.etat), demain = semaine || page.etat.moment === 'soir'
    if (!demain && lettresEnMain(page.etat).some((l) => !estPetitMot(l))) return parler(PAROLES.LETTRES_DABORD)
    await page.fondu(1)
    page.encore(n)
    const apres = semaine ? semaineProchaine(page.etat, page.seance.ctx) : page.aller(page.etat, demain ? { type: 'dormir' } : { type: 'attendre', jusqua: 'soir' })
    page.motDemande = page.arriveeCourrier                                // Barnabé ne redemande pas ce que l'enfant vient de choisir
    await passerLesJours(n, apres)
    await page.arriver(n, page.etat.lieu, null)
    page.majDecor()
    if (!demain) await parler(PAROLES.LE_SOIR)
    else if (jourPasse(page.etat)) await parler(PAROLES.JOUR_PASSE)
    else if (page.etat.lieu !== 'village.poste') await parler(PAROLES.NOUVEAU_JOUR)
  }
  /** Sur le noir, le jour et l'heure où l'on arrive : « Mardi matin… » (l'enfant le lit, la voix ne le dit pas). */
  async function passerLesJours(n: number, apres: Etat): Promise<void> {
    const nuits = apres.jour - page.etat.jour
    page.etat = apres
    page.noter(`(l'heure passe) jour ${page.etat.jour}, ${page.etat.moment}`)
    const j = jourDeLaSemaine(page.etat), quand = `${j} ${page.etat.moment === 'soir' ? 'soir' : 'matin'}…`
    await page.leLendemain(n, nuits > 1 ? `Quelques jours plus tard, ${quand}` : quand[0].toUpperCase() + quand.slice(1))
  }

  return { grosColisLa, etiqueter, finDuCourrier, passerLHeure, commencerEtiquette, majHeure, boutonHeure }
}
