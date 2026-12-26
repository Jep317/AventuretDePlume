// La tournée du village, JOUABLE (lot J) : les tableaux T1 à T6 de la fin du prologue, branchés sur le moteur.
// Ce fichier monte la page, garde son état et fait vivre l'image ; chaque jeu ou moment a le sien (tournee-*.ts, tournee-page.ts dit
// ce qu'ils partagent).
//   T1 poste, fin du tri : Barnabé, Margot passe en volant sans se poser et lâche son mot, l'enfant le lit ;
//   T2 place : on regarde sous le banc (la fontaine, le panneau : rien, « relis le mot ») ;
//   T3 rue de Mirabou : le tilleul (petit vol), les cinq boîtes : on choisit une lettre dans la sacoche (en bas),
//      on touche la boîte ; le drapeau se lève, l'habitant remercie ; la mauvaise boîte : l'habitant le dit ;
//   T4 boulangerie : la lettre du rebord, la recette rendue à Rosalie ;
//   T5 quai et bout du quai : les caisses, le filet, la lettre du Capitaine Écaille ;
//   T6 poste : la lettre de sa sœur à Barnabé (il sourit), la casquette, le pont tombé, le choix du soir.
// La page ne décide rien : le moteur dit ce qui est proposé (moments, sorties) ; ce qui se touche brille ; la case
// touchée devient une issue par le moteur (noyau/gestes.ts). Les répliques V1 à V19 sont dans les fiches.
// Ce qu'on touche pour un élément des fiches est dit plus bas (CIBLES) ; les habitants sont posés à leur place
// déclarée par l'atelier (seuil de leur maison, de la boulangerie ; le banc du capitaine).
//
// Côté DÉPLACEMENTS (lot N) : on va d'un lieu à l'autre en touchant l'image, jamais une
// fenêtre « Aller à… ». La poste (on touche la porte), la place comme carrefour (les bras du poteau indicateur, les
// portes, les chemins ; la porte de l'auberge pour dormir), le quai (le poteau vers le village, le bateau vers le
// ponton, le chemin vers le bout du quai), la rue et la boulangerie. Ce qui se touche ne se désigne pas : à la souris,
// il s'éclaire au survol (pas de doigt, pas de lueur au repos) ; Plume y va en petits sauts, fondu, et arrive dans le lieu suivant, en plan large, par le bon côté.
// Le moteur de l'histoire (src/adventure) dit où l'on est et ce qui est ouvert (monde.ts : sorties) ; la page lui
// renvoie ce que l'enfant a touché. Ce qui touche à la navigation est commun (src/navigation.ts) ; chaque lieu est
// décrit par son fichier (scene/<lieu>.lieu.json : plan large, place de Plume, chemins) ; ce qui se touche vient de son
// décor quand il le dit (scene/place.decor.json, rue.decor.json : les sorties du lot H). Décors des lots A, B, H, I.
// « Le soir » : le moteur va jusqu'à la fin du prologue (la casquette, à la poste) ; puis il est l'heure de dormir :
// l'enfant sort et trouve l'auberge sur la place, où Rosalie l'accueille.
// LES JEUX ANNEXES (facultatifs, lot JA0) : Mila propose le mot doux dans la rue (src/mot-doux.ts), l'album de timbres
// de Barnabé s'ouvre à la poste (src/album.ts). Ils ne passent pas par le moteur : leur registre est à part
// (src/annexes.ts). Rosalie propose le goûter (src/gouter.ts : on entre dans la boutique, src/boutique.ts), Hector et Milo
// l'ardoise de l'auberge sur la place (src/ardoise.ts) ; une gourmandise du panier s'offre à qui l'on touche (lot JA1).
// Le petit théâtre (src/theatre.ts, theatre-scene.ts) : une maison de la place (« facade.theatre »), où l'on entre quand la rue a eu ses lettres ;
// Hector propose, la troupe joue la pièce de l'enfant. Hector et Milo servent aux deux jeux de la place : voir mettreATable.
// Au bout du quai, la vieille machine que seul Boulon réveille (src/passage-machine.ts) ; `#machine` : tout de suite devant.
// LE COURRIER DU JOUR (`#courrier`, lancé par jouer.html) : la même page joue une autre histoire du moteur, celle du
// courrier (src/adventure/courrier/jeu.ts) : Barnabé donne trois lettres sans nom, l'enfant les lit (toucher l'enveloppe),
// va voir la bonne personne (la toucher, ou sa boîte), puis revient à la poste. Un petit mot, lui, demande un geste quelque
// part (src/petits-mots.ts), parfois le matin ou le soir : un bouton écrit fait venir le soir, ou le matin suivant
// (`passerLHeure`) ; il peut attendre le lendemain. Sa partie est à part de l'histoire.
// LE PASSAGE DE RUBIS (src/passages.ts, horloge-chambre.ts) : à la poste, l'oiseau de l'horloge ne chante plus ; seul Rubis
// lui rend sa chanson. `#horloge` : tout de suite devant elle.
// À la poste (lot JA4) : l'étagère des objets trouvés, que Milo vient tenir quand la rue a eu ses lettres
// (src/objets-trouves.ts), et les cartes postales de Barnabé (src/carte-postale.ts), avec leur mur.
// `#annexe=objets-trouves`, `carte-postale`, `mot-doux`, `boulangerie`, `ardoise`, `theatre`, `facades`, `souhaits` : la page s'ouvre au bon endroit, la tournée déjà faite.
import { direLesChemins } from './chemins-dits'
import { FERMES } from './chemins-dits.textes'
import { mainApres } from './la-main'
import { SonDesLieux } from './ambiance-lieux'
import { cacherBoutons, montrerBoutons } from './boutons'
import { nomDuLieu } from './chemins-noms'
import { designer, relier } from './liens-boutons'
import { annexes, SANS_ANNEXES } from './annexes'
import { ouvrirAlbum, VU_ALBUM } from './album'
import { PRESENTATION } from './annexes.textes'
import { albumObjet } from './album-objet'
import { cartes, courrierPourMoi, JEU as CARTE } from './carte-postale'
import { murDeCartes, presentoir } from './cartes-murales'
import { JEU as TROUVES, surLEtagere } from './objets-trouves'
import { $, ecrireBulle, params, signaler, surErreur, VERSION } from './page'
import { chargerPolices } from './polices'
import { Attentes } from './temps-page'
import { etagereObjet, type Etagere } from './trouves-objets'
import { JEU as ARDOISE, menuDuJour } from './ardoise'
import { aUnGout, JEU as GOUTER, panier } from './gouter'
import { chargerObjets, Volants } from './objets-volants'
import { insecable, plaque } from './etiquette'
import { ARelire } from './a-relire'
import { ButDit } from './but-dit'
import { DELAIS, relancer } from './relance'
import { JEU as MOT_DOUX, jouerMotDoux } from './mot-doux'
import { fermerPanneau, panneauOuvert } from './panneau'
import { monterJardin, pancarteJardin, type JardinMonde } from './jardin-monde'
import { JEU as JEU_JARDIN } from './jardin'
import { JEU as REVES } from './reves'
import { JEU as BATEAU_PAPIER, tanguer } from './bateau-papier'
import { cacherMots, motsVisibles } from './passage-jeu'
import { MUR_HORLOGE } from './passages.textes'
import { GrandeHorloge } from './gare-monde'
import { etatDeLHorloge, heureDuMoment, horlogeReparee } from './horloge-partout'
import { monterChambre, type ChambreHorloge } from './horloge-chambre'
import { JEU as FACADES } from './facades'
import { ARRIVEE, ENSEIGNES, type Enseigne, type Habitant, OU_ALLER } from './facades.textes'
import { couleurs, Facades, planche } from './peindre'
import { construit, JEU as SOUHAITS } from './souhaits'
import * as COIN from './souhaits-place'
import { InventionDeLaPlace } from './invention-place'
import { JEU as BLAGUES } from './blagues'
import { JEU as MARELLE } from './marelle'
import * as MARELLE_PLACE from './marelle-place'
import { JEU as GAZETTE } from './reporter'
import { JEU as PHOTOS_CAPITAINE } from './photos-capitaine'
import { JEU as BOUTEILLES, LesBouteilles, lues as lettresLues, relireLesLettres } from './bouteilles'
import { ENCORE_UNE, RELIRE } from './bouteilles.textes'
import { enCours as siestesEnCours, JEU as SIESTES, LIRE_LE_CARNET, ouvrirLeCarnet, TOUCHER as CHAT_QUI_DORT } from './siestes'
import { AlbumDuCapitaine, pageDesGardiens } from './album-du-capitaine'
import { GARDIENS } from '../../../src/adventure/histoire/gardiens'
import { JEU as THEATRE } from './theatre'
import { Theatre } from './theatre-scene'
import type { Piece as Histoire } from './theatre.textes'
import { peutProposer, preterSorties, respirer } from './proposer'
import { poserObjetGarde } from './objet-garde'
import { monterMachine, type Machine } from './atelier-phare'
import type { Coin } from './passage-coin'
import { aLeSouvenir, saitOuvrir } from './passages'
import { Box3, BoxGeometry, Color, DirectionalLight, Euler, Fog, Group, Matrix4, Mesh, MeshStandardMaterial, CircleGeometry, Quaternion, Raycaster, Vector2, Vector3, type Object3D, type PerspectiveCamera } from 'three'
import { begin, leave, listActions, play, start, step, waiting, type Attente } from '../../../src/adventure/noyau/actions'
import { evalCondition, indexOf } from '../../../src/adventure/noyau/etat'
import { casesOf, issueAt, type Geste } from '../../../src/adventure/noyau/gestes'
import { dictatedWord, textToShow } from '../../../src/adventure/noyau/textes'
import { QUI_CASE, type Action, type Etat, type Issue, type Moment } from '../../../src/adventure/noyau/types'
import { mayBeSpoken } from '../../../src/adventure/noyau/voix'
import { ADRESSES_DES_LETTRES, ARRIVEES_PROLOGUE, AUBERGISTE, BUTS_PROLOGUE, CHERCHE_L_AUBERGE, HEURE_DE_DORMIR, TOURNEE_PRETE, TROP_TARD, CHOIX_DE_LA_PLACE, DEVANT_LA_BOITE, ET_LE_BANC, LIS_L_ENVELOPPE, QUI_EST_QUI, RAPPEL_DU_MOT, RELANCES_PROLOGUE, etapeDuBut, type But, type Relance } from '../../../src/adventure/histoire/prologue'
import { ELEMENTS, LETTRES } from '../../../src/adventure/histoire/monde'
import { AVENTURE } from '../../../src/adventure/histoire'
import { RIVE_EST } from '../../../src/adventure/histoire/rive-est'
import { HISTOIRE, jumpTo, jumpToMoment, openSession, type Seance } from '../../../src/adventure/ecran/partie'
import { colisDuJour, colisSansEtiquette, courrierPour, courrierRecu, dictablesPour, estPetitMot, jourDeLaSemaine, jusquAuCourrier, premierCourrier, motsFaitsAujourdhui, HISTOIRE_DU_COURRIER, lettresEnMain, PAROLES_DU_COURRIER as PAROLES } from '../../../src/adventure/courrier/jeu'
import { DU_JOUR } from '../../../src/adventure/courrier/fiches'
import type { PontonDuCourrier } from './courrier-ponton'
import { GATEAUX, PetitsMots } from './petits-mots'
import { ColisDuCourrier } from './colis'
import { newGame } from '../../../src/adventure/noyau/etat'
import { sauvegardeDuJeu } from './heros'
import andika from '../../../node_modules/@fontsource/andika/files/andika-latin-400-normal.woff2?inline'
import attachee from '../../../node_modules/@fontsource/playwrite-fr-trad/files/playwrite-fr-trad-latin-400-normal.woff2?inline'
import { Camera } from './camera'
import { ecrire, renommer } from './ecriteaux'
import { ecrire as ecrireSur, Lecture } from './lire'
import { ajouter as ajouterDecor, animer as animerDecor, cachables as cachablesDecor, lever, lire as lireDecor, placer as placerDecor, sorties as sortiesDecor, type Decor as DecorDecl, type Pose } from './decor'
import { solidesSous } from './solides'
import { arrivee, contourner, depart, estChemin, jalonner, lireLieu, Navigation, parLesPortillons, placeLibre, rejoindre, surZone, type DeclLieu, type ObjetLieu, type Touchable } from './navigation'
import { ecarter, recul as pourParler } from './ecart'
import { octets, rendu } from './rendu'
import { Crepuscule } from './attendre'
import { avantLaCasquette } from './vestiaire'
import { Tiroir } from './tiroir'
import { joindreAiles, mainVers } from './deux-mains'
import { separerArbres } from './arbres'
import { detailsDuSol } from './sol-village'
import { lointainDuVillage, PORTEE } from './village-lointain'
import { obstaclesDes, Tableau, type DefTableau, type FicheObjet, type Ressources } from './tableau'
import { Personnage, Piece, type FichePiece } from './personnage'
import { avance, enRoute, sEnvole, type Trajet } from './envolee'
import { tourner, Vivant, vivre } from './vie'
import { aPied } from './marche'
import { monterVie } from './place-vie'
import { basDeMaison } from './bas'
import { Masque } from './masque'
import { farcesOuvertes, jouerSon, lireFarces, monterFarces, UTILES } from './farces'
import { ANIMS_PORT } from './port-farces'
import { TrainVivant } from './train-vif'
import { Voix } from './voix'
import { Droles } from './drole'
import { PassageMargot } from './passage-margot'
import { remplirSacoche } from './sacoche'
import { depart as departDonne, ENCHAINE, garder, mots, relireEtat, signalerFin, signalerVu } from './enchaine'
import { souvenirs } from './souvenirs'
import { PLUME_ROSALIE, VISITES } from './visites-enquete'
import { POEMES } from './poeme-rosalie'
import { BUTS_MYSTERE } from '../../../src/adventure/histoire/mystere'
import type { Point } from './reprise'
import type { Gare } from '../../../src/adventure/histoire/train'
import { prendreLeTrain } from './prendre-train'
import { APRES, Abandon, BOULANGERIE, COURRIER, type Decor, ENQUETE, type Faire, GARE, type Gens, type Invite, MOTS_CHOISIS, MOULIN, PONTON, PROMENADE, TEMPETE_PASSEE, VITE, type PageTournee } from './tournee-page'
import { monterPoste } from './tournee-poste'
import { monterPhare } from './tournee-phare'
import { monterHorloge } from './tournee-horloge'
import { monterTheatre } from './tournee-theatre'
import { monterGourmandises } from './tournee-gourmandises'
import { monterCheminDuMoulin } from './tournee-jardin'
import { monterReves } from './tournee-reves'
import { monterArdoise } from './tournee-ardoise'
import { monterCouleurs } from './tournee-couleurs'
import { monterEnfants } from './tournee-enfants'
import { monterGazette } from './tournee-gazette'
import { monterChat } from './tournee-chat'
import { monterBouteilles } from './tournee-bouteilles'
import { monterMotDoux } from './tournee-mot-doux'
import { monterCasquette } from './tournee-casquette'
import { monterEnquete } from './tournee-enquete'
import { monterHeure } from './tournee-heure'
import { monterRonde } from './tournee-ronde'
import { monterVisiteurs } from './tournee-visiteurs'
import { monterPonton } from './tournee-ponton'
import { monterMatin } from './tournee-matin'
import './page.css'
import './tri.css'
import './arrivee.css'
import './gestes-pont.css'

// Les habitants de la tournée (lots F et G) : ceux qui sont fabriqués entrent dans la page.
const GLB = import.meta.glob(['../modele/{hector,rosalie,suzette,capitaine,mila,milo,lucie,lucien,lili,lino,lulu,ane,cheval,chien}/{hector,rosalie,suzette,capitaine,mila,milo,lucie,lucien,lili,lino,lulu,ane,cheval,chien}.glb', '../modele/barnabe/{barnabe,platre}.glb', '../modele/plume/{plume,sacoche,casquette}.glb', '../modele/margot/margot.glb', '../modele/objets/{casier_tri,poste,quai,caisses,bateau_loutres,boulangerie,lettre,train_gare,gare_tour,gare_tour_porte,gare_guichet,gare_quai_colis,ponton_aiguille_heures,ponton_aiguille_minutes,train_quai,petit_train,voie_ferree,colis,tempete_branche,pomme}.glb', '../modele/objets/{poste,quai,place,rue,village,boulangerie,ile,auberge,theatre,gourmandise,plat}_*.glb', '../modele/objets/{qg_vieux_meuble,table_basse,lettre_violette,qg_poeme_bleu}.glb'], { query: '?inline', import: 'default', eager: true }) as Record<string, string>
const PNG = import.meta.glob(['../modele/objets/boulangerie.masque.png', '../modele/{hector,rosalie,suzette,capitaine,mila,milo,lucie,lucien,lili,lino,lulu,ane,cheval,chien}/{hector,rosalie,suzette,capitaine,mila,milo,lucie,lucien,lili,lino,lulu,ane,cheval,chien}.png', '../modele/barnabe/{barnabe,platre}.png', '../modele/plume/{plume,sacoche,casquette}.png', '../modele/margot/margot.png', '../modele/objets/{casier_tri,poste,quai,caisses,bateau_loutres,boulangerie,lettre,train_gare,gare_tour,gare_tour_porte,gare_guichet,gare_quai_colis,ponton_aiguille_heures,ponton_aiguille_minutes,train_quai,petit_train,voie_ferree,colis,tempete_branche,pomme}.png', '../modele/objets/{poste,quai,place,rue,village,boulangerie,ile,auberge,theatre,gourmandise,plat}_*.png', '../modele/objets/{qg_vieux_meuble,table_basse,lettre_violette,qg_poeme_bleu}.png', '../modele/rosalie/rosalie_mures.png'], { query: '?inline', import: 'default', eager: true }) as Record<string, string>
const FICHES = import.meta.glob(['../modele/{hector,rosalie,suzette,capitaine,mila,milo,lucie,lucien,lili,lino,lulu,ane,cheval,chien}/{hector,rosalie,suzette,capitaine,mila,milo,lucie,lucien,lili,lino,lulu,ane,cheval,chien}.json', '../modele/barnabe/{barnabe,platre}.json', '../modele/plume/{plume,sacoche,casquette}.json', '../modele/margot/margot.json', '../modele/objets/{casier_tri,poste,quai,caisses,bateau_loutres,boulangerie,lettre,train_gare,gare_tour,gare_tour_porte,gare_guichet,gare_quai_colis,ponton_aiguille_heures,ponton_aiguille_minutes,train_quai,petit_train,voie_ferree,colis,tempete_branche,pomme}.json', '../modele/objets/{poste,quai,place,rue,village,boulangerie,ile,auberge,theatre,gourmandise,plat}_*.json', '../modele/objets/{qg_vieux_meuble,table_basse,lettre_violette,qg_poeme_bleu}.json'], { import: 'default', eager: true }) as Record<string, unknown>
// Le ponton du port : la tournée garde son ponton provisoire, dans le décor du quai (scene/tournee/ponton.lieu.json) ;
// le vrai ponton du lot RP (scene/ponton.lieu.json) est monté par la page du bateau (bateau.html, lot JE) et, ici, par les
// journées de courrier (src/courrier-ponton.ts).
const DECLS = import.meta.glob(['../scene/*.lieu.json', '!../scene/ponton.lieu.json', '../scene/tournee/*.lieu.json'], { import: 'default', eager: true }) as Record<string, unknown>
const FICHIERS_DECOR = import.meta.glob('../scene/{place,rue,boulangerie,dedans,theatre,quai,poste,jardin}.decor.json', { import: 'default', eager: true }) as Record<string, unknown>
const fichierDecor = (nom: string) => FICHIERS_DECOR[`../scene/${nom}.decor.json`]
// Un lieu : son fichier (vue, place de Plume, chemins), et ce que son décor dit qui se touche (ses sorties, lot H).
const LIEUX = new Map(Object.values(DECLS).map((j) => { const d = lireLieu(j); return [d.lieu, d.decor ? rejoindre(d, sortiesDecor(fichierDecor(d.decor))) : d] as const }))
const res: Ressources = { glb: async (c) => octets(GLB['../modele/' + c]), fiche: async (c) => FICHES['../modele/' + c] }
surErreur(signaler)
/** Où l'on va pendant l'enquête ; les autres chemins du village attendent. */
const EN_VILLE = ['village.place', 'village.rue-de-mirabou', 'village.boulangerie', 'village.poste', 'port.quai', 'port.bout-du-quai']
const H = COURRIER ? HISTOIRE_DU_COURRIER : ENQUETE ? AVENTURE : HISTOIRE
// Plume y arrive tournée vers nous et vers les loutres ; la sortie est au début du quai de bois (plus loin, il fallait reculer
// l'image jusqu'à ne plus voir ce qui se touche).
if (COURRIER) {
  const d = lireLieu((await import('../scene/ponton.lieu.json')).default)
  LIEUX.set(PONTON, { ...d, vue: [4.4, 2.3, 6.8, 0.6, 0, 0.6], plume: [d.plume[0], d.plume[1], 0.9], brume: 190, touchables: d.touchables.map((t) => ({ ...t, zones: [{ centre: [-2.3, 0.03, 3.6], taille: [1.4, 0.06, 1.6] }] })) })
}
const ix = indexOf(H)
const nomDe = (id: string) => ix.personnages.get(id)?.nom ?? ({ lino: 'Lino', lulu: 'Lulu' }[id] ?? id)
await chargerPolices({ Andika: andika, 'Playwrite FR Trad': attachee })

/**
 * Ce qu'on touche dans l'image pour un élément des fiches (monde.ts) : un objet du décor (« id » ou « id#zone »),
 * ou un personnage (« perso:<id> »). Les boîtes aux lettres : chaque case est la boîte « boite.<case> ».
 */
const CIBLES: Record<string, string[]> = {
  banc: ['banc'],
  // La lettre elle-même, pas l'arbre : l'enfant doit la trouver (Jérémie, 21/12 : « toucher proche de la lettre »).
  tilleul: ['lettre.l5'],
  fenetre: ['boulangerie#fenetre'],
  caisses: ['caisses'],
  'filet-de-peche': ['filet'],
  bureau: ['perso:barnabe'],
  'tiroir-du-casier': ['tiroir'],
  'banc-du-capitaine': ['perso:capitaine'],
  rosalie: ['perso:rosalie'],
  auberge: ['facade.auberge#porte', `perso:${AUBERGISTE}`],
}
/** Le courrier du jour : ce qui se touche avec un petit mot en main (la bonne chose et les autres, de la même façon). */
const CIBLES_COURRIER: Record<string, string[]> = {
  fontaine: ['fontaine'], banc: ['banc'], 'panneau-d-affichage': ['panneau'], tilleul: ['tilleul'], caisses: ['caisses'], 'filet-de-peche': ['filet'], 'sac-de-lettres': ['sac'], dent: ['dent'], moineaux: ['moineaux'],
  fenetre: ['boulangerie#fenetre'], voilier: ['voilier'], cadeau: ['cadeau'], lunettes: ['lunettes'], branche: ['branche'], 'gros-colis': ['gros-colis'], telephone: ['telephone', 'caisses'],
  'bateau-des-loutres': ['bateau', 'bitte'], 'horloge-du-ponton': ['horloge'],
}
/** À quelle distance Plume s'en tient (le milieu de la chose ; le tilleul se regarde de la rue, hors de l'aire de jeux). */
const RECUL_COURRIER: Record<string, number> = { fontaine: 1.25, banc: 0.85, panneau: 0.75, tilleul: 2.3, caisses: 0.8, filet: 0.8, sac: 0.5, dent: 0.5, moineaux: 1.1, cadeau: 0.75, lunettes: 0.6, branche: 0.85, 'gros-colis': 0.6, telephone: 0.7 }
/** Le sac de la poste est coincé entre le mur et la béquille : Plume reste au milieu de la pièce, sans cacher ni lui ni Barnabé. */
const DEVANT_LE_SAC = new Vector3(0.5, 0, 0.5)
/** À côté des caisses, pas devant : sinon Plume cache le téléphone. */
const PRES_DU_TELEPHONE = new Vector3(1.6, 0, -0.3)
/** Où l'on peut chercher à tort (l'issue d'aide d'un geste) : la fontaine, le panneau, quand c'est sous le banc. */
const LEURRES: Record<string, string[]> = { banc: ['fontaine', 'panneau'] }
/** Les habitants, chacun à la place que l'atelier a déclarée sur un meuble du décor. */
/** Suzette devant l'auberge, entre la porte et les tonneaux ; pendant le menu, entre l'ardoise et Hector. */
const SEUIL_AUBERGE: [number, number] = [3.05, -3.3], PRES_DE_L_ARDOISE: [number, number] = [1.95, -3.5]
/** Lino à la poste, devant à droite (lot JA7) : il ne cache ni la porte, ni Milo, ni Barnabé. */
const LINO_ICI: [number, number] = [0.95, 0.62], LINO_LACET = -0.9
const HABITANTS: Record<string, { id: string; sur?: string; place?: string; en?: [number, number]; lacet?: number }[]> = {
  // Chacun à sa façon (Jérémie, 21/12 : « tous même position devant leur maison est bizarre ») : Mila sur son seuil,
  // Lucien sur le sien, à moitié endormi (à sa fenêtre, il était dans la maison : invisible), Hector sur le trottoir près du réverbère, Milo dans l'aire de jeux, Lucie sur son seuil,
  // tournée vers la rue.
  rue: [
    { id: 'mila', sur: 'maison.mila', place: 'seuil', lacet: -0.35 },
    { id: 'lucien', sur: 'maison.lucien', place: 'seuil', lacet: 0.2 },
    { id: 'hector', en: [-1.7, -1.0], lacet: -0.7 },          // à un bras de sa boîte et du réverbère
    { id: 'milo', en: [0.64, -3.17], lacet: -0.45 },
    { id: 'lucie', sur: 'maison.lucie', place: 'seuil', lacet: 0.55 },
  ],
  boulangerie: [{ id: 'rosalie', sur: 'boulangerie', place: 'seuil' }],
  place: [{ id: AUBERGISTE, en: SEUIL_AUBERGE, lacet: -0.35 }],          // devant l'auberge, entre la porte et les tonneaux
  quai: [{ id: 'capitaine', sur: 'banc-capitaine', place: 'assis' }],
}
// Le jour de l'enquête, Rosalie tient sa table dehors (scene/visites.decor.json) ; Plume arrive à côté, sans cacher le carnet.
if (ENQUETE) {
  HABITANTS.boulangerie = [{ id: 'rosalie', en: [-0.1, 0.74], lacet: 0.4 }]
  LIEUX.set(BOULANGERIE, { ...LIEUX.get(BOULANGERIE)!, plume: [...PLUME_ROSALIE, 0.9] })
}
if (APRES) {
  if (TEMPETE_PASSEE) HABITANTS.rue.push({ id: 'lili', en: [0.3, -1.15], lacet: 0.1 })
  // Les enfants d'Augustin sont descendus au village (lot JA7) : Lulu à sa marelle, Lino à la poste.
  HABITANTS.place.push({ id: 'lulu', en: [MARELLE_PLACE.LULU[0], MARELLE_PLACE.LULU[1]], lacet: MARELLE_PLACE.LULU[2] })
  HABITANTS.poste = [{ id: 'lino', en: LINO_ICI, lacet: LINO_LACET }]
}
const fabrique = (id: string) => !!GLB[`../modele/${id}/${id}.glb`]
/** Les lettres posées dans le décor, et le moment qui les fait trouver (elles disparaissent quand il est joué). */
const LETTRES_VUES: Record<string, string> = { 'lettre.l5': 'lettre-du-tilleul', 'lettre.l7': 'lettre-des-caisses', 'lettre.l8': 'lettre-du-filet', lettre: 'lettre-de-la-fenetre' }
/** Les voix : hauteur et débit (le navigateur parle). */
const REGLAGES: Record<string, { pitch: number; rate: number }> = {
  plume: { pitch: 1.1, rate: 1 }, barnabe: { pitch: 0.6, rate: 0.9 }, margot: { pitch: 1.35, rate: 1.15 }, rosalie: { pitch: 0.85, rate: 0.95 }, suzette: { pitch: 1.0, rate: 1.05 },
  hector: { pitch: 0.75, rate: 0.9 }, capitaine: { pitch: 0.55, rate: 0.75 }, mila: { pitch: 1.45, rate: 1.1 }, milo: { pitch: 1.3, rate: 1.1 },
  ondine: { pitch: 0.85, rate: 0.95 }, perle: { pitch: 1.0, rate: 0.88 }, lucie: { pitch: 1.2, rate: 0.95 }, lucien: { pitch: 1.0, rate: 0.8 }, lili: { pitch: 1.55, rate: 0.9 },
  lino: { pitch: 1.6, rate: 1.1 }, lulu: { pitch: 1.8, rate: 1 },
}

// ─── Le rendu, Plume (qui va de lieu en lieu, sa sacoche en bandoulière) ─────────────────────────
const canvas = $<HTMLCanvasElement>('#vue')
const R = rendu(canvas, true)
avantLaCasquette()                               // Plume ne la reçoit qu'au soir de la tournée
const soleil = R.monde.children.find((o) => (o as DirectionalLight).isDirectionalLight && o.castShadow) as DirectionalLight
const TP = await Tableau.monter({ nom: 'Plume', meubles: [], objets: [], personnages: [{ id: 'plume', modele: 'plume', en: [0, 0] }], jeu: 0.002 }, res)
await R.habiller(TP, (c) => PNG['../modele/' + c])
const plume = TP.persos.get('plume')!
const sac = plume.porter(await Piece.lire(await res.glb('plume/sacoche.glb'), (await res.fiche('plume/sacoche.json')) as FichePiece))
sac.material = new MeshStandardMaterial({ map: await R.image(PNG['../modele/plume/sacoche.png']), roughness: 0.82 })
sac.castShadow = sac.receiveShadow = true
const viePlume = new Vivant(plume, { graine: 5 })
// Ce que ses ailes et sa queue évitent : les meubles du lieu où elle est (elle est montée à part, sans meubles).
const presDePlume = new WeakMap<Decor, ReturnType<typeof obstaclesDes>>()
plume.obstacles = () => {
  if (!decor) return []
  // Les décors voisins qu'on voit aussi : le mur de la poste est au bout de la rue, contre la maison de Mila (Jérémie, 26/12).
  return [...new Set([decor, ...[...decors.values()].filter((d) => d.groupe.visible)])].flatMap((d) => {
    let l = presDePlume.get(d)
    if (!l) presDePlume.set(d, (l = obstaclesDes(() => [...d.T.meubles.values()].map((o) => o.racine))))
    return l(plume)
  })
}
// Margot, qui ne fait que passer à la poste (fin du tri) : src/passage-margot.ts.
const TM = await Tableau.monter({ nom: 'Margot', meubles: [], objets: [], personnages: [{ id: 'margot', modele: 'margot', en: [0, 0] }], jeu: 0.002 }, res)
await R.habiller(TM, (c) => PNG['../modele/' + c])
const margot = new PassageMargot(TM.persos.get('margot')!, R.camera)

// ─── Les décors : montés la première fois qu'on y va, gardés ensuite ─────────────────────────────
const decors = new Map<string, Decor>()
// Un seul village (lot H, scene/village.json) : depuis la place on voit la vraie rue de Mirabou (l'aire de jeux,
// la place de la gare au bout), et depuis la rue la place. Le lieu où l'on est reste à l'origine (ses vues, ses chemins, la
// place de Plume sont dans son repère) ; ses voisins du village sont posés autour, pour le regard seulement.
const VILLAGE = (await import('../scene/village.json')).default as unknown as { lieux: Record<string, { decor: string; en: [number, number]; lacet: number }> }
// La boulangerie est une façade de la place : on la voit de trois quarts, avec la vraie place autour (Jérémie, 23/12 : « Bizarre de
// sortir par le côté alors que c'est derrière »). Son repère est celui de la façade (scene/place.decor.json, facade.boulangerie).
const VOISINS: typeof VILLAGE.lieux = { ...VILLAGE.lieux, [BOULANGERIE]: { decor: 'boulangerie', en: [6.2, -2.0], lacet: -Math.PI / 2 } }
/** Ce que la place montre en double quand on est à la boulangerie (qui a sa propre façade et sa lettre). */
const DOUBLONS = ['facade.boulangerie', 'lettre']
const enDouble = (d: Decor, id: string) => ici.lieu === BOULANGERIE && d === decors.get('place') && DOUBLONS.includes(id)
/** Les bêtes et les farces qu'on touche : à la boulangerie, celles de la place. */
const autourDeNous = () => (ici.lieu === BOULANGERIE ? decors.get('place') : decor)
const repere = (l: { en: [number, number]; lacet: number }) => new Matrix4().makeRotationY(l.lacet).setPosition(l.en[0], 0, l.en[1])
/** Le jardin, sur le chemin du moulin : un lieu que le moteur ne connaît pas (comme la boutique de Rosalie). */
const JARDIN = 'village.jardin'
const cleDe = (lieu: string) => (COURRIER && lieu === PONTON ? 'ponton' : lieu.startsWith('port.') ? 'quai' : lieu.slice(lieu.indexOf('.') + 1).replace('rue-de-mirabou', 'rue'))

/** Range dans un groupe ce que `habiller` a mis dans la scène (les meubles, les personnages du décor). */
function ranger(T: Tableau, g: Group): void {
  // Ce qui est accroché à un autre meuble (la lettre du tilleul, le drapeau d'une boîte) reste à son accroche.
  for (const o of [...T.meubles.values(), ...T.objets.values()]) if (!o.racine.parent || o.racine.parent === R.monde) g.add(o.racine)
  for (const p of T.persos.values()) g.add(p.racine)
}
// (Par modèle seulement pour ce qui n'est pas une lettre : les lettres ont toutes le même modèle, et « lettre » (celle de la
// boulangerie) rendait celle du tilleul ou du filet ; l'une revenait ou disparaissait selon l'autre. Jérémie, 23/12.)
const parNom = (T: Tableau, poses: Pose[]) => (nom: string): ObjetLieu | undefined => {
  if (nom.startsWith('perso:')) { const p = T.persos.get(nom.slice(6)); return p && { racine: p.racine } }
  const o = T.meubles.get(nom) ?? T.objets.get(nom) ?? poses.find((p) => p.d.objet === nom && !p.d.id?.startsWith('lettre'))?.o
  return o && { racine: o.racine, zones: o.fiche.zones, places: o.fiche.places }
}
/** Les farces d'un lieu (lot F0) : celles que déclare son fichier de décor, montées dans son groupe (et celles propres au port, lot F1). */
const farcesDe = (T: Tableau, g: Group, fichier: unknown) => monterFarces((id) => T.meubles.get(id) ?? T.objets.get(id), g, lireFarces(fichier), { anims: ANIMS_PORT })
/** Les habitants du lieu (ceux qui sont fabriqués), à leur place. */
const habitants = (cle: string) => (HABITANTS[cle] ?? []).filter((h) => fabrique(h.id)).map((h) => ({ ...h, modele: h.id }))
/** Ce que chacun fait de lui-même, de temps en temps (vie.ts) : Milo ne tient pas en place, Hector est posé. */
const REPERTOIRES: Record<string, { nom: string; poids: number }[]> = {
  milo: [{ nom: 'trepigner', poids: 0.5 }, { nom: 'joie', poids: 0.4 }, { nom: 'balancer', poids: 0.5 }],
  hector: [{ nom: 'etirer', poids: 0.3 }, { nom: 'incliner', poids: 0.3 }],
  mila: [{ nom: 'balancer', poids: 0.4 }, { nom: 'saluer', poids: 0.3 }],
  lucie: [{ nom: 'hausser', poids: 0.3 }, { nom: 'pencher', poids: 0.4 }],
  ane: [{ nom: 'balancer', poids: 0.4 }, { nom: 'hausser', poids: 0.3 }],
  cheval: [{ nom: 'balancer', poids: 0.4 }, { nom: 'etirer', poids: 0.3 }],
  chien: [{ nom: 'trepigner', poids: 0.6 }, { nom: 'joie', poids: 0.4 }],
}
/** Chacun vit un peu (Barnabé, assis, surtout du haut du corps). */
function gensDe(T: Tableau): Map<string, Gens> {
  const g = new Map<string, Gens>()
  let graine = 17
  for (const [id, b] of T.persos) {
    if (id === 'plume') continue
    g.set(id, { b, vie: new Vivant(b, { graine: graine++, repertoire: id === 'barnabe' || id === 'capitaine' ? [{ nom: 'hausser', poids: 0.4 }, { nom: 'etirer', poids: 0.35 }] : REPERTOIRES[id], calme: id === 'milo' ? 4 : 9 }) })
    // Les habitants d'un lieu voisin, vus de loin, ne vivent pas (seul le lieu où l'on est s'anime) : leur queue est
    // rangée une fois, à leur place (sonde des traversées, 22/12 : Mila et Lucien entraient dans leur maison).
    b.racine.updateMatrixWorld(true)
    b.pendre()
  }
  return g
}

/** La vieille machine du bout du quai (le passage de Boulon). */
let machine: Machine | null = null
/** Le petit train qui attend à la gare, au bout de la rue : il fume un peu. */
let trainDeLaGare: TrainVivant | null = null
/** La grande horloge de la gare, au bout de la rue (src/horloge-partout.ts) ; réparée, elle sonne une fois par demi-journée. */
let horlogeDeLaGare: GrandeHorloge | null = null
let aSonne = ''
function mettreLaGareALHeure(lieu: string): void {
  horlogeDeLaGare?.regler(etatDeLHorloge(TEMPETE_PASSEE), heureDuMoment(etat.moment))
  const quand = `${etat.jour}|${etat.moment}`
  if (!horlogeReparee() || aSonne === quand || !['village.rue-de-mirabou', 'village.place'].includes(lieu)) return
  aSonne = quand
  noter('l’horloge de la gare sonne')
  if (!params.has('muet')) for (let i = 0; i < 2; i++) setTimeout(() => jouerSon('cloche'), 700 + i * 1300)
}
/** Le vrai ponton des loutres (journées de courrier). */
let ponton: PontonDuCourrier | null = null
async function monterDecor(cle: string): Promise<Decor> {
  const g = new Group()
  if (cle === 'ponton') {
    ponton = await (await import('./courrier-ponton')).PontonDuCourrier.monter(R, 'Le ponton des loutres')
    const { T, groupe, farces } = ponton.monde
    // Le ponton anime lui-même sa mer, ce qui flotte et ses farces (`ponton.image`).
    return { groupe, interieur: false, objet: parNom(T, []), poses: [], gens: gensDe(T), T, vie: monterVie([]), farces: { ...farces, image() {} } }
  }
  if (cle === 'poste') {
    // La pièce et son décor (lot B), Barnabé assis dans son fauteuil (scene/tri.json, sans la lettre ni Plume).
    const tri = (await import('../scene/tri.json')).default as unknown as DefTableau
    const DECOR = lireDecor((await import('../scene/poste.decor.json')).default)
    const def = ajouterDecor({ ...tri, objets: [], personnages: [...tri.personnages.filter((p) => p.id !== 'plume'), ...habitants('poste')] }, DECOR)
    delete def.geste
    const T = await Tableau.monter(def, res)
    const poses = placerDecor(T, DECOR)
    await R.habiller(T, (c) => PNG['../modele/' + c])
    ranger(T, g)
    const plancher = new Mesh(new CircleGeometry(4, 48), new MeshStandardMaterial({ color: '#C9A274', roughness: 0.95 }))
    plancher.rotation.x = -Math.PI / 2
    plancher.position.y = -0.001
    plancher.receiveShadow = true
    g.add(plancher)
    // Le mot de Margot (T1) : une petite feuille, lâchée par Margot en passant.
    const mot = new Mesh(new BoxGeometry(0.16, 0.004, 0.11), new MeshStandardMaterial({ color: '#FFF6DC', roughness: 0.9 }))
    mot.visible = false
    mot.castShadow = true
    g.add(mot)
    // Le tiroir du socle du casier de tri, où Barnabé range sa vieille casquette (fin du prologue) : Plume l'ouvre (lui
    // est plâtré, et le bureau est derrière son fauteuil, caché).
    tiroir = new Tiroir()
    T.meubles.get('casier')!.racine.add(tiroir.groupe)
    // L'album de timbres de Barnabé (jeux annexes), debout sur le comptoir.
    const album = albumObjet()
    album.position.set(0.98, 0.765, -0.72)
    album.rotation.y = -0.2
    g.add(album)
    // Les objets trouvés au mur de droite, après la porte ; le mur de cartes à gauche, son présentoir sur le comptoir.
    etagere = etagereObjet(plaque(R.renderer, 'Objets trouvés', 'Andika', 0.58, 0.095, '#3B2A1A', '#F6EBD2'))
    etagere.groupe.position.set(MUR_DROIT, 0, 1.2)
    etagere.groupe.rotation.y = -Math.PI / 2
    etagere.ranger(surLEtagere())
    mur = murDeCartes()
    mur.groupe.position.set(MUR_GAUCHE, 1.24, 0.62)
    mur.groupe.rotation.y = Math.PI / 2
    mur.ranger(cartes())
    const comptoir = presentoir()
    comptoir.position.set(1.3, 0.765, -0.74)
    comptoir.rotation.y = -0.3
    g.add(etagere.groupe, mur.groupe, comptoir)
    const enPlus: Record<string, ObjetLieu> = { trouves: { racine: etagere.groupe, zones: etagere.zones }, 'mur-cartes': { racine: mur.groupe }, cartes: { racine: comptoir }, album: { racine: album }, mot: { racine: mot }, tiroir: { racine: tiroir.groupe } }
    // La petite chambre de l'horloge à oiseau (passage de Rubis).
    if (saitOuvrir('horloge')) {
      const mc = (id: string) => T.meubles.get(id)!.racine
      chambre = monterChambre(R.renderer, mc('coucou'), mc('coucou.oiseau'), [mc('decor')])
      ecrireSur(R.renderer, chambre.ecriteau, 'mots', MOTS_HORLOGE, { matiere: 'papier', ecriture: 'imprimerie' }, 2)
    }
    return { groupe: g, interieur: true, objet: (n) => (chambre && n in chambre.objets ? chambre.objets[n] : enPlus[n] ?? parNom(T, poses)(n)), poses, gens: gensDe(T), T, vie: monterVie(poses), farces: farcesDe(T, g, fichierDecor('poste')) }
  }
  if (cle === 'quai') {
    // Le quai (scene/quai.json, sans la lettre ni Plume) et son décor (lot A), sans l'ouverture en mer.
    const quai = (await import('../scene/quai.json')).default as unknown as DefTableau
    // La lettre des caisses (l7) à la place de la lettre violette de l'arrivée ; celle du filet (l8) accrochée au filet.
    const DECOR: DecorDecl[] = [...lireDecor((await import('../scene/quai.decor.json')).default).filter((d) => d.scene !== 'mer'), ...lireDecor((await import('../scene/album.decor.json')).default).map(({ etats: _, ...d }) => d), { id: 'lettre.l8', objet: 'lettre', en: [0, 0], sur: 'filet', accroche: 'lettre' }]
    const objets = quai.objets.map((o) => ({ ...o, id: 'lettre.l7', objet: 'lettre' }))
    const T = await Tableau.monter(ajouterDecor({ ...quai, objets, personnages: habitants('quai') }, DECOR), res)
    const poses = placerDecor(T, DECOR)
    await R.habiller(T, (c) => PNG['../modele/' + c])
    ranger(T, g)
    separerArbres(g)
    machine = monterMachine(g, { en: [-3.12, -0.02], lacet: 0.2, trappe: [-3.31, 0.5] })
    if (saitOuvrir('machine') && aLeSouvenir()) machine.allumer(true)
    const nom = parNom(T, poses)
    albumPhotos = new AlbumDuCapitaine(R.renderer, T.meubles.get('album')!, T.meubles.get('album.ferme')!)
    albumPhotos.ecrire(pageDesGardiens(GARDIENS.map((x) => x.nom)).P3)
    bouteilles = new LesBouteilles({ eau: new Vector3(-5.75, -0.32, 1.7), pose: new Vector3(-4.95, 0, 0.12), rang: new Vector3(-6.2, 0, 0.62), pas: new Vector3(0.12, 0, 0.02) })
    g.add(bouteilles.groupe)
    return { groupe: g, interieur: false, objet: (n) => (n === 'machine' ? machine!.objet : n === 'bouteille' ? { racine: bouteilles!.flotte } : n === 'bouteilles' ? { racine: bouteilles!.rangee } : nom(n)), poses, gens: gensDe(T), T, vie: monterVie(poses), farces: farcesDe(T, g, fichierDecor('quai')) }
  }
  // Un lieu dehors décrit par son fichier de décor (la place, la rue : lot H) ; la boulangerie a aussi son tableau (lot I).
  const base = cle === 'boulangerie' ? ((await import('../scene/boulangerie.json')).default as unknown as DefTableau) : { nom: cle, meubles: [], objets: [], personnages: [], jeu: 0.002 }
  const DECOR = lireDecor(fichierDecor(cle))
  if (TEMPETE_PASSEE && cle === 'rue') DECOR.push({ id: 'pots', objet: 'rue_pots_peinture', en: [0.85, -1.3], lacet: -0.2 })
  if (ENQUETE && cle === 'boulangerie') DECOR.push(...lireDecor((await import('../scene/visites.decor.json')).default))
  // La boulangerie garde sa lettre sur le rebord (la recette de Rosalie).
  const T = await Tableau.monter(ajouterDecor({ ...base, objets: cle === 'boulangerie' ? base.objets : [], personnages: habitants(cle) }, DECOR), res)
  const poses = placerDecor(T, DECOR)
  await R.habiller(T, (c) => PNG['../modele/' + c])
  // Les noms des boîtes, les enseignes, les bras du poteau (fiches).
  ecrire(R.renderer, (id) => T.meubles.get(cle === 'boulangerie' && id === 'facade.boulangerie' ? 'boulangerie' : id))
  ranger(T, g)
  await facades.monter(T, CHEZ, async (f) => R.image(PNG['../modele/objets/' + f]), TEMPETE_PASSEE)
  if (cle === 'place') g.add((coinSouhaits = await monterSouhaits()).groupe, (invention = new InventionDeLaPlace()).groupe)
  const sol = detailsDuSol(cle)            // touffes, fleurettes, cailloux (charte des matières, lot V)
  if (sol) g.add(sol)
  if (cle === 'place') g.add(lointainDuVillage('place'))          // la rue et la boulangerie montrent toujours la place avec elles
  separerArbres(g)          // aucun arbre dans un autre
  if (cle === 'rue') { trainDeLaGare = new TrainVivant(T.meubles.get('petit_train')!); horlogeDeLaGare = new GrandeHorloge((id) => T.meubles.get(id)!) }
  // La lettre du rebord se voit mieux (retour de Jérémie le 21/12 : introuvable de la place) : plus grande, et son coin
  // se soulève au vent de temps en temps (rien ne la désigne : ni lueur, ni doigt).
  // Vue de la place, c'est la façade de la place qui la porte (scene/place.decor.json, déjà agrandie).
  const rebord = cle === 'boulangerie' || cle === 'place' ? parNom(T, poses)('lettre')?.racine : undefined
  if (rebord) {
    if (cle === 'boulangerie') rebord.scale.multiplyScalar(2.7)          // comme sur la façade de la place
    // Appuyée debout contre la fenêtre (à plat, on ne la voyait que par la tranche depuis la place).
    // (debout, elle tourne autour de son milieu : on la remonte pour que son bas repose sur le rebord).
    g.updateMatrixWorld(true)
    const bas = new Box3().setFromObject(rebord).min.y
    rebord.rotation.x += 1.15
    rebord.updateMatrixWorld(true)
    rebord.position.y += bas - new Box3().setFromObject(rebord).min.y
    auVent.push({ o: rebord, rx: rebord.rotation.x, rz: rebord.rotation.z, ou: cle })
  }
  // Sur la place, Hector, qui y vient de la rue avec sa troupe (dresserTheatre) ; les affiches du théâtre.
  const gens = gensDe(T), nom = parNom(T, poses)
  if (ENQUETE && cle === 'boulangerie') visites.installerRosalie(T.meubles, T.persos.get('rosalie')!, await R.image(PNG['../modele/rosalie/rosalie_mures.png']), VERSION)
  if (cle === 'jardin') {
    // Le jardin, au bord du chemin du moulin (jeux annexes 6 et 23) : le relief, le ruisseau, les places à planter.
    const j = (jardin = monterJardin(R.renderer))
    g.add(j.groupe)
    return { groupe: g, interieur: false, objet: (n) => j.objets[n] ?? nom(n), poses, gens, T, vie: monterVie(poses), farces: farcesDe(T, g, fichierDecor(cle)) }
  }
  if (cle === 'place') {
    pancarte = pancarteJardin(R.renderer)
    pancarte.position.set(4.2, 1.15, 2.3)          // le poteau (scene/place.decor.json)
    pancarte.rotation.y = 0.12
    pancarte.visible = false
    g.add(pancarte)
    if (APRES) g.add((craie = new MARELLE_PLACE.MarelleCraie(R.renderer)).groupe)
  }
  const objet = cle !== 'place' ? nom : (n: string) => (n === 'souhaits' ? { racine: coinSouhaits!.boite } : n === 'pancarte' ? { racine: pancarte! } : n === 'marelle' && craie ? { racine: craie.groupe, zones: craie.zones } : n === 'perso:hector' ? gens.has('hector') && { racine: gens.get('hector')!.b.racine } : n === 'perso:margot' ? perchee && { racine: margot.b.racine } : null) || nom(n)
  return { groupe: g, interieur: cle === 'dedans' || cle === 'theatre', objet, poses, gens, T, vie: monterVie(poses), farces: farcesDe(T, g, fichierDecor(cle)) }
}
/** Les murs de la poste (le dedans des planches), et ce que les jeux annexes y accrochent. */
const MUR_DROIT = 1.8, MUR_GAUCHE = -1.6
let etagere: Etagere | null = null
let mur: ReturnType<typeof murDeCartes> | null = null
let chambre: ChambreHorloge | null = null
let jardin: JardinMonde | null = null, pancarte: Group | null = null
let craie: MARELLE_PLACE.MarelleCraie | null = null
const MOTS_HORLOGE = VERSION === 'P5' ? MUR_HORLOGE.long : MUR_HORLOGE.court
/** La lettre du rebord de la boulangerie, qui frémit au vent (un coup de vent toutes les quelques secondes). */
const auVent: { o: Object3D; rx: number; rz: number; ou: string }[] = []
function venter(t: number): void {
  const rafale = Math.max(0, Math.sin(t * 0.9)) ** 6
  for (const v of auVent) {
    v.o.rotation.x = v.rx - rafale * (0.35 + 0.12 * Math.sin(t * 17))
    v.o.rotation.z = v.rz + rafale * 0.08 * Math.sin(t * 11)
  }
}
// ─── Mirabou en couleurs et la boîte à souhaits (jeux annexes 4 et 13, lot JA6) : ce qui reste dans le village ───────
const facades = new Facades()
/** Qui habite quel meuble (rue, place, boulangerie). */
const CHEZ: Record<string, Habitant> = { 'maison.mila': 'mila', 'maison.lucien': 'lucien', 'maison.hector': 'hector', 'maison.milo': 'milo', 'maison.lucie': 'lucie', 'facade.boulangerie': 'rosalie', boulangerie: 'rosalie' }
/** Les enseignes écrites par l'enfant. « Chez Rosalie » prend la place de BOULANGERIE, mais pas pendant la tournée de
 *  l'histoire : là, on la cherche. La planche de l'auberge attend ses mots dès que la tempête est passée. */
let planchePosee: Group | null = null
let objetGarde: Mesh | null = null
function majEnseignes(): void {
  const faites = couleurs().enseignes as Enseigne[], place = decors.get('place')?.T.meubles.get('facade.auberge')
  // La fenêtre de Plume, à l'étage : ce qu'elle a gardé du vide-grenier d'Augustin (jeu annexe 16).
  if (place) objetGarde = poserObjetGarde(place.racine, objetGarde)
  if (place && (TEMPETE_PASSEE || faites.includes('auberge'))) {
    planchePosee?.removeFromParent()
    place.racine.add((planchePosee = planche(R.renderer, faites.includes('auberge') ? ENSEIGNES.auberge.ecrit : 'Au …… ………')))
  }
  if (!faites.includes('rosalie') || (!APRES && !COURRIER)) return
  for (const [lieu, id] of [['place', 'facade.boulangerie'], ['boulangerie', 'boulangerie']]) renommer(R.renderer, 'facade.boulangerie', decors.get(lieu)?.T.meubles.get(id), ENSEIGNES.rosalie.ecrit)
}
let albumPhotos: AlbumDuCapitaine | null = null      // sur le banc du Capitaine (jeu 17)
let bouteilles: LesBouteilles | null = null          // celle qui flotte au bout du quai, et celles qu'on a lues (jeu 10)
let coinSouhaits: COIN.CoinDesSouhaits | null = null
/** L'invention préférée de la machine de Noisette et Moka (jeu 3), qui vit sur la place. */
let invention: InventionDeLaPlace | null = null
async function monterSouhaits(): Promise<COIN.CoinDesSouhaits> {
  const neuf = await chargerObjets(R, res, (c) => PNG['../modele/' + c], COIN.MODELES)
  const c = new COIN.CoinDesSouhaits(R.renderer, (m) => ({ racine: neuf(m), fiche: FICHES[`../modele/objets/${m}.json`] as FicheObjet }))
  c.montrer(construit())
  return c
}
async function decorDe(lieu: string): Promise<Decor> {
  const cle = cleDe(lieu)
  let d = decors.get(cle)
  if (!d) {
    d = await monterDecor(cle)
    if (COURRIER) { const dansLeDecor = d.objet; d.objet = (nom) => petitsMots.objet(nom) ?? colis.objet(nom) ?? dansLeDecor(nom) }
    d.groupe.visible = false
    R.monde.add(d.groupe)
    decors.set(cle, d)
  }
  return d
}

// ─── Des habitants ailleurs que chez eux (jeux annexes, lot JA1) : ce sont eux, pas des copies ─────────────────────
const invites = new Map<string, Invite>()
/** `id`, qui habite le lieu `de`, vient dans ce décor-ci (repère du décor). */
function inviter(id: string, de: Decor, a: Decor, ou: Vector3, l: number): Gens | undefined {
  const g = de.gens.get(id)
  if (!g) return undefined
  const o = g.b.racine
  invites.set(id, { g, de, a, ou: o.position.clone(), lacet: o.rotation.y, obstacles: g.b.obstacles })
  de.gens.delete(id)
  a.gens.set(id, g)
  a.groupe.add(o)
  o.position.copy(ou)
  o.rotation.y = l
  const pres = obstaclesDes(() => [...a.T.meubles.values()].map((m) => m.racine))
  g.b.obstacles = () => pres(g.b)
  return g
}
/** Chacun rentre chez soi, comme il était (`seul` : celui-là seulement). */
function rentrer(seul?: string): void {
  for (const [id, i] of [...invites]) {
    if (seul && id !== seul) continue
    marches.delete(id)
    invites.delete(id)
    const o = i.g.b.racine
    i.a.gens.delete(id)
    i.de.gens.set(id, i.g)
    i.de.groupe.add(o)
    o.position.copy(i.ou)
    o.rotation.y = i.lacet
    o.visible = true
    i.g.b.obstacles = i.obstacles
    // Dans l'ordre d'avant : Plume regarde le premier quand personne ne parle.
    const cle = [...decors].find(([, d]) => d === i.de)?.[0] ?? '', rang = (x: string) => (HABITANTS[cle] ?? []).findIndex((h) => h.id === x)
    const l = [...i.de.gens].sort((x, y) => rang(x[0]) - rang(y[0]))
    i.de.gens.clear()
    for (const [k, v] of l) i.de.gens.set(k, v)
    o.updateMatrixWorld(true)
    i.g.b.pendre()
  }
  if (!seul) marches.clear()
}
/** Qui marche (en petits sauts), et où il se tourne à la fin. */
const marches = new Map<string, { s: Trajet; t: number; lacet: number; tenir: () => void }>()
const faireMarcher = (id: string, points: Vector3[], l: number) => new Promise<void>((tenir) => {
  const g = decor?.gens.get(id), b = g?.b
  if (!g || !b) return tenir()
  marches.set(id, { s: aPied(jalonner([b.racine.position.clone(), ...points], 0.4), b, g.vie), t: 0, lacet: l, tenir })
})
/** Avance la marche de `id` ; rend son accroupi. */
function marcher(id: string, b: Personnage, dt: number): number {
  const m = marches.get(id)
  if (!m) return 0
  m.t += dt
  const a = m.s.a(m.t)
  if (!a.fini) { b.racine.position.copy(a.pos); b.racine.rotation.y = tourner(b.racine.rotation.y, a.lacet, dt, 12) } else {
    b.racine.position.copy(a.pos)
    m.tenir()
    b.racine.rotation.y = tourner(b.racine.rotation.y, m.lacet, dt)
    if (Math.abs(Math.sin((b.racine.rotation.y - m.lacet) / 2)) < 0.01) marches.delete(id)
  }
  b.racine.updateMatrixWorld(true)
  return a.fini ? 0 : a.accroupi
}
const volants = new Volants()
const petitsMots = new PetitsMots(params.has('muet'))
const colis = new ColisDuCourrier(R.renderer, params.has('muet'))

// ─── Dedans, dehors ──────────────────────────────────────────────────────────
const cam = new Camera(R)
const OMBRE_DEDANS = { left: -2.2, right: 2.2, top: 2.2, bottom: -1.2 }
const OMBRE_DEHORS = { left: -7, right: 7, top: 6, bottom: -6 }
function ambiance(d: Decor, decl: DeclLieu): void {
  R.monde.background = new Color(d.interieur ? '#E9D9BE' : '#CFE7F3')
  R.monde.fog = d.interieur ? null : new Fog('#CFE7F3', 22, decl.brume ?? 80)
  R.camera.far = d.interieur ? 40 : ici.lieu === PONTON ? 320 : Object.values(VOISINS).some((l) => l.decor === cleDe(ici.lieu)) ? PORTEE : 150      // du ponton, on voit le large
  R.orbit.maxDistance = d.interieur ? 7 : 30
  Object.assign(soleil.shadow.camera, d.interieur ? OMBRE_DEDANS : OMBRE_DEHORS)
  soleil.shadow.camera.far = d.interieur ? 10 : 30
  soleil.position.set(...((d.interieur ? [-2.6, 3.2, 1.8] : decl.soleil ?? [-5, 8, 4]) as [number, number, number]))
  soleil.shadow.camera.updateProjectionMatrix()
  cam.ouvrir(decl.angle ?? null)
  if (decl.angle === undefined) R.camera.fov = decl.fov ?? 32
  R.camera.updateProjectionMatrix()
  if (COURRIER || crepuscule || auDodo() || (ENQUETE && etat.moment === 'soir')) lumiereDuSoir(d.interieur)
}
/** Les journées de courrier ont un soir (`passerLHeure`), le prologue aussi (l'heure d'aller à l'auberge) : le ciel et les lumières baissent ; dedans, les lumières seules. */
let crepuscule: Crepuscule | null = null
function lumiereDuSoir(dedans: boolean): void {
  const fond = R.monde.background, soir = etat.moment === 'soir' ? 1 : 0
  if (!crepuscule) {
    R.monde.background = new Color('#CFE7F3')                 // son « jour » est celui du dehors
    crepuscule = new Crepuscule(R, { baisse: 0.3 })
  }
  crepuscule.mettre(soir)
  soleil.color.set(soir ? '#FFB98A' : '#FFEBD0')              // un soleil bas, doré
  if (dedans) R.monde.background = fond
}

// ─── Le temps de la page ─────────────────────────────────────────────────────
let horloge = 0
const attentes = new Attentes(() => horloge)
const { attendre } = attentes
let partie = 0
const encore = (n: number) => { if (n !== partie) throw new Abandon() }

const voix = new Voix({
  reglages: REGLAGES,
  muet: params.has('muet'),
  permis: (texte, ensemble) => mayBeSpoken(H, texte, ensemble),
  rythme: (qui) => (qui === 'plume' ? plume : decor?.gens.get(qui)?.b)?.fiche.parole?.rythme ?? 1,
})

// ─── Plume : elle vit, elle sautille ─────────────────────────────────────────
let trajet: { s: Trajet; t: number; tenir: () => void } | null = null
let lacet = 0
const tete = (b: Personnage) => b.versMonde(b.position('head'))
// Plume contourne ce qui est solide dans les lieux visibles (navigation.ts, contourner : règle des traversées du 22/12).
const solidesDe = new WeakMap<Decor, ReturnType<typeof solidesSous>>()
const obstacles = () => [...decors.values()].filter((x) => x.groupe.visible).flatMap((x) => {
  let l = solidesDe.get(x)
  if (!l) solidesDe.set(x, (l = solidesSous([...[...x.T.meubles.values()].map((o) => o.racine), ...(x === decors.get('quai') && machine ? [machine.groupe] : [])])))
  return l
})
/** Ceux qui sont là, sauf Plume : aucun trajet ne finit contre eux (src/ecart.ts), sauf dans la scène de la casquette,
 *  de la main à la main, où ses places sont réglées tout près de Barnabé. */
const autour = () => [...(decor?.gens.values() ?? [])].map((g) => g.b).filter((b) => b !== plume && b.racine.visible)
/** La trappe du quai (src/atelier-phare.ts) dépasse des planches de 2 cm : on pose le pied dessus, pas dedans (Jérémie, 24/12). */
const surLaTrappe = (points: Vector3[]) => {
  if (!machine || machine.ouverture > 0.05 || decor !== decors.get('quai')) return points
  const { x, z } = machine.trappe
  return points.map((p) => (Math.abs(p.x - x) < 0.48 && Math.abs(p.z - z) < 0.43 ? p.clone().setY(Math.max(p.y, 0.03)) : p))
}
const sautiller = (points: Vector3[], vole = !decor?.interieur) => new Promise<void>((tenir) => { trajet = { s: enRoute(surLaTrappe(contourner(sceneCasquette ? points : ecarter(parLesPortillons(points, ici.clotures ?? []), plume, autour()), obstacles())), plume, viePlume, { vole }), t: 0, tenir } })
function poserPlume(p: Vector3, l: number): void {
  plume.racine.position.copy(p)
  lacet = l
  versLacet = null
}
/** Dans la poste, Plume se réjouit tournée vers nous : de profil, son aile droite entre dans le casier de tri
 *  (outils/trajets.ts, 21/12 ; comme src/tri.ts, feter). Ailleurs, elle reste comme elle est. */
let versLacet: number | null = null
async function feter(nom: string, poids = 1): Promise<void> {
  if (ici.lieu !== 'village.poste') { await viePlume.jouer(nom, poids); return }
  versLacet = -0.1          // comme tri.ts (FACE)
  await attendre(0.3)
  await viePlume.jouer(nom, poids)
}

// ─── Le moteur ───────────────────────────────────────────────────────────────
const memoire = new Map<string, string>()
const stock = { getItem: (k: string) => memoire.get(k) ?? null, setItem: (k: string, v: string) => void memoire.set(k, v), removeItem: (k: string) => void memoire.delete(k) }
let seance: Seance
let etat: Etat
const journal: string[] = []
function noter(s: string): void {
  journal.push(s)
  $('#journal').textContent = journal.slice(-16).join('\n')
}
const bulle = (qui: string | null, texte = '') => ecrireBulle(qui && nomDe(qui), texte)

// ─── Ce qui se touche ────────────────────────────────────────────────────────
const nav = new Navigation()
/** Plume dit les chemins qu'elle peut prendre ici (src/chemins-dits.ts). Pas pendant le prologue : là, elle dit son but. */
const chemins = (n: number, relance = false): Promise<void> => suspendre(direLesChemins({ lieu: etat.lieu, ouverts: () => (pret ? nav.ouverts.map((t) => t.vers) : []), parler: (v) => nav.parler(v), dire: (qui, texte) => dire(n, qui, texte) }, relance))
R.monde.add(nav.groupe)
let ici: DeclLieu = LIEUX.get('village.poste')!
let decor: Decor | null = null
let pret = false
let touche: ((t: Touchable) => void) | null = null

// ─── Ce que l'enfant peut faire ici : sortir, et ce que les moments proposés demandent de toucher ─────────────
const faires = new Map<string, Faire>()
/** La lettre choisie dans la sacoche (null : aucune). */
let choisie: string | null = null

/** Le premier geste d'un moment, s'il commence par là. */
const premierGeste = (m: Moment) => (m.pas[0]?.t === 'geste' ? (m.pas[0] as Geste) : null)
/** Ce que l'enfant touche pour un geste : les cases (boîtes), ou la cible de l'élément, et ses leurres. */
function touchablesDe(id: string, g: Geste, lettre?: string): Touchable[] {
  const out: Touchable[] = []
  // Une lettre du courrier : quelqu'un qui la refuse n'a que l'issue d'aide.
  // (Un petit mot qui dit une heure : au mauvais moment, c'est l'issue « pas maintenant » qui répond.)
  const bonne = (g.issues.find((o) => !o.aide && (!COURRIER || !o.si || evalCondition(H, etat, seance.ctx, o.si))) ?? g.issues.find((o) => o.aide) ?? g.issues[0]).id, aide = g.issues.find((o) => o.aide)?.id
  const cases = casesOf(H, g)
  if (cases.length) {
    for (const c of cases) {
      const vers = `case:${id}:${c.id}`
      faires.set(vers, { moment: id, case: c.id, lettre })
      out.push({ vers, objets: [`boite.${c.id}`] })
    }
    return out
  }
  const vers = `jouer:${id}`
  // Rien à toucher pour cet élément dans l'image (la sacoche, le colis : les tableaux de la poste) : pas proposé ici.
  // Le courrier du jour se remet en main propre : à qui est vraiment dans l'image.
  // Un petit mot : la chose qu'il dit, ou un leurre (les personnes comprises), si elle est dans l'image.
  const chose = CIBLES_COURRIER[g.sur]
  const objets = !COURRIER ? CIBLES[g.sur] : decor?.gens.has(g.sur) ? [`perso:${g.sur}`, ...(g.sur === 'cheval' ? ['perso:chien'] : [])] : chose && decor?.objet(chose[0].split('#')[0]) ? chose : null
  if (!objets) return out
  faires.set(vers, { moment: id, issue: bonne, lettre })
  // Le filet passe devant la vieille machine de Boulon, qui en cache un coin (Jérémie, 23/12) : tant que sa lettre y est,
  // c'est elle que le doigt prend. Ensuite le filet ne se touche plus, et la machine a tout son dessin.
  // (Dans une journée de courrier, le filet n'a pas de lettre : il prenait le doigt posé sur les lunettes de d8-1.)
  // (Margot est perchée sur les caisses : le téléphone, sous son aile, garde le doigt.)
  const devant = COURRIER ? objets[0].startsWith('perso:') && g.sur !== 'margot' : g.sur === 'filet-de-peche'
  out.push({ vers, objets, ...(devant ? { devant } : {}) })
  if (aide) for (const l of LEURRES[g.sur] ?? []) {
    faires.set(`${vers}:${l}`, { moment: id, issue: aide, lettre })
    out.push({ vers: `${vers}:${l}`, objets: [l] })
  }
  return out
}

const COLIS = 'colis-a-etiqueter'
const estEtiquetage = (moment: string) => COURRIER && moment.startsWith('etiqueter.')
/** Les lieux où l'on peut aller d'ici. */
function cheminsOuverts(): string[] {
  const vers = listActions(H, etat, seance.ctx).flatMap((a) => (a.type === 'aller' && (!ENQUETE || EN_VILLE.includes(a.vers)) ? [a.vers] : []))
  // En promenade, le chemin du moulin mène au pont (src/pont-promenade.ts) : une autre page, que ce moteur ne connaît pas.
  if (PROMENADE && etat.lieu === 'village.place') vers.push(MOULIN)
  if (PROMENADE && etat.lieu === 'village.rue-de-mirabou') vers.push(GARE)
  return vers
}
/** Ce que le moteur ouvre maintenant, dans ce lieu : sorties, dormir, options d'un choix, gestes des moments proposés. */
function ouverts(): { vers: Set<string>; plus: Touchable[] } {
  faires.clear()
  const w = waiting(H, etat, seance.ctx)
  if (w?.pas.t === 'choix') return { vers: new Set(w.reponses.map((r) => 'option:' + r)), plus: [] }
  // Un geste en cours (après une aide) : on retouche, ailleurs ou au bon endroit.
  if (w?.pas.t === 'geste') {
    const plus = touchablesDe(w.moment.id, w.pas, w.pas.objet)
    return { vers: new Set(plus.map((t) => t.vers)), plus }
  }
  const vers = new Set<string>(), plus: Touchable[] = [], soir = auDodo()
  // Le soir du prologue, on sort de la poste, et sur la place on ne va plus qu'à l'auberge.
  if (!soir || etat.lieu !== 'village.place') for (const v of cheminsOuverts()) vers.add(v)
  for (const a of listActions(H, etat, seance.ctx)) {
    if (a.type === 'dormir' && !COURRIER && !APRES && !ENQUETE && !soir) vers.add('dormir')
    if (ENQUETE && a.type === 'jouer') {
      // Le poème de Pépin passe devant : Rosalie le reçoit d'abord, son carnet reste à toucher.
      const objets = POEMES[a.moment] ? ['perso:rosalie'] : poemeADonner() ? VISITES[a.moment]?.filter((o) => o !== 'perso:rosalie') : VISITES[a.moment], vers1 = `jouer:${a.moment}`
      if (objets) { plus.push({ vers: vers1, objets }); vers.add(vers1) }
      continue
    }
    if (a.type !== 'jouer' || APRES) continue
    const m = ix.moments.get(a.moment)!
    // Un colis à étiqueter : le toucher, c'est se le faire dicter (une lettre en main ou non).
    if (estEtiquetage(m.id)) {
      const vers1 = `jouer:${m.id}`
      if (m.id === `etiqueter.${colisSansEtiquette(etat)[0]}` && decor?.objet(COLIS)) { faires.set(vers1, { moment: m.id }); plus.push({ vers: vers1, objets: [COLIS] }); vers.add(vers1) }
      continue
    }
    const g = premierGeste(m)
    if (!g) continue
    // Un geste avec une lettre : seulement quand c'est elle qui est choisie dans la sacoche.
    if (g.objet && g.objet !== choisie) continue
    if (COURRIER && g.defi !== choisie) continue            // un petit mot aussi se tient en main (lu d'abord)
    for (const t of touchablesDe(m.id, g, g.objet)) { plus.push(t); vers.add(t.vers) }
  }
  const auberge = plus.find((t) => t.vers === 'jouer:a-l-auberge')
  if (auberge) {
    auberge.repere = rondDeLAuberge
  }
  return { vers, plus }
}
/** Le poème de Pépin, quand Rosalie est là pour le recevoir : le moment qui le lui donne. */
function poemeADonner(): string | null {
  if (!ENQUETE || etat.enCours) return null
  return listActions(H, etat, seance.ctx).flatMap((a) => (a.type === 'jouer' && POEMES[a.moment] ? [a.moment] : []))[0] ?? null
}
/** Les lettres de la sacoche qu'on peut donner ICI (un moment proposé les demande). */
function aDonnerIci(): string[] {
  if (ENQUETE) return poemeADonner() ? Object.values(POEMES).filter((o) => etat.sacoche.includes(o)) : []
  const out: string[] = []
  if (APRES || ENQUETE) return out
  for (const a of listActions(H, etat, seance.ctx)) {
    if (a.type !== 'jouer') continue
    const g = premierGeste(ix.moments.get(a.moment)!)
    if (g?.objet && etat.sacoche.includes(g.objet) && !out.includes(g.objet)) out.push(g.objet)
  }
  return out
}

/** L'enfant peut toucher ce qui est ouvert (rien n'est désigné ; à la souris, le survol l'éclaire). Tenu quand il a touché. */
function attendreToucher(): Promise<Touchable> {
  montrerTout()
  pret = true
  const p = new Promise<Touchable>((r) => (touche = r))
  // Le chemin touché pendant qu'un habitant proposait son jeu : on y va.
  const chemin = nav.ouverts.find((t) => t.vers === enSortant)
  enSortant = null
  if (chemin) { nav.prendre!(chemin); return p }
  // Un vrai choix (le choix du soir) : des boutons écrits, le texte des fiches (règle de Jérémie, 22/12). Toucher la porte
  // ou la lune dans l'image vaut toujours le même choix.
  const w = waiting(H, etat, seance.ctx)
  // (La fin de la tournée a ses propres boutons, avec la question écrite : boutonsDuChoix.)
  if (w?.pas.t === 'choix' && !CHOIX_EN_BOUTONS.has(w.moment.id)) {
    const vers = (id: string) => ici.touchables.find((t) => t.vers === `option:${id}`) ?? ({ vers: `option:${id}` } as Touchable)
    void montrerBoutons(w.pas.options.filter((o) => w.reponses.includes(o.id)).map((o) => ({ id: o.id, texte: o.bouton }))).then((id) => { if (id) touche?.(vers(id)) })
    void p.finally(cacherBoutons)
  }
  return p
}
let ouvertsVus: string[] = []
/** Un objet ou une personne du lieu, invités compris. */
const objetIci = (nom: string): ObjetLieu | undefined => { if (nom === 'chat.sieste') return leChat.objet(nom); if (nom === 'carnet.chat') return { racine: sonCarnet }; const g = nom.startsWith('perso:') ? decor?.gens.get(nom.slice(6)) : undefined; return g ? { racine: g.b.racine } : decor!.objet(nom) }
function montrerTout(): void {
  const ici0 = ici
  // Une seule lettre à donner ici : elle est déjà choisie.
  // Un geste avec une lettre déjà commencé (après une aide) : c'est elle qui reste en main.
  const w = waiting(H, etat, seance.ctx)
  const donner = w?.pas.t === 'geste' && w.pas.objet ? [w.pas.objet] : aDonnerIci()
  // (Une lettre du courrier ne se choisit qu'en la lisant, et reste en main d'un lieu à l'autre.)
  if (COURRIER) { if (choisie && !etat.sacoche.includes(choisie)) choisie = null }
  else if (choisie && !donner.includes(choisie)) choisie = null
  // (Pas devant les boîtes : une lettre en main se glisse dans la boîte touchée, et l'enfant veut d'abord lire le nom.)
  if (!COURRIER && !choisie && donner.length === 1 && !ici0.pres) choisie = donner[0]
  sacoche()
  const o = annexesATrouver(boitesALire(ouverts()))
  ouvertsVus = [...o.vers]
  boutonsDuChoix(w)
  // Une sortie des fiches que le lieu ne montre pas encore : dite au journal (et au robot), pas inventée.
  // (Dormir est toujours permis, mais ne se montre que là où il y a un lit : l'auberge.)
  const manque = [...o.vers].filter((v) => v !== 'dormir' && !v.includes(':') && !ici0.touchables.some((t) => t.vers === v))
  if (manque.length) noter(`pas encore dans l'image de ${ici0.lieu} : ${manque.join(', ')}`)
  nav.montrer({ ...ici0, touchables: [...o.plus, ...ici0.touchables] }, o.vers, objetIci)
  // Une lettre en main dans la rue : on voit les boîtes de près pour lire les noms ; sinon le plan large.
  // Déjà de près, on y reste tant qu'il reste une lettre pour la rue, choisie ou non : boîte après boîte (Jérémie, 23/12).
  // (Le courrier : le plan large d'abord, on peut repartir vers la place ; les flèches mènent près des gens.)
  // « Voir toute la rue » le demande aussi, une lettre en main : c'est de là qu'on repart vers la place.
  if (ici0.pres && (choisie || (presX !== null && donner.length)) && !COURRIER && !largeVoulu) longer(presX ?? plume.racine.position.x)
  else if (presX !== null) { presX = null; void cam.aller(ici0.vue, 0.9).then(() => { if (presX === null && pret) voirTout() }) }
  else voirTout()
  flechesDuPanier()
}

// ─── Lire de près le nom d'une boîte (geste commun lire.ts) ─────────────────────────────────────────────────
// Jérémie (21/12) : dans la rue, on doit pouvoir lire les noms des boîtes. Toucher une boîte, c'est d'abord la lire :
// la caméra s'approche de son nom, le nom s'écrit aussi en grand ; « ◀ Revenir », ou, une lettre choisie dans la
// sacoche, « Glisser la lettre » dans CETTE boîte (le moteur juge la case). Toutes les boîtes se lisent de la même
// façon, avec ou sans lettre : rien ne désigne la bonne. La voix ne lit pas le nom (c'est à l'enfant de le lire).
const CASES = ELEMENTS.find((e) => e.id === 'boites-aux-lettres')?.cases ?? []
const STYLE_BOITE = { matiere: 'papier', ecriture: 'imprimerie' } as const
/** Pour chaque case, ce qu'il faut toucher pour y glisser la lettre choisie (les gestes des fiches). */
const livrer = new Map<string, Touchable>()
function boitesALire(o: { vers: Set<string>; plus: Touchable[] }): { vers: Set<string>; plus: Touchable[] } {
  livrer.clear()
  const plus = o.plus.filter((t) => !(t.vers.startsWith('case:') && livrer.set(faires.get(t.vers)!.case!, t)))
  const vers = new Set([...o.vers].filter((v) => !v.startsWith('case:')))
  // Le courrier du jour : la boîte de quelqu'un vaut sa main.
  if (COURRIER) for (const c of CASES) { const t = o.plus.find((x) => x.objets?.[0] === `perso:${c.id}`); if (t) livrer.set(c.id, t) }
  for (const c of CASES) {
    // Une boîte sans nom (la sixième : personne n'habite au fond de l'impasse) n'a rien à lire : elle ne se touche pas.
    if (!c.etiquette || !decor?.T.meubles.get(`boite.${c.id}`)) continue
    plus.push({ vers: `lire:${c.id}`, objets: [`boite.${c.id}`] })
    vers.add(`lire:${c.id}`)
  }
  return { vers, plus }
}
const lecture = new Lecture(cam, { boite: $('#lecture-pres'), texte: $('#ecrit') })
let lue: string | null = null
let finLecture: ((t: Touchable | null) => void) | null = null
/** Lit la boîte de près ; rend ce qu'il faut jouer ensuite (la lettre glissée dans cette case) ou null (revenir). */
async function lireBoite(n: number, c: string): Promise<Touchable | null> {
  const texte = CASES.find((x) => x.id === c)?.etiquette ?? ''
  noter(`lit de près la boîte « ${c} »`)
  lue = c
  boiteLue = true
  boutonLarge.hidden = true                 // de près, c'est « Revenir » qui ramène
  $('#ecrit').hidden = !texte
  await lecture.approcher(decor!.T.meubles.get(`boite.${c}`)!, 'nom', texte, STYLE_BOITE)
  encore(n)
  const choix = new Promise<Touchable | null>((r) => (finLecture = r))
  expliquerLaBoite(n, choix)
  const t = await choix
  lue = null
  // Une lettre glissée dans la rue : l'image va droit à la boîte et à qui répond (issueMontree), sans repasser par le plan d'avant.
  if (t && !COURRIER && faires.get(t.vers)?.case) lecture.quitter()
  else await lecture.revenir()
  encore(n)
  return t
}
/** Devant la boîte : comment y glisser une lettre, dit la première fois, puis redit si l'enfant hésite devant l'une d'elles. */
function expliquerLaBoite(n: number, choix: Promise<unknown>): void {
  if (COURRIER || !aDonnerIci().length) return
  if (!ditsArrivee.has(DEVANT_LA_BOITE.aChoisir.cle)) voix.libre(direGlisser(n))
  relancer(choix, DELAIS.map((apres) => ({ apres, dire: () => direGlisser(n) })), () => !!voix.parle)
}
/** Comment glisser une lettre, selon que l'enfant en a touché une ou non. */
function direGlisser(n: number): Promise<void> {
  const d = choisie ? DEVANT_LA_BOITE.enMain : DEVANT_LA_BOITE.aChoisir
  ditsArrivee.add(d.cle)
  return suspendre(dire(n, d.qui, d.texte, true))
}
/** Ce que joue la lettre en main, donnée à cette boîte ou à son habitant ; rien si elle ne se donne pas ici. */
const remise = (c: string): Touchable | undefined => (choisie ? (boitesALire(ouverts()), livrer.get(c)) : undefined)
/** La lettre en main glissée dans la boîte lue de près, en la touchant : pas de bouton (Jérémie, 23/12 et 26/12). */
function glisserIci(): void {
  const t = lue && finLecture ? remise(lue) : undefined
  if (t) finir(t)
}
const finir = (t: Touchable | null) => { const f = finLecture; finLecture = null; f?.(t) }
$('#boite-revenir').onclick = () => finir(null)
$('#ecrit').onclick = glisserIci

// ─── Les jeux annexes d'ici : le mot doux dans la rue, l'album à la poste ─────────────────────────────────────────
/** Un mot doux en main : toucher une boîte ou un habitant le lui donne. */
let motEnMain = false
let lacherMot: (() => void) | null = null
/** Mila propose quand les lettres de la rue sont remises (jamais au milieu de la tournée des boîtes). */
const motDouxOuvert = () => etat.lieu === 'village.rue-de-mirabou' && !etat.enCours && !!decor?.gens.has('mila') && !!etat.joues['lettre-du-tilleul'] && !aDonnerIci().length
const albumAPresenter = () => etat.lieu === 'village.poste' && !!decor?.gens.has('barnabe') && annexes.timbres().length > 0 && !annexes.vu(VU_ALBUM)
/** Rosalie propose son goûter quand sa recette est rendue ; la tournée finie, toujours : la partie que fabrique la page
 *  (la promenade, après la tempête) ne rejoue pas la recette, et sa boulangerie restait muette (Jérémie, 26/12). */
const gouterOuvert = () => etat.lieu === 'village.boulangerie' && !etat.enCours && !!decor?.gens.has('rosalie') && (APRES || !!etat.joues['remettre.recette'])
/** Hector et Milo sont à la table de l'auberge quand ils ont leur lettre (pas le matin où l'on part au moulin). */
let auMatin = false
/** Le soir du prologue : plus qu'une chose à faire, aller dormir à l'auberge (les jeux et les autres chemins attendent demain). */
const auDodo = () => !COURRIER && !APRES && !ENQUETE && evalCondition(H, etat, seance.ctx, HEURE_DE_DORMIR)
/** L'enfant a cherché un moment : la porte de l'auberge montre son rond doré. */
let rondDeLAuberge = false
const attendentLeMenu = () => !auMatin && !auDodo() && !!etat.joues['livrer.l3'] && !!etat.joues['livrer.l4']
const ardoiseOuverte = () => etat.lieu === 'village.place' && !etat.enCours && attendentLeMenu()
/** Le Capitaine parle de ses graines quand il a eu sa lettre ; ensuite, un petit panneau y mène aussi, de la place. */
const jardinConnu = () => !etat.enCours && !auMatin && !auDodo() && !!etat.joues['remettre.l8']
const grainesOuvertes = () => etat.lieu === 'port.bout-du-quai' && jardinConnu() && !!decor?.gens.has('capitaine')
/** Lucien dort sur son seuil quand la rue a eu ses lettres : Lucie propose de lui souffler un rêve. */
const revesOuverts = () => etat.lieu === 'village.rue-de-mirabou' && !etat.enCours && lettresDeLaRue() && !!decor?.gens.has('lucie') && !!decor.gens.has('lucien') && !aDonnerIci().length
/** Ce qui se touche en plus de l'histoire (rien ne le désigne) : Mila, l'album, Rosalie, l'ardoise, ceux à qui offrir. */
function annexesATrouver(o: { vers: Set<string>; plus: Touchable[] }): { vers: Set<string>; plus: Touchable[] } {
  if (COURRIER || auDodo()) return o
  const plus = (vers: string, objet: string) => { o.vers.add(vers); o.plus.push({ vers, objets: [objet] }) }
  if (motDouxOuvert()) { plus('annexe:mot-doux', 'perso:mila'); o.plus.at(-1)!.devant = true }
  if (etat.lieu === 'village.poste') { plus('annexe:album', 'album'); plus('annexe:horloge', 'coucou') }
  if (jeuxDeLaPoste()) {
    plus(`annexe:${CARTE}`, 'cartes')
    if (cartes().length) plus('annexe:mes-cartes', 'mur-cartes')
    if (decor?.gens.has('milo')) { plus(`annexe:${TROUVES}`, 'perso:milo'); o.plus.at(-1)!.objets!.push('trouves') }
  }
  if (theatreOuvert()) { plus(`annexe:${THEATRE}`, 'facade.theatre'); o.plus.at(-1)!.objets!.push('perso:hector') }
  const pris = (id: string) => o.plus.some((t) => t.objets?.includes(`perso:${id}`))          // l'histoire d'abord
  if (gouterOuvert() && !pris('rosalie')) { plus(`annexe:${GOUTER}`, 'perso:rosalie'); o.plus.at(-1)!.objets!.push('boulangerie') }          // sa boutique aussi, comme le théâtre
  if (grainesOuvertes() && !pris('capitaine')) plus(`annexe:${JEU_JARDIN}`, 'perso:capitaine')
  if (etat.lieu === 'village.place' && jardinConnu()) plus(`annexe:${JEU_JARDIN}:place`, 'pancarte')
  if (revesOuverts()) { plus(`annexe:${REVES}`, 'perso:lucie'); if (!panier().length) plus(`annexe:${REVES}:lucien`, 'perso:lucien') }
  // (Aussi pendant un choix qui attend : à la poste, Barnabé demande toujours si la tournée est finie.)
  const w = waiting(H, etat, seance.ctx)
  if (panier().length && (!etat.enCours || w?.pas.t === 'choix')) for (const id of decor?.gens.keys() ?? []) if (aUnGout(id) && !pris(id) && !emprunte(id)) { plus(`annexe:offrir:${id}`, `perso:${id}`); o.plus.at(-1)!.devant = true }
  if (etat.lieu === 'port.bout-du-quai' && !etat.enCours) plus('annexe:machine', 'machine')
  if (facadesOuvert()) { plus(`annexe:${FACADES}`, 'perso:lili'); o.plus.at(-1)!.devant = true }
  if (blaguesOuvertes()) plus(`annexe:${BLAGUES}`, 'perso:lino')
  if (marelleOuverte()) { plus(`annexe:${MARELLE}`, 'perso:lulu'); o.plus.at(-1)!.objets!.push('marelle#ciel') }
  if (souhaitsOuverts()) { plus(`annexe:${SOUHAITS}`, 'souhaits'); o.plus.at(-1)!.objets!.push('perso:lucie') }
  if (gazetteOuverte()) plus(`annexe:${GAZETTE}`, 'perso:margot')
  if (bouteilleLa()) plus(`annexe:${BOUTEILLES}`, 'bouteille')
  if (etat.lieu === 'port.bout-du-quai' && !etat.enCours && lettresLues()) plus('annexe:lettres', 'bouteilles')
  if (siestesOuvertes()) plus(`annexe:${SIESTES}`, 'chat'), Object.assign(o.plus.at(-1)!, { objets: ['chat', 'carnet.chat'], devant: true })
  if (leChat.la && !COURRIER && (!etat.enCours || waiting(H, etat, seance.ctx)?.pas.t === 'choix')) { o.vers.add(CHAT_QUI_DORT.vers); o.plus.push(CHAT_QUI_DORT) }
  if (photosOuvertes()) plus(`annexe:${PHOTOS_CAPITAINE}`, 'album.ferme')
  // Hector est devant la porte de l'auberge (dormir) : `devant`.
  if (ardoiseOuverte() && aTable.size) {
    for (const id of aTable) if (!pris(id)) { plus(`annexe:table:${id}`, `perso:${id}`); if (id === 'hector') o.plus.at(-1)!.devant = true }
    plus('annexe:ardoise', 'auberge.ardoise')
    o.plus.at(-1)!.objets!.push('auberge.table')
  }
  return o
}
/** Si la page recommence, un jeu annexe reste en suspens (il ne rend pas d'erreur). */
const suspendre = <X>(p: Promise<X>): Promise<X> => p.catch((e) => { if (e instanceof Abandon) return new Promise<X>(() => {}); throw e })
const direAnnexe = (n: number, qui: string, texte: string): Promise<void> => (enSortant ? Promise.resolve() : suspendre(dire(n, qui, texte)))
// Pendant qu'un habitant propose son jeu, les chemins du lieu restent là (src/proposer.ts). En toucher un, c'est dire « une autre
// fois » : le jeu se range comme après un non, sans un mot de plus, et Plume prend ce chemin.
let enSortant: string | null = null
const AU_LARGE = 'au-large'
preterSorties({
  montrer: () => {
    // De près, plusieurs chemins s'entassaient au bord de l'image (devant le théâtre) : une seule flèche ramène alors au plan
    // large, où chacun a la sienne.
    const vers = ici.lieu === etat.lieu && !auDodo() ? cheminsOuverts() : [], seuls = ici.touchables.filter((t) => estChemin(t) && vers.includes(t.vers))
    const large: Touchable = { vers: AU_LARGE, repere: true, nom: nomDuLieu(ici.lieu), zones: [{ centre: [ici.plume[0], 0.03, ici.plume[1]], taille: [0.6, 0.06, 0.6] }] }
    const touchables = seuls.length > 1 ? [large] : seuls
    nav.montrer({ ...ici, touchables }, new Set(touchables.map((t) => t.vers)), objetIci, true)
  },
  ranger: () => { if (!enSortant) nav.cacher() },
  prise: () => !!enSortant,
})
/** Le doigt sur un chemin pendant qu'on propose un jeu ; vrai : on y va. */
function toucherUneSortie(): boolean {
  const t = nav.enPassant && !enSortant && noir < 0.5 ? nav.leRond(rayon) : null
  if (!t) return false
  noter(`le jeu attendra : ${t.vers}`)
  enSortant = t.vers
  nav.cacher(t.vers)
  voix.couper()
  cacherBoutons()
  return true
}
async function jouerAnnexe(n: number, quoi: string): Promise<void> {
  await voix.place()
  encore(n)
  while (noir > 0.2) { await attendre(0.1); encore(n) }     // on arrive : que l'image soit là avant la voix
  noter(`jeu annexe : ${quoi}`)
  if (quoi === 'album') {
    if (!annexes.vu(VU_ALBUM) && annexes.timbres().length) for (const r of PRESENTATION) await dire(n, r.qui, r.texte)
    if (annexes.timbres().length) annexes.voir(VU_ALBUM)
    await ouvrirAlbum()
    encore(n)
    return
  }
  if (quoi === 'machine') return devantLaMachine(n)
  if (quoi === 'horloge') return void (await lHorloge(n))
  if (quoi === THEATRE) return jouerAuTheatre(n)
  if (quoi === FACADES) return jouerLesFacades(n)
  if (quoi === SOUHAITS) return jouerLesSouhaits(n)
  if (quoi === BLAGUES) return jouerLesBlagues(n)
  if (quoi === MARELLE) return jouerLaMarelle(n)
  if (quoi === GAZETTE) return jouerLaGazette(n)
  if (quoi === PHOTOS_CAPITAINE) return jouerLesPhotos(n)
  if (quoi === BOUTEILLES) return repecherLaBouteille(n)
  if (quoi === SIESTES) return chercherLeChat(n)
  if (LIRE_LE_CARNET.endsWith(quoi)) { await suspendre(ouvrirLeCarnet(hoteSiestes(n))); return encore(n) }
  if (quoi === 'lettres') {
    await direAnnexe(n, RELIRE.qui, RELIRE.texte)
    await suspendre(relireLesLettres({ dire: Object.assign((qui: string, texte: string) => direAnnexe(n, qui, texte), { couper: () => voix.couper() }), lireEnsemble: (texte) => { voix.couper(); void voix.dire('plume', texte, { lireEnsemble: true }) } }))
    return encore(n)
  }
  if (quoi === TROUVES) return jouerLesTrouves(n)
  if (quoi === CARTE || quoi === 'reponse' || quoi === 'mes-cartes') return jouerLesCartes(n, quoi)
  if (quoi === GOUTER) return jouerLeGouter(n)
  if (quoi === ARDOISE) return jouerLArdoise(n)
  if (quoi.startsWith(JEU_JARDIN)) {
    if (quoi === JEU_JARDIN && panier().length && annexes.vu(`propose.${JEU_JARDIN}`) && (await offrirA(n, 'capitaine', 'Le jardin')) !== 'autre') return
    return auJardin(n, quoi === JEU_JARDIN ? 'invite' : quoi.endsWith(':bateau') ? 'bateau' : 'seul')
  }
  if (quoi.startsWith(REVES)) {
    if (panier().length && annexes.vu(`propose.${REVES}`) && (await offrirA(n, 'lucie', 'Un rêve pour Lucien')) !== 'autre') return
    return soufflerUnReve(n)
  }
  if (quoi.startsWith('table:')) {
    // Hector ou Milo, à la table : une gourmandise du panier, ou le menu.
    if (!panier().length || (await offrirA(n, quoi.slice(6), 'Inventer le menu')) === 'autre') await jouerLArdoise(n)
    return
  }
  if (quoi.startsWith('offrir:')) { await offrirA(n, quoi.slice(7)); return }
  // Mila : une gourmandise dans le panier, ou les mots doux.
  if (panier().length && annexes.vu(`propose.${MOT_DOUX}`) && (await offrirA(n, 'mila', 'Les mots doux')) !== 'autre') return
  const reussi = await jouerMotDoux({
    dire: Object.assign((qui: string, texte: string) => direAnnexe(n, qui, texte), { couper: () => voix.couper() }),
    taire: () => voix.couper(),
    approcher: () => suspendre(approcherDe(n, 'mila')),
    jour: etat.jour,
    lireEnsemble: (texte) => { voix.couper(); void voix.dire('plume', texte, { lireEnsemble: true }) },
    choisirBoite: (mot) => choisirBoite(n, mot),
    remettre: (a) => remettreMot(n, a),
    revenir: () => revenirEnVue(n),
  })
  encore(n)
  noter(reussi ? 'le mot doux est donné' : 'le mot doux : une autre fois')
  await revenirEnVue(n)
}

// ─── Ce que la page prête à ses morceaux ───
/** La page, telle que la reçoivent ses morceaux (src/tournee-*.ts). */
const page: PageTournee = {
  inviter, decorDe, noter, rentrer, toucherZones, devantDe, revenirEnVue, aDonnerIci, dire, fondu, ambiance, poserPlume, arriver, majDecor,
  approcherDe, allerVers, poemeADonner, aller, feter, majEnseignes, boitesALire, longer, lireBoite, donnerEnMain, glisserDansLaFente, direArrivee, attendreToucher,
  direBut, jouerAnnexe, lettreAuRebord, prendreAuRebord, partir, sacoche, finirLeCourrier, derouler, montrerLecture, voirTout, quitter,
  get etat() { return etat },
  set etat(v) { etat = v },
  get H() { return H },
  get seance() { return seance },
  get MUR_DROIT() { return MUR_DROIT },
  get decor() { return decor },
  set decor(v) { decor = v },
  get lettresDeLaRue() { return lettresDeLaRue },
  get invites() { return invites },
  get encore() { return encore },
  get lacet() { return lacet },
  set lacet(v) { lacet = v },
  get cam() { return cam },
  get suspendre() { return suspendre },
  get attendre() { return attendre },
  get faireMarcher() { return faireMarcher },
  get decors() { return decors },
  get etagere() { return etagere },
  get direAnnexe() { return direAnnexe },
  get voix() { return voix },
  get sautiller() { return sautiller },
  get plume() { return plume },
  get volants() { return volants },
  get R() { return R },
  get humeurs() { return humeurs },
  get seRejouir() { return seRejouir },
  get mur() { return mur },
  get reponseLa() { return reponseLa },
  set reponseLa(v) { reponseLa = v },
  get machinePresentee() { return machinePresentee },
  set machinePresentee(v) { machinePresentee = v },
  get nav() { return nav },
  get ici() { return ici },
  set ici(v) { ici = v },
  get objetIci() { return objetIci },
  get ouvertsVus() { return ouvertsVus },
  set ouvertsVus(v) { ouvertsVus = v },
  get pret() { return pret },
  set pret(v) { pret = v },
  get touche() { return touche },
  set touche(v) { touche = v },
  get machine() { return machine },
  get viePlume() { return viePlume },
  get lecture() { return lecture },
  get coin() { return coin },
  set coin(v) { coin = v },
  get horloge() { return horloge },
  get ditsArrivee() { return ditsArrivee },
  get pagePassage() { return pagePassage },
  get chambre() { return chambre },
  get regardChant() { return regardChant },
  set regardChant(v) { regardChant = v },
  get chante() { return chante },
  set chante(v) { chante = v },
  get tete() { return tete },
  get MOTS_HORLOGE() { return MOTS_HORLOGE },
  get auMatin() { return auMatin },
  set auMatin(v) { auMatin = v },
  get auDodo() { return auDodo },
  get theatre() { return theatre },
  set theatre(v) { theatre = v },
  get trajet() { return trajet },
  set trajet(v) { trajet = v },
  get margot() { return margot },
  get bulle() { return bulle },
  get PNG() { return PNG },
  get res() { return res },
  get aLu() { return aLu },
  get corpsDe() { return corpsDe },
  get parole() { return parole },
  get JARDIN() { return JARDIN },
  get quitterBoutique() { return quitterBoutique },
  get jardin() { return jardin },
  get flotte() { return flotte },
  set flotte(v) { flotte = v },
  get lucienDort() { return lucienDort },
  set lucienDort(v) { lucienDort = v },
  get retourLucie() { return retourLucie },
  set retourLucie(v) { retourLucie = v },
  get presX() { return presX },
  set presX(v) { presX = v },
  get allerALaTable() { return allerALaTable },
  get quitterLaTable() { return quitterLaTable },
  get aTable() { return aTable },
  get attendentLeMenu() { return attendentLeMenu },
  get planLarge() { return planLarge },
  get lesPlats() { return lesPlats },
  get PRES_DE_L_ARDOISE() { return PRES_DE_L_ARDOISE },
  get marches() { return marches },
  get SEUIL_AUBERGE() { return SEUIL_AUBERGE },
  get facades() { return facades },
  get autour() { return autour },
  get jeuxDeLaPoste() { return jeuxDeLaPoste },
  get PRES_ETAGERE() { return PRES_ETAGERE },
  get VERS_PORTE() { return VERS_PORTE },
  get SEUIL() { return SEUIL },
  get rhabiller() { return rhabiller },
  get DEVANT_PORTE() { return DEVANT_PORTE },
  get A_L_ACCUEIL() { return A_L_ACCUEIL },
  get LINO_ICI() { return LINO_ICI },
  get craie() { return craie },
  get coinSouhaits() { return coinSouhaits },
  get perchee() { return perchee },
  set perchee(v) { perchee = v },
  get albumPhotos() { return albumPhotos },
  get MARGELLE() { return MARGELLE },
  get rejoindreMargot() { return rejoindreMargot },
  get preter() { return preter },
  get versLeCapitaine() { return versLeCapitaine },
  get bouteilles() { return bouteilles },
  get bouteilleVue() { return bouteilleVue },
  set bouteilleVue(v) { bouteilleVue = v },
  get lacherMot() { return lacherMot },
  set lacherMot(v) { lacherMot = v },
  get motEnMain() { return motEnMain },
  set motEnMain(v) { motEnMain = v },
  get COTE_BOITE() { return COTE_BOITE },
  get cq() { return cq },
  set cq(v) { cq = v },
  get tiroir() { return tiroir },
  get casquette() { return casquette },
  set casquette(v) { casquette = v },
  get regardeCasquette() { return regardeCasquette },
  set regardeCasquette(v) { regardeCasquette = v },
  get sceneCasquette() { return sceneCasquette },
  set sceneCasquette(v) { sceneCasquette = v },
  get versLacet() { return versLacet },
  set versLacet(v) { versLacet = v },
  get partie() { return partie },
  get porterCasquette() { return porterCasquette },
  get garderPartie() { return garderPartie },
  get butIci() { return butIci },
  get butDit() { return butDit },
  get chemins() { return chemins },
  get choisie() { return choisie },
  set choisie(v) { choisie = v },
  get arriveeCourrier() { return arriveeCourrier },
  set arriveeCourrier(v) { arriveeCourrier = v },
  get motDemande() { return motDemande },
  set motDemande(v) { motDemande = v },
  get ditRentrer() { return ditRentrer },
  set ditRentrer(v) { ditRentrer = v },
  get estEtiquetage() { return estEtiquetage },
  get colisAnnonce() { return colisAnnonce },
  set colisAnnonce(v) { colisAnnonce = v },
  get colis() { return colis },
  get lue() { return lue },
  get lues() { return lues },
  get noir() { return noir },
  get leLendemain() { return leLendemain },
  get nezRouge() { return nezRouge },
  set nezRouge(v) { nezRouge = v },
  get vuDePres() { return vuDePres },
  set vuDePres(v) { vuDePres = v },
  get cleDe() { return cleDe },
  get REPERTOIRES() { return REPERTOIRES },
  get ponton() { return ponton },
  get canvas() { return canvas },
  get journalAffiche() { return journalAffiche },
  set journalAffiche(v) { journalAffiche = v },
}

// ─── La poste : les objets trouvés et les cartes postales (lot JA4) ────────────────────────────────────────────────
const { jeuxDeLaPoste, jouerLesTrouves, jouerLesCartes, PRES_ETAGERE, VERS_PORTE, SEUIL, rhabiller, DEVANT_PORTE, A_L_ACCUEIL, installerMilo, miloRentre } = monterPoste(page)   // les objets trouvés, les cartes postales
/** Le plan large du lieu, son grand angle compris (une vue sans 7e nombre garderait l'angle serré du plan d'avant). */
const planLarge = (): number[] => (ici.angle === undefined ? ici.vue : [...ici.vue.slice(0, 6), ici.angle])
/** Des zones de l'image parmi lesquelles l'enfant choisit (navigation.ts) ; rend celle qui est touchée (`objet#zone`). */
function toucherZones(zones: string[]): { choix: Promise<string | null>; annuler(): void } {
  let annuler = () => {}
  const choix = new Promise<string | null>((r) => {
    const moi = (t: Touchable) => r(t.vers)
    nav.montrer({ ...ici, touchables: zones.map((z) => ({ vers: z, objets: [z] })) }, new Set(zones), objetIci)
    touche = moi
    pret = true
    annuler = () => { if (touche === moi) touche = null; pret = false; nav.cacher(); r(null) }
  })
  return { choix, annuler }
}
/** La réponse d'un ami attend à la poste : elle était là quand Plume est arrivée. */
let reponseLa = false

// ─── La vieille machine du bout du quai et l'atelier du phare (le passage de Boulon) ─────────────────────────────
const { devantLaMachine, pagePassage, machineAPresenter, VERS_MACHINE } = monterPhare(page)   // la vieille machine et l’atelier du phare
let machinePresentee = false
let coin: Coin | null = null

// ─── L'horloge à oiseau de la poste : le passage de Rubis ──────────────────────────────────────────────────────────
const { lHorloge, horlogeAPresenter } = monterHorloge(page)   // l’horloge à oiseau de la poste
/** Quand Rubis chante (l'horloge du début) : son bec bouge, il regarde l'oiseau. */
let chante: number | null = null, regardChant: Vector3 | null = null
// ─── Le petit théâtre, sur la place ──────────────────────────────────────────────────────────────────────────────
let theatre: Theatre | null = null
const lettresDeLaRue = () => ['l1', 'l2', 'l3', 'l4', 'l5'].every((l) => etat.joues[`livrer.${l}`])
const { theatreOuvert, jouerAuTheatre, dresserTheatre, passer, lumiere, THEATRE_DEDANS, representer, surLaLettre, toucherLaLettre } = monterTheatre(page)   // le petit théâtre
const { jouerLeGouter, offrirA, quitterBoutique, lesPlats, majPanier } = monterGourmandises(page)   // la boutique, le panier, offrir
const corpsDe = (id: string) => (id === 'plume' ? plume : decor?.gens.get(id)?.b)
/** Devant quelqu'un, à hauteur de bec. */
function devantDe(id: string): Vector3 {
  const b = corpsDe(id)!, l = id === 'plume' ? lacet : b.racine.rotation.y, t = tete(b)
  return new Vector3(t.x + Math.sin(l) * 0.3, t.y - 0.12, t.z + Math.cos(l) * 0.3)
}
const seRejouir = (id: string) => void (id === 'plume' ? viePlume : decor?.gens.get(id)?.vie)?.jouer('joie')

// ─── Sur le chemin du moulin : le jardin des mots, le bateau de papier (jeux annexes 6 et 23) ──────────────────────────
const parole = (n: number) => Object.assign((qui: string, texte: string) => direAnnexe(n, qui, texte), { couper: () => voix.couper() })
const { auJardin, versLeCapitaine } = monterCheminDuMoulin(page)   // le jardin des mots, le bateau de papier
let flotte: { b: Group; u: number } | null = null

// ─── Les rêves de Lucien (jeu annexe 19) ─────────────────────────────────────────────────────────────────────────
const { soufflerUnReve, majReves, bulleReve } = monterReves(page)   // les rêves de Lucien
let lucienDort = false
/** Lucie, venue près de Lucien, rentre chez elle (aussi si la page recommence au milieu). */
let retourLucie: (() => void) | null = null
const { jouerLArdoise, allerALaTable, quitterLaTable, preter, mettreATable, rosalieLeSoir, majMenu, allerALAuberge } = monterArdoise(page)   // l’ardoise de l’auberge
/** Qui est assis à la table de l'auberge. */
const aTable = new Set<string>()
/** Quelqu'un de la rue venu ici pour un jeu (il ne se touche que pour ce jeu). */
const emprunte = (id: string) => invites.has(id) || !!theatre?.a(id)
const { facadesOuvert, souhaitsOuverts, jouerLesFacades, jouerLesSouhaits, installerAnnexes } = monterCouleurs(page)   // les façades, la boîte à souhaits
const { blaguesOuvertes, marelleOuverte, jouerLesBlagues, jouerLaMarelle } = monterEnfants(page)   // les blagues, la marelle
// ─── La gazette de Margot (jeu 5), l'album du Capitaine (jeu 17), lot JA9 ──────────────────────────────────────
/** Margot est posée sur la fontaine ; ailleurs, et pendant l'histoire, elle ne fait que passer (src/passage-margot.ts). */
let perchee = false
const { gazetteOuverte, photosOuvertes, jouerLaGazette, jouerLesPhotos, installerMargot } = monterGazette(page)   // la gazette de Margot, l’album du Capitaine
const { leChat, sonCarnet, siestesOuvertes, chercherLeChat, hoteSiestes, installerLeChat } = monterChat(page)   // les siestes du chat

// ─── Les bouteilles à la mer (jeu 10) ───
const { bouteilleLa, repecherLaBouteille, installerBouteille } = monterBouteilles(page)   // les bouteilles à la mer
/** Le Capitaine a vu la bouteille de cette visite. */
let bouteilleVue = true

/** Plume rejoint quelqu'un de la rue, sur le trottoir devant sa porte ; l'image les montre tous les deux. `haut` : ce que
 *  vise la caméra (un plus grand). */
async function approcherDe(n: number, qui: string, haut = 0.42): Promise<void> {
  const g = decor?.gens.get(qui)
  if (!g) return
  const v = tete(g.b), ou = new Vector3(v.x - 0.5, 0, v.z + 1.15), depart0 = plume.racine.position.clone().setY(0)
  presX = null
  void cam.aller([v.x - 0.1, 0.63 + haut, v.z + 3.0, v.x - 0.25, haut, v.z], 1.4)
  await sautiller(jalonner([depart0, new Vector3(depart0.x, 0, Math.max(depart0.z, ou.z)), ou], 0.45))
  encore(n)
  lacet = Math.atan2(v.x - ou.x, v.z - ou.z)
}
const { choisirBoite, remettreMot, majMotDoux } = monterMotDoux(page)   // le mot doux

// ─── Voir de près en longeant le lieu (la rue : lire les noms des boîtes aux lettres) ──────────────────────────
let presX: number | null = null
// De près devant les boîtes, pas de rond doré (Jérémie, 23/12) : il se posait sous la flèche ◀ de la rue. « Voir toute la
// rue » ramène au plan large, où il revient.
nav.reperes.caches = () => presX !== null || lue !== null
/** « Voir toute la rue » touché : le plan large reste jusqu'à une flèche, une autre lettre ou un autre lieu. */
let largeVoulu = false
function longer(x: number): void {
  const p = ici.pres!
  if (presX === null) queueMicrotask(rappelerLesBoites)
  largeVoulu = false
  presX = Math.min(p.a, Math.max(p.de, x))
  const v = p.vue
  void cam.aller([presX + v[0], v[1], v[2], presX + v[3], v[4], v[5]], 0.8)
  $<HTMLButtonElement>('#longer-g').disabled = presX <= p.de + 0.01
  $<HTMLButtonElement>('#longer-d').disabled = presX >= p.a - 0.01
}
/** Une boîte déjà lue de près dans cette partie : l'enfant sait que cela se fait. */
let boiteLue = false
/** Devant les boîtes, de près : tant qu'aucune n'a été touchée, Plume redit qu'il faut le faire (Jérémie, 23/12). */
function rappelerLesBoites(): void {
  const b = !boiteLue && !choisie && pret && presX !== null ? butIci() : null
  if (b?.dit.cle === 'V5' && !voix.parle) voix.libre(direBut(partie, b))
}
// Une gourmandise à offrir : du plan large, les flèches mènent aussi près des habitants (sur un téléphone, ils sont
// petits, et deux sont hors de l'image) ; un bouton ramène au plan large. Pareil dès qu'une boîte peut se lire : deux des
// cinq sont hors du plan large, et l'enfant ne peut plus tourner la caméra pour les trouver (caméra fixe, 23/12).
const boutonLarge = $<HTMLButtonElement>('#large')
function flechesDuPanier(): void {
  const offre = !!ici.pres && (nav.ouverts.some((t) => t.vers.startsWith('lire:')) || (COURRIER ? !!choisie : !choisie && panier().length > 0))
  $('#longer-g').hidden = $('#longer-d').hidden = presX === null && !offre
  if (presX === null) $<HTMLButtonElement>('#longer-g').disabled = $<HTMLButtonElement>('#longer-d').disabled = false
  boutonLarge.hidden = !(offre && presX !== null)
}
const glisser = (sens: number) => { if (presX !== null) longer(presX + sens * 2.3); else if (pret && ici.pres) { longer(plume.racine.position.x); flechesDuPanier() } }
$('#longer-g').onclick = () => glisser(-1)
$('#longer-d').onclick = () => glisser(1)
boutonLarge.onclick = () => { if (pret) { largeVoulu = true; montrerTout() } }

// ─── La sacoche (en haut à droite) : les lettres à donner ; on en choisit une, puis on touche à qui la donner ───────────
const AUTRE_RIVE = Object.keys(RIVE_EST.ADRESSES)
let deuxLettres = false
function sacoche(): void {
  // La fin du prologue (lot CR7) : Barnabé vient de donner les deux lettres de l'autre rive : on les voit, avec leur
  // adresse, jusqu'à la fin de la scène. Ensuite elles ne se montrent plus ici : rien au village ne les demande.
  if (deuxLettres && waiting(H, etat, seance.ctx)?.moment.id === 'fin-du-prologue') {
    return remplirSacoche($('#sacoche'), AUTRE_RIVE, null, (l) => textToShow(AVENTURE, etat, 'poteau-de-l-est', VERSION, l)?.texte, () => {})
  }
  if (COURRIER) {
    // Sans nom : une fois lue, l'enveloppe porte ses premiers mots. La toucher la donne à lire, et la met en main.
    return remplirSacoche($('#sacoche'), lettresEnMain(etat), choisie, (l) => (lues.has(l) ? `${texteDuCourrier(l).split(/[ ,]+/).slice(0, 2).join(' ')}…` : undefined), (l) => {
      if (!pret || aLu) return
      if (lue) finir(null)
      lues.add(l)
      choisie = l
      void montrerLecture(l, 'À lire :', true).then(() => {
        const n = partie
        if (pret) montrerTout()
        // Le premier petit mot lu : le bouton de l'heure vient d'apparaître, Plume dit à quoi il sert (une fois).
        if (estPetitMot(l) && !ditHeure) { ditHeure = true; void suspendre(dire(n, PAROLES.HEURE.qui, PAROLES.HEURE.texte, true)) }
        garderPartie()
      })
    })
  }
  // Le nom sur l'enveloppe, en lettres attachées (les fiches ne l'écrivent que pour les lettres de la rue).
  remplirSacoche($('#sacoche'), etat.sacoche.filter((o) => (ENQUETE ? !!poemeADonner() && Object.values(POEMES).includes(o) : o.startsWith('lettre') && !AUTRE_RIVE.includes(o))), choisie, (l) => textToShow(H, etat, 'nom-sur-enveloppe', VERSION, l)?.texte, (l) => {
    choisie = choisie === l ? null : l
    largeVoulu = false
    if (pret) montrerTout()
    else sacoche()
    // Une lettre touchée dans la rue, sans avoir encore entendu quoi en faire : on le dit, une fois.
    if (choisie && ici.pres && !Object.values(DEVANT_LA_BOITE).some((d) => ditsArrivee.has(d.cle))) voix.libre(direGlisser(partie))
  }, VERSION === 'P1' ? (l) => ADRESSES_DES_LETTRES[l] : undefined)
}

// ─── Le mot de Margot (et toute lecture) : l'enfant lit, puis touche le bouton vert ───────────────────────────
let aLu: (() => void) | null = null
/** Ce qui est écrit, tel quel : la voix le retrouve par son texte. */
let texteLu = ''
/** Les lettres du courrier déjà ouvertes. */
const lues = new Set<string>()
const texteDuCourrier = (l: string) => textToShow(H, etat, l, VERSION)?.texte ?? ''
function montrerLecture(defi: string, titre: string, enAttache = false): Promise<void> {
  $('#texte-lettre').className = enAttache ? 'attachee' : 'imprimerie'
  const texte = textToShow(H, etat, defi, VERSION)?.texte ?? ''
  $('#lecture small').textContent = titre
  $('#texte-lettre').textContent = insecable(texte)                      // le « ! » ne tombe pas seul à la ligne
  texteLu = texte
  $('#lecture').hidden = false
  const signe = setTimeout(() => $('#lecture').classList.add('attend'), 10000 / VITE)
  return new Promise<void>((r) => (aLu = () => { clearTimeout(signe); r() }))
}
$('#lire-ensemble').onclick = () => { voix.couper(); void voix.dire('plume', texteLu, { lireEnsemble: true }) }
$('#continuer').onclick = () => {
  voix.couper()
  $('#lecture').hidden = true
  $('#lecture').classList.remove('attend')
  noter("l'enfant a lu")
  const f = aLu
  aLu = null
  f?.()
}
// Relire le mot de Margot, quand on veut (« Relis le mot de Margot »).
const motARelire = new ARelire($('#mot-btn'))
$('#mot-btn').onclick = () => { if (aLu) return; voix.couper(); motARelire.lu(); void montrerLecture('indices-de-margot', 'Le mot de Margot :') }
/** De temps en temps, tant qu'une lettre du mot manque : Plume rappelle qu'il se relit, le bouton s'allume. */
function rappelerLeMot(): void {
  const cherche = pret && !COURRIER && !APRES && !ENQUETE && !etat.enCours && evalCondition(H, etat, seance.ctx, RAPPEL_DU_MOT.si)
  const { qui, texte } = RAPPEL_DU_MOT.dit
  motARelire.image(cherche, !voix.parle && !voix.occupee && !aLu && !lue && noir < 0.05, () => { const d = dire(partie, qui, texte).catch((e) => { if (!(e instanceof Abandon)) throw e }); voix.libre(d); return d })
}
// Enchaîné (jouer.html) : pas de barre ; le mot de Margot se relit d'un bouton posé sur l'image.
if (ENCHAINE) { const f = document.createElement('div'); f.id = 'flottants'; f.append($('#mot-btn')); document.body.append(f) }

/**
 * Tout ce qui se touche doit être dans l'écran, au-dessus de la barre : sur un écran étroit ou bas, la caméra recule
 * doucement sur sa ligne de visée (au plus 2,5 fois) jusqu'à tout voir. Rien ne change si tout est déjà visible.
 */
function voirTout(): void {
  const v = cam.vue(), c0 = new Vector3(v[3], v[4], v[5]), p0 = new Vector3(v[0], v[1], v[2])
  const bas = canvas.getBoundingClientRect().bottom - $('#barre').offsetHeight - 12
  // La sacoche (à droite, en haut) cache ce qui est derrière elle.
  const sac = $('#sacoche').hidden ? null : $('#sacoche').getBoundingClientRect()
  // Les boîtes à lire (toujours touchables dans la rue) ne forcent pas le cadre : on les trouve en se promenant.
  // Un petit mot en main, tout répond : c'est le plan large du lieu, qui ne se règle pas sur ces choses-là.
  const motPris = COURRIER && !!choisie && estPetitMot(choisie)
  const aVoir = nav.ouverts.filter((t) => !(motPris && t.vers.startsWith('jouer:')) && !t.vers.startsWith('lire:') && !t.vers.startsWith('annexe:'))
  const dedans = () => aVoir.every((t) => { const o = nav.ecran(t.vers, R.camera, canvas); return o && o.y < bas && o.x > 16 && o.x < innerWidth - 16 && !(sac && o.x > sac.left - 12 && o.y < sac.bottom + 12) })
  if (dedans()) return
  // Reculer d'abord ; si cela ne suffit pas (un téléphone debout sur une place très large), viser aussi le milieu de
  // ce qui se touche (Plume peut alors sortir du cadre : c'est le chemin qu'il faut voir).
  const pts = aVoir.map((t) => nav.milieu(t.vers)!).filter(Boolean)
  const mil = pts.reduce((a, b) => a.add(b), new Vector3()).divideScalar(Math.max(1, pts.length)).setY(c0.y)
  let vue: number[] | null = null
  // Le moins de recul possible : à chaque recul, on essaie aussi en visant le milieu de ce qui se touche (sur un
  // écran bas, viser le milieu suffit souvent, sans tout rapetisser).
  for (let k = 1; k <= 2.5 && !vue; k += 0.1) {
    for (const decale of [0, 0.5, 1]) {
      const c = c0.clone().lerp(mil, decale), p = p0.clone().add(c.clone().sub(c0))
      R.camera.position.copy(p).sub(c).multiplyScalar(k).add(c)
      R.camera.lookAt(c)
      R.camera.updateMatrixWorld()
      if (dedans()) { const q = R.camera.position; vue = [q.x, q.y, q.z, c.x, c.y, c.z, ...v.slice(6)]; break }
    }
  }
  R.camera.position.copy(p0)
  R.camera.lookAt(c0)
  R.camera.updateMatrixWorld()
  if (!vue) { const c = mil, p = p0.clone().add(mil.clone().sub(c0)).sub(c).multiplyScalar(2.5).add(c); vue = [p.x, p.y, p.z, c.x, c.y, c.z, ...v.slice(6)] }
  void cam.aller(vue, 1.2, { brute: true })
}

/** Arriver dans un lieu : le plan large, Plume entre par le côté d'où elle vient. */
async function arriver(n: number, lieu: string, depuis: string | null): Promise<void> {
  const decl = LIEUX.get(lieu)
  if (!decl) throw new Error(`Pas de fichier de lieu pour ${lieu} (scene/*.lieu.json)`)
  const d = await decorDe(lieu)
  encore(n)
  if (d !== decors.get('dedans') && d !== decors.get('jardin')) { coinSouhaits?.liberer(); rentrer() }
  if (lieu !== PONTON) await anorak(false)
  for (const x of decors.values()) x.groupe.visible = x === d
  d.groupe.position.set(0, 0, 0)
  d.groupe.rotation.set(0, 0, 0)
  const moi = Object.values(VOISINS).find((l) => l.decor === cleDe(lieu))
  if (moi) {
    const dans = repere(moi).invert()
    for (const [nom, l] of Object.entries(VILLAGE.lieux)) {
      if (l === moi) continue
      const v = await decorDe(nom)
      encore(n)
      dans.clone().multiply(repere(l)).decompose(v.groupe.position, v.groupe.quaternion, v.groupe.scale)
      v.groupe.visible = true
    }
  }
  const facade = decors.get('place')?.T.meubles.get('facade.boulangerie')
  if (facade) facade.racine.visible = lieu !== BOULANGERIE
  await dresserTheatre(lieu, d)
  encore(n)
  decor = d
  ici = decl
  await mettreATable()
  await rosalieLeSoir()
  await installerAnnexes(lieu)
  await installerMargot()
  installerBouteille()
  await installerLeChat()
  await installerMilo()
  if (COURRIER) {
    petitsMots.neuf ??= await chargerObjets(R, res, (c) => PNG['../modele/' + c], GATEAUX)
    await leSoirDuCourrier()
    await faireVenir()
  }
  // Avant l'image : ce que les petits mots ajoutent est là, et les lettres déjà ramassées n'y sont plus (Jérémie, 23/12 ;
  // en reprenant une partie, elles se voyaient le temps que Plume arrive).
  majDecor()
  reponseLa = lieu === 'village.poste' && !!courrierPourMoi()
  encore(n)
  presX = null
  largeVoulu = false
  $('#longer-g').hidden = $('#longer-d').hidden = $('#large').hidden = true
  ambiance(d, decl)
  mettreLaGareALHeure(lieu)
  cam.libre = false
  cam.poser(innerWidth < innerHeight && decl.vueEtroite ? decl.vueEtroite : decl.vue)
  $('#quoi').textContent = decl.titre
  const chemin = arrivee(decl, depuis, d.interieur ? 1.6 : 2.4, d.interieur ? 0.36 : 0.45)
  const fin = chemin[chemin.length - 1]
  poserPlume(chemin[0], chemin.length > 1 ? Math.atan2(chemin[1].x - chemin[0].x, chemin[1].z - chemin[0].z) : decl.plume[2])
  const entree = chemin.length > 1 ? sautiller(chemin) : Promise.resolve()
  await fondu(0)
  await entree
  encore(n)
  poserPlume(fin, decl.plume[2])
  // Seul ce que les fichiers de décor désignent (`"cache": true` : les maisons d'en face dans la rue) s'efface quand
  // il est devant la caméra (src/masque.ts) ; tout le reste reste toujours visible (Jérémie, 21/12 : au cas par cas).
  for (const { d: x, o } of [...decors.values()].flatMap((x) => x.poses)) if (x.cache && x.bas) masque.laisser(o.racine, () => basDeMaison(o.racine, x.bas!))
  masque.preparer([...decors.values()].filter((x) => x.groupe.visible && !x.interieur).flatMap((x) => cachablesDecor(x.poses)))
  noter(`→ ${lieu} (jour ${etat.jour}, ${etat.moment})`)
}

/** Partir par une chose touchée : Plume y va en petits sauts, puis le noir. */
async function partir(n: number, t: Touchable): Promise<void> {
  nav.cacher(t.vers)
  const d = decor!
  const chemin = depart(t, plume.racine.position, d.interieur ? 0.36 : 0.45)
  // Dans une maison, on passe la porte les ailes repliées (à la poste, Milo est à côté).
  if (d.interieur) viePlume.retenue.set('battre', 0)
  const s = sautiller(chemin)
  // Le noir vient quand Plume est presque à la sortie (au plus 3 s de sauts : le reste se fait dans le noir).
  const duree = trajet!.s.duree
  try {
    await attendre(Math.max(0, Math.min(duree - 0.5, 3)))
    encore(n)
    await fondu(1)
    encore(n)
  } finally { viePlume.retenue.delete('battre') }
  trajet = null
  void s
  nav.cacher()
}

/** Les choix dits par des boutons écrits, pas dans l'image (la fin de la tournée : Jérémie, 21/12). Les options
 *  viennent du moteur ; un bouton touché vaut un toucher « option:<id> ». */
const CHOIX_EN_BOUTONS = new Set(['tournee-finie'])
/** La question que posent ces boutons (la dernière réplique du moment) ; null s'ils ne sont pas là. */
function questionDuChoix(): { qui: string; texte: string } | null {
  const w = waiting(H, etat, seance.ctx)
  if (w?.pas.t !== 'choix' || !CHOIX_EN_BOUTONS.has(w.moment.id)) return null
  return w.moment.pas.filter((p) => p.t === 'dit').at(-1) ?? null
}
function boutonsDuChoix(w: ReturnType<typeof waiting>): void {
  const el = $('#fin-tournee')
  const choix = w?.pas.t === 'choix' && CHOIX_EN_BOUTONS.has(w.moment.id) ? w.pas : null
  el.hidden = !choix
  if (!choix || !w) return el.replaceChildren()
  // La question reste écrite au-dessus des boutons (la bulle s'efface après la réplique).
  const question = document.createElement('p')
  const ecrit = question.appendChild(document.createElement('span'))
  ecrit.textContent = 'Ta tournée est finie ?'
  designer([])
  el.replaceChildren(question, ...choix.options.filter((op) => w.reponses.includes(op.id)).map((op) => {
    const b = document.createElement('button')
    b.textContent = op.bouton
    b.dataset.option = op.id
    b.onclick = () => {
      if (!touche) return
      const f = touche
      touche = null
      pret = false
      el.hidden = true
      designer([])
      f({ vers: 'option:' + op.id })
    }
    relier(b, [`option:${op.id}`])
    return b
  }))
}

// ─── Dire, montrer ───────────────────────────────────────────────────────────
let bullesDites = 0
let dernierDit = ''          // la dernière réplique dite, pas sautée
/** Une réplique : la bulle, la voix, la bouche de celui qui parle ; il fait un petit geste. */
async function dire(n: number, qui: string, texte: string, consigne = false): Promise<void> {
  if (voix.occupee && !(await voix.place())) return encore(n)
  encore(n)
  bulle(qui, texte)
  const moi = ++bullesDites
  noter(`${nomDe(qui)} : ${texte}`)
  if (voix.saute(qui, texte, consigne)) return bulle(null)          // l'enfant est passé à la suite
  dernierDit = texte
  const g = decor?.gens.get(qui)
  // (Sur scène, c'est la pièce qui dit les gestes.)
  if (g && !g.vie.occupe() && !theatre?.enScene && !(qui === 'lucien' && lucienDort)) void g.vie.jouer(qui === 'barnabe' || qui === 'capitaine' ? 'oui' : 'saluer', 0.7)
  await voix.dire(qui, texte, { consigne })
  encore(n)
  await attendre(0.25)
  encore(n)
  if (moi === bullesDites) bulle(null)          // coupée par une réplique suivante : la bulle est à elle
}
/** Le point du sol devant une chose (vers Plume), pour qu'elle y aille en petits sauts. */
function devant(o: { racine: Object3D } | undefined, recul = 0.45, depuis?: Vector3): Vector3 | null {
  if (!o) return null
  const c = new Box3().setFromObject(o.racine).getCenter(new Vector3())
  const p = depuis ?? plume.racine.position
  const d = new Vector3(p.x - c.x, 0, p.z - c.z)
  if (d.length() < 0.01) d.set(0, 0, 1)
  return new Vector3(c.x, 0, c.z).add(d.normalize().multiplyScalar(recul))
}
/** Les passages du lieu à reprendre à l'envers quand Plume part d'auprès d'un objet (`acces` du lieu), sauf vers lui-même. */
function quitter(nom?: string): Vector3[] {
  const la = plume.racine.position.clone().setY(0)
  return Object.entries(ici.acces ?? {}).filter(([o]) => o !== nom).flatMap(([o, pts]) => {
    const r = decor!.objet(o)?.racine
    return r && new Box3().setFromObject(r).getCenter(new Vector3()).setY(0).distanceTo(la) < 1.6 ? pts.map(([x, z]) => new Vector3(x, 0, z)).reverse() : []
  })
}
/** Plume va devant une chose touchée (le premier objet d'une chose touchable), en petits sauts. */
async function allerVers(n: number, t: Touchable, recul = 0.45): Promise<void> {
  const nom = t.objets?.[0]?.split('#')[0]
  // Quelqu'un : de quoi se parler sans se coller, selon la carrure des deux (Jérémie, 22/12 : « ils sont trop près »).
  const g = nom?.startsWith('perso:') ? corpsDe(nom.slice(6)) : null
  if (g) recul = Math.max(recul, pourParler(plume, g))
  const depart0 = plume.racine.position.clone().setY(0)
  const sol = ([x, z]: [number, number]) => new Vector3(x, 0, z)
  // Les passages du lieu (un portillon) : pour aller à l'objet, et pour repartir d'auprès d'un autre objet.
  const aller = (nom && ici.acces?.[nom]?.map(sol)) || []
  const retour = quitter(nom)
  // Une place « plume » que l'atelier a déclarée sur l'objet (devant la fenêtre de la boulangerie) : Plume s'y tient,
  // au sol, tournée comme la place le dit. Sans elle, devant le centre de l'objet : sur une façade, ce centre est dans
  // la maison, et Plume entrait dans la vitrine (Jérémie, 21/12).
  // (Un invité, Rosalie le soir sur la place, n'est pas dans les objets du décor : on le trouve parmi les gens.)
  const ol = nom ? decor!.objet(nom) ?? objetIci(nom) : undefined
  const pl = ol?.places?.plume
  let but = pl ? ol!.racine.localToWorld(new Vector3(pl.en[0], 0, pl.en[1])).setY(0) : nom ? devant(ol, recul, aller.at(-1)) : null
  if (!but) return
  if (!pl && !decor!.interieur) but = placeLibre(but, new Box3().setFromObject(ol!.racine).getCenter(new Vector3()).setY(0), obstacles())
  const tourne = () => {
    if (pl) { lacet = new Euler().setFromQuaternion(ol!.racine.getWorldQuaternion(new Quaternion()), 'YXZ').y + pl.lacet; return }
    const c = ol!.racine.getWorldPosition(new Vector3())
    lacet = Math.atan2(c.x - but!.x, c.z - but!.z)
  }
  if (depart0.distanceTo(but) < 0.1) return tourne()
  // Jusqu'au portillon, elle vole si elle veut ; dedans, c'est étroit : en petits sauts, les ailes fermées (Jérémie, 26/12).
  const seuil = aller.length && !decor!.interieur ? aller.shift()! : null
  if (seuil) {
    await sautiller(jalonner([depart0, ...retour, seuil], 0.45))
    encore(n)
    await sautiller(jalonner([seuil, ...aller, but], 0.36), false)
  } else await sautiller(jalonner([depart0, ...retour, ...aller, but], decor!.interieur ? 0.36 : 0.45))
  encore(n)
  tourne()
}
/** La place devant une boîte aux lettres : son centre `c`, de quel côté est la rue (`nrm`), et où se tenir (`but`). */
function devantBoite(o: NonNullable<ReturnType<Decor['T']['meubles']['get']>>, cote: number, recul: number, libre: boolean): { c: Vector3; nrm: Vector3; but: Vector3 } | null {
  const e = o.fiche.etiquettes?.find((x) => x.nom === 'nom')
  if (!e) return null
  o.racine.updateMatrixWorld(true)
  const c = new Box3().setFromObject(o.racine).getCenter(new Vector3()).setY(0)
  const nrm = new Vector3(...e.normale).transformDirection(o.racine.matrixWorld).setY(0)
  if (nrm.lengthSq() < 1e-4) return null
  nrm.normalize()
  const but = c.clone().addScaledVector(nrm, recul).add(new Vector3(nrm.z, 0, -nrm.x).multiplyScalar(cote))
  return { c, nrm, but: libre ? placeLibre(but, but.clone().sub(nrm), obstacles(), 0.44) : but }
}
/**
 * Une boîte aux lettres : Plume se met DEVANT elle (du côté de son nom, sur la normale de l'étiquette « nom »), en
 * passant par la rue : elle s'écarte d'abord de la boîte où elle est, puis revient devant la suivante ; elle ne
 * traverse jamais les boîtes (Jérémie, 21/12 : « elle pourrait juste être devant »). `cote` : de combien elle se tient à
 * droite (ou à gauche, négatif) de la boîte, pour ne pas en cacher le nom. `libre` : si un mur est là (la poste, à gauche
 * de chez Mila), elle s'avance dans la rue jusqu'à ne plus y toucher.
 */
async function allerDevantBoite(n: number, t: Touchable, cote = 0, recul = 0.5, libre = false): Promise<void> {
  const o = decor!.T.meubles.get(t.objets![0]), place = o && devantBoite(o, cote, recul, libre)
  if (!place) return allerVers(n, t, 0.55)
  const { c, nrm, but } = place
  const depart0 = plume.racine.position.clone().setY(0)
  if (depart0.distanceTo(but) < 0.1) return
  // S'écarter dans la rue (à 0,9 m de la rangée des boîtes), longer, puis venir devant.
  const ecart = (p: Vector3) => { const d = p.clone().sub(c).dot(nrm); return p.clone().addScaledVector(nrm, Math.max(0, 0.9 - d)) }
  await sautiller(jalonner([depart0, ecart(depart0), ecart(but), but], 0.45))
  encore(n)
  lacet = cote ? Math.atan2(c.x - but.x, c.z - but.z) : Math.atan2(-nrm.x, -nrm.z)
}
/** De quel côté de sa boîte Plume se tient : jamais entre deux boîtes voisines (elle cacherait un nom). */
const COTE_BOITE: Record<string, 1 | -1> = { mila: -1, lucien: 1, hector: -1, milo: -1, lucie: 1 }
/**
 * Une lettre glissée dans une boîte : l'image montre la boîte (son nom), Plume à côté, et l'habitant qui va répondre
 * (Jérémie, 23/12 : « Hector parle mais n'est pas visible »). L'œil est entre la boîte et lui, juste assez loin pour les voir tous,
 * quelle que soit la forme de l'écran. Ensuite, s'il reste une lettre, montrerTout revient de près devant cette boîte.
 */
async function montrerLaReponse(n: number, c: string, t: Touchable): Promise<void> {
  const boite = new Box3().setFromObject(decor!.objet(`boite.${c}`)!.racine), b = boite.getCenter(new Vector3())
  const g = decor!.gens.get(c), v = g && tete(g.b), sens = COTE_BOITE[c] ?? 1
  // Quelqu'un debout de ce côté-là, tout près : Plume se met après lui, pas devant. Loin de sa boîte (Milo, à l'aire
  // de jeux) : elle se tient entre les deux lignes du regard.
  const loin = v ? (v.x - b.x) * sens : 0, cote = sens * (loin <= 0 ? 0.7 : loin < 1.5 ? loin + 0.8 : 0.95)
  $('#longer-g').hidden = $('#longer-d').hidden = boutonLarge.hidden = true
  presX = b.x
  // Ce qui doit se voir : la boîte, Plume (la plus large des mascottes tient dans 0,45 m de chaque côté), l'habitant.
  await glisserDansLaFente(n, c, sens)
  const elle = devantBoite(decor!.T.meubles.get(`boite.${c}`)!, cote, 0.5, true)?.but.z ?? b.z + 0.5
  const pts = [new Vector3(b.x, boite.max.y, b.z), new Vector3(b.x + cote + sens * 0.45, 0.1, elle), new Vector3(b.x + cote + sens * 0.45, 1.15, elle)]
  if (v) for (const x of [-0.35, 0.35]) pts.push(new Vector3(v.x + x, v.y + 0.3, v.z), new Vector3(v.x + x, v.y - 0.35, v.z))
  void cam.aller(vueDeFace(v ? (b.x + v.x) / 2 : b.x, pts), 1.3, { brute: true })
  await allerDevantBoite(n, t, cote, 0.5, true)
}
/**
 * La mascotte met la lettre dans la boîte (Jérémie, 23/12 : « on ne voit pas la mascotte mettre la lettre ») : elle vient tout
 * près, à côté de la fente (`sens` : à droite ou à gauche), sort l'enveloppe et la pousse dedans, à plat, le bras tendu. L'œil est
 * de l'autre côté : elle ne cache ni la fente ni sa main.
 */
let enveloppe: { m: Object3D; cote: 'L' | 'R'; fente: Vector3; de: Vector3; t: number; tenir: () => void } | null = null
/** Le déroulé, en secondes : elle la sort, la présente devant la fente, la pousse, retire la main. */
const ENVELOPPE = { sortie: 0.9, devant: 1.3, dedans: 2.1, fin: 2.5 }
async function glisserDansLaFente(n: number, c: string, sens: number): Promise<void> {
  const o = decor!.T.meubles.get(`boite.${c}`)!, modele = decor!.objet('lettre.l5')?.racine
  o.racine.updateMatrixWorld(true)
  const fente = o.racine.localToWorld(new Vector3(...o.fiche.prises!.find((p) => p.nom === 'fente')!.centre!))
  void cam.aller([fente.x - sens * 0.45, 0.95, fente.z + 0.95, fente.x + sens * 0.12, 0.52, fente.z + 0.12], 1.1)
  await allerDevantBoite(n, { vers: '', objets: [`boite.${c}`] }, sens * 0.36, 0.46)
  lacet = Math.PI
  await attendre(0.25)
  encore(n)
  if (!modele) return
  const m = modele.clone(true)
  m.visible = true
  m.position.set(0, -10, 0)
  m.rotation.set(0, 0, 0)
  R.monde.add(m)
  viePlume.libre = false
  try {
    // (Tournée vers le mur, sa gauche est du côté des x négatifs.)
    // Du côté de la sacoche, dans l'axe de la fente : ni l'enveloppe ni l'aile ne traversent le ventre.
    const de = plume.racine.position.clone().add(new Vector3(-sens * 0.32, 0.34, -0.28))
    await new Promise<void>((tenir) => { enveloppe = { m, cote: sens > 0 ? 'L' : 'R', fente, de, t: 0, tenir } })
  } finally {
    enveloppe = null
    m.removeFromParent()
    viePlume.libre = true
  }
  encore(n)
}
/**
 * La lettre (ou le mot doux) donnée en main propre (Jérémie, 26/12 : « personnage ou boîte aux lettres ») : la mascotte rejoint
 * l'habitant, lui tend l'enveloppe, il la prend et la regarde un instant.
 */
let tendue: { m: Object3D; qui: string; t: number; tenir: () => void } | null = null
/** Milo joue derrière une palissade : on lui parle par-dessus. */
const DEVANT_LA_PALISSADE = -1.85
/** … et à droite des pots de fleurs posés au bout de la palissade : elle atterrissait dedans. */
const A_COTE_DES_POTS = 1.12
/** Le déroulé, en secondes : elle la sort, la tend, il la prend, il la regarde. */
const TENDUE = { sortie: 0.6, passe: 1.0, prise: 1.6, fin: 2.4 }
async function donnerEnMain(n: number, qui: string): Promise<void> {
  $('#longer-g').hidden = $('#longer-d').hidden = boutonLarge.hidden = true
  const g = decor!.gens.get(qui), modele = decor!.objet('lettre.l5')?.racine
  if (!g || !modele) return approcherDe(n, qui)
  // Tout près, juste devant lui (la rue d'abord, sans frôler les boîtes) ; l'œil de côté, pour voir les deux et leurs mains.
  // (Milo : de l'autre côté, un réverbère passe devant.)
  const cote = qui === 'milo' ? -1 : 1
  const pied = g.b.racine.position, v = tete(g.b), d = pourParler(plume, g.b), depart0 = plume.racine.position.clone().setY(0)
  const ou = new Vector3(qui === 'milo' ? A_COTE_DES_POTS : pied.x - cote * 0.3 * d, 0, Math.max(pied.z + 0.95 * d, DEVANT_LA_PALISSADE)), rue = Math.max(depart0.z, pied.z + 1.15, ou.z)
  const haut = (v.y + tete(plume).y) / 2
  presX = null
  void cam.aller([v.x + cote * 1.65, haut + 0.4, ou.z + 0.5, (v.x + ou.x) / 2, haut - 0.12, (v.z + ou.z) / 2], 1.2)
  await sautiller(jalonner([depart0, new Vector3(depart0.x, 0, rue), new Vector3(ou.x, 0, rue), ou], 0.45))
  encore(n)
  lacet = Math.atan2(pied.x - ou.x, pied.z - ou.z)
  await attendre(0.2)
  encore(n)
  const m = modele.clone(true)
  m.visible = true
  m.position.set(0, -10, 0)
  R.monde.add(m)
  viePlume.libre = false
  try { await new Promise<void>((tenir) => { tendue = { m, qui, t: 0, tenir } }) }
  finally { tendue = null; m.removeFromParent(); viePlume.libre = true }
  encore(n)
}
/** L'enveloppe tendue, et les deux mains qui se la passent, à chaque image. */
function imageTendue(dt: number): void {
  const x = tendue, b = x && decor?.gens.get(x.qui)?.b
  if (!x || !b) return
  x.t += dt
  const E = TENDUE, doux = (a: number, z: number) => { const u = Math.min(1, Math.max(0, (x.t - a) / (z - a))); return u * u * (3 - 2 * u) }
  // Ses deux bouts dépassent des corps : devant chacun, à mi-hauteur (le long bec d'Hector passe au-dessus). Tout près l'un de
  // l'autre, c'est le même endroit : elle change de main sans bouger ; Milo, derrière sa palissade, la reçoit de plus loin.
  const pp = plume.racine.position, pb = b.racine.position, vers = new Vector3(pb.x - pp.x, 0, pb.z - pp.z).normalize()
  const devant = (p: Personnage, sens: number) => p.racine.position.clone().addScaledVector(vers, sens * (pourParler(p, p, 0) / 2 + 0.15)).setY(tete(p).y * 0.7)
  const range = doux(E.fin - 0.3, E.fin)
  x.m.position.lerpVectors(devant(plume, 1), devant(b, -1), doux(E.passe, E.prise)).addScaledVector(vers, range * 0.04)
  x.m.scale.setScalar(1.2 * (0.3 + 0.7 * doux(0, 0.35)) * (1 - range * 0.99))
  // En long entre eux, à plat : chacun la tient par le bout de son côté, par-dessous.
  x.m.quaternion.setFromAxisAngle(new Vector3(0, 1, 0), Math.atan2(vers.x, vers.z)).multiply(DE_COTE)
  const main = (p: Personnage, k: number) => {
    const bout = x.m.position.clone().addScaledVector(vers, (p === plume ? -1 : 1) * 0.085).setY(x.m.position.y - 0.015)
    mainVers(p, p.duMonde(x.m.position.clone()).x >= 0 ? 'L' : 'R', bout, new Vector3(0, 1, 0), new Vector3(0, 0, 1), k)
  }
  main(plume, Math.min(doux(0, E.sortie), 1 - doux(E.prise, E.prise + 0.3)))
  main(b, Math.min(doux(E.sortie, E.prise), 1 - range))
  if (x.t >= E.fin) x.tenir()
}
const DE_COTE = new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), Math.PI / 2)
/** L'enveloppe puis la main, à chaque image (après vivre() : le corps est posé). */
function imageEnveloppe(dt: number): void {
  const x = enveloppe
  if (!x) return
  x.t += dt
  const E = ENVELOPPE, doux = (a: number, b: number) => { const u = Math.min(1, Math.max(0, (x.t - a) / (b - a))); return u * u * (3 - 2 * u) }
  // Glissée par le petit côté (0,165 m : la fente en fait 0,2) : une grande enveloppe, qui dépasse longtemps de la fente.
  const taille = 1.5, demi = 0.08 * taille, devant = x.fente.clone().add(new Vector3(0, 0, demi + 0.01))
  x.m.position.lerpVectors(x.de, devant, doux(0.1, E.sortie))
  x.m.position.z -= doux(E.devant, E.dedans) * (2 * demi + 0.02)
  x.m.scale.setScalar(taille * (0.3 + 0.7 * doux(0.3, 0.55)))
  // Sortie penchée, l'adresse vers nous ; à plat devant la fente.
  const penche = new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), 0.9 * (1 - doux(0.35, E.sortie)))
  x.m.quaternion.copy(penche).multiply(DE_COTE)
  // Elle paraît quand la main est là pour la tenir : avant, le bras qui montait passait au travers.
  x.m.visible = x.t >= 0.36 && x.t < E.dedans
  // La main porte le bout qui reste dehors, par-dessous (on voit l'enveloppe), et ne la suit pas dans la boîte. Elle se
  // penche avec l'enveloppe, les doigts à plat : droite sous un papier penché, ils passaient au travers (Jérémie, 26/12).
  const main = new Vector3(0, -0.012, demi * 0.75).applyQuaternion(penche).add(x.m.position)
  main.z = Math.max(main.z, x.fente.z + 0.1)      // du milieu de la main au bout des doigts
  const versElle = plume.racine.getWorldQuaternion(new Quaternion()).invert().multiply(penche), k = Math.min(doux(0, 0.35), 1 - doux(E.dedans, E.fin))
  if (k > 0.001) plume.fermer(x.cote, { doigts: [0, 0, 0], pouce: 0 })
  mainVers(plume, x.cote, main, new Vector3(0, 1, 0).applyQuaternion(versElle), new Vector3(0, 0, -1).applyQuaternion(versElle), k)
  if (x.t >= E.fin) x.tenir()
}
/** Au portillon de l'aire de jeux et le long de sa barrière, il n'y a que la largeur du corps : à pied, elle joint ses ailes devant elle. */
let jointes = 0
function imagePortillon(dt: number): void {
  const p = plume.racine.position
  const la = ici.lieu === 'village.rue-de-mirabou' && !!trajet && !viePlume.vol && Math.abs(p.x) < 1.2 && p.z < -1.5 && p.z > -2.75
  jointes = Math.max(0, Math.min(1, jointes + (la ? dt : -dt) / 0.2))
  joindreAiles(plume, jointes)
}
/** Une vue de la rue, l'œil en `x`, un peu au-dessus, au plus près où tous ces points sont dans l'image, sous la bulle. */
function vueDeFace(x: number, pts: Vector3[]): number[] {
  const boite = new Box3().setFromPoints(pts), m = boite.getCenter(new Vector3()), oeil = new Vector3()
  const essai = R.camera.clone() as PerspectiveCamera
  for (let z = boite.max.z + 0.9; ; z += 0.1) {
    oeil.set(x, m.y + 0.45, z)
    essai.position.copy(oeil)
    essai.lookAt(m)
    essai.updateMatrixWorld()
    // (Les maisons d'en face commencent en z = 2,4.)
    if (z > 2 || pts.every((p) => { const q = p.clone().project(essai); return Math.abs(q.x) < 0.92 && q.y < 0.6 && q.y > -0.85 })) break
  }
  return [...oeil.toArray(), ...m.toArray()]
}
/** Un petit vol (le tilleul) : Plume monte jusqu'à `haut` (m), bat des ailes, redescend. Une mascotte sans ailes saute, le bras tendu. */
let vol: { t: number; duree: number; haut: number; tenir: () => void; enHaut?: () => void } | null = null
const voler = (haut: number, duree = sEnvole(plume, viePlume) ? 2.4 : 1.4, enHaut?: () => void) => new Promise<void>((tenir) => { vol = { t: 0, duree, haut, tenir, enHaut }; void viePlume.jouer(sEnvole(plume, viePlume) ? 'battre' : 'saluer') })
/** La lettre posée dans le décor que ce moment fait trouver : cachée (elle est dans la sacoche). */
const prises = new Set<string>()
const prendreLettre = (moment: string) => { prises.add(moment); for (const dd of decors.values()) for (const [id, m] of Object.entries(LETTRES_VUES)) if (m === moment) { const o = dd.objet(id); if (o) o.racine.visible = false } }

/** Les lettres posées dans le décor disparaissent quand elles sont trouvées ; les drapeaux des boîtes livrées se lèvent. */
const drapeaux = new Map<Pose, number>()
function majDecor(): void {
  if (!decor) return
  // Les lettres et drapeaux de tous les décors montés : un voisin du village se voit aussi (la rue depuis la place).
  for (const dd of decors.values()) for (const [id, m] of Object.entries(LETTRES_VUES)) { const o = dd.objet(id); if (o) o.racine.visible = !COURRIER && !APRES && !etat.joues[m] && !prises.has(m) && !enDouble(dd, id) }
  for (const p of [...decors.values()].flatMap((dd) => dd.poses)) if (p.d.id?.startsWith('drapeau.')) {
    const c = p.d.id.slice(8)
    const lettre = Object.keys(LETTRES).find((l) => LETTRES[l] === c)
    drapeaux.set(p, lettre && etat.joues[`livrer.${lettre.slice(-2)}`] ? 1 : drapeaux.get(p) ?? 0)
  }
  const b = decor.gens.get('barnabe')
  majVisiteurs()
  if (COURRIER) majPonton()
  if (COURRIER) petitsMots.maj(decors, new Set(lettresEnMain(etat)), new Set(motsFaitsAujourdhui(etat)), etat.lieu, etat.moment === 'soir', jourDeLaSemaine(etat))
  if (COURRIER) colis.maj(decors.get('poste'), petitsMots.neuf && (() => petitsMots.neuf!('colis')), colisSansEtiquette(etat), colisDuJour(etat), grosColisLa())
  if (nezRouge) nezRouge.visible = etat.moment === 'soir' && motsFaitsAujourdhui(etat).includes(RONDE)
  // Barnabé sourit quand il a lu la lettre de sa sœur.
  majMotDoux()
  majReves()
  if (pancarte) pancarte.visible = !COURRIER && !!etat.joues['remettre.l8'] && !auMatin
  majMenu()
  majPanier()
  if (b) humeurs.set('barnabe', COURRIER || etat.joues['remettre.l7'] ? { content: 0.8 } : { triste: 0.15 })
}
const humeurs = new Map<string, Record<string, number>>()

/** Ce que montre un pas « temps » : quelques mises en scène connues, sinon un court temps. */
async function temps(n: number, m: Moment, montre: string): Promise<void> {
  noter(`(temps) ${montre}`)
  if (m.id === 'gazette-1') return allerVers(n, { vers: '', objets: ['panneau'] }, 0.8)
  if (m.id === 'des-cris-au-loin') {
    if (montre.startsWith('Margot se pose')) {
      // Elle arrive du côté du moulin, en volant, et se pose sur la margelle.
      // Plume vient lui parler, d'où qu'elle soit (Jérémie, 23/12 : restée au panneau, elle lui tournait le dos).
      await Promise.all([margot.seposer([MARGELLE.clone().add(new Vector3(4.5, 2.2, 1.5)), MARGELLE.clone().add(new Vector3(1.6, 0.9, 0.6)), MARGELLE], 1.8), rejoindreMargot()])
      encore(n)
    } else {
      // Des cris au loin, qu'on ne comprend pas : une bulle sans mots ; Plume tend l'oreille.
      $('#bulle').hidden = false
      $('#qui').textContent = 'Au loin : '
      $('#dit').textContent = '« … ! … ! »'
      void viePlume.jouer('sursauter')
      await attendre(2.0)
      encore(n)
      bulle(null)
    }
    return
  }
  if (m.id === 'fin-du-tri' && !montre.includes('repart')) {
    // On parle de l'horloge à oiseau, et Margot entre en volant sur les derniers mots, comme on coupe une conversation
    // (Jérémie, 23/12 : l'horloge venait après elle, alors que ça pressait) ; elle reste en l'air (sa réplique vient ensuite).
    const { dite } = !SANS_ANNEXES && horlogeAPresenter() ? await lHorloge(n, true) : { dite: null }
    if (dite) {
      void cam.aller(planLarge(), 0.9)
      const la = PassageMargot.EN_L_AIR, p = plume.racine.position
      lacet = Math.atan2(la.x - p.x, la.z - p.z)
    }
    await margot.entrer()
    await dite
    encore(n)
    return
  }
  if (m.id === 'fin-du-tri') {
    // Elle lâche son mot et repart ; Plume va le ramasser.
    const mot = decor!.objet('mot')!.racine
    await margot.repartir(mot)
    encore(n)
    await allerVers(n, { vers: '', objets: ['mot'] }, 0.3)
    void viePlume.jouer('accroupir')
    await attendre(0.6)
    mot.visible = false
    return
  }
  if (m.id === 'fin-du-prologue' && montre.includes('souffle')) return soufflerLaPoussiere(n)
  if (m.id === 'fin-du-prologue' && montre.includes('tête')) return coifferPlume(n)
  if (m.id === 'a-l-auberge') return partir(n, ici.touchables.find((t) => t.vers === 'dormir')!)
  await attendre(1.2)
}
// ─── La casquette de Barnabé : le tiroir, de main en main, puis sur la tête ──────────────────────────────────────
let casquette: Object3D | null = null
let tiroir: Tiroir | null = null
/** La casquette tant qu'elle n'est pas sur la tête de Plume : elle va d'un point à un autre, puis suit le point où elle est
 *  arrivée. `q` : comment elle est tournée, à chaque instant. */
let cq: { m: Mesh; de: Vector3; cible: () => Vector3; t: number; duree: number; arc: number; tenir?: () => void; qDe: Quaternion; q: () => Quaternion } | null = null
const { soufflerLaPoussiere, coifferPlume, casquetteDuTiroir, montrerLeTiroir, porterCasquette, reposerCasquette, imageCasquette, casquetteDansTete } = monterCasquette(page)   // la casquette de Barnabé
let regardeCasquette = false
/** Du tiroir à la tête de Plume : ni coup d'œil ailleurs ni petit gag, ils sont tout à la casquette. */
let sceneCasquette = false

/** Ce qui se voit quand le moteur a répondu au geste (avant la suite du moment). */
async function issueMontree(n: number, f: Faire, t: Touchable, o: Issue, enMain = false): Promise<void> {
  noter(`touché : ${t.vers} → le moteur répond « ${o.id} »${o.montre ? ` (${o.montre})` : ''}`)
  if (f.moment === 'fin-du-prologue') return casquetteDuTiroir(n)
  if (f.moment === 'a-l-auberge') return allerALAuberge(n)
  // Plume va à ce qu'elle a touché.
  if (COURRIER) {
    const nom = t.objets![0].split('#')[0]
    if (nom === 'perso:cheval') await saluerLesVisiteurs(n)
    else if (nom === 'perso:ane') {
      vuDePres = true
      void cam.aller([-0.35, 1.55, 3.5, -0.62, 0.5, -0.1], 1.4)
      await allerVoir(n, 'ane')
    } else if (nom.startsWith('perso:')) await allerVoir(n, nom.slice(6))
    else if (nom === 'voilier') lacet = versLeLarge()         // il est sur l'eau : Plume reste au bord
    else if (nom === 'sac') {
      await sautiller(jalonner([plume.racine.position.clone().setY(0), DEVANT_LE_SAC], 0.36))
      encore(n)
      lacet = -0.9
    } else if (nom === 'telephone') {
      vuDePres = true
      void cam.aller([0.9, 1.25, 2.5, 1.25, 0.42, -0.4], 1.4)
      await sautiller(jalonner([plume.racine.position.clone().setY(0), PRES_DU_TELEPHONE], 0.45))
      encore(n)
      lacet = -1.5
    } else if (nom === 'branche') await approcherDe(n, 'lucien', 0.8)
    else if (ponton && ici.lieu === PONTON && nom in AU_PONTON) await allerAuPonton(n, nom)
    else await allerVers(n, t, RECUL_COURRIER[nom] ?? 0.6)
    encore(n)
    sacoche()                                                 // la lettre remise quitte la sacoche
    if (!o.aide && (!nom.startsWith('perso:') || (choisie && estPetitMot(choisie)))) {
      const g = decor!.gens.get(nom.slice(6))
      if (choisie === 'courrier.d5-3') await course(n)
      else if (choisie === RONDE) await laRonde(n)
      else if (choisie === 'courrier.d6-1') await galop(n)
      else if (ponton && ici.lieu === PONTON) await motDuPonton(n, choisie!)
      else await petitsMots.jouer(choisie!, decor!, () => tete(plume), g && (() => tete(g.b)))
      encore(n)
      if (g) void g.vie.jouer('joie')
      majDecor()
      void feter('joie', 0.6)
      return
    }
  }
  else if (f.case && enMain) {
    await donnerEnMain(n, f.case)
    // S'il reste une lettre, on revient près des boîtes, à sa hauteur (montrerTout).
    presX = decor!.gens.get(f.case)!.b.racine.position.x
  }
  else if (f.case) await montrerLaReponse(n, f.case, t)
  else await allerVers(n, t, 0.5)
  // Le tilleul : Plume dit qu'elle s'envole, puis s'envole ; la lettre est prise en haut.
  const envol = f.moment === 'lettre-du-tilleul' && !o.aide
  if (envol && o.dit) await dire(n, o.dit.qui, o.dit.texte)
  if (envol) await voler(1.7, undefined, () => prendreLettre(f.moment))
  else if (!f.lettre && !o.aide) { void viePlume.jouer('accroupir'); await attendre(0.5) }
  encore(n)
  if (o.aide) {
    // L'habitant de la mauvaise boîte le dit à sa fenêtre (la sixième : personne) ; la lettre revient.
    if (o.dit) {
      const qui = o.dit.qui === QUI_CASE ? f.case! : o.dit.qui
      if (o.dit.qui !== QUI_CASE || decor!.gens.has(qui)) await dire(n, qui, o.dit.texte, true)      // une aide : coupée, elle reste écrite
    }
    if (f.moment === 'lettre-sous-le-banc') motARelire.allumer()
    return
  }
  majDecor()
  prendreLettre(f.moment)
  if (o.dit && !envol) await dire(n, o.dit.qui, o.dit.texte)
  if (f.case) { const h = decor!.gens.get(f.case); if (h) void h.vie.jouer('joie') }
  void feter('joie', 0.6)
}

/** Le courrier : aller voir quelqu'un (dehors, l'image s'approche des deux ; à la poste et au quai, le plan reste). */
async function allerVoir(n: number, qui: string): Promise<void> {
  if (ici.lieu === 'village.rue-de-mirabou' || ici.lieu === 'village.boulangerie') return approcherDe(n, qui, qui === 'rosalie' || qui === 'hector' ? 0.8 : 0.42)
  await allerVers(n, { vers: '', objets: [`perso:${qui}`] }, 0.9)
}

/** Plus que des paroles avant que le moteur attende l'enfant ? Elles se disent pendant qu'il a la main (src/la-main.ts). */
const laMain = () => mainApres(H, etat, seance.ctx, (t, cle) => cle === 'C6' || cle === 'V18c' || t.startsWith('Demain'))
/** Le moment en cours, pas à pas, jusqu'à ce qu'il attende un geste ou un choix dans l'image (ou qu'il finisse). */
async function derouler(n: number): Promise<void> {
  for (;;) {
    encore(n)
    const w = waiting(H, etat, seance.ctx)
    if (!w || w.pas.t === 'choix' || w.pas.t === 'geste') return
    const p = w.pas
    // La casquette se joue de près ; on revient au plan large pour « le pont est tombé » et l'heure de dormir.
    if (p.t === 'dit' && w.moment.id === 'fin-du-prologue' && casquette && p.qui === 'barnabe' && p.texte.startsWith('Demain')) void cam.aller(planLarge(), 1.2)
    if (p.t === 'dit' && p.cle === 'C6') { deuxLettres = true; sacoche(); void decor!.gens.get('barnabe')?.vie.jouer('montrerR') }
    if (p.t === 'dit' && p.cle === 'C1') montrerLeTiroir()
    if (p.t === 'dit') { const d = dire(n, p.qui, p.texte, !!p.consigne); if (laMain()) voix.libre(d); else await d }
    else if (p.t === 'temps') await temps(n, w.moment, p.montre)
    else if (p.t === 'defi' && estEtiquetage(w.moment.id)) {
      if (!(await etiqueter(n, w.moment.id.slice('etiqueter.'.length), p.defi))) { etat = leave(H, etat, seance.ctx); return }
    }
    else if (p.t === 'defi' && p.defi === 'gazette-1') {
      await lireLaGazette(textToShow(H, etat, p.defi, VERSION)?.texte ?? '')
      encore(n)
    } else if (p.t === 'defi') {
      // Le mot de Margot : l'enfant le lit (la voix ne le lit pas, sauf « Lire avec Plume »).
      $('#mot-btn').hidden = true
      await montrerLecture(p.defi, p.defi === 'indices-de-margot' ? 'Le mot de Margot :' : 'À lire :')
      encore(n)
    } else noter(`(${p.t}) ${'quoi' in p ? p.quoi : ''}`)
    etat = step(H, etat, seance.ctx)
    majDecor()
    sacoche()
    $('#mot-btn').hidden = auDodo() || !evalCondition(H, etat, seance.ctx, { sait: 'indices-de-margot.lus' })
  }
}

/** Les moments de la tournée qui ne demandent rien à toucher pour commencer (la fin du tri, la fin du prologue) se
 *  jouent d'eux-mêmes, après les lettres à donner ici. */
function aJouerSeul(): Action | null {
  if (APRES) return null
  // Une lettre à donner ici d'abord (la lettre de sa sœur à Barnabé, avant la casquette).
  if (aDonnerIci().length) return null
  return listActions(H, etat, seance.ctx).find((a) => a.type === 'jouer' && SEULS.has(a.moment)) ?? null
}
/** Ceux de la tournée (l'arrivée, la sacoche et le tri ont leurs pages). */
const SEULS = new Set(['fin-du-tri', 'tournee-finie', 'tournee-complete', 'fin-du-prologue', DU_JOUR])
const ditsArrivee = new Set<string>()
/** Les relances (RELANCES_PROLOGUE) : le temps passé à pouvoir toucher pendant que leur condition tient, compté
 *  chacune ; la première arrivée à son temps est dite (Margot passe au-dessus pour la sienne). */
const attendues = new Map<string, number>()
let reveil: ((x: Relance) => void) | null = null
function guetterRelance(): Promise<Relance> {
  reveil = null
  return new Promise((r) => (reveil = r))
}
function compterRelances(dt: number): void {
  if (!reveil || !pret || APRES || ENQUETE) return
  for (const r of RELANCES_PROLOGUE) {
    // `#calme` (robots) : seulement les relances immédiates, pour qu'aucune ne tombe entre deux touches du robot.
    if (r.apres > 0 && params.has('calme')) continue
    if (ditsArrivee.has(r.dit.cle) || (r.lieux && !r.lieux.includes(etat.lieu)) || !evalCondition(H, etat, seance.ctx, r.si)) continue
    const t = (attendues.get(r.dit.cle) ?? 0) + dt
    attendues.set(r.dit.cle, t)
    if (t >= r.apres) { ditsArrivee.add(r.dit.cle); const f = reveil; reveil = null; f(r); return }
  }
}
/** Vrai si quelque chose s'est dit. */
async function direArrivee(n: number, revenir = false): Promise<boolean> {
  const bienvenue = PROMENADE ? OU_ALLER.promenade : ARRIVEE
  if (APRES && !ditsArrivee.has(bienvenue.texte)) { ditsArrivee.add(bienvenue.texte); await dire(n, bienvenue.qui, bienvenue.texte) }
  if (COURRIER || APRES) return false
  // Un petit indice de lettre cachée (en arrivant ; `geste` : aussi après un geste), puis le but suivant, s'il est nouveau ici.
  let seul = false, dit = false
  if (!auDodo() && !ENQUETE) for (const a of ARRIVEES_PROLOGUE) {
    if ((revenir && !a.geste) || a.lieu !== etat.lieu || ditsArrivee.has(a.dit.cle) || !evalCondition(H, etat, seance.ctx, a.si)) continue
    ditsArrivee.add(a.dit.cle)
    seul ||= !!a.seul
    dit = true
    if (revenir) await revenirEnVue(n)
    voix.libre(dire(n, a.dit.qui, a.dit.texte, true))     // l'enfant a la main tout de suite
  }
  const b = butIci()
  // Déjà dit : on laisse l'enfant montrer qu'il sait où aller (la relance attend).
  if (!b || !butDit.aDire(etapeDuBut(b), revenir) || seul) return dit
  // Après un geste : Plume revient au milieu de l'image pour le dire (à la poste, le plan montre déjà tout).
  if (revenir && etat.lieu !== 'village.poste') await revenirEnVue(n)
  voix.libre(direBut(n, b))
  return true
}
/** Un jeu annexe fait oublier pourquoi on était venu (Jérémie, 26/12). Après celui du chat : le banc, si sa lettre attend encore (un
 *  refus en arrivant laisse la place au but). Après un jeu qui a duré : le but, même s'il est déjà dit. Vrai si elle l'a dit. */
const JEU_LONG = 20 / VITE
function rappelerLeBanc(n: number, jeu: string, enArrivant: boolean): boolean {
  if (jeu !== SIESTES || (enArrivant && !siestesEnCours()) || etat.enCours || auDodo() || ENQUETE || etat.lieu !== ET_LE_BANC.lieu || !evalCondition(H, etat, seance.ctx, ET_LE_BANC.si)) return false
  voix.libre(dire(n, ET_LE_BANC.dit.qui, ET_LE_BANC.dit.texte, true))
  return true
}
function redireLeBut(n: number): void {
  const b = params.has('calme') ? null : butIci()
  if (b) voix.libre(direBut(n, b))
}
/** Le but suivant de la tournée, ici (BUTS_PROLOGUE) ; aucun pendant un moment en cours (un choix, un geste). */
const butIci = (): But | null => (COURRIER || APRES || etat.enCours ? null : (ENQUETE ? BUTS_MYSTERE : BUTS_PROLOGUE).find((b) => b.lieu === etat.lieu && evalCondition(H, etat, seance.ctx, b.si)) ?? null)
/** Montrer le chemin dont Plume parle (navigation.ts), quand la navigation sait le faire. */
const montrerChemin = (vers: string | null): void => nav.parler(vers)
/** Quand le but se dit et se redit (src/but-dit.ts). */
const butDit = new ButDit()
/** Dire le but : le chemin dont Plume parle se montre pendant ce temps ; le bouton du mot de Margot, si c'est lui qu'il faut relire. */
async function direBut(n: number, b: But): Promise<void> {
  butDit.dit(etapeDuBut(b))
  if (b.mot) motARelire.allumer()
  if (b.vers) montrerChemin(b.vers)
  try { await dire(n, b.dit.qui, b.dit.texte, true) } finally { montrerChemin(null) }
}

/** Plume revient à sa place dans le lieu (celle de l'arrivée, dans le plan large) ; la caméra reprend le plan large ; `par` : un point de passage. */
async function revenirEnVue(n: number, ...par: [number, number][]): Promise<void> {
  if (presX !== null) { presX = null; $('#longer-g').hidden = $('#longer-d').hidden = true }
  const recul = cam.aller(planLarge(), 0.9)
  // Sa place d'arrivée est au bord du plan large : un peu plus vers le milieu de l'image, pour qu'on la voie bien.
  const depart0 = plume.racine.position.clone().setY(0)
  // (Pas dans une maison, où on la voit bien : à la poste, ce serait contre le casier ; Jérémie, 24/12.)
  let ou = new Vector3(ici.plume[0], 0, ici.plume[1]).lerp(new Vector3(ici.vue[3], 0, ici.vue[5]), decor?.interieur ? 0 : 0.3)
  // Dans la rue, elle se pose les ailes ouvertes à côté d'Hector : de la place pour elles.
  if (ici.pres) ou = ecarter([depart0, ou], plume, autour(), 0.7)[1]
  if (depart0.distanceTo(ou) > 0.2) {
    const pts = [depart0]
    // Depuis une boîte : d'abord s'en écarter (dans la rue), sans la traverser.
    pts.push(...par.map(([x, z]) => new Vector3(x, 0, z)))
    if (ici.pres) for (const x of [depart0.x, ou.x]) pts.push(new Vector3(x, 0, Math.max(depart0.z, ou.z, 0.3)))
    await sautiller(jalonner([...pts, ou], 0.45))
    encore(n)
  }
  const v = ici.vue
  lacet = Math.atan2(v[0] - ou.x, v[2] - ou.z)
  // Si Plume est déjà à sa place, le plan large n'est pas encore là : voirTout partirait de la vue de près.
  await recul
  encore(n)
}

/** Un geste de l'enfant, jusqu'à ce que le moteur attende la suite. */
async function faireLeGeste(n: number, f: Faire, t: Touchable, enMain = false): Promise<void> {
  // Un geste : le moment commence (s'il n'est pas déjà en cours), puis la case ou la chose touchée devient une
  // issue PAR LE MOTEUR (la bonne boîte, ou l'aide).
  if (!etat.enCours) {
    const a = listActions(H, etat, seance.ctx).find((x) => x.type === 'jouer' && x.moment === f.moment)!
    etat = begin(H, etat, seance.ctx, a)
  }
  const w = waiting(H, etat, seance.ctx) as Attente
  const g = w.pas as Geste
  const issue = f.case ? issueAt(H, g, f.case) : f.issue!
  etat = step(H, etat, seance.ctx, issue)
  await issueMontree(n, f, t, g.issues.find((o) => o.id === issue)!, enMain)
  // Une mauvaise boîte : la lettre revient dans la sacoche, le moment se rejouera (rien n'a changé).
  const w2 = waiting(H, etat, seance.ctx)
  if (f.case && w2?.pas.t === 'geste' && w2.quittable) { etat = leave(H, etat, seance.ctx); choisie = null }
  await derouler(n)
}
const A_LA_FENETRE = 'lettre-de-la-fenetre'
/** De la place : la lettre posée à la fenêtre de la boulangerie est là, et le moteur veut bien qu'on la prenne. */
function lettreAuRebord(): boolean {
  if (COURRIER || APRES || ENQUETE || etat.lieu !== 'village.place' || etat.enCours || etat.joues[A_LA_FENETRE]) return false
  return listActions(H, play(H, etat, seance.ctx, { type: 'aller', vers: BOULANGERIE }), seance.ctx).some((a) => a.type === 'jouer' && a.moment === A_LA_FENETRE)
}
/** Plume va la chercher (touchée de la porte du théâtre, src/tournee-theatre.ts) : la boulangerie, la fenêtre, la sacoche. */
async function prendreAuRebord(n: number): Promise<void> {
  const de = etat.lieu, attendu = butIci()?.vers
  // Tout droit vers la devanture, à côté : son chemin habituel part du milieu de la place.
  await partir(n, { vers: BOULANGERIE, chemin: [[5.15, -1.6], [5.6, -1.4]] })
  etat = aller(etat, { type: 'aller', vers: BOULANGERIE })
  choisie = null
  butDit.deplacer(etat.lieu, attendu)
  await arriver(n, etat.lieu, de)
  majDecor()
  await derouler(n)
  const t = ouverts().plus.find((x) => faires.get(x.vers)?.moment === A_LA_FENETRE)
  if (t) await faireLeGeste(n, faires.get(t.vers)!, t)
  sacoche()
}

let essaye = false
const garderPartie = () => APRES || !!MOTS_CHOISIS || garder(etat, COURRIER ? { lues: [...lues], heure: ditHeure ? ['1'] : [], fini: courrierFini ? ['1'] : [] } : { dits: [...ditsArrivee] })
/** Une partie : on se promène tant qu'on veut (le moteur dit ce qui est ouvert, et ce qu'il y a à faire). */
async function promenade(n: number, depart0: string | null): Promise<void> {
  // Repris à la poste après le tiroir : Plume a déjà la casquette de Barnabé sur la tête.
  if (COURRIER || PROMENADE || etat.joues['fin-du-prologue']) await porterCasquette()
  await arriver(n, etat.lieu, depart0)
  majDecor()
  await derouler(n)
  // Ce qui se présente tout seul (l'horloge à oiseau, l'album, un jeu) passe d'abord ; le but se dit en dernier, juste
  // avant de rendre la main : « Touche la porte » coupé par le coucou, on ne savait plus quoi faire (Jérémie, 23/12).
  let aDire: 'arrivee' | 'geste' | null = null
  const direEnsuite = async (quoi: 'arrivee' | 'geste') => {
    if (COURRIER || APRES) return direArrivee(n, quoi === 'geste')
    if (aDire !== 'arrivee') aDire = quoi
  }
  let joue: { jeu: string; long: boolean } | null = null
  const jouerUnJeu = async (jeu: string) => {
    const debut = performance.now(), la = etat.lieu
    await jouerAnnexe(n, jeu)
    // Le jeu a mené ailleurs (la lettre touchée pendant la visite du théâtre) : c'est de là que le but se dit.
    if (etat.lieu !== la) aDire = 'geste'
    else joue = { jeu, long: (performance.now() - debut) / 1000 > JEU_LONG }
    respirer()
  }
  await direEnsuite('arrivee')
  let chezRosalie = false
  for (;;) {
    encore(n)
    garderPartie()
    const entreChezRosalie = etat.lieu === BOULANGERIE && !chezRosalie
    chezRosalie = etat.lieu === BOULANGERIE
    if (!SANS_ANNEXES && !COURRIER && albumAPresenter() && !etat.enCours && !auDodo()) { await jouerAnnexe(n, 'album'); continue }
    if (!SANS_ANNEXES && !COURRIER && !etat.enCours && horlogeAPresenter() && !aJouerSeul() && !auDodo()) { await jouerAnnexe(n, 'horloge'); continue }
    if (!SANS_ANNEXES && !COURRIER && reponseLa && jeuxDeLaPoste() && !auDodo()) { await jouerAnnexe(n, 'reponse'); respirer(); continue }
    // À la poste, un jeu se propose AVANT la question de Barnabé (« Ta tournée est finie ? ») : après, ce serait le soir.
    if (!SANS_ANNEXES && !COURRIER && jeuxDeLaPoste() && !etat.enCours && !aDonnerIci().length && lettresDeLaRue() && !etat.joues['fin-du-prologue']) {
      const jeu = [params.get('annexe') ?? '', TROUVES, CARTE, BLAGUES].find((j) => (j === TROUVES || j === CARTE || (j === BLAGUES && blaguesOuvertes())) && peutProposer(j))
      if (jeu) { await jouerUnJeu(jeu); continue }
    }
    // (L'enfant s'en va : Barnabé demandera la prochaine fois si la tournée est finie.)
    const seul = enSortant ? null : aJouerSeul()
    if (seul && !etat.enCours) {
      await voix.place()
      encore(n)
      noter(`le moment « ${(seul as { moment: string }).moment} » commence`)
      etat = begin(H, etat, seance.ctx, seul)
      await derouler(n)
      if ((seul as { moment: string }).moment === 'tournee-complete') { await miloRentre(); encore(n) }     // la casquette est à Barnabé et Plume
      if (COURRIER) colisAnnonce = !lettresEnMain(etat).length
      await direEnsuite('arrivee')                             // le mot de Margot lu : par où commencer
      continue
    }
    if (!COURRIER && machineAPresenter()) { await jouerAnnexe(n, 'machine'); respirer(); continue }
    if (COURRIER) {
      const suite = await finDuCourrier(n)
      if (suite === 'fini') return signalerFin({ courrier: '1' })
      if (suite === 'encore') continue
    }
    // Un jeu annexe proposé de lui-même, une seule fois : Barnabé présente l'album, Mila a une idée.
    const voulu = params.get('annexe') ?? ''          // celui qu'on est venu essayer passe devant
    const propose = ([[FACADES, facadesOuvert], [MOT_DOUX, motDouxOuvert], [GOUTER, gouterOuvert], [THEATRE, theatreOuvert], [ARDOISE, ardoiseOuverte], [JEU_JARDIN, grainesOuvertes], [REVES, revesOuverts], [SOUHAITS, souhaitsOuverts], [BLAGUES, blaguesOuvertes], [MARELLE, marelleOuverte], [GAZETTE, gazetteOuverte], [PHOTOS_CAPITAINE, photosOuvertes], [BOUTEILLES, bouteilleLa], [SIESTES, () => siestesOuvertes() && !siestesEnCours()]] as const).filter(([jeu, ouvert]) => ouvert() && peutProposer(jeu)).map(([jeu]) => jeu)
    // (`#annexe=bateau-papier` : tout de suite au bord du ruisseau.)
    if (voulu === BATEAU_PAPIER && !essaye) { essaye = true; await jouerUnJeu(`${JEU_JARDIN}:bateau`); continue }
    const annexe = SANS_ANNEXES || COURRIER || auDodo() ? null : albumAPresenter() ? 'album' : propose.find((jeu) => jeu === voulu) ?? propose[0]
    if (annexe === 'album') { await jouerAnnexe(n, annexe); continue }
    if (annexe) { await jouerUnJeu(annexe); continue }
    // Qui a déjà servi un goûter et revient chez Rosalie : elle demande à chaque fois ce qu'il veut faire. Rien ne disait
    // qu'on pouvait recommencer (Jérémie, 26/12 : « rejouer la boulangerie plusieurs fois, comme le théâtre »).
    if (entreChezRosalie && !SANS_ANNEXES && !ENQUETE && !auDodo() && gouterOuvert() && annexes.aReussi(GOUTER)) { await jouerUnJeu(GOUTER); continue }
    // Une autre bouteille est arrivée depuis la dernière visite : le Capitaine le dit, une fois.
    if (!bouteilleVue && bouteilleLa()) { bouteilleVue = true; await dire(n, ENCORE_UNE.qui, ENCORE_UNE.texte, true) }
    // La question de Barnabé attend de près : le plan large revient, pour que Milo et le mur de cartes restent à portée de doigt.
    if (etat.enCours && jeuxDeLaPoste()) void cam.aller(planLarge(), 0.9)
    if (enSortant) aDire = joue = null
    if (aDire || joue) {
      const quoi = aDire as 'arrivee' | 'geste' | null, fini = joue as { jeu: string; long: boolean } | null
      aDire = joue = null
      const dit = (!!fini && rappelerLeBanc(n, fini.jeu, !!quoi)) || (!!quoi && (await direArrivee(n, quoi === 'geste')))
      if (!dit && fini?.long) redireLeBut(n)
    }
    // Les boutons ne viennent jamais sans la voix : la question avait pu être sautée avec la réplique d'avant, ou l'enfant
    // revient d'un jeu, ou il reprend sa partie (Jérémie, 23/12 : « n'est pas dit par Barnabé »).
    const question = questionDuChoix()
    if (question && dernierDit !== question.texte) { voix.couper(); voix.libre(dire(n, question.qui, question.texte, true)) }
    const toucheIci = attendreToucher()
    if (COURRIER && lettresEnMain(etat).length) {
      // (Un petit mot en main : la deuxième fois, Plume rappelle qu'on peut attendre l'heure.)
      const direLa = (i: number) => { const r = !choisie ? PAROLES.LIRE : !estPetitMot(choisie) ? PAROLES.PORTER : i ? PAROLES.HEURE : PAROLES.SUIVRE; return suspendre(dire(n, r.qui, r.texte, true)) }
      relancer(toucheIci, [...DELAIS.map((apres, i) => ({ apres, dire: () => direLa(i) })), { apres: DELAIS[1], dire: () => chemins(n, true) }], () => !!voix.parle || !!aLu)
    }
    if ((COURRIER || APRES) && !etat.enCours) void chemins(n)
    if (APRES) relancer(toucheIci, [...DELAIS.map((apres) => ({ apres, dire: () => { const r = OU_ALLER[TEMPETE_PASSEE && !annexes.aReussi(FACADES) ? 'facades' : !annexes.aReussi(SOUHAITS) ? 'souhaits' : !annexes.aReussi(MARELLE) ? 'marelle' : !annexes.aReussi(BLAGUES) ? 'blagues' : 'promenade']; return suspendre(dire(n, r.qui, r.texte, true)) } })), { apres: DELAIS[1], dire: () => chemins(n, true) }], () => !!voix.parle)
    const attente = Promise.race([toucheIci, guetterRelance()])
    if (question && !params.has('calme')) relancer(attente, [{ apres: DELAIS[0], dire: () => suspendre(dire(n, question.qui, question.texte, true)) }], () => !!voix.parle)
    // Pendant la tournée, l'enfant qui hésite : le but redit ; puis, sur la place, les choix qu'il a.
    const but = params.has('calme') ? null : butIci()
    if (but) {
      // Une lettre en main : l'enveloppe dit où aller ; ou, si son destinataire est ici, les gens disent leur nom.
      const ici1 = aDonnerIci().length > 0, enMain = etat.sacoche.some((o) => o in ADRESSES_DES_LETTRES)
      const aide = !enMain || but.dit.cle.startsWith('G6') ? null : ici1 ? QUI_EST_QUI : LIS_L_ENVELOPPE
      const soir = auDodo() && etat.lieu === 'village.place'
      const suite = soir ? [CHERCHE_L_AUBERGE] : [aide, etat.lieu === 'village.place' ? CHOIX_DE_LA_PLACE : null].filter((x) => x !== null)
      relancer(attente, butDit.relances(() => { if (soir) { rondDeLAuberge = true; montrerTout() } return choisie && but.dit.cle === 'V5' ? direGlisser(n) : suspendre(direBut(n, but)) }, suite.map((x) => () => suspendre(dire(n, x.qui, x.texte, true)))), () => !!voix.parle || !!aLu || !!lue)
    }
    let t: Touchable | Relance = await attente
    encore(n)
    if ('apres' in t) {
      // Une relance (comment donner une lettre, la lettre du port, le retour à la poste) ; Margot passe au-dessus pour la sienne.
      pret = false
      touche = null
      nav.cacher()
      const r = t
      const dite = () => dire(n, r.dit.qui, r.dit.texte, true)
      if (t.survol && !perchee) await margot.survoler(plume.racine.position, dite)
      else voix.libre(dite())                                  // l'enfant garde la main
      encore(n)
      continue
    }
    pret = false
    touche = null
    if (t.vers === 'heure') { nav.cacher(); await passerLHeure(n); continue }
    // Un habitant touché, une lettre en main : elle lui est donnée.
    const enMain = t.vers.startsWith('main:')
    if (enMain) { nav.cacher(); t = remise(t.vers.slice(5))! }
    // Une boîte touchée : on la lit de près ; puis on revient, ou on y glisse la lettre choisie.
    if (t.vers.startsWith('lire:')) {
      nav.cacher()
      // Une lettre en main : toucher la boîte l'y glisse, tout de suite (Jérémie, 23/12) ; sinon, on lit son nom de près.
      const c = t.vers.slice(5), donnee = remise(c)
      if (donnee) boiteLue = true
      const suite = donnee ?? (await lireBoite(n, c))
      if (!suite) continue
      t = suite
    }
    if (t.vers.startsWith('annexe:')) { nav.cacher(); await jouerUnJeu(t.vers.slice(7)); continue }
    motARelire.eteindre()
    let f = faires.get(t.vers)
    if (f?.moment === 'suivre.d7-1' && etat.moment !== 'soir') {
      // Quinze heures : l'enfant met l'horloge du ponton à l'heure de son petit mot ; alors seulement, le mot est fait.
      nav.cacher()
      if (!(await mettreLHorloge(n))) { await revenirEnVue(n); continue }
      ouverts()
      f = faires.get(t.vers)
    }
    if (f && estEtiquetage(f.moment)) {
      nav.cacher()
      noter(`touché : ${t.vers}`)
      await allerVers(n, t, 0.6)
      encore(n)
      await commencerEtiquette(n, f.moment)
      continue
    }
    if (f) {
      nav.cacher()
      await faireLeGeste(n, f, t, enMain)
      if (f.moment === 'a-l-auberge') {
        // La nuit passe ; enchaîné (ou `#matin`) : la fin de la journée, puis le matin sur la place, jusqu'au chemin du moulin.
        if (ENCHAINE || params.has('matin')) return matin(n)
        await arriver(n, etat.lieu, 'dormir')
        majDecor()
        continue
      }
      sacoche()
      // Le courrier : on revient au plan large de la rue ou de la boulangerie (on s'était approché).
      if (COURRIER && (ici.lieu === 'village.rue-de-mirabou' || ici.lieu === 'village.boulangerie' || vuDePres)) { vuDePres = false; await revenirEnVue(n) }
      // Ce que Plume se dit quand une tâche du lieu est finie (V20 : toutes les lettres de la rue) : elle revient
      // d'abord à sa place dans la rue, pour qu'on la voie.
      await direEnsuite('geste')
      continue
    }
    const de = etat.lieu
    noter(`touché : ${t.vers}`)
    if (t.vers === 'option:fini') {
      // La tournée est finie : on reste à la poste, la suite (la casquette) se joue d'elle-même.
      etat = step(H, etat, seance.ctx, 'fini')
      noter('choix : fini')
      nav.cacher()
      await miloRentre()
      encore(n)
      continue
    }
    const attendu = butIci()?.vers
    // « Pas encore » : Plume ressort par la porte de la poste.
    await partir(n, t.vers === 'option:pas-encore' ? (ici.touchables.find((x) => x.vers === 'village.place') ?? t) : t)
    if (PROMENADE && t.vers === MOULIN) { await fondu(1); return signalerFin({ vers: 'pont' }) }
    if (PROMENADE && t.vers === GARE) {
      // Le petit train (Jérémie, 26/12) : jusqu'au moulin, et jusqu'à la halte de l'autre rive si l'enfant a réparé le pont avec
      // Augustin (comme garesOuvertes, src/adventure/histoire/train.ts ; ce moteur-ci ne connaît pas le pont).
      const voie = souvenirs.voie(), ouvertes: Gare[] = voie === 'augustin' ? ['mirabou', 'moulin', 'rive-est'] : ['mirabou', 'moulin']
      const gare = await suspendre(prendreLeTrain({ depuis: 'mirabou', ouvertes, descendre: ouvertes, pont: voie === 'augustin' ? 'repare' : voie === 'partagee' ? 'pietons' : voie === 'firmin' ? 'au-barrage' : 'emporte', visite: true, vite: VITE > 1, muet: params.has('muet') }))
      noter(`Plume descend du train : ${gare}`)
      if (gare !== 'mirabou') return signalerFin({ vers: gare === 'moulin' ? 'pont' : 'halte' })
      await arriver(n, etat.lieu, GARE)
      majDecor()
      continue
    }
    let depuis: string | null = de
    if (t.vers.startsWith('option:')) {
      // Le choix dans l'image : le moteur le reçoit.
      const id = t.vers.slice(7)
      etat = step(H, etat, seance.ctx, id)
      noter(`choix : ${id} ; moteur : jour ${etat.jour}, ${etat.moment}, ${etat.lieu}`)
      // « Pas encore » : retour sur la place.
      etat = aller(etat, { type: 'aller', vers: 'village.place' })
    } else if (t.vers === 'dormir') {
      etat = aller(etat, { type: 'dormir' })
      await attendre(1.5)
      depuis = 'dormir'
    } else etat = aller(etat, { type: 'aller', vers: t.vers })
    encore(n)
    if (COURRIER) arriveeCourrier++
    else { choisie = null; butDit.deplacer(etat.lieu, attendu) }
    await arriver(n, etat.lieu, depuis)
    majDecor()
    await derouler(n)
    await direEnsuite('arrivee')
  }
}
const { visites, enqueteCommencee, lEnquete, PLUS_TARD, poeme } = monterEnquete(page)   // les visites de l’enquête

// ─── La fin d'une journée de courrier ────────────────────────────────────────────────────────────────────────
let ditRentrer = 0
/** L'enfant a dit « J'ai fini » : au retour, c'est un nouveau jour. */
let courrierFini = false
/** Le jour et l'arrivée où Barnabé a déjà demandé pour le petit mot qui reste. */
let arriveeCourrier = 0, motDemande = -1
const { grosColisLa, etiqueter, finDuCourrier, passerLHeure, commencerEtiquette, majHeure, boutonHeure } = monterHeure(page)   // la fin du jour, « Attendre le soir »

// ─── Un colis à étiqueter (src/colis.ts) : Barnabé dicte un mot des dictées, l'enfant l'écrit (src/ecrire.ts) ──────
/** Barnabé vient d'annoncer le colis en donnant le courrier, et il n'y avait pas de lettre : la question suit aussitôt. */
let colisAnnonce = false

// ─── Attendre l'heure que dit un petit mot : le bouton écrit « Attendre le soir » (le soir : « demain matin ») ──────
// Un petit mot lu dans la sacoche, le bouton est là, quoi que dise le mot : il ne donne donc pas la réponse. Les lettres à
// porter passent d'abord : le soir est la fin de la journée, et chacun est chez lui pour recevoir son courrier.
let ditHeure = false

// ─── La ronde (d10-3) : Rosalie, Milo et Plume, un nez rouge sur le bec, tournent en se faisant face ─────────────────
const { leSoirDuCourrier, RONDE, course, laRonde } = monterRonde(page)   // la ronde et la course, le soir
let nezRouge: Mesh | null = null
/** La caméra s'est approchée pour un petit mot : elle revient au plan large quand il est fini. */
let vuDePres = false
const { faireVenir, majVisiteurs, saluerLesVisiteurs, versLeLarge, galop } = monterVisiteurs(page)   // l’âne, le cheval et le chien au port

// ─── Le ponton des loutres (petits mots d4-1, d7-1, d7p-3 et m-7-1 ; src/courrier-ponton.ts) ────────────────────────
const { anorak, majPonton, AU_PONTON, allerAuPonton, motDuPonton, mettreLHorloge } = monterPonton(page)   // le ponton des loutres

async function finirLeCourrier(n: number): Promise<'fini'> {
  courrierFini = true
  garderPartie()
  await fondu(1)
  encore(n)
  return 'fini'
}

// ─── Le matin, sur la place (revu le 21/12 : il faut une raison et un chemin pour aller au pont) ─────────────
const { rejoindreMargot, lireLaGazette, matin, seReveiller, leLendemain, afficherLeJournal, versLeMoulin, leMatin } = monterMatin(page)   // le lendemain matin
/** Où Margot se pose : la margelle de la fontaine (place_fontaine en 0,4 ; -1, sa margelle à 40 cm, côté Plume). */
const MARGELLE = new Vector3(0.4, 0.42, -0.33)
/** La gazette du matin, punaisée au milieu du panneau (la place « affiche » que l'atelier lui gardait). */
let journalAffiche: Mesh | null = null
/** Une action libre jouée par le moteur ; ce qui se joue de soi-même en route est noté. */
function aller(e: Etat, a: Action): Etat {
  const avant = new Set(Object.keys(e.joues))
  const suite = play(H, e, seance.ctx, a)
  const joues = Object.keys(suite.joues).filter((m) => !avant.has(m))
  if (joues.length) noter(`le moteur a joué en route : ${joues.join(', ')}`)
  return suite
}

/** Une partie menée à la fin de la tournée, moment par moment (les cinq lettres de la rue, celle du port remise à Barnabé),
 *  à la question « Ta tournée est finie ? », ou (`finie`) au début de la fin du prologue. */
const TOURNEE_FAITE: (string | [moment: string, issue?: string])[] = [
  'village.place', 'village.poste', ['la-sacoche', 'prise'], ...['l1', 'l2', 'l3'].map((l): [string, string] => [`trier.${l}`, 'bonne-case']), ['fin-du-tri'],
  'village.place', ['lettre-sous-le-banc', 'dessous'],
  'village.rue-de-mirabou', ['lettre-du-tilleul', 'trouvee'], ...['l1', 'l2', 'l3', 'l4', 'l5'].map((l): [string, string] => [`livrer.${l}`, 'bonne-boite']),
  'village.place', 'port.quai', ['lettre-des-caisses', 'trouvee'],
  'village.place', 'village.poste', ['remettre.l7', 'donnee'],
]
function mener(ctx: Seance['ctx'], coups: typeof TOURNEE_FAITE): Etat {
  return coups.reduce((e, x) => play(H, e, ctx, typeof x === 'string' ? { type: 'aller', vers: x } : { type: 'jouer', moment: x[0], branches: x[1] ? [x[1]] : [] }), start(H, newGame(H, ctx.compagnon, 7), ctx))
}
/** `#livrer` : dans la rue de Mirabou, les trois lettres triées chez Barnabé en main, aucune livrée (un essai : rien n'est gardé). */
const A_LIVRER: typeof TOURNEE_FAITE = [...TOURNEE_FAITE.slice(0, TOURNEE_FAITE.findIndex((x) => x[0] === 'fin-du-tri') + 1), 'village.place', 'village.rue-de-mirabou']
function tourneeFaite(ctx: Seance['ctx'], finie: boolean): Etat {
  let e = mener(ctx, TOURNEE_FAITE)
  const commence = (m: string) => begin(H, e, ctx, listActions(H, e, ctx).find((a) => a.type === 'jouer' && a.moment === m)!)
  e = commence('tournee-finie')
  if (!finie) return e
  while (waiting(H, e, ctx)?.pas.t === 'dit') e = step(H, e, ctx)
  e = step(H, e, ctx, 'fini')
  return commence('fin-du-prologue')
}

/** `#matin` : le matin qui suit la tournée, sur la place (un essai) : la fin du prologue menée tout droit, la nuit passée. */
function nuitPassee(ctx: Seance['ctx']): Etat {
  let e = tourneeFaite(ctx, true)
  for (let w = waiting(H, e, ctx); w; w = waiting(H, e, ctx)) e = w.pas.t === 'geste' || w.pas.t === 'choix' ? step(H, e, ctx, w.reponses[0]) : step(H, e, ctx)
  if (e.lieu !== 'village.place') e = play(H, e, ctx, { type: 'aller', vers: 'village.place' })
  return play(H, e, ctx, { type: 'jouer', moment: 'a-l-auberge', branches: ['trouvee'] })
}

async function commencer(choix = false, reprise: Point | null = null): Promise<void> {
  const n = ++partie
  void visites.abandonner()
  voix.couper()
  attentes.liberer()
  memoire.clear()
  journal.length = 0
  const s = openSession(stock, { compagnon: 'owl', etoiles: {} }, 7), s0 = { ...s, ctx: { ...s.ctx, version: VERSION } }
  // La tournée commence à la poste, le tri fini (T1 : la fin du tri) ; « le choix du soir » : à la fin du prologue.
  // `#lieu=village.poste` : une partie neuve menée tout droit à un lieu (pour essayer les déplacements seuls).
  const lieu = params.get('lieu') ?? (VERS_MACHINE ? 'port.bout-du-quai' : null)
  // `#annexe=mot-doux` : dans la rue, les cinq lettres remises (la question de Barnabé, « pas encore », puis la rue).
  // (`boulangerie` : devant chez Rosalie ; `ardoise` : sur la place.)
  const annexe = !choix && (params.has('annexe') || APRES)
  // `#horloge` : à la poste, devant l'horloge à oiseau, avant la tournée.
  const direct = !choix && !annexe && !reprise && params.has('horloge')
  seance = COURRIER ? s0 : params.has('matin') ? { ...s0, etat: nuitPassee(s0.ctx) } : params.has('livrer') ? { ...s0, etat: mener(s0.ctx, A_LIVRER) } : choix || annexe ? { ...s0, etat: tourneeFaite(s0.ctx, choix) } : lieu || direct ? jumpTo(stock, s0, 7, lieu ?? 'village.poste') : jumpToMoment(stock, s0, 7, 'fin-du-tri', 200000)
  if (COURRIER) {
    const graine = 7
    seance = { ...s0, ctx: { ...s0.ctx, arrivages: MOTS_CHOISIS ?? courrierPour(sauvegardeDuJeu(), graine), dictables: dictablesPour(sauvegardeDuJeu(), graine, !!MOTS_CHOISIS) }, etat: newGame(H, s0.ctx.compagnon, graine) }
    seance.etat = premierCourrier(seance.etat, seance.ctx)
  }
  if (ENQUETE) seance = { ...s0, ctx: s0.ctx, etat: souvenirs.reposer(H, enqueteCommencee()) }
  etat = seance.etat
  if (annexe) {
    while (waiting(H, etat, seance.ctx)?.pas.t === 'dit') etat = step(H, etat, seance.ctx)
    etat = step(H, etat, seance.ctx, 'pas-encore')
    const ou = params.get('annexe')
    for (const vers of ['village.place', ...(ou === ARDOISE || ou === THEATRE || ou === SOUHAITS || ou === MARELLE || ou === GAZETTE || ou === SIESTES ? [] : ou === JEU_JARDIN || ou === BATEAU_PAPIER || ou === PHOTOS_CAPITAINE || ou === BOUTEILLES ? ['port.quai', 'port.bout-du-quai'] : [ou === GOUTER ? 'village.boulangerie' : ou === TROUVES || ou === CARTE || ou === BLAGUES ? 'village.poste' : 'village.rue-de-mirabou'])]) if (etat.lieu !== vers) etat = play(H, etat, seance.ctx, { type: 'aller', vers })
    // Chez Rosalie, sa recette lui est rendue.
    // Au bout du quai, le Capitaine a eu sa lettre.
    for (const moment of ou === GOUTER ? ['lettre-de-la-fenetre', 'remettre.recette'] : ou === JEU_JARDIN || ou === BATEAU_PAPIER || ou === PHOTOS_CAPITAINE || ou === BOUTEILLES ? ['lettre-du-filet', 'remettre.l8'] : []) {
      const x = listActions(H, etat, seance.ctx).find((y) => y.type === 'jouer' && y.moment === moment)
      if (x) etat = play(H, etat, seance.ctx, x)
    }
  }
  noter(COURRIER ? 'le courrier du jour' : ENQUETE ? 'le jour de l\'enquête' : annexe ? 'partie menée au jeu annexe, la tournée faite' : choix ? 'partie menée jusqu\'au choix de la fin du prologue' : lieu ? `partie neuve menée à ${lieu}` : 'partie neuve : le tri est fini, Plume est à la poste')
  // Reprise (src/reprise.ts) : le moteur et ce que Plume a déjà dit ; la page se remonte d'après le lieu.
  const repris = MOTS_CHOISIS ? null : relireEtat(H, reprise)
  if (repris) { etat = repris; noter('partie reprise') }
  // Le courrier : on revient après une journée finie, c'est un nouveau jour.
  lues.clear()
  ditRentrer = 0
  courrierFini = false
  arriveeCourrier = 0
  motDemande = -1
  ditHeure = false
  colisAnnonce = false
  colis.vider()
  if (COURRIER && repris) {
    // (Ce qui est déjà reçu ne compte plus : un colis vient toujours entre des lettres.)
    seance.ctx.arrivages = courrierPour(sauvegardeDuJeu(), etat.graine, courrierRecu(etat))
    ditHeure = mots(reprise!.plus.heure).length > 0
    for (const l of mots(reprise!.plus.lues)) lues.add(l)
    if (mots(reprise!.plus.fini).length) etat = jusquAuCourrier(etat, seance.ctx)
  }
  ditsArrivee.clear()
  if (repris) for (const d of mots(reprise!.plus.dits)) ditsArrivee.add(d)
  attendues.clear()
  prises.clear()
  butDit.vider()
  boiteLue = false
  choisie = null
  vol = null
  margot.effacer()
  perchee = false
  if (casquette) { plume.retirer('casquette'); casquette = null }
  if (cq) { cq.m.removeFromParent(); cq = null }
  reposerCasquette()
  for (const d of decors.values()) { const b = d.gens.get('barnabe'); if (b) { b.vie.tenir('pencher', 0); b.vie.libre = true } }
  $('#lecture').hidden = true
  aLu = null
  cam.figee = false
  chante = regardChant = null
  chambre?.ouvrir(false)
  // Une boîte lue de près quand on recommence : on referme.
  if (lue) { lue = null; finLecture = null; void lecture.revenir(0.01) }
  fermerPanneau()
  cacherBoutons()
  document.querySelectorAll('.billet, .billet-haut').forEach((x) => x.remove())
  document.body.classList.remove('en-boutique')
  auMatin = false
  journalAffiche?.removeFromParent()
  essaye = false
  retourLucie?.()
  flotte?.b.removeFromParent()
  flotte = null
  theatre?.congedier()
  if (coin) { coin.groupe.visible = false; coin = null }
  machinePresentee = false
  machine?.brancher(null)
  machine?.ouvrirTrappe(false)
  viePlume.tenir('montrerL', 0)
  cacherMots()
  passer.hidden = true
  lumiere.style.opacity = '0'
  lacherMot?.()
  bulle(null)
  enSortant = null
  nav.cacher()
  pret = false
  touche = null
  trajet = null
  $('#fondu').style.opacity = '1'
  noir = 1
  try {
    if (repris && reprise!.plus.matin === true) {
      await porterCasquette()
      await decorDe(etat.lieu)
      encore(n)
      afficherLeJournal()
      await arriver(n, etat.lieu, null)
      majDecor()
      await versLeMoulin(n)
    } else if (repris && reprise!.plus.reveil === true) {
      await porterCasquette()
      await seReveiller(n)
    } else if (!repris && params.has('matin')) {
      await porterCasquette()
      await leMatin(n)
    } else if (ENQUETE) await lEnquete(n)
    else await promenade(n, null)
  } catch (e) {
    if (!(e instanceof Abandon)) throw e
  }
}

// ─── Le fondu au noir ────────────────────────────────────────────────────────
/** L'image est-elle déjà venue une fois ? (jouer.html garde son image d'attente jusque-là) */
let vu = false
let noir = 1, noirVise = 1, noirTenir: (() => void) | null = null
function fondu(vers: number): Promise<void> {
  noirVise = vers
  return new Promise((r) => (noirTenir = r))
}

// ─── Toucher ─────────────────────────────────────────────────────────────────
const rayon = new Raycaster()
let appui: { x: number; y: number } | null = null
canvas.addEventListener('pointerdown', (e) => (appui = { x: e.clientX, y: e.clientY }))
// À la souris, ce qui se touche s'éclaire un peu quand on passe dessus, et le curseur devient une main. Rien au doigt :
// on ne désigne jamais la réponse (Jérémie, 21/12 : le doigt qui tapotait jouait à la place de l'enfant).
const versRayon = (e: PointerEvent) => {
  const r = canvas.getBoundingClientRect()
  return rayon.setFromCamera(new Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1), R.camera)
}
// Les petites bêtes et les farces de la place et de la rue (src/place-vie.ts), juste pour le plaisir : le doigt
// SUR une bête la fait partir avant tout (le chat couché sur le banc), sinon le jeu, sinon la boîte de la bête.
const vieOuverte = () => noir < 0.5 && $('#lecture').hidden && !panneauOuvert()
// Les farces (lot F0, src/farces.ts) : ce que la navigation ne prend pas peut faire une farce, pour le plaisir ; le
// verrou commun : jamais pendant une réplique, un défi (la lecture), quand Plume part ou vole, ni dans le noir.
/** Les personnages du lieu, à toucher pour rire (src/drole.ts). */
const droles = new Droles(() => decor?.gens ?? [], true, () => !!menuDuJour())
const farcesLibres = () => farcesOuvertes({ parle: !!voix.parle, defi: !$('#lecture').hidden || !$('#lecture-pres').hidden || panneauOuvert(), geste: !!trajet || !!vol || visites.occupe, noir })
/** Quelqu'un qu'on touche répond, même si une réplique se dit encore : la sienne vient juste après. */
const gensLibres = () => farcesOuvertes({ parle: false, defi: !$('#lecture').hidden || !$('#lecture-pres').hidden || panneauOuvert(), geste: !!trajet || !!vol, noir })
canvas.addEventListener('pointermove', (e) => {
  if (e.pointerType !== 'mouse') return
  versRayon(e)
  if (surLaLettre(rayon)) { canvas.style.cursor = 'pointer'; return }
  const v = vieOuverte() && !!autourDeNous()?.vie.survoler(rayon, true)
  const n = nav.survoler(!v && ((pret && touche) || nav.enPassant) ? rayon : null)
  const f = !!autourDeNous()?.farces.survoler(!v && !n && farcesLibres() ? rayon : null)
  const b = !v && !n && !!autourDeNous()?.vie.survoler(vieOuverte() && !f ? rayon : null)
  const d = !v && !n && !f && !b && farcesLibres() && droles.survoler(rayon)
  canvas.style.cursor = v || n || f || b || d ? 'pointer' : ''
})
canvas.addEventListener('pointerleave', () => { nav.survoler(null); autourDeNous()?.vie.survoler(null); autourDeNous()?.farces.survoler(null); canvas.style.cursor = '' })
function cheminFerme(): { qui: string; texte: string } | null {
  if (COURRIER || TEMPETE_PASSEE || auMatin) return null
  if (ENQUETE) return ici.touchables.some((x) => !EN_VILLE.includes(x.vers) && surZone(rayon, x, objetIci)) ? PLUS_TARD : null
  // Le soir, les autres chemins de la place attendent demain.
  if (auDodo()) return etat.lieu === 'village.place' && !etat.enCours && ici.touchables.some((x) => x.vers !== 'dormir' && surZone(rayon, x, objetIci)) ? TROP_TARD : null
  const F = FERMES[ici.lieu] ?? {}
  const t = ici.touchables.find((x) => F[x.vers] && !nav.ouverts.some((o) => o.vers === x.vers) && surZone(rayon, x, objetIci))
  return t ? F[t.vers][aValider() ? 'barnabe' : 'tournee'] : null
}
/** Le doigt est sur le panneau d'un chemin fermé, DEVANT ce qu'il ouvrirait : de la place, MOULIN cache la porte de la
 *  boulangerie, et le toucher y menait (26/12). */
function panneauDevant(t: Touchable): boolean {
  const F = FERMES[ici.lieu] ?? {}
  return ici.touchables.some((x) => F[x.vers] && !nav.ouverts.some((o) => o.vers === x.vers) && surZone(rayon, x, objetIci, 0) && (x.objets ?? []).some((ref) => {
    const h = rayon.intersectObject(objetIci(ref.split('#')[0])!.racine, true)[0]
    return !!h && h.distance < nav.distance(rayon, t)
  }))
}
/** Il ne reste qu'à voir Barnabé : ce qu'il faut est remis, et aucune lettre n'attend dans la sacoche. */
const aValider = () => evalCondition(H, etat, seance.ctx, TOURNEE_PRETE) && !etat.sacoche.some((o) => o in ADRESSES_DES_LETTRES)
/** Un chemin encore fermé, touché : pourquoi elle n'y va pas, puis où aller à la place (Jérémie, 26/12). */
async function direFerme(n: number, ferme: { qui: string; texte: string }): Promise<void> {
  const lieu = etat.lieu, but = butIci()
  // Le soir, la porte de l'auberge montre tout de suite son rond doré.
  if (ferme === TROP_TARD && !rondDeLAuberge) { rondDeLAuberge = true; montrerTout() }
  if (aValider() && but?.vers) montrerChemin(but.vers)
  try { await dire(n, ferme.qui, ferme.texte, true) } finally { montrerChemin(null) }
  // Il reste des lettres : le but du moment, s'il est encore là pour l'entendre.
  if (but && ferme !== TROP_TARD && ferme !== PLUS_TARD && !aValider() && etat.lieu === lieu && pret && butIci() === but) await direBut(n, but)
}
nav.prendre = (t) => { if (pret && touche) { const f = touche; touche = null; pret = false; f(t) } }      // touchée pendant qu'on parlait encore (src/passer.ts)
/** L'habitant que vise un doigt posé dans la zone d'une boîte aux lettres, ou null si c'est bien la boîte. */
function devantLaBoite(t: Touchable, e: PointerEvent): string | null {
  const s = droles.sousLoin(rayon)
  // Son habitant dépasse DERRIÈRE la boîte (la zone de la boîte, large, le couvre) : le doigt plus près de sa tête que de la
  // boîte, et pas sur la boîte elle-même, le vise (Jérémie, 23/12 : chacun dit son nom).
  const g = s && decor?.gens.get(s.id)?.b, b0 = nav.ecran(t.vers, R.camera, canvas), boite = objetIci(t.objets![0])?.racine
  const loinDe = (x: number, y: number) => Math.hypot(e.clientX - x, e.clientY - y)
  let plusPres = false
  if (g && b0 && boite && !rayon.intersectObject(boite, true).length) {
    const q = g.versMonde(g.position('head')).project(R.camera), r = canvas.getBoundingClientRect()
    plusPres = loinDe(r.left + ((q.x + 1) / 2) * r.width, r.top + ((1 - q.y) / 2) * r.height) < loinDe(b0.x, b0.y)
  }
  return s && (plusPres || s.loin < nav.distance(rayon, t) - 0.05) ? s.id : null
}
/** Une lettre de la rue ou un mot doux en main : l'habitant touché, à qui le donner. (Au courrier du jour, les gens se touchent déjà.) */
function receveur(t: Touchable | null, e: PointerEvent): string | null {
  if (COURRIER || !(motEnMain || choisie)) return null
  const vise = t?.objets?.[0].startsWith('perso:') ? t.objets[0].slice(6)
    : t?.vers.startsWith('lire:') ? devantLaBoite(t, e)
    : t && (/[:#]/.test(t.vers) || t.vers === 'dormir' || nav.sousLeRond(rayon)) ? null
    : droles.sous(rayon)
  if (!vise) return null
  return (motEnMain ? CASES.some((c) => c.id === vise && c.etiquette) : remise(vise)) ? vise : null
}
canvas.addEventListener('pointerup', (e) => {
  if (!appui || Math.hypot(e.clientX - appui.x, e.clientY - appui.y) > 8) return
  versRayon(e)
  if (visites.toucher(rayon)) return                 // un mot de la page qu'on lit, la loupe
  // (Ce toucher-là ne sert qu'à elle : il ne fait pas aussi sauter la réplique suivante, src/passer.ts.)
  if (toucherLaLettre(rayon) || toucherUneSortie()) { e.stopPropagation(); return }
  // Une boîte lue de près, une lettre en main : la toucher l'y glisse.
  if (lue) { if (rayon.intersectObject(decor!.objet(`boite.${lue}`)!.racine, true).length) glisserIci(); return }
  // (Tant que son carnet se lit, le chat du banc ouvre son jeu : src/siestes.ts.)
  const auChat = pret && !!touche && siestesOuvertes() && rayon.intersectObjects([decor!.objet('chat')!.racine, sonCarnet], true).length > 0
  const bete = vieOuverte() && !auChat ? autourDeNous()?.vie.toucher(rayon, true) : null
  if (bete) { noter(`pour le plaisir : ${bete}`); return }
  let t = pret && touche ? nav.toucher(rayon) : null
  if (t && !nav.sousLeRond(rayon) && panneauDevant(t) && cheminFerme()) t = null
  const a = pret && touche ? receveur(t, e) : null
  if (a) {
    // Pas pour lui, et on ne sait pas encore qui c'est : il dit d'abord son nom ; la lettre reste en main.
    const r = !motEnMain && LETTRES[choisie!] !== a && droles.inconnu(a) && gensLibres() ? droles.toucher(rayon, a) : null
    if (r) { dire(partie, r.qui, r.texte).catch(() => {}); return }
    t = { vers: `main:${a}` }
  }
  // Une boîte aux lettres à lire CACHÉE par son habitant (Hector devant la sienne) : le doigt sur l'habitant lui parle ;
  // la boîte se touche à côté de lui. Seulement une boîte à lire, jamais un chemin ni ce que l'histoire attend d'autre.
  if (t && t.vers.startsWith('lire:') && farcesLibres()) {
    const s = devantLaBoite(t, e)
    if (s) {
      const r = droles.toucher(rayon, s)
      if (r) { dire(partie, r.qui, r.texte).catch(() => {}); return }
      t = null
    }
  }
  // Quelqu'un devant un chemin (Mila au bord de la rue, de près) : le doigt sur lui lui parle, il ne fait pas quitter le lieu.
  // Le rond doré du chemin garde le doigt.
  // Pas une chose d'un jeu (« dedans#chou », les choux devant Hector) : elle reste au doigt.
  if (t && !/[:#]/.test(t.vers) && t.vers !== 'dormir' && gensLibres() && !nav.sousLeRond(rayon)) {
    const r = droles.toucher(rayon)
    if (r) { dire(partie, r.qui, r.texte).catch(() => {}); return }
  }
  // L'utile d'abord (ce que l'histoire attend) ; la farce, puis la boîte d'une bête, si le doigt n'a rien trouvé.
  if (!t) {
    // Quelqu'un d'abord : une farce derrière lui (Hector devant la balançoire) attend qu'on la touche à côté.
    const r0 = farcesLibres() ? droles.toucher(rayon) : null
    if (r0) { dire(partie, r0.qui, r0.texte).catch(() => {}); return }
    const fa = farcesLibres() ? autourDeNous()?.farces.toucher(rayon) : null
    if (fa) { noter(`farce : ${fa}`); return }
    if (farcesLibres() && autourDeNous() === decors.get('place') && invention?.toucher(rayon)) { noter('pour le plaisir : invention'); return }
    const b = vieOuverte() ? autourDeNous()?.vie.toucher(rayon) : null; if (b) { noter(`pour le plaisir : ${b}`); return }
    // Le panneau d'un chemin encore fermé (le moulin, avant la fin de la tournée) : Plume dit pourquoi elle n'y va pas.
    const ferme = pret && (PROMENADE ? gensLibres() : farcesLibres()) ? cheminFerme() : null
    if (ferme) { direFerme(partie, ferme).catch(() => {}); return }
    t = pret && touche ? nav.aCote(rayon) : null   // le doigt juste à côté de ce que l'histoire attend
    if (!t) return
  }
  const f = touche!
  touche = null
  pret = false
  f(t)
})
$('#recommencer').onclick = () => void commencer()
$('#choix-btn').onclick = () => void commencer(true)
$('#journal-btn').onclick = () => { $('#journal').hidden = !$('#journal').hidden }

// ─── L'image ─────────────────────────────────────────────────────────────────
const caler = () => { $('#journal').style.bottom = `${$('#barre').offsetHeight + 8}px` }
addEventListener('resize', caler)
caler()
const masque = new Masque()
const vise = new Vector3()
// Ce qu'on entend ici (src/ambiance-lieux.ts).
// (Les premières images passent avant que la partie soit prête : `etat` n'est pas encore là.)
const son = new SonDesLieux({ muet: params.has('muet'), parle: () => !!voix.parle, lieu: () => `${ici.lieu}${etat?.moment === 'soir' ? '@soir' : ''}`, defi: () => !$('#lecture').hidden || !$('#lecture-pres').hidden })
function image(dt: number): void {
  son.image(dt)
  horloge += dt
  attentes.image()
  voix.image(dt)
  visites.avant(dt)
  cam.image(dt)
  viePlume.image(dt)
  let accroupi = 0
  if (trajet) {
    trajet.t += avance(trajet.s, dt)
    const a = trajet.s.a(trajet.t)
    plume.racine.position.copy(a.pos)
    accroupi = a.accroupi
    lacet = a.lacet
    versLacet = null
    if (a.fini) { const f = trajet.tenir; trajet = null; f() }
  } else if (versLacet !== null) lacet = tourner(lacet, versLacet, dt)
  // Le petit vol (le tilleul) : elle monte, reste un instant, redescend.
  if (vol) {
    vol.t += dt
    const u = Math.min(1, vol.t / vol.duree)
    plume.racine.position.y = vol.haut * Math.sin(Math.PI * Math.min(1, u * 1.15))
    if (u >= 0.42 && vol.enHaut) { vol.enHaut(); vol.enHaut = undefined }
    if (u >= 1) { plume.racine.position.y = 0; const f = vol.tenir; vol = null; f() }
  }
  if (!theatre?.enScene) margot.image(dt, horloge, tete(plume), voix.bouche('margot'))
  venter(horloge)
  volants.image(dt)
  if (COURRIER && etat) { majHeure(); crepuscule?.image(dt) }
  if (ponton && decor === decors.get('ponton')) {
    ponton.image(horloge, dt)
    if (ponton.estABord(plume)) lacet = plume.racine.rotation.y
  }
  if (COURRIER) colis.image(dt)
  if (COURRIER) petitsMots.image(horloge, dt, ici.lieu === 'village.rue-de-mirabou' && noir < 0.5, !voix.parle && !aLu)
  chambre?.image(horloge, dt)
  facades.image(dt)
  coinSouhaits?.image(horloge)
  if (autourDeNous() === decors.get('place')) invention?.image(dt)
  compterRelances(dt)
  rappelerLeMot()
  plume.racine.rotation.y = lacet
  // Le courrier, en longeant la rue de près : la caméra passe juste au-dessus de Plume, dont la casquette remplissait
  // l'image. Elle ne se montre pas tant qu'elle est sous la caméra ; dès qu'elle part, on la voit.
  if (COURRIER) plume.racine.visible = presX === null || !!trajet || Math.hypot(plume.racine.position.x - R.camera.position.x, plume.racine.position.z - R.camera.position.z) > 1.4
  plume.racine.updateMatrixWorld(true)
  // Qui parle est regardé ; sinon Plume regarde où elle va, ou le premier habitant, ou la caméra ; chacun la suit des yeux.
  const parleur = voix.parle && voix.parle.qui !== 'plume' ? decor?.gens.get(voix.parle.qui) : undefined
  const premier = decor?.gens.values().next().value as Gens | undefined
  const devant0 = plume.racine.position.clone().add(new Vector3(Math.sin(lacet), 0.45, Math.cos(lacet)))
  const surElle = cq && regardeCasquette ? cq.m.position : null
  const regardPlume = surElle ?? (chante !== null && regardChant ? regardChant : trajet ? devant0 : theatre?.enScene ? theatre.milieu() : margot.b.racine.visible && (!perchee || voix.parle?.qui === 'margot') ? tete(margot.b) : parleur ? tete(parleur.b) : premier ? tete(premier.b) : R.camera.position)
  vivre(plume, viePlume, { t: horloge, plus: accroupi > 0.001 ? [{ nom: 'accroupir', u: accroupi }] : [], regard: regardPlume, ecoute: !!voix.parle || sceneCasquette, humeur: { content: 0.6 }, bouche: chante !== null ? 0.35 + 0.35 * Math.sin((horloge - chante) * 15) : voix.bouche('plume') })
  // (À la boulangerie, ceux de la place, derrière, vivent aussi.)
  for (const [id, g] of [...(decor?.gens ?? []), ...(ici.lieu === BOULANGERIE ? decors.get('place')!.gens : [])]) {
    g.vie.image(dt)
    const bas = marcher(id, g.b, dt)
    vivre(g.b, g.vie, { t: horloge, plus: bas > 0.001 ? [{ nom: 'accroupir', u: bas }] : [], regard: (id === 'barnabe' ? surElle : id === 'rosalie' ? poeme.regarde() : null) ?? theatre?.regard(id) ?? tete(plume), ecoute: !!voix.parle || sceneCasquette, humeur: theatre?.humeur(id) ?? humeurs.get(id) ?? { content: 0.4 }, bouche: voix.bouche(id) })
  }
  bouteilles?.image(horloge)
  leChat.image(horloge)
  visites.apres(dt)
  poeme.apres(dt)
  // L'album ouvert à côté de lui : sa main passe sur son genou, pas devant la page (geste du lot ED3).
  if (albumPhotos?.ouvert && decor === decors.get('quai')) {
    const c = decor!.gens.get('capitaine')?.b
    if (c) mainVers(c, 'L', c.versMonde(c.position('shinL').add(new Vector3(0.035, 0.085, 0))), new Vector3(-0.25, -1, 0), new Vector3(0, -0.25, 1), 1)
  }
  ponton?.tenirLaBarre()
  imageCasquette(dt)
  imageEnveloppe(dt)
  imageTendue(dt)
  imagePortillon(dt)
  if (decor === decors.get('place')) coinSouhaits?.tenir()
  if (ici.lieu === THEATRE_DEDANS) theatre?.image(dt)
  if (ici.lieu === JARDIN) jardin?.image(horloge)
  if (flotte) tanguer(flotte.b, horloge)
  const dormeur = bulleReve.groupe.parent && decors.get('rue')?.gens.get('lucien')
  if (dormeur) { const p = dormeur.b.racine, v = new Vector3(0, 0.98 * dormeur.b.fiche.taille, 0.02).applyQuaternion(p.quaternion).add(p.position); bulleReve.image(dt, horloge, v, R.camera) }
  if (decor) animerDecor(decor.poses, horloge)
  if (ici.lieu === BOULANGERIE) animerDecor(decors.get('place')!.poses, horloge)
  if (machine && decors.get('quai')?.groupe.visible) machine.image(horloge, dt)
  coin?.image(horloge, dt)
  if (decors.get('rue')?.groupe.visible) trainDeLaGare?.image(horloge, dt)
  // La place et la rue vivent (les voisins aussi : la rue se voit depuis la place).
  for (const d of decors.values()) if (d.groupe.visible) d.vie.image(horloge)
  for (const d of decors.values()) d.farces.image(horloge, dt)
  // Les drapeaux des boîtes livrées se lèvent doucement.
  for (const [p, k] of drapeaux) {
    const u = Math.min(k, ((p as unknown as { k?: number }).k ?? 0) + dt * 1.5)
    ;(p as unknown as { k?: number }).k = u
    lever(p, u)
  }
  nav.image(horloge, R.camera)
  noir += Math.sign(noirVise - noir) * Math.min(Math.abs(noirVise - noir), dt / 0.7)
  $('#fondu').style.opacity = String(noir)
  if (!vu && noir < 1) { vu = true; signalerVu() }
  if (noirTenir && noir === noirVise) { const t = noirTenir; noirTenir = null; t() }
  if (decor && !decor.interieur) masque.image(R.camera.position, [plume.racine.position.clone().setY(plume.racine.position.y + 0.3), vise.copy(R.orbit.target)])
}
let avant = performance.now()
const boucle = () => {
  const now = performance.now()
  const dt = Math.min(Math.max((now - avant) / 1000, 0), 0.2)
  avant = now
  image(dt * VITE)
  R.renderer.render(R.monde, R.camera)
}
R.renderer.setAnimationLoop(boucle)
void commencer(params.has('choix'), await departDonne(true))

const dansLeGroupe = (o: Object3D, g: Group) => { for (let x: Object3D | null = o; x; x = x.parent) if (x === g) return true; return false }
// Pour le robot (outils/jouer-tournee.cjs) : ce que la page montre, et où toucher à l'écran.
declare global { interface Window { tournee: unknown } }
window.tournee = {
  /** Une visite de l'enquête : les mots de la page lue et où les toucher, la comparaison (robots). */
  visite: () => ({ ...visites.etat(canvas), sait: etat.sait, ecrits: R.ecrits() }),
  /** L'enveloppe donnée en main : à qui, où elle est, et la distance des deux mains à l'enveloppe (robots). */
  tendue: () => tendue && { qui: tendue.qui, t: tendue.t, mains: [plume, decor!.gens.get(tendue.qui)!.b].map((b) => +Math.min(...(['handL', 'handR'] as const).map((k) => b.versMonde(b.position(k)).distanceTo(tendue!.m.position))).toFixed(3)), ecart: +plume.racine.position.distanceTo(decor!.gens.get(tendue.qui)!.b.racine.position).toFixed(2) },
  /** L'enveloppe que la mascotte met dans une boîte : où elle est, et la distance de sa main à l'enveloppe (robots). */
  enveloppe: () => enveloppe && { t: enveloppe.t, visible: enveloppe.m.visible, ...(() => { const q = enveloppe.m.position.clone().project(R.camera); return { x: q.x, y: q.y } })(), main: +plume.versMonde(plume.position(enveloppe.cote === 'L' ? 'handL' : 'handR')).distanceTo(enveloppe.m.position).toFixed(3) },
  etat: () => ({ colis: COURRIER ? colisSansEtiquette(etat) : [], etiquettes: colis.mots, semaine: $('#jour').hidden ? null : $('#jour').textContent, heure: boutonHeure.hidden ? null : boutonHeure.textContent, lieu: etat.lieu, decor: ici.lieu, pret, ouverts: nav.ouverts.map((t) => t.vers), boutons: Array.from(document.querySelectorAll<HTMLButtonElement>('#choix-ecrit:not([hidden]) button')).map((b) => b.dataset.choix), fiches: ouvertsVus, sacoche: [...etat.sacoche], choisie, lues: [...lues], lecture: !$('#lecture').hidden, boite: lue && !$('#lecture-pres').hidden ? { lue, nom: $('#ecrit').textContent } : null, annexes: annexes.lire(), panneau: panneauOuvert(), lettresVues: Object.keys(LETTRES_VUES).filter((id) => [...decors.values()].some((d) => { let v = !!d.objet(id); for (let x: Object3D | null = d.objet(id)?.racine ?? null; x; x = x.parent) v &&= x.visible; return v })), livrees: etat.journal.flatMap((x) => x.evenements).filter((x) => x.id === 'lettre.livree').length, joues: Object.keys(etat.joues), gens: [...(decor?.gens.keys() ?? [])], noir, moment: etat.moment, jour: etat.jour, enCours: etat.enCours?.moment ?? null, but: (() => { const b = butIci(); return b && { cle: b.dit.cle, texte: b.dit.texte, vers: b.vers || null, mot: !!b.mot } })(), bulle: $('#bulle').hidden ? null : $('#dit').textContent, journal: [...journal] }),
  ou: (vers: string) => nav.ecran(vers, R.camera, canvas),
  /** Un point de l'écran qui touche un chemin fermé (robots : le soir, les autres chemins de la place). */
  parle: () => !!voix.parle,
  ouFerme: (vers: string, milieu = false) => {
    const t = ici.touchables.find((x) => x.vers === vers)!, q = canvas.getBoundingClientRect(), r = new Raycaster()
    const la: { x: number; y: number }[] = []
    for (let y = 0.1; y < 0.95; y += 0.02) for (let x = 0.03; x < 0.97; x += 0.02) {
      r.setFromCamera(new Vector2(x * 2 - 1, 1 - y * 2), R.camera)
      const ou = { x: q.left + x * q.width, y: q.top + y * q.height }
      if (surZone(r, t, objetIci, 0) && document.elementFromPoint(ou.x, ou.y) === canvas) la.push(ou)
    }
    if (!milieu || !la.length) return la[0] ?? null
    // Le plus au milieu : au bord d'un panneau, le doigt prendrait aussi la chose voisine.
    const mx = la.reduce((k, o) => k + o.x, 0) / la.length, my = la.reduce((k, o) => k + o.y, 0) / la.length
    return la.sort((a, b) => Math.hypot(a.x - mx, a.y - my) - Math.hypot(b.x - mx, b.y - my))[0]
  },
  // La lettre du rebord de la boulangerie (robots) : vue ou non, et où à l'écran.
  lettreRebord: () => auVent.map(({ o, ou }) => {
    let vu = true
    for (let x: Object3D | null = o; x; x = x.parent) vu &&= x.visible
    const m = o.getWorldPosition(new Vector3()), q = m.clone().project(R.camera), r = canvas.getBoundingClientRect()
    return { ou, vu, x: r.left + ((q.x + 1) / 2) * r.width, y: r.top + ((1 - q.y) / 2) * r.height, dedans: Math.abs(q.x) < 1 && Math.abs(q.y) < 1 && q.z < 1 }
  }),
  lettre: (l: string) => { const b = document.querySelector<HTMLElement>(`#sacoche [data-lettre="${l}"]`); if (!b) return null; const r = b.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 } },
  /** Vers où Plume est tournée, en ce moment (radians, 0 : vers nous). */
  lacet: () => plume.racine.rotation.y,
  plume: () => { const p = plume.racine.position.clone().setY(0.3).project(R.camera); return { x: p.x, y: p.y } },
  /** Où est la tête de quelqu'un dans l'image (entre -1 et 1 : dedans). */
  aLEcran: (qui: string) => { const b = qui === 'plume' ? plume : decor?.gens.get(qui)?.b; if (!b) return null; const v = tete(b), q = v.clone().project(R.camera); return { x: q.x, y: q.y, la: v.toArray().map((k) => +k.toFixed(2)) } },
  vue: () => ({ ici: ici.vue, la: cam.vue() }),
  plumeSol: () => ({ x: plume.racine.position.x, y: plume.racine.position.y, z: plume.racine.position.z }),
  /** Le petit théâtre : jouer tout de suite une pièce (essai à l'œil), et ce qu'il montre. */
  jouerPiece: (p: Histoire) => representer(partie, p),
  /** Mirabou en couleurs, la boîte à souhaits : ce qui est construit. */
  souhait: () => coinSouhaits?.montre ?? null,
  /** L'invention préférée posée sur la place (jeu 3). */
  invention: () => invention?.phrase ?? null,
  /** Où se tient quelqu'un du village (robots) : le décor qui le montre, sa place dans ce décor, et s'il est dans l'image. */
  ouSeTient: (id: string) => [...decors].flatMap(([cle, d]) => {
    const o = d.groupe.visible ? d.gens.get(id)?.b.racine : undefined
    if (!o?.visible || !dansLeGroupe(o, d.groupe)) return []
    const q = tete(d.gens.get(id)!.b).project(R.camera), p = d.groupe.worldToLocal(o.getWorldPosition(new Vector3()))
    return [{ cle, x: +p.x.toFixed(2), z: +p.z.toFixed(2), vu: Math.abs(q.x) < 1 && Math.abs(q.y) < 1 && q.z < 1 }]
  }),
  theatre: () => ({ dresse: !!theatre, dedans: ici.lieu === THEATRE_DEDANS, enScene: !!theatre?.enScene }),
  /** Le jardin des mots, pour le juger à l'œil : y aller tout de suite, et y planter ce qu'on veut. */
  visiter: (lieu: string) => arriver(partie, lieu, null),
  jardin: () => jardin,
  /** Le passage de Boulon : la machine, et si l'on est dans l'atelier. */
  passage: () => ({ marche: machine?.marche ?? 0, trappe: machine?.ouverture ?? 0, coin: !!coin, lire: motsVisibles(), panneau: panneauOuvert(), souvenir: aLeSouvenir() }),
  casquette: casquetteDansTete,
  /** Le mot que Barnabé dicte (robots). */
  motDicte: () => (etat.enCours && estEtiquetage(etat.enCours.moment) ? dictatedWord(H, etat, `courrier.${etat.enCours.moment.slice('etiqueter.'.length)}`) : null),
  /** L'horloge du ponton (petit mot d7-1) : ce qu'elle montre, et son cadran à l'écran (centre, rayon). */
  cadran: () => {
    if (!ponton || $('#horloge-du-mot').hidden) return null
    const h = ponton.monde.horloge, e = h.fiche.etiquettes!.find((x) => x.nom === 'cadran')!, b = canvas.getBoundingClientRect()
    const px = (v: Vector3) => { const q = h.racine.localToWorld(v).project(R.camera); return [b.left + ((q.x + 1) / 2) * b.width, b.top + ((1 - q.y) / 2) * b.height] }
    const [x, y] = px(new Vector3(...e.centre)), [, yb] = px(new Vector3(e.centre[0], e.centre[1] + e.largeur / 2, e.centre[2]))
    return { heure: ponton.aiguilles.valeur(true), x, y, r: Math.abs(y - yb) }
  },
  figer: () => R.renderer.setAnimationLoop(null),
  /** Une image du village sans la mascotte (outils/photos-gazette.cjs), la page figée d'abord. */
  sansPlume: () => { plume.racine.visible = false },
  reprendre: () => { avant = performance.now(); R.renderer.setAnimationLoop(boucle) },
  /** Les ronds dorés des chemins, en ce moment (src/reperes.ts). */
  reperes: () => nav.reperes.vus,
  lueurs: () => { let n = 0, v = 0; R.monde.traverse((o) => { const m = (o as Mesh).material as { blending?: number; opacity?: number } | undefined; if (m?.blending === 2) { n++; let p: typeof o | null = o, vis = true; while (p) { vis &&= p.visible; p = p.parent } if (vis) v++ } }); return { n, v } },
  avancer: (s: number, pas = 1 / 30) => { for (let t = 0; t < s; t += pas) image(pas); R.renderer.render(R.monde, R.camera) },
  rendre: () => R.renderer.render(R.monde, R.camera),
  // Pour juger un lieu à l'œil (vue de haut, de côté) : la caméra posée ailleurs, une image (la page figée d'abord).
  regarder: (px: number, py: number, pz: number, tx: number, ty: number, tz: number) => { R.camera.position.set(px, py, pz); R.camera.lookAt(tx, ty, tz); R.camera.updateMatrixWorld(); R.renderer.render(R.monde, R.camera) },
  /** La vie de la place ou de la rue : ce qui se touche, où le toucher à l'écran, ce qui a été touché, où est un objet. */
  vie: () => ({ noms: [...(autourDeNous()?.vie.noms ?? [])], jouees: autourDeNous()?.vie.jouees() ?? [] }),
  ouVie: (nom: string) => { const v = decor?.vie; if (!v?.noms.includes(nom)) return null; const p = v.milieu(nom).project(R.camera); if (Math.abs(p.x) > 1 || Math.abs(p.y) > 1 || p.z > 1) return null; const r = canvas.getBoundingClientRect(); return { x: r.left + ((p.x + 1) / 2) * r.width, y: r.top + ((1 - p.y) / 2) * r.height } },
  ouObjetVie: (id: string) => { const o = decor?.objet(id)?.racine; return o ? { p: o.getWorldPosition(new Vector3()).toArray(), s: o.scale.x, r: [o.rotation.x, o.rotation.y, o.rotation.z] } : null },
  /** Les farces du lieu (lot F0) : leurs noms, celles qui ont été jouées, où toucher chacune à l'écran. */
  farces: () => ({ noms: [...(autourDeNous()?.farces.noms ?? [])], jouees: autourDeNous()?.farces.jouees() ?? [], ouvertes: farcesLibres() }),
  // Hors de l'écran, ou là où ce qui est utile prend le doigt d'abord (une farce vue derrière un chemin) : null.
  ouFarce: (nom: string) => { const m = autourDeNous()?.farces.milieu(nom); if (!m) return null; const p = m.project(R.camera); if (Math.abs(p.x) > 1 || Math.abs(p.y) > 1 || p.z > 1) return null; rayon.setFromCamera(new Vector2(p.x, p.y), R.camera); if (nav.toucher(rayon)) return null; const r = canvas.getBoundingClientRect(); return { x: r.left + ((p.x + 1) / 2) * r.width, y: r.top + ((1 - p.y) / 2) * r.height } },
  /** Les objets utiles du lieu (UTILES : lettres, boîtes, poteau…) et leur place, pour vérifier qu'une farce n'en déplace aucun. */
  poses: () => Object.fromEntries([...(decor?.T.meubles ?? []), ...(decor?.T.objets ?? [])].filter(([id]) => UTILES.test(id)).map(([id, o]) => { const p = o.racine.getWorldPosition(new Vector3()); return [id, [p.x, p.y, p.z].map((v) => Math.round(v * 1000) / 1000).join(',')] })),
  /** Où toucher un personnage pour rire (src/drole.ts) à l'écran, à `haut` de ses pieds à sa tête ; null hors de l'écran. */
  ouPerso: (id: string, haut = 0.55) => { const b = decor?.gens.get(id)?.b; if (!b) return null; const p = b.racine.getWorldPosition(new Vector3()).lerp(b.versMonde(b.position('head')), haut).project(R.camera); if (Math.abs(p.x) > 1 || Math.abs(p.y) > 1 || p.z > 1) return null; const r = canvas.getBoundingClientRect(); return { x: r.left + ((p.x + 1) / 2) * r.width, y: r.top + ((1 - p.y) / 2) * r.height } },
  ouEst: (nom: string) => { const o = nom === 'plume' ? plume.racine : decor?.objet(nom)?.racine; if (!o) return null; const p = o.getWorldPosition(new Vector3()); return { x: p.x, y: p.y, z: p.z, parent: o.parent?.name ?? o.parent?.type, visible: o.visible } },

}
