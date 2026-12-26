// La rive est jouable (lot JR) : d'où l'on arrive. Une partie menée par le moteur jusqu'au pas qui fait arriver Plume
// à la halte, pour chacune des cinq arrivées (Jérémie, 21/12 21 h 53 : « toutes les arrivées mènent à la halte »).
// Rien ici ne touche l'image : la page (rive-est.ts) joue ensuite ce dernier pas et montre ce qui vient.
//   pont        voie A : le pont réparé, on le traverse (le petit train attend au butoir) ;
//   passerelle  voie B : la passerelle des castors, puis le chemin de berge, en amont ;
//   radeau      solution C : le radeau des écureuils accoste au débarcadère, sous la halte ;
//   grottes     solution D : la galerie avec Mamie, la sortie du haut à la lisière, le sentier qui descend ;
//   crique      solution E : le bateau des loutres à la crique de la plage est, le sentier qui monte.
// Les parties sont jouées par le moteur, pas à pas, comme dans les tests des fiches : rien n'est posé à la main.
import { begin, leave, listActions, play, start, step, waiting } from '../../../src/adventure/noyau/actions'
import { issueAt, issueInOrder, type Geste } from '../../../src/adventure/noyau/gestes'
import { PONT_TROIS_VOIES } from '../../../src/adventure/histoire/pont'
import { newGame } from '../../../src/adventure/noyau/etat'
import { search } from '../../../src/adventure/noyau/explorer'
import type { Contexte, Etat, Histoire } from '../../../src/adventure/noyau/types'

export const ARRIVEES = ['pont', 'passerelle', 'radeau', 'grottes', 'crique'] as const
export type Arrivee = (typeof ARRIVEES)[number]

/** Le dernier pas, que la page joue : un déplacement, ou l'issue d'un geste en cours (la sortie de la galerie, l'amarre). */
type Dernier = { aller: string } | { issue: string }
interface Depart { etat: Etat; dernier: Dernier; depuis: string }

const pasAPas = (h: Histoire, e: Etat, c: Contexte) => { while (waiting(h, e, c) && !['geste', 'choix'].includes(waiting(h, e, c)!.pas.t)) e = step(h, e, c); return e }

/** La partie une fois ce dernier pas fait, sans rien montrer. */
export const arrivee = (h: Histoire, c: Contexte, d: Depart): Etat =>
  pasAPas(h, 'aller' in d.dernier ? begin(h, d.etat, c, { type: 'aller', vers: d.dernier.aller }) : step(h, d.etat, c, d.dernier.issue), c)

/** Une partie au lendemain de la fin du prologue, sur la rive ouest (la découverte du pont jouée). */
export function auPont(h: Histoire, c: Contexte): Etat {
  let e = start(h, newGame(h, c.compagnon, 7), c)
  for (const a of search(h, c, { depuis: e, but: (x) => x.faits.prologue === 'fini', jourMax: 2 }) ?? []) e = play(h, e, c, a)
  if (e.lieu !== 'village.place') e = play(h, e, c, { type: 'aller', vers: 'village.place' })
  return pasAPas(h, begin(h, e, c, { type: 'aller', vers: 'riviere.rive-ouest' }), c)
}

/** Jouer un moment proposé, puis ses gestes par leurs issues, dans l'ordre (une issue : une chaîne ; une case visée
 *  par un défi « dans l'ordre » : une fonction qui la trouve). Sans issues : on s'arrête au premier geste. */
export function faire(h: Histoire, c: Contexte, e: Etat, m: string, ...issues: (string | ((e: Etat) => string))[]): Etat {
  const a = listActions(h, e, c).find((x) => x.type === 'jouer' && x.moment === m)
  if (!a) throw new Error(`le moteur ne propose pas « ${m} »`)
  e = pasAPas(h, begin(h, e, c, a), c)
  for (const i of issues) e = pasAPas(h, step(h, e, c, typeof i === 'string' ? i : i(e)), c)
  return e
}
const aller = (h: Histoire, c: Contexte, e: Etat, ...vers: string[]) => { for (const v of vers) e = pasAPas(h, begin(h, e, c, { type: 'aller', vers: v }), c); return e }

/** `e` : la partie à la rive ouest, le pont découvert, si la page l'a déjà. */
export function depart(h: Histoire, c: Contexte, d: Arrivee, e: Etat = auPont(h, c)): Depart {
  const f = (m: string, ...i: (string | ((e: Etat) => string))[]) => (e = faire(h, c, e, m, ...i))
  switch (d) {
    case 'pont': {
      // Voie A (pont-passerelle.test.ts) : la notice, cinq planches dans l'ordre de la notice.
      f('la-dispute')
      f('lire-la-notice')
      for (const nom of ['leo', 'lola', 'lili', 'lino', 'lulu']) {
        if (!e.enCours) f('prendre-une-planche', 'prise')
        else e = pasAPas(h, step(h, e, c, 'prise'), c)
        f('poser-une-planche', (x) => issueInOrder(h, x, waiting(h, x, c)!.pas as Geste, nom))
      }
      if (e.lieu !== 'riviere.rive-ouest') e = aller(h, c, e, 'riviere.rive-ouest')
      return { etat: e, dernier: { aller: 'riviere.rive-est' }, depuis: 'riviere.rive-ouest' }
    }
    case 'passerelle': {
      // Voie B : trois saules (après un sureau et un bouleau), le barrage monté d'après le plan, la passerelle.
      f('la-dispute')
      e = aller(h, c, e, 'riviere.hutte')
      f('chez-firmin')
      for (const bois of ['sureau', 'bouleau', 'saule', 'saule', 'saule']) {
        f('poser-un-fagot', bois)
        if (e.enCours?.moment === 'poser-un-fagot') e = pasAPas(h, leave(h, e, c), c)
      }
      f('le-plan-du-barrage')
      for (const [x, place] of Object.entries(PONT_TROIS_VOIES.PLACES_DU_BARRAGE)) {
        f(`monter.${x.slice(8)}`, (y) => issueAt(h, waiting(h, y, c)!.pas as Geste, place))
        if (e.enCours && waiting(h, e, c)?.pas.t === 'geste') e = pasAPas(h, leave(h, e, c), c)
      }
      if (e.lieu !== 'riviere.hutte') e = aller(h, c, e, 'riviere.hutte')
      return { etat: e, dernier: { aller: 'riviere.rive-est' }, depuis: 'riviere.hutte' }
    }
    case 'radeau': {
      // Solution C (histoire.test.ts) : quatre troncs, attachés (la corde du capitaine si Plume l'a, sinon des lianes), à l'eau.
      e = aller(h, c, e, 'riviere.berge-aux-saules')
      f('berge-aux-saules')
      for (let i = 0; i < 4; i++) f('poser-un-tronc', 'pose')
      if (e.sacoche.includes('corde')) f('attacher-avec-la-corde', 'serre')
      else f('attacher-avec-des-lianes', 'tresse')
      f('pousser-le-radeau', 'a-l-eau')
      if (e.lieu !== 'riviere.berge-aux-saules') e = aller(h, c, e, 'riviere.berge-aux-saules')
      return { etat: e, dernier: { aller: 'riviere.rive-est' }, depuis: 'riviere.berge-aux-saules' }
    }
    case 'grottes': {
      // Solution D : la cloche (trois coups), Mamie guide dans la galerie ; on s'arrête au geste de la sortie.
      e = aller(h, c, e, 'grottes.entree')
      f('entree-des-grottes', 'trois')
      e = aller(h, c, e, 'grottes.galerie')
      f('la-galerie')
      return { etat: e, dernier: { issue: 'sortie' }, depuis: 'grottes.galerie' }
    }
    case 'crique': {
      // Solution E : au ponton, l'horloge des marées, Perle conduit ; on s'arrête au geste de l'amarre.
      e = aller(h, c, e, 'village.place', 'port.quai', 'port.ponton')
      f('au-ponton', 'quatre-heures')
      f('choisir-qui-conduit')
      e = pasAPas(h, step(h, e, c, 'perle'), c)
      f('larguer-l-amarre')
      return { etat: e, dernier: { issue: 'larguee' }, depuis: 'port.ponton' }
    }
  }
}
