// La fin de la fête (lot JF4, 24/12) : les tableaux 7 à 9, joués dans la page du sommet (src/fete-sommet.ts), qui prête son décor,
// sa foule, sa voix et son moteur.
//   7. l'heure : le mot d'Anatole et le cadran côte à côte, « C'est l'heure ! » ou « Pas encore » ; la première étoile à trouver ;
//      la lumière choisie posée dans la Lanterne ; un appui long la rallume ;
//   8. la fête : les fenêtres de l'île, la musique, la danse ; on touche ses amis, chacun dit « parce que » ;
//   9. la carte postale : tout le monde s'arrête, un cadre au choix, le grand coffre.
// `montre` et `cle` : les mots des fiches (src/adventure/histoire/fete.ts). Rien n'est désigné quand on lit l'heure ; tout le reste
// (les amis à toucher, Margot qui fait la photo) se montre.
import { Color, Group, Raycaster, TextureLoader, Vector2, Vector3, type Material, type Mesh, type MeshStandardMaterial, type PerspectiveCamera, type Sprite } from 'three'
import { CADRANS_DU_SOIR, PARCE_QUE_DES_JEUX, type Fete, type ParceQue } from '../../../src/adventure/histoire/fete'
import { Aiguilles } from './aiguilles'
import { annexes } from './annexes'
import { boutonsVisibles, cacherBoutons, montrerBoutons } from './boutons'
import { CADRES, garderCarte, photographier, type Cadre } from './photo-fete'
import { note, ouvrirLeCoffre } from './coffre'
import { ajouter, placer, type Decor } from './decor'
import { jouerSon } from './farces'
import { Bocal, encadrer, LUMIERES, type Lumiere } from './fete-objets'
import { GEMMES_POUR_TOI } from './fin-journee.textes'
import './fin-journee.css'
import type { Foule, Membre } from './foule'
import { apprendreFete, Gobelet } from './gestes-fete'
import { lueur } from './grande-lanterne'
import type { LieuPilote } from './lieu-pilote'
import { VITE } from './lieu-pilote'
import { ecrire } from './lire'
import { Maintenir } from './maintenir'
import { pieces } from './montres'
import { element } from './panneau'
import { GEMME } from './payer'
import type { Personnage } from './personnage'
import { vignettes, type Endroit, type Jeton, type Reponse } from './plateau'
import type { Rendu } from './rendu'
import type { FeteAuSommet } from './sommet-fete'
import type { MondeSommet } from './sommet-monde'
import { Tableau, type DefTableau, type Ressources } from './tableau'
import { C_EST_L_HEURE, FAIRE_LA_PHOTO, NOMS_DES_CADRES, NOMS_DES_LUMIERES, PAS_ENCORE } from './fete-sommet.textes'
import { lisseBrut } from './courbes'

export interface Convive extends Membre { qui: string; lacet: number }
type Scene = () => Promise<void> | void
/** Ce que la page du sommet prête. */
export interface PageDuSommet {
  R: Rendu; L: LieuPilote; W: MondeSommet; D: FeteAuSommet; F: Fete; foule: Foule; plume: Personnage
  res: Ressources; png: (c: string) => string
  gens: Convive[]; barnabe: Convive; de(qui: string): Convive | undefined
  places: Record<string, [number, number]>; aSaPlace(m: Convive): void; marcher(m: Convive, pts: number[][]): Promise<void>
  tousVers(p: Vector3 | null): void
  lacetDe(m: Convive): number
  poserMamie(ou: [number, number], lacet?: number): void
  vues: Record<string, number[]>; deLoin: Set<string>
  plan(vue: string, duree?: number, net?: boolean): Promise<void>
  dire(qui: string, texte: string, consigne?: boolean): Promise<void>; redire(): Promise<void>; relancerIci(attendu: Promise<unknown>, relances?: (() => Promise<void>)[]): void
  /** L'enfant l'a faite : la consigne quitte l'écran. */
  finDeConsigne(): void
  derouler(): Promise<void>; geste(issue: string): Promise<void>; choisir(option: string): void; jouer(m: string): void
  propose(m: string): boolean; joue(m: string): boolean; garder(): void
  fait(id: string): unknown; texte(defi: string): string
  attente(a: 'occupe' | 'heure' | 'ciel' | 'plateau' | 'tenir' | 'fete' | 'cadre' | 'coffre'): void
  jetons(l: Jeton[]): Promise<Reponse>; cacherJetons(): void
  applaudir(): void
  /** La lampe et la clochette, dans les ailes de Plume. */
  don: Group
  musique(nom: string | null, volume?: number, fondu?: number): void
  chaude: { position: Vector3; intensity: number }
  /** Une ligne sous la bulle (les vers de la chanson, les coups de l'horloge) ; null : rien. */
  recit(t: string | null): void
  noter(s: string): void
  muet: boolean
}

const GEMMES_DE_LA_FETE = 100, COFFRE_RECU = 'fin:fete'
/** Ceux qui lèvent leur verre ; les autres dansent. */
const TRINQUENT = ['capitaine', 'hector', 'gisele', 'anatole', 'ondine']

export async function monterLaSoiree(p: PageDuSommet) {
  const { R, L, W, D, F, foule, plume, vues } = p
  const camera = R.camera as PerspectiveCamera
  R.orbit.maxPolarAngle = Math.PI                 // ici, on regarde le ciel
  const choisies = [1, 2].flatMap((n) => { const l = p.fait(`lanterne.lumiere.${n}`); return typeof l === 'string' && Object.hasOwn(LUMIERES, l) ? [l as Lumiere] : [] })
  const lumieres: Lumiere[] = choisies.length ? choisies : ['lentille']
  const couleurs = lumieres.map((l) => LUMIERES[l].couleur)

  // ─── Les objets de la soirée ───
  const juste = F.horloge === 'juste', trinquent = TRINQUENT.filter((q) => p.gens.some((m) => m.qui === q))
  const DECOR: Decor[] = [
    { id: 'mot', objet: 'fete_carton', en: [0, 0], echelle: 5.4 },
    ...(juste
      ? [{ id: 'cadran', objet: 'gare_tour', en: [0, 0] as [number, number] }, ...(['heures', 'minutes'] as const).map((a): Decor => ({ id: `cadran.${a}`, objet: `ponton_aiguille_${a}`, en: [0, 0], sur: 'cadran', accroche: a, echelle: 3.4 }))]
      : [{ id: 'cadran', objet: 'horloge_montre_hector', en: [0, 0] as [number, number], echelle: 8 }, ...pieces('cadran', false, 8)]),
    ...lumieres.map((l): Decor => ({ id: `lumiere.${l}`, objet: LUMIERES[l].objet, en: [0, 0] })),
    ...CADRES.map((c): Decor => ({ id: `cadre.${c}`, objet: `fete_cadre_${c}`, en: [0, 0] })),
    ...trinquent.map((q): Decor => ({ id: `verre.${q}`, objet: 'fete_gobelet', en: [0, 0] })),
  ]
  const T = await Tableau.monter(ajouter({ nom: 'soiree', meubles: [], objets: [], personnages: [], jeu: 0.002 } as unknown as DefTableau, DECOR), p.res)
  placer(T, DECOR)
  await R.habiller(T, p.png)
  const M = (id: string) => T.meubles.get(id)!
  for (const o of T.meubles.values()) { o.racine.visible = false; if (!o.racine.parent) R.monde.add(o.racine); o.racine.traverse((x) => { x.castShadow = false }) }
  for (const a of ['heures', 'minutes']) M(`cadran.${a}`).racine.visible = true
  const images = vignettes(R, Object.fromEntries(lumieres.map((l) => [l, [M(`lumiere.${l}`).racine]])))
  const bocal = lumieres.includes('lucioles') ? new Bocal(M('lumiere.lucioles')) : null
  const verres = trinquent.map((q) => { const g = new Gobelet(p.de(q)!.b, M(`verre.${q}`)); g.montrer(false); return g })
  apprendreFete(plume, ['danser'])

  // ─── Ce qu'on tient devant nous (le mot et le cadran, les trois cadres) : posé en face d'une vue, à `d` mètres ───
  const devant = new Group()
  R.monde.add(devant)
  function enFace(vue: number[], d: number): void {
    const o = new Vector3(...vue.slice(0, 3) as [number, number, number]), v = new Vector3(...vue.slice(3, 6) as [number, number, number])
    devant.position.copy(o).add(v.sub(o).normalize().multiplyScalar(d))
    devant.lookAt(o)
    // Un écran étroit : tout tient quand même en largeur.
    devant.scale.setScalar(Math.min(1, camera.aspect / 1.65))
    devant.updateMatrixWorld(true)
  }
  let lampe = 0, lampeVoulue = 0
  const lampeAvant = p.chaude.position.clone()

  // ─── L'heure ───
  /** Le cadran : son verre, ses aiguilles, ses chiffres. La montre d'Anatole n'est pas celle d'Hector : son métal est bleu nuit. */
  const A = new Aiguilles(M('cadran'), M('cadran.heures'), M('cadran.minutes'))
  A.chiffres()
  if (!juste) M('cadran').racine.traverse((o) => {
    const m = (o as Mesh).material as MeshStandardMaterial | undefined
    if (m?.isMeshStandardMaterial && m.map) { const n = m.clone(); n.color.set('#AFC6F5'); (o as Mesh).material = n as Material }
  })
  ecrire(R.renderer, M('mot'), 'texte', p.texte('heure-de-l-etoile.trop-tot').replace(/(\d) (heures)/, '$1\u00A0$2'), { matiere: 'bois', ecriture: 'imprimerie' }, 4)
  function tenirLHeure(oui: boolean): void {
    for (const id of ['mot', 'cadran']) M(id).racine.visible = oui
    lampeVoulue = oui ? 1 : 0
    if (!oui) return
    enFace(vues.heure, 1.55)
    const mot = M('mot').racine, cadran = M('cadran').racine
    devant.add(mot, cadran)
    mot.position.set(-0.66, 0.02, 0)
    mot.rotation.set(Math.PI / 2, 0, 0)                      // la face écrite vers nous
    if (juste) { cadran.position.set(0.68, -4.55, -0.83); cadran.rotation.set(0, 0, 0) } else { cadran.position.set(0.66, 0.02, 0); cadran.rotation.set(Math.PI / 2, 0, 0) }
    mot.updateMatrixWorld(true); cadran.updateMatrixWorld(true)
  }
  const minutes = (q: keyof typeof CADRANS_DU_SOIR) => CADRANS_DU_SOIR[q][0] * 60 + CADRANS_DU_SOIR[q][1]
  A.regler(minutes('trop-tot'))
  async function lHeure(): Promise<void> {
    for (const quand of ['trop-tot', 'pile'] as const) {
      const m = `est-ce-l-heure.${quand}`
      if (p.joue(m)) continue
      if (!M('mot').racine.visible) { tenirLHeure(true); await p.plan('heure', 1.2) }
      if (p.propose(m)) { p.garder(); p.jouer(m) }
      A.regler(minutes(quand))
      await p.derouler()
      for (;;) {
        p.attente('heure')
        const choix = montrerBoutons([{ id: 'c-est-l-heure', texte: C_EST_L_HEURE }, { id: 'pas-encore', texte: PAS_ENCORE }])
        p.relancerIci(choix)
        const r = await choix
        p.attente('occupe')
        await p.geste(r!)
        if (p.joue(m) || r === (quand === 'pile' ? 'c-est-l-heure' : 'pas-encore')) break
      }
      await p.derouler()
    }
    tenirLHeure(false)
  }

  // ─── La première étoile ───
  const lanterne = W.M('lanterne'), coeur = lanterne.racine.localToWorld(new Vector3(...lanterne.fiche.accroches!.find((a) => a.nom === 'lumiere')!.centre))
  const etoile: Sprite = lueur('#FFFFFF')
  Object.assign(etoile.material, { fog: false, opacity: 0 })
  etoile.position.set(2.4, 26, -26)
  R.monde.add(etoile)
  let brille = 0, brilleVoulu = 0, rates = 0
  const ecran = (v: Vector3): [number, number] => { camera.updateMatrixWorld(); const q = v.clone().project(camera), r = L.canvas.getBoundingClientRect(); return [r.left + ((q.x + 1) / 2) * r.width, r.top + ((1 - q.y) / 2) * r.height] }
  /** Un toucher dans l'image. */
  const toucherLImage = () => new Promise<[number, number]>((ok) => L.canvas.addEventListener('pointerup', (e) => ok([e.clientX, e.clientY]), { once: true }))
  async function lEtoile(): Promise<void> {
    if (p.joue('la-premiere-etoile')) return
    brilleVoulu = 1
    await p.plan('etoile', 1.8)
    if (p.propose('la-premiere-etoile')) { p.garder(); p.jouer('la-premiere-etoile') }
    await p.derouler()
    for (;;) {
      p.attente('ciel')
      const t = toucherLImage()
      p.relancerIci(t)
      const [x, y] = await t, [a, b] = ecran(etoile.position)
      p.attente('occupe')
      if (Math.hypot(x - a, y - b) < 48) break
      rates++                                            // elle scintille un peu plus fort à chaque essai
      await p.geste('ailleurs')
    }
    await p.geste('trouvee')
    await p.derouler()
  }

  // ─── La lumière prend sa place, puis se rallume ───
  interface Vol { o: Group | ReturnType<typeof M>['racine']; de: Vector3; a: Vector3; t: number; tenir: () => void }
  let vols: Vol[] = []
  const posees: Lumiere[] = []
  const endroit = (k: number) => coeur.clone().add(new Vector3(lumieres.length > 1 ? (k ? 0.27 : -0.27) : 0, 0, 0.1))
  const GROSSEUR = lumieres.length > 1 ? 1.6 : 2.1
  let tremble = 0
  function installer(l: Lumiere): void {
    const o = M(`lumiere.${l}`).racine
    o.visible = true
    o.scale.setScalar(GROSSEUR)
    o.position.copy(endroit(lumieres.indexOf(l)))
    if (!posees.includes(l)) posees.push(l)
  }
  async function poserLaLumiere(): Promise<void> {
    if (p.joue('poser-la-lumiere')) return
    await p.plan('lanterne', 1.8)
    if (p.propose('poser-la-lumiere')) { p.garder(); p.jouer('poser-la-lumiere') }
    W.porte(1)
    W.cristal(false)
    await p.derouler()
    while (posees.length < lumieres.length) {
      p.attente('plateau')
      const r = p.jetons(lumieres.filter((l) => !posees.includes(l)).map((l) => ({ id: `lumiere.${l}`, nom: NOMS_DES_LUMIERES[l], image: images[l] })))
      p.relancerIci(r)
      const rep = await r
      p.attente('occupe')
      if (!('pose' in rep)) continue
      const l = rep.pose.slice('lumiere.'.length) as Lumiere, de = plume.versMonde(new Vector3(0, plume.fiche.taille, 0.3))
      installer(l)
      const o = M(`lumiere.${l}`).racine
      await new Promise<void>((tenir) => vols.push({ o, de, a: o.position.clone(), t: 0, tenir }))
      jouerSon('toc')
    }
    p.cacherJetons()
    await p.geste('posee')
    await p.derouler()
  }
  let tenir: Maintenir | null = null
  const rallumer = (k: number) => { W.allumer(k, couleurs); for (const l of lumieres) M(`lumiere.${l}`).racine.visible = k < 0.55 }
  async function allumer(): Promise<void> {
    if (p.joue('rallumer-la-lanterne')) return
    if (p.propose('rallumer-la-lanterne')) { p.garder(); p.jouer('rallumer-la-lanterne') }
    await p.derouler()
    p.attente('tenir')
    const milieu = () => { const [x, y] = ecran(coeur.clone().add(new Vector3(0, 0.45, 0))); return { x, y } }
    const fini = new Promise<void>((ok) => {
      tenir = new Maintenir(L.canvas, {
        duree: 4 / VITE, retour: 6,
        touche(x, y) { const r = L.canvas.getBoundingClientRect(), m = milieu(); return Math.hypot(x + r.left - m.x, y + r.top - m.y) < Math.max(110, innerHeight * 0.3) },
        avance: (k) => { tremble = 0.12 + 0.88 * lisseBrut(k) },
        aide: { ou: milieu, dire: () => {} },
        fini: ok,
      })
      tenir.armer()
    })
    p.relancerIci(fini)
    await fini
    p.attente('occupe')
    tenir!.defaire()
    tenir = null
    tremble = 1
    p.finDeConsigne()
    jouerSon('scintille')
    await p.geste('allumee')
  }

  // ─── La fête ───
  let enFete = false, vers = 0, fige = false
  const chanteurs = () => (F.musique.duo ? ['augustin', 'firmin'] : []).flatMap((q) => p.de(q) ?? [])
  const pepin = () => (F.musique.flute === 'estrade' ? p.de('pepin') : undefined)
  function surLEstrade(m: Convive): void {
    const e = W.M('estrade').racine
    e.updateWorldMatrix(true, true)
    const ou = e.localToWorld(new Vector3(0.45, 1.1, 0.25)), touche = new Raycaster(ou, new Vector3(0, -1, 0), 0, 1.4).intersectObject(e, true)[0]
    m.b.racine.position.copy(touche?.point ?? ou.setY(ou.y - 0.85))
    m.b.racine.visible = true
    m.lacet = m.b.racine.rotation.y = -0.35
  }
  /** Rosalie vient près de l'estrade, Augustin près de Firmin (pendant qu'on regarde l'île). */
  function changerDePlace(): void {
    const aller = (q: string, ou: [number, number]) => { const m = p.de(q); if (m) { p.places[q] = ou; p.aSaPlace(m) } }
    if (pepin()) aller('rosalie', [3.35, -0.62])
    if (F.musique.duo) aller('augustin', [2.3, 0.4])
    p.poserMamie([1.55, 1.75], 0.1)
    L.poser([0.15, 1.5, 0.1])
    p.tousVers(null)
  }
  function danser(oui: boolean): void {
    const c = chanteurs(), pp = pepin(), assis = p.gens.filter((m) => trinquent.includes(m.qui)), sauf = [...c, ...(pp ? [pp] : []), ...assis]
    foule.tenir('danser', oui ? 1 : 0, { sauf })
    for (const m of c) m.vie.tenir('chanter', oui ? 1 : 0, 0.6)
    for (const m of assis) m.vie.tenir('verre', oui ? 0.5 : 0, 0.6)
    pp?.vie.tenir('flute-scene', oui ? 1 : 0, 0.6)
    L.vies.get(plume)!.tenir('danser', oui ? 1 : 0, 0.6)
    for (const g of verres) g.montrer(oui)
    enFete = oui
  }
  const musiqueDeFete = () => p.musique(F.musique.flute === 'estrade' ? 'flute-pepin' : 'musique-arrivee', F.musique.flute === 'estrade' ? 0.55 : 0.4, 1.5)
  async function trinquer(): Promise<void> {
    const l = p.gens.filter((m) => trinquent.includes(m.qui))
    for (const m of l) m.vie.tenir('verre', 1, 0.5)
    jouerSon('ding')
    await L.attendre(1.6)
    for (const m of l) m.vie.tenir('verre', 0.5, 0.5)
  }
  const TEMPS: [string, Scene][] = [
    ['en bas, la grande horloge de la gare', async () => { tenirLHeure(true); await p.plan('ile', 1.8); await L.attendre(1); await p.plan('heure', 1.6) }],
    ['on attend encore un peu', async () => { void W.ciel.vers(2, 3 / VITE); jouerSon('tic'); await A.tourner(minutes('pile'), 3); jouerSon('tic') }],
    ['c’est l’heure', async () => { jouerSon('ding'); tenirLHeure(false); p.tousVers(null); await p.plan('tous', 1.8) }],
    ['en bas, la grande horloge sonne', async () => { for (let k = 0; k < 3; k++) { jouerSon('ding'); await L.attendre(0.7) } }],
    ['une toute petite lumière', async () => { brilleVoulu = 2.2; jouerSon('scintille'); foule.ensemble('joie', { retard: 0.6 }); await L.attendre(1.8) }],
    ['la lumière prend la place', async () => { W.porte(0); p.don.visible = false; tremble = 0.12; jouerSon('ding'); await L.attendre(1.2) }],
    ['la lumière monte', async () => {
      W.ciel.sansEtoiles = false
      p.applaudir()
      await p.plan('large', 2.4)
      await L.attendre(1.4)
    }],
    ['en bas, les fenêtres', async () => { changerDePlace(); void p.plan('ile', 2.4); await L.attendre(1.2); W.fenetres(1); await L.attendre(4.6) }],
    ['ding… l’horloge sonne', async () => {
      await p.plan('large', 1.8)
      for (let k = 1; k <= 8; k++) { jouerSon('ding'); p.recit([...Array(k).keys()].map((x) => x + 1).join(', ') + (k === 8 ? '… Il est huit heures !' : '…')); await L.attendre(0.62) }
      foule.ensemble('joie', { retard: 0.3 })
      await L.attendre(1.6)
      p.recit(null)
    }],
    ['autour de la Lanterne, la guirlande', async () => {
      const libre = D.places('eclats')[0]
      if (libre && !p.joue('eclats')) D.accrocher('eclats', libre.id)
      jouerSon('scintille')
      await p.plan('large', 1.6)
      await L.attendre(1.4)
    }],
    ['Pépin monte sur l’estrade', async () => {
      const m = pepin()
      if (m) { surLEstrade(m); m.vie.tenir('flute-scene', 1, 0.5); musiqueDeFete() }
      await p.plan('estrade', 1.8)
      await L.attendre(3)
    }],
    ['au loin, dans les arbres, une flûte', async () => { p.musique('flute-pepin', 0.18, 1); await p.plan('large', 1.6); p.recit('♪ Au loin, une flûte joue… ♪'); await L.attendre(3.4); p.recit(null) }],
    ['musique, gâteau, danse', async () => { musiqueDeFete(); danser(true); await p.plan('fete', 1.8); await trinquer() }],
    ['clic !', clic],
  ]
  /** L'enfant touche ses amis ; ceux qui ont quelque chose à lui dire portent une flèche tant qu'il ne l'a pas entendu. */
  const heurs = new Map<string, ParceQue[]>()
  for (const q of F.parceQue) heurs.set(q.qui, [...(heurs.get(q.qui) ?? []), q])
  const entendus = new Set<string>()
  const amis = (): Convive[] => [...p.gens.filter((m) => m.b.racine.visible), p.barnabe]
  const idDe = (m: Convive) => `ami.${m.qui}`
  for (const m of [...p.gens, p.barnabe]) {
    const h = m.b.fiche.taille
    L.enPlus[idDe(m)] = { racine: m.b.racine, zones: { corps: { centre: [0, h * 0.5, 0], demi: [h * 0.32, h * 0.52, h * 0.32] } } }
    // Sans flèche (Jérémie, 24/12) : écouter les amis est au choix, et la consigne suffit ; Margot dit elle-même « touche-moi ».
    L.o.choses[idDe(m)] = { objets: [`${idDe(m)}#corps`], repere: false }
  }
  const aDire = (qui: string) => (heurs.get(qui) ?? []).find((q) => !entendus.has(q.id))
  const vueDe = (m: Convive): number[] => {
    const b = m.b.racine.position, h = m.b.fiche.taille, d = Math.max(2, 3.4 * h), face = Math.atan2(1 - b.x, 11 - b.z)
    // Le côté d'où personne ne le cache, le plus près possible de la vue d'où l'on vient.
    const gene = (a: number) => [...amis().filter((x) => x !== m).map((x) => x.b), plume].reduce((n, x) => {
      const q = x.racine.position, u = (q.x - b.x) * Math.sin(a) + (q.z - b.z) * Math.cos(a), w = Math.abs((q.x - b.x) * Math.cos(a) - (q.z - b.z) * Math.sin(a))
      return n + (u > 0.1 && u < d + 0.6 ? Math.max(0, 0.75 - w) * (1 + x.fiche.taille) * (0.4 + u / d) : 0)
    }, 0.25 * Math.abs(a - face))
    const angle = [...Array(17).keys()].map((k) => face + (k - 8) * 0.16).sort((x, y) => gene(x) - gene(y))[0], dir = new Vector2(Math.sin(angle), Math.cos(angle))
    return [b.x + dir.x * d, b.y + h * 0.7 + 0.75, b.z + dir.y * d, b.x, b.y + h * 0.62, b.z]
  }
  async function ecouter(m: Convive): Promise<void> {
    const q = aDire(m.qui) ?? heurs.get(m.qui)?.at(-1)
    if (!q) {
      // Rien à dire de plus : un signe, et la danse continue.
      if (trinquent.includes(m.qui)) await trinquer()
      else { void m.vie.jouer(m.b.sait('saluer') ? 'saluer' : 'joie'); jouerSon('scintille'); await L.attendre(1.1) }
      return
    }
    entendus.add(q.id)
    if (m === p.barnabe) await p.plan('barnabe', 1.2)
    else {
      vues.ami = vueDe(m)
      m.lacet = Math.atan2(vues.ami[0] - m.b.racine.position.x, vues.ami[2] - m.b.racine.position.z)
      await p.plan('ami', 1.2)
    }
    m.vie.tenir('danser', 0, 0.3)
    if (q.id === 'constellations') await p.plan('etoile', 1.6)
    if (q.id === 'facades') await p.plan('ile', 1.6)
    if (PARCE_QUE_DES_JEUX.some((x) => x.id === q.id)) await p.dire(q.qui, q.texte)
    else { p.jouer(`parce-que.${q.id}`); await p.derouler() }
    m.lacet = p.lacetDe(m)
    if (enFete && !trinquent.includes(m.qui) && !chanteurs().includes(m) && m !== pepin()) m.vie.tenir('danser', 1, 0.6)
    if (q.id === 'riviere-ensemble') { vues.ami = [2.5, 2.3, 2.7, 2.6, 0.6, 0.3]; await p.plan('ami', 1.2); await L.attendre(2) }
    await p.plan('fete', 1.3)
  }
  let doigt: [number, number] = [-1e4, -1e4]
  L.canvas.addEventListener('pointerup', (e) => { doigt = [e.clientX, e.clientY] }, true)
  async function laFete(): Promise<void> {
    if (!enFete) danser(true)
    for (;;) {
      p.garder()
      p.attente('fete')
      // Le bouton écrit mène à la photo (choix de Jérémie, 24/12) : Margot, toute petite dans la foule, se touche aussi.
      const bouton = montrerBoutons([{ id: 'photo', texte: FAIRE_LA_PHOTO, vers: ['ami.margot'] }])
      const t = Promise.race([L.toucher(amis().map(idDe), false), bouton.then((b) => (b ? 'photo' : new Promise<string>(() => {})))])
      p.relancerIci(t, [() => p.redire(), () => p.redire()])
      const touche = await t
      p.attente('occupe')
      if (touche === 'photo') { L.cesser(); return }
      cacherBoutons()
      let qui = touche.slice(4)
      // Serrés l'un contre l'autre : le doigt, tout près d'un ami qui a quelque chose à dire, est pour lui.
      const proche = amis().filter((m) => m.qui === 'margot' || aDire(m.qui)).map((m) => { const [x, y] = ecran(m.b.versMonde(new Vector3(0, m.b.fiche.taille * 0.55, 0))); return { m, d: Math.hypot(x - doigt[0], y - doigt[1]) } }).sort((a, b) => a.d - b.d)[0]
      if (qui !== 'margot' && !aDire(qui) && proche && proche.d < 42) qui = proche.m.qui
      const m = p.de(qui) ?? p.barnabe
      if (qui === 'margot') return
      await ecouter(m)
    }
  }

  // ─── La carte postale ───
  const cadres = CADRES.map((c) => M(`cadre.${c}`))
  let grossir: { o: (typeof cadres)[number]['racine']; t: number } | null = null, photo = ''
  async function laCartePostale(): Promise<void> {
    if (p.propose('la-carte-postale')) { p.garder(); p.jouer('la-carte-postale') }
    await p.derouler()
    p.attente('cadre')
    const boutons = montrerBoutons(CADRES.map((c) => ({ id: c, texte: NOMS_DES_CADRES[c] })))
    // Le cadre lui-même se touche aussi.
    const surUnCadre = (e: PointerEvent) => {
      const k = cadres.findIndex((o) => { const c = o.racine.getWorldPosition(new Vector3()), [x, y] = ecran(c), [x2] = ecran(c.clone().add(new Vector3(0.16, 0, 0).multiplyScalar(o.racine.getWorldScale(new Vector3()).x).applyQuaternion(camera.quaternion))); return Math.hypot(e.clientX - x, e.clientY - y) < Math.abs(x2 - x) })
      if (k >= 0) { choisi(CADRES[k]); cacherBoutons() }
    }
    let choisi: (c: Cadre) => void = () => {}
    const touche = new Promise<Cadre>((ok) => (choisi = ok))
    L.canvas.addEventListener('pointerup', surUnCadre)
    const reponse = Promise.race([touche, boutons.then((b) => (b ? (b as Cadre) : touche))])
    p.relancerIci(reponse)
    const c = await reponse
    L.canvas.removeEventListener('pointerup', surUnCadre)
    p.attente('occupe')
    p.noter(`cadre : ${c}`)
    choisie = c
    p.choisir(c)
    await p.derouler()
  }
  let choisie: Cadre = 'bois'
  /** Tout le monde s'arrête et se tourne vers nous ; la photo se voit dans les trois cadres. */
  async function poserPourLaPhoto(): Promise<void> {
    danser(false)
    p.recit(null)
    p.tousVers(null)
    L.poser([0.35, 2.3, 0.05])
    foule.ensemble('joie', { retard: 0.35, sauf: p.gens.filter((m) => m === pepin()) })
    await p.plan('photo', 1.4)
    await L.attendre(0.7)
  }
  async function montrerLesCadres(): Promise<void> {
    fige = true
    R.renderer.render(R.monde, R.camera)
    photo = photographier(R.renderer.domElement)
    const t = await new TextureLoader().loadAsync(photo)
    t.colorSpace = 'srgb'
    enFace(vues.photo, 1.5)
    cadres.forEach((o, k) => {
      const m = encadrer(o, t).material as MeshStandardMaterial
      Object.assign(m, { emissive: new Color('#FFFFFF'), emissiveMap: m.map, emissiveIntensity: 0.45 })
      devant.add(o.racine)
      o.racine.visible = true
      o.racine.position.set((k - 1) * 0.78, 0.02, 0)
      o.racine.rotation.set(0, 0, 0)
      o.racine.scale.setScalar(2.25)
    })
    lampeVoulue = 1
  }
  function eclair(): void {
    const e = element('div')
    Object.assign(e.style, { position: 'fixed', inset: '0', background: '#fff', zIndex: '25', pointerEvents: 'none' })
    document.body.append(e)
    e.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 700, easing: 'ease-out' }).onfinish = () => e.remove()
  }
  async function clic(): Promise<void> {
    if (!photo) await montrerLesCadres()
    garderCarte({ cadre: choisie, image: photo })
    eclair()
    jouerSon('toc')
    cadres.forEach((o, k) => { o.racine.visible = CADRES[k] === choisie })
    grossir = { o: M(`cadre.${choisie}`).racine, t: 0 }
    await L.attendre(1)
    jouerSon('bravos')
    await L.attendre(2)
    if (!annexes.vu(COFFRE_RECU)) await leGrandCoffre()
  }
  async function leGrandCoffre(): Promise<void> {
    p.attente('coffre')
    const e = element('div', 'fin-journee'), parole = element('p', 'fj-parole'), scene = element('div', 'fj-scene'), bourse = element('div', 'fj-bourse'), pied = element('div', 'fj-pied')
    e.setAttribute('role', 'dialog')
    e.style.backgroundImage = `url("${photo}")`
    bourse.innerHTML = GEMME
    const compte = element('b', '', String(annexes.gemmes()))
    bourse.append(compte)
    parole.textContent = GEMMES_POUR_TOI.texte
    e.append(bourse, parole, scene, pied)
    document.body.append(e)
    document.body.classList.add('annexe-ouverte')
    try {
      await ouvrirLeCoffre({ ecran: e, scene, bourse, compte, vite: VITE > 1, son: p.muet ? () => {} : note, dire: () => p.dire('plume', GEMMES_POUR_TOI.texte) }, GEMMES_DE_LA_FETE, () => { annexes.gagner(GEMMES_DE_LA_FETE); annexes.voir(COFFRE_RECU) })
      await L.attendre(1.4)
    } finally { e.remove(); document.body.classList.remove('annexe-ouverte'); p.attente('occupe') }
  }

  // ─── Les répliques des fiches, mises en scène ───
  const versAnatole = async () => { const m = p.de('anatole'); if (m) { vues.ami = vueDe(m); await p.plan('ami', 1.4) } }
  const REPLIQUES: Record<string, Scene> = {
    FE40: versAnatole, FE41: versAnatole, FE43: versAnatole,
    FE42: async () => { await p.plan('mamie', 1.2) },
    FE44: async () => { tenirLHeure(true); await p.plan('heure', 1.4) },
    FE45: async () => { brilleVoulu = 1; await p.plan('etoile', 2) },
    FE47: async () => { void L.vies.get(plume)!.jouer('joie'); await p.plan('lanterne', 2) },
    FE51: async () => { await poserPourLaPhoto(); await montrerLesCadres() },
    FE52: () => { void L.vies.get(plume)!.jouer('joie') },
  }
  Object.assign(vues, {
    heure: [4.5, 5.5, -8.5, 9.5, 5.2, -60], etoile: [0.5, 1.5, 9.2, 0.45, 9.2, -4], fete: [0.3, 2.9, 8.1, -0.2, 1.9, -2.5],
    lanterne: [0.9, coeur.y + 0.35, coeur.z + 5.6, 0, coeur.y + 0.35, coeur.z], estrade: [3.5, 2.25, 1.9, 4.45, 0.85, -0.9], photo: [0.6, 3.1, 9.6, -0.1, 1.95, -2.6],
  })
  for (const v of ['fete', 'etoile', 'lanterne', 'heure', 'ami', 'photo', 'estrade']) p.deLoin.add(v)

  return {
    temps: TEMPS, repliques: REPLIQUES,
    /** La foule est figée (la photo). */
    get fige() { return fige },
    /** Où peut aller un jeton de la soirée (null : il n'est pas à elle). */
    endroits: (j: string): Endroit[] | null => (j.startsWith('lumiere.') ? [{ id: 'lanterne', p: coeur.clone().add(new Vector3(0, 0.4, 0)), rayon: 54 }] : null),
    async jouer(): Promise<void> {
      await p.derouler()
      await lHeure()
      await lEtoile()
      await poserLaLumiere()
      await allumer()
      await p.derouler()
      if (!p.joue('la-carte-postale')) await laFete()
      await laCartePostale()
    },
    /** Une partie reprise ici : ce qui est déjà fait se voit. Rend la consigne à redire. */
    reprendre(): string | null {
      const j = p.joue
      if (!j('le-ciel-s-assombrit')) return null
      W.ciel.mettre(j('est-ce-l-heure.trop-tot') ? 2 : 1)
      if (j('la-premiere-etoile')) brille = brilleVoulu = 1
      if (j('poser-la-lumiere')) { p.don.visible = false; W.cristal(false); for (const l of lumieres) installer(l); tremble = 0.12 }
      if (!j('rallumer-la-lanterne')) return j('poser-la-lumiere') ? 'FE48' : j('la-premiere-etoile') ? 'FE47' : j('est-ce-l-heure.pile') ? 'FE45' : j('est-ce-l-heure.trop-tot') ? 'FE46' : 'FE44'
      tremble = 1
      W.ciel.sansEtoiles = false
      W.ciel.mettre(2)
      W.fenetres(1)
      changerDePlace()
      if (!j('la-lanterne-brille')) return null
      const m = pepin()
      if (m) surLEstrade(m)
      musiqueDeFete()
      danser(true)
      return 'FE49'
    },
    image(t: number, dt: number): void {
      A.image(t)
      bocal?.avancer(t)
      lampe += Math.sign(lampeVoulue - lampe) * Math.min(Math.abs(lampeVoulue - lampe), dt * 2)
      if (devant.children.some((o) => o.visible)) { p.chaude.position.copy(devant.position).lerp(R.camera.position, 0.75); p.chaude.intensity = 3 } else p.chaude.position.copy(lampeAvant)
      brille += Math.sign(brilleVoulu - brille) * Math.min(Math.abs(brilleVoulu - brille), dt * 0.9)
      etoile.visible = brille > 0.01
      etoile.material.opacity = Math.min(1, brille)
      etoile.scale.setScalar(Math.min(1.6, brille) * (0.95 + 0.12 * Math.min(4, rates)) * (1 + 0.28 * Math.sin(t * 3.1) + 0.1 * Math.sin(t * 7.7)))
      for (const v of vols) {
        v.t = Math.min(1, v.t + dt / 1.3)
        const u = lisseBrut(v.t)
        v.o.position.lerpVectors(v.de, v.a, u).y += 0.9 * Math.sin(Math.PI * u)
        v.o.scale.setScalar(0.5 + (GROSSEUR - 0.5) * u)
        if (v.t >= 1) v.tenir()
      }
      vols = vols.filter((v) => v.t < 1)
      if (tremble > 0) rallumer(tremble >= 1 ? 1 : tremble * (1 + 0.18 * Math.sin(t * 9) * (1 - tremble)))
      if (grossir) { grossir.t = Math.min(1, grossir.t + dt / 0.9); const u = lisseBrut(grossir.t); grossir.o.position.x *= 1 - u; grossir.o.scale.setScalar(2.25 + 2.1 * u) }
      if (enFete && F.musique.flute === 'estrade' && F.musique.chanson) {
        const avant = Math.floor(vers / 4.5)
        vers += dt
        const k = Math.floor(vers / 4.5)
        if (k !== avant || vers === dt) p.recit(F.musique.chanson[k] ? `♪ ${F.musique.chanson[k]} ♪` : null)
      }
    },
    /** Une fois la foule posée. */
    apres(): void { for (const g of verres) g.image() },
    /** Pour le robot. */
    ou: (id: string): [number, number] | null => (id === 'etoile' ? ecran(etoile.position) : id === 'lanterne' ? ecran(coeur.clone().add(new Vector3(0, 0.45, 0))) : null),
    etat: () => ({ lumieres, posees: [...posees], aiguilles: A.minutes, etoile: brille, allume: tremble, enFete, fige, amis: enFete ? F.parceQue.map((q) => ({ id: q.id, qui: q.qui, dit: entendus.has(q.id) })) : [], boutons: boutonsVisibles(), photo: photo.length, carte: choisie, tenu: tenir?.p ?? null }),
  }
}
