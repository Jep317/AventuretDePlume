// Le pont du moulin, JOUABLE, branché sur le moteur (src/adventure/histoire/pont.ts) : la tranche 2 entière.
// Ce fichier monte la rive, garde l'état et fait vivre l'image ; chaque voie ou rencontre a le sien (pont-*.ts, pont-page.ts dit ce
// qu'elles partagent).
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
import { CHEMINS } from './chemins-dits.textes'
import { mainApres } from './la-main'
import { joindreAiles } from './deux-mains'
import { Aides } from './aides'
import { SonDesLieux } from './ambiance-lieux'
import { Box3, BoxGeometry, Color, DirectionalLight, Fog, Group, Mesh, MeshStandardMaterial, Raycaster, Vector2, Vector3, type Object3D } from 'three'
import { begin, listActions, play, start, step, waiting } from '../../../src/adventure/noyau/actions'
import { evalCondition, indexOf, newGame } from '../../../src/adventure/noyau/etat'
import { search } from '../../../src/adventure/noyau/explorer'
import { textToShow } from '../../../src/adventure/noyau/textes'
import { upToTranche } from '../../../src/adventure/noyau/tranche'
import type { Contexte, Etat, Moment } from '../../../src/adventure/noyau/types'
import { mayBeSpoken } from '../../../src/adventure/noyau/voix'
import { AVENTURE } from '../../../src/adventure/histoire'
import { CHANTIER_A_TROIS, RAPPEL_DU_CHANTIER, SORTES } from '../../../src/adventure/histoire/chantier'
import { PONT_TROIS_VOIES, RAPPELS_DU_PONT } from '../../../src/adventure/histoire/pont'
import andika from '../../../node_modules/@fontsource/andika/files/andika-latin-400-normal.woff2?inline'
import attachee from '../../../node_modules/@fontsource/playwrite-fr-trad/files/playwrite-fr-trad-latin-400-normal.woff2?inline'
import { Camera } from './camera'
import { apresLaTempete, reconcilier } from './apres-tempete'
import { separerArbres } from './arbres'
import { ajouter, animer, lire as lireDecor, placer, type Pose } from './decor'
import { depart as departDonne, ENCHAINE, relireEtat, signalerFin } from './enchaine'
import { $, params, signaler, surErreur, tenirJournal, VERSION, viserDuDoigt } from './page'
import { preparerDire } from './parole'
import { chargerPolices } from './polices'
import { souvenirs } from './souvenirs'
import type { Point } from './reprise'
import { monterHutte } from './hutte-monde'
import { ecrireMots, monterGrenierJeu } from './grenier'
import { PENOMBRE } from './grenier-monde'
import { farcesOuvertes as farcesOuvertesCommun, lireFarces, monterFarces, type Farces } from './farces'
import { ANIMS_RIVIERE, farcesAvecFlotte } from './riviere-farces'
import { meublesDuChantier } from './chantier-a-trois'
import { ChantierDuBarrage, MEUBLES_CHANTIER } from './barrage-plan'
import type { EtatBarrage } from './barrage'
import { ChoixDePres } from './choix-de-pres'
import { Lecture, ecrire, type Style } from './lire'
import { Maintenir } from './maintenir'
import { Masque } from './masque'
import { Corde, Nouer } from './corde'
import { Radeau } from './radeau'
import { ecarter, PLACE } from './ecart'
import { Navigation, jalonner, type DeclLieu, type ObjetLieu, type Touchable } from './navigation'
import { cacherBoutons, montrerBoutons, presserBouton, type Option } from './boutons'
import { BOUTON_TRAIN, prendreLeTrain } from './prendre-train'
import { boutonCarnet, JEU as SIESTES, LeChat, LIRE_LE_CARNET, ouvrirLeCarnet, TOUCHER as CHAT_QUI_DORT, trouverLeChat } from './siestes'
import { boutonDuJeu, jeuDemande, jouerAPart } from './jeux-a-part'
import { garesOuvertes, type Gare } from '../../../src/adventure/histoire/train'
import { ARelire } from './a-relire'
import { DELAIS, relancer, type Relance } from './relance'
import { Personnage } from './personnage'
import { Emplacements } from './poser'
import { octets, rendu } from './rendu'
import { monterRiviere } from './riviere-monde'
import { monterRocher, solCascade } from './cascade'
import type { Coin } from './passage-coin'
import { rocherPousse } from './passage-rocher'
import { motsVisibles } from './passage-jeu'
import { aLeSouvenir } from './passages'
import { JEU as LINO_LIT } from './lino-lit'
import { panneauOuvert } from './panneau'
import { EAU, hauteur, niveau, SENTIER_GROTTES } from './riviere-relief'
import { garderAuDessus } from './relief'
import { Tableau, type DefTableau, type Objet, type Ressources } from './tableau'
import { avance, enRoute, type Trajet } from './envolee'
import { Attentes, Durees } from './temps-page'
import { VIF, Vivant, vivre, type FormeSaut } from './vie'
import { Voix } from './voix'
import { Droles } from './drole'
import { Passage } from './bateau-papier'
import { type AChoisir, type Anim, type Cle, type Ecrit, type Lieu, VITE, type PagePont } from './pont-page'
import { monterDispute } from './pont-dispute'
import { monterPlanches } from './pont-planches'
import { monterFagots } from './pont-fagots'
import { monterVillage } from './pont-village'
import { monterLeGrenier } from './pont-grenier'
import { monterChantiers } from './pont-chantier'
import { monterDeuxMots } from './pont-deux-mots'
import { monterRadeau } from './pont-radeau'
import { monterFirmin } from './pont-firmin'
import { monterRencontres } from './pont-rencontres'
import { monterChoix } from './pont-choix'
import { monterReprise } from './pont-reprise'
import { partieDePromenade, resteDePromenade } from './pont-promenade'
import { SUITE_FERMEE } from './chemins-dits.textes'
import './page.css'
import './tri.css'
import './arrivee.css'
import './gestes-pont.css'
import { lisseBrut } from './courbes'

const ENFANTS = ['leo', 'lola', 'lili', 'lino', 'lulu']
const GLB = import.meta.glob(['../modele/{plume,augustin,firmin,brindille,copeau,rosalie,leo,lola,lili,lino,lulu,noisette,moka}/{plume,augustin,firmin,brindille,copeau,rosalie,leo,lola,lili,lino,lulu,noisette,moka}.glb', '../modele/plume/sacoche.glb', '../modele/objets/{arbre_sapin,riviere_village,pont,pont_planche,pont_ratelier,poteau_notice,pont_repare,pont_casse,voie_*,petit_train,moulin,moulin_roue,village_arbre,pont_poutres,pont_poutre,pont_pietons,pont_pietons_poutre,pont_pietons_rondins,pont_pietons_gros_rondins,pont_pietons_main,pont_corde_chantier,pont_corde_courte,moulin_lucarne_battant,hutte,vieux_plan,place_papillon,boulangerie,lettre,chaise,quai_corde,alpage_panneau}.glb', '../modele/objets/{hutte,boulangerie,ile,barrage,berge}_*.glb', '../modele/objets/quai_{pot_fleurs,reverbere,banc,tonneau,panier_poissons}.glb', '../modele/objets/grenier*.glb'], { query: '?inline', import: 'default', eager: true }) as Record<string, string>
const PNG = import.meta.glob(['../modele/{plume,augustin,firmin,brindille,copeau,rosalie,leo,lola,lili,lino,lulu,noisette,moka}/{plume,augustin,firmin,brindille,copeau,rosalie,leo,lola,lili,lino,lulu,noisette,moka}.png', '../modele/plume/sacoche.png', '../modele/objets/{arbre_sapin,riviere_village,pont,pont_planche,pont_ratelier,poteau_notice,pont_repare,pont_casse,voie_*,petit_train,moulin,moulin_roue,village_arbre,pont_poutres,pont_poutre,pont_pietons,pont_pietons_poutre,pont_pietons_rondins,pont_pietons_gros_rondins,pont_pietons_main,pont_corde_chantier,pont_corde_courte,moulin_lucarne_battant,hutte,vieux_plan,place_papillon,boulangerie,lettre,chaise,quai_corde,alpage_panneau}.png', '../modele/objets/{hutte,boulangerie,ile,barrage,berge}_*.png', '../modele/objets/quai_{pot_fleurs,reverbere,banc,tonneau,panier_poissons}.png', '../modele/objets/grenier*.png'], { query: '?inline', import: 'default', eager: true }) as Record<string, string>
const FICHES = import.meta.glob(['../modele/{plume,augustin,firmin,brindille,copeau,rosalie,leo,lola,lili,lino,lulu,noisette,moka}/{plume,augustin,firmin,brindille,copeau,rosalie,leo,lola,lili,lino,lulu,noisette,moka}.json', '../modele/plume/sacoche.json', '../modele/objets/{arbre_sapin,riviere_village,pont,pont_planche,pont_ratelier,poteau_notice,pont_repare,pont_casse,voie_*,petit_train,moulin,moulin_roue,village_arbre,pont_poutres,pont_poutre,pont_pietons,pont_pietons_poutre,pont_pietons_rondins,pont_pietons_gros_rondins,pont_pietons_main,pont_corde_chantier,pont_corde_courte,moulin_lucarne_battant,hutte,vieux_plan,place_papillon,boulangerie,lettre,chaise,quai_corde,alpage_panneau}.json', '../modele/objets/{hutte,boulangerie,ile,barrage,berge}_*.json', '../modele/objets/quai_{pot_fleurs,reverbere,banc,tonneau,panier_poissons}.json', '../modele/objets/grenier*.json'], { import: 'default', eager: true }) as Record<string, unknown>
const res: Ressources = { glb: async (c) => octets(GLB['../modele/' + c]), fiche: async (c) => FICHES['../modele/' + c] }
const png = (c: string) => PNG['../modele/' + c]
surErreur(signaler)
await chargerPolices({ Andika: andika, 'Playwrite FR Trad': attachee })

// ─── Le moteur : la tranche du pont ; une partie menée jusqu'au lendemain de la fin du prologue, sur la place ─────
// Tranche 3 (lot JC) : la berge aux saules et le radeau des écureuils (solution C) se jouent sur cette page ; le chemin
// jusqu'au lendemain du prologue se cherche dans la tranche 2 (plus petite : la recherche reste rapide).
const H = upToTranche(AVENTURE, 3)
const H2 = upToTranche(AVENTURE, 2)
const ix = indexOf(H)
const ctx: Contexte = { compagnon: 'owl', portes: [], outils: [], version: VERSION }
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
// `#promenade&voie=…` : retourner au pont pour le plaisir (src/pont-promenade.ts).
const PROMENADE = params.has('promenade')
if (PROMENADE) etat = partieDePromenade(H, ctx, play(H, etat, ctx, { type: 'aller', vers: 'riviere.rive-ouest' }), params.get('voie'))
/** La partie telle que la page la fabrique : ce qui change ensuite, c'est l'enfant (src/souvenirs.ts). */
const DEPART = etat
const { journal, noter } = tenirJournal(18)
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

// ─── Ce que la page prête à ses morceaux ───
/** La page, telle que la reçoivent ses morceaux (src/pont-*.ts). */
const page: PagePont = {
  amener, sautiller, nager, derouler, montrerRelire, choisirDePres, changerDeLieu, attendreToucher, revenirAuPont, intertitre, lireDePres, ambiance,
  etatDuPont, voirBarrage, attendreGuide, relirePapier, voirPasserelle, finir, rive,
  get M() { return M },
  get PLACES() { return PLACES },
  get PASSE_Y() { return PASSE_Y },
  get lucarneVise() { return lucarneVise },
  set lucarneVise(v) { lucarneVise = v },
  get monde() { return monde },
  get B() { return B },
  get plume() { return plume },
  get auSol() { return auSol },
  get tourner() { return tourner },
  get augustin() { return augustin },
  get firmin() { return firmin },
  get gens() { return gens },
  get voir() { return voir },
  get dire() { return dire },
  get nageurs() { return nageurs },
  get ICI() { return ICI },
  get lacets() { return lacets },
  get trajets() { return trajets },
  get T() { return T },
  get etat() { return etat },
  set etat(v) { etat = v },
  get jouer() { return jouer },
  get H() { return H },
  get ctx() { return ctx },
  get places() { return places },
  get noter() { return noter },
  get NOMS() { return NOMS },
  get pont() { return pont },
  get jouerAnim() { return jouerAnim },
  get auRatelier() { return auRatelier },
  get pendant() { return pendant },
  get lisse() { return lisseBrut },
  get posees() { return posees },
  get attendre() { return attendre },
  get humeurs() { return humeurs },
  get firminALEau() { return firminALEau },
  get NOTICE() { return NOTICE },
  get garderIci() { return garderIci },
  get ORDRE() { return ORDRE },
  get prenoms() { return prenoms },
  get ENFANTS() { return ENFANTS },
  get bondir() { return bondir },
  get horloge() { return horloge },
  get jouerTous() { return jouerTous },
  get ix() { return ix },
  get HM() { return HM },
  get sol() { return sol },
  get pousse() { return pousse },
  set pousse(v) { pousse = v },
  get TAS_CHANTIER() { return TAS_CHANTIER },
  get saulesApportes() { return saulesApportes },
  get chantier() { return chantier },
  get ecritDe() { return ecritDe },
  get HU() { return HU },
  get passer() { return passer },
  get PROMENADE() { return PROMENADE },
  get joue() { return joue },
  get LISTE() { return LISTE },
  get DEVANT_LE_TAS() { return DEVANT_LE_TAS },
  get propose() { return propose },
  get PLAN_BARRAGE() { return PLAN_BARRAGE },
  get HUTTE_EST() { return HUTTE_EST },
  get arriver() { return arriver },
  get fondu() { return fondu },
  get DEPART() { return DEPART },
  get VUES() { return VUES },
  get ajouts() { return ajouts },
  get R() { return R },
  get occupe() { return occupe },
  get GR() { return GR },
  get tenu() { return tenu },
  set tenu(v) { tenu = v },
  get PAIRES() { return PAIRES },
  get pres() { return pres },
  get DEBUTS() { return DEBUTS },
  get placeMoulin() { return placeMoulin },
  get lolaALaLucarne() { return lolaALaLucarne },
  get CARREFOUR() { return CARREFOUR },
  get planterEtiquettes() { return planterEtiquettes },
  get ouest() { return ouest },
  get PLAN() { return PLAN },
  get ETIQUETTES() { return ETIQUETTES },
  get chantierATrois() { return chantierATrois },
  get voie() { return voie },
  get fonds() { return fonds },
  get FIRMIN_H() { return FIRMIN_H },
  get AIDES() { return AIDES },
  get planHutte() { return planHutte },
  get cam() { return cam },
  get PLAN_DU_CHANTIER() { return PLAN_DU_CHANTIER },
  get nav() { return nav },
  get papierARelire() { return papierARelire },
  aides: new Aides(),
  get MILIEU_DU_PASSAGE() { return MILIEU_DU_PASSAGE },
  get DEUX_MOTS() { return DEUX_MOTS },
  get texteDe() { return texteDe },
  get radeau() { return radeau },
  get canvas() { return canvas },
  get maintenu() { return maintenu },
  set maintenu(v) { maintenu = v },
  get doigtPose() { return doigtPose },
  get noeud() { return noeud },
  set noeud(v) { noeud = v },
  get suivreLiane() { return suivreLiane },
  set suivreLiane(v) { suivreLiane = v },
  get surLeChantier() { return surLeChantier },
  set surLeChantier(v) { surLeChantier = v },
  get TRONCS() { return TRONCS },
  get voix() { return voix },
  get cordeTenue() { return cordeTenue },
  set cordeTenue(v) { cordeTenue = v },
  get relances() { return relances },
  get parole() { return parole },
  get passagers() { return passagers },
  set passagers(v) { passagers = v },
  get suivi() { return suivi },
  set suivi(v) { suivi = v },
  get traverseesFirmin() { return traverseesFirmin },
  set traverseesFirmin(v) { traverseesFirmin = v },
  get aLEst() { return aLEst },
  set aLEst(v) { aLEst = v },
  get ici() { return ici },
  get estOuvert() { return estOuvert },
  get rocher() { return rocher },
  get rocherAvantDeTraverser() { return rocherAvantDeTraverser },
  get pret() { return pret },
  set pret(v) { pret = v },
  get touche() { return touche },
  set touche(v) { touche = v },
  get aLu() { return aLu },
  get LIEUX() { return LIEUX },
  get coin() { return coin },
  set coin(v) { coin = v },
  get ouvreAller() { return ouvreAller },
  get tirage() { return tirage },
  set tirage(v) { tirage = v },
  get bout() { return bout },
  get solutionA() { return solutionA },
  passerEnTrain: () => passerEnTrain(),
  get solutionB() { return solutionB },
  get proposerLaPasse() { return proposerLaPasse },
  get GUIDE() { return GUIDE },
  get VISAGES() { return VISAGES },
  get BOUTONS() { return BOUTONS },
  get attendreChoix() { return attendreChoix },
  get montrerEnDisant() { return montrerEnDisant },
  get ailleurs() { return ailleurs },
  get fagotsPartis() { return fagotsPartis },
  get butDit() { return butDit },
  set butDit(v) { butDit = v },
  get firminInvite() { return firminInvite },
  set firminInvite(v) { firminInvite = v },
  get porterPlanche() { return porterPlanche },
  get FAGOTS() { return FAGOTS },
  get tas() { return tas },
  get TAS() { return TAS },
  get etatDuRadeau() { return etatDuRadeau },
  get recolles() { return recolles },
  get AU_BOUT_DU_CHEMIN() { return AU_BOUT_DU_CHEMIN },
  get auxPoutres() { return auxPoutres },
  get fachesTousDeux() { return fachesTousDeux },
  get firminPorte() { return firminPorte },
  get BOUDENT() { return BOUDENT },
  get castorsDos() { return castorsDos },
  get solutionC() { return solutionC },
  get ecureuilsAuChantier() { return ecureuilsAuChantier },
  get auGrenier() { return auGrenier },
  get pontPraticable() { return pontPraticable },
}
const { AU_BOUT_DU_CHEMIN, liliVersPlume, DEVANT_LES_AUTRES, AU_BAS_DU_PASSAGE, PRES_DES_POUTRES, auxPoutres, bout, axePoutre, lolaALaLucarne, DISPUTE, direDispute, firminALEau, placeMoulin } = monterDispute(page)   // la dispute, les grosses poutres
let liliArrive: Promise<void> | null = null

// ─── Le temps de la page ─────────────────────────────────────────────────────────────────────────
let horloge = 0
const attentes = new Attentes(() => horloge)
const { attendre } = attentes
let anim: { g: Anim; t: number; jusqua: number; puis: () => void } | null = null
const jouerAnim = (g: Anim) => new Promise<void>((puis) => { anim = { g, t: 0, jusqua: g.duree, puis } })
/** Joue f(u), u de 0 à 1, en d secondes de l'horloge de la page. */
const taches = new Durees()
const { pendant } = taches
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
const dire = preparerDire({
  voix, nomDe, noter, attendre, silence: 0.25,
  commence: (qui, geste) => { const g = gens.get(qui); if (g && !g.vie.occupe() && !nageurs.has(qui)) void g.vie.jouer(geste ?? (qui === 'plume' ? 'oui' : 'saluer'), 0.7) },
})

// ─── Se déplacer en petits sauts (le sol du lieu), nager, pousser un fagot ─────────────────────────
const sol = (x: number, z: number) => LIEUX[ici].sol(x, z)
const trajets = new Map<Personnage, { s: Trajet; t: number; tenir: () => void }>()
const nages = new Map<Personnage, { de: Vector3; a: Vector3; t: number; d: number; tenir: () => void }>()
const lacets = new Map<Personnage, number>()
/** Au grenier, de petits sauts bas : la tête passe sous le toit. */
const BAS_SOUS_LE_TOIT: FormeSaut = { ...VIF, hauteur: 0.04 }
/** Ceux qui sont debout sur la rive avec Plume : ni ceux qui nagent (Firmin la porte sur son dos), ni ceux qui bougent. */
const surLaRive = () => [...gens].filter(([id, g]) => g.b !== plume && ICI(g.b) && !nageurs.has(id) && !trajets.has(g.b)).map(([, g]) => g.b)
/** Sur le passage du pont, la ligne où Plume passe entre les enfants et l'autre garde-corps (z). */
const DEVANT_LES_ENFANTS = 0.68
/** Et devant le râtelier aux planches (son ventre frôlait les planches) ; entre elles et la poutre des
 *  piétons, il n'y a que la largeur de son corps : elle y passe les ailes jointes devant elle (ailesJointes). */
const DEVANT_LE_RATELIER = 0.76
function sautiller(b: Personnage, pts: Vector3[], pas = 0.4): Promise<void> {
  const j = jalonner([b.racine.position.clone(), ...pts], pas)
  // Les enfants d'Augustin bordent le passage : on passe devant eux par le milieu, jamais à travers (Jérémie, 24/12).
  if (b === plume && ici === 'riviere.rive-ouest') for (const p of j.slice(1, -1)) if (p.x > -5.5 && p.x < -2.4 && p.z > DEVANT_LES_ENFANTS && p.z < 1.4) p.z = DEVANT_LES_ENFANTS
    else if (p.x > -2.2 && p.x < -0.35 && p.z > DEVANT_LE_RATELIER && p.z < 1.4) p.z = DEVANT_LE_RATELIER
  // Sur le passage, chaque pas se pose à la hauteur du plancher : tracés tout droit depuis la berge, plus basse, ses pieds
  // entraient de 3 cm dans les planches (Jérémie, 26/12).
  if (b === plume && ici === 'riviere.rive-ouest') for (const p of j.slice(1, -1)) if (Math.abs(p.x) < 6.05 && p.z > 0.36 && p.z < 1.36) p.y = Math.max(p.y, sol(p.x, p.z))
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
let jointes = 0
function ailesJointes(dt: number): void {
  const p = plume.racine.position
  const la = ici === 'riviere.rive-ouest' && !anim && !cordeTenue && (trajets.has(plume) ? p.z < 1.1 && p.x > -2.6 && p.x < 0.45 : Math.abs(p.z - DEVANT_LE_RATELIER) < 0.1 && p.x > -1.9 && p.x < -0.25)
  jointes = Math.max(0, Math.min(1, jointes + (la ? dt : -dt) / 0.25))
  if (!jointes || anim) return
  joindreAiles(plume, jointes)
}
/** Un nageur glisse à la surface jusqu'à `a` (la nage n'avance pas d'elle-même : la page le déplace). */
function nager(b: Personnage, a: Vector3, d = 1.6): Promise<void> {
  lacets.set(b, Math.atan2(a.x - b.racine.position.x, a.z - b.racine.position.z))
  return new Promise((tenir) => nages.set(b, { de: b.racine.position.clone(), a, t: 0, d, tenir }))
}
const auSol = (x: number, z: number) => new Vector3(x, sol(x, z), z)
/** Du chemin au tas de poutres, par l'ouest du poteau de la notice (à l'est, entre lui et les poutres, il n'y a pas la place). */
const AUTOUR_DU_POTEAU = () => (plume.racine.position.z < 1.9 ? [...(plume.racine.position.x > -6.5 ? [auSol(-6.4, 1.2)] : []), auSol(-7.32, 1.45), auSol(-7.32, 2.3)] : [])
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
  // Le pont réparé, à pied ou en train : le train qui attend à gauche, le pont à droite.
  'train-attend': [-5.4, 3.0, 10.6, -4.9, 0.7, -0.5],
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
  // La même, plus basse : les boutons du choix ne cachent ni Plume ni les deux voisins (26/12).
  ou: [-12.6, 3.15, 5.85, -6.05, 0.25, 1.15],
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
    await sautiller(plume, [...AUTOUR_DU_POTEAU(), auSol(...PLACES.passe)], 0.4)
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
    await sautiller(plume, [...AUTOUR_DU_POTEAU(), auSol(-6.85, 2.75), auSol(-6.75, 3.3), auSol(...PLACES.devantDessins)], 0.4)      // sans frôler le bout des poutres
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
    // Le pont des piétons est fini : le rocher se montre avant qu'Augustin la laisse passer.
    if (w.moment.id === 'pont-partage' && p.t === 'dit' && p.texte.startsWith('Passe la première')) await rocherAvantDeTraverser()
    if (p.t === 'dit' && DISPUTE[p.texte]) await direDispute(p.qui as 'augustin' | 'firmin', p.texte, DISPUTE[p.texte])
    else if (p.t === 'dit' && SORTES.some((s) => s.cle === p.cle)) {
      // Le chantier à trois : on nomme une sorte de morceaux, les deux tailles clignotent ensemble.
      const C = CHANTIERS[ici]
      C?.eclairer(SORTES.find((s) => s.cle === p.cle)!.morceaux)
      await Promise.all([dire(p.qui, p.texte), attendre(1.6)])
      C?.eclairer([])
    } else if (p.t === 'dit') { const d = dire(p.qui, p.texte, !!p.consigne); if (laMain() || p.cle === 'P2') voix.libre(d); else await d }      // P2 : « Qui est-ce que j'aide ? », les boutons viennent avec elle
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
const { castorsBoudent, MILIEU_DU_PASSAGE, solutionA, porterPlanche, BOUDENT, castorsDos } = monterPlanches(page)   // voie A : le pont réparé, planche par planche

// ─── B : les fagots, poussés jusqu'à Firmin ───────────────────────────────────────────────────────
const { FIRMIN_H, solutionB, fagotsPartis, FAGOTS, tas, TAS, glisses, surChemin } = monterFagots(page)   // voie B : les fagots, le barrage
/** Le fagot poussé : il suit le chemin, toujours à `avance` devant Plume (le geste de pousser, propre à la scène). */
let pousse: { o: Objet; chemin: Vector3[]; long: number[]; avance: number } | null = null
const { planterEtiquettes, ETIQUETTES, auVillage } = monterVillage(page)   // le soir, la tempête, le lendemain

// ─── Lot J1 : le grenier (le vieux plan à recoller), puis la passe au tas de poutres ─────────────────────────────
const { LOLA_G, auGrenier, proposerLaPasse, recolles, pistes, aCote, dansLesAiles, horsDuVentre, FACE, HAUT } = monterLeGrenier(page)   // le vieux plan à recoller
/** Le morceau que Plume tient dans ses ailes (il la suit). */
let tenu: Objet | null = null
const { CHANTIERS, chantierATrois, chantierEnCours } = monterChantiers(page)   // le chantier à trois
const { lesDeuxMots } = monterDeuxMots(page)   // les deux mots, trois dessins de barrage

// ─── C : le radeau des écureuils (lot JC), sur la berge aux saules en aval du pont ─────────────────────────────
const { liane, voirB, bondir, PLAN_RADEAU, solutionC, ecureuilsAuChantier, etatDuRadeau, surRadeau, A_BORD, ouRadeau } = monterRadeau(page)   // voie C : le radeau des écureuils
/** La caméra suit la glissade. */
let suivreLiane = false
/** Le doigt posé sur l'image, tant qu'il y est. */
let doigtPose: PointerEvent | null = null
/** Le geste « maintenir » en cours (pousser) : le doigt sur le radeau. */
let maintenu: Maintenir | null = null
let noeud: { corde: Corde; nouer: Nouer } | null = null
/** La corde que Plume a prise : elle la suit, dans ses ailes. */
let cordeTenue = false, cordeDansSesAiles: Vector3 | null = null
let passagers = false

// ─── Traverser sur le dos de Firmin (22/12, demande de Jérémie) : seulement une fois les voisins réconciliés ────────
const { firminPorte, firminAuBord, deFirmin, surLeDosDeFirmin, dosFirmin } = monterFirmin(page)   // traverser sur le dos de Firmin
let traverseesFirmin = 0
let firminInvite = false
/** La caméra suit la traversée ; `depuis` : la vue d'où elle part, rejointe en douceur. */
let suivi: { depuis: number[]; t: number } | null = null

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
    await sautiller(plume, [...(surPont ? [new Vector3(5.2, PASSE_Y, 0.86), new Vector3(1.5, PASSE_Y, 0.8), new Vector3(-5.3, PASSE_Y, 0.72)].filter((q) => q.x < plume.racine.position.x) : []), auSol(...CARREFOUR)], 0.4)      // du milieu du pont (Lino), sans repasser par l'autre bout
  }
  lacets.set(plume, 1.9)
  if (etat.lieu !== 'riviere.rive-ouest') await arriver('riviere.rive-ouest')
  etatDuPont()
}
// ─── Guider l'enfant (règle de Jérémie, 22/12) : le but dit après chaque voie, des relances s'il tourne en rond, des
// boutons écrits pour quitter le pont ou rentrer au village. Répliques PROPOSÉES, à relire en jeu.
const VISAGES = Object.fromEntries(Object.entries(import.meta.glob('../modele/portraits/{augustin,firmin,lola,noisette}.jpg', { query: '?inline', import: 'default', eager: true }) as Record<string, string>).map(([c, v]) => [c.split('/').pop()!.replace('.jpg', ''), v]))
const GUIDE = {
  versLEst: { qui: 'plume', texte: 'Mon courrier est pour l’autre rive. Je prends le chemin de la forêt !' },
  versLEst2: { qui: 'plume', texte: 'Le chemin de la forêt monte, là-bas, au bout du pont.' },
  versLEst3: { qui: 'lola', texte: 'Plume ! Ton courrier, c’est par le chemin qui monte, de l’autre côté !' },
  attendDeLautreCote: { qui: 'plume', texte: 'Mon courrier m’attend de l’autre côté du pont.' },
  crient: { qui: 'plume', texte: 'Ils crient toujours, près des poutres. Je vais les voir !' },
  lequel: { qui: 'plume', texte: 'Augustin veut son pont, Firmin veut son barrage… Lequel j’aide ?' },
  grenier: { qui: 'lola', texte: 'Plume ! Viens voir au grenier !' },
  passe: { qui: 'plume', texte: 'Et si je montrais le vieux plan aux deux voisins, près des grosses poutres ?' },
  aPiedOuEnTrain: { qui: 'plume', texte: 'On passe le pont à pied, ou dans le petit train ?' },
  firmin: { qui: 'plume', texte: 'Firmin nage là, tout près. Il veut bien me porter !' },
  berge: { qui: 'lola', texte: 'Les écureuils fabriquent un drôle de truc, à la berge aux saules !' },
  village: { qui: 'plume', texte: 'Je rentre au village pour ce soir ?' },
  // Lot CR7 : les grottes et le bateau se rejoignent d'ici ; « Pas encore » mène au grenier.
  villageOuPort: { qui: 'plume', texte: 'Je rentre au village ? Ou je vais voir Ondine, au port ?' },
  allerAuxGrottes: { qui: 'plume', texte: 'Ce sentier monte vers les grottes. J’y vais ?' },
  grottes: { qui: 'lola', texte: 'Derrière le moulin, il y a un sentier qui va aux grottes !' },
  bateau: { qui: 'plume', texte: 'Et Ondine ? Son bateau passe peut-être par la mer…' },
  // Jérémie, 26/12 : le choix se fait par des boutons, dès les appels ; toucher un bouton dit d'abord ce qu'on y fera. ACCEPTÉES par lui le 26/12, voix faites.
  dAbord: { qui: 'plume', texte: 'Où est-ce que je vais d’abord ?' },
  pourAugustin: { qui: 'plume', texte: 'Augustin veut refaire son pont. Je l’aide ?' },
  pourFirmin: { qui: 'plume', texte: 'Firmin veut refaire son barrage. Je l’aide ?' },
  encore: { qui: 'plume', texte: 'Touche encore le bouton, et j’y vais !' },
  autreIdee: { qui: 'lola', texte: 'Tu cherches une autre idée ? Viens au grenier, j’ai trouvé un vieux papier !' },
}
const BOUTONS = { foret: '🌲 Prendre le chemin de la forêt', moulin: '↩ Revenir au moulin', village: '🏡 Rentrer au village', rester: 'Rester au pont', enTrain: '🚂 Passer le pont en train', aPied: '👣 Passer le pont à pied', grottes: '🕯️ Aller aux grottes', port: '⛵ Aller voir Ondine au port', firmin: '🦫 Monter sur le dos de Firmin', choix: 'Choisir qui aider' }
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
/** Un choix par boutons, chacun relié à ce qu'il montre dans l'image. Toucher la chose vaut un toucher de son bouton (montrer, puis
 *  choisir) ; un chemin sans bouton, ou de `directs`, part tout de suite. */
async function attendreChoix(t: Touchable[], options: Option[], rappels: Relance[] = [], directs: string[] = []): Promise<string> {
  let choisi = false
  void montrerBoutons(options).then((id) => { choisi = true; if (id) touche?.({ vers: id } as Touchable) })
  const p = (async () => {
    for (;;) {
      const v = (await attendreToucher(t)).vers
      if (choisi || directs.includes(v) || !options.some((o) => o.id === v) || presserBouton(v)) return v
    }
  })()
  void p.finally(cacherBoutons)
  relancer(p, rappels, occupe)
  return p
}
let ditEncore = false
/** Ce que dit le premier toucher d'un bouton ; la première fois, Plume ajoute qu'il faut le toucher encore. */
const montrerEnDisant = (d: { qui: string; texte: string }) => () => {
  voix.couper()
  voix.libre(dire(d.qui, d.texte, true))
  if (!ditEncore) { ditEncore = true; voix.libre(dire(GUIDE.encore.qui, GUIDE.encore.texte, true)) }
}
/** Les deux façons de chercher ailleurs que chez les voisins, avec leur bouton. Le rond doré ferait un deuxième signe. */
function ailleurs(): { t: Touchable[]; grenier: Option[]; berge: Option[] } {
  const grenier = !joue('plan-recolle') && ouvreAller('riviere.grenier'), berge = etat.faits.radeau !== 'au-ponton' && ouvreAller('riviere.berge-aux-saules')
  return {
    t: [...(grenier ? [{ vers: 'aller:riviere.grenier', objets: ['moulin#lucarne', 'perso:lola'], repere: false }] : []), ...(berge ? [{ vers: 'aller:riviere.berge-aux-saules', objets: ['balancoire', 'perso:noisette', 'perso:moka'], repere: false }] : [])],
    grenier: grenier ? [{ id: 'aller:riviere.grenier', texte: 'Lola\nMonter au grenier', visages: [VISAGES.lola], montrer: montrerEnDisant(CHEMINS['riviere.rive-ouest']['riviere.grenier']) }] : [],
    berge: berge ? [{ id: 'aller:riviere.berge-aux-saules', texte: 'Une autre solution\nDescendre à la berge', visages: [VISAGES.noisette], montrer: montrerEnDisant(GUIDE.berge) }] : [],
  }
}
/** Plume dit les chemins ouverts ici, chacun son rond qui sautille (src/chemins-dits.ts). */
const chemins = (relance = false) => direLesChemins({ lieu: ici, ouverts: () => (pret ? nav.ouverts.map((t) => t.vers).filter((v) => !PROMENADE || v !== 'chemin:est') : []), parler: (v) => nav.parler(v), dire: (qui, texte) => dire(qui, texte) }, relance)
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
  if (descenduALEst) return 'train:rive-est'
  if (auBout && passageOuvert() && !PROMENADE) {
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
  else if (propose('la-dispute')) return appels(voisins)
  else if (optionsDuChoix().length > 1) t.push({ vers: 'choix', objets: voisins })
  // TJ-R : le matin après la tempête, sans le vieux plan, les deux mots se proposent au même tas de poutres.
  if (propose('les-deux-mots')) t.push({ vers: 'jouer:les-deux-mots', objets: ['poutres', 'deux-mots'] })
  if (!joue('plan-recolle') && listActions(H, etat, ctx).some((a) => a.type === 'aller' && a.vers === 'riviere.grenier')) t.push({ vers: 'aller:riviere.grenier', objets: ['moulin#lucarne', 'perso:lola'] })
  t.push({ vers: 'aller:village.place', objets: ['chemin-village'] })
  // Lot JC : le sentier qui descend à la berge aux saules (les écureuils et leur radeau), tant que le radeau n'est pas fait.
  // Tant qu'il reste à choisir qui aider, on y va par les boutons du choix : son rond, sous Augustin et Firmin, trompait (Jérémie, 26/12).
  const aChoisir = voie() === 'aucune' && t.some((x) => x.vers === 'choix')
  if (!aChoisir && etat.faits.radeau !== 'au-ponton' && listActions(H, etat, ctx).some((a) => a.type === 'aller' && a.vers === 'riviere.berge-aux-saules')) {
    t.push({ vers: 'aller:riviere.berge-aux-saules', objets: ['chemin-berge'] })
  }
  if (grottesAVoir()) t.push({ vers: 'aller:grottes.entree', objets: ['chemin-grottes', 'panneau-grottes'] })
  if (!propose('la-dispute')) t.push({ vers: 'passage:rocher', objets: ['rocher#tout'] })
  if (linoLa()) t.push({ vers: `annexe:${LINO_LIT}`, objets: ['perso:lino'], devant: true })
  const est = estOuvert()
  // En promenade, l'autre rive est la suite, encore fermée : son chemin répond, mais rien n'y invite.
  if (est) t.push({ vers: 'chemin:est', objets: ['chemin-est'], ...(PROMENADE ? { repere: false } : {}) })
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
  if (est && !PROMENADE) return attendreGuide(t, relances(parole(GUIDE.attendDeLautreCote), parole(porte ? GUIDE.firmin : GUIDE.versLEst3), ...(joue('plan-recolle') && grottesAVoir() ? [parole(GUIDE.grottes)] : []), direChemins), [{ id: 'chemin:est', texte: BOUTONS.foret }, ...(porte ? [{ id: 'dos:firmin', texte: BOUTONS.firmin }] : []), ...train])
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
  const premier = aChoisir ? GUIDE.lequel : null
  return attendreGuide(t, relances(...[premier, ensuite].filter((d) => !!d).map((d) => parole(d!)), direChemins), [...(porte ? [{ id: 'dos:firmin', texte: BOUTONS.firmin }] : []), ...(aChoisir ? [{ id: 'choix', texte: BOUTONS.choix }] : []), ...train])
}
/** Avant la dispute : les deux appels, et trois boutons (Augustin et Firmin, le grenier, une autre solution). */
async function appels(voisins: string[]): Promise<string> {
  void voir('ou', 1.6)
  noter('les deux appels : où aller d’abord ?')
  const a = ailleurs()
  voix.libre(dire(GUIDE.dAbord.qui, GUIDE.dAbord.texte, true))
  return attendreChoix([{ vers: 'jouer:la-dispute', objets: voisins }, ...a.t],
    [{ id: 'jouer:la-dispute', texte: 'Augustin et Firmin\nAller les voir', visages: [VISAGES.augustin, VISAGES.firmin], montrer: montrerEnDisant(GUIDE.crient) }, ...a.grenier, ...a.berge],
    relances(parole(GUIDE.crient), parole(GUIDE.dAbord)), ['jouer:la-dispute', 'aller:riviere.grenier'])
}
/** Le petit train (22/12, src/prendre-train.ts) : dès que la dispute est entendue, quand la voie est ouverte. */
const trainPossible = () => !propose('la-dispute') && garesOuvertes(H, etat, ctx).length > 0
/** Plume prend le train au moulin ; rend vrai si elle descend à la rive est (la page finit alors là-bas). */
async function auTrain(descendre?: Gare[]): Promise<boolean> {
  noter('Plume prend le petit train')
  await fondu(1)
  const ouvertes = garesOuvertes(H, etat, ctx)
  const gare = await prendreLeTrain({ depuis: 'moulin', ouvertes, descendre: descendre ?? ouvertes, visite: PROMENADE, pont: monde.repare ? 'repare' : monde.pietons ? 'pietons' : monde.emportees ? 'au-barrage' : evalCondition(H, etat, ctx, { evenement: 'pont.decouvert' }) ? 'emporte' : 'sans', vite: VITE > 1, muet: params.has('muet') })
  noter(`Plume descend du train : ${gare}`)
  if (PROMENADE && ENCHAINE && gare === 'rive-est') { signalerFin({ vers: 'halte' }); return new Promise<boolean>(() => {}) }      // la halte se visite dans sa page
  if (gare === 'mirabou') await auVillage()
  else if (gare === 'moulin') await fondu(0)
  else await arriver('riviere.rive-est')
  return gare === 'rive-est'
}
/** Le pont vient d'être réparé (Jérémie, 26/12 : « avoir le choix d'y passer avec le train ») : à pied, ou dans le petit train,
 *  qui attend devant. En train, on ne descend qu'à la rive est (ailleurs, une escale) : la page finit là-bas (carrefour). */
let descenduALEst = false
async function passerEnTrain(): Promise<boolean> {
  if (PROMENADE || !garesOuvertes(H, etat, ctx).includes('rive-est')) return false      // en promenade, l'autre rive est la suite
  void voir('train-attend', 1.6)
  const demander = parole(GUIDE.aPiedOuEnTrain)
  voix.libre(demander())
  const choix = montrerBoutons([{ id: 'pont:en-train', texte: BOUTONS.enTrain }, { id: 'pont:a-pied', texte: BOUTONS.aPied }])
  relancer(choix, relances(demander), occupe)
  const id = await choix
  noter(`passer le pont : ${id}`)
  if (id !== 'pont:en-train') return false
  descenduALEst = await auTrain(['rive-est'])
  return descenduALEst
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
const { rocherAPresenter, rocherAvantDeTraverser, auRocher, linoPropose, linoLit, linoLa } = monterRencontres(page)   // le gros rocher, Lino lit

// ─── Lino lit (jeu annexe 8, lot JA7) : au bout du pont, dès que la dispute est entendue ─────────────────────────────
async function partirVers(vers: 'grottes' | 'bateau', texte: string): Promise<void> {
  noter(`(fin) ${texte}`)
  await fondu(1)
  if (ENCHAINE) { souvenirs.retenir(H, DEPART, etat); return signalerFin({ vers, ...pourLaSuite() }) }
  $('#fin p').textContent = texte
  $('#fin').hidden = false
}
/** Pour la page qui enchaîne (jouer.html) : la voie de la rivière, et le vieux plan s'il est recollé. */
const pourLaSuite = () => ({ voie: voie(), plan: Number(etat.faits['plan.morceaux'] ?? 0) >= 6 ? '1' : '' })
/** En promenade, le radeau arrivé : Plume revient au moulin, dans le noir (l'autre rive est la suite). */
async function rentrerDuRadeau(): Promise<void> {
  if (etat.lieu !== 'riviere.rive-ouest') passer('riviere.rive-ouest')
  await changerDeLieu('riviere.rive-ouest', 'carrefour', [...CARREFOUR, 1.9], ['Plume retourne au pont.'])
}
/** La rive en carrefour libre, jusqu'au chemin de l'est (ou au radeau). Le même pour la découverte et le matin d'après. */
async function rive(): Promise<void> {
  for (;;) {
    garderIci('rive')
    if (chantierEnCours()) { await chantierATrois(); aLEst = true }
    let v = await carrefour()
    if (v === 'jouer:la-dispute') {
      jouer('la-dispute')
      await derouler()
      v = await choisirUneVoie(true)
    } else if (v === 'choix') v = await choisirUneVoie(false)
    if (v === 'chemin:est') { if (!PROMENADE) return finir(); await dire(SUITE_FERMEE.qui, SUITE_FERMEE.texte, true); continue }
    if (v === 'train:rive-est') return finir(true)
    if (v === 'train') { if (await auTrain()) return finir(true); continue }
    if (v === 'annexe:vide-grenier') { await jouerAPart('vide-grenier', dire); continue }
    if (v === LIRE_LE_CARNET) { await ouvrirLeCarnet(hoteSiestes); continue }
    if (v === `annexe:${SIESTES}`) { await trouverLeChat('riviere.rive-ouest', hoteSiestes); continue }
    if (v === 'annexe:copeau') { await jouerAPart('copeau', dire); continue }
    if (v === 'dos:firmin') await surLeDosDeFirmin()
    else if (v === 'passage:rocher') await auRocher(false)
    else if (v === `annexe:${LINO_LIT}`) await linoLit()
    else if (v === 'aller:riviere.grenier') await auGrenier()
    else if (v === 'jouer:les-deux-mots') { await lesDeuxMots(); aLEst = estOuvert() }
    else if (v === 'aller:village.place') {
      const ou = await rentrerAuVillage()
      if (ou === 'port') return partirVers('bateau', 'Plume va voir Ondine, au port.')
      if (ou === 'village') await auVillage()
    } else if (v === 'aller:grottes.entree') { if (await allerAuxGrottes()) return partirVers('grottes', 'Plume monte vers les grottes.') }
    else if (v === 'aller:riviere.berge-aux-saules') { if (await solutionC()) { if (!PROMENADE) return finir(); await rentrerDuRadeau() } }
    else await suivreLeChoix(v)
  }
}
const { optionsDuChoix, suivreLeChoix, choisirUneVoie, choixOuvert } = monterChoix(page)   // choisir une voie

// ─── Reprendre où l'enfant s'est arrêté (lot CR2, src/reprise.ts) ───────────────────────────────────────────
const { garderIci, reprendre } = monterReprise(page)   // reprendre où l’enfant s’est arrêté
async function partie(reprise: Point | null): Promise<void> {
  for (const id of ['vide-grenier', 'copeau'] as const) if (jeuDemande(id)) await jouerAPart(id, dire)
  const repris = relireEtat(H, reprise)
  if (repris) { etat = repris; return reprendre(reprise!.plus) }
  if (PROMENADE) return reprendre(resteDePromenade(voie(), ORDRE))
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
  if (ESSAI_LIANE) { etat = play(H, etat, ctx, { type: 'aller', vers: 'riviere.rive-ouest' }); tirage = false; return (await solutionC()) ? finir() : rive() }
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
const versRayon = (e: PointerEvent) => viserDuDoigt(rayon, canvas, R.camera, e.clientX, e.clientY)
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
  if (gel) attentes.retarder(dt)
  attentes.image()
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
  if (!gel) taches.image(dt)
  for (const [b, n] of nages) {
    n.t += dt
    const u = lisseBrut(Math.min(1, n.t / n.d))
    b.racine.position.lerpVectors(n.de, n.a, u)
    if (n.t >= n.d) { nages.delete(b); n.tenir() }
  }
  for (const [o, g] of glisses) {
    g.t += dt
    const u = lisseBrut(Math.min(1, g.t / g.d))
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
    tenu.tour.slerp(FACE.setFromUnitVectors(HAUT, n).multiply(GR.dansLaCase(PAIRES[0][1]).q), Math.min(1, dt * 8))
    horsDuVentre(tenu.position.lerp(p, Math.min(1, dt * 10)), tenu)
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
      const k = lisseBrut(Math.min(1, suivi.t / 2.4)), v = cam.ajuster(dosFirmin.vue())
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
    if (id === 'plume') ailesJointes(gel ? 0 : dt)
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
    // Suivie dans le repère de Plume : quand elle se tourne, la corde tourne avec elle au lieu de lui passer à travers.
    if (cordeTenue) {
      const o = M('corde').position
      cordeDansSesAiles ??= plume.racine.worldToLocal(o.clone())
      cordeDansSesAiles.lerp(plume.racine.worldToLocal(dansLesAiles(0.56).add(new Vector3(0, -0.08, 0))), Math.min(1, dt * 16))
      o.copy(plume.racine.localToWorld(cordeDansSesAiles.clone()))
      M('corde').tour.setFromAxisAngle(new Vector3(0, 1, 0), Math.atan2(o.x - plume.racine.position.x, o.z - plume.racine.position.z))      // les deux bouts qui dépassent, du côté opposé à son ventre
    } else cordeDansSesAiles = null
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
    choix: choixOuvert(), traversee: etat.journal.some((j) => j.evenements.some((v) => v.id === 'riviere.traversee')), joues: { ...etat.joues },
    radeau: etatDuRadeau(), troncs: Number(etat.faits['radeau.troncs'] ?? 0), corde: etat.sacoche.includes('corde'), maintenir: maintenu ? maintenu.p : null, noeud: !!noeud, cordeTenue, relecture,
    liane: { enRoute: liane.enRoute, toupies: liane.toupies, phases: liane.balancoires.map((x) => x.phase), s: liane.balancoires[1].s },
    plume: plume.racine.position.toArray(), voie: voie(), dos: { enRoute: dosFirmin.enRoute, u: dosFirmin.u, plongee: dosFirmin.plongee, fois: traverseesFirmin, x: plume.racine.position.x, firmin: firmin.racine.position.toArray(), os: Object.fromEntries(['head', 'chest', 'hips', 'tail', 'footL', 'handL'].map((n) => [n, firmin.os[n] ? firmin.position(n).toArray().map((v) => +v.toFixed(3)) : null])) }, morceaux: Number(etat.faits['plan.morceaux'] ?? 0), sait: [...etat.sait], lucarne: monde.lucarne, pietons: monde.pietons,
    mains: [...etat.mains], lecture: !$('#lecture-pres').hidden, enCours: etat.enCours?.moment ?? null, bulle: $('#bulle').hidden ? null : $('#dit').textContent, fin: !$('#fin').hidden, noir, journal: [...journal],
  }),
  ou: (vers: string) => nav.ecran(vers, R.camera, canvas),
  /** Au point (x, y) de l'image : ce que la page prendrait, et le tronc du tas que l'on voit vraiment là (outils/viser-troncs.cjs). */
  viser: (x: number, y: number) => {
    viserDuDoigt(rayon, canvas, R.camera, x, y)
    const h = rayon.intersectObjects(TRONCS.map((k) => M(`tronc.${k}`).racine), true)[0]
    const k = h && TRONCS.find((k) => { let o: Object3D | null = h.object; while (o && o !== M(`tronc.${k}`).racine) o = o.parent; return !!o })
    return { pris: nav.toucher(rayon)?.vers ?? null, vu: k ? `tronc:${k}` : null }
  },
  ordre: () => [...ORDRE],
  /** Le passage de Gribouille (outils/jouer-passages.cjs). */
  passage: () => ({ coin: !!coin, lire: motsVisibles(), panneau: panneauOuvert(), souvenir: aLeSouvenir() }),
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
