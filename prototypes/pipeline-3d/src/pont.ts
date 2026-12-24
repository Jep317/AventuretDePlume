// Le pont du moulin, JOUABLE, branché sur le moteur (src/adventure/histoire/pont.ts) : la tranche 2 entière.
//   T1 (lot PF1) : Plume arrive par le chemin de Mirabou ; le pont pend ; Augustin et Firmin se disputent ;
//        PF3 : la découverte montre le problème de chacun (le pont emporté ; chez Firmin, le barrage crevé) ; plus de question
//        fermée : la rive est un carrefour libre (Augustin, le poteau, Firmin, le chemin du village, le chemin de l'est) ;
//   T2 (A, lot PF1) : la notice lue de près, cinq planches portées et posées dans l'ordre, le pont réparé, la traversée ;
//        puis Firmin, dans l'eau, se touche encore (aller l'aider : A puis B), ou le chemin de l'est (la suite) ;
//        Lot J2 (trois voies, 21/12) : pendant A, les trois castors boudent dans l'eau, dos tourné ; une mauvaise planche,
//        Brindille la repêche en cachette ; le pont réparé, le petit train passe (la caméra le suit) ;
//   T3 (B, lot PF2 puis J2) : chez Firmin (lieu riviere.hutte, monté à part : hutte-monde.ts) : la liste des fagots lue de
//        près sur son poteau, six fagots pareils sauf l'étiquette ; Plume en pousse un jusqu'à Firmin, le MOTEUR juge
//        (saule : Copeau le tire jusqu'au tas du chantier ; sureau, bouleau : Firmin dit pourquoi, le fagot retourne sur
//        le tas) ; trois saules : on touche le chantier, les castors traînent la grosse poutre, Firmin tend son plan (lu
//        de près) ; puis MONTER LE BARRAGE D'APRÈS LE PLAN (barrage-plan.ts) : un élément à la fois (poutre, fagots, boue,
//        pierres), apporté par les castors devant quatre piquets ; l'enfant touche le piquet de la place lue dans le plan ;
//        le moteur juge ; un cran par bonne pose ; fini : la passerelle en trois coups de queue ; on la touche pour
//        traverser ; le soir, Plume rentre au village ;
//   T4 (conséquences de B) : le lendemain, la boulangerie de Rosalie sans farine ; la roue du moulin lente, Augustin
//        soupire. La réconciliation de PF2 (plan d'Augustin, pont reconstruit ensemble) est retirée (trois voies : B se
//        réconcilie tard, au moulin à vent, hors de cette tranche).
// La page ne décide rien : ce qui se touche est ce que le moteur propose ; rien ne le désigne (au doigt rien ne
// brille ; à la souris, ce qu'on survole s'éclaire un peu). Trois lieux montés dans la même page, un groupe chacun :
// la rive ouest (riviere-monde.ts), la hutte (hutte-monde.ts), la boulangerie (son tableau du lot I).
import { direLesChemins } from './chemins-dits'
import { mainApres } from './la-main'
import { SonDesLieux } from './ambiance-lieux'
import { Box3, BoxGeometry, CanvasTexture, Color, CylinderGeometry, DirectionalLight, Fog, Group, Mesh, MeshStandardMaterial, Quaternion, Raycaster, Vector2, Vector3, type Object3D } from 'three'
import { begin, leave, listActions, play, start, step, waiting } from '../../../src/adventure/noyau/actions'
import { evalCondition, indexOf, newGame } from '../../../src/adventure/noyau/etat'
import { search } from '../../../src/adventure/noyau/explorer'
import { issueAt, issueInOrder, type Geste } from '../../../src/adventure/noyau/gestes'
import { textToShow } from '../../../src/adventure/noyau/textes'
import { upToTranche } from '../../../src/adventure/noyau/tranche'
import type { Contexte, Etat, Moment } from '../../../src/adventure/noyau/types'
import { mayBeSpoken } from '../../../src/adventure/noyau/voix'
import { AVENTURE } from '../../../src/adventure/histoire'
import { CHANTIER_A_TROIS, RAPPEL_DU_CHANTIER, SORTES } from '../../../src/adventure/histoire/chantier'
import { PAROLES_BARRAGE, PAROLES_FIRMIN, PAROLES_PONT, PONT_TROIS_VOIES, RAPPELS_DU_PONT } from '../../../src/adventure/histoire/pont'
import andika from '../../../node_modules/@fontsource/andika/files/andika-latin-400-normal.woff2?inline'
import attachee from '../../../node_modules/@fontsource/playwrite-fr-trad/files/playwrite-fr-trad-latin-400-normal.woff2?inline'
import { Camera } from './camera'
import { apresLaTempete, reconcilier } from './apres-tempete'
import { separerArbres } from './arbres'
import { ajouter, animer, lire as lireDecor, placer, type Pose } from './decor'
import { depart as departDonne, ENCHAINE, garder, mots, relireEtat, signalerFin } from './enchaine'
import { souvenirs } from './souvenirs'
import type { Point } from './reprise'
import { plaque } from './etiquette'
import { monterHutte } from './hutte-monde'
import { ecrireMots, monterGrenierJeu } from './grenier'
import { PENOMBRE } from './grenier-monde'
import { farcesOuvertes as farcesOuvertesCommun, jouerSon, lireFarces, monterFarces, type Farces } from './farces'
import { ANIMS_RIVIERE, farcesAvecFlotte } from './riviere-farces'
import { ChantierATrois, meublesDuChantier } from './chantier-a-trois'
import { ChantierDuBarrage, ELEMENTS, MEUBLES_CHANTIER, type Element as ElementBarrage } from './barrage-plan'
import { CHANTIER, type EtatBarrage, type PlaceChantier } from './barrage'
import { ChoixDePres } from './choix-de-pres'
import { Lecture, ecrire, POLICES, type Style } from './lire'
import { Maintenir } from './maintenir'
import { Masque } from './masque'
import { Corde, Nouer, type Etape, type Poteau } from './corde'
import { placeDuRang, Radeau, type EtatRadeau, TRONCS_DU_RADEAU } from './radeau'
import { ecarter, PLACE } from './ecart'
import { Liane } from './liane'
import { DosDeFirmin, DUREE as DUREE_DOS, PLONGEON, type Bord } from './dos-firmin'
import { Navigation, jalonner, type DeclLieu, type ObjetLieu, type Touchable } from './navigation'
import { cacherBoutons, montrerBoutons } from './boutons'
import { BOUTON_TRAIN, prendreLeTrain } from './prendre-train'
import { boutonCarnet, JEU as SIESTES, LeChat, LIRE_LE_CARNET, ouvrirLeCarnet, TOUCHER as CHAT_QUI_DORT, trouverLeChat } from './siestes'
import { boutonDuJeu, jeuDemande, jouerAPart } from './jeux-a-part'
import { garesOuvertes } from '../../../src/adventure/histoire/train'
import { ARelire } from './a-relire'
import { DELAIS, relancer, type Relance } from './relance'
import { Personnage } from './personnage'
import { PorterPoser } from './porter'
import { Emplacements, IssueDouce } from './poser'
import { octets, rendu } from './rendu'
import { monterRiviere } from './riviere-monde'
import { monterRocher, solCascade } from './cascade'
import type { Coin } from './passage-coin'
import { leGrosRocher, rocherPousse, type PageRocher } from './passage-rocher'
import { aLeSouvenir } from './passages'
import { annexes, SANS_ANNEXES } from './annexes'
import { JEU as LINO_LIT, jouerLinoLit } from './lino-lit'
import { peutProposer, respirer } from './proposer'
import { panneauOuvert } from './panneau'
import { EAU, hauteur, niveau, SENTIER_GROTTES } from './riviere-relief'
import { garderAuDessus } from './relief'
import { Tableau, type DefTableau, type Objet, type Ressources } from './tableau'
import { avance, enRoute, type Trajet } from './envolee'
import { GRAND, Sautiller, VIF, Vivant, vivre, type FormeSaut } from './vie'
import { Voix } from './voix'
import { Droles } from './drole'
import { Passage } from './bateau-papier'
import './page.css'
import './tri.css'
import './arrivee.css'
import './gestes-pont.css'

const ENFANTS = ['leo', 'lola', 'lili', 'lino', 'lulu']
const GLB = import.meta.glob(['../modele/{plume,augustin,firmin,brindille,copeau,rosalie,leo,lola,lili,lino,lulu,noisette,moka}/{plume,augustin,firmin,brindille,copeau,rosalie,leo,lola,lili,lino,lulu,noisette,moka}.glb', '../modele/plume/sacoche.glb', '../modele/objets/{arbre_sapin,riviere_village,pont,pont_planche,pont_ratelier,poteau_notice,pont_repare,pont_casse,voie_*,petit_train,moulin,moulin_roue,village_arbre,pont_poutres,pont_poutre,pont_pietons,pont_pietons_poutre,pont_pietons_rondins,pont_pietons_gros_rondins,pont_pietons_main,pont_corde_chantier,pont_corde_courte,moulin_lucarne_battant,hutte,vieux_plan,place_papillon,boulangerie,lettre,chaise,quai_corde,alpage_panneau}.glb', '../modele/objets/{hutte,boulangerie,ile,barrage,berge}_*.glb', '../modele/objets/quai_{pot_fleurs,reverbere,banc,tonneau,panier_poissons}.glb', '../modele/objets/grenier*.glb'], { query: '?inline', import: 'default', eager: true }) as Record<string, string>
const PNG = import.meta.glob(['../modele/{plume,augustin,firmin,brindille,copeau,rosalie,leo,lola,lili,lino,lulu,noisette,moka}/{plume,augustin,firmin,brindille,copeau,rosalie,leo,lola,lili,lino,lulu,noisette,moka}.png', '../modele/plume/sacoche.png', '../modele/objets/{arbre_sapin,riviere_village,pont,pont_planche,pont_ratelier,poteau_notice,pont_repare,pont_casse,voie_*,petit_train,moulin,moulin_roue,village_arbre,pont_poutres,pont_poutre,pont_pietons,pont_pietons_poutre,pont_pietons_rondins,pont_pietons_gros_rondins,pont_pietons_main,pont_corde_chantier,pont_corde_courte,moulin_lucarne_battant,hutte,vieux_plan,place_papillon,boulangerie,lettre,chaise,quai_corde,alpage_panneau}.png', '../modele/objets/{hutte,boulangerie,ile,barrage,berge}_*.png', '../modele/objets/quai_{pot_fleurs,reverbere,banc,tonneau,panier_poissons}.png', '../modele/objets/grenier*.png'], { query: '?inline', import: 'default', eager: true }) as Record<string, string>
const FICHES = import.meta.glob(['../modele/{plume,augustin,firmin,brindille,copeau,rosalie,leo,lola,lili,lino,lulu,noisette,moka}/{plume,augustin,firmin,brindille,copeau,rosalie,leo,lola,lili,lino,lulu,noisette,moka}.json', '../modele/plume/sacoche.json', '../modele/objets/{arbre_sapin,riviere_village,pont,pont_planche,pont_ratelier,poteau_notice,pont_repare,pont_casse,voie_*,petit_train,moulin,moulin_roue,village_arbre,pont_poutres,pont_poutre,pont_pietons,pont_pietons_poutre,pont_pietons_rondins,pont_pietons_gros_rondins,pont_pietons_main,pont_corde_chantier,pont_corde_courte,moulin_lucarne_battant,hutte,vieux_plan,place_papillon,boulangerie,lettre,chaise,quai_corde,alpage_panneau}.json', '../modele/objets/{hutte,boulangerie,ile,barrage,berge}_*.json', '../modele/objets/quai_{pot_fleurs,reverbere,banc,tonneau,panier_poissons}.json', '../modele/objets/grenier*.json'], { import: 'default', eager: true }) as Record<string, unknown>
const res: Ressources = { glb: async (c) => octets(GLB['../modele/' + c]), fiche: async (c) => FICHES['../modele/' + c] }
const png = (c: string) => PNG['../modele/' + c]
const $ = <T extends HTMLElement>(s: string) => document.querySelector<T>(s)!
const signaler = (m: string) => { const q = $('#vois'); q.hidden = false; q.textContent = 'Erreur : ' + m }
addEventListener('error', (e) => signaler(e.message))
addEventListener('unhandledrejection', (e) => signaler(String((e.reason as Error)?.message ?? e.reason)))
const params = new URLSearchParams(location.hash.slice(1))
const VITE = params.has('vite') ? Number(params.get('vite')) || 8 : 1
const VERSION = (['P1', 'P3', 'P5'] as const).find((v) => v === params.get('version')) ?? 'P1'
for (const [nom, f] of [['Andika', andika], ['Playwrite FR Trad', attachee]] as const) {
  const ff = new FontFace(nom, octets(f))
  await ff.load()
  ;(document.fonts as unknown as { add(f: FontFace): void }).add(ff)
}

// ─── Le moteur : la tranche du pont ; une partie menée jusqu'au lendemain de la fin du prologue, sur la place ─────
// Tranche 3 (lot JC) : la berge aux saules et le radeau des écureuils (solution C) se jouent sur cette page ; le chemin
// jusqu'au lendemain du prologue se cherche dans la tranche 2 (plus petite : la recherche reste rapide).
const H = upToTranche(AVENTURE, 3)
const H2 = upToTranche(AVENTURE, 2)
const ix = indexOf(H)
const ctx: Contexte = { compagnon: 'owl', portes: [], outils: [] }
const ORDRE = (() => { const a = ix.defis.get('notice-du-pont')!.attendu; return a.type === 'ordre' ? a.elements : ENFANTS })()
function partieAuPont(): Etat {
  let e = start(H, newGame(H, 'owl', 7), ctx)
  // Pas de recherche d'une fin « le matin » : le prologue finit l'après-midi ou le soir, elle parcourait 50 000 parties
  // avant d'échouer (4 à 6 min sous robot : toute la lenteur du chargement, 22/12).
  const chemin = search(H2, ctx, { depuis: e, but: (x) => x.faits.prologue === 'fini', jourMax: 3 })
  for (const a of chemin ?? []) e = play(H, e, ctx, a)
  if (e.lieu !== 'village.place') e = play(H, e, ctx, { type: 'aller', vers: 'village.place' })
  return e
}
let etat: Etat = partieAuPont()
// `#corde` / `#sans-corde` (essai, robot) : Plume a, ou n'a pas, la corde du Capitaine (lettre L8 de la tournée) ; le
// moteur choisit alors la corde ou les lianes pour attacher le radeau.
if (params.has('corde') && !etat.sacoche.includes('corde')) etat = { ...etat, sacoche: [...etat.sacoche, 'corde'] }
if (params.has('sans-corde')) etat = { ...etat, sacoche: etat.sacoche.filter((x) => x !== 'corde') }
// Lot TJ-R : `#apres-tempete` (sans le vieux plan) ou `#apres-tempete=plan` (avec) : le matin après la nuit de tempête,
// Augustin et Firmin ont tiré la même branche à la rivière avec Plume ; la dispute est encore ouverte (voie « aucune »,
// par les grottes). La page fabrique elle-même la partie par le moteur (apres-tempete.ts), comme le test du moteur.
const APRES_TEMPETE = params.has('apres-tempete')
// `#liane` (essai) : la découverte de la rive passée d'un trait, Plume prend tout de suite le sentier de la berge.
const ESSAI_LIANE = params.has('liane')
if (APRES_TEMPETE) etat = apresLaTempete(AVENTURE, ctx, etat, params.get('apres-tempete') === 'plan', PONT_TROIS_VOIES.MORCEAUX)
// `#firmin` (essai, robot) : les deux voisins sont déjà réconciliés (la passe, par le moteur) ; on ouvre sur le carrefour.
// `#rocher` : la même partie, tout de suite devant le gros rocher (le passage de Gribouille).
// `#chantier` ou `#chantier=2` : d'accord, mais rien (ou seulement tant de morceaux) n'est encore construit.
const ESSAI_FIRMIN = params.get('annexe') === 'lino-lit' || params.has('firmin') || params.has('rocher') || params.has('chantier')
if (ESSAI_FIRMIN) etat = reconcilier(H, ctx, apresLaTempete(AVENTURE, ctx, etat, true, PONT_TROIS_VOIES.MORCEAUX), params.has('chantier') ? Number(params.get('chantier')) || 0 : undefined)
/** La partie telle que la page la fabrique : ce qui change ensuite, c'est l'enfant (src/souvenirs.ts). */
const DEPART = etat
const journal: string[] = []
function noter(s: string): void { journal.push(s); $('#journal').textContent = journal.slice(-18).join('\n') }
const NOMS_PERSOS: Record<string, string> = { plume: 'Plume', leo: 'Léo', lola: 'Lola', lili: 'Lili', lino: 'Lino', lulu: 'Lulu', brindille: 'Brindille', copeau: 'Copeau' }
const nomDe = (id: string) => ix.personnages.get(id)?.nom ?? NOMS_PERSOS[id] ?? id
const joue = (m: string) => (etat.joues[m] ?? 0) > 0
const propose = (m: string) => listActions(H, etat, ctx).some((a) => a.type === 'jouer' && a.moment === m)
/** Les déplacements du moteur que l'écran ne montre pas (le chemin d'un lieu à l'autre) : d'un trait. */
const passer = (...vers: string[]) => { for (const v of vers) etat = play(H, etat, ctx, { type: 'aller', vers: v }) }

// ─── La rive ouest : le décor, les personnages, les planches dans le râtelier ────────────────────────────
const DECOR = lireDecor((await import('../scene/riviere-ouest.decor.json')).default).filter((d) => !d.id?.startsWith('planche.') && d.id !== 'ratelier')
// Lot JC : la berge aux saules (lot RS), en aval du pont dans le même monde de la rivière (riviere-relief.ts la creuse
// déjà) : chantier, troncs, attaches, corde, lianes, plan, débarcadère, saules. Posée sur le terrain (sans « y »).
const DECOR_BERGE = lireDecor((await import('../scene/berge.decor.json')).default).filter((d) => !d.id?.startsWith('modele.'))
const RAT = lireDecor((await import('../scene/riviere-ouest.decor.json')).default).find((d) => d.id === 'ratelier')!
/** Le râtelier, du bas vers le haut : les prénoms dans un ordre mêlé (il faut les lire). */
const MELE = [2, 0, 4, 1, 3]
const PASSE_Y = 0.35
/** Où chacun se tient : sur le passage (y 0,35), sur la poutre (Augustin), dans l'eau (Firmin), au bord (les enfants). */
const PLACES = {
  plumeAttente: new Vector3(-2.2, PASSE_Y, 0.75),
  augustinT1: new Vector3(-6.95, 0, 2.35),
  augustinPoutre: new Vector3(-0.75, 0.07, 0.12),
  firmin: new Vector3(-1.4, EAU, 2.7),
  enfants: [[-4.9, 1.17], [-4.4, 1.2], [-3.9, 1.16], [-3.4, 1.2], [-2.95, 1.17]] as [number, number][],
  /** Le vieux plan, déroulé dans l'herbe devant Augustin (T4). */
  plan: [-6.45, 3.0] as [number, number],
  /** La passe (J1) : où Plume déroule le vieux plan, devant le tas de poutres, face aux deux voisins (entre eux, elle les touchait). */
  passe: [-7.5, 3.3] as [number, number],
  /** Le papier des deux mots (TJ-R), à l'ouest du tas de poutres. */
  deuxMots: [-7.45, 2.95] as [number, number],
  /** Où Plume se tient pendant les trois dessins (à droite des panneaux, côté tas de poutres). */
  devantDessins: [-6.25, 3.55] as [number, number],
}
/** Les morceaux du pont des piétons, dans l'ordre du plan d'Augustin (un cran du chantier chacun). */
const PONT_EN_CHANTIER = ['poutre', 'rondins', 'main']
const def: DefTableau = ajouter({
  nom: 'pont', jeu: 0.002,
  meubles: [
    { id: 'ratelier', objet: 'pont_ratelier', en: RAT.en, lacet: RAT.lacet, y: RAT.y },
    { id: 'plan-ouest', objet: 'vieux_plan', en: PLACES.plan, lacet: -0.5 },
    // Lot TJ-R : le papier des deux mots (Augustin et Firmin y écrivent chacun le sien), planté près du tas de poutres.
    { id: 'deux-mots', objet: 'poteau_notice', en: PLACES.deuxMots, lacet: -0.32 },
    // Le chantier à trois (23/12) : les morceaux qui attendent, et ceux du pont des piétons déjà posés.
    ...meublesDuChantier('riviere.rive-ouest'),
    ...PONT_EN_CHANTIER.map((id) => ({ id: `fait.${id}`, objet: `pont_pietons_${id}`, en: [0, 0] as [number, number] })),
  ],
  objets: MELE.map((k, etage) => ({ id: `planche.${ORDRE[k]}`, objet: 'pont_planche', sur: 'ratelier', appui: `etage.${etage}`, en: [0, 0] as [number, number] })),
  personnages: [
    { id: 'plume', modele: 'plume', en: [-12, 0.86], lacet: Math.PI / 2 },
    { id: 'augustin', modele: 'augustin', en: [PLACES.augustinT1.x, PLACES.augustinT1.z], lacet: 1.3 },
    { id: 'firmin', modele: 'firmin', en: [PLACES.firmin.x, PLACES.firmin.z], lacet: -2.6 },
    ...ENFANTS.map((id, i) => ({ id, modele: id, en: PLACES.enfants[i], lacet: 0.9 - i * 0.08 })),
    // Lot JC : Moka à sa place du chantier (berge_chantier), Noisette près du tas de troncs (PRES_DU_TAS).
    { id: 'noisette', modele: 'noisette', en: [-3.75, 9.1], lacet: 0 },
    { id: 'moka', modele: 'moka', en: [-3.3, 12.65], lacet: Math.PI },
  ],
} as unknown as DefTableau, [...DECOR, ...DECOR_BERGE])

const canvas = $<HTMLCanvasElement>('#vue')
const R = rendu(canvas, true)
const soleil = R.monde.children.find((o) => (o as DirectionalLight).isDirectionalLight && o.castShadow) as DirectionalLight
R.orbit.maxDistance = 160
const cam = new Camera(R)
cam.ouvrir(null)
const lumieres = new Set(R.monde.children)

const T = await Tableau.monter(def, res)
await R.habiller(T, png)
const poses: Pose[] = placer(T, [...DECOR, ...DECOR_BERGE])
for (const p of poses) {
  if (!DECOR_BERGE.includes(p.d) || p.d.y !== undefined) continue
  const [x, z] = p.d.en
  p.o.position.y = hauteur(x, z) + ((p.d as { dessus?: number }).dessus ?? 0) - (p.d.objet === 'hutte_saule' ? 0.15 : 0)
  p.y = p.o.position.y
}
const M = (id: string) => T.meubles.get(id)!
const monde = monterRiviere(R, M)
// Le gros rocher derrière le moulin (passage de Gribouille) ; déjà poussé s'il a gagné son souvenir.
const rocher = monterRocher(R.monde as unknown as Group, hauteur)
if (rocherPousse()) rocher.pousser(1)
// Le poteau de la notice et le vieux plan, posés sur le terrain.
M('poteau').position.y = hauteur(M('poteau').position.x, M('poteau').position.z)
// Le panneau du sentier des grottes (lot CR7), près du moulin.
M('panneau-grottes').position.y = hauteur(M('panneau-grottes').position.x, M('panneau-grottes').position.z)
M('plan-ouest').position.y = hauteur(...PLACES.plan) + 0.01
M('plan-ouest').racine.visible = false
M('deux-mots').position.y = hauteur(...PLACES.deuxMots)
M('deux-mots').racine.visible = false
const pont = M('pont')
const places = new Emplacements(pont, 0.96)
// Tout ce qui est monté jusqu'ici est la rive ouest : son groupe.
const ouest = new Group()
ouest.name = 'riviere.rive-ouest'
for (const o of [...R.monde.children]) if (!lumieres.has(o)) ouest.add(o)
R.monde.add(ouest)
// Le radeau (lot RS) : ses états suivent le moteur (radeau.troncs, radeau.attache, radeau) ; monté après le groupe de la
// rive pour vivre dedans. Les troncs sont aussi des « objets » du tableau (le geste porter-poser les prend).
const TRONCS = [1, 2, 3, 4, 5, 6]          // au tas ; le plan en demande quatre, le chantier a cinq places
const radeau = new Radeau(M('chantier'), M('debarcadere'), TRONCS.map((k) => M(`tronc.${k}`)), { corde: M('attache.corde'), lianes: M('attache.lianes') }, niveau)
for (const k of TRONCS) T.objets.set(`tronc.${k}`, M(`tronc.${k}`))

// ─── La hutte des castors (lot PD) : Firmin y vient de la rive, ses deux aides nagent devant le barrage ─────
const AIDES = { brindille: new Vector3(-1.25, 0, -1.75), copeau: new Vector3(1.15, 0, -1.55) }
const LISTE_EN: [number, number] = [-5.35, 0.55]
/** Du côté de l'eau à la liste clouée, on passe devant le tas de fagots, pas au travers (22/12). */
const DEVANT_LE_TAS = () => [auSol(-3.45, 1.3), auSol(-3.9, 1.65), auSol(-4.6, 1.55)]
const HU = await monterHutte(R, res, png, {
  meubles: [{ id: 'liste', objet: 'poteau_notice', en: LISTE_EN, lacet: 0.35 }, ...MEUBLES_CHANTIER, ...meublesDuChantier('riviere.hutte')],
  personnages: [
    { id: 'brindille', modele: 'brindille', en: [AIDES.brindille.x, AIDES.brindille.z], lacet: 2.7 },
    { id: 'copeau', modele: 'copeau', en: [AIDES.copeau.x, AIDES.copeau.z], lacet: -2.8 },
  ],
})
HU.groupe.visible = false
const HM = (id: string) => HU.T.meubles.get(id)!
HM('liste').position.y = HU.sol(...LISTE_EN)
const planHutte = HU.T.objets.get('plan')!
planHutte.racine.visible = false
// Le chantier du barrage (voie B, lot J2) : la poutre, la boue, la pierre attendent cachées jusqu'au plan de Firmin.
for (const id of ['barrage.poutre', 'barrage.boue', 'barrage.pierres']) { const o = HM(id); o.position.y = HU.sol(o.position.x, o.position.z); o.racine.visible = false }

// ─── La boulangerie de Rosalie (lot I), le lendemain matin ─────────────────────────────────────────
const DECOR_B = lireDecor((await import('../scene/boulangerie.decor.json')).default)
const baseB = (await import('../scene/boulangerie.json')).default as unknown as DefTableau
const avantB = new Set(R.monde.children)
const TB = await Tableau.monter(ajouter({ ...baseB, objets: [], personnages: [{ id: 'rosalie', modele: 'rosalie', sur: 'boulangerie', place: 'seuil' }] } as DefTableau, DECOR_B), res)
const posesB = placer(TB, DECOR_B)
await R.habiller(TB, png)
const boul = new Group()
boul.name = 'village.boulangerie'
for (const o of [...R.monde.children]) if (!avantB.has(o)) boul.add(o)
R.monde.add(boul)
separerArbres(boul)
boul.visible = false

// ─── Le grenier du moulin (lot T1, jouable au lot J1) : le vieux plan déchiré, les mots venus du moteur ─────────
/** Fin → début de mot : la k-ième paire va au morceau k et à la case k du cadre (le dessin du morceau y tombe juste). */
const PAIRES = Object.entries(PONT_TROIS_VOIES.MORCEAUX).map(([m, debut]) => [m.slice(8), debut] as [string, string])
const GR = await monterGrenierJeu(R, res, png, PAIRES)
const DEBUTS = ecrireMots(R.renderer, GR, PAIRES)
GR.groupe.visible = false
// Lot F3 : les farces de la rive et de la berge (un même lieu), de la hutte (celles du lac suivent le barrage), du grenier.
const FARCES: Record<string, Farces> = {
  'riviere.rive-ouest': monterFarces((id) => T.meubles.get(id), ouest, [...lireFarces((await import('../scene/riviere-ouest.decor.json')).default), ...lireFarces((await import('../scene/berge.decor.json')).default)], { anims: ANIMS_RIVIERE }),
  'riviere.hutte': farcesAvecFlotte((id) => HU.T.meubles.get(id), HU.groupe, lireFarces((await import('../scene/hutte.decor.json')).default), () => HU.barrage.niveauLac),
  'riviere.grenier': GR.farces,
}

// ─── Les gens : tous dans une table ; chacun vit dans le groupe du lieu où il est ────────────────────────
const gens = new Map<string, { b: Personnage; vie: Vivant }>()
let graine = 21
for (const TT of [T, HU.T, TB]) for (const [id, b] of TT.persos) gens.set(id, { b, vie: new Vivant(b, { graine: graine++, calme: id === 'lino' || id === 'lola' ? 4 : 8, repertoire: ['firmin', 'brindille', 'copeau'].includes(id) ? [] : undefined }) })
const B = (id: string) => gens.get(id)!.b
const plume = B('plume'), augustin = B('augustin'), firmin = B('firmin')
/** Qui nage (la surface de l'eau à y = 0 du personnage : le tableau le pose à la hauteur de l'eau). */
const nageurs = new Set(['firmin', 'brindille', 'copeau'])
for (const id of ENFANTS) B(id).racine.position.y = PASSE_Y
augustin.racine.position.y = hauteur(PLACES.augustinT1.x, PLACES.augustinT1.z)
firmin.racine.position.copy(PLACES.firmin).setY(EAU - 0.9)   // sous l'eau : il sortira la tête
firmin.racine.visible = false
for (const [id, p] of Object.entries(AIDES)) B(id).racine.position.copy(p).setY(HU.barrage.niveauAval)
// Les prénoms à la craie, en attachée (les constantes de la notice, dans les fiches).
const CRAIE: Style = { matiere: 'craie', ecriture: 'attachee' }
const NOMS: Record<string, string> = Object.fromEntries(ORDRE.map((id, k) => [id, ix.defis.get('notice-du-pont')!.constantes?.[k] ?? id]))
/** Les prénoms écrits sur les planches, à lire de près. */
const prenoms = new Map(ORDRE.map((id) => [id, ecrire(R.renderer, T.objets.get(`planche.${id}`)!, 'nom', NOMS[id], CRAIE, 1)]))
/** Où chaque planche attend dans le râtelier (pour qu'elle y revienne après une mauvaise place). */
const auRatelier = new Map(ORDRE.map((id) => { const o = T.objets.get(`planche.${id}`)!; return [id, { pos: o.position.clone(), q: o.tour.clone() }] }))
const posees: string[] = []

// ─── Les lieux : un groupe, une lumière, un sol, ce qui peut boucher la vue ─────────────────────────────
type Cle = 'riviere.rive-ouest' | 'riviere.cascade' | 'riviere.hutte' | 'village.boulangerie' | 'riviere.grenier'
/** `fond` : la couleur du ciel (ou de la pénombre) ; `penombre` : les lumières communes baissées (le grenier). */
interface Lieu { groupe: Group; ciel: [number, number, number]; soleil: [number, number, number]; ombre: number; sol(x: number, z: number): number; masque: Masque; objet(nom: string): ObjetLieu | undefined; fond?: string; penombre?: boolean }
const parNom = (TT: Tableau, plus: Record<string, Object3D> = {}) => (nom: string): ObjetLieu | undefined => {
  if (nom.startsWith('perso:')) { const p = gens.get(nom.slice(6)); return p && { racine: p.b.racine } }
  if (plus[nom]) return { racine: plus[nom] }
  const o = TT.meubles.get(nom) ?? TT.objets.get(nom)
  return o && { racine: o.racine, zones: o.fiche.zones }
}
/** Les trois étiquettes de la réconciliation (T5) et le chemin de l'est : ce que la page ajoute aux lieux. */
const ajouts: Record<string, Object3D> = {}
const objetRive = parNom(T, ajouts)
/** La pente au bout du passage, côté berge (atelier/objets/pont.py : RAMPE, RAMPE_BAS) : on y pose le pied. */
const marche = (x: number, z: number) => {
  const d = Math.abs(x) - 5.55
  if (z <= 0.36 || z >= 1.36 || d < 0 || d >= 0.5) return 0
  return PASSE_Y - (d / 0.5) * (PASSE_Y - 0.27)
}
/** La petite cascade derrière le gros rocher (passage de Gribouille) : montée la première fois qu'on y entre. */
let coin: Coin | null = null
const LIEUX: Record<Cle, Lieu> = {
  'riviere.cascade': { groupe: new Group(), ciel: [16, 60, 90], soleil: [-4, 8, 6], ombre: 7, sol: solCascade, masque: new Masque(), objet: (nom) => coin?.objets[nom] },
  'riviere.rive-ouest': {
    groupe: ouest, ciel: [30, 330, 700], soleil: [-5, 10, 7], ombre: 12,
    // en aval (la berge aux saules, lot JC), la grève descend plus bas que la rive : le sol suit le terrain ; au bout du
    // passage, la pente (revu 21/12)
    sol: (x, z) => (Math.abs(x) < 5.6 && z > 0.36 && z < 1.36 ? PASSE_Y : z > 6 ? Math.max(niveau(z), hauteur(x, z)) : Math.max(0, hauteur(x, z), marche(x, z))),
    masque: new Masque(), objet: (nom) => (nom === 'rocher' ? rocher.objet : leChat.objet(nom) ?? objetRive(nom)),
  },
  'riviere.hutte': {
    groupe: HU.groupe, ciel: [22, 85, 140], soleil: [-7, 10, 6], ombre: 10, sol: HU.sol, masque: new Masque(),
    // Un fagot se touche par son bout étiqueté (zone serrée : les fagots du tas se touchent les uns les autres).
    objet: (nom) => { const o = parNom(HU.T, ajouts)(nom); return o && nom.startsWith('fagot.') ? { ...o, zones: { nom: { centre: [0, 0.13, 0.44], demi: [0.11, 0.11, 0.1] } } } : o },
  },
  'village.boulangerie': { groupe: boul, ciel: [14, 45, 80], soleil: [-5, 8, 4], ombre: 7, sol: () => 0, masque: new Masque(), objet: parNom(TB) },
  'riviere.grenier': {
    groupe: GR.groupe, ciel: [6, 20, 40], soleil: [-3.2, 2.2, -0.6], ombre: 2.5, sol: () => 0, masque: new Masque(), fond: PENOMBRE.fond, penombre: true,
    // Un morceau du plan se touche par son nom des fiches (« morceau.lin ») ; les cases du cadre par leurs zones.
    objet: (nom) => (nom.startsWith('morceau.') ? { racine: GR.morceau(nom.slice(8)).racine } : parNom(GR.T)(nom)),
  },
}
// Seul le moulin peut gêner : le pont est le sujet du tableau, on ne le cache jamais (Jérémie, 21/12 : des morceaux
// disparaissaient quand la caméra bougeait, la ligne de visée passait dans les grandes boîtes des travées).
// Lot JC : les saules de la berge aussi (la vue du carrefour passe au-dessus de la berge, sous leurs branches).
LIEUX['riviere.rive-ouest'].masque.preparer([M('moulin').racine, ...[1, 2, 3, 4, 5, 6].map((k) => M(`saule.${k}`).racine)])
LIEUX['riviere.hutte'].masque.preparer(HU.cachables)
let ici: Cle = 'riviere.rive-ouest'
/** Les lumières communes du rendu, à leur force du dehors (le grenier les baisse : PENOMBRE). */
const LUMIERES = [...lumieres].filter((o) => (o as DirectionalLight).isLight).map((o) => ({ l: o as DirectionalLight, i: (o as DirectionalLight).intensity }))
function ambiance(cle: Cle): void {
  const L = LIEUX[cle]
  for (const [k, l] of Object.entries(LIEUX)) { l.groupe.visible = k === cle; if (k !== cle) l.masque.liberer() }
  for (const { l, i } of LUMIERES) l.intensity = i * (L.penombre ? (l.isDirectionalLight ? PENOMBRE.directionnelle : PENOMBRE.autre) : 1)
  R.monde.background = new Color(L.fond ?? '#CFE7F3')
  R.monde.fog = new Fog(L.fond ?? '#CFE7F3', L.ciel[0], L.ciel[1])
  R.camera.far = L.ciel[2]
  // Le grenier est petit : un champ plus large, pour voir la table, le cadre et les morceaux par terre ensemble.
  R.camera.fov = L.penombre ? 62 : 45
  R.camera.updateProjectionMatrix()
  soleil.position.set(...L.soleil)
  Object.assign(soleil.shadow.camera, { left: -L.ombre, right: L.ombre, top: L.ombre * 0.75, bottom: -L.ombre * 0.75, near: 1, far: 40 })
  soleil.shadow.camera.updateProjectionMatrix()
  ici = cle
}
/** Fait venir quelqu'un dans un lieu (Plume, Augustin, Firmin, les castors passent d'un lieu à l'autre). */
function amener(id: string, cle: Cle, p: Vector3, lacet: number, nage = false): void {
  const b = B(id)
  LIEUX[cle].groupe.add(b.racine)
  b.racine.position.copy(p)
  b.racine.visible = true
  trajets.delete(b)
  nages.delete(b)
  lacets.set(b, lacet)
  if (nage) nageurs.add(id); else nageurs.delete(id)
}
const ICI = (b: Personnage) => b.racine.parent === LIEUX[ici].groupe

const cransDuChantier = () => Number(etat.faits['chantier.crans'] ?? 0)
/** L'état du monde vu (pont, roue, barrage, passerelle), d'après le moteur. */
function etatDuPont(): void {
  // La voie partagée (la passe) : le pont cassé reste, le pont des piétons s'y pose (une poutre partagée, des rondins).
  const partage = etat.faits['riviere.voie'] === 'partagee'
  const repare = etat.faits['pont.etat'] === 'repare' && !partage
  M('casse').racine.visible = !repare
  M('repare').racine.visible = repare
  // (la voie partagée : le pont des piétons, morceau par morceau tant que le chantier à trois dure)
  const fini = partage && etat.faits['pont.etat'] === 'repare'
  monde.pietons = fini
  PONT_EN_CHANTIER.forEach((id, k) => { M(`fait.${id}`).racine.visible = partage && !fini && cransDuChantier() - CHANTIER_A_TROIS[0].etapes.length > k })
  monde.repare = repare
  // Les poutres de la dispute sont parties : au barrage (voie B), ou dans le pont réparé (voie A).
  const parties = etat.faits['riviere.voie'] === 'firmin' || repare
  monde.emportees = parties
  // Partagées : les deux poutres qu'ils se disputaient partent, l'une au barrage, l'autre au pont ; le reste du tas demeure.
  M('poutres').racine.visible = !parties
  for (const id of ['poutre.augustin', 'poutre.firmin']) M(id).racine.visible = !parties && !partage
  monde.roue = evalCondition(H, etat, ctx, { vue: 'moulin.roue', vaut: 'lente' }) ? 0.1 : 0.55
}
/** Le barrage d'après le moteur : la passe (voie partagée), le chantier de la voie B (un cran par bonne pose, les crans
 *  du défi des fagots ne se montrent plus : les fagots vont au tas du chantier), ou crevé (ouvert). */
function voirBarrage(): void {
  const f = etat.faits.barrage as string | undefined
  // Les piquets du plan de Firmin (voie B) : pas dans les autres voies.
  HM('chantier').racine.visible = etat.faits['riviere.voie'] === 'firmin'
  if (f === 'avec-passe') {
    // La passe de la voie partagée : un barrage bas (les poutres ont été partagées).
    const e: EtatBarrage = etat.faits['riviere.voie'] === 'partagee' ? 'bas-avec-passe' : 'avec-passe'
    if (HU.barrage.etat !== e) HU.barrage.montrer(e)
  } else if (etat.faits['riviere.voie'] === 'firmin') { chantier.voir(Number(etat.faits['barrage.crans'] ?? 0)); chantier.amarrer(!etat.faits.passerelle) }
  else if (etat.faits['riviere.voie'] === 'partagee') HU.barrage.bas(cransDuChantier())
  else if (HU.barrage.etat !== 'ouvert') HU.barrage.montrer('ouvert')
  for (const id of ['brindille', 'copeau']) { const b = B(id); if (ICI(b) && nageurs.has(id) && !nages.has(b)) b.racine.position.y = HU.barrage.niveauAval }
}
function voirPasserelle(oui = !!etat.faits.passerelle): void { HM('passerelle').racine.visible = oui }
etatDuPont()
voirPasserelle()

// ─── Lot J1 : les grosses poutres qu'on se dispute, la lucarne d'où Lola appelle ──────────────────────────
/** Augustin et Firmin tirent chacun sur sa poutre ; `bouge` : les poutres bougent, prêtes à repartir (l'urgence). */
let tirage = false, bouge = 0, lucarneVise = 0
function bout(id: 'augustin' | 'firmin', nom: 'bout.haut' | 'bout.bas'): Vector3 {
  const o = M(`poutre.${id}`)
  const a = o.fiche.accroches!.find((x) => x.nom === nom)!
  o.racine.updateMatrixWorld(true)
  return o.racine.localToWorld(new Vector3(...a.centre))
}
const axePoutre = (id: 'augustin' | 'firmin') => bout(id, 'bout.bas').sub(bout(id, 'bout.haut')).setY(0).normalize()
/** Une place de la fiche du moulin (« lola » à la lucarne, « seuil » devant la porte), dans le monde. */
function placeMoulin(nom: 'lola' | 'seuil'): { p: Vector3; lacet: number } {
  const m = M('moulin')
  const pl = (m.fiche as unknown as { places: Record<string, { en: [number, number]; lacet: number; sol?: number }> }).places[nom]
  m.racine.updateMatrixWorld(true)
  const p = m.racine.localToWorld(new Vector3(pl.en[0], pl.sol ?? 0, pl.en[1]))
  if (pl.sol === undefined) p.y = hauteur(p.x, p.z)
  return { p, lacet: m.racine.rotation.y + pl.lacet }
}
/** Lola à la lucarne (la lueur violette derrière elle) tant que le vieux plan n'est pas recollé ; sinon avec les autres. */
function lolaALaLucarne(oui: boolean): void {
  if (oui) { const L = placeMoulin('lola'); amener('lola', 'riviere.rive-ouest', L.p, L.lacet) }
  else amener('lola', 'riviere.rive-ouest', new Vector3(PLACES.enfants[1][0], PASSE_Y, PLACES.enfants[1][1]), 0.82)
  lucarneVise = oui ? 1 : 0
  monde.lueur = oui
}

/** Arrivée revue (21/12, puis 22/12) : où Plume s'arrête au bout du chemin, puis pour écouter la dispute de près ; les
 *  deux voisins FACE À FACE sur la berge, chacun au bout haut de sa poutre (avant, Firmin parlait caché dans l'eau). */
const PRES_DES_POUTRES: [number, number] = [-8.1, 3.0]
/** Lili quitte sa place au garde-corps et y revient par le milieu du passage : pas au travers de Léo et de Lola. */
const DEVANT_LES_AUTRES = () => [new Vector3(PLACES.enfants[2][0], PASSE_Y, 0.72), new Vector3(-5.3, PASSE_Y, 0.72)]
/** Lili rejoint Plume, d'où qu'elle parte. `liliArrive` : son trajet, commencé pendant que Lola parle à la lucarne. */
const AU_BAS_DU_PASSAGE: [number, number] = [-6.2, 1.1]
let liliArrive: Promise<void> | null = null
async function liliVersPlume(chemin: Vector3[]): Promise<void> {
  const lili = B('lili'), pl = plume.racine.position
  await sautiller(lili, [...chemin, auSol(pl.x + 0.45, pl.z + 0.3)], 0.3)
  tourner(lili, pl)
}
const AU_BOUT_DU_CHEMIN: [number, number] = [-8.3, 0.95]
const AUX_POUTRES: Record<'augustin' | 'firmin', [number, number]> = { augustin: [-6.75, 2.7], firmin: [-6.75, 3.95] }
function auxPoutres(): void {
  for (const id of ['augustin', 'firmin'] as const) amener(id, 'riviere.rive-ouest', auSol(...AUX_POUTRES[id]), 0)
  faceAFace()
}
function faceAFace(): void { tourner(augustin, auSol(...AUX_POUTRES.firmin)); tourner(firmin, auSol(...AUX_POUTRES.augustin)) }
/** Le jeu de chaque réplique de la dispute (à l'arrivée, puis de près) : on voit qui parle, et à qui. `pose` : tenue
 *  pendant toute la réplique (le tas est à la gauche d'Augustin, à la droite de Firmin) ; `geste` : joué une fois ; `vue` : la caméra glisse vers celui qui parle. */
interface JeuDispute { vers: 'autre' | 'plume'; pose?: string; geste?: string; vue?: string }
const DISPUTE: Record<string, JeuDispute> = {
  'Non, Firmin ! Ce sont mes poutres !': { vers: 'autre', pose: 'montrerL', geste: 'trepigner', vue: 'querelle-augustin' },
  'Si, Augustin ! Je les prends !': { vers: 'autre', pose: 'montrerR', geste: 'trepigner', vue: 'querelle-firmin' },
  'Non ! Tu ne les prends pas !': { vers: 'autre', geste: 'battre', vue: 'querelle-augustin' },
  'Mon pont… La crue l’a emporté !': { vers: 'plume', pose: 'triste' },
  'Un pont ? Moi je fais ça en une heure !': { vers: 'autre', geste: 'diriger' },
  'Toi, tu vas encore boucher ma rivière avec ton barrage !': { vers: 'autre', pose: 'montrerL' },
  'Ces poutres sont à mon pont !': { vers: 'autre', pose: 'montrerL', geste: 'trepigner' },
  'Non, il me les faut pour mon barrage !': { vers: 'autre', geste: 'battre' },
  'Avec les poutres, je refais mon pont. Le petit train pourra passer !': { vers: 'autre', pose: 'montrerL' },
  'Avec les poutres, je refais mon barrage. Ma hutte sera au sec !': { vers: 'autre', pose: 'montrerR' },
}
/** Dit une réplique de la dispute : celui qui parle se tourne vers l'autre (ou vers Plume) et joue ; l'autre fait non. */
async function direDispute(qui: 'augustin' | 'firmin', texte: string, d: JeuDispute): Promise<void> {
  const vie = gens.get(qui)!.vie
  faceAFace()
  if (d.vers === 'plume') tourner(B(qui), plume.racine.position)
  else void gens.get(qui === 'augustin' ? 'firmin' : 'augustin')!.vie.jouer('non', 0.8)
  if (d.vue) void voir(d.vue, 0.7)
  if (d.pose) vie.tenir(d.pose, 1, 0.3)
  if (d.geste) void vie.jouer(d.geste)
  await dire(qui, texte)
  if (d.pose) vie.tenir(d.pose, 0)
}
/** Firmin, s'il est sur la berge, retourne à l'eau (avant de nager ailleurs). */
async function firminALEau(): Promise<void> {
  if (nageurs.has('firmin') || !ICI(firmin)) return
  // Il contourne le tas de poutres par l'aval (22/12 : il passait au travers).
  await sautiller(firmin, [auSol(-6.7, 4.75), auSol(-5.75, 4.75)], 0.3)
  amener('firmin', 'riviere.rive-ouest', new Vector3(-5.3, EAU, 4.75), lacets.get(firmin) ?? 0, true)
}

// ─── Le temps de la page ─────────────────────────────────────────────────────────────────────────
let horloge = 0
let attentes: { fin: number; tenir: () => void }[] = []
const attendre = (s: number) => new Promise<void>((tenir) => attentes.push({ fin: horloge + s, tenir }))
type Anim = { jouer(t: number): unknown; duree: number }
let anim: { g: Anim; t: number; jusqua: number; puis: () => void } | null = null
const jouerAnim = (g: Anim) => new Promise<void>((puis) => { anim = { g, t: 0, jusqua: g.duree, puis } })
const lisse = (u: number) => u * u * (3 - 2 * u)
/** Joue f(u), u de 0 à 1, en d secondes de l'horloge de la page. */
let taches: { t: number; d: number; f: (u: number) => void; tenir: () => void }[] = []
const pendant = (d: number, f: (u: number) => void) => new Promise<void>((tenir) => taches.push({ t: 0, d, f, tenir }))
/** Le mouvement de fond d'un nageur quand il n'est pas « nager » (pousser une chose devant lui). */
const fonds = new Map<string, string>()

// ─── Le chantier du barrage (voie B, lot J2 : barrage-plan.ts) ────────────────────────────────────────
/** Le tas du chantier, sur la berge près de Firmin : les fagots de saule apportés y attendent. */
const TAS_CHANTIER: [number, number, number][] = [[-4.35, -0.95, 0], [-4.08, -0.95, 0], [-4.215, -0.95, 0.225]]
const saulesApportes: Objet[] = []
const chantier = new ChantierDuBarrage({
  hutte: HU, pendant,
  lacet: (b, a) => lacets.set(b, a),
  fond: (b, f) => { const id = [...gens].find(([, g]) => g.b === b)![0]; if (f === 'pousser') fonds.set(id, f); else fonds.delete(id) },
  geste: (id, nom) => gens.get(id)!.vie.jouer(nom),
  brindille: B('brindille'), copeau: B('copeau'), firmin,
}, { poutre: [HM('barrage.poutre')], fagots: saulesApportes, boue: [HM('barrage.boue')], pierres: [HM('barrage.pierres')] })
// Les mots des plaquettes : les étiquettes des cases du moteur (l'enfant lit le plan, puis le piquet de la place).
chantier.ecrire(R.renderer, Object.fromEntries((ix.elements.get('chantier-du-barrage')?.cases ?? []).map((c) => [c.id, c.etiquette ?? c.id])))

// ─── Les voix ────────────────────────────────────────────────────────────────────────────────────
const REGLAGES: Record<string, { pitch: number; rate: number }> = {
  plume: { pitch: 1.1, rate: 1 }, augustin: { pitch: 0.9, rate: 1.05 }, firmin: { pitch: 0.75, rate: 1.15 }, rosalie: { pitch: 0.85, rate: 0.95 },
  brindille: { pitch: 1.0, rate: 1.1 }, copeau: { pitch: 0.65, rate: 0.95 },
  noisette: { pitch: 1.45, rate: 1.2 }, moka: { pitch: 1.3, rate: 1.15 },
  leo: { pitch: 1.25, rate: 1 }, lola: { pitch: 1.5, rate: 1.2 }, lili: { pitch: 1.55, rate: 0.9 }, lino: { pitch: 1.6, rate: 1.1 }, lulu: { pitch: 1.8, rate: 1 },
}
const voix = new Voix({ reglages: REGLAGES, muet: params.has('muet'), permis: (t, ens) => mayBeSpoken(H, t, ens), rythme: (qui) => gens.get(qui)?.b.fiche.parole?.rythme ?? 1, jeuEnCours: () => !!maintenu || !!noeud || suivreLiane || !!liane.enRoute })
function bulle(qui: string | null, texte = ''): void {
  $('#bulle').hidden = !qui
  if (!qui) return
  $('#qui').textContent = nomDe(qui) + ' : '
  $('#dit').textContent = texte
}
let bulles = 0
async function dire(qui: string, texte: string, consigne = false, geste?: string): Promise<void> {
  if (voix.occupee && !(await voix.place())) return
  const moi = ++bulles
  bulle(qui, texte)
  noter(`${nomDe(qui)} : ${texte}`)
  if (voix.saute(qui, texte, consigne)) return bulle(null)          // l'enfant est passé à la suite
  const g = gens.get(qui)
  if (g && !g.vie.occupe() && !nageurs.has(qui)) void g.vie.jouer(geste ?? (qui === 'plume' ? 'oui' : 'saluer'), 0.7)
  await voix.dire(qui, texte, { consigne })
  await attendre(0.25)
  if (moi === bulles) bulle(null)      // coupée par une réplique suivante : la bulle est à elle
}

// ─── Se déplacer en petits sauts (le sol du lieu), nager, pousser un fagot ─────────────────────────
const sol = (x: number, z: number) => LIEUX[ici].sol(x, z)
const trajets = new Map<Personnage, { s: Trajet; t: number; tenir: () => void }>()
const nages = new Map<Personnage, { de: Vector3; a: Vector3; t: number; d: number; tenir: () => void }>()
const lacets = new Map<Personnage, number>()
/** Au grenier, de petits sauts bas : la tête passe sous le toit. */
const BAS_SOUS_LE_TOIT: FormeSaut = { ...VIF, hauteur: 0.04 }
/** Ceux qui sont debout sur la rive avec Plume : ni ceux qui nagent (Firmin la porte sur son dos), ni ceux qui bougent. */
const surLaRive = () => [...gens].filter(([id, g]) => g.b !== plume && ICI(g.b) && !nageurs.has(id) && !trajets.has(g.b)).map(([, g]) => g.b)
function sautiller(b: Personnage, pts: Vector3[], pas = 0.4): Promise<void> {
  const j = jalonner([b.racine.position.clone(), ...pts], pas)
  // Plume s'envole sur les berges de la rivière. Pour TRAVERSER, elle passe à pied : sinon, à quoi bon réparer le pont ?
  const berge = ici === 'riviere.rive-ouest' && (j.every((p) => p.x < -5) || j.every((p) => p.x > 5.4))
  if (b === plume && berge) {
    // Aucun trajet ne frôle ni ne finit contre ceux qui sont sur la rive (src/ecart.ts) ; sur le pont, trop étroit, on suit la ligne.
    const p = ecarter(j, plume, surLaRive(), PLACE)
    j.forEach((q, i) => { if (q.distanceTo(p[i]) > 1e-3) q.copy(auSol(p[i].x, p[i].z)) })
  }
  const vie = [...gens.values()].find((g) => g.b === b)!.vie
  // Sur le passage du pont, les enfants sont tout près : elle garde ses ailes contre elle.
  const serree = b === plume && ici === 'riviere.rive-ouest' && !berge
  if (serree) vie.retenue.set('battre', 0); else if (b === plume) vie.retenue.delete('battre')
  return new Promise((tenir) => trajets.set(b, { s: enRoute(j, b, vie, { vole: b === plume && berge, f: ici === 'riviere.grenier' ? BAS_SOUS_LE_TOIT : undefined }), t: 0, tenir }))
}
/** Un nageur glisse à la surface jusqu'à `a` (la nage n'avance pas d'elle-même : la page le déplace). */
function nager(b: Personnage, a: Vector3, d = 1.6): Promise<void> {
  lacets.set(b, Math.atan2(a.x - b.racine.position.x, a.z - b.racine.position.z))
  return new Promise((tenir) => nages.set(b, { de: b.racine.position.clone(), a, t: 0, d, tenir }))
}
const auSol = (x: number, z: number) => new Vector3(x, sol(x, z), z)
/** Le bateau de papier lancé au ruisseau (jeu annexe 23) : il passe sous le pont, du côté de la rive est, et file en aval. */
const papier = new Passage({
  renderer: R.renderer, parent: ouest, ou: 'pont', duree: 20, taille: 1.4,
  // Il tourne en sortant de l'arche, pour qu'on lise son nom ; il reste entre les castors et le passage de Firmin.
  chemin: [[2.8, -2.6], [2.7, 0.8], [2.35, 2.4], [1.4, 3.3], [0.2, 3.5]].map(([x, z]) => new Vector3(x, niveau(z), z)),
  libre: () => ici === 'riviere.rive-ouest' && pret && !voix.parle && noir < 0.1,
  dire: (qui, texte) => dire(qui, texte),
})
const tourner = (b: Personnage, vers: Vector3) => lacets.set(b, Math.atan2(vers.x - b.racine.position.x, vers.z - b.racine.position.z))

// ─── Le fondu, les intertitres, la caméra ───────────────────────────────────────────────────────────
let noir = 1, noirVise = 1, noirTenir: (() => void) | null = null
const fondu = (vers: number) => new Promise<void>((r) => { noirVise = vers; noirTenir = r })
const inter = document.createElement('p')
inter.id = 'intertitre'
inter.hidden = true
Object.assign(inter.style, { position: 'fixed', left: '0', right: '0', top: '42%', margin: '0', textAlign: 'center', color: '#FFF6E5', fontSize: 'clamp(24px, 5vh, 40px)', fontFamily: 'Andika, sans-serif', zIndex: '6', pointerEvents: 'none' })
document.body.append(inter)
async function intertitre(texte: string): Promise<void> {
  inter.textContent = texte
  inter.hidden = false
  noter(`(${texte})`)
  await attendre(2.2)
  inter.hidden = true
}
const VUES: Record<string, number[]> = {
  large: [-13.5, 5.2, 12.5, 0.5, -0.6, -2.0],
  arrivee: [-11.5, 2.6, 7.0, -4.5, 0.2, 0.5],
  dispute: [-9.2, 1.9, 5.8, -4.0, -0.2, 1.5],
  pont: [-3.6, 1.9, 4.3, -1.0, 0.2, 0.7],
  // Choisir une planche : le râtelier vu d'en haut, du côté de la voie (les prénoms au bord avant de chaque planche).
  ratelier: [-1.05, 1.35, 0.25, -1.22, 0.42, 1.25],
  traverse: [-1.5, 2.6, 6.8, 2.5, 0.2, 0.2],
  // Après la traversée : la rive est, le pont, Firmin dans l'eau, le chemin qui monte vers la forêt.
  est: [-0.6, 2.6, 9.2, 3.8, 0.0, 1.4],
  // La roue lente, Augustin et le vieux plan (T4).
  moulin: [-3.4, 2.4, 7.8, -7.6, 0.6, 1.0],
  plan: [-5.6, 1.5, 4.6, -6.6, 0.3, 2.6],
  // La hutte (lot PD).
  'h-large': [-2.6, 3.3, 8.4, 0.6, -0.5, -3.8],
  'h-fagots': [-4.55, 1.35, 2.45, -4.45, 0.2, 0.25],
  // Voie B (22/12) : les castors emportent les poutres de la dispute.
  emporter: [1.9, 1.15, 7.2, -2.6, -1.0, 2.4],
  'h-barrage': [-4.6, 1.6, 2.4, -1.8, -0.35, -2.2],
  // Recadrée (contrôle des cadrages, 22/12) : Plume, restée sur la berge, sortait de l'image quand la passerelle apparaît.
  // (22/12 : le chemin de poutres est sur le barrage ; les castors remontent les poutres du bas de l'image)
  'h-passerelle': [-4.9, 2.7, 3.6, -0.6, -0.3, -1.7],
  // De l'autre côté (voie B) : Plume sur la rive est, le barrage et la hutte derrière elle.
  // Plume sur le barrage : de l'aval, à hauteur des poutres, les castors dans l'eau devant.
  'h-traverse': [-0.6, 1.5, 1.7, 0.7, 0.15, -2.6],
  'h-est': [0.9, 1.9, 1.6, 3.2, 0.45, -2.6],
  'h-plan': [-4.25, 1.45, 1.35, -5.35, 0.3, -0.85],
  'h-firmin': [-5.3, 1.7, 1.7, -3.5, 0.3, -1.3],
  // Le chantier du barrage (J2) : les quatre piquets, l'élément apporté dans l'eau, le barrage derrière.
  'h-chantier': [-4.0, 2.8, 3.0, 0.1, -0.5, -1.7],
  // Voie A : les castors qui boudent en aval du pont ; le petit train qui passe le pont réparé.
  boudent: [-4.6, 2.0, 6.4, 0.2, -0.2, 2.4],
  // Une mauvaise planche : sa chute, Brindille qui la repêche et la pousse au bord, Plume qui la remonte.
  repeche: [-2.9, 0.7, 5.6, -0.6, -0.7, 1.2],
  train: [-2.0, 3.2, 9.5, 1.0, 0.4, -0.5],
  // La boulangerie (lot I).
  'b-large': [0.15, 1.45, 5.6, 0.05, 1.2, -0.2],
  // Le carrefour (PF3) : Augustin, le poteau, Firmin dans l'eau, le chemin du village, le pont et le chemin de l'est.
  carrefour: [-3.4, 3.9, 11.0, -3.2, 0.3, 0.9],
  // Traverser sur le dos de Firmin : Plume descend la berge jusqu'à lui (chaque rive).
  'dos-ouest': [-1.6, 0.4, 9.4, -4.3, -0.9, 5.0],
  'dos-est': [1.6, 0.4, 9.2, 4.3, -0.9, 4.8],
  // Le carrefour et le bout du pont quand Firmin attend au bord pour porter Plume : on le voit, à côté des boutons.
  'carrefour-dos': [-0.6, 4.0, 15.6, -0.9, -1.95, 1.6],
  'est-dos': [-1.6, 2.6, 11.8, 2.0, -1.45, 2.2],
  // Le même, plus large, quand le chemin de l'est (au bout du pont) se touche aussi.
  'carrefour-est': [-1.2, 4.6, 13.5, -1.2, 0.2, 0.6],
  // Lot J1 : les grosses poutres (Augustin au bout haut, Firmin au bout qui trempe), la lucarne du grenier, la passe
  // (le plan dans l'herbe, les trois étiquettes), le pont des piétons.
  poutres: [-8.6, 1.9, 7.4, -4.9, -0.6, 3.1],
  // Arrivée revue (21/12) : Plume au bord, de dos ; plus loin, la dispute aux poutres ; le moulin et sa lucarne.
  // Le sentier des grottes (lot CR7) : le panneau, le moulin à droite, la colline où le sentier monte.
  grottes: [-10.8, 2.6, 6.2, -11.0, 0.9, -5.0],
  // (22/12 : tournée un peu vers l'aval, pour qu'on voie aussi les balançoires de la liane)
  appels: [-12.6, 3.3, 5.3, -6.05, 1.15, 0.8],
  // La dispute (22/12) : les deux voisins de profil, face à face ; puis Plume qui la commente, eux derrière elle ; de près.
  querelle: [-9.5, 1.15, 3.5, -6.7, 0.5, 3.3],
  'querelle-augustin': [-9.1, 1.05, 3.6, -6.7, 0.52, 3.0],
  'querelle-firmin': [-9.1, 1.05, 3.1, -6.7, 0.52, 3.6],
  commente: [-10.2, 1.25, 4.4, -7.65, 0.5, 2.35],
  'dispute-pres': [-9.2, 1.3, 5.5, -7.35, 0.42, 3.1],
  lili: [-6.5, 1.3, 3.0, -8.1, 0.5, 0.9],
  lucarne: [-6.0, 2.4, 1.6, -7.0, 2.95, -3.0],
  passe: [-8.4, 2.1, 6.2, -5.8, 0.2, 3.1],
  // Le gros rocher derrière le moulin, vu du sentier des grottes.
  rocher: [-11.35, 1.75, -2.9, -9.15, 0.55, -6.9],
  pietons: [-3.6, 1.9, 4.6, -0.6, 0.2, 0.8],
  // Le chantier à trois (23/12) : tous les morceaux qui attendent, et l'ouvrage derrière eux.
  trois: [-0.2, 3.0, 9.4, -0.1, -0.85, 2.1],
  'h-trois': [-1.6, 3.4, 6.9, -1.0, -0.55, -0.4],
  // Le grenier (son repère : origine au milieu du plancher, on regarde vers -z).
  'g-large': [0.5, 1.12, 2.0, -0.35, 0.35, -0.8],
  'g-table': [0.85, 0.95, 0.6, -0.1, 0.25, -0.3],
  'g-morceaux': [-0.1, 1.08, 1.6, 0.0, 0.0, -0.25],
  'g-cadre': [-0.05, 1.25, 0.45, -0.05, 0.3, -0.27],
}
const voir = (nom: string, duree = 1.4) => cam.aller(VUES[nom], duree / VITE, { brute: true })
R.camera.fov = 45
R.camera.updateProjectionMatrix()
ambiance('riviere.rive-ouest')
cam.poser(VUES.arrivee)
/** Changer de lieu dans le noir : les groupes, la lumière, qui vient avec Plume, la vue. */
async function changerDeLieu(cle: Cle, vue: string, plumeEn: [number, number, number], titres: string[] = [], avec: [string, number, number, number][] = []): Promise<void> {
  await fondu(1)
  for (const t of titres) await intertitre(t)
  ambiance(cle)
  const [x, z, l] = plumeEn
  amener('plume', cle, auSol(x, z), l)
  for (const [id, ax, az, al] of avec) amener(id, cle, auSol(ax, az), al)
  cam.poser(VUES[vue])
  if (cle === 'riviere.hutte') { voirBarrage(); voirPasserelle() }
  etatDuPont()
  await fondu(0)
}

// ─── Ce qui se touche ────────────────────────────────────────────────────────────────────────────
const nav = new Navigation()
R.monde.add(nav.groupe)
let touche: ((t: Touchable) => void) | null = null
let pret = false
function attendreToucher(touchables: Touchable[]): Promise<Touchable> {
  const decl: DeclLieu = { lieu: ici, titre: 'Le pont du moulin', vue: VUES.large, plume: [0, 0, 0], touchables }
  nav.montrer(decl, new Set(touchables.map((t) => t.vers)), LIEUX[ici].objet)
  pret = true
  return new Promise((r) => (touche = (t) => { nav.cacher(); pret = false; touche = null; r(t) }))
}

// ─── Lire de près pour choisir (lot CR1, 22/12) : les planches, les fagots, les piquets du chantier, les étiquettes ───
const pres = new ChoixDePres(cam)
nav.reperes.caches = () => pres.ouvert
/** L'écrit que porte un objet du lieu. */
const ecritDe = (o: Object3D, texte?: string): Mesh => {
  let m: Mesh | null = null
  o.traverse((x) => { if (x.userData.ecrit && (texte === undefined || x.userData.ecrit.texte === texte)) m ??= x as Mesh })
  if (!m) throw new Error(`rien d'écrit sur « ${o.name} »`)
  return m
}
interface AChoisir { vers: string; objet: string; plaque: Mesh }
/**
 * L'enfant lit des mots de près et en touche un. On s'approche tout de suite (il ne cherche pas quoi faire) ;
 * « ◀ Revenir » montre le lieu (la vue `large`, où les farces se touchent aussi) ; toucher l'un des écrits rapproche.
 */
async function choisirDePres(l: AChoisir[], large: string, avec: Object3D[] = []): Promise<string> {
  for (;;) {
    void pres.ouvrir(l.map((x) => ({ id: x.vers, plaque: x.plaque })), {
      cacher: [...gens.values()].filter((g) => ICI(g.b)).map((g) => g.b.racine), avec, duree: 1.2 / VITE,
      marges: { gauche: relire.hidden ? 24 : relire.offsetWidth + 24, droite: 150 },
      revenir: () => touche?.({ vers: 'revenir' }),
    })
    const t = await attendreToucher(l.map((x) => ({ vers: x.vers, objets: [x.objet] })))
    pres.fermer()
    if (t.vers !== 'revenir') return t.vers
    noter('« Revenir » : le lieu entier')
    void voir(large, 1.2)
    await attendreToucher([{ vers: 'lire:de-pres', objets: l.map((x) => x.objet) }])
  }
}

// ─── Lire de près (la notice, la liste des fagots, le vieux plan) ─────────────────────────────────────
const lecture = new Lecture(cam, { boite: $('#lecture-pres'), texte: $('#ecrit') })
let aLu: (() => void) | null = null
let enLecture = ''
/** `rappel` : ce que Plume dit de temps en temps, pendant qu'on choisit, à qui ne pense pas à relire. */
interface Ecrit { objet: Objet; nom: string; texte: string; style: Style; titre: string; rappel?: { qui: string; texte: string }; /** Lu sur le papier lui-même : sans la fiche qui le recopie (elle cacherait une ligne). */ surLePapier?: boolean }
const texteDe = (defi: string) => (textToShow(H, etat, defi, VERSION) ?? textToShow(H, etat, defi, 'P3'))?.texte ?? ''
const NOTICE: Ecrit = { objet: M('poteau'), nom: 'notice', texte: texteDe('notice-du-pont'), style: { matiere: 'papier', ecriture: 'imprimerie' }, titre: '📜 La notice', rappel: RAPPELS_DU_PONT.notice }
const LISTE: Ecrit = { objet: HM('liste'), nom: 'notice', texte: texteDe('liste-des-fagots'), style: { matiere: 'papier', ecriture: 'attachee' }, titre: '📜 La liste', rappel: RAPPELS_DU_PONT.liste }
const PLAN = (o: Objet): Ecrit => ({ objet: o, nom: 'texte', texte: texteDe('vieux-plan'), style: { matiere: 'papier', ecriture: 'imprimerie' }, titre: '📜 Le plan' })
ecrire(R.renderer, M('panneau-grottes'), 'sommet', 'Les grottes', { matiere: 'bois', ecriture: 'imprimerie' }, 1)
ecrire(R.renderer, M('panneau-grottes'), 'ferme', 'Le moulin', { matiere: 'bois', ecriture: 'imprimerie' }, 1)
ecrire(R.renderer, NOTICE.objet, NOTICE.nom, NOTICE.texte, NOTICE.style, 7)
ecrire(R.renderer, LISTE.objet, LISTE.nom, LISTE.texte, LISTE.style, 7)
ecrire(R.renderer, M('plan-ouest'), 'texte', PLAN(M('plan-ouest')).texte, PLAN(M('plan-ouest')).style, 5)
// Lot TJ-R : les deux mots, écrits à la main par Augustin et Firmin (les versions de la fiche du défi).
const DEUX_MOTS: Ecrit = { objet: M('deux-mots'), nom: 'notice', texte: texteDe('les-deux-mots'), style: { matiere: 'papier', ecriture: 'attachee' }, titre: '📜 Les deux mots' }
ecrire(R.renderer, DEUX_MOTS.objet, DEUX_MOTS.nom, DEUX_MOTS.texte, DEUX_MOTS.style, 7)
// Sur la souche de la hutte : le plan du barrage de Firmin (voie B), écrit à la main.
const PLAN_BARRAGE: Ecrit = { objet: planHutte, nom: 'texte', texte: texteDe('plan-du-barrage'), style: { matiere: 'papier', ecriture: 'attachee' }, titre: '📜 Le plan du barrage', rappel: RAPPELS_DU_PONT.plan }
ecrire(R.renderer, planHutte, 'texte', PLAN_BARRAGE.texte, PLAN_BARRAGE.style, 5)
// Le chantier à trois : le plan de Firmin (sur la souche de la hutte) et celui d'Augustin (dans l'herbe, près du tas).
const PLAN_DU_CHANTIER = (defi: string): Ecrit => ({ objet: defi === 'petit-barrage' ? planHutte : M('plan-ouest'), nom: 'texte', texte: texteDe(defi), style: { matiere: 'papier', ecriture: 'attachee' }, titre: defi === 'petit-barrage' ? '📜 Le plan de Firmin' : '📜 Le plan d’Augustin', rappel: RAPPEL_DU_CHANTIER, surLePapier: true })
$('#j-ai-lu').onclick = () => { voix.couper(); const f = aLu; aLu = null; f?.() }
$('#lire-ensemble').onclick = () => { voix.couper(); void voix.dire('plume', enLecture, { lireEnsemble: true }) }
async function lireDePres(e: Ecrit): Promise<void> {
  enLecture = e.texte
  document.body.classList.toggle('sur-le-papier', !!e.surLePapier)
  await lecture.approcher(e.objet, e.nom, e.texte, e.style, 1.4 / VITE)
  await new Promise<void>((r) => (aLu = r))
  noter(`l'enfant a lu : ${e.titre}`)
  await lecture.revenir(1.1 / VITE)
}
// Relire quand on veut (la notice pendant les planches, la liste pendant les fagots) : un petit bouton sur l'image.
const relire = document.createElement('button')
relire.id = 'relire'
relire.hidden = true
Object.assign(relire.style, { position: 'fixed', left: 'max(12px, env(safe-area-inset-left))', top: '76px', zIndex: '6', fontSize: '17px' })
document.body.append(relire)
let aRelire: Ecrit | null = null
const papierARelire = new ARelire(relire)
function montrerRelire(e: Ecrit | null): void { papierARelire.lu(); aRelire = e; relire.hidden = !e; if (e) relire.textContent = e.titre }
/** De temps en temps, pendant qu'on choisit : Plume rappelle que le papier se relit, le bouton s'allume. */
function rappelerLePapier(): void {
  const r = aRelire?.rappel
  if (r) papierARelire.image(pret, !occupe() && !voix.parle && !voix.occupee, () => { const d = dire(r.qui, r.texte); voix.libre(d); return d })
}
/** Pendant le radeau, le plan s'ouvre même quand Plume porte un tronc ou la corde : tout s'arrête le temps de lire. */
let surLeChantier = false
let relecture = false
/** Relire le papier : par son bouton, ou en touchant le papier lui-même dans l'image. */
async function relirePapier(): Promise<void> {
  if (relecture || aLu || !aRelire || !(pret || surLeChantier)) return
  relecture = true
  voix.couper()
  papierARelire.lu()
  const t = touche, avant = pret
  touche = null
  pret = false
  const choix = document.querySelector<HTMLElement>('#choix-ecrit')
  if (choix) choix.style.visibility = 'hidden'
  await lireDePres(aRelire)
  if (choix) choix.style.visibility = ''
  relecture = false
  pret = avant
  touche = t
  // Le plan a pu s'ouvrir pendant un mouvement de caméra : on le finit.
  if (surLeChantier) void voirB('chantier', 0.6)
}
relire.onclick = () => void relirePapier()
/** Le papier à relire est-il sous ce rayon ? (de près, on choisit parmi des mots : il est derrière) */
const surLePapier = (r: Raycaster) => !!aRelire && !aLu && !relecture && !pres.ouvert && (pret || surLeChantier) && r.intersectObject(aRelire.objet.racine, true).length > 0

// ─── Les moments des fiches, pas à pas ───────────────────────────────────────────────────────────
let sortir: { t: number } | null = null
let regardPlume: Personnage | null = null
const humeurs = new Map<string, Record<string, number>>([['augustin', { triste: 0.6 }], ['firmin', { content: 0.7 }]])
const fachesTousDeux = () => { for (const id of ['augustin', 'firmin']) humeurs.set(id, { fache: 1 }) }
const jouerTous = (ids: string[], g: string) => { for (const id of ids) void gens.get(id)!.vie.jouer(g) }
/** Ce que montre un pas « temps » : la mise en scène connue de chaque moment du pont, sinon un court temps. */
async function temps(m: Moment, montre: string): Promise<void> {
  noter(`(temps) ${montre}`)
  if (montre.startsWith('Plume arrive en courant')) {
    // Arrivée revue (21/12) : Plume s'arrête au bout du chemin ; la dispute est plus loin, aux poutres.
    void voir('appels', 2.2)
    await sautiller(plume, [auSol(...AU_BOUT_DU_CHEMIN)])
    lacets.set(plume, 1.9)
    void gens.get('plume')!.vie.jouer('sursauter')
    await attendre(1.4)
  } else if (montre.startsWith('Augustin, assis')) {
    void gens.get('augustin')!.vie.jouer('triste')
    await attendre(1.6)
  } else if (montre.startsWith('plus haut sur la rivière')) {
    // PF3 : la caméra quitte Augustin pour la hutte, en amont : le barrage crevé, l'eau qui passe ; Firmin devant chez
    // lui, ses deux aides dans l'eau. PROVISOIRE (cause, ce qu'on voit, rôle des aides) : tout tient dans ce cas.
    await fondu(1)
    ambiance('riviere.hutte')
    amener('firmin', 'riviere.hutte', auSol(-3.4, -0.9), 2.4)
    voirBarrage()
    voirPasserelle()
    cam.poser(VUES['h-large'])
    await fondu(0)
    void voir('h-barrage', 2.6)
    void gens.get('firmin')!.vie.jouer('montrerR')
    await attendre(1.6)
  } else if (montre.startsWith('Firmin sort la tête')) {
    // Il a descendu la rivière à la nage jusqu'au pont : il sort la tête de l'eau, devant Augustin.
    if (ici !== 'riviere.rive-ouest') {
      await fondu(1)
      ambiance('riviere.rive-ouest')
      cam.poser(VUES.dispute)
      await fondu(0)
    }
    amener('firmin', 'riviere.rive-ouest', PLACES.firmin.clone().setY(EAU - 0.9), -2.6, true)
    sortir = { t: 0 }
    await attendre(1.2)
  } else if (montre.startsWith('plus loin, sur la berge')) {
    // Plume reste au bout du chemin ; la caméra va aux deux voisins (22/12 : de loin, on ne voyait pas qui parlait).
    void voir('querelle', 1.4)
    regardPlume = augustin
    await attendre(1.4)
    regardPlume = null
  } else if (montre.startsWith('Plume, au bout du chemin')) {
    void voir('commente', 1.2)
    lacets.set(plume, -0.5)
    void gens.get('plume')!.vie.jouer('hausser')
    await attendre(0.7)
  } else if (montre.startsWith('Lili vient tirer')) {
    // Lili tire Plume par l'aile, vers les grognons. Elle est partie pendant que Lola parlait (Jérémie, 24/12 : le silence
    // était long entre les deux) ; si l'enfant a coupé les répliques, on la voit finir ses derniers pas.
    void voir('lili', 1.2)
    await (liliArrive ?? liliVersPlume([...DEVANT_LES_AUTRES(), auSol(...AU_BAS_DU_PASSAGE)]))
    liliArrive = null
    tourner(plume, B('lili').racine.position)
    void gens.get('lili')!.vie.jouer('pencher')
    await attendre(0.8)
  } else if (montre.startsWith('Plume s’approche du tas de poutres')) {
    // La dispute de près : Plume va aux poutres ; Lili retourne au bord ; les deux voisins lâchent leur poutre.
    const lili = B('lili')
    void sautiller(lili, [auSol(-6.2, 1.1), ...DEVANT_LES_AUTRES().reverse(), new Vector3(PLACES.enfants[2][0], PASSE_Y, PLACES.enfants[2][1])], 0.3).then(() => lacets.set(lili, 0.74))
    void voir('dispute-pres', 1.6)
    await sautiller(plume, [auSol(...PRES_DES_POUTRES)], 0.4)
    tirage = false
    tourner(plume, M('poutres').racine.position)
    tourner(augustin, plume.racine.position); tourner(firmin, plume.racine.position)
    for (const id of ['augustin', 'firmin']) humeurs.delete(id)
    await attendre(0.6)
  } else if (montre.startsWith('de retour au pont')) {
    await fondu(1)
    ambiance('riviere.rive-ouest')
    auxPoutres()
    fachesTousDeux()
    cam.poser(VUES['dispute-pres'])
    await fondu(0)
    await attendre(0.4)
  } else if (montre.startsWith('chacun pose la patte')) {
    tourner(firmin, plume.racine.position)
    tourner(augustin, plume.racine.position)
    for (const id of ['augustin', 'firmin']) humeurs.delete(id)
    jouerTous(['augustin', 'firmin'], 'montrerL')
    await attendre(0.8)
  } else if (montre.startsWith('Plume regarde l’un')) {
    regardPlume = augustin
    await attendre(1.1)
    regardPlume = firmin
    await attendre(1.1)
    regardPlume = null
  } else if (montre.startsWith('Plume s’approche du poteau')) {
    await sautiller(plume, [auSol(-6.25, 1.6)])                 // plus loin du bout du garde-corps : son aile y entrait
    tourner(plume, M('poteau').racine.position)
    await attendre(0.3)
  } else if (m.id === 'pont-repare' && montre.startsWith('Augustin saute')) {
    // De la poutre au passage, d'un seul grand saut : en petits sauts, son pied traversait le bord du passage (sonde, 22/12).
    await sautiller(augustin, [new Vector3(-0.6, 0.07, 0.2)], 0.3)
    await bondir(augustin, new Vector3(-0.3, PASSE_Y, 0.8))
    await sautiller(augustin, [new Vector3(0.2, PASSE_Y, 0.85)], 0.3)
    tourner(augustin, plume.racine.position)
    void gens.get('augustin')!.vie.jouer('joie')
    humeurs.set('augustin', { content: 1 })
    await attendre(1.4)
  } else if (montre.startsWith('Firmin montre fièrement')) {
    // T3 : Firmin, au bout de son barrage, montre son ouvrage.
    void voir('h-barrage', 1.6)
    tourner(firmin, HM('barrage').racine.position)
    void gens.get('firmin')!.vie.jouer('montrerR')
    await attendre(1.6)
    tourner(firmin, plume.racine.position)
  } else if (montre.startsWith('il tend une liste')) {
    // La liste est clouée sur un petit poteau, près du tas de fagots : Firmin la montre, Plume s'en approche.
    tourner(firmin, HM('liste').racine.position)
    void gens.get('firmin')!.vie.jouer('montrerL')
    await sautiller(plume, [...DEVANT_LE_TAS(), auSol(LISTE_EN[0] + 0.55, LISTE_EN[1] + 0.65)])
    tourner(plume, HM('liste').racine.position)
    await attendre(0.4)
  } else if (montre.startsWith('le barrage est fini')) {
    void voir('h-large', 1.6)
    voirBarrage()
    jouerTous(['brindille', 'copeau'], 'queue')
    void gens.get('firmin')!.vie.jouer('joie')
    await attendre(2.0)
  } else if (montre.startsWith('l’eau monte encore')) {
    // L'urgence (pont d'abord, on ne sait rien de la passe) : sur la rive, les grosses poutres bougent, prêtes à repartir ;
    // chez Firmin, la caméra va à l'eau. Plume sursaute.
    void gens.get('plume')!.vie.jouer('sursauter')
    if (ici === 'riviere.rive-ouest') { void voir('poutres', 1.2); bouge = 2.4; await attendre(2.6) }
    else { void voir(ici === 'riviere.hutte' ? 'h-barrage' : 'pont', 1.4); await attendre(1.8) }
  } else if (montre.startsWith('Augustin et ses enfants roulent')) {
    // Voie A : les trois castors boudent dans l'eau, en aval du pont, dos tourné à Plume.
    await castorsBoudent()
  } else if (montre.startsWith('Copeau et Brindille traînent')) {
    // Voie B, le plan : la grosse poutre du vieux pont arrive par l'eau, poussée par les deux aides.
    void voir('h-chantier', 1.6)
    chantier.voir(0)
    chantier.montrer(true)
    await chantier.trainerPoutre()
    void gens.get('copeau')!.vie.jouer('ronger')
    await attendre(0.8)
  } else if (montre.startsWith('Firmin tend le plan du barrage')) {
    tourner(firmin, plume.racine.position)
    void gens.get('firmin')!.vie.jouer('montrerL')
    planHutte.racine.visible = true
    await attendre(0.8)
  } else if (montre.startsWith('les castors posent la passerelle')) {
    // Le barrage fini, les deux aides remontent les autres poutres de la dispute et les hissent dessus (barrage-plan.ts).
    void voir('h-passerelle', 1.6)
    tourner(firmin, new Vector3(0, 0, -2.0))
    await chantier.poserChemin()
    chantier.amarrer(false)
    voirPasserelle(true)
    jouerTous(['brindille', 'copeau'], 'queue')
    void gens.get('plume')!.vie.jouer('sursauter')
    await attendre(1.0)
  } else if (montre.startsWith('au loin, Augustin')) {
    // Le moulin ne se voit pas d'ici : un petit temps, Plume regarde vers l'aval.
    regardPlume = null
    await attendre(0.8)
  } else if (montre.startsWith('la roue du moulin tourne lentement')) {
    void voir('moulin', 1.8)
    void gens.get('augustin')!.vie.jouer('triste')
    humeurs.set('augustin', { triste: 0.7 })
    await attendre(2.6)
  } else if (montre.startsWith('il déroule le vieux plan')) {
    tourner(augustin, new Vector3(...PLACES.plan.slice(0, 1), 0, PLACES.plan[1]))
    void gens.get('augustin')!.vie.jouer('pencher')
    await attendre(0.6)
    M('plan-ouest').racine.visible = true
    await attendre(0.6)
  } else if (montre.startsWith('Firmin, nez collé au papier')) {
    // Tous creusent la passe, au bout ouest du barrage ; l'eau repart.
    void voir('h-barrage', 1.4)
    tourner(firmin, planHutte.racine.position)
    void gens.get('firmin')!.vie.jouer('pencher')
    await attendre(1.0)
    await Promise.all([
      sautiller(augustin, [auSol(-2.95, -1.95)], 0.35),
      sautiller(firmin, [auSol(-3.05, -1.55)], 0.35),
      nager(B('brindille'), new Vector3(-1.75, HU.barrage.niveauAval, -2.05)),
    ])
    tourner(augustin, new Vector3(-1.8, 0, -2.6)); tourner(firmin, new Vector3(-1.8, 0, -2.6))
    for (let k = 0; k < 3; k++) { jouerTous(['augustin', 'firmin'], 'pencher'); void gens.get('brindille')!.vie.jouer('queue'); await attendre(0.8) }
    voirBarrage()
    humeurs.set('augustin', { content: 1 }); humeurs.set('firmin', { content: 1 })
    jouerTous(['augustin', 'firmin', 'plume'], 'joie')
    await attendre(2.0)
  } else if (montre.startsWith('Augustin et les castors reconstruisent')) {
    // T6 : dans le noir, les castors plantent les pieux, Augustin cloue ; la lumière revient sur le pont reconstruit.
    await fondu(1)
    amener('brindille', 'riviere.rive-ouest', new Vector3(-0.9, EAU, 1.9), 2.6, true)
    amener('copeau', 'riviere.rive-ouest', new Vector3(1.1, EAU, 2.05), -2.7, true)
    amener('firmin', 'riviere.rive-ouest', new Vector3(0.3, EAU, 2.4), 3.0, true)
    amener('augustin', 'riviere.rive-ouest', new Vector3(0.0, PASSE_Y, 0.85), 0.2)
    M('casse').racine.visible = false
    M('repare').racine.visible = true
    cam.poser(VUES.pont)
    await fondu(0)
    for (let k = 0; k < 3; k++) { void gens.get('augustin')!.vie.jouer('pencher'); jouerTous(['brindille', 'copeau'], 'queue'); await attendre(0.7) }
    humeurs.set('augustin', { content: 1 }); humeurs.set('firmin', { content: 1 })
  } else if (montre.startsWith('sur la berge, un tas de grosses poutres')) {
    // J1 : chacun court à sa poutre (Augustin au bout haut, sur la berge ; Firmin au bout qui trempe) et tire.
    void voir('poutres', 1.8)
    const ha = bout('augustin', 'bout.haut'), aa = axePoutre('augustin')
    const bf = bout('firmin', 'bout.bas'), af = axePoutre('firmin')
    await Promise.all([sautiller(augustin, [auSol(ha.x - aa.x * 0.4, ha.z - aa.z * 0.4)], 0.35), nager(firmin, new Vector3(bf.x + af.x * 0.35, EAU, bf.z + af.z * 0.35), 2.0)])
    tourner(augustin, ha); tourner(firmin, bf)
    tirage = true
    void gens.get('augustin')!.vie.jouer('pencher')
    await attendre(1.4)
  } else if (montre.startsWith('en haut du moulin, une fenêtre')) {
    // J1 : la lucarne s'ouvre, Lola s'y penche, la lueur violette derrière elle (un appel du récit, pas une réponse).
    // (Revu 21/12 : la dispute continue au loin pendant que Lola appelle.)
    void voir('lucarne', 1.6)
    await attendre(1.0)
    lolaALaLucarne(true)
    await attendre(1.6)
    // La caméra est arrivée à la lucarne, on ne voit plus le passage : Lili en est déjà descendue, elle finit son chemin.
    amener('lili', 'riviere.rive-ouest', auSol(...AU_BAS_DU_PASSAGE), -Math.PI / 2)
    liliArrive = liliVersPlume([])
  } else if (montre.startsWith('sous le toit du moulin, Lola tient')) {
    void voir('g-table', 1.6)
    await sautiller(B('lola'), [auSol(...LOLA_G)], 0.25)
    tourner(B('lola'), plume.racine.position)
    void gens.get('lola')!.vie.jouer('montrerR')
    await attendre(1.4)
  } else if (montre.startsWith('les morceaux du plan sur la table')) {
    void voir('g-morceaux', 1.6)
    await attendre(1.6)
  } else if (montre.startsWith('le vieux plan du moulin, entier')) {
    void voir('g-cadre', 1.4)
    jouerTous(['lola', 'plume'], 'joie')
    await attendre(2.6)
  } else if (montre.startsWith('Plume déroule le vieux plan')) {
    // La passe : Plume vient au tas de poutres, entre Augustin (sur la berge) et Firmin (dans l'eau) ; le plan dans l'herbe.
    void voir('passe', 1.8)
    await sautiller(plume, [auSol(...PLACES.passe)], 0.4)
    tourner(plume, M('poutres').racine.position)
    void gens.get('plume')!.vie.jouer('pencher')
    await attendre(0.5)
    M('plan-ouest').racine.visible = true
    tourner(augustin, plume.racine.position); tourner(firmin, plume.racine.position)
    tirage = false
    await attendre(0.8)
  } else if (montre.startsWith('Augustin et Firmin sont sur la berge')) {
    // TJ-R, le matin après la tempête : les deux voisins côte à côte au tas de poutres (Augustin sur la berge, Firmin
    // dans l'eau, au bout de sa poutre), ils regardent l'eau redescendre. Plus de tirage : ils sont fatigués, calmes.
    const ha = bout('augustin', 'bout.haut'), aa = axePoutre('augustin')
    const bf = bout('firmin', 'bout.bas'), af = axePoutre('firmin')
    amener('augustin', 'riviere.rive-ouest', auSol(ha.x - aa.x * 0.4, ha.z - aa.z * 0.4), 0)
    amener('firmin', 'riviere.rive-ouest', new Vector3(bf.x + af.x * 0.35, EAU, bf.z + af.z * 0.35), 0, true)
    const eau = new Vector3(-4.6, EAU, 3.6)
    tourner(augustin, eau); tourner(firmin, eau)
    humeurs.set('augustin', { triste: 0.3 }); humeurs.set('firmin', { triste: 0.3 })
    void voir('poutres', 1.8)
    await attendre(2.0)
  } else if (montre.startsWith('Augustin et Firmin écrivent chacun un mot')) {
    // Les deux mots : un papier planté près du tas ; chacun y écrit le sien ; Plume vient le lire.
    void voir('passe', 1.6)
    M('deux-mots').racine.visible = true
    const bf = bout('firmin', 'bout.bas'), af = axePoutre('firmin')
    void nager(firmin, new Vector3(bf.x + af.x * 0.35, EAU, bf.z + af.z * 0.35), 1.6)
    tourner(augustin, M('deux-mots').racine.position)
    jouerTous(['augustin', 'firmin'], 'pencher')
    // Plume se tient à droite des trois dessins (qui seront plantés devant le papier) : elle n'en cache aucun.
    await sautiller(plume, [auSol(...PLACES.devantDessins)], 0.4)
    tourner(plume, M('deux-mots').racine.position)
    await attendre(0.6)
  } else await attendre(1.2)
}
/** Plus que des paroles avant que le moteur attende l'enfant ? Elles se disent pendant qu'il a la main (src/la-main.ts). */
const laMain = () => mainApres(H, etat, ctx, (t) => !!DISPUTE[t])
async function derouler(): Promise<void> {
  for (;;) {
    const w = waiting(H, etat, ctx)
    if (!w || w.pas.t === 'choix' || w.pas.t === 'geste') return
    const p = w.pas
    if (p.t === 'dit' && DISPUTE[p.texte]) await direDispute(p.qui as 'augustin' | 'firmin', p.texte, DISPUTE[p.texte])
    else if (p.t === 'dit' && SORTES.some((s) => s.cle === p.cle)) {
      // Le chantier à trois : on nomme une sorte de morceaux, les deux tailles clignotent ensemble.
      const C = CHANTIERS[ici]
      C?.eclairer(SORTES.find((s) => s.cle === p.cle)!.morceaux)
      await Promise.all([dire(p.qui, p.texte), attendre(1.6)])
      C?.eclairer([])
    } else if (p.t === 'dit') { const d = dire(p.qui, p.texte, !!p.consigne); if (laMain()) voix.libre(d); else await d }
    else if (p.t === 'temps') await temps(w.moment, p.montre)
    else if (p.t === 'defi') await lireDePres(CHANTIER_A_TROIS.some((x) => x.defi === p.defi) ? PLAN_DU_CHANTIER(p.defi) : p.defi === 'les-deux-mots' ? DEUX_MOTS : p.defi === 'plan-du-radeau' ? PLAN_RADEAU : p.defi === 'notice-du-pont' ? NOTICE : p.defi === 'liste-des-fagots' ? LISTE : p.defi === 'plan-du-barrage' ? PLAN_BARRAGE : PLAN(ici === 'riviere.hutte' ? planHutte : M('plan-ouest')))
    else if (p.t === 'effets') noter(`(effets) ${w.moment.id}`)
    etat = step(H, etat, ctx)
    etatDuPont()
  }
}
const jouer = (moment: string) => {
  const a = listActions(H, etat, ctx).find((x) => x.type === 'jouer' && x.moment === moment)
  if (!a) throw new Error(`Le moteur ne propose pas « ${moment} »`)
  etat = begin(H, etat, ctx, a)
}
const arriver = async (vers: string) => { etat = begin(H, etat, ctx, { type: 'aller', vers }); noter(`→ ${etat.lieu} (jour ${etat.jour}, ${etat.moment}) : ${etat.enCours?.moment ?? 'rien en cours'}`); await derouler() }

// ─── A : porter et poser une planche ─────────────────────────────────────────────────────────────
const devantPlanche = (o: Objet) => new Vector3(o.position.x, PASSE_Y, 0.98)
/** Le geste qui porte une planche du râtelier à une place du pont (Plume est posée devant elle). */
function porterPlanche(id: string, fente: string): PorterPoser {
  trajets.delete(plume)
  plume.racine.position.copy(devantPlanche(T.objets.get(`planche.${id}`)!))
  plume.racine.rotation.y = 0
  lacets.set(plume, 0)
  T.def.geste = { qui: 'plume', fait: 'porter-poser', objet: `planche.${id}`, main: 'L', dans: 'pont', fente }
  return new PorterPoser(T)
}
async function planche(id: string): Promise<void> {
  // Prendre : le moteur le propose si Plume a les ailes libres (après une mauvaise place, elle « tient » encore la planche
  // que le moteur ne distingue pas des autres : elle en reprend une au râtelier, sans rien lui demander).
  if (!etat.mains.includes('planche')) { jouer('prendre-une-planche'); etat = step(H, etat, ctx, 'prise') }
  const o = T.objets.get(`planche.${id}`)!
  const fente = places.suivant()!
  // Devant la planche, face au râtelier (vers l'aval).
  await sautiller(plume, [new Vector3(o.position.x, PASSE_Y, 0.82), devantPlanche(o)], 0.25)      // par le milieu : son aile entrait dans le garde-corps
  const g = porterPlanche(id, fente)
  noter(`Plume porte la planche de ${NOMS[id]} (${g.choix.sauts} sauts, chute ${g.choix.chute} m)`)
  // Pendant qu'elle porte, Augustin va déjà à la place suivante sur sa poutre (raccourci, 21/12).
  const xFente = pont.emplacement(fente).pos.x
  void sautiller(augustin, [new Vector3(xFente - 0.05, 0.07, 0.12)], 0.25).then(() => tourner(augustin, new Vector3(xFente, 0, 2)))
  await jouerAnim(g)
  // Le moteur juge : la planche apportée, au rang suivant (l'ordre de la notice).
  jouer('poser-une-planche')
  const w = waiting(H, etat, ctx)!
  const issue = issueInOrder(H, etat, w.pas as Geste, id)
  etat = step(H, etat, ctx, issue)
  const o2 = (w.pas as Geste).issues.find((x) => x.id === issue)!
  noter(`touché : la planche de ${NOMS[id]} → le moteur répond « ${issue} »`)
  lacets.set(plume, plume.racine.rotation.y)
  if (o2.aide) {
    // Elle glisse à l'eau. Voie A (trois voies) : Brindille la repêche en cachette et la pousse jusqu'au bord, sous le
    // râtelier ; Plume la remonte. Cadré pour qu'on voie tout (Jérémie, 21/12 : castor invisible, planche qui
    // réapparaissait sans qu'on la voie remonter).
    const brindille = B('brindille')
    void voir('repeche', 1.0)
    const chute = new IssueDouce(o, new Vector3(0, 0, 1), auRatelier.get(id)!, 0.5)
    await jouerAnim({ duree: 1.5, jouer: (t) => chute.jouer(t) })
    const dansLEau = new Vector3(o.position.x, EAU - 0.02, 1.75)
    o.position.copy(dansLEau)
    o.racine.visible = true
    o.racine.updateMatrixWorld(true)
    if (o2.dit) void dire(o2.dit.qui, o2.dit.texte, true)      // une aide : coupée, elle reste écrite
    if (ICI(brindille)) {
      // Brindille nage jusqu'à la planche, plonge le nez dessous et la renvoie d'un coup de queue sur le passage.
      tenirBouder(false)
      noter('Brindille nage jusqu’à la planche')
      await nager(brindille, new Vector3(dansLEau.x + 0.15, EAU, dansLEau.z + 0.35), 1.0)
      tourner(brindille, new Vector3(dansLEau.x, EAU, 0))
      await gens.get('brindille')!.vie.jouer('repecher')
      noter('Brindille renvoie la planche sur le passage')
      void gens.get('brindille')!.vie.jouer('queue')
    } else noter('la planche remonte sur le passage')
    // La planche remonte en arc jusqu'au râtelier (on la voit monter), Plume la rattrape.
    const r = auRatelier.get(id)!
    const de = o.position.clone(), q0 = o.tour.clone()
    void gens.get('plume')!.vie.jouer('sursauter')
    await pendant(1.1, (u) => { const k = lisse(u); o.position.lerpVectors(de, r.pos, k); o.position.y += Math.sin(u * Math.PI) * 1.1; o.tour.slerpQuaternions(q0, r.q, k); o.racine.updateMatrixWorld(true) })
    if (ICI(brindille)) void nager(brindille, BOUDENT.brindille.clone(), 1.4).then(() => castorsDos())
    if (etat.enCours) etat = leave(H, etat, ctx)
  } else {
    places.occupes.add(fente)
    posees.push(id)
    // Augustin, déjà à la place, cloue (toc toc) ; puis un mot sur l'enfant pendant que Plume retourne au râtelier.
    void gens.get('augustin')!.vie.jouer('pencher')
    await attendre(0.35)
    const reste = 5 - posees.length
    const gesteEnfant = { leo: 'expliquer', lola: 'hourra', lili: 'timide', lino: 'rire', lulu: 'applaudir' }[id]
    void gens.get(id)?.vie.jouer(gesteEnfant ?? 'joie')
    const retour = sautiller(plume, [PLACES.plumeAttente], 0.3)
    if (reste > 0) await dire('augustin', reste === 2 ? `${PAROLES_PONT.plusQueDeux} ${PAROLES_PONT.enfants[id]}` : PAROLES_PONT.enfants[id])
    await retour
    lacets.set(plume, Math.PI / 2)
    await derouler()
    return
  }
  await sautiller(plume, [PLACES.plumeAttente], 0.3)
  lacets.set(plume, Math.PI / 2)
  await derouler()
}
/** Voie A : les trois castors boudent dans l'eau, en aval du pont (bras croisés, dos tourné à Plume). */
const BOUDENT = { firmin: new Vector3(-1.4, EAU, 2.9), brindille: new Vector3(0.2, EAU, 3.35), copeau: new Vector3(1.5, EAU, 2.85) }
function tenirBouder(oui: boolean): void { for (const id of ['firmin', 'copeau', 'brindille']) gens.get(id)!.vie.tenir('bouder', oui ? 1 : 0) }
function castorsDos(): void {
  for (const id of ['firmin', 'copeau', 'brindille'] as const) { const b = B(id); lacets.set(b, Math.atan2(b.racine.position.x - plume.racine.position.x, b.racine.position.z - plume.racine.position.z)) }
  tenirBouder(true)
  humeurs.set('firmin', { fache: 0.5 })
}
async function castorsBoudent(): Promise<void> {
  await firminALEau()
  for (const id of ['brindille', 'copeau'] as const) if (!ICI(B(id))) amener(id, 'riviere.rive-ouest', BOUDENT[id].clone().setZ(BOUDENT[id].z + 2.5), Math.PI, true)
  void voir('boudent', 1.6)
  await Promise.all((['firmin', 'brindille', 'copeau'] as const).map((id) => nager(B(id), BOUDENT[id].clone(), 1.6)))
  castorsDos()
  await attendre(1.6)
}
async function solutionA(reprise = false): Promise<void> {
  humeurs.set('augustin', { triste: 0.15 })
  if (!reprise) { jouer('lire-la-notice'); await derouler() }
  // Augustin va sur la poutre, près du trou ; Plume monte sur le passage, devant le râtelier.
  void voir('pont', 2.4)
  void sautiller(augustin, [new Vector3(-6.2, 0, 0.1), new Vector3(-5.4, 0.1, 0.1), new Vector3(-1.8, 0.1, 0.1), PLACES.augustinPoutre], 0.4)
  await sautiller(plume, [auSol(-6.0, 0.86), new Vector3(-5.3, PASSE_Y, 0.72), PLACES.plumeAttente], 0.4)
  lacets.set(plume, Math.PI / 2)
  montrerRelire(NOTICE)
  await dire(PAROLES_PONT.prendre.qui, PAROLES_PONT.prendre.texte, true)
  // T2 : les planches, jusqu'à ce que le pont soit réparé (le moteur le dit).
  while (etat.faits['pont.etat'] !== 'repare') {
    garderIci('A')
    const libres = ORDRE.filter((id) => !posees.includes(id))
    const vers = await choisirDePres(libres.map((id) => ({ vers: `planche:${id}`, objet: `planche.${id}#nom`, plaque: prenoms.get(id)! })), 'ratelier')
    void voir('pont', 1.2)
    await planche(vers.slice(8))
  }
  montrerRelire(null)
  // E6 : les enfants acclament le pont.
  for (const d of PAROLES_PONT.repare) {
    const g = ({ lola: 'hourra', lino: 'rire' } as Record<string, string>)[d.qui]
    if (g) void gens.get(d.qui)?.vie.jouer(g)
    await dire(d.qui, d.texte, true, d.qui === 'augustin' ? 'non' : undefined)
  }
  for (const id of ENFANTS) void gens.get(id)!.vie.jouer('applaudir')
  await traverserLePont()
}
/** Plume traverse le pont réparé ; le petit train passe derrière elle. */
/** Le passage a un garde-corps de chaque côté (z 0,40 et 1,31) : Plume, ailes ouvertes à chaque saut, tient juste entre les
 *  deux (sonde, 22/12 : une aile dedans dès z 0,72 ou 0,98). */
const MILIEU_DU_PASSAGE = () => [new Vector3(-0.3, PASSE_Y, 0.85), new Vector3(2.5, PASSE_Y, 0.85), new Vector3(5.6, PASSE_Y, 0.83), auSol(6.6, 0.95)]
async function traverserLePont(): Promise<void> {
  void voir('traverse', 2.4)
  // Augustin a sauté sur le passage, trop étroit pour deux : il se range sur les rails et la laisse passer, puis y
  // remonte avant le petit train.
  const ici0 = augustin.racine.position.clone()
  const gene = Math.abs(ici0.x) < 2.5 && ici0.z > 0.5
  if (gene) await bondir(augustin, new Vector3(ici0.x, 0.07, 0.12))
  await sautiller(plume, MILIEU_DU_PASSAGE(), 0.4)
  if (gene) { await bondir(augustin, ici0); tourner(augustin, plume.racine.position) }
  monde.train.roule = true
  monde.train.depart = horloge
  if (!params.has('muet')) { jouerSon('sifflet'); monde.train.tchou = () => jouerSon('tchou') }
  void gens.get('plume')!.vie.jouer('joie')
  // Voie A : le petit train passe le pont réparé (il vient de la gare, traverse, file vers la halte de l'est) ; la caméra
  // le suit, les enfants applaudissent.
  if (etat.faits['riviere.voie'] === 'augustin') {
    void voir('train', 2.0)
    await attendre(5)
    jouerTous(ENFANTS.filter((id) => ICI(B(id))), 'applaudir')
    void gens.get('plume')!.vie.jouer('joie')
    await attendre(7)
  } else await attendre(4)
  monde.train.tchou = null
}

// ─── B : les fagots, poussés jusqu'à Firmin ───────────────────────────────────────────────────────
const FAGOTS = (ix.defis.get('liste-des-fagots')!.attendu as { parmi: string[] }).parmi
/** Le tas : six places (trois en bas, deux au-dessus, une en haut), remplies dans l'ordre ; ce qui part fait tomber le reste. */
const TAS = FAGOTS.map((id) => HM(`fagot.${id}`).position.clone())
const tas: string[] = [...FAGOTS]
const fagotsPartis = new Set<string>()
const glisses = new Map<Objet, { de: Vector3; a: Vector3; t: number; d: number; tenir?: () => void }>()
function tasser(): Promise<void> {
  const fins: Promise<void>[] = []
  tas.forEach((id, k) => {
    const o = HM(`fagot.${id}`)
    if (o.position.distanceTo(TAS[k]) > 0.005) fins.push(new Promise((tenir) => glisses.set(o, { de: o.position.clone(), a: TAS[k].clone(), t: 0, d: 0.5, tenir })))
  })
  return Promise.all(fins).then(() => undefined)
}
/** Le fagot poussé : il suit le chemin, toujours à `avance` devant Plume (le geste de pousser, propre à la scène). */
let pousse: { o: Objet; chemin: Vector3[]; long: number[]; avance: number } | null = null
function cheminSol(pts: [number, number][]): Vector3[] {
  const j = jalonner(pts.map(([x, z]) => new Vector3(x, 0, z)), 0.08)
  return j.map((p) => p.setY(sol(p.x, p.z)))
}
function surChemin(ch: Vector3[], long: number[], s: number): { p: Vector3; dir: Vector3 } {
  let i = 1
  while (i < ch.length - 1 && long[i] < s) i++
  const u = Math.max(0, Math.min(1, (s - long[i - 1]) / Math.max(1e-6, long[i] - long[i - 1])))
  return { p: ch[i - 1].clone().lerp(ch[i], u), dir: ch[i].clone().sub(ch[i - 1]).normalize() }
}
const FIRMIN_H = new Vector3(-3.15, 0, -1.75)
async function fagot(id: string): Promise<void> {
  const o = HM(`fagot.${id}`)
  const x0 = o.position.x
  // Plume vient devant le tas, tire le fagot hors du tas (les autres tombent à sa place), puis le pousse vers Firmin.
  void voir('h-fagots', 1.0)
  // Toujours AUTOUR du tas (il va de x -4,9 à -4,03 et de z -0,39 à 0,69), par le côté de l'eau : tout droit, Plume et son
  // fagot passaient au travers (Jérémie, 22/12).
  await sautiller(plume, [auSol(-3.45, 1.3), auSol(x0 + 0.1, 1.65)], 0.3)
  tourner(plume, new Vector3(x0, 0, 0))
  void gens.get('plume')!.vie.jouer('pencher')
  tas.splice(tas.indexOf(id), 1)
  await new Promise<void>((tenir) => glisses.set(o, { de: o.position.clone(), a: auSol(x0, 0.85), t: 0, d: 0.7, tenir }))
  void tasser()
  const ch = cheminSol([[x0, 0.85], [-4.05, 1.05], [-3.5, 0.6], [-3.5, -0.95]])
  const long = [0]
  for (let k = 1; k < ch.length; k++) long.push(long[k - 1] + ch[k].distanceTo(ch[k - 1]))
  pousse = { o, chemin: ch, long, avance: 1.0 }
  void voir('h-barrage', 2.2)
  const derriere = cheminSol([[x0 + 0.1, 1.65], [-3.9, 1.65], [-3.45, 1.3], [-3.45, 0.05]])
  await sautiller(plume, derriere.filter((_, k) => k % 3 === 0).concat(derriere.at(-1)!), 0.3)
  pousse = null
  lacets.set(plume, Math.PI)
  tourner(firmin, o.position)
  // Le moteur juge le bois apporté.
  jouer('poser-un-fagot')
  const w = waiting(H, etat, ctx)!
  const issue = id.replace(/-\d+$/, '')
  etat = step(H, etat, ctx, issue)
  const o2 = (w.pas as Geste).issues.find((x) => x.id === issue)!
  noter(`touché : le fagot « ${id} » → le moteur répond « ${issue} »`)
  if (o2.aide) {
    if (o2.dit) await dire(o2.dit.qui, o2.dit.texte, true, 'non')
    if (etat.enCours) etat = leave(H, etat, ctx)
    // Firmin le repose sur le tas (le fagot y retourne en haut).
    tas.push(id)
    void sautiller(plume, [auSol(-3.45, 1.3)], 0.3)
    await attendre(0.3)
    o.racine.rotation.y = 0
    o.racine.userData.s = 0
    await new Promise<void>((tenir) => glisses.set(o, { de: o.position.clone(), a: TAS[tas.length - 1].clone(), t: 0, d: 1.1, tenir }))
  } else {
    // Copeau le tire jusqu'au tas du chantier, sur la berge près de Firmin (le barrage se monte ensuite, d'après le plan).
    fagotsPartis.add(id)
    void gens.get('firmin')!.vie.jouer('joie')
    const [tx, tz, ty] = TAS_CHANTIER[saulesApportes.length]
    saulesApportes.push(o)
    o.racine.rotation.y = 0
    o.racine.userData.s = 0
    await new Promise<void>((tenir) => glisses.set(o, { de: o.position.clone(), a: auSol(tx, tz).add(new Vector3(0, ty, 0)), t: 0, d: 1.0, tenir }))
    await attendre(0.4)
    await derouler()
  }
  if (!etat.faits.passerelle) { await sautiller(plume, [auSol(-3.4, 0.6)], 0.3); tourner(plume, FIRMIN_H) }
}
/** Ce que Firmin a déjà nommé : une place ratée ne le fait pas répéter. */
const nommes = new Set<ElementBarrage>()
/** Un élément du barrage : les castors l'apportent devant les piquets ; l'enfant touche une place ; le moteur juge. */
async function monter(e: ElementBarrage): Promise<void> {
  void voir('h-chantier', 1.2)
  // Firmin le nomme pendant qu'il arrive, avant que l'enfant ait la main.
  const nommer = async () => { if (nommes.has(e)) return; nommes.add(e); await attendre(0.8); await dire(PAROLES_BARRAGE[e].qui, PAROLES_BARRAGE[e].texte, false, 'diriger') }
  await Promise.all([chantier.apporter(e), nommer()])
  tourner(plume, new Vector3(0, 0, -1.5))
  await attendre(0.8)                    // on voit d'abord ce que les castors apportent
  const cases = new Map((ix.elements.get('chantier-du-barrage')?.cases ?? []).map((c) => [c.id, c.etiquette ?? c.id]))
  const vers = await choisirDePres(CHANTIER.PLACES.map((p) => ({ vers: `place:${p}`, objet: `chantier#place.${p}`, plaque: ecritDe(HM('chantier').racine, cases.get(p)) })), 'h-chantier')
  void voir('h-chantier', 0.8)
  const place = vers.slice(6) as PlaceChantier
  jouer(`monter.${e}`)
  const w = waiting(H, etat, ctx)!
  const issue = issueAt(H, w.pas as Geste, place)
  const o2 = (w.pas as Geste).issues.find((x) => x.id === issue)!
  noter(`touché : ${e} → ${place} ; le moteur répond « ${issue} »`)
  etat = step(H, etat, ctx, issue)
  await chantier.poser(e, place, !o2.aide)
  if (o2.aide) {
    if (o2.dit) await dire(o2.dit.qui, o2.dit.texte, true, 'non')
    if (etat.enCours) etat = leave(H, etat, ctx)
  } else {
    void gens.get('firmin')!.vie.jouer('oui')
    await derouler()
  }
}
/** De la berge ouest à l'autre bout du barrage : derrière Firmin, sur l'ancrage de branches, puis sur les poutres. */
const SUR_LE_BARRAGE: [number, number][] = [[-3.85, -0.6], [-3.95, -2.1], [-3.62, -2.6]]
/** Un point du chemin de poutres (la hauteur prise sur une poutre : le milieu tombe dans le joint entre les deux). */
const surLesPoutres = (x: number) => new Vector3(x, HU.sol(x, -2.5), -2.6)
async function solutionB(): Promise<void> {
  await changerDeLieu('riviere.hutte', 'h-large', [-3.9, 2.4, Math.PI], [], [['firmin', FIRMIN_H.x, FIRMIN_H.z, 0.6]])
  firmin.racine.visible = true
  await sautiller(plume, [auSol(-3.7, 1.3), auSol(-3.4, 0.6)], 0.35)
  tourner(plume, FIRMIN_H)
  // (Une partie reprise ici : Firmin a déjà parlé, des fagots ou des couches sont posés.)
  if (etat.lieu !== 'riviere.hutte') passer('riviere.hutte')
  if (!joue('chez-firmin')) { jouer('chez-firmin'); await derouler() }
  montrerRelire(LISTE)
  await sautiller(plume, [...DEVANT_LE_TAS().reverse(), auSol(-3.4, 0.6)], 0.3)
  tourner(plume, FIRMIN_H)
  // T3 : les fagots, tant que le moteur en demande (trois saules).
  while (propose('poser-un-fagot')) {
    garderIci('B')
    const vers = await choisirDePres(tas.map((id) => ({ vers: `fagot:${id}`, objet: `fagot.${id}#nom`, plaque: ecritDe(HM(`fagot.${id}`).racine) })), 'h-fagots')
    await fagot(vers.slice(6))
  }
  // Les trois saules sont au tas du chantier : on touche le chantier, Firmin tend son plan (lu de près).
  if (!joue('le-plan-du-barrage')) {
    garderIci('B')
    void voir('h-chantier', 1.4)
    await attendreToucher([{ vers: 'jouer:le-plan-du-barrage', objets: ['chantier'] }])
    jouer('le-plan-du-barrage')
    await derouler()
  }
  montrerRelire(PLAN_BARRAGE)
  // Monter le barrage d'après le plan : un élément à la fois (le moteur dit lequel), jusqu'à la passerelle.
  while (!etat.faits.passerelle) {
    garderIci('B')
    const m = ELEMENTS.find((x) => propose(`monter.${x}`))
    if (!m) throw new Error('le moteur ne propose aucun élément du barrage')
    await monter(m)
  }
  montrerRelire(null)
  // La passerelle est là : on la touche pour passer de l'autre côté.
  garderIci('B')
  void voir('h-passerelle', 1.4)
  await attendreToucher([{ vers: 'passerelle', objets: ['passerelle'], repere: true }])
  await sautiller(plume, SUR_LE_BARRAGE.map(([x, z]) => auSol(x, z)), 0.35)
  void voir('h-traverse', 1.8)
  await sautiller(plume, [surLesPoutres(-2.75), surLesPoutres(3.4), auSol(3.72, -2.57), auSol(...HUTTE_EST)], 0.35)
  void gens.get('plume')!.vie.jouer('joie')
  // Le moteur : la rive est, par la passerelle (la sortie de la rive ouest « par le pont », franchissable).
  passer('riviere.rive-ouest')
  await arriver('riviere.rive-est')
  await attendre(1.6)
}

// ─── Le village (le soir, la nuit, la boulangerie le lendemain), le plan d'Augustin (T4), la réconciliation (T5) ────
/** Le chemin du village : la journée s'achève ; Plume dort au village ; le lendemain matin elle passe devant la
 * boulangerie (Rosalie, sans farine si le moulin ralentit), puis revient au pont. */
async function auVillage(): Promise<void> {
  while (etat.moment !== 'soir') etat = play(H, etat, ctx, { type: 'attendre', jusqua: etat.moment === 'matin' ? 'apres-midi' : 'soir' })
  // TJ-R : après la halte, le soir, Margot annonce la tempête et le moteur ramène Plume à la poste (la nuit commence) :
  // cette page ne montre pas la nuit ; elle finit là, au lieu de dormir par-dessus la tempête.
  if (etat.faits['tempete.commencee'] && !etat.faits['tempete.passee']) return nuitDeTempete()
  passer(...(etat.lieu === 'riviere.rive-ouest' ? [] : ['riviere.rive-ouest']), 'village.place')
  etat = play(H, etat, ctx, { type: 'dormir' })
  noter(`(nuit) jour ${etat.jour}, ${etat.moment} ; roue : ${monde.roue}`)
  await changerDeLieu('village.boulangerie', 'b-large', [-1.4, 1.6, 0.6], ['Le soir, Plume rentre au village.', 'Le lendemain matin…'])
  B('rosalie').racine.visible = true
  await sautiller(plume, [auSol(-0.4, 0.95)], 0.35)
  tourner(plume, B('rosalie').racine.position)
  await arriver('village.boulangerie')
  await attendre(1.2)
  passer('village.place')
  await revenirAuPont(['Plume retourne au pont.'])
}
/** Le soir de la tempête annoncée : la page s'arrête (la nuit se joue à la poste, dans sa page). */
async function nuitDeTempete(): Promise<void> {
  noter(`(soir) tempête annoncée ; Plume rentre à la poste (${etat.lieu})`)
  await fondu(1)
  await intertitre('Le soir, le vent se lève : une tempête arrive !')
  if (ENCHAINE) { souvenirs.retenir(H, DEPART, etat); return signalerFin() }
  $('#fin p').textContent = 'Une tempête arrive ! Plume rentre à la poste.'
  $('#fin').hidden = false
  await new Promise<void>(() => {})
}
/** Les trois étiquettes de la réconciliation : de petits écriteaux de bois, plantés devant la souche, en attachée.
 *  Deuxième usage au lot J1 (la passe, devant le tas de poutres) : le lieu, le premier écriteau, le pas, le regard. */
const ETIQUETTES = ['un-trou', 'une-passe', 'un-mur']
function planterEtiquettes(ou = { groupe: HU.groupe as Group, sol: HU.sol, en: [-5.85, -0.4] as [number, number], pas: [0.4, -0.05] as [number, number], regard: VUES['h-plan'] }): void {
  const mots = (ix.defis.get('vieux-plan')!.attendu as { parmi: string[] }).parmi
  const bois = new MeshStandardMaterial({ color: '#B98A5A', roughness: 0.85 })
  ETIQUETTES.forEach((id, k) => {
    if (!mots.includes(id)) throw new Error(`étiquette inconnue : ${id}`)
    ajouts[`etiquette.${id}`]?.removeFromParent()
    const g = new Group()
    const x = ou.en[0] + k * ou.pas[0], z = ou.en[1] + k * ou.pas[1]
    g.position.set(x, ou.sol(x, z), z)
    const pied = new Mesh(new CylinderGeometry(0.012, 0.014, 0.22, 8), bois)
    pied.position.y = 0.11
    const planchette = new Mesh(new BoxGeometry(0.3, 0.11, 0.016), bois)
    planchette.position.y = 0.26
    const ecrit = plaque(R.renderer, id.replace('-', ' '), POLICES.attachee, 0.27, 0.09, '#2B1A0E', null, 1, undefined, ETIQUETTES.map((x) => x.replace('-', ' ')))
    ecrit.position.set(0, 0.26, 0.0095)
    for (const m of [pied, planchette]) { m.castShadow = true; m.receiveShadow = true }
    g.add(pied, planchette, ecrit)
    g.lookAt(new Vector3(ou.regard[0], g.position.y, ou.regard[2]))
    ou.groupe.add(g)
    ajouts[`etiquette.${id}`] = g
  })
}
// ─── Lot J1 : le grenier (le vieux plan à recoller), puis la passe au tas de poutres ─────────────────────────────
/** Ce que la page fait glisser d'elle-même (un morceau qui vole jusqu'aux ailes de Plume, jusqu'à sa case ; l'issue douce). */
const pistes = new Set<{ f: (t: number) => unknown; d: number; t: number; tenir: () => void }>()
const piste = (d: number, f: (t: number) => unknown) => new Promise<void>((tenir) => pistes.add({ f, d, t: 0, tenir }))
/** Le morceau que Plume tient dans ses ailes (il la suit). */
let tenu: Objet | null = null
/** Pendant qu'on lit les cases de près : la place du morceau tenu, à droite du cadre (points d'écran), devant la caméra. */
const MARGE_TENU = 250
const aCote = () => {
  const c = R.camera
  c.updateMatrixWorld()
  const d = new Vector3(1 - MARGE_TENU / innerWidth, 0.1, 0.5).unproject(c).sub(c.position).normalize()
  return c.position.clone().addScaledVector(d, 0.45)
}
const dansLesAiles = () => { const r = plume.racine; return r.position.clone().add(new Vector3(Math.sin(r.rotation.y) * 0.2, 0.42, Math.cos(r.rotation.y) * 0.2)) }
function envoler(o: Objet, a: Vector3, q: Quaternion, d: number): Promise<void> {
  const de = o.position.clone(), q0 = o.tour.clone()
  return piste(d, (t) => { const u = lisse(Math.min(1, t / d)); o.position.lerpVectors(de, a, u); o.position.y += Math.sin(u * Math.PI) * 0.08; o.tour.slerpQuaternions(q0, q, u) })
}
const recolles = new Set<string>()
const FACE = new Quaternion(), HAUT = new Vector3(0, 1, 0)
// Relances (validées par Jérémie le 22/12) : si rien n'est touché, Lola puis Plume relancent, sans rien désigner (ni
// lueur, ni doigt). Deux au plus par attente ; tout toucher (une farce comprise) remet le compte à zéro ; jamais sur
// une parole.
const RELANCES_MORCEAUX: Relance[] = [
  { apres: 10, dire: () => dire('lola', 'Regarde tous ces bouts de papier par terre !', true) },
  { apres: 15, dire: () => dire('plume', 'Je ramasse un bout de papier, et je cherche son autre moitié.', true) },
]
const RELANCES_CASE: Relance[] = [{ apres: 10, dire: () => dire('lola', 'Sur quel début de mot il va ?', true) }]
/** Attend un toucher ; tant qu'il ne vient pas, dit les relances (src/relance.ts), chacune après son délai de silence. */
function attendreToucherRelance(touchables: Touchable[], relances: Relance[]): Promise<Touchable> {
  const attente = attendreToucher(touchables)
  relancer(attente, relances, occupe)
  return attente
}
/** Où Plume se tient pendant le puzzle : au bout de la table, côté droit (elle ne cache ni le cadre ni les morceaux). */
const PLUME_G: [number, number] = [0.99, -0.15]
/** Le grenier est étroit : ses chemins autour de la table sont posés un par un, mesurés contre la table, le toit et le
 *  bric-à-brac (sonde, 22/12). De sa place : le couloir du bout de la table, puis devant, puis là où elle ramasse. */
const COULOIR_G: [number, number][] = [[1.0, 0.27], [0.78, 0.62]]
const CHEMINS_G: Record<string, [number, number][]> = {
  trappe: [...COULOIR_G, GR.trappe.en],
  'morceau.1': [...COULOIR_G, [-0.6, 0.6], [-0.68, 0.51]],
  'morceau.2': [],
  'morceau.3': [...COULOIR_G, [0.1, 0.6]],
  'morceau.4': [COULOIR_G[0], [0.82, 0.49]],
  'morceau.5': [...COULOIR_G, [-0.3, 0.62]],
  'morceau.6': [COULOIR_G[0], [0.83, 0.41]],
}
async function allerG(ou: string): Promise<void> { if (CHEMINS_G[ou].length) await sautiller(plume, CHEMINS_G[ou].map((c) => auSol(...c)), 0.3) }
/** Revenir à sa place, par le même chemin à l'envers. */
async function revenirG(ou: string): Promise<void> {
  if (CHEMINS_G[ou].length) await sautiller(plume, [...CHEMINS_G[ou].slice(0, -1).reverse(), PLUME_G].map((c) => auSol(...c)), 0.3)
  lacets.set(plume, -Math.PI / 2)
}
/** Où Lola se tient : derrière la table, face à Plume (elle a posé l'enveloppe ; elle regarde). */
const LOLA_G: [number, number] = [-0.3, -0.82]
/** Le mot entier, tel que Plume le lit (« ri » + « viere » → « rivière »). Proposé, à relire en jeu. */
const MOT_ENTIER: Record<string, string> = { riviere: 'rivière' }
const motEntier = (debut: string, fin: string) => MOT_ENTIER[debut + fin] ?? debut + fin
/** Un morceau : Plume va le ramasser par terre, revient devant la table ; on touche la case où il va ; le moteur juge. */
async function recoller(fin: string): Promise<void> {
  const o = GR.morceau(fin)
  const d = GR.parTerre(fin).pos
  await allerG(o.id)
  tourner(plume, d)
  void gens.get('plume')!.vie.jouer('pencher')
  await attendre(0.5)
  await envoler(o, dansLesAiles(), o.tour.clone(), 0.5)
  tenu = o
  await revenirG(o.id)
  // Les débuts de mots se lisent de près (lot CR1) ; le morceau tenu vient à côté du cadre, dans la marge de droite.
  const libres = PAIRES.filter(([f]) => !recolles.has(f)).map(([, debut]) => debut)
  void pres.ouvrir(libres.map((debut) => ({ id: `case:${debut}`, plaque: DEBUTS.get(debut)! })), {
    cacher: [plume.racine, B('lola').racine], avec: [GR.cadre.racine], duree: 1.2 / VITE, marges: { droite: MARGE_TENU },
  })
  const t = await attendreToucherRelance(libres.map((debut) => ({ vers: `case:${debut}`, zones: [GR.zoneCase(debut)] })), RELANCES_CASE)
  const debut = t.vers.slice(5)
  tenu = null
  pres.fermer()
  void voir('g-cadre', 0.8)
  const c = GR.dansLaCase(debut)
  await envoler(o, c.pos, c.q, 0.7)
  // Le moteur juge : la fin de mot apportée, contre le début de la case visée.
  jouer(`recoller.${fin}`)
  const w = waiting(H, etat, ctx)!
  const issue = issueAt(H, w.pas as Geste, debut)
  etat = step(H, etat, ctx, issue)
  const o2 = (w.pas as Geste).issues.find((x) => x.id === issue)!
  noter(`touché : « ${fin} » sur « ${debut} » → le moteur répond « ${issue} »`)
  if (o2.aide) {
    // Ça ne fait pas un mot : le morceau glisse de la table, tombe doucement et revient où il était, par terre.
    const doux = new IssueDouce(o, new Vector3(0, 0, 1), GR.parTerre(fin), 0.28)
    await piste(doux.duree, (u) => doux.jouer(u))
    if (o2.dit) await dire(o2.dit.qui, o2.dit.texte, true, 'hausser')
    if (etat.enCours) etat = leave(H, etat, ctx)
  } else {
    recolles.add(fin)
    void gens.get('lola')!.vie.jouer('hourra')
    // Proposé (J1), à relire en jeu : Plume lit le mot recollé.
    await dire('plume', motEntier(debut, fin) + ' !')
    await derouler()
  }
}
/** Le grenier : Plume entre par la porte du moulin et monte ; Lola la rejoint ; la première fois, l'enveloppe ; puis
 *  les morceaux, jusqu'au plan entier ou jusqu'à ce qu'on redescende par la trappe (rien n'est perdu). */
async function auGrenier(): Promise<void> {
  const seuil = placeMoulin('seuil')
  void voir('lucarne', 1.6)
  await sautiller(plume, [auSol(seuil.p.x, seuil.p.z)], 0.4)
  const L = GR.places.lola
  await changerDeLieu('riviere.grenier', 'g-large', [GR.trappe.en[0], GR.trappe.en[1], Math.PI], [], [['lola', L.en[0], L.en[1], L.lacet]])
  await revenirG('trappe')
  if (etat.lieu !== 'riviere.grenier') await arriver('riviere.grenier')
  if (!joue('au-grenier')) { jouer('au-grenier'); await derouler() }
  else if (B('lola').racine.position.distanceTo(auSol(...LOLA_G)) > 0.1) await sautiller(B('lola'), [auSol(...LOLA_G)], 0.25)
  while (!joue('plan-recolle')) {
    garderIci('grenier')
    void voir('g-morceaux', 1.2)
    const t = await attendreToucherRelance([
      ...PAIRES.filter(([f]) => !recolles.has(f)).map(([f]) => ({ vers: `morceau:${f}`, objets: [`morceau.${f}`] })),
      { vers: 'aller:riviere.rive-ouest', zones: [GR.trappe.zone] },
    ], RELANCES_MORCEAUX)
    if (t.vers.startsWith('aller:')) break
    await recoller(t.vers.slice(8))
  }
  // Redescendre : devant la porte du moulin. Lola retourne à la lucarne si le plan n'est pas fini.
  if (etat.enCours) etat = leave(H, etat, ctx)
  await allerG('trappe')
  await changerDeLieu('riviere.rive-ouest', 'carrefour', [seuil.p.x, seuil.p.z, seuil.lacet])
  lolaALaLucarne(!joue('plan-recolle'))
  if (joue('plan-recolle')) { void gens.get('lola')!.vie.jouer('hourra'); M('plan-ouest').racine.visible = false }
  await sautiller(plume, [auSol(...CARREFOUR)], 0.4)
}
/** La passe : Plume déroule le vieux plan entre les deux voisins et propose (trois étiquettes) ; le moteur juge. */
async function proposerLaPasse(): Promise<void> {
  // Le plan est posé un peu devant Augustin : à sa place habituelle, son pied était dessus.
  M('plan-ouest').position.set(PLACES.plan[0] + 0.2, hauteur(PLACES.plan[0] + 0.2, PLACES.plan[1] + 0.3) + 0.01, PLACES.plan[1] + 0.3)
  jouer('proposer-la-passe')
  await derouler()
  planterEtiquettes({ groupe: ouest, sol: (x, z) => Math.max(0, hauteur(x, z)), en: [-7.25, 3.95], pas: [0.38, 0.02], regard: [-6.87, 2.1, 9] })   // de face : on les lit de près, sans que l'une cache l'autre
  const plan = PLAN(M('plan-ouest'))
  montrerRelire(plan)
  await lireDePres(plan)
  for (;;) {
    const vers = await choisirDePres(ETIQUETTES.map((id) => ({ vers: `etiquette:${id}`, objet: `etiquette.${id}`, plaque: ecritDe(ajouts[`etiquette.${id}`]) })), 'passe')
    void voir('passe', 0.8)
    const issue = vers.slice(10)
    const w = waiting(H, etat, ctx)!
    const o2 = (w.pas as Geste).issues.find((x) => x.id === issue)!
    etat = step(H, etat, ctx, issue)
    noter(`touché : l'étiquette « ${issue} » → ${o2.aide ? 'aide' : 'juste'}`)
    if (!o2.aide) break
    if (o2.dit) await dire(o2.dit.qui, o2.dit.texte, true, 'non')
  }
  montrerRelire(null)
  for (const id of ETIQUETTES) ajouts[`etiquette.${id}`].visible = id === 'une-passe'
  void gens.get('firmin')!.vie.jouer('joie')
  await derouler()
  for (const id of ETIQUETTES) ajouts[`etiquette.${id}`].visible = false
  await chantierATrois()
}
// ─── Le chantier à trois (Jérémie, 23/12) : le barrage bas, puis le pont des piétons, morceau par morceau ─────────────
/** Les voisins sont d'accord et tout n'est pas construit (une partie reprise au milieu y revient toute seule). */
const chantierEnCours = () => voie() === 'partagee' && etat.faits['pont.etat'] !== 'repare'
const outilsATrois = (TT: { get(id: string): Objet }, eau: () => number, solDe: (x: number, z: number) => number, chef: 'firmin' | 'augustin') => ({
  meuble: (id: string) => TT.get(id), sol: solDe, eau, pendant, nager, tourner,
  fond: (b: Personnage, f: 'nager' | 'pousser') => { const id = b === B('brindille') ? 'brindille' : 'copeau'; if (f === 'pousser') fonds.set(id, f); else fonds.delete(id) },
  hisse: () => { void gens.get('firmin')!.vie.jouer('diriger'); if (chef === 'augustin') void gens.get('augustin')!.vie.jouer('pencher') },
  brindille: B('brindille'), copeau: B('copeau'),
})
const CHANTIERS: Record<string, ChantierATrois> = {
  'riviere.hutte': new ChantierATrois('riviere.hutte', outilsATrois({ get: HM }, () => HU.barrage.niveauAval, HU.sol, 'firmin')),
  'riviere.rive-ouest': new ChantierATrois('riviere.rive-ouest', outilsATrois({ get: M }, () => EAU, hauteur, 'augustin')),
}
/** Où chacun se tient pendant qu'on construit. */
async function auChantier(lieu: Cle): Promise<void> {
  if (lieu === 'riviere.hutte') {
    await changerDeLieu(lieu, 'h-trois', [-4.95, 1.75, 1.9], [], [['firmin', FIRMIN_H.x, FIRMIN_H.z, 0.6], ['augustin', -4.6, -1.0, 1.2]])
    for (const [id, p] of Object.entries(AIDES)) amener(id, lieu, p.clone().setY(HU.barrage.niveauAval), 0, true)
    planHutte.racine.visible = true
    return
  }
  const eau = (x: number, z: number) => new Vector3(x, EAU, z)
  await fondu(1)
  ambiance(lieu)
  amener('brindille', lieu, eau(-2.7, 3.4), 2.6, true)
  amener('copeau', lieu, eau(2.6, 3.4), -2.7, true)
  amener('firmin', lieu, eau(-3.2, 2.0), 2.2, true)
  amener('augustin', lieu, PLACES.augustinPoutre.clone(), 0.1)
  amener('plume', lieu, PLACES.plumeAttente.clone(), 0.3)
  M('plan-ouest').racine.visible = true
  etatDuPont()
  cam.poser(VUES.trois)
  await fondu(0)
}
async function chantierATrois(): Promise<void> {
  for (const id of ['augustin', 'firmin']) humeurs.set(id, { content: 1 })
  for (const P of CHANTIER_A_TROIS) {
    const reste = P.etapes.map((e) => e.bon).filter((id) => !joue(`chantier.${id}`))
    if (!reste.length) continue
    const lieu = P.lieu as Cle, C = CHANTIERS[lieu], vue = lieu === 'riviere.hutte' ? 'h-trois' : 'trois'
    const plan = PLAN_DU_CHANTIER(P.defi)
    // Le même papier porte le nouveau plan, à la place de l'ancien.
    const vieux: Object3D[] = []
    plan.objet.racine.traverse((x) => { if (x.userData.ecrit) vieux.push(x) })
    for (const x of vieux) x.removeFromParent()
    ecrire(R.renderer, plan.objet, plan.nom, plan.texte, plan.style, 5)
    C.disposer(true, P.etapes.map((e) => e.bon).filter((id) => !reste.includes(id)))
    await auChantier(lieu)
    if (etat.lieu !== lieu) passer(lieu)
    // Rien ne se dit du morceau à prendre : le plan le dit, et l'enfant le lit (il se relit quand on veut).
    if (!joue(P.plan)) { jouer(P.plan); await derouler() }
    montrerRelire(plan)
    // Tout s'éclaire une fois, d'un coup : on voit ce qui se touche, pas ce qu'il faut prendre.
    nav.toutEclairer(4)
    while (reste.length) {
      garderIci('rive')
      void voir(vue, 1.0)
      const id = (await attendreToucher(C.restants().map((x) => ({ vers: `piece:${x}`, objets: [`piece.${x}`] })))).vers.slice(6)
      jouer(`chantier.${reste[0]}`)
      const o = (waiting(H, etat, ctx)!.pas as Geste).issues.find((x) => x.id === id)!
      noter(`touché : le morceau « ${id} » → ${o.aide ? 'aide' : 'juste'}`)
      etat = step(H, etat, ctx, id)
      if (o.aide) {
        await C.refuser(id)
        // On renvoie au texte : le bouton du plan s'allume pendant qu'on le dit, et un peu après.
        papierARelire.allumer()
        if (o.dit) await dire(o.dit.qui, o.dit.texte, true, 'non')
        void attendre(3).then(() => papierARelire.eteindre())
        if (etat.enCours) etat = leave(H, etat, ctx)
        continue
      }
      reste.shift()
      if (!reste.length) montrerRelire(null)
      await C.poser(id, () => { etatDuPont(); if (lieu === 'riviere.hutte') voirBarrage() })
      jouerTous(['firmin', 'augustin', 'plume'], 'joie')
      await attendre(0.6)
      await derouler()
    }
    C.disposer(false)
    ;(lieu === 'riviere.hutte' ? planHutte : M('plan-ouest')).racine.visible = false
    await attendre(0.8)
  }
  etatDuPont()
  await traverserLesPietons()
}
/** « Passe la première ! » : Plume traverse le pont des piétons (pas de train : les rails pendent toujours). */
async function traverserLesPietons(): Promise<void> {
  void voir('traverse', 2.4)
  await sautiller(plume, MILIEU_DU_PASSAGE(), 0.4)
  void gens.get('plume')!.vie.jouer('joie')
  jouerTous(ENFANTS.filter((id) => ICI(B(id))), 'applaudir')
  await attendre(2)
}

// ─── Lot TJ-R : le matin après la tempête, sans le vieux plan : les deux mots, trois dessins de barrage ─────────────
const DESSINS = (ix.defis.get('les-deux-mots')!.attendu as { parmi: string[] }).parmi
/** Un dessin de barrage au crayon, sur papier (la réponse est une image : aucun mot). Les trois dans le même style ;
 *  l'eau coule de gauche (amont) à droite. */
function dessiner(id: string): CanvasTexture {
  const c = document.createElement('canvas')
  c.width = 320; c.height = 224
  const g = c.getContext('2d')!
  g.fillStyle = '#F4EBD6'; g.fillRect(0, 0, c.width, c.height)
  g.lineCap = 'round'; g.lineJoin = 'round'
  const eau = (x0: number, x1: number, haut: number) => {
    g.fillStyle = 'rgba(90,150,205,0.55)'; g.fillRect(x0, haut, x1 - x0, 182 - haut)
    g.strokeStyle = '#3E78B0'; g.lineWidth = 3
    for (let y = haut + 12; y < 178; y += 22) { g.beginPath(); for (let x = x0 + 6; x < x1 - 6; x += 4) g.lineTo(x, y + Math.sin(x / 9) * 3); g.stroke() }
  }
  const fleche = (x0: number, x1: number, y: number) => {
    g.strokeStyle = '#2F5F8F'; g.lineWidth = 4; g.beginPath(); g.moveTo(x0, y); g.lineTo(x1, y); g.moveTo(x1 - 12, y - 9); g.lineTo(x1, y); g.lineTo(x1 - 12, y + 9); g.stroke()
  }
  const mur = (x: number, haut: number, trou = false) => {
    g.fillStyle = '#9A6B3F'; g.strokeStyle = '#4A3020'; g.lineWidth = 3
    const parts = trou ? [[haut, 120], [152, 182]] : [[haut, 182]]
    for (const [a, b] of parts) { g.fillRect(x - 14, a, 28, b - a); g.strokeRect(x - 14, a, 28, b - a); for (let y = a + 14; y < b; y += 14) { g.beginPath(); g.moveTo(x - 14, y); g.lineTo(x + 14, y); g.stroke() } }
  }
  if (id === 'grand-barrage') { eau(14, 146, 46); eau(174, 306, 172); mur(160, 34) }
  else if (id === 'pas-de-barrage') { eau(14, 306, 152); fleche(110, 210, 142) }
  else { eau(14, 146, 104); eau(174, 306, 140); eau(146, 174, 124); mur(160, 96, true); fleche(130, 214, 137) }
  g.strokeStyle = '#6B4A2B'; g.lineWidth = 5; g.beginPath(); g.moveTo(14, 184); g.lineTo(306, 184); g.stroke()
  const t = new CanvasTexture(c)
  t.colorSpace = 'srgb'
  t.anisotropy = 4
  return t
}
/** Les trois dessins, sur de petits panneaux de bois plantés devant le tas de poutres (comme les étiquettes de la passe). */
function planterDessins(): void {
  const bois = new MeshStandardMaterial({ color: '#B98A5A', roughness: 0.85 })
  const en: [number, number] = [-7.6, 3.95], pas: [number, number] = [0.52, 0.02]
  DESSINS.forEach((id, k) => {
    ajouts[`dessin.${id}`]?.removeFromParent()
    const g = new Group()
    const x = en[0] + k * pas[0], z = en[1] + k * pas[1]
    g.position.set(x, Math.max(0, hauteur(x, z)), z)
    const pied = new Mesh(new CylinderGeometry(0.014, 0.016, 0.34, 8), bois)
    pied.position.y = 0.17
    const panneau = new Mesh(new BoxGeometry(0.47, 0.35, 0.016), bois)
    panneau.position.y = 0.48
    const image = new Mesh(new BoxGeometry(0.43, 0.3, 0.002), new MeshStandardMaterial({ map: dessiner(id), roughness: 0.9 }))
    image.position.set(0, 0.48, 0.0095)
    for (const m of [pied, panneau]) { m.castShadow = true; m.receiveShadow = true }
    g.add(pied, panneau, image)
    g.lookAt(new Vector3(VUES.passe[0], g.position.y, VUES.passe[2]))
    ouest.add(g)
    ajouts[`dessin.${id}`] = g
  })
}
/** Sans le vieux plan : Augustin et Firmin écrivent chacun un mot, Plume les lit ; trois dessins ; le moteur juge. */
async function lesDeuxMots(): Promise<void> {
  jouer('les-deux-mots')
  await derouler()
  planterDessins()
  montrerRelire(DEUX_MOTS)
  void voir('passe', 1.2)
  for (;;) {
    const t = await attendreToucher(DESSINS.map((id) => ({ vers: `dessin:${id}`, objets: [`dessin.${id}`] })))
    const issue = t.vers.slice(7)
    const w = waiting(H, etat, ctx)!
    const o2 = (w.pas as Geste).issues.find((x) => x.id === issue)!
    etat = step(H, etat, ctx, issue)
    noter(`touché : le dessin « ${issue} » → ${o2.aide ? 'aide' : 'juste'}`)
    if (!o2.aide) break
    if (o2.dit) await dire(o2.dit.qui, o2.dit.texte, true, 'non')
  }
  montrerRelire(null)
  for (const id of DESSINS) ajouts[`dessin.${id}`].visible = id === 'barrage-bas-avec-passe'
  jouerTous(['firmin', 'augustin'], 'joie')
  await derouler()
  for (const id of DESSINS) ajouts[`dessin.${id}`].visible = false
  M('deux-mots').racine.visible = false
  await chantierATrois()
}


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
  const o = M('chantier'), pl = o.fiche.places![nom]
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
const HAUT_BERGE: Record<string, [number, number, number]> = { plume: [-6.35, 5.3, 1.1], moka: [-5.75, 6.4, 2.6], noisette: [-6.4, 6.35, 2.2] }
const liane = new Liane([B('moka'), plume, B('noisette')], hauteur, niveau)
ouest.add(liane.groupe)
/** Qui est sur quelle balançoire. */
const RANGS: [string, number][] = [['moka', 0], ['plume', 1], ['noisette', 2]]
const enHaut = (id: string) => { const [x, z, l] = HAUT_BERGE[id]; B(id).racine.position.copy(auSol(x, z)); lacets.set(B(id), l) }
for (const id of ECUREUILS) enHaut(id)
/** La caméra suit la glissade. */
let suivreLiane = false
{
  // La balançoire de Plume se touche (comme le bouton).
  const m = new Mesh(new BoxGeometry(0.8, 1.2, 0.6), new MeshStandardMaterial({ visible: false }))
  m.position.copy(liane.siege(1).p).y += 0.65
  ouest.add(m)
  ajouts['balancoire'] = m
}
const PLAN_RADEAU: Ecrit = { objet: M('plan'), nom: 'texte', texte: texteDe('plan-du-radeau').replace(/ (?=\d\. )/g, '\n'), style: { matiere: 'papier', ecriture: 'imprimerie' }, titre: '📜 Le plan des écureuils',
  rappel: { qui: 'plume', texte: 'Si tu ne te souviens plus de l’ordre, touche ici : on peut relire le plan !' } }
ecrire(R.renderer, PLAN_RADEAU.objet, PLAN_RADEAU.nom, PLAN_RADEAU.texte, PLAN_RADEAU.style, 3)          // une ligne par étape, sans coupure
/** La zone du radeau (berge_chantier : radeau), qui suit le radeau : on y garde le doigt pour tenir et pour pousser. */
const zoneRadeau = (() => {
  const z = M('chantier').fiche.zones!.radeau
  const m = new Mesh(new BoxGeometry(z.demi[0] * 2, z.demi[1] * 2, z.demi[2] * 2), new MeshStandardMaterial({ visible: false }))
  m.position.set(...z.centre)
  radeau.groupe.add(m)
  return m
})()
// Le chantier se touche par sa zone radeau (le carrefour de la berge n'en a pas besoin) ; les troncs par eux-mêmes.
ajouts['radeau'] = zoneRadeau
/** Le doigt posé sur l'image, tant qu'il y est. */
let doigtPose: PointerEvent | null = null
/** Le geste « maintenir » en cours (pousser) : le doigt sur le radeau. */
let maintenu: Maintenir | null = null
const rayonRadeau = new Raycaster()
const surRadeau = (x: number, y: number) => {
  const r = canvas.getBoundingClientRect()
  rayonRadeau.setFromCamera(new Vector2((x / r.width) * 2 - 1, -(y / r.height) * 2 + 1), R.camera)
  return rayonRadeau.intersectObject(zoneRadeau, false).length > 0
}
/** Le milieu du radeau à l'écran. */
const ouRadeau = () => { const v = new Vector3().setFromMatrixPosition(zoneRadeau.matrixWorld).project(R.camera); const r = canvas.getBoundingClientRect(); return { x: r.left + ((v.x + 1) / 2) * r.width, y: r.top + ((1 - v.y) / 2) * r.height } }
function maintenir(duree: number, avance: (p: number) => void, dire: () => void): Promise<void> {
  return new Promise((fini) => {
    maintenu = new Maintenir(canvas, { duree, retour: 0, orbite: R.orbit, touche: surRadeau, avance, aide: { ou: ouRadeau, dire }, fini: () => { const m = maintenu; maintenu = null; setTimeout(() => m?.defaire(), 400); fini() } })
    maintenu.armer(true)
    if (doigtPose) maintenu.reprendre(doigtPose)
  })
}
/** Le nœud à la corde : un poteau couché, le bout du tronc du bord (côté rive), la corde vient de l'autre bord. Plume le
 *  fait toute seule (Jérémie, 23/12 : la manœuvre au doigt était « très compliquée à faire et à comprendre »). */
const ETAPES_RADEAU: Etape[] = [{ genre: 'tour' }, { genre: 'tour' }, { genre: 'tirer' }]
let noeud: { corde: Corde; nouer: Nouer } | null = null
function poteauDuRadeau(): Poteau {
  radeau.groupe.updateMatrixWorld(true)
  const M4 = radeau.groupe.matrixWorld
  const p1 = radeau.place(placeDuRang(Number(etat.faits['radeau.troncs'])))
  // le dernier tronc (côté berge), à 0,42 m de son milieu vers la grève (+z local : vers l'aval, du côté d'où l'on regarde)
  const centre = new Vector3(p1.x, p1.y + 0.085, p1.z + 0.42).applyMatrix4(M4)
  return { centre, axe: new Vector3(0, 0, 1).transformDirection(M4).normalize(), rayon: 0.085, bas: -0.06, haut: 0.08 }
}
async function nouerLaCorde(): Promise<void> {
  const P = poteauDuRadeau()
  const p4 = M('chantier').fiche.prises.find((x) => x.nom === 'place.4')!
  const bout = new Vector3(p4.centre[0], p4.centre[1] + 0.17, p4.centre[2] + 0.42).applyMatrix4(radeau.groupe.matrixWorld)
  const corde = new Corde(() => bout.clone(), P, { rayon: 0.012, sol: hauteur(P.centre.x, P.centre.z) + 0.01 })
  ouest.add(corde.mesh)
  noeud = { corde, nouer: new Nouer(corde, ETAPES_RADEAU) }
  void gens.get('plume')!.vie.jouer('pencher')
  for (const e of ETAPES_RADEAU) await noeud.nouer.faire(e.genre === 'tour' ? 0.7 : 0.6)
  noter('le nœud est fait')
  await attendre(0.3)
  corde.mesh.removeFromParent()
  noeud = null
}
/** La corde que Plume a prise : elle la suit, dans ses ailes. */
let cordeTenue = false
let passagers = false
/** Noisette attend près du tas, côté amont, tant qu'on porte les troncs : sa place du chantier est sur le chemin de Plume. */
const PRES_DU_TAS: [number, number] = [-3.75, 9.1]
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
const voirB = (nom: string, duree = 1.4) => cam.aller(BERGE_VUES[nom], duree / VITE, { brute: true })
/** Porter un tronc du tas jusqu'au chantier (geste commun porter-poser), puis le moteur juge. */
async function tronc(k: number): Promise<void> {
  const o = M(`tronc.${k}`)
  const n = Number(etat.faits['radeau.troncs'] ?? 0) + 1
  // devant le tronc, côté aval (entre le tas et le chantier), face à lui
  const devant = new Vector3(o.position.x, 0, o.position.z + 0.42)
  devant.y = hauteur(devant.x, devant.z)
  await sautiller(plume, [...[...PORTER_TRONC].reverse().map(([x, z]) => auSol(x, z)), devant], 0.3)
  trajets.delete(plume)
  plume.racine.position.copy(devant)
  plume.racine.rotation.y = Math.PI
  lacets.set(plume, Math.PI)
  T.def.geste = { qui: 'plume', fait: 'porter-poser', objet: `tronc.${k}`, main: 'L', dans: 'chantier', par: PORTER_TRONC, fente: `place.${placeDuRang(n)}` } as typeof T.def.geste
  const g = new PorterPoser(T)
  noter(`Plume porte le tronc ${k} jusqu'à la place ${n} (${g.choix.sauts} sauts)`)
  // celui du haut descend à la place libre, une fois le tronc en l'air
  const descendre = radeau.prendre(o, n), LEVE = 2.2
  await jouerAnim({ duree: g.duree, jouer: (t) => { g.jouer(t); descendre(Math.min(1, Math.max(0, (t - LEVE) / 0.35))) } })
  lacets.set(plume, plume.racine.rotation.y)
  jouer('poser-un-tronc')
  etat = step(H, etat, ctx, 'pose')
  noter(`le moteur : ${etat.faits['radeau.troncs']} tronc(s) au chantier`)
  radeau.montrer(etatDuRadeau())
  void gens.get(ECUREUILS[n % 2])!.vie.jouer(GESTES_ECUREUILS[ECUREUILS[n % 2]][1])
  await derouler()
}
/** Le dernier tronc posé retourne au tas, d'un bond. */
async function reprendreUnTronc(): Promise<void> {
  jouer('reprendre-un-tronc')
  void gens.get('moka')!.vie.jouer('applaudir')
  const aller = radeau.rendre()
  await jouerAnim({ duree: 1.1, jouer: (t) => aller(Math.min(1, t / 1.1)) })
  etat = step(H, etat, ctx, 'repris')
  radeau.montrer(etatDuRadeau())
  noter(`un tronc rendu : ${etat.faits['radeau.troncs']} au chantier`)
  await derouler()
}
/** Le radeau d'après le moteur. */
function etatDuRadeau(): EtatRadeau {
  radeau.nombre = Number(etat.faits['radeau.troncs'] ?? 0) || TRONCS_DU_RADEAU
  if (etat.faits.radeau === 'au-ponton') return 'au-ponton'
  if (etat.faits['radeau.attache']) return 'attache'
  const n = Number(etat.faits['radeau.troncs'] ?? 0)
  return n ? (`troncs-${Math.min(5, n)}` as EtatRadeau) : 'vide'
}
/** Un grand saut droit jusqu'à un point (monter sur la balançoire). */
const bondir = (b: Personnage, a: Vector3) => new Promise<void>((tenir) => trajets.set(b, { s: new Sautiller([b.racine.position.clone(), a], GRAND, 0, [...gens.values()].find((g) => g.b === b)?.vie), t: 0, tenir }))
/** Une glissade : chacun saute sur sa balançoire, on lâche, et tout le monde finit dans les feuilles. */
async function glissade(premiere: boolean): Promise<void> {
  await Promise.all(RANGS.map(async ([id, i]) => {
    const { p, lacet } = liane.siege(i)
    await attendre(i * 0.2)
    await bondir(B(id), p)
    lacets.set(B(id), lacet)
    lacets.delete(B(id))
    liane.asseoir(i)
  }))
  if (premiere) await dire(PAROLES_LIANE.toupie.qui, PAROLES_LIANE.toupie.texte, true, 'oui')
  else await attendre(0.4)
  humeurs.set('plume', { surpris: 0.7, content: 0.4 })
  for (const id of ECUREUILS) humeurs.set(id, { content: 0.6, surpris: 0.35 })
  suivreLiane = true
  const arrivee = liane.partir()
  noter('la liane : on lâche')
  void attendre(1.6).then(() => { humeurs.set('plume', { content: 0.7 }); return dire(PAROLES_LIANE.vole.qui, PAROLES_LIANE.vole.texte, false, 'oui') })
  await arrivee
  noter(`la liane : dans les feuilles (${liane.toupies} toupie(s))`)
  void gens.get('noisette')!.vie.jouer('hourra')
  await dire(PAROLES_LIANE.arrivee[0].qui, PAROLES_LIANE.arrivee[0].texte, false, 'hourra')
  // Moka sort la tête des feuilles, puis Plume se relève.
  await liane.sortir(0, placeChantier('moka').p)
  lacets.set(B('moka'), 1.8)
  await dire(PAROLES_LIANE.arrivee[1].qui, PAROLES_LIANE.arrivee[1].texte, false, 'rire')
  await liane.sortir(1, auSol(-3.0, 13.15))
  suivreLiane = false
  liane.relever(2)
  for (const id of ['plume', 'noisette']) lacets.set(B(id), 1.75)
  void gens.get('plume')!.vie.jouer('joie')
}
/** Les troncs ne sont pas encore attachés : on peut en mettre ou en enlever. */
const aBatir = () => propose('poser-un-tronc') || propose('reprendre-un-tronc')
/** `reprise` : le radeau est commencé (partie reprise) ; les écureuils sont au chantier, Plume descend, sans la liane. */
async function solutionC(reprise = false): Promise<void> {
  if (reprise) {
    for (const id of ECUREUILS) { const { p, lacet } = placeChantier(id); B(id).racine.position.copy(p); lacets.set(B(id), lacet) }
    if (aBatir()) B('noisette').racine.position.copy(auSol(...PRES_DU_TAS))
    void voirB('chantier', 2.0)
    await sautiller(plume, [...SENTIER_BERGE.map(([x, z]) => auSol(x, z)), auSol(...QUAI_BERGE), placeChantier('plume').p], 0.4)
  } else await descendreALaBerge()
  humeurs.delete('plume')
  lacets.set(plume, placeChantier('plume').lacet)
  for (const id of ECUREUILS) tourner(B(id), plume.racine.position)
  if (propose('berge-aux-saules')) { jouer('berge-aux-saules'); await derouler() }
  montrerRelire(PLAN_RADEAU)
  surLeChantier = true
  await construire()
  surLeChantier = false
  etat = step(H, etat, ctx, 'a-l-eau')
  noter(`le moteur : radeau ${etat.faits.radeau}`)
  radeau.montrer('a-l-eau')
  for (const id of ECUREUILS) void gens.get(id)!.vie.jouer(GESTES_ECUREUILS[id][1])
  void gens.get('plume')!.vie.jouer('joie')
  await derouler()
  montrerRelire(null)
  for (const d of PAROLES_RADEAU.essayer) await dire(d.qui, d.texte, false, GESTES_ECUREUILS[d.qui][0])
  await traverserEnRadeau()
}
/** Le radeau, d'après le plan : tout se touche dès le début, le moteur dit ce qui est juste, et rien ne dit la suite. */
async function construire(): Promise<void> {
  const avecCorde = etat.sacoche.includes('corde')
  M('corde').racine.visible = avecCorde && aBatir()
  M('lianes').racine.visible = !avecCorde          // une seule chose pour attacher : la corde du Capitaine, sinon les lianes
  const chantierLibre = async () => {
    // On ne porte plus de troncs : Noisette revient au bout du chantier.
    void sautiller(B('noisette'), [placeChantier('noisette').p], 0.4).then(() => lacets.set(B('noisette'), placeChantier('noisette').lacet))
    void sautiller(B('moka'), [placeChantier('moka').p], 0.4).then(() => lacets.set(B('moka'), placeChantier('moka').lacet))
    await sautiller(plume, [placeChantier('plume').p], 0.35)
    lacets.set(plume, placeChantier('plume').lacet)
  }
  const libres = () => TRONCS.filter((k) => M(`tronc.${k}`).racine.parent !== radeau.groupe)
  const LE_RADEAU = () => ({ vers: 'radeau', objets: ['radeau', 'chantier', ...TRONCS.filter((k) => !libres().includes(k)).map((k) => `tronc.${k}`)] })
  const LE_PLAN = { vers: 'plan', objets: ['plan'] }
  /** Ce que touche l'enfant ; le plan se relit, et l'on attend encore. */
  const choisir = async (l: Touchable[], boutons: typeof BOUTONS_RADEAU = []): Promise<string> => {
    for (;;) {
      const vers = await attendreGuide([...l, LE_PLAN], [], boutons)
      if (vers !== 'plan') return vers
      await relirePapier()
    }
  }
  void voirB('chantier', 1.2)
  if (!aBatir()) await chantierLibre()
  // Une seule fois : tout ce qui sert, d'un coup et de la même façon (la lumière et les mots, dans le désordre).
  if (aBatir()) {
    const d = avecCorde ? PAROLES_RADEAU.toutCorde : PAROLES_RADEAU.toutLianes
    void sautiller(B('moka'), [auSol(...A_COTE_DU_CHANTIER)], 0.4).then(() => lacets.set(B('moka'), -1.9))
    nav.toutEclairer(4)
    // Deux répliques libres : la seconde attend la première (dans la même promesse, elle s'attendrait elle-même).
    voix.libre(dire(d.qui, d.texte, true, d.qui === 'noisette' ? 'expliquer' : undefined))
    voix.libre(dire(PAROLES_RADEAU.ordre.qui, PAROLES_RADEAU.ordre.texte, true, 'applaudir'))
  }
  let trop = 0, faux = 0, surLeRadeau = false
  const renvoyer = (d: { qui: string; texte: string }) => {
    noter(`trop tôt : on renvoie au plan (« ${d.texte} »)`)
    papierARelire.allumer()
    voix.libre(dire(d.qui, d.texte, true, 'non').finally(() => setTimeout(() => papierARelire.eteindre(), 4000)))
  }
  while (!etat.faits['radeau.attache'] || propose('pousser-le-radeau')) {
    garderIci('C')
    const attache = !!etat.faits['radeau.attache']
    const poses = Number(etat.faits['radeau.troncs'] ?? 0)
    const v = await choisir([...libres().map((k) => ({ vers: `tronc:${k}`, objets: [`tronc.${k}`] })), ...(attache ? [] : [{ vers: 'attache', objets: [avecCorde ? 'corde' : 'lianes'] }]), LE_RADEAU()], surLeRadeau ? BOUTONS_RADEAU : [])
    surLeRadeau = false
    noter(`touché : ${v}`)
    if (v.startsWith('tronc:')) {
      if (propose('poser-un-tronc')) await tronc(Number(v.slice(6)))
      else renvoyer(PAROLES_RADEAU.plein)
    } else if (v === 'reprendre') await reprendreUnTronc()
    else if (v === 'radeau' && !attache && poses) {
      // Des troncs sont posés : en enlever un, ou pousser ? L'enfant le dit par un bouton écrit.
      surLeRadeau = true
    } else if (v === 'attache' && propose(avecCorde ? 'attacher-avec-la-corde' : 'attacher-avec-des-lianes')) {
      await chantierLibre()
      await (avecCorde ? prendreLaCorde() : chercherLesLianes())
      const d = avecCorde ? PAROLES_RADEAU.corde : PAROLES_RADEAU.lianes
      voix.libre(dire(d.qui, d.texte, true, d.qui === 'noisette' ? 'expliquer' : undefined))
      await choisir([LE_RADEAU()])
      await attacher(avecCorde)
    } else if (v === 'radeau' && attache) {
      jouer('pousser-le-radeau')
      await derouler()
      await maintenir(2.6, (p) => radeau.pousser(p), () => void dire(PAROLES_RADEAU.pousser.qui, PAROLES_RADEAU.pousser.texte, true, 'oui'))
      return
    } else if (v === 'attache' && poses && faux++) renvoyer(faux > 2 && !propose('poser-un-tronc') ? PAROLES_RADEAU.plein : PAROLES_RADEAU.compte)
    else renvoyer(PAROLES_RADEAU.tropTot[v === 'attache' && poses ? 0 : trop++ % 2])
  }
}
/** Plume va prendre la corde lovée sur la grève et la rapporte au chantier, dans ses ailes. */
async function prendreLaCorde(): Promise<void> {
  jouer('attacher-avec-la-corde')
  await derouler()
  const o = M('corde').racine.position, chez = placeChantier('plume').p
  const pres = new Vector3(o.x, 0, o.z).lerp(new Vector3(chez.x, 0, chez.z), Math.min(1, 0.4 / Math.hypot(o.x - chez.x, o.z - chez.z)))
  await sautiller(plume, [auSol(pres.x, pres.z)], 0.4)
  tourner(plume, o)
  void gens.get('plume')!.vie.jouer('pencher', 0.8)
  await attendre(0.35)
  cordeTenue = true
  await sautiller(plume, [chez.clone()], 0.4)
  lacets.set(plume, placeChantier('plume').lacet)
}
/** Les écureuils filent aux lianes et reviennent, les bras chargés. */
async function chercherLesLianes(): Promise<void> {
  jouer('attacher-avec-des-lianes')
  await derouler()
  const lianes = M('lianes').racine.position
  // Ils font le tour par-derrière Plume, chacun de son côté, sans passer sur le chantier.
  const tour = (id: string) => (id === 'noisette' ? [auSol(-3.95, 10.95), auSol(-4.7, 11.3)] : [auSol(-4.0, 12.75), auSol(-4.75, 12.4)])
  await Promise.all(ECUREUILS.map((id, i) => sautiller(B(id), [...tour(id), auSol(lianes.x + 0.5, lianes.z - 0.3 + i * 0.6)], 0.4)))
  M('lianes').racine.visible = false          // ils ont tout pris
  await Promise.all(ECUREUILS.map((id) => sautiller(B(id), [...tour(id).reverse(), placeChantier(id).p], 0.4)))
  for (const id of ECUREUILS) lacets.set(B(id), placeChantier(id).lacet)
}
async function attacher(avecCorde: boolean): Promise<void> {
  if (avecCorde) {
    cordeTenue = false
    M('corde').racine.visible = false
    await nouerLaCorde()
  } else {
    for (const id of ECUREUILS) void gens.get(id)!.vie.jouer('pencher', 0.8)
    await attendre(0.9)
  }
  etat = step(H, etat, ctx, avecCorde ? 'serre' : 'tresse')
  radeau.montrer('attache', avecCorde ? 'corde' : 'lianes')
  noter(avecCorde ? 'la corde est nouée' : 'les lianes sont tressées')
  for (const id of ECUREUILS) void gens.get(id)!.vie.jouer(GESTES_ECUREUILS[id][1])
  await derouler()
}
async function descendreALaBerge(): Promise<void> {
  // En haut de la berge : la liane des écureuils (22/12), ou le sentier à pied ; les deux mènent à la grève.
  void voirB('haut', 2.0)
  const [hx, hz, hl] = HAUT_BERGE.plume
  await sautiller(plume, [...SENTIER_BERGE.slice(0, 2).map(([x, z]) => auSol(x, z)), auSol(hx, hz)], 0.4)
  lacets.set(plume, hl)
  for (const d of PAROLES_LIANE.accueil) await dire(d.qui, d.texte, d.qui === 'noisette', d.qui === 'moka' ? 'applaudir' : 'expliquer')
  const choix = await attendreGuide([{ vers: 'liane', objets: ['balancoire'] }], relances(parole(PAROLES_LIANE.relance)), [{ id: 'liane', texte: BOUTONS_LIANE.glisser }, { id: 'a-pied', texte: BOUTONS_LIANE.pied }])
  noter(`en haut de la berge : ${choix}`)
  if (choix === 'liane') {
    for (let n = 0; ; n++) {
      await glissade(n === 0)
      const v = await attendreGuide([], relances(parole(PAROLES_LIANE.encore)), [{ id: 'encore', texte: BOUTONS_LIANE.encore }, { id: 'radeau', texte: BOUTONS_LIANE.radeau }])
      noter(`en bas de la liane : ${v}`)
      if (v !== 'encore') break
      await fondu(1)
      liane.ramener()
      for (const [id] of RANGS) enHaut(id)
      cam.poser(BERGE_VUES.haut, true)
      await fondu(0)
    }
    passer('riviere.berge-aux-saules')
    noter(`→ ${etat.lieu}`)
    void voirB('chantier', 1.8)
    // Noisette d'abord (elle contourne le chantier côté berge), puis Plume.
    lacets.set(B('moka'), placeChantier('moka').lacet)
    await sautiller(B('noisette'), [auSol(-4.3, 12.2), auSol(-4.3, 11.2), ...AU_TAS.map(([x, z]) => auSol(x, z))], 0.4)
    lacets.set(B('noisette'), 0)
    await sautiller(plume, [auSol(-3.75, 12.95), auSol(-4.2, 12.55), placeChantier('plume').p], 0.35)
  } else {
    // Le sentier : tous descendent jusqu'à la grève ; les écureuils devant.
    void dire(PAROLES_LIANE.apied.qui, PAROLES_LIANE.apied.texte, false, 'rire')
    void voirB('sentier', 2.0)
    const bas = SENTIER_BERGE.slice(2).map(([x, z]) => auSol(x, z))
    const courses = ECUREUILS.map(async (id) => {
      if (id === 'noisette') await attendre(0.7)          // l'un derrière l'autre : le sentier n'a la place que pour un
      await sautiller(B(id), id === 'moka' ? [...bas, auSol(-4.05, 11.2), auSol(-4.0, 12.4), placeChantier(id).p] : [bas[0], auSol(...PRES_DU_TAS)], 0.55)
      lacets.set(B(id), placeChantier(id).lacet)
    })
    await attendre(1.6)
    await sautiller(plume, [...bas, auSol(...QUAI_BERGE)], 0.4)
    await Promise.all(courses)
    passer('riviere.berge-aux-saules')
    noter(`→ ${etat.lieu}`)
    void voirB('chantier', 1.8)
    await sautiller(plume, [placeChantier('plume').p], 0.35)
  }
}
/** La traversée : tous à bord, le radeau dérive un peu puis accoste au débarcadère de la rive est. */
async function traverserEnRadeau(): Promise<void> {
  const bord = radeau.dessus()
  // Plume d'abord : elle passe entre les deux places de derrière.
  await Promise.all(A_BORD.map(async ([id, d], i) => { if (i) await attendre(1.2); await sautiller(B(id), [bord.clone().add(d)], 0.35) }))
  passagers = true
  void voirB('traversee', 2.0)
  await pendant(Radeau.DUREE / VITE, (u) => radeau.traverser(u, 'est'))
  passagers = false
  radeau.montrer('au-ponton')
  // Sur le ponton, puis l'escalier vers le chemin de la halte.
  void voirB('debarcadere', 1.6)
  const d = M('debarcadere'), pl = d.fiche.places!.plume
  d.racine.updateMatrixWorld(true)
  const sur = d.racine.localToWorld(new Vector3(pl.en[0], 0, pl.en[1]))
  sur.y = plume.racine.position.y + 0.12
  await sautiller(plume, [sur], 0.3)
  lacets.set(plume, pl.lacet + d.racine.rotation.y)
  for (const id of ECUREUILS) void gens.get(id)!.vie.jouer(GESTES_ECUREUILS[id][1])
  await attendre(1.2)
}

// ─── Traverser sur le dos de Firmin (22/12, demande de Jérémie) : seulement une fois les voisins réconciliés ────────
// Pour le plaisir (src/dos-firmin.ts) : Firmin attend au bord, Plume saute sur son dos, il nage en arc en aval du pont, et
// plonge une fois pour rire. Dans les deux sens, autant de fois qu'on veut ; le pont reste là pour qui préfère marcher.
const dosFirmin = new DosDeFirmin(firmin, plume, niveau, M('poisson').racine.clone())
ouest.add(dosFirmin.groupe)
const firminPorte = () => !!etat.faits['voisins.reconcilies']
let traverseesFirmin = 0
let firminInvite = false
/** La caméra suit la traversée ; `depuis` : la vue d'où elle part, rejointe en douceur. */
let suivi: { depuis: number[]; t: number } | null = null
cam.surPrise = () => { suivi = null }      // l'adulte prend la main : la caméra ne suit plus
/** Du sentier jusqu'au bord de l'eau, à pied sur la pente de la berge (le sol des lieux est plat au-dessus d'elle). */
const PENTE: Record<Bord, [number, number][]> = { ouest: [[-7.3, 1.5], [-7.55, 2.6], [-7.0, 4.9], [-6.1, 5.7], [-5.1, 6.0], [-4.3, 5.8]], est: [[6.3, 2.2], [5.8, 4.0], [4.95, 5.1], [4.25, 5.4]] }
const surPente = (l: [number, number][]) => l.map(([x, z]) => new Vector3(x, hauteur(x, z), z))
const deFirmin = (cle: keyof typeof PAROLES_FIRMIN) => dire(PAROLES_FIRMIN[cle].qui, PAROLES_FIRMIN[cle].texte)
/** Firmin vient attendre au bord où est Plume. */
async function firminAuBord(bord: Bord, d = 2.2): Promise<void> {
  const q = dosFirmin.quai(bord)
  if (firmin.racine.position.distanceTo(q) > 0.05) await nager(firmin, q, d)
  lacets.set(firmin, dosFirmin.cap(bord))
}
async function surLeDosDeFirmin(): Promise<void> {
  const bord: Bord = plume.racine.position.x > 0 ? 'est' : 'ouest', autre: Bord = bord === 'est' ? 'ouest' : 'est'
  const premiere = traverseesFirmin++ === 0
  noter(`sur le dos de Firmin : de la rive ${bord} à la rive ${autre}`)
  gens.get('firmin')!.vie.tenir('bouder', 0)
  humeurs.set('firmin', { content: 1 })
  void voir(bord === 'ouest' ? 'dos-ouest' : 'dos-est', 1.6)
  await Promise.all([firminAuBord(bord), sautiller(plume, surPente(PENTE[bord]), 0.4)])
  tourner(plume, firmin.racine.position)
  if (premiere) { await deFirmin('promets'); await deFirmin('jamais') } else await deFirmin('encoreUnTour')
  await sautiller(plume, [dosFirmin.dos()], 2)
  dosFirmin.partir(bord)
  jouerSon('ploc')
  suivi = { depuis: cam.vue(), t: 0 }
  // Jusqu'au milieu ; un poisson saute devant eux, Firmin en profite.
  const jusqua = (de: number, a: number, d: number) => pendant(d, (k) => (dosFirmin.u = de + (a - de) * k))
  const adoucir = (de: number, a: number, d: number, bout: 'debut' | 'fin') => pendant(d, (k) => (dosFirmin.u = de + (a - de) * (bout === 'debut' ? k * k : 1 - (1 - k) ** 2)))
  await adoucir(0, 0.08, DUREE_DOS * 0.16, 'debut')
  await jusqua(0.08, PLONGEON - 0.08, DUREE_DOS * (PLONGEON - 0.16))
  dosFirmin.poissonSaute()
  jouerSon('ploc')
  await Promise.all([adoucir(PLONGEON - 0.08, PLONGEON, DUREE_DOS * 0.16, 'fin'), deFirmin('poisson')])
  // Le plongeon : la queue claque, il disparaît ; Plume, assise sur l'eau, tourne doucement et l'appelle.
  void gens.get('firmin')!.vie.jouer('plonger')
  await attendre(0.45)
  jouerSon('plouf')
  humeurs.set('plume', { surpris: 1 })
  void gens.get('plume')!.vie.jouer('sursauter', 0.6)
  await pendant(0.9, (k) => dosFirmin.plonger(k))
  await attendre(0.7)
  await deFirmin('appelle')
  jouerSon('plouf')
  await pendant(1.1, (k) => dosFirmin.remonter(k))
  jouerSon('scintille')
  humeurs.set('plume', { content: 1 })
  void gens.get('plume')!.vie.jouer('battre')
  jouerTous(ENFANTS.filter((id) => ICI(B(id))), 'applaudir')      // sur le pont, les enfants ont tout vu
  await deFirmin('coucou')
  void gens.get('plume')!.vie.jouer('joie', 0.7)
  await deFirmin('rit')
  await adoucir(PLONGEON, PLONGEON + 0.08, DUREE_DOS * 0.16, 'debut')
  await jusqua(PLONGEON + 0.08, 0.92, DUREE_DOS * (0.84 - PLONGEON))
  await adoucir(0.92, 1, DUREE_DOS * 0.16, 'fin')
  await deFirmin('terminus')
  suivi = null
  dosFirmin.arriver()
  void voir(autre === 'ouest' ? 'dos-ouest' : 'dos-est', 1.4)
  await sautiller(plume, surPente([...PENTE[autre]].reverse()), 0.4)
  humeurs.delete('plume')
  if (autre === 'est') await sautiller(plume, [auSol(6.6, 0.95)], 0.4)
  else await sautiller(plume, [auSol(...CARREFOUR)], 0.4)
  dosFirmin.ranger()
  aLEst = autre === 'est'
}

// ─── La partie : la découverte, puis la rive en carrefour libre (lot PF3) ─────────────────────────────────
// Plus de question fermée : sur la rive, on touche Augustin, Firmin, le chemin du village, et le chemin de l'est une
// fois qu'on peut passer. A et B se font dans l'ordre qu'on veut ; rien ne se referme. Ce qui se touche, c'est ce que
// le moteur propose (Augustin : son vieux plan s'il est ouvert, sinon la notice ; le poteau : la notice).
const CARREFOUR: [number, number] = [-6.4, 1.05]
const voie = () => (etat.faits['riviere.voie'] as string | undefined) ?? 'aucune'
const chezPlume = () => plume.racine.position.distanceTo(auSol(...CARREFOUR)) < 0.3
/** Revenir sur la rive ouest, au bord, d'où l'on voit tout ; le moteur y arrive aussi (la roue lente s'y voit). */
async function revenirAuPont(titres: string[] = []): Promise<void> {
  if (ici !== 'riviere.rive-ouest') {
    await changerDeLieu('riviere.rive-ouest', 'arrivee', [-10.5, 0.86, Math.PI / 2], titres, [['augustin', PLACES.augustinT1.x, PLACES.augustinT1.z, 1.3]])
    await sautiller(plume, [auSol(-8.6, 0.86), auSol(...CARREFOUR)], 0.4)
  } else if (propose('la-dispute')) {
    // Avant la dispute, Plume reste où elle écoute (au bout du chemin) : on choisit d'où l'on est.
  } else if (!chezPlume()) {
    // Depuis la rive est (après la traversée) : Plume repasse le pont ; Augustin revient près de son moulin.
    // Pont cassé (voie B) : elle ne marche pas au-dessus du trou, elle repasse chez les castors (dans le noir).
    if (plume.racine.position.x > 0 && !pontPraticable()) { await parChezLesCastors([-8.6, 0.86, Math.PI / 2], 'carrefour'); return revenirAuPont() }
    const surPont = plume.racine.position.x > -5.6
    void (augustin.racine.position.distanceTo(auSol(PLACES.augustinT1.x, PLACES.augustinT1.z)) > 0.3
      ? sautiller(augustin, [new Vector3(-5.3, PASSE_Y, 0.72), auSol(-6.2, 1.7), auSol(PLACES.augustinT1.x, PLACES.augustinT1.z)], 0.4).then(() => lacets.set(augustin, 1.3))
      : Promise.resolve())
    await sautiller(plume, [...(surPont ? [new Vector3(5.2, PASSE_Y, 0.86), new Vector3(1.5, PASSE_Y, 0.8), new Vector3(-5.3, PASSE_Y, 0.72)] : []), auSol(...CARREFOUR)], 0.4)
  }
  lacets.set(plume, 1.9)
  if (etat.lieu !== 'riviere.rive-ouest') await arriver('riviere.rive-ouest')
  etatDuPont()
}
// ─── Guider l'enfant (règle de Jérémie, 22/12) : le but dit après chaque voie, des relances s'il tourne en rond, des
// boutons écrits pour quitter le pont ou rentrer au village. Répliques PROPOSÉES, à relire en jeu.
const GUIDE = {
  versLEst: { qui: 'plume', texte: 'Mon courrier est pour l’autre rive. Je prends le chemin de la forêt !' },
  versLEst2: { qui: 'plume', texte: 'Le chemin de la forêt monte, là-bas, au bout du pont.' },
  versLEst3: { qui: 'lola', texte: 'Plume ! Ton courrier, c’est par le chemin qui monte, de l’autre côté !' },
  attendDeLautreCote: { qui: 'plume', texte: 'Mon courrier m’attend de l’autre côté du pont.' },
  crient: { qui: 'plume', texte: 'Ils crient toujours, près des poutres. Je vais les voir !' },
  lequel: { qui: 'plume', texte: 'Augustin veut son pont, Firmin veut son barrage… Lequel j’aide ?' },
  grenier: { qui: 'lola', texte: 'Plume ! Viens voir au grenier !' },
  passe: { qui: 'plume', texte: 'Et si je montrais le vieux plan aux deux voisins, près des grosses poutres ?' },
  firmin: { qui: 'plume', texte: 'Firmin nage là, tout près. Il veut bien me porter !' },
  berge: { qui: 'lola', texte: 'Les écureuils fabriquent un drôle de truc, à la berge aux saules !' },
  village: { qui: 'plume', texte: 'Je rentre au village pour ce soir ?' },
  // Lot CR7 : les grottes et le bateau se rejoignent d'ici ; « Pas encore » mène au grenier.
  villageOuPort: { qui: 'plume', texte: 'Je rentre au village ? Ou je vais voir Ondine, au port ?' },
  allerAuxGrottes: { qui: 'plume', texte: 'Ce sentier monte vers les grottes. J’y vais ?' },
  grottes: { qui: 'lola', texte: 'Derrière le moulin, il y a un sentier qui va aux grottes !' },
  bateau: { qui: 'plume', texte: 'Et Ondine ? Son bateau passe peut-être par la mer…' },
  autreIdee: { qui: 'lola', texte: 'Tu cherches une autre idée ? Viens au grenier, j’ai trouvé un vieux papier !' },
}
const BOUTONS = { foret: '🌲 Prendre le chemin de la forêt', moulin: '↩ Revenir au moulin', village: '🏡 Rentrer au village', rester: 'Rester au pont', grottes: '🕯️ Aller aux grottes', port: '⛵ Aller voir Ondine au port', firmin: '🦫 Monter sur le dos de Firmin' }
const occupe = () => !$('#bulle').hidden || !!aLu || trajets.size > 0 || noir > 0.05
const parole = (d: { qui: string; texte: string }) => () => dire(d.qui, d.texte, true)
/** Attendre un toucher dans l'image, avec des relances et, s'il y en a, des boutons écrits (qui valent un toucher). */
function attendreGuide(t: Touchable[], relances: Relance[] = [], boutons: { id: string; texte: string }[] = []): Promise<string> {
  const p = attendreToucher(t).then((x) => x.vers)
  if (boutons.length) {
    void montrerBoutons(boutons).then((id) => { if (id) touche?.({ vers: id } as Touchable) })
    void p.finally(cacherBoutons)
  }
  relancer(p, relances, occupe)
  return p
}
/** Plume dit les chemins ouverts ici, chacun son rond qui sautille (src/chemins-dits.ts). */
const chemins = (relance = false) => direLesChemins({ lieu: ici, ouverts: () => (pret ? nav.ouverts.map((t) => t.vers) : []), parler: (v) => nav.parler(v), dire: (qui, texte) => dire(qui, texte) }, relance)
const relances = (...l: (() => Promise<void>)[]): Relance[] => l.map((dire, i) => ({ apres: DELAIS[Math.min(i, DELAIS.length - 1)], dire }))
const estOuvert = () => listActions(H, etat, ctx).some((a) => a.type === 'aller' && a.vers === 'riviere.rive-est')

/** Plume peut passer à la rive est, ou elle y est déjà (le moteur n'y propose plus d'aller : elle vient de traverser). */
const passageOuvert = () => estOuvert() || etat.lieu === 'riviere.rive-est'
/** Le pont se marche : réparé, ou doublé du pont des piétons (la passe). Cassé, personne ne passe au-dessus du trou. */
const pontPraticable = () => monde.repare || monde.pietons
/** De l'autre rive à celle-ci (ou l'inverse) sans le pont : dans le noir, par chez les castors. */
async function parChezLesCastors([x, z, lacet]: [number, number, number], vue: string): Promise<void> {
  await fondu(1)
  await intertitre('Plume passe sur le barrage des castors.')
  ambiance('riviere.rive-ouest')
  amener('plume', 'riviere.rive-ouest', auSol(x, z), lacet)
  cam.poser(VUES[vue])
  await fondu(0)
}

const ouvreAller = (vers: string) => listActions(H, etat, ctx).some((a) => a.type === 'aller' && a.vers === vers)
// Lot CR7 : deux autres façons de passer, chacune dans sa page. Les grottes, tant qu'elles ne sont pas traversées (même
// après une voie : Lola en parle devant le vieux plan) ; le bateau, tant que rien d'autre n'ouvre la rive est. Pas avant
// d'avoir entendu la dispute : la vue de l'arrivée la montre, elle, et le sentier y sort de l'image sur un téléphone.
const grottesAVoir = () => !propose('la-dispute') && etat.faits['galerie.corde-guide'] === 'absente' && ouvreAller('grottes.entree')
const bateauAPrendre = () => !etat.faits['bateau.navette'] && !estOuvert()

/** Une voie vient de finir (pont réparé, passe, passerelle) : Plume est de l'autre côté. Elle dit le but ; deux
 *  boutons : prendre le chemin de la forêt (le chemin au bout du pont se touche aussi), ou revenir au moulin. */
let aLEst = false
let butDit = false
async function auBoutDuPont(): Promise<string> {
  // Voie B : Plume reste sur la rive est, chez les castors ; le pont est toujours cassé.
  const chezCastors = !pontPraticable()
  if (chezCastors) { if (ici !== 'riviere.hutte') await changerDeLieu('riviere.hutte', 'h-est', [...HUTTE_EST, Math.PI / 2], [], [['firmin', FIRMIN_H.x, FIRMIN_H.z, 0.6]]) }
  else if (ici !== 'riviere.rive-ouest') await changerDeLieu('riviere.rive-ouest', 'est', [7.0, 0.92, Math.PI / 2])
  else if (plume.racine.position.x < 5) await sautiller(plume, [new Vector3(-0.3, PASSE_Y, 0.72), new Vector3(5.2, PASSE_Y, 0.86), auSol(6.6, 0.95)], 0.4)
  lacets.set(plume, chezCastors ? 0.6 : Math.PI / 2)
  etatDuPont()
  void voir(chezCastors ? 'h-est' : firminPorte() ? 'est-dos' : 'est', 1.6)
  if (!chezCastors && rocherAPresenter()) await auRocher(true)
  if (!butDit) { butDit = true; voix.libre(dire(GUIDE.versLEst.qui, GUIDE.versLEst.texte, true)) }
  // Réconcilié, Firmin nage au bord et propose de porter Plume (22/12).
  const porte = !chezCastors && firminPorte()
  if (porte) {
    await firminAuBord('est', 2.6)
    if (!firminInvite) { firminInvite = true; await deFirmin('invite') }
  }
  const v = await attendreGuide([...(chezCastors ? [] : [{ vers: 'chemin:est', objets: ['chemin-est'] }]), ...(porte ? [{ vers: 'dos:firmin', objets: ['perso:firmin'], repere: true }] : [])], relances(...(chezCastors ? [parole(GUIDE.versLEst)] : [parole(GUIDE.versLEst2), parole(GUIDE.versLEst3)])),
    [{ id: 'chemin:est', texte: BOUTONS.foret }, ...(porte ? [{ id: 'dos:firmin', texte: BOUTONS.firmin }] : []), { id: 'retour', texte: BOUTONS.moulin }])
  noter(`au bout du pont : ${v}`)
  return v
}

/** Voie B : où Plume s'arrête après avoir traversé (rive est, chez les castors), et le départ du chemin de berge. */
const HUTTE_EST: [number, number] = [4.0, -2.55]
const CHEMIN_DE_BERGE: [number, number] = [5.0, -2.7]
let tourDePiste = 0
// ─── Le chat qui dort (jeu annexe 21, src/siestes.ts) ───
const leChat = new LeChat(R)
const hoteSiestes = {
  dire: Object.assign((qui: string, texte: string) => dire(qui, texte), { couper: () => voix.couper() }),
  taire: () => voix.couper(),
  lireEnsemble: (texte: string) => { voix.couper(); void voix.dire('plume', texte, { lireEnsemble: true }) },
  noter,
  approcher: () => cam.aller(leChat.vue(R.camera.position), 1.1, { brute: true }),
}
boutonCarnet(() => touche?.({ vers: LIRE_LE_CARNET }))
async function carrefour(): Promise<string> {
  // (La marque s'efface à chaque passage : gardée, elle faisait traverser Plume plus tard, sur le pont cassé.)
  const auBout = aLEst
  aLEst = false
  if (auBout && passageOuvert()) {
    const v = await auBoutDuPont()
    if (v === 'chemin:est' || v === 'dos:firmin') return v
  }
  await revenirAuPont(auBout && ici === 'riviere.hutte' ? ['Plume repasse sur le barrage des castors.'] : [])
  if (linoPropose()) await linoLit()
  if (rocherAPresenter()) await auRocher(true)
  const t: Touchable[] = []
  // Arrivée revue (21/12) : Augustin, Firmin ou le tas de poutres = s'approcher de la dispute (la première fois), puis
  // le choix annoncé en boutons écrits tant qu'une voie reste à choisir. Plus de voie choisie sans le savoir.
  const voisins = ['perso:augustin', 'perso:firmin', 'poutres']
  // Le matin après la tempête, les deux voisins ont déjà parlé (NR1, NR2) : la passe se propose tout de suite (ou, sans
  // le vieux plan, les deux mots, plus bas) ; ni dispute, ni choix.
  if (joue('voisins-apres-la-tempete')) { if (propose('proposer-la-passe')) t.push({ vers: 'jouer:proposer-la-passe', objets: voisins }) }
  else if (propose('la-dispute')) t.push({ vers: 'jouer:la-dispute', objets: voisins })
  else if (optionsDuChoix().length > 1) t.push({ vers: 'choix', objets: voisins })
  // TJ-R : le matin après la tempête, sans le vieux plan, les deux mots se proposent au même tas de poutres.
  if (propose('les-deux-mots')) t.push({ vers: 'jouer:les-deux-mots', objets: ['poutres', 'deux-mots'] })
  if (!joue('plan-recolle') && listActions(H, etat, ctx).some((a) => a.type === 'aller' && a.vers === 'riviere.grenier')) t.push({ vers: 'aller:riviere.grenier', objets: ['moulin#lucarne', 'perso:lola'] })
  t.push({ vers: 'aller:village.place', objets: ['chemin-village'] })
  // (la balançoire de la liane se touche aussi : sur un téléphone couché, le sentier est tout en bas de l'image)
  // Lot JC : le sentier qui descend à la berge aux saules (les écureuils et leur radeau), tant que le radeau n'est pas fait.
  if (etat.faits.radeau !== 'au-ponton' && listActions(H, etat, ctx).some((a) => a.type === 'aller' && a.vers === 'riviere.berge-aux-saules')) {
    // Les balançoires ne se touchent que dans la vue où elles se voient : ailleurs, leur grande boîte passerait devant les poutres.
    if (propose('la-dispute')) t.push({ vers: 'aller:riviere.berge-aux-saules', objets: ['balancoire'] })
    t.push({ vers: 'aller:riviere.berge-aux-saules', objets: ['chemin-berge'] })
  }
  if (grottesAVoir()) t.push({ vers: 'aller:grottes.entree', objets: ['chemin-grottes', 'panneau-grottes'] })
  if (!propose('la-dispute')) t.push({ vers: 'passage:rocher', objets: ['rocher#tout'] })
  if (linoLa()) t.push({ vers: `annexe:${LINO_LIT}`, objets: ['perso:lino'], devant: true })
  const est = estOuvert()
  if (est) t.push({ vers: 'chemin:est', objets: ['chemin-est'] })
  const porte = est && firminPorte()
  if (porte) { t.push({ vers: 'dos:firmin', objets: ['perso:firmin'], repere: true }); void firminAuBord('ouest', 3) }
  await leChat.installer(LIEUX['riviere.rive-ouest'].groupe, 'riviere.rive-ouest', LIEUX['riviere.rive-ouest'].sol)
  if (leChat.la) t.push(CHAT_QUI_DORT)
  // Avant la dispute, la vue des deux appels (Plume, les poutres au loin, la lucarne) ; ensuite, le carrefour.
  void voir(porte ? 'carrefour-dos' : est ? 'carrefour-est' : propose('la-dispute') ? 'appels' : 'carrefour', 1.6)
  noter(`le carrefour : ${t.map((x) => x.vers).join(', ')}`)
  // Le guidage : chemin de l'est ouvert, le but redit et un bouton ; sinon, qui aider, puis la piste qui reste.
  // Le petit train, le vide-grenier d'Augustin et les « Hm. » de Copeau (jeux annexes 16 et 22) une fois qu'il sait qui l'aide.
  const train = [...(trainPossible() ? [{ id: 'train', texte: BOUTON_TRAIN }] : []), ...boutonDuJeu('vide-grenier', !propose('la-dispute') && voie() !== 'aucune'), ...boutonDuJeu('copeau', !propose('la-dispute') && voie() !== 'aucune')]
  const direChemins = () => (propose('la-dispute') ? Promise.resolve() : chemins(true))
  // Ses choix de chemins, dits dès qu'elle a la main (d'abord la dispute : avant elle, il n'y a qu'un but).
  if (!propose('la-dispute')) setTimeout(() => void chemins(), 0)
  if (est) return attendreGuide(t, relances(parole(GUIDE.attendDeLautreCote), parole(porte ? GUIDE.firmin : GUIDE.versLEst3), ...(joue('plan-recolle') && grottesAVoir() ? [parole(GUIDE.grottes)] : []), direChemins), [{ id: 'chemin:est', texte: BOUTONS.foret }, ...(porte ? [{ id: 'dos:firmin', texte: BOUTONS.firmin }] : []), ...train])
  // Les pistes ouvertes, chacune son tour (la première d'abord : le grenier, puis la passe qu'il donne).
  const pistes = [
    ...(t.some((x) => x.vers === 'aller:riviere.grenier') ? [GUIDE.grenier] : []),
    ...(propose('proposer-la-passe') ? [GUIDE.passe] : []),
    ...(t.some((x) => x.vers === 'aller:riviere.berge-aux-saules') ? [GUIDE.berge] : []),
    ...(grottesAVoir() ? [GUIDE.grottes] : []),
    ...(bateauAPrendre() ? [GUIDE.bateau] : []),
  ]
  const ensuite = pistes.length ? pistes[(tourDePiste++) % pistes.length] : null
  // Tant que la dispute n'est pas entendue de près, on ne dit pas ce que chacun veut : on dit seulement d'y aller.
  const premier = propose('la-dispute') ? GUIDE.crient : voie() === 'aucune' && t.some((x) => x.vers === 'choix') ? GUIDE.lequel : null
  return attendreGuide(t, relances(...[premier, ensuite].filter((d) => !!d).map((d) => parole(d!)), direChemins), train)
}
/** Le petit train (22/12, src/prendre-train.ts) : dès que la dispute est entendue, quand la voie est ouverte. */
const trainPossible = () => !propose('la-dispute') && garesOuvertes(H, etat, ctx).length > 0
/** Plume prend le train au moulin ; rend vrai si elle descend à la rive est (la page finit alors là-bas). */
async function auTrain(): Promise<boolean> {
  noter('Plume prend le petit train')
  await fondu(1)
  const ouvertes = garesOuvertes(H, etat, ctx)
  const gare = await prendreLeTrain({ depuis: 'moulin', ouvertes, descendre: ouvertes, pont: monde.repare ? 'repare' : monde.pietons ? 'pietons' : monde.emportees ? 'au-barrage' : evalCondition(H, etat, ctx, { evenement: 'pont.decouvert' }) ? 'emporte' : 'sans', vite: VITE > 1, muet: params.has('muet') })
  noter(`Plume descend du train : ${gare}`)
  if (gare === 'mirabou') await auVillage()
  else if (gare === 'moulin') await fondu(0)
  else await arriver('riviere.rive-est')
  return gare === 'rive-est'
}
/** Le chemin du village fait passer la nuit : on le confirme par des boutons écrits. De là aussi, le port et le bateau des
 *  loutres, tant que la rive est n'est pas ouverte. */
async function rentrerAuVillage(): Promise<'village' | 'port' | 'rester'> {
  const port = bateauAPrendre()
  const but = port ? GUIDE.villageOuPort : GUIDE.village
  voix.libre(dire(but.qui, but.texte, true))
  const id = await montrerBoutons([{ id: 'village', texte: BOUTONS.village }, ...(port ? [{ id: 'port', texte: BOUTONS.port }] : []), { id: 'rester', texte: BOUTONS.rester }])
  noter(`chemin du village : ${id}`)
  return id === 'village' || id === 'port' ? id : 'rester'
}
/** Le sentier des grottes : Plume dit où il mène, deux boutons écrits. */
async function allerAuxGrottes(): Promise<boolean> {
  void voir('grottes', 1.4)
  voix.libre(dire(GUIDE.allerAuxGrottes.qui, GUIDE.allerAuxGrottes.texte, true))
  const id = await montrerBoutons([{ id: 'grottes', texte: BOUTONS.grottes }, { id: 'rester', texte: BOUTONS.rester }])
  noter(`sentier des grottes : ${id}`)
  if (id !== 'grottes') return false
  await sautiller(plume, SENTIER_GROTTES.slice(0, 4).map(([x, z]) => auSol(x, z)), 0.4)
  return true
}
/** Plume quitte le pont pour une autre page (les grottes, le port). `jouer.html` garde le point de reprise d'ici : des
 *  grottes, on peut revenir à la rivière, et rien de ce qu'on y a fait n'est perdu. */
// ─── Le gros rocher derrière le moulin et la petite cascade (le passage de Gribouille) ─────────────────────────────
const VERS_ROCHER = params.has('rocher')
let rocherVu = false
/** Il se présente de lui-même une seule fois, quand une voie est finie ou que l'enfant se promène sur la rive (jamais
 *  avant d'avoir entendu la dispute) ; ensuite, il se touche quand on veut. */
const rocherAPresenter = () => !rocherVu && (VERS_ROCHER || (!SANS_ANNEXES && !propose('la-dispute') && !annexes.vu('passage.rocher')))
async function auRocher(appeler: boolean): Promise<void> {
  rocherVu = true
  annexes.voir('passage.rocher')
  await leGrosRocher(pageRocher, VERSION === 'P5', appeler)
}
// ─── Lino lit (jeu annexe 8, lot JA7) : au bout du pont, dès que la dispute est entendue ─────────────────────────────
const VERS_LINO_LIT = params.get('annexe') === LINO_LIT
let linoVu = false
/** Lino se touche pour qu'il lise ; il ne le demande de lui-même qu'une fois, quand une voie est finie. */
const linoLa = () => !propose('la-dispute') && ici === 'riviere.rive-ouest' && B('lino').racine.visible
const linoPropose = () => !linoVu && linoLa() && (VERS_LINO_LIT || (estOuvert() && peutProposer(LINO_LIT)))
async function linoLit(): Promise<void> {
  linoVu = true
  const lino = B('lino'), l0 = lacets.get(lino) ?? lino.racine.rotation.y, p = lino.racine.position
  const fait = await jouerLinoLit({
    dire: Object.assign((qui: string, texte: string) => dire(qui, texte), { couper: () => voix.couper() }),
    taire: () => voix.couper(),
    approcher: async () => {
      void cam.aller([p.x - 1.15, p.y + 0.85, p.z + 2.3, p.x - 0.35, p.y + 0.3, p.z, 40], 1.4 / VITE, { brute: true })
      await sautiller(plume, [auSol(p.x - 1.3, p.z + 0.1)], 0.4)
      tourner(plume, p)
      tourner(lino, plume.racine.position)
    },
    fete: () => void gens.get('lino')!.vie.jouer('joie'),
  })
  respirer()
  lacets.set(lino, l0)
  noter(fait ? 'Lino a lu son histoire' : 'Lino lit : une autre fois')
}
const lola = B('lola')
let avantRocher: { plume: Vector3; lacet: number; lola: Vector3; lacetLola: number; visible: boolean; vue: number[] } | null = null
const devantLeRocher = (): void => {
  ambiance('riviere.rive-ouest')
  const p = rocher.point(-1.15, 0.85), l = rocher.point(1.95, 1.2), m = rocher.point(0, 0)
  amener('plume', 'riviere.rive-ouest', p, Math.atan2(m.x - p.x, m.z - p.z))
  amener('lola', 'riviere.rive-ouest', l, Math.atan2(p.x - l.x, p.z - l.z))
  cam.poser(VUES.rocher)
}
const versLe = (b: Personnage, p?: Vector3) => { if (p) tourner(b, p) }
const pageRocher: PageRocher = {
  rocher,
  dire: async (r, geste) => { await dire(r.qui, r.texte, false, geste) },
  toucher: attendreToucher,
  fermer: () => { nav.cacher(); pret = false; touche = null },
  occupee: () => !$('#bulle').hidden || !!aLu,
  pause: (oui) => { pret = !oui },
  noter,
  aller: async (points, r) => { await sautiller(plume, points.map((p) => auSol(p.x, p.z)), 0.35); versLe(plume, r) },
  vue: (v, duree = 1.4) => cam.aller(v, duree / VITE, { brute: true }),
  attendre,
  lire: async (o, texte, style) => {
    await lireDePres({ objet: o, nom: 'pres', texte, style, titre: 'l’écrit du coin caché' })
  },
  entrer: async (c, texte) => {
    await fondu(1)
    if (!c.ecrit.racine.userData.ecrit) { c.ecrit.racine.userData.ecrit = true; ecrire(R.renderer, c.ecrit, 'mots', texte, c.style, 3) }
    const L = LIEUX['riviere.cascade']
    if (!L.groupe.parent) R.monde.add(L.groupe)
    if (!c.groupe.parent) L.groupe.add(c.groupe)
    coin = c
    document.body.classList.add('en-boutique')
    ambiance('riviere.cascade')
    amener('plume', 'riviere.cascade', c.places.entree.clone(), Math.PI)
    cam.poser(c.vues.large)
    await fondu(0)
  },
  sortir: async () => {
    await fondu(1)
    coin = null
    document.body.classList.remove('en-boutique')
    devantLeRocher()
    await fondu(0)
  },
  geste: (nom) => void gens.get('plume')!.vie.jouer(nom),
  son: (nom) => { if (!params.has('muet')) jouerSon(nom) },
  mains: () => plume.racine.localToWorld(new Vector3(0, plume.fiche.taille * 0.45, plume.fiche.taille * 0.4)),
  direPanneau: Object.assign((qui: string, texte: string) => voix.dire(qui, texte, {}), { couper: () => voix.couper() }),
  devant: async (oui) => {
    await fondu(1)
    if (oui) {
      avantRocher = { plume: plume.racine.position.clone(), lacet: lacets.get(plume) ?? 0, lola: lola.racine.position.clone(), lacetLola: lacets.get(lola) ?? lola.racine.rotation.y, visible: lola.racine.visible, vue: cam.vue() }
      devantLeRocher()
    } else if (avantRocher) {
      const a = avantRocher
      avantRocher = null
      amener('plume', 'riviere.rive-ouest', a.plume, a.lacet)
      amener('lola', 'riviere.rive-ouest', a.lola, a.lacetLola)
      lola.racine.visible = a.visible
      cam.poser(a.vue)
    }
    await fondu(0)
  },
  cornes: (u) => { const v = gens.get('plume')!.vie; v.tenir('incliner', u, 0.35); v.tenir('accroupir', u * 0.5, 0.35) },
  pousser: (de, a, duree) => pendant(duree, (u) => {
    const k = de + (a - de) * lisse(u)
    rocher.pousser(k)
    plume.racine.position.copy(rocher.contre(Math.min(k, 0.45)))          // à la fin, il roule tout seul
  }),
}
async function partirVers(vers: 'grottes' | 'bateau', texte: string): Promise<void> {
  noter(`(fin) ${texte}`)
  await fondu(1)
  if (ENCHAINE) { souvenirs.retenir(H, DEPART, etat); return signalerFin({ vers, ...pourLaSuite() }) }
  $('#fin p').textContent = texte
  $('#fin').hidden = false
}
/** Pour la page qui enchaîne (jouer.html) : la voie de la rivière, et le vieux plan s'il est recollé. */
const pourLaSuite = () => ({ voie: voie(), plan: Number(etat.faits['plan.morceaux'] ?? 0) >= 6 ? '1' : '' })
/** La rive en carrefour libre, jusqu'au chemin de l'est (ou au radeau). Le même pour la découverte et le matin d'après. */
async function rive(): Promise<void> {
  for (;;) {
    garderIci('rive')
    if (chantierEnCours()) { await chantierATrois(); aLEst = true }
    const v = await carrefour()
    if (v === 'chemin:est') return finir()
    if (v === 'train') { if (await auTrain()) return finir(true); continue }
    if (v === 'annexe:vide-grenier') { await jouerAPart('vide-grenier', dire); continue }
    if (v === LIRE_LE_CARNET) { await ouvrirLeCarnet(hoteSiestes); continue }
    if (v === `annexe:${SIESTES}`) { await trouverLeChat('riviere.rive-ouest', hoteSiestes); continue }
    if (v === 'annexe:copeau') { await jouerAPart('copeau', dire); continue }
    if (v === 'dos:firmin') await surLeDosDeFirmin()
    else if (v === 'passage:rocher') await auRocher(false)
    else if (v === `annexe:${LINO_LIT}`) await linoLit()
    else if (v === 'jouer:la-dispute') {
      jouer('la-dispute')
      await derouler()
      await suivreLeChoix(await choisirUneVoie(true))
    } else if (v === 'choix') await suivreLeChoix(await choisirUneVoie(false))
    else if (v === 'jouer:proposer-la-passe') await suivreLeChoix(v)
    else if (v === 'aller:riviere.grenier') await auGrenier()
    else if (v === 'jouer:les-deux-mots') { await lesDeuxMots(); aLEst = estOuvert() }
    else if (v === 'aller:village.place') {
      const ou = await rentrerAuVillage()
      if (ou === 'port') return partirVers('bateau', 'Plume va voir Ondine, au port.')
      if (ou === 'village') await auVillage()
    } else if (v === 'aller:grottes.entree') { if (await allerAuxGrottes()) return partirVers('grottes', 'Plume monte vers les grottes.') }
    else if (v === 'aller:riviere.berge-aux-saules') { await solutionC(); return finir() }
  }
}

// ─── Le choix annoncé (revu 21/12) : des boutons écrits, tous pareils, aucun n'est « la bonne réponse » ─────────
/** Ce que le moteur ouvre : aider Augustin (la notice), aider Firmin (sa hutte), partager les poutres (la passe,
 *  seulement avec le vieux plan recollé), ou pas encore (la rive reste libre). */
const autreIdee = () => voie() === 'aucune' && !joue('plan-recolle') && ouvreAller('riviere.grenier')
function optionsDuChoix(): [string, string][] {
  const o: [string, string][] = []
  if (propose('lire-la-notice')) o.push(['jouer:lire-la-notice', 'Aider Augustin'])
  const chezFirmin = ix.moments.get('chez-firmin')!
  if (!joue('chez-firmin') && evalCondition(H, etat, ctx, chezFirmin.si!)) o.push(['aller:riviere.hutte', 'Aider Firmin'])
  if (propose('proposer-la-passe')) o.push(['jouer:proposer-la-passe', 'Partager les poutres'])
  // La troisième voie se trouve au grenier : le bouton le laisse entendre, et Lola appelle (suivreLeChoix).
  o.push(['pas-encore', autreIdee() ? 'Pas encore : je cherche une autre idée' : 'Pas encore'])
  return o
}
const boutonsChoix = document.createElement('div')
boutonsChoix.id = 'choix-voie'
boutonsChoix.hidden = true
Object.assign(boutonsChoix.style, { position: 'fixed', left: '0', right: '0', bottom: 'max(64px, var(--coin-haut, 0px))', display: 'flex', justifyContent: 'center', flexWrap: 'wrap', gap: '14px', zIndex: '6', padding: '0 12px' })
document.body.append(boutonsChoix)
const P2 = (ix.moments.get('la-dispute')!.pas.find((x) => x.t === 'dit' && x.cle === 'P2') as { qui: string; texte: string })
async function choisirUneVoie(dejaDit: boolean): Promise<string> {
  void voir('poutres', 1.4)
  if (!dejaDit) await dire(P2.qui, P2.texte, true)
  boutonsChoix.replaceChildren(...optionsDuChoix().map(([vers, mot]) => {
    const b = document.createElement('button')
    b.textContent = mot
    b.dataset.vers = vers
    Object.assign(b.style, { font: '600 clamp(18px, 3.2vh, 26px) Andika, sans-serif', padding: '12px 22px', minWidth: '11em', borderRadius: '16px', border: '2px solid #8A6A4A', background: '#FFF6E5', color: '#3B2A1A', boxShadow: '0 3px 0 #8A6A4A', cursor: 'pointer' })
    return b
  }))
  boutonsChoix.hidden = false
  const vers = await new Promise<string>((ok) => { boutonsChoix.onclick = (e) => { const v = (e.target as HTMLElement).closest('button')?.dataset.vers; if (v) ok(v) } })
  boutonsChoix.hidden = true
  boutonsChoix.onclick = null
  noter(`choix : ${vers}`)
  return vers
}
/** Voie B : les poutres de la dispute partent au barrage (22/12). Brindille et Copeau arrivent à la nage, font glisser
 *  chacun la sienne dans l'eau, et la remontent vers le pont ; Firmin plonge devant, Augustin les regarde partir. */
async function emporterLesPoutres(): Promise<void> {
  tirage = false
  void voir('emporter', 1.6)
  await attendre(0.4)
  void gens.get('firmin')!.vie.jouer('joie')
  const aides = [['brindille', 'augustin'], ['copeau', 'firmin']] as const
  aides.forEach(([c], k) => amener(c, 'riviere.rive-ouest', new Vector3(-0.6, EAU, 6.4 + k), Math.PI, true))
  await Promise.all([firminALEau(), ...aides.map(([c, p]) => { const b = bout(p, 'bout.bas'); return nager(B(c), new Vector3(b.x + 0.55, EAU, b.z), 2.2) })])
  void nager(firmin, new Vector3(-0.25, EAU, 0.5), 4.0)
  tourner(augustin, new Vector3(-2, 0, 3))
  humeurs.set('augustin', { triste: 0.6 })
  monde.emportees = true
  await Promise.all(aides.map(async ([c, p], k) => {
    const o = M(`poutre.${p}`), b = B(c)
    const h = o.fiche.accroches!.find((x) => x.nom === 'bout.haut')!.centre, l = o.fiche.accroches!.find((x) => x.nom === 'bout.bas')!.centre
    const haut = new Vector3(...h), bas = new Vector3(...l), milieu = haut.clone().add(bas).multiplyScalar(0.5), demi = haut.distanceTo(bas) / 2
    const pose = (c0: Vector3, q: Quaternion) => { o.tour.copy(q); o.position.copy(c0).sub(milieu.clone().applyQuaternion(q)) }
    const axe = bas.clone().sub(haut).normalize(), droit = new Quaternion()
    // à plat sur l'eau, d'abord en travers, puis le long du courant
    const plat = new Quaternion().setFromUnitVectors(axe, new Vector3(1, 0, 0)), long = new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), Math.PI / 2).multiply(plat)
    const c0 = o.position.clone().add(milieu), c1 = new Vector3(-2.15, EAU + 0.03, c0.z), c2 = new Vector3(k ? -0.6 : 0.55, EAU + 0.03, 1.9 + k * 0.6)
    await attendre(k * 0.5)
    void gens.get(c)!.vie.jouer('repecher')
    // Elle glisse le long de la berge (le bas d'abord), puis se couche sur l'eau.
    await pendant(1.8, (u) => {
      const v = lisse(u), glisse = c0.clone().addScaledVector(axe, 1.1 * v)
      pose(glisse.lerp(c1, v * v), droit.identity().slerp(plat, v * v))
      b.racine.position.set(o.racine.localToWorld(bas.clone()).x + 0.55, EAU, c0.z)
    })
    // L'une après l'autre : en tournant ensemble, elles se croisaient.
    await attendre(k * 1.3)
    fonds.set(c, 'pousser')
    const p0 = b.racine.position.clone(), de = c1.clone()
    lacets.set(b, Math.PI)
    await pendant(3.0, (u) => {
      const v = lisse(u), q = plat.clone().slerp(long, Math.min(1, v * 1.4))
      // la première part vers le milieu ; la seconde tourne d'abord sur place, puis la suit
      pose(de.clone().lerp(c2, k ? v * v * v : v), q)
      // derrière elle, à l'arrière (en aval)
      b.racine.position.lerpVectors(p0, new Vector3(c2.x, EAU, c2.z + demi + 0.35), Math.min(1, v * 1.4))
      if (v > 0.71) b.racine.position.z = o.position.clone().add(milieu.clone().applyQuaternion(q)).z + demi + 0.35
    })
    fonds.delete(c)
  }))
}
async function suivreLeChoix(v: string): Promise<void> {
  // `aLEst` : la voie finie, Plume est de l'autre côté ; le guidage dit le but suivant (auBoutDuPont).
  if (v === 'jouer:lire-la-notice') { await solutionA(); aLEst = true }
  else if (v === 'aller:riviere.hutte') {
    // Plume suit Firmin jusqu'à sa hutte (B).
    if (!joue('chez-firmin')) await emporterLesPoutres()
    await solutionB()
    aLEst = !!etat.faits.passerelle
  } else if (v === 'jouer:proposer-la-passe') { await proposerLaPasse(); aLEst = true }
  else if (v === 'pas-encore' && autreIdee()) {
    // Lola, à la lucarne, a entendu : on la voit, elle dit où chercher.
    void voir('lucarne', 1.6)
    void gens.get('lola')!.vie.jouer('saluer')
    await dire(GUIDE.autreIdee.qui, GUIDE.autreIdee.texte, true)
  }
}

// ─── Reprendre où l'enfant s'est arrêté (lot CR2, src/reprise.ts) ───────────────────────────────────────────
// Un point est gardé chaque fois que l'enfant a la main : sur la rive, et entre deux poses dans chaque voie (planches,
// fagots, couches du barrage, troncs, morceaux du plan). Le moteur dit presque tout ; `plus` garde ce qu'il ne distingue
// pas : où l'on en est dans la page, quelle planche et quel fagot sont partis, ce qui a déjà été dit.
type Endroit = 'rive' | 'A' | 'B' | 'C' | 'grenier'
function garderIci(ou: Endroit): void {
  garder(etat, { ou, posees: [...posees], fagots: [...fagotsPartis], aLEst, butDit, firminInvite, traverseesFirmin })
}
/** Remonte la page d'après le moteur et le reste gardé, sans rien rejouer, puis rend la main là où l'enfant était. */
async function reprendre(plus: Record<string, unknown>): Promise<void> {
  const ou = (['A', 'B', 'C', 'grenier'] as const).find((x) => x === plus.ou) ?? 'rive'
  noter(`partie reprise (${ou}, ${etat.lieu})`)
  aLEst = plus.aLEst === true
  butDit = plus.butDit === true
  firminInvite = plus.firminInvite === true
  traverseesFirmin = Number(plus.traverseesFirmin) || 0
  // Les choses déjà posées.
  for (const id of new Set(mots(plus.posees).filter((x) => ORDRE.includes(x)))) {
    const fente = places.suivant()
    if (!fente) break
    const g = porterPlanche(id, fente)
    g.jouer(g.duree)
    places.occupes.add(fente)
    posees.push(id)
  }
  for (const id of new Set(mots(plus.fagots).filter((x) => FAGOTS.includes(x)))) {
    const place = TAS_CHANTIER[saulesApportes.length]
    if (!place) break
    const o = HM(`fagot.${id}`), [x, z, y] = place
    tas.splice(tas.indexOf(id), 1)
    fagotsPartis.add(id)
    saulesApportes.push(o)
    o.position.set(x, HU.sol(x, z) + y, z)
  }
  tas.forEach((id, k) => HM(`fagot.${id}`).position.copy(TAS[k]))
  if (joue('le-plan-du-barrage')) { chantier.montrer(true); planHutte.racine.visible = true }
  voirBarrage()
  voirPasserelle()
  radeau.montrer(etatDuRadeau(), etat.sacoche.includes('corde') ? 'corde' : 'lianes')
  for (const [fin, debut] of PAIRES) if (joue(`recoller.${fin}`)) {
    const o = GR.morceau(fin), c = GR.dansLaCase(debut)
    o.position.copy(c.pos)
    o.tour.copy(c.q)
    recolles.add(fin)
  }
  etatDuPont()
  // Les gens de la rive, d'après la voie prise (là où la dernière scène les a laissés).
  const v = voie(), aLaDispute = propose('la-dispute')
  plume.racine.position.copy(aLEst ? auSol(6.6, 0.95) : auSol(...(aLaDispute ? AU_BOUT_DU_CHEMIN : CARREFOUR)))
  lacets.set(plume, aLEst ? Math.PI / 2 : 1.9)
  lolaALaLucarne(!joue('plan-recolle'))
  firmin.racine.visible = true
  lacets.set(augustin, 1.3)
  const nageant = (id: string, p: Vector3, lacet: number) => amener(id, 'riviere.rive-ouest', p, lacet, true)
  if (v === 'aucune') {
    auxPoutres()
    tirage = aLaDispute
    if (aLaDispute) fachesTousDeux()
    else for (const b of [augustin, firmin]) tourner(b, plume.racine.position)
  } else if (firminPorte()) {
    nageant('firmin', PLACES.firmin.clone().setY(EAU), -2.6)
    nageant('brindille', new Vector3(-0.9, EAU, 1.9), 2.6)
    nageant('copeau', new Vector3(1.1, EAU, 2.05), -2.7)
    for (const id of ['augustin', 'firmin']) humeurs.set(id, { content: 1 })
  } else if (v === 'augustin') {
    for (const id of ['firmin', 'brindille', 'copeau'] as const) nageant(id, BOUDENT[id].clone(), 0)
    castorsDos()
  } else amener('firmin', 'riviere.hutte', FIRMIN_H.clone().setY(HU.sol(FIRMIN_H.x, FIRMIN_H.z)), 0.6)
  if (v === 'augustin' && etat.faits['pont.etat'] === 'repare') { monde.train.roule = true; monde.train.depart = horloge }

  if (ou === 'A') {
    augustin.racine.position.copy(PLACES.augustinPoutre)
    plume.racine.position.copy(PLACES.plumeAttente)
    lacets.set(plume, Math.PI / 2)
    cam.poser(VUES.pont)
    await fondu(0)
    await solutionA(true)
    aLEst = true
  } else if (ou === 'B') {
    await solutionB()
    aLEst = true
  } else if (ou === 'C') {
    cam.poser(VUES.carrefour)
    await fondu(0)
    await solutionC(true)
    return finir()
  } else if (ou === 'grenier') {
    cam.poser(VUES.carrefour)
    await fondu(0)
    await auGrenier()
  } else if (!aLEst || pontPraticable()) {
    cam.poser(VUES[aLEst ? 'est' : aLaDispute ? 'appels' : 'carrefour'])
    await fondu(0)
  }
  // (Voie B, de l'autre côté : auBoutDuPont rouvre l'image chez les castors.)
  return rive()
}
async function partie(reprise: Point | null): Promise<void> {
  for (const id of ['vide-grenier', 'copeau'] as const) if (jeuDemande(id)) await jouerAPart(id, dire)
  const repris = relireEtat(H, reprise)
  if (repris) { etat = repris; return reprendre(reprise!.plus) }
  if (APRES_TEMPETE) return apresLaNuit()
  if (ESSAI_FIRMIN) {
    firmin.racine.visible = true
    firmin.racine.position.y = EAU
    lolaALaLucarne(false)
    plume.racine.position.copy(auSol(...CARREFOUR))
    etatDuPont()
    await fondu(0)
    return rive()
  }
  // Arrivée revue (21/12) : plus loin, Augustin et Firmin se disputent déjà, chacun tirant sur sa poutre.
  auxPoutres()
  fachesTousDeux()
  tirage = true
  await fondu(0)
  await sautiller(plume, [auSol(-10.5, 0.86), auSol(-8.6, 0.86)])
  // T1 : les deux appels (le moteur les joue en arrivant).
  if (ESSAI_LIANE) { etat = play(H, etat, ctx, { type: 'aller', vers: 'riviere.rive-ouest' }); tirage = false; await solutionC(); return finir() }
  await arriver('riviere.rive-ouest')
  return rive()
}
/** TJ-R : le matin après la tempête. Plume revient du village par le chemin de Mirabou ; à la berge, Augustin et
 *  Firmin, côte à côte (le moteur joue `voisins-apres-la-tempete` en arrivant) ; puis la rive en carrefour libre. */
async function apresLaNuit(): Promise<void> {
  // Firmin nage déjà (il ne sort pas la tête comme à la découverte) ; Lola à la lucarne tant que le plan n'est pas recollé.
  firmin.racine.visible = true
  firmin.racine.position.y = EAU
  lolaALaLucarne(!joue('plan-recolle'))
  await intertitre('Le matin, après la tempête…')
  await fondu(0)
  await sautiller(plume, [auSol(-10.5, 0.86), auSol(-8.6, 0.86), auSol(...CARREFOUR)])
  lacets.set(plume, 1.9)
  await arriver('riviere.rive-ouest')
  // Firmin revient nager à sa place (sinon le tas de poutres le cache dans la vue du carrefour).
  void nager(firmin, PLACES.firmin.clone(), 2.0)
  return rive()
}
async function finir(enTrain = false): Promise<void> {
  // Pour la page qui enchaîne (jouer.html) : par où Plume arrive à la rive est, la voie de la rivière, le vieux plan.
  const arrivee = etat.lieu === 'riviere.berge-aux-saules' ? 'radeau' : etat.faits['pont.etat'] === 'repare' ? 'pont' : 'passerelle'
  // Vers le chemin de l'est : par le pont s'il est là, sinon par la passerelle des castors (en amont).
  if (enTrain) {
    // Elle y est déjà : le petit train l'a déposée à la halte.
  } else if (etat.lieu === 'riviere.berge-aux-saules') {
    // Lot JC : le radeau a accosté au débarcadère, juste sous la halte.
  } else if (ici === 'riviere.rive-ouest' && plume.racine.position.x > 5) {
    // Déjà au bout du pont (guidage) : quelques pas sur le chemin.
    void voir('est', 1.4)
    await sautiller(plume, [auSol(7.6, 0.9)], 0.4)
  } else if (ici === 'riviere.hutte' && plume.racine.position.x > 3) {
    // Voie B : déjà de l'autre côté, chez les castors ; quelques pas vers le chemin de berge.
    await sautiller(plume, [auSol(...CHEMIN_DE_BERGE)], 0.4)
  } else if (pontPraticable()) {
    void voir('traverse', 2.0)
    await sautiller(plume, [auSol(-6.0, 0.86), new Vector3(-5.3, PASSE_Y, 0.72), new Vector3(-0.3, PASSE_Y, 0.72), new Vector3(5.2, PASSE_Y, 0.86), auSol(7.6, 0.9)], 0.4)
  } else {
    await parChezLesCastors([7.6, 0.9, Math.PI / 2], 'est')
  }
  if (etat.lieu === 'riviere.hutte') passer('riviere.rive-ouest')
  if (etat.lieu !== 'riviere.rive-est') await arriver('riviere.rive-est')
  if (!enTrain) await attendre(1.2)
  const fini = enTrain ? 'Le petit train a passé la rivière !' : etat.faits.radeau === 'au-ponton' && etat.faits['pont.etat'] !== 'repare' && !etat.faits.passerelle ? 'Le radeau des écureuils a traversé !'
    : etat.faits['voisins.reconcilies'] ? 'Augustin et Firmin sont réconciliés !'
    : etat.faits['pont.etat'] === 'repare' ? 'Le pont est réparé !' : 'Le barrage des castors tient bon !'
  if (ENCHAINE) { await fondu(1); souvenirs.retenir(H, DEPART, etat, arrivee); return signalerFin({ vers: 'rive-est', arrivee, ...pourLaSuite(), ...(enTrain ? { train: '1' } : {}) }) }
  $('#fin p').textContent = fini
  $('#fin').hidden = false
}
// Le chemin de l'est, qui monte vers la forêt (une zone serrée sur le chemin, au bout du pont).
{
  const z = new Group()
  z.position.set(8.2, hauteur(8.2, 0.9), 0.9)
  const m = new Mesh(new BoxGeometry(1.0, 0.08, 0.7), new MeshStandardMaterial({ visible: false }))
  z.add(m)
  ouest.add(z)
  ajouts['chemin-est'] = z
}
// Le chemin du village (PF3), par où Plume est arrivée : une zone serrée sur le chemin, à l'ouest.
{
  const z = new Group()
  z.position.set(-9.6, hauteur(-9.6, 0.86), 0.86)
  z.add(new Mesh(new BoxGeometry(1.0, 0.08, 0.7), new MeshStandardMaterial({ visible: false })))
  ouest.add(z)
  ajouts['chemin-village'] = z
}
// Le sentier des grottes (lot CR7) : une zone serrée sur le sentier, à gauche du moulin ; le panneau se touche aussi.
{
  const z = new Group()
  z.position.set(-11.95, hauteur(-11.95, -3.6), -3.6)
  z.add(new Mesh(new BoxGeometry(1.0, 0.08, 1.8), new MeshStandardMaterial({ visible: false })))
  ouest.add(z)
  ajouts['chemin-grottes'] = z
}
// Le sentier de la berge aux saules (lot JC) : une zone serrée sur le sentier, là où il quitte la rive vers l'aval.
{
  const z = new Group()
  z.position.set(-6.9, hauteur(-6.9, 4.2), 4.2)
  z.add(new Mesh(new BoxGeometry(1.0, 0.08, 1.0), new MeshStandardMaterial({ visible: false })))
  ouest.add(z)
  ajouts['chemin-berge'] = z
}
$('#rejouer').onclick = () => location.reload()
$('#recommencer').onclick = () => location.reload()
$('#journal-btn').onclick = () => { $('#journal').hidden = !$('#journal').hidden }

// ─── Toucher ─────────────────────────────────────────────────────────────────────────────────────
const rayon = new Raycaster()
let appui: { x: number; y: number } | null = null
const versRayon = (e: PointerEvent) => { const r = canvas.getBoundingClientRect(); rayon.setFromCamera(new Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1), R.camera) }
canvas.addEventListener('pointerdown', (e) => {
  appui = { x: e.clientX, y: e.clientY }
  doigtPose = e
  // Le radeau attaché : l'enfant qui appuie dessus pousse tout de suite (pas besoin de lâcher pour choisir).
  if (surLeChantier && etat.faits['radeau.attache'] && pret && touche && !relecture && surRadeau(e.offsetX, e.offsetY)) { versRayon(e); if (!surLePapier(rayon)) touche({ vers: 'radeau' } as Touchable) }
})
for (const fin of ['pointerup', 'pointercancel']) addEventListener(fin, () => (doigtPose = null), true)
// Au grenier, ce que le puzzle ne prend pas peut faire une farce (le bric-à-brac, juste pour le plaisir) ; le verrou
// commun (src/farces.ts) : jamais pendant une réplique, un défi (lire de près), un geste (un morceau tenu), dans le noir.
const farcesOuvertes = () => farcesOuvertesCommun({ ailleurs: !FARCES[ici], noir, parle: !!voix.parle, defi: !!aLu || !$('#lecture-pres').hidden, geste: !!tenu || !!maintenu || !!noeud || suivreLiane })
/** Les personnages à toucher pour rire (src/drole.ts) : même verrou que les farces, dans tous les lieux. */
const droles = new Droles(() => gens)
const drolesOuverts = () => farcesOuvertesCommun({ noir, parle: !!voix.parle, defi: !!aLu || !$('#lecture-pres').hidden, geste: !!tenu || !!maintenu || !!noeud || suivreLiane || !!liane.enRoute })
canvas.addEventListener('pointermove', (e) => {
  if (e.pointerType !== 'mouse') return
  versRayon(e)
  // Lot JC : à la souris, la main « prend » quand on survole le radeau qu'on peut tenir ou pousser (rien ne brille).
  if (maintenu && !surLePapier(rayon)) { canvas.style.cursor = surRadeau(e.offsetX, e.offsetY) ? 'grab' : ''; return }
  if (surLePapier(rayon)) { nav.survoler(null); canvas.style.cursor = 'pointer'; return }
  const n = !!nav.survoler(pret && touche ? rayon : null)
  const f = !!FARCES[ici]?.survoler(!n && farcesOuvertes() ? rayon : null)
  const d = !n && !f && drolesOuverts() && droles.survoler(rayon)
  canvas.style.cursor = n || f || d ? 'pointer' : ''
})
canvas.addEventListener('pointerleave', () => { nav.survoler(null); FARCES[ici]?.survoler(null); canvas.style.cursor = '' })
nav.prendre = (t) => { if (pret && touche) touche(t) }      // touchée pendant qu'on parlait encore (src/passer.ts)
canvas.addEventListener('pointerup', (e) => {
  if (!appui || Math.hypot(e.clientX - appui.x, e.clientY - appui.y) > 8) return
  versRayon(e)
  if (liane.enRoute) { if (liane.toupie()) noter('toupie !'); return }
  if (surLePapier(rayon)) return void relirePapier()
  const lu = pret && touche ? pres.touche(rayon) : null
  const t = lu ? { vers: lu } : pret && touche ? nav.toucher(rayon) : null
  if (t) return touche!(t)
  const f = farcesOuvertes() ? FARCES[ici].toucher(rayon) : null
  if (f) return noter(`farce (${ici}) : ${f}`)
  // Le doigt juste à côté de ce que l'histoire attend (mais pas s'il visait une farce que la réplique en cours fait attendre).
  const u = pret && touche && !FARCES[ici]?.vise(rayon) ? nav.aCote(rayon) : null
  if (u) return touche!(u)
  // Un personnage touché pour rire (src/drole.ts), en dernier : partout, même sans farces dans le lieu.
  const r = drolesOuverts() ? droles.toucher(rayon) : null
  if (r) void dire(r.qui, r.texte)
})

// ─── L'image ─────────────────────────────────────────────────────────────────────────────────────
const tete = (b: Personnage) => b.versMonde(b.position('head'))
// Ce qu'on entend ici (src/ambiance-lieux.ts).
const son = new SonDesLieux({ muet: params.has('muet'), parle: () => !!voix.parle, lieu: () => `${ici}${etat.moment === 'soir' ? '@soir' : ''}`, defi: () => !$('#lecture-pres').hidden || pres.ouvert })
function image(dt: number): void {
  son.image(dt)
  horloge += dt
  leChat.image(horloge)
  // Le plan lu au milieu d'un geste : ce qui bougeait attend.
  const gel = relecture
  if (gel) for (const a of attentes) a.fin += dt
  const prets = attentes.filter((a) => horloge >= a.fin)
  attentes = attentes.filter((a) => horloge < a.fin)
  for (const a of prets) a.tenir()
  voix.image(dt)
  rappelerLePapier()
  cam.image(dt)
  if (suivreLiane) cam.poser(liane.vue(cam.vue(), dt), true)
  pres.image(dt)
  // La caméra ne passe pas sous le sol ni sous l'eau de la rivière (commun né à la berge aux saules) ; les autres lieux
  // (hutte, boulangerie, grenier) ont leur propre repère.
  if (ici === 'riviere.rive-ouest') garderAuDessus(R.camera.position, (x, z) => Math.max(hauteur(x, z), niveau(z)))
  if (!gel) for (const [b, tr] of trajets) {
    tr.t += avance(tr.s, dt)
    const a = tr.s.a(tr.t)
    b.racine.position.copy(a.pos)
    lacets.set(b, a.lacet)
    if (a.fini) { trajets.delete(b); tr.tenir() }
  }
  if (!gel) for (const k of taches) { k.t += dt; k.f(Math.min(1, k.t / k.d)) }
  const finies = taches.filter((k) => k.t >= k.d)
  taches = taches.filter((k) => k.t < k.d)
  for (const k of finies) k.tenir()
  for (const [b, n] of nages) {
    n.t += dt
    const u = lisse(Math.min(1, n.t / n.d))
    b.racine.position.lerpVectors(n.de, n.a, u)
    if (n.t >= n.d) { nages.delete(b); n.tenir() }
  }
  for (const [o, g] of glisses) {
    g.t += dt
    const u = lisse(Math.min(1, g.t / g.d))
    o.position.lerpVectors(g.de, g.a, u)
    o.position.y += Math.sin(u * Math.PI) * 0.06
    if (g.t >= g.d) { glisses.delete(o); g.tenir?.() }
  }
  if (pousse) {
    // Le fagot reste devant Plume, le long du chemin, couché dans le sens de la marche.
    const p = plume.racine.position
    let best = 0, d = Infinity
    pousse.chemin.forEach((c, k) => { const e = (c.x - p.x) ** 2 + (c.z - p.z) ** 2; if (e < d) { d = e; best = k } })
    // Il prend son avance peu à peu (2 m/s au plus), sans saut au départ.
    const s = Math.min(pousse.long.at(-1)!, pousse.long[best] + pousse.avance, (pousse.o.racine.userData.s ?? 0) + 2 * dt)
    const { p: q, dir } = surChemin(pousse.chemin, pousse.long, s)
    const o = pousse.o
    if (s > (o.racine.userData.s ?? 0)) { o.position.copy(q); o.racine.rotation.y = Math.atan2(dir.x, dir.z); o.racine.userData.s = s }
  }
  for (const p of pistes) { p.t += dt; p.f(Math.min(p.t, p.d)); if (p.t >= p.d) { pistes.delete(p); p.tenir() } }
  if (tenu) {
    // Le morceau tenu se tourne vers la caméra, devant les ailes : sa moitié de mot se lit toujours (avant, l'aile la
    // cachait selon l'angle).
    const p = pres.ouvert ? aCote() : dansLesAiles(), n = R.camera.position.clone().sub(p).normalize()
    tenu.position.lerp(p.addScaledVector(n, pres.ouvert ? 0 : 0.12), Math.min(1, dt * 10))
    tenu.tour.slerp(FACE.setFromUnitVectors(HAUT, n).multiply(GR.dansLaCase(PAIRES[0][1]).q), Math.min(1, dt * 8))
    tenu.racine.updateMatrixWorld(true)
  }
  // J1 : la lucarne s'ouvre ou se ferme doucement ; les poutres tirées, ou qui bougent (l'urgence).
  monde.lucarne += Math.sign(lucarneVise - monde.lucarne) * Math.min(Math.abs(lucarneVise - monde.lucarne), dt / 0.9)
  bouge = Math.max(0, bouge - dt)
  const va = Math.sin(horloge * 3.1)
  monde.poutres = tirage ? { augustin: -0.07 * (1 + va), firmin: -0.07 * (1 - va) } : bouge > 0 ? { augustin: 0.09 * Math.sin(horloge * 7) * Math.min(1, bouge), firmin: 0.11 * Math.sin(horloge * 6 + 1) * Math.min(1, bouge) } : { augustin: 0, firmin: 0 }
  // Firmin sort la tête de l'eau (il remonte en une seconde), puis nage sur place.
  if (sortir) { sortir.t += dt; firmin.racine.position.y = EAU - 0.9 * Math.max(0, 1 - sortir.t); if (sortir.t > 1) sortir = null }
  if (ici === 'riviere.rive-ouest') liane.image(horloge, dt)
  CHANTIERS[ici]?.image(horloge)
  // Sur le dos de Firmin : le trajet tient Plume et Firmin, la caméra les suit.
  if (ici === 'riviere.rive-ouest') {
    const caps = dosFirmin.image(horloge, dt, R.camera.position)
    if (caps) { lacets.set(firmin, caps.firmin); lacets.set(plume, caps.plume) }
    if (suivi) {
      suivi.t += dt
      const k = lisse(Math.min(1, suivi.t / 2.4)), v = cam.ajuster(dosFirmin.vue())
      cam.poser(v.map((x, i) => suivi!.depuis[i] + (x - suivi!.depuis[i]) * k), true)
    }
  }
  const parle = voix.parle?.qui
  for (const [id, g] of gens) {
    if (!ICI(g.b)) continue
    g.vie.image(dt)
    if (id === 'plume' && anim) continue        // le geste porter-poser tient le corps de Plume
    const l = lacets.get(g.b)
    if (l !== undefined) g.b.racine.rotation.y = l
    g.b.racine.updateMatrixWorld(true)
    const autre = parle && parle !== id && gens.get(parle) && ICI(gens.get(parle)!.b) ? tete(gens.get(parle)!.b) : null
    const regard = id === 'plume' ? (regardPlume ? tete(regardPlume) : autre ?? R.camera.position) : autre ?? tete(plume)
    const tr = trajets.get(g.b)
    vivre(g.b, g.vie, { t: horloge, regard, ecoute: !!parle, humeur: humeurs.get(id) ?? { content: 0.5 }, bouche: voix.bouche(id), fond: nageurs.has(id) ? fonds.get(id) ?? 'nager' : undefined, plus: tr ? [{ nom: 'accroupir', u: tr.s.a(tr.t).accroupi }] : [] })
  }
  if (ici === 'riviere.rive-ouest') liane.apres()
  if (anim) {
    anim.t = Math.min(anim.t + (gel ? 0 : dt), anim.jusqua)
    anim.g.jouer(anim.t)
    if (anim.t >= anim.jusqua) { const p = anim.puis; anim = null; p() }
  }
  if (ici !== 'riviere.grenier') FARCES[ici]?.image(horloge, dt)   // le grenier anime les siennes (GR.image)
  if (ici === 'riviere.rive-ouest') {
    papier.image(dt)
    animer(poses, horloge)
    monde.image(horloge)
    // Lot JC : le radeau (il tangue sur l'eau), ceux qui sont dessus pendant la traversée, la corde qu'on noue.
    radeau.placer(horloge)
    if (passagers) A_BORD.forEach(([id, d]) => { const b = B(id); b.racine.position.copy(radeau.dessus()).add(d.clone().applyQuaternion(radeau.groupe.quaternion)); lacets.set(b, radeau.groupe.rotation.y + Math.PI / 2) })
    if (noeud) { noeud.nouer.image(horloge); noeud.corde.image(horloge) }
    if (cordeTenue) M('corde').position.lerp(dansLesAiles().add(R.camera.position.clone().sub(plume.racine.position).setY(0).setLength(0.3)).add(new Vector3(0, -0.08, 0)), Math.min(1, dt * 12))
  }
  else if (ici === 'riviere.cascade') coin?.image(horloge, dt)
  else if (ici === 'riviere.hutte') HU.image(horloge)
  else if (ici === 'riviere.grenier') GR.image(horloge)
  else animer(posesB, horloge)
  nav.image(horloge, R.camera)
  noir += Math.sign(noirVise - noir) * Math.min(Math.abs(noirVise - noir), dt / 0.7)
  $('#fondu').style.opacity = String(noir)
  if (noirTenir && noir === noirVise) { const t = noirTenir; noirTenir = null; t() }
  LIEUX[ici].masque.image(R.camera.position, [plume.racine.position.clone().setY(plume.racine.position.y + 0.3)])
}
let avant = performance.now()
R.renderer.setAnimationLoop(() => {
  const now = performance.now()
  const dt = Math.min(Math.max((now - avant) / 1000, 0), 0.2)
  avant = now
  image(dt * VITE)
  R.renderer.render(R.monde, R.camera)
})
void partie(await departDonne())

// Pour le robot (outils/jouer-pont.cjs) : ce que la page montre, et où toucher à l'écran.
declare global { interface Window { pont: unknown } }
window.pont = {
  chat: () => leChat.groupe.getWorldPosition(new Vector3()).toArray(),
  etat: () => ({
    papier: papier.visible,
    ici, lieu: etat.lieu, jour: etat.jour, moment: etat.moment, pret, ouverts: nav.ouverts.map((t) => t.vers), boutons: Array.from(document.querySelectorAll<HTMLButtonElement>('#choix-ecrit button')).map((b) => b.dataset.choix), posees: [...posees], pont: etat.faits['pont.etat'], planches: etat.faits['pont.planches'],
    crans: etat.faits['barrage.crans'] ?? 0, chantierATrois: cransDuChantier(), fagots: etat.faits['barrage.fagots'] ?? 0, chantier: [...chantier.posees], barrage: etat.faits.barrage ?? 'ouvert', passerelle: !!etat.faits.passerelle, reconcilies: !!etat.faits['voisins.reconcilies'], roue: monde.roue,
    choix: boutonsChoix.hidden ? [] : Array.from(boutonsChoix.querySelectorAll('button'), (b) => (b as HTMLButtonElement).dataset.vers), traversee: etat.journal.some((j) => j.evenements.some((v) => v.id === 'riviere.traversee')), joues: { ...etat.joues },
    radeau: etatDuRadeau(), troncs: Number(etat.faits['radeau.troncs'] ?? 0), corde: etat.sacoche.includes('corde'), maintenir: maintenu ? maintenu.p : null, noeud: !!noeud, cordeTenue, relecture,
    liane: { enRoute: liane.enRoute, toupies: liane.toupies, phases: liane.balancoires.map((x) => x.phase), s: liane.balancoires[1].s },
    plume: plume.racine.position.toArray(), voie: voie(), dos: { enRoute: dosFirmin.enRoute, u: dosFirmin.u, plongee: dosFirmin.plongee, fois: traverseesFirmin, x: plume.racine.position.x, firmin: firmin.racine.position.toArray(), os: Object.fromEntries(['head', 'chest', 'hips', 'tail', 'footL', 'handL'].map((n) => [n, firmin.os[n] ? firmin.position(n).toArray().map((v) => +v.toFixed(3)) : null])) }, morceaux: Number(etat.faits['plan.morceaux'] ?? 0), sait: [...etat.sait], lucarne: monde.lucarne, pietons: monde.pietons,
    mains: [...etat.mains], lecture: !$('#lecture-pres').hidden, enCours: etat.enCours?.moment ?? null, bulle: $('#bulle').hidden ? null : $('#dit').textContent, fin: !$('#fin').hidden, noir, journal: [...journal],
  }),
  ou: (vers: string) => nav.ecran(vers, R.camera, canvas),
  /** Au point (x, y) de l'image : ce que la page prendrait, et le tronc du tas que l'on voit vraiment là (outils/viser-troncs.cjs). */
  viser: (x: number, y: number) => {
    const r = canvas.getBoundingClientRect()
    rayon.setFromCamera(new Vector2(((x - r.left) / r.width) * 2 - 1, -((y - r.top) / r.height) * 2 + 1), R.camera)
    const h = rayon.intersectObjects(TRONCS.map((k) => M(`tronc.${k}`).racine), true)[0]
    const k = h && TRONCS.find((k) => { let o: Object3D | null = h.object; while (o && o !== M(`tronc.${k}`).racine) o = o.parent; return !!o })
    return { pris: nav.toucher(rayon)?.vers ?? null, vu: k ? `tronc:${k}` : null }
  },
  ordre: () => [...ORDRE],
  /** Le passage de Gribouille (outils/jouer-passages.cjs). */
  passage: () => ({ coin: !!coin, lire: !!aLu && !$('#lecture-pres').hidden, panneau: panneauOuvert(), souvenir: aLeSouvenir() }),
  /** Lire de près pour choisir : la hauteur des mots à l'écran (null : pas ouvert). */
  pres: () => pres.etat(),
  paires: () => PAIRES.map((x) => [...x]),
  /** Le bric-à-brac du grenier : les farces, où toucher chacune à l'écran, celles qui ont été jouées. */
  farces: () => ({ noms: [...(FARCES[ici]?.noms ?? [])], jouees: FARCES[ici]?.jouees() ?? [], ouvertes: farcesOuvertes() }),
  // Hors de l'écran, ou là où ce qui est utile prend le doigt d'abord (comme la tournée) : null.
  ouFarce: (nom: string) => { const p = FARCES[ici].milieu(nom).project(R.camera); if (Math.abs(p.x) > 1 || Math.abs(p.y) > 1 || p.z > 1) return null; rayon.setFromCamera(new Vector2(p.x, p.y), R.camera); if (nav.toucher(rayon)) return null; const r = canvas.getBoundingClientRect(); return { x: r.left + ((p.x + 1) / 2) * r.width, y: r.top + ((1 - p.y) / 2) * r.height } },
  places: () => ({ ...PONT_TROIS_VOIES.PLACES_DU_BARRAGE }),
  chantierATrois: () => CHANTIER_A_TROIS,
  /** Lot JC : où est le radeau à l'écran (pour y garder le doigt)  (et le plan se touche par `ou('plan')`). */
  ouRadeau,
  /** Le milieu du plan des écureuils à l'écran (il se touche même quand rien d'autre n'est ouvert). */
  ouPlan: () => { const v = new Box3().setFromObject(PLAN_RADEAU.objet.racine).getCenter(new Vector3()).project(R.camera); const r = canvas.getBoundingClientRect(); return { x: r.left + ((v.x + 1) / 2) * r.width, y: r.top + ((1 - v.y) / 2) * r.height } },
  bons: () => [...(ix.defis.get('liste-des-fagots')!.attendu as { bons: string[] }).bons],
  figer: () => R.renderer.setAnimationLoop(null),
  avancer: (s: number, pas = 1 / 30) => { for (let t = 0; t < s; t += pas) image(pas); R.renderer.render(R.monde, R.camera) },
  rendre: () => R.renderer.render(R.monde, R.camera),
  /** Pour regarder un endroit précis (captures) : [œil x, y, z, cible x, y, z]. */
  poserVue: (v: number[]) => { cam.poser(v); R.renderer.render(R.monde, R.camera) },
  boite: (nom: string) => { const o = LIEUX[ici].objet(nom)?.racine as Object3D | undefined; return o ? new Box3().setFromObject(o) : null },
}
