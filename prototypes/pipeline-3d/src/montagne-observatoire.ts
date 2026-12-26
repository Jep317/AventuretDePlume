// L'observatoire du professeur Anatole, PILOTÉ par la page de la montée (montagne.html, lot JLM, 22/12). Le monde :
// observatoire-monde.ts (lot MO), le geste commun « attendre » (attendre.ts, lot MG). Ce que le moteur y fait
// (montagne.ts, lot MM) : le jour, Anatole dort (on le voit par la fenêtre) ; on attend le soir sur le banc ; le soir,
// le mot de la porte (lu de près : l'heure) puis le réveil à régler (geste commun « tourner les aiguilles »,
// aiguilles.ts ; le MOTEUR juge l'heure) ; Anatole se lève et ouvre la porte ; on lui donne la lettre d'Hector (choisie
// dans la sacoche) ; la Grande Lanterne au télescope (regarder.ts) ; ce que disent les miroirs (intacts ou fêlés).
// Sorties : l'escalier vers la halte, le sentier de crête vers l'alpage (PROPOSÉ par le moteur).
import andika from '../../../node_modules/@fontsource/andika/files/andika-latin-400-normal.woff2?inline'
import attachee from '../../../node_modules/@fontsource/playwrite-fr-trad/files/playwrite-fr-trad-latin-400-normal.woff2?inline'
import { Vector3, type PerspectiveCamera } from 'three'
import { Aiguilles } from './aiguilles'
import { attendreAuBanc } from './attendre'
import { Camera } from './camera'
import { LieuPilote, VITE, type Place } from './lieu-pilote'
import { ecrire, lignesPour } from './lire'
import type { DeclLieu } from './navigation'
import { monterObservatoire } from './observatoire-monde'
import { hauteur } from './observatoire-relief'
import { chargerPolices } from './polices'
import { LongueVue, viser } from './regarder'
import { habillerEcharpe } from './echarpe'
import { Pancartes } from './pancartes'
import { octets, rendu } from './rendu'
import { Tableau, type Ressources } from './tableau'
import type { FormeSaut } from './vie'
import LIEU from '../scene/observatoire.lieu.json'
import './page.css'
import './halte.css'
import './gestes-pont.css'

const GLB = import.meta.glob(['../modele/{plume,anatole}/{plume,anatole}.glb', '../modele/objets/{observatoire_*,ponton_aiguille_*,place_banc,place_papillon,quai_reverbere,halte_lanterne,arbre_sapin,village_arbre,hutte_buisson,hutte_fougere,hutte_fleurs,hutte_bouleau,hutte_souche}.glb'], { query: '?inline', import: 'default', eager: true }) as Record<string, string>
const PNG = import.meta.glob(['../modele/{plume,anatole}/{plume,anatole}.png', '../modele/objets/{observatoire_*,ponton_aiguille_*,place_banc,place_papillon,quai_reverbere,halte_lanterne,arbre_sapin,village_arbre,hutte_buisson,hutte_fougere,hutte_fleurs,hutte_bouleau,hutte_souche}.png'], { query: '?inline', import: 'default', eager: true }) as Record<string, string>
const FICHES = import.meta.glob(['../modele/{plume,anatole}/{plume,anatole}.json', '../modele/objets/{observatoire_*,ponton_aiguille_*,place_banc,place_papillon,quai_reverbere,halte_lanterne,arbre_sapin,village_arbre,hutte_buisson,hutte_fougere,hutte_fleurs,hutte_bouleau,hutte_souche}.json'], { import: 'default', eager: true }) as Record<string, unknown>
const res: Ressources = { glb: async (c) => octets(GLB['../modele/' + c]), fiche: async (c) => FICHES['../modele/' + c] }
const png = (c: string) => PNG['../modele/' + c]
await chargerPolices({ Andika: andika, 'Playwrite FR Trad': attachee })
// Le voile rond de la lunette (regarder.ts) : posé dans la page.
const voile = document.createElement('div')
voile.id = 'voile'; voile.className = 'longue-vue'; voile.hidden = true
document.body.append(voile)

const R = rendu(document.querySelector<HTMLCanvasElement>('#vue')!, true)
R.orbit.maxPolarAngle = 2.1          // la vue du ciel regarde vers le haut
const cam = new Camera(R)
R.camera.fov = 55
R.camera.updateProjectionMatrix()
const W = await monterObservatoire(R, res, png)
const { M, ciel } = W
const plume = W.T.persos.get('plume')!
// Anatole debout (le couché est celui du monde, dans son lit) : un second, montré quand il s'est levé.
const TA = await Tableau.monter({ nom: 'Anatole', meubles: [], objets: [], personnages: [{ id: 'anatole', modele: 'anatole', en: [0, 0] }], jeu: 0.002 }, res)
await R.habiller(TA, png)
const anatole = TA.persos.get('anatole')!
anatole.racine.visible = false
R.monde.add(anatole.racine)

const A = new Aiguilles(M('reveil'), M('reveil.heures'), M('reveil.minutes'), { pas: 60 })
A.chiffres()
A.regler(3 * 60 + 40)                       // arrêté pendant la tempête
const lv = new LongueVue(cam, voile)

const m0 = M('maison').position, l0 = M('lunette').position, b0 = M('banc').racine
const PLACES: Record<string, Place> = {
  porte: [0.05, -0.55, Math.PI],
  reveil: [m0.x + 0.42, m0.z + 1.8, Math.PI],
  lunette: [l0.x, l0.z + 0.62, Math.PI],
  anatole: [0.05, -1.05, 0],
  devantAnatole: [0.15, -0.2, Math.PI],
}
// Les pancartes que Chevrette mélange ici aussi (jeu annexe 24), une fois celles de l'alpage rangées.
/** Le petit bond pour monter sur le banc et en descendre : elle s'assoit aussitôt, sans s'accroupir. */
const SUR_LE_BANC: FormeSaut = { hauteur: 0.2, elan: 0.22, vol: 0.42, recue: 0.04, accroupi: 0.2 }
const pancartes = new Pancartes(R, 'montagne.observatoire', { banc: [-6.3, 2.2, 0.3], miroirs: [5.7, 2.5, -0.2], lunette: [2.6, -0.5, 0], escalier: [0.2, 4.2, 0] }, hauteur)
const VUES: Record<string, number[]> = {
  large: (LIEU as unknown as DeclLieu).vue,
  // Quand l'enfant peut toucher un chemin (critique CR5) : l'escalier et le sentier de crête (le plan large regarde la
  // montagne : l'escalier y est sous le bord de l'image).
  jeu: [-8, 3.6, 8.5, 1.5, 1.2, 0],
  terrasse: [2.4, 1.6, 6.2, -0.8, 1.2, -2.6],
  porte: [2.2, 1.4, 1.0, 0.1, 0.9, -1.5],
  fenetre: [m0.x + 0.45, 0.95, m0.z + 2.25, m0.x - 0.05, 0.62, m0.z - 0.7],
  reveil: [m0.x + 0.42, 0.72, m0.z + 1.62, m0.x + 0.42, 0.62, m0.z + 1.25],
  lunette: [l0.x + 1.4, 1.3, l0.z + 2.2, l0.x - 0.6, 1.1, l0.z - 2.4],
  miroirs: [1.0, 1.4, 6.0, 4.6, 0.7, 0.6],
  banc: [b0.position.x + 1.4, 1.3, b0.position.z + 2.6, b0.position.x - 0.5, 0.6, b0.position.z - 0.4],
  escalier: [6.8, 0.4, 10.6, 1.2, -0.6, 4.2],
  // Le ciel au-dessus du dôme (jeu annexe des étoiles) : la tour à droite, le ciel ouvert partout ailleurs.
  ciel: [2.4, 1.3, 4.3, -4.2, 4.9, -3.7],
  pancartes: [0.7, 5.6, 9.6, 0.5, 0, 1.0],
  anatole: [1.7, 1.15, 1.9, -0.1, 0.62, -1.0],
}
let sonne = 0
/** Le terrain, et la marche de bois de la lunette : Plume saute dessus au lieu d'y entrer. */
const sol = (x: number, z: number) => (Math.abs(x - l0.x) < 0.24 && z > l0.z + 0.44 && z < l0.z + 0.8 ? l0.y + 0.16 : hauteur(x, z))
const L = new LieuPilote({
  R, cam, plume, lieu: LIEU as unknown as DeclLieu, sol, M: (id) => W.T.meubles.get(id) ?? W.T.objets.get(id) ?? pancartes.objet(id),
  vues: VUES,
  autres: { anatole },
  choses: {
    reveil: { objets: ['reveil#cadran', 'reveil', 'maison#fenetre'], place: PLACES.reveil },
    telescope: { objets: ['lunette#oculaire', 'lunette', 'tube'], place: PLACES.lunette, par: [[l0.x, l0.z + 1.12]] },
    'attendre:soir': { objets: ['banc'] },
    anatole: { objets: ['perso:anatole', 'tour#porte'], place: PLACES.devantAnatole },
    'annexe:panneaux': { objets: pancartes.noms },
    'annexe:etoiles': { objets: ['perso:anatole', 'tour#porte'], place: PLACES.devantAnatole },
  },
  image(t, dt) {
    W.image(t, dt)
    ciel.image(dt)
    lv.image(dt)
    const r = M('reveil').racine
    if (sonne > 0) { sonne = Math.max(0, sonne - dt); r.rotation.z = Math.sin(t * 60) * 0.12 * Math.min(1, sonne) } else r.rotation.z = 0
  },
})
cam.poser(VUES.large)
L.poser(LIEU.plume as Place)
L.demarrer()

let soir = false, debout = false, motEcrit = false
function miroirs(bilan: string): void { W.miroirs(bilan === 'abime' ? 'feles' : soir ? 'intacts' : 'couverts') }
let bilan = 'protege'
async function regarderLaLanterne(): Promise<void> {
  const c = W.cible('lanterne')
  viser(W.tube, c.p)
  await lv.regarder(W.oculaire(), c.p, c.champ, { duree: 1.3 })
  await L.attendre(3.0)
  await lv.revenir(1.2)
  viser(W.tube, W.cible('lanterne').p)
}
function seLever(): void {
  W.couche(false)
  debout = true
  anatole.racine.visible = true
  anatole.racine.position.set(PLACES.anatole[0], hauteur(PLACES.anatole[0], PLACES.anatole[1]), PLACES.anatole[1])
  anatole.racine.rotation.y = PLACES.anatole[2]
}
L.piloter({
  regler(e) {
    pancartes.suivre()
    habillerEcharpe([anatole])
    bilan = String(e.bilan ?? 'protege')
    const s = e.moment === 'soir'
    if (s !== soir) { soir = s; ciel.mettre(s ? 1 : 0) }
    miroirs(bilan)
    if (typeof e.motPorte === 'string' && !motEcrit) { ecrire(R.renderer, M('tour'), 'porte.mot', e.motPorte, { matiere: 'papier', ecriture: 'imprimerie' }, lignesPour(e.motPorte, 3)); motEcrit = true }
    if (e.reveille && !debout) seLever()
    if (!e.reveille && !debout) W.couche(true)
  },
  partir: (vers: string) => L.partir(vers),
  async arriver(depuis) {
    void L.voir(depuis === 'riviere.rive-est' ? 'escalier' : 'large', 0.1)
    await L.arriver(depuis)
  },
  async temps(montre) {
    const s = (p: string) => montre.startsWith(p)
    if (s('un escalier de pierre')) { await L.voir('large', 2.2); await L.attendre(1.0); await L.voir('terrasse', 2.0) }
    else if (s('les grands miroirs') || s('des miroirs sont fêlés')) { await L.voir('miroirs', 1.8); await L.attendre(1.8) }
    else if (s('par la fenêtre, Anatole ronfle')) { await L.allerA(PLACES.reveil); await L.voir('fenetre', 1.6); await L.attendre(2.0); await L.voir('porte', 1.6); await L.attendre(1.2); await L.voir('terrasse', 1.6) }
    else if (s('le ciel du soir')) { await L.voir('reveil', 1.6); await L.attendre(1.0) }
    else if (s('sur la porte, le mot du professeur')) { await L.allerA(PLACES.porte); await L.voir('porte', 1.4) }
    else if (s('Plume met les aiguilles sur 7 heures')) { sonne = 2.2; void L.vies.get(plume)!.jouer('sursauter'); await L.attendre(2.2) }
    else if (s('le réveil reste muet')) { void L.vies.get(plume)!.jouer('hausser'); await L.attendre(1.4) }
    else if (s('Anatole bâille')) { await L.voir('porte', 1.4); seLever(); void L.vies.get(anatole)!.jouer('etirer'); await L.attendre(1.8); await L.allerA(PLACES.devantAnatole) }
    else if (s('Anatole lit la lettre')) { void L.vies.get(anatole)!.jouer('oui'); await L.attendre(1.8) }
    else if (s('Plume met l’œil au télescope')) { await regarderLaLanterne() }
    else if (s('dans le carnet de la fête') || s('Anatole ramasse les éclats')) { await L.voir('miroirs', 1.6); void L.vies.get(anatole)!.jouer('expliquer'); await L.attendre(2.0) }
    else await L.attendre(1.2)
  },
  async lire(sur, texte) {
    if (sur === 'mot-de-la-porte') { await L.allerA(PLACES.porte); await L.lire(M('tour'), 'porte.mot', texte, { matiere: 'papier', ecriture: 'imprimerie' }) }
  },
  async valeur(sur) {
    if (sur !== 'reveil') return ''
    await L.allerA(PLACES.reveil)
    await L.voir('reveil', 1.2)
    const lacher = A.saisir(R.renderer.domElement, R.camera as PerspectiveCamera, R.orbit)
    await L.voila('Voilà l’heure !')
    lacher()
    return A.valeur(true)
  },
  /** Attendre le soir sur le banc (geste commun : Plume s'assoit, le ciel tourne). */
  async soir() {
    const l = b0.rotation.y, d = new Vector3(Math.sin(l), 0, Math.cos(l))
    const devant: Place = [b0.position.x + d.x * 0.6, b0.position.z + d.z * 0.6, l]
    // La terrasse est derrière le dossier : elle fait le tour par le bout du banc, à l'aller et au retour.
    const bout: [number, number] = [b0.position.x + d.z * 1.05, b0.position.z - d.x * 1.05]
    // Plus petite que l'assise n'est haute, elle y SAUTE (debout au sol, le banc lui passait dans le ventre), au bord : la queue tient
    // devant le dossier. Assise, elle se pose à la hauteur de ses pattes (`assise` 0).
    const bord = b0.position.clone().addScaledVector(d, 0.19).setY(b0.position.y + 0.3)
    await attendreAuBanc({
      plume, ciel, assise: 0, pause: L.attendre, duree: 3.5,
      aller: async () => { void L.voir('banc', 1.6); await L.allerA(devant, [bout]); await L.attendre(0.3); await L.bondir([bord], SUR_LE_BANC, l) },
    })
    await L.bondir([L.auSol(devant[0], devant[1])], SUR_LE_BANC, l)
    await L.sautiller([L.auSol(...bout)])
    soir = true
    miroirs(bilan)
  },
  async toucher(ids) {
    // Ce qu'il y a à faire sur la terrasse, sinon la vue `jeu` (les deux chemins : l'escalier, le sentier de crête).
    const terrasse = ['reveil', 'telescope', 'attendre:soir'].some((x) => ids.includes(x))
    void L.voir(ids.includes('anatole') || ids.join() === 'annexe:etoiles' ? 'porte' : terrasse ? 'terrasse' : 'jeu', 1.4)
    // vers l'alpage, la page du moteur demande d'abord comment (planer, ou le sentier)
    return L.toucher(ids, (id) => id !== 'montagne.alpage')
  },
  // ─── Le jeu annexe des étoiles (src/etoiles.ts ; la page de la montée le joue) ───
  /** Plume rejoint Anatole. */
  async rejoindre() { void L.voir('anatole', 1.4); await L.allerA(PLACES.devantAnatole) },
  /** Vers le ciel (la nuit claire tombe), ou retour sur la terrasse. */
  async ciel(oui: boolean) {
    if (oui) { void ciel.vers(2, 2.5 / VITE); await L.voir('ciel', 2.4) } else await L.voir('terrasse', 2.0)
  },
  constellations: async (mots: string[], neuve: string | null) => { ciel.etoiles.montrer(mots, neuve); if (neuve) await L.attendre(3.2) },
  // ─── Le jeu annexe des pancartes (src/panneaux.ts) ───
  async pancartes(oui: boolean) { await L.voir(oui ? cam.ajuster(VUES.pancartes) : 'terrasse', 1.8) },
  ancres: () => pancartes.ancres(L.canvas),
  ecrirePancartes: (t: Record<string, string>) => pancartes.ecrire(t),
  /** Pour le robot : mettre les aiguilles (sans tracer au doigt). */
  heure: (minutes: number) => A.regler(minutes),
  etat: () => ({ ouverts: L.ouverts, pret: L.pret, soir, debout, reveil: A.valeur(true), lecture: L.enTrainDeLire, lunette: !voile.hidden, ciel: ciel.u, constellations: ciel.etoiles.visibles }),
  figer: () => R.renderer.setAnimationLoop(null),
})
