// Trouver la roue de l'horloge (lot JH2, 24/12) : ce qui se joue dans la tour et sur la place de la gare. Le moulin et la berge
// ont leur page (horloge-riviere.ts). Ici, pour la page de la gare qui tient le monde (horloge-gare.ts) :
//   - la notice, lue au mur de la tour puis recopiée ;
//   - la commande au guichet : on lit le prix dans le catalogue, on pose les gemmes de la bourse de Barnabé (src/payer.ts) ;
//   - le petit train de 4 heures, les trois colis tout pareils : on lit les étiquettes (src/choix-de-pres.ts) ;
//   - Boulon qui redresse la vieille roue (geste commun « maintenir »).
// Rien n'est jugé ici : le guichet rend la somme posée, le reste rend ce que l'enfant a pris.
import { Quaternion, Raycaster, Vector2, Vector3, type Mesh, type Object3D } from 'three'
import { BOURSE_DE_BARNABE, COLIS_DU_TRAIN, PRIX_DE_LA_ROUE } from '../../../src/adventure/histoire/horloge'
import { ChoixDePres } from './choix-de-pres'
import { jouerSon } from './farces'
import { ecrire } from './lire'
import { COLIS } from './gare-monde'
import type { MondeHorloge, Tableaux } from './horloge-monde'
import type { Place } from './lieu-pilote'
import { Maintenir } from './maintenir'
import { composerSomme } from './payer'
import type { Personnage } from './personnage'
import { surObjets } from './pilote'

/** La roue que l'enfant a trouvée (`horloge.roue`) : l'objet à poser sur l'axe de la tour. Boulon repose la vieille. */
export const OBJET_DE_LA_ROUE: Record<string, string> = { augustin: 'horloge_roue_de_rechange', bois: 'horloge_roue_douze', achetee: 'horloge_roue_neuve', boulon: 'gare_roue_redressee' }
/** Ce que la page de la gare doit charger pour ces tableaux, en plus du décor de HD1. */
export const OBJETS_DE_LA_ROUE = ['horloge_roue_neuve', 'gare_colis_velo', 'gare_colis_pale', 'horloge_cle'] as const

const HAUT = new Vector3(0, 1, 0)
const PAPIER = { matiere: 'papier', ecriture: 'imprimerie' } as const
/** Les places de la gare : l'enfant devant le guichet, Hector à côté ; devant le quai des colis, Hector de l'autre côté. */
export const PLACES = {
  guichet: [12.1, 4.45, 1.9] as Place, hectorGuichet: [12.35, 3.0, 0.9] as Place,
  colis: [12.5, 9.15, 2.0] as Place, hectorColis: [13.0, 6.95, -0.35] as Place,
  notice: [-0.35, -0.35, -2.55] as Place, mecanisme: [0.95, 0.15, -2.6] as Place, vieilleRoue: [0.12, -0.3, -1.19] as Place,
}
export const VUES = {
  guichet: [10.15, 1.55, 5.35, 13.0, 0.85, 3.35],
  colis: [10.75, 1.5, 8.35, 14.0, 0.62, 8.0],
  train: [10.6, 1.9, 9.8, 16.0, 1.05, 8.3],
  entree: [0.05, 1.6, 3.55, 0.02, 1.02, -1.0],
  axe: [-0.1, 1.2, 1.1, 0.12, 0.92, -0.8],
  vieille: [0.1, 1.0, 1.85, -0.2, 0.32, -0.1],
} satisfies Record<string, number[]>

export function tableauxDeLaRoue(M: MondeHorloge): Tableaux {
  const { R, L, dehors, dedans } = M, canvas = R.renderer.domElement, plume = L.plume, hector = M.hector.b
  const pres = new ChoixDePres(M.cam)
  const voir = (v: keyof typeof VUES, s = 1.2) => L.voir(VUES[v], s)
  const joue = (b: Personnage, geste: string) => void L.vies.get(b)?.jouer(geste)

  // ─── De petits mouvements, menés à chaque image ───
  let anims: { t: number; d: number; a(k: number): void; fin(): void }[] = []
  const bouger = (d: number, a: (k: number) => void) => new Promise<void>((fin) => anims.push({ t: 0, d, a, fin }))
  /** Hector va à une place, en passant devant sa table (jamais à travers). */
  const hectorVa = ([x, z, l]: Place) => {
    const p = hector.racine.position
    if (Math.hypot(p.x - x, p.z - z) < 0.05) { M.hector.lacet = l; return Promise.resolve() }
    return M.hector.aller([...(p.z < 2.2 ? [[11.75, 2.2] as [number, number]] : []), ...(z > 6 ? [[11.9, 5.2] as [number, number]] : []), [x, z]], l)
  }
  const doux = (k: number) => k * k * (3 - 2 * k)
  /** Dans la sacoche : un petit bond, et la chose rapetisse. */
  async function dansLaSacoche(o: Object3D): Promise<void> {
    R.monde.attach(o)
    const de = o.position.clone(), e = o.scale.x
    joue(plume, 'joie')
    await bouger(0.8, (k) => {
      o.position.lerpVectors(de, plume.racine.position.clone().add(new Vector3(0, 0.32, 0)), doux(k)).y += 1.4 * k * (1 - k)
      o.scale.setScalar(e * (1 - 0.85 * k))
    })
    o.visible = false
    o.scale.setScalar(e)
    jouerSon('pouf')
  }

  // ─── Le train et les colis ───
  const train = dehors('petit_train').racine, gareZ = train.position.z
  const colis = COLIS.map((nom, i) => ({ id: COLIS_DU_TRAIN.find((x) => x.etiquette === nom)!.id, o: dehors(`colis.${i + 1}`), chez: dehors(`colis.${i + 1}`).position.clone(), q: dehors(`colis.${i + 1}`).tour.clone() }))
  const plaque = (o: Object3D): Mesh => { let m: Mesh | null = null; o.traverse((x) => { if (x.userData.ecrit) m ??= x as Mesh }); return m! }
  const dedansDe: Record<string, string> = { 'roue-de-velo': 'gare_colis_velo', 'roue-de-moulin': 'gare_colis_pale', 'roue-d-horloge': 'horloge_roue_neuve' }
  const range = () => { for (const x of colis) { x.o.position.copy(x.chez); x.o.tour.copy(x.q) } }
  /** Le colis tressaute, et ce qu'il y a dedans dépasse du carton ; `monte` : jusqu'où (m). */
  async function dedansDepasse(id: string, monte: number): Promise<Object3D> {
    const x = colis.find((y) => y.id === id)!, o = M.objet(dedansDe[id])
    x.o.racine.add(o)
    o.visible = true
    o.scale.setScalar(1)
    // Les roues de l'horloge sont couchées dans l'atelier : celle-ci se tient debout, sa belle face vers l'enfant.
    o.quaternion.identity()
    if (id === 'roue-d-horloge') o.quaternion.setFromAxisAngle(new Vector3(1, 0, 0), Math.PI / 2)
    const bas = id === 'roue-d-horloge' ? 0.2 : 0.0
    jouerSon('toc')
    await bouger(0.9, (k) => {
      o.position.set(0, bas + monte * doux(k), -0.02)
      x.o.tour.copy(x.q).multiply(new Quaternion().setFromAxisAngle(new Vector3(0, 0, 1), 0.05 * Math.sin(k * 25) * (1 - k)))
    })
    return o
  }
  async function pasLeBon(id: string): Promise<void> {
    void voir('colis', 0.8)
    await L.allerA(PLACES.colis)
    joue(hector, 'pencher')
    const o = await dedansDepasse(id, 0.24)
    joue(hector, 'non')
    await L.attendre(1.2)
    await bouger(0.5, (k) => { o.position.y = 0.24 * (1 - doux(k)) })
    o.removeFromParent()
  }

  // ─── Choisir un colis en lisant ───
  let prendre: ((id: string) => void) | null = null
  const colisTouche = (e: PointerEvent): string | null => {
    const r = canvas.getBoundingClientRect(), y = new Raycaster()
    y.setFromCamera(new Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1), R.camera)
    return pres.touche(y) ?? colis.map((x) => ({ id: x.id, d: y.intersectObject(x.o.racine, true)[0]?.distance ?? Infinity })).filter((x) => x.d < Infinity).sort((a, b) => a.d - b.d)[0]?.id ?? null
  }
  canvas.addEventListener('pointerup', (e) => { const id = prendre && !L.enTrainDeLire && colisTouche(e); if (id) prendre!(id) })
  canvas.addEventListener('pointermove', (e) => { if (prendre && e.pointerType === 'mouse') canvas.style.cursor = colisTouche(e) ? 'pointer' : '' })
  async function choisirUnColis(): Promise<string> {
    await pres.ouvrir(colis.map((x) => ({ id: x.id, plaque: plaque(x.o.racine) })), { cacher: [plume.racine, hector.racine], marges: { droite: 150 } })
    const id = await new Promise<string>((ok) => (prendre = ok))
    prendre = null
    canvas.style.cursor = ''
    pres.fermer()
    return id
  }

  // ─── Boulon et la vieille roue ───
  const tordue = dedans('vieille-roue.tordue').racine, droite = dedans('vieille-roue.redressee').racine
  async function redresser(): Promise<string> {
    void voir('vieille', 1.0)
    await L.allerA(PLACES.vieilleRoue)
    // La clé, debout sur le moyeu de la roue couchée : elle va et vient, un cran à la fois.
    const cle = M.objet('horloge_cle')
    dedans('vieille-roue.tordue').racine.parent!.add(cle)
    cle.visible = true
    cle.position.copy(tordue.position).add(new Vector3(0, 0.075, 0))
    const couche = new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), -Math.PI / 2)
    const poser = (a: number) => cle.quaternion.setFromAxisAngle(HAUT, a).multiply(couche)
    poser(0.6)
    const q0 = tordue.quaternion.clone()
    let dents = 0
    const vie = L.vies.get(plume)!
    vie.tenir('pencher', 0.7, 0.4)
    vie.tenir('montrerR', 1, 0.4)
    await new Promise<void>((fini) => {
      const m = new Maintenir(canvas, {
        duree: 3.4, retour: 0, orbite: R.orbit,
        touche: surObjets(canvas, R.camera, () => [tordue, droite, cle]),
        aide: { ou: () => { const p = tordue.getWorldPosition(new Vector3()).project(R.camera), r = canvas.getBoundingClientRect(); return { x: r.left + ((p.x + 1) / 2) * r.width, y: r.top + ((1 - p.y) / 2) * r.height } }, dire: () => void M.dire('plume', 'Garde ton doigt sur la roue, et je serre !', true) },
        avance(p) {
          const cran = (p * 9) % 1
          poser(0.6 - 1.0 * Math.min(1, cran * 1.6) + (cran > 0.62 ? (cran - 0.62) / 0.38 : 0))
          // Elle se redresse dent après dent : le pli s'aplatit, puis c'est la roue droite.
          tordue.scale.set(1, 1 - 0.8 * p, 1)
          tordue.quaternion.copy(q0).multiply(new Quaternion().setFromAxisAngle(HAUT, 0.02 * Math.sin(p * 90)))
          if (Math.floor(p * 9) > dents) { dents++; jouerSon('grince') }
        },
        fini() { m.defaire(); fini() },
      })
      m.armer()
    })
    vie.tenir('pencher', 0, 0.4)
    vie.tenir('montrerR', 0, 0.4)
    tordue.scale.set(1, 1, 1)
    tordue.quaternion.copy(q0)
    M.tour.vieilleRoue('redressee')
    cle.removeFromParent()
    jouerSon('ding')
    return 'redressee'
  }

  /** Le train est arrivé pendant cette visite (le moteur ne le compte qu'à la fin du moment). */
  let arrive = false
  return {
    choses: {
      'village.gare': {
        guichet: { objets: ['gare.guichet#guichet', 'gare.guichet', 'gare.catalogue'], place: PLACES.guichet },
        'colis-du-train': { objets: ['gare.quai-colis#colis', 'gare.quai-colis'], place: PLACES.colis },
      },
      'village.tour-de-l-horloge': {
        'notice-de-l-horloge': { objets: ['notice#notice', 'notice'], place: PLACES.notice },
        'vieille-roue': { objets: ['vieille-roue.tordue'], place: PLACES.vieilleRoue },
        mecanisme: { objets: ['mecanisme#mecanisme', 'mecanisme'], place: PLACES.mecanisme },
      },
    },
    lire: {
      'colis-de-la-gare': async () => {},            // les étiquettes se lisent sur les colis, en choisissant
      'notice-de-l-horloge': async (texte) => { await L.allerA(PLACES.notice); await L.lire(dedans('notice'), 'notice', texte, PAPIER) },
      'catalogue-de-la-gare': async (texte) => { await L.allerA(PLACES.guichet); await L.lire(dehors('gare.catalogue'), 'page', texte, PAPIER) },
    },
    gestes: {
      'notice-de-l-horloge': async () => 'lue',
      async guichet(texte) {
        void voir('guichet', 1.0)
        await L.allerA(PLACES.guichet)
        let pose = 0
        await composerSomme({ titre: 'Pose les gemmes sur le comptoir', cible: PRIX_DE_LA_ROUE, comptoir: texte ? [texte] : [], bourse: BOURSE_DE_BARNABE, nomBourse: 'La bourse des courses : ', sansArreter: true, dire: (qui, texte) => M.dire(qui, texte), poser: (n) => { pose = n } })
        return String(pose)
      },
      'colis-du-train': choisirUnColis,
      'vieille-roue': redresser,
    },
    temps: {
      'un escalier de bois monte': async () => { await voir('entree', 1.6); await L.attendre(0.6); await voir('axe', 1.6); await L.attendre(1.6); await voir('vieille', 1.2); await L.attendre(1.4); void voir('entree', 1.2) },
      'Plume recopie la notice': async () => { joue(plume, 'oui'); await L.attendre(1.2); void voir('entree', 1.2) },
      'Hector compte les gemmes, tamponne': async () => {
        void voir('guichet', 0.8)
        await hectorVa(PLACES.hectorGuichet)
        joue(hector, 'oui')
        await L.attendre(0.9)
        jouerSon('toc')
        await L.attendre(0.9)
      },
      'Hector compte les gemmes, et les repousse': async () => {
        void voir('guichet', 0.8)
        await hectorVa(PLACES.hectorGuichet)
        joue(hector, 'non')
        await L.attendre(1.4)
      },
      'le petit train entre en gare': async () => {
        M.pres(false)
        arrive = true
        M.gare.colis(false)
        train.visible = true
        train.position.z = gareZ - 16
        jouerSon('sifflet')
        void hectorVa(PLACES.hectorColis)
        await voir('train', 1.4)
        await bouger(4.2, (k) => { train.position.z = gareZ - 16 * (1 - k) ** 2 })
        jouerSon('sifflet')
        await L.attendre(0.6)
        void voir('colis', 1.4)
        await L.allerA(PLACES.colis)
        // Hector les pose un par un, du wagon au quai.
        M.gare.colis(true)
        range()
        for (const x of colis) x.o.racine.visible = false
        for (const x of colis) {
          x.o.racine.visible = true
          await bouger(0.55, (k) => { x.o.position.copy(x.chez).add(new Vector3(0, 0.9 * (1 - k * k), -0.5 * (1 - k))) })
          jouerSon('toc')
        }
        joue(hector, 'oui')
        await L.attendre(0.6)
      },
      'Hector soulève un coin du papier : un rayon': () => pasLeBon('roue-de-velo'),
      'Hector soulève un coin du papier : une grande': () => pasLeBon('roue-de-moulin'),
      'Plume ouvre le colis': async () => {
        void voir('colis', 0.8)
        await L.allerA(PLACES.colis)
        const o = await dedansDepasse('roue-d-horloge', 0.42)
        jouerSon('scintille')
        const q = o.quaternion.clone()
        await bouger(1.6, (k) => { o.quaternion.copy(q).multiply(new Quaternion().setFromAxisAngle(HAUT, 2 * Math.PI * doux(k))) })
        await dansLaSacoche(o)
      },
      'Boulon donne des tours de clé': async () => {
        joue(plume, 'joie')
        await L.attendre(1.4)
        await dansLaSacoche(droite)
        void voir('entree', 1.2)
      },
    },
    image(_t, dt) {
      pres.image(dt)
      for (const a of anims) { a.t += dt; a.a(Math.min(1, a.t / a.d)) }
      const finies = anims.filter((a) => a.t >= a.d)
      anims = anims.filter((a) => a.t < a.d)
      for (const a of finies) a.fin()
    },
    regler(e, net) {
      const venu = arrive || !!e.joues['les-trois-colis']
      train.visible = venu
      if (net) {
        if (e.textes['catalogue-de-la-gare']) ecrire(R.renderer, dehors('gare.catalogue'), 'page', e.textes['catalogue-de-la-gare'], { ...PAPIER, encre: '#1E140C' }, 6)   // dans la version de l'enfant
        train.position.z = gareZ
        range()
        M.gare.colis(venu && !e.joues['les-trois-colis'])
      }
      if (e.faits['horloge.roue'] === 'boulon') M.tour.vieilleRoue('absente')
    },
    robot: {
      etat: () => ({ colis: !!prendre, mots: pres.etat(), arrive }),
      /** Où toucher l'étiquette d'un colis, ou la vieille roue (pixels). */
      ouRoue(id: string) {
        const o = id === 'vieille-roue' ? tordue : plaque(colis.find((x) => x.id === id)!.o.racine), p = o.getWorldPosition(new Vector3()).project(R.camera)
        return [((p.x + 1) / 2) * innerWidth, ((1 - p.y) / 2) * innerHeight]
      },
    },
  }
}
