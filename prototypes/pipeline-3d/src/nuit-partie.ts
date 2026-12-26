// La nuit de tempête jouée (lot TJ, 21/12) : la partie que la page fabrique pour commencer la nuit, selon la voie du pont.
// Même recette que les tests du moteur (src/adventure/histoire/tempete.test.ts) : une vraie partie jusqu'au pont (le
// prologue, la tournée), puis la voie A jouée (la notice, cinq planches) ou les grottes avec Mamie (la dispute reste
// ouverte : « aucune ») ; B et la passe sont posées à la main sur la partie par les grottes, comme dans les tests.
// Le soir à la halte, le baromètre lu : la partie rendue s'arrête juste avant le retour à la poste (la page le montre).
// Chaque page qui commence après la nuit (la réconciliation à la rive ouest) peut partir de `partieDeNuit` aussi.
import { begin, listActions, play, start, step, waiting } from '../../../src/adventure/noyau/actions'
import { newGame } from '../../../src/adventure/noyau/etat'
import { search } from '../../../src/adventure/noyau/explorer'
import type { Action, Contexte, Etat } from '../../../src/adventure/noyau/types'
import { AVENTURE } from '../../../src/adventure/histoire'
import { VERSION } from './page'

/** Toute l'histoire (la rive est et les grottes sont de la tranche 3). */
export const H = AVENTURE
export const ctx: Contexte = { compagnon: 'owl', portes: [], outils: [], version: VERSION }

/** Les voies du pont, comme la page les nomme (#voie=) : A, B, passe, aucune (C, D, E : la dispute reste ouverte). */
export type VoieNuit = 'A' | 'B' | 'passe' | 'aucune'
export const VOIES: Record<VoieNuit, string> = { A: 'augustin', B: 'firmin', passe: 'partagee', aucune: 'aucune' }

/** La voie d'après l'adresse, sinon d'après le souvenir de la partie (src/souvenirs.ts), sinon A. */
export const voieDeLaNuit = (adresse: string | null, souvenir: string | null): VoieNuit => {
  const l = Object.keys(VOIES) as VoieNuit[]
  return l.find((v) => v === adresse) ?? l.find((v) => VOIES[v] === souvenir) ?? 'A'
}

const enAttente = (e: Etat, c = ctx) => { const w = waiting(H, e, c); return !!w && !['geste', 'choix'].includes(w.pas.t) }
/** Avance tant que le moteur n'attend pas l'enfant (sans rien montrer). */
export function filer(e: Etat, c = ctx): Etat { while (enAttente(e, c)) e = step(H, e, c); return e }
export function jouerMoment(e: Etat, moment: string): Etat {
  const a = listActions(H, e, ctx).find((x) => x.type === 'jouer' && x.moment === moment)
  if (!a) throw new Error(`Le moteur ne propose pas « ${moment} »`)
  return begin(H, e, ctx, a)
}
const aller = (e: Etat, ...vers: string[]) => { for (const v of vers) e = filer(begin(H, e, ctx, { type: 'aller', vers: v })); return e }
const geste = (e: Etat, issue: string) => filer(step(H, e, ctx, issue))

function auPont(): Etat {
  let e = start(H, newGame(H, 'owl', 7), ctx)
  for (const a of search(H, ctx, { depuis: e, but: (x) => x.faits.prologue === 'fini', jourMax: 2 }) ?? []) e = play(H, e, ctx, a)
  if (e.lieu !== 'village.place') e = play(H, e, ctx, { type: 'aller', vers: 'village.place' })
  return aller(e, 'riviere.rive-ouest')
}

/** À qui l'hirondelle a porté le mot : tout droit à Margot (elle préviendra les deux, là-haut), ou à quelqu'un d'autre. */
type MotEnvoye = 'margot' | 'ondine'
/** La partie au début de la nuit : le baromètre vient d'annoncer la tempête, le retour à la poste va commencer. */
export function partieDeNuit(voie: VoieNuit, mot: MotEnvoye = 'ondine'): Etat {
  const base = auPont()
  let e: Etat
  if (voie === 'A') {
    e = filer(jouerMoment(filer(jouerMoment(base, 'la-dispute')), 'lire-la-notice'))
    for (let i = 0; i < 5; i++) e = geste(filer(jouerMoment(geste(filer(jouerMoment(e, 'prendre-une-planche')), 'prise'), 'poser-une-planche')), 'bonne')
  } else {
    e = aller(base, 'grottes.entree')
    e = geste(filer(jouerMoment(e, 'entree-des-grottes')), 'trois')
    e = geste(filer(jouerMoment(aller(e, 'grottes.galerie'), 'la-galerie')), 'sortie')
  }
  if (e.lieu !== 'riviere.rive-est') e = aller(e, 'riviere.rive-est')
  while (e.moment !== 'soir') e = filer(play(H, e, ctx, { type: 'attendre', jusqua: 'soir' }))
  // Les voies posées à la main (comme les tests du moteur) : B, le grand barrage de Firmin ; la passe, déjà réconciliés.
  if (voie === 'B') e = { ...e, faits: { ...e.faits, 'riviere.voie': 'firmin', barrage: 'ferme', passerelle: true } }
  if (voie === 'passe') e = { ...e, faits: { ...e.faits, 'riviere.voie': 'partagee', barrage: 'avec-passe', 'voisins.reconcilies': true } }
  // Le baromètre : on lit « tempête ». Ce qu'il en reste (l'hirondelle, l'alerte de Margot, à la halte) passe sans être montré.
  e = step(H, geste(geste(filer(jouerMoment(e, 'le-barometre')), 'tempete'), 'envoyee'), ctx, mot)
  while (enAttente(e) && waiting(H, e, ctx)!.moment.id === 'le-barometre') e = step(H, e, ctx)
  return e
}

/** La partie comme si Plume avait passé la rivière par le bateau des loutres, conduit par `qui` (mêmes faits que le geste
 *  `larguer-l-amarre` du pont) : au matin, au ponton, les deux loutres en reparlent. */
export function avecLeBateau(e: Etat, qui: 'ondine' | 'perle'): Etat {
  return { ...e, faits: { ...e.faits, 'bateau.conductrice': qui, 'bateau.navette': true, [qui === 'ondine' ? 'perle.a-vu-ondine-naviguer' : 'perle.a-conduit-plume']: true } }
}

/** Le chemin du moteur jusqu'à un lieu (les lieux traversés ne sont pas montrés). */
export function cheminVers(e: Etat, lieu: string, c = ctx): Action[] {
  if (e.lieu === lieu) return []
  const vus = new Set([e.lieu])
  let front: { e: Etat; chemin: Action[] }[] = [{ e, chemin: [] }]
  for (let d = 0; d < 6 && front.length; d++) {
    const suivant: typeof front = []
    for (const f of front) {
      for (const a of listActions(H, f.e, c)) {
        if (a.type !== 'aller' || vus.has(a.vers)) continue
        vus.add(a.vers)
        const chemin = [...f.chemin, a]
        if (a.vers === lieu) return chemin
        suivant.push({ e: filer(play(H, f.e, c, a), c), chemin })
      }
    }
    front = suivant
  }
  throw new Error(`Pas de chemin vers ${lieu} depuis ${e.lieu}`)
}

/** La veille de Plume à un lieu, jouée sans écran : chacun de ses gestes (la boulangerie en a un ou deux) reçoit sa
 *  première issue possible. Rend la partie juste après le dernier geste (à filer pour la suite). */
export function veiller(e: Etat, poste: string): Etat {
  e = filer(jouerMoment(e, `veille.${poste}`))
  for (;;) {
    e = step(H, e, ctx, waiting(H, e, ctx)!.reponses[0])
    const suite = filer(e)
    if (waiting(H, suite, ctx)?.pas.t !== 'geste') return e
    e = suite
  }
}

/**
 * La partie au dernier geste de la nuit (lot JL0, pour essayer vite le matin à la poste : `nuit.html#matin`) : personne
 * n'est posé, Plume veille au port, à la boulangerie et à la rivière ; la partie rendue s'arrête juste après la dernière
 * issue, avant le matin (la page le déroule et le montre).
 */
export function auDernierGeste(voie: VoieNuit, mot?: MotEnvoye): Etat {
  let e = filer(partieDeNuit(voie, mot))
  const POSTES = ['port', 'boulangerie', 'riviere']
  for (const p of POSTES) {
    e = filer(step(H, filer(jouerMoment(e, 'partir-en-veille')), ctx, p))
    e = veiller(e, p)
    if (p !== 'riviere') e = filer(e)
  }
  return e
}
/** Le matin, à la poste, la deuxième lettre violette par terre : pour n'essayer que la lettre et le tableau (nuit.html#lettre). */
export function aLaLettreViolette(voie: VoieNuit): Etat {
  let e = auDernierGeste(voie)
  while (enAttente(e, ctx) && e.enCours?.moment !== 'deuxieme-lettre-violette') e = step(H, e, ctx)
  return e
}
