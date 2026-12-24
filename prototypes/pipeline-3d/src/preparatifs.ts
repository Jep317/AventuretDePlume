// Les préparatifs de la fête de la Grande Lanterne, JOUABLES (lot JF1, 24/12) : preparatifs.html tient le moteur
// (src/adventure/histoire/fete.ts, lot FM) et enchaîne deux lieux, chacun dans sa page (scène pilotée, src/pilote.ts) :
//   - la poste, le matin (preparatifs-poste.html) : le carnet ouvert (Préparer la fête / Pas encore), ce qui reste à faire
//     ailleurs, puis trois cartons d'invitation, un mot dicté chacun (src/ecrire.ts) ; Margot les emporte ;
//   - la place (preparatifs-place.html) : une ou deux lumières pour la Lanterne, trois caisses à charger, Barnabé monte dans
//     la charrette (avec le pont) ou sur la chaise des castors ; puis « Partir pour le sommet ».
// La page finit quand le moteur envoie Plume vers `montagne.sentier` : la montée est une autre page (sentier-jeu.html, JF2).
// Ce qui se touche est ce que le moteur ouvre. Chaque étape dit le but (consignes FE1 à FE19 des fiches), deux relances
// redisent la consigne puis disent quoi toucher (src/preparatifs.textes.ts). Aucun mot dicté n'est écrit d'avance.
// Dans l'adresse : #etape=place (commencer sur la place), #voie=A|B|passe|aucune (qui monte les provisions),
// #lendemain (le matin d'après la fête : la carte postale au mur), (enchaînée sans #voie : les souvenirs de la partie, src/souvenirs.ts), #miroir=eclats, #pepin=0, #mystere (résolu), #horloge=juste|lente, #lentille (trouvée par l'enfant), #muet, #vite (robot).
import andika from '../../../node_modules/@fontsource/andika/files/andika-latin-400-normal.woff2?inline'
import { CARTONS, composerFete, type LumiereDeLaLanterne } from '../../../src/adventure/histoire/fete'
import { begin, listActions, step, waiting } from '../../../src/adventure/noyau/actions'
import { evalCondition, indexOf } from '../../../src/adventure/noyau/etat'
import { dictatedWord, wordToDictate } from '../../../src/adventure/noyau/textes'
import type { Etat } from '../../../src/adventure/noyau/types'
import { mayBeSpoken } from '../../../src/adventure/noyau/voix'
import { SonDesLieux } from './ambiance-lieux'
import { attendreLieu, plusAttendre, selonLeHeros } from './attente'
import plumePoste from './attente/poste-dehors.webp'
import sansPoste from './attente/mascottes/poste-dehors.webp'
import { rouvrirLeCarnet } from './carnet-fete'
import { ecrireMot, motsPossibles } from './ecrire'
import { depart as departDonne, ENCHAINE, garder, relireEtat, signalerFin } from './enchaine'
import { mainApres } from './la-main'
import { direSurvol, relier } from './liens-boutons'
import { element } from './panneau'
import { donnerLaMain, preterOuverture, signalerAgi } from './passer'
import { Cadres, type Scene } from './pilote'
import { carteGardee } from './photo-fete'
import carteDEssai from './attente/carte-fete.jpg?inline'
import { aLaPlace, contexte, depuisLAdresse, H, leLendemain, partieDesPreparatifs, poserLEssai } from './preparatifs-partie'
import { ALLER_SUR_L_ILE, POSE_LA, RELANCES, REVOIR_LA_CARTE } from './preparatifs.textes'
import { DELAIS, relancer } from './relance'
import { octets } from './rendu'
import type { Point } from './reprise'
import { souvenirs } from './souvenirs'
import { Voix } from './voix'
import './jouer.css'
import './nuit.css'

const $ = <T extends HTMLElement>(s: string) => document.querySelector<T>(s)!
const params = new URLSearchParams(location.hash.slice(1))
const VITE = params.has('vite')
const MAISON = params.get('maison') ?? 'index.html'
const police = new FontFace('Andika', octets(andika))
await police.load()
;(document.fonts as unknown as { add(f: FontFace): void }).add(police)
const ix = indexOf(H)
const image = selonLeHeros(plumePoste, sansPoste)

// ─── Le moteur : le lendemain du guet, un matin à la poste ───
const ctx = contexte(motsPossibles())
/** `#lendemain` : la page ne joue que le matin d'après la fête, la carte postale au mur (lot JF4). */
const LENDEMAIN = params.has('lendemain')
const CARTE = LENDEMAIN ? carteGardee() ?? { cadre: 'etoiles' as const, image: carteDEssai } : null
/** `#retour` : l'enfant vient de l'enquête, qui l'attend (jouer.ts) ; « Pas encore » l'y ramène tant qu'il y reste à faire.
 *  `#pas-encore` : il l'a déjà dit une fois, Barnabé ne le redemande plus. */
const RETOUR = params.has('retour')
const dejaRemise = (e: Etat): Etat => (params.has('pas-encore') ? { ...e, faits: { ...e.faits, 'fete.etape': 'pas-encore' } } : e)
const MATIN = partieDesPreparatifs(ENCHAINE && !params.has('voie') ? (e) => dejaRemise(souvenirs.reposer(H, e)) : poserLEssai(depuisLAdresse(params)), ctx)
const DEPART = CARTE ? leLendemain(MATIN, ctx, CARTE.cadre) : MATIN
let etat: Etat = !ENCHAINE && params.get('etape') === 'place' ? aLaPlace(DEPART, ctx) : DEPART
const journal: string[] = []
const noter = (s: string) => { journal.push(s); $('#journal').textContent = journal.slice(-14).join('\n') }
const actions = () => listActions(H, etat, ctx)
const propose = (m: string) => actions().some((a) => a.type === 'jouer' && a.moment === m)
const joue = (m: string) => (etat.joues[m] ?? 0) > 0
const etape = () => String(etat.faits['fete.etape'])
function jouer(m: string): void {
  const a = actions().find((x) => x.type === 'jouer' && x.moment === m)
  if (!a) throw new Error(`Le moteur ne propose pas « ${m} »`)
  etat = begin(H, etat, ctx, a)
}
/** La fête que donne cette partie : qui monte les provisions, les lumières qu'on a. */
const FETE = () => composerFete({ faits: etat.faits })

// ─── Les deux lieux ───
type Carton = keyof typeof CARTONS
type Caisse = 'vaisselle' | 'musique' | 'decorations'
interface ScenePrep extends Scene {
  carton(c: string, phrase: string): Promise<void>
  prendre(c: Caisse): Promise<void>
  charger(): Promise<void>
  choisie(l: string): void
  installer(): Promise<void>
  partirTous(): Promise<void>
}
const PAGES: Record<string, { page: string; titre: string }> = {
  'village.poste': { page: 'preparatifs-poste.html', titre: 'À la poste' },
  'village.place': { page: 'preparatifs-place.html', titre: 'Sur la place' },
}
const CAISSES: Caisse[] = ['vaisselle', 'musique', 'decorations']
const phrase = (c: Carton, mot: string) => `${CARTONS[c].avant} ${mot}${CARTONS[c].apres === '!' ? ' !' : CARTONS[c].apres}`
const cartonFini = (c: Carton) => joue(`carton.${c}`)
/** Ce que la page du lieu montre, d'après le moteur. */
function reglage(): Record<string, unknown> {
  const { decor, lumieres } = FETE()
  if (etat.lieu === 'village.place') return { provisions: decor.provisions, eclats: decor.eclats, miroir: lumieres.includes('miroir'), lucioles: lumieres.includes('lucioles'), chargees: CAISSES.filter((c) => joue(`charger.${c}`)), installe: !['preparatifs'].includes(etape()) }
  if (CARTE) return { cartons: {}, carte: CARTE }
  const aEcrire = joue('le-grand-jour') || etat.enCours?.moment === 'le-grand-jour'
  return {
    envoles: joue('les-cartons-s-envolent'),
    cartons: aEcrire ? Object.fromEntries((Object.keys(CARTONS) as Carton[]).map((c) => [c, { fini: cartonFini(c), phrase: phrase(c, cartonFini(c) ? dictatedWord(H, etat, `carton.${c}`) ?? '____' : '____') }])) : {},
  }
}
let remettreAZero = () => {}
const cadres = new Cadres($('#scene'), VITE ? '&vite' : '', () => remettreAZero())
let scene: ScenePrep | null = null
let lieuMontre = ''
async function montrerLieu(depuis: string | null): Promise<void> {
  const p = PAGES[etat.lieu]
  noir(p.titre, image)
  scene = (await cadres.charger(p.page, p.titre)) as ScenePrep
  lieuMontre = etat.lieu
  await scene.regler(reglage())
  const arrivee = scene.arriver?.(depuis)
  rideau(false)
  await arrivee
}

// ─── L'écran noir, les bulles, le récit, les choix (comme montagne.ts) ───
function noir(titre: string | null, fond: string | null = null): void {
  rideau(true)
  if (fond) attendreLieu($('#carte'), fond)
  else plusAttendre($('#carte'))
  $('.titre').textContent = titre ?? ''
  $('.titre').hidden = !titre
  $('#aller').hidden = true
  $('#recit-noir').textContent = ''
}
function rideau(on: boolean): void { $('#carte').hidden = !on }
const attendre = (s: number) => new Promise<void>((ok) => setTimeout(ok, (VITE ? 0.15 : 1) * s * 1000))
const REGLAGES: Record<string, { pitch: number; rate: number }> = { plume: { pitch: 1.1, rate: 1 }, barnabe: { pitch: 0.6, rate: 0.9 }, margot: { pitch: 1.35, rate: 1.15 }, capitaine: { pitch: 0.65, rate: 0.8 } }
const voix = new Voix({ reglages: REGLAGES, muet: params.has('muet'), permis: (t, ens) => mayBeSpoken(H, t, ens) })
const nomDe = (id: string) => ix.personnages.get(id)?.nom ?? (id === 'plume' ? 'Plume' : id)
let bulles = 0
async function dire(qui: string, texte: string, consigne = false): Promise<void> {
  if (voix.occupee && !(await voix.place())) return
  const moi = ++bulles
  $('#bulle').hidden = false
  $('#qui').textContent = nomDe(qui) + ' : '
  $('#dit').textContent = texte
  noter(`${nomDe(qui)} : ${texte}`)
  if (voix.saute(qui, texte, consigne)) { $('#bulle').hidden = true; return }
  scene?.parle?.(qui)
  await voix.dire(qui, texte, { consigne })
  await attendre(0.3)
  if (moi !== bulles) return
  scene?.parle?.(null)
  $('#bulle').hidden = true
}
/** La voix d'un panneau (écrire, le carnet) : ce qui est dit s'écrit là-bas, pas dans la bulle (elle montrerait le mot). */
const direPanneau = Object.assign(async (qui: string, texte: string) => { noter(`(${nomDe(qui)} dit)`); scene?.parle?.(qui); await voix.dire(qui, texte); scene?.parle?.(null) }, { couper: () => voix.couper() })
const enPhrase = (s: string) => s.charAt(0).toUpperCase() + s.slice(1).replace(/\s*;\s*/g, '. ').replace(/[.!…]?$/, (m) => m || '.')
async function temps(montre: string): Promise<void> {
  noter(`(${montre})`)
  $('#recit').textContent = enPhrase(montre)
  $('#recit').hidden = false
  await (scene?.temps?.(montre) ?? attendre(1.4))
  $('#recit').hidden = true
}
preterOuverture(() => !$('#choix').hidden)
/** Des boutons écrits ; `image` : ce qui se touche dans l'image et vaut la même chose (id touché → option). */
function choisir(options: { id: string; bouton: string }[], image: Record<string, string> = {}): Promise<string> {
  const la = scene, vers = Object.keys(image)
  return new Promise((rendre) => {
    const ok = (id: string) => { signalerAgi(); $('#choix').hidden = true; la?.designer?.([]); la?.surSurvol?.(null); direSurvol(null); if (vers.length) la?.cesser?.(); rendre(image[id] ?? id) }
    if (vers.length) void la!.toucher!(vers).then(ok)
    const boite = $('#choix')
    boite.innerHTML = ''
    boite.classList.toggle('en-bas', true)
    for (const o of options) {
      const b = document.createElement('button')
      b.textContent = o.bouton
      b.dataset.id = o.id
      b.onclick = () => ok(o.id)
      boite.append(b)
      if (vers.length) relier(b, vers.filter((v) => image[v] === o.id), (l) => la?.designer?.(l))
    }
    if (vers.length) la?.surSurvol?.(direSurvol)
    boite.hidden = false
    donnerLaMain()
  })
}

// ─── Le moteur pas à pas ───
/** Joue ce que le moteur déroule, jusqu'à un geste, un choix, un défi, ou plus rien. */
async function derouler(): Promise<void> {
  for (;;) {
    const w = waiting(H, etat, ctx)
    if (!w || w.pas.t === 'choix' || w.pas.t === 'geste' || w.pas.t === 'defi') return
    const p = w.pas, avant = etat.lieu
    if (p.t === 'dit') {
      // Barnabé s'installe sur sa réplique ; les autres dernières paroles se disent pendant que l'enfant a la main.
      const monte = w.moment.id === 'tout-est-charge' && !p.consigne
      const d = dire(p.qui, p.texte, !!p.consigne)
      if (monte) await Promise.all([d, scene!.installer()])
      else if (mainApres(H, etat, ctx)) voix.libre(d)
      else await d
    } else if (p.t === 'temps') {
      if (p.montre.startsWith('Barnabé tourne')) await scene!.regler(reglage())
      await temps(p.montre)
    }
    etat = step(H, etat, ctx)
    if (etat.lieu !== avant) return
  }
}
/** Le geste du moment, une fois fait dans l'image : son issue, et ce qu'elle montre. */
async function rendre(issue: string): Promise<void> {
  const w = waiting(H, etat, ctx)
  if (w?.pas.t !== 'geste') throw new Error(`« ${issue} » : aucun geste n'était attendu`)
  noter(`${w.moment.id} → ${issue}`)
  etat = step(H, etat, ctx, issue)
}
const relance = (r: { qui: string; texte: string } | null) => { const c = r ?? voix.consigne; const d = c ? dire(c.qui, c.texte, c === voix.consigne) : Promise.resolve(); voix.libre(d); return d }
/** Les deux relances d'une attente : la consigne redite, puis ce qu'on peut toucher. */
function relancerIci(attendu: Promise<unknown>, quoi: { qui: string; texte: string } | null): void {
  remettreAZero = relancer(attendu, [() => relance(null), () => relance(quoi)].map((dire, i) => ({ apres: VITE ? 4 : DELAIS[i], dire })), () => !!voix.parle || !$('#bulle').hidden)
}
let attente: 'depart' | 'toucher' | 'choix' | 'mot' | 'carnet' | 'occupe' | 'fin' = 'depart'
let ouvertsIci: string[] = []
async function attendreToucher(ids: string[], quoi: { qui: string; texte: string } | null): Promise<string> {
  ouvertsIci = ids
  attente = 'toucher'
  noter(`ouvert : ${ids.join(', ')}`)
  const t = scene!.toucher!(ids)
  relancerIci(t, quoi)
  const id = await t
  attente = 'occupe'
  noter(`touché : ${id}`)
  return id
}
/** Le choix que le moteur attend, en boutons écrits (et dans l'image). */
async function demander(image: (options: string[]) => Record<string, string> = () => ({})): Promise<string | null> {
  const w = waiting(H, etat, ctx)
  if (w?.pas.t !== 'choix') return null
  const options = w.pas.options.filter((o) => !o.si || evalCondition(H, etat, ctx, o.si)).map((o) => ({ id: o.id, bouton: o.bouton ?? o.id }))
  attente = 'choix'
  const c = choisir(options, image(options.map((o) => o.id)))
  relancerIci(c, null)
  const id = await c
  attente = 'occupe'
  noter(`choisi : ${id}`)
  etat = step(H, etat, ctx, id)
  return id
}

// ─── La poste : le carnet, les cartons ───
async function toucherLeCarnet(): Promise<void> {
  const m = ['preparer-la-fete', 'on-y-va-quand-meme', 'revoir-le-carnet'].find(propose)
  if (!m) return
  jouer(m)
  if (m === 'revoir-le-carnet') {
    attente = 'carnet'
    const c = voix.consigne
    voix.couper()
    await rouvrirLeCarnet(etat, direPanneau, () => voix.couper())
    attente = 'occupe'
    etat = step(H, etat, ctx)
    voix.consigne = c
    if (c) void relance(null)
    return
  }
  await demander()
  await derouler()
}
/** « Pas encore », et il reste l'enquête ou l'horloge : la page rend l'enfant à l'enquête. */
const remise = () => RETOUR && ['a-venir', 'pas-encore'].includes(etape()) && (!etat.faits['mystere.resolu'] || etat.faits['horloge.etat'] === 'arretee')
/** Un carton : le mot est dicté par Barnabé, jamais écrit ; arrêté, le carton reste à compléter. */
async function ecrireLeCarton(c: Carton): Promise<void> {
  const avant = etat, mot = wordToDictate(H, etat, ctx, `carton.${c}`)!
  jouer(`carton.${c}`)
  const { avant: debut, apres } = CARTONS[c]
  attente = 'mot'
  voix.couper()
  const trou = element('span', 'trou', '      ')
  trou.setAttribute('aria-label', 'le mot qui manque')
  const reussi = await ecrireMot({ mot, impose: 'impose' in CARTONS[c].attendu, qui: 'barnabe', dire: direPanneau, titre: [`${debut} `, trou, apres === '!' ? ' !' : apres] })
  attente = 'occupe'
  if (!reussi) { etat = avant; void relance(null); return }
  etat = step(H, etat, ctx)
  await scene!.carton(c, phrase(c, mot))
  await rendre('fini')
  await derouler()
}

// ─── La place : la lumière, les caisses, le départ ───
const DANS_LIMAGE = (options: string[]) => Object.fromEntries(options.filter((o) => ['lentille', 'miroir', 'lucioles'].includes(o)).map((o) => [`lumiere.${o}`, o]))
async function choisirLaLumiere(): Promise<void> {
  jouer('choisir-la-lumiere')
  await derouler()
  const un = (await demander(DANS_LIMAGE)) as LumiereDeLaLanterne
  scene!.choisie(un)
  await derouler()
  if (!propose('une-autre-lumiere')) return
  jouer('une-autre-lumiere')
  await derouler()
  const deux = await demander(DANS_LIMAGE)
  if (deux && deux !== 'une-seule') scene!.choisie(deux)
  await derouler()
}
async function chargerUneCaisse(c: Caisse): Promise<void> {
  const castors = FETE().decor.provisions === 'castors', garde = voix.consigne, dit = POSE_LA[castors ? 'castors' : 'charrette']
  jouer(`charger.${c}`)
  const parole = dire(dit.qui, dit.texte)
  voix.libre(parole)
  await scene!.prendre(c)
  await attendreToucher(['chargement'], castors ? POSE_LA.castors : POSE_LA.charrette)
  await scene!.charger()
  voix.consigne = garde
  await rendre('chargee')
  await derouler()
}
async function partir(): Promise<void> {
  jouer('partir-au-sommet')
  await derouler()
  const w = waiting(H, etat, ctx)
  if (w?.pas.t !== 'choix') return
  attente = 'choix'
  const c = choisir(w.pas.options.map((o) => ({ id: o.id, bouton: o.bouton ?? o.id })), { chargement: 'partir' })
  relancerIci(c, null)
  const id = await c
  attente = 'occupe'
  noter(`choisi : ${id}`)
  if (id === 'partir') { voix.couper(); await scene!.partirTous() }
  etat = step(H, etat, ctx, id)
  // Partis : la suite se passe au sentier, sur sa page.
  if (PAGES[etat.lieu]) await derouler()
}

/** Ce qui se touche maintenant, et la relance qui le dit. */
function ouverts(): { ids: string[]; quoi: { qui: string; texte: string } | null } {
  if (etat.lieu === 'village.poste') {
    const cartons = (Object.keys(CARTONS) as Carton[]).filter((c) => propose(`carton.${c}`)).map((c) => `carton.${c}`)
    const carnet = ['preparer-la-fete', 'on-y-va-quand-meme', 'revoir-le-carnet'].some(propose) ? ['carnet'] : []
    // Dehors seulement quand les invitations sont parties : c'est là que la fête continue.
    const porte = joue('les-cartons-s-envolent') ? ['village.place'] : []
    return { ids: [...cartons, ...carnet, ...porte], quoi: porte.length ? RELANCES.porte : cartons.length ? RELANCES.cartons : RELANCES.carnet }
  }
  if (propose('partir-au-sommet')) return { ids: ['chargement'], quoi: RELANCES.depart }
  const caisses = CAISSES.filter((c) => propose(`charger.${c}`)).map((c) => `caisse.${c}`)
  const lumieres = propose('choisir-la-lumiere') || propose('une-autre-lumiere') ? ['lumieres'] : []
  return { ids: [...caisses, ...lumieres], quoi: !lumieres.length ? RELANCES.caisses : caisses.length ? RELANCES.tout : RELANCES.lumieres }
}
async function journee(): Promise<void> {
  let demande = false
  for (;;) {
    garder(etat)
    if (!PAGES[etat.lieu]) return finir()
    // Tout est chargé : les deux boutons du départ viennent d'eux-mêmes une fois.
    if (!demande && propose('partir-au-sommet')) { demande = true; await partir(); continue }
    const { ids, quoi } = ouverts()
    const t = await attendreToucher(ids, quoi)
    voix.couper()
    if (t === 'carnet') { await toucherLeCarnet(); if (remise()) { attente = 'fin'; return signalerFin({ vers: 'poste' }) } }
    else if (t.startsWith('carton.')) await ecrireLeCarton(t.slice(7) as Carton)
    else if (t.startsWith('caisse.')) await chargerUneCaisse(t.slice(7) as Caisse)
    else if (t === 'lumieres') {
      if (propose('choisir-la-lumiere')) await choisirLaLumiere()
      else { jouer('une-autre-lumiere'); await derouler(); const d = await demander(DANS_LIMAGE); if (d && d !== 'une-seule') scene!.choisie(d); await derouler() }
    } else if (t === 'chargement') await partir()
    else {
      const depuis = etat.lieu
      etat = begin(H, etat, ctx, { type: 'aller', vers: t })
      voix.consigne = null
      await montrerLieu(depuis)
      await derouler()
    }
  }
}
/** La fête est passée : la carte au mur se regarde encore, autant qu'on veut ; puis l'île est à l'enfant. */
async function leMatinDApres(): Promise<void> {
  for (;;) {
    attente = 'choix'
    const c = choisir([{ id: 'revoir', bouton: REVOIR_LA_CARTE }, { id: 'sortir', bouton: ALLER_SUR_L_ILE }], { 'carte-postale': 'revoir', 'village.place': 'sortir' })
    relancerIci(c, null)
    const id = await c
    attente = 'occupe'
    noter(`choisi : ${id}`)
    voix.couper()
    if (id === 'sortir') break
    await scene!.temps!('la carte postale')
  }
  attente = 'fin'
  if (ENCHAINE) { souvenirs.retenir(H, DEPART, etat); return signalerFin({ vers: 'fin' }) }
  noir('L’île est à toi !', image)
  $('#fin').hidden = false
}
function finir(): void {
  attente = 'fin'
  noter('Fin des préparatifs : ' + JSON.stringify({ lumieres: [etat.faits['lanterne.lumiere.1'], etat.faits['lanterne.lumiere.2']], provisions: FETE().decor.provisions }))
  if (ENCHAINE) {
    souvenirs.retenir(H, DEPART, etat)
    return signalerFin()
  }
  noir('À suivre : la montée vers la Grande Lanterne', image)
  $('#fin').hidden = false
}

// ─── Départ ───
noir('La fête de la Grande Lanterne')
$('#recit-noir').textContent = LENDEMAIN ? 'Le lendemain de la fête, à la poste.' : 'Un beau matin, à la poste.'
$('#aller').hidden = false
$('#aller').textContent = params.get('etape') === 'place' ? '▶ Aller sur la place' : '▶ Entrer à la poste'
async function commencer(reprise: Point | null = null): Promise<void> {
  pleinEcran()
  $('#aller').hidden = true
  attente = 'occupe'
  const repris = relireEtat(H, reprise)
  if (repris) { etat = repris; noter(`partie reprise (${etat.lieu})`) }
  await montrerLieu(null)
  await derouler()
  await (LENDEMAIN ? leMatinDApres() : journee())
}
$('#aller').onclick = () => void commencer()
if (ENCHAINE) { $('#aller').hidden = true; void departDonne().then(commencer) }
$('#rejouer').onclick = () => location.reload()
$('#ile').onclick = $('#maison').onclick = () => location.assign(MAISON)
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
const son = new SonDesLieux({ muet: params.has('muet'), parle: () => !!voix.parle, lieu: () => lieuMontre })
let avantT = performance.now()
const boucle = () => { const n = performance.now(), dt = Math.min(0.2, (n - avantT) / 1000); son.image(dt); voix.image(dt * (VITE ? 8 : 1)); avantT = n; requestAnimationFrame(boucle) }
requestAnimationFrame(boucle)
setInterval(() => { const n = performance.now(); if (n - avantT > 150) { voix.image((n - avantT) / 1000 * (VITE ? 8 : 1)); avantT = n } }, 100)
addEventListener('error', (e) => noter('Erreur : ' + e.message))
addEventListener('unhandledrejection', (e) => noter('Erreur : ' + String((e.reason as Error)?.message ?? e.reason)))

// ─── Pour le robot (outils/jouer-preparatifs.cjs) ───
declare global { interface Window { preparatifs: unknown } }
window.preparatifs = {
  etat: () => ({
    attente, lieu: etat.lieu, montre: lieuMontre, etape: etape(), carte: !$('#carte').hidden, ouverts: ouvertsIci, faits: { ...etat.faits }, joues: { ...etat.joues }, textes: { ...etat.textes },
    choix: $('#choix').hidden ? [] : Array.from($('#choix').querySelectorAll('button'), (b) => b.dataset.id), consigne: voix.consigne?.texte ?? null,
    fin: !$('#fin').hidden, erreurs: journal.filter((l) => l.startsWith('Erreur')), journal: journal.slice(-60),
  }),
  scene: () => scene,
  mot: () => { const m = etat.enCours?.moment; return m?.startsWith('carton.') ? wordToDictate(H, etat, ctx, m) : null },
}
