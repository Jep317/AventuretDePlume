// Au pont, le grenier du moulin (lot J1) : le vieux plan déchiré à recoller avec Lola, puis la passe au tas de poutres.
import { Box3, Quaternion, Vector3, type Mesh } from 'three'
import { leave, step, waiting } from '../../../src/adventure/noyau/actions'
import { issueAt, type Geste } from '../../../src/adventure/noyau/gestes'
import type { Touchable } from './navigation'
import { relancer, type Relance } from './relance'
import { IssueDouce } from './poser'
import { hauteur } from './riviere-relief'
import type { Objet } from './tableau'
import { VITE, type PagePont } from './pont-page'

export function monterLeGrenier(page: PagePont) {
  /** Ce que la page fait glisser d'elle-même (un morceau qui vole jusqu'aux ailes de Plume, jusqu'à sa case ; l'issue douce). */
  const pistes = new Set<{ f: (t: number) => unknown; d: number; t: number; tenir: () => void }>()
  const piste = (d: number, f: (t: number) => unknown) => new Promise<void>((tenir) => pistes.add({ f, d, t: 0, tenir }))
  /** Pendant qu'on lit les cases de près : la place du morceau tenu, à droite du cadre (points d'écran), devant la caméra. */
  const MARGE_TENU = 250
  const aCote = () => {
    const c = page.R.camera
    c.updateMatrixWorld()
    const d = new Vector3(1 - MARGE_TENU / innerWidth, 0.1, 0.5).unproject(c).sub(c.position).normalize()
    return c.position.clone().addScaledVector(d, 0.45)
  }
  /** Ce que Plume tient : devant elle, du côté de la caméra, à `loin` du milieu de son corps, toujours, même quand elle tourne
   *  (plus près, la feuille ou la corde lui entrait dans le ventre). */
  const dansLesAiles = (loin?: number) => {
    const r = page.plume.racine, vers = page.R.camera.position.clone().sub(r.position).setY(0).normalize().multiplyScalar(0.8), face = new Vector3(Math.sin(r.rotation.y), 0, Math.cos(r.rotation.y))
    vers.addScaledVector(face, 0.5).normalize()
    // De côté, son aile dépasse de son corps : la feuille se tient au-delà.
    return vers.multiplyScalar(loin ?? 0.36 + 0.14 * Math.abs(vers.x * face.z - vers.z * face.x)).add(r.position).add(new Vector3(0, 0.42, 0))
  }
  /** Un morceau qui passe trop près de Plume la contourne (elle se tourne ou sautille plus vite qu'il ne la suit). */
  const horsDuVentre = (p: Vector3, o: Objet): Vector3 => {
    const r = page.plume.racine.position, x = p.x - r.x, z = p.z - r.z, d = Math.hypot(x, z)
    if (d < 0.01) return p
    // Vue de la tranche (à plat, ou de côté), la feuille s'avance vers elle de toute sa demi-largeur.
    const u = new Vector3(x / d, 0, z / d), b = demiFeuille(o), loin = Math.max(0.35, 0.25 + b.x * Math.abs(u.dot(new Vector3(1, 0, 0).applyQuaternion(o.tour))) + b.z * Math.abs(u.dot(new Vector3(0, 0, 1).applyQuaternion(o.tour))))
    if (d < loin && p.y > r.y && p.y < r.y + 0.9) { p.x = r.x + u.x * loin; p.z = r.z + u.z * loin }
    return p
  }
  const demis = new Map<Objet, Vector3>()
  /** La moitié de la largeur et de la longueur d'un morceau (son repère). */
  const demiFeuille = (o: Objet): Vector3 => {
    let b = demis.get(o)
    if (!b) {
      const boite = new Box3()
      o.racine.updateMatrixWorld(true)
      const inv = o.racine.matrixWorld.clone().invert()
      o.racine.traverse((m) => { const g = (m as Mesh).geometry; if (g) { g.computeBoundingBox(); boite.union(g.boundingBox!.clone().applyMatrix4(inv.clone().multiply(m.matrixWorld))) } })
      demis.set(o, (b = boite.getSize(new Vector3()).multiplyScalar(0.5 * o.racine.scale.x)))
    }
    return b
  }
  function envoler(o: Objet, a: Vector3, q: Quaternion, d: number): Promise<void> {
    const de = o.position.clone(), q0 = o.tour.clone()
    return piste(d, (t) => { const u = page.lisse(Math.min(1, t / d)); o.position.lerpVectors(de, a, u); o.position.y += Math.sin(u * Math.PI) * 0.08; o.tour.slerpQuaternions(q0, q, u); horsDuVentre(o.position, o) })
  }
  const recolles = new Set<string>()
  const FACE = new Quaternion(), HAUT = new Vector3(0, 1, 0)
  // Relances (validées par Jérémie le 22/12) : si rien n'est touché, Lola puis Plume relancent, sans rien désigner (ni
  // lueur, ni doigt). Deux au plus par attente ; tout toucher (une farce comprise) remet le compte à zéro ; jamais sur
  // une parole.
  const RELANCES_MORCEAUX: Relance[] = [
    { apres: 10, dire: () => page.dire('lola', 'Regarde tous ces bouts de papier par terre !', true) },
    { apres: 15, dire: () => page.dire('plume', 'Je ramasse un bout de papier, et je cherche son autre moitié.', true) },
  ]
  const RELANCES_CASE: Relance[] = [{ apres: 10, dire: () => page.dire('lola', 'Sur quel début de mot il va ?', true) }]
  /** Attend un toucher ; tant qu'il ne vient pas, dit les relances (src/relance.ts), chacune après son délai de silence. */
  function attendreToucherRelance(touchables: Touchable[], relances: Relance[]): Promise<Touchable> {
    const attente = page.attendreToucher(touchables)
    relancer(attente, relances, page.occupe)
    return attente
  }
  /** Où Plume se tient pendant le puzzle : au bout de la table, côté droit (elle ne cache ni le cadre ni les morceaux). */
  const PLUME_G: [number, number] = [0.99, -0.15]
  /** Le grenier est étroit : ses chemins autour de la table sont posés un par un, mesurés contre la table, le toit et le
   *  bric-à-brac (sonde, 22/12). De sa place : le couloir du bout de la table, puis devant, puis là où elle ramasse. */
  const COULOIR_G: [number, number][] = [[1.0, 0.27], [0.78, 0.62]]
  const CHEMINS_G: Record<string, [number, number][]> = {
    trappe: [...COULOIR_G, page.GR.trappe.en],
    'morceau.1': [...COULOIR_G, [-0.6, 0.64], [-0.68, 0.57]],
    'morceau.2': [],
    'morceau.3': [...COULOIR_G, [0.1, 0.6]],
    'morceau.4': [COULOIR_G[0], [0.82, 0.49]],
    'morceau.5': [...COULOIR_G, [-0.3, 0.62]],
    'morceau.6': [COULOIR_G[0], [0.83, 0.41]],
  }
  async function allerG(ou: string): Promise<void> { if (CHEMINS_G[ou].length) await page.sautiller(page.plume, CHEMINS_G[ou].map((c) => page.auSol(...c)), 0.3) }
  /** Revenir à sa place, par le même chemin à l'envers. */
  async function revenirG(ou: string): Promise<void> {
    if (CHEMINS_G[ou].length) await page.sautiller(page.plume, [...CHEMINS_G[ou].slice(0, -1).reverse(), PLUME_G].map((c) => page.auSol(...c)), 0.3)
    page.lacets.set(page.plume, -Math.PI / 2)
  }
  /** Où Lola se tient : derrière la table, face à Plume (elle a posé l'enveloppe ; elle regarde). */
  const LOLA_G: [number, number] = [-0.3, -0.82]
  /** Le mot entier, tel que Plume le lit (« ri » + « viere » → « rivière »). Proposé, à relire en jeu. */
  const MOT_ENTIER: Record<string, string> = { riviere: 'rivière' }
  const motEntier = (debut: string, fin: string) => MOT_ENTIER[debut + fin] ?? debut + fin
  /** Un morceau : Plume va le ramasser par terre, revient devant la table ; on touche la case où il va ; le moteur juge. */
  async function recoller(fin: string): Promise<void> {
    const o = page.GR.morceau(fin)
    const d = page.GR.parTerre(fin).pos
    await allerG(o.id)
    page.tourner(page.plume, d)
    void page.gens.get('plume')!.vie.jouer('pencher')
    await page.attendre(0.5)
    await envoler(o, dansLesAiles(), o.tour.clone(), 0.5)
    page.tenu = o
    await revenirG(o.id)
    // Les débuts de mots se lisent de près (lot CR1) ; le morceau tenu vient à côté du cadre, dans la marge de droite.
    const libres = page.PAIRES.filter(([f]) => !recolles.has(f)).map(([, debut]) => debut)
    void page.pres.ouvrir(libres.map((debut) => ({ id: `case:${debut}`, plaque: page.DEBUTS.get(debut)! })), {
      cacher: [page.plume.racine, page.B('lola').racine], avec: [page.GR.cadre.racine], duree: 1.2 / VITE, marges: { droite: MARGE_TENU },
    })
    const t = await attendreToucherRelance(libres.map((debut) => ({ vers: `case:${debut}`, zones: [page.GR.zoneCase(debut)] })), RELANCES_CASE)
    const debut = t.vers.slice(5)
    page.tenu = null
    page.pres.fermer()
    void page.voir('g-cadre', 0.8)
    const c = page.GR.dansLaCase(debut)
    await envoler(o, c.pos, c.q, 0.7)
    // Le moteur juge : la fin de mot apportée, contre le début de la case visée.
    page.jouer(`recoller.${fin}`)
    const w = waiting(page.H, page.etat, page.ctx)!
    const issue = issueAt(page.H, w.pas as Geste, debut)
    page.etat = step(page.H, page.etat, page.ctx, issue)
    const o2 = (w.pas as Geste).issues.find((x) => x.id === issue)!
    page.noter(`touché : « ${fin} » sur « ${debut} » → le moteur répond « ${issue} »`)
    if (o2.aide) {
      // Ça ne fait pas un mot : le morceau glisse de la table, tombe doucement et revient où il était, par terre.
      const doux = new IssueDouce(o, new Vector3(0, 0, 1), page.GR.parTerre(fin), 0.28)
      await piste(doux.duree, (u) => doux.jouer(u))
      if (o2.dit) await page.dire(o2.dit.qui, o2.dit.texte, true, 'hausser')
      if (page.etat.enCours) page.etat = leave(page.H, page.etat, page.ctx)
    } else {
      recolles.add(fin)
      void page.gens.get('lola')!.vie.jouer('hourra')
      // Proposé (J1), à relire en jeu : Plume lit le mot recollé.
      await page.dire('plume', motEntier(debut, fin) + ' !')
      await page.derouler()
    }
  }
  /** Le grenier : Plume entre par la porte du moulin et monte ; Lola la rejoint ; la première fois, l'enveloppe ; puis
   *  les morceaux, jusqu'au plan entier ou jusqu'à ce qu'on redescende par la trappe (rien n'est perdu). */
  async function auGrenier(): Promise<void> {
    const seuil = page.placeMoulin('seuil')
    void page.voir('lucarne', 1.6)
    await page.sautiller(page.plume, [page.auSol(seuil.p.x, seuil.p.z)], 0.4)
    const L = page.GR.places.lola
    await page.changerDeLieu('riviere.grenier', 'g-large', [page.GR.trappe.en[0], page.GR.trappe.en[1], Math.PI], [], [['lola', L.en[0], L.en[1], L.lacet]])
    await revenirG('trappe')
    if (page.etat.lieu !== 'riviere.grenier') await page.arriver('riviere.grenier')
    if (!page.joue('au-grenier')) { page.jouer('au-grenier'); await page.derouler() }
    else if (page.B('lola').racine.position.distanceTo(page.auSol(...LOLA_G)) > 0.1) await page.sautiller(page.B('lola'), [page.auSol(...LOLA_G)], 0.25)
    while (!page.joue('plan-recolle')) {
      page.garderIci('grenier')
      void page.voir('g-morceaux', 1.2)
      const t = await attendreToucherRelance([
        ...page.PAIRES.filter(([f]) => !recolles.has(f)).map(([f]) => ({ vers: `morceau:${f}`, objets: [`morceau.${f}`] })),
        { vers: 'aller:riviere.rive-ouest', zones: [page.GR.trappe.zone] },
      ], RELANCES_MORCEAUX)
      if (t.vers.startsWith('aller:')) break
      await recoller(t.vers.slice(8))
    }
    // Redescendre : devant la porte du moulin. Lola retourne à la lucarne si le plan n'est pas fini.
    if (page.etat.enCours) page.etat = leave(page.H, page.etat, page.ctx)
    await allerG('trappe')
    await page.changerDeLieu('riviere.rive-ouest', 'carrefour', [seuil.p.x, seuil.p.z, seuil.lacet])
    page.lolaALaLucarne(!page.joue('plan-recolle'))
    if (page.joue('plan-recolle')) { void page.gens.get('lola')!.vie.jouer('hourra'); page.M('plan-ouest').racine.visible = false }
    await page.sautiller(page.plume, [page.auSol(...page.CARREFOUR)], 0.4)
  }
  /** La passe : Plume déroule le vieux plan entre les deux voisins et propose (trois étiquettes) ; le moteur juge. */
  async function proposerLaPasse(): Promise<void> {
    // Le plan est posé un peu devant Augustin : à sa place habituelle, son pied était dessus.
    page.M('plan-ouest').position.set(page.PLACES.plan[0] + 0.2, hauteur(page.PLACES.plan[0] + 0.2, page.PLACES.plan[1] + 0.3) + 0.01, page.PLACES.plan[1] + 0.3)
    page.jouer('proposer-la-passe')
    await page.derouler()
    page.planterEtiquettes({ groupe: page.ouest, sol: (x, z) => Math.max(0, hauteur(x, z)), en: [-7.25, 3.95], pas: [0.38, 0.02], regard: [-6.87, 2.1, 9] })   // de face : on les lit de près, sans que l'une cache l'autre
    const plan = page.PLAN(page.M('plan-ouest'))
    page.montrerRelire(plan)
    await page.lireDePres(plan)
    for (;;) {
      const vers = await page.choisirDePres(page.ETIQUETTES.map((id) => ({ vers: `etiquette:${id}`, objet: `etiquette.${id}`, plaque: page.ecritDe(page.ajouts[`etiquette.${id}`]) })), 'passe')
      void page.voir('passe', 0.8)
      const issue = vers.slice(10)
      const w = waiting(page.H, page.etat, page.ctx)!
      const o2 = (w.pas as Geste).issues.find((x) => x.id === issue)!
      page.etat = step(page.H, page.etat, page.ctx, issue)
      page.noter(`touché : l'étiquette « ${issue} » → ${o2.aide ? 'aide' : 'juste'}`)
      if (!o2.aide) break
      if (o2.dit) await page.dire(o2.dit.qui, o2.dit.texte, true, 'non')
    }
    page.montrerRelire(null)
    for (const id of page.ETIQUETTES) page.ajouts[`etiquette.${id}`].visible = id === 'une-passe'
    void page.gens.get('firmin')!.vie.jouer('joie')
    await page.derouler()
    for (const id of page.ETIQUETTES) page.ajouts[`etiquette.${id}`].visible = false
    await page.chantierATrois()
  }

  return { LOLA_G, auGrenier, proposerLaPasse, recolles, pistes, aCote, dansLesAiles, horsDuVentre, FACE, HAUT }
}
