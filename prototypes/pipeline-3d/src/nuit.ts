// La nuit de tempête, jouable (lot TJ, 21/12) : nuit.html tient le moteur (src/adventure/histoire/tempete.ts, lot TM) et
// enchaîne les lieux, chacun dans sa propre page chargée dans un cadre en « scène pilotée » (src/pilote.ts) :
//   - la poste quartier général (qg.html, lot TP) : Barnabé, le grand plan, les portraits qu'on pose ; la porte pour partir ;
//   - le ponton du port (ponton.html, lots RP et TQ) : le nœud d'amarrage ; au matin, la remise et le bateau ;
//   - la boulangerie de nuit (boulangerie-nuit.html, lot TB) : maintenir un volet contre le vent ;
//   - le barrage et la hutte de nuit (tempete-barrage.html, lot TH) : tenir la lanterne levée pendant qu'on tire la branche.
// Déroulé (moteur) : retour à la poste → quartier général (on pose les portraits, librement) → la porte : Margot dit où
// ça va le plus mal, Plume choisit où aller (trois boutons, les étiquettes des fiches) → la veille dans ce lieu → retour ;
// trois fois → la nuit finit → le matin : les nouvelles de Margot à la poste, puis la remise et le ponton, la boulangerie,
// la rivière, chacun protégé ou abîmé, avec sa réplique « parce que ».
// Lot JL0 (22/12, chapitre « Là-haut ») : au matin, avant la tournée des dégâts, la 2e lettre violette à la poste (page
// enquete.html, pilotée) : la ramasser et la lire, Barnabé accroche le tableau d'enquête, l'enfant y épingle la lettre (le
// moteur juge la case), puis Barnabé dit le but de la journée. #matin : commencer directement au dernier geste de la nuit.
// La voix et les bulles sont ici (le premier toucher de l'enfant sur cette page permet la voix) ; les lieux ne parlent pas.
// Dans l'adresse : #voie=A|B|passe|aucune (la voie du pont ; défaut A), #muet, #vite (temps courts, pour le robot).
// Les répliques, étiquettes et récits viennent des fiches (PROPOSÉS, à relire) ; ce qui manque est « à écrire ».
import { DELAIS, relancer } from './relance'
import { begin, listActions, step, waiting } from '../../../src/adventure/noyau/actions'
import { indexOf } from '../../../src/adventure/noyau/etat'
import { textToShow } from '../../../src/adventure/noyau/textes'
import type { Etat } from '../../../src/adventure/noyau/types'
import { mayBeSpoken } from '../../../src/adventure/noyau/voix'
import { TEMPETE } from '../../../src/adventure/histoire/tempete'
import { auDernierGeste, cheminVers, ctx, filer, H, partieDeNuit, VOIES, type VoieNuit } from './nuit-partie'
import type { Scene } from './pilote'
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
import { finDeJournee } from './fin-journee'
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
const VOIE: VoieNuit = (['A', 'B', 'passe', 'aucune'] as const).find((v) => v === params.get('voie')) ?? 'A'
const VITE = params.has('vite')
const MATIN = params.has('matin')
const VERSION = (['P1', 'P3', 'P5'] as const).find((v) => v === params.get('version')) ?? 'P1'
const MAISON = params.get('maison') ?? 'index.html'
const ix = indexOf(H)

// ─── Le moteur ──────────────────────────────────────────────────────────────────────────────────────
let etat: Etat = MATIN ? auDernierGeste(VOIE) : partieDeNuit(VOIE)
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

// ─── Les portraits de la poste et les aides du moteur ───────────────────────────────────────────────
// Le plan a un portrait par personnage ; le moteur, un aide par portrait sauf deux paires : Brindille porte le portrait
// des deux castors (Copeau et Brindille), Noisette et Moka vont toujours ensemble (les écureuils).
const AIDE_DU_PION: Record<string, string> = { brindille: 'castors', noisette: 'ecureuils', moka: 'ecureuils' }
const aideDe = (pion: string) => AIDE_DU_PION[pion] ?? pion
const PIONS = ['ondine', 'perle', 'capitaine', 'rosalie', 'hector', 'augustin', 'lola', 'firmin', 'brindille', 'noisette', 'moka']
/** Ceux qui viennent cette nuit (le moteur les propose au plan) ou qui sont déjà posés. */
const presents = () => PIONS.filter((p) => propose(`placer.${aideDe(p)}`) || etat.faits[`tempete.place.${aideDe(p)}`] !== 'aucun')
const lieuxDesPions = () => Object.fromEntries(PIONS.map((p) => { const v = etat.faits[`tempete.place.${aideDe(p)}`] as string; return [p, v && v !== 'aucun' ? v : null] }))

// ─── Les lieux : une page par lieu du moteur ──────────────────────────────────────────────────────
const PAGES: Record<string, { page: string; titre: string; matin: string; image: string }> = {
  'village.poste': { page: 'qg.html', titre: 'À la poste', matin: 'Le matin, à la poste', image: imagePosteNuit },
  'port.quai': { page: 'ponton.html', titre: 'Au port', matin: 'Le matin, au port', image: imagePort },
  'port.ponton': { page: 'ponton.html', titre: 'Au port', matin: 'Le matin, au port', image: imagePort },
  'village.boulangerie': { page: 'boulangerie-nuit.html', titre: 'À la boulangerie', matin: 'Le matin, à la boulangerie', image: imageBoulangerie },
  'riviere.hutte': { page: 'tempete-barrage.html', titre: 'À la rivière', matin: 'Le matin, à la rivière', image: imageBarrage },
}
const VOIE_BARRAGE: Record<VoieNuit, string> = { A: 'A', B: 'B', passe: 'CDE', aucune: 'passe' }
/** Ce que la page d'un lieu doit montrer, d'après le moteur. */
function reglage(lieu: string): Record<string, unknown> {
  const moment = passee() ? 'matin' : 'nuit'
  if (lieu === 'village.poste' && enquete()) return reglageEnquete()
  if (lieu === 'village.poste') return { moment, presents: presents(), lieux: lieuxDesPions(), veilles: etat.faits['tempete.veilles'] }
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
    moment: 'matin', tableau: !!etat.faits['enquete.ouverte'], texte: t?.texte ?? 'à écrire', ecriture: 'attachee',
    lettre: etat.sait.includes('indice.porte-fermee') ? 'ramassee' : 'par-terre',
    epinglee: etat.faits['enquete.pose.porte-fermee'] ? 'comment' : null,
  }
}
const aidesA = (p: string) => Object.keys(TEMPETE.AIDES).filter((a) => etat.faits[`tempete.place.${a}`] === p)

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
const voix = new Voix({ reglages: REGLAGES, muet: params.has('muet'), permis: (t, ens) => mayBeSpoken(H, t, ens) })
const NOMS: Record<string, string> = { plume: 'Plume', brindille: 'Brindille' }
const nomDe = (id: string) => ix.personnages.get(id)?.nom ?? NOMS[id] ?? id
async function dire(qui: string, texte: string, consigne = false): Promise<void> {
  $('#bulle').hidden = false
  $('#qui').textContent = nomDe(qui) + ' : '
  $('#dit').textContent = texte
  noter(`${nomDe(qui)} : ${texte}`)
  scene?.parle?.(qui)
  await voix.dire(qui, texte, { consigne })
  await attendre(0.3)
  scene?.parle?.(null)
  $('#bulle').hidden = true
}
/** Un pas « temps » : le lieu le met en scène ; le récit (proposé, dans les fiches) s'écrit en petit, sans voix. */
async function temps(montre: string): Promise<void> {
  noter(`(${montre})`)
  if (!$('#carte').hidden) { $('#recit-noir').textContent = phrase(montre); await attendre(2.2); return }
  $('#recit').textContent = phrase(montre)
  $('#recit').hidden = false
  // Margot entre par la fenêtre : sa nouvelle (à écrire : un petit texte à lire) est dite ici d'après le récit.
  const nouvelle = montre.startsWith('Margot entre par la fenêtre') ? montre.split(' : ')[1] : null
  await (scene?.temps?.(montre) ?? attendre(1.6))
  if (nouvelle) await dire('margot', nouvelle.charAt(0).toUpperCase() + nouvelle.slice(1) + ' !')
  $('#recit').hidden = true
}
const phrase = (s: string) => s.charAt(0).toUpperCase() + s.slice(1).replace(/\s*;\s*/g, '. ').replace(/[.!…]?$/, (m) => m || '.')
function choisir(options: { id: string; bouton: string }[]): Promise<string> {
  return new Promise((ok) => {
    const boite = $('#choix')
    boite.innerHTML = ''
    for (const o of options) {
      const b = document.createElement('button')
      b.textContent = o.bouton
      b.dataset.id = o.id
      b.onclick = () => { boite.hidden = true; ok(o.id) }
      boite.append(b)
    }
    boite.hidden = false
  })
}

/** Joue ce que le moteur déroule tout seul, jusqu'à ce qu'il attende l'enfant (un geste, un choix) ou plus rien. */
async function derouler(): Promise<void> {
  // Le moteur a pu changer de lieu sur le pas d'avant (un choix, un geste) : le montrer d'abord.
  if (pageDe(etat.lieu) && etat.lieu !== lieuMontre) await montrerLieu(etat.lieu)
  for (;;) {
    const w = waiting(H, etat, ctx)
    if (!w || w.pas.t === 'geste' || w.pas.t === 'choix') return
    // La 2e lettre violette commence : la poste devient la page du tableau d'enquête.
    if (pageDe(etat.lieu) && pageDe(etat.lieu).page !== pageCourante) await montrerLieu(etat.lieu)
    const p = w.pas
    if (p.t === 'dit') await dire(p.qui, p.texte, !!p.consigne)
    else if (p.t === 'temps') await temps(p.montre)
    else if (p.t === 'a-ecrire') noter(`(à écrire : ${p.quoi})`)
    const avant = { lieu: etat.lieu, passee: passee() }
    etat = step(H, etat, ctx)
    if (passee() && !avant.passee) await finDeJournee({ jour: 'nuit', etat, dire: (q, t) => voix.dire(q, t), vite: VITE, muet: params.has('muet') })
    if (etat.lieu !== avant.lieu && PAGES[etat.lieu]) await montrerLieu(etat.lieu)
    else if (passee() !== avant.passee && PAGES[etat.lieu]) await scene?.regler(reglage(etat.lieu))
  }
}

// ─── La poste : les portraits sur le plan, la porte ──────────────────────────────────────────────
let attente: 'depart' | 'poste' | 'choix' | 'geste' | 'occupe' | 'fin' = 'depart'
function brancherPoste(): void {
  if (!scene) return
  scene.surPlacer = (pion, lieu) => {
    if (attente !== 'poste') return false
    const aide = aideDe(pion)
    const m = `placer.${aide}`
    if (!propose(m)) return false
    const issue = lieu ?? 'reprendre'
    const avant = etat
    try { jouer(m); etat = filer(step(H, etat, ctx, issue)) } catch { etat = avant; return false }
    noter(`${aide} → ${issue}`)
    remettreAZero()
    // Guidage : tout le monde est posé, Barnabé dit d'aller à la porte (une fois par passage à la poste).
    if (!porteDite && presents().every((p) => lieuxDesPions()[p])) { porteDite = true; portesDites++; void dire(GUIDE.porte.qui, GUIDE.porte.texte, true) }
    // Qui vient peut changer (Augustin vient si Lola est posée, en voie B ; Firmin si les castors le sont, en voie A).
    void scene!.regler(reglage('village.poste'))
    return true
  }
  scene.surPorte = () => { if (attente === 'poste' && propose('partir-en-veille')) void veille() }
}

// ─── Guider l'enfant (règle de Jérémie, 22/12) : à la poste, la porte. Répliques PROPOSÉES, à relire en jeu. ───
const GUIDE = {
  porte: { qui: 'barnabe', texte: 'Tout le monde est à son poste. À toi, maintenant : file par la porte !' },
  poser: { qui: 'plume', texte: 'Je pose chaque portrait sur le plan, puis je file par la porte.' },
  vite: { qui: 'barnabe', texte: 'La porte, Plume ! On a besoin de toi dehors !' },
}
let porteDite = false
let portesDites = 0
let remettreAZero = () => {}
let quitterLaPoste: (() => void) | null = null
function relancerALaPoste(): void {
  porteDite = false
  const p = new Promise<void>((ok) => (quitterLaPoste = ok))
  const occupe = () => attente !== 'poste' || !$('#bulle').hidden
  remettreAZero = relancer(p, [
    { apres: DELAIS[0], dire: () => (presents().every((x) => lieuxDesPions()[x]) ? dire(GUIDE.porte.qui, GUIDE.porte.texte) : dire(GUIDE.poser.qui, GUIDE.poser.texte)) },
    { apres: DELAIS[1], dire: () => dire(GUIDE.vite.qui, GUIDE.vite.texte) },
  ], occupe)
}

async function veille(): Promise<void> {
  quitterLaPoste?.()
  quitterLaPoste = null
  attente = 'occupe'
  scene?.farces?.(false)
  jouer('partir-en-veille')
  await derouler()
  const w = waiting(H, etat, ctx)!
  if (w.pas.t !== 'choix') throw new Error('partir-en-veille : un choix était attendu')
  attente = 'choix'
  const id = await choisir(w.pas.options.map((o) => ({ id: o.id, bouton: o.bouton ?? o.id })))
  attente = 'occupe'
  noter(`Plume va : ${id}`)
  etat = step(H, etat, ctx, id)
  await derouler()
  // Au lieu : la tâche de Plume (le moteur dit le geste et l'ancre ; la page du lieu le fait jouer).
  jouer(`veille.${id}`)
  await derouler()
  const g = waiting(H, etat, ctx)!
  if (g.pas.t !== 'geste') throw new Error(`veille.${id} : un geste était attendu`)
  attente = 'geste'
  const issue = await scene!.geste!(g.pas.sur)
  attente = 'occupe'
  etat = step(H, etat, ctx, issue)
  await derouler()
  if (passee()) await matin()
  else await auPoste()
}
/** Au quartier général, l'enfant a la main : les portraits présents, le plan en grand. */
async function auPoste(): Promise<void> {
  garder(etat)
  attente = 'poste'
  await scene?.regler({ ...reglage('village.poste'), vue: 'plan' })
  relancerALaPoste()
  // L'enfant a la main : les farces de la poste s'ouvrent (lot F5) ; elles se ferment dès qu'on part en veille.
  scene?.farces?.(true)
}

// ─── Le matin : les nouvelles à la poste, puis chaque lieu tel que la nuit l'a laissé ───────────────
async function matin(): Promise<void> {
  attente = 'occupe'
  garder(etat)
  await attendre(1)
  if (propose('lire-la-lettre-violette')) await laLettreEtLeTableau()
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
  if (ENCHAINE) return signalerFin({ ensemble: etat.faits['tempete.voisins-ensemble'] ? '1' : '', alpage: bilan('alpage'), observatoire: bilan('observatoire'), pomme: etat.sacoche.includes('pomme') ? '1' : '0' })
  noir('À suivre !', null)
  $('#fin').hidden = false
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
      if (issue.dit) await dire(issue.dit.qui, issue.dit.texte)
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
let avant = performance.now()
// #vite (robot) : la voix muette compte son temps huit fois plus vite.
const boucle = () => { const n = performance.now(); voix.image(Math.min(0.2, (n - avant) / 1000) * (VITE ? 8 : 1)); avant = n; requestAnimationFrame(boucle) }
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
    veilles: etat.faits['tempete.veilles'], passee: passee(), presents: presents(), lieux: lieuxDesPions(),
    bilans: Object.fromEntries(TEMPETE.POSTES.map((p) => [p, bilan(p)])), sait: [...etat.sait],
    vues: pagesVues, enquete: { lettre: etat.sait.includes('indice.porte-fermee'), ouverte: !!etat.faits['enquete.ouverte'], epinglee: !!etat.faits['enquete.pose.porte-fermee'], but: !!etat.joues['en-route-pour-la-haut'] }, choix: $('#choix').hidden ? [] : Array.from($('#choix').querySelectorAll('button'), (b) => b.dataset.id),
    erreurs: journal.filter((l) => l.startsWith('Erreur')), journal: journal.slice(-60), portesDites,
  }),
}
