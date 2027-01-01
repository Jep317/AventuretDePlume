// Les parties d'essai du robot de la reprise (outils/jouer-reprise.cjs) : pour chaque endroit où l'enfant peut s'arrêter,
// ce que jouer.html aurait gardé (src/reprise.ts), fabriqué par le moteur. Écrit la liste en JSON sur la sortie.
import { begin, leave, listActions, play, start, step, waiting } from '../../../src/adventure/noyau/actions'
import { newGame } from '../../../src/adventure/noyau/etat'
import { search } from '../../../src/adventure/noyau/explorer'
import { issueAt, issueInOrder, type Geste } from '../../../src/adventure/noyau/gestes'
import { upToTranche } from '../../../src/adventure/noyau/tranche'
import { finishMoment } from '../../../src/adventure/noyau/robot'
import type { Contexte, Etat, Histoire } from '../../../src/adventure/noyau/types'
import { AVENTURE } from '../../../src/adventure/histoire'
import { PONT_TROIS_VOIES } from '../../../src/adventure/histoire/pont'
import { apresLaTempete, reconcilier } from '../src/apres-tempete'
import { partieDeLHorloge } from '../src/horloge-partie'
import { partieDeLaHaut } from '../src/montagne-partie'
import { aller as allerE, chezPepin, partieDePepin, partieDuMystere, partieDuPoeme } from '../src/mystere-partie'
import { auDernierGeste, cheminVers, filer, H as HN, ctx as cn, jouerMoment, partieDeNuit } from '../src/nuit-partie'
import { depart } from '../src/rive-est-depart'

const c: Contexte = { compagnon: 'owl', portes: [], outils: [] }
const H1 = upToTranche(AVENTURE, 1), H2 = upToTranche(AVENTURE, 2), H = upToTranche(AVENTURE, 3)
const avancer = (h: Histoire, e: Etat) => { while (waiting(h, e, c) && !['geste', 'choix'].includes(waiting(h, e, c)!.pas.t)) e = step(h, e, c); return e }
const faire = (h: Histoire, e: Etat, m: string, ...issues: (string | ((e: Etat) => string))[]): Etat => {
  const a = listActions(h, e, c).find((x) => x.type === 'jouer' && x.moment === m)
  if (!a) throw new Error(`le moteur ne propose pas « ${m} »`)
  e = avancer(h, begin(h, e, c, a))
  for (const i of issues) e = avancer(h, step(h, e, c, typeof i === 'string' ? i : i(e)))
  return e
}
const aller = (h: Histoire, e: Etat, ...v: string[]) => { for (const x of v) e = avancer(h, begin(h, e, c, { type: 'aller', vers: x })); return e }
const mener = (h: Histoire, e: Etat, but: (e: Etat) => boolean, jourMax = 2) => {
  const ch = search(h, c, { depuis: e, but, jourMax })
  if (!ch) throw new Error('but introuvable')
  for (const a of ch) e = play(h, e, c, a)
  return e
}
/** Ferme un moment resté en cours (un geste non fait), comme la page. */
const poser = (h: Histoire, e: Etat) => (e.enCours ? leave(h, e, c) : e)

type Partie = { nom: string; page: string; etat: Etat; plus?: Record<string, unknown>; transmis?: Record<string, string>; attendu: Record<string, unknown> }
const parties: Partie[] = []
const garder = (nom: string, page: string, etat: Etat, attendu: Record<string, unknown>, plus: Record<string, unknown> = {}, transmis: Record<string, string> = {}) => {
  if (etat.enCours && !(plus.reveil && etat.enCours.pas === 0)) throw new Error(`${nom} : un moment est en cours (${etat.enCours.moment})`)
  parties.push({ nom, page, etat, plus, transmis, attendu })
}

// La poste : deux lettres déjà au casier.
const neuve = start(H1, newGame(H1, 'owl', 7), c)
let e = mener(H1, neuve, (x) => !!x.joues['trier.l2'] && !x.joues['trier.l3'])
garder('tri-2-lettres', 'tri.html', e, { lettres: 2, sacochePortee: true, pret: true })
// La tournée : dans la rue, une lettre livrée ; puis le matin, avant de partir au moulin.
e = mener(H1, neuve, (x) => x.lieu === 'village.rue-de-mirabou' && x.journal.some((j) => j.evenements.some((v) => v.id === 'lettre.livree')))
garder('tournee-rue', 'tournee.html', e, { lieu: 'village.rue-de-mirabou', livrees: e.journal.flatMap((j) => j.evenements).filter((v) => v.id === 'lettre.livree').length, pret: true }, { dits: ['V3', 'V5'] })
// Toutes les lettres ramassées : aucune ne se revoit, d'où qu'on reprenne (Jérémie, 23/12).
const LETTRES_A_TROUVER: [string, string, ...string[]][] = [
  ['lettre-sous-le-banc', 'dessous', 'village.place'], ['lettre-du-tilleul', 'trouvee', 'village.rue-de-mirabou'], ['lettre-de-la-fenetre', 'trouvee', 'village.place', 'village.boulangerie'],
  ['lettre-des-caisses', 'trouvee', 'village.place', 'port.quai'], ['lettre-du-filet', 'trouvee', 'port.bout-du-quai'],
]
const ramasser = (sauf?: string) => {
  let x = mener(H1, neuve, (y) => !!y.joues['fin-du-tri'] && y.lieu === 'village.poste')
  for (const [m, issue, ...lieux] of LETTRES_A_TROUVER) { for (const l of lieux) if (x.lieu !== l) x = aller(H1, x, l); if (m !== sauf && !x.joues[m]) x = faire(H1, x, m, issue) }
  return x
}
e = ramasser()
for (const lieux of [[], ['port.quai'], ['village.place'], ['village.boulangerie'], ['village.place', 'village.rue-de-mirabou']]) {
  e = aller(H1, e, ...lieux)
  garder(`tournee-lettres-${e.lieu.split('.')[1]}`, 'tournee.html', e, { lieu: e.lieu, lettresVues: [], pret: true })
}
// Une seule qui manque : elle seule se voit (celle de la fenêtre faisait revenir celles du tilleul et du filet, ou les cachait).
e = ramasser('lettre-de-la-fenetre')
garder('tournee-lettres-sauf-fenetre-quai', 'tournee.html', e, { lieu: e.lieu, lettresVues: [], pret: true })
e = aller(H1, e, 'port.quai', 'village.place', 'village.rue-de-mirabou')
garder('tournee-lettres-sauf-fenetre-rue', 'tournee.html', e, { lieu: e.lieu, lettresVues: ['lettre'], pret: true })
e = ramasser('lettre-du-filet')
garder('tournee-lettres-sauf-filet', 'tournee.html', e, { lieu: e.lieu, lettresVues: ['lettre.l8'], pret: true })
e = mener(H1, neuve, (x) => x.faits.prologue === 'fini', 3)
if (e.lieu !== 'village.place') e = play(H1, e, c, { type: 'aller', vers: 'village.place' })
while (e.moment !== 'matin') e = play(H1, e, c, { type: 'dormir' })
// La première partie finie en ligne (src/parties.ts) : la suite s'est ouverte, Plume se réveille.
garder('tournee-reveil', 'tournee.html', e, { lieu: 'village.place', moment: 'matin', ouverts: ['jouer:gazette-1', 'riviere.rive-ouest'], pret: true }, { reveil: true, dits: [] })
if (listActions(H1, e, c).some((a) => a.type === 'jouer' && a.moment === 'des-cris-au-loin')) e = poser(H1, faire(H1, e, 'des-cris-au-loin'))
garder('tournee-matin', 'tournee.html', e, { lieu: 'village.place', moment: 'matin', ouverts: ['jouer:gazette-1', 'riviere.rive-ouest'], pret: true }, { matin: true, dits: [] })

// Le pont.
let p0 = start(H, newGame(H, 'owl', 7), c)
for (const a of search(H2, c, { depuis: p0, but: (x) => x.faits.prologue === 'fini', jourMax: 3 })!) p0 = play(H, p0, c, a)
if (p0.lieu !== 'village.place') p0 = play(H, p0, c, { type: 'aller', vers: 'village.place' })
const rive0 = aller(H, p0, 'riviere.rive-ouest')
garder('pont-arrivee', 'pont.html', rive0, { ici: 'riviere.rive-ouest', pret: true }, { ou: 'rive' })
const dispute = poser(H, faire(H, rive0, 'la-dispute'))
garder('pont-apres-dispute', 'pont.html', dispute, { ici: 'riviere.rive-ouest', pret: true }, { ou: 'rive' })
const ORDRE = ['leo', 'lola', 'lili', 'lino', 'lulu']
e = faire(H, dispute, 'lire-la-notice')
const planche = (x: Etat, id: string) => faire(H, x.enCours ? avancer(H, step(H, x, c, 'prise')) : faire(H, x, 'prendre-une-planche', 'prise'), 'poser-une-planche', (y) => issueInOrder(H, y, waiting(H, y, c)!.pas as Geste, id))
for (const id of ORDRE.slice(0, 2)) e = planche(e, id)
garder('pont-A-2-planches', 'pont.html', poser(H, e), { ici: 'riviere.rive-ouest', posees: ORDRE.slice(0, 2), planches: 2, pret: true }, { ou: 'A', posees: ORDRE.slice(0, 2) })
for (const id of ORDRE.slice(2)) e = planche(e, id)
// La dernière planche posée, pas encore passée : le choix « en train » ou « à pied » revient (26/12).
garder('pont-A-passer', 'pont.html', e, { pont: 'repare', boutons: ['pont:en-train', 'pont:a-pied'] }, { ou: 'A', posees: ORDRE })
garder('pont-A-repare', 'pont.html', e, { pont: 'repare', ouvertsAvec: 'chemin:est', pret: true }, { ou: 'rive', posees: ORDRE, aLEst: true, butDit: true })
e = faire(H, aller(H, dispute, 'riviere.hutte'), 'chez-firmin')
e = faire(H, faire(H, e, 'poser-un-fagot', 'saule'), 'poser-un-fagot', 'saule')
const saules = ['saule-1', 'saule-2', 'saule-3']
garder('pont-B-2-fagots', 'pont.html', poser(H, e), { ici: 'riviere.hutte', fagots: 2, pret: true }, { ou: 'B', fagots: saules.slice(0, 2) })
e = faire(H, faire(H, e, 'poser-un-fagot', 'saule'), 'le-plan-du-barrage')
Object.entries(PONT_TROIS_VOIES.PLACES_DU_BARRAGE).forEach(([x, place], k) => {
  e = faire(H, e, `monter.${x.slice(8)}`, (y) => issueAt(H, waiting(H, y, c)!.pas as Geste, place))
  if (k === 1) garder('pont-B-2-couches', 'pont.html', poser(H, e), { ici: 'riviere.hutte', crans: 2, pret: true }, { ou: 'B', fagots: saules })
})
garder('pont-B-passerelle', 'pont.html', poser(H, e), { ici: 'riviere.hutte', passerelle: true, ouverts: ['passerelle'], pret: true }, { ou: 'B', fagots: saules })
// De l'autre côté du barrage (22/12) : Plume y reste ; et une partie gardée avant la correction, ramenée au moulin.
garder('pont-B-traverse', 'pont.html', aller(H, aller(H, poser(H, e), 'riviere.rive-ouest'), 'riviere.rive-est'), { ici: 'riviere.hutte', lieu: 'riviere.rive-est', pret: true }, { ou: 'rive', fagots: saules, aLEst: true, butDit: true })
garder('pont-B-au-moulin', 'pont.html', aller(H, poser(H, e), 'riviere.rive-ouest'), { ici: 'riviere.rive-ouest', ouvertsAvec: 'chemin:est', pret: true }, { ou: 'rive', fagots: saules, butDit: true })
e = faire(H, aller(H, dispute, 'riviere.berge-aux-saules'), 'berge-aux-saules')
e = faire(H, faire(H, e, 'poser-un-tronc', 'pose'), 'poser-un-tronc', 'pose')
garder('pont-C-2-troncs', 'pont.html', poser(H, e), { lieu: 'riviere.berge-aux-saules', troncs: 2, pret: true }, { ou: 'C' })
e = faire(H, aller(H, dispute, 'riviere.grenier'), 'au-grenier')
for (const [m, debut] of Object.entries(PONT_TROIS_VOIES.MORCEAUX).slice(0, 3)) e = poser(H, faire(H, e, `recoller.${m.slice(8)}`, (y) => issueAt(H, waiting(H, y, c)!.pas as Geste, debut)))
garder('pont-grenier-3-morceaux', 'pont.html', e, { ici: 'riviere.grenier', morceaux: 3, pret: true }, { ou: 'grenier' })
const apres = apresLaTempete(AVENTURE, c, p0, true, PONT_TROIS_VOIES.MORCEAUX)
garder('pont-apres-tempete', 'pont.html#apres-tempete=plan', aller(H, apres, 'riviere.rive-ouest'), { ici: 'riviere.rive-ouest', pret: true }, { ou: 'rive' })
garder('pont-chantier-3', 'pont.html', reconcilier(H, c, apres, 3), { chantierATrois: 3, reconcilies: true, pret: true }, { ou: 'rive' })
garder('pont-reconcilies', 'pont.html', reconcilier(H, c, apres), { reconcilies: true, pret: true }, { ou: 'rive' })

// La rive est : à la halte, le soir (le baromètre), à la lisière.
const D = depart(H, c, 'pont')
const halte = poser(H, aller(H, D.etat, 'riviere.rive-est'))
garder('rive-est-halte', 'rive-est.html#arrivee=pont', halte, { montre: 'riviere.rive-est', pret: true })
// La deuxième partie finie en ligne (src/parties.ts) : la suite s'est ouverte, Plume est à la halte.
garder('rive-est-reveil', 'rive-est.html#arrivee=pont', halte, { montre: 'riviere.rive-est', pret: true }, { reveil: true, dits: [] })
e = halte
while (e.moment !== 'soir') e = play(H, e, c, { type: 'attendre', jusqua: 'soir' })
garder('rive-est-soir', 'rive-est.html#arrivee=pont', e, { montre: 'riviere.rive-est', soir: 1, pret: true })
garder('rive-est-lisiere', 'rive-est.html#arrivee=pont', aller(H, halte, 'foret.lisiere'), { montre: 'foret.lisiere', pret: true })

// La nuit : à la poste, une veille faite, l'alpage prévenu, un aide posé ; puis le matin.
const fairN = (x: Etat, m: string, i: string) => filer(step(HN, filer(jouerMoment(x, m)), cn, i))
let n = filer(partieDeNuit('B'))
n = fairN(fairN(n, 'partir-en-veille', 'port'), 'veille.port', 'fait')
n = fairN(fairN(n, 'prevenir-la-haut', 'alpage'), 'placer.capitaine', 'port')
// (Entre deux veilles, l'équipe est posée : le message suivant arrive tout de suite, et l'enfant choisit où aller.)
garder('nuit-une-veille', 'nuit.html#voie=B', n, { attente: 'choix', veilles: 1 }, {}, { voie: 'firmin' })
garder('nuit-matin', 'nuit.html#voie=B', filer(auDernierGeste('B')), { passee: true, attente: 'geste' }, {}, { voie: 'firmin' })
// La troisième partie finie en ligne (src/parties.ts) : gardée à la récompense, le matin n'a pas dit un mot ; il se joue quand la suite s'ouvre.
let bord = auDernierGeste('B')
while (!bord.faits['tempete.passee']) bord = step(HN, bord, cn)
garder('nuit-reveil', 'nuit.html#voie=B', bord, { passee: true, attente: 'geste' }, { reveil: true }, { voie: 'firmin' })

// Là-haut : dans la forêt, à l'alpage, le soir à l'observatoire.
const L = partieDeLaHaut({ voie: 'A', alpage: 'protege', observatoire: 'protege', pomme: true })
const haut = filer(begin(HN, L.etat, cn, L.arrivee))
const lieu = (x: string) => { let r = filer(haut); if (r.enCours) r = leave(HN, r, cn); for (const a of cheminVers(r, x)) r = filer(begin(HN, r, cn, a)); return r }
for (const x of ['foret.murmures', 'montagne.alpage', 'montagne.observatoire']) {
  try { garder(`montagne-${x.split('.')[1]}`, 'montagne.html#voie=A&alpage=protege&observatoire=protege&pomme=1', lieu(x), { montre: x, attente: 'toucher' }, {}, { voie: 'augustin' }) }
  catch (f) { console.error(`(${x} : ${String(f)})`) }
}

// L'enquête (lot RE) : le premier matin à la poste, au village, le matin du nom, le trou ouvert, chez Mamie, chez Pépin, son
// poème porté. Les mêmes parties servent à rejouer la chaîne entière (outils/jouer-mystere.cjs).
const NUIT = { voie: 'A', alpage: 'protege', observatoire: 'protege', pomme: true, poeme: true } as const
const POSTE = 'poste-mystere.html'
garder('mystere-matin', POSTE, partieDuMystere(NUIT, 'matin'), { lieu: 'village.poste', main: true })
garder('mystere-village', 'tournee.html#enquete', allerE(partieDuMystere(NUIT, 'matin'), 'village.place'), { lieu: 'village.place', pret: true })
garder('mystere-nom', POSTE, partieDuMystere(NUIT, 'nom'), { lieu: 'village.poste', main: true })
garder('mystere-nom-sans-poeme', POSTE, partieDuMystere({ ...NUIT, poeme: false }, 'nom'), { lieu: 'village.poste', main: true })
garder('mystere-trou', POSTE, partieDuMystere(NUIT, 'descente'), { lieu: 'village.poste', main: true, vue: 'large' })
// L'enquête finie d'un bout à l'autre (secret gardé, poème porté), l'horloge toujours arrêtée : la page donne la récompense, puis la fête.
const finie = ['le-dire-a-barnabe', 'margot-veut-savoir', 'c-est-un-secret', 'et-celui-la'].reduce((e, m) => (listActions(HN, e, cn).some((a) => a.type === 'jouer' && a.moment === m) ? finishMoment(HN, jouerMoment(e, m), cn) : e), allerE(partieDuMystere(NUIT, 'secret'), 'village.poste'))
garder('mystere-fini', POSTE, chezPepin(finie), { lieu: 'village.poste' })
garder('mystere-terrier', 'descente.html', partieDuMystere(NUIT, 'secret'), { lieu: 'grottes.terrier', attente: 'toucher' })
garder('mystere-pepin', 'montagne.html#pepin', partieDePepin(NUIT), { montre: 'foret.murmures', attente: 'toucher' })
garder('mystere-poeme', 'tournee.html#enquete', partieDuPoeme(NUIT, 'signer'), { lieu: 'village.place', pret: true })

// L'horloge détraquée : la notice lue, on cherche la roue ; puis deux gestes de la notice faits, dans la tour.
const O = partieDeLHorloge('dino', null, 'tour'), tour = filer(begin(HN, O, cn, { type: 'aller', vers: 'village.tour-de-l-horloge' }))
garder('horloge-gare', 'horloge.html', partieDeLHorloge('owl', null, 'roue'), { lieu: 'village.gare', attente: 'toucher', but: 'la-notice' }, {}, { voie: 'augustin' })
const geste = (x: Etat, id: string) => { const y = jouerMoment(x, 'remonter-l-horloge'); return filer(step(HN, y, cn, issueInOrder(HN, y, waiting(HN, y, cn)!.pas as Geste, id))) }
garder('horloge-deux-gestes', 'horloge.html', geste(geste(tour, 'poser-la-roue'), 'fermer-la-porte'), { lieu: 'village.tour-de-l-horloge', attente: 'geste', geste: 'mecanisme' }, {}, { voie: 'firmin' })
console.log(JSON.stringify(parties))
