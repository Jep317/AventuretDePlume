// « Quelle heure est-il ? » (lot JH1) : la place de la gare (Hector affolé, le pain brûlé de Rosalie), les deux montres, le
// cadran d'essai. Le moteur juge ; ici on montre et on rend ce que l'enfant a choisi ou réglé.
//   - les deux montres : l'enfant touche l'une, puis l'autre ; chacune se voit entière (l'heure), puis son petit mot se lit de
//     près ; elles vont alors côte à côte (src/comparer.ts), et deux boutons écrits demandent laquelle garder ;
//   - rien d'autre que l'heure et le mot ne les distingue (Jérémie, 24/12) : même grossissement, chacune sa place, pas de
//     tic-tac avant le choix ;
//   - le cadran d'essai : la montre d'Hector reste à côté, un bouton la fait revoir de près autant qu'on veut.
import { Raycaster, Vector2, Vector3 } from 'three'
import { MONTRES } from '../../../src/adventure/histoire/horloge'
import type { Aiguilles } from './aiguilles'
import { cacherBoutons, montrerBoutons } from './boutons'
import { aComparer, bordsDePage, Comparer, emplacementsDe, vueEnFace, type Rectangle } from './comparer'
import { mainVers } from './deux-mains'
import { Fumee, FUMEE_NOIRE } from './fumee'
import type { MondeHorloge, Tableaux } from './horloge-monde'
import { BOUTONS, VOIR_L_AUTRE, VOIR_UNE_MONTRE } from './horloge.textes'
import { placeDe, type Chose } from './lieu-pilote'
import { ecrire, type Style } from './lire'
import { Montre } from './montres'
import type { Objet } from './tableau'

type Qui = 'hector' | 'capitaine'
/** Où elles attendent, sur le bord plat de la table (repère de la table) ; et leur côté quand on les compare. */
const SUR_LA_TABLE: Record<Qui, [number, number, number]> = { hector: [-0.02, 0.551, 0.2], capitaine: [-0.38, 0.551, 0.18] }
const COTE = { capitaine: 0, hector: 1 } as const
const MOT: Record<Qui, { objet: string; style: Style }> = {
  hector: { objet: 'montre.hector.couvercle', style: { matiere: 'papier', ecriture: 'attachee' } },
  capitaine: { objet: 'montre.capitaine.mot', style: { matiere: 'papier', ecriture: 'imprimerie' } },
}

/** L'enfant tourne les aiguilles d'un cadran, autant qu'il veut ; un bouton fait revoir la montre d'Hector (`revoir`, qui
 *  ramène aussi devant le cadran). Rend l'heure mise (« 09:00 »). Le cadran d'essai, puis celui de la tour (horloge-sonne.ts). */
export async function mettreALHeure({ L, R }: MondeHorloge, cadran: Aiguilles, revoir: () => Promise<void>, apresMidi: boolean): Promise<string> {
  const lacher = cadran.saisir(R.renderer.domElement, R.camera, R.orbit)
  for (;;) {
    const fait = L.voila(BOUTONS.heure).then(() => 'fait')
    const quoi = await Promise.race([fait, montrerBoutons([{ id: 'revoir', texte: BOUTONS.relire }])])
    if (quoi === 'fait') break
    document.querySelector<HTMLElement>('#voila-pilote')!.hidden = true
    await revoir()
  }
  cacherBoutons()
  lacher()
  return cadran.valeur(apresMidi)
}

export function tableauxDeLHeure(M: MondeHorloge): Tableaux {
  const { L, R, cam, hector, rosalie, gare } = M, table = M.dehors('gare.table')
  const derriere = placeDe(table, 'hector'), devant = placeDe(table, 'enfant')
  const vieH = () => L.vies.get(hector.b)!, vieR = () => L.vies.get(rosalie.b)!

  // ─── Les montres ───
  const montres = { hector: new Montre(M.T, 'montre.hector', MONTRES.hectorMatin), capitaine: new Montre(M.T, 'montre.capitaine', MONTRES.capitaine) }
  const objet = (q: Qui) => M.dehors(`montre.${q}`)
  for (const q of ['hector', 'capitaine'] as const) { const r = objet(q).racine; table.racine.add(r); r.position.set(...SUR_LA_TABLE[q]); r.rotation.set(0, 0, 0) }
  const comparer = new Comparer(cam, emplacementsDe(table))
  const chose = (q: Qui) => ({ ...aComparer(objet(q), 'cadran'), id: q, entiere: true })
  let textes: Record<string, string> = {}
  /** Combien de montres sur la table : aucune (Hector agite la sienne), les deux, celle d'Hector. */
  let surLaTable = -1
  function montrer(n: number): void {
    if (n === surLaTable) return
    surLaTable = n
    objet('hector').racine.visible = n > 0
    objet('capitaine').racine.visible = n === 2
    M.brandir.objet.racine.visible = n === 0
  }
  montrer(0)

  /** La montre entière (l'heure), un instant ; puis son petit mot, que l'enfant lit. */
  async function voir(q: Qui, texte: string): Promise<void> {
    M.pres(true)
    const r = objet(q).racine, face = comparer.ids.includes(q) ? null : r
    r.updateWorldMatrix(true, true)
    if (face) {
      const c = new Vector3(q === 'hector' ? -0.05 : 0, 0, q === 'hector' ? 0 : 0.03).applyMatrix4(r.matrixWorld)
      const o = new Vector3(q === 'hector' ? -0.05 : 0, 0.3, (q === 'hector' ? 0 : 0.03) + 0.17).applyMatrix4(r.matrixWorld)
      await L.voir(cam.ajuster([o.x, o.y, o.z, c.x, c.y, c.z]), 1.1)
      await L.attendre(1.3)
    }
    await L.lire(M.dehors(MOT[q].objet), 'mot', texte, MOT[q].style)
  }
  let lues: Qui[] = []
  /** Les deux petits mots, dans l'ordre que l'enfant veut (le moteur demande l'un, puis l'autre). */
  async function lireLesMontres(texte: string, demande: Qui): Promise<void> {
    if (lues.includes(demande)) return
    textes = { ...textes, [demande]: texte }
    while (lues.length < 2) {
      const reste = (['hector', 'capitaine'] as const).filter((q) => !lues.includes(q)), d = lues.length ? VOIR_L_AUTRE : VOIR_UNE_MONTRE
      await L.voir(vueTable(), 1)
      void M.dire(d.qui, d.texte, true)
      const q = (await L.toucher(reste.map((x) => `montre:${x}`), false)).slice(7) as Qui
      await voir(q, textes[q])
      lues.push(q)
      await comparer.poser(chose(q), COTE[q])
    }
  }
  /** La table de près : les deux montres et le cadran d'essai. */
  const dansLaTable = (x: number, y: number, z: number) => new Vector3(x, y, z).applyMatrix4(table.racine.matrixWorld)
  function vueTable(): number[] {
    table.racine.updateWorldMatrix(true, false)
    const o = dansLaTable(-0.09, 1.16, 0.7), c = dansLaTable(-0.07, 0.6, 0.09)
    return cam.ajuster([o.x, o.y, o.z, c.x, c.y, c.z])
  }
  /** Le cadran d'essai, et à sa gauche la montre d'Hector. */
  function vueCadran(): number[] {
    const [, droite] = emplacementsDe(table), e = table.fiche.etiquettes!.find((x) => x.nom === 'cadran')!
    const cadran: Rectangle = { ...droite, centre: new Vector3(...e.centre).applyMatrix4(table.racine.matrixWorld), largeur: 0.3, hauteur: 0.29 }
    return vueEnFace([droite, cadran], R.camera.fov, { l: innerWidth, h: innerHeight }, bordsDePage()).vue
  }
  async function hectorDit(geste: 'oui' | 'non'): Promise<void> {
    const t = hector.b.versMonde(hector.b.position('head')), o = dansLaTable(-0.35, 1.25, 1.5)
    M.pres(true)
    await L.voir(cam.ajuster([o.x, o.y, o.z, t.x, t.y - 0.12, t.z]), 0.9)
    await vieH().jouer(geste)
  }

  /** Pendant la question : toucher une montre la montre en grand, toucher encore la repose. */
  function loupe(): () => void {
    const toile = R.renderer.domElement, rayon = new Raycaster()
    const f = (e: PointerEvent) => {
      const b = toile.getBoundingClientRect()
      rayon.setFromCamera(new Vector2(((e.clientX - b.left) / b.width) * 2 - 1, -((e.clientY - b.top) / b.height) * 2 + 1), R.camera)
      comparer.toucher(rayon)
    }
    toile.addEventListener('pointerup', f)
    return () => toile.removeEventListener('pointerup', f)
  }

  // ─── Hector agite sa montre, Rosalie porte son pain ───
  let agite = 0, court = false
  const pain = M.dehors('pain.brule'), dore = M.dehors('pain.dore'), fumee = new Fumee(R.monde, 14, ...FUMEE_NOIRE)
  for (const p of [pain, dore]) p.racine.scale.setScalar(1.35)
  dore.racine.visible = false
  let bouffee = 0
  function porterLePain(pain: Objet): void {
    const b = rosalie.b, x = b.fiche.ancres.corps, devantElle = (x.centre?.[2] ?? 0) + (x.rayons?.[2] ?? 0.25) + 0.13
    pain.racine.position.copy(b.versMonde(new Vector3(0, 0.62, devantElle)))
    pain.racine.quaternion.copy(b.racine.quaternion)
    pain.racine.updateMatrixWorld(true)
    for (const [c, s] of [['L', 1], ['R', -1]] as const) mainVers(b, c, pain.racine.localToWorld(new Vector3(s * 0.08, 0, 0.02)), new Vector3(0, 1, 0), new Vector3(-s * 0.25, 0, 1), 1)
  }
  async function arriverAvec(p: Objet, d: number): Promise<void> {
    rosalie.poser(3.4, 1.0, 1.4)
    pain.racine.visible = p === pain
    dore.racine.visible = p === dore
    rosalie.b.racine.visible = true
    void M.large(1.2)
    await rosalie.aller([[6.4, 3.0], [8.4, 5.9], [ELLE[0], ELLE[1]]], ELLE[2])
    await L.voir(faceA(rosalie.b.racine.position, d), 1)
  }
  async function courir(): Promise<void> {
    court = true
    for (let i = 0; court && i < 3; i++) for (const [x, z] of [[11.2, 7.0], [11.0, 2.4]] as const) if (court) await hector.aller([[x, z]])
    court = false
  }
  const ICI: [number, number] = [11.0, 3.9], ELLE: [number, number, number] = [10.6, 6.5, -1.9]
  /** Où Plume va lui parler : à côté de lui sur la place, devant sa table ensuite. */
  const chef: Chose = { objets: ['perso:hector'], place: [10.3, 4.8, 2.4] }
  /** Hector à sa place : hors de lui sur la place, puis derrière sa table. */
  function placer(aSaTable: boolean, net: boolean): void {
    if (net) { if (aSaTable) hector.poser(derriere[0], derriere[1], derriere[2]); else hector.poser(...ICI, -1.6) }
    else if (aSaTable && hector.b.racine.position.distanceTo(new Vector3(derriere[0], 0, derriere[1])) > 0.2) void hector.aller([[11.75, 2.2], [derriere[0], derriere[1]]], derriere[2]).then(() => montrer(surLaTable < 1 ? 2 : surLaTable))
  }

  return {
    choses: {
      'village.gare': {
        'chef-de-gare': chef,
        'table-d-hector': { objets: ['gare.table#table', 'gare.table'], place: devant },
        'cadran-d-essai': { objets: ['gare.table#cadran', 'gare.table'], place: devant },
        'montre:hector': { objets: ['montre.hector', 'montre.hector.couvercle'] },
        'montre:capitaine': { objets: ['montre.capitaine', 'montre.capitaine.mot'] },
      },
    },
    touche: {
      'chef-de-gare': async () => { agite = 0; await L.voir(faceA(hector.b.racine.position, chef.place === devant ? 3 : 2.4), 1) },
    },
    regler(e, net) {
      if (textes.fait !== '1') {
        montres.hector.mot(R.renderer, e.textes['mot-d-hector'], MOT.hector.style)
        ecrire(R.renderer, M.dehors(MOT.capitaine.objet), 'mot', e.textes['montre-du-capitaine'], MOT.capitaine.style, 3)
        textes = { hector: e.textes['mot-d-hector'], capitaine: e.textes['montre-du-capitaine'], fait: '1' }
      }
      montres.hector.aiguilles.regler(e.moment === 'matin' ? MONTRES.hectorMatin : MONTRES.hectorApresMidi)
      const parle = !!e.joues['hector-et-l-heure'], choisie = !!e.joues['les-deux-montres']
      if (net) {
        const la = !e.joues['a-la-gare']
        rosalie.b.racine.visible = pain.racine.visible = !la && e.moment === 'matin' && !e.faits['heure.vraie']
        rosalie.poser(...ELLE)
        if (!e.faits['heure.vraie']) gare.essai.regler(12 * 60)
        else gare.essai.regler(9 * 60)
      }
      if (net || !e.faits['heure.vraie']) placer(parle, net)          // après, il va au guichet et au train (horloge-roue.ts)
      chef.place = parle ? devant : [10.3, 4.8, 2.4]
      if (net || choisie) montrer(choisie ? 1 : parle ? 2 : 0)
      if (choisie && !comparer.ids[1]) void comparer.poser(chose('hector'), COTE.hector)
    },
    temps: {
      'la place de la gare': async () => {
        gare.colis(false)
        L.plume.racine.visible = true
        void L.voir([8.2, 2.1, 4.4, 13.6, 4.6, 5.95], 0.1)          // la grande horloge, arrêtée
        await L.attendre(2.4)
        agite = 1
        void courir()
        await M.large(1.6)
        await L.attendre(2.6)
        court = false
        await hector.aller([ICI], -1.6)
        await L.voir(faceA(hector.b.racine.position, 2.6), 1)
      },
      'Rosalie arrive avec un pain tout noir': async () => { await arriverAvec(pain, 2.5); void vieR().jouer('non', 0.5) },
      // Le même chemin, à la fin du chapitre : l'horloge a sonné juste.
      'Rosalie arrive avec un pain tout doré': async () => { await arriverAvec(dore, 3.3); void vieR().jouer('oui') },
      'sur la table, deux montres': async () => { montrer(2); M.pres(true); await L.voir(vueTable(), 1.2); await L.attendre(0.8) },
      'Plume rend la montre du Capitaine': async () => {
        await comparer.reprendre('capitaine', vueCadran())
        montrer(1)
        void vieH().jouer('oui')
        await L.attendre(0.6)
      },
      'Plume colle son oreille': async () => { comparer.regarder(COTE.capitaine); await L.attendre(1.8) },
      'Plume met le cadran sur 9 heures': () => hectorDit('oui'),
      'Hector regarde sa montre, regarde le cadran': () => hectorDit('non'),
    },
    lire: {
      'mot-d-hector': async (t) => {
        if (surLaTable === 2) return lireLesMontres(t, 'hector')
        await voir('hector', t)
      },
      'montre-du-capitaine': (t) => lireLesMontres(t, 'capitaine'),
    },
    gestes: {
      // Une réponse d'abord ; après une aide, on peut encore toucher une montre pour la voir en grand.
      async 'table-d-hector'() {
        M.pres(true)
        comparer.regarder(null)              // après une montre qui n'aide pas, on revoit les deux
        const lacher = loupe()
        const id = await montrerBoutons([{ id: 'montre-du-capitaine', texte: BOUTONS.capitaine }, { id: 'montre-d-hector', texte: BOUTONS.hector }])
        lacher()
        comparer.regarder(null)
        return id!
      },
      async 'cadran-d-essai'(texte) {
        M.pres(true)
        await L.voir(vueCadran(), 1)
        return mettreALHeure(M, gare.essai, async () => { await voir('hector', texte); await L.voir(vueCadran(), 0.8) }, false)
      },
    },
    image(_t, dt) {
      comparer.image(dt)
      fumee.image(dt)
      if (pain.racine.visible && (bouffee -= dt) < 0) { bouffee = 0.5; fumee.monter(pain.racine.localToWorld(new Vector3(0.06, 0.1, 0.07)), 0.17, 0.2) }
      montres.capitaine.aiguilles.image(_t)
    },
    apres(t) {
      if (rosalie.b.racine.visible) porterLePain(dore.racine.visible ? dore : pain)
      if (M.brandir.objet.racine.visible && hector.b.racine.visible) M.brandir.tenir(agite, agite * Math.sin(t * 2 * Math.PI * 2.4))
    },
    robot: {
      etat: () => ({ comparer: comparer.etat(), essai: gare.essai.minutes, lues: [...lues] }),
      ouMontre(q: Qui) { const v = objet(q).racine.getWorldPosition(new Vector3()).project(R.camera); return [((v.x + 1) / 2) * innerWidth, ((1 - v.y) / 2) * innerHeight] },
      /** Le cadran d'essai à l'écran : son milieu et son rayon (pixels). */
      cadran() {
        const e = table.fiche.etiquettes!.find((x) => x.nom === 'cadran')!
        const [a, b] = [0, e.largeur / 2].map((dx) => new Vector3(...e.centre).add(new Vector3(dx, 0, 0)).applyMatrix4(table.racine.matrixWorld).project(R.camera))
        return [((a.x + 1) / 2) * innerWidth, ((1 - a.y) / 2) * innerHeight, ((b.x - a.x) / 2) * innerWidth]
      },
    },
  }
}
/** Un plan sur quelqu'un, du côté de la rue, à `d` mètres. */
const faceA = (p: Vector3, d: number): number[] => [p.x - d, 1.25, p.z - 0.5, p.x, 0.75, p.z]
