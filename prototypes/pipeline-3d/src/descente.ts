// Sous la poste, JOUABLE (chapitre « Qui écrit en violet ? », tableaux 8 et 9, lot JE4, 24/12) : descente.html tient le moteur
// (src/adventure/histoire/mystere.ts) et enchaîne les lieux, chacun dans sa page chargée dans un cadre (src/pilote.ts) :
//   - la poste, le trou ouvert (descente-poste.html) : on saute dedans ; au retour, Barnabé, puis Margot et son bouton ;
//   - le tunnel, le terrier de Mamie Bérénice, la galerie derrière la vieille porte (descente-souterrain.html).
// Deux variantes : la page des gardiens déjà lue (« Tu cherches un nouveau gardien ! ») ou pas (Mamie le raconte).
// La direction est toujours dite : le but du lieu (BUTS_MYSTERE) une fois, puis en relance.
// Dans l'adresse : #pourquoi=0|1 (la page des gardiens lue), #berenice=0|1 (Mamie a guidé Plume dans les grottes), #poeme=0|1 (le
// poème bleu trouvé), #version=P1|P3|P5, #muet, #vite (robot). Enchaînée, la page lit ces choix dans le souvenir de la partie.
import { direLesChemins } from './chemins-dits'
import { mainApres } from './la-main'
import { SonDesLieux } from './ambiance-lieux'
import andika from '../../../node_modules/@fontsource/andika/files/andika-latin-400-normal.woff2?inline'
import { begin, listActions, step, waiting } from '../../../src/adventure/noyau/actions'
import { evalCondition, indexOf } from '../../../src/adventure/noyau/etat'
import { textToShow } from '../../../src/adventure/noyau/textes'
import type { Etat } from '../../../src/adventure/noyau/types'
import { mayBeSpoken } from '../../../src/adventure/noyau/voix'
import { BUTS_MYSTERE } from '../../../src/adventure/histoire/mystere'
import { TABLEAU } from '../../../src/adventure/histoire/montagne'
import { attendreLieu, plusAttendre, selonLeHeros } from './attente'
import plumePoste from './attente/poste-matin.webp'
import sansPoste from './attente/mascottes/poste-matin.webp'
import imageSouterrain from './attente/souterrain.webp'
import { depart as departDonne, ENCHAINE, garder, relireEtat, signalerFin } from './enchaine'
import { souvenirs } from './souvenirs'
import type { Point } from './reprise'
import { partieDuMystere } from './mystere-partie'
import { ctx, H, voieDeLaNuit } from './nuit-partie'
import { Cadres, quand, type Scene } from './pilote'
import { DELAIS, relancer } from './relance'
import { donnerLaMain, preterOuverture, signalerAgi } from './passer'
import { octets } from './rendu'
import { Voix } from './voix'
import './jouer.css'
import './nuit.css'

const imagePoste = selonLeHeros(plumePoste, sansPoste)
const $ = <T extends HTMLElement>(s: string) => document.querySelector<T>(s)!
const params = new URLSearchParams(location.hash.slice(1))
const VITE = params.has('vite')
const MAISON = params.get('maison') ?? 'index.html'
const VERSION = (['P1', 'P3', 'P5'] as const).find((v) => v === params.get('version')) ?? 'P1'
const police = new FontFace('Andika', octets(andika))
await police.load()
;(document.fonts as unknown as { add(f: FontFace): void }).add(police)
const ix = indexOf(H)
const POSTE = 'village.poste', TUNNEL = 'village.sous-la-poste', TERRIER = 'grottes.terrier', GALERIE = 'grottes.galerie'

// ─── Le moteur : Bérénice est nommée, le trou est ouvert ──────────────────────────────────────────────
/** L'adresse d'abord, puis le souvenir de la partie ; un essai tout seul joue la version complète. */
const choix = (nom: string, souvenir: () => boolean) => (params.has(nom) ? params.get(nom) !== '0' : ENCHAINE ? souvenir() : true)
const sus = () => souvenirs.indices().sus
const REGLE = 'indice.regle-des-gardiens'
const PARTIE = {
  poeme: choix('poeme', () => sus().includes('indice.poeme-bleu')),
  berenice: choix('berenice', () => souvenirs.mamieAGuide()),
  pourquoi: choix('pourquoi', () => sus().includes(REGLE)),
}
function fabriquer(): Etat {
  const bilan = (l: 'alpage' | 'observatoire') => (ENCHAINE && souvenirs.bilan(l) === 'abime' ? 'abime' : 'protege')
  const e = partieDuMystere({ voie: voieDeLaNuit(params.get('voie'), ENCHAINE ? souvenirs.voie() : null), alpage: bilan('alpage'), observatoire: bilan('observatoire'), pomme: true, poeme: PARTIE.poeme }, 'descente')
  // Ce que ce tableau raconte n'est pas encore arrivé, même si on le rejoue ; ce qui l'ouvre est fait.
  const ici = Object.fromEntries(['mystere.resolu', 'passage.terrier', 'secret.barnabe', 'secret.garde', 'trappe.ouverte', 'mystere.devine'].map((f) => [f, e.faits[f]]))
  const r = ENCHAINE ? souvenirs.reposer(H, e) : e
  return {
    ...r,
    faits: { ...r.faits, ...ici, 'mamie.a-guide-plume': PARTIE.berenice, ...(PARTIE.pourquoi ? {} : { 'enquete.pose.regle-des-gardiens': false }) },
    sait: r.sait.filter((s) => s !== 'indice.derniere-gardienne' && s !== 'indice.encre-de-mure' && (PARTIE.pourquoi || s !== REGLE)),
  }
}
let etat: Etat = fabriquer()
const DEPART = etat
const journal: string[] = []
const noter = (s: string) => { journal.push(s); $('#journal').textContent = journal.slice(-14).join('\n') }
noter(`Partie : ${JSON.stringify(PARTIE)}`)
const actions = () => listActions(H, etat, ctx)
const propose = (m: string) => actions().some((a) => a.type === 'jouer' && a.moment === m)
const joue = (m: string) => (etat.joues[m] ?? 0) > 0
const resolu = () => etat.faits['mystere.resolu'] === true
function jouer(m: string): void {
  const a = actions().find((x) => x.type === 'jouer' && x.moment === m)
  if (!a) throw new Error(`Le moteur ne propose pas « ${m} »`)
  etat = begin(H, etat, ctx, a)
}
const texteDe = (defi: string) => (textToShow(H, etat, defi, VERSION) ?? textToShow(H, etat, defi, 'P3'))?.texte ?? ''

// ─── Les lieux ────────────────────────────────────────────────────────────────────────────────────────
const SOUTERRAIN = 'descente-souterrain.html'
const PAGES: Record<string, { page: string; titre: string; image: string }> = {
  [POSTE]: { page: 'descente-poste.html', titre: 'À la poste', image: imagePoste },
  [TUNNEL]: { page: SOUTERRAIN, titre: 'Sous la poste', image: imageSouterrain },
  [TERRIER]: { page: SOUTERRAIN, titre: 'Sous la poste', image: imageSouterrain },
  [GALERIE]: { page: SOUTERRAIN, titre: 'Sous la poste', image: imageSouterrain },
}
/** Ce que l'enfant a rapporté de là-haut, encore au tableau. */
const PAPIERS = [
  { id: 'lettre_violette_2', indice: 'indice.porte-fermee', ecriture: 'imprimerie', texte: () => texteDe('lettre-violette-2') },
  { id: 'poeme', indice: 'indice.poeme-bleu', ecriture: 'imprimerie', texte: () => texteDe('poeme-bleu') },
  { id: 'mot', indice: 'indice.lettres-attachees', ecriture: 'attachee', texte: () => texteDe('mot-de-gisele') },
  { id: 'carte.1', indice: 'indice.berenice-etoiles', ecriture: 'imprimerie', texte: () => `${TABLEAU['indice.berenice-etoiles'].nom.split(' : ')[1]}.` },
]
function reglage(lieu: string): Record<string, unknown> {
  if (lieu === POSTE) return { papiers: PAPIERS.filter((p) => etat.sait.includes(p.indice)).map((p) => ({ id: p.id, texte: p.texte(), ecriture: p.ecriture })) }
  return { lieu, resolu: resolu(), brouillon: texteDe('brouillon-de-mamie'), sens: resolu() ? 'poste' : 'terrier' }
}
let remettreAZero = () => {}
const cadres = new Cadres($('#scene'), VITE ? '&vite' : '', () => remettreAZero())
let scene: Scene | null = null
let pageCourante = ''
let lieuMontre = ''
async function montrerLieu(lieu: string, depuis: string | null): Promise<void> {
  const p = PAGES[lieu]
  if (p.page !== pageCourante) {
    noir(p.titre, p.image)
    pageCourante = p.page
    scene = await cadres.charger(p.page, p.titre)
    scene.lireAvec?.((t) => void voix.dire('plume', t, { lireEnsemble: true }))
  }
  lieuMontre = lieu
  await scene!.regler({ ...reglage(lieu), ...(lieu === TUNNEL && depuis ? { sens: depuis === TERRIER ? 'poste' : 'terrier' } : {}) })
  const arrivee = scene!.arriver?.(depuis) ?? Promise.resolve()
  rideau(false)
  await arrivee
}

// ─── L'écran noir, les bulles, le récit, le bouton ────────────────────────────────────────────────────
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
let attente: 'depart' | 'toucher' | 'choix' | 'occupe' | 'fin' = 'depart'
const voix = new Voix({
  reglages: { plume: { pitch: 1.1, rate: 1 }, barnabe: { pitch: 0.6, rate: 0.9 }, margot: { pitch: 1.35, rate: 1.15 }, 'mamie-berenice': { pitch: 0.85, rate: 0.85 } },
  muet: params.has('muet'), permis: (t, ens) => mayBeSpoken(H, t, ens),
})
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
const phrase = (s: string) => s.charAt(0).toUpperCase() + s.slice(1).replace(/\s*;\s*(\S)/g, (_, c: string) => '. ' + c.toUpperCase()).replace(/[.!…]?$/, (m) => m || '.')
async function temps(montre: string): Promise<void> {
  noter(`(${montre})`)
  $('#recit').textContent = phrase(montre)
  $('#recit').hidden = false
  await (scene?.temps?.(montre) ?? attendre(1.6))
  $('#recit').hidden = true
}
preterOuverture(() => !$('#choix').hidden)
function choisir(options: { id: string; bouton: string }[]): Promise<string> {
  return new Promise((rendre) => {
    const boite = $('#choix')
    boite.innerHTML = ''
    boite.classList.add('en-bas')
    for (const o of options) {
      const b = document.createElement('button')
      b.textContent = o.bouton
      b.dataset.id = o.id
      b.onclick = () => { signalerAgi(); boite.hidden = true; rendre(o.id) }
      boite.append(b)
    }
    boite.hidden = false
    donnerLaMain()
  })
}

// ─── Le moteur pas à pas ──────────────────────────────────────────────────────────────────────────────
/** Les étapes du but déjà dites (la même d'un lieu à l'autre ne se dit qu'une fois ; une consigne qui vient d'être dite en tient lieu). */
const dites = new Set<string>()
let consigneDite = false
async function derouler(): Promise<void> {
  for (;;) {
    const w = waiting(H, etat, ctx)
    if (!w || w.pas.t === 'choix') return
    const p = w.pas, avant = etat.lieu
    if (p.t === 'dit') {
      if (p.consigne) consigneDite = true
      const d = dire(p.qui, p.texte, !!p.consigne)
      // Margot demande : le bouton est déjà là, l'enfant n'attend pas la fin de sa phrase.
      if (mainApres(H, etat, ctx) || w.moment.id === 'margot-veut-savoir') voix.libre(d)
      else await d
    } else if (p.t === 'temps') await temps(p.montre)
    else if (p.t === 'defi') { noter(`(défi) ${p.defi}`); await scene?.lire?.(p.defi, texteDe(p.defi)) }
    if (p.t === 'geste') {
      const o = p.issues.find((x) => !x.aide)!
      etat = step(H, etat, ctx, o.id)
      if (o.montre) await temps(o.montre)
    } else etat = step(H, etat, ctx)
    if (etat.lieu !== avant) await montrerLieu(etat.lieu, avant)
    else if (p.t === 'effets') await scene?.regler(reglage(etat.lieu))
  }
}
const butIci = () => BUTS_MYSTERE.find((b) => b.lieu === etat.lieu && (!b.vers || PAGES[b.vers]) && evalCondition(H, etat, ctx, b.si)) ?? null
function relancerIci(attendu: Promise<unknown>, occupe: () => boolean, dires: (() => Promise<void>)[]): void {
  remettreAZero = relancer(attendu, dires.map((dire, i) => ({ apres: VITE ? 4 : DELAIS[i], dire })), () => !!voix.parle || !$('#bulle').hidden || occupe())
}
const etapeDe = (b: (typeof BUTS_MYSTERE)[number]) => b.etape ?? b.dit.texte
const direLeBut = (): Promise<void> => { const b = butIci(); if (!b) return Promise.resolve(); dites.add(etapeDe(b)); const d = dire(b.dit.qui, b.dit.texte, true); voix.libre(d); return d }

/** Ce qui se touche ici : l'id de la page du lieu, et le moment que cela ouvre. */
const CHOSE: Record<string, string> = { 'le-brouillon': 'feuilles', 'revoir-mamie': 'fauteuil' }
function ouverts(): { ids: string[]; moments: Record<string, string> } {
  const moments: Record<string, string> = {}, ids: string[] = []
  for (const a of actions()) {
    if (a.type === 'jouer' && CHOSE[a.moment]) moments[CHOSE[a.moment]] = a.moment
    // D'ici, on ne sort pas du tableau (la place, l'entrée des grottes : à la réunion du chapitre).
    if (a.type === 'aller' && PAGES[a.vers]) ids.push(a.vers)
  }
  // La feuille d'abord : on ne repart pas sans l'avoir lue.
  if (moments.feuilles) return { ids: ['feuilles'], moments }
  return { ids: [...ids, ...Object.keys(moments)], moments }
}
let ouvertsIci: string[] = []
async function attendreToucher(ids: string[]): Promise<string> {
  ouvertsIci = ids
  attente = 'toucher'
  noter(`ouvert : ${ids.join(', ')}`)
  const la = scene!, touche = la.toucher!(ids)
  const pret = () => (la.etat?.() as { pret?: boolean } | undefined)?.pret === true
  const aLaMain = () => attente === 'toucher' && ouvertsIci === ids && pret()
  const chemins = (relance: boolean) => direLesChemins({ lieu: etat.lieu, ouverts: () => (aLaMain() ? ids : []), parler: (v) => la.parlerChemin?.(v), dire: (q, t) => dire(q, t) }, relance)
  const b = butIci()
  if (consigneDite) { if (b) dites.add(etapeDe(b)); consigneDite = false }
  const aDire = b && !dites.has(etapeDe(b))
  // Dans le tunnel il n'y a qu'un sens à la fois : rien à choisir, rien à énumérer.
  void quand(() => aLaMain() || attente !== 'toucher' || ouvertsIci !== ids).then(async () => { if (aLaMain() && aDire) await direLeBut(); if (etat.lieu !== TUNNEL) await chemins(false) })
  relancerIci(touche, () => !aLaMain(), [() => (butIci() ? direLeBut() : chemins(true)), () => (etat.lieu === TUNNEL && butIci() ? direLeBut() : chemins(true))])
  try { return await touche } finally { attente = 'occupe' }
}
/** Le bouton que le moteur attend. */
async function demander(): Promise<void> {
  const w = waiting(H, etat, ctx)
  if (w?.pas.t !== 'choix') return
  attente = 'choix'
  const choix = choisir(w.pas.options.filter((o) => !o.si || evalCondition(H, etat, ctx, o.si)).map((o) => ({ id: o.id, bouton: o.bouton ?? o.id })))
  relancerIci(choix, () => false, [direLeBut, direLeBut])
  const id = await choix
  attente = 'occupe'
  noter(`Plume choisit : ${id}`)
  etat = step(H, etat, ctx, id)
}
/** Le secret est gardé, Barnabé a montré le poème (s'il y est encore) : le tableau est fini. */
const fini = () => joue('c-est-un-secret') && !etat.enCours && !propose('et-celui-la')

async function jouerLeTableau(): Promise<void> {
  for (;;) {
    await derouler()
    if (waiting(H, etat, ctx)?.pas.t === 'choix') { await demander(); continue }
    garder(etat)
    if (fini()) return finir()
    if (propose('c-est-un-secret')) { jouer('c-est-un-secret'); continue }
    const { ids, moments } = ouverts()
    const t = await attendreToucher(ids)
    noter(`touché : ${t}`)
    if (moments[t]) { jouer(moments[t]); continue }
    const avant = etat.lieu
    etat = begin(H, etat, ctx, { type: 'aller', vers: t })
    voix.consigne = null
    await montrerLieu(etat.lieu, avant)
  }
}
async function finir(): Promise<void> {
  attente = 'fin'
  if (ENCHAINE) { souvenirs.retenir(H, DEPART, etat); return signalerFin({}) }
  await attendre(1)
  noir('À suivre…', imagePoste)
  $('.patience')?.setAttribute('hidden', '')
  $('#fin').hidden = false
}

// ─── Départ ───────────────────────────────────────────────────────────────────────────────────────────
noir('Sous la poste', imagePoste)
$('.patience')?.setAttribute('hidden', '')
$('#recit-noir').textContent = 'La planche est ouverte. Une lettre a dit : « Viens me voir. »'
$('#aller').hidden = false
$('#aller').textContent = '▶ Descendre'
async function commencer(reprise: Point | null = null): Promise<void> {
  pleinEcran()
  $('#aller').hidden = true
  attente = 'occupe'
  const repris = relireEtat(H, reprise)
  if (repris) { etat = repris; noter(`partie reprise (${etat.lieu})`) }
  await montrerLieu(PAGES[etat.lieu] ? etat.lieu : POSTE, null)
  await jouerLeTableau()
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
$('#rejoue-consigne').onclick = () => { const c = voix.consigne ?? butIci()?.dit; if (c) void voix.dire(c.qui, c.texte) }
const son = new SonDesLieux({ muet: params.has('muet'), parle: () => !!voix.parle, lieu: () => ($('#carte').hidden ? lieuMontre : '') })
let avantT = performance.now()
const boucle = () => { const n = performance.now(); son.image(Math.min(0.2, (n - avantT) / 1000)); voix.image(Math.min(0.2, (n - avantT) / 1000) * (VITE ? 8 : 1)); avantT = n; requestAnimationFrame(boucle) }
requestAnimationFrame(boucle)
setInterval(() => { const n = performance.now(); if (n - avantT > 150) { voix.image((n - avantT) / 1000 * (VITE ? 8 : 1)); avantT = n } }, 100)
addEventListener('error', (e) => noter('Erreur : ' + e.message))
addEventListener('unhandledrejection', (e) => noter('Erreur : ' + String((e.reason as Error)?.message ?? e.reason)))

// ─── Pour le robot (outils/jouer-descente.cjs) ────────────────────────────────────────────────────────
declare global { interface Window { descente: unknown } }
window.descente = {
  etat: () => ({
    attente, lieu: etat.lieu, montre: lieuMontre, page: pageCourante, carte: !$('#carte').hidden, ouverts: ouvertsIci, partie: PARTIE,
    choix: $('#choix').hidden ? [] : Array.from($('#choix').querySelectorAll('button'), (b) => b.dataset.id),
    joues: { ...etat.joues }, sait: [...etat.sait], faits: Object.fromEntries(['mystere.resolu', 'passage.terrier', 'secret.barnabe', 'secret.garde'].map((f) => [f, etat.faits[f]])),
    fin: !$('#fin').hidden, erreurs: journal.filter((l) => l.startsWith('Erreur')), journal: [...journal],
  }),
  scene: () => scene,
}
