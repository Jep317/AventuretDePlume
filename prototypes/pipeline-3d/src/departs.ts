// Jouer UN défi de l'histoire, sans rejouer ce qui le précède (page de relecture, 23/12) : `jouer.html#depart=<id>`.
// Chaque départ fabrique, par le moteur (rien n'est posé à la main dans l'état), le point de reprise que l'enfant aurait
// juste avant ce défi (src/reprise.ts) ; la page du tableau se remonte d'après lui, comme pour une partie reprise. Quand
// `fini` est vrai, jouer.ts propose de rejouer. Rien n'est gardé. Chargé seulement à la demande.
// Un défi ajouté à l'histoire ajoute son départ ici (essai : src/departs.test.ts), puis sa ligne dans outils/relecture/defis.ts.
import { begin, leave, listActions, play, start, step, waiting } from '../../../src/adventure/noyau/actions'
import { newGame } from '../../../src/adventure/noyau/etat'
import { search } from '../../../src/adventure/noyau/explorer'
import { upToTranche } from '../../../src/adventure/noyau/tranche'
import type { Contexte, Etat, Histoire } from '../../../src/adventure/noyau/types'
import { AVENTURE } from '../../../src/adventure/histoire'
import { PONT_TROIS_VOIES } from '../../../src/adventure/histoire/pont'
import { apresLaTempete, reconcilier } from './apres-tempete'
import { partieDeLaHaut } from './montagne-partie'
import { partieDePepin } from './mystere-partie'
import { auDernierGeste, cheminVers, filer, H as TOUT, ctx, jouerMoment, partieDeNuit } from './nuit-partie'
import { depart as versLaRiveEst } from './rive-est-depart'

const c: Contexte = ctx
const VILLAGE = upToTranche(AVENTURE, 1), RIVIERE = upToTranche(AVENTURE, 3)

const avancer = (h: Histoire, e: Etat): Etat => { while (waiting(h, e, c) && !['geste', 'choix'].includes(waiting(h, e, c)!.pas.t)) e = step(h, e, c); return e }
/** Un moment que le moteur propose, puis les issues de ses gestes. */
function faire(h: Histoire, e: Etat, moment: string, ...issues: string[]): Etat {
  const a = listActions(h, e, c).find((x) => x.type === 'jouer' && x.moment === moment)
  if (!a) throw new Error(`départ : le moteur ne propose pas « ${moment} »`)
  e = avancer(h, begin(h, e, c, a))
  for (const i of issues) e = avancer(h, step(h, e, c, i))
  return e
}
const aller = (h: Histoire, e: Etat, ...lieux: string[]): Etat => { for (const l of lieux) if (e.lieu !== l) e = avancer(h, begin(h, e, c, { type: 'aller', vers: l })); return e }
function mener(h: Histoire, e: Etat, but: (e: Etat) => boolean, jourMax = 2): Etat {
  const chemin = search(h, c, { depuis: e, but, jourMax })
  if (!chemin) throw new Error('départ : but introuvable')
  for (const a of chemin) e = play(h, e, c, a)
  return e
}
/** Un moment resté ouvert sur un geste : on le referme, comme la page. */
const poser = (h: Histoire, e: Etat): Etat => (e.enCours ? leave(h, e, c) : e)
export const propose = (h: Histoire, e: Etat, moment: string): boolean => listActions(h, e, c).some((a) => a.type === 'jouer' && a.moment === moment)
const joues = (...moments: string[]) => (e: Etat): boolean => moments.every((m) => e.joues[m])

// ─── Le village ───
const neuve = () => start(VILLAGE, newGame(VILLAGE, c.compagnon, 7), c)
const LETTRES_A_TROUVER: [string, string, ...string[]][] = [
  ['lettre-sous-le-banc', 'dessous', 'village.place'], ['lettre-du-tilleul', 'trouvee', 'village.rue-de-mirabou'], ['lettre-de-la-fenetre', 'trouvee', 'village.place', 'village.boulangerie'],
  ['lettre-des-caisses', 'trouvee', 'village.place', 'port.quai'], ['lettre-du-filet', 'trouvee', 'port.bout-du-quai'],
]
const triFini = () => mener(VILLAGE, neuve(), (e) => !!e.joues['fin-du-tri'] && e.lieu === 'village.poste')
function toutesTrouvees(): Etat {
  let e = triFini()
  for (const [moment, issue, ...lieux] of LETTRES_A_TROUVER) { e = aller(VILLAGE, e, ...lieux); if (!e.joues[moment]) e = faire(VILLAGE, e, moment, issue) }
  return aller(VILLAGE, e, 'port.quai', 'village.place', 'village.rue-de-mirabou')
}

// ─── La rivière ───
function surLaPlace(): Etat {
  let e = start(RIVIERE, newGame(RIVIERE, c.compagnon, 7), c)
  for (const a of search(upToTranche(AVENTURE, 2), c, { depuis: e, but: (x) => x.faits.prologue === 'fini', jourMax: 3 }) ?? []) e = play(RIVIERE, e, c, a)
  return e.lieu === 'village.place' ? e : play(RIVIERE, e, c, { type: 'aller', vers: 'village.place' })
}
const apresLaDispute = () => poser(RIVIERE, faire(RIVIERE, aller(RIVIERE, surLaPlace(), 'riviere.rive-ouest'), 'la-dispute'))
const chezFirmin = () => faire(RIVIERE, aller(RIVIERE, apresLaDispute(), 'riviere.hutte'), 'chez-firmin')
const leLendemain = (plan: boolean) => aller(RIVIERE, apresLaTempete(AVENTURE, c, surLaPlace(), plan, PONT_TROIS_VOIES.MORCEAUX), 'riviere.rive-ouest')

// ─── La nuit, puis là-haut ───
const jouerTout = (e: Etat, ...moments: string[]): Etat => { for (const m of moments) { const a = listActions(TOUT, e, c).find((x) => x.type === 'jouer' && x.moment === m); if (!a) throw new Error(`départ : le moteur ne propose pas « ${m} »`); e = play(TOUT, e, c, a) } return e }
const monter = (e: Etat, lieu: string): Etat => { for (const a of cheminVers(e, lieu)) e = filer(begin(TOUT, e, c, a)); return e }
const laHaut = (lieu: string): Etat => { const L = partieDeLaHaut({ voie: 'A', alpage: 'protege', observatoire: 'protege', pomme: true }); return monter(poser(TOUT, filer(begin(TOUT, L.etat, c, L.arrivee))), lieu) }
/** Le soir, les deux lettres de là-haut remises : il ne reste que le télescope. */
function avantLeTelescope(): Etat {
  let e = jouerTout(laHaut('foret.murmures'), 'poeme-bleu', 'le-tronc-creux')
  e = jouerTout(monter(e, 'montagne.alpage'), 'livrer.gisele', 'mot-de-gisele', 'la-pomme-de-chevrette')
  e = monter(e, 'montagne.observatoire')
  while (e.moment !== 'soir') e = play(TOUT, e, c, { type: 'attendre', jusqua: e.moment === 'matin' ? 'apres-midi' : 'soir' })
  return jouerTout(e, 'reveiller-anatole', 'livrer.anatole')
}

export interface Depart {
  /** La page du tableau, avec son adresse. */
  page: string
  titre: string
  etat: () => Etat
  /** Ce que la page sait et que le moteur ne sait pas (le `plus` de src/reprise.ts). */
  plus?: Record<string, unknown>
  /** Le défi est fait. Sans lui : le tableau se joue jusqu'à sa fin. */
  fini?: (e: Etat) => boolean
}
const BARRAGE = Object.keys(PONT_TROIS_VOIES.PLACES_DU_BARRAGE).map((x) => `monter.${x.slice(8)}`)
const SAULES = ['saule-1', 'saule-2', 'saule-3']
const NUIT = 'nuit.html#voie=B', MONTAGNE = 'montagne.html#voie=A&alpage=protege&observatoire=protege&pomme=1'
export const DEPARTS: Record<string, Depart> = {
  casier: { page: 'tri.html', titre: 'Le tri au casier', etat: () => mener(VILLAGE, neuve(), joues('la-sacoche')), fini: joues('trier.l1', 'trier.l2', 'trier.l3') },
  'lettres-envolees': { page: 'tournee.html', titre: 'Les lettres envolées', etat: () => aller(VILLAGE, triFini(), 'village.place'), fini: joues(...LETTRES_A_TROUVER.map(([m]) => m)) },
  'lettres-a-rendre': { page: 'tournee.html', titre: 'À qui est cette lettre ?', etat: toutesTrouvees, fini: joues('livrer.l1', 'livrer.l2', 'livrer.l3', 'livrer.l4', 'livrer.l5', 'remettre.recette', 'remettre.l7', 'remettre.l8') },
  notice: { page: 'pont.html', titre: 'La notice d’Augustin', etat: () => poser(RIVIERE, faire(RIVIERE, apresLaDispute(), 'lire-la-notice')), plus: { ou: 'A', posees: [] }, fini: (e) => e.faits['pont.etat'] === 'repare' },
  fagots: { page: 'pont.html', titre: 'Les fagots de Firmin', etat: () => poser(RIVIERE, chezFirmin()), plus: { ou: 'B', fagots: [] }, fini: (e) => !!e.joues['le-plan-du-barrage'] || propose(RIVIERE, e, 'le-plan-du-barrage') },
  barrage: {
    page: 'pont.html', titre: 'Le plan du barrage', plus: { ou: 'B', fagots: SAULES }, fini: joues(...BARRAGE),
    etat: () => { let e = chezFirmin(); for (let i = 0; i < 3; i++) e = faire(RIVIERE, e, 'poser-un-fagot', 'saule'); return poser(RIVIERE, faire(RIVIERE, e, 'le-plan-du-barrage')) },
  },
  grenier: { page: 'pont.html', titre: 'Le plan déchiré', etat: () => poser(RIVIERE, faire(RIVIERE, aller(RIVIERE, apresLaDispute(), 'riviere.grenier'), 'au-grenier')), plus: { ou: 'grenier' }, fini: joues('plan-recolle') },
  radeau: { page: 'pont.html', titre: 'Le radeau des écureuils', etat: () => poser(RIVIERE, faire(RIVIERE, aller(RIVIERE, apresLaDispute(), 'riviere.berge-aux-saules'), 'berge-aux-saules')), plus: { ou: 'C' } },
  passe: { page: 'pont.html#apres-tempete=plan', titre: 'Le vieux plan', etat: () => leLendemain(true), plus: { ou: 'rive' }, fini: joues('proposer-la-passe') },
  'chantier-a-trois': { page: 'pont.html#apres-tempete=plan', titre: 'Le chantier à trois', etat: () => aller(RIVIERE, reconcilier(AVENTURE, c, leLendemain(true), 0), 'riviere.hutte'), plus: { ou: 'rive' }, fini: joues('pont-partage') },
  'deux-mots': { page: 'pont.html#apres-tempete', titre: 'Les deux mots', etat: () => leLendemain(false), plus: { ou: 'rive' }, fini: joues('les-deux-mots') },
  barometre: {
    page: 'rive-est.html#arrivee=pont', titre: 'Le baromètre',
    etat: () => { let e = poser(RIVIERE, aller(RIVIERE, versLaRiveEst(RIVIERE, c, 'pont').etat, 'riviere.rive-est')); while (e.moment !== 'soir') e = play(RIVIERE, e, c, { type: 'attendre', jusqua: 'soir' }); return e },
  },
  'plan-de-la-nuit': { page: NUIT, titre: 'Le plan de la nuit', etat: () => filer(partieDeNuit('B')) },
  'deuxieme-lettre': { page: NUIT, titre: 'La deuxième lettre violette', etat: () => filer(auDernierGeste('B')) },
  foret: { page: MONTAGNE, titre: 'Dans la forêt des Murmures', etat: () => laHaut('foret.murmures'), fini: joues('poeme-bleu', 'le-tronc-creux') },
  balancoire: { page: MONTAGNE, titre: 'La balançoire des écureuils', etat: () => jouerTout(laHaut('foret.murmures'), 'poeme-bleu', 'le-tronc-creux'), fini: joues('mot-de-gisele') },
  alpage: { page: MONTAGNE, titre: 'Chez Gisèle', etat: () => laHaut('montagne.alpage'), fini: joues('mot-de-gisele', 'la-pomme-de-chevrette') },
  observatoire: { page: MONTAGNE, titre: 'Chez le professeur Anatole', etat: () => laHaut('montagne.observatoire'), fini: joues('livrer.anatole') },
  luge: { page: MONTAGNE, titre: 'Le télescope, puis la luge', etat: avantLeTelescope, fini: joues('retour-de-la-montagne') },
  'poeme-de-pepin': { page: `${MONTAGNE}&pepin`, titre: 'Le poème de Pépin', etat: () => partieDePepin({ voie: 'A', alpage: 'protege', observatoire: 'protege', pomme: true }), fini: joues('pepin-confie-son-poeme') },
  indices: { page: MONTAGNE, titre: 'Le tableau d’enquête', etat: () => jouerTout(avantLeTelescope(), 'au-telescope') },
}
