// Jeu annexe 26, l'heure du bain de Perle (la crique ; lot JA10). L'enfant lit dans le carnet de Perle l'heure de la pleine mer et la
// met sur la pancarte ; on attend, la mer monte, Perle fait la planche. Puis il compte l'heure où la mer sera redescendue : les
// coquillages sortent, il les ramasse. Ensuite, ils restent posés sur le débarcadère (coquillagesDuBain, src/littoral-monde.ts).
// La pancarte annonce, elle ne fait pas monter la mer (leçon de la pancarte du bateau). Les textes : heure-du-bain.textes.ts.
import { Color, DirectionalLight, Fog, Vector3, type Mesh } from 'three'
import { Aiguilles } from './aiguilles'
import { chargerPolice, PageAnnexe } from './annexe-page'
import { annexes } from './annexes'
import { Camera } from './camera'
import { placer } from './decor'
import { plaque, poser } from './etiquette'
import { jouerSon } from './farces'
import { ACCUEIL, ATTENDRE, AUTRE_HEURE, DANS_L_EAU, ELLE_PART, ELLE_VIENT, FIN, LE_BAIN, LES_COQUILLAGES, MAREES, PAS_ENCORE, RAMASSER } from './heure-du-bain.textes'
import type { Place } from './lieu-pilote'
import { monterPlage, TRACE_BAIN } from './littoral-monde'
import { EAU_BASSE, EAU_HAUTE } from './littoral-relief'
import { minutes, reglerLHeure } from './regler-heure'
import { DELAIS, relancer } from './relance'
import { octets, rendu } from './rendu'
import { Tableau, type DefTableau, type Ressources } from './tableau'

const GLB = import.meta.glob(['../modele/{plume,perle}/{plume,perle}.glb', '../modele/objets/{bateau_loutres,village_arbre,hutte_sapin,hutte_bouleau,hutte_fougere,hutte_buisson,hutte_fleurs}.glb', '../modele/objets/{ponton,plage}_*.glb', '../modele/objets/quai_{bitte,reverbere,casier_homard,tonneau,filet,bouee,seau_canne,banc,pot_fleurs,corde,barque,bouee_eau,voilier,phare,ilot,nuage,mouette_loin,bout,banc_capitaine}.glb', '../modele/objets/nature_{crabe,algues,coquillage,coquillage_valve}.glb'], { query: '?inline', import: 'default', eager: true }) as Record<string, string>
const PNG = import.meta.glob(['../modele/{plume,perle}/{plume,perle}.png', '../modele/objets/{bateau_loutres,village_arbre,hutte_sapin,hutte_bouleau,hutte_fougere,hutte_buisson,hutte_fleurs}.png', '../modele/objets/{ponton,plage}_*.png', '../modele/objets/quai_{bitte,reverbere,casier_homard,tonneau,filet,bouee,seau_canne,banc,pot_fleurs,corde,barque,bouee_eau,voilier,phare,ilot,nuage,mouette_loin,bout,banc_capitaine}.png', '../modele/objets/nature_{crabe,algues,coquillage,coquillage_valve}.png'], { query: '?inline', import: 'default', eager: true }) as Record<string, string>
const FICHES = import.meta.glob(['../modele/{plume,perle}/{plume,perle}.json', '../modele/objets/{bateau_loutres,village_arbre,hutte_sapin,hutte_bouleau,hutte_fougere,hutte_buisson,hutte_fleurs}.json', '../modele/objets/{ponton,plage}_*.json', '../modele/objets/quai_{bitte,reverbere,casier_homard,tonneau,filet,bouee,seau_canne,banc,pot_fleurs,corde,barque,bouee_eau,voilier,phare,ilot,nuage,mouette_loin,bout,banc_capitaine}.json', '../modele/objets/nature_{crabe,algues,coquillage,coquillage_valve}.json'], { import: 'default', eager: true }) as Record<string, unknown>
const res: Ressources = { glb: async (c) => octets(GLB['../modele/' + c]), fiche: async (c) => FICHES['../modele/' + c] }
const png = (c: string) => PNG['../modele/' + c]
await chargerPolice()

// ─── La crique, la pancarte de Perle, les coquillages cachés par la mer ─────────────────────────────────
const R = rendu(document.querySelector<HTMLCanvasElement>('#vue')!, true)
R.orbit.enabled = false
R.monde.background = new Color('#CFE7F3')
R.monde.fog = new Fog('#CFE7F3', 30, 190)
R.camera.far = 320
R.camera.fov = 45
R.camera.updateProjectionMatrix()
const soleil = R.monde.children.find((o) => (o as DirectionalLight).isDirectionalLight && o.castShadow) as DirectionalLight
Object.assign(soleil.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 1, far: 40 })
soleil.shadow.camera.updateProjectionMatrix()
const W = await monterPlage(R, res, png, { personnages: [{ id: 'perle', modele: 'perle', en: [1.5, -3] }] })
W.bateau.etat = 'vide'
for (const id of ['coquillage', 'coquillage.valve']) W.T.meubles.get(id)!.racine.visible = false      // celui de la page de la crique : il ne se ramasse pas
const COQUILLAGES: [number, number][] = [[-0.3, -1.75], [0.55, -1.35], [1.35, -1.8], [2.15, -1.4], [2.55, -1.6]]
const LE_DECOR = [
  { id: 'pancarte', objet: 'ponton_pancarte', en: [1.05, -3.25], lacet: 0.12 },
  { id: 'aiguille.heures', objet: 'ponton_aiguille_heures', en: [0, 0], sur: 'pancarte', accroche: 'heures' },
  { id: 'aiguille.minutes', objet: 'ponton_aiguille_minutes', en: [0, 0], sur: 'pancarte', accroche: 'minutes' },
  ...COQUILLAGES.map((en, i) => ({ id: `coq.${i}`, objet: 'nature_coquillage', en, lacet: i * 1.3 })),
  ...COQUILLAGES.map((en, i) => ({ id: `valve.${i}`, objet: 'nature_coquillage_valve', en, sur: `coq.${i}`, accroche: 'valve' })),
] as Parameters<typeof placer>[1]
const TT = await Tableau.monter({ nom: 'bain', meubles: LE_DECOR.map((d) => ({ id: d.id, objet: d.objet, en: d.en, lacet: d.lacet })), objets: [], personnages: [], jeu: 0.002 } as unknown as DefTableau, res)
placer(TT, LE_DECOR)
await R.habiller(TT, png)
const M = (id: string) => TT.meubles.get(id)!
M('pancarte').racine.position.y = W.hauteur(1.05, -3.25) - 0.03
COQUILLAGES.forEach(([x, z], i) => { const o = M(`coq.${i}`).racine; o.scale.setScalar(2.4); o.position.y = W.hauteur(x, z) + 0.01 })
const e = M('pancarte').fiche.etiquettes!.find((x) => x.nom === 'titre')!
const titre: Mesh = poser(plaque(R.renderer, 'Rendez-vous', 'Andika', e.largeur, e.hauteur, '#2A1E14', null), e)
M('pancarte').racine.add(titre)
const A = new Aiguilles(M('pancarte'), M('aiguille.heures'), M('aiguille.minutes'))
A.chiffres()
A.regler(minutes(10))

// ─── La mer monte et descend ; Perle fait la planche ─────────────────────────────────────────────────
const MI_MER = -1.15
let mer: { de: number; a: number; t: number; duree: number; tenir: () => void } | null = null
W.niveau = MI_MER
const changerLaMer = (a: number, duree: number): Promise<void> => new Promise((tenir) => (mer = { de: W.niveau, a, t: 0, duree, tenir }))
const perle = W.T.persos.get('perle')!
let planche = false
let jour = 0            // 0 : le début de l'après-midi, 1 : le soir vient
function image(t: number, dt: number): void {
  if (mer) {
    const m = mer, k = Math.min(1, (m.t += dt) / m.duree)
    W.niveau = m.de + (m.a - m.de) * k * k * (3 - 2 * k)
    jour += dt * 0.035
    if (k >= 1) { mer = null; m.tenir() }
  }
  soleil.position.set(-5 + 9 * jour, 10 - 3 * jour, 7)
  W.image(t)
  A.image(t)
  if (planche) {
    perle.racine.rotation.set(-1.42 + 0.04 * Math.sin(t * 0.9), 1.15 + 0.12 * Math.sin(t * 0.23), 0.03 * Math.sin(t * 1.1), 'YXZ')
    perle.racine.position.y = Math.max(W.niveau, W.hauteur(perle.racine.position.x, perle.racine.position.z) + 0.12) - 0.02 + 0.02 * Math.sin(t * 1.1)
  }
}

const ATTENTE: Place = [2.5, -3.15, 0.15]
const PRES_DE_LA_PANCARTE: [number, number] = [-0.6, -2.95]
const P = new PageAnnexe({
  jeu: 'heure-du-bain', titre: 'L’heure du bain', place: ATTENTE, R, cam: new Camera(R), plume: W.T.persos.get('plume')!, autres: { perle },
  sol: W.hauteur, M: (id) => TT.meubles.get(id) ?? W.T.meubles.get(id), image,
  vues: { large: [1.9, 1.5, 4.2, 1.0, -0.35, -2.8], bain: [2.4, 1.6, 2.8, 0.7, -0.5, -2.2], sable: [1.2, 1.7, 2.3, 1.2, -0.9, -2.0] },
  vuesDebout: { large: [1.9, 2.6, 8.4, 1.0, -0.7, -2.8], bain: [1.8, 2.8, 6.4, 0.8, -0.9, -2.2], sable: [1.15, 4.3, 7.2, 1.15, -1.1, -2.0] },
  choses: Object.fromEntries(COQUILLAGES.map((_, i) => [`coq.${i}`, { objets: [`coq.${i}`] }])),
})
const { L } = P
P.poser('perle', ...PRES_DE_LA_PANCARTE, 0.3)
const vie = L.vies.get(perle)!

/** L'enfant touche les coquillages l'un après l'autre : chacun saute dans l'aile de Plume. */
async function ramasser(): Promise<void> {
  const reste = COQUILLAGES.map((_, i) => `coq.${i}`)
  P.voix.libre(P.dire(RAMASSER, true))
  while (reste.length) {
    const touche = L.toucher(reste, false)
    relancer(touche, DELAIS.map((apres) => ({ apres, dire: () => P.dire(RAMASSER, true) })), () => !!L.parle)
    const id = await touche, o = M(id).racine, [x, z] = COQUILLAGES[Number(id.slice(4))]
    reste.splice(reste.indexOf(id), 1)
    // Du côté où il n'y a pas un autre coquillage : elle marchait dessus (Jérémie, 26/12).
    const cote = COQUILLAGES.some(([a, b], i) => reste.includes(`coq.${i}`) && Math.hypot(a - x - 0.25, b - z + 0.35) < 0.4) ? -1 : 1
    await L.allerA([x + 0.25 * cote, z - 0.35, -0.4 * cote])
    jouerSon('ding')
    // Jusque devant elle, pas dans son ventre : le couvercle lui entrait dans la tête.
    const de = o.position.clone(), t0 = L.horloge
    for (let k = 0; k < 1;) {
      await L.attendre(0.001)
      k = Math.min(1, (L.horloge - t0) / 0.5)
      o.position.lerpVectors(de, L.plume.versMonde(new Vector3(0, 0.42, 0.38)), k).y += 0.3 * Math.sin(Math.PI * k)
      o.scale.setScalar(2.4 * (1 - 0.8 * k * k))
    }
    o.visible = false
    P.noter(`ramassé : ${id}`)
  }
}

P.demarrer('large', async () => {
  const m = MAREES[P.fois % MAREES.length]
  await P.direTout(ACCUEIL)
  await reglerLHeure(P, { A, cible: minutes(...m.haute.heure), ecrit: m.haute.note, consigne: LE_BAIN, autre: async () => { void vie.jouer('non'); await P.dire(AUTRE_HEURE) } })
  await L.voir('bain', 1.4)
  await P.dire(ATTENDRE)
  const monte = changerLaMer(EAU_HAUTE, 6)
  await L.attendre(2)
  void L.vies.get(L.plume)!.jouer('joie')
  await P.dire(ELLE_VIENT)
  await monte
  // Perle entre dans l'eau, plonge, et se retourne sur le dos.
  await P.marcher('perle', [[-0.4, -2.5], [0.1, -2.2]])
  await P.sauter(perle, new Vector3(0.75, EAU_HAUTE - 0.75, -1.1), 0.45, 0.6)
  jouerSon('plouf')
  planche = true
  await L.attendre(1)
  await P.dire(DANS_L_EAU)
  await L.attendre(2.5)
  await reglerLHeure(P, { A, cible: minutes(...m.basse.heure), ecrit: m.basse.note, consigne: LES_COQUILLAGES, autre: async () => { await P.dire(PAS_ENCORE) } })
  await L.voir('bain', 1.4)
  const descend = changerLaMer(EAU_BASSE, 6)
  await P.dire(ELLE_PART)
  // Elle ressort quand elle n'a plus de fond, et remonte s'asseoir près de la pancarte.
  await L.attendre(1.5)
  planche = false
  perle.racine.rotation.set(0, Math.PI, 0)
  P.voix.libre(P.sauter(perle, L.auSol(0.2, -2.3), 0.3, 0.7).then(() => P.marcher('perle', [PRES_DE_LA_PANCARTE], 0.3)))
  await descend
  void L.voir('sable', 1.2)
  await ramasser()
  await L.voir('large', 1.4)
  annexes.noter(TRACE_BAIN, true)
  await P.direTout(FIN)
  await P.gagner()
  return true
})
P.robot(() => ({ heure: A.valeur(), niveau: W.niveau, reponses: MAREES[P.fois % MAREES.length] }))
