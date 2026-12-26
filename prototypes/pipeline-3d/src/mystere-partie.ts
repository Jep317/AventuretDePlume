// Le chapitre « Qui écrit en violet ? » (lot EM, 24/12) : la partie que les pages du mystère fabriquent pour commencer à leur
// tableau. Même recette que montagne-partie.ts : le moteur joue tout seul ce qui précède (toujours la bonne réponse), et la
// partie rendue attend l'enfant là où le tableau commence.
//   const D = partieDuMystere({ ...nuit, poeme: true }, 'guet')
// `poeme` : le poème bleu a été ramassé dans la forêt (sinon, il est encore sur le sentier).
import { begin, listActions, play, step } from '../../../src/adventure/noyau/actions'
import { finishMoment } from '../../../src/adventure/noyau/robot'
import type { Action, Etat } from '../../../src/adventure/noyau/types'
import { partieDeLaHaut, type Nuit } from './montagne-partie'
import { cheminVers, ctx, H, jouerMoment } from './nuit-partie'

export interface Enquete extends Nuit { poeme: boolean }
/**
 * Où la partie s'arrête (chaque étape suppose les précédentes) :
 *   soir : à la poste, le soir de « Là-haut », les indices à épingler (avant le bruit sous le plancher)
 *   matin : les trois questions sont posées, rien n'est commencé (JE1, JE2)
 *   indices : le meuble poussé, les écritures comparées, Rosalie et le Capitaine vus
 *   guet : le même soir, « Guetter ce soir » choisi, la cachette à prendre (JE3)
 *   nom : le lendemain, la planche ouverte, « Dis-moi qui c'est » (JE1, tableau 7)
 *   descente : Bérénice nommée, le trou à toucher (JE4)
 *   secret : chez Mamie, tout est dit, le passage est ouvert (JE4, tableau 9)
 */
export const ETAPES = ['soir', 'matin', 'indices', 'guet', 'nom', 'descente', 'secret'] as const
export type Etape = (typeof ETAPES)[number]

const fin = (e: Etat) => finishMoment(H, e, ctx)
const jouer = (e: Etat, ...moments: string[]) => moments.reduce((x, m) => fin(jouerMoment(x, m)), e)
/** Joue ces moments s'ils sont proposés, sinon les saute (le poème jamais ramassé n'a rien à comparer). */
const siPropose = (e: Etat, ...moments: string[]) => moments.reduce((x, m) => (listActions(H, x, ctx).some((a) => a.type === 'jouer' && a.moment === m) ? jouer(x, m) : x), e)
/** Mener Plume jusqu'à `lieu`, sans montrer les lieux traversés (les moments automatiques du chemin se jouent). */
export const aller = (e: Etat, lieu: string) => cheminVers(e, lieu).reduce((x, a) => fin(begin(H, x, ctx, a)), e)
const auSoir = (e: Etat) => { while (e.moment !== 'soir') e = fin(play(H, e, ctx, { type: 'attendre', jusqua: e.moment === 'matin' ? 'apres-midi' : 'soir' })); return e }
const toutAuTableau = (e: Etat) => {
  for (;;) {
    const a = listActions(H, e, ctx).find((x) => x.type === 'jouer' && x.moment.startsWith('au-tableau.'))
    if (!a) return e
    e = fin(begin(H, e, ctx, a))
  }
}

const SUITE: Record<Etape, (e: Etat, n: Enquete) => Etat> = {
  soir: (e, n) => {
    e = aller(e, 'foret.murmures')
    if (n.poeme) e = jouer(e, 'poeme-bleu')
    e = siPropose(jouer(aller(e, 'montagne.alpage'), 'livrer.gisele', 'mot-de-gisele'), 'la-pomme-de-chevrette')
    return jouer(auSoir(aller(e, 'montagne.observatoire')), 'reveiller-anatole', 'livrer.anatole', 'au-telescope')
  },
  matin: toutAuTableau,
  indices: (e) => {
    e = siPropose(jouer(e, 'pousser-le-meuble', 'comparer.lettres-violettes', 'comparer.gisele'), 'comparer.poeme')
    e = jouer(aller(e, 'village.boulangerie'), 'chez-rosalie', 'comparer.rosalie')
    e = jouer(aller(e, 'port.bout-du-quai'), 'la-page-des-gardiens')
    return toutAuTableau(aller(e, 'village.poste'))
  },
  guet: (e) => jouer(e, 'guetter-ce-soir'),
  nom: (e) => jouer(e, 'se-cacher', 'eteindre-la-lampe', 'lire-la-troisieme-lettre'),
  descente: (e) => jouer(e, 'deviner.berenice', 'un-indice-pour-berenice', 'un-indice-pour-berenice'),
  secret: (e) => jouer(aller(aller(e, 'village.sous-la-poste'), 'grottes.terrier'), 'le-brouillon'),
}

export function partieDuMystere(n: Enquete, jusqua: Etape): Etat {
  const la = partieDeLaHaut(n)
  let e = fin(begin(H, la.etat, ctx, la.arrivee))
  for (const x of ETAPES.slice(0, ETAPES.indexOf(jusqua) + 1)) e = SUITE[x](e, n)
  return e
}

// ─── La poste jouable (JE1, src/poste-mystere.ts) ───
/** La partie au tout début d'un de ses deux matins, avant le premier mot de Barnabé : celui des trois questions, ou celui du
 *  nom (sans les visites, que l'enfant n'a pas forcément faites : `accorder` rajoute ce dont il se souvient). */
export function matinALaPoste(n: Enquete, lequel: 'trois-pistes' | 'le-matin-du-nom'): Etat {
  const arret = (e: Etat) => e.enCours?.moment === lequel
  const auBord = (e: Etat, moment: string) => finishMoment(H, jouerMoment(e, moment), ctx, arret)
  if (lequel === 'le-matin-du-nom') return auBord(jouer(partieDuMystere(n, 'matin'), 'pousser-le-meuble', 'guetter-ce-soir', 'se-cacher', 'eteindre-la-lampe'), 'lire-la-troisieme-lettre')
  let e = partieDuMystere(n, 'soir')
  for (let a; !arret(e) && (a = listActions(H, e, ctx).find((x) => x.type === 'jouer' && x.moment.startsWith('au-tableau.'))); ) e = finishMoment(H, begin(H, e, ctx, a), ctx, arret)
  return e
}
/** Ce que les souvenirs ont reposé (src/souvenirs.ts : des faits, des indices) a été joué ailleurs : les moments d'où cela vient
 *  ne se proposent plus. */
export function accorder(e: Etat): Etat {
  const joues = { ...e.joues }, fait = (m: string) => { joues[m] ??= 1 }
  if (e.faits['meuble.pousse']) fait('pousser-le-meuble')
  for (const [indice, moments] of Object.entries({ 'gisele-ecartee': ['comparer.gisele'], 'poeme-ecarte': ['comparer.poeme'], 'rosalie-ecartee': ['chez-rosalie', 'comparer.rosalie'], 'regle-des-gardiens': ['la-page-des-gardiens'] })) if (e.sait.includes('indice.' + indice)) moments.forEach(fait)
  for (const i of e.sait) if (e.faits[`enquete.pose.${i.slice(7)}`] === true) fait(`au-tableau.${i.slice(7)}`)
  return { ...e, joues }
}
/** Essai d'une page seule : ce que les autres pages font jouer. Les visites (Rosalie, le Capitaine), puis le retour à la poste. */
export function lesVisites(e: Etat): Etat {
  e = siPropose(aller(e, 'village.boulangerie'), 'chez-rosalie', 'comparer.rosalie')
  e = siPropose(aller(e, 'port.bout-du-quai'), 'la-page-des-gardiens')
  return aller(e, 'village.poste')
}
/** Et la nuit de guet, jusqu'au bord du matin du nom. */
export const laNuitDeGuet = (e: Etat): Etat =>
  finishMoment(H, jouerMoment(jouer(e, 'se-cacher', 'eteindre-la-lampe'), 'lire-la-troisieme-lettre'), ctx, (x) => x.enCours?.moment === 'le-matin-du-nom')


/** Sous la poste, chez Mamie, et retour : Plume est au fond du trou, prête à remonter tout dire à Barnabé. */
export function laDescente(e: Etat): Etat {
  if (e.faits['mystere.resolu']) return chezPepin(e)          // le passage est connu : il mène à la forêt
  e = jouer(aller(aller(e, 'village.sous-la-poste'), 'grottes.terrier'), 'le-brouillon')
  return begin(H, aller(e, 'village.sous-la-poste'), ctx, { type: 'aller', vers: 'village.poste' })
}
/** La forêt de Pépin (son poème ramassé s'il ne l'était pas), puis Rosalie, et la poste. */
export function chezPepin(e: Etat): Etat {
  e = jouer(siPropose(aller(e, 'foret.murmures'), 'poeme-bleu'), 'poser-le-poeme')
  e = aller(fin(step(H, jouerMoment(e, 'poeme-de-pepin'), ctx, 'signer')), 'village.boulangerie')
  return aller(siPropose(e, 'porter-le-poeme.signe'), 'village.poste')
}

// ─── Pépin (JE5) ───
/** Pour JE5 : l'enquête commencée, Plume à la lisière ; le dernier pas du chemin (la page le joue : Plume entre dans la forêt). */
export function versPepin(n: Nuit): { etat: Etat; arrivee: Action } {
  const e = aller(partieDuMystere({ ...n, poeme: true }, 'matin'), 'foret.lisiere')
  return { etat: e, arrivee: { type: 'aller', vers: 'foret.murmures' } }
}
/** Le pas d'après : dans la forêt des Murmures, la flûte dans le tronc (le poème à poser devant). */
export const partieDePepin = (n: Nuit): Etat => { const v = versPepin(n); return fin(begin(H, v.etat, ctx, v.arrivee)) }
/** Encore après : Pépin a choisi, Plume est au village avec le poème (`soir` : Rosalie est alors sur la place, sinon chez elle). */
export function partieDuPoeme(n: Nuit, facon: 'sans-nom' | 'signer', soir = false): Etat {
  let e = jouer(partieDePepin(n), 'poser-le-poeme')
  e = jouerMoment(e, 'poeme-de-pepin')
  e = aller(fin(step(H, e, ctx, facon)), 'village.place')
  return soir ? auSoir(e) : e
}
