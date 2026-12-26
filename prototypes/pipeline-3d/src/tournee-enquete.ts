// Dans le village, le jour de l'enquête (lot JE2) : les visites à Rosalie et au Capitaine (visites-enquete.ts), le poème de Pépin.
import { annexes, PAGE_DES_GARDIENS_LUE } from './annexes'
import { params, VERSION } from './page'
import { chargerObjets } from './objets-volants'
import { relancer } from './relance'
import { finDeJournee } from './fin-journee'
import { clochetteLue } from './photos-capitaine'
import { Group, Vector3 } from 'three'
import { begin, listActions, play, step, waiting } from '../../../src/adventure/noyau/actions'
import type { Etat } from '../../../src/adventure/noyau/types'
import { etapeDuBut } from '../../../src/adventure/histoire/prologue'
import { jalonner } from './navigation'
import { ENCHAINE, signalerFin } from './enchaine'
import { souvenirs } from './souvenirs'
import { partieDuMystere, partieDuPoeme } from './mystere-partie'
import { ctx as CTX, voieDeLaNuit } from './nuit-partie'
import { PLUME_ROSALIE, Visites, VUE_ROSALIE, type Hote } from './visites-enquete'
import { PoemeDeRosalie, POEMES } from './poeme-rosalie'
import { musiqueIci } from './ambiance'
import { VITE, type PageTournee } from './tournee-page'

export function monterEnquete(page: PageTournee) {
  const visites = new Visites(page.cam)
  /** Un chemin qui ne mène pas aux visites. PROPOSÉ. */
  const PLUS_TARD = { qui: 'plume', texte: 'Plus tard ! D’abord, on cherche qui écrit en violet.' }
  /** Une partie d'essai (ou sans point de reprise) : les trois questions sont au tableau de la poste, Plume est sur la place. */
  function enqueteCommencee(): Etat {
    const bilan = (lieu: 'alpage' | 'observatoire') => souvenirs.bilan(lieu) ?? 'protege'
    const nuit = { voie: voieDeLaNuit(params.get('voie'), souvenirs.voie()), alpage: bilan('alpage'), observatoire: bilan('observatoire'), pomme: true, poeme: true }
    // `&poeme=signer|sans-nom` (`&soir`) : Plume revient de chez Pépin, le poème dans la sacoche (lot JE5).
    const poeme = params.get('poeme')
    if (poeme) return partieDuPoeme(nuit, poeme === 'sans-nom' ? 'sans-nom' : 'signer', params.has('soir'))
    const e = partieDuMystere(nuit, 'matin')
    return e.lieu === 'village.place' ? e : play(page.H, e, CTX, { type: 'aller', vers: 'village.place' })
  }
  async function lEnquete(n: number): Promise<void> {
    await page.porterCasquette()
    if (page.etat.lieu === 'village.poste') page.etat = page.aller(page.etat, { type: 'aller', vers: 'village.place' })
    const depart0 = page.seance.etat
    await page.arriver(n, page.etat.lieu, null)
    page.majDecor()
    await page.direArrivee(n)
    for (;;) {
      page.encore(n)
      // La clochette des gardiens, lue dans l'album (jeu 17) : Plume s'en souviendra la nuit du guet. Un bonus, jamais nécessaire.
      if (clochetteLue()) {
        const a = listActions(page.H, page.etat, page.seance.ctx).find((x) => x.type === 'jouer' && x.moment === 'la-clochette-de-l-album')
        if (a) { page.etat = play(page.H, page.etat, page.seance.ctx, a); page.noter('la clochette de l’album est retenue') }
      }
      page.garderPartie()
      const toucheIci = page.attendreToucher(), but = params.has('calme') ? null : page.butIci()
      if (but) relancer(toucheIci, page.butDit.relances(() => page.suspendre(page.direBut(n, but)), [() => page.chemins(n, true)]), () => !!page.voix.parle)
      const t = await toucheIci
      page.encore(n)
      page.pret = false
      page.touche = null
      page.nav.cacher()
      page.noter(`touché : ${t.vers}`)
      if (t.vers.startsWith('lire:')) { await page.lireBoite(n, t.vers.slice(5)); continue }
      if (t.vers.startsWith('annexe:')) { await page.jouerAnnexe(n, t.vers.slice(7)); continue }
      if (t.vers.startsWith('jouer:')) {
        await visiter(n, t.vers.slice(6))
        // Le secret gardé, Pépin rencontré et son poème donné : il n'y a plus rien à chercher, la journée est finie.
        if (POEMES[t.vers.slice(6)] && page.etat.joues['c-est-un-secret'] && !page.etat.enCours) return finDeLEnquete(n, depart0)
        continue
      }
      const attendu = page.butIci()?.vers, de = page.etat.lieu
      await page.partir(n, t)
      page.etat = page.aller(page.etat, { type: 'aller', vers: t.vers })
      page.encore(n)
      if (page.etat.lieu === 'village.poste') {
        souvenirs.retenir(page.H, depart0, page.etat)
        page.garderPartie()
        if (ENCHAINE) return signalerFin({ vers: 'poste' }, page.etat)
        // Seule, la page n'a pas la poste de l'enquête : on ressort sur la place.
        page.noter('la poste : la page de l’enquête (poste-mystere) prend la suite')
        page.etat = page.aller(page.etat, { type: 'aller', vers: 'village.place' })
      }
      page.butDit.deplacer(page.etat.lieu, attendu)
      await page.arriver(n, page.etat.lieu, de)
      page.majDecor()
      await page.direArrivee(n)
    }
  }
  // Le poème de Pépin (lot JE5, src/poeme-rosalie.ts).
  const poeme = new PoemeDeRosalie()
  let papierBleu: Group | null = null
  async function donnerLePoeme(h: Hote): Promise<void> {
    papierBleu ??= (await chargerObjets(page.R, page.res, (c) => page.PNG['../modele/' + c], ['qg_poeme_bleu']))('qg_poeme_bleu')
    const laPlace = page.ici.lieu === 'village.place', r = page.decor!.gens.get('rosalie')!.b.racine.position
    await poeme.jouer(h, {
      papier: papierBleu, volants: page.volants,
      vue: laPlace ? [r.x - 2.3, 1.4, r.z + 2.5, r.x + 0.15, 0.72, r.z + 0.4] : VUE_ROSALIE,
      plume: laPlace ? [r.x + 0.5, r.z + 1.15] : PLUME_ROSALIE,
      flute: (oui) => musiqueIci(oui ? 'flute-pepin' : null, 0.22, 1.2),
    })
  }
  /** Un moment de l'enquête, du premier mot au dernier. */
  async function finDeLEnquete(n: number, depart0: Etat): Promise<void> {
    page.voix.couper()
    await finDeJournee({ jour: 'enquete', etat: page.etat, dire: (q, t) => page.voix.dire(q, t), vite: VITE > 1, muet: params.has('muet') })
    page.encore(n)
    souvenirs.retenir(page.H, depart0, page.etat)
    if (ENCHAINE) return signalerFin({ vers: 'fete' }, page.etat)
    page.noter('l’enquête est finie : les préparatifs de la fête prennent la suite')
  }
  async function visiter(n: number, moment: string): Promise<void> {
    page.voix.couper()
    page.choisie = null
    page.etat = begin(page.H, page.etat, page.seance.ctx, listActions(page.H, page.etat, page.seance.ctx).find((a) => a.type === 'jouer' && a.moment === moment)!)
    if (POEMES[moment]) page.sacoche()
    page.noter(`le moment « ${moment} » commence`)
    const garde = <X>(p: Promise<X>): Promise<X> => p.then((x) => { page.encore(n); return x })
    visites.voirLeCapitaine = () => garde(page.versLeCapitaine())
    let dernier = false
    const hote: Hote = {
      cam: page.cam, version: VERSION, plume: page.plume,
      attente: () => waiting(page.H, page.etat, page.seance.ctx),
      avancer: (issue) => { page.etat = step(page.H, page.etat, page.seance.ctx, issue); page.majDecor() },
      dire: (qui, texte, consigne = false) => { dernier = consigne; return page.dire(n, qui, texte, consigne) },
      libre: (p) => page.voix.libre(page.suspendre(p)),
      taire: () => page.voix.couper(),
      parle: () => !!page.voix.parle,
      lireEnsemble: (texte) => { page.voix.couper(); void page.voix.dire('plume', texte, { lireEnsemble: true }) },
      attendre: (s) => garde(page.attendre(s)),
      venir: async (ou, vers) => {
        const la = new Vector3(ou[0], 0, ou[1]), d = page.plume.racine.position.clone().setY(0)
        if (d.distanceTo(la) > 0.1) await garde(page.sautiller(jalonner([d, la], 0.4)))
        page.lacet = Math.atan2(vers[0] - la.x, vers[1] - la.z)
      },
      gens: (id) => page.decor?.gens.get(id),
    }
    if (POEMES[moment]) await donnerLePoeme(hote)
    else await visites.jouer(hote, page.albumPhotos)
    page.encore(n)
    if (moment === 'la-page-des-gardiens') annexes.voir(PAGE_DES_GARDIENS_LUE)          // l'album du Capitaine est ouvert (jeu 17)
    page.noter(`le moment « ${moment} » est fini`)
    if (moment === 'la-page-des-gardiens') await page.revenirEnVue(n)
    else await page.cam.aller(page.planLarge(), 1.1)
    page.encore(n)
    // Chez Rosalie, l'enfant vient d'entendre « Touche le carnet » : le but dit la même chose, on ne le répète pas tout de suite.
    const b = page.butIci()
    if (b && dernier && moment === 'chez-rosalie') { page.butDit.dit(etapeDuBut(b)); return }
    await page.direArrivee(n, true)
  }

  return { visites, enqueteCommencee, lEnquete, PLUS_TARD, poeme }
}
