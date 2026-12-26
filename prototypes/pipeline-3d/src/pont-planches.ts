// Au pont, la voie A : la notice lue, cinq planches portées et posées dans l'ordre, puis la traversée. Les castors boudent dans l'eau.
import { Vector3 } from 'three'
import { leave, step, waiting } from '../../../src/adventure/noyau/actions'
import { issueInOrder, type Geste } from '../../../src/adventure/noyau/gestes'
import { PAROLES_PONT } from '../../../src/adventure/histoire/pont'
import { params } from './page'
import { jouerSon } from './farces'
import { PorterPoser } from './porter'
import { IssueDouce } from './poser'
import { EAU } from './riviere-relief'
import type { Objet } from './tableau'
import type { PagePont } from './pont-page'

export function monterPlanches(page: PagePont) {

  // ─── A : porter et poser une planche ─────────────────────────────────────────────────────────────
  /** Elle tient la planche un peu décentrée : en la posant, sa hanche entrait dans le râtelier, juste à côté. */
  const DECALE = 0.08
  const devantPlanche = (o: Objet) => new Vector3(o.position.x + DECALE, page.PASSE_Y, 0.88)
  /** Le geste qui porte une planche du râtelier à une place du pont (Plume est posée devant elle). */
  function porterPlanche(id: string, fente: string): PorterPoser {
    page.trajets.delete(page.plume)
    page.plume.racine.position.copy(devantPlanche(page.T.objets.get(`planche.${id}`)!))
    page.plume.racine.rotation.y = 0
    page.lacets.set(page.plume, 0)
    page.T.def.geste = { qui: 'plume', fait: 'porter-poser', objet: `planche.${id}`, main: 'L', dans: 'pont', fente, decale: DECALE }
    return new PorterPoser(page.T)
  }
  async function planche(id: string): Promise<void> {
    // Prendre : le moteur le propose si Plume a les ailes libres (après une mauvaise place, elle « tient » encore la planche
    // que le moteur ne distingue pas des autres : elle en reprend une au râtelier, sans rien lui demander).
    if (!page.etat.mains.includes('planche')) { page.jouer('prendre-une-planche'); page.etat = step(page.H, page.etat, page.ctx, 'prise') }
    const o = page.T.objets.get(`planche.${id}`)!
    const fente = page.places.suivant()!
    // Devant la planche, face au râtelier (vers l'aval).
    await page.sautiller(page.plume, [new Vector3(o.position.x + DECALE, page.PASSE_Y, 0.75)], 0.25)      // par le milieu : son aile entrait dans le garde-corps
    // Elle se tourne là, au large des planches, puis s'approche de face : en se tournant tout près, sa hanche y entrait.
    const l0 = page.plume.racine.rotation.y, tour = Math.atan2(Math.sin(l0), Math.cos(l0))
    for (let k = 1; k <= 8; k++) { page.lacets.set(page.plume, tour * (1 - page.lisse(k / 8))); await page.attendre(0.035) }
    await page.sautiller(page.plume, [devantPlanche(o)], 0.25)
    const g = porterPlanche(id, fente)
    page.noter(`Plume porte la planche de ${page.NOMS[id]} (${g.choix.sauts} sauts, chute ${g.choix.chute} m)`)
    // Pendant qu'elle porte, Augustin va déjà à la place suivante sur sa poutre (raccourci, 21/12).
    const xFente = page.pont.emplacement(fente).pos.x
    void page.sautiller(page.augustin, [new Vector3(xFente - 0.05, 0.07, 0.12)], 0.25).then(() => page.tourner(page.augustin, new Vector3(xFente, 0, 2)))
    await page.jouerAnim(g)
    // Le moteur juge : la planche apportée, au rang suivant (l'ordre de la notice).
    page.jouer('poser-une-planche')
    const w = waiting(page.H, page.etat, page.ctx)!
    const issue = issueInOrder(page.H, page.etat, w.pas as Geste, id)
    page.etat = step(page.H, page.etat, page.ctx, issue)
    const o2 = (w.pas as Geste).issues.find((x) => x.id === issue)!
    page.noter(`touché : la planche de ${page.NOMS[id]} → le moteur répond « ${issue} »`)
    page.lacets.set(page.plume, page.plume.racine.rotation.y)
    let relire: (() => Promise<void>) | null = null
    if (o2.aide) {
      // Elle glisse à l'eau. Voie A (trois voies) : Brindille la repêche en cachette et la pousse jusqu'au bord, sous le
      // râtelier ; Plume la remonte. Cadré pour qu'on voie tout (Jérémie, 21/12 : castor invisible, planche qui
      // réapparaissait sans qu'on la voie remonter).
      const brindille = page.B('brindille')
      void page.voir('repeche', 1.0)
      const chute = new IssueDouce(o, new Vector3(0, 0, 1), page.auRatelier.get(id)!, 0.5)
      await page.jouerAnim({ duree: 1.5, jouer: (t) => chute.jouer(t) })
      const dansLEau = new Vector3(o.position.x, EAU - 0.02, 1.75)
      o.position.copy(dansLEau)
      o.racine.visible = true
      o.racine.updateMatrixWorld(true)
      const aide = page.aides.erreur('notice-du-pont', o2.dit!)
      if (aide.relire) relire = () => page.dire(aide.qui, aide.texte)      // dite devant la notice, une fois la planche revenue
      else void page.dire(aide.qui, aide.texte, true)      // une aide : coupée, elle reste écrite
      if (page.ICI(brindille)) {
        // Brindille nage jusqu'à la planche, plonge le nez dessous et la renvoie d'un coup de queue sur le passage.
        tenirBouder(false)
        page.noter('Brindille nage jusqu’à la planche')
        await page.nager(brindille, new Vector3(dansLEau.x + 0.15, EAU, dansLEau.z + 0.35), 1.0)
        page.tourner(brindille, new Vector3(dansLEau.x, EAU, 0))
        await page.gens.get('brindille')!.vie.jouer('repecher')
        page.noter('Brindille renvoie la planche sur le passage')
        void page.gens.get('brindille')!.vie.jouer('queue')
      } else page.noter('la planche remonte sur le passage')
      // La planche remonte en arc jusqu'au râtelier (on la voit monter), Plume la rattrape.
      const r = page.auRatelier.get(id)!
      const de = o.position.clone(), q0 = o.tour.clone()
      void page.gens.get('plume')!.vie.jouer('sursauter')
      await page.pendant(1.1, (u) => { const k = page.lisse(u); o.position.lerpVectors(de, r.pos, k); o.position.y += Math.sin(u * Math.PI) * 1.1; o.tour.slerpQuaternions(q0, r.q, k); o.racine.updateMatrixWorld(true) })
      if (page.ICI(brindille)) void page.nager(brindille, BOUDENT.brindille.clone(), 1.4).then(() => castorsDos())
      if (page.etat.enCours) page.etat = leave(page.H, page.etat, page.ctx)
    } else {
      page.aides.reussi('notice-du-pont')
      page.places.occupes.add(fente)
      page.posees.push(id)
      // Augustin, déjà à la place, cloue (toc toc) ; puis un mot sur l'enfant pendant que Plume retourne au râtelier.
      void page.gens.get('augustin')!.vie.jouer('pencher')
      await page.attendre(0.35)
      const reste = 5 - page.posees.length
      const gesteEnfant = { leo: 'expliquer', lola: 'hourra', lili: 'timide', lino: 'rire', lulu: 'applaudir' }[id]
      void page.gens.get(id)?.vie.jouer(gesteEnfant ?? 'joie')
      const retour = page.sautiller(page.plume, [page.PLACES.plumeAttente], 0.3)
      if (reste > 0) await page.dire('augustin', reste === 2 ? `${PAROLES_PONT.plusQueDeux} ${PAROLES_PONT.enfants[id]}` : PAROLES_PONT.enfants[id])
      await retour
      page.lacets.set(page.plume, Math.PI / 2)
      await page.derouler()
      return
    }
    await page.sautiller(page.plume, [page.PLACES.plumeAttente], 0.3)
    page.lacets.set(page.plume, Math.PI / 2)
    if (relire) {
      void relire()
      await page.lireDePres(page.NOTICE)
    }
    await page.derouler()
  }
  /** Voie A : les trois castors boudent dans l'eau, en aval du pont (bras croisés, dos tourné à Plume). */
  const BOUDENT = { firmin: new Vector3(-1.4, EAU, 2.9), brindille: new Vector3(0.2, EAU, 3.35), copeau: new Vector3(1.5, EAU, 2.85) }
  function tenirBouder(oui: boolean): void { for (const id of ['firmin', 'copeau', 'brindille']) page.gens.get(id)!.vie.tenir('bouder', oui ? 1 : 0) }
  function castorsDos(): void {
    for (const id of ['firmin', 'copeau', 'brindille'] as const) { const b = page.B(id); page.lacets.set(b, Math.atan2(b.racine.position.x - page.plume.racine.position.x, b.racine.position.z - page.plume.racine.position.z)) }
    tenirBouder(true)
    page.humeurs.set('firmin', { fache: 0.5 })
  }
  async function castorsBoudent(): Promise<void> {
    await page.firminALEau()
    for (const id of ['brindille', 'copeau'] as const) if (!page.ICI(page.B(id))) page.amener(id, 'riviere.rive-ouest', BOUDENT[id].clone().setZ(BOUDENT[id].z + 2.5), Math.PI, true)
    void page.voir('boudent', 1.6)
    await Promise.all((['firmin', 'brindille', 'copeau'] as const).map((id) => page.nager(page.B(id), BOUDENT[id].clone(), 1.6)))
    castorsDos()
    await page.attendre(1.6)
  }
  async function solutionA(reprise = false): Promise<void> {
    page.humeurs.set('augustin', { triste: 0.15 })
    if (!reprise) { page.jouer('lire-la-notice'); await page.derouler() }
    // Augustin va sur la poutre, près du trou ; Plume monte sur le passage, devant le râtelier.
    void page.voir('pont', 2.4)
    void page.sautiller(page.augustin, [new Vector3(-6.2, 0, 0.1), new Vector3(-5.4, 0.1, 0.1), new Vector3(-1.8, 0.1, 0.1), page.PLACES.augustinPoutre], 0.4)
    await page.sautiller(page.plume, [page.auSol(-6.0, 0.86), new Vector3(-5.3, page.PASSE_Y, 0.72), page.PLACES.plumeAttente], 0.4)
    page.lacets.set(page.plume, Math.PI / 2)
    // (Reprise après la dernière planche : il ne reste qu'à passer.)
    const aPoser = page.etat.faits['pont.etat'] !== 'repare'
    if (aPoser) {
      page.montrerRelire(page.NOTICE)
      await page.dire(PAROLES_PONT.prendre.qui, PAROLES_PONT.prendre.texte, true)
    }
    // T2 : les planches, jusqu'à ce que le pont soit réparé (le moteur le dit).
    while (page.etat.faits['pont.etat'] !== 'repare') {
      page.garderIci('A')
      const libres = page.ORDRE.filter((id) => !page.posees.includes(id))
      const vers = await page.choisirDePres(libres.map((id) => ({ vers: `planche:${id}`, objet: `planche.${id}#nom`, plaque: page.prenoms.get(id)! })), 'ratelier')
      void page.voir('pont', 1.2)
      await planche(vers.slice(8))
    }
    page.montrerRelire(null)
    // E6 : les enfants acclament le pont.
    for (const d of aPoser ? PAROLES_PONT.repare : []) {
      const g = ({ lola: 'hourra', lino: 'rire' } as Record<string, string>)[d.qui]
      if (g) void page.gens.get(d.qui)?.vie.jouer(g)
      await page.dire(d.qui, d.texte, true, d.qui === 'augustin' ? 'non' : undefined)
    }
    await page.rocherAvantDeTraverser()
    for (const id of page.ENFANTS) void page.gens.get(id)!.vie.jouer('applaudir')
    page.garderIci('A')
    if (!params.has('muet')) jouerSon('sifflet')      // le train attend, à côté
    if (await page.passerEnTrain()) return
    await traverserLePont()
  }
  /** Plume traverse le pont réparé ; le petit train passe derrière elle. */
  /** Le passage a un garde-corps de chaque côté (z 0,40 et 1,31) : Plume, ailes ouvertes à chaque saut, tient juste entre les
   *  deux (sonde, 22/12 : une aile dedans dès z 0,72 ou 0,98). */
  const MILIEU_DU_PASSAGE = () => [new Vector3(-0.3, page.PASSE_Y, 0.85), new Vector3(2.5, page.PASSE_Y, 0.85), new Vector3(5.6, page.PASSE_Y, 0.83), page.auSol(6.6, 0.95)]
  async function traverserLePont(): Promise<void> {
    void page.voir('traverse', 2.4)
    // Augustin a sauté sur le passage, trop étroit pour deux : il se range sur les rails et la laisse passer, puis y
    // remonte avant le petit train.
    const ici0 = page.augustin.racine.position.clone()
    const gene = Math.abs(ici0.x) < 2.5 && ici0.z > 0.5
    if (gene) await page.bondir(page.augustin, new Vector3(ici0.x, 0.07, 0.12))
    await page.sautiller(page.plume, MILIEU_DU_PASSAGE(), 0.4)
    if (gene) { await page.bondir(page.augustin, ici0); page.tourner(page.augustin, page.plume.racine.position) }
    page.monde.train.roule = true
    page.monde.train.depart = page.horloge
    if (!params.has('muet')) { jouerSon('sifflet'); page.monde.train.tchou = () => jouerSon('tchou') }
    void page.gens.get('plume')!.vie.jouer('joie')
    // Voie A : le petit train passe le pont réparé (il vient de la gare, traverse, file vers la halte de l'est) ; la caméra
    // le suit, les enfants applaudissent.
    if (page.etat.faits['riviere.voie'] === 'augustin') {
      void page.voir('train', 2.0)
      await page.attendre(5)
      page.jouerTous(page.ENFANTS.filter((id) => page.ICI(page.B(id))), 'applaudir')
      void page.gens.get('plume')!.vie.jouer('joie')
      await page.attendre(7)
    } else await page.attendre(4)
    page.monde.train.tchou = null
  }

  return { castorsBoudent, MILIEU_DU_PASSAGE, solutionA, porterPlanche, BOUDENT, castorsDos }
}
