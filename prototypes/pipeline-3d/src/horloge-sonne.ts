// Remonter l'horloge et la faire sonner (lot JH3, 24/12) : la fin du chapitre, dans la tour puis sur la place de la gare.
//   - les trois gestes de la notice : l'enfant touche la roue, la porte ou la manivelle, dans l'ordre qu'il a lu ; le moteur
//     juge, un geste trop tôt ne fait que bouger un peu. Rien ne désigne le bon ; la notice se relit d'un bouton ;
//   - la manivelle : l'enfant garde le doigt, Plume la tourne (src/tourner.ts mené par src/maintenir.ts), les poids remontent ;
//   - la mise à l'heure : la montre d'Hector à côté du petit cadran (la boucle du cadran d'essai, horloge-heure.ts), puis les
//     grandes aiguilles, vues du village ; avec la roue de bois, elles glissent de dix minutes ;
//   - les cloches, le petit train qui part, Margot et la lettre d'Anatole. (Rosalie et son pain : horloge-heure.ts.)
import { Quaternion, Vector3, type Object3D } from 'three'
import { GESTES_DE_LA_NOTICE, MONTRES } from '../../../src/adventure/histoire/horloge'
import { bordsDePage, vueEnFace, type Rectangle } from './comparer'
import type { Decor } from './decor'
import { jouerSon } from './farces'
import { RETARD } from './gare-monde'
import { mettreALHeure } from './horloge-heure'
import { doux, Mouvements, type MondeHorloge, type Tableaux } from './horloge-monde'
import { OBJET_DE_LA_ROUE, PLACES, VUES } from './horloge-roue'
import { GESTES_FAITS, LA_MANIVELLE } from './horloge.textes'
import type { Place } from './lieu-pilote'
import type { Style } from './lire'
import { Maintenir } from './maintenir'
import { Montre, pieces } from './montres'
import { surObjets } from './pilote'
import type { Objet, Tableau } from './tableau'
import { Tourner } from './tourner'
import { TrainVivant } from './train-vif'
import { EnVol } from './voler'

/** La montre d'Hector, dans la tour (en plus de celle de sa table) ; et les roues qui se posent sur l'axe. */
export const DECOR_DU_REMONTAGE: Decor[] = [{ id: 'montre.tour', objet: 'horloge_montre_hector', en: [0, 0] }, ...pieces('montre.tour', true)]
export const OBJETS_DU_REMONTAGE = Object.values(OBJET_DE_LA_ROUE)

const GARE = 'village.gare', TOUR = 'village.tour-de-l-horloge', QUATRE_HEURES = 4 * 60
const MOT: Style = { matiere: 'papier', ecriture: 'attachee' }
/** La manivelle : trois tours, le doigt posé tout ce temps (s). La place de Plume est celle essayée à l'atelier (manivelle.json). */
const TOURS = 3, DUREE = 3.6
/** La montre à côté du petit cadran : trois fois plus grande que dans la main, pour lire les deux ensemble. */
const GRANDIE = 2.4
const P = {
  attend: [1.32, 0.02, -2.5] as Place, manivelle: [0.72, -0.41, Math.PI] as Place, cadran: [1.0, 0.1, -2.7] as Place,
  hector: [-0.62, 0.95, 0.75] as Place, hectorDevant: [-0.42, -0.2, 0.6] as Place,
  merci: [10.7, 4.35, -1.9] as Place, quai: [13.0, 6.95, 1.3] as Place, lettre: [11.75, 10.8, 1.35] as Place, hectorLettre: [13.35, 9.75, 0.1] as Place,
}
const V = {
  gestes: [0.2, 1.0, 1.35, 0.2, 0.75, -0.86],
  manivelle: [1.5, 1.0, 0.45, 0.95, 0.75, -0.8],
  roues: [0.1, 1.15, 0.75, 0.2, 0.85, -0.86],
  cloche: [0.35, 1.55, 1.5, 0.85, 2.3, -0.35],
  tour: [9.2, 3.4, 5.0, 14.3, 4.3, 5.95],
  village: [3.2, 4.2, 0.4, 13.2, 3.0, 5.0],
  merci: [7.7, 1.45, 3.3, 11.0, 0.95, 4.9],
  barriere: [10.55, 1.4, 9.15, 13.1, 0.85, 10.9],
}

export function tableauxDuRemontage(M: MondeHorloge): Tableaux {
  const { R, L, tour, gare, hector, margot } = M, canvas = R.renderer.domElement, plume = L.plume
  const mouvements = new Mouvements(), bouger = mouvements.bouger
  const voir = (v: keyof typeof V, s = 1.2) => L.voir(V[v], s)
  const joue = (m: string) => !!M.etat()?.joues[m]
  const fait = (f: string) => M.etat()?.faits[f]
  const vie = () => L.vies.get(plume)!

  // ─── La roue trouvée, au pied du mécanisme, puis sur son axe ───
  let roue: Object3D | null = null
  function laRoue(posee: boolean): void {
    const nom = OBJET_DE_LA_ROUE[String(fait('horloge.roue') ?? '')]
    if (roue && roue !== (nom ? M.objet(nom) : null)) roue.removeFromParent()
    roue = nom ? M.objet(nom) : null
    if (!roue) return tour.roue(null)
    roue.visible = true
    roue.scale.setScalar(1)
    L.enPlus.roue = { racine: roue }
    if (posee) return tour.roue(roue)
    tour.roue(null)
    tour.groupe.add(roue)
    roue.position.set(0.44, 0.335, -0.76)
    roue.rotation.set(1.42, 0, 0)               // debout sur le socle, devant le fond sombre, sa belle face vers l'enfant
  }
  async function poserLaRoue(): Promise<void> {
    const o = roue!
    const de = o.position.clone(), q = o.quaternion.clone()
    tour.roue(o)
    tour.groupe.attach(o)
    const a = o.position.clone(), qa = o.quaternion.clone()
    // Elle vient en face de son axe, puis s'enfonce tout droit.
    const enFace = a.clone().add(new Vector3(0, 0, 0.3))
    await bouger(1.0, (k) => { o.position.lerpVectors(de, enFace, doux(k)); o.quaternion.slerpQuaternions(q, qa, doux(k)) })
    await bouger(0.35, (k) => { o.position.lerpVectors(enFace, a, k * k) })
    tour.roue(o)
    jouerSon('toc')
  }

  // ─── La manivelle ───
  const manivelle = M.manivelle
  tour.groupe.updateMatrixWorld(true)
  tour.groupe.attach(manivelle.racine)
  const droite = manivelle.tour.clone()
  L.enPlus.manivelle = { racine: manivelle.racine, zones: manivelle.fiche.zones }
  let main: { t: Tourner; a: number; k: number } | null = null, tenue = false
  async function tournerLaManivelle(): Promise<void> {
    M.pres(false)
    void voir('manivelle')
    await L.allerA(P.manivelle)
    await L.attendre(0.3)
    manivelle.tour.copy(droite)
    plume.racine.updateMatrixWorld(true)
    const t = new Tourner({ def: { geste: { qui: 'plume', objet: 'manivelle', main: 'R', tours: TOURS }, jeu: 0.002 }, persos: new Map([['plume', plume]]), meubles: new Map([['manivelle', manivelle]]) } as unknown as Tableau)
    const m0 = (main = { t, a: 0, k: 0 })
    vie().tenir('pencher', t.penche, 0.5)
    await bouger(0.8, (k) => (m0.k = k))
    tenue = true
    let demis = 0
    await new Promise<void>((fini) => {
      const m = new Maintenir(canvas, {
        duree: DUREE, retour: 0, orbite: R.orbit,
        // Au doigt, la manivelle est petite et Plume est devant : toucher Plume compte aussi.
        touche: surObjets(canvas, R.camera, () => [manivelle.racine, plume.racine]),
        aide: { ou: ouManivelle, dire: () => void M.dire(LA_MANIVELLE.qui, LA_MANIVELLE.texte, true) },
        avance(p) {
          m0.a = p * TOURS * 2 * Math.PI
          tour.remonter(p, true)
          if (Math.floor(p * TOURS * 2) > demis) { demis++; jouerSon('grince') }
        },
        fini() { m.defaire(); fini() },
      })
      m.armer()
    })
    tenue = false
    jouerSon('ding')
    vie().tenir('pencher', 0, 0.4)
    vie().tenir('accroupir', 0, 0.3)
    await bouger(0.5, (k) => (m0.k = 1 - k))
    main = null
    manivelle.tour.copy(droite)
  }
  const ecran = (p: Vector3) => { p.project(R.camera); const r = canvas.getBoundingClientRect(); return { x: r.left + ((p.x + 1) / 2) * r.width, y: r.top + ((1 - p.y) / 2) * r.height } }
  const ouManivelle = () => ecran(manivelle.racine.localToWorld(new Vector3(0, 0.04, 0.03)))

  // ─── Un geste trop tôt : la chose bouge un peu, et rien ne se fait ───
  let dernier = ''
  async function rienNeBouge(): Promise<void> {
    void vie().jouer('hausser')
    if (dernier === 'fermer-la-porte') { tour.porte(0.8); await L.attendre(0.4); tour.porte(1); return L.attendre(0.7) }
    const o = dernier === 'poser-la-roue' ? roue! : manivelle.racine, q = o.quaternion.clone()
    await bouger(0.9, (k) => { o.quaternion.copy(q).multiply(new Quaternion().setFromAxisAngle(new Vector3(0, 0, 1), 0.16 * Math.sin(k * 14) * (1 - k))) })
    o.quaternion.copy(q)
  }

  // ─── Hector monte dans la tour ───
  const village = hector.b.racine.parent!
  function hectorDansLaTour(oui: boolean): void { (oui ? tour.groupe : village).add(hector.b.racine) }
  async function hectorMonte(): Promise<void> {
    hectorDansLaTour(true)
    hector.b.racine.visible = true
    hector.poser(-1.28, -0.55, 0)
    await hector.aller([[-1.28, 1.05], [P.hector[0], P.hector[1]]], P.hector[2])
  }

  // ─── Sa montre, à côté du petit cadran ───
  const cadran = M.dedans('mecanisme').fiche.etiquettes!.find((e) => e.nom === 'cadran')!
  const montre = new Montre(M.T_tour, 'montre.tour', MONTRES.hectorApresMidi), laMontre = M.dedans('montre.tour')
  const face = new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), Math.PI / 2)
  tour.groupe.add(laMontre.racine)
  laMontre.racine.visible = false
  tour.cadran.chiffres()
  const centreCadran = () => M.dedans('mecanisme').racine.localToWorld(new Vector3(...cadran.centre))
  /** Ouverte, le couvercle à gauche : son milieu, à gauche du petit cadran. */
  const ouMontre = () => centreCadran().add(new Vector3(-0.23 - 0.052 * GRANDIE, 0, 0.02))
  function vueCadran(): number[] {
    const [n, haut] = [new Vector3(0, 0, 1), new Vector3(0, 1, 0)]
    const rect = (centre: Vector3, l: number, h: number): Rectangle => ({ centre, normale: n, haut, largeur: l, hauteur: h })
    return vueEnFace([rect(centreCadran(), 0.36, 0.36), rect(ouMontre().add(new Vector3(-0.019 * GRANDIE, 0, 0)), 0.18 * GRANDIE, 0.36)], R.camera.fov, { l: innerWidth, h: innerHeight }, bordsDePage()).vue
  }
  async function hectorTendSaMontre(): Promise<void> {
    M.pres(true)
    hector.lacet = P.hector[2]
    if (!montreEcrite && M.etat()) { montre.mot(R.renderer, M.etat()!.textes['mot-d-hector'], MOT); montreEcrite = true }
    const o = laMontre.racine, a = ouMontre(), de = hector.b.versMonde(new Vector3(0, 0.75, 0.3))
    void L.vies.get(hector.b)!.jouer('oui')
    void L.voir(vueCadran(), 1.6)
    o.visible = true
    o.quaternion.copy(face)
    jouerSon('fiou')
    await bouger(1.3, (k) => { o.position.lerpVectors(de, a, doux(k)).z += 0.5 * k * (1 - k); o.scale.setScalar(1 + (GRANDIE - 1) * doux(k)) })
    await L.attendre(0.8)
  }
  let montreEcrite = false
  const lireSonMot = (texte: string) => L.lire(M.dedans('montre.tour.couvercle'), 'mot', texte, MOT)

  // ─── La grande horloge et les cloches ───
  const cloche = M.dedans('cloche').racine
  async function coup(): Promise<void> {
    jouerSon('cloche')
    await bouger(1.15, (k) => { cloche.rotation.z = 0.5 * Math.sin(2 * Math.PI * k) * (1 - 0.35 * k) })
  }
  /** La tour vue du village : la caméra saute dehors, personne n'y est. */
  async function dehors(vue: number[]): Promise<void> {
    M.pres(true)
    M.montrerDecor(GARE)
    M.cam.poser(vue, true)
    await L.attendre(0.4)
  }

  // ─── À la gare : le train, Margot ───
  const train = M.dehors('petit_train'), gareZ = train.position.z, vif = new TrainVivant(train)
  let parti = false, moment = ''
  const vol = new EnVol(margot, L.vies.get(margot)!), barriere = M.dehors('barriere.quai'), lettre = M.dehors('lettre.anatole').racine
  margot.racine.visible = lettre.visible = false
  // La lettre au bout de son bec, mise au repos : elle suit ensuite sa tête.
  const [, becY, becZ] = margot.fiche.volumes.find((v) => v.id === 'bec')!.c!
  margot.mouvoir(0)
  margot.racine.updateMatrixWorld(true)
  lettre.position.copy(margot.versMonde(new Vector3(0, becY - 0.07, becZ + 0.062)))
  lettre.quaternion.copy(margot.racine.quaternion).multiply(new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), 1.05))
  lettre.scale.setScalar(1.35)
  margot.os.head.attach(lettre)

  return {
    choses: {
      [TOUR]: {
        'geste:poser-la-roue': { objets: ['roue', 'mecanisme#axe'] },
        'geste:fermer-la-porte': { objets: ['grille#porte', 'grille'] },
        'geste:tourner-la-manivelle': { objets: ['manivelle', 'mecanisme#manivelle'] },
        'grandes-aiguilles': { objets: ['mecanisme#cadran'], place: P.cadran },
      },
    },
    lire: { 'mise-a-l-heure': lireSonMot, 'reponse-d-anatole': (texte) => L.lire(null, '', texte, { matiere: 'papier', ecriture: 'imprimerie' }) },
    gestes: {
      async mecanisme() {
        void voir('gestes', 1)
        await L.allerA(P.attend)
        // Ce qui reste à faire : les gestes faits le sont dans l'ordre de la notice.
        const reste = GESTES_DE_LA_NOTICE.slice(Number(fait('horloge.remontage') ?? 0))
        dernier = (await L.toucher(reste.map((g) => `geste:${g}`), false)).slice(6)
        return dernier
      },
      async 'grandes-aiguilles'(texte) {
        M.pres(true)
        await L.voir(vueCadran(), 0.9)
        return mettreALHeure(M, tour.cadran, async () => { await lireSonMot(texte); await L.voir(vueCadran(), 0.8) }, true)
      },
    },
    temps: {
      [GESTES_FAITS['poser-la-roue']]: async () => { await poserLaRoue(); void vie().jouer('oui'); await L.attendre(0.8) },
      [GESTES_FAITS['fermer-la-porte']]: async () => { tour.porte(0); await L.attendre(0.85); jouerSon('toc'); void vie().jouer('oui'); await L.attendre(0.8) },
      [GESTES_FAITS['tourner-la-manivelle']]: tournerLaManivelle,
      'rien ne bouge': rienNeBouge,
      'toutes les roues se mettent à tourner': async () => {
        tour.marche(true)
        tour.tic = () => jouerSon('tic')
        void L.allerA(P.attend).then(() => vie().jouer('joie'))
        await voir('roues', 1.3)
        await L.attendre(2.4)
        void L.voir(VUES.entree, 1.6)
        await hectorMonte()
        tour.tic = null
        void L.vies.get(hector.b)!.jouer('joie')
        await L.attendre(0.4)
      },
      'Hector tend sa montre ouverte': hectorTendSaMontre,
      'Hector regarde les grandes aiguilles': async () => {
        const t = hector.b.versMonde(hector.b.position('head'))
        await L.voir(M.cam.ajuster([t.x + 0.75, t.y + 0.1, t.z + 1.5, t.x, t.y - 0.12, t.z]), 0.9)
        await L.vies.get(hector.b)!.jouer('non')
      },
      'Plume met les grandes aiguilles sur 4 heures': async () => {
        laMontre.racine.visible = false
        await dehors(V.tour)
        gare.horloge.regler('juste', QUATRE_HEURES, 3)
        await bouger(3.6, () => {})          // (l'horloge de ses aiguilles, pas celle des attentes)
        if (fait('horloge.roue') === 'bois') {
          // La roue de bois glisse un peu : dix minutes de retard, cran par cran.
          let m = 0
          await bouger(1.6, (k) => { const n = Math.floor(k * RETARD); if (n !== m) { m = n; gare.horloge.regler('juste', QUATRE_HEURES - n); if (n % 3 === 0) jouerSon('tic') } })
          await L.attendre(0.7)
        }
      },
      'les cloches de la tour sonnent': async () => {
        hector.b.racine.visible = false
        M.montrerDecor(TOUR)
        M.cam.poser(V.cloche, true)
        await L.attendre(0.3)
        await coup()
        await coup()
        await dehors(V.tour)
        void L.voir(V.village, 3)
        await coup()
        await coup()
        await L.attendre(0.6)
      },
      'le petit train siffle et part': async () => {
        void L.voir(VUES.train, 1.4)
        await hector.aller([[11.9, 5.6], [P.quai[0], P.quai[1]]], P.quai[2])
        jouerSon('sifflet')
        void L.vies.get(hector.b)!.jouer('saluer')
        await L.attendre(0.7)
        parti = true
        await bouger(5, (k) => { train.position.z = gareZ + 26 * k ** 2 })
        train.racine.visible = false
      },
      'Margot se pose sur la barrière': async () => {
        const perche = barriere.racine.localToWorld(new Vector3(0.75, 0.515, 0))
        margot.racine.visible = lettre.visible = true
        margot.racine.position.set(21, 5.6, 11.5)          // du ciel, par-dessus la voie : la maison est à droite
        void hector.aller([[P.hectorLettre[0], P.hectorLettre[1]]], P.hectorLettre[2])
        void L.allerA(P.lettre)
        void L.attendre(0.7).then(() => voir('barriere', 1.4))
        jouerSon('flap')
        await vol.vers([margot.racine.position.clone(), new Vector3(16.5, 3.0, 11), perche.clone().add(new Vector3(0.5, 0.45, 0.1)), perche], 2.4)
        vol.poser()
        margot.racine.position.copy(perche)
        vol.lacet = -1.9
        await L.attendre(0.5)
      },
    },
    regler(e, net) {
      const n = Number(e.faits['horloge.remontage'] ?? 0), marche = !!e.joues['tic-tac'], sonnee = !!e.joues['l-horloge-sonne'], finie = !!e.joues['mirabou-a-l-heure']
      if (net) {
        const dedans = e.lieu === TOUR && marche && !sonnee
        hectorDansLaTour(dedans)
        if (dedans) hector.poser(...P.hector)
        hector.b.racine.visible = e.lieu !== TOUR || dedans
        if (e.lieu === TOUR) {
          laRoue(n > 0)
          tour.porte(n > 1 ? 0 : 1, true)
          tour.remonter(n > 2 ? 1 : 0, true)
          tour.marche(marche)
        } else if (sonnee && !finie) {
          hector.poser(...P.merci)
        }
        train.position.z = gareZ
      }
      if (e.lieu === TOUR && !roue) laRoue(n > 0)
      // Le temps a passé (l'écran noir) : Plume attend à sa place, même si elle partait.
      if (!net && moment !== e.moment && e.lieu === TOUR) L.poser(L.o.lieu.plume)
      moment = e.moment
      // Le train de 4 heures attend l'heure juste pour partir.
      if (sonnee) train.racine.visible = !parti && !finie
    },
    // Hector remercie : de plus près, une fois Plume arrivée (au téléphone, la caméra suit d'abord sa marche).
    arrive: () => (M.etat()?.lieu === GARE && joue('l-horloge-sonne') && !joue('mirabou-a-l-heure') ? voir('merci', 1.2) : undefined),
    image(t, dt) {
      mouvements.image(dt)
      vif.image(t, village.visible ? dt : 0)
      if (margot.racine.visible) vol.image(dt)
      if (main) vie().tenir('accroupir', 0.09 * (1 - Math.cos(main.a)) * main.k, 0.05)
      montre.aiguilles.image(t)
    },
    apres() {
      if (main) { main.t.angle(main.a); main.t.poserMain(main.a, main.k) }
    },
    robot: {
      etat: () => ({ tourne: tenue, cadranTour: tour.cadran.minutes }),
      ouManivelle: () => { const p = ouManivelle(); return [p.x, p.y] },
      /** Le petit cadran du mécanisme à l'écran : son milieu et son rayon (pixels). */
      cadranTour() { const c = centreCadran(), a = ecran(c.clone()), b = ecran(c.add(new Vector3(cadran.largeur / 2, 0, 0))); return [a.x, a.y, b.x - a.x] },
    },
  }
}
