// Au pont, la voie B : chez Firmin, les fagots de saule poussés jusqu'à lui, puis le barrage monté d'après son plan (barrage-plan.ts).
import { Vector3 } from 'three'
import { leave, step, waiting } from '../../../src/adventure/noyau/actions'
import { issueAt, type Geste } from '../../../src/adventure/noyau/gestes'
import { PAROLES_BARRAGE } from '../../../src/adventure/histoire/pont'
import { ELEMENTS, type Element as ElementBarrage } from './barrage-plan'
import { CHANTIER, type PlaceChantier } from './barrage'
import { jalonner } from './navigation'
import type { Objet } from './tableau'
import type { PagePont } from './pont-page'

export function monterFagots(page: PagePont) {

  // ─── B : les fagots, poussés jusqu'à Firmin ───────────────────────────────────────────────────────
  const FAGOTS = (page.ix.defis.get('liste-des-fagots')!.attendu as { parmi: string[] }).parmi
  /** Le tas : six places (trois en bas, deux au-dessus, une en haut), remplies dans l'ordre ; ce qui part fait tomber le reste. */
  const TAS = FAGOTS.map((id) => page.HM(`fagot.${id}`).position.clone())
  const tas: string[] = [...FAGOTS]
  const fagotsPartis = new Set<string>()
  const glisses = new Map<Objet, { de: Vector3; a: Vector3; t: number; d: number; tenir?: () => void }>()
  function tasser(): Promise<void> {
    const fins: Promise<void>[] = []
    tas.forEach((id, k) => {
      const o = page.HM(`fagot.${id}`)
      if (o.position.distanceTo(TAS[k]) > 0.005) fins.push(new Promise((tenir) => glisses.set(o, { de: o.position.clone(), a: TAS[k].clone(), t: 0, d: 0.5, tenir })))
    })
    return Promise.all(fins).then(() => undefined)
  }
  function cheminSol(pts: [number, number][]): Vector3[] {
    const j = jalonner(pts.map(([x, z]) => new Vector3(x, 0, z)), 0.08)
    return j.map((p) => p.setY(page.sol(p.x, p.z)))
  }
  function surChemin(ch: Vector3[], long: number[], s: number): { p: Vector3; dir: Vector3 } {
    let i = 1
    while (i < ch.length - 1 && long[i] < s) i++
    const u = Math.max(0, Math.min(1, (s - long[i - 1]) / Math.max(1e-6, long[i] - long[i - 1])))
    return { p: ch[i - 1].clone().lerp(ch[i], u), dir: ch[i].clone().sub(ch[i - 1]).normalize() }
  }
  const FIRMIN_H = new Vector3(-3.15, 0, -1.75)
  async function fagot(id: string): Promise<void> {
    const o = page.HM(`fagot.${id}`)
    const x0 = o.position.x
    // Plume vient devant le tas, tire le fagot hors du tas (les autres tombent à sa place), puis le pousse vers Firmin.
    void page.voir('h-fagots', 1.0)
    // Toujours AUTOUR du tas (il va de x -4,9 à -4,03 et de z -0,39 à 0,69), par le côté de l'eau : tout droit, Plume et son
    // fagot passaient au travers (Jérémie, 22/12).
    await page.sautiller(page.plume, [page.auSol(-3.45, 1.3), page.auSol(x0 + 0.1, 1.65)], 0.3)
    page.tourner(page.plume, new Vector3(x0, 0, 0))
    void page.gens.get('plume')!.vie.jouer('pencher')
    tas.splice(tas.indexOf(id), 1)
    await new Promise<void>((tenir) => glisses.set(o, { de: o.position.clone(), a: page.auSol(x0, 0.85), t: 0, d: 0.7, tenir }))
    void tasser()
    const ch = cheminSol([[x0, 0.85], [-4.05, 1.05], [-3.5, 0.6], [-3.5, -0.95]])
    const long = [0]
    for (let k = 1; k < ch.length; k++) long.push(long[k - 1] + ch[k].distanceTo(ch[k - 1]))
    page.pousse = { o, chemin: ch, long, avance: 1.0 }
    void page.voir('h-barrage', 2.2)
    const derriere = cheminSol([[x0 + 0.1, 1.65], [-3.9, 1.65], [-3.45, 1.3], [-3.45, 0.05]])
    await page.sautiller(page.plume, derriere.filter((_, k) => k % 3 === 0).concat(derriere.at(-1)!), 0.3)
    page.pousse = null
    page.lacets.set(page.plume, Math.PI)
    page.tourner(page.firmin, o.position)
    // Le moteur juge le bois apporté.
    page.jouer('poser-un-fagot')
    const w = waiting(page.H, page.etat, page.ctx)!
    const issue = id.replace(/-\d+$/, '')
    page.etat = step(page.H, page.etat, page.ctx, issue)
    const o2 = (w.pas as Geste).issues.find((x) => x.id === issue)!
    page.noter(`touché : le fagot « ${id} » → le moteur répond « ${issue} »`)
    if (o2.aide) {
      const aide = page.aides.erreur('liste-des-fagots', o2.dit!)
      await page.dire(aide.qui, aide.texte, true, 'non')
      if (page.etat.enCours) page.etat = leave(page.H, page.etat, page.ctx)
      // Firmin le repose sur le tas (le fagot y retourne en haut).
      tas.push(id)
      void page.sautiller(page.plume, [page.auSol(-3.45, 1.3)], 0.3)
      await page.attendre(0.3)
      o.racine.rotation.y = 0
      o.racine.userData.s = 0
      await new Promise<void>((tenir) => glisses.set(o, { de: o.position.clone(), a: TAS[tas.length - 1].clone(), t: 0, d: 1.1, tenir }))
      if (aide.relire) await page.lireDePres(page.LISTE)
    } else {
      page.aides.reussi('liste-des-fagots')
      // Copeau le tire jusqu'au tas du chantier, sur la berge près de Firmin (le barrage se monte ensuite, d'après le plan).
      fagotsPartis.add(id)
      void page.gens.get('firmin')!.vie.jouer('joie')
      const [tx, tz, ty] = page.TAS_CHANTIER[page.saulesApportes.length]
      page.saulesApportes.push(o)
      o.racine.rotation.y = 0
      o.racine.userData.s = 0
      await new Promise<void>((tenir) => glisses.set(o, { de: o.position.clone(), a: page.auSol(tx, tz).add(new Vector3(0, ty, 0)), t: 0, d: 1.0, tenir }))
      await page.attendre(0.4)
      await page.derouler()
    }
    if (!page.etat.faits.passerelle) { await page.sautiller(page.plume, [page.auSol(-3.4, 0.6)], 0.3); page.tourner(page.plume, FIRMIN_H) }
  }
  /** Ce que Firmin a déjà nommé : une place ratée ne le fait pas répéter. */
  const nommes = new Set<ElementBarrage>()
  /** Un élément du barrage : les castors l'apportent devant les piquets ; l'enfant touche une place ; le moteur juge. */
  async function monter(e: ElementBarrage): Promise<void> {
    void page.voir('h-chantier', 1.2)
    // Firmin le nomme pendant qu'il arrive, avant que l'enfant ait la main.
    const nommer = async () => { if (nommes.has(e)) return; nommes.add(e); await page.attendre(0.8); await page.dire(PAROLES_BARRAGE[e].qui, PAROLES_BARRAGE[e].texte, false, 'diriger') }
    await Promise.all([page.chantier.apporter(e), nommer()])
    page.tourner(page.plume, new Vector3(0, 0, -1.5))
    await page.attendre(0.8)                    // on voit d'abord ce que les castors apportent
    const cases = new Map((page.ix.elements.get('chantier-du-barrage')?.cases ?? []).map((c) => [c.id, c.etiquette ?? c.id]))
    const vers = await page.choisirDePres(CHANTIER.PLACES.map((p) => ({ vers: `place:${p}`, objet: `chantier#place.${p}`, plaque: page.ecritDe(page.HM('chantier').racine, cases.get(p)) })), 'h-chantier')
    void page.voir('h-chantier', 0.8)
    const place = vers.slice(6) as PlaceChantier
    page.jouer(`monter.${e}`)
    const w = waiting(page.H, page.etat, page.ctx)!
    const issue = issueAt(page.H, w.pas as Geste, place)
    const o2 = (w.pas as Geste).issues.find((x) => x.id === issue)!
    page.noter(`touché : ${e} → ${place} ; le moteur répond « ${issue} »`)
    page.etat = step(page.H, page.etat, page.ctx, issue)
    await page.chantier.poser(e, place, !o2.aide)
    if (o2.aide) {
      const aide = page.aides.erreur('plan-du-barrage', o2.dit!)
      await page.dire(aide.qui, aide.texte, true, 'non')
      if (aide.relire) await page.lireDePres(page.PLAN_BARRAGE)
      if (page.etat.enCours) page.etat = leave(page.H, page.etat, page.ctx)
    } else {
      page.aides.reussi('plan-du-barrage')
      void page.gens.get('firmin')!.vie.jouer('oui')
      await page.derouler()
    }
  }
  /** De la berge ouest à l'autre bout du barrage : derrière Firmin, sur l'ancrage de branches, puis sur les poutres. */
  // (D'abord au large du bout du tas : en biais, son aile frôlait le fagot du bas.)
  const SUR_LE_BARRAGE: [number, number][] = [[-3.42, -0.45], [-3.72, -1.15], [-3.95, -2.1], [-3.62, -2.6]]
  /** Un point du chemin de poutres (la hauteur prise sur une poutre : le milieu tombe dans le joint entre les deux). */
  const surLesPoutres = (x: number) => new Vector3(x, page.HU.sol(x, -2.5), -2.6)
  async function solutionB(): Promise<void> {
    await page.changerDeLieu('riviere.hutte', 'h-large', [-3.9, 2.4, Math.PI], [], [['firmin', FIRMIN_H.x, FIRMIN_H.z, 0.6]])
    page.firmin.racine.visible = true
    await page.sautiller(page.plume, [page.auSol(-3.7, 1.3), page.auSol(-3.4, 0.6)], 0.35)
    page.tourner(page.plume, FIRMIN_H)
    // (Une partie reprise ici : Firmin a déjà parlé, des fagots ou des couches sont posés.)
    if (page.etat.lieu !== 'riviere.hutte') page.passer('riviere.hutte')
    if (!page.joue('chez-firmin')) { page.jouer('chez-firmin'); await page.derouler() }
    page.montrerRelire(page.LISTE)
    await page.sautiller(page.plume, [...page.DEVANT_LE_TAS().reverse(), page.auSol(-3.4, 0.6)], 0.3)
    page.tourner(page.plume, FIRMIN_H)
    // T3 : les fagots, tant que le moteur en demande (trois saules).
    while (page.propose('poser-un-fagot')) {
      page.garderIci('B')
      const vers = await page.choisirDePres(tas.map((id) => ({ vers: `fagot:${id}`, objet: `fagot.${id}#nom`, plaque: page.ecritDe(page.HM(`fagot.${id}`).racine) })), 'h-fagots')
      await fagot(vers.slice(6))
    }
    // Les trois saules sont au tas du chantier : on touche le chantier, Firmin tend son plan (lu de près).
    if (!page.joue('le-plan-du-barrage')) {
      page.garderIci('B')
      void page.voir('h-chantier', 1.4)
      await page.attendreToucher([{ vers: 'jouer:le-plan-du-barrage', objets: ['chantier'] }])
      page.jouer('le-plan-du-barrage')
      await page.derouler()
    }
    page.montrerRelire(page.PLAN_BARRAGE)
    // Monter le barrage d'après le plan : un élément à la fois (le moteur dit lequel), jusqu'à la passerelle.
    while (!page.etat.faits.passerelle) {
      page.garderIci('B')
      const m = ELEMENTS.find((x) => page.propose(`monter.${x}`))
      if (!m) throw new Error('le moteur ne propose aucun élément du barrage')
      await monter(m)
    }
    page.montrerRelire(null)
    // La passerelle est là : on la touche pour passer de l'autre côté.
    page.garderIci('B')
    void page.voir('h-passerelle', 1.4)
    await page.attendreToucher([{ vers: 'passerelle', objets: ['passerelle'], repere: true }])
    await page.sautiller(page.plume, SUR_LE_BARRAGE.map(([x, z]) => page.auSol(x, z)), 0.35)
    void page.voir('h-traverse', 1.8)
    await page.sautiller(page.plume, [surLesPoutres(-2.75), surLesPoutres(3.4), page.auSol(3.72, -2.57), page.auSol(...page.HUTTE_EST)], 0.35)
    void page.gens.get('plume')!.vie.jouer('joie')
    // Le moteur : la rive est, par la passerelle (la sortie de la rive ouest « par le pont », franchissable).
    page.passer('riviere.rive-ouest')
    await page.arriver('riviere.rive-est')
    await page.attendre(1.6)
  }

  return { FIRMIN_H, solutionB, fagotsPartis, FAGOTS, tas, TAS, glisses, surChemin }
}
