// La nuit de tempête, jouable (lot TJ, 21/12) : nuit.html tient le moteur (src/adventure/histoire/tempete.ts, lot TM) et
// enchaîne les lieux, chacun dans sa propre page chargée dans un cadre en « scène pilotée » (src/pilote.ts) :
//   - la poste quartier général (qg.html, lot TP) : Barnabé, le grand plan, les portraits qu'on pose ; la porte pour partir ;
//   - le ponton du port (ponton.html, lots RP et TQ) : le nœud d'amarrage ; au matin, la remise et le bateau ;
//   - la boulangerie de nuit (boulangerie-nuit.html, lot TB) : maintenir un volet contre le vent ;
//   - le barrage et la hutte de nuit (tempete-barrage.html, lot TH) : toucher la lanterne pour la lever, pendant qu'on tire la branche.
// Déroulé (moteur) : retour à la poste → quartier général (on pose les portraits, librement) → la porte : Margot apporte
// un message à LIRE et repart ; Plume va où il le dit (trois boutons ; un autre lieu : on relit) → la veille dans ce lieu → retour ;
// trois fois → la nuit finit → le matin : la gazette de Margot sur la place, puis la remise et le ponton, la boulangerie,
// la rivière, chacun protégé ou abîmé, avec sa réplique « parce que ».
// Nuit simplifiée (lot CR3, 22/12, critique du jeu) : cinq aides et trois lieux ; le plan est une grande table à lire
// (src/plan-nuit.ts : lieux en grand, appels et mots à 28 points, portraits en bande) ; Bérénice vient s'abriter ; après
// la première veille, Margot demande qui prévenir là-haut (deux boutons écrits) ; à chaque veille, l'équipe posée là est
// à l'image, éclairée (src/equipe.ts) ; les écrits (nouvelle, gazette) se lisent en grand, sans voix.
// Lot JL0 (22/12, chapitre « Là-haut ») : au matin, avant la tournée des dégâts, la 2e lettre violette à la poste (page
// enquete.html, pilotée) : la ramasser et la lire, Barnabé accroche le tableau d'enquête, l'enfant y épingle la lettre (le
// moteur juge la case), puis Barnabé dit le but de la journée. #matin : commencer directement au dernier geste de la nuit.
// La voix et les bulles sont ici (le premier toucher de l'enfant sur cette page permet la voix) ; les lieux ne parlent pas.
// Dans l'adresse : #voie=A|B|passe|aucune (la voie du pont ; défaut A), #muet, #vite (temps courts, pour le robot).
// Les répliques, étiquettes et récits viennent des fiches (PROPOSÉS, à relire) ; ce qui manque est « à écrire ».
import { ECRITURE_DE_BERENICE } from '../../../src/adventure/histoire/gardiens'
import './andika'
import { mainApres } from './la-main'
import { SonDesLieux } from './ambiance-lieux'
import { DELAIS, relancer } from './relance'
import { begin, listActions, step, waiting } from '../../../src/adventure/noyau/actions'
import { indexOf } from '../../../src/adventure/noyau/etat'
import { textToShow } from '../../../src/adventure/noyau/textes'
import type { Etat } from '../../../src/adventure/noyau/types'
import { peutSeDire } from './permis'
import { PAROLES_NOEUD, TEMPETE, lieuDeLaNouvelle } from '../../../src/adventure/histoire/tempete'
import { viewValue } from '../../../src/adventure/noyau/etat'
import { planNuit, portrait, type AideDuPlan } from './plan-nuit'
import TEXTES from '../scene/qg.textes.json'
import { avecLeBateau, auDernierGeste, cheminVers, ctx, filer, H, partieDeNuit, voieDeLaNuit, VOIES, type VoieNuit } from './nuit-partie'
import type { Scene } from './pilote'
import { donnerLaMain, preterOuverture, signalerAgi } from './passer'
import { Voix } from './voix'
import { attendreLieu, plusAttendre, selonLeHeros } from './attente'
import plumeBarrage from './attente/barrage-nuit.webp'
import sansBarrage from './attente/mascottes/barrage-nuit.webp'
import plumeBoulangerie from './attente/boulangerie-nuit.webp'
import sansBoulangerie from './attente/mascottes/boulangerie-nuit.webp'
import plumePort from './attente/port-nuit.webp'
import sansPort from './attente/mascottes/port-nuit.webp'
import plumePosteMatin from './attente/poste-matin.webp'
import sansPosteMatin from './attente/mascottes/poste-matin.webp'
import plumePosteNuit from './attente/poste-nuit.webp'
import sansPosteNuit from './attente/mascottes/poste-nuit.webp'
import { depart as departDonne, ENCHAINE, garder, relireEtat, signalerFin } from './enchaine'
import { souvenirs } from './souvenirs'
import { finDeJournee } from './fin-journee'
import { choisirImage, lireGazette } from './gazette'
import type { Point } from './reprise'
import './jouer.css'
import './nuit.css'

// Les images d'attente : avec Plume, ou sans si une mascotte joue.
const imageBarrage = selonLeHeros(plumeBarrage, sansBarrage)
const imageBoulangerie = selonLeHeros(plumeBoulangerie, sansBoulangerie)
const imagePort = selonLeHeros(plumePort, sansPort)
const imagePosteMatin = selonLeHeros(plumePosteMatin, sansPosteMatin)
const imagePosteNuit = selonLeHeros(plumePosteNuit, sansPosteNuit)

const $ = <T extends HTMLElement>(s: string) => document.querySelector<T>(s)!
const params = new URLSearchParams(location.hash.slice(1))
/** L'adresse d'abord, puis le souvenir de la partie (src/souvenirs.ts). */
const VOIE: VoieNuit = voieDeLaNuit(params.get('voie'), ENCHAINE ? souvenirs.voie() : null)
const VITE = params.has('vite')
const MATIN = params.has('matin')
const VERSION = (['P1', 'P3', 'P5'] as const).find((v) => v === params.get('version')) ?? 'P1'
const MAISON = params.get('maison') ?? 'index.html'
const ix = indexOf(H)

// ─── Le moteur ──────────────────────────────────────────────────────────────────────────────────────
/** `#mot=margot` : l'hirondelle a porté le mot tout droit à Margot (la page qui enchaîne le dit, d'après la rive est). */
const MOT_ENVOYE = params.get('mot') === 'margot' ? 'margot' : 'ondine'
let etat: Etat = MATIN ? auDernierGeste(VOIE, MOT_ENVOYE) : partieDeNuit(VOIE, MOT_ENVOYE)
/** `#conduit=ondine|perle` : Plume est passée par le bateau, et c'est elle qui a conduit (la page qui enchaîne le dit). */
const CONDUIT = (['ondine', 'perle'] as const).find((q) => q === params.get('conduit')) ?? (ENCHAINE ? souvenirs.conductrice() : null)
if (CONDUIT) etat = avecLeBateau(etat, CONDUIT)
// Bérénice vient s'abriter : la connaît-on déjà (les grottes) ? Dans le lien depuis le début, la page qui enchaîne le dit
// (#berenice=1 ; sans rien : le souvenir de la partie) ; essayée seule, la page suit la partie qu'elle fabrique (ou #berenice=0|1).
const DEJA_VUE = params.has('berenice') ? params.get('berenice') === '1' : ENCHAINE ? souvenirs.mamieAGuide() : null
if (DEJA_VUE !== null) {
  // (les événements sont rangés dans le journal de la partie)
  const journalSans = etat.journal.map((e) => ({ ...e, evenements: e.evenements.filter((v) => v.id !== 'mamie.venue') }))
  const d = journalSans.length - 1
  if (DEJA_VUE && d >= 0) journalSans[d] = { ...journalSans[d], evenements: [...journalSans[d].evenements, { id: 'mamie.venue' }] }
  etat = { ...etat, journal: journalSans }
}
/** La partie telle que la page la fabrique : ce qui change ensuite, c'est l'enfant (src/souvenirs.ts). */
const DEPART = etat
const journal: string[] = []
const noter = (s: string) => { journal.push(s); $('#journal').textContent = journal.slice(-14).join('\n') }
noter(`Voie du pont : ${VOIE} (${VOIES[VOIE]})`)
const propose = (m: string) => listActions(H, etat, ctx).some((a) => a.type === 'jouer' && a.moment === m)
function jouer(m: string): void {
  const a = listActions(H, etat, ctx).find((x) => x.type === 'jouer' && x.moment === m)
  if (!a) throw new Error(`Le moteur ne propose pas « ${m} »`)
  etat = begin(H, etat, ctx, a)
}
const passee = () => !!etat.faits['tempete.passee']
const bilan = (p: string) => etat.faits[`tempete.bilan.${p}`] as string

// ─── Les cinq aides et leurs portraits ──────────────────────────────────────────────────────────────
const AIDES = Object.keys(TEMPETE.AIDES)
const lieuDe = (a: string): string | null => { const v = etat.faits[`tempete.place.${a}`] as string; return v && v !== 'aucun' ? v : null }
const lieuxDesAides = () => Object.fromEntries(AIDES.map((a) => [a, lieuDe(a)]))
const tousPoses = () => AIDES.every((a) => lieuDe(a))
const lire = (defi: string) => (textToShow(H, etat, defi, VERSION) ?? textToShow(H, etat, defi, 'P1'))?.texte ?? ''
/** Le personnage du moteur → son modèle (Mamie Bérénice est rangée sous « berenice »). */
const MODELE: Record<string, string> = { 'mamie-berenice': 'berenice' }
const aidesDuPlan = (): AideDuPlan[] => AIDES.map((a) => ({ id: a, nom: TEMPETE.AIDES[a].nom, mot: lire(`mot.${a}`), portrait: portrait(a), lieu: lieuDe(a) }))
const lieuxDuPlan = () => TEMPETE.LIEUX.map((p) => ({ id: p, nom: (TEXTES.lieux as Record<string, string>)[p], appel: lire(`appel.${p}`), de: TEMPETE.APPELS[p].de, portrait: portrait(TEMPETE.APPELS[p].de.toLowerCase()) }))

// ─── Les lieux : une page par lieu du moteur ──────────────────────────────────────────────────────
const PAGES: Record<string, { page: string; titre: string; matin: string; image: string }> = {
  'village.poste': { page: 'qg.html', titre: 'À la poste', matin: 'Le matin, à la poste', image: imagePosteNuit },
  'port.quai': { page: 'ponton.html', titre: 'Au port', matin: 'Le matin, au port', image: imagePort },
  'port.ponton': { page: 'ponton.html', titre: 'Au port', matin: 'Le matin, au port', image: imagePort },
  'village.boulangerie': { page: 'boulangerie-nuit.html', titre: 'À la boulangerie', matin: 'Le matin, à la boulangerie', image: imageBoulangerie },
  'riviere.hutte': { page: 'tempete-barrage.html', titre: 'À la rivière', matin: 'Le matin, à la rivière', image: imageBarrage },
}
// La rivière de la nuit est celle qu'on a laissée au pont : personne n'a rien construit (« aucune »), le barrage y est encore
// crevé, comme en voie A ; la passe, c'est le barrage bas du chantier à trois (« CDE »).
const VOIE_BARRAGE: Record<VoieNuit, string> = { A: 'A', B: 'B', passe: 'CDE', aucune: 'A' }
/** Ce que la page d'un lieu doit montrer, d'après le moteur. */
function reglage(lieu: string): Record<string, unknown> {
  const moment = passee() ? 'matin' : 'nuit'
  if (lieu === 'village.poste' && enquete()) return reglageEnquete()
  // Bérénice est à la poste tant qu'elle n'est pas posée sur le plan (elle arrive pendant « le quartier général »).
  if (lieu === 'village.poste') return { moment, veilles: etat.faits['tempete.veilles'], berenice: !passee() && !!etat.joues['le-quartier-general'] && !lieuDe('berenice'), margot: false }
  if (lieu.startsWith('port.')) return { moment, lieu, port: bilan('port'), remise: bilan('remise'), aides: aidesA('port') }
  if (lieu === 'village.boulangerie') return { moment, bilan: bilan('boulangerie'), aides: aidesA('boulangerie') }
  return { moment, voie: VOIE_BARRAGE[VOIE], bilan: bilan('riviere'), aides: aidesA('riviere') }
}
// Le matin de la 2e lettre violette, la poste est la page du tableau d'enquête (même lieu, autre page).
const L0 = ['deuxieme-lettre-violette', 'lire-la-lettre-violette', 'le-tableau-d-enquete', 'en-route-pour-la-haut']
const enquete = () => etat.lieu === 'village.poste' && (L0.includes(etat.enCours?.moment ?? '') || (!!etat.joues['deuxieme-lettre-violette'] && attente !== 'fin'))
const ENQUETE = { page: 'enquete.html', titre: 'À la poste', matin: 'Le matin, à la poste', image: imagePosteMatin }
const pageDe = (lieu: string) => (lieu === 'village.poste' && enquete() ? ENQUETE : PAGES[lieu])
const lettre2 = () => textToShow(H, etat, 'lettre-violette-2', VERSION) ?? textToShow(H, etat, 'lettre-violette-2', 'P1')
function reglageEnquete(): Record<string, unknown> {
  const t = lettre2()
  return {
    moment: 'matin', tableau: !!etat.faits['enquete.ouverte'], texte: t?.texte ?? 'à écrire', ecriture: ECRITURE_DE_BERENICE,
    lettre: etat.sait.includes('indice.porte-fermee') ? 'ramassee' : 'par-terre',
    epinglee: etat.faits['enquete.pose.porte-fermee'] ? 'comment' : null,
  }
}
/** Ceux qui sont posés à ce lieu, par le nom de leur modèle. */
const aidesA = (p: string) => AIDES.filter((a) => lieuDe(a) === p).map((a) => MODELE[TEMPETE.AIDES[a].qui] ?? TEMPETE.AIDES[a].qui)

let pageCourante = ''
let scene: Scene | null = null
let lieuMontre = ''
const pagesVues: string[] = []
// Les pages déjà chargées restent là, endormies (display: none : elles ne dessinent plus) : revenir à la poste est immédiat.
const cadres = new Map<string, { c: HTMLIFrameElement; s: Scene }>()
function eveiller(c: HTMLIFrameElement): void {
  for (const { c: x } of cadres.values()) {
    x.classList.toggle('dort', x !== c)
    const h = x.contentDocument?.documentElement
    if (h) { if (x !== c) h.dataset.dort = '1'; else delete h.dataset.dort }
  }
}
function charger(page: string): Promise<Scene> {
  const deja = cadres.get(page)
  if (deja) { eveiller(deja.c); return Promise.resolve(deja.s) }
  return new Promise((ok) => {
    const c = document.createElement('iframe')
    c.allow = 'autoplay; fullscreen'
    c.title = 'La nuit de tempête'
    c.className = 'cache'
    c.src = `${page}#partie&pilote${VITE ? '&vite' : ''}`
    const ecoute = (e: MessageEvent) => {
      if (e.source !== c.contentWindow || !(e.data as { scene?: boolean })?.scene) return
      removeEventListener('message', ecoute)
      c.className = ''
      cadres.set(page, { c, s: c.contentWindow!.scene! })
      eveiller(c)
      ok(c.contentWindow!.scene!)
    }
    addEventListener('message', ecoute)
    $('#scene').append(c)
  })
}
/** Montre le lieu du moteur : change de page s'il le faut (écran noir et titre pendant le chargement), puis la règle. */
async function montrerLieu(lieu: string): Promise<void> {
  const p = pageDe(lieu)
  if (!p) return
  if (p.page !== pageCourante) {
    // Même lieu, autre page (la poste du tableau d'enquête) : l'écran noir, sans titre.
    noir(lieu === lieuMontre ? null : passee() ? p.matin : p.titre, passee() ? (lieu === 'village.poste' ? imagePosteMatin : null) : p.image)
    pageCourante = p.page
    scene = await charger(p.page)
    await scene.regler(reglage(lieu))
    lieuMontre = lieu
    pagesVues.push(`${passee() ? 'matin' : 'nuit'}:${p.page}`)
    rideau(false)
    if (p.page === 'qg.html') brancherPoste()
    return
  }
  lieuMontre = lieu
  await scene?.regler(reglage(lieu))
  rideau(false)
}

// ─── L'écran noir entre deux lieux, les bulles, le récit, les choix ───────────────────────────────
/** `image` : le lieu où l'on va (null : le ciel du petit jour) ; sans elle, l'écran noir de la fin. */
function noir(titre: string | null, image?: string | null): void {
  $('#carte').hidden = false
  $('#carte').classList.toggle('noir', image === undefined)
  if (image === undefined) plusAttendre($('#carte'))
  else attendreLieu($('#carte'), image)
  $('.titre').textContent = titre ?? ''
  $('.titre').hidden = !titre
  $('#aller').hidden = true
  $('#recit-noir').textContent = ''
}
function rideau(on: boolean): void { $('#carte').hidden = !on }
const attendre = (s: number) => new Promise<void>((ok) => setTimeout(ok, (VITE ? 0.15 : 1) * s * 1000))
const REGLAGES: Record<string, { pitch: number; rate: number }> = {
  plume: { pitch: 1.1, rate: 1 }, barnabe: { pitch: 0.6, rate: 0.9 }, margot: { pitch: 1.35, rate: 1.15 }, rosalie: { pitch: 0.85, rate: 0.95 },
  capitaine: { pitch: 0.55, rate: 0.75 }, augustin: { pitch: 0.9, rate: 1.05 }, firmin: { pitch: 0.75, rate: 1.15 }, brindille: { pitch: 1.0, rate: 1.1 },
  perle: { pitch: 1.3, rate: 1.05 }, ondine: { pitch: 1.15, rate: 1 },
}
const voix = new Voix({ reglages: REGLAGES, muet: params.has('muet'), permis: (t, ens) => peutSeDire(H, t, ens) })
const NOMS: Record<string, string> = { plume: 'Plume', brindille: 'Brindille' }
const nomDe = (id: string) => ix.personnages.get(id)?.nom ?? NOMS[id] ?? id
let bulles = 0
async function dire(qui: string, texte: string, consigne = false): Promise<void> {
  if (voix.occupee && !(await voix.place())) return
  const moi = ++bulles
  $('#bulle').hidden = false
  $('#qui').textContent = nomDe(qui) + ' : '
  $('#dit').textContent = texte
  noter(`${nomDe(qui)} : ${texte}`)
  if (voix.saute(qui, texte, consigne)) { $('#bulle').hidden = true; return }      // l'enfant est passé à la suite
  scene?.parle?.(MODELE[qui] ?? qui)
  await voix.dire(qui, texte, { consigne })
  await attendre(0.3)
  if (moi !== bulles) return           // coupée par une réplique suivante : la bulle est à elle
  scene?.parle?.(null)
  $('#bulle').hidden = true
}
/** Un pas « temps » : le lieu le met en scène ; le récit (proposé, dans les fiches) s'écrit en petit, sans voix. */
async function temps(montre: string): Promise<void> {
  noter(`(${montre})`)
  if (!$('#carte').hidden) { $('#recit-noir').textContent = phrase(montre); await attendre(2.2); return }
  $('#recit').textContent = phrase(montre)
  $('#recit').hidden = false
  await (scene?.temps?.(montre) ?? attendre(1.6))
  $('#recit').hidden = true
}
const phrase = (s: string) => s.charAt(0).toUpperCase() + s.slice(1).replace(/\s*;\s*/g, '. ').replace(/[.!…]?$/, (m) => m || '.')
preterOuverture(() => !$('#choix').hidden)
function choisir(options: { id: string; bouton: string }[]): Promise<string> {
  return new Promise((ok) => {
    // Une nouvelle de Margot est à l'écran : les boutons viennent dessous (on choisit en la relisant).
    const sousLEcrit = !$('#ecrit-nuit').hidden
    const boite = sousLEcrit ? $('#ecrit-nuit .en-boutons') : $('#choix')
    boite.innerHTML = ''
    for (const o of options) {
      const b = document.createElement('button')
      b.textContent = o.bouton.charAt(0).toUpperCase() + o.bouton.slice(1)
      b.dataset.id = o.id
      b.dataset.choix = '1'
      b.onclick = () => { signalerAgi(); if (sousLEcrit) fermerEcrit(); else boite.hidden = true; ok(o.id) }
      boite.append(b)
    }
    boite.hidden = false
    donnerLaMain()
  })
}

/** Joue ce que le moteur déroule tout seul, jusqu'à ce qu'il attende l'enfant (un geste, un choix) ou plus rien. */
/** Plus que des paroles avant que le moteur attende l'enfant ? Elles se disent pendant qu'il a la main (src/la-main.ts). */
const laMain = () => mainApres(H, etat, ctx)
async function derouler(): Promise<void> {
  // Le moteur a pu changer de lieu sur le pas d'avant (un choix, un geste) : le montrer d'abord.
  if (pageDe(etat.lieu) && etat.lieu !== lieuMontre) await montrerLieu(etat.lieu)
  for (;;) {
    const w = waiting(H, etat, ctx)
    if (!w || w.pas.t === 'geste' || w.pas.t === 'choix') return
    // La 2e lettre violette commence : la poste devient la page du tableau d'enquête.
    if (pageDe(etat.lieu) && pageDe(etat.lieu).page !== pageCourante) await montrerLieu(etat.lieu)
    const p = w.pas
    if (p.t === 'dit') { const d = dire(p.qui, p.texte, !!p.consigne); if (laMain()) voix.libre(d); else await d }
    else if (p.t === 'temps') await temps(p.montre)
    else if (p.t === 'a-ecrire') noter(`(à écrire : ${p.quoi})`)
    else if (p.t === 'defi') await aLire(p.defi)
    const avant = { lieu: etat.lieu, passee: passee() }
    etat = step(H, etat, ctx)
    if (passee() && !avant.passee) await finDeJournee({ jour: 'nuit', etat, dire: (q, t) => voix.dire(q, t), vite: VITE, muet: params.has('muet') })
    if (etat.lieu !== avant.lieu && PAGES[etat.lieu]) await montrerLieu(etat.lieu)
    else if (passee() !== avant.passee && PAGES[etat.lieu]) await scene?.regler(reglage(etat.lieu))
  }
}

// ─── Les écrits à lire (sans voix) : la nouvelle de Margot, le nœud d'Ondine, la gazette du matin ──────────────────────
// La nouvelle : un petit papier en grand, sur une table de 915 × 412 mise à l'échelle comme le plan (src/plan-nuit.css) :
// un mot à lire y fait au moins 28 points. Elle reste à l'écran pendant qu'on choisit où aller (les boutons dessous).
const ecrit = $('#ecrit-nuit')
const echelleEcrit = () => { $('#ecrit-nuit .en-table').style.transform = `translate(-50%, -50%) scale(${Math.min(innerWidth / 915, innerHeight / 412)})` }
addEventListener('resize', echelleEcrit)
function montrerEcrit(texte: string): void {
  $('#ecrit-nuit .en-papier').textContent = texte
  $('#ecrit-nuit .en-boutons').innerHTML = ''
  echelleEcrit()
  ecrit.hidden = false
}
function fermerEcrit(): void { ecrit.hidden = true }
// La gazette du matin : la page de journal et la question en images communes (src/gazette.ts, née pour la première
// gazette, lot CR4). Les trois images de celle-ci (la réponse est une image) : des dessins simples, sans mot.
const dessin = (svg: string) => `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" fill="#fffaf0"/>${svg}</svg>`)}`
const IMAGES: Record<string, { nom: string; url: string }> = {
  horloge: { nom: 'l’horloge', url: dessin('<rect x="14" y="10" width="72" height="84" rx="10" fill="#8a5a3a"/><path d="M14 34 50 8l36 26z" fill="#b5483a"/><circle cx="50" cy="56" r="27" fill="#fffaf0" stroke="#3a2a1a" stroke-width="4"/><path d="M50 56V38M50 56l13 8" stroke="#3a2a1a" stroke-width="5" stroke-linecap="round"/><circle cx="50" cy="56" r="3.5" fill="#3a2a1a"/><g fill="#3a2a1a"><circle cx="50" cy="34" r="2"/><circle cx="72" cy="56" r="2"/><circle cx="50" cy="78" r="2"/><circle cx="28" cy="56" r="2"/></g>') },
  moulin: { nom: 'le moulin', url: dessin('<path d="M30 92V44l22-18 22 18v48z" fill="#e8d3a8" stroke="#3a2a1a" stroke-width="3"/><path d="M24 46 52 22l28 24" fill="none" stroke="#b5483a" stroke-width="7" stroke-linecap="round"/><rect x="50" y="68" width="16" height="24" rx="3" fill="#8a5a3a"/><path d="M0 94c8-5 14-5 22 0s14 5 22 0" fill="none" stroke="#4f8fc0" stroke-width="5"/><g transform="translate(28 70)" stroke="#6b4a2b" stroke-width="4" fill="none"><circle r="20"/><path d="M-20 0h40M0-20v40M-14-14l28 28M-14 14l28-28"/></g><circle cx="28" cy="70" r="4" fill="#3a2a1a"/>') },
  bateau: { nom: 'le bateau', url: dessin('<path d="M0 78c8-5 17-5 25 0s17 5 25 0 17-5 25 0 17 5 25 0v22H0z" fill="#4f8fc0"/><path d="M12 62h76l-12 18H24z" fill="#b5483a" stroke="#3a2a1a" stroke-width="3"/><path d="M50 62V12" stroke="#3a2a1a" stroke-width="4"/><path d="M54 16v40h30z" fill="#fffaf0" stroke="#3a2a1a" stroke-width="3"/><path d="M46 24v32H22z" fill="#f3d27a" stroke="#3a2a1a" stroke-width="3"/>') },
}
const lireLaGazette = (texte: string) => lireGazette({ texte, lireAvec: (t) => void voix.dire('plume', t, { lireEnsemble: true }), taire: () => voix.couper() })
/** Le texte que le geste suivant montre (le nœud d'Ondine : la page du lieu l'écrit en grand pendant le geste). */
let texteDuGeste = ''
/** Un pas « défi » du moteur : un écrit à LIRE. La voix ne le lit jamais ; la page le montre en grand. */
async function aLire(defi: string): Promise<void> {
  const texte = lire(defi)
  noter(`(à lire, ${defi}) ${texte}`)
  // Les appels et les mots des aides sont sur le plan : rien à montrer ici.
  if (defi.startsWith('nouvelle.')) { montrerEcrit(texte); await attendre(2.5) }
  else if (defi === 'noeud-d-ondine') texteDuGeste = texte
  else if (defi === 'gazette-2') await lireLaGazette(texte)
}

// ─── La poste : le grand plan (les portraits qu'on pose), la porte ───────────────────────────────
let attente: 'depart' | 'poste' | 'choix' | 'geste' | 'occupe' | 'fin' = 'depart'
const plan = planNuit({
  placer(aide, lieu) {
    if (attente !== 'poste') return false
    const m = `placer.${aide}`
    if (!propose(m)) return false
    const issue = lieu ?? 'reprendre'
    const avant = etat
    // Le moteur montre d'abord le mot de l'aide (un défi, déjà lu sur le plan), puis attend le geste.
    try { jouer(m); etat = filer(step(H, filer(etat), ctx, issue)) } catch { etat = avant; return false }
    noter(`${aide} → ${issue}`)
    plan.regler(aidesDuPlan())
    // Guidage : tout le monde est posé, Barnabé dit d'aller à la porte (une fois par passage à la poste).
    if (!porteDite && tousPoses()) { porteDite = true; portesDites++; void dire(GUIDE.porte.qui, GUIDE.porte.texte, true) }
    void scene?.regler(reglage('village.poste'))
    return true
  },
  partir() { if (attente === 'poste' && propose('partir-en-veille')) void veille() },
  // Regarder la poste (et ses farces) : le plan se range ; le bouton 🗺️ ou le plan du mur le rouvrent.
  voir() { fermerPlan(true) },
  redire() { const c = voix.consigne; if (c) void voix.dire(c.qui, c.texte) },
  touche: () => remettreAZero(),
})
function ouvrirPlan(): void {
  plan.ouvrir(lieuxDuPlan(), aidesDuPlan())
  document.body.classList.add('plan-ouvert')
  son.bouton(false)                  // la bande des portraits laisse la place de deux ronds, pas de trois
  $('#rouvrir-plan').hidden = true
}
function fermerPlan(rouvrable: boolean): void {
  plan.fermer()
  document.body.classList.remove('plan-ouvert')
  son.bouton(true)
  $('#rouvrir-plan').hidden = !rouvrable
}
$('#rouvrir-plan').onclick = () => { if (attente === 'poste') { remettreAZero(); ouvrirPlan() } }
function brancherPoste(): void {
  if (!scene) return
  scene.surPlan = () => { if (attente === 'poste' && !plan.ouvert) ouvrirPlan() }
  scene.surPorte = () => { if (attente === 'poste' && propose('partir-en-veille')) void veille() }
}

// ─── Guider l'enfant (règle de Jérémie, 22/12) : à la poste, la porte. Répliques PROPOSÉES, à relire en jeu. ───
const GUIDE = {
  // Le départ dit où l'on va et pourquoi (Jérémie, 22/12 : « je ne sais pas où je vais ») : Margot apporte la nouvelle, l'enfant la lit et choisit.
  porte: { qui: 'barnabe', texte: 'L’équipe est prête ! À toi de partir, Plume. Margot te dira où on a besoin de toi.' },
  poser: { qui: 'plume', texte: 'Je pose chaque portrait sur un lieu. Puis je pars aider, moi aussi.' },
  changer: { qui: 'plume', texte: 'Je déplace les portraits. Puis je touche « Partir ».' },
  relire: { qui: 'plume', texte: 'Je relis le message de Margot… Où est-ce qu’on a besoin de moi ?' },
  vite: { qui: 'barnabe', texte: 'Il faut partir, Plume ! Touche la porte.' },
}
let porteDite = false
let portesDites = 0
/** Le plan rangé (👀), la porte doit être à l'image quand on dit de partir ; le plan ouvert, c'est son bouton « Partir ». */
const montrerLaSortie = () => { if (!plan.ouvert) void scene?.regler({ vue: 'porte' }) }
let remettreAZero = () => {}
let quitterLaPoste: (() => void) | null = null
function relancerALaPoste(): void {
  porteDite = false
  const p = new Promise<void>((ok) => (quitterLaPoste = ok))
  const occupe = () => attente !== 'poste' || !$('#bulle').hidden
  remettreAZero = relancer(p, [
    { apres: DELAIS[0], dire: () => { if (!tousPoses()) return dire(GUIDE.poser.qui, GUIDE.poser.texte, true); montrerLaSortie(); return dire(GUIDE.porte.qui, GUIDE.porte.texte, true) } },
    { apres: DELAIS[1], dire: () => { montrerLaSortie(); return dire(GUIDE.vite.qui, GUIDE.vite.texte, true) } },
  ], occupe)
}

/** Le nœud d'Ondine se lit et se fait en plusieurs touchers : la corde prise, le geste s'explique une fois ; l'enfant qui
 *  ne fait rien est renvoyé au mot. Les autres veilles (tenir) n'ont besoin de rien. */
let noeudExplique = false
function guiderLeGeste(geste: Promise<string>): Promise<string> {
  if (!texteDuGeste) return geste
  const { geste: comment, relance } = PAROLES_NOEUD
  const remettre = relancer(geste, [relance, comment].map((r, i) => ({ apres: DELAIS[i], dire: () => dire(r.qui, r.texte, true) })), () => !$('#bulle').hidden)
  scene!.surGeste = (quoi) => {
    remettre()
    if (quoi === 'corde' && !noeudExplique) { noeudExplique = true; voix.libre(dire(comment.qui, comment.texte, true)) }
  }
  return geste
}

async function veille(): Promise<void> {
  quitterLaPoste?.()
  quitterLaPoste = null
  attente = 'occupe'
  // Barnabé reste à la poste : sa phrase (« file par la porte ! ») ne suit pas Plume au port (Jérémie, 22/12).
  voix.couper()
  fermerPlan(false)
  scene?.farces?.(false)
  if (!etat.faits['tempete.veilles']) void son.musique('musique-tempete', 0.5)   // le premier départ dans la nuit
  jouer('partir-en-veille')
  await derouler()
  const w = waiting(H, etat, ctx)!
  if (w.pas.t !== 'choix') throw new Error('partir-en-veille : un choix était attendu')
  attente = 'choix'
  // Le message dit où aller (Jérémie, 23/12) : un autre lieu, rien n'est perdu, le papier reste et Plume le relit.
  const nouvelle = String(viewValue(H, etat, ctx, 'tempete.nouvelle')), but = lieuDeLaNouvelle(nouvelle)
  const boutons = w.pas.options.map((o) => ({ id: o.id, bouton: o.bouton ?? o.id }))
  let id = await avecRelance(choisir(boutons))
  while (but && id !== but) {
    noter(`(à relire : ${id})`)
    voix.couper()
    montrerEcrit(lire(`nouvelle.${nouvelle}`))
    const suivant = choisir(boutons)
    void dire(GUIDE.relire.qui, GUIDE.relire.texte, true)
    id = await avecRelance(suivant)
  }
  attente = 'occupe'
  noter(`Plume va : ${id}`)
  etat = step(H, etat, ctx, id)
  await derouler()
  // Au lieu : la tâche de Plume (le moteur dit le geste et l'ancre ; la page du lieu le fait jouer).
  // Un lieu peut demander plusieurs gestes de suite (la boulangerie : le volet, puis le crochet). S'il a dit sa propre
  // consigne, elle est redite à l'enfant qui ne fait rien.
  const consigneAvant = voix.consigne
  jouer(`veille.${id}`)
  await derouler()
  let g = waiting(H, etat, ctx)
  if (g?.pas.t !== 'geste') throw new Error(`veille.${id} : un geste était attendu`)
  while (g?.pas.t === 'geste') {
    attente = 'geste'
    const pas = g.pas, fait = scene!.geste!(pas.sur, texteDuGeste)
    // Un texte à relire (le nœud) a sa propre aide ; ailleurs, la consigne du lieu est redite à qui ne fait rien.
    const issue = await (texteDuGeste ? guiderLeGeste(fait) : voix.consigne !== consigneAvant ? avecRelance(fait) : fait)
    attente = 'occupe'
    etat = step(H, etat, ctx, issue)
    const o = pas.issues.find((x) => x.id === issue)
    if (o?.aide) {
      // Raté (le nœud d'Ondine) : la mascotte renvoie au mot pendant que l'enfant peut déjà recommencer.
      noter(`(issue) ${o.montre ?? ''}`)
      if (o.dit) voix.libre(dire(o.dit.qui, o.dit.texte, true))
      continue
    }
    texteDuGeste = ''
    await derouler()
    g = waiting(H, etat, ctx)
  }
  if (passee()) await matin()
  else await auPoste()
}
/** Au quartier général, l'enfant a la main : le grand plan s'ouvre, les portraits en bande. */
async function auPoste(): Promise<void> {
  attente = 'occupe'
  await scene?.regler({ ...reglage('village.poste'), vue: 'large' })
  // Après la première veille : Margot n'a que deux ailes, elle demande qui prévenir là-haut (un choix de l'enfant).
  if (propose('prevenir-la-haut')) await prevenirLaHaut()
  // … sauf si le mot de l'hirondelle lui est arrivé tout droit : les deux sont déjà prévenus.
  else if (propose('tous-prevenus-la-haut')) { jouer('tous-prevenus-la-haut'); await derouler(); await scene?.regler({ margot: 'part' }) }
  garder(etat)
  // Entre deux veilles, l'équipe est déjà posée (Jérémie, 23/12) : le message suivant arrive tout de suite. Le plan ne se
  // rouvre que si l'enfant le veut, quand un lieu où Plume est allée n'a pas assez d'aide.
  if (etat.faits['tempete.veilles']) {
    if (!propose('changer-l-equipe') || (await changerLEquipe()) !== 'changer') return veille()
  }
  attente = 'poste'
  ouvrirPlan()
  if (etat.faits['tempete.veilles']) void dire(GUIDE.changer.qui, GUIDE.changer.texte, true)
  relancerALaPoste()
  // L'enfant a la main : les farces de la poste s'ouvrent (lot F5) ; elles se ferment dès qu'on part en veille.
  scene?.farces?.(true)
}
async function changerLEquipe(): Promise<string> {
  jouer('changer-l-equipe')
  await derouler()
  const w = waiting(H, etat, ctx)!
  if (w.pas.t !== 'choix') throw new Error('changer-l-equipe : un choix était attendu')
  attente = 'choix'
  const id = await avecRelance(choisir(w.pas.options.map((o) => ({ id: o.id, bouton: o.bouton ?? o.id }))))
  attente = 'occupe'
  voix.couper()
  noter(`L'équipe : ${id}`)
  etat = step(H, etat, ctx, id)
  await derouler()
  return id
}
async function prevenirLaHaut(): Promise<void> {
  jouer('prevenir-la-haut')
  await derouler()
  const w = waiting(H, etat, ctx)!
  if (w.pas.t !== 'choix') throw new Error('prevenir-la-haut : un choix était attendu')
  attente = 'choix'
  const id = await avecRelance(choisir(w.pas.options.map((o) => ({ id: o.id, bouton: o.bouton ?? o.id }))))
  attente = 'occupe'
  noter(`Margot prévient : ${id}`)
  etat = step(H, etat, ctx, id)
  await derouler()
  await scene?.regler({ margot: 'part' })
}

// ─── Le matin : les nouvelles à la poste, puis chaque lieu tel que la nuit l'a laissé ───────────────
async function matin(): Promise<void> {
  attente = 'occupe'
  garder(etat)
  await attendre(1)
  if (propose('lire-la-lettre-violette')) await laLettreEtLeTableau()
  await laGazette()
  for (const lieu of ['port.quai', 'port.ponton', 'village.boulangerie', 'riviere.hutte']) {
    for (const a of cheminVers(etat, lieu)) {
      etat = begin(H, etat, ctx, a)
      if (PAGES[etat.lieu]) await montrerLieu(etat.lieu)
      await derouler()
    }
    await attendre(1.5)
  }
  attente = 'fin'
  noter('Fin de la nuit : ' + TEMPETE.POSTES.map((p) => `${p} ${bilan(p)}`).join(', '))
  // Dans le lien depuis le début (jouer.html) : la page qui enchaîne décide de la suite (le matin à la rivière si
  // Augustin et Firmin ont veillé ensemble).
  if (ENCHAINE) {
    souvenirs.retenir(H, DEPART, etat)
    return signalerFin({ ensemble: etat.faits['tempete.voisins-ensemble'] ? '1' : '', alpage: bilan('alpage'), observatoire: bilan('observatoire'), pomme: etat.sacoche.includes('pomme') ? '1' : '0' })
  }
  noir('À suivre !', null)
  $('#fin').hidden = false
}

/** Sur la place, la gazette de Margot (lot CR3) : on la lit en grand, puis on touche l'image de ce qui est arrêté. Une
 *  autre image : on relit (l'aide du moteur), sans rien perdre. La place n'a pas de page ici : l'image d'attente, la gazette. */
async function laGazette(): Promise<void> {
  try { for (const a of cheminVers(etat, 'village.place')) { etat = begin(H, etat, ctx, a); await derouler() } } catch { return }
  if (!propose('gazette-2')) return
  noir('Sur la place', null)
  jouer('gazette-2')
  await derouler()                                  // le récit, la gazette à lire, la question de Plume
  const texte = lire('gazette-2')
  for (;;) {
    const g = waiting(H, etat, ctx)!
    if (g.pas.t !== 'geste') throw new Error('gazette-2 : un geste était attendu')
    attente = 'geste'
    const c = voix.consigne!
    const image = await avecRelance(choisirImage({ question: c.texte, reentendre: () => { voix.couper(); void voix.dire(c.qui, c.texte) }, images: g.pas.issues.map((o) => ({ id: o.id, ...IMAGES[o.id] })) }))
    voix.couper()
    attente = 'occupe'
    noter(`Image : ${image}`)
    const issue = g.pas.issues.find((o) => o.id === image)
    etat = step(H, etat, ctx, image)
    if (issue && 'aide' in issue && issue.aide) { await lireLaGazette(texte); continue }
    break
  }
  await derouler()                                  // Hector et l'horloge
  await attendre(0.8)
}

// ─── Le matin à la poste (lot JL0) : la 2e lettre violette, le tableau d'enquête ──────────────────────────────────────
/** Relancer l'enfant qui ne fait rien : la consigne redite à 20 s, puis 25 s plus tard (deux fois au plus ; rien ne brille). */
async function avecRelance<T>(attendu: Promise<T>): Promise<T> {
  let fini = false
  void (async () => {
    for (const s of [20, 25]) {
      await attendre(s)
      if (fini) return
      const c = voix.consigne
      if (c) { noter(`(relance) ${nomDe(c.qui)} : ${c.texte}`); await dire(c.qui, c.texte, true) }
    }
  })()
  try { return await attendu } finally { fini = true }
}
async function laLettreEtLeTableau(): Promise<void> {
  if (pageDe(etat.lieu)?.page !== pageCourante) await montrerLieu(etat.lieu)
  // Ramasser la lettre : le moteur pose le défi (lu avec Plume, sans voix) puis le geste ; la page montre le texte de près.
  jouer('lire-la-lettre-violette')
  await derouler()
  let g = waiting(H, etat, ctx)!
  attente = 'geste'
  const lue = await avecRelance(scene!.geste!(g.pas.t === 'geste' ? g.pas.sur : 'lettre-par-terre'))
  attente = 'occupe'
  noter(`Lettre : ${lue}`)
  etat = step(H, etat, ctx, lue)
  await scene?.regler(reglage(etat.lieu))
  await derouler()                                  // le tableau accroché, MO2, MO2a (épingle la lettre)
  // Épingler la lettre : la case touchée est l'issue ; une autre case que la bonne, Barnabé pose sa question (aide).
  jouer('au-tableau.porte-fermee')
  await derouler()
  for (;;) {
    g = waiting(H, etat, ctx)!
    if (g.pas.t !== 'geste') throw new Error('au-tableau : un geste était attendu')
    attente = 'geste'
    const c = await avecRelance(scene!.geste!(g.pas.sur))
    attente = 'occupe'
    noter(`Case : ${c}`)
    const issue = g.pas.issues.find((o) => o.id === c)
    etat = step(H, etat, ctx, c)
    if (issue && 'aide' in issue && issue.aide) {
      if (issue.dit) await dire(issue.dit.qui, issue.dit.texte, !!issue.aide)      // une aide coupée reste écrite
      await scene?.regler({ ...reglage(etat.lieu), rendre: true })
      continue
    }
    await scene?.regler(reglage(etat.lieu))
    break
  }
  await derouler()                                  // MO3 : le but de la journée
  garder(etat)
  await attendre(2)
}

// ─── Départ : le soir à la halte, le baromètre a annoncé la tempête ─────────────────────────────────
noir(MATIN ? 'Le matin après la tempête' : 'La nuit de tempête')
$('#aller').hidden = false
$('#aller').textContent = MATIN ? '▶ Le matin' : '▶ Rentrer à la poste'
$<HTMLButtonElement>('#aller').disabled = false
async function commencer(reprise: Point | null = null): Promise<void> {
  pleinEcran()
  $('#aller').hidden = true
  attente = 'occupe'
  // Une partie reprise (src/reprise.ts) : la poste entre deux veilles, ou le matin.
  const repris = relireEtat(H, reprise)
  if (repris) { etat = repris; noter(`partie reprise (${etat.lieu}, ${etat.moment})`); await montrerLieu(etat.lieu) }
  await derouler()
  if (passee()) await matin()
  else await auPoste()
}
$('#aller').onclick = () => void commencer()
// Enchaînée (jouer.html) : le toucher de l'enfant sur la page qui enchaîne lance la nuit (pas de second bouton).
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
$('#rejoue-consigne').onclick = () => { const c = voix.consigne; if (c) void voix.dire(c.qui, c.texte) }
// Ce qu'on entend (src/ambiance-lieux.ts) : le lieu montré, sous la tempête tant qu'elle dure. Lire le plan, une nouvelle, la gazette : presque silence.
const son = new SonDesLieux({ muet: params.has('muet'), parle: () => !!voix.parle, lieu: () => lieuMontre && lieuMontre + (passee() ? '' : '@nuit'), defi: () => plan.ouvert || !ecrit.hidden })
let avant = performance.now()
// #vite (robot) : la voix muette compte son temps huit fois plus vite.
const boucle = () => { const n = performance.now(); son.image(Math.min(0.2, (n - avant) / 1000)); voix.image(Math.min(0.2, (n - avant) / 1000) * (VITE ? 8 : 1)); avant = n; requestAnimationFrame(boucle) }
requestAnimationFrame(boucle)
// Sans voix (robot), la voix compte le temps par sa minuterie : on l'avance aussi quand la page est cachée.
setInterval(() => { const n = performance.now(); if (n - avant > 150) { voix.image((n - avant) / 1000 * (VITE ? 8 : 1)); avant = n } }, 100)
addEventListener('error', (e) => noter('Erreur : ' + e.message))
addEventListener('unhandledrejection', (e) => noter('Erreur : ' + String((e.reason as Error)?.message ?? e.reason)))

// ─── Pour le robot (outils/jouer-nuit.cjs) ────────────────────────────────────────────────────────
declare global { interface Window { nuit: unknown } }
window.nuit = {
  etat: () => ({
    attente, lieu: etat.lieu, jour: etat.jour, moment: etat.moment, page: pageCourante, carte: !$('#carte').hidden,
    voie: VOIE, conductrice: etat.faits['bateau.conductrice'] ?? null,
    veilles: etat.faits['tempete.veilles'], passee: passee(), lieux: lieuxDesAides(), plan: plan.ouvert, tenu: plan.tenu, prevenu: etat.faits['tempete.prevenu'],
    ecrit: ecrit.hidden ? null : { texte: $('#ecrit-nuit .en-papier').textContent, boutons: Array.from(ecrit.querySelectorAll<HTMLElement>('.en-boutons button'), (b) => b.dataset.id) }, gazette: !!etat.joues['gazette-2'],
    panneau: document.querySelector('.annexe')?.className ?? null,
    bilans: Object.fromEntries(TEMPETE.POSTES.map((p) => [p, bilan(p)])), sait: [...etat.sait],
    vues: pagesVues, enquete: { lettre: etat.sait.includes('indice.porte-fermee'), ouverte: !!etat.faits['enquete.ouverte'], epinglee: !!etat.faits['enquete.pose.porte-fermee'], but: !!etat.joues['en-route-pour-la-haut'] }, choix: Array.from(document.querySelectorAll<HTMLElement>('#choix:not([hidden]) button, #ecrit-nuit:not([hidden]) button[data-choix]'), (b) => b.dataset.id),
    erreurs: journal.filter((l) => l.startsWith('Erreur')), journal: journal.slice(-60), portesDites,
  }),
}
