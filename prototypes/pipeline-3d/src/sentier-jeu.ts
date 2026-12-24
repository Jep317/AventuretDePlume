// La montée au sommet, JOUABLE (lot JF2, tableau 4 de la fête, 24/12), branchée sur le moteur (src/adventure/histoire/fete.ts,
// les moments du lieu montagne.sentier). Le décor est celui du lot FD2 (sentier-monde.ts), le cortège src/cortege.ts.
//   - au pied du sentier : le brouillard, l'enveloppe violette sur une pierre ; Plume la ramasse : elle se relira par son bouton ;
//   - qui marche devant : trois boutons écrits (ou toucher Margot, Gisèle) ;
//   - trois carrefours : on lit la lettre de près (attachée), puis on touche la planche (imprimerie) ; RIEN ne la désigne.
//     Une planche fausse : on fait quelques pas, le brouillard cache tout, on revient, on relit. La bonne : le brouillard
//     se lève, on voit le cortège passer (les sapins, le pont, la cloche), et l'on arrive au carrefour suivant ;
//   - celui qui marche devant aide quand on le lui demande (le bouton « Demander à … », ou le toucher), et à la relance :
//     ce qu'il voit ou ce qu'il sait, jamais le mot ;
//   - au deuxième carrefour, Chevrette, si la nuit l'avait fait fuir, est perchée sur le panneau.
// La caméra est fixe à chaque plan ; d'un plan à l'autre, un fondu dans la brume (on ne suit pas la marche).
// Dans l'adresse : #voie=A|B|passe|aucune, #chevrette=abri|echappee, #devine, #version, #muet, #vite, #carrefour=2|3 (commencer là).
import andika from '../../../node_modules/@fontsource/andika/files/andika-latin-400-normal.woff2?inline'
import attachee from '../../../node_modules/@fontsource/playwrite-fr-trad/files/playwrite-fr-trad-latin-400-normal.woff2?inline'
import { Vector3 } from 'three'
import { begin, leave, listActions, step, waiting } from '../../../src/adventure/noyau/actions'
import { indexOf } from '../../../src/adventure/noyau/etat'
import type { Geste } from '../../../src/adventure/noyau/gestes'
import { textToShow } from '../../../src/adventure/noyau/textes'
import type { Etat } from '../../../src/adventure/noyau/types'
import { mayBeSpoken } from '../../../src/adventure/noyau/voix'
import { CARREFOURS, composerFete } from '../../../src/adventure/histoire/fete'
import { SonDesLieux } from './ambiance-lieux'
import { cacherBoutons, montrerBoutons } from './boutons'
import { Camera } from './camera'
import { Cortege } from './cortege'
import type { Decor } from './decor'
import { depart as departDonne, ENCHAINE, garder, relireEtat, signalerFin } from './enchaine'
import { souvenirsDeLaFete } from './fete-souvenirs'
import { NOM_HEROS } from './heros'
import { insecable } from './etiquette'
import { ecrire } from './lire'
import { hexton } from './matieres'
import { LieuPilote, VITE, type Chose } from './lieu-pilote'
import type { DeclLieu } from './navigation'
import { ctx, H, voieDeLaNuit } from './nuit-partie'
import { DELAIS, relancer } from './relance'
import { rochers } from './relief'
import { octets, rendu } from './rendu'
import { monterSentier, PLANCHES, VUES, type Planche } from './sentier-monde'
import { partieDuSentier, SENTIER, type Montee } from './sentier-partie'
import type { Carrefour } from './sentier-place'
import { FIL, hauteur } from './sentier-relief'
import { souvenirs } from './souvenirs'
import type { Ressources } from './tableau'
import { Voix } from './voix'
import TEXTES from '../scene/fete.textes.json'
import LIEU from '../scene/sentier.lieu.json'
import './page.css'
import './tri.css'
import './sentier-jeu.css'

// Quatre modèles entiers au plus (src/foule.ts) : ceux qui parlent et que l'on voit de près ; les porteurs et Chevrette sont légers.
const GLB = import.meta.glob(['../modele/{plume,barnabe,margot,gisele}/{plume,barnabe,margot,gisele}.glb', '../modele/barnabe/platre.glb', '../modele/objets/{sentier_*,grottes_cloche_bronze,halte_lanterne,arbre_sapin,lettre_violette,fete_charrette,fete_roue,fete_chaise_porteurs,fete_caisse_*}.glb'], { query: '?inline', import: 'default', eager: true }) as Record<string, string>
const PNG = import.meta.glob(['../modele/{plume,barnabe,margot,gisele}/{plume,barnabe,margot,gisele}.png', '../modele/barnabe/platre.png', '../modele/objets/{sentier_*,grottes_cloche_bronze,halte_lanterne,arbre_sapin,lettre_violette,fete_charrette,fete_roue,fete_chaise_porteurs,fete_caisse_*}.png'], { query: '?inline', import: 'default', eager: true }) as Record<string, string>
const GLB_LEGERS = import.meta.glob('../modele/{augustin,firmin,brindille,copeau,chevrette}/{augustin,firmin,brindille,copeau,chevrette}.glb', { query: '?leger', import: 'default', eager: true }) as Record<string, string>
const PNG_LEGERS = import.meta.glob('../modele/{augustin,firmin,brindille,copeau,chevrette}/{augustin,firmin,brindille,copeau,chevrette}.png', { query: '?leger', import: 'default', eager: true }) as Record<string, string>
const FICHES = import.meta.glob(['../modele/{plume,barnabe,margot,gisele,augustin,firmin,brindille,copeau,chevrette}/{plume,barnabe,margot,gisele,augustin,firmin,brindille,copeau,chevrette}.json', '../modele/barnabe/platre.json', '../modele/objets/{sentier_*,grottes_cloche_bronze,halte_lanterne,arbre_sapin,lettre_violette,fete_charrette,fete_roue,fete_chaise_porteurs,fete_caisse_*}.json'], { import: 'default', eager: true }) as Record<string, unknown>
const res: Ressources = { glb: async (c) => octets(GLB['../modele/' + c] ?? GLB_LEGERS['../modele/' + c]), fiche: async (c) => FICHES['../modele/' + c] }

const $ = <T extends HTMLElement>(s: string) => document.querySelector<T>(s)!
const params = new URLSearchParams(location.hash.slice(1))
const erreurs: string[] = []
const signaler = (m: string) => { erreurs.push(m); const q = $('#vois'); q.hidden = false; q.textContent = 'Erreur : ' + m }
addEventListener('error', (e) => signaler(e.message))
addEventListener('unhandledrejection', (e) => signaler(String((e.reason as Error)?.message ?? e.reason)))
const VERSION = (['P1', 'P3', 'P5'] as const).find((v) => v === params.get('version')) ?? 'P1'
for (const [nom, f] of [['Andika', andika], ['Playwrite FR Trad', attachee]] as const) {
  const ff = new FontFace(nom, octets(f))
  await ff.load()
  ;(document.fonts as unknown as { add(f: FontFace): void }).add(ff)
}

// ─── Le moteur : la partie au pied du sentier ─────────────────────────────────────────────────────────────
/** L'adresse d'abord, puis le souvenir de la partie (src/souvenirs.ts). */
const MONTEE: Montee = {
  voie: voieDeLaNuit(params.get('voie'), ENCHAINE ? souvenirs.voie() : null),
  chevrette: params.get('chevrette') === 'echappee' ? 'echappee' : 'abri',
  devine: params.has('devine'),
}
let etat: Etat = partieDuSentier(MONTEE, ENCHAINE ? (e) => souvenirs.reposer(H, e) : undefined)
/** La partie telle que la page la fabrique : ce qui change ensuite, c'est l'enfant (src/souvenirs.ts). */
const DEPART = etat
const ix = indexOf(H)
const journal: string[] = []
const noter = (s: string) => { journal.push(s); $('#journal').textContent = journal.slice(-18).join('\n') }
const FETE = composerFete(ENCHAINE ? { ...souvenirsDeLaFete(), faits: etat.faits } : { faits: etat.faits })
const { provisions } = FETE.decor
const rang = () => Number(etat.faits['montee.carrefour'] ?? 0)
const echappee = () => FETE.invites.some((i) => i.qui === 'chevrette' && i.place === 'carrefour')
const retrouvee = () => (etat.joues['chevrette-sur-le-panneau'] ?? 0) > 0
const propose = (m: string) => listActions(H, etat, ctx).some((a) => a.type === 'jouer' && a.moment === m)
function jouer(m: string): void {
  const a = listActions(H, etat, ctx).find((x) => x.type === 'jouer' && x.moment === m)
  if (!a) throw new Error(`Le moteur ne propose pas « ${m} »`)
  etat = begin(H, etat, ctx, a)
  noter(`▶ ${m}`)
}
const lettre = () => (textToShow(H, etat, 'carrefour.rocher', VERSION) ?? textToShow(H, etat, 'carrefour.rocher', 'P3'))!.texte

// ─── Le décor et le cortège ───────────────────────────────────────────────────────────────────────────────
const canvas = $<HTMLCanvasElement>('#vue')
const R = rendu(canvas, true)
const cam = new Camera(R)
cam.figee = true               // les plans des carrefours sont réglés pour que les planches se lisent, au téléphone aussi
const LOIN = 60                // les objets du cortège se posent loin du sentier : rien n'y est semé (sentier-monde.ts)
const pose = (id: string, objet: string, x: number): Decor => ({ id, objet, en: [x, LOIN] })
const sur = (id: string, objet: string, support: string, accroche: string): Decor => ({ id, objet, en: [0, 0], sur: support, accroche })
const castors = provisions === 'castors'
const PIERRE: [number, number] = [-0.55, 10.2]
const OBJETS: Decor[] = [
  { id: 'enveloppe', objet: 'lettre_violette', en: PIERRE, y: 0, lacet: 0.5 },
  ...(castors
    ? [pose('chaise', 'fete_chaise_porteurs', 0), pose('caisse', 'fete_caisse_vaisselle', 3)]
    : [
        pose('charrette', 'fete_charrette', 0), ...[0, 1, 2, 3].map((k) => pose(`roue.${k}`, 'fete_roue', 3)),
        sur('caisse', 'fete_caisse_vaisselle', 'charrette', 'caisse.0'), sur('caisse.musique', 'fete_caisse_instruments', 'charrette', 'caisse.1'),
        sur('caisse.deco', 'fete_caisse_decorations', 'charrette', 'caisse.3'),
      ]),
]
const siege = castors ? 'chaise' : 'charrette'
const PORTEURS = { charrette: ['augustin'], 'deux-familles': ['augustin', 'firmin'], castors: ['firmin', 'brindille', 'copeau'] }[provisions]
const W = await monterSentier(R, res, (c) => PNG['../modele/' + c] ?? PNG_LEGERS['../modele/' + c], [
  { id: 'barnabe', modele: 'barnabe', porte: ['platre'], sur: siege, place: 'barnabe', pieds: { R: siege } },
  ...['margot', 'gisele', ...PORTEURS, 'chevrette'].map((id, k) => ({ id, modele: id, en: [k, LOIN + 4], lacet: 0 })),
], OBJETS)
const caisses = TEXTES.caisses
for (const [id, nom] of [['caisse', caisses.vaisselle], ['caisse.musique', caisses.instruments], ['caisse.deco', caisses.decorations]]) if (W.T.meubles.has(id)) ecrire(R.renderer, W.M(id), 'nom', nom, { matiere: 'papier', ecriture: 'imprimerie' }, 1, Object.values(caisses))
/** La pierre où attend l'enveloppe, tout près de Plume. */
R.monde.add(rochers([[PIERRE[0], PIERRE[1], 0.26]], hauteur, hexton('pierre', 2)))
const enveloppe = W.M('enveloppe').racine
enveloppe.position.y = hauteur(...PIERRE) + 0.27
enveloppe.scale.setScalar(2.4)
const mots = (c: (typeof CARREFOURS)[number]) => Object.fromEntries(PLANCHES.map((p, i) => [p, c.planches[i][1]])) as Record<Planche, string>
for (const c of CARREFOURS) W.mots(c.id as Carrefour, mots(c))
const cortege = new Cortege(W.T, W.sol, provisions, ['barnabe', 'margot', 'gisele'])

const LIEUX = LIEU.carrefours as unknown as Record<Carrefour, { plume: number[]; devant: number[]; charrette: number[]; suite: number[][]; chemins: Record<Planche, [number, number][]> }>
const ID = (n: number) => CARREFOURS[n].id as Carrefour
/** Ce qui se touche : les planches de chaque panneau (`planche:<mot>`), et qui peut marcher devant. */
const choses: Record<string, Chose> = {}
for (const c of CARREFOURS) c.planches.forEach(([id], i) => (choses[`planche:${id}`] = { objets: [`panneau.${c.id}#${PLANCHES[i]}`] }))
for (const id of ['margot', 'gisele']) choses[`devant:${id}`] = { objets: [`perso:${id}`] }

const voix = new Voix({
  reglages: { plume: { pitch: 1.1, rate: 1 }, margot: { pitch: 1.35, rate: 1.15 }, gisele: { pitch: 0.95, rate: 0.95 } },
  muet: params.has('muet'), permis: (t, ens) => mayBeSpoken(H, t, ens),
})
const L = new LieuPilote({
  R, cam, plume: W.T.persos.get('plume')!, lieu: LIEU as unknown as DeclLieu, sol: W.sol, M: (id) => W.T.meubles.get(id), choses,
  vues: {}, tete: (id) => cortege.tete(id),
  image(t, dt) {
    W.image(t, dt)
    const plume = L.plume, tetePlume = plume.versMonde(plume.position('head')), qui = voix.parle?.qui
    const parleur = qui && qui !== 'plume' ? cortege.tete(qui) : null
    cortege.image(t, dt, (id) => (id !== qui && parleur) || tetePlume, (id) => voix.bouche(id))
    voix.image(dt)
    son.image(dt)
    voile += Math.sign(voileVise - voile) * Math.min(Math.abs(voileVise - voile), dt / 0.6)
    $('#fondu').style.opacity = String(voile)
    if (voileTenir && voile === voileVise) { const f = voileTenir; voileTenir = null; f() }
  },
})
for (const id of ['margot', 'gisele']) L.enPlus[`perso:${id}`] = { racine: cortege.b(id).racine }
const son = new SonDesLieux({ muet: params.has('muet'), parle: () => !!voix.parle, lieu: () => SENTIER, defi: () => !$('#lettre').hidden })

// ─── La brume entre deux plans, les bulles, la lettre ─────────────────────────────────────────────────────
let voile = 1, voileVise = 1
let voileTenir: (() => void) | null = null
const fondu = (v: number) => new Promise<void>((ok) => { voileTenir?.(); voileVise = v; voileTenir = ok })
const nomDe = (id: string) => ix.personnages.get(id)?.nom ?? (id === 'plume' ? NOM_HEROS : id)
let bulles = 0
async function dire(qui: string, texte: string, consigne = false): Promise<void> {
  if (voix.occupee && !(await voix.place())) return
  const moi = ++bulles
  $('#bulle').hidden = false
  $('#qui').textContent = nomDe(qui) + ' : '
  $('#dit').textContent = texte
  noter(`${nomDe(qui)} : ${texte}`)
  if (voix.saute(qui, texte, consigne)) { $('#bulle').hidden = true; return }      // l'enfant est passé à la suite
  L.parle = qui
  await voix.dire(qui, texte, { consigne })
  await L.attendre(0.3)
  if (moi !== bulles) return           // coupée par une réplique suivante : la bulle est à elle
  L.parle = null
  $('#bulle').hidden = true
}
const phrase = (s: string) => s.charAt(0).toUpperCase() + s.slice(1).replace(/\s*;\s*/g, '. ').replace(/[.!…]?$/, (m) => m || '.')
async function recit(montre: string, mise: () => Promise<unknown>): Promise<void> {
  noter(`(${montre})`)
  $('#recit').textContent = phrase(montre)
  $('#recit').hidden = false
  await Promise.all([mise(), L.attendre(2.2)])
  $('#recit').hidden = true
}
let fermerLettre: (() => void) | null = null
/** La lettre des gardiens, tenue tout près : l'enfant la lit ; la voix ne la dit que s'il demande de la lire avec Plume. */
function lireLaLettre(): Promise<void> {
  $('#lettre-texte').textContent = insecable(lettre().replace(/([.!?]) /g, '$1\n'))
  $('#lettre').hidden = false
  return new Promise((ok) => (fermerLettre = () => { fermerLettre = null; $('#lettre').hidden = true; voix.couper(); $('#bulle').hidden = true; L.parle = null; ok() }))
}
$('#lettre-lue').onclick = () => fermerLettre?.()
$('#lettre-avec').onclick = () => void voix.dire('plume', lettre(), { lireEnsemble: true })
$('#relire').onclick = () => { if (!fermerLettre && attente === 'planche') { noter('(on relit la lettre)'); void lireLaLettre() } }
$('#rejoue-consigne').onclick = () => { if (voix.consigne && $('#lettre').hidden) void dire(voix.consigne.qui, voix.consigne.texte, true) }

// ─── Les places et les marches ────────────────────────────────────────────────────────────────────────────
type Devant = 'margot' | 'gisele' | 'mascotte'
const devant = (): Devant | null => ((etat.joues['qui-marche-devant'] ?? 0) > 0 ? (etat.faits['montee.devant'] as Devant) : null)
/** Où chacun se tient au carrefour. Celui qui marche devant est près du panneau ; les autres derrière. */
function places(c: Carrefour): Record<string, readonly number[]> {
  const l = LIEUX[c], d = devant() ?? 'margot'
  const p: Record<string, readonly number[]> = d === 'margot' ? { margot: l.devant, gisele: l.suite[0] } : d === 'gisele' ? { gisele: l.devant, margot: l.suite[0] } : { margot: l.suite[0], gisele: l.suite[1] }
  // Les bras chargés, Copeau ferme la marche ; Chevrette reste près de Gisèle.
  const libre = d === 'mascotte' ? l.devant : l.suite[1]
  if (cortege.a('copeau')) p.copeau = libre
  const [gx, gz, gl] = p.gisele
  p.chevrette = [gx - 0.5 * Math.cos(gl), gz + 0.5 * Math.sin(gl), gl]
  return p
}
const avecNous = () => !echappee() || retrouvee()
/** Pose tout le monde au carrefour ; `recul` : quelques pas avant, pour y arriver en marchant. */
function installer(c: Carrefour, recul = 0): void {
  L.poser(LIEUX[c].plume as [number, number, number])
  const g = cortege.gens.get('chevrette')!
  for (const [id, [x, z, l]] of Object.entries(places(c))) cortege.poser(id, x, z, l)
  g.b.racine.visible = avecNous()
  if (c === 'pont' && !avecNous()) { const p = W.perchoir('pont'); cortege.poser('chevrette', p.en.x, p.en.z, p.lacet, p.en.y); g.b.racine.visible = true }
  const [x, z, l] = LIEUX[c].charrette
  cortege.poserAttelage([x - recul * Math.cos(l), z + recul * Math.sin(l), l])
}
function cadrer(vue: number[], fov: number): void { cam.ouvrir(fov); cam.poser(vue, true) }
/** Au pied du sentier : tout le cortège, pour choisir qui marche devant ; puis on s'approche du panneau. */
const ARRIVEE = [2.2, 1.0, 22.4, -1.2, -4.1, 12.9]
/** Arriver au carrefour, dans le brouillard : l'attelage fait les derniers mètres. */
async function arriverAu(c: Carrefour): Promise<void> {
  W.ciel.brouiller(1)
  W.nuages(false)
  cadrer(devant() ? VUES[c].vue : ARRIVEE, VUES[c].fov)
  installer(c, 1.3)
  const [x, z, l] = LIEUX[c].charrette, m = cortege.b(cortege.meneur).racine.position
  const roule = cortege.marcher(cortege.meneur, [[m.x + 1.3 * Math.cos(l), m.z - 1.3 * Math.sin(l)]])
  await Promise.all([fondu(0), roule])
  noter(`au carrefour « ${c} » (${x}, ${z})`)
}

// Le chemin des gardiens d'un bout à l'autre, un point tous les 30 cm (sentier-relief.ts).
const A = [0]
for (let i = 1; i < FIL.length; i++) A.push(A[i - 1] + Math.hypot(FIL[i][0] - FIL[i - 1][0], FIL[i][1] - FIL[i - 1][1]))
const metre = (x: number, z: number) => A[FIL.reduce((b, p, i) => (Math.hypot(p[0] - x, p[1] - z) < Math.hypot(FIL[b][0] - x, FIL[b][1] - z) ? i : b), 0)]
/** Le point à s mètres du départ, `cote` mètres à droite du chemin. */
function au(s: number, cote = 0): [number, number] {
  let i = 1
  while (i < A.length - 1 && A[i] < s) i++
  const [a, b] = [FIL[i - 1], FIL[i]], k = Math.min(1, Math.max(0, (s - A[i - 1]) / (A[i] - A[i - 1])))
  const d = Math.hypot(b[0] - a[0], b[1] - a[1])
  return [a[0] + (b[0] - a[0]) * k - ((b[1] - a[1]) / d) * cote, a[1] + (b[1] - a[1]) * k + ((b[0] - a[0]) / d) * cote]
}
const cap = (s: number) => { const [a, b] = [au(s - 0.3), au(s + 0.3)]; return Math.atan2(b[0] - a[0], b[1] - a[1]) }
const troncon = (s0: number, s1: number, cote: number): [number, number][] => Array.from({ length: Math.max(2, Math.ceil((s1 - s0) / 0.4)) + 1 }, (_, i, l = Math.max(2, Math.ceil((s1 - s0) / 0.4))) => au(s0 + ((s1 - s0) * i) / l, cote))
/** Le cortège qui passe : de `de` à `a` (mètres du chemin, pour l'attelage), les uns derrière les autres. */
interface Passage { vue: number[]; fov: number; de: number; a: number }
const PASSAGES: Record<Carrefour, Passage> = {
  rocher: { vue: [-7.0, 2.4, 9.8, -5.8, 1.2, 1.0], fov: 55, de: metre(-7.5, 4.5) - 0.9, a: metre(-7.5, 4.5) + 1.7 },
  pont: { vue: [1.4, 3.4, 11.2, 4.9, 0.2, 4.6], fov: 50, de: metre(4.75, 5) - 1.6, a: metre(4.75, 5) + 1.8 },
  cloche: { vue: [0.6, 16.2, -14.0, -1.5, 16.1, -19.8], fov: 50, de: metre(-0.4, -17) - 0.4, a: metre(-0.4, -17) + 2.8 },
}
const NUAGES: Passage = { vue: [-15.5, 34.2, -10.5, -8.6, 24.6, -10.6], fov: 55, de: metre(-7.4, -9) - 2.8, a: metre(-7.4, -9) + 0.8 }
async function passer(p: Passage, pendant?: () => void): Promise<void> {
  cadrer(p.vue, p.fov)
  const tete = devant() ?? 'mascotte', long = p.a - p.de
  // Devant l'attelage : qui mène, puis Plume. Derrière : les autres.
  const file: [string, number, number][] = [[tete === 'mascotte' ? 'plume' : tete, 3.9, 0], ...(tete === 'mascotte' ? [] : [['plume', 2.9, 0.3] as [string, number, number]])]
  let r = -2.4
  for (const id of ['gisele', 'margot', 'chevrette', 'copeau']) if (id !== tete && cortege.a(id) && (id !== 'chevrette' || avecNous())) { file.push([id, r, id === 'chevrette' ? -0.35 : 0.1]); r -= 0.8 }
  cortege.b('chevrette').racine.visible = avecNous()
  const s = p.de, l = cap(s), [x, z] = au(s)
  cortege.poserAttelage([x, z, l - Math.PI / 2])
  for (const [id, d, c] of file) { const [a, b] = au(s + d, c); if (id === 'plume') L.poser([a, b, cap(s + d)]); else cortege.poser(id, a, b, cap(s + d)) }
  const m = metre(...(cortege.b(cortege.meneur).racine.position.toArray().filter((_, i) => i !== 1) as [number, number]))
  const marches = [cortege.marcher(cortege.meneur, troncon(m, m + long, 0)), ...file.map(([id, d, c]) => (id === 'plume' ? L.sautiller(troncon(s + d, s + d + long, c).map(([a, b]) => L.auSol(a, b))) : cortege.marcher(id, troncon(s + d, s + d + long, c), id === 'margot')))]
  pendant?.()
  await Promise.all([fondu(0), Promise.race([Promise.all(marches), L.attendre(long / 0.55)])])
}

// ─── Un carrefour ─────────────────────────────────────────────────────────────────────────────────────────
let attente: 'depart' | 'choix' | 'planche' | 'lettre' | 'occupe' | 'fin' = 'depart'
const consigne = () => (voix.consigne ? dire(voix.consigne.qui, voix.consigne.texte, true) : Promise.resolve())
/** L'aide de qui marche devant : une phrase du moteur ; on peut la redemander autant qu'on veut. */
async function aider(c: Carrefour): Promise<void> {
  if (!propose(`demander-de-l-aide.${c}`)) return
  jouer(`demander-de-l-aide.${c}`)
  const w = waiting(H, etat, ctx)
  while (waiting(H, etat, ctx)) etat = step(H, etat, ctx)
  if (w?.pas.t !== 'dit') return
  const d = devant()
  if (d && d !== 'mascotte') void cortege.gens.get(d)!.vie.jouer('montrerR')
  await dire(w.pas.qui, w.pas.texte)
}
/** L'enfant touche une planche, ou demande de l'aide ; rend la planche. */
async function choisirUnePlanche(c: Carrefour): Promise<string> {
  const fiche = CARREFOURS.find((x) => x.id === c)!, d = devant()!
  const bouton = $<HTMLButtonElement>('#demander')
  bouton.textContent = d === 'mascotte' ? `💬 ${NOM_HEROS} regarde` : `💬 Demander à ${nomDe(d)}`
  for (;;) {
    attente = 'planche'
    const ids = fiche.planches.map(([id]) => `planche:${id}`)
    if (d !== 'mascotte') ids.push(`devant:${d}`)
    bouton.hidden = $('#relire').hidden = false
    const touche = Promise.race([L.toucher(ids, false), new Promise<string>((ok) => (bouton.onclick = () => { if (!fermerLettre) ok('aide') }))])
    relancer(touche, [{ apres: VITE > 1 ? 5 : DELAIS[0], dire: () => { const p = consigne(); voix.libre(p); return p } }, { apres: VITE > 1 ? 5 : DELAIS[1], dire: async () => { const p = aider(c); voix.libre(p); await p } }], () => !!voix.parle || !!fermerLettre)
    const t = await touche
    bouton.hidden = $('#relire').hidden = true
    L.cesser()
    attente = 'occupe'
    if (t.startsWith('planche:')) return t.slice(8)
    noter(`(on demande de l'aide) ${t}`)
    const p = aider(c)
    voix.libre(p)              // il a déjà la main pendant qu'on lui répond
  }
}
/** On lit la lettre, on touche une planche, le moteur juge ; vrai quand le chemin est trouvé. */
async function auCarrefour(n: number): Promise<void> {
  const c = ID(n)
  L.nav.cacher()
  attente = 'lettre'
  await lireLaLettre()
  for (;;) {
    const planche = await choisirUnePlanche(c)
    if (etat.enCours) throw new Error(`le moteur est encore à « ${etat.enCours.moment} »`)
    jouer(`carrefour.${c}`)
    while (waiting(H, etat, ctx)!.pas.t !== 'geste') etat = step(H, etat, ctx)      // le défi : la lettre vient d'être lue
    const o = (waiting(H, etat, ctx)!.pas as Geste).issues.find((x) => x.id === planche)!
    etat = step(H, etat, ctx, planche)
    noter(`touché : « ${planche} » → ${o.aide ? 'on revient' : 'c’est le chemin'}`)
    const ou = PLANCHES[CARREFOURS[n].planches.findIndex(([id]) => id === planche)]
    if (!o.aide) {
      await recit(o.montre!, async () => {
        W.ciel.brouiller(0, 1.6)
        if (c === 'cloche') W.sonner()
        void L.vies.get(L.plume)!.jouer('joie')
        await L.attendre(1.2)
        await partirPar(c, ou, 2.6)
        await fondu(1)
        await passer(PASSAGES[c], c === 'cloche' ? () => W.sonner() : undefined)
      })
      return
    }
    // Un autre chemin : quelques pas, on n'y voit plus rien, on revient au panneau (le moteur rend la main : on peut demander de l'aide).
    etat = leave(H, etat, ctx)
    await recit(o.montre!, async () => {
      await Promise.all([partirPar(c, ou, 2.2), L.attendre(0.9).then(() => fondu(1))])
      cortege.arreter()
      installer(c)
      await L.attendre(0.4)
      await fondu(0)
    })
    if (o.dit) await dire(o.dit.qui, o.dit.texte)
    attente = 'lettre'
    await lireLaLettre()
  }
}
/** Qui marche devant et Plume s'engagent sur ce chemin, `m` mètres. */
async function partirPar(c: Carrefour, ou: Planche, m: number): Promise<void> {
  const ch = LIEUX[c].chemins[ou], d = devant()
  const pts: [number, number][] = []
  let reste = m
  for (let i = 1; i < ch.length && reste > 0; i++) {
    const l = Math.hypot(ch[i][0] - ch[i - 1][0], ch[i][1] - ch[i - 1][1]), k = Math.min(1, reste / l)
    pts.push([ch[i - 1][0] + (ch[i][0] - ch[i - 1][0]) * k, ch[i - 1][1] + (ch[i][1] - ch[i - 1][1]) * k])
    reste -= l
  }
  const premier = d && d !== 'mascotte' ? cortege.marcher(d, pts, d === 'margot') : Promise.resolve()
  if (d && d !== 'mascotte') await L.attendre(0.5)
  // (la suite ne dépend pas de la marche : au pire, on coupe)
  await Promise.race([Promise.all([premier, L.sautiller(pts.map(([x, z]) => L.auSol(x, z)))]), L.attendre(m / 0.5 + 1)])
}

// ─── Le moteur pas à pas ──────────────────────────────────────────────────────────────────────────────────
async function temps(montre: string): Promise<void> {
  if (montre.startsWith('sur une pierre')) {
    return recit(montre, async () => {
      L.tourner(enveloppe.position)
      await L.attendre(0.8)
      await L.vies.get(L.plume)!.jouer('pencher')
      enveloppe.visible = false
    })
  }
  if (montre.startsWith('ding, ding')) return recit(montre, async () => { W.sonner(); void cortege.gens.get('chevrette')!.vie.jouer('rire') })
  if (montre.startsWith('le cortège sort')) return recit(montre, auDessusDesNuages)
  return recit(montre, async () => {})
}
/** Joue ce que le moteur déroule sur le sentier, jusqu'à ce qu'il attende l'enfant, ou que le cortège soit au sommet. */
async function derouler(): Promise<void> {
  for (let w = waiting(H, etat, ctx); w && etat.lieu === SENTIER; w = waiting(H, etat, ctx)) {
    const p = w.pas
    if (p.t === 'choix' || p.t === 'geste') return
    if (p.t === 'dit') await dire(p.qui, p.texte, !!p.consigne)
    else if (p.t === 'temps') await temps(p.montre)
    etat = step(H, etat, ctx)
    // Gisèle a appelé Chevrette : elle descend du panneau et vient près d'elle.
    if (w.moment.id === 'chevrette-sur-le-panneau' && p.t === 'dit') await descendreChevrette()
  }
}
async function descendreChevrette(): Promise<void> {
  const [x, z, l] = places('pont').chevrette
  const b = cortege.b('chevrette'), de = b.racine.position.clone(), a = new Vector3(x, W.sol(x, z), z)
  // Un seul grand bond, du panneau au sol.
  const T0 = 0.9
  for (let t = 0; t < T0; t += 1 / 30) { const k = t / T0; const p = de.clone().lerp(a, k); cortege.poser('chevrette', p.x, p.z, Math.atan2(a.x - de.x, a.z - de.z), p.y + 0.55 * Math.sin(Math.PI * k)); await L.attendre(1 / 30) }
  cortege.poser('chevrette', x, z, l)
  void cortege.gens.get('chevrette')!.vie.jouer('hourra')
  await L.attendre(0.6)
}
async function auDessusDesNuages(): Promise<void> {
  await fondu(1)
  W.nuages(true)
  await passer(NUAGES)
}

async function quiMarcheDevant(): Promise<void> {
  jouer('qui-marche-devant')
  const w = waiting(H, etat, ctx)!
  if (w.pas.t !== 'choix') throw new Error('un choix était attendu')
  attente = 'choix'
  const options = w.pas.options.map((o) => ({ id: o.id, texte: o.bouton, vers: [`devant:${o.id}`] }))
  const image = L.toucher(['devant:margot', 'devant:gisele'], false).then((t) => { cacherBoutons(); return t.slice(7) })
  const boutons = montrerBoutons(options)
  const choix = Promise.race([image, boutons.then((x) => x ?? image)])
  relancer(choix, DELAIS.map((d) => ({ apres: VITE > 1 ? 5 : d, dire: () => { const p = consigne(); voix.libre(p); return p } })), () => !!voix.parle)
  const id = await choix
  L.cesser()
  attente = 'occupe'
  etat = step(H, etat, ctx, id)
  noter(`devant : ${id}`)
  // Chacun prend sa place : qui mène passe devant.
  const p = places('rocher')
  for (const x of ['margot', 'gisele', 'chevrette', 'copeau']) if (cortege.a(x) && p[x]) { const [a, b, l] = p[x], g = cortege.gens.get(x)!; if (g.b.racine.position.distanceTo(L.auSol(a, b)) > 0.3) void cortege.marcher(x, [[a, b]], x === 'margot').then(() => { g.lacet = l }) }
  await Promise.all([derouler(), cam.aller(VUES.rocher.vue, 2.2 / VITE, { brute: true })])
}

async function partie(repris: Etat | null): Promise<void> {
  if (repris) etat = repris
  // Commencer plus loin (essais) : les carrefours d'avant sont passés sans être montrés.
  const voulu = Number(params.get('carrefour') ?? 0) - 1
  const passerSans = (reponse?: string) => { while (waiting(H, etat, ctx) && etat.lieu === SENTIER) { const w = waiting(H, etat, ctx)!; etat = step(H, etat, ctx, w.pas.t === 'geste' || w.pas.t === 'choix' ? reponse : undefined); if (w.pas.t === 'geste' && !etat.enCours) return } }
  if (!repris && voulu > 0) {
    passerSans()
    jouer('qui-marche-devant'); passerSans(params.get('devant') ?? 'margot')
    while (rang() < Math.min(voulu, 2)) { const c = CARREFOURS[rang()]; jouer(`carrefour.${c.id}`); while (waiting(H, etat, ctx)!.pas.t !== 'geste') etat = step(H, etat, ctx); etat = step(H, etat, ctx, c.bon) }
  }
  if (devant()) enveloppe.visible = false
  attente = 'occupe'
  await arriverAu(ID(Math.min(2, rang())))
  // La consigne du carrefour, celle du moteur (FE26), pour une partie reprise au milieu.
  const dit = H.moments.find((m) => m.id === 'qui-marche-devant')!.pas.flatMap((p) => (p.t === 'dit' && p.consigne ? [p] : []))[0]
  if (devant()) voix.consigne = { qui: dit.qui, texte: dit.texte }
  await derouler()
  if (!devant()) await quiMarcheDevant()
  while (etat.lieu === SENTIER) {
    garder(etat)
    const n = rang()
    await auCarrefour(n)
    if (rang() < 3) { await fondu(1); await arriverAu(ID(rang())) }
    await derouler()
  }
  await finir()
}
async function finir(): Promise<void> {
  attente = 'fin'
  await fondu(1)
  noter(`fin : ${etat.lieu}, devant ${etat.faits['montee.devant']}`)
  if (ENCHAINE) { souvenirs.retenir(H, DEPART, etat); return signalerFin({ vers: 'sommet' }) }
  $('#fin').hidden = false
}

$('#rejouer').onclick = $('#recommencer').onclick = () => location.reload()
$('#journal-btn').onclick = () => { $('#journal').hidden = !$('#journal').hidden }

W.ciel.brouiller(1)
cadrer(ARRIVEE, VUES.rocher.fov)
installer('rocher', 1.3)
L.demarrer()
void departDonne().then((p) => partie(relireEtat(H, p)))

// ─── Pour le robot (outils/jouer-montee.cjs) ──────────────────────────────────────────────────────────────
declare global { interface Window { montee: unknown } }
window.montee = {
  etat: () => ({
    attente, lieu: etat.lieu, carrefour: rang(), devant: devant(), provisions, echappee: echappee(), retrouvee: retrouvee(), voile, brume: W.ciel.brume,
    pret: L.pret, ouverts: L.ouverts, lettre: !$('#lettre').hidden, bulle: $('#bulle').hidden ? null : $('#dit').textContent, fin: !$('#fin').hidden, erreurs, journal: [...journal],
  }),
  ou: (id: string) => L.ou(id),
  bonne: () => CARREFOURS[rang()]?.bon,
  dessin: () => ({ triangles: R.renderer.info.render.triangles, appels: R.renderer.info.render.calls }),
  figer: () => R.renderer.setAnimationLoop(null),
  avancer: (dt: number) => L.image(dt),
  rendre: () => R.renderer.render(R.monde, R.camera),
  brouiller: (k: number) => W.ciel.brouiller(k),
  camera: (v: number[], fov?: number) => cadrer(v, fov ?? 50),
  prises: () => { const b = cortege.b(cortege.meneur), m = (['L', 'R'] as const).map((k) => [b.mainLibre(k).centre.toArray(), b.versMonde(b.mainLibre(k).centre.clone()).toArray()]); return m },
  nuages: (o: boolean) => W.nuages(o),
  essayer: (c: Carrefour | null, autre: Partial<Passage> = {}) => void fondu(1).then(() => passer({ ...(c ? PASSAGES[c] : NUAGES), ...autre })),
}
