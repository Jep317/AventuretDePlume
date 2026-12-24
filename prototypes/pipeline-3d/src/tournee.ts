// La tournée du village, JOUABLE (lot J) : les tableaux T1 à T6 de la fin du prologue, branchés sur le moteur.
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
// décor quand il le dit (scene/place.decor.json, rue.decor.json : les sorties du lot H). Décors des lots A, B, H, I ;
// les habitants de la tournée ne sont pas encore là (lots F, G).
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
import { designer, relier } from './liens-boutons'
import { annexes, disponible, PAGE_DES_GARDIENS_LUE, SANS_ANNEXES } from './annexes'
import { ouvrirAlbum, VU_ALBUM } from './album'
import { PRESENTATION } from './annexes.textes'
import { albumObjet } from './album-objet'
import { cartes, courrierPourMoi, JEU as CARTE, jouerCartePostale, lireLaReponse, relireLeMur, type Carte, type HoteCarte } from './carte-postale'
import { carteObjet, murDeCartes, presentoir, reponseObjet } from './cartes-murales'
import { JEU as TROUVES, jouerObjetsTrouves, surLEtagere } from './objets-trouves'
import type { Trouve } from './objets-trouves.textes'
import { etagereObjet, habillerTrouvailles, objetTrouve, type Etagere } from './trouves-objets'
import { ecrit, JEU as ARDOISE, jouerArdoise, menuDuJour, type Menu } from './ardoise'
import { BASES, GARNIS } from './ardoise.textes'
import { garnir, ouvrirBoutique } from './boutique'
import { aUnGout, JEU as GOUTER, jouerGouter, offrir, ouvrirCarnet, panier, type Boutique } from './gouter'
import { LISTE } from './gouter.textes'
import { chargerObjets, teinter, Volants } from './objets-volants'
import { plaque, poser as poserPlaque } from './etiquette'
import { A_QUI } from './mot-doux.textes'
import { ARelire } from './a-relire'
import { ButDit } from './but-dit'
import { DELAIS, relancer } from './relance'
import { dernierMot, JEU as MOT_DOUX, jouerMotDoux, tenirMot } from './mot-doux'
import { fermerPanneau, panneauOuvert } from './panneau'
import { auSol, DEPART, monterJardin, pancarteJardin, PERDU, PLACES, RIVE, ruisseau, type JardinMonde } from './jardin-monde'
import { JEU as JEU_JARDIN, jouerJardin, lesPlantes, taille as taillePlante, type Lieu as LieuJardin, type Plante } from './jardin'
import { dernierReve, JEU as REVES, jouerReves } from './reves'
import { BulleReve } from './reves-bulle'
import { bateauDePapier, JEU as BATEAU_PAPIER, jouerBateau, tanguer } from './bateau-papier'
import { gagnerSouvenir } from './passages'
import { HORLOGE, MUR_HORLOGE } from './passages.textes'
import { choisirEnLisant, veutOuvrir, type PageJeu } from './passage-jeu'
import { GrandeHorloge } from './gare-monde'
import { etatDeLHorloge, heureDuMoment, horlogeReparee } from './horloge-partout'
import { BONNE_CLE, monterChambre, type ChambreHorloge } from './horloge-chambre'
import { finDeJournee } from './fin-journee'
import { choisirImage, lireGazette } from './gazette'
import { BOUTON_JOURNAL, BOUTON_MOULIN, ON_Y_VA, OU_SONT_ILS, REMARQUE } from './matin-place.textes'
import imagePont from './attente/gazette-pont.webp'
import imagePhare from './attente/gazette-phare.webp'
import imageLaPoste from './attente/gazette-poste.webp'
import { JEU as FACADES, jouerFacades } from './facades'
import { ARRIVEE, ENSEIGNES, type Enseigne, type Habitant, OU_ALLER } from './facades.textes'
import { couleurs, Facades, planche } from './peindre'
import { construit, JEU as SOUHAITS, jouerSouhaits } from './souhaits'
import * as COIN from './souhaits-place'
import { InventionDeLaPlace } from './invention-place'
import { JEU as BLAGUES, jouerBlagues } from './blagues'
import { JEU as MARELLE, jouerMarelle } from './marelle'
import * as MARELLE_PLACE from './marelle-place'
import { jouerReporter, journaux, JEU as GAZETTE } from './reporter'
import { TITRES } from './reporter.textes'
import { coiffer, uneAuPanneau, VENUS, VUE_LENDEMAIN, VUE_MARGOT, VUE_UNE } from './reporter-place'
import journalBanc from './attente/journal-banc.webp'
import journalQuai from './attente/journal-quai.webp'
import journalBoulangerie from './attente/journal-boulangerie.webp'
import journalRue from './attente/journal-rue.webp'
import { clochetteLue, jouerPhotos, JEU as PHOTOS_CAPITAINE } from './photos-capitaine'
import { JEU as BOUTEILLES, EN_MER, jouerBouteilles, LesBouteilles, lues as lettresLues, relireLesLettres, resteUneLettre } from './bouteilles'
import { ENCORE_UNE, RELIRE } from './bouteilles.textes'
import { boutonCarnet, bancVide, enCours as siestesEnCours, JEU as SIESTES, LeChat, LIRE_LE_CARNET, lireSonCarnet, ouvrirLeCarnet, petitCarnet, TOUCHER as CHAT_QUI_DORT, trouverLeChat } from './siestes'
import { AlbumDuCapitaine, pageDesGardiens } from './album-du-capitaine'
import { GARDIENS } from '../../../src/adventure/histoire/gardiens'
import photoVictor from './attente/photo-victor.webp'
import photoOlga from './attente/photo-olga.webp'
import photoFanal from './attente/photo-fanal.webp'
import photoBerenice from './attente/photo-berenice.webp'
import photoCapitaine from './attente/photo-capitaine.webp'
import photoFete from './attente/photo-fete.webp'
import imageBalancoire from './attente/souhait-balancoire.webp'
import imageKiosque from './attente/souhait-kiosque.webp'
import imageTable from './attente/souhait-table.webp'
import { cahier, JEU as THEATRE, jouerTheatre } from './theatre'
import { affichesDehors, type AffichesDehors } from './theatre-objets'
import { DETOUR, ENTRER, PLACE_PLUME, PRES_PORTE, Theatre, VUE_PORTE_THEATRE, VUE_SCENE } from './theatre-scene'
import type { Piece as Histoire } from './theatre.textes'
import { peutProposer, respirer } from './proposer'
import { poserObjetGarde } from './objet-garde'
import { monterMachine, type Machine } from './atelier-phare'
import type { Coin } from './passage-coin'
import { laVieilleMachine, type PageMachine } from './passage-machine'
import { aLeSouvenir, saitOuvrir } from './passages'
import { Box3, BoxGeometry, BufferAttribute, BufferGeometry, Color, DirectionalLight, DoubleSide, Euler, Fog, Group, Matrix4, Mesh, MeshStandardMaterial, CircleGeometry, Quaternion, Raycaster, Shape, ShapeGeometry, SphereGeometry, Vector2, Vector3, type Object3D, type PerspectiveCamera, type SkinnedMesh } from 'three'
import { begin, leave, listActions, play, start, step, waiting, type Attente } from '../../../src/adventure/noyau/actions'
import { evalCondition, indexOf } from '../../../src/adventure/noyau/etat'
import { casesOf, issueAt, type Geste } from '../../../src/adventure/noyau/gestes'
import { dictatedWord, textToShow } from '../../../src/adventure/noyau/textes'
import { QUI_CASE, type Action, type Etat, type Issue, type Moment } from '../../../src/adventure/noyau/types'
import { mayBeSpoken } from '../../../src/adventure/noyau/voix'
import { ADRESSES_DES_LETTRES, ARRIVEES_PROLOGUE, AUBERGISTE, BUTS_PROLOGUE, CHERCHE_L_AUBERGE, HEURE_DE_DORMIR, TROP_TARD, CHOIX_DE_LA_PLACE, DEVANT_LA_BOITE, LIS_L_ENVELOPPE, QUI_EST_QUI, RAPPEL_DU_MOT, RELANCES_PROLOGUE, etapeDuBut, type But, type Relance } from '../../../src/adventure/histoire/prologue'
import { ELEMENTS, LETTRES } from '../../../src/adventure/histoire/monde'
import { AVENTURE } from '../../../src/adventure/histoire'
import { RIVE_EST } from '../../../src/adventure/histoire/rive-est'
import { HISTOIRE, jumpTo, jumpToMoment, openSession, type Seance } from '../../../src/adventure/ecran/partie'
import { colisDuJour, colisSansEtiquette, courrierPour, courrierRecu, dictablesPour, estPetitMot, jourDeLaSemaine, jourPasse, jusquAuCourrier, premierCourrier, semaineProchaine, motsFaitsAujourdhui, HISTOIRE_DU_COURRIER, journeeFinie, lettresEnMain, PAROLES_DU_COURRIER as PAROLES } from '../../../src/adventure/courrier/jeu'
import { DU_JOUR } from '../../../src/adventure/courrier/fiches'
import { DEPART_DU_TOUR, HORLOGE as HORLOGE_DU_MOT, HORLOGE_AIDE } from '../../../src/adventure/courrier/jeu.textes'
import type { PontonDuCourrier } from './courrier-ponton'
import { GATEAUX, PetitsMots } from './petits-mots'
import { ColisDuCourrier, type GrosColis } from './colis'
import { ecrireMot } from './ecrire'
import { newGame } from '../../../src/adventure/noyau/etat'
import { sauvegardeDuJeu } from './heros'
import andika from '../../../node_modules/@fontsource/andika/files/andika-latin-400-normal.woff2?inline'
import attachee from '../../../node_modules/@fontsource/playwrite-fr-trad/files/playwrite-fr-trad-latin-400-normal.woff2?inline'
import { Camera } from './camera'
import { ecrire, renommer } from './ecriteaux'
import { ecrire as ecrireSur, Lecture, vueDePres } from './lire'
import { ajouter as ajouterDecor, animer as animerDecor, cachables as cachablesDecor, lever, lire as lireDecor, placer as placerDecor, sorties as sortiesDecor, type Decor as DecorDecl, type Pose } from './decor'
import { solidesSous } from './solides'
import { arrivee, contourner, depart, jalonner, lireLieu, Navigation, parLesPortillons, placeLibre, rejoindre, surZone, type DeclLieu, type ObjetLieu, type Touchable } from './navigation'
import { ecarter, recul as pourParler } from './ecart'
import { octets, rendu } from './rendu'
import { Crepuscule } from './attendre'
import { avantLaCasquette, mettreTenue, rayon as objetsDuVestiaire, tenueDeLHistoire } from './vestiaire'
import { Tiroir } from './tiroir'
import { mainAuCote, mainVers } from './deux-mains'
import { separerArbres } from './arbres'
import { detailsDuSol } from './sol-village'
import { obstaclesDes, Tableau, type DefTableau, type FicheObjet, type Ressources } from './tableau'
import { Personnage, Piece, type FichePiece } from './personnage'
import { avance, enRoute, sEnvole, type Trajet } from './envolee'
import { Sautiller, tourner, VIF, Vivant, vivre } from './vie'
import { aPied } from './marche'
import { monterVie, type VieDuVillage } from './place-vie'
import { basDeMaison } from './bas'
import { Masque } from './masque'
import { farcesOuvertes, jouerSon, lireFarces, monterFarces, UTILES, type Farces, type Son } from './farces'
import { ANIMS_PORT } from './port-farces'
import { TrainVivant } from './train-vif'
import { Voix } from './voix'
import { Droles } from './drole'
import { PassageMargot } from './passage-margot'
import { remplirSacoche } from './sacoche'
import './page.css'
import { depart as departDonne, ENCHAINE, garder, mots, relireEtat, signalerFin, signalerVu } from './enchaine'
import { souvenirs } from './souvenirs'
import { partieDuMystere, partieDuPoeme } from './mystere-partie'
import { ctx as CTX, voieDeLaNuit } from './nuit-partie'
import { PLUME_ROSALIE, Visites, VISITES, VUE_ROSALIE, type Hote } from './visites-enquete'
import { PoemeDeRosalie, POEMES } from './poeme-rosalie'
import { musiqueIci } from './ambiance'
import { BUTS_MYSTERE } from '../../../src/adventure/histoire/mystere'
import type { Point } from './reprise'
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
const $ = <T extends HTMLElement>(s: string) => document.querySelector<T>(s)!
const signaler = (m: string) => { const q = document.querySelector('#vois') as HTMLElement | null; if (q) { q.hidden = false; q.textContent = 'Erreur : ' + m } }
addEventListener('error', (e) => signaler(e.message))
addEventListener('unhandledrejection', (e) => signaler(String((e.reason as Error)?.message ?? e.reason)))
const params = new URLSearchParams(location.hash.slice(1))
const VITE = params.has('vite') ? Number(params.get('vite')) || 8 : 1
const PONTON = 'port.ponton', PLACE = 'village.place', BOULANGERIE = 'village.boulangerie'
/** Le courrier du jour (voir en tête) : une autre histoire, dans les mêmes lieux. */
const COURRIER = params.has('courrier')
/** `#courrier&mots=d2-3,d3-3` : une partie d'essai avec ces courriers-là seulement ; rien n'en est relu ni gardé. */
const MOTS_CHOISIS = COURRIER && params.get('mots') ? params.get('mots')!.split(',') : null
/** Le village APRÈS LA TEMPÊTE (`#apres-tempete`, lancé par jouer.html ; ouvert aussi par `#annexe=facades`, `blagues`, `marelle`) : une promenade
 *  libre, la tournée faite, tous les jeux annexes ouverts ; Lili est dans la rue, les façades sont délavées. L'histoire n'y
 *  avance pas et rien n'en est gardé (sauf le registre des jeux annexes). */
const APRES = !COURRIER && (params.has('apres-tempete') || [FACADES, BLAGUES, MARELLE].includes(params.get('annexe') ?? ''))
/** L'ENQUÊTE (`#enquete`, lot JE2) : le village le jour où l'on cherche qui écrit en violet. On va voir Rosalie et le Capitaine
 *  (src/visites-enquete.ts) ; la poste, elle, a sa page (JE1) : y entrer finit celle-ci. */
const ENQUETE = !COURRIER && !APRES && params.has('enquete')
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
const VERSION = (['P1', 'P3', 'P5'] as const).find((v) => v === params.get('version')) ?? 'P1'
for (const [nom, f] of [['Andika', andika], ['Playwrite FR Trad', attachee]] as const) {
  const ff = new FontFace(nom, octets(f))
  await ff.load()
  ;(document.fonts as unknown as { add(f: FontFace): void }).add(ff)
}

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
    { id: 'milo', en: [0.85, -3.0], lacet: -0.45 },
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
  HABITANTS.rue.push({ id: 'lili', en: [0.3, -1.15], lacet: 0.1 })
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
// Margot, qui ne fait que passer à la poste (fin du tri) : src/passage-margot.ts.
const TM = await Tableau.monter({ nom: 'Margot', meubles: [], objets: [], personnages: [{ id: 'margot', modele: 'margot', en: [0, 0] }], jeu: 0.002 }, res)
await R.habiller(TM, (c) => PNG['../modele/' + c])
const margot = new PassageMargot(TM.persos.get('margot')!)

// ─── Les décors : montés la première fois qu'on y va, gardés ensuite ─────────────────────────────
interface Gens { b: Personnage; vie: Vivant }
interface Decor { groupe: Group; interieur: boolean; objet(nom: string): ObjetLieu | undefined; poses: Pose[]; gens: Map<string, Gens>; T: Tableau; vie: VieDuVillage
  /** Les farces du lieu, déclarées dans son fichier de décor (« farces » : src/farces.ts) ; vide s'il n'en a pas. */
  farces: Farces }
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
  horlogeDeLaGare?.regler(etatDeLHorloge(APRES), heureDuMoment(etat.moment))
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
  if (APRES && cle === 'rue') DECOR.push({ id: 'pots', objet: 'rue_pots_peinture', en: [0.85, -1.3], lacet: -0.2 })
  if (ENQUETE && cle === 'boulangerie') DECOR.push(...lireDecor((await import('../scene/visites.decor.json')).default))
  // La boulangerie garde sa lettre sur le rebord (la recette de Rosalie).
  const T = await Tableau.monter(ajouterDecor({ ...base, objets: cle === 'boulangerie' ? base.objets : [], personnages: habitants(cle) }, DECOR), res)
  const poses = placerDecor(T, DECOR)
  await R.habiller(T, (c) => PNG['../modele/' + c])
  // Les noms des boîtes, les enseignes, les bras du poteau (fiches).
  ecrire(R.renderer, (id) => T.meubles.get(cle === 'boulangerie' && id === 'facade.boulangerie' ? 'boulangerie' : id))
  ranger(T, g)
  await facades.monter(T, CHEZ, async (f) => R.image(PNG['../modele/objets/' + f]), APRES)
  if (cle === 'place') g.add((coinSouhaits = await monterSouhaits()).groupe, (invention = new InventionDeLaPlace()).groupe)
  const sol = detailsDuSol(cle)            // touffes, fleurettes, cailloux (charte des matières, lot V)
  if (sol) g.add(sol)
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
  if (place && (APRES || faites.includes('auberge'))) {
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
interface Invite { g: Gens; de: Decor; a: Decor; ou: Vector3; lacet: number; obstacles: Personnage['obstacles'] }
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
  R.camera.far = d.interieur ? 40 : ici.lieu === PONTON ? 320 : 150      // du ponton, on voit le large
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
let attentes: { fin: number; tenir: () => void }[] = []
const attendre = (s: number) => new Promise<void>((tenir) => attentes.push({ fin: horloge + s, tenir }))
let partie = 0
class Abandon extends Error {}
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
const sautiller = (points: Vector3[]) => new Promise<void>((tenir) => { trajet = { s: enRoute(surLaTrappe(contourner(sceneCasquette ? points : ecarter(parLesPortillons(points, ici.clotures ?? []), plume, autour()), obstacles())), plume, viePlume, { vole: !decor?.interieur }), t: 0, tenir } })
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
function bulle(qui: string | null, texte = ''): void {
  $('#bulle').hidden = !qui
  if (!qui) return
  $('#qui').textContent = nomDe(qui) + ' : '
  $('#dit').textContent = texte
}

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
/**
 * Une chose à toucher pour un moment des fiches : le moment, l'issue visée (« dessous », « ailleurs ») ou la case
 * (une boîte), et la lettre qu'il faut avoir choisie dans la sacoche (un geste « glisser »).
 */
interface Faire { moment: string; issue?: string; case?: string; lettre?: string }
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
  for (const a of listActions(H, etat, seance.ctx)) {
    // Le soir du prologue, on sort de la poste, et sur la place on ne va plus qu'à l'auberge.
    if (a.type === 'aller' && (!soir || etat.lieu !== 'village.place') && (!ENQUETE || EN_VILLE.includes(a.vers))) vers.add(a.vers)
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
  majGlisser()
  const choix = new Promise<Touchable | null>((r) => (finLecture = r))
  expliquerLaBoite(n, choix)
  const t = await choix
  lue = null
  $('#boite-glisser').hidden = true
  // Une lettre glissée dans la rue : l'image va droit à la boîte et à qui répond (issueMontree), sans repasser par le plan d'avant.
  if (t && !COURRIER && faires.get(t.vers)?.case) lecture.quitter()
  else await lecture.revenir()
  encore(n)
  return t
}
/** Devant la boîte : comment y glisser une lettre, dit la première fois, puis redit si l'enfant hésite devant l'une d'elles. */
function expliquerLaBoite(n: number, choix: Promise<unknown>): void {
  if (COURRIER || motEnMain || !aDonnerIci().length) return
  if (!ditsArrivee.has(DEVANT_LA_BOITE.aChoisir.cle)) voix.libre(direGlisser(n))
  relancer(choix, DELAIS.map((apres) => ({ apres, dire: () => direGlisser(n) })), () => !!voix.parle)
}
/** Comment glisser une lettre, selon que l'enfant en a touché une ou non. */
function direGlisser(n: number): Promise<void> {
  const d = choisie ? DEVANT_LA_BOITE.enMain : DEVANT_LA_BOITE.aChoisir
  ditsArrivee.add(d.cle)
  return suspendre(dire(n, d.qui, d.texte, true))
}
/** La lettre en main (ou le mot doux) glissée dans la boîte lue de près : la boîte touchée, ou le bouton quand il y en a un. */
function glisserIci(): boolean {
  if (!lue || !finLecture) return false
  if (motEnMain) { finir({ vers: `mot:${lue}` }); return true }
  const t = choisie ? (boitesALire(ouverts()), livrer.get(lue)) : undefined
  if (t) finir(t)
  return !!t
}
/** Le bouton « Glisser » : pour le mot doux et le courrier du jour. Pendant la tournée, toucher la boîte suffit (Jérémie, 23/12). */
function majGlisser(): void {
  const t = COURRIER && lue && choisie ? (boitesALire(ouverts()), livrer.get(lue)) : undefined
  $('#boite-glisser').hidden = !t && !motEnMain
  $('#boite-glisser').textContent = motEnMain ? '💌 Glisser le mot' : '✉️ Glisser la lettre'
}
const finir = (t: Touchable | null) => { const f = finLecture; finLecture = null; f?.(t) }
$('#boite-revenir').onclick = () => finir(null)
$('#boite-glisser').onclick = $('#ecrit').onclick = () => { glisserIci() }

// ─── Les jeux annexes d'ici : le mot doux dans la rue, l'album à la poste ─────────────────────────────────────────
/** Un mot doux en main : les boîtes proposent d'y glisser le mot. */
let motEnMain = false
let lacherMot: (() => void) | null = null
/** Mila propose quand les lettres de la rue sont remises (jamais au milieu de la tournée des boîtes). */
const motDouxOuvert = () => etat.lieu === 'village.rue-de-mirabou' && !etat.enCours && !!decor?.gens.has('mila') && !!etat.joues['lettre-du-tilleul'] && !aDonnerIci().length
const albumAPresenter = () => etat.lieu === 'village.poste' && !!decor?.gens.has('barnabe') && annexes.timbres().length > 0 && !annexes.vu(VU_ALBUM)
/** Rosalie propose son goûter quand sa recette est rendue. */
const gouterOuvert = () => etat.lieu === 'village.boulangerie' && !etat.enCours && !!decor?.gens.has('rosalie') && !!etat.joues['remettre.recette']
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
  if (gouterOuvert() && !pris('rosalie')) plus('annexe:boulangerie', 'perso:rosalie')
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
const direAnnexe = (n: number, qui: string, texte: string): Promise<void> => suspendre(dire(n, qui, texte))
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
// ─── La poste : les objets trouvés et les cartes postales (lot JA4) ────────────────────────────────────────────────
/** Pas dans un moment de l'histoire (la question de Barnabé, « Ta tournée est finie ? », peut attendre). */
const jeuxDeLaPoste = () => !COURRIER && etat.lieu === 'village.poste' && (!etat.enCours || waiting(H, etat, seance.ctx)?.pas.t === 'choix')
const PRES_ETAGERE = new Vector3(0.45, 0, 0.3), SEUIL = new Vector3(2.35, 0, 0.03), DEVANT_PORTE = new Vector3(1.18, 0, 0.0)
/** La place de Milo : contre le comptoir, à gauche de la porte vue d'ici. Devant l'étagère, il cachait la porte et prenait le doigt (Jérémie, 22/12). */
/** Où s'arrête celui qui vient chercher son objet : devant Milo, sans le toucher (Hector est grand). */
const A_L_ACCUEIL = new Vector3(1.22, 0, 0.24)
const MILO_ICI = new Vector3(1.0, 0, -0.4), MILO_LACET = -0.45
/** L'étagère de près, au bord droit de l'écran quelle que soit sa forme : l'annonce prend la gauche (debout, le haut). */
function vueEtagere(): number[] {
  const forme = innerWidth / innerHeight, couche = forme > 1
  const haut = Math.max(1, (couche ? 1.95 : 1.08) / forme), large = haut * forme, d = Math.min(1.9, haut / 0.65)
  const z = 1.2 - (couche ? large / 2 - 0.53 : 0), y = couche ? 1.1 : 1.35
  return [MUR_DROIT - 0.1 - d, y + 0.06, z, MUR_DROIT - 0.1, y, z, (360 / Math.PI) * Math.atan(haut / 2 / d)]
}
/** Plume tournée vers la porte et vers Milo, sans nous tourner le dos. */
const VERS_PORTE = 1.0
const VUE_PORTE = [0.2, 1.0, 1.95, 0.95, 0.52, 0.2, 46]
/** Milo tient l'étagère quand toute la rue a eu ses lettres, jusqu'au soir (la casquette de Barnabé est à eux deux). */
async function installerMilo(): Promise<void> {
  if (COURRIER || etat.lieu !== 'village.poste' || !decor || !lettresDeLaRue() || etat.joues['fin-du-prologue'] || invites.has('milo')) return
  // S'il a encore à se présenter, il n'est pas déjà là : on le voit arriver (miloArrive).
  if (!etat.enCours && peutProposer(TROUVES)) return
  inviter('milo', await decorDe('village.rue-de-mirabou'), decor, MILO_ICI, MILO_LACET)
}
/** Milo pousse la porte et vient à sa place, sous nos yeux, avant de parler. */
async function miloArrive(n: number): Promise<void> {
  const rue = await decorDe('village.rue-de-mirabou')
  encore(n)
  if (!inviter('milo', rue, decor!, SEUIL, -Math.PI / 2)) return
  rhabiller()
  noter('Milo arrive à la poste')
  lacet = VERS_PORTE
  void cam.aller(VUE_PORTE, 1.1)
  await suspendre(attendre(0.7))
  encore(n)
  await suspendre(faireMarcher('milo', [DEVANT_PORTE, MILO_ICI], MILO_LACET))
  encore(n)
}
async function miloRentre(): Promise<void> {
  if (!invites.has('milo')) return
  await faireMarcher('milo', [DEVANT_PORTE, SEUIL], Math.PI / 2)
  rentrer('milo')
}
/** Ce que chacun a retrouvé, mis (ou ôté : tout est reperdu), où qu'il soit. */
const rhabiller = () => { for (const d of decors.values()) habillerTrouvailles([...d.gens.values()].map((g) => g.b)) }
async function jouerLesTrouves(n: number): Promise<void> {
  const e = etagere!, d = decor!
  $('#fin-tournee').hidden = true          // la question de Barnabé attend ; elle revient après
  let porte: Group | null = null           // l'objet entre Plume et son propriétaire
  if (!invites.has('milo')) await miloArrive(n)
  const fait = await suspendre(jouerObjetsTrouves({
    dire: Object.assign((qui: string, texte: string) => direAnnexe(n, qui, texte), { couper: () => voix.couper() }),
    taire: () => voix.couper(),
    lireEnsemble: (texte) => { voix.couper(); void voix.dire('plume', texte, { lireEnsemble: true }) },
    approcher: async () => {
      void cam.aller(VUE_PORTE, 1.4)
      await suspendre(sautiller(jalonner([plume.racine.position.clone().setY(0), PRES_ETAGERE], 0.36)))
      lacet = VERS_PORTE
    },
    ranger: (la) => { e.ranger(la); rhabiller() },
    voirEtagere: async () => { lacet = Math.PI / 2; await suspendre(cam.aller(vueEtagere(), 1.1, { brute: true })) },
    toucher: (la) => { const t = toucherZones(la.map((o) => `trouves#${o}`)); return { choix: t.choix.then((v) => v && v.slice(8)), annuler: t.annuler } },
    secouer: (o) => { const x = e.objets.get(o)!; void volants.animer(0.5, (u) => (x.rotation.z = 0.28 * Math.sin(u * Math.PI * 5) * (1 - u))) },
    appeler: async (qui, o) => {
      const x = e.objets.get(o)!
      porte = objetTrouve(o)
      x.getWorldPosition(porte.position)
      x.getWorldQuaternion(porte.quaternion)
      x.visible = false
      R.monde.add(porte)
      const vol = volants.voler(porte, devantDe('plume'), 0.9, 0.12)
      void cam.aller(VUE_PORTE, 1.1)
      if (qui !== 'milo') {
        inviter(qui, await decorDe('village.rue-de-mirabou'), d, SEUIL, -Math.PI / 2)
        rhabiller()
        await suspendre(faireMarcher(qui, [DEVANT_PORTE, A_L_ACCUEIL], -0.9))
      }
      await suspendre(vol)
      lacet = qui === 'milo' ? VERS_PORTE : Math.atan2(A_L_ACCUEIL.x - PRES_ETAGERE.x, A_L_ACCUEIL.z - PRES_ETAGERE.z) - 0.4
    },
    remettre: async (qui) => {
      await suspendre(volants.voler(porte!, devantDe(qui), 0.7, 0.2))
      porte!.removeFromParent()
      porte = null
      rhabiller()
      humeurs.set(qui, { content: 1 })
      seRejouir(qui)
    },
    raccompagner: async (qui) => {
      if (qui === 'milo') return
      await suspendre(faireMarcher(qui, [DEVANT_PORTE, SEUIL], Math.PI / 2))
      rentrer(qui)
    },
  }))
  encore(n)
  noter(fait ? 'les objets sont rendus' : 'les objets trouvés : une autre fois')
  await revenirEnVue(n)
}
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
const VUE_MUR = [0.35, 1.25, 1.5, -1.6, 1.1, 0.55, 44]
async function jouerLesCartes(n: number, quoi: string): Promise<void> {
  const d = decor!, m = mur!
  $('#fin-tournee').hidden = true
  const h: HoteCarte = {
    dire: Object.assign((qui: string, texte: string) => direAnnexe(n, qui, texte), { couper: () => voix.couper() }),
    taire: () => voix.couper(),
    lireEnsemble: (texte) => { voix.couper(); void voix.dire('plume', texte, { lireEnsemble: true }) },
    approcher: async () => { lacet = Math.atan2(-0.9, 1.2) },
    poster: async (c) => {
      const o = carteObjet(c.image), casier = d.T.meubles.get('casier')!.racine.getWorldPosition(new Vector3()).setY(0.85)
      o.position.copy(devantDe('plume'))
      R.monde.add(o)
      await suspendre(volants.voler(o, casier, 1.1, 0.25, 0.45))
      o.removeFromParent()
    },
    accrocher: async (c) => {
      m.ranger(cartes())
      const pose = m.objetDe(cartes(), c.recu)!, o = c.recu ? reponseObjet(c.a) : carteObjet(c.image)
      pose.visible = false
      void cam.aller(VUE_MUR, 1.2)
      o.position.copy(devantDe(c.recu ? 'plume' : 'barnabe'))
      o.rotation.y = Math.PI / 2
      R.monde.add(o)
      await suspendre(volants.voler(o, pose.getWorldPosition(new Vector3()), 1.3, 0.12))
      o.removeFromParent()
      pose.visible = true
      while (voix.parle) { await attendre(0.1); encore(n) }
      await attendre(0.6)
    },
  }
  if (quoi === 'mes-cartes') { await relireLeMur(h); return encore(n) }
  if (quoi === 'reponse') { reponseLa = false; await suspendre(lireLaReponse(h)); noter('la réponse est lue') } else noter((await suspendre(jouerCartePostale(h))) ? 'la carte est partie' : 'la carte postale : une autre fois')
  encore(n)
  await revenirEnVue(n)
}
// ─── La vieille machine du bout du quai et l'atelier du phare (le passage de Boulon) ─────────────────────────────
const VERS_MACHINE = params.has('machine')
let machinePresentee = false
/** Elle se présente d'elle-même une seule fois, quand il n'y a plus rien à faire ici pour la tournée. */
const machineAPresenter = () => !params.has('annexe') && etat.lieu === 'port.bout-du-quai' && !etat.enCours && !machinePresentee &&
  (VERS_MACHINE || (!SANS_ANNEXES && !!etat.joues['lettre-du-filet'] && !aDonnerIci().length && !annexes.vu('passage.machine')))
let coin: Coin | null = null
let ecritDuCoin: Mesh | null = null
/** Ce que la page prête au passage d'une mascotte (src/passage-jeu.ts) : l'horloge de Rubis, la machine de Boulon. */
const pagePassage = (n: number): PageJeu => ({
  dire: async (x, geste) => { if (geste) void decor?.gens.get(x.qui)?.vie.jouer(geste); await dire(n, x.qui, x.texte) },
  toucher: async (t) => {
    nav.montrer({ ...ici, touchables: t }, new Set(t.map((x) => x.vers)), objetIci)
    ouvertsVus = t.map((x) => x.vers)
    pret = true
    const x = await new Promise<Touchable>((f) => (touche = f))
    encore(n)
    nav.cacher()
    return x
  },
  fermer: () => { nav.cacher(); pret = false; touche = null },
  occupee: () => !!voix.parle || !$('#lecture-pres').hidden,
  pause: (oui) => { pret = !oui },
  noter,
})
const pageMachine = (n: number): PageMachine => {
  const versLe = (r?: Vector3) => { if (r) lacet = Math.atan2(r.x - plume.racine.position.x, r.z - plume.racine.position.z) }
  return {
    ...pagePassage(n),
    machine: machine!,
    dire: async (r, geste) => { if (geste) void (r.qui === 'plume' ? viePlume : decor?.gens.get(r.qui)?.vie)?.jouer(geste); await direAnnexe(n, r.qui, r.texte) },
    aller: async (points, r) => { await suspendre(sautiller([plume.racine.position.clone().setY(0), ...points]).then(() => encore(n))); versLe(r) },
    vue: (v, duree = 1.4) => cam.aller(v, duree, { brute: true }),
    attendre: (s) => suspendre(attendre(s).then(() => encore(n))),
    lire: async (o, texte, style) => {
      const [ensemble, lu] = [$('#passage-ensemble'), $('#passage-lu')]
      const montrer = (oui: boolean) => { ensemble.hidden = lu.hidden = !oui; $('#boite-revenir').hidden = oui }
      montrer(true)
      $('#ecrit').hidden = false
      await lecture.approcher(o, 'pres', texte, style)
      ensemble.onclick = () => { voix.couper(); void voix.dire('plume', texte, { lireEnsemble: true }) }
      await new Promise<void>((f) => (lu.onclick = () => f()))
      voix.couper()
      noter("l'enfant a lu")
      await suspendre(lecture.revenir().then(() => encore(n)))
      montrer(false)
    },
    entrer: async (c, texte) => {
      await suspendre(fondu(1).then(() => encore(n)))
      ecritDuCoin ??= ecrireSur(R.renderer, c.ecrit, 'mots', texte, c.style, 3)
      for (const x of decors.values()) x.groupe.visible = false
      coin = c
      R.monde.add(c.groupe)
      c.groupe.visible = true
      decor = { ...decor!, groupe: c.groupe, interieur: !c.dehors, objet: (nom) => c.objets[nom], poses: [], gens: new Map(), vie: monterVie([]), farces: monterFarces(() => undefined, c.groupe, []) }
      ici = { lieu: 'coin', titre: '', vue: c.vues.large, angle: c.vues.large[6], plume: [c.places.entree.x, c.places.entree.z, 0], touchables: [] }
      document.body.classList.add('en-boutique')
      ambiance(decor, ici)
      cam.poser(ici.vue)
      poserPlume(c.places.entree, 0)
      await suspendre(fondu(0).then(() => encore(n)))
    },
    sortir: async () => {
      await suspendre(fondu(1).then(() => encore(n)))
      coin!.groupe.visible = false
      coin = null
      document.body.classList.remove('en-boutique')
      await suspendre(arriver(n, etat.lieu, null))
      majDecor()
    },
    geste: (nom) => void viePlume.jouer(nom),
    son: (nom) => { if (!params.has('muet')) jouerSon(nom) },
    mains: () => plume.racine.localToWorld(new Vector3(0, plume.fiche.taille * 0.45, plume.fiche.taille * 0.4)),
    direPanneau: Object.assign((qui: string, texte: string) => direAnnexe(n, qui, texte), { couper: () => voix.couper() }),
    tendre: (u) => viePlume.tenir('montrerL', u, 0.4),
    main: () => plume.versMonde(plume.paume('L').centre),
    descendre: async (y, duree) => {
      const de = plume.racine.position.y
      for (let t0 = horloge; horloge - t0 < duree;) { await suspendre(attendre(0).then(() => encore(n))); plume.racine.position.y = de + (y - de) * Math.min(1, (horloge - t0) / duree) }
    },
  }
}
async function devantLaMachine(n: number): Promise<void> {
  machinePresentee = true
  annexes.voir('passage.machine')
  await suspendre(laVieilleMachine(pageMachine(n), VERSION === 'P5'))
  encore(n)
  await revenirEnVue(n)
}
// ─── L'horloge à oiseau de la poste : le passage de Rubis ──────────────────────────────────────────────────────────
const VUE_HORLOGE = [1.2, 1.3, 0.9, -0.15, 1.0, -1.0, 56], DEVANT_HORLOGE = new Vector3(0.38, 0, -0.62)
/** On en parle une fois par partie, à la fin du tri, juste avant que Margot arrive (`temps`) ; ensuite, on touche l'horloge quand on veut. */
const horlogeAPresenter = () => etat.lieu === 'village.poste' && !!decor?.gens.has('barnabe') && !ditsArrivee.has('passage.horloge')
/** Margot met une seconde et demie à entrer : elle part quand il reste ce temps à dire, et parle aussitôt après. */
const SUR_LES_DERNIERS_MOTS = 1.2
/** `coupee` : quelqu'un arrive sur les derniers mots (Margot). On rend la main pendant la dernière réplique, sans revenir
 *  au plan large ; ce qui est rendu est tenu quand elle est finie. */
async function lHorloge(n: number, coupee = false): Promise<{ dite: Promise<void> }> {
  const premiere = !ditsArrivee.has('passage.horloge'), d = decor!, T = HORLOGE, dis = (x: { qui: string; texte: string }) => dire(n, x.qui, x.texte)
  let dite: Promise<void> = Promise.resolve()
  const finir = async (x: { qui: string; texte: string }): Promise<void> => {
    if (!coupee) return dis(x)
    let fini = false
    dite = suspendre(dis(x)).then(() => { fini = true })
    do { await attendre(0.05); encore(n) } while (!fini && !(voix.ligne?.texte === x.texte && voix.reste < SUR_LES_DERNIERS_MOTS))
  }
  ditsArrivee.add('passage.horloge')
  const vers = d.T.meubles.get('coucou')!.racine.getWorldPosition(new Vector3())
  void cam.aller(VUE_HORLOGE, 1.4)
  await sautiller(jalonner([plume.racine.position.clone().setY(0), DEVANT_HORLOGE], 0.36))
  encore(n)
  lacet = Math.atan2(vers.x - DEVANT_HORLOGE.x, vers.z - DEVANT_HORLOGE.z) + 0.85      // de profil pour nous, les yeux vers l'oiseau
  d.farces.jouer('coucou')                                  // l'oiseau sort, sans un chant
  if (!saitOuvrir('horloge')) {
    if (premiere) await dis(T.vu)
    await finir(T.attend)
    noter('l’horloge reste muette')
  } else if (aLeSouvenir()) {
    await chanterADeux(n)
    await finir(T.encore)
  } else {
    if (premiere) await dis(T.vu)
    await dis(T.demande)
    const oui = await veutOuvrir(pagePassage(n), { objets: ['coucou'], faire: 'Chanter ma chanson', continuer: 'Plus tard', relance: T.relance })
    encore(n)
    if (oui) await laChambre(n)
    else { noter('l’horloge : plus tard'); await finir(T.plusTard) }
  }
  if (!coupee) await revenirEnVue(n)
  return { dite }
}
/** Rubis chante, l'oiseau sort et répond. */
async function chanterADeux(n: number): Promise<void> {
  const c = chambre!
  regardChant = c.porte()
  chante = horloge
  if (!params.has('muet')) jouerSon('chanson')
  void viePlume.jouer('balancer')
  c.chanter(tete(plume), c.porte(), 2.8)
  await attendre(2.9)
  encore(n)
  chante = null
  decor!.farces.jouer('coucou')
  if (!params.has('muet')) jouerSon('chanson')
  c.chanter(c.porte(), tete(plume), 2.8)
}
/** Quand Rubis chante (l'horloge du début) : son bec bouge, il regarde l'oiseau. */
let chante: number | null = null, regardChant: Vector3 | null = null
async function laChambre(n: number): Promise<void> {
  const c = chambre!, T = HORLOGE, dis = (x: { qui: string; texte: string }) => dire(n, x.qui, x.texte)
  await dis(T.pret)
  await chanterADeux(n)
  void decor!.gens.get('barnabe')?.vie.jouer('joie', 0.5)
  await dis(T.repond)
  await attendre(0.9)                                        // l'oiseau rentre chez lui
  encore(n)
  noter('la petite porte de l’horloge s’ouvre')
  c.ouvrir(true)
  if (!params.has('muet')) jouerSon('grince')
  cam.figee = true
  try {
    await attendre(0.5)
    const chezLui = () => cam.aller(c.vue, 1.6, { brute: true })
    void chezLui()
    await dis(T.porte)
    await dis(T.mots)
    const lire = async () => {
      $('#ecrit').textContent = MOTS_HORLOGE
      $('#ecrit').hidden = false
      const boite = $('#lecture-pres'), boutons = boite.querySelector<HTMLElement>('.boutons')!
      boite.className = 'lecture-pres papier imprimerie'
      boutons.style.display = 'none'
      boite.hidden = false
      try {
        while ((await montrerBoutons([{ id: 'ensemble', texte: 'Lire avec Plume' }, { id: 'lu', texte: 'J’ai lu' }])) === 'ensemble') { voix.couper(); void voix.dire('plume', MOTS_HORLOGE, { lireEnsemble: true }) }
        voix.couper()
        encore(n)
        noter('l’enfant a lu les mots de l’horloge')
      } finally { boite.hidden = true; boutons.style.display = '' }
    }
    await lire()
    await dis(T.consigne)
    await choisirEnLisant(pagePassage(n), { objets: c.cles.map((id) => ({ id, objet: `cle.${id}#tout` })), bon: BONNE_CLE, lire, relis: T.relis, relance: T.relanceCles, bouton: '📜 Les mots' })
    encore(n)
    if (!params.has('muet')) jouerSon('scintille')
    void cam.aller(VUE_HORLOGE, 1.1)
    c.donner(BONNE_CLE, tete(plume).setY(plume.racine.position.y + 0.5).add(new Vector3(0, 0, 0.1)))
    await attendre(1.5)
    encore(n)
    void viePlume.jouer('joie')
    await dis(T.trouve)
    await gagnerSouvenir(Object.assign((qui: string, texte: string) => direAnnexe(n, qui, texte), { couper: () => voix.couper() }))
    encore(n)
    noter('le souvenir est rapporté')
  } finally { cam.figee = false; c.ouvrir(false); regardChant = null }
}
// ─── Le petit théâtre, sur la place ──────────────────────────────────────────────────────────────────────────────
let theatre: Theatre | null = null
const lettresDeLaRue = () => ['l1', 'l2', 'l3', 'l4', 'l5'].every((l) => etat.joues[`livrer.${l}`])
const theatreOuvert = () => etat.lieu === 'village.place' && !etat.enCours && !auMatin && !auDodo() && !!theatre && !!decor?.gens.has('hector')
const THEATRE_DEDANS = 'village.theatre'
let affiches: AffichesDehors | null = null
/** En arrivant quelque part : quand la rue a eu ses lettres, la troupe vient de la rue attendre devant son théâtre (les mêmes
 *  habitants, pas des copies), ou dans sa salle si l'on y entre ; ailleurs, chacun est rentré chez soi. De la boulangerie on voit la
 *  place et son théâtre : la troupe y reste (Jérémie, 23/12 : « le héron a bougé »). */
async function dresserTheatre(lieu: string, d: Decor): Promise<void> {
  theatre?.congedier()
  const place = decors.get('place'), rue = decors.get('rue'), salle = decors.get('theatre')
  for (const x of [place, salle]) if (x) for (const id of ['hector', 'lucien', 'mila', 'milo', 'margot']) x.gens.delete(id)
  const maison = place?.T.meubles.get('facade.theatre'), derniere = cahier().pieces.at(-1) ?? null
  if (maison) {
    if (!affiches) {
      const ou = (nom: string) => maison.fiche.accroches!.find((a) => a.nom === nom)!.centre
      affiches = affichesDehors(ou('affiche'), ou('affiche.2'))
      maison.racine.add(affiches.groupe)
    }
    affiches.afficher(derniere)
  }
  if (!place || !lettresDeLaRue() || ![PLACE, BOULANGERIE, THEATRE_DEDANS].includes(lieu)) return
  if (!theatre) place.groupe.add((theatre = new Theatre()).devant)
  if (lieu === THEATRE_DEDANS) theatre.monter(R.renderer, d.groupe)
  theatre.afficher(derniere)
  if (auMatin || auDodo() || !rue) return
  theatre.accueillir(new Map(['hector', 'lucien', 'mila', 'milo'].flatMap((id) => { const g = rue.gens.get(id); return g ? [[id, g] as const] : [] })), lieu === THEATRE_DEDANS)
  for (const [id, g] of theatre.visibles()) (lieu === BOULANGERIE ? place : d).gens.set(id, g)
}
/** La lumière du théâtre, posée sur l'image (l'éclair, la nuit). */
const lumiere = document.createElement('div')
lumiere.className = 'lumiere-theatre'
document.body.append(lumiere)
const passer = document.createElement('button')
passer.className = 'theatre-passer'
passer.textContent = 'Passer ⏭'
passer.hidden = true
passer.onclick = () => { voix.couper(); theatre?.abreger() }
document.body.append(passer)

async function jouerAuTheatre(n: number): Promise<void> {
  const reussi = await jouerTheatre({
    dire: Object.assign((qui: string, texte: string) => direAnnexe(n, qui, texte), { couper: () => voix.couper() }),
    taire: () => voix.couper(),
    approcher: () => suspendre(approcherTheatre(n)),
    entrer: () => suspendre(entrerAuTheatre(n)),
    lireEnsemble: (texte) => { voix.couper(); void voix.dire('plume', texte, { lireEnsemble: true }) },
    jouer: (p) => suspendre(representer(n, p)),
  })
  encore(n)
  noter(reussi ? 'la pièce est jouée' : 'le théâtre : une autre fois')
  if (ici.lieu === THEATRE_DEDANS) {
    await fondu(1)
    encore(n)
    await arriver(n, etat.lieu, null)
    majDecor()
    return
  }
  // Devant la porte, l'angle est ouvert ; il se referme en revenant au plan large.
  await suspendre(cam.aller([...ici.vue, ici.fov ?? 32], 1.1).then(() => encore(n)))
  ambiance(decor!, ici)
  cam.poser(ici.vue)
  await revenirEnVue(n, ...DETOUR.toReversed())
}
/** Plume rejoint Hector devant le théâtre ; on voit la porte ouverte, les affiches, et Lucien qui dort. */
async function approcherTheatre(n: number): Promise<void> {
  cam.ouvrir(R.camera.fov)
  void cam.aller(VUE_PORTE_THEATRE, 1.6)
  await sautiller(jalonner([plume.racine.position.clone().setY(0), ...DETOUR.map(([x, z]) => new Vector3(x, 0, z)), new Vector3(PRES_PORTE[0], 0, PRES_PORTE[1])], 0.45))
  encore(n)
  lacet = PRES_PORTE[2]
}
/** On entre : Plume passe la porte, le noir, puis la salle, son rideau fermé ; Hector et Lucien y sont déjà. */
async function entrerAuTheatre(n: number): Promise<void> {
  void sautiller(jalonner([plume.racine.position.clone().setY(0), ...ENTRER.map(([x, z]) => new Vector3(x, 0, z))], 0.4))
  await attendre(Math.min(trajet!.s.duree, 2))
  encore(n)
  await fondu(1)
  encore(n)
  trajet = null
  if (decor) decor.groupe.visible = false          // dans le noir, le temps de monter la salle
  await arriver(n, THEATRE_DEDANS, null)
}
/** La représentation : le noir se fait, chacun prend sa place, la pièce se joue, le noir, et la place comme avant. */
async function representer(n: number, p: Histoire): Promise<void> {
  const d = decor!, th = theatre!
  const pause = (s: number) => suspendre(attendre(s).then(() => encore(n)))
  await fondu(1)
  encore(n)
  margot.effacer()
  th.installer(p, margot)
  for (const [id, g] of th.visibles()) d.gens.set(id, g)
  poserPlume(new Vector3(PLACE_PLUME[0], 0, PLACE_PLUME[1]), PLACE_PLUME[2])
  // Une salle de spectacle : l'angle s'ouvre sur un écran étroit, on ne recule pas dans les bancs.
  cam.ouvrir(VUE_SCENE[6])
  cam.poser(VUE_SCENE)
  await fondu(0)
  encore(n)
  passer.hidden = false
  noter(`on joue : ${p.hero}, ${p.ou}, ${p.probleme}, ${p.fin}`)
  await th.jouer(p, {
    dire: (qui, texte) => direAnnexe(n, qui, texte),
    attendre: pause,
    lumiere: (couleur, force, duree) => { lumiere.style.transitionDuration = `${duree / VITE}s`; if (force) lumiere.style.backgroundColor = couleur; lumiere.style.opacity = String(force) },
  })
  encore(n)
  passer.hidden = true
  bulle(null)
  await fondu(1)
  encore(n)
  th.finir(p)
  for (const id of ['margot', 'mila', 'milo']) d.gens.delete(id)
  margot.effacer()
  poserPlume(new Vector3(ici.plume[0], 0, ici.plume[1]), ici.plume[2])
  cam.ouvrir(ici.angle ?? null)
  cam.poser(ici.vue)
  await fondu(0)
  encore(n)
}

// Le goûter, l'ardoise, offrir (lot JA1) : ce que la page prête à ces jeux.
const pngDe = (c: string) => PNG['../modele/' + c]
let gourmandises: Promise<(nom: string) => Group> | null = null
let plats: Promise<(nom: string) => Group> | null = null
const lesGourmandises = () => (gourmandises ??= chargerObjets(R, res, pngDe, LISTE.map((q) => `gourmandise_${q}`)))
const lesPlats = () => (plats ??= chargerObjets(R, res, pngDe, [...Object.keys(BASES), ...Object.keys(GARNIS), 'sauce'].map((x) => `plat_${x}`)))
const corpsDe = (id: string) => (id === 'plume' ? plume : decor?.gens.get(id)?.b)
/** Devant quelqu'un, à hauteur de bec. */
function devantDe(id: string): Vector3 {
  const b = corpsDe(id)!, l = id === 'plume' ? lacet : b.racine.rotation.y, t = tete(b)
  return new Vector3(t.x + Math.sin(l) * 0.3, t.y - 0.12, t.z + Math.cos(l) * 0.3)
}
const seRejouir = (id: string) => void (id === 'plume' ? viePlume : decor?.gens.get(id)?.vie)?.jouer('joie')
const boutonPanier = $<HTMLButtonElement>('#panier')
if (!COURRIER) boutonCarnet(() => { if (!pret || !touche || aLu) return; const f = touche; touche = null; pret = false; f({ vers: LIRE_LE_CARNET }) })
function majPanier(): void {
  const k = panier().length
  boutonPanier.hidden = !k
  boutonPanier.textContent = `🧺 Mon panier : ${k}`
}
boutonPanier.onclick = () => { if (!panneauOuvert()) void ouvrirCarnet() }

async function jouerLeGouter(n: number): Promise<void> {
  const fait = await suspendre(jouerGouter({
    dire: Object.assign((qui: string, texte: string) => direAnnexe(n, qui, texte), { couper: () => voix.couper() }),
    taire: () => voix.couper(),
    approcher: () => suspendre(approcherDe(n, 'rosalie', 0.8)),
    lireEnsemble: (texte) => { voix.couper(); void voix.dire('plume', texte, { lireEnsemble: true }) },
    entrer: (clients) => suspendre(entrerBoutique(n, clients)),
    panierChange: majPanier,
  }))
  encore(n)
  noter(fait ? 'le goûter est servi' : 'le goûter : une autre fois')
  if (ici.lieu === 'village.dedans') await quitterBoutique(n)
  else await revenirEnVue(n)
}
let garnie = false
async function entrerBoutique(n: number, clients: string[]): Promise<Boutique> {
  await fondu(1)
  encore(n)
  if (decor) decor.groupe.visible = false          // dans le noir, le temps de monter les autres
  const d = await decorDe('village.dedans'), rue = await decorDe('village.rue-de-mirabou'), dehors = await decorDe('village.boulangerie'), neuf = await lesGourmandises()
  encore(n)
  const o = d.T.meubles.get('dedans')!
  if (!garnie) { garnie = true; garnir(R.renderer, o.racine, o.fiche, neuf) }
  // Ceux qui attendaient sur la place, vus de la boulangerie, sont d'abord rendus à la rue : ils peuvent être clients.
  rentrer()
  theatre?.congedier()
  const placer = (id: string, de: Decor, nom: string) => { const p = o.fiche.places![nom]; return inviter(id, de, d, new Vector3(p.en[0], p.y ?? 0, p.en[1]), p.lacet) }
  placer('rosalie', dehors, 'rosalie')
  clients.forEach((c, i) => placer(c, rue, ['client', 'attend1', 'attend2'][i]))
  document.body.classList.add('en-boutique')
  await arriver(n, 'village.dedans', null)
  return ouvrirBoutique({
    fiche: o.fiche, racine: o.racine, neuf, volants, devant: devantDe,
    toucher: toucherZones,
    marcher: (qui, points, l) => suspendre(faireMarcher(qui, points, l)),
    joie: seRejouir,
    partir: (qui) => { const b = corpsDe(qui); if (b) b.racine.visible = false },
    sortir: () => suspendre(quitterBoutique(n)),
  }, clients)
}
async function quitterBoutique(n: number): Promise<void> {
  await fondu(1)
  encore(n)
  document.body.classList.remove('en-boutique')
  await arriver(n, etat.lieu, null)
  majDecor()
}

// ─── Sur le chemin du moulin : le jardin des mots, le bateau de papier (jeux annexes 6 et 23) ──────────────────────────
const parole = (n: number) => Object.assign((qui: string, texte: string) => direAnnexe(n, qui, texte), { couper: () => voix.couper() })
async function auJardin(n: number, venue: 'invite' | 'seul' | 'bateau'): Promise<void> {
  if (venue === 'seul') { void allerVers(n, { vers: '', objets: ['pancarte'] }, 0.5).catch(() => {}); await attendre(1.4); encore(n) }
  const fait = await suspendre(jouerJardin({
    dire: parole(n), taire: () => voix.couper(), jour: etat.jour,
    approcher: () => suspendre(versLeCapitaine(n)),
    entrer: (plantes, jour) => suspendre(entrerJardin(n, plantes, jour)),
  }, venue))
  encore(n)
  noter(fait ? 'le jardin des mots : à bientôt' : 'le jardin des mots : une autre fois')
  if (ici.lieu === JARDIN) await quitterBoutique(n)
  else await revenirEnVue(n)
}
/** Au bout du quai, on se rapproche du banc : Plume est déjà à côté. */
async function versLeCapitaine(n: number): Promise<void> {
  const v = tete(decor!.gens.get('capitaine')!.b)
  lacet = Math.atan2(v.x - plume.racine.position.x, v.z - plume.racine.position.z)
  await cam.aller([v.x + 0.95, v.y + 0.45, v.z + 2.95, v.x + 0.5, v.y - 0.12, v.z + 0.1], 1.4)
}
async function entrerJardin(n: number, plantes: Plante[], jour: number): Promise<LieuJardin> {
  await fondu(1)
  encore(n)
  if (decor) decor.groupe.visible = false          // dans le noir, le temps de monter le jardin
  const quai = await decorDe('port.bout-du-quai'), d = await decorDe(JARDIN), J = jardin!
  encore(n)
  // Le Capitaine vient avec nous, assis sur un banc tout pareil au sien.
  const banc = (x: Decor) => { const o = x.T.meubles.get('banc-capitaine')!.racine; o.updateMatrix(); return o }
  const la = quai.gens.get('capitaine')?.b.racine, de = banc(quai), a = banc(d)
  if (la) inviter('capitaine', quai, d, la.position.clone().applyMatrix4(de.matrix.clone().invert()).applyMatrix4(a.matrix), la.rotation.y - de.rotation.y + a.rotation.y)
  PLACES.forEach((_, i) => { const p = plantes.find((x) => x.place === i); J.planter(i, p?.mot ?? null, p ? taillePlante(p, jour) : 1) })
  document.body.classList.add('en-boutique')
  await arriver(n, JARDIN, null)
  noter(`le jardin : ${plantes.map((p) => `${p.place} ${p.mot} ${taillePlante(p, jour).toFixed(2)}`).join(', ') || 'la terre nue'}`)

  // Deux allées : devant le premier rang, et entre les deux ; on passe de l'une à l'autre par la gauche.
  // Le long du premier rang, on s'écarte d'abord : les ailes ouvertes passaient dans les grandes plantes.
  const ALLEE = [1.35, -0.68], LARGE = 1.45, COIN = -1.72, V = (x: number, z: number) => new Vector3(x, 0, z)
  const rang = (z: number) => (z < 0 ? 1 : 0)
  const aller = async (x: number, z: number, vers: Vector3) => {
    const p = plume.racine.position, r0 = rang(p.z), r1 = rang(z)
    const pts = [p.clone().setY(0), ...(r0 !== r1 ? [V(COIN, ALLEE[r0]), V(COIN, ALLEE[r1])] : r0 === 0 && Math.abs(p.x - x) > 0.6 ? [V(p.x, LARGE), V(x, LARGE)] : []), V(x, z)]
    if (pts[0].distanceTo(pts.at(-1)!) > 0.12) await sautiller(jalonner(pts, 0.42))
    encore(n)
    lacet = Math.atan2(vers.x - x, vers.z - z)
  }
  const centre = (i: number) => new Vector3(PLACES[i][0], auSol(i), PLACES[i][1])
  const voir = (i: number) => { const c = centre(i), haut = c.y > 0; return cam.aller(haut ? [c.x + 0.2, 2.9, c.z + 2.75, c.x - 0.2, 0.55, c.z] : [c.x + 0.45, 1.15, c.z + 3.25, c.x - 0.1, 0.5, c.z], 1.2) }
  // À gauche de la plante : on voit les deux, et l'étiquette (à droite).
  const devantLa = (i: number) => { const c = centre(i); return aller(c.x - 0.86, c.y ? ALLEE[1] : 0.84, c) }
  const revenirEnPlace = () => { void cam.aller(ici.vue, 1.1); return aller(ici.plume[0], ici.plume[1], new Vector3(ici.vue[0], 0, ici.vue[2])) }
  const grandir = (o: Object3D, a: number, b: number, duree: number) => volants.animer(duree, (u) => { const k = u < 1 ? 1 - Math.pow(1 - u, 3) * Math.cos(u * 8) : 1; o.scale.setScalar(Math.max(0.01, a + (b - a) * k)) })
  const bruitDe = (x: Parameters<typeof jouerSon>[0]) => { if (!params.has('muet')) jouerSon(x) }
  const lieu: LieuJardin = {
    choisir: (boutons, touches, relance) => suspendre((async () => {
      const choix = new Promise<string>((rendre) => {
        if (touches.length) {
          nav.montrer({ ...ici, touchables: touches.map((z) => ({ vers: z, objets: [z] })) }, new Set(touches), objetIci)
          // Un instant avant de répondre : au doigt, le « clic » qui suit le toucher tomberait sur le panneau qui s'ouvre là.
          touche = (t) => { touche = null; setTimeout(() => rendre(t.vers), 350) }
          pret = true
        }
        void montrerBoutons(boutons).then((id) => { if (id) rendre(id) })
      })
      relancer(choix, [{ apres: DELAIS[0], dire: () => direAnnexe(n, relance.qui, relance.texte) }], () => !!voix.parle)
      const r = await choix
      encore(n)
      pret = false
      touche = null
      nav.cacher()
      cacherBoutons()
      noter(`au jardin : ${r}`)
      return r
    })()),
    regarder: (i) => suspendre((async () => { if (i === null) void revenirEnPlace().catch(() => {}); else { void devantLa(i).catch(() => {}); await voir(i) } encore(n) })()),
    semer: (p, k) => suspendre((async () => {
      J.planter(p.place, null)
      void voir(p.place)
      await devantLa(p.place)
      const c = centre(p.place), graine = new Mesh(new SphereGeometry(0.045, 10, 8).scale(1, 1.3, 1), new MeshStandardMaterial({ color: '#8A5A2E', roughness: 0.6 }))
      graine.position.copy(devantDe('plume'))
      R.monde.add(graine)
      await volants.voler(graine, c.clone().setY(c.y + 0.09), 0.7, 0.35)
      graine.removeFromParent()
      bruitDe('ploc')
      await attendre(0.35)
      encore(n)
      bruitDe('scintille')
      const o = J.planter(p.place, p.mot, 0.01)!
      noter(`il pousse : ${p.mot} (place ${p.place})`)
      await grandir(o, 0.01, k, 1.5)
      encore(n)
      lacet = 0.5
      void viePlume.jouer('joie')
    })()),
    arroser: (p, de0, a0) => suspendre((async () => {
      await devantLa(p.place)
      const c = centre(p.place), o = J.planter(p.place, p.mot, de0)!, w = d.objet('arrosoir')!.racine, chez = w.position.clone(), l0 = w.rotation.y
      const haut = new Vector3(c.x - 0.42, c.y + 0.3 + de0 * 0.9, c.z + 0.2)
      await volants.voler(w, haut, 0.9, 0.35)
      encore(n)
      const gouttes = Array.from({ length: 16 }, () => { const m = new Mesh(new SphereGeometry(0.02, 6, 5).scale(1, 1.6, 1), new MeshStandardMaterial({ color: '#8CC0D3', roughness: 0.2 })); m.visible = false; R.monde.add(m); return m })
      bruitDe('pschit')
      const pousse = attendre(0.7).then(() => grandir(o, de0, a0, 1.2))
      await volants.animer(2.1, (u) => {
        w.rotation.set(0, INCLINE.lacet, -INCLINE.penche * Math.min(1, u * 5, (1 - u) * 6), 'YXZ')
        gouttes.forEach((m, i) => {
          const v = (u * 5 + i / gouttes.length) % 1
          m.visible = u > 0.12 && u < 0.86
          m.position.set(haut.x + 0.26 + 0.22 * v + 0.05 * Math.sin(i * 2.4), haut.y + 0.08 - (haut.y - c.y) * v * v, haut.z - 0.12 + 0.09 * Math.cos(i * 3.1))
        })
      })
      for (const m of gouttes) m.removeFromParent()
      await pousse
      w.rotation.set(0, l0, 0)
      void volants.voler(w, chez, 0.8, 0.35)
      encore(n)
      noter(`arrosée : ${p.mot} ${a0.toFixed(2)}`)
    })()),
    bateau: () => suspendre((async () => {
      const ok = await jouerBateau({
        dire: parole(n), taire: () => voix.couper(), jour: etat.jour,
        approcher: () => suspendre((async () => { void cam.aller([1.75, 1.25, 3.35, 3.05, 0.2, 0.55], 1.5); await aller(RIVE[0], RIVE[1], new Vector3(3.7, 0, 0.6)) })()),
        poser: (nom) => suspendre(poserLeBateau(n, d, nom, bruitDe)),
        revenir: () => suspendre((async () => { await revenirEnPlace() })()),
      })
      encore(n)
      noter(ok ? 'le bateau de papier est parti' : 'le bateau : une autre fois')
    })()),
  }
  return lieu
}
/** Le bec de l'arrosoir vers la droite, et de combien il se penche. */
const INCLINE = { lacet: 0, penche: 0.75 }
let flotte: { b: Group; u: number } | null = null
async function poserLeBateau(n: number, d: Decor, nom: string, bruitDe: (x: 'ploc') => void): Promise<{ partir(): Promise<void> }> {
  flotte?.b.removeFromParent()
  const b = bateauDePapier(R.renderer, nom), ou = ruisseau(DEPART)
  b.scale.setScalar(0.72)
  b.position.copy(devantDe('plume'))
  b.rotation.y = -0.45
  d.groupe.add(b)
  void viePlume.jouer('accroupir')
  void cam.aller([2.75, 0.62, 2.55, 3.5, -0.08, 0.7], 1.2)
  await volants.voler(b, ou.p.clone().setY(ou.p.y + 0.05), 0.9, 0.3)
  bruitDe('ploc')
  encore(n)
  const f = (flotte = { b, u: DEPART })
  await attendre(1.6)                                        // le temps de relire le nom
  encore(n)
  return { partir: () => suspendre((async () => {
    void cam.aller([3.7, 1.0, 4.7, 3.45, 0.22, 0.9], 2.2)
    await volants.animer(9, (u) => { f.u = DEPART + (PERDU - DEPART) * u * (0.55 + 0.45 * u); const p = ruisseau(f.u); b.position.set(p.p.x, p.p.y + 0.05, p.p.z); b.rotation.y = -0.45 + (p.cap - Math.PI / 2 + 0.45) * Math.min(1, u * 2.4) })
    b.removeFromParent()
    flotte = null
    encore(n)
  })()) }
}

// ─── Les rêves de Lucien (jeu annexe 19) ─────────────────────────────────────────────────────────────────────────
const bulleReve = new BulleReve()
let lucienDort = false
/** Lucie, venue près de Lucien, rentre chez elle (aussi si la page recommence au milieu). */
let retourLucie: (() => void) | null = null
function endormir(oui: boolean): void {
  const g = decors.get('rue')?.gens.get('lucien')
  lucienDort = oui && !!g
  g?.vie.tenir('somnoler', oui ? 1 : 0, oui ? 1.4 : 0.25)
  if (oui) humeurs.set('lucien', { endormi: 1 }); else humeurs.delete('lucien')
}
/** Dans la rue, Lucien dort, et son dernier rêve est encore là. */
function majReves(): void {
  const rue = decors.get('rue'), r = dernierReve()
  if (!rue?.gens.has('lucien') || COURRIER || !lettresDeLaRue()) { if (lucienDort) { lucienDort = false; humeurs.delete('lucien') } bulleReve.groupe.removeFromParent(); return }
  if (!SANS_ANNEXES || r) endormir(true)
  rue.groupe.add(bulleReve.groupe)
  bulleReve.taille = 0.8
  if (r) bulleReve.montrer(r.mot, true)
  else bulleReve.fermer()
}
async function soufflerUnReve(n: number): Promise<void> {
  const lucie = decor!.gens.get('lucie')!, lucien = decor!.gens.get('lucien')!, chez = lucie.b.racine.position.clone(), l0 = lucie.b.racine.rotation.y
  let la = false
  retourLucie = () => { lucie.b.racine.position.copy(chez); lucie.b.racine.rotation.y = l0; retourLucie = null }
  const fait = await suspendre(jouerReves({
    dire: parole(n), taire: () => voix.couper(), jour: etat.jour,
    approcher: () => suspendre(approcherDe(n, 'lucie')),
    // Lucien habite à l'autre bout de la rue : on y va dans un fondu, et Lucie avec nous.
    rejoindre: () => suspendre((async () => {
      await fondu(1)
      encore(n)
      endormir(true)
      const v = tete(lucien.b), o = lucie.b.racine
      o.position.set(v.x + 0.78, 0, v.z + 0.62)
      o.rotation.y = -0.75
      poserPlume(new Vector3(v.x - 0.8, 0, v.z + 0.85), 1.9)
      presX = null
      cam.poser([v.x + 0.2, 1.2, v.z + 3.15, v.x + 0.12, 0.92, v.z])
      la = true
      await fondu(0)
      encore(n)
    })()),
    bulle: async (mot) => { bulleReve.taille = 1; bulleReve.montrer(mot); if (mot && !params.has('muet')) jouerSon('scintille'); await suspendre(attendre(mot ? 1.1 : 0.7).then(() => encore(n))) },
    reveiller: async (oui) => { endormir(!oui); const g = decor?.gens.get('lucien'); if (oui) { humeurs.set('lucien', { surpris: 0.7 }); void g?.vie.jouer('sursauter') } await suspendre(attendre(oui ? 0.8 : 1).then(() => encore(n))) },
  }))
  encore(n)
  noter(fait ? 'Lucien a rêvé' : 'le rêve : une autre fois')
  if (la) {
    await fondu(1)
    encore(n)
    retourLucie?.()
    majReves()
    poserPlume(new Vector3(ici.plume[0], 0, ici.plume[1]), ici.plume[2])
    cam.poser(ici.vue)
    await fondu(0)
    encore(n)
  }
  await revenirEnVue(n)
}

/** Offrir une gourmandise du panier à quelqu'un du lieu. */
async function offrirA(n: number, qui: string, autre?: string): Promise<'offert' | 'non' | 'autre'> {
  $('#longer-g').hidden = $('#longer-d').hidden = $('#large').hidden = true
  $('#fin-tournee').hidden = true          // la question de Barnabé attend ; elle revient après
  const r = await suspendre(offrir({
    dire: (q, texte) => direAnnexe(n, q, texte),
    approcher: async () => { if (etat.lieu === 'village.rue-de-mirabou') await suspendre(approcherDe(n, qui)); else if (etat.lieu === 'village.place') await suspendre(allerALaTable(n)) },
    remettre: async (g, bien) => {
      const o = (await lesGourmandises())(`gourmandise_${g}`)
      o.position.copy(devantDe('plume'))
      o.scale.setScalar(1.2)
      R.monde.add(o)
      if (bien) { humeurs.set(qui, { content: 1 }); seRejouir(qui) }
      await volants.voler(o, devantDe(qui), 0.7, 0.3)
      await volants.manger(o)
    },
    panierChange: majPanier,
  }, qui, autre))
  encore(n)
  if (r === 'offert') { noter(`gourmandise offerte à ${qui}`); if (etat.lieu === 'village.place') await quitterLaTable(n); else if (etat.lieu === 'village.rue-de-mirabou') await revenirEnVue(n) }
  return r
}

// L'auberge de la place : la table et l'ardoise, à gauche de sa porte. Vues du plan large, elles sont à droite de la
// fontaine (qui cache ce qui est derrière elle, x < 1,2) et laissent la porte libre : Milo s'assoit à gauche.
const A_TABLE: Record<string, [number, number, number]> = { hector: [2.22, -2.85, -1.35], milo: [0.66, -2.65, 1.3] }          // à un bras de la table, l'un et l'autre
const LARGE_FONTAINE = [new Vector3(1.9, 0, -0.1), new Vector3(2.2, 0, -1.2)]
/** De la porte du théâtre à la table, pour Hector : devant Lucien et les tonneaux. */
const HECTOR_A_TABLE = [new Vector3(5.0, 0, -2.55), new Vector3(3.4, 0, -2.55), new Vector3(2.85, 0, -2.9)]
/** Qui est assis à la table de l'auberge. */
const aTable = new Set<string>()
/** Quelqu'un de la rue venu ici pour un jeu (il ne se touche que pour ce jeu). */
const emprunte = (id: string) => invites.has(id) || !!theatre?.a(id)
/** Hector et Milo attendent leur menu. Quand la troupe est là, c'est elle qui les a empruntés à la rue : Milo vient à la
 *  table, Hector reste devant son théâtre et ne rejoint Milo que le temps du menu (jouerLArdoise). */
async function mettreATable(): Promise<void> {
  aTable.clear()
  // (De la boulangerie aussi : la table se voit au fond.)
  if (!attendentLeMenu() || (ici.lieu === PLACE ? etat.enCours : ici.lieu !== BOULANGERIE)) return
  const rue = await decorDe('village.rue-de-mirabou'), place = await decorDe(PLACE)
  for (const [id, [x, z, l]] of Object.entries(A_TABLE)) {
    const ou = new Vector3(x, 0, z)
    if (!theatre?.a(id)) { if (!inviter(id, rue, place, ou, l)) continue } else if (id === 'hector') continue
    else preter(id, ou, l, place)
    aTable.add(id)
  }
}
/** Le soir du prologue, Rosalie est sur la place (fiches) : on peut encore lui rendre sa recette si on ne l'a pas fait. */
async function rosalieLeSoir(): Promise<void> {
  // (Pendant l'enquête aussi, quand Plume lui rapporte le poème de Pépin.)
  if (!decor || ici.lieu !== 'village.place' || !(ENQUETE ? etat.moment === 'soir' && poemeADonner() : auDodo() && etat.sacoche.includes('lettre-recette'))) return
  inviter('rosalie', await decorDe('village.boulangerie'), decor, new Vector3(4.3, 0, -2.7), -0.5)
}
/** Plume va jusqu'à elle ; l'image s'approche de la porte. */
async function allerALAuberge(n: number): Promise<void> {
  void cam.aller([1.9, 1.5, 1.2, 2.35, 0.95, -3.6], 1.6)
  await sautiller(jalonner([plume.racine.position.clone().setY(0), ...LARGE_FONTAINE, new Vector3(2.35, 0, -2.3)], 0.45))
  encore(n)
  const r = decor!.gens.get(AUBERGISTE)!.b.racine.position
  lacet = Math.atan2(r.x - plume.racine.position.x, r.z - plume.racine.position.z)
}
/** Quelqu'un de la troupe, prêté à la place (repère de la place). */
function preter(id: string, ou?: Vector3, l?: number, d = decor!): void {
  const g = theatre!.preter(id, d.groupe)
  if (ou) g.b.racine.position.copy(ou)
  if (l !== undefined) g.b.racine.rotation.y = l
  const pres = obstaclesDes(() => [...d.T.meubles.values()].map((m) => m.racine))
  g.b.obstacles = () => pres(g.b)
  d.gens.set(id, g)
}
async function allerALaTable(n: number): Promise<void> {
  const ou = new Vector3(2.5, 0, -2.05), de = plume.racine.position.clone().setY(0)
  void cam.aller([1.25, 1.2, 0.2, 1.55, 0.6, -2.8], 1.4)
  await sautiller(jalonner([de, ...LARGE_FONTAINE, ou], 0.45))
  encore(n)
  lacet = Math.atan2(1.5 - ou.x, -2.75 - ou.z)
}
/** De la table à sa place dans le plan large, au large de la fontaine. */
async function quitterLaTable(n: number): Promise<void> {
  void cam.aller(planLarge(), 0.9)
  await sautiller(jalonner([plume.racine.position.clone().setY(0), ...LARGE_FONTAINE.toReversed(), new Vector3(ici.plume[0], 0, ici.plume[1])], 0.45))
  encore(n)
  lacet = ici.plume[2]
}
/** Le menu écrit à la craie, et le plat sur la table (gardés d'une visite à l'autre). */
let menuMontre = '', plat: Group | null = null, menuEcrit: Mesh | null = null
function ecrireMenu(m: Menu): void {
  const o = decors.get('place')?.T.meubles.get('auberge.ardoise')
  if (!o) return
  const e = o.fiche.etiquettes!.find((x) => x.nom === 'menu')!
  menuEcrit?.removeFromParent()
  menuEcrit = poserPlaque(plaque(R.renderer, ecrit(m), 'Andika', e.largeur, e.hauteur, '#F4F1EA', null, 4, 'craie'), e)
  o.racine.add(menuEcrit)
}
const COULEURS_SAUCE = { miel: '#F2B233', chocolat: '#5A3018', moutarde: '#E3D21F' }
async function dresser(m: Menu): Promise<Group> {
  const neuf = await lesPlats(), table = decors.get('place')!.T.meubles.get('auberge.table')!
  const g = neuf(`plat_${m.base}`), garni = neuf(`plat_${m.garni}`), sauce = neuf('plat_sauce'), haut = 0.075
  sauce.position.y = haut
  teinter(sauce, COULEURS_SAUCE[m.sauce])
  garni.position.y = haut + 0.004
  g.add(sauce, garni)
  g.position.set(...table.fiche.accroches!.find((a) => a.nom === 'plat')!.centre)
  g.scale.setScalar(1.45)
  plat?.removeFromParent()
  plat = g
  table.racine.add(g)
  return g
}
function majMenu(): void {
  const m = menuDuJour(), cle = m ? ecrit(m) : ''
  if (!m || cle === menuMontre || !decors.has('place')) return
  menuMontre = cle
  ecrireMenu(m)
  void dresser(m)
}
async function jouerLArdoise(n: number): Promise<void> {
  // Hector quitte son rideau pour la table, et y retourne après.
  const venu = !aTable.has('hector') && !!theatre?.a('hector')
  const [x, z, l] = A_TABLE.hector
  if (venu) { preter('hector'); void faireMarcher('hector', [...HECTOR_A_TABLE, new Vector3(x, 0, z)], l) }
  const auPas = ([x, z]: [number, number], l: number) => suspendre(faireMarcher(AUBERGISTE, [new Vector3(x, 0, z)], l))
  const pres = auPas(PRES_DE_L_ARDOISE, 0.05)
  const fait = await suspendre(jouerArdoise({
    dire: Object.assign((qui: string, texte: string) => direAnnexe(n, qui, texte), { couper: () => voix.couper() }),
    taire: () => voix.couper(),
    approcher: () => suspendre(allerALaTable(n)),
    jour: etat.jour,
    ecrire: async (m) => {
      menuMontre = ecrit(m)
      plat?.removeFromParent()
      await cam.aller([1.2, 1.25, -2.0, 1.25, 0.68, -3.65], 1.0)
      ecrireMenu(m)
      await attendre(2.6)
      await cam.aller([1.25, 1.35, -0.35, 1.5, 0.66, -2.8], 1.0)   // Suzette parle : la main ne passe pas devant le menu
    },
    servir: async (m) => {
      const g = await dresser(m), y = g.position.y
      void cam.aller([1.25, 1.35, -0.35, 1.5, 0.66, -2.8], 1.0)
      await volants.animer(0.7, (u) => { g.scale.setScalar(1.45 * Math.max(0.01, 1 - (1 - u) ** 3)); g.position.y = y + 0.25 * (1 - u) ** 2 })
    },
    gouter: async (qui) => {
      const g = decor?.gens.get(qui)
      g?.vie.tenir('pencher', 0.8, 0.25)
      await attendre(0.7)
      g?.vie.tenir('pencher', 0, 0.25)
      await attendre(0.35)
    },
  }))
  encore(n)
  noter(fait ? 'le menu du jour est écrit' : 'l’ardoise : une autre fois')
  const retour = venu ? suspendre(faireMarcher('hector', [...HECTOR_A_TABLE.toReversed(), theatre!.devantLaPorte()], 0.12).then(() => { encore(n); marches.delete('hector'); theatre!.reprendre('hector') })) : null
  const chezElle = pres.then(() => auPas(SEUIL_AUBERGE, -0.35)).then(() => { marches.delete(AUBERGISTE) })
  await quitterLaTable(n)
  await retour
  await chezElle
}

// ─── Mirabou en couleurs (jeu 4) ─────────────────────────────────────────────────────────────────────────────────
/** Lili est là (dans la rue, ou venue avec nous repeindre ailleurs) : seulement après la tempête. Installée sur
 *  la place près de Lucie, elle profite : elle ne propose rien, et ne prend pas le doigt qui vise la poste derrière elle. */
const facadesOuvert = () => APRES && !etat.enCours && !!decor?.gens.has('lili') && (etat.lieu !== 'village.place' || liliSuit)
/** Lili nous suit d'un lieu à l'autre pendant qu'on repeint ; où elle se met en arrivant. */
let liliSuit = false
const LILI: Record<string, [number, number, number]> = { 'village.boulangerie': [-0.7, 1.7, 0.7], 'village.place': [-0.75, 0.75, 0.6] }
/** Aller dans un autre lieu du village sans le toucher (le jeu y mène) : le moteur suit les vrais chemins. */
async function allerPourLeJeu(n: number, lieu: string): Promise<void> {
  if (etat.lieu === lieu) return
  await fondu(1)
  encore(n)
  for (const vers of ['village.place', lieu]) if (etat.lieu !== vers) etat = aller(etat, { type: 'aller', vers })
  liliSuit = true
  await arriver(n, lieu, null)
  liliSuit = false
  majDecor()
}
/** Couché, le panneau des pots est à droite : la maison à gauche de l'image ; debout, il est en bas : la maison en haut. */
const cotePots = () => (innerWidth > innerHeight ? { x: 1, y: 0 } : { x: 0, y: -1.2 })
async function devantLaMaison(n: number, h: Habitant): Promise<void> {
  await allerPourLeJeu(n, h === 'rosalie' ? 'village.boulangerie' : 'village.rue-de-mirabou')
  const p = facades.ou(h)!
  const k = cotePots()
  if (h === 'rosalie') return cam.aller([1.7 * k.x, 1.6, 4.6, 1.7 * k.x, 1.5 + k.y, -0.2], 1.2)          // devant la fontaine, pas derrière
  // Devant les boîtes aux lettres et le coin de la poste, qui avancent sur le trottoir ; et l'on change de maison par la
  // rue, Lili côté maisons, Plume côté rue : au ras des façades, elles traversaient les boîtes (Jérémie, 24/12).
  const Z = -1.0, RUE_LILI = -0.3, RUE_PLUME = 0.55
  const X = h === 'mila' ? p.x - 0.08 : p.x - 0.95          // chez Mila, à gauche, c'est le mur de la poste
  presX = null
  void cam.aller([p.x + 2 * k.x, 1.75, 2.0, p.x + 2 * k.x, 1.5 + k.y, p.z], 1.6)
  const de = plume.racine.position.clone().setY(0), lili = decor!.gens.get('lili')!.b, dl = lili.racine.position.clone().setY(0)
  const parLaRue = (d: Vector3, rue: number, x: number) => [d, new Vector3(d.x, 0, rue), new Vector3(x, 0, rue), new Vector3(x, 0, Z)]
  await Promise.all([
    sautiller(jalonner(parLaRue(de, RUE_PLUME, X), 0.45)),
    faireMarcher('lili', ecarter(parLaRue(dl, RUE_LILI, p.x + 0.95), lili, autour().filter((b) => b !== lili), 0.35).slice(1), Math.PI - 0.5),
  ])
  encore(n)
  lacet = Math.PI + 0.5
}
/** Devant l'enseigne d'une façade, sur sa normale. */
async function devantLEnseigne(n: number, e: Enseigne): Promise<void> {
  await allerPourLeJeu(n, e === 'auberge' ? 'village.place' : 'village.boulangerie')
  if (e === 'auberge') { await cam.aller([1.7, 3.6, 0.6, 2.2, 3.2, -4.0], 1.3); return encore(n) }
  const o = decor!.T.meubles.get('boulangerie')!, x = o.fiche.etiquettes!.find((y) => y.nom === 'enseigne')!
  const c = o.racine.localToWorld(new Vector3(...x.centre)), l = c.clone().add(new Vector3(...x.normale).transformDirection(o.racine.matrixWorld).multiplyScalar(2.3 + x.largeur * 0.6))
  await cam.aller([l.x, l.y - 0.15, l.z, c.x, c.y - 0.1, c.z], 1.3)
  encore(n)
}
async function jouerLesFacades(n: number): Promise<void> {
  const fait = await suspendre(jouerFacades({
    dire: Object.assign((qui: string, texte: string) => direAnnexe(n, qui, texte), { couper: () => voix.couper() }),
    taire: () => voix.couper(),
    // À côté d'elle, pas devant : elle est toute petite.
    approcher: () => suspendre((async () => {
      const v = tete(decor!.gens.get('lili')!.b), ou = new Vector3(v.x - 0.75, 0, v.z + 0.4), de = plume.racine.position.clone().setY(0)
      presX = null
      void cam.aller([v.x + 0.1, 1.0, v.z + 2.7, v.x - 0.2, 0.42, v.z], 1.4)
      // Lili est peut-être devant une autre maison : on la rejoint par la rue, pas en passant contre Hector.
      const parLaRue = etat.lieu === 'village.rue-de-mirabou' && Math.abs(ou.x - de.x) > 1.5
      await sautiller(jalonner([de, ...(parLaRue ? [de.x, ou.x].map((x) => new Vector3(x, 0, 0.55)) : [new Vector3(de.x, 0, Math.max(de.z, ou.z))]), ou], 0.45))
      encore(n)
      lacet = Math.atan2(v.x - ou.x, v.z - ou.z)
    })()),
    lireEnsemble: (texte) => { voix.couper(); void voix.dire('plume', texte, { lireEnsemble: true }) },
    devant: (h) => suspendre(devantLaMaison(n, h)),
    peindre: async (h, r, p) => { if (!params.has('muet')) jouerSon('pschit'); void decor?.gens.get('lili')?.vie.jouer('saluer', 0.8); noter(`peint : ${h}, ${r}, ${p}`); await facades.peindre(h, r, p, 1.1) },
    remettre: (h) => facades.remettre(h),
    admirer: async (h) => { seRejouir(h); seRejouir('lili'); void feter('joie', 0.6); await attendre(1.2) },
    versEnseigne: (e) => suspendre(devantLEnseigne(n, e)),
    ecrireEnseigne: async (e) => { majEnseignes(); if (!params.has('muet')) jouerSon('scintille'); noter(`enseigne : ${ENSEIGNES[e].ecrit}`); await attendre(1.6) },
  }))
  encore(n)
  noter(fait ? 'Mirabou a de nouvelles couleurs' : 'les couleurs : une autre fois')
  await revenirEnVue(n)
}

// ─── Barnabé doit rire, et la marelle (jeux 11 et 20, lot JA7) : après la tempête, quand les enfants d'Augustin sont là ──
const blaguesOuvertes = () => APRES && jeuxDeLaPoste() && !etat.enCours && !!decor?.gens.has('lino')
const marelleOuverte = () => APRES && etat.lieu === 'village.place' && !etat.enCours && !!decor?.gens.has('lulu')
const VUE_BLAGUES = [0.35, 1.15, 2.6, 0.5, 0.42, 0, 44], VUE_BARNABE = [0.3, 0.95, 1.5, -0.35, 0.6, -0.2, 42]
async function jouerLesBlagues(n: number): Promise<void> {
  const d = decor!, vie = (id: string) => d.gens.get(id)?.vie
  $('#fin-tournee').hidden = true
  const fait = await suspendre(jouerBlagues({
    dire: Object.assign((qui: string, texte: string) => direAnnexe(n, qui, texte), { couper: () => voix.couper() }),
    taire: () => voix.couper(),
    lireEnsemble: (texte) => { voix.couper(); void voix.dire('plume', texte, { lireEnsemble: true }) },
    approcher: async () => {
      void cam.aller(VUE_BLAGUES, 1.4)
      await suspendre(sautiller(jalonner([plume.racine.position.clone().setY(0), PRES_ETAGERE], 0.36)))
      lacet = VERS_LINO
    },
    entrer: async (qui) => {
      void cam.aller(VUE_BLAGUES, 1.1)
      lacet = VERS_PORTE
      if (!inviter(qui, await decorDe('village.rue-de-mirabou'), d, SEUIL, -Math.PI / 2)) return
      rhabiller()
      await suspendre(faireMarcher(qui, [DEVANT_PORTE, A_L_ACCUEIL], -1.2))
    },
    rire: (qui) => {
      const v = vie(qui)
      if (qui === 'hector') return void v?.jouer('oui')
      void v?.jouer('joie').then(() => { if (qui === 'lucien') { humeurs.set('lucien', { endormi: 1 }); void v.jouer('somnoler') } })
      void vie('lino')?.jouer('rire')
    },
    sortir: async (qui) => {
      if (qui === 'lucien') humeurs.delete('lucien')
      await suspendre(faireMarcher(qui, [DEVANT_PORTE, SEUIL], Math.PI / 2))
      rentrer(qui)
    },
    barnabe: async (force) => {
      lacet = VERS_BARNABE
      const v = vie('barnabe')
      if (force === 3) {
        void cam.aller(VUE_BLAGUES, 0.6)          // tout le monde rit
        humeurs.set('barnabe', { content: 1 })
        void v?.jouer('joie')
        void vie('lino')?.jouer('applaudir')
        void viePlume.jouer('joie')
        return
      }
      void v?.jouer(force ? 'sursauter' : 'hmpf')
      await suspendre(cam.aller(VUE_BARNABE, 0.9))
    },
  }))
  encore(n)
  humeurs.delete('barnabe')
  noter(fait ? 'Barnabé a ri' : 'les blagues : une autre fois')
  await revenirEnVue(n)
}
const VERS_LINO = Math.atan2(LINO_ICI[0] - 0.45, LINO_ICI[1] - 0.3), VERS_BARNABE = -1.4
async function jouerLaMarelle(n: number): Promise<void> {
  const m = craie!, vers = (k: number) => suspendre(sautiller([plume.racine.position.clone().setY(0), m.pas(k)]))
  const fait = await suspendre(jouerMarelle({
    dire: Object.assign((qui: string, texte: string) => direAnnexe(n, qui, texte), { couper: () => voix.couper() }),
    taire: () => voix.couper(),
    approcher: async () => { void cam.aller(MARELLE_PLACE.VUE, 1.4); void faireMarcher('lulu', [new Vector3(MARELLE_PLACE.LULU_JOUE[0], 0, MARELLE_PLACE.LULU_JOUE[1])], MARELLE_PLACE.LULU_JOUE[2]); await suspendre(sautiller(jalonner([plume.racine.position.clone().setY(0), m.pas(-2)], 0.45))); lacet = 0.9 },
    tracer: async (mots) => {
      if (plume.racine.position.distanceTo(m.pas(-2)) > 0.1) { await suspendre(sautiller(jalonner([plume.racine.position.clone().setY(0), m.pas(-2)], 0.45))) }
      m.tracer(mots)
      lacet = 0.5
      await suspendre(cam.aller(MARELLE_PLACE.VUE, 0.9, { brute: true }))
    },
    toucher: (l) => { const t = toucherZones(l.map((k) => (k < 0 ? 'marelle#ciel' : `marelle#${k}`))); return { choix: t.choix.then((v) => (v === null ? null : v === 'marelle#ciel' ? -1 : Number(v.slice(8)))), annuler: t.annuler } },
    sauter: async (k) => { void decor!.gens.get('lulu')?.vie.jouer('applaudir'); await vers(k); lacet = 0 },
    trembler: (k) => void volants.animer(0.6, (u) => m.fremir(k, u)),
    ecarter: (l) => m.ecarter(l),
    fete: () => { void viePlume.jouer('joie'); void decor!.gens.get('lulu')?.vie.jouer('joie') },
  }))
  encore(n)
  m.tracer(['', '', '', ''])
  noter(fait ? 'la marelle est sautée' : 'la marelle : une autre fois')
  // Elle est revenue avant qu'on puisse la toucher : ce qui se touche est mesuré là où elle se tient.
  await Promise.all([revenirEnVue(n), suspendre(faireMarcher('lulu', [new Vector3(MARELLE_PLACE.LULU[0], 0, MARELLE_PLACE.LULU[1])], MARELLE_PLACE.LULU[2]))])
  encore(n)
}

// ─── La boîte à souhaits (jeu 13) ────────────────────────────────────────────────────────────────────────────────
/** Lucie est venue près de la boîte quand la rue a eu ses lettres (pas le matin où l'on part au moulin). */
const souhaitsOuverts = () => etat.lieu === 'village.place' && !etat.enCours && !auMatin && !auDodo() && !!decor?.gens.has('lucie')
/** En arrivant : Lucie est sur la place (chez elle, il n'y a qu'elle : on l'invite), et chacun profite de ce qui est construit. */
async function installerAnnexes(lieu: string): Promise<void> {
  majEnseignes()
  const d = decor!
  if (liliSuit && LILI[lieu]) { const [x, z, l] = LILI[lieu]; inviter('lili', await decorDe('village.rue-de-mirabou'), d, new Vector3(x, 0, z), l) }
  if (lieu !== 'village.place' || auMatin || COURRIER || !lettresDeLaRue()) return
  const rue = await decorDe('village.rue-de-mirabou')
  inviter('lucie', rue, d, new Vector3(COIN.LUCIE[0], 0, COIN.LUCIE[1]), COIN.LUCIE[2])
  if (APRES && !liliSuit && coinSouhaits!.montre) inviter('lili', rue, d, new Vector3(COIN.LUCIE[0], 0, COIN.LUCIE[1]), 0)
  sInstaller()
}
const sInstaller = () => coinSouhaits!.installer(['lucie', ...(liliSuit ? [] : ['lili'])].flatMap((id) => { const g = decor!.gens.get(id); return g ? [g.b] : [] }))
// ─── La gazette de Margot (jeu 5), l'album du Capitaine (jeu 17), lot JA9 ──────────────────────────────────────
/** Margot est posée sur la fontaine ; ailleurs, et pendant l'histoire, elle ne fait que passer (src/passage-margot.ts). */
let perchee = false
let uneAffichee: Mesh | null = null
const gazetteLa = () => !COURRIER && etat.lieu === 'village.place' && !auMatin && !auDodo() && lettresDeLaRue()
const gazetteOuverte = () => perchee && !etat.enCours && gazetteLa()
const IMAGES_JOURNAL = { banc: journalBanc, quai: journalQuai, boulangerie: journalBoulangerie, rue: journalRue }
/** En arrivant quelque part : Margot attend un reporter sur la place, et la une est au panneau. */
async function installerMargot(): Promise<void> {
  albumPhotos?.ouvrir(false)
  if (albumPhotos && !disponible(PHOTOS_CAPITAINE)) albumPhotos.ferme.racine.visible = ENQUETE          // l'histoire l'attend
  uneAffichee?.removeFromParent()
  uneAffichee = null
  if (perchee) margot.effacer()
  perchee = gazetteLa()
  if (!perchee) return
  const o = margot.b.racine
  o.visible = true
  o.position.copy(MARGELLE)
  o.rotation.set(0, 0.25, 0)
  await afficherLaUne()
}
async function afficherLaUne(): Promise<void> {
  const j = journaux().at(-1), o = decors.get('place')!.T.meubles.get('panneau')!
  if (!j) return
  const u = await uneAuPanneau(R.renderer, o, IMAGES_JOURNAL[j.id], TITRES[j.id].vrai)
  uneAffichee?.removeFromParent()
  o.racine.add((uneAffichee = u))
}
async function jouerLaGazette(n: number): Promise<void> {
  const place = decor!, enlever: (() => void)[] = []
  let bouge = false
  const fait = await suspendre(jouerReporter({
    dire: Object.assign((qui: string, texte: string) => direAnnexe(n, qui, texte), { couper: () => voix.couper() }),
    taire: () => voix.couper(),
    lireEnsemble: (texte) => { voix.couper(); void voix.dire('plume', texte, { lireEnsemble: true }) },
    approcher: () => suspendre((async () => { void cam.aller(VUE_MARGOT, 1.4); await rejoindreMargot(); encore(n) })()),
    images: IMAGES_JOURNAL,
    lendemain: (casseroles) => suspendre((async () => {
      await fondu(1)
      encore(n)
      noter(casseroles ? 'le lendemain : les casseroles' : 'le lendemain : on a lu le journal')
      bouge = true
      coinSouhaits?.liberer()
      inviter('rosalie', await decorDe('village.boulangerie'), place, new Vector3(), 0)
      encore(n)
      if (theatre?.a('hector')) preter('hector')
      aTable.delete('hector')
      for (const [i, [id, [x, z, l]]] of Object.entries(VENUS).entries()) {
        const b = place.gens.get(id)?.b
        if (!b) continue
        b.racine.position.set(x, 0, z)
        b.racine.rotation.set(0, l, 0)
        b.racine.updateMatrixWorld(true)
        if (casseroles) { enlever.push(coiffer(b, i)); humeurs.set(id, { peur: 0.7 }) } else humeurs.set(id, { content: 0.6 })
      }
      cam.poser(VUE_LENDEMAIN)
      await attendre(0.5)
      await fondu(0)
      encore(n)
    })()),
    rassurer: () => { for (const f of enlever.splice(0)) f(); for (const id of Object.keys(VENUS)) { humeurs.set(id, { content: 1 }); seRejouir(id) } },
    // (De la place, l'arbre cache le panneau : on va le voir.)
    afficher: () => suspendre((async () => { await afficherLaUne(); await cam.aller(VUE_UNE, 1.4, { brute: true }); encore(n); noter('la une est au panneau') })()),
  }))
  for (const f of enlever) f()
  encore(n)
  noter(fait ? 'un numéro de la gazette est sorti' : 'la gazette : une autre fois')
  if (!bouge) return revenirEnVue(n)
  // Chacun rentre chez soi, dans le noir.
  for (const id of Object.keys(VENUS)) humeurs.delete(id)
  await fondu(1)
  encore(n)
  await arriver(n, etat.lieu, null)
  majDecor()
}
/** L'album est sur le banc quand l'histoire l'a montré (annexes.ts, `apres`), et que le Capitaine a eu sa lettre. */
const photosOuvertes = () => !COURRIER && !APRES && etat.lieu === 'port.bout-du-quai' && !etat.enCours && !auDodo() && !!etat.joues['remettre.l8'] && disponible(PHOTOS_CAPITAINE)
async function jouerLesPhotos(n: number): Promise<void> {
  const a = albumPhotos!, images = { victor: photoVictor, olga: photoOlga, fanal: photoFanal, berenice: photoBerenice, capitaine: photoCapitaine, fete: photoFete }
  // La photo et sa légende, ensemble : la vue de la photo, descendue de la moitié de ce qui les sépare.
  const versPage = () => {
    const v = [...vueDePres(a.livre, 'photo', R.camera as PerspectiveCamera, 1.95)], l = vueDePres(a.livre, 'legende', R.camera as PerspectiveCamera)
    for (let i = 0; i < 3; i++) { const bas = (l[i + 3] - v[i + 3]) * 0.45; v[i] += bas; v[i + 3] += bas }
    return cam.aller(v, 1.2, { brute: true })
  }
  const fait = await suspendre(jouerPhotos({
    dire: Object.assign((qui: string, texte: string) => direAnnexe(n, qui, texte), { couper: () => voix.couper() }),
    taire: () => voix.couper(),
    lireEnsemble: (texte) => { voix.couper(); void voix.dire('plume', texte, { lireEnsemble: true }) },
    approcher: () => suspendre(versLeCapitaine(n)),
    images,
    montrer: (p) => suspendre((async () => { await a.montrerPhoto(images[p]); a.ouvrir(true); await versPage(); encore(n) })()),
    coller: (l) => suspendre((async () => { a.ecrire(l, 'legende'); noter(`légende : ${l}`); if (!params.has('muet')) jouerSon('scintille'); await attendre(0.9); encore(n) })()),
    reculer: () => suspendre(versLeCapitaine(n)),
  }))
  encore(n)
  a.ouvrir(false)
  noter(fait ? 'une page de l’album a ses légendes' : 'l’album du Capitaine : une autre fois')
  await revenirEnVue(n)
}
// ─── Les siestes du chat (jeu 21) : son carnet est sur le banc de la place, il dort dans toute l'île ───
const leChat = new LeChat(R), sonCarnet = petitCarnet()
const siestesOuvertes = () => !SANS_ANNEXES && !COURRIER && etat.lieu === 'village.place' && !etat.enCours && !auMatin && !auDodo() && !bancVide() && disponible(SIESTES) && !annexes.aReussi(SIESTES)
const lesBouts = ['chat', 'chat.tete', 'chat.pattes', 'chat.queue']
async function installerLeChat(): Promise<void> {
  if (COURRIER) return
  await leChat.installer(decor!.groupe, etat.lieu)
  // Au jardin par le panneau de la place, le lieu reste « la place » mais le banc du chat n'est pas là (écran noir, 24/12).
  const chat = decor!.objet('chat')?.racine
  if (etat.lieu !== 'village.place' || !chat) return
  const la = !bancVide()
  for (const x of lesBouts) { const o = decor!.objet(x); if (o) o.racine.visible = la }
  chat.parent!.add(sonCarnet)
  sonCarnet.position.copy(chat.position).add(new Vector3(0.72, 0, 0.04))
  sonCarnet.rotation.y = 0.35
  sonCarnet.visible = la && !SANS_ANNEXES && !siestesEnCours() && !annexes.aReussi(SIESTES) && disponible(SIESTES)
}
const hoteSiestes = (n: number) => ({
  dire: Object.assign((qui: string, texte: string) => direAnnexe(n, qui, texte), { couper: () => voix.couper() }),
  taire: () => voix.couper(),
  lireEnsemble: (texte: string) => { voix.couper(); void voix.dire('plume', texte, { lireEnsemble: true }) },
  noter,
  approcher: () => {
    if (etat.lieu !== 'village.place') return suspendre(cam.aller(leChat.vue(R.camera.position), 1.1, { brute: true }))
    const p = decor!.objet('chat')!.racine.getWorldPosition(new Vector3())
    return suspendre(cam.aller([p.x + 1.1, p.y + 0.95, p.z + 2.1, p.x + 0.35, p.y - 0.3, p.z], 1.1))
  },
  partir: () => suspendre((async () => {
    sonCarnet.visible = false
    await fondu(1)
    await installerLeChat()
    await fondu(0)
    encore(n)
  })()),
})
async function chercherLeChat(n: number): Promise<void> {
  const fait = await suspendre(etat.lieu === 'village.place' ? lireSonCarnet(hoteSiestes(n)) : trouverLeChat(etat.lieu, hoteSiestes(n)))
  encore(n)
  noter(fait ? 'une sieste de plus' : 'le chat : une autre fois')
  await revenirEnVue(n)
}
// ─── Les bouteilles à la mer (jeu 10) ───
const bouteillesOuvertes = () => !COURRIER && !APRES && etat.lieu === 'port.bout-du-quai' && !etat.enCours && !auMatin && !auDodo() && !!etat.joues['remettre.l8'] && disponible(BOUTEILLES)
const bouteilleLa = () => !!bouteilles?.aLEau && bouteillesOuvertes()
/** Le Capitaine a vu la bouteille de cette visite. */
let bouteilleVue = true
/** À chaque visite, une bouteille de plus flotte près du quai, jusqu'à la dernière lettre. */
function installerBouteille(): void {
  if (etat.lieu !== 'port.bout-du-quai') return
  bouteilles?.montrer(lettresLues(), !SANS_ANNEXES && !COURRIER && !APRES && resteUneLettre() && disponible(BOUTEILLES))
  bouteilleVue = !lettresLues()
}
async function repecherLaBouteille(n: number): Promise<void> {
  const b = bouteilles!, { eau, pose } = b.o
  const fait = await suspendre(jouerBouteilles({
    dire: Object.assign((qui: string, texte: string) => direAnnexe(n, qui, texte), { couper: () => voix.couper() }),
    taire: () => voix.couper(),
    lireEnsemble: (texte) => { voix.couper(); void voix.dire('plume', texte, { lireEnsemble: true }) },
    approcher: () => suspendre(versLeCapitaine(n)),
    repecher: () => suspendre((async () => {
      b.aLEau = false
      lacet = Math.atan2(eau.x - plume.racine.position.x, eau.z - plume.racine.position.z)
      if (!params.has('muet')) jouerSon('plouf')
      void volants.animer(0.8, (u) => b.flotte.rotation.set(0, u * 6.28, 1.05 * (1 - u)))
      await volants.voler(b.flotte, pose, 1.1, 0.7, 1.35)
      encore(n)
      noter('la bouteille est repêchée')
      void feter('joie', 0.6)
      const v = tete(decor!.gens.get('capitaine')!.b)
      lacet = Math.atan2(v.x - plume.racine.position.x, v.z - plume.racine.position.z)
    })()),
    ranger: (lue) => suspendre((async () => {
      await volants.voler(b.flotte, lue ? b.placeDe(lettresLues() - 1) : eau, 0.9, 0.35, lue ? 1 : EN_MER)
      encore(n)
      if (!lue && !params.has('muet')) jouerSon('ploc')
      b.montrer(lettresLues(), !lue)
      noter(lue ? `bouteilles au pied du banc : ${lettresLues()}` : 'la bouteille attend dans l’eau')
    })()),
  }))
  bouteilleVue = true
  encore(n)
  noter(fait ? 'une lettre du vieil ami est lue' : 'la bouteille : une autre fois')
  await revenirEnVue(n)
}
async function jouerLesSouhaits(n: number): Promise<void> {
  const pas = new Vector3(COIN.PLUME[0], 0, COIN.PLUME[1])
  const fait = await suspendre(jouerSouhaits({
    dire: Object.assign((qui: string, texte: string) => direAnnexe(n, qui, texte), { couper: () => voix.couper() }),
    taire: () => voix.couper(),
    approcher: () => suspendre((async () => {
      void cam.aller(coinSouhaits!.montre ? COIN.VUE_COIN : COIN.VUE_BOITE, 1.4)
      await sautiller(jalonner([plume.racine.position.clone().setY(0), new Vector3(COIN.PASSAGE[0], 0, COIN.PASSAGE[1]), pas], 0.45))
      encore(n)
      lacet = Math.atan2(COIN.LUCIE[0] - pas.x, COIN.LUCIE[1] - pas.z)
    })()),
    lireEnsemble: (texte) => { voix.couper(); void voix.dire('plume', texte, { lireEnsemble: true }) },
    images: { balancoire: imageBalancoire, kiosque: imageKiosque, table: imageTable },
    construire: (c) => suspendre((async () => {
      await fondu(1)
      encore(n)
      coinSouhaits!.liberer()
      coinSouhaits!.montrer(c)
      sInstaller()
      cam.poser(COIN.VUE_COIN)
      for (let k = 0; k < 4; k++) { if (!params.has('muet')) jouerSon(k % 2 ? 'toc' : 'trois-coups'); await attendre(0.55); encore(n) }
      lacet = Math.atan2(COIN.EN[0] - pas.x, COIN.EN[1] - pas.z)
      noter(`construit : ${c}`)
      await fondu(0)
      encore(n)
      void feter('joie', 0.6)
    })()),
  }))
  encore(n)
  noter(fait ? 'un souhait est exaucé' : 'les souhaits : une autre fois')
  await revenirEnVue(n, COIN.PASSAGE)
}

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
/** Le mot en main, on longe les boîtes de près ; on en lit une, puis on y glisse le mot ou on revient. */
async function choisirBoite(n: number, mot: string): Promise<string | null> {
  let arreter: (r: 'changer' | null) => void = () => {}
  const arret = new Promise<'changer' | null>((r) => (arreter = r))
  const tenu = tenirMot(mot, () => arreter('changer'), () => arreter(null))
  lacherMot = () => { motEnMain = false; lacherMot = null; tenu.lacher() }
  motEnMain = true
  try {
    for (;;) {
      const o = boitesALire({ vers: new Set(), plus: [] })
      nav.montrer({ ...ici, touchables: o.plus }, o.vers, (x) => decor!.objet(x))
      ouvertsVus = [...o.vers]
      longer(presX ?? plume.racine.position.x)
      $('#longer-g').hidden = $('#longer-d').hidden = false
      const toucheIci = new Promise<Touchable>((r) => (touche = r))
      pret = true
      const attente = Promise.race([toucheIci, arret])
      relancer(attente, [{ apres: DELAIS[0], dire: () => direAnnexe(n, A_QUI.qui, A_QUI.texte) }], () => !!voix.parle)
      const t = await attente
      encore(n)
      pret = false
      touche = null
      nav.cacher()
      if (t === null || t === 'changer') return t
      tenu.libre(false)
      $('#longer-g').hidden = $('#longer-d').hidden = true
      const suite = await lireBoite(n, t.vers.slice(5))
      encore(n)
      tenu.libre(true)
      if (suite?.vers.startsWith('mot:')) return suite.vers.slice(4)
    }
  } finally {
    lacherMot?.()
    $('#longer-g').hidden = $('#longer-d').hidden = true
  }
}
/** Le mot tombe dans la boîte : Plume devant, un petit cœur se colle, et on regarde la personne. */
async function remettreMot(n: number, a: string): Promise<void> {
  await glisserDansLaFente(n, a, COTE_BOITE[a] ?? 1)
  majMotDoux()
  await attendre(0.6)
  const g = decor?.gens.get(a)
  if (!g) return
  const v = tete(g.b)
  presX = null
  // Du côté où Plume n'est pas : elle est devant la boîte, elle ne doit pas cacher sa joie.
  const cote = v.x < plume.racine.position.x ? -1.1 : 1.1
  await cam.aller([v.x + cote, v.y + 0.3, v.z + 2.4, v.x, v.y - 0.15, v.z], 1.1)
  encore(n)
  void g.vie.jouer('joie')
}
/** Le petit cœur collé sur la boîte de qui a reçu le dernier mot doux. */
let coeur: Mesh | null = null
function majMotDoux(): void {
  const m = dernierMot(), o = m && decors.get('rue')?.T.meubles.get(`boite.${m.a}`)
  if (!o) { coeur?.removeFromParent(); return }
  if (!coeur) {
    const s = new Shape()
    s.moveTo(0, -0.045)
    s.bezierCurveTo(-0.075, 0.01, -0.05, 0.055, 0, 0.022)
    s.bezierCurveTo(0.05, 0.055, 0.075, 0.01, 0, -0.045)
    coeur = new Mesh(new ShapeGeometry(s), new MeshStandardMaterial({ color: '#E0567A', roughness: 0.7, side: DoubleSide }))
  }
  const e = o.fiche.etiquettes!.find((x) => x.nom === 'nom')!
  coeur.position.set(e.centre[0] + e.largeur / 2 - 0.02, e.centre[1] + e.hauteur / 2 + 0.05, e.centre[2] + 0.004)
  o.racine.add(coeur)
  if (m.jour === etat.jour) humeurs.set(m.a, { content: 1 })
}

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
    if (lue) majGlisser()
    // Une lettre touchée dans la rue, sans avoir encore entendu quoi en faire : on le dit, une fois.
    if (choisie && ici.pres && !Object.values(DEVANT_LA_BOITE).some((d) => ditsArrivee.has(d.cle))) voix.libre(direGlisser(partie))
  }, VERSION === 'P1' ? (l) => ADRESSES_DES_LETTRES[l] : undefined)
}

// ─── Le mot de Margot (et toute lecture) : l'enfant lit, puis touche le bouton vert ───────────────────────────
let aLu: (() => void) | null = null
/** Les lettres du courrier déjà ouvertes. */
const lues = new Set<string>()
const texteDuCourrier = (l: string) => textToShow(H, etat, l, VERSION)?.texte ?? ''
function montrerLecture(defi: string, titre: string, enAttache = false): Promise<void> {
  $('#texte-lettre').className = enAttache ? 'attachee' : 'imprimerie'
  const texte = textToShow(H, etat, defi, VERSION)?.texte ?? ''
  $('#lecture small').textContent = titre
  $('#texte-lettre').textContent = texte
  $('#lecture').hidden = false
  const signe = setTimeout(() => $('#lecture').classList.add('attend'), 10000 / VITE)
  return new Promise<void>((r) => (aLu = () => { clearTimeout(signe); r() }))
}
$('#lire-ensemble').onclick = () => { voix.couper(); void voix.dire('plume', $('#texte-lettre').textContent ?? '', { lireEnsemble: true }) }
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
  const s = sautiller(chemin)
  // Le noir vient quand Plume est presque à la sortie (au plus 3 s de sauts : le reste se fait dans le noir).
  const duree = trajet!.s.duree
  await attendre(Math.max(0, Math.min(duree - 0.5, 3)))
  encore(n)
  await fondu(1)
  encore(n)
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
  await sautiller(jalonner([depart0, ...retour, ...aller, but], decor!.interieur ? 0.36 : 0.45))
  encore(n)
  tourne()
}
/**
 * Une boîte aux lettres : Plume se met DEVANT elle (du côté de son nom, sur la normale de l'étiquette « nom »), en
 * passant par la rue : elle s'écarte d'abord de la boîte où elle est, puis revient devant la suivante ; elle ne
 * traverse jamais les boîtes (Jérémie, 21/12 : « elle pourrait juste être devant »). `cote` : de combien elle se tient à
 * droite (ou à gauche, négatif) de la boîte, pour ne pas en cacher le nom.
 */
async function allerDevantBoite(n: number, t: Touchable, cote = 0, recul = 0.5): Promise<void> {
  const o = decor!.T.meubles.get(t.objets![0])
  const e = o?.fiche.etiquettes?.find((x) => x.nom === 'nom')
  if (!o || !e) return allerVers(n, t, 0.55)
  o.racine.updateMatrixWorld(true)
  const c = new Box3().setFromObject(o.racine).getCenter(new Vector3()).setY(0)
  const nrm = new Vector3(...e.normale).transformDirection(o.racine.matrixWorld).setY(0)
  if (nrm.lengthSq() < 1e-4) return allerVers(n, t, 0.55)
  nrm.normalize()
  const but = c.clone().addScaledVector(nrm, recul).add(new Vector3(nrm.z, 0, -nrm.x).multiplyScalar(cote))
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
  const pts = [new Vector3(b.x, boite.max.y, b.z), new Vector3(b.x + cote + sens * 0.45, 0.1, b.z + 0.5), new Vector3(b.x + cote + sens * 0.45, 1.15, b.z + 0.5)]
  if (v) for (const x of [-0.35, 0.35]) pts.push(new Vector3(v.x + x, v.y + 0.3, v.z), new Vector3(v.x + x, v.y - 0.35, v.z))
  void cam.aller(vueDeFace(v ? (b.x + v.x) / 2 : b.x, pts), 1.3, { brute: true })
  await allerDevantBoite(n, t, cote)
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
  await allerDevantBoite(n, { vers: '', objets: [`boite.${c}`] }, sens * 0.3, 0.42)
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
    const de = plume.racine.position.clone().add(new Vector3(-sens * 0.12, 0.34, -0.2))
    await new Promise<void>((tenir) => { enveloppe = { m, cote: sens > 0 ? 'L' : 'R', fente, de, t: 0, tenir } })
  } finally {
    enveloppe = null
    m.removeFromParent()
    viePlume.libre = true
  }
  encore(n)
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
  x.m.scale.setScalar(taille * (0.3 + 0.7 * doux(0, 0.35)))
  // Sortie penchée, l'adresse vers nous ; à plat devant la fente.
  x.m.quaternion.setFromAxisAngle(new Vector3(1, 0, 0), 0.9 * (1 - doux(0.35, E.sortie))).multiply(DE_COTE)
  x.m.visible = x.t < E.dedans
  // La main porte le bout qui reste dehors, par-dessous (on voit l'enveloppe), et ne la suit pas dans la boîte.
  const main = x.m.position.clone().add(new Vector3(0, -0.004, demi * 0.75))
  main.z = Math.max(main.z, x.fente.z + 0.02)
  mainVers(plume, x.cote, main, new Vector3(0, 1, 0), new Vector3(0, 0, 1), Math.min(doux(0, 0.35), 1 - doux(E.dedans, E.fin)))
  if (x.t >= E.fin) x.tenir()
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
/** Les mains qui la tiennent (ou la poignée du tiroir) : chacune va vers sa prise, ou la lâche (`cible` 0). */
interface Prise { b: Personnage; cote: 'L' | 'R'; ou: 'poignee' | 'visiere' | 'cote'; k: number; cible: number }
let prisesCq: Prise[] = []
let regardeCasquette = false
/** Barnabé la pose : elle va sur la tête, elle la touche. */
let poseSurTete = false
/** Du tiroir à la tête de Plume : ni coup d'œil ailleurs ni petit gag, ils sont tout à la casquette. */
let sceneCasquette = false
/** Où elle se tient sur la tête de Plume (au repos, depuis l'os de la tête) : là où on la posera. */
let decalTete: Vector3 | null = null
/** Sur la tête, elle est penchée en arrière ; dans les mains et dans le tiroir, on la tient à plat. */
const PENCHEE = new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), -0.22)
/** À plat, son milieu au repos : le bout de la visière (vers +z), le rayon du bandeau, la hauteur sous le milieu. */
const VISIERE = new Vector3(0, -0.035, 0.175), BANDEAU = 0.158
let dessousCq = 0.08
const HAUT = new Vector3(0, 1, 0)

async function casquetteLibre(): Promise<Mesh> {
  const piece = await Piece.lire(await res.glb('plume/casquette.glb'), (await res.fiche('plume/casquette.json')) as FichePiece)
  let peau: SkinnedMesh | undefined
  piece.scene.traverse((o) => { if ((o as SkinnedMesh).isSkinnedMesh) peau = o as SkinnedMesh })
  // La page reçoit des modèles allégés (quantifiés : outils/alleger.ts) : les sommets en flottants, puis à leur place.
  const geo = new BufferGeometry()
  for (const nom of ['position', 'normal', 'uv']) {
    const a = peau!.geometry.getAttribute(nom)
    if (!a) continue
    const f = new Float32Array(a.count * a.itemSize)
    for (let i = 0; i < a.count; i++) for (let k = 0; k < a.itemSize; k++) f[i * a.itemSize + k] = a.getComponent(i, k)
    geo.setAttribute(nom, new BufferAttribute(f, a.itemSize))
  }
  if (peau!.geometry.index) geo.setIndex(peau!.geometry.index.clone())
  piece.scene.updateMatrixWorld(true)
  // (allégée, la mise à l'échelle des sommets passe dans l'os qui les porte : on la reprend de lui, au repos)
  const i = peau!.geometry.getAttribute('skinIndex')?.getX(0) ?? 0
  const sk = peau!.skeleton
  geo.applyMatrix4(new Matrix4().multiplyMatrices(sk.bones[i].matrixWorld, sk.boneInverses[i]).multiply(peau!.bindMatrix))
  geo.computeBoundingBox()
  decalTete = geo.boundingBox!.getCenter(new Vector3()).sub(new Vector3(...(piece.fiche as unknown as { os: { head: { tete: [number, number, number] } } }).os.head.tete))
  geo.center()
  geo.applyQuaternion(PENCHEE.clone().invert())
  geo.computeBoundingBox()
  const m = new Mesh(geo, new MeshStandardMaterial({ map: await R.image(PNG['../modele/plume/casquette.png']), roughness: 0.8 }))
  m.castShadow = true
  m.scale.setScalar(plume.racine.getWorldScale(new Vector3()).x)
  dessousCq = -geo.boundingBox!.min.y * m.scale.x
  return m
}
const surLaTete = () => plume.versMonde(decalTete!.clone().applyQuaternion(plume.tour('head')).add(plume.position('head')))
const tourTete = () => plume.racine.quaternion.clone().multiply(plume.tour('head')).multiply(PENCHEE)
/** Un point devant quelqu'un : `haut` depuis ses épaules, `loin` devant lui (il suit son corps). */
const devantLui = (b: Personnage, haut: number, loin: number) => () => {
  const e = b.position('upperArmL').lerp(b.position('upperArmR'), 0.5)
  return b.versMonde(new Vector3(0, e.y + haut, loin))
}
/** À plat, la visière tournée de `a` depuis l'avant de quelqu'un (0 : elle pointe devant lui ; π : vers lui). */
const visiereA = (b: Personnage, a: number, leve = 0) => () => b.racine.getWorldQuaternion(new Quaternion()).multiply(new Quaternion().setFromAxisAngle(HAUT, a)).multiply(new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), leve))

/** La casquette va vers un point (qui peut bouger), en `duree` secondes, en montant de `arc` en route ; elle le suit ensuite. */
function capVers(cible: () => Vector3, duree: number, q: () => Quaternion, arc = 0): Promise<void> {
  return new Promise((tenir) => Object.assign(cq!, { de: cq!.m.position.clone(), cible, t: 0, duree, arc, tenir, qDe: cq!.m.quaternion.clone(), q }))
}
/** Une main va prendre (`ou`), ou tout ce que tient quelqu'un est lâché. */
function prendre(b: Personnage, cote: 'L' | 'R', ou: Prise['ou']): void { prisesCq.push({ b, cote, ou, k: 0, cible: 1 }) }
function lacher(b: Personnage, ou?: Prise['ou']): void { for (const p of prisesCq) if (p.b === b && (!ou || p.ou === ou)) p.cible = 0 }
/** À deux mains : la main qui tenait la visière glisse sur le côté (elle ne lâche la visière qu'une fois arrivée). */
function aDeuxMains(b: Personnage): void { prendre(b, 'L', 'cote'); prendre(b, 'R', 'cote') }

/** Le tiroir, la casquette puis les mains, à chaque image (après vivre() : les corps sont posés). */
function imageCasquette(dt: number): void {
  tiroir?.image(dt)
  for (const x of nuages) { x.t += dt; x.m.position.addScaledVector(x.v, dt); x.m.scale.setScalar(1 + x.t * 2); (x.m.material as MeshStandardMaterial).opacity = Math.max(0, 0.8 * (1 - x.t / 1.2)) }
  for (const x of nuages.filter((y) => y.t > 1.2)) x.m.removeFromParent()
  nuages.splice(0, nuages.length, ...nuages.filter((y) => y.t <= 1.2))
  if (cq) {
    cq.t += dt
    const u = Math.min(1, cq.t / cq.duree), s = u * u * (3 - 2 * u)
    cq.m.position.lerpVectors(cq.de, cq.cible(), s)
    cq.m.position.y += cq.arc * Math.sin(Math.PI * u)
    cq.m.quaternion.slerpQuaternions(cq.qDe, cq.q(), s)
    cq.m.updateMatrixWorld(true)
    if (u >= 1 && cq.tenir) { const f = cq.tenir; cq.tenir = undefined; f() }
  }
  for (const p of prisesCq) {
    p.k += Math.sign(p.cible - p.k) * Math.min(Math.abs(p.cible - p.k), dt / 0.35)
    if (p.ou === 'poignee') mainVers(p.b, p.cote, tiroir!.poignee(), new Vector3(0, -0.5, 0.86), new Vector3(0, -0.86, 0.5), p.k)
    else if (!cq) continue
    else if (p.ou === 'visiere') mainVers(p.b, p.cote, cq.m.localToWorld(VISIERE.clone()), new Vector3(0, -1, 0.1), new Vector3(0, -0.15, 1), p.k)
    else mainAuCote(p.b, p.cote, cq.m.position, BANDEAU * cq.m.scale.x, p.k)
  }
  const arrivee = (p: Prise) => prisesCq.some((x) => x.b === p.b && x.cote === p.cote && x.ou === 'cote' && x.k >= 1)
  prisesCq = prisesCq.filter((p) => (p.cible || p.k > 0) && !(p.ou === 'visiere' && arrivee(p)))
}
/** De combien (en cm) la casquette tenue entre dans une tête, et laquelle : pour les robots (Jérémie, 22/12 : « la casquette
 *  passe dans la tête »). Les têtes sont les œufs des fiches ; 0 : elle ne touche rien. */
function casquetteDansTete(): { cm: number; qui: string; pose: boolean } | null {
  if (!cq || !cq.m.visible) return null
  const a = cq.m.geometry.getAttribute('position'), p = new Vector3(), barnabe = decor?.gens.get('barnabe')?.b
  let cm = 0, qui = ''
  for (const b of [plume, ...(barnabe ? [barnabe] : [])]) {
    const q0 = b.pointPorte('head', new Vector3()), t = b.tour('head').invert()
    const oeufs = b.fiche.volumes.filter((v) => v.os === 'head' && v.genre === 'corps' && v.k === 'e')
    for (let i = 0; i < a.count; i += 2) {
      b.duMonde(cq.m.localToWorld(p.fromBufferAttribute(a, i))).sub(q0).applyQuaternion(t)
      for (const v of oeufs) {
        const r = v.r as number[], c = v.c!, k = Math.hypot((p.x - c[0]) / r[0], (p.y - c[1]) / r[1], (p.z - c[2]) / r[2])
        const d = (1 - k) * Math.min(...r) * 100
        if (d > cm) { cm = d; qui = `${b.id}.${v.id}` }
      }
    }
  }
  return { cm: Math.round(cm * 10) / 10, qui, pose: poseSurTete }
}
async function porterCasquette(): Promise<void> {
  if (casquette) return
  const piece = await Piece.lire(await res.glb('plume/casquette.glb'), (await res.fiche('plume/casquette.json')) as FichePiece), map = await R.image(PNG['../modele/plume/casquette.png'])
  if (casquette) return
  const c = plume.porter(piece)
  casquette = c
  c.material = new MeshStandardMaterial({ map, roughness: 0.8 })
  c.castShadow = true
  // Celle qu'on tenait ne s'en va qu'une fois l'autre en place : elle ne disparaît pas entre les deux.
  if (cq) { cq.m.removeFromParent(); cq = null }
}
/** Tout remettre comme avant la scène (nouvelle partie). */
function reposerCasquette(): void {
  if (tiroir) { tiroir.ouvert = tiroir.k = 0; tiroir.image(0) }
  prisesCq = []
  regardeCasquette = sceneCasquette = poseSurTete = false
  viePlume.tenir('pencher', 0)
  viePlume.tenir('accroupir', 0)
}
/** Un petit nuage de poussière (elle a dormi longtemps dans le tiroir), soufflé vers `vers`. */
const nuages: { m: Mesh; v: Vector3; t: number }[] = []
function poussiere(p: Vector3, vers: Vector3): void {
  for (let i = 0; i < 12; i++) {
    const m = new Mesh(new SphereGeometry(0.014 + 0.01 * Math.random(), 8, 6), new MeshStandardMaterial({ color: '#D9CBB0', transparent: true, opacity: 0.8, roughness: 1 }))
    m.position.copy(p).add(new Vector3(Math.random() - 0.5, 0.35, Math.random() - 0.5).multiplyScalar(0.2))
    const a = Math.random() * Math.PI * 2
    nuages.push({ m, v: new Vector3(Math.cos(a) * 0.1, 0.06 + Math.random() * 0.12, Math.sin(a) * 0.1).addScaledVector(vers, 0.12 + 0.12 * Math.random()), t: 0 })
    R.monde.add(m)
  }
}
/** Le tiroir vu de face et d'un peu haut : Barnabé à gauche, la place de Plume à droite, rien devant. */
const vueDuTiroir = (): number[] => {
  const o = tiroir!.monde(0.0, 1.12, 1.4), c = tiroir!.monde(0.0, 0.42, 0.18)
  return [o.x, o.y, o.z, c.x, c.y, c.z, 50]
}
/**
 * Où Plume se tient devant le tiroir, pour attendre comme pour l'ouvrir : mesuré à la sonde (23/12). Plus près du
 * casier, sa main droite y entre ; plus à droite, sa main gauche ou sa queue entre dans le comptoir.
 */
const placeDuTiroir = (): Vector3 => tiroir!.monde(0.45, 0, 0.5).setY(0)
/** Barnabé parle du tiroir : on le voit bien, de face ; Plume s'écarte pour ne pas le cacher. */
function montrerLeTiroir(): void {
  void cam.aller(vueDuTiroir(), 1.4)
  void sautiller(jalonner([plume.racine.position.clone().setY(0), placeDuTiroir()], 0.36)).then(() => seTourner(tiroir!.monde(0.1, 0, 1.2)))
}
/** Plume et Barnabé face à face, la casquette entre eux. */
const VUE_CASQUETTE = [0.3, 1.02, 1.95, -0.1, 0.7, 0.2, 46]
/** Où Plume se tient : devant Barnabé, à côté de son tabouret ; puis tout près, pour qu'il la coiffe. */
const FACE_A_LUI = new Vector3(0.43, 0, 0.12), TOUT_PRES = new Vector3(0.05, 0, 0.14)
/** Plume se tourne vers un point, sans à-coup. */
const seTourner = (p: Vector3) => { versLacet = Math.atan2(p.x - plume.racine.position.x, p.z - plume.racine.position.z) }

/** Le tiroir touché : Plume l'ouvre par la poignée, prend la casquette par la visière, la regarde, l'apporte à Barnabé. */
async function casquetteDuTiroir(n: number): Promise<void> {
  const b = decor!.gens.get('barnabe')!, T = tiroir!
  b.vie.libre = viePlume.libre = false
  sceneCasquette = true
  void cam.aller(vueDuTiroir(), 0.8)
  // À droite du tiroir (vue de la salle) : elle ne cache rien, et le tiroir s'ouvre à côté d'elle.
  // (déjà à sa place d'attente, elle n'en bouge pas : un trajet nul lui ferait faire un tour sur elle-même)
  const place = placeDuTiroir()
  if (plume.racine.position.clone().setY(0).distanceTo(place) > 0.05) await sautiller(jalonner([plume.racine.position.clone().setY(0), place], 0.36))
  encore(n)
  seTourner(T.monde(0, 0, 0.3))
  viePlume.tenir('accroupir', 0.6)
  viePlume.tenir('pencher', 0.5)
  if (!cq) {
    const m = await casquetteLibre()
    encore(n)
    // La visière vers Plume : c'est par là qu'elle la prendra.
    const q = () => T.groupe.getWorldQuaternion(new Quaternion()).multiply(new Quaternion().setFromAxisAngle(HAUT, 1.35))
    const cible = () => T.fond().add(new Vector3(0, dessousCq + 0.004, 0))
    m.visible = false
    R.monde.add(m)
    cq = { m, de: cible(), cible, t: 1, duree: 1, arc: 0, qDe: q(), q }
  }
  prendre(plume, 'L', 'poignee')
  await attendre(0.5)
  encore(n)
  T.ouvert = 1
  while (!T.montre) await attendre(0.03)
  encore(n)
  cq.m.visible = true
  regardeCasquette = true
  await attendre(0.25)
  lacher(plume, 'poignee')
  await attendre(0.7)          // on la voit bien, au fond du tiroir
  encore(n)
  prendre(plume, 'L', 'visiere')
  await attendre(0.5)
  encore(n)
  // Elle sort tout droit, au-dessus du tiroir ; puis seulement elle vient devant Plume.
  // Elle se redresse d'abord : penchée, son visage serait au-dessus de la casquette qui monte.
  // (un peu vers la salle : la deuxième main vient la prendre du côté du casier)
  const fond = T.fond(-0.03), sortie = fond.clone().lerp(T.poignee(-0.03), 0.45).setY(fond.y + 0.27), q0 = cq.m.quaternion.clone()
  viePlume.tenir('pencher', 0, 0.3)
  viePlume.tenir('accroupir', 0, 0.6)
  await attendre(0.12)
  await capVers(() => sortie, 0.8, () => q0)
  encore(n)
  // Elle la regarde, tenue à deux mains devant elle : une casquette de facteur ! Elle se tourne vers la salle en la
  // prenant : face au casier, sa main droite entrait dedans (sonde, 23/12) ; et on voit mieux son visage.
  seTourner(T.monde(0, 0, 0.68))
  void attendre(0.45).then(() => { if (n === partie) aDeuxMains(plume) })
  await capVers(devantLui(plume, -0.09, 0.42), 0.7, visiereA(plume, 0, -0.12))
  encore(n)
  T.ouvert = 0
  void viePlume.jouer('oui', 0.4)
  await attendre(0.9)
  encore(n)
  // Elle l'apporte à Barnabé, qui la prend à deux mains.
  void cam.aller(VUE_CASQUETTE, 1.2)
  void capVers(devantLui(plume, -0.09, 0.41), 0.4, visiereA(plume, 0))
  await sautiller(jalonner([plume.racine.position.clone().setY(0), FACE_A_LUI], 0.3))
  encore(n)
  seTourner(b.b.racine.getWorldPosition(new Vector3()))
  await attendre(0.3)
  b.vie.tenir('pencher', 0.35)
  void capVers(devantLui(plume, -0.07, 0.44), 0.5, visiereA(plume, 0))
  prendre(b.b, 'L', 'cote')
  prendre(b.b, 'R', 'cote')
  await attendre(0.6)
  encore(n)
  lacher(plume)
  b.vie.tenir('pencher', 0)
  await capVers(chezBarnabe(b.b), 0.8, visiereA(b.b, Math.PI))
  encore(n)
}
const chezBarnabe = (b: Personnage) => devantLui(b, -0.16, 0.42)

/** Barnabé la tourne dans ses mains, la lève et souffle la poussière. */
async function soufflerLaPoussiere(n: number): Promise<void> {
  const b = decor!.gens.get('barnabe')!, ici = chezBarnabe(b.b)
  await capVers(ici, 0.7, visiereA(b.b, Math.PI - 0.6, 0.25))
  encore(n)
  await capVers(ici, 0.9, visiereA(b.b, Math.PI + 0.6, 0.25))
  encore(n)
  await capVers(devantLui(b.b, -0.03, 0.48), 0.6, visiereA(b.b, Math.PI, 0.2))
  encore(n)
  b.vie.tenir('pencher', 0.25)
  await attendre(0.35)
  poussiere(cq!.m.position, new Vector3(0, 0, 1).applyQuaternion(b.b.racine.getWorldQuaternion(new Quaternion())))
  await attendre(0.7)
  encore(n)
  b.vie.tenir('pencher', 0)
  await capVers(ici, 0.6, visiereA(b.b, Math.PI))
  encore(n)
}
/** Plume s'approche et baisse la tête ; Barnabé lève la casquette au-dessus d'elle, puis la pose. */
async function coifferPlume(n: number): Promise<void> {
  const b = decor!.gens.get('barnabe')!
  // D'abord il la lève, plus haut que la tête de Plume ; elle vient dessous et se penche ; puis elle descend.
  // (en passant au large de son propre museau)
  regardeCasquette = false
  await capVers(devantLui(b.b, -0.14, 0.5), 0.35, visiereA(b.b, Math.PI))
  encore(n)
  await capVers(() => devantLui(b.b, 0, 0.52)().setY(plume.position('head').y * plume.racine.scale.x + 0.52), 0.8, visiereA(b.b, Math.PI))
  encore(n)
  // (tout droit : `contourner` la ferait tourner le dos pour passer au large du tabouret, qu'elle ne touche pas)
  await new Promise<void>((tenir) => { trajet = { s: enRoute([plume.racine.position.clone().setY(0), TOUT_PRES], plume, viePlume, { vole: false }), t: 0, tenir } })
  encore(n)
  seTourner(b.b.racine.getWorldPosition(new Vector3()))
  viePlume.tenir('pencher', 0.4)
  b.vie.tenir('pencher', 0.8)
  await capVers(() => surLaTete().add(new Vector3(0, 0.17, 0)), 0.6, tourTete)
  encore(n)
  poseSurTete = true
  await capVers(surLaTete, 0.6, tourTete)
  encore(n)
  await porterCasquette()
  encore(n)
  lacher(b.b)
  b.vie.tenir('pencher', 0)
  b.vie.libre = viePlume.libre = true
  viePlume.tenir('pencher', 0)
  await attendre(0.5)
  void viePlume.jouer('joie')
  await attendre(1)
  sceneCasquette = false
}

/** Ce qui se voit quand le moteur a répondu au geste (avant la suite du moment). */
async function issueMontree(n: number, f: Faire, t: Touchable, o: Issue): Promise<void> {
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
async function direArrivee(n: number, revenir = false): Promise<void> {
  if (APRES && !ditsArrivee.has(ARRIVEE.texte)) { ditsArrivee.add(ARRIVEE.texte); await dire(n, ARRIVEE.qui, ARRIVEE.texte) }
  if (COURRIER || APRES) return
  // Un petit indice de lettre cachée (en arrivant ; `geste` : aussi après un geste), puis le but suivant, s'il est nouveau ici.
  let seul = false
  if (!auDodo() && !ENQUETE) for (const a of ARRIVEES_PROLOGUE) {
    if ((revenir && !a.geste) || a.lieu !== etat.lieu || ditsArrivee.has(a.dit.cle) || !evalCondition(H, etat, seance.ctx, a.si)) continue
    ditsArrivee.add(a.dit.cle)
    seul ||= !!a.seul
    if (revenir) await revenirEnVue(n)
    voix.libre(dire(n, a.dit.qui, a.dit.texte, true))     // l'enfant a la main tout de suite
  }
  const b = butIci()
  // Déjà dit : on laisse l'enfant montrer qu'il sait où aller (la relance attend).
  if (!b || !butDit.aDire(etapeDuBut(b), revenir) || seul) return
  // Après un geste : Plume revient au milieu de l'image pour le dire (à la poste, le plan montre déjà tout).
  if (revenir && etat.lieu !== 'village.poste') await revenirEnVue(n)
  voix.libre(direBut(n, b))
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
  let ou = new Vector3(ici.plume[0], 0, ici.plume[1]).lerp(new Vector3(ici.vue[3], 0, ici.vue[5]), 0.3)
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

let essaye = false
const garderPartie = () => APRES || !!MOTS_CHOISIS || garder(etat, COURRIER ? { lues: [...lues], heure: ditHeure ? ['1'] : [], fini: courrierFini ? ['1'] : [] } : { dits: [...ditsArrivee] })
/** Une partie : on se promène tant qu'on veut (le moteur dit ce qui est ouvert, et ce qu'il y a à faire). */
async function promenade(n: number, depart0: string | null): Promise<void> {
  // Repris à la poste après le tiroir : Plume a déjà la casquette de Barnabé sur la tête.
  if (COURRIER || etat.joues['fin-du-prologue']) await porterCasquette()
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
  await direEnsuite('arrivee')
  for (;;) {
    encore(n)
    garderPartie()
    if (!SANS_ANNEXES && !COURRIER && albumAPresenter() && !etat.enCours && !auDodo()) { await jouerAnnexe(n, 'album'); continue }
    if (!SANS_ANNEXES && !COURRIER && !etat.enCours && horlogeAPresenter() && !aJouerSeul() && !auDodo()) { await jouerAnnexe(n, 'horloge'); continue }
    if (!SANS_ANNEXES && !COURRIER && reponseLa && jeuxDeLaPoste() && !auDodo()) { await jouerAnnexe(n, 'reponse'); respirer(); continue }
    // À la poste, un jeu se propose AVANT la question de Barnabé (« Ta tournée est finie ? ») : après, ce serait le soir.
    if (!SANS_ANNEXES && !COURRIER && jeuxDeLaPoste() && !etat.enCours && !aDonnerIci().length && lettresDeLaRue() && !etat.joues['fin-du-prologue']) {
      const jeu = [params.get('annexe') ?? '', TROUVES, CARTE, BLAGUES].find((j) => (j === TROUVES || j === CARTE || (j === BLAGUES && blaguesOuvertes())) && peutProposer(j))
      if (jeu) { await jouerAnnexe(n, jeu); respirer(); continue }
    }
    const seul = aJouerSeul()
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
    if (voulu === BATEAU_PAPIER && !essaye) { essaye = true; await jouerAnnexe(n, `${JEU_JARDIN}:bateau`); respirer(); continue }
    const annexe = SANS_ANNEXES || COURRIER || auDodo() ? null : albumAPresenter() ? 'album' : propose.find((jeu) => jeu === voulu) ?? propose[0]
    if (annexe) { await jouerAnnexe(n, annexe); if (annexe !== 'album') respirer(); continue }
    // Une autre bouteille est arrivée depuis la dernière visite : le Capitaine le dit, une fois.
    if (!bouteilleVue && bouteilleLa()) { bouteilleVue = true; await dire(n, ENCORE_UNE.qui, ENCORE_UNE.texte, true) }
    // La question de Barnabé attend de près : le plan large revient, pour que Milo et le mur de cartes restent à portée de doigt.
    if (etat.enCours && jeuxDeLaPoste()) void cam.aller(planLarge(), 0.9)
    if (aDire) { const quoi = aDire as 'arrivee' | 'geste'; aDire = null; await direArrivee(n, quoi === 'geste') }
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
    if (APRES) relancer(toucheIci, [...DELAIS.map((apres) => ({ apres, dire: () => { const r = OU_ALLER[!annexes.aReussi(FACADES) ? 'facades' : !annexes.aReussi(SOUHAITS) ? 'souhaits' : !annexes.aReussi(MARELLE) ? 'marelle' : !annexes.aReussi(BLAGUES) ? 'blagues' : 'promenade']; return suspendre(dire(n, r.qui, r.texte, true)) } })), { apres: DELAIS[1], dire: () => chemins(n, true) }], () => !!voix.parle)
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
    // Une boîte touchée : on la lit de près ; puis on revient, ou on y glisse la lettre choisie.
    if (t.vers.startsWith('lire:')) {
      nav.cacher()
      // Une lettre en main : toucher la boîte l'y glisse, tout de suite (Jérémie, 23/12) ; sinon, on lit son nom de près.
      const c = t.vers.slice(5), donnee = choisie && !COURRIER ? (boitesALire(ouverts()), livrer.get(c)) : undefined
      if (donnee) boiteLue = true
      const suite = donnee ?? (await lireBoite(n, c))
      if (!suite) continue
      t = suite
    }
    if (t.vers.startsWith('annexe:')) { nav.cacher(); await jouerAnnexe(n, t.vers.slice(7)); respirer(); continue }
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
      await issueMontree(n, f, t, g.issues.find((o) => o.id === issue)!)
      // Une mauvaise boîte : la lettre revient dans la sacoche, le moment se rejouera (rien n'a changé).
      const w2 = waiting(H, etat, seance.ctx)
      if (f.case && w2?.pas.t === 'geste' && w2.quittable) { etat = leave(H, etat, seance.ctx); choisie = null }
      await derouler(n)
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
// ─── L'enquête : les visites (lot JE2) ───────────────────────────────────────────────────────────────────────────
const visites = new Visites(cam)
/** Un chemin qui ne mène pas aux visites. PROPOSÉ. */
const PLUS_TARD = { qui: 'plume', texte: 'Plus tard ! D’abord, on cherche qui écrit en violet.' }
/** Une partie d'essai (ou sans point de reprise) : les trois questions sont au tableau de la poste, Plume est sur la place. */
function enqueteCommencee(): Etat {
  const bilan = (lieu: 'alpage' | 'observatoire') => souvenirs.bilan(lieu) ?? 'protege'
  const nuit = { voie: voieDeLaNuit(params.get('voie'), souvenirs.voie()), alpage: bilan('alpage'), observatoire: bilan('observatoire'), pomme: true, poeme: true }
  // `&poeme=signer|sans-nom` (`&soir`) : Plume revient de chez Pépin, le poème dans la sacoche (lot JE5).
  const poeme = params.get('poeme')
  if (poeme) return partieDuPoeme(nuit, poeme === 'sans-nom' ? 'sans-nom' : 'signer', params.has('soir'))
  const e = partieDuMystere(nuit, 'matin')
  return e.lieu === 'village.place' ? e : play(H, e, CTX, { type: 'aller', vers: 'village.place' })
}
async function lEnquete(n: number): Promise<void> {
  await porterCasquette()
  if (etat.lieu === 'village.poste') etat = aller(etat, { type: 'aller', vers: 'village.place' })
  const depart0 = seance.etat
  await arriver(n, etat.lieu, null)
  majDecor()
  await direArrivee(n)
  for (;;) {
    encore(n)
    // La clochette des gardiens, lue dans l'album (jeu 17) : Plume s'en souviendra la nuit du guet. Un bonus, jamais nécessaire.
    if (clochetteLue()) {
      const a = listActions(H, etat, seance.ctx).find((x) => x.type === 'jouer' && x.moment === 'la-clochette-de-l-album')
      if (a) { etat = play(H, etat, seance.ctx, a); noter('la clochette de l’album est retenue') }
    }
    garderPartie()
    const toucheIci = attendreToucher(), but = params.has('calme') ? null : butIci()
    if (but) relancer(toucheIci, butDit.relances(() => suspendre(direBut(n, but)), [() => chemins(n, true)]), () => !!voix.parle)
    const t = await toucheIci
    encore(n)
    pret = false
    touche = null
    nav.cacher()
    noter(`touché : ${t.vers}`)
    if (t.vers.startsWith('lire:')) { await lireBoite(n, t.vers.slice(5)); continue }
    if (t.vers.startsWith('annexe:')) { await jouerAnnexe(n, t.vers.slice(7)); continue }
    if (t.vers.startsWith('jouer:')) {
      await visiter(n, t.vers.slice(6))
      // Le secret gardé, Pépin rencontré et son poème donné : il n'y a plus rien à chercher, la journée est finie.
      if (POEMES[t.vers.slice(6)] && etat.joues['c-est-un-secret'] && !etat.enCours) return finDeLEnquete(n, depart0)
      continue
    }
    const attendu = butIci()?.vers, de = etat.lieu
    await partir(n, t)
    etat = aller(etat, { type: 'aller', vers: t.vers })
    encore(n)
    if (etat.lieu === 'village.poste') {
      souvenirs.retenir(H, depart0, etat)
      garderPartie()
      if (ENCHAINE) return signalerFin({ vers: 'poste' }, etat)
      // Seule, la page n'a pas la poste de l'enquête : on ressort sur la place.
      noter('la poste : la page de l’enquête (poste-mystere) prend la suite')
      etat = aller(etat, { type: 'aller', vers: 'village.place' })
    }
    butDit.deplacer(etat.lieu, attendu)
    await arriver(n, etat.lieu, de)
    majDecor()
    await direArrivee(n)
  }
}
// Le poème de Pépin (lot JE5, src/poeme-rosalie.ts).
const poeme = new PoemeDeRosalie()
let papierBleu: Group | null = null
async function donnerLePoeme(h: Hote): Promise<void> {
  papierBleu ??= (await chargerObjets(R, res, (c) => PNG['../modele/' + c], ['qg_poeme_bleu']))('qg_poeme_bleu')
  const laPlace = ici.lieu === 'village.place', r = decor!.gens.get('rosalie')!.b.racine.position
  await poeme.jouer(h, {
    papier: papierBleu, volants,
    vue: laPlace ? [r.x - 2.3, 1.4, r.z + 2.5, r.x + 0.15, 0.72, r.z + 0.4] : VUE_ROSALIE,
    plume: laPlace ? [r.x + 0.5, r.z + 1.15] : PLUME_ROSALIE,
    flute: (oui) => musiqueIci(oui ? 'flute-pepin' : null, 0.22, 1.2),
  })
}
/** Un moment de l'enquête, du premier mot au dernier. */
async function finDeLEnquete(n: number, depart0: Etat): Promise<void> {
  voix.couper()
  await finDeJournee({ jour: 'enquete', etat, dire: (q, t) => voix.dire(q, t), vite: VITE > 1, muet: params.has('muet') })
  encore(n)
  souvenirs.retenir(H, depart0, etat)
  if (ENCHAINE) return signalerFin({ vers: 'fete' }, etat)
  noter('l’enquête est finie : les préparatifs de la fête prennent la suite')
}
async function visiter(n: number, moment: string): Promise<void> {
  voix.couper()
  choisie = null
  etat = begin(H, etat, seance.ctx, listActions(H, etat, seance.ctx).find((a) => a.type === 'jouer' && a.moment === moment)!)
  if (POEMES[moment]) sacoche()
  noter(`le moment « ${moment} » commence`)
  const garde = <X>(p: Promise<X>): Promise<X> => p.then((x) => { encore(n); return x })
  visites.voirLeCapitaine = () => garde(versLeCapitaine(n))
  let dernier = false
  const hote: Hote = {
    cam, version: VERSION, plume,
    attente: () => waiting(H, etat, seance.ctx),
    avancer: (issue) => { etat = step(H, etat, seance.ctx, issue); majDecor() },
    dire: (qui, texte, consigne = false) => { dernier = consigne; return dire(n, qui, texte, consigne) },
    libre: (p) => voix.libre(suspendre(p)),
    taire: () => voix.couper(),
    parle: () => !!voix.parle,
    lireEnsemble: (texte) => { voix.couper(); void voix.dire('plume', texte, { lireEnsemble: true }) },
    attendre: (s) => garde(attendre(s)),
    venir: async (ou, vers) => {
      const la = new Vector3(ou[0], 0, ou[1]), d = plume.racine.position.clone().setY(0)
      if (d.distanceTo(la) > 0.1) await garde(sautiller(jalonner([d, la], 0.4)))
      lacet = Math.atan2(vers[0] - la.x, vers[1] - la.z)
    },
    gens: (id) => decor?.gens.get(id),
  }
  if (POEMES[moment]) await donnerLePoeme(hote)
  else await visites.jouer(hote, albumPhotos)
  encore(n)
  if (moment === 'la-page-des-gardiens') annexes.voir(PAGE_DES_GARDIENS_LUE)          // l'album du Capitaine est ouvert (jeu 17)
  noter(`le moment « ${moment} » est fini`)
  if (moment === 'la-page-des-gardiens') await revenirEnVue(n)
  else await cam.aller(planLarge(), 1.1)
  encore(n)
  // Chez Rosalie, l'enfant vient d'entendre « Touche le carnet » : le but dit la même chose, on ne le répète pas tout de suite.
  const b = butIci()
  if (b && dernier && moment === 'chez-rosalie') { butDit.dit(etapeDuBut(b)); return }
  await direArrivee(n, true)
}

// ─── La fin d'une journée de courrier ────────────────────────────────────────────────────────────────────────
let ditRentrer = 0
/** L'enfant a dit « J'ai fini » : au retour, c'est un nouveau jour. */
let courrierFini = false
/** Le jour et l'arrivée où Barnabé a déjà demandé pour le petit mot qui reste. */
let arriveeCourrier = 0, motDemande = -1
/** Tout est remis : hors de la poste, Plume dit d'y revenir (une fois) ; à la poste, Barnabé est content, et l'enfant
 *  choisit : un autre jour de courrier (s'il en attend), ou finir. null : la journée continue. */
async function finDuCourrier(n: number): Promise<'encore' | 'fini' | null> {
  const parler = (r: { qui: string; texte: string }, consigne = false) => dire(n, r.qui, r.texte, consigne)
  const finie = journeeFinie(etat)
  const reste1 = lettresEnMain(etat)
  if (reste1.some((l) => !estPetitMot(l))) return null
  // Il ne reste qu'un petit mot : il peut attendre demain. Demandé en revenant à la poste, pas juste après l'avoir reçu,
  // et pas s'il est déjà en main (l'enfant est en train de le faire).
  if (reste1.length) {
    if (etat.lieu !== 'village.poste' || arriveeCourrier < 1 || motDemande === arriveeCourrier || choisie) return null
    motDemande = arriveeCourrier
    const jour = etat.moment !== 'soir'
    await parler(jour ? PAROLES.MOT_RESTE_JOUR : PAROLES.MOT_RESTE, true)
    const id = await montrerBoutons([{ id: 'mot', texte: '✉️ Je le fais maintenant' }, ...(jour ? [{ id: 'soir', texte: '🌙 J’attends le soir' }] : []), { id: 'fini', texte: 'Demain. J’ai fini' }])
    encore(n)
    noter(`courrier : ${id}`)
    if (id === 'soir') { await passerLHeure(n); return 'encore' }
    if (id !== 'fini') return null
    return finirLeCourrier(n)
  }
  if (etat.lieu !== 'village.poste') {
    if (ditRentrer !== etat.jour) { ditRentrer = etat.jour; await parler(PAROLES.RENTRER, true) }
    return null
  }
  // Un colis attend son étiquette : Barnabé le demande (sauf s'il vient de l'annoncer), avant de finir la journée.
  const aEcrire = listActions(H, etat, seance.ctx).find((a) => a.type === 'jouer' && estEtiquetage(a.moment))
  if (aEcrire) {
    if (colisAnnonce) colisAnnonce = false
    else await parler(PAROLES.COLIS_RESTE, true)
    const id = await montrerBoutons([{ id: 'colis', texte: '🏷️ J’écris l’étiquette' }, { id: 'fini', texte: 'Plus tard. J’ai fini' }])
    encore(n)
    noter(`courrier : ${id}`)
    if (id === 'fini') return finirLeCourrier(n)
    if (id === 'colis') await commencerEtiquette(n, (aEcrire as { moment: string }).moment)
    return 'encore'
  }
  const recues = new Set(etat.journal.flatMap((x) => x.evenements).map((v) => v.avec?.quoi))
  const reste = (seance.ctx.arrivages ?? []).some((id) => !recues.has(id))
  if (finie) await parler(PAROLES.BILAN)
  if (!reste) await parler(PAROLES.PLUS_RIEN)
  const id = await montrerBoutons([...(reste ? [{ id: 'encore', texte: '📬 Encore du courrier' }] : []), { id: 'fini', texte: 'J’ai fini' }])
  encore(n)
  noter(`courrier : ${id}`)
  if (id !== 'encore') return finirLeCourrier(n)
  await fondu(1)
  encore(n)
  arriveeCourrier = 0
  motDemande = -1
  await passerLesJours(n, jusquAuCourrier(etat, seance.ctx))
  await arriver(n, etat.lieu, 'village.place')
  majDecor()
  return 'encore'
}

// ─── Un colis à étiqueter (src/colis.ts) : Barnabé dicte un mot des dictées, l'enfant l'écrit (src/ecrire.ts) ──────
/** Barnabé vient d'annoncer le colis en donnant le courrier, et il n'y avait pas de lettre : la question suit aussitôt. */
let colisAnnonce = false
/** Le gros colis du petit mot d9-3 : par terre, ou déjà rangé contre le comptoir. */
const grosColisLa = (): GrosColis => (motsFaitsAujourdhui(etat).includes('courrier.d9-3') ? 'range' : etat.sacoche.includes('courrier.d9-3') ? 'par-terre' : null)
async function commencerEtiquette(n: number, moment: string): Promise<void> {
  const a = listActions(H, etat, seance.ctx).find((x) => x.type === 'jouer' && x.moment === moment)
  if (!a) return
  await voix.place()
  encore(n)
  noter(`le moment « ${moment} » commence`)
  etat = begin(H, etat, seance.ctx, a)
  await derouler(n)
  sacoche()
  await revenirEnVue(n)
}
/** Rend faux si l'enfant a arrêté : le colis attend, avec le même mot. */
async function etiqueter(n: number, id: string, defi: string): Promise<boolean> {
  const mot = dictatedWord(H, etat, defi)
  if (!mot) throw new Error(`Aucun mot à dicter pour ${id}`)
  const premier = !Object.keys(etat.joues).some(estEtiquetage)
  void cam.aller(colis.vue(), 1.2)
  const reussi = await suspendre(ecrireMot({
    mot, qui: 'barnabe', titre: 'Écris le mot sur l’étiquette.', ...(premier ? { avant: PAROLES.MOT_SECRET.texte } : {}),
    dire: Object.assign((qui: string, texte: string) => direAnnexe(n, qui, texte), { couper: () => voix.couper() }),
  }))
  encore(n)
  noter(`l'étiquette de ${id} : ${reussi ?? 'arrêtée'}`)
  if (!reussi) return false
  await colis.poserLeMot(id, mot)
  encore(n)
  void feter('joie', 0.6)
  await attendre(0.8)
  encore(n)
  void cam.aller(planLarge(), 1.2)
  await colis.ranger(id, colisDuJour(etat).length, grosColisLa())
  encore(n)
  return true
}

// ─── Attendre l'heure que dit un petit mot : le bouton écrit « Attendre le soir » (le soir : « demain matin ») ──────
// Un petit mot lu dans la sacoche, le bouton est là, quoi que dise le mot : il ne donne donc pas la réponse. Les lettres à
// porter passent d'abord : le soir est la fin de la journée, et chacun est chez lui pour recevoir son courrier.
let ditHeure = false
const boutonHeure = document.createElement('button')
boutonHeure.id = 'heure'
boutonHeure.type = 'button'
boutonHeure.hidden = true
if (COURRIER) document.body.append(boutonHeure)
boutonHeure.onclick = () => { if (!pret || !touche || aLu) return; const f = touche; touche = null; pret = false; f({ vers: 'heure' }) }
/** À chaque image : là quand l'enfant a la main et qu'un petit mot lu attend. */
function majHeure(): void {
  const la = pret && !!touche && !aLu && !lue && lettresEnMain(etat).some((l) => estPetitMot(l) && lues.has(l))
  if (boutonHeure.hidden === la) boutonHeure.hidden = !la
  const jour = $('#jour'), feuille = `${jourDeLaSemaine(etat)}|${etat.moment === 'soir' ? 'soir 🌙' : etat.moment === 'matin' ? 'matin ☀️' : 'après-midi'}`
  if (jour.dataset.jour !== feuille) { jour.dataset.jour = feuille; jour.replaceChildren(...feuille.split('|').map((x, i) => Object.assign(document.createElement(i ? 'span' : 'b'), { textContent: x }))) }
  jour.hidden = noir > 0.5 || !!aLu || !!lue || !$('#horloge-du-mot').hidden
  const texte = jourPasse(etat) ? '📅 Attendre la semaine prochaine' : etat.moment === 'soir' ? '☀️ Attendre demain matin' : '🌙 Attendre le soir'
  if (boutonHeure.textContent !== texte) boutonHeure.textContent = texte
}
async function passerLHeure(n: number): Promise<void> {
  const parler = (r: { qui: string; texte: string }) => dire(n, r.qui, r.texte, true)
  const semaine = jourPasse(etat), demain = semaine || etat.moment === 'soir'
  if (!demain && lettresEnMain(etat).some((l) => !estPetitMot(l))) return parler(PAROLES.LETTRES_DABORD)
  await fondu(1)
  encore(n)
  const apres = semaine ? semaineProchaine(etat, seance.ctx) : aller(etat, demain ? { type: 'dormir' } : { type: 'attendre', jusqua: 'soir' })
  motDemande = arriveeCourrier                                // Barnabé ne redemande pas ce que l'enfant vient de choisir
  await passerLesJours(n, apres)
  await arriver(n, etat.lieu, null)
  majDecor()
  if (!demain) await parler(PAROLES.LE_SOIR)
  else if (jourPasse(etat)) await parler(PAROLES.JOUR_PASSE)
  else if (etat.lieu !== 'village.poste') await parler(PAROLES.NOUVEAU_JOUR)
}
/** Sur le noir, le jour et l'heure où l'on arrive : « Mardi matin… » (l'enfant le lit, la voix ne le dit pas). */
async function passerLesJours(n: number, apres: Etat): Promise<void> {
  const nuits = apres.jour - etat.jour
  etat = apres
  noter(`(l'heure passe) jour ${etat.jour}, ${etat.moment}`)
  const j = jourDeLaSemaine(etat), quand = `${j} ${etat.moment === 'soir' ? 'soir' : 'matin'}…`
  await leLendemain(n, nuits > 1 ? `Quelques jours plus tard, ${quand}` : quand[0].toUpperCase() + quand.slice(1))
}
// ─── La ronde (d10-3) : Rosalie, Milo et Plume, un nez rouge sur le bec, tournent en se faisant face ─────────────────
const RONDE = 'courrier.d10-3'
const MILIEU_RONDE = new Vector3(1.1, 0, 1.7), RAYON_RONDE = 1.15, TOUR = 5.5
let nezRouge: Mesh | null = null
/** La caméra s'est approchée pour un petit mot : elle revient au plan large quand il est fini. */
let vuDePres = false
/** Au bout du bec ou du museau, quel que soit le héros : là où un rayon tiré de face touche le plus en avant. */
function mettreLeNez(): void {
  if (!nezRouge) {
    const y = plume.fiche.ancres.yeux, haut = y && 'sommetL' in y ? (y.sommetL as number[])[1] : plume.position('head').y + 0.1
    const r = new Raycaster(), vers = new Vector3(0, 0, -1).transformDirection(plume.racine.matrixWorld)
    let bout: Vector3 | null = null
    for (let i = 0; i < 8; i++) {
      const de = new Vector3(0, haut - 0.018 * i, 1)
      r.set(plume.versMonde(de), vers)
      const p = r.intersectObject(plume.peau, false)[0]?.point
      const q = p && plume.duMonde(p.clone())
      if (q && (!bout || q.z > bout.z)) bout = q
    }
    if (!bout) return
    nezRouge = new Mesh(new SphereGeometry(0.052, 20, 14), new MeshStandardMaterial({ color: '#E2342B', roughness: 0.35 }))
    nezRouge.name = 'nez-rouge'
    nezRouge.castShadow = true
    nezRouge.position.copy(plume.versMonde(bout))
    R.monde.add(nezRouge)
    plume.os.head.attach(nezRouge)
  }
  nezRouge.visible = true
}
async function laRonde(n: number): Promise<void> {
  const place = (a: number) => MILIEU_RONDE.clone().add(new Vector3(RAYON_RONDE * Math.cos(a), 0, RAYON_RONDE * Math.sin(a)))
  const versLeMilieu = (p: Vector3) => Math.atan2(MILIEU_RONDE.x - p.x, MILIEU_RONDE.z - p.z)
  const [A, B, C] = [0, 1, 2].map((i) => (i * Math.PI * 2) / 3)
  vuDePres = true
  void cam.aller([1.3, 2.5, 7.4, 1.2, 0.55, 1.4], 1.2)       // plus près : le plan large coupe le devant de la ronde
  mettreLeNez()
  await Promise.all([faireMarcher('rosalie', [place(A)], versLeMilieu(place(A))), faireMarcher('milo', [place(C)], versLeMilieu(place(C)))])
  encore(n)
  await sautiller(jalonner([plume.racine.position.clone().setY(0), place(B)], 0.45))
  encore(n)
  if (!params.has('muet')) jouerSon('chanson')
  // Un tour entier, tous au même pas : personne ne se rattrape.
  const tour = (a0: number, dephase: number): Trajet => ({ duree: TOUR, a: (t) => {
    const u = Math.min(1, t / TOUR), pos = place(a0 + Math.PI * 2 * u * u * (3 - 2 * u)), saut = u < 1 ? Math.abs(Math.sin((t + dephase) * 6)) : 0
    const l = versLeMilieu(pos)
    pos.y = 0.09 * saut * Math.min(1, t, (TOUR - t) * 2 + 0.001)
    return { pos, accroupi: 0, enLair: pos.y > 0.02, lacet: l, fini: u >= 1 }
  } })
  await Promise.all([
    ...([['rosalie', A], ['milo', C]] as const).map(([id, a]) => new Promise<void>((tenir) => { marches.set(id, { s: tour(a, 0), t: 0, lacet: versLeMilieu(place(a)), tenir }) })),
    new Promise<void>((tenir) => { trajet = { s: tour(B, 0), t: 0, tenir } }),
  ])
  encore(n)
  // Chacun reprend sa place de la soirée.
  await Promise.all(SUR_LA_PLACE.map(([id, , x, z, l]) => faireMarcher(id, [new Vector3(x, 0, z)], l)))
  encore(n)
  versLacet = 0.3
}
/** Le soir, Rosalie et Milo sont sur la place (jeu.ts), pas chez eux ; Milo assez au fond pour ne pas être sous le bouton « Attendre ». */
const SUR_LA_PLACE: [string, string, number, number, number][] = [['rosalie', 'boulangerie', 3.5, 0.45, -0.35], ['milo', 'rue', 1.75, 0.3, -0.3]]
async function leSoirDuCourrier(): Promise<void> {
  if (etat.moment !== 'soir' || !etat.lieu.startsWith('village.') || etat.lieu === 'village.poste') return
  const place = await decorDe('village.place')
  for (const [id, chez, x, z, l] of SUR_LA_PLACE) {
    if (etat.lieu !== 'village.place' && cleDe(etat.lieu) !== chez) continue
    // De la boulangerie, on ne la voit pas (elle est sur la place, derrière la caméra) : sinon elle remplit l'image.
    const loin = etat.lieu === BOULANGERIE ? 4 : 0
    inviter(id, await decorDe(chez === 'rue' ? 'village.rue-de-mirabou' : 'village.boulangerie'), place, new Vector3(x, 0, z + loin), l)
  }
}
/** La course de Milo (d5-3), sur le devant de la place : aller et retour côte à côte ; Plume reste à sa droite. */
async function course(n: number): Promise<void> {
  const p = (x: number, z: number) => new Vector3(x, 0, z)
  if (!params.has('muet')) jouerSon('sifflet')
  void cam.aller(planLarge(), 0.8)
  await Promise.all([
    faireMarcher('milo', [p(1.5, 1.9), p(-3.0, 2.0), p(1.5, 1.9), p(1.75, 0.3)], -0.3),
    sautiller(jalonner([plume.racine.position.clone().setY(0), p(-2.8, 1.1), p(0.9, 1.2)], 0.45)),
  ])
  encore(n)
  lacet = 0.6
}
// ─── Les visiteurs du port (petits mots d1-3 et d6-1) : l'âne un mardi, le cheval et le chien ─────────────────────
/** Le mot qui les fait venir, son jour, et où ils se tiennent (repère du quai : hors des chemins, sans cacher Plume ni les caisses, qui se touchent aussi : le chien assez en avant). */
const VISITEURS: Record<string, { mot?: string; jour?: string; en: [number, number]; y?: number; lacet: number }> = {
  // Margot guette les nouvelles, perchée sur la plus haute caisse, toute la journée (sa lettre : d9-2) ; le soir, elle n'y est plus.
  // (Sur le banc ou les tonneaux, elle cachait un chemin ; ici, on touche encore les caisses et le téléphone sous elle.)
  margot: { en: [0.694, -0.618], y: 0.56, lacet: 0.1 },
  ane: { mot: 'courrier.d1-3', jour: 'mardi', en: [-0.92, -0.25], lacet: 0.3 },
  cheval: { mot: 'courrier.d6-1', en: [1.5, 1.0], lacet: -0.35 },
  chien: { mot: 'courrier.d6-1', en: [0.85, 1.42], lacet: -0.2 },
}
const venus = new Map<string, Gens>()
/** Ils ne sont fabriqués dans la page que si leur mot est là : les autres journées ne les attendent pas. */
async function faireVenir(): Promise<void> {
  if (!etat.lieu.startsWith('port.') || etat.lieu === PONTON) return
  const la = new Set([...lettresEnMain(etat), ...motsFaitsAujourdhui(etat)]), quai = await decorDe('port.quai')
  for (const [id, v] of Object.entries(VISITEURS)) {
    if (venus.has(id) || (v.mot && !la.has(v.mot))) continue
    const T = await Tableau.monter({ nom: id, meubles: [], objets: [], personnages: [{ id, modele: id, en: v.en, lacet: v.lacet }], jeu: 0.002 }, res)
    await R.habiller(T, (c) => PNG['../modele/' + c])
    const b = T.persos.get(id)!, pres = obstaclesDes(() => [...quai.T.meubles.values()].map((m) => m.racine))
    quai.groupe.add(b.racine)
    b.obstacles = () => pres(b)
    venus.set(id, { b, vie: new Vivant(b, { graine: 40 + venus.size, repertoire: REPERTOIRES[id], calme: id === 'chien' ? 4 : 8 }) })
  }
}
/** Là, ou pas là : parmi les gens du quai seulement quand on doit les voir. */
function majVisiteurs(): void {
  const quai = decors.get('quai')
  if (!quai) return
  const enMain = lettresEnMain(etat), faits = motsFaitsAujourdhui(etat)
  for (const [id, g] of venus) {
    const v = VISITEURS[id], la = !v.mot ? etat.moment !== 'soir' : faits.includes(v.mot) || (enMain.includes(v.mot) && (!v.jour || jourDeLaSemaine(etat) === v.jour))
    g.b.racine.visible = la
    if (la === quai.gens.has(id)) continue
    if (la) quai.gens.set(id, g); else quai.gens.delete(id)
    g.b.racine.position.set(v.en[0], v.y ?? 0, v.en[1])
    g.b.racine.rotation.y = v.lacet
  }
}
/** Le cheval et le chien sont devant elle : Plume reste derrière leur piste, tournée vers eux (près d'eux, le chien la cachait). */
async function saluerLesVisiteurs(n: number): Promise<void> {
  vuDePres = true
  void cam.aller([0.3, 1.75, 5.0, 0.4, 0.5, 0.75], 1.4)
  await sautiller(jalonner([plume.racine.position.clone().setY(0), new Vector3(0.25, 0, 0.3)], 0.45))
  encore(n)
  lacet = 0.95
}
/** Le cheval et le chien (d6-1) : un aller et retour au galop sur le devant du quai, l'un derrière l'autre, sans se croiser. */
async function galop(n: number): Promise<void> {
  const p = (x: number, z: number) => new Vector3(x, 0, z), son = (s: 'ouaf' | 'hennit') => { if (!params.has('muet')) jouerSon(s) }
  son('hennit')
  await Promise.all([faireMarcher('chien', [p(-0.95, 1.42)], 1.2), faireMarcher('cheval', [p(-0.35, 1.05)], 1.2)])
  encore(n)
  son('ouaf')
  await Promise.all(['cheval', 'chien'].map((id) => faireMarcher(id, [p(...VISITEURS[id].en)], VISITEURS[id].lacet)))
  encore(n)
  void venus.get('chien')?.vie.jouer('joie')
  son('ouaf')
}
/** Plume, au bord du quai, tournée vers le bateau qui arrive. */
const versLeLarge = () => { const o = decor!.objet('voilier')!.racine.position, p = plume.racine.position; return Math.atan2(o.x - p.x, o.z - p.z) }

// ─── Le ponton des loutres (petits mots d4-1, d7-1, d7p-3 et m-7-1 ; src/courrier-ponton.ts) ────────────────────────
/** Où Plume se met devant chaque chose (x, z, lacet), par le milieu des planches, et la vue de près. */
const AU_PONTON: Record<string, { en: [number, number, number]; vue: number[] }> = {
  bateau: { en: [1.15, 0.1, 0.9], vue: [4.3, 1.75, 5.6, 1.9, 0.1, 0.5] },
  bitte: { en: [3.55, -0.22, 0.6], vue: [5.6, 1.35, 3.6, 3.1, 0.15, 0.6] },
  horloge: { en: [0.35, 0.12, Math.PI - 0.1], vue: [1.5, 1.35, 3.1, 0.35, 0.5, -0.2] },
}
async function allerAuPonton(n: number, nom: string): Promise<void> {
  // (« Va voir si le bateau est attaché » : c'est la corde qu'on va voir.)
  const { en: [x, z, l], vue } = AU_PONTON[nom === 'bateau' && choisie === 'courrier.d7p-3' ? 'bitte' : nom]
  vuDePres = true
  void cam.aller(vue, 1.4)
  const p0 = plume.racine.position.clone().setY(0)
  await sautiller(jalonner([p0, ...(Math.abs(x - p0.x) > 1.5 ? [new Vector3(p0.x + Math.sign(x - p0.x) * 0.5, 0, -0.25), new Vector3(x - Math.sign(x - p0.x) * 0.5, 0, -0.25)] : []), new Vector3(x, 0, z)], 0.4))
  encore(n)
  lacet = l
}
/** L'anorak (la doudoune du vestiaire), par-dessus la tenue de l'enfant ; il s'ôte en quittant le ponton. */
let enAnorak = false
async function anorak(met: boolean): Promise<void> {
  if (met === enAnorak) return
  enAnorak = met
  // (La casquette de Barnabé, elle, est mise par la page, `porterCasquette` : elle reste sur sa tête.)
  const tenue = [...await tenueDeLHistoire(plume.fiche.id), ...(casquette ? ['casquette:marine'] : [])], objets = await objetsDuVestiaire(plume.fiche.id)
  await mettreTenue(plume, met ? [...tenue.filter((k) => objets[k.split(':')[0]]?.emplacement !== objets.puffer?.emplacement), 'puffer:bleu'] : tenue, R.image)
}
/** Ce qui se voit quand le petit mot est fait. */
async function motDuPonton(n: number, mot: string): Promise<void> {
  const P = ponton!, G = (id: string) => decor!.gens.get(id), son = (s: Son) => { if (!params.has('muet')) jouerSon(s) }
  if (mot === 'courrier.d4-1') {
    son('ploc')
    void G('ondine')?.vie.jouer('joie')
    await P.danser()
    son('plouf')
  } else if (mot === 'courrier.d7p-3') {
    // Une rafale : le bateau tire sur sa corde, qui tient bon.
    son('fiou')
    await P.tirer()
    son('grince')
  } else if (mot === 'courrier.d7-1') void G('perle')?.vie.jouer('joie')
  else if (mot === 'courrier.m-7-1') await tourEnBateau(n)
  encore(n)
}
/** Le tour en bateau (m-7-1) : l'anorak, à bord avec Ondine à la barre, le tour de la bouée, et retour aux planches. */
async function tourEnBateau(n: number): Promise<void> {
  const P = ponton!, o = decor!.gens.get('ondine')!, p = (x: number, z: number) => new Vector3(x, 0, z)
  await anorak(true)
  encore(n)
  void viePlume.jouer('joie')
  // Perle fait de la place ; Ondine saute à la barre, loin du grand poteau ; Plume la suit, à l'avant.
  await faireMarcher('perle', [p(3.45, 0)], -1.2)
  await faireMarcher('ondine', [p(2.35, 0.42)], 0)
  await P.embarquer(o.b, 'barre')
  encore(n)
  await sautiller([plume.racine.position.clone().setY(0), p(1.45, 0.36), p(2.6, 0.3)])
  await P.embarquer(plume, 'avant')
  encore(n)
  // Ce que Perle a retenu de la traversée de l'histoire (jouer.ts, `&conduit=…`) : Ondine conduit seule, ou va doucement.
  const mot = params.get('conduit')
  if (mot === 'ondine' || mot === 'perle') { await dire(n, 'perle', DEPART_DU_TOUR[mot].texte); encore(n) }
  if (!params.has('muet')) jouerSon('plouf')
  void decor!.gens.get('perle')?.vie.jouer('saluer')
  void cam.aller([3.4, 2.9, 9.4, 5.6, -0.1, 2.4], 2.5)
  await P.tour()
  encore(n)
  void cam.aller(AU_PONTON.bateau.vue, 1.4)
  await P.debarquer(plume, 2.6, 0.3)
  await sautiller([p(2.6, 0.3), p(1.45, 0.2), p(1.15, 0.1)])
  encore(n)
  lacet = 0.9
  await P.debarquer(o.b, 2.35, 0.42)
  await Promise.all([faireMarcher('ondine', [p(1.9, 0.4)], 0.35), faireMarcher('perle', [p(3.05, 0.4)], -0.6)])
}
/** Mettre l'horloge à l'heure du petit mot (d7-1 : quinze heures) : vrai quand c'est la bonne, faux si l'enfant revient. */
async function mettreLHorloge(n: number): Promise<boolean> {
  const P = ponton!, A = P.aiguilles, boite = $('#horloge-du-mot')
  await allerAuPonton(n, 'horloge')
  await anorak(true)                                          // « quand il fait froid sur le ponton, mets ton anorak »
  encore(n)
  await feter('joie', 0.5)
  await cam.aller(vueDePres(P.monde.horloge, 'cadran', R.camera as PerspectiveCamera, 1.35), 1.2, { brute: true })
  encore(n)
  voix.libre(dire(n, HORLOGE_DU_MOT.qui, HORLOGE_DU_MOT.texte, true))
  for (let essai = 0; ; essai++) {
    const lacher = A.saisir(canvas, R.camera as PerspectiveCamera, R.orbit)
    boite.hidden = false
    const id = await new Promise<string>((r) => boite.querySelectorAll('button').forEach((b) => (b.onclick = () => r(b.dataset.id!))))
    lacher()
    boite.hidden = true
    encore(n)
    if (id === 'revenir') { P.mettreHeure(etat.moment); return false }
    if (id === 'mot') { voix.couper(); await montrerLecture(choisie!, 'À lire :', true); encore(n); essai--; continue }
    noter(`l'horloge du ponton montre ${A.valeur(true)}`)
    if (A.valeur(true) === '15:00') break
    const aide = HORLOGE_AIDE[essai % HORLOGE_AIDE.length]
    voix.libre(dire(n, aide.qui, aide.texte, true))
  }
  if (etat.moment === 'matin') etat = aller(etat, { type: 'attendre', jusqua: 'apres-midi' })
  noter(`(l'heure passe) jour ${etat.jour}, ${etat.moment}`)
  return true
}
/** Les loutres sont au ponton toute la journée, pas le soir ; l'horloge dit l'heure ; le vent souffle avec son petit mot (d7p-3). */
function majPonton(): void {
  const d = decors.get('ponton')
  if (!ponton || !d) return
  ponton.mettreHeure(etat.moment)
  ponton.vent = lettresEnMain(etat).includes('courrier.d7p-3') ? 0.5 : 0
  const la = etat.moment !== 'soir'
  for (const id of ['ondine', 'perle']) {
    const b = ponton.monde.T.persos.get(id)!
    b.racine.visible = la
    if (la) d.gens.set(id, loutres.get(id) ?? d.gens.get(id)!)
    else if (d.gens.has(id)) { loutres.set(id, d.gens.get(id)!); d.gens.delete(id) }
  }
}
const loutres = new Map<string, Gens>()

async function finirLeCourrier(n: number): Promise<'fini'> {
  courrierFini = true
  garderPartie()
  await fondu(1)
  encore(n)
  return 'fini'
}

// ─── Le matin, sur la place (revu le 21/12 : il faut une raison et un chemin pour aller au pont) ─────────────
const interMatin = document.createElement('p')
interMatin.hidden = true
Object.assign(interMatin.style, { position: 'fixed', left: '0', right: '0', top: '42%', margin: '0', textAlign: 'center', color: '#FFF6E5', fontSize: 'clamp(24px, 5vh, 40px)', fontFamily: 'Andika, sans-serif', zIndex: '9', pointerEvents: 'none' })
document.body.append(interMatin)
/** « Le lendemain matin… », sur le noir. */
async function leLendemain(n: number, texte = 'Le lendemain matin…'): Promise<void> {
  interMatin.textContent = texte
  interMatin.hidden = false
  await attendre(2.2)
  encore(n)
  interMatin.hidden = true
}
/** Où Margot se pose : la margelle de la fontaine (place_fontaine en 0,4 ; -1, sa margelle à 40 cm, côté Plume). */
const MARGELLE = new Vector3(0.4, 0.42, -0.33)
/** La nuit passe ; Plume sort de l'auberge ; des cris au loin ; Margot ; l'enfant trouve seul le chemin du moulin
 *  (le bras « MOULIN » du poteau ou le chemin : seule sortie ouverte ce matin, rien ne la désigne). */
async function matin(n: number): Promise<void> {
  await attendre(1)
  encore(n)
  await fondu(1)
  encore(n)
  noter(`(nuit) jour ${etat.jour}, ${etat.moment}`)
  await finDeJournee({ jour: 'tournee', etat, dire: (q, t) => voix.dire(q, t), vite: VITE > 1, muet: params.has('muet') })
  encore(n)
  await leLendemain(n)
  await leMatin(n)
}
/** Le matin sur la place : Plume remarque le journal au panneau, l'enfant va le lire ou part au moulin ; puis les cris. */
async function leMatin(n: number): Promise<void> {
  auMatin = true
  await decorDe('village.place')
  encore(n)
  afficherLeJournal()
  await arriver(n, 'village.place', 'dormir')
  majDecor()
  const choix = await remarquerLeJournal(n)
  if (choix === 'journal') await laGazette(n)
  const a = listActions(H, etat, seance.ctx).find((x) => x.type === 'jouer' && x.moment === 'des-cris-au-loin')
  if (!a) throw new Error('le moteur ne propose pas « des-cris-au-loin »')
  etat = begin(H, etat, seance.ctx, a)
  await derouler(n)
  // Il avait déjà choisi le moulin : Plume y part, sans le redemander.
  if (choix === 'moulin') { garder(etat, { dits: [...ditsArrivee], matin: true }); return partirAuMoulin(n, ici.touchables.find((t) => t.vers === MOULIN)!) }
  await versLeMoulin(n)
}
const MOULIN = 'riviere.rive-ouest'
const JOURNAL: Touchable = { vers: 'jouer:gazette-1', objets: ['panneau'] }
const journalALire = () => listActions(H, etat, seance.ctx).some((x) => x.type === 'jouer' && x.moment === 'gazette-1')
/** Ce qui se touche ce matin-là : le chemin du moulin (le reste de la place attend), et le journal tant qu'il n'est pas lu. */
function montrerLeMatin(): Promise<Touchable> {
  const ts = [...(journalALire() ? [JOURNAL] : []), ...ici.touchables.filter((t) => t.vers === MOULIN)]
  nav.montrer({ ...ici, touchables: ts }, new Set(ts.map((t) => t.vers)), (o) => decor!.objet(o))
  ouvertsVus = ts.map((t) => t.vers)
  voirTout()
  pret = true
  return new Promise<Touchable>((r) => (touche = r))
}
/** La gazette du matin, punaisée au milieu du panneau (la place « affiche » que l'atelier lui gardait). */
let journalAffiche: Mesh | null = null
function afficherLeJournal(): void {
  const o = decors.get('place')!.T.meubles.get('panneau')!, e = o.fiche.etiquettes!.find((x) => x.nom === 'affiche')!
  journalAffiche ??= poserPlaque(plaque(R.renderer, 'La gazette de Margot', 'Andika', e.largeur, e.hauteur, '#2B2B33', '#FFFDF6', 3), e)
  o.racine.add(journalAffiche)
}
const DEVANT_LE_PANNEAU = [-2.6, 1.5, -1.4, -5.45, 1.05, -3.6]
/** Plume remarque le journal neuf ; l'enfant choisit (Jérémie, 23/12 : « il faut qu'il remarque un truc et que l'enfant
 *  choisisse d'y aller ou non ») : deux boutons écrits, ou toucher le panneau ou le chemin dans l'image. */
async function remarquerLeJournal(n: number): Promise<'journal' | 'moulin'> {
  if (!journalALire()) return 'moulin'
  const c = decor!.objet('panneau')!.racine.getWorldPosition(new Vector3()), ou = plume.racine.position
  lacet = Math.atan2(c.x - ou.x, c.z - ou.z)
  void viePlume.jouer('sursauter')
  // On voit ce qu'elle voit : de la place, l'arbre cache presque tout le panneau.
  await cam.aller(DEVANT_LE_PANNEAU, 1.4, { brute: true })
  encore(n)
  await dire(n, REMARQUE.qui, REMARQUE.texte)
  lacet = ici.plume[2]
  await cam.aller(planLarge(), 1)
  encore(n)
  const touche0 = montrerLeMatin()
  void montrerBoutons([{ id: JOURNAL.vers, texte: BOUTON_JOURNAL }, { id: MOULIN, texte: BOUTON_MOULIN }]).then((id) => { if (id) touche?.({ vers: id }) })
  relancer(touche0, DELAIS.map((apres) => ({ apres, dire: () => suspendre(dire(n, OU_SONT_ILS.qui, OU_SONT_ILS.texte, true)) })), () => !!voix.parle)
  voix.libre(dire(n, ON_Y_VA.qui, ON_Y_VA.texte, true))
  const t = await touche0
  finirLeChoix()
  encore(n)
  noter(`touché : ${t.vers}`)
  return t.vers === MOULIN ? 'moulin' : 'journal'
}
/** Un choix est fait : plus rien ne se touche, la parole en cours s'arrête. */
function finirLeChoix(): void {
  pret = false
  touche = null
  cacherBoutons()
  nav.cacher()
  voix.couper()
  bulle(null)
}
/** Où Plume parle à Margot posée sur la fontaine : devant son bec, de profil pour nous. */
const PRES_DE_MARGOT = new Vector3(-0.6, 0, 0.25)
async function rejoindreMargot(): Promise<void> {
  const ou = plume.racine.position.clone().setY(0)
  if (ou.distanceTo(PRES_DE_MARGOT) > 0.1) await sautiller(jalonner([ou, ...quitter(), PRES_DE_MARGOT], 0.45))
  lacet = Math.atan2(MARGELLE.x - PRES_DE_MARGOT.x, MARGELLE.z - PRES_DE_MARGOT.z)
}
/** La première gazette de Margot, au panneau de la place : Plume va la lire, l'enfant répond en touchant une image. */
async function laGazette(n: number): Promise<void> {
  const a = listActions(H, etat, seance.ctx).find((x) => x.type === 'jouer' && x.moment === 'gazette-1')
  if (!a) return
  etat = begin(H, etat, seance.ctx, a)
  await derouler(n)
  const texte = textToShow(H, etat, 'gazette-1', VERSION)?.texte ?? ''
  for (let w = waiting(H, etat, seance.ctx); w?.pas.t === 'geste'; w = waiting(H, etat, seance.ctx)) {
    const c = voix.consigne!
    const id = await choisirImage({ question: c.texte, reentendre: () => { voix.couper(); void voix.dire(c.qui, c.texte) },
      images: [{ id: 'pont', nom: 'le pont', url: imagePont }, { id: 'phare', nom: 'le phare', url: imagePhare }, { id: 'poste', nom: 'la poste', url: imageLaPoste }] })
    encore(n)
    voix.couper()
    noter(`gazette : touché « ${id} »`)
    const aide = w.pas.issues.find((o) => o.id === id)?.aide
    etat = step(H, etat, seance.ctx, id)
    if (aide) { await lireLaGazette(texte); encore(n); await dire(n, c.qui, c.texte, true) }
    else await derouler(n)
  }
}
const lireLaGazette = (texte: string) => lireGazette({ texte, lireAvec: (t) => void voix.dire('plume', t, { lireEnsemble: true }), taire: () => voix.couper() })
/** Ce matin-là, une fois les cris entendus : Plume part au moulin (c'est aussi là qu'une partie reprend). */
async function versLeMoulin(n: number): Promise<void> {
  garder(etat, { dits: [...ditsArrivee], matin: true })
  // (Le journal pas encore lu, en reprenant une partie : on peut toujours y aller.)
  for (;;) {
    const t = await montrerLeMatin()
    noter(`touché : ${t.vers}`)
    if (t.vers === MOULIN) return partirAuMoulin(n, t)
    finirLeChoix()
    await laGazette(n)
    garder(etat, { dits: [...ditsArrivee], matin: true })
  }
}
async function partirAuMoulin(n: number, t: Touchable): Promise<void> {
  const vers = MOULIN
  margot.effacer()
  await partir(n, t)
  // (Le pont est dans la tranche suivante : sa page le joue ; ici, le moteur du village s'arrête au départ.)
  if (listActions(H, etat, seance.ctx).some((x) => x.type === 'aller' && x.vers === vers)) etat = aller(etat, { type: 'aller', vers })
  noter(`→ ${vers} : Plume part au moulin`)
  if (ENCHAINE) { souvenirs.retenir(H, seance.etat, etat); return signalerFin() }
  $('#quoi').textContent = 'Plume part au moulin (la suite : pont.html).'
}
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
  for (const a of attentes) a.tenir()
  attentes = []
  memoire.clear()
  journal.length = 0
  const s0 = openSession(stock, { compagnon: 'owl', etoiles: {} }, 7)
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
  if (lue) { lue = null; finLecture = null; $('#boite-glisser').hidden = true; void lecture.revenir(0.01) }
  fermerPanneau()
  cacherBoutons()
  document.querySelectorAll('.billet').forEach((x) => x.remove())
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
  $('#passage-ensemble').hidden = $('#passage-lu').hidden = true
  $('#boite-revenir').hidden = false
  passer.hidden = true
  lumiere.style.opacity = '0'
  lacherMot?.()
  bulle(null)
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
  const v = vieOuverte() && !!autourDeNous()?.vie.survoler(rayon, true)
  const n = nav.survoler(!v && pret && touche ? rayon : null)
  const f = !!autourDeNous()?.farces.survoler(!v && !n && farcesLibres() ? rayon : null)
  const b = !v && !n && !!autourDeNous()?.vie.survoler(vieOuverte() && !f ? rayon : null)
  const d = !v && !n && !f && !b && farcesLibres() && droles.survoler(rayon)
  canvas.style.cursor = v || n || f || b || d ? 'pointer' : ''
})
canvas.addEventListener('pointerleave', () => { nav.survoler(null); autourDeNous()?.vie.survoler(null); autourDeNous()?.farces.survoler(null); canvas.style.cursor = '' })
function cheminFerme(): { qui: string; texte: string } | null {
  if (COURRIER || APRES || auMatin) return null
  if (ENQUETE) return ici.touchables.some((x) => !EN_VILLE.includes(x.vers) && surZone(rayon, x, objetIci)) ? PLUS_TARD : null
  // Le soir, les autres chemins de la place attendent demain.
  if (auDodo()) return etat.lieu === 'village.place' && !etat.enCours && ici.touchables.some((x) => x.vers !== 'dormir' && surZone(rayon, x, objetIci)) ? TROP_TARD : null
  const F = FERMES[ici.lieu] ?? {}
  const t = ici.touchables.find((x) => F[x.vers] && !nav.ouverts.some((o) => o.vers === x.vers) && surZone(rayon, x, objetIci))
  return t ? F[t.vers][etat.joues['fin-du-prologue'] ? 'soir' : 'tournee'] : null
}
nav.prendre = (t) => { if (pret && touche) { const f = touche; touche = null; pret = false; f(t) } }      // touchée pendant qu'on parlait encore (src/passer.ts)
canvas.addEventListener('pointerup', (e) => {
  if (!appui || Math.hypot(e.clientX - appui.x, e.clientY - appui.y) > 8) return
  versRayon(e)
  if (visites.toucher(rayon)) return                 // un mot de la page qu'on lit, la loupe
  // Une boîte lue de près, une lettre en main : la toucher l'y glisse.
  if (lue) { if (rayon.intersectObject(decor!.objet(`boite.${lue}`)!.racine, true).length) glisserIci(); return }
  // (Tant que son carnet se lit, le chat du banc ouvre son jeu : src/siestes.ts.)
  const auChat = pret && !!touche && siestesOuvertes() && rayon.intersectObjects([decor!.objet('chat')!.racine, sonCarnet], true).length > 0
  const bete = vieOuverte() && !auChat ? autourDeNous()?.vie.toucher(rayon, true) : null
  if (bete) { noter(`pour le plaisir : ${bete}`); return }
  let t = pret && touche ? nav.toucher(rayon) : null
  // Une boîte aux lettres à lire CACHÉE par son habitant (Hector devant la sienne) : le doigt sur l'habitant lui parle ;
  // la boîte se touche à côté de lui. Seulement une boîte à lire, jamais un chemin ni ce que l'histoire attend d'autre.
  if (t && t.vers.startsWith('lire:') && farcesLibres()) {
    const s = droles.sousLoin(rayon)
    // Son habitant dépasse DERRIÈRE la boîte (la zone de la boîte, large, le couvre) : le doigt plus près de sa tête que de la
    // boîte, et pas sur la boîte elle-même, lui parle (Jérémie, 23/12 : chacun dit son nom).
    const g = s && decor?.gens.get(s.id)?.b, b0 = nav.ecran(t.vers, R.camera, canvas), boite = objetIci(t.objets![0])?.racine
    const loinDe = (x: number, y: number) => Math.hypot(e.clientX - x, e.clientY - y)
    let plusPres = false
    if (g && b0 && boite && !rayon.intersectObject(boite, true).length) {
      const q = g.versMonde(g.position('head')).project(R.camera), r = canvas.getBoundingClientRect()
      plusPres = loinDe(r.left + ((q.x + 1) / 2) * r.width, r.top + ((1 - q.y) / 2) * r.height) < loinDe(b0.x, b0.y)
    }
    if (s && (plusPres || s.loin < nav.distance(rayon, t) - 0.05)) {
      const r = droles.toucher(rayon, s.id)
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
    const ferme = pret && farcesLibres() ? cheminFerme() : null
    if (ferme) { dire(partie, ferme.qui, ferme.texte).catch(() => {}); return }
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
  const prets = attentes.filter((a) => horloge >= a.fin)
  attentes = attentes.filter((a) => horloge < a.fin)
  for (const a of prets) a.tenir()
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
  /** L'enveloppe que la mascotte met dans une boîte : où elle est, et la distance de sa main à l'enveloppe (robots). */
  enveloppe: () => enveloppe && { t: enveloppe.t, visible: enveloppe.m.visible, ...(() => { const q = enveloppe.m.position.clone().project(R.camera); return { x: q.x, y: q.y } })(), main: +plume.versMonde(plume.position(enveloppe.cote === 'L' ? 'handL' : 'handR')).distanceTo(enveloppe.m.position).toFixed(3) },
  etat: () => ({ colis: COURRIER ? colisSansEtiquette(etat) : [], etiquettes: colis.mots, semaine: $('#jour').hidden ? null : $('#jour').textContent, heure: boutonHeure.hidden ? null : boutonHeure.textContent, lieu: etat.lieu, decor: ici.lieu, pret, ouverts: nav.ouverts.map((t) => t.vers), boutons: Array.from(document.querySelectorAll<HTMLButtonElement>('#choix-ecrit:not([hidden]) button')).map((b) => b.dataset.choix), fiches: ouvertsVus, sacoche: [...etat.sacoche], choisie, lues: [...lues], lecture: !$('#lecture').hidden, boite: lue && !$('#lecture-pres').hidden ? { lue, nom: $('#ecrit').textContent, glisser: !$('#boite-glisser').hidden } : null, annexes: annexes.lire(), panneau: panneauOuvert(), lettresVues: Object.keys(LETTRES_VUES).filter((id) => [...decors.values()].some((d) => { let v = !!d.objet(id); for (let x: Object3D | null = d.objet(id)?.racine ?? null; x; x = x.parent) v &&= x.visible; return v })), livrees: etat.journal.flatMap((x) => x.evenements).filter((x) => x.id === 'lettre.livree').length, joues: Object.keys(etat.joues), gens: [...(decor?.gens.keys() ?? [])], noir, moment: etat.moment, jour: etat.jour, enCours: etat.enCours?.moment ?? null, but: (() => { const b = butIci(); return b && { cle: b.dit.cle, texte: b.dit.texte, vers: b.vers || null, mot: !!b.mot } })(), bulle: $('#bulle').hidden ? null : $('#dit').textContent, journal: [...journal] }),
  ou: (vers: string) => nav.ecran(vers, R.camera, canvas),
  /** Un point de l'écran qui touche un chemin fermé (robots : le soir, les autres chemins de la place). */
  parle: () => !!voix.parle,
  ouFerme: (vers: string) => {
    const t = ici.touchables.find((x) => x.vers === vers)!, q = canvas.getBoundingClientRect(), r = new Raycaster()
    for (let y = 0.1; y < 0.95; y += 0.02) for (let x = 0.03; x < 0.97; x += 0.02) {
      r.setFromCamera(new Vector2(x * 2 - 1, 1 - y * 2), R.camera)
      const ou = { x: q.left + x * q.width, y: q.top + y * q.height }
      if (surZone(r, t, objetIci, 0) && document.elementFromPoint(ou.x, ou.y) === canvas) return ou
    }
    return null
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
  passage: () => ({ marche: machine?.marche ?? 0, trappe: machine?.ouverture ?? 0, coin: !!coin, lire: !$('#passage-lu').hidden && !$('#lecture-pres').hidden, panneau: panneauOuvert(), souvenir: aLeSouvenir() }),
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
