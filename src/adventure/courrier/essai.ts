import { DEFAULT_DICTEES } from '../../data/dictees'
import type { Histoire } from '../noyau/types'
import { parcelOf, type LettreDuJour } from '../socle/courrier'
import { dictableWords, type DicteeDuJeu, type Surete } from '../socle/dictables'
import { waitingIds, withMail, type Bureau, type Courrier } from './fiches'

/**
 * Le courrier D'ESSAI : sept courriers pour éprouver les trois sortes dans le
 * vrai village, à l'écran d'essai seulement. Ce ne sont PAS des textes du jeu.
 *
 * Les cinq lettres sont des lettres d'exemple du document « Courrier du jour :
 * dix lettres d'exemple à relire » (fichier outils/aventure/lettres-brouillon.json),
 * recopiées mot pour mot : elles attendent la relecture de Jérémie. Rien d'ici
 * n'entre dans l'aventure (`histoire/index.ts` ne lit pas ce fichier) ; un test
 * vérifie que les textes sont bien ceux du brouillon.
 */
const DICTEES: readonly DicteeDuJeu[] = DEFAULT_DICTEES

const lettre = (id: string, texte: string, ...mots: string[]): LettreDuJour => {
  const m = mots.map((x) => ({ dictee: x.split('/')[0], mot: x.split('/')[1] }))
  return { id, dictees: [...new Set(m.map((x) => x.dictee))], mots: m, texte }
}

const dictee = (id: string) => DICTEES.find((d) => d.id === id) as DicteeDuJeu

export const COURRIER_D_ESSAI: Courrier[] = [
  // Lettres à porter : rien ne dit à qui, sauf le texte.
  { sorte: 'a-porter', pour: 'barnabe', lettre: lettre('d1-2', 'Mon frère, il y a un lit pour toi chez moi. Ferme la poste et arrive mardi avec ton sac.', 'd1/il-y-a', 'd1/lit', 'd1/mardi', 'd1/avec') },
  { sorte: 'a-porter', pour: 'milo', lettre: lettre('d3-2', 'Tu es un bon garçon. Je te donne une belle fleur pour Mila.', 'd3/garcon', 'd3/belle', 'd3/fleur') },
  // Petits mots : un lieu ; un lieu et un moment ; un lieu, un jour et un moment.
  { sorte: 'petit-mot', ou: 'village.place', sur: 'fontaine', leurres: ['banc', 'caisses'], lettre: lettre('d3-1', 'Plume, mon ballon est dans la fontaine ! Alors, tu vas m’aider ?', 'd3/ballon', 'd3/alors') },
  { sorte: 'petit-mot', ou: 'village.rue-de-mirabou', sur: 'lucien', quand: ['soir'], lettre: lettre('d2-3', 'Plume, le jour, je dors beaucoup. Passe le soir, pas plus tôt !', 'd2/jour', 'd2/beaucoup', 'd2/plus') },
  { sorte: 'petit-mot', ou: 'village.place', sur: 'fontaine', jour: 'mardi', quand: ['soir'], leurres: ['banc', 'caisses'], lettre: lettre('d1-1', 'Plume, mardi, il y a un repas à la fontaine. Passe le soir !', 'd1/mardi', 'd1/il-y-a', 'd1/repas') },
  // Colis : aucun texte, un mot de la dictée à écrire sur l'étiquette.
  { sorte: 'colis', colis: parcelOf('colis-d1', dictee('d1')) },
  { sorte: 'colis', colis: parcelOf('colis-d2', dictee('d2')) },
]

/** À la poste, par Barnabé, trois par jour, dès que Plume a la sacoche. */
export const BUREAU_D_ESSAI: Bureau = { lieu: 'village.poste', ancre: 'barnabe', parJour: 3, tranche: 1, si: { evenement: 'sacoche.recue' } }

/** Une histoire avec le courrier d'essai en plus. */
export const withTrialMail = (h: Histoire): Histoire => withMail(h, COURRIER_D_ESSAI, BUREAU_D_ESSAI, DICTEES)

/**
 * Ce que l'essai passe au moteur pour un enfant : dans l'essai, tout doit
 * pouvoir arriver, donc les dictées du courrier d'essai comptent pour deux
 * étoiles au moins. La sûreté des mots, elle, est bien celle de l'enfant.
 */
export function trialMailOf(dictees: DicteeDuJeu[], etoiles: Record<string, number>, surete: Surete, graine: number): { dictables: string[]; arrivages: string[] } {
  const duCourrier = [...new Set(COURRIER_D_ESSAI.flatMap((c) => (c.sorte === 'colis' ? c.colis.dictees : c.lettre.dictees)))]
  const ouvertes = { ...etoiles, ...Object.fromEntries(duCourrier.map((d) => [d, Math.max(2, etoiles[d] ?? 0)])) }
  return { dictables: dictableWords(dictees, ouvertes, surete, graine), arrivages: waitingIds(COURRIER_D_ESSAI, { etoiles: ouvertes, surete, graine }) }
}
