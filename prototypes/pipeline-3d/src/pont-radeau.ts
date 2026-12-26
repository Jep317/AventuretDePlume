// Au pont, la voie C (lot JC) : le radeau des écureuils sur la berge aux saules, ses rondins, son nœud, la liane, la traversée (corde.ts, liane.ts).
import { BoxGeometry, Mesh, MeshStandardMaterial, Raycaster, Vector2, Vector3 } from 'three'
import { step } from '../../../src/adventure/noyau/actions'
import { ecrire } from './lire'
import { Maintenir } from './maintenir'
import { Corde, Nouer, type Etape, type Poteau } from './corde'
import { placeDuRang, Radeau, type EtatRadeau, TRONCS_DU_RADEAU } from './radeau'
import { Liane } from './liane'
import type { Touchable } from './navigation'
import { Personnage } from './personnage'
import { PorterPoser } from './porter'
import { hauteur, niveau } from './riviere-relief'
import { GRAND, Sautiller } from './vie'
import { type Ecrit, VITE, type PagePont } from './pont-page'

export function monterRadeau(page: PagePont) {

  // ─── C : le radeau des écureuils (lot JC), sur la berge aux saules en aval du pont ─────────────────────────────
  // Le sentier descend du carrefour jusqu'à la grève ; Noisette et Moka y montrent leur plan farfelu (le défi
  // plan-du-radeau, lu de près). Lire le NOMBRE de troncs et l'ORDRE est le défi (Jérémie, 23/12 : « on indique tout d'un coup, et c'est à l'enfant
  // de lire pour connaître l'ordre ») : troncs, corde (ou lianes) et radeau se touchent tous dès le début, montrés une fois
  // tous ensemble ; aucune réplique ne dit la suite ; trop tôt, un écureuil renvoie au plan, qui s'ouvre au toucher à tout
  // moment (`relirePapier`). Les gestes, eux, sont simples et expliqués : Plume porte les troncs un par un du tas au chantier (porter-poser).
  // Il y en a plus que le plan n'en demande (Jérémie, 23/12) : l'enfant s'arrête seul en passant à la corde, et il peut en
  // rendre un (toucher le radeau : deux boutons écrits, enlever un tronc ou pousser). Le compte faux renvoie au plan. Plume les
  // attache (la corde du Capitaine, sinon les lianes : on la touche, puis on touche les troncs, et le nœud se fait tout
  // seul), puis pousse le radeau à l'eau en gardant le doigt dessus (maintenir.ts, qui montre comment faire). Le moteur juge
  // chaque pas. Puis la traversée : le radeau dérive un peu, accoste au
  // débarcadère de la rive est, juste sous la halte.
  // Répliques PROPOSÉES (lot JC), à relire en jeu : la page les dit là où les fiches n'ont rien (« à écrire »).
  const PAROLES_RADEAU = {
    toutCorde: { qui: 'noisette', texte: 'Le radeau, la corde, les troncs : tout est là !', cle: 'JC1' },
    toutLianes: { qui: 'noisette', texte: 'Le radeau, les lianes, les troncs : tout est là !', cle: 'JC2' },
    ordre: { qui: 'moka', texte: 'Pour l’ordre, lis bien notre plan !', cle: 'JC3' },
    // Trop tôt : tour à tour. Rien ne dit ce qu'il fallait faire.
    tropTot: [{ qui: 'moka', texte: 'Oh là, pas encore ! Que dit le plan ?', cle: 'JC4' }, { qui: 'noisette', texte: 'Hi hi, trop tôt ! On relit le plan ?', cle: 'JC5' }],
    // Le compte est faux (trop ou pas assez, on ne le dit pas) ; le chantier est plein.
    compte: { qui: 'noisette', texte: 'On recompte les troncs ? Regarde bien le plan !', cle: 'JC11' },
    plein: { qui: 'moka', texte: 'Il n’y a plus de place ! Pour enlever un tronc, touche le radeau.', cle: 'JC12' },
    // Comment faire, une fois la bonne chose choisie.
    corde: { qui: 'plume', texte: 'J’ai la corde ! Touche les troncs, et je fais le nœud.', cle: 'JC8' },
    lianes: { qui: 'moka', texte: 'On a les lianes ! Touche les troncs, et on les attache.', cle: 'JC9' },
    pousser: { qui: 'plume', texte: 'Reste appuyé, on pousse !', cle: 'JC10' },
    essayer: [{ qui: 'noisette', texte: 'Il flotte ! On l’essaie ?', cle: 'JC6' }, { qui: 'moka', texte: 'Tout le monde à bord !', cle: 'JC7' }],
  }
  const BOUTONS_RADEAU = [{ id: 'reprendre', texte: '🪵 Enlever un tronc' }, { id: 'pousser', texte: '🌊 Pousser le radeau' }]
  const ECUREUILS = ['noisette', 'moka'] as const
  const GESTES_ECUREUILS: Record<string, string[]> = { noisette: ['expliquer', 'hourra'], moka: ['applaudir', 'rire'] }
  /** Le sentier de la berge (scene/berge.lieu.json), du carrefour jusqu'à la grève. */
  const SENTIER_BERGE: [number, number][] = [[-7.2, 1.6], [-6.9, 4.2], [-5.6, 7.6], [-4.6, 10.4]]
  /** Une place du chantier (berge_chantier : plume, noisette, moka), dans le monde, au sol. */
  function placeChantier(nom: string): { p: Vector3; lacet: number } {
    const o = page.M('chantier'), pl = o.fiche.places![nom]
    const x = o.position.x + pl.en[0], z = o.position.z + pl.en[1]
    return { p: new Vector3(x, hauteur(x, z), z), lacet: pl.lacet }
  }
  // La liane des écureuils (22/12, src/liane.ts) : ils attendent Plume en haut de la berge, près de leurs balançoires.
  const PAROLES_LIANE = {
    accueil: [{ qui: 'moka', texte: 'Plume ! On descend en volant ?', cle: 'LI1' }, { qui: 'noisette', texte: 'Avec notre liane ! Assieds-toi et tiens bien !', cle: 'LI2' }],
    relance: { qui: 'noisette', texte: 'Tu glisses avec nous, ou tu descends à pied ?', cle: 'LI3' },
    toupie: { qui: 'moka', texte: 'Touche l’image pour tourner comme une toupie !', cle: 'LI4' },
    vole: { qui: 'moka', texte: 'Youhou ! Je vole !', cle: 'LI5' },
    arrivee: [{ qui: 'noisette', texte: 'Et hop ! Dans les feuilles !', cle: 'LI6' }, { qui: 'moka', texte: 'Encore ! Encore !', cle: 'LI7' }],
    encore: { qui: 'noisette', texte: 'On recommence, ou on va voir le radeau ?', cle: 'LI8' },
    apied: { qui: 'moka', texte: 'D’accord, à pied. Le premier en bas a gagné !', cle: 'LI9' },
  }
  const BOUTONS_LIANE = { glisser: '🌿 Glisser sur la liane', pied: 'Descendre à pied', encore: '🌿 Encore une glissade', radeau: '🪵 Voir le radeau' }
  /** Descendre à la berge n'engage à rien : on peut remonter tant que le radeau n'est pas à l'eau (Jérémie, 26/12). */
  const REVENIR = { id: 'retour', texte: '↩ Revenir au pont' }
  const HAUT_BERGE: Record<string, [number, number, number]> = { plume: [-6.35, 5.3, 1.1], moka: [-5.75, 6.4, 2.6], noisette: [-6.4, 6.35, 2.2] }
  const liane = new Liane([page.B('moka'), page.plume, page.B('noisette')], hauteur, niveau)
  page.ouest.add(liane.groupe)
  /** Qui est sur quelle balançoire. */
  const RANGS: [string, number][] = [['moka', 0], ['plume', 1], ['noisette', 2]]
  const enHaut = (id: string) => { const [x, z, l] = HAUT_BERGE[id]; page.B(id).racine.position.copy(page.auSol(x, z)); page.lacets.set(page.B(id), l) }
  for (const id of ECUREUILS) enHaut(id)
  {
    // La balançoire de Plume se touche (comme le bouton).
    const m = new Mesh(new BoxGeometry(0.8, 1.2, 0.6), new MeshStandardMaterial({ visible: false }))
    m.position.copy(liane.siege(1).p).y += 0.65
    page.ouest.add(m)
    page.ajouts['balancoire'] = m
  }
  const PLAN_RADEAU: Ecrit = { objet: page.M('plan'), nom: 'texte', texte: page.texteDe('plan-du-radeau').replace(/ (?=\d\. )/g, '\n'), style: { matiere: 'papier', ecriture: 'imprimerie' }, titre: '📜 Le plan des écureuils',
    rappel: { qui: 'plume', texte: 'Si tu ne te souviens plus de l’ordre, touche ici : on peut relire le plan !' } }
  ecrire(page.R.renderer, PLAN_RADEAU.objet, PLAN_RADEAU.nom, PLAN_RADEAU.texte, PLAN_RADEAU.style, 3)          // une ligne par étape, sans coupure
  /** La zone du radeau (berge_chantier : radeau), qui suit le radeau : on y garde le doigt pour tenir et pour pousser. */
  const zoneRadeau = (() => {
    const z = page.M('chantier').fiche.zones!.radeau
    const m = new Mesh(new BoxGeometry(z.demi[0] * 2, z.demi[1] * 2, z.demi[2] * 2), new MeshStandardMaterial({ visible: false }))
    m.position.set(...z.centre)
    page.radeau.groupe.add(m)
    return m
  })()
  // Le chantier se touche par sa zone radeau (le carrefour de la berge n'en a pas besoin) ; les troncs par eux-mêmes.
  page.ajouts['radeau'] = zoneRadeau
  const rayonRadeau = new Raycaster()
  const surRadeau = (x: number, y: number) => {
    const r = page.canvas.getBoundingClientRect()
    rayonRadeau.setFromCamera(new Vector2((x / r.width) * 2 - 1, -(y / r.height) * 2 + 1), page.R.camera)
    return rayonRadeau.intersectObject(zoneRadeau, false).length > 0
  }
  /** Le milieu du radeau à l'écran. */
  const ouRadeau = () => { const v = new Vector3().setFromMatrixPosition(zoneRadeau.matrixWorld).project(page.R.camera); const r = page.canvas.getBoundingClientRect(); return { x: r.left + ((v.x + 1) / 2) * r.width, y: r.top + ((1 - v.y) / 2) * r.height } }
  function maintenir(duree: number, avance: (p: number) => void, dire: () => void): Promise<void> {
    return new Promise((fini) => {
      page.maintenu = new Maintenir(page.canvas, { duree, retour: 0, orbite: page.R.orbit, touche: surRadeau, avance, aide: { ou: ouRadeau, dire }, fini: () => { const m = page.maintenu; page.maintenu = null; setTimeout(() => m?.defaire(), 400); fini() } })
      page.maintenu.armer(true)
      if (page.doigtPose) page.maintenu.reprendre(page.doigtPose)
    })
  }
  /** Le nœud à la corde : un poteau couché, le bout du tronc du bord (côté rive), la corde vient de l'autre bord. Plume le
   *  fait toute seule (Jérémie, 23/12 : la manœuvre au doigt était « très compliquée à faire et à comprendre »). */
  const ETAPES_RADEAU: Etape[] = [{ genre: 'tour' }, { genre: 'tour' }, { genre: 'tirer' }]
  function poteauDuRadeau(): Poteau {
    page.radeau.groupe.updateMatrixWorld(true)
    const M4 = page.radeau.groupe.matrixWorld
    const p1 = page.radeau.place(placeDuRang(Number(page.etat.faits['radeau.troncs'])))
    // le dernier tronc (côté berge), à 0,42 m de son milieu vers la grève (+z local : vers l'aval, du côté d'où l'on regarde)
    const centre = new Vector3(p1.x, p1.y + 0.085, p1.z + 0.42).applyMatrix4(M4)
    return { centre, axe: new Vector3(0, 0, 1).transformDirection(M4).normalize(), rayon: 0.085, bas: -0.06, haut: 0.08 }
  }
  async function nouerLaCorde(): Promise<void> {
    const P = poteauDuRadeau()
    const p4 = page.M('chantier').fiche.prises.find((x) => x.nom === 'place.4')!
    const bout = new Vector3(p4.centre[0], p4.centre[1] + 0.17, p4.centre[2] + 0.42).applyMatrix4(page.radeau.groupe.matrixWorld)
    const corde = new Corde(() => bout.clone(), P, { rayon: 0.012, sol: hauteur(P.centre.x, P.centre.z) + 0.01 })
    page.ouest.add(corde.mesh)
    page.noeud = { corde, nouer: new Nouer(corde, ETAPES_RADEAU) }
    void page.gens.get('plume')!.vie.jouer('pencher')
    for (const e of ETAPES_RADEAU) await page.noeud.nouer.faire(e.genre === 'tour' ? 0.7 : 0.6)
    page.noter('le nœud est fait')
    await page.attendre(0.3)
    corde.mesh.removeFromParent()
    page.noeud = null
  }
  /** Noisette attend près du tas, côté amont, tant qu'on porte les troncs : sa place du chantier est sur le chemin de Plume. */
  const PRES_DU_TAS: [number, number] = [-3.75, 8.95]
  /** Moka s'écarte pendant ce temps : de sa place, on ne verrait pas les bouts des troncs, et l'enfant doit pouvoir les compter. */
  const A_COTE_DU_CHANTIER: [number, number] = [-2.6, 12.6]
  /** Du chantier au tas, le long de la grève : ni dans les troncs, ni dans le plan. */
  const AU_TAS: [number, number][] = [[-4.2, 10.6], [-4.2, 9.9], PRES_DU_TAS]
  /** Où Plume porte les troncs : elle les prend côté aval, puis va se mettre côté berge (jamais dans l'eau ni dans le tas). */
  const PORTER_TRONC: [number, number][] = [[-4.1, 11.2], [-4.2, 11.7]]
  /** Qui se tient où sur le radeau (m : vers l'avant, le long des troncs) : Plume devant, un écureuil à chaque coin derrière. */
  const A_BORD: [string, Vector3][] = [['plume', new Vector3(0.17, 0, 0)], ['noisette', new Vector3(-0.13, 0, -0.48)], ['moka', new Vector3(-0.13, 0, 0.48)]]
  const QUAI_BERGE: [number, number] = [-4.75, 10.0]
  const BERGE_VUES: Record<string, number[]> = {
    sentier: [-9.6, 2.9, 3.6, -5.0, -0.9, 9.6],
    haut: [-2.7, 1.25, 9.1, -5.45, 0.55, 5.8],
    // tout ce qui se touche dans la même image : le plan, le tas de troncs, le radeau, la corde, les lianes
    chantier: [-6.2, 0.3, 14.6, -3.8, -1.5, 11.5],
    traversee: [-4.2, -0.6, 15.6, 3.0, -1.8, 11.4],
    debarcadere: [3.4, -0.6, 16.4, 6.6, -1.5, 12.7],
  }
  const voirB = (nom: string, duree = 1.4) => page.cam.aller(BERGE_VUES[nom], duree / VITE, { brute: true })
  /** Porter un tronc du tas jusqu'au chantier (geste commun porter-poser), puis le moteur juge. */
  async function tronc(k: number): Promise<void> {
    const o = page.M(`tronc.${k}`)
    const n = Number(page.etat.faits['radeau.troncs'] ?? 0) + 1
    // devant le tronc, côté aval (entre le tas et le chantier), face à lui
    // … et derrière ceux qui sont encore au tas devant lui : ses ailes y entraient
    const auTas = page.TRONCS.filter((x) => x !== k && page.M(`tronc.${x}`).racine.parent !== page.radeau.groupe).map((x) => page.M(`tronc.${x}`).position.z)
    const devant = new Vector3(o.position.x, 0, Math.max(o.position.z + 0.42, Math.max(...auTas, -Infinity) + 0.36))
    devant.y = hauteur(devant.x, devant.z)
    await page.sautiller(page.plume, [...[...PORTER_TRONC].reverse().map(([x, z]) => page.auSol(x, z)), page.auSol(devant.x, devant.z + 0.2), devant], 0.3)      // elle arrive de face, ses ailes au-dessus d'aucun tronc
    page.trajets.delete(page.plume)
    page.plume.racine.position.copy(devant)
    page.plume.racine.rotation.y = Math.PI
    page.lacets.set(page.plume, Math.PI)
    page.T.def.geste = { qui: 'plume', fait: 'porter-poser', objet: `tronc.${k}`, main: 'L', dans: 'chantier', par: PORTER_TRONC, fente: `place.${placeDuRang(n)}` } as typeof page.T.def.geste
    const g = new PorterPoser(page.T)
    page.noter(`Plume porte le tronc ${k} jusqu'à la place ${n} (${g.choix.sauts} sauts)`)
    // celui du haut descend à la place libre, une fois le tronc en l'air
    const descendre = page.radeau.prendre(o, n), LEVE = 2.2
    await page.jouerAnim({ duree: g.duree, jouer: (t) => { g.jouer(t); descendre(Math.min(1, Math.max(0, (t - LEVE) / 0.35))) } })
    page.lacets.set(page.plume, page.plume.racine.rotation.y)
    page.jouer('poser-un-tronc')
    page.etat = step(page.H, page.etat, page.ctx, 'pose')
    page.noter(`le moteur : ${page.etat.faits['radeau.troncs']} tronc(s) au chantier`)
    page.radeau.montrer(etatDuRadeau())
    void page.gens.get(ECUREUILS[n % 2])!.vie.jouer(GESTES_ECUREUILS[ECUREUILS[n % 2]][1])
    await page.derouler()
  }
  /** Le dernier tronc posé retourne au tas, d'un bond. */
  async function reprendreUnTronc(): Promise<void> {
    page.jouer('reprendre-un-tronc')
    void page.gens.get('moka')!.vie.jouer('applaudir')
    const aller = page.radeau.rendre()
    await page.jouerAnim({ duree: 1.1, jouer: (t) => aller(Math.min(1, t / 1.1)) })
    page.etat = step(page.H, page.etat, page.ctx, 'repris')
    page.radeau.montrer(etatDuRadeau())
    page.noter(`un tronc rendu : ${page.etat.faits['radeau.troncs']} au chantier`)
    await page.derouler()
  }
  /** Le radeau d'après le moteur. */
  function etatDuRadeau(): EtatRadeau {
    page.radeau.nombre = Number(page.etat.faits['radeau.troncs'] ?? 0) || TRONCS_DU_RADEAU
    if (page.etat.faits.radeau === 'au-ponton') return 'au-ponton'
    if (page.etat.faits['radeau.attache']) return 'attache'
    const n = Number(page.etat.faits['radeau.troncs'] ?? 0)
    return n ? (`troncs-${Math.min(5, n)}` as EtatRadeau) : 'vide'
  }
  /** Un grand saut droit jusqu'à un point (monter sur la balançoire). */
  const bondir = (b: Personnage, a: Vector3) => new Promise<void>((tenir) => page.trajets.set(b, { s: new Sautiller([b.racine.position.clone(), a], GRAND, 0, [...page.gens.values()].find((g) => g.b === b)?.vie), t: 0, tenir }))
  /** Une glissade : chacun saute sur sa balançoire, on lâche, et tout le monde finit dans les feuilles. */
  async function glissade(premiere: boolean): Promise<void> {
    await Promise.all(RANGS.map(async ([id, i]) => {
      const { p, lacet } = liane.siege(i)
      await page.attendre(i * 0.2)
      await bondir(page.B(id), p)
      page.lacets.set(page.B(id), lacet)
      page.lacets.delete(page.B(id))
      liane.asseoir(i)
    }))
    if (premiere) await page.dire(PAROLES_LIANE.toupie.qui, PAROLES_LIANE.toupie.texte, true, 'oui')
    else await page.attendre(0.4)
    page.humeurs.set('plume', { surpris: 0.7, content: 0.4 })
    for (const id of ECUREUILS) page.humeurs.set(id, { content: 0.6, surpris: 0.35 })
    page.suivreLiane = true
    const arrivee = liane.partir()
    page.noter('la liane : on lâche')
    void page.attendre(1.6).then(() => { page.humeurs.set('plume', { content: 0.7 }); return page.dire(PAROLES_LIANE.vole.qui, PAROLES_LIANE.vole.texte, false, 'oui') })
    await arrivee
    page.noter(`la liane : dans les feuilles (${liane.toupies} toupie(s))`)
    void page.gens.get('noisette')!.vie.jouer('hourra')
    await page.dire(PAROLES_LIANE.arrivee[0].qui, PAROLES_LIANE.arrivee[0].texte, false, 'hourra')
    // Moka sort la tête des feuilles, puis Plume se relève.
    await liane.sortir(0, placeChantier('moka').p)
    page.lacets.set(page.B('moka'), 1.8)
    await page.dire(PAROLES_LIANE.arrivee[1].qui, PAROLES_LIANE.arrivee[1].texte, false, 'rire')
    const ailes = page.gens.get('plume')!.vie.retenue
    ailes.set('battre', 0)      // la berge est à portée d'aile
    await liane.sortir(1, page.auSol(-3.0, 13.15))
    ailes.delete('battre')
    page.suivreLiane = false
    liane.relever(2)
    for (const id of ['plume', 'noisette']) page.lacets.set(page.B(id), 1.75)
    void page.gens.get('plume')!.vie.jouer('joie')
  }
  /** Les troncs ne sont pas encore attachés : on peut en mettre ou en enlever. */
  const aBatir = () => page.propose('poser-un-tronc') || page.propose('reprendre-un-tronc')
  /** Le radeau est commencé : les écureuils sont au chantier. */
  function ecureuilsAuChantier(): void {
    for (const id of ECUREUILS) { const { p, lacet } = placeChantier(id); page.B(id).racine.position.copy(p); page.lacets.set(page.B(id), lacet) }
    if (aBatir()) page.B('noisette').racine.position.copy(page.auSol(...PRES_DU_TAS))
  }
  /** Plume remonte au pont par le sentier ; ce qui est déjà bâti reste. */
  async function remonterAuPont(depuis: [number, number][]): Promise<void> {
    page.noter('Plume remonte au pont')
    page.surLeChantier = false
    page.montrerRelire(null)
    page.humeurs.delete('plume')
    const dispute = !page.joue('la-dispute') && !page.joue('voisins-apres-la-tempete')
    void page.voir(dispute ? 'appels' : 'carrefour', 2.0)
    await page.sautiller(page.plume, [...depuis, dispute ? page.AU_BOUT_DU_CHEMIN : page.CARREFOUR].map(([x, z]) => page.auSol(x, z)), 0.4)
    page.lacets.set(page.plume, 1.9)
    if (page.etat.lieu !== 'riviere.rive-ouest') await page.arriver('riviere.rive-ouest')
  }
  /** Rend faux si Plume est remontée au pont sans traverser. Une fois le radeau commencé (`reprise`, ou un retour), elle descend
   *  sans la liane. */
  async function solutionC(reprise = page.joue('berge-aux-saules')): Promise<boolean> {
    if (reprise) {
      ecureuilsAuChantier()
      void voirB('chantier', 2.0)
      await page.sautiller(page.plume, [...SENTIER_BERGE.map(([x, z]) => page.auSol(x, z)), page.auSol(...QUAI_BERGE), placeChantier('plume').p], 0.4)
      if (page.etat.lieu !== 'riviere.berge-aux-saules') page.passer('riviere.berge-aux-saules')
    } else if (!(await descendreALaBerge())) return false
    page.humeurs.delete('plume')
    page.lacets.set(page.plume, placeChantier('plume').lacet)
    for (const id of ECUREUILS) page.tourner(page.B(id), page.plume.racine.position)
    if (page.propose('berge-aux-saules')) { page.jouer('berge-aux-saules'); await page.derouler() }
    page.montrerRelire(PLAN_RADEAU)
    page.surLeChantier = true
    if (!(await construire())) {
      await remonterAuPont([QUAI_BERGE, ...[...SENTIER_BERGE].reverse()])
      return false
    }
    page.surLeChantier = false
    page.etat = step(page.H, page.etat, page.ctx, 'a-l-eau')
    page.noter(`le moteur : radeau ${page.etat.faits.radeau}`)
    page.radeau.montrer('a-l-eau')
    for (const id of ECUREUILS) void page.gens.get(id)!.vie.jouer(GESTES_ECUREUILS[id][1])
    void page.gens.get('plume')!.vie.jouer('joie')
    await page.derouler()
    page.montrerRelire(null)
    for (const d of PAROLES_RADEAU.essayer) await page.dire(d.qui, d.texte, false, GESTES_ECUREUILS[d.qui][0])
    await traverserEnRadeau()
    return true
  }
  /** Le radeau, d'après le plan : tout se touche dès le début, le moteur dit ce qui est juste, et rien ne dit la suite.
   *  Rend faux si l'enfant préfère remonter au pont. */
  async function construire(): Promise<boolean> {
    const avecCorde = page.etat.sacoche.includes('corde')
    page.M('corde').racine.visible = avecCorde && aBatir()
    page.M('lianes').racine.visible = !avecCorde          // une seule chose pour attacher : la corde du Capitaine, sinon les lianes
    const chantierLibre = async () => {
      // On ne porte plus de troncs : Noisette revient au bout du chantier.
      void page.sautiller(page.B('noisette'), [placeChantier('noisette').p], 0.4).then(() => page.lacets.set(page.B('noisette'), placeChantier('noisette').lacet))
      void page.sautiller(page.B('moka'), [placeChantier('moka').p], 0.4).then(() => page.lacets.set(page.B('moka'), placeChantier('moka').lacet))
      await page.sautiller(page.plume, [placeChantier('plume').p], 0.35)
      page.lacets.set(page.plume, placeChantier('plume').lacet)
    }
    const libres = () => page.TRONCS.filter((k) => page.M(`tronc.${k}`).racine.parent !== page.radeau.groupe)
    const LE_RADEAU = () => ({ vers: 'radeau', objets: ['radeau', 'chantier', ...page.TRONCS.filter((k) => !libres().includes(k)).map((k) => `tronc.${k}`)] })
    const LE_PLAN = { vers: 'plan', objets: ['plan'] }
    /** Ce que touche l'enfant ; le plan se relit, et l'on attend encore. */
    const choisir = async (l: Touchable[], boutons: { id: string; texte: string }[] = []): Promise<string> => {
      for (;;) {
        const vers = await page.attendreGuide([...l, LE_PLAN], [], boutons)
        if (vers !== 'plan') return vers
        await page.relirePapier()
      }
    }
    void voirB('chantier', 1.2)
    if (!aBatir()) await chantierLibre()
    // Une seule fois : tout ce qui sert, d'un coup et de la même façon (la lumière et les mots, dans le désordre).
    if (aBatir()) {
      const d = avecCorde ? PAROLES_RADEAU.toutCorde : PAROLES_RADEAU.toutLianes
      void page.sautiller(page.B('moka'), [page.auSol(...A_COTE_DU_CHANTIER)], 0.4).then(() => page.lacets.set(page.B('moka'), -1.9))
      page.nav.toutEclairer(4)
      // Deux répliques libres : la seconde attend la première (dans la même promesse, elle s'attendrait elle-même).
      page.voix.libre(page.dire(d.qui, d.texte, true, d.qui === 'noisette' ? 'expliquer' : undefined))
      page.voix.libre(page.dire(PAROLES_RADEAU.ordre.qui, PAROLES_RADEAU.ordre.texte, true, 'applaudir'))
    }
    let trop = 0, faux = 0, surLeRadeau = false
    const renvoyer = (d: { qui: string; texte: string }) => {
      page.noter(`trop tôt : on renvoie au plan (« ${d.texte} »)`)
      page.papierARelire.allumer()
      page.voix.libre(page.dire(d.qui, d.texte, true, 'non').finally(() => setTimeout(() => page.papierARelire.eteindre(), 4000)))
    }
    while (!page.etat.faits['radeau.attache'] || page.propose('pousser-le-radeau')) {
      page.garderIci('C')
      const attache = !!page.etat.faits['radeau.attache']
      const poses = Number(page.etat.faits['radeau.troncs'] ?? 0)
      const v = await choisir([...libres().map((k) => ({ vers: `tronc:${k}`, objets: [`tronc.${k}`] })), ...(attache ? [] : [{ vers: 'attache', objets: [avecCorde ? 'corde' : 'lianes'] }]), LE_RADEAU()], surLeRadeau ? BOUTONS_RADEAU : [REVENIR])
      if (v === REVENIR.id) return false
      surLeRadeau = false
      page.noter(`touché : ${v}`)
      if (v.startsWith('tronc:')) {
        if (page.propose('poser-un-tronc')) await tronc(Number(v.slice(6)))
        else renvoyer(PAROLES_RADEAU.plein)
      } else if (v === 'reprendre') await reprendreUnTronc()
      else if (v === 'radeau' && !attache && poses) {
        // Des troncs sont posés : en enlever un, ou pousser ? L'enfant le dit par un bouton écrit.
        surLeRadeau = true
      } else if (v === 'attache' && page.propose(avecCorde ? 'attacher-avec-la-corde' : 'attacher-avec-des-lianes')) {
        await chantierLibre()
        await (avecCorde ? prendreLaCorde() : chercherLesLianes())
        const d = avecCorde ? PAROLES_RADEAU.corde : PAROLES_RADEAU.lianes
        page.voix.libre(page.dire(d.qui, d.texte, true, d.qui === 'noisette' ? 'expliquer' : undefined))
        await choisir([LE_RADEAU()])
        await attacher(avecCorde)
      } else if (v === 'radeau' && attache) {
        page.jouer('pousser-le-radeau')
        await page.derouler()
        await maintenir(2.6, (p) => page.radeau.pousser(p), () => void page.dire(PAROLES_RADEAU.pousser.qui, PAROLES_RADEAU.pousser.texte, true, 'oui'))
        return true
      } else if (v === 'attache' && poses && faux++) renvoyer(faux > 2 && !page.propose('poser-un-tronc') ? PAROLES_RADEAU.plein : PAROLES_RADEAU.compte)
      else renvoyer(PAROLES_RADEAU.tropTot[v === 'attache' && poses ? 0 : trop++ % 2])
    }
    return true
  }
  /** Plume va prendre la corde lovée sur la grève et la rapporte au chantier, dans ses ailes. */
  async function prendreLaCorde(): Promise<void> {
    page.jouer('attacher-avec-la-corde')
    await page.derouler()
    const o = page.M('corde').racine.position, chez = placeChantier('plume').p
    const pres = new Vector3(o.x, 0, o.z).lerp(new Vector3(chez.x, 0, chez.z), Math.min(1, 0.4 / Math.hypot(o.x - chez.x, o.z - chez.z)))
    await page.sautiller(page.plume, [page.auSol(pres.x, pres.z)], 0.4)
    page.tourner(page.plume, o)
    void page.gens.get('plume')!.vie.jouer('pencher', 0.8)
    await page.attendre(0.35)
    page.cordeTenue = true
    await page.sautiller(page.plume, [chez.clone()], 0.4)
    page.lacets.set(page.plume, placeChantier('plume').lacet)
  }
  /** Les écureuils filent aux lianes et reviennent, les bras chargés. */
  async function chercherLesLianes(): Promise<void> {
    page.jouer('attacher-avec-des-lianes')
    await page.derouler()
    const lianes = page.M('lianes').racine.position
    // Ils font le tour par-derrière Plume, chacun de son côté, sans passer sur le chantier.
    const tour = (id: string) => (id === 'noisette' ? [page.auSol(-3.95, 10.95), page.auSol(-4.7, 11.3)] : [page.auSol(-4.0, 12.75), page.auSol(-4.75, 12.4)])
    await Promise.all(ECUREUILS.map((id, i) => page.sautiller(page.B(id), [...tour(id), page.auSol(lianes.x + 0.5, lianes.z - 0.3 + i * 0.6)], 0.4)))
    page.M('lianes').racine.visible = false          // ils ont tout pris
    await Promise.all(ECUREUILS.map((id) => page.sautiller(page.B(id), [...tour(id).reverse(), placeChantier(id).p], 0.4)))
    for (const id of ECUREUILS) page.lacets.set(page.B(id), placeChantier(id).lacet)
  }
  async function attacher(avecCorde: boolean): Promise<void> {
    if (avecCorde) {
      page.cordeTenue = false
      page.M('corde').racine.visible = false
      await nouerLaCorde()
    } else {
      for (const id of ECUREUILS) void page.gens.get(id)!.vie.jouer('pencher', 0.8)
      await page.attendre(0.9)
    }
    page.etat = step(page.H, page.etat, page.ctx, avecCorde ? 'serre' : 'tresse')
    page.radeau.montrer('attache', avecCorde ? 'corde' : 'lianes')
    page.noter(avecCorde ? 'la corde est nouée' : 'les lianes sont tressées')
    for (const id of ECUREUILS) void page.gens.get(id)!.vie.jouer(GESTES_ECUREUILS[id][1])
    await page.derouler()
  }
  async function descendreALaBerge(): Promise<boolean> {
    // En haut de la berge : la liane des écureuils (22/12), ou le sentier à pied ; les deux mènent à la grève.
    void voirB('haut', 2.0)
    const [hx, hz, hl] = HAUT_BERGE.plume
    await page.sautiller(page.plume, [...SENTIER_BERGE.slice(0, 2).map(([x, z]) => page.auSol(x, z)), page.auSol(hx, hz)], 0.4)
    page.lacets.set(page.plume, hl)
    for (const d of PAROLES_LIANE.accueil) await page.dire(d.qui, d.texte, d.qui === 'noisette', d.qui === 'moka' ? 'applaudir' : 'expliquer')
    const choix = await page.attendreGuide([{ vers: 'liane', objets: ['balancoire'] }], page.relances(page.parole(PAROLES_LIANE.relance)), [{ id: 'liane', texte: BOUTONS_LIANE.glisser }, { id: 'a-pied', texte: BOUTONS_LIANE.pied }, REVENIR])
    page.noter(`en haut de la berge : ${choix}`)
    if (choix === REVENIR.id) { await remonterAuPont([SENTIER_BERGE[1], SENTIER_BERGE[0]]); return false }
    if (choix === 'liane') {
      for (let n = 0; ; n++) {
        await glissade(n === 0)
        const v = await page.attendreGuide([], page.relances(page.parole(PAROLES_LIANE.encore)), [{ id: 'encore', texte: BOUTONS_LIANE.encore }, { id: 'radeau', texte: BOUTONS_LIANE.radeau }])
        page.noter(`en bas de la liane : ${v}`)
        if (v !== 'encore') break
        await page.fondu(1)
        liane.ramener()
        for (const [id] of RANGS) enHaut(id)
        page.cam.poser(BERGE_VUES.haut, true)
        await page.fondu(0)
      }
      page.passer('riviere.berge-aux-saules')
      page.noter(`→ ${page.etat.lieu}`)
      void voirB('chantier', 1.8)
      // Noisette d'abord (elle contourne le chantier côté berge), puis Plume.
      await page.sautiller(page.B('noisette'), [page.auSol(-4.3, 12.2), page.auSol(-4.3, 11.2), ...AU_TAS.map(([x, z]) => page.auSol(x, z))], 0.4)
      page.lacets.set(page.B('noisette'), 0)
      await page.sautiller(page.plume, [page.auSol(-3.85, 13.15), page.auSol(-4.35, 12.6), placeChantier('plume').p], 0.35)
      page.lacets.set(page.B('moka'), placeChantier('moka').lacet)      // une fois Plume passée : sa queue balaie la grève
    } else {
      // Le sentier : tous descendent jusqu'à la grève ; les écureuils devant.
      void page.dire(PAROLES_LIANE.apied.qui, PAROLES_LIANE.apied.texte, false, 'rire')
      void voirB('sentier', 2.0)
      const bas = SENTIER_BERGE.slice(2).map(([x, z]) => page.auSol(x, z))
      const courses = ECUREUILS.map(async (id) => {
        if (id === 'noisette') await page.attendre(0.7)          // l'un derrière l'autre : le sentier n'a la place que pour un
        await page.sautiller(page.B(id), id === 'moka' ? [...bas, page.auSol(-4.05, 11.2), page.auSol(-4.0, 12.4), placeChantier(id).p] : [bas[0], page.auSol(...PRES_DU_TAS)], 0.55)
        page.lacets.set(page.B(id), placeChantier(id).lacet)
      })
      await page.attendre(1.6)
      await page.sautiller(page.plume, [...bas, page.auSol(...QUAI_BERGE)], 0.4)
      await Promise.all(courses)
      page.passer('riviere.berge-aux-saules')
      page.noter(`→ ${page.etat.lieu}`)
      void voirB('chantier', 1.8)
      await page.sautiller(page.plume, [placeChantier('plume').p], 0.35)
    }
    return true
  }
  /** La traversée : tous à bord, le radeau dérive un peu puis accoste au débarcadère de la rive est. */
  async function traverserEnRadeau(): Promise<void> {
    const bord = page.radeau.dessus()
    // Plume d'abord : elle passe entre les deux places de derrière.
    await Promise.all(A_BORD.map(async ([id, d], i) => { if (i) await page.attendre(1.2); await page.sautiller(page.B(id), [bord.clone().add(d)], 0.35) }))
    page.passagers = true
    void voirB('traversee', 2.0)
    await page.pendant(Radeau.DUREE / VITE, (u) => page.radeau.traverser(u, 'est'))
    page.passagers = false
    page.radeau.montrer('au-ponton')
    // Sur le ponton, puis l'escalier vers le chemin de la halte.
    void voirB('debarcadere', 1.6)
    const d = page.M('debarcadere'), pl = d.fiche.places!.plume
    d.racine.updateMatrixWorld(true)
    const sur = d.racine.localToWorld(new Vector3(pl.en[0], 0, pl.en[1]))
    sur.y = page.plume.racine.position.y + 0.12
    await page.sautiller(page.plume, [sur], 0.3)
    page.lacets.set(page.plume, pl.lacet + d.racine.rotation.y)
    for (const id of ECUREUILS) void page.gens.get(id)!.vie.jouer(GESTES_ECUREUILS[id][1])
    await page.attendre(1.2)
  }

  return { liane, voirB, bondir, PLAN_RADEAU, solutionC, ecureuilsAuChantier, etatDuRadeau, surRadeau, A_BORD, ouRadeau }
}
