// Le chapitre « L'horloge détraquée », JOUABLE (socle du lot JH1, 24/12) : horloge.html tient le moteur
// (src/adventure/histoire/horloge.ts, lot HM) et montre ses lieux, chacun dans sa page chargée dans un cadre :
//   - la rue de Mirabou, la place de la gare et l'intérieur de la tour : horloge-gare.html (un seul monde) ;
//   - la rive ouest et la berge aux saules : horloge-riviere.html (lot JH2).
// Rien ici ne met en scène : la page du lieu reçoit l'état du moteur (`regler`), un pas « temps » (`temps`), un écrit à lire
// (`lire(défi, texte)`), un geste (`geste(ancre, texte, essai)`, qui rend une issue, une valeur ou un élément : le MOTEUR juge).
// Ce qui se touche est ce que le moteur ouvre ; une chose à toucher porte le nom de l'ancre de son moment. La direction est
// guidée par `butDeLHorloge` : la relance dit la phrase du but, et le chemin va vers son lieu.
// Dans l'adresse : #de=owl|robot|dino|fox|dragon (la partie-type), #moment=apres-midi|soir (arriver trop tard), #depuis=roue
// (l'heure vraie est trouvée), #depuis=tour (Plume rapporte la roue), #muet, #vite
// (robot), #jusque=heure (s'arrêter en entrant dans la tour), #jusque=roue (quand la roue y est rapportée).
import { MOMENTS_HORLOGE, REPERES_HORLOGE, butDeLHorloge } from '../../../src/adventure/histoire/horloge'
import { begin, listActions, step, waiting } from '../../../src/adventure/noyau/actions'
import { evalCondition, indexOf } from '../../../src/adventure/noyau/etat'
import { issueForValue, issueInOrder, type Geste } from '../../../src/adventure/noyau/gestes'
import { textToShow } from '../../../src/adventure/noyau/textes'
import type { Action, Etat } from '../../../src/adventure/noyau/types'
import { Aides } from './aides'
import { selonLeHeros } from './attente'
import plumeGare from './attente/gare.webp'
import sansGare from './attente/mascottes/gare.webp'
import { attendreLeDepart } from './chapitre'
import { direLesChemins } from './chemins-dits'
import { ENCHAINE, garder, relireEtat, signalerFin } from './enchaine'
import { finDeJournee } from './fin-journee'
import { A_SUIVRE } from './fin-journee.textes'
import { ctx, mener, partieDeLaVoie, partieDeLHorloge } from './horloge-partie'
import { etatDeLaRiviere } from './horloge-riviere-etat'
import { AIDE_CADRAN, BOUTONS, GESTES_FAITS } from './horloge.textes'
import { mainApres } from './la-main'
import { H, voieDeLaNuit } from './nuit-partie'
import { $, params, pleinEcran, VERSION } from './page'
import { PageMoteur, VITE, type Bouton, type PageDeLieu } from './page-moteur'
import type { Point } from './reprise'
import { souvenirs } from './souvenirs'
import './sacoche.css'

const [RUE, GARE, TOUR] = ['village.rue-de-mirabou', 'village.gare', 'village.tour-de-l-horloge']
const GARE_PAGE = 'horloge-gare.html', RIVIERE_PAGE = 'horloge-riviere.html'
const imageGare = selonLeHeros(plumeGare, sansGare)
const PAGES: Record<string, PageDeLieu> = {
  [RUE]: { page: GARE_PAGE, titre: 'La rue de Mirabou', image: imageGare },
  [GARE]: { page: GARE_PAGE, titre: 'La gare', image: imageGare },
  [TOUR]: { page: GARE_PAGE, titre: 'La tour de l’horloge', image: imageGare },
  'riviere.rive-ouest': { page: RIVIERE_PAGE, titre: 'Au moulin', image: null },
  'riviere.berge-aux-saules': { page: RIVIERE_PAGE, titre: 'À la berge aux saules', image: null },
}
const VERS_LA_RIVIERE: Bouton[] = [{ id: 'riviere.rive-ouest', bouton: BOUTONS.moulin }, { id: 'riviere.berge-aux-saules', bouton: BOUTONS.berge }]

// ─── Le moteur ───
// Dans l'histoire, la rivière est telle que l'enfant l'a laissée (Augustin ne prête sa roue que si le barrage est fermé).
const DE = params.get('de') ?? (ENCHAINE ? partieDeLaVoie(voieDeLaNuit(params.get('voie'), souvenirs.voie())) : null)
const DEPART = partieDeLHorloge(DE, params.get('moment'), params.get('depuis'))
let etat: Etat = ENCHAINE ? souvenirs.reposer(H, DEPART) : DEPART
const P = await PageMoteur.monter(H, () => etat.moment)
const ix = indexOf(H)
const { noter, dire } = { noter: (s: string) => P.noter(s), dire: P.dire }
const actions = () => listActions(H, etat, ctx)
const joue = (m: string) => (etat.joues[m] ?? 0) > 0
const but = () => butDeLHorloge(H, etat, ctx)
const texteDe = (defi: string) => (textToShow(H, etat, defi, VERSION) ?? textToShow(H, etat, defi, 'P3'))?.texte ?? ''
const DU_CHAPITRE = new Map(MOMENTS_HORLOGE.map((m) => [m.id, m]))
/** Une page qui veut autre chose que l'état du moteur. */
const REGLAGES: Record<string, () => Record<string, unknown>> = { [RIVIERE_PAGE]: () => etatDeLaRiviere(H, etat, ctx) }
/** Ce qu'un lieu doit montrer : tout ce que le moteur sait, la page y prend ce qui la regarde. */
const reglage = (): Record<string, unknown> => REGLAGES[PAGES[etat.lieu]?.page]?.() ?? ({ lieu: etat.lieu, moment: etat.moment, faits: { ...etat.faits }, joues: { ...etat.joues }, sacoche: [...etat.sacoche], textes: Object.fromEntries([...ix.defis.keys()].filter((d) => DEFIS_DU_LIEU.includes(d)).map((d) => [d, texteDe(d)])) })
/** Les écrits que le décor porte (la page les écrit au réglage). */
const DEFIS_DU_LIEU = ['mot-d-hector', 'montre-du-capitaine', 'notice-de-l-horloge', 'catalogue-de-la-gare', 'reponse-d-anatole']

async function montrerLieu(depuis: string | null): Promise<void> {
  const s = await P.charger(PAGES[etat.lieu])
  s.preterVoix?.((qui, texte, consigne) => P.direLibre(qui, texte, consigne))
  await s.regler(reglage())
  P.lieu = etat.lieu
  const la = s.arriver?.(depuis)
  P.lever()
  await la
}
/** Après un pas : le moteur a pu changer de lieu, de moment, ou de quoi montrer. */
async function apres(avant: string): Promise<void> {
  if (etat.lieu !== avant) {
    P.voix.consigne = null
    if (PAGES[etat.lieu]) await montrerLieu(avant)
  } else await P.scene?.regler(reglage())
}

// ─── Le moteur pas à pas ───
/** Ce que rend la page (une issue, une valeur réglée, l'élément d'un ordre) devient l'issue du moteur. */
function juger(g: Geste, rendu: string): string {
  const attendu = g.defi ? ix.defis.get(g.defi)?.attendu : undefined
  if (attendu?.type === 'heure') return issueForValue(H, g, rendu)
  if (attendu?.type === 'ordre' && g.rang) return issueInOrder(H, etat, g, rendu)
  if (attendu?.type === 'nombre') return g.issues.find((o) => !!o.aide === (Number(rendu) !== attendu.valeur))!.id
  if (!g.issues.some((o) => o.id === rendu)) throw new Error(`« ${g.sur} » a rendu « ${rendu} »`)
  return rendu
}
/** Les gestes qui demandent ce que dit la notice : un bouton relit celle que Plume a recopiée. */
const NOTICE_UTILE = ['roues-en-bois', 'colis-du-train', 'mecanisme']
function relireLaNotice(oui: boolean): void {
  const s = $('#sacoche')
  s.replaceChildren()
  s.hidden = !oui || !etat.sacoche.includes('notice-recopiee')
  document.documentElement.style.setProperty('--sacoche', s.hidden ? '0px' : '190px')
  if (s.hidden) return
  const b = document.createElement('button')
  b.id = 'relire-notice'
  b.className = 'enveloppe'
  b.style.fontFamily = 'Andika, sans-serif'
  b.textContent = BOUTONS.notice
  b.onclick = async () => { s.hidden = true; await P.scene?.lire?.('notice-recopiee', texteDe('notice-de-l-horloge')); s.hidden = !NOTICE_UTILE.includes(enCours) }
  s.append(b)
}
const aides = new Aides()
/** L'écrit se rouvre, avec « Lire avec Plume ». Devant des étiquettes (qu'on lit dans l'image), c'est la notice recopiée. */
async function relireEnsemble(g: Geste): Promise<void> {
  attente = 'lecture'
  if (NOTICE_UTILE.includes(g.sur) && etat.sacoche.includes('notice-recopiee')) await P.scene?.lire?.('notice-recopiee', texteDe('notice-de-l-horloge'))
  else await P.scene?.lire?.(g.defi!, texteDe(g.defi!))
  attente = 'occupe'
}
/** Ce que l'enfant est en train de faire (pour le robot). */
let enCours = ''
async function geste(g: Geste): Promise<void> {
  const heure = !!g.defi && ix.defis.get(g.defi)?.attendu.type === 'heure'
  for (let essai = 1; ; essai++) {
    attente = 'geste'
    enCours = g.sur
    const attendu = P.scene!.geste!(g.sur, g.defi ? texteDe(g.defi) : undefined, essai)
    P.relancer(attendu, [redire, redire])
    relireLaNotice(NOTICE_UTILE.includes(g.sur))
    const rendu = await attendu
    relireLaNotice(false)
    attente = 'occupe'
    enCours = ''
    const id = juger(g, rendu), o = g.issues.find((x) => x.id === id)!
    noter(`${g.sur} : ${rendu} → « ${id} »`)
    const avant = etat.lieu
    etat = step(H, etat, ctx, id)
    if (o.montre) {
      // Un geste de la notice dit ce qu'il fait ; tourner la manivelle demande de garder le doigt : on le redit s'il le faut.
      const joue = temps((!o.aide && GESTES_FAITS[rendu]) || o.montre)
      if (GESTES_FAITS[rendu]) P.relancer(joue, [redire, redire])
      await joue
    }
    if (!o.aide) { if (g.defi) aides.reussi(g.defi); if (o.dit) await dire(o.dit.qui, o.dit.texte) }
    else if (o.dit) {
      // Les aiguilles ne sont pas sur une heure pile : c'est le cadran qui gêne, pas le mot d'Hector (une aide à la fois).
      const a = heure && !rendu.endsWith(':00') ? { ...AIDE_CADRAN, relire: false } : g.defi ? aides.erreur(g.defi, o.dit) : { ...o.dit, relire: false }
      await dire(a.qui, a.texte, true)
      if (a.relire) await relireEnsemble(g)
    }
    await apres(avant)
    if (!o.aide || waiting(H, etat, ctx)?.pas !== g) return
  }
}
const temps = (montre: string) => P.raconter(montre, () => P.scene?.temps?.(montre) ?? P.attendre(1.6))
/** Le choix écrit que le moteur attend. */
async function choix(options: { id: string; bouton?: string; si?: unknown }[]): Promise<void> {
  attente = 'choix'
  const attendu = P.choisir(options.map((o) => ({ id: o.id, bouton: o.bouton ?? o.id })))
  P.relancer(attendu, [redire, redire])
  const id = await attendu, avant = etat.lieu, jour = etat.jour
  attente = 'occupe'
  noter(`Plume choisit : ${id}`)
  etat = step(H, etat, ctx, id)
  if (etat.jour !== jour) await nouveauMatin()
  await apres(avant)
}
/** Joue ce que le moteur déroule, jusqu'à ce qu'il n'attende plus rien. */
async function derouler(): Promise<void> {
  for (let w = waiting(H, etat, ctx); w; w = waiting(H, etat, ctx)) {
    const p = w.pas, avant = etat.lieu
    if (p.t === 'geste') { await geste(p); continue }
    if (p.t === 'choix') { await choix(p.options.filter((o) => !o.si || evalCondition(H, etat, ctx, o.si))); continue }
    if (p.t === 'dit') { if (mainApres(H, etat, ctx)) void P.direLibre(p.qui, p.texte, !!p.consigne); else await dire(p.qui, p.texte, !!p.consigne) }
    else if (p.t === 'temps') await temps(p.montre)
    else if (p.t === 'defi') { attente = 'lecture'; noter(`(défi) ${p.defi}`); await P.scene?.lire?.(p.defi, texteDe(p.defi)); attente = 'occupe' }
    etat = step(H, etat, ctx)
    await apres(avant)
  }
}

// ─── Où aller, et quand ───
/** Va jusqu'à un lieu ; ceux que l'on traverse ne se montrent pas (de la gare au moulin). */
async function aller(vers: string): Promise<void> {
  const avant = etat.lieu
  if (actions().some((a) => a.type === 'aller' && a.vers === vers)) etat = begin(H, etat, ctx, { type: 'aller', vers })
  else etat = mener(etat, vers)
  await apres(avant)
}
/** Les lieux de la rivière où il y a quelque chose à faire pour l'horloge. */
const aLaRiviere = () => VERS_LA_RIVIERE.filter((b) => MOMENTS_HORLOGE.some((m) => m.lieu === b.id && !joue(m.id) && evalCondition(H, etat, ctx, m.si ?? { tous: [] })))
const jouer = (moment: string) => begin(H, etat, ctx, { type: 'jouer', moment, branches: [] })
/** Les moments du chapitre qu'on ouvre ici en touchant leur ancre. */
const moments = (): Record<string, string> => Object.fromEntries(actions().flatMap((a) => { const m = a.type === 'jouer' ? DU_CHAPITRE.get(a.moment) : null; return m?.ancre ? [[m.ancre, m.id]] : [] }))
function sorties(): string[] {
  if (etat.lieu.startsWith('riviere.')) return [GARE, ...aLaRiviere().flatMap((b) => (b.id === etat.lieu ? [] : [b.id]))]
  return [...actions().flatMap((a) => (a.type === 'aller' && PAGES[a.vers] && a.vers !== RUE ? [a.vers] : [])), ...(etat.lieu === GARE && aLaRiviere().length ? [RUE] : [])]
}
/** Rien à faire ici avant l'heure : le bouton écrit qui fait passer le temps. */
function passerLeTemps(): { action: Action; bouton: string } | null {
  const b = but()
  if (!b || b.vers !== etat.lieu || Object.keys(moments()).length) return null
  const a = actions().find((x) => x.type === 'attendre')
  if (!a || a.type !== 'attendre') return { action: { type: 'dormir' }, bouton: BOUTONS.dormir }
  return { action: a, bouton: REPERES_HORLOGE.find((r) => r.id === a.jusqua || (b.id === 'les-colis' && r.moment === a.jusqua))?.bouton ?? (a.jusqua === 'apres-midi' ? BOUTONS.apresMidi : BOUTONS.dormir) }
}
async function nouveauMatin(): Promise<void> {
  P.noir('Le lendemain matin', imageGare)
  await P.attendre(1.6)
  await P.scene?.regler(reglage())
  P.lever()
}
/** Redire quoi faire : la dernière consigne ; sinon le but du chapitre. */
async function redire(): Promise<void> {
  const c = P.voix.consigne ?? but()?.dit
  if (c) await P.direLibre(c.qui, c.texte, true)
}

let attente: 'depart' | 'toucher' | 'geste' | 'choix' | 'lecture' | 'occupe' | 'fin' = 'depart'
let ouverts: string[] = []
async function toucher(ids: string[]): Promise<string> {
  ouverts = ids
  attente = 'toucher'
  noter(`ouvert : ${ids.join(', ')}`)
  const la = P.scene!, temps = passerLeTemps()
  const image = la.toucher!(ids)
  const attendu = temps ? P.choisir([{ id: 'le-temps', bouton: temps.bouton }], image) : image
  const aLaMain = () => attente === 'toucher' && ouverts === ids && !!(la.etat?.() as { pret?: boolean } | undefined)?.pret
  const chemins = () => direLesChemins({ lieu: etat.lieu, ouverts: () => (aLaMain() ? ids : []), parler: (v) => la.parlerChemin?.(v), dire }, true)
  P.relancer(attendu, [redire, chemins], () => !aLaMain())
  const id = await attendu
  attente = 'occupe'
  noter(`touché : ${id}`)
  return id
}

/** La fin du chapitre : la réponse d'Anatole (le pain doré, si la fête est passée). */
const fini = () => (params.get('jusque') === 'roue' && joue('la-roue-dans-la-tour')) || (params.get('jusque') === 'heure' && joue('dans-la-tour')) || joue('la-reponse-d-anatole') || (joue('mirabou-a-l-heure') && !!etat.faits['fete.faite'])
/** Le même tableau continue : la montre choisie, on passe au cadran d'à côté sans revenir sur la place. */
const ENCHAINER: Record<string, string> = { 'les-deux-montres': 'l-heure-vraie' }
async function journee(): Promise<void> {
  for (;;) {
    await derouler()
    const suite = Object.keys(ENCHAINER).find((m) => joue(m) && !joue(ENCHAINER[m]))
    if (suite && Object.values(moments()).includes(ENCHAINER[suite])) { etat = jouer(ENCHAINER[suite]); continue }
    const ici = moments(), faits = Number(etat.faits['horloge.remontage'] ?? 0)
    // Un geste de la notice est fait : on reste devant le mécanisme pour le suivant.
    if (faits > 0 && ici.mecanisme) { garder(etat); etat = jouer(ici.mecanisme); continue }
    garder(etat)
    if (fini()) return finir()
    // Le train de 4 heures entre en gare tout seul, sous les yeux de l'enfant.
    if (ici['colis-du-train']) { etat = jouer(ici['colis-du-train']); continue }
    const id = await toucher([...Object.keys(ici), ...sorties()])
    const avant = etat.lieu
    if (id === 'le-temps') {
      const jour = etat.jour
      etat = begin(H, etat, ctx, passerLeTemps()!.action)
      if (etat.jour !== jour) await nouveauMatin()
      else if (etat.lieu === TOUR) { P.noir('L’après-midi', imageGare); await P.attendre(1.4); P.lever() }       // Dans la tour, on ne voit pas le jour passer.
      await apres(avant)
    } else if (ici[id]) etat = jouer(ici[id])
    else if (id === RUE) { const l = aLaRiviere(); await aller(l.length > 1 ? await P.choisir(l) : l[0].id) }
    else await aller(id)
  }
}
async function finir(): Promise<void> {
  attente = 'fin'
  // Le chapitre est allé au bout (pas un essai arrêté avant) : la récompense de la journée.
  if (!params.has('jusque')) await finDeJournee({ jour: 'horloge', etat, dire: (q, t) => P.voix.dire(q, t), vite: VITE, muet: params.has('muet') })
  if (ENCHAINE) {
    souvenirs.retenir(H, DEPART, etat)
    return signalerFin({ horloge: String(etat.faits['horloge.etat']) })
  }
  await P.attendre(1.2)
  P.noir(A_SUIVRE, imageGare)
  $('#fin').hidden = false
}

// ─── Départ : Plume arrive par la rue de Mirabou ───
P.noir('L’horloge détraquée', imageGare)
$('#recit-noir').textContent = 'Un matin, à Mirabou. À la gare, on entend crier.'
$('#aller').hidden = false
$('#aller').textContent = '▶ Aller à la gare'
async function commencer(reprise: Point | null = null): Promise<void> {
  pleinEcran()
  $('#aller').hidden = true
  attente = 'occupe'
  const repris = relireEtat(H, reprise)
  if (repris) { etat = repris; noter(`partie reprise (${etat.lieu}, ${etat.moment})`); await montrerLieu(null) }
  else if (etat.lieu === GARE) await montrerLieu(null)
  else await aller(GARE)
  await journee()
}
attendreLeDepart(commencer)
$('#rejoue-consigne').onclick = () => { const c = P.voix.consigne ?? but()?.dit; if (c) void P.voix.dire(c.qui, c.texte) }

// ─── Pour le robot (outils/jouer-horloge.cjs) ───
declare global { interface Window { horloge: unknown } }
window.horloge = {
  etat: () => ({
    attente, lieu: etat.lieu, jour: etat.jour, moment: etat.moment, page: P.page, carte: !$('#carte').hidden, ouverts, but: but()?.id ?? null, vers: but()?.vers ?? null, geste: enCours, facon: etat.faits['horloge.facon'], roue: etat.faits['horloge.roue'],
    choix: $('#choix').hidden ? [] : Array.from($('#choix').querySelectorAll('button'), (b) => b.dataset.id),
    joues: { ...etat.joues }, vraie: etat.faits['heure.vraie'], fin: !$('#fin').hidden, bulle: $('#bulle').hidden ? '' : $('#dit').textContent,
    erreurs: P.journal.filter((l) => l.startsWith('Erreur')), journal: P.journal.slice(-60),
  }),
  scene: () => P.scene,
}
