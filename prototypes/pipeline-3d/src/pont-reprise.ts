// Au pont : garder où en est l'enfant, et remettre la rive comme il l'a laissée quand il revient (lot CR2 ; reprise.ts).
import { Vector3 } from 'three'
import { garder, mots } from './enchaine'
import { EAU } from './riviere-relief'
import type { Endroit, PagePont } from './pont-page'

export function monterReprise(page: PagePont) {
  function garderIci(ou: Endroit): void {
    garder(page.etat, { ou, posees: [...page.posees], fagots: [...page.fagotsPartis], aLEst: page.aLEst, butDit: page.butDit, firminInvite: page.firminInvite, traverseesFirmin: page.traverseesFirmin })
  }
  /** Remonte la page d'après le moteur et le reste gardé, sans rien rejouer, puis rend la main là où l'enfant était. */
  async function reprendre(plus: Record<string, unknown>): Promise<void> {
    const ou = (['A', 'B', 'C', 'grenier'] as const).find((x) => x === plus.ou) ?? 'rive'
    page.noter(`partie reprise (${ou}, ${page.etat.lieu})`)
    page.aLEst = plus.aLEst === true
    page.butDit = plus.butDit === true
    page.firminInvite = plus.firminInvite === true
    page.traverseesFirmin = Number(plus.traverseesFirmin) || 0
    // Les choses déjà posées.
    for (const id of new Set(mots(plus.posees).filter((x) => page.ORDRE.includes(x)))) {
      const fente = page.places.suivant()
      if (!fente) break
      const g = page.porterPlanche(id, fente)
      g.jouer(g.duree)
      page.places.occupes.add(fente)
      page.posees.push(id)
    }
    for (const id of new Set(mots(plus.fagots).filter((x) => page.FAGOTS.includes(x)))) {
      const place = page.TAS_CHANTIER[page.saulesApportes.length]
      if (!place) break
      const o = page.HM(`fagot.${id}`), [x, z, y] = place
      page.tas.splice(page.tas.indexOf(id), 1)
      page.fagotsPartis.add(id)
      page.saulesApportes.push(o)
      o.position.set(x, page.HU.sol(x, z) + y, z)
    }
    page.tas.forEach((id, k) => page.HM(`fagot.${id}`).position.copy(page.TAS[k]))
    if (page.joue('le-plan-du-barrage')) { page.chantier.montrer(true); page.planHutte.racine.visible = true }
    page.voirBarrage()
    page.voirPasserelle()
    page.radeau.montrer(page.etatDuRadeau(), page.etat.sacoche.includes('corde') ? 'corde' : 'lianes')
    for (const [fin, debut] of page.PAIRES) if (page.joue(`recoller.${fin}`)) {
      const o = page.GR.morceau(fin), c = page.GR.dansLaCase(debut)
      o.position.copy(c.pos)
      o.tour.copy(c.q)
      page.recolles.add(fin)
    }
    page.etatDuPont()
    // Les gens de la rive, d'après la voie prise (là où la dernière scène les a laissés).
    const v = page.voie(), aLaDispute = page.propose('la-dispute')
    page.plume.racine.position.copy(page.aLEst ? page.auSol(6.6, 0.95) : page.auSol(...(aLaDispute ? page.AU_BOUT_DU_CHEMIN : page.CARREFOUR)))
    page.lacets.set(page.plume, page.aLEst ? Math.PI / 2 : 1.9)
    page.lolaALaLucarne(!page.joue('plan-recolle'))
    page.firmin.racine.visible = true
    page.lacets.set(page.augustin, 1.3)
    const nageant = (id: string, p: Vector3, lacet: number) => page.amener(id, 'riviere.rive-ouest', p, lacet, true)
    if (v === 'aucune') {
      page.auxPoutres()
      page.tirage = aLaDispute
      if (aLaDispute) page.fachesTousDeux()
      else for (const b of [page.augustin, page.firmin]) page.tourner(b, page.plume.racine.position)
    } else if (page.firminPorte()) {
      nageant('firmin', page.PLACES.firmin.clone().setY(EAU), -2.6)
      nageant('brindille', new Vector3(-0.9, EAU, 1.9), 2.6)
      nageant('copeau', new Vector3(1.1, EAU, 2.05), -2.7)
      for (const id of ['augustin', 'firmin']) page.humeurs.set(id, { content: 1 })
    } else if (v === 'augustin') {
      for (const id of ['firmin', 'brindille', 'copeau'] as const) nageant(id, page.BOUDENT[id].clone(), 0)
      page.castorsDos()
    } else page.amener('firmin', 'riviere.hutte', page.FIRMIN_H.clone().setY(page.HU.sol(page.FIRMIN_H.x, page.FIRMIN_H.z)), 0.6)
    if (v === 'augustin' && page.etat.faits['pont.etat'] === 'repare' && ou !== 'A') { page.monde.train.roule = true; page.monde.train.depart = page.horloge }

    if (page.joue('berge-aux-saules') && page.etat.faits.radeau !== 'au-ponton') page.ecureuilsAuChantier()

    if (ou === 'A') {
      page.augustin.racine.position.copy(page.PLACES.augustinPoutre)
      page.plume.racine.position.copy(page.PLACES.plumeAttente)
      page.lacets.set(page.plume, Math.PI / 2)
      page.cam.poser(page.VUES.pont)
      await page.fondu(0)
      await page.solutionA(true)
      page.aLEst = true
    } else if (ou === 'B') {
      await page.solutionB()
      page.aLEst = true
    } else if (ou === 'C') {
      page.cam.poser(page.VUES.carrefour)
      await page.fondu(0)
      if (await page.solutionC(true)) return page.finir()
    } else if (ou === 'grenier') {
      page.cam.poser(page.VUES.carrefour)
      await page.fondu(0)
      await page.auGrenier()
    } else if (!page.aLEst || page.pontPraticable()) {
      page.cam.poser(page.VUES[page.aLEst ? 'est' : aLaDispute ? 'appels' : 'carrefour'])
      await page.fondu(0)
    }
    // (Voie B, de l'autre côté : auBoutDuPont rouvre l'image chez les castors.)
    return page.rive()
  }

  return { garderIci, reprendre }
}
