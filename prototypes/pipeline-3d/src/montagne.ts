// La journée là-haut, JOUABLE (lot JLM du chapitre « Là-haut », 22/12) : montagne.html tient le moteur
// (src/adventure/histoire/montagne.ts, lot MM) et enchaîne les lieux, chacun dans sa page chargée dans un cadre
// (scène pilotée, src/pilote.ts ; lieux de plein air, src/lieu-pilote.ts) :
//   - la halte de la rive est et la lisière (montagne-halte.html) : la consigne du chapitre, deux boutons écrits
//     « Vers l'alpage » / « Vers l'observatoire » ;
//   - la forêt des Murmures (montagne-foret.html) : la flûte, la boule à piquants (Pépin provisoire), le poème bleu ;
//   - l'alpage (montagne-alpage.html) : Gisèle, la lettre de Rosalie, son mot, la pomme de Chevrette ;
//   - l'observatoire (montagne-observatoire.html) : attendre le soir, le mot de la porte, le réveil, Anatole, la
//     lettre d'Hector, le télescope ;
//   - entre l'alpage et l'observatoire (22/12) : planer d'un courant d'air à l'autre, ou marcher par la crête (boutons) ;
//   - la descente en luge (montagne-luge.html, 22/12) : le retour ; l'enfant touche à gauche ou à droite ;
//   puis le retour à la poste (écran noir : la poste et son tableau d'enquête sont au lot JL0).
// Partout, ce qui se touche est ce que le moteur ouvre ; rien n'est désigné (au doigt rien ne brille ; à la souris,
// ce qu'on survole s'éclaire un peu). La direction est toujours guidée : chaque arrivée dit le but (consignes MO17 à
// MO25 des fiches), une relance redit la consigne si l'enfant tourne en rond, le choix du chemin se fait par des
// boutons écrits. Les répliques, défis et récits viennent des fiches (PROPOSÉS, à relire par Jérémie).
// Dans l'adresse : #voie=A|B|passe|aucune (la voie du pont), #alpage=protege|abime, #observatoire=protege|abime (la
// nuit là-haut), #pomme=0 (sans la pomme de Lucie), #version=P1|P3|P5, #muet, #vite (robot),
// #pepin (chapitre du mystère, lot JE5 : la flûte dans le tronc, le poème posé devant, Pépin, les deux boutons ; un état du
// moteur donné au point de reprise et déjà dans l'enquête fait pareil, sans l'adresse),
// #annexe=etoiles|panneaux|panneaux-observatoire|pelotes|machine|chanson (un jeu annexe tout de suite), #ravin, #piste (les passages de Caramel et de Roussette), #sans-annexes (aucun habitant ne propose de jeu).
import { ECRITURE_DE_BERENICE } from '../../../src/adventure/histoire/gardiens'
import { direLesChemins } from './chemins-dits'
import { mainApres } from './la-main'
import { SonDesLieux } from './ambiance-lieux'
import andika from '../../../node_modules/@fontsource/andika/files/andika-latin-400-normal.woff2?inline'
import attachee from '../../../node_modules/@fontsource/playwrite-fr-trad/files/playwrite-fr-trad-latin-400-normal.woff2?inline'
import { begin, listActions, play, step, waiting } from '../../../src/adventure/noyau/actions'
import { evalCondition, indexOf } from '../../../src/adventure/noyau/etat'
import { issueForValue, type Geste } from '../../../src/adventure/noyau/gestes'
import { textToShow } from '../../../src/adventure/noyau/textes'
import type { Etat, Moment } from '../../../src/adventure/noyau/types'
import { mayBeSpoken } from '../../../src/adventure/noyau/voix'
import { attendreLieu, plusAttendre, selonLeHeros } from './attente'
import plumeAlpage from './attente/alpage.webp'
import sansAlpage from './attente/mascottes/alpage.webp'
import plumeForet from './attente/foret.webp'
import sansForet from './attente/mascottes/foret.webp'
import plumeHalte from './attente/halte.webp'
import sansHalte from './attente/mascottes/halte.webp'
import plumeLuge from './attente/luge.webp'
import sansLuge from './attente/mascottes/luge.webp'
import plumeObservatoire from './attente/observatoire.webp'
import sansObservatoire from './attente/mascottes/observatoire.webp'
import plumePosteNuit from './attente/poste-nuit.webp'
import sansPosteNuit from './attente/mascottes/poste-nuit.webp'
import plumeSuite from './attente/fin-suite.webp'
import sansSuite from './attente/mascottes/fin-suite.webp'
import { finDeJournee as recompenser } from './fin-journee'
import { A_SUIVRE } from './fin-journee.textes'
import { TABLEAU } from '../../../src/adventure/histoire/montagne'
import { depart as departDonne, ENCHAINE, garder, relireEtat, signalerFin } from './enchaine'
import { souvenirs } from './souvenirs'
import type { Point } from './reprise'
import { BOUTON_TRAIN, prendreLeTrain } from './prendre-train'
import { garesOuvertes } from '../../../src/adventure/histoire/train'
import { partieDeLaHaut, proposes, type Nuit } from './montagne-partie'
import { aller as menerA, versPepin } from './mystere-partie'
import { BUTS_MYSTERE } from '../../../src/adventure/histoire/mystere'
import { ctx, H, voieDeLaNuit } from './nuit-partie'
import { annexeProposee, annexesIci, boutonIci, ESSAIS, finDeJournee, jouerLaHaut, lePassage, PASSAGES_FORET, passageAPresenter, registre, remarquerIci, souffle } from './montagne-annexes'
import { respirer } from './proposer'
import { Cadres, quand, type Scene } from './pilote'
import { DELAIS, relancer } from './relance'
import { direSurvol, relier } from './liens-boutons'
import { D_OU_VIENT_LA_POMME, OU_LA_POSER } from './pomme.textes'
import { DEJA_DONNEE, PLUS_HAUT } from './poteau.textes'
import { octets } from './rendu'
import { remplirSacoche } from './sacoche'
import { donnerLaMain, preterOuverture, signalerAgi } from './passer'
import { Voix } from './voix'
import './jouer.css'
import './nuit.css'

// Les images d'attente : avec Plume, ou sans si une mascotte joue.
const imagePosteNuit = selonLeHeros(plumePosteNuit, sansPosteNuit)
const imageSuite = selonLeHeros(plumeSuite, sansSuite)
const imageAlpage = selonLeHeros(plumeAlpage, sansAlpage)
const imageForet = selonLeHeros(plumeForet, sansForet)
const imageHalte = selonLeHeros(plumeHalte, sansHalte)
const imageLuge = selonLeHeros(plumeLuge, sansLuge)
const imageObservatoire = selonLeHeros(plumeObservatoire, sansObservatoire)

const $ = <T extends HTMLElement>(s: string) => document.querySelector<T>(s)!
const params = new URLSearchParams(location.hash.slice(1))
const VITE = params.has('vite')
const MAISON = params.get('maison') ?? 'index.html'
const VERSION = (['P1', 'P3', 'P5'] as const).find((v) => v === params.get('version')) ?? 'P1'
/** L'adresse d'abord, puis le souvenir de la partie (src/souvenirs.ts). */
const laNuit = (lieu: 'alpage' | 'observatoire') => ((params.get(lieu) ?? (ENCHAINE ? souvenirs.bilan(lieu) : null)) === 'abime' ? 'abime' : 'protege')
const NUIT: Nuit = {
  voie: voieDeLaNuit(params.get('voie'), ENCHAINE ? souvenirs.voie() : null),
  alpage: laNuit('alpage'),
  observatoire: laNuit('observatoire'),
  pomme: params.get('pomme') !== '0',
}
for (const [nom, f] of [['Andika', andika], ['Playwrite FR Trad', attachee]] as const) {
  const ff = new FontFace(nom, octets(f))
  await ff.load()
  ;(document.fonts as unknown as { add(f: FontFace): void }).add(ff)
}
const ix = indexOf(H)

// ─── Le moteur : la partie au matin d'après la tempête, juste avant la halte ───────────────────────────────
const PEPIN = params.has('pepin')
/** Le chapitre de Pépin : les vrais choix de l'enfant reposés sur la partie, sauf ceux qu'il va faire ici. */
function partieDeLEnquete(): ReturnType<typeof versPepin> {
  const v = versPepin(NUIT)
  if (!ENCHAINE) return v
  const e = souvenirs.reposer(H, v.etat)
  return { ...v, etat: { ...e, faits: { ...e.faits, 'pepin.rencontre': false, 'pepin.poeme': 'aucun' } } }
}
const D = PEPIN ? partieDeLEnquete() : partieDeLaHaut(NUIT)
let etat: Etat = D.etat
const journal: string[] = []
const noter = (s: string) => { journal.push(s); $('#journal').textContent = journal.slice(-14).join('\n') }
noter(`Nuit : voie ${NUIT.voie}, alpage ${NUIT.alpage}, observatoire ${NUIT.observatoire}, pomme ${NUIT.pomme ? 'oui' : 'non'}`)
const actions = () => listActions(H, etat, ctx)
const propose = (m: string) => actions().some((a) => a.type === 'jouer' && a.moment === m)
const allers = () => actions().flatMap((a) => (a.type === 'aller' ? [a.vers] : []))
const joue = (m: string) => (etat.joues[m] ?? 0) > 0
/** L'enquête des lettres violettes est commencée : on ne revient ici que pour Pépin. */
const enEnquete = () => joue('trois-pistes')
/** Pépin attend le poème, ou qu'on choisisse : rien d'autre ne se propose. */
const pepinAttend = () => enEnquete() && (propose('poser-le-poeme') || propose('poeme-de-pepin'))
const soirVenu = () => etat.moment === 'soir'
function jouer(m: string): void {
  const a = actions().find((x) => x.type === 'jouer' && x.moment === m)
  if (!a) throw new Error(`Le moteur ne propose pas « ${m} » (${proposes(etat).join(', ')})`)
  etat = begin(H, etat, ctx, a)
}
const texteDe = (defi: string, objet?: string) => (textToShow(H, etat, defi, VERSION, objet) ?? textToShow(H, etat, defi, 'P3', objet))?.texte ?? ''

// ─── Les lieux : une page par lieu du moteur ──────────────────────────────────────────────────────────
const PAGES: Record<string, { page: string; titre: string; image: string }> = {
  'riviere.rive-est': { page: 'montagne-halte.html', titre: 'À la halte', image: imageHalte },
  'foret.lisiere': { page: 'montagne-halte.html', titre: 'À la lisière', image: imageHalte },
  'foret.murmures': { page: 'montagne-foret.html', titre: 'La forêt des Murmures', image: imageForet },
  'montagne.alpage': { page: 'montagne-alpage.html', titre: 'L’alpage de Gisèle', image: imageAlpage },
  'montagne.observatoire': { page: 'montagne-observatoire.html', titre: 'L’observatoire', image: imageObservatoire },
  'village.poste': { page: 'enquete.html', titre: 'De retour à la poste', image: imagePosteNuit },
}
const bilan = (p: string) => String(etat.faits[`tempete.bilan.${p}`] ?? 'protege')
/** Ce que la page d'un lieu doit montrer, d'après le moteur. */
function reglage(lieu: string): Record<string, unknown> {
  const moment = soirVenu() ? 'soir' : 'jour'
  if (lieu === 'foret.murmures') return { moment, voie: NUIT.voie, poeme: texteDe('poeme-bleu'), poemeRamasse: joue('poeme-bleu'), balancoireConnue: etat.faits['balancoire.connue'] === true,
    ...(enEnquete() && { pepin: propose('poeme-de-pepin') ? 'choix' : joue('poser-le-poeme') ? 'apres' : 'attend', poemeSigne: texteDe('poeme-signe') }) }
  if (lieu === 'montagne.alpage') return { moment, bilan: bilan('alpage'), chevrette: etat.faits.chevrette }
  if (lieu === 'montagne.observatoire') return { moment, bilan: bilan('observatoire'), motPorte: texteDe('mot-de-la-porte'), reveille: joue('reveiller-anatole') }
  if (lieu === 'village.poste') return { papiers: auTableau() }
  return { moment, lieu, poteau: ix.elements.get('poteau')?.cases }
}
/** Au tableau d'enquête, le soir : chaque papier de la page, l'indice du moteur, ce qui y est écrit (les fiches). La lettre
 *  violette du matin y est déjà ; Plume rapporte le reste. */
const PAPIERS: { id: string; indice: string; ecriture: 'attachee' | 'imprimerie'; texte: () => string }[] = [
  { id: 'lettre_violette_2', indice: 'indice.porte-fermee', ecriture: ECRITURE_DE_BERENICE, texte: () => texteDe('lettre-violette-2') },
  { id: 'poeme', indice: 'indice.poeme-bleu', ecriture: 'imprimerie', texte: () => texteDe('poeme-bleu') },
  { id: 'mot', indice: 'indice.lettres-attachees', ecriture: 'attachee', texte: () => texteDe('mot-de-gisele') },
  // « ce qu'a dit Anatole : Bérénice ne voit plus les étoiles » : la carte garde ce qu'il a dit.
  { id: 'carte.1', indice: 'indice.berenice-etoiles', ecriture: 'imprimerie', texte: () => `${TABLEAU['indice.berenice-etoiles'].nom.split(' : ')[1]}.` },
]
const posee = (indice: string) => indice === 'indice.porte-fermee' || etat.faits[`enquete.pose.${indice.slice(7)}`] === true
const auTableau = () => PAPIERS.filter((p) => posee(p.indice) || etat.sait.includes(p.indice))
  .map((p) => ({ id: p.id, texte: p.texte(), ecriture: p.ecriture, epingle: posee(p.indice) ? TABLEAU[p.indice].question : null }))
/** Le lieu est dans un cadre : ses touchers remettent les relances à zéro. */
let remettreAZero = () => {}
const cadres = new Cadres($('#scene'), VITE ? '&vite' : '', () => remettreAZero())
let scene: Scene | null = null
let pageCourante = ''
let lieuMontre = ''
/** Plume arrive en planant : elle est déjà posée, elle ne remonte pas le chemin. */
let enVol = false
/** Plume est montée par la balançoire : elle arrive plus haut sur le chemin de l'alpage (la moitié est faite). */
let enBalancoire = false
const pagesVues: string[] = []
/** Montre le lieu du moteur (écran noir et titre pendant le chargement), puis Plume y arrive depuis `depuis`. */
async function montrerLieu(lieu: string, depuis: string | null, montre = reglage(lieu)): Promise<void> {
  const p = PAGES[lieu]
  if (!p) return
  if (p.page !== pageCourante) {
    noir(p.titre, p.image)
    pageCourante = p.page
    scene = await cadres.charger(p.page, p.titre)
    scene.lireAvec?.((t) => void voix.dire('plume', t, { lireEnsemble: true }))
    pagesVues.push(p.page)
  }
  lieuMontre = lieu
  await scene!.regler(montre)
  const arrivee = enVol ? Promise.resolve() : scene!.arriver?.(enBalancoire && lieu === 'montagne.alpage' ? `${depuis}:balancoire` : depuis) ?? Promise.resolve()
  enBalancoire = false
  enVol = false
  rideau(false)
  await arrivee
}

// ─── L'écran noir, les bulles, le récit, les choix, la sacoche ─────────────────────────────────────────
function noir(titre: string | null, image: string | null = null): void {
  $('#carte').hidden = false
  if (image) attendreLieu($('#carte'), image)
  else plusAttendre($('#carte'))
  $('.titre').textContent = titre ?? ''
  $('.titre').hidden = !titre
  $('#aller').hidden = true
  $('#recit-noir').textContent = ''
}
function rideau(on: boolean): void { $('#carte').hidden = !on }
const attendre = (s: number) => new Promise<void>((ok) => setTimeout(ok, (VITE ? 0.15 : 1) * s * 1000))
const REGLAGES: Record<string, { pitch: number; rate: number }> = {
  plume: { pitch: 1.1, rate: 1 }, barnabe: { pitch: 0.6, rate: 0.9 }, margot: { pitch: 1.35, rate: 1.15 },
  noisette: { pitch: 1.5, rate: 1.15 }, moka: { pitch: 1.4, rate: 1.15 },
  gisele: { pitch: 0.95, rate: 0.95 }, chevrette: { pitch: 1.45, rate: 1.15 }, anatole: { pitch: 0.7, rate: 0.8 }, pepin: { pitch: 1.6, rate: 0.9 },
}
const voix = new Voix({ reglages: REGLAGES, muet: params.has('muet'), permis: (t, ens) => mayBeSpoken(H, t, ens), jeuEnCours: () => attente === 'vol' || attente === 'luge' || attente === 'balancoire' })
const nomDe = (id: string) => ix.personnages.get(id)?.nom ?? (id === 'plume' ? 'Plume' : id)
let bulles = 0
async function dire(qui: string, texte: string, consigne = false): Promise<void> {
  if (voix.occupee && !(await voix.place())) return
  const moi = ++bulles
  $('#bulle').hidden = false
  $('#qui').textContent = nomDe(qui) + ' : '
  $('#dit').textContent = texte
  noter(`${nomDe(qui)} : ${texte}`)
  if (consigne && !DE_LA_POMME({ qui, texte })) butAvantLaPomme = { qui, texte }
  if (voix.saute(qui, texte, consigne)) { $('#bulle').hidden = true; return }      // l'enfant est passé à la suite
  scene?.parle?.(qui)
  await voix.dire(qui, texte, { consigne })
  await attendre(0.3)
  if (moi !== bulles) return           // coupée par une réplique suivante : la bulle est à elle
  scene?.parle?.(null)
  $('#bulle').hidden = true
}
const phrase = (s: string) => s.charAt(0).toUpperCase() + s.slice(1).replace(/\s*;\s*/g, '. ').replace(/[.!…]?$/, (m) => m || '.')
/** Le retour en luge : la page de la descente remplace le lieu (le moteur, lui, est encore là-haut). */
const LUGE = 'montagne-luge.html'
async function versLaLuge(): Promise<void> {
  noir('La descente en luge', imageLuge)
  pageCourante = LUGE
  scene = await cadres.charger(LUGE, 'La descente en luge')
  scene.surRelance?.(() => { const c = voix.consigne; if (c && !voix.parle) void voix.dire(c.qui, c.texte) })
  pagesVues.push(LUGE)
  await scene.regler({ moment: soirVenu() ? 'soir' : 'jour' })
  rideau(false)
}
/** Par la crête en planant : le ciel est celui de la page de l'alpage, dans les deux sens (le moteur change de lieu après). */
async function planer(): Promise<void> {
  const retour = etat.lieu === 'montagne.observatoire'
  if (retour) {
    noir(PAGES['montagne.alpage'].titre, PAGES['montagne.alpage'].image)
    pageCourante = PAGES['montagne.alpage'].page
    scene = await cadres.charger(pageCourante, PAGES['montagne.alpage'].titre)
    scene.lireAvec?.((t) => void voix.dire('plume', t, { lireEnsemble: true }))
    pagesVues.push(pageCourante)
    await scene.regler(reglage('montagne.alpage'))
  }
  scene!.surRelance?.(() => { const c = voix.consigne; if (c && !voix.parle) void voix.dire(c.qui, c.texte) })
  const vol = scene!.planer!(retour ? 'retour' : 'aller')
  rideau(false)
  attente = 'vol'
  void son.musique('musique-vol', 0.5)
  await vol
  void son.musique(null, 0, 3)
  attente = 'occupe'
  enVol = retour
}
/** Un pas « temps » (ou ce que montre une issue) : le lieu le met en scène ; le récit s'écrit en petit, sans voix. */
async function temps(montre: string): Promise<void> {
  noter(`(${montre})`)
  if (montre.startsWith('une petite flûte') || montre.startsWith('la flûte joue tout près')) void son.musique('flute-pepin', 0.5)
  if (montre.startsWith('une luge attend')) await versLaLuge()
  else if (pageCourante === LUGE && scene?.descendre) { attente = 'luge'; await scene.descendre(); attente = 'occupe'; return }
  if (montre.startsWith('Plume se laisse porter')) return planer()
  if (montre.startsWith('Noisette et Moka sautent') || montre.startsWith('Plume tire la corde')) {
    enBalancoire = true
    attente = 'balancoire'
    void son.musique('musique-vol', 0.5)
    await (scene as Scene & { balancoire(avecEux: boolean, dire: (q: string, t: string) => Promise<void>): Promise<void> }).balancoire(montre.startsWith('Noisette'), (q, t) => dire(q, t))
    void son.musique(null, 0, 3)
    attente = 'occupe'
    return
  }
  if (montre.startsWith('Plume monte par le sentier')) return scene?.partir?.('montagne.alpage')
  if (montre.startsWith('Plume prend le sentier de crête')) return scene?.partir?.(etat.lieu === 'montagne.alpage' ? 'montagne.observatoire' : 'montagne.alpage')
  if (!$('#carte').hidden) { $('#recit-noir').textContent = phrase(montre); await attendre(2.4); return }
  $('#recit').textContent = phrase(montre)
  $('#recit').hidden = false
  await (scene?.temps?.(montre) ?? attendre(1.6))
  $('#recit').hidden = true
}
/** `image` : ce qui se touche dans l'image et vaut un choix (rend l'id touché) ; le premier des deux gagne. */
preterOuverture(() => !$('#choix').hidden)
function choisir(options: { id: string; bouton: string }[], image?: () => Promise<string>, valent: Record<string, string> = {}, enBas = !!image): Promise<string> {
  return new Promise((rendre) => {
    const la = scene
    const ok = (id: string) => { signalerAgi(); $('#choix').hidden = true; la?.designer?.([]); la?.surSurvol?.(null); direSurvol(null); if (image) scene?.cesser?.(); rendre(id) }
    void image?.().then(ok)
    const boite = $('#choix')
    boite.innerHTML = ''
    // Quand l'image répond aussi, les boutons descendent et ne la voilent pas (Plume et le poteau étaient dessous).
    boite.classList.toggle('en-bas', enBas)
    for (const o of options) {
      const b = document.createElement('button')
      b.textContent = o.bouton
      b.dataset.id = o.id
      b.onclick = () => ok(o.id)
      boite.append(b)
      if (image) relier(b, Object.keys(valent).filter((v) => valent[v] === o.id), (vers) => la?.designer?.(vers))
    }
    if (image) la?.surSurvol?.(direSurvol)
    boite.hidden = false
    donnerLaMain()
  })
}
/** La sacoche : ce qu'on peut donner ici (les lettres de là-haut, la pomme de Lucie), quand le moteur le propose. */
let choisie: string | null = null
const POUR: Record<string, string> = { 'lettre.gisele': 'livrer.gisele', 'lettre.anatole': 'livrer.anatole', pomme: 'la-pomme-de-chevrette', 'poeme-bleu': 'poser-le-poeme' }
let relancerToucher: (() => void) | null = null
function sacoche(montrer = true): void {
  if (!montrer) { $('#sacoche').hidden = true; return }
  const ici = Object.keys(POUR).filter((o) => etat.sacoche.includes(o) && propose(POUR[o]))
  if (choisie && !ici.includes(choisie)) choisie = null
  remplirSacoche($('#sacoche'), ici, choisie, (o) => texteDe('poteau-de-l-est', o), (o) => {
    choisie = choisie === o ? null : o
    if (choisie === 'pomme') pommeADire = true
    noter(choisie ? `dans la sacoche : ${choisie}` : 'rangé dans la sacoche')
    sacoche()
    relancerToucher?.()
  })
}

/** La pomme de Lucie vient d'être choisie : Plume dit d'où elle vient (une fois), puis où la poser, pendant que l'image
 *  montre Chevrette et la pierre plate (Jérémie, 24/12). La pomme donnée, le but d'avant est redit. */
let pommeADire = false, origineDite = false
let butAvantLaPomme: Voix['consigne'] = null
const DE_LA_POMME = (c: Voix['consigne']) => !!c && /pomme/.test(c.texte)
async function direLaPomme(): Promise<void> {
  pommeADire = false
  if (!origineDite && !joue('la-pomme-de-lucie')) {
    origineDite = true
    // Deux répliques libres, l'une après l'autre : dans une seule, la seconde attendrait la fin d'elle-même (Voix.place).
    const origine = dire(D_OU_VIENT_LA_POMME.qui, D_OU_VIENT_LA_POMME.texte)
    voix.libre(origine)
    await origine
  }
  if (choisie === 'pomme' && attente === 'toucher') voix.libre(dire(OU_LA_POSER.qui, OU_LA_POSER.texte, true))
}

// ─── Le moteur pas à pas ─────────────────────────────────────────────────────────────────────────────
/** Les défis lus de près : où est l'écrit (la page du lieu s'en approche). */
const ECRIT_DU_DEFI: Record<string, string> = { 'poeme-bleu': 'papier-bleu', 'mot-de-gisele': 'gisele', 'mot-de-la-porte': 'mot-de-la-porte', 'poeme-signe': 'poeme-signe' }
/** Un geste du moteur : l'enfant l'a déjà fait en touchant (rend l'issue) ; les aiguilles : la page rend l'heure. */
async function geste(m: Moment, g: Geste): Promise<void> {
  if (g.geste === 'tourner') {
    for (;;) {
      const valeur = (await scene!.valeur?.(g.sur)) ?? ''
      const issue = issueForValue(H, g, valeur)
      noter(`le réveil montre ${valeur} → « ${issue} »`)
      const o = g.issues.find((x) => x.id === issue)!
      etat = step(H, etat, ctx, issue)
      if (o.montre) await temps(o.montre)
      if (!o.aide) return
      if (o.dit) await dire(o.dit.qui, o.dit.texte, !!o.aide)      // une aide coupée reste écrite
      // Pas la bonne heure : le réveil reste muet ; Plume dit comment on lit l'heure (lot CR7), relit le mot de la porte, puis on retourne aux aiguilles.
      await scene?.lire?.('mot-de-la-porte', texteDe('mot-de-la-porte'))
      const w = waiting(H, etat, ctx)
      if (!w || w.pas.t !== 'geste') return
    }
  }
  const o = g.issues.find((x) => !x.aide)!
  noter(`${m.id} : ${g.geste} ${g.sur} → ${o.id}`)
  etat = step(H, etat, ctx, o.id)
  if (o.montre) await temps(o.montre)
}
/** Joue ce que le moteur déroule, jusqu'à ce qu'il attende l'enfant (un choix) ou plus rien. */
/** Plus que des paroles avant que le moteur attende l'enfant ? Elles se disent pendant qu'il a la main (src/la-main.ts). */
const laMain = () => mainApres(H, etat, ctx)
async function derouler(): Promise<void> {
  for (;;) {
    const w = waiting(H, etat, ctx)
    if (!w || w.pas.t === 'choix' || (w.pas.t === 'geste' && w.moment.id.startsWith('au-tableau.'))) return
    // Le lendemain matin commence l'enquête (mystere.ts) : c'est le tableau suivant qui la joue.
    if (w.moment.id === 'trois-pistes') return
    // La journée va finir (le retour part de lui-même) : c'est la dernière occasion de proposer le jeu du lieu.
    if (w.moment.id === 'retour-de-la-montagne' && (await proposerAnnexe())) continue
    const p = w.pas
    const avant = { lieu: etat.lieu, moment: etat.moment }
    if (p.t === 'dit') { const d = dire(p.qui, p.texte, !!p.consigne); if (laMain()) voix.libre(d); else await d }
    else if (p.t === 'temps') await temps(p.montre)
    else if (p.t === 'defi') { noter(`(défi) ${p.defi}`); await scene?.lire?.(ECRIT_DU_DEFI[p.defi] ?? p.defi, texteDe(p.defi)) }
    else if (p.t === 'a-ecrire') noter(`(à écrire : ${p.quoi})`)
    if (p.t === 'geste') await geste(w.moment, p)
    else etat = step(H, etat, ctx)
    await apres(avant)
  }
}
/** Après un pas : le moteur a pu changer de lieu (le retour), ou le soir est venu. */
async function apres(avant: { lieu: string; moment: string }): Promise<void> {
  if (etat.lieu !== avant.lieu) {
    // La consigne était celle du lieu quitté : « L'alpage ou l'observatoire ? » ne monte pas avec Plume dans la forêt.
    voix.consigne = null
    if (PAGES[etat.lieu]) await montrerLieu(etat.lieu, avant.lieu)
    else { noir(null); pageCourante = ''; lieuMontre = etat.lieu }
  } else if (etat.moment !== avant.moment && PAGES[etat.lieu]) await scene?.regler(reglage(etat.lieu))
}

// ─── Les jeux annexes de là-haut (src/montagne-annexes.ts) ─────────────────────────────────────────────
const direAnnexe = Object.assign((qui: string, texte: string) => dire(qui, texte), { couper: () => voix.couper() })
const ouEnEstOn = () => ({ lieu: etat.lieu, joue, fait: (cle: string) => etat.faits[cle] === true })
async function jouerAnnexe(jeu: string, lieu = etat.lieu): Promise<void> {
  noter(`jeu annexe : ${jeu}`)
  sacoche(false)
  attente = 'annexe'
  if (PASSAGES_FORET.includes(jeu)) await lePassage(jeu, scene!, direAnnexe, VERSION === 'P5')
  else await jouerLaHaut(jeu, lieu, scene!, direAnnexe, () => voix.couper())
  respirer()
  attente = 'occupe'
}
/** Une réplique des fiches, par sa clé. */
const replique = (cle: string) => H.moments.flatMap((m) => m.pas).flatMap((p) => (p.t === 'dit' && p.cle === cle ? [{ qui: p.qui, texte: p.texte }] : []))[0]
/** Ce qu'il y a à faire : la consigne du lieu ; sinon le but de la journée, d'après les lettres qui restent (les deux
 *  chemins ne se demandent qu'à la halte, là où on les choisit) ; null : il ne reste qu'à dire les chemins. */
function but(): { qui: string; texte: string } | null {
  if (voix.consigne) return voix.consigne
  if (enEnquete()) return BUTS_MYSTERE.find((b) => b.lieu === etat.lieu && evalCondition(H, etat, ctx, b.si))?.dit ?? null
  const [gisele, anatole] = [etat.sacoche.includes('lettre.gisele'), etat.sacoche.includes('lettre.anatole')]
  if (gisele && anatole) return etat.lieu === 'riviere.rive-est' ? replique('MO17') : null
  return anatole ? replique('MO20') : gisele ? replique('MO25') : null
}
/** Après un détour, le but de la journée est redit. */
async function redire(): Promise<void> { const c = but(); if (c) await dire(c.qui, c.texte, true) }
/** Le but redit pendant que l'enfant a la main : il se tait dès qu'il choisit (seulement une réplique à la fois : une
 *  liste comme celle des chemins s'attendrait elle-même). */
const relance = (): Promise<void> => { const d = redire(); voix.libre(d); return d }
/** Les relances d'une attente (src/relance.ts : deux au plus, jamais pendant une parole ni une marche ; un toucher
 *  remet le compte à zéro et les coupe). `marche` : Plume est déjà partie, l'attente n'est tenue qu'à l'arrivée. */
function relancerIci(attendu: Promise<unknown>, marche: () => boolean, dires: (() => Promise<void>)[]): void {
  remettreAZero = relancer(attendu, dires.map((dire, i) => ({ apres: VITE ? 4 : DELAIS[i], dire })), () => !!voix.parle || !$('#bulle').hidden || marche())
}
/** Un habitant propose son jeu de lui-même (une seule fois) ; vrai s'il l'a fait. */
async function proposerAnnexe(): Promise<boolean> {
  const jeu = PAGES[etat.lieu] && lieuMontre === etat.lieu ? annexeProposee(ouEnEstOn()) : null
  if (jeu) await jouerAnnexe(jeu)
  return !!jeu
}
/** `#annexe=etoiles` : le jeu tout de suite, sans la journée ; on le rejoue en touchant l'habitant. */
async function essayerAnnexe(essai: string): Promise<void> {
  const e = ESSAIS[essai], { jeu } = e
  await montrerLieu(e.lieu, null, e.reglage)
  await jouerAnnexe(jeu, e.lieu)
  for (;;) { await attendreToucher([`annexe:${jeu}`]); await jouerAnnexe(jeu, e.lieu) }
}

// ─── Ce qui se touche ────────────────────────────────────────────────────────────────────────────────
/** Les moments qu'on ouvre en touchant une chose du lieu (l'ancre du moment). */
const CHOSE: Record<string, string> = { 'poeme-bleu': 'papier-bleu', 'le-tronc-creux': 'tronc-creux', 'mot-de-gisele': 'gisele', 'reveiller-anatole': 'reveil', 'au-telescope': 'telescope', 'monter-a-l-alpage': 'balancoire' }
/** Ceux qu'on ouvre en donnant ce qu'on a choisi dans la sacoche. */
const DONNER: Record<string, [string, string]> = { 'livrer.gisele': ['lettre.gisele', 'gisele'], 'livrer.anatole': ['lettre.anatole', 'anatole'], 'la-pomme-de-chevrette': ['pomme', 'pierre-plate'] }
function ouverts(): { ids: string[]; moments: Record<string, string> } {
  const moments: Record<string, string> = {}
  for (const a of actions()) {
    if (a.type !== 'jouer') continue
    if (CHOSE[a.moment]) moments[CHOSE[a.moment]] ??= a.moment
    const d = DONNER[a.moment]
    if (d && choisie === d[0]) moments[d[1]] = a.moment
  }
  // La pomme encore dans la sacoche : toucher Chevrette, c'est comme toucher la pomme.
  if (choisie !== 'pomme' && etat.sacoche.includes('pomme') && propose('la-pomme-de-chevrette')) moments.chevrette = 'la-pomme-de-chevrette'
  // Pépin est dans son tronc : le poème se pose devant (choisi dans la sacoche, ou en touchant le tronc). Ensuite, on redescend.
  if (propose('poser-le-poeme')) return { ids: ['tronc-creux'], moments: { 'tronc-creux': 'poser-le-poeme' } }
  // Revenue pour la flûte sans avoir ramassé le poème : lui d'abord, sans quoi Pépin n'aurait rien à voir.
  if (enEnquete() && propose('poeme-bleu')) return { ids: ['papier-bleu'], moments: { 'papier-bleu': 'poeme-bleu' } }
  // La pomme en main : l'image ne montre plus que la pierre où la poser (la ranger, dans la sacoche, rouvre le reste).
  if (moments['pierre-plate']) return { ids: ['pierre-plate'], moments }
  const ids = [...allers().filter((l) => !enEnquete() || l === 'foret.lisiere'), ...Object.keys(moments), ...annexesIci(ouEnEstOn()).map((j) => `annexe:${j}`)]
  if (etat.lieu === 'montagne.observatoire' && !soirVenu() && actions().some((a) => a.type === 'attendre')) ids.push('attendre:soir')
  return { ids, moments }
}
let attente: 'depart' | 'annexe' | 'toucher' | 'papiers' | 'choix' | 'luge' | 'vol' | 'balancoire' | 'occupe' | 'fin' = 'depart'
let ouvertsIci: string[] = []
/** L'enfant touche ce que le moteur ouvre (ou change ce qu'il tient dans la sacoche : on recommence). Une relance
 *  redit la dernière consigne s'il ne trouve pas. */
async function attendreToucher(ids: string[]): Promise<string | null> {
  ouvertsIci = ids
  attente = 'toucher'
  noter(`ouvert : ${ids.join(', ')}`)
  const la = scene!
  const touche = Promise.race([la.toucher!(ids), new Promise<null>((ok) => (relancerToucher = () => ok(null)))])
  // Dès le toucher, Plume se met en route et `touche` n'est tenue qu'à l'arrivée : on ne lui dit plus où aller.
  const aLaMain = () => attente === 'toucher' && ouvertsIci === ids && !!(la.etat?.() as { pret?: boolean } | undefined)?.pret
  const chemins = (relance: boolean) => direLesChemins({ lieu: etat.lieu, ouverts: () => (aLaMain() ? ids : []), parler: (v) => la.parlerChemin?.(v), dire: (qui, texte) => dire(qui, texte) }, relance)
  if (!etat.enCours) void quand(() => aLaMain() || attente !== 'toucher' || ouvertsIci !== ids).then(() => chemins(false))
  relancerIci(touche, () => !aLaMain(), [() => (but() ? relance() : chemins(true)), () => chemins(true)])
  try {
    return await touche
  } finally {
    relancerToucher = null
    attente = 'occupe'
  }
}

/** Le choix que le moteur attend, en boutons écrits ; rend l'option touchée (null : il n'attend pas de choix). `autres` :
 *  des boutons que le moteur ne connaît pas (le train, un jeu annexe) ; `faire` les joue, puis le choix revient.
 *  `image` : ce qui se touche aussi dans l'image, et l'option (ou l'autre chose à faire) que cela vaut.
 *  `enBas` : les boutons en bas, l'image reste visible, et la consigne est redite si l'enfant ne choisit pas. */
async function demander(autres: () => { id: string; bouton: string }[] = () => [], faire?: (id: string) => Promise<void>, image?: Record<string, string>, enBas = !!image): Promise<string | null> {
  const w = waiting(H, etat, ctx)
  if (w?.pas.t !== 'choix') return null
  const options = w.pas.options.filter((o) => !o.si || evalCondition(H, etat, ctx, o.si)).map((o) => ({ id: o.id, bouton: o.bouton ?? o.id }))
  for (;;) {
    const plus = autres()
    attente = 'choix'
    const choix = choisir([...options, ...plus], image && (() => scene!.toucher!(Object.keys(image))), image, enBas)
    if (enBas) relancerIci(choix, () => false, [relance, relance])
    const touche = await choix
    attente = 'occupe'
    const id = image?.[touche] ?? touche
    noter(`Plume choisit : ${id}${id === touche ? '' : ` (en touchant ${touche})`}`)
    if (options.some((x) => x.id === id)) return id
    await faire!(id)
  }
}
/** Entre l'alpage et l'observatoire : planer, ou marcher par la crête (moments `par-la-crete.*`) ; le moteur change de lieu. */
const crete = () => `par-la-crete.${etat.lieu.slice(9)}`
async function parLaCrete(): Promise<void> {
  jouer(crete())
  await derouler()
  const id = await demander()
  if (id) etat = step(H, etat, ctx, id)
  await derouler()
}

/** De la forêt à l'alpage : la balançoire des écureuils, ou le sentier ; toucher l'un ou l'autre ouvre les deux boutons. */
async function monterALAlpage(): Promise<void> {
  jouer('monter-a-l-alpage')
  await derouler()
  void (scene as Scene & { montrerBalancoire(): Promise<void> }).montrerBalancoire()
  const id = await demander()
  if (id) {
    const avant = { lieu: etat.lieu, moment: etat.moment }
    etat = step(H, etat, ctx, id)
    await apres(avant)
  }
  await derouler()
}

/** Pépin a dit son secret : porter le poème sans nom, ou l'aider à signer (deux boutons, sous l'image). */
async function choixDePepin(): Promise<void> {
  jouer('poeme-de-pepin')
  await derouler()
  void (scene as Scene & { montrerPepin(): Promise<void> }).montrerPepin()
  const id = await demander(undefined, undefined, undefined, true)
  if (id) etat = step(H, etat, ctx, id)
  await derouler()
}
/** Plume redescend avec le poème : le chemin jusqu'à la place du village n'est pas montré, et ce tableau est fini. */
async function auVillage(): Promise<void> {
  attente = 'fin'
  voix.consigne = null
  noir('Vers le village')
  etat = menerA(etat, 'village.place')
  garder(etat)
  noter(`Fin avec Pépin : ${JSON.stringify({ poeme: etat.faits['pepin.poeme'], sacoche: etat.sacoche })}`)
  if (ENCHAINE) {
    souvenirs.retenir(H, D.etat, etat)
    return signalerFin({ vers: 'village' }, etat)
  }
  noir(A_SUIVRE, imageSuite)
  $('#fin').hidden = false
}

/** Le poteau et les chemins de la halte : toucher le bras ou le sentier vaut le bouton écrit (on va à l'alpage par la forêt). */
const AU_POTEAU: Record<string, string> = {
  'bras:foret': 'alpage', 'bras:alpage': 'alpage', 'foret.lisiere': 'alpage',
  'bras:observatoire': 'observatoire', 'montagne.observatoire': 'observatoire', 'bras:montagne': 'plus-haut',
}
/** La halte et la lisière : les deux boutons écrits du poteau ; de la lisière, le sentier redescend à la halte. */
async function aLaHalte(): Promise<boolean> {
  if (etat.lieu === 'foret.lisiere') {
    await (scene as Scene & { partir(v: string): Promise<void> }).partir('riviere.rive-est')
    const avant = { lieu: etat.lieu, moment: etat.moment }
    etat = begin(H, etat, ctx, { type: 'aller', vers: 'riviere.rive-est' })
    await apres(avant)
    await derouler()
    return true
  }
  if (!propose('deux-chemins')) return false
  jouer('deux-chemins')
  await derouler()
  // Le petit train attend à la halte (22/12), et Gisèle ses pelotes : un tour quand on veut, puis on choisit son chemin.
  const gares = garesOuvertes(H, etat, ctx)
  const id = await demander(
    () => [...(gares.includes('rive-est') ? [{ id: 'train', bouton: BOUTON_TRAIN }] : []), ...[boutonIci(ouEnEstOn()) ?? []].flat()],
    async (autre) => {
      if (autre === 'train') noter(`Plume descend du train : ${await prendreLeTrain({ depuis: 'rive-est', ouvertes: gares, descendre: ['rive-est'], pont: 'repare', vite: VITE, muet: params.has('muet') })}`)
      else if (autre.startsWith('annexe:')) await jouerAnnexe(autre.slice(7))
      // Un chemin où Plume n'a rien à faire aujourd'hui : elle dit pourquoi, et le choix revient.
      else { const r = autre === 'plus-haut' ? PLUS_HAUT : DEJA_DONNEE; await dire(r.qui, r.texte) }
    }, AU_POTEAU)
  if (!id) return true
  const vers = id === 'alpage' ? 'foret.murmures' : 'montagne.observatoire'
  await (scene as Scene & { partir(v: string): Promise<void> }).partir(vers)
  const avant = { lieu: etat.lieu, moment: etat.moment }
  etat = step(H, etat, ctx, id)
  await apres(avant)
  await derouler()
  return true
}

async function journee(): Promise<void> {
  for (;;) {
    garder(etat)
    if (etat.lieu === 'village.poste') return auSoir()
    if (etat.lieu === 'montagne.sentier') { souvenirs.retenir(H, D.etat, etat); return signalerFin({ vers: 'sentier' }) }   // le jour de la fête : la montée a sa page (sentier-jeu.html)
    if (!PAGES[etat.lieu]) return finir()
    sacoche(false)
    if (etat.lieu === 'riviere.rive-est' && !etat.enCours && (await proposerAnnexe())) continue
    if (etat.lieu === 'riviere.rive-est' || etat.lieu === 'foret.lisiere') { if (await aLaHalte()) continue }
    if (propose('poeme-de-pepin')) { await choixDePepin(); continue }
    if (!etat.enCours && !pepinAttend() && (await proposerAnnexe())) { if (enEnquete()) await redire(); continue }
    const passage = etat.enCours || enEnquete() ? null : passageAPresenter(ouEnEstOn())
    if (passage) { await jouerAnnexe(passage); await redire(); continue }
    if (!etat.enCours) await remarquerIci(ouEnEstOn(), direAnnexe)
    sacoche()
    const { ids, moments } = ouverts()
    const aDire = pommeADire && choisie === 'pomme'
    const touche = attendreToucher(ids)
    if (aDire) void direLaPomme()
    const t = await touche
    if (t === null) continue
    noter(`touché : ${t}`)
    souffle()
    if (t === 'chevrette') { choisie = 'pomme'; pommeADire = true; continue }
    sacoche(false)
    if (t.startsWith('annexe:')) { await jouerAnnexe(t.slice(7)); if (enEnquete() || PASSAGES_FORET.includes(t.slice(7))) await redire(); continue }
    if (enEnquete() && t === 'foret.lisiere') return auVillage()
    if (['montagne.alpage', 'montagne.observatoire'].includes(t) && propose(crete())) { await parLaCrete(); continue }
    if (['montagne.alpage', 'balancoire'].includes(t) && propose('monter-a-l-alpage')) { await monterALAlpage(); continue }
    const avant = { lieu: etat.lieu, moment: etat.moment }
    if (t === 'attendre:soir') {
      await (scene as Scene & { soir(): Promise<void> }).soir()
      while (etat.moment !== 'soir') etat = play(H, etat, ctx, { type: 'attendre', jusqua: etat.moment === 'matin' ? 'apres-midi' : 'soir' })
      noter(`(le soir) jour ${etat.jour}`)
      await apres(avant)
    } else if (moments[t]) {
      jouer(moments[t])
      choisie = null
    } else {
      etat = begin(H, etat, ctx, { type: 'aller', vers: t })
      await apres(avant)
    }
    await derouler()
    if (t === 'pierre-plate' && etat.lieu === 'montagne.alpage' && DE_LA_POMME(voix.consigne)) { voix.consigne = butAvantLaPomme; await redire() }
  }
}
/** Le soir, à la poste : l'enfant met au tableau ce que Plume rapporte (le moteur juge la case ; une autre que la bonne :
 *  Barnabé pose sa question et le papier revient) ; puis le bruit sous le plancher, l'accroche du chapitre suivant. */
async function auSoir(): Promise<void> {
  while (auTableau().some((p) => !p.epingle)) {
    attente = 'papiers'
    const relance = setInterval(() => { const c = voix.consigne; if (c && !voix.parle) void dire(c.qui, c.texte) }, (VITE ? 4 : 30) * 1000)
    const [id, c] = (await scene!.geste!('papiers')).split(':')
    clearInterval(relance)
    attente = 'occupe'
    noter(`au tableau : ${id} → ${c}`)
    const m = `au-tableau.${PAPIERS.find((p) => p.id === id)!.indice.slice(7)}`
    if (waiting(H, etat, ctx)?.moment.id !== m) { jouer(m); await derouler() }
    const w = waiting(H, etat, ctx)
    if (w?.pas.t !== 'geste') throw new Error(`${m} : un geste était attendu`)
    const o = w.pas.issues.find((x) => x.id === c)!
    etat = step(H, etat, ctx, c)
    if (o.dit) await dire(o.dit.qui, o.dit.texte, !!o.aide)      // une aide coupée reste écrite
    await scene!.regler({ papiers: auTableau(), ...(o.aide && { rendre: id }) })
    if (!o.aide) { await attendre(0.9); await derouler(); garder(etat) }
  }
  await derouler()
  garder(etat)
  await finir()
}
async function finir(): Promise<void> {
  attente = 'fin'
  finDeJournee()
  await recompenser({ jour: 'la-haut', etat, dire: (q, t) => voix.dire(q, t), vite: VITE, muet: params.has('muet') })
  noter('Fin de la journée là-haut : ' + JSON.stringify({ chevrette: etat.faits.chevrette, lumiere: etat.faits['fete.lumiere'] }))
  if (ENCHAINE) {
    souvenirs.retenir(H, D.etat, etat)
    return signalerFin({ chevrette: String(etat.faits.chevrette), lumiere: String(etat.faits['fete.lumiere']) })
  }
  noir(A_SUIVRE, imageSuite)
  $('#fin').hidden = false
}

// ─── Départ : le matin d'après la tempête ─────────────────────────────────────────────────────────────
noir('La journée là-haut')
$('#recit-noir').textContent = 'Le lendemain de la tempête. Deux lettres attendent là-haut.'
$('#aller').hidden = false
$('#aller').textContent = '▶ Monter à la halte'
// `#ravin`, `#piste` : le passage de Caramel, celui de Roussette, tout de suite (comme `#brasero` et `#horloge`).
if (PEPIN) { noir('Dans la forêt des Murmures'); $('#recit-noir').textContent = 'Une petite flûte joue dans la forêt.'; $('#aller').hidden = false; $('#aller').textContent = '▶ Suivre la flûte' }
for (const id of PASSAGES_FORET) if (params.has(id)) params.set('annexe', id)
const ESSAI = params.get('annexe') && ESSAIS[params.get('annexe')!] ? params.get('annexe')! : null
if (ESSAI) { noir('Là-haut, un petit jeu'); $('#recit-noir').textContent = ''; $('#aller').hidden = false; $('#aller').textContent = '▶ Y aller' }
async function commencer(reprise: Point | null = null): Promise<void> {
  pleinEcran()
  $('#aller').hidden = true
  attente = 'occupe'
  if (ESSAI) return essayerAnnexe(ESSAI)
  // Une partie reprise (src/reprise.ts) : dans le lieu où Plume était.
  const repris = relireEtat(H, reprise)
  if (repris) {
    etat = repris
    noter(`partie reprise (${etat.lieu}, ${etat.moment})`)
    await montrerLieu(etat.lieu, null)
    // Venue par le passage de Mamie : elle arrive tout juste, et la flûte joue (le moment commence avec la partie transmise).
    if (etat.enCours) await derouler()
    else if (enEnquete()) void relance()
    return journee()
  }
  const depuis = etat.lieu
  etat = begin(H, etat, ctx, D.arrivee)
  await montrerLieu(etat.lieu, depuis)
  await derouler()
  await journee()
}
$('#aller').onclick = () => void commencer()
if (ENCHAINE) { $('#aller').hidden = true; void departDonne().then(commencer) }
$('#rejouer').onclick = () => location.reload()
$('#ile').onclick = () => location.assign(MAISON)
$('#maison').onclick = () => location.assign(MAISON)
const peutPlein = !!document.documentElement.requestFullscreen
function pleinEcran(): void {
  if (!peutPlein || document.fullscreenElement) return
  document.documentElement.requestFullscreen({ navigationUI: 'hide' })
    .then(() => (screen.orientation as unknown as { lock?: (o: string) => Promise<void> }).lock?.('landscape'))
    .catch(() => {})
}
$('#plein').hidden = !peutPlein
$('#plein').onclick = () => (document.fullscreenElement ? void document.exitFullscreen() : pleinEcran())
$('#rejoue-consigne').onclick = () => { const c = but(); if (c) void voix.dire(c.qui, c.texte) }
// Ce qu'on entend (src/ambiance-lieux.ts) : le lieu montré ; les patins seulement quand la luge glisse.
const glisse = () => (scene?.etat?.() as { phase?: string } | undefined)?.phase === 'glisse'
const son = new SonDesLieux({
  muet: params.has('muet'), parle: () => !!voix.parle,
  lieu: () => (pageCourante === LUGE ? (glisse() ? 'montagne.luge' : 'montagne.haut-de-la-luge') : lieuMontre + (soirVenu() ? '@soir' : '')),
})
let avantT = performance.now()
const boucle = () => { const n = performance.now(); son.image(Math.min(0.2, (n - avantT) / 1000)); voix.image(Math.min(0.2, (n - avantT) / 1000) * (VITE ? 8 : 1)); avantT = n; requestAnimationFrame(boucle) }
requestAnimationFrame(boucle)
setInterval(() => { const n = performance.now(); if (n - avantT > 150) { voix.image((n - avantT) / 1000 * (VITE ? 8 : 1)); avantT = n } }, 100)
addEventListener('error', (e) => noter('Erreur : ' + e.message))
addEventListener('unhandledrejection', (e) => noter('Erreur : ' + String((e.reason as Error)?.message ?? e.reason)))

// ─── Pour le robot (outils/jouer-montagne.cjs) ────────────────────────────────────────────────────────
declare global { interface Window { montagne: unknown } }
window.montagne = {
  etat: () => ({
    attente, lieu: etat.lieu, montre: lieuMontre, jour: etat.jour, moment: etat.moment, page: pageCourante, carte: !$('#carte').hidden, ouverts: ouvertsIci,
    sacoche: Array.from(document.querySelectorAll<HTMLElement>('#sacoche .enveloppe'), (b) => b.dataset.lettre), choisie, possede: [...etat.sacoche],
    choix: $('#choix').hidden ? [] : Array.from($('#choix').querySelectorAll('button'), (b) => b.dataset.id),
    joues: { ...etat.joues }, sait: [...etat.sait], chevrette: etat.faits.chevrette, lumiere: etat.faits['fete.lumiere'], fini: !!etat.faits['la-haut.fini'] || joue('retour-de-la-montagne'),
    annexes: registre(), boutons: Array.from(document.querySelectorAll<HTMLElement>('#choix-ecrit button'), (b) => b.dataset.choix),
    vues: pagesVues, fin: !$('#fin').hidden, erreurs: journal.filter((l) => l.startsWith('Erreur')), journal: journal.slice(-60),
  }),
  scene: () => scene,
}
