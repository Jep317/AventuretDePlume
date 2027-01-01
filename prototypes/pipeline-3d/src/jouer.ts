// L'histoire d'un bout à l'autre (jouer.html) : le prologue (la traversée, la poste, la tournée du village, la soirée), puis
// le pont du moulin et les chapitres qui suivent, jusqu'à la fête au sommet. La page
// suivante est dans `TABLEAUX`, ou celle que le tableau annonce en finissant (`signalerFin`). Chaque tableau garde sa page
// (arrivee, tri, tournee…) : il est chargé ici dans un cadre plein écran, en mode enchaîné (src/enchaine.ts :
// rien que l'image, il prévient quand il a fini).
// Le tableau suivant se charge pendant que l'écran est noir ; il ne part qu'au toucher de l'enfant sur cette page :
// ce toucher rend la voix permise dans le cadre (même origine) et garde le plein écran.
// Sans plein écran possible (iPhone), la page s'ajoute à l'écran d'accueil pour être jouée sans barre.
import './andika'
import './jouer.css'
import { attendreLieu, patienter, plusAttendre, selonLeHeros } from './attente'
import plumeHalte from './attente/halte.webp'
import plumeAlpage from './attente/alpage.webp'
import sansHalte from './attente/mascottes/halte.webp'
import sansAlpage from './attente/mascottes/alpage.webp'
import plumePont from './attente/pont.webp'
import sansPont from './attente/mascottes/pont.webp'
import plumePosteDehors from './attente/poste-dehors.webp'
import sansPosteDehors from './attente/mascottes/poste-dehors.webp'
import plumePosteNuit from './attente/poste-nuit.webp'
import sansPosteNuit from './attente/mascottes/poste-nuit.webp'
import plumePoste from './attente/poste.webp'
import sansPoste from './attente/mascottes/poste.webp'
import plumePosteMatin from './attente/poste-matin.webp'
import sansPosteMatin from './attente/mascottes/poste-matin.webp'
import plumeGare from './attente/gare.webp'
import sansGare from './attente/mascottes/gare.webp'
import plumeForet from './attente/foret.webp'
import sansForet from './attente/mascottes/foret.webp'
import imageSouterrain from './attente/souterrain.webp'
import plumeRiveEst from './attente/rive-est.webp'
import sansRiveEst from './attente/mascottes/rive-est.webp'
import plumeBateau from './attente/ponton.webp'
import sansBateau from './attente/mascottes/ponton.webp'
import plumeGrottes from './attente/grottes.webp'
import sansGrottes from './attente/mascottes/grottes.webp'
import plumeSuite from './attente/fin-suite.webp'
import sansSuite from './attente/mascottes/fin-suite.webp'
import { oublierLesJournees } from './fin-journee'
import { PHRASE_A_SUIVRE, PHRASE_A_SUIVRE_AU_VILLAGE, PHRASE_LONGUE, phraseVers } from './attente.textes'
import { ambianceVoulue, garderAmbiance } from './ambiance'
import { lireDAvance, suspendre } from './avance'
import { pourHeros } from './heros-textes'
import { $, brancherPleinEcran, params, pleinEcran } from './page'
import { Voix } from './voix'
import { souvenirs } from './souvenirs'
import { auBordDeLaSuite } from './parties'
import { guetterLaSuite } from './mise-a-jour'
import { CLE_COURRIER, ecrireReprise, estPoint, lireReprise, type Point, type TableauGarde } from './reprise'

// Les images d'attente : avec Plume, ou sans si une mascotte joue.
const imageBateau = selonLeHeros(plumeBateau, sansBateau)
const imageGrottes = selonLeHeros(plumeGrottes, sansGrottes)
const imageSuite = selonLeHeros(plumeSuite, sansSuite)
const imageHalte = selonLeHeros(plumeHalte, sansHalte)
const imageAlpage = selonLeHeros(plumeAlpage, sansAlpage)
const imagePont = selonLeHeros(plumePont, sansPont)
const imagePosteDehors = selonLeHeros(plumePosteDehors, sansPosteDehors)
const imagePosteNuit = selonLeHeros(plumePosteNuit, sansPosteNuit)
const imagePoste = selonLeHeros(plumePoste, sansPoste)
const imagePosteMatin = selonLeHeros(plumePosteMatin, sansPosteMatin)
const imageGare = selonLeHeros(plumeGare, sansGare)
const imageForet = selonLeHeros(plumeForet, sansForet)
const imageRiveEst = selonLeHeros(plumeRiveEst, sansRiveEst)

// `enchaine` : le tableau d'avant finit par un toucher de l'enfant DANS L'IMAGE (l'arrivée : il touche le panneau ou la
// rue de la poste, navigation commune) ; pas de bouton entre les deux, l'écran reste noir le temps que celui-ci se
// charge, puis il part seul (la voix y est permise : le cadre a `allow="autoplay"` et la page a déjà été touchée).
// La tournée aussi (Jérémie, 23/12) : le tri fini, on est toujours à la poste et Margot arrive ; rien à valider.
// Son `bouton` ne sert que si l'on commence par lui (`#tableau=tri`).
type Tableau = TableauGarde
/** Ce qu'on voit en attendant un tableau (src/attente.ts) : l'image du lieu, et son nom si le tableau n'a pas de titre. */
const LIEUX: Record<string, { image: string; nom: string }> = {
  'tri.html': { image: imagePosteDehors, nom: 'La poste' },
  'tournee.html': { image: imagePoste, nom: 'La poste' },          // elle s'ouvre à la poste : Margot arrive, on ne sort qu'après
  'pont.html': { image: imagePont, nom: 'Le pont du moulin' },
  'rive-est.html': { image: imageRiveEst, nom: 'Sur la rive est…' },
  'nuit.html': { image: imagePosteNuit, nom: 'La nuit de tempête' },
  'grottes-jeu.html': { image: imageGrottes, nom: 'Vers les grottes…' },
  'bateau.html': { image: imageBateau, nom: 'Au port, le lendemain matin…' },
  'montagne.html': { image: imageHalte, nom: 'La journée là-haut' },
  'poste-mystere.html': { image: imagePosteMatin, nom: 'À la poste' },
  'descente.html': { image: imageSouterrain, nom: 'Sous la poste' },
  'preparatifs.html': { image: imagePosteDehors, nom: 'La fête de la Grande Lanterne' },
  'guet.html': { image: imagePosteDehors, nom: 'La nuit de guet' },
  'horloge.html': { image: imageGare, nom: 'L’horloge détraquée' },
  'fete-sommet.html': { image: imageHalte, nom: 'Le sommet' },
  'sentier-jeu.html': { image: imageAlpage, nom: 'Le sentier du sommet' },
}
// Pendant l'enquête, on revient au village par la place, pas dans la poste ; et dans la forêt, pas à la halte.
const LIEUX_ENQUETE: typeof LIEUX = {
  'tournee.html#promenade': { image: imagePosteDehors, nom: 'Le village de Mirabou' },
  'tournee.html#enquete': { image: imagePosteDehors, nom: 'Au village' },
  'montagne.html#pepin': { image: imageForet, nom: 'Dans la forêt des Murmures' },
}
const lieuDe = (t: Tableau) => LIEUX_ENQUETE[t.page] ?? LIEUX[t.page.split('#')[0]]
const TABLEAUX: Tableau[] = [
  { page: 'arrivee.html', bouton: '⛵ Monter à bord' },
  { page: 'tri.html', bouton: 'Aller à la poste ▶', enchaine: true },
  { page: 'tournee.html', bouton: 'Continuer ▶', enchaine: true },
  { page: 'pont.html', bouton: 'Aller voir le pont ▶', enchaine: true },
]
// Après le pont, la suite dépend de la partie (lot TR, 22/12) : chaque tableau dit en finissant comment il a fini
// (signalerFin(suite)). Le pont : par où Plume traverse → la rive est (rive-est.html#arrivee=pont|passerelle|radeau) ;
// la rive est, au soir du baromètre → la nuit de tempête (nuit.html#voie=… d'après la voie de la rivière) ; la nuit, si
// Augustin et Firmin ont veillé ensemble et que la dispute est encore ouverte → le matin à la rivière
// (pont.html#apres-tempete) ; puis la journée là-haut (montagne.html, réunion 2) selon ce que la nuit a laissé à
// l'alpage et à l'observatoire. Du pont, on va aussi aux grottes (grottes-jeu) et au bateau des loutres (bateau), qui
// finissent à la rive est ; des grottes, on peut revenir au pont, repris là où on l'avait laissé (lot CR7).
// Après la journée là-haut : l'enquête (lot RE, plus bas), puis la fête.
const VOIE_NUIT: Record<string, string> = { augustin: 'A', firmin: 'B', partagee: 'passe', aucune: 'aucune' }
let voieRiviere = 'aucune'
let avecPlan = false
/** Ce que la nuit a laissé là-haut (alpage, observatoire : protege | abime) et si la pomme de Lucie est dans la sacoche. */
let laHaut = ''
/** Mamie Bérénice a déjà guidé Plume dans les grottes : la nuit de tempête le sait (`&berenice=1`). */
let berenice = false
/** Celle qui a conduit le bateau des loutres (« ondine », « perle », ou « » : passé ailleurs) : elles en reparlent au port, le
 *  matin après la tempête, puis au tour en bateau du courrier (`&conduit=…`). */
let conductrice = ''
const estConductrice = (v: string | undefined) => (v === 'ondine' || v === 'perle' ? v : '')
/** Le pont quitté pour les grottes : sa page et son point de reprise, pour y revenir sans rien perdre. */
let pontQuitte: { page: string; point: Point | null } | null = null
/** Le point avec lequel part le tableau que `suite` vient de choisir (null : il commence à son début). */
let pointDeSuite: Point | null = null
const montagne = (): Tableau => ({ page: `montagne.html#voie=${VOIE_NUIT[voieRiviere] ?? 'aucune'}${laHaut}`, bouton: 'Monter là-haut ▶', titre: 'La journée là-haut' })
// ─── L'enquête, « Qui écrit en violet ? » (lot RE) : une journée libre entre plusieurs pages ───
// La poste (poste-mystere.html) en est le centre. Chaque page finit par `vers` (où va Plume) et passe la partie ENTIÈRE à la
// suivante (`signalerFin(suite, etat)`), qui la reçoit comme une partie reprise. Pas de bouton entre elles : l'enfant vient
// de choisir où aller. Seuls le début du chapitre et la fête en ont un.
const LA_POSTE: Tableau = { page: 'poste-mystere.html', bouton: 'Mener l’enquête ▶', titre: 'Qui écrit en violet ?' }
const LA_FETE: Tableau = { page: 'preparatifs.html', bouton: 'Préparer la fête ▶', titre: 'La fête de la Grande Lanterne' }
const VERS_ENQUETE: Record<string, Tableau> = {
  poste: { page: LA_POSTE.page, bouton: 'Aller à la poste ▶', enchaine: true },
  village: { page: 'tournee.html#enquete', bouton: 'Aller au village ▶', enchaine: true },
  guet: { page: 'guet.html', bouton: 'Guetter ▶', enchaine: true },
  tunnel: { page: 'descente.html', bouton: 'Descendre ▶', enchaine: true },
  foret: { page: 'montagne.html#pepin', bouton: 'Aller dans la forêt ▶', enchaine: true },
  horloge: { page: 'horloge.html', bouton: 'Aller voir l’horloge ▶', enchaine: true },
  fete: LA_FETE,
}
const deLEnquete = (page: string) => /^(poste-mystere|guet|descente)\.html|#(enquete|pepin)/.test(page)
/** L'enquête quittée pour l'horloge ou pour la fête (d'autres histoires, leur propre partie) : on y revient sans rien perdre. */
let enqueteQuittee: Point | null = null
type Partie = { faits?: Record<string, unknown> }
const etapeFete = (p: Point) => (p.etat as Partie).faits?.['fete.etape']
/** « Pas encore », devant le carnet de la fête : l'enquête reprise le sait (elle ne finit plus toute seule par la fête). */
const remettreLaFete = (p: Point): Point => ({ ...p, etat: { ...(p.etat as Partie), faits: { ...(p.etat as Partie).faits, 'fete.etape': 'pas-encore' } } })
/** La montée de la fête (lot JF2) : la page lit les choix de l'enfant dans ses souvenirs (src/souvenirs.ts). */
const MONTEE: Tableau = { page: 'sentier-jeu.html', bouton: 'Monter au sommet ▶' }
/** Le lendemain de la fête (lot JF4) : la carte postale au mur de la poste ; puis l'île est à l'enfant. */
const LENDEMAIN: Tableau = { page: 'preparatifs.html#lendemain', bouton: 'Rentrer à la poste ▶', titre: 'Le lendemain de la fête' }
function suite(page: string, s: Record<string, string> | undefined, etat?: unknown): Tableau | null {
  const nom = page.split('#')[0]
  pointDeSuite = null
  if (deLEnquete(page)) {
    const t = VERS_ENQUETE[s?.vers ?? '']
    if (!t) return null
    const passe = { etat, plus: {} }
    // La fête et l'horloge fabriquent leur partie d'après les souvenirs (src/souvenirs.ts).
    // Dans les deux cas l'enquête attend : on y revient de l'horloge, et du carnet de la fête si l'on dit « Pas encore ».
    if (s!.vers === 'horloge' || t === LA_FETE) enqueteQuittee = estPoint(passe) ? passe : null
    else if (estPoint(passe)) pointDeSuite = passe
    return t === LA_FETE && enqueteQuittee ? { ...t, page: `${t.page}#retour${etapeFete(enqueteQuittee) === 'pas-encore' ? '&pas-encore' : ''}` } : t
  }
  if (nom === 'preparatifs.html' && s?.vers === 'poste') {
    pointDeSuite = enqueteQuittee && remettreLaFete(enqueteQuittee)
    enqueteQuittee = null
    return VERS_ENQUETE.poste
  }
  if (nom === 'horloge.html') {              // sans partie quittée, la poste se rouvre d'après les souvenirs
    pointDeSuite = enqueteQuittee
    enqueteQuittee = null
    return VERS_ENQUETE.poste
  }
  if (page.includes('apres-tempete')) { voieRiviere = s?.voie ?? voieRiviere; return montagne() }
  if (s?.vers === 'lendemain') return LENDEMAIN
  if (s?.vers === 'fin') return null         // toute l'histoire est jouée
  if (s?.vers === 'sentier' || nom === 'preparatifs.html') { enqueteQuittee = null; return MONTEE }
  if (nom === 'montagne.html') return LA_POSTE   // le soir de « Là-haut », un bruit sous le plancher : l'enquête commence
  if (nom === 'nuit.html') laHaut = (['alpage', 'observatoire', 'pomme'] as const).map((k) => (s?.[k] ? `&${k}=${s[k]}` : '')).join('')
  if (s?.vers === 'rive-est') {
    voieRiviere = s.voie ?? 'aucune'
    avecPlan = s.plan === '1'
    return { page: `rive-est.html#arrivee=${s.arrivee ?? 'pont'}${s.train ? '&train' : ''}`, bouton: 'Continuer ▶', titre: 'Sur la rive est…' }
  }
  if (s?.vers === 'grottes' || s?.vers === 'bateau') {
    voieRiviere = s.voie ?? 'aucune'
    avecPlan = s.plan === '1'
    if (s.vers === 'bateau') return { page: 'bateau.html', bouton: 'Aller au port ▶' }
    pontQuitte = { page, point }
    return { page: 'grottes-jeu.html', bouton: 'Aller aux grottes ▶' }
  }
  if (s?.vers === 'riviere') {
    pointDeSuite = pontQuitte?.point ?? null
    return { page: pontQuitte?.page ?? 'pont.html', bouton: 'Revenir au pont ▶' }
  }
  if (s?.berenice === '1') berenice = true
  if (nom === 'grottes-jeu.html') return { page: 'rive-est.html#arrivee=grottes', bouton: 'Continuer ▶' }
  if (nom === 'bateau.html') conductrice = estConductrice(s?.conduit)
  if (nom === 'bateau.html') return { page: 'rive-est.html#arrivee=crique', bouton: 'Continuer ▶' }
  if (s?.vers === 'nuit') return { page: `nuit.html#voie=${VOIE_NUIT[voieRiviere] ?? 'aucune'}${berenice ? '&berenice=1' : ''}${s.mot === 'margot' ? '&mot=margot' : ''}${conductrice ? `&conduit=${conductrice}` : ''}`, bouton: '▶ Rentrer à la poste', titre: 'La nuit de tempête' }
  if (nom === 'nuit.html' && s?.ensemble === '1' && voieRiviere === 'aucune')
    return { page: `pont.html#apres-tempete${avecPlan ? '=plan' : ''}`, bouton: 'Aller à la rivière ▶', titre: 'Le lendemain matin…' }
  if (nom === 'nuit.html') return montagne()
  if (s?.vers === 'sommet') return { page: 'fete-sommet.html', bouton: 'Continuer ▶', titre: 'Le sommet' }   // la montée de la fête (JF2) finie
  return null
}
const TITRE = pourHeros('Les aventures de Plume')
let liste: Tableau[] = [...TABLEAUX]

// ─── Reprendre où l'on en était (lot CR2, src/reprise.ts) ─────────────────────────────────────────────────────
// Gardé : le tableau en cours (dès qu'il part), ce que les tableaux se transmettent, et le dernier point de reprise que le
// tableau a envoyé. `#tableau=…` (un essai) ne lit ni n'écrit rien : il ne remplace pas la partie de l'enfant.
const PAGES = ['arrivee.html', 'tri.html', 'tournee.html', 'pont.html', 'rive-est.html', 'nuit.html', 'montagne.html', 'grottes-jeu.html', 'bateau.html', 'poste-mystere.html', 'guet.html', 'descente.html', 'horloge.html', 'preparatifs.html', 'sentier-jeu.html', 'fete-sommet.html']
let point: Point | null = null
/** Le navigateur peut refuser tout stockage (réglages, cadre d'un autre site) : on joue alors sans reprise. */
const stockage = (() => { try { return localStorage } catch { return null } })()
const garderPartie = () => { if (village) return; if (courrier) { if (stockage) ecrireReprise(stockage, { tableau: COURRIER, transmis: {}, point }, CLE_COURRIER) } else if (!demande && stockage) ecrireReprise(stockage, { tableau: liste[rang], transmis: { voie: voieRiviere, plan: avecPlan ? '1' : '', laHaut, berenice: berenice ? '1' : '', conduit: conductrice, pontQuitte: pontQuitte ? JSON.stringify(pontQuitte) : '', enqueteQuittee: enqueteQuittee ? JSON.stringify(enqueteQuittee) : '' }, point }) }

// ─── Le courrier du jour : des journées à part, dans la page de la tournée ────────────────────────────────────
// Proposé quand la tournée du village est faite (l'enfant connaît les habitants) ; `#courrier` l'ouvre tout de suite.
// Sa partie a sa clé (CLE_COURRIER) : l'histoire reste où elle en est, et se reprend après.
const COURRIER: Tableau = { page: 'tournee.html#courrier', bouton: '📬 Commencer ▶', titre: 'Le courrier du jour' }
let courrier = false
/** Le village après la tempête (jeux annexes, lot JA6) : une promenade à part, elle aussi ; rien n'en est gardé. Proposée
 *  quand la nuit de tempête est passée ; `#apres-tempete` seul l'ouvre tout de suite. */
const VILLAGE: Tableau = { page: 'tournee.html#apres-tempete', bouton: '🎨 Entrer ▶', titre: 'Le village après la tempête' }
const tempetePassee = (page: string) => /^(montagne|horloge|preparatifs|sentier-jeu|fete-sommet)\.html|#apres-tempete/.test(page) || deLEnquete(page)
/** Le même village avant la tempête : à la fin de la partie ouverte en ligne (`aSuivre`), l'enfant continue à explorer s'il veut. */
const PROMENADE: Tableau = { page: 'tournee.html#promenade', bouton: '🧭 Entrer ▶', titre: 'Le village de Mirabou' }
/** La nuit de tempête finie, la suite fermée : la même promenade, dans le village d'après la tempête. */
const PROMENADE_APRES: Tableau = { ...PROMENADE, page: 'tournee.html#promenade&apres-tempete' }
let promenade = PROMENADE
/** Le pont de la promenade (src/pont-promenade.ts), avec la voie de l'enfant. */
const PONT_PROMENADE = (): Tableau => ({ page: `pont.html#promenade&voie=${voieRiviere === 'aucune' ? souvenirs.voie() ?? 'aucune' : voieRiviere}`, bouton: '🌉 Entrer ▶', titre: 'Le pont du moulin' })
/** En promenade, on va et vient entre le village, le pont, les grottes et le bateau, sans bouton ; le pont est retrouvé comme on
 *  l'a laissé tant que cette page est ouverte. Le petit train et le pont mènent aussi à la halte de l'autre rive (rive-est.ts, PROMENADE) ;
 *  des autres façons de passer la rivière, on revient au pont. */
function suitePromenade(page: string, s: Record<string, string> | undefined): Tableau {
  pointDeSuite = null
  if (page.startsWith('pont.html')) pontQuitte = { page, point }
  if (/^(pont|tournee|rive-est)\.html/.test(page)) {
    const halte = `rive-est.html#promenade&arrivee=pont&voie=${voieRiviere === 'aucune' ? souvenirs.voie() ?? 'aucune' : voieRiviere}`
    const vers = { village: promenade.page, halte: `${halte}&train`, 'halte-a-pied': halte, grottes: 'grottes-jeu.html#promenade', bateau: 'bateau.html#promenade' }[s?.vers ?? '']
    if (vers) return { page: vers, bouton: 'Entrer ▶', enchaine: true }
  }
  pointDeSuite = pontQuitte?.point ?? null
  return { ...PONT_PROMENADE(), titre: undefined, enchaine: true }
}
let village = false
function ouvrirVillage(touche: boolean, tableau = VILLAGE): void {
  village = true
  pontQuitte = null
  liste = [tableau]
  charger(0)
  ecran(tableau.titre!)
  seul = touche
  if (touche) { $('#aller').hidden = true; pleinEcran() }
}
const boutonVillage: [string, () => void] = ['🎨 Se promener au village', () => ouvrirVillage(true)]
const tourneeFaite = (page: string) => deLEnquete(page) || !['arrivee.html', 'tri.html', 'tournee.html'].includes(page.split('#')[0])
/** `touche` : l'enfant vient de toucher un bouton de cette page, le tableau peut partir seul (sa voix est permise). */
function ouvrirCourrier(touche: boolean): void {
  courrier = true
  liste = [COURRIER]
  charger(0, (stockage && lireReprise(stockage, ['tournee.html'], CLE_COURRIER)?.point) ?? null)
  ecran(COURRIER.titre!)
  seul = touche
  if (touche) { $('#aller').hidden = true; pleinEcran() }
}
const boutonCourrier: [string, () => void] = ['📬 Le courrier du jour', () => ouvrirCourrier(true)]
/** Revenir à l'histoire, là où elle en est : la page se rouvre sans `#courrier`. */
function retourALHistoire(): void {
  const p = new URLSearchParams(location.hash.slice(1))
  p.delete('courrier')
  history.replaceState(null, '', `${location.pathname}${location.search}${p.size ? '#' + p : ''}`)
  location.reload()
}
function neuve(): void {
  if (params.has('depart')) return location.reload()
  if (!params.has('seulement')) liste = [...TABLEAUX]
  voieRiviere = 'aucune'
  avecPlan = false
  laHaut = ''
  berenice = false
  conductrice = ''
  pontQuitte = null
  enqueteQuittee = null
  ecran(TITRE)
  charger(0)
}

// La maison : le jeu, à côté de cette page (index.html), ou l'adresse donnée par `#maison=…`.
const MAISON = params.get('maison') ?? 'index.html'
const demande = params.get('tableau') ?? params.get('depart')

let rang = 0
let cadre: HTMLIFrameElement | null = null
let pret = false
let attendVu = false             // le tableau préviendra (`vu`) quand son image sera là
let enRoute = false              // parti, mais pas encore d'image
let seul = false                 // ce tableau part sans bouton (enchaîné au toucher de l'enfant dans le précédent)

// ─── Ce que Plume dit en chemin (src/attente.textes.ts) ───────────────────────────────────────────────────────
const MUET = params.has('muet')
const voix = new Voix({ reglages: { plume: { pitch: 1.1, rate: 1 } }, muet: MUET, permis: () => true })
let tic = 0
let longue = 0
/** Tenue quand Plume a fini sa phrase (un tableau enchaîné ne part pas au milieu : sa voix se mêlerait à la sienne). */
let dite: Promise<void> = Promise.resolve()
function direEnChemin(r: { qui: string; texte: string }): void {
  $('#phrase').textContent = r.texte
  $('#phrase').hidden = false
  if (!tic) { let t = performance.now(); tic = window.setInterval(() => { const n = performance.now(); voix.image((n - t) / 1000); t = n }, 100) }
  dite = MUET ? Promise.resolve() : voix.dire(r.qui, r.texte)
}
/** En route vers le tableau `rang` : sa phrase, puis une autre si c'est long. */
function enChemin(phrase: boolean): void {
  taireEnChemin()
  const r = phrase ? phraseVers(liste[rang].page) : null
  if (r) direEnChemin(r)
  longue = window.setTimeout(() => { if (!$('#carte').hidden && (!pret || enRoute)) direEnChemin(PHRASE_LONGUE) }, 9000)
}
function taireEnChemin(): void {
  clearTimeout(longue)
  clearInterval(tic)
  tic = 0
  voix.couper()
  dite = Promise.resolve()
  $('#phrase').hidden = true
}

function charger(i: number, depuis: Point | null = null): void {
  suspendre()                    // la lecture d'avance (src/avance.ts) laisse la ligne au tableau qui se charge
  rang = i
  point = depuis
  pret = false
  attendVu = enRoute = false
  seul = false
  $('#ambiance').hidden = true   // le tableau dira s'il a une ambiance
  cadre?.remove()
  cadre = document.createElement('iframe')
  cadre.allow = 'autoplay; fullscreen; microphone'
  cadre.title = 'Le prologue'
  const [fichier, propre] = liste[i].page.split('#')
  cadre.src = `${fichier}#partie&attendre${propre ? '&' + propre : ''}${courrier && conductrice ? '&conduit=' + conductrice : ''}${location.hash.length > 1 ? '&' + location.hash.slice(1) : ''}`
  $('#scene').append(cadre)
  const b = $<HTMLButtonElement>('#aller')
  b.disabled = true
  b.textContent = 'Un instant…'
}

function ecran(titre: string | null, quitter = false): void {
  $('#carte').hidden = false
  const carte = $('#carte')
  carte.classList.remove('a-suivre')
  // La fin du lien : une image du jeu, comme entre deux lieux (jamais l'écran noir).
  const lieu = quitter ? { image: imageSuite, nom: titre ?? '' } : lieuDe(liste[rang])
  carte.classList.toggle('noir', !lieu && (rang > 0 || quitter))
  if (lieu) attendreLieu(carte, lieu.image)
  else plusAttendre(carte)
  patienter(carte, !pret && !quitter)
  const nom = titre ?? lieu?.nom
  $('.titre').textContent = nom ?? ''
  $('.titre').hidden = !nom
  $('#aller').hidden = quitter
  document.querySelectorAll('#carte .fin').forEach((e) => e.remove())
  if (quitter) {
    const p = document.createElement('div')
    p.className = 'fin'
    const ile = document.createElement('button'); ile.textContent = "🏝️ Retour à l'île"; ile.onclick = () => location.assign(MAISON)
    const encore = document.createElement('button'); encore.textContent = '↻ Rejouer'; encore.className = 'clair'; encore.onclick = neuve
    if (courrier) { encore.textContent = '▶ Continuer l’histoire'; encore.onclick = retourALHistoire }
    p.append(ile, encore)
    $('.boite').append(p)
  }
}

addEventListener('message', (e) => {
  if (e.source !== cadre?.contentWindow) return
  const m = e.data as { plume?: boolean; pret?: boolean; fin?: boolean; suite?: Record<string, string>; etat?: unknown; point?: unknown; vu?: boolean; attendVu?: boolean; ambiance?: boolean }
  if (!m?.plume) return
  if (estPoint(m.point)) { point = m.point; garderPartie(); if (defiFini?.(m.point.etat)) return defiFait() }
  if (m.vu && enRoute) montrer()
  if (typeof m.ambiance === 'boolean') { $('#ambiance').hidden = !m.ambiance; if (m.ambiance) accorderAmbiance() }
  if (m.pret) {
    pret = true
    attendVu = !!m.attendVu
    patienter($('#carte'), false)
    if (seul) { const c = cadre; return void dite.then(() => { if (c === cadre) partir() }) }
    const b = $<HTMLButtonElement>('#aller')
    b.disabled = false
    b.textContent = liste[rang].bouton
  }
  // (Un tableau d'une version d'avant, gardé par le navigateur, peut croire la suite fermée : la partie, elle, la connaît.)
  if (m.fin && m.suite?.vers === 'a-suivre') return auBordDeLaSuite(liste[rang].page, { reveil: true }) ? aSuivre(liste[rang].page) : location.reload()
  if (m.fin && courrier) { cadre?.remove(); cadre = null; ecran('À bientôt pour le courrier !', true); return }
  if (m.fin) {
    if (rang + 1 >= liste.length && !params.has('seulement') && !params.has('depart')) { const t = village && liste[rang].page.includes('#promenade') ? suitePromenade(liste[rang].page, m.suite) : suite(liste[rang].page, m.suite, m.etat); if (t) liste.push(t) }
    if (rang + 1 < liste.length) {
      charger(rang + 1, pointDeSuite)
      garderPartie()
      seul = !!liste[rang].enchaine
      ecran(liste[rang].titre ?? null)
      if (seul) $('#aller').hidden = true
      enChemin(true)
    }
    else { const la = tempetePassee(liste[rang].page), toutFini = m.suite?.vers === 'fin'; cadre?.remove(); cadre = null; ecran(params.has('depart') ? 'C’est fini !' : toutFini ? 'L’île est à toi !' : 'À suivre !', true); if (la && !params.has('depart')) boutonsDuBas([boutonCourrier, boutonVillage]) }
  }
})

// Le toucher de l'enfant : plein écran (couché sur un téléphone), puis le tableau part.
// `plumeSon` (src/ambiance.ts) est appelé DANS ce toucher : l'iPhone ne permet un son qu'à ce moment-là.
$('#aller').onclick = () => { (cadre?.contentWindow as (Window & { plumeSon?: () => void }) | null)?.plumeSon?.(); pleinEcran(); partir() }
function montrer(): void { enRoute = false; taireEnChemin(); $('#carte').hidden = true }
function partir(): void {
  if (!pret || !cadre) return
  seul = false
  // Un tableau qui prépare encore son décor une fois parti (la tournée) dit quand il y a quelque chose à voir.
  if (attendVu) {
    enRoute = true
    ecran(liste[rang].titre ?? null)
    $('#aller').hidden = true
    if ($('#phrase').hidden) enChemin(false)
    patienter($('#carte'), true)
  } else montrer()
  garderPartie()
  // Une partie qui commence : ses journées se récompensent, son carnet de la fête est vide, ses choix sont oubliés.
  if (rang === 0 && !point && !courrier && !village) { if (!demande) oublierLesJournees(); souvenirs.effacer() }
  cadre.contentWindow?.postMessage({ go: true, point }, '*')
  cadre.focus()
  for (const l of Object.values(LIEUX)) new Image().src = l.image
  void lireDAvance(liste[rang].page)   // pendant que l'enfant joue, la suite se lit d'avance
}

// Le bouton 🎵 : la musique et l'ambiance (src/ambiance.ts), gardé d'une fois à l'autre ; les voix restent toujours.
let ambiance = ambianceVoulue()
function accorderAmbiance(): void {
  $('#ambiance').setAttribute('aria-pressed', String(ambiance))
  cadre?.contentWindow?.postMessage({ ambiance }, '*')
}
$('#ambiance').onclick = () => { ambiance = !ambiance; garderAmbiance(ambiance); accorderAmbiance() }

brancherPleinEcran()
$('#maison').onclick = () => location.assign(MAISON)

// `#tableau=pont` : commencer à ce tableau (pour essayer le dernier sans rejouer tout le prologue).
// Les tableaux d'après le pont : `#tableau=rive-est&arrivee=radeau`, `#tableau=nuit&voie=B`, `#tableau=montagne`, `#tableau=grottes-jeu`,
// `#tableau=preparatifs&voie=B` (la fête), `#tableau=bateau`, `#tableau=poste-mystere` (l'enquête ; `&etape=nom` : le matin du nom), `#tableau=guet`, `#tableau=descente`, `#tableau=horloge`, `#tableau=sentier-jeu&voie=B`, `#tableau=fete-sommet&voie=B&devine` (le reste de l'adresse est passé au tableau).
// `#tableau=montagne&pepin`, `#tableau=tournee&enquete[&poeme=signer]` : l'enquête, dans ces deux pages.
let depart = Math.max(0, TABLEAUX.findIndex((t) => t.page === `${demande}.html`))
if (demande && !depart && demande !== 'arrivee' && ['rive-est', 'nuit', 'montagne', 'preparatifs', 'grottes-jeu', 'bateau', 'poste-mystere', 'guet', 'descente', 'horloge', 'sentier-jeu', 'fete-sommet'].includes(demande)) {
  liste = [...TABLEAUX, { page: `${demande}.html`, bouton: 'Commencer ▶' }]
  depart = liste.length - 1
  if (demande === 'nuit') voieRiviere = Object.entries(VOIE_NUIT).find(([, v]) => v === params.get('voie'))?.[0] ?? 'augustin'
}
for (const [t, quoi] of [['montagne', 'pepin'], ['tournee', 'enquete']]) if (demande === t && params.has(quoi)) { liste = [...liste]; liste[depart] = { page: `${t}.html#${quoi}`, bouton: 'Commencer ▶' } }
// `&seulement` : rien que ce tableau, puis « À suivre » (essayer une mascotte sur un tableau, src/heros.ts).
if (params.has('seulement')) { liste = [liste[depart]]; depart = 0 }

// `#depart=notice` : un seul défi de l'histoire, sans ce qui le précède (src/departs.ts, chargé à la demande).
let defiFini: ((etat: unknown) => boolean) | null = null
function defiFait(): void { cadre?.remove(); cadre = null; ecran('C’est fini !', true) }
async function ouvrirDefi(id: string): Promise<void> {
  const { DEPARTS } = await import('./departs')
  const d = DEPARTS[id]
  if (!d) { ecran(TITRE); return charger(0) }
  liste = [{ page: d.page, bouton: 'Commencer ▶', titre: d.titre }]
  defiFini = d.fini ? (e) => d.fini!(e as Parameters<typeof d.fini>[0]) : null
  charger(0, { etat: d.etat(), plus: d.plus ?? {} })
  ecran(d.titre)
}

/** Le pont quitté, relu avec méfiance (comme tout ce qui est gardé) : illisible, le pont reprendra à son début. */
function relirePont(v: string | undefined): typeof pontQuitte {
  try {
    const p = JSON.parse(v || 'null') as { page?: unknown; point?: unknown } | null
    return p && typeof p.page === 'string' && p.page.split('#')[0] === 'pont.html' ? { page: p.page, point: estPoint(p.point) ? p.point : null } : null
  } catch { return null }
}
function relirePoint(v: string | undefined): Point | null {
  try { const p: unknown = JSON.parse(v || 'null'); return estPoint(p) ? p : null } catch { return null }
}
/** Une partie gardée : « Reprendre », avec le courrier et le village quand ils sont ouverts. Pas de bouton pour recommencer
 *  du début (Jérémie, 26/12) : il est dans l'espace parent du jeu. Le tableau gardé se charge pendant ce temps. */
function proposerDeReprendre(g: NonNullable<ReturnType<typeof lireReprise>>): void {
  voieRiviere = g.transmis.voie ?? 'aucune'
  avecPlan = g.transmis.plan === '1'
  laHaut = g.transmis.laHaut ?? ''
  berenice = g.transmis.berenice === '1'
  conductrice = estConductrice(g.transmis.conduit)
  pontQuitte = relirePont(g.transmis.pontQuitte)
  enqueteQuittee = relirePoint(g.transmis.enqueteQuittee)
  souvenirs.completer(g.transmis)
  const i = TABLEAUX.findIndex((t) => t.page === g.tableau.page)
  if (i < 0) liste = [...TABLEAUX, g.tableau]
  const r = i < 0 ? liste.length - 1 : i
  liste[r] = { ...liste[r], bouton: '▶ Reprendre' }
  charger(r, g.point)
  ecran(TITRE)
  // La suite vient de s'ouvrir : l'enfant se promenait déjà au village et au pont, il le peut encore.
  const auBord = g.point?.plus.reveil === true && /^(rive-est|nuit)\.html/.test(g.tableau.page)
  if (g.tableau.page.startsWith('nuit.html')) promenade = PROMENADE_APRES
  const autres = [...(tourneeFaite(g.tableau.page) ? [boutonCourrier] : []), ...(tempetePassee(g.tableau.page) ? [boutonVillage] : auBord ? [['🧭 Se promener au village', () => ouvrirVillage(true, promenade)] as [string, () => void]] : [])]
  if (autres.length) boutonsDuBas(autres)
}
/** La partie ouverte en ligne est finie (src/parties.ts). On ne propose pas de rejouer : cela effacerait la partie gardée pour
 *  la suite. Une autre mascotte, choisie au vestiaire, a la sienne et commence au début (src/reprise.ts). Le courrier du jour,
 *  proposé depuis le pont, le reste, et le village avec ses petits jeux aussi : l'enfant continue à explorer s'il veut, ou
 *  revient à la carte (Jérémie, 26/12). */
function aSuivre(page: string): void {
  cadre?.remove()
  cadre = null
  ecran('À suivre !', true)
  $('#carte').classList.add('a-suivre')
  document.querySelectorAll('#carte .fin').forEach((e) => e.remove())
  const village = tourneeFaite(page)
  promenade = page.startsWith('nuit.html') ? PROMENADE_APRES : PROMENADE
  const carte: [string, () => void] = ['🗺️ Revenir à la carte', () => location.assign(MAISON)]
  const boutons = village ? [['🧭 Continuer à explorer', () => ouvrirVillage(true, promenade)] as [string, () => void], ['🌉 Retourner au pont', () => ouvrirVillage(true, PONT_PROMENADE())] as [string, () => void], carte, boutonCourrier] : [carte]
  boutonsDuBas(boutons.map(([texte, f]) => [texte, () => { taireEnChemin(); f() }]))
  direEnChemin(village ? PHRASE_A_SUIVRE_AU_VILLAGE : PHRASE_A_SUIVRE)
  guetterLaSuite(() => $('.titre').textContent === 'À suivre !' && !$('#carte').hidden && !cadre)
}
function boutonsDuBas(l: [string, () => void][]): void {
  const p = document.createElement('div')
  p.className = 'fin'
  for (const [texte, f] of l) { const b = document.createElement('button'); b.textContent = texte; b.className = 'clair'; b.onclick = f; p.append(b) }
  $('.boite').append(p)
}
const gardee = demande || !stockage ? null : lireReprise(stockage, PAGES)
voieRiviere = gardee?.transmis.voie ?? 'aucune'            // le pont de la promenade la montre
conductrice = estConductrice(gardee?.transmis.conduit)     // le courrier la lit, même ouvert tout droit
if (params.has('depart')) void ouvrirDefi(params.get('depart')!)
else if (params.has('courrier')) ouvrirCourrier(false)
else if (params.has('apres-tempete') && !demande) ouvrirVillage(false)
else if (gardee && auBordDeLaSuite(gardee.tableau.page, gardee.point?.plus)) aSuivre(gardee.tableau.page)
else if (gardee) proposerDeReprendre(gardee)
else {
  ecran(depart ? liste[depart].titre ?? null : TITRE)
  charger(depart)
}

// Pour le robot (outils/jouer-prologue.cjs).
declare global { interface Window { prologue: unknown } }
window.prologue = { etat: () => ({ rang, page: liste[rang].page, pret, carte: !$('#carte').hidden, bouton: $('#aller').textContent, fin: !!document.querySelector('#carte .fin'), garde: point ? point.plus : null }) }
