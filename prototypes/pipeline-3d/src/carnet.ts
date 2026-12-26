// Le carnet de la fête : quatre cases (une lumière, un gâteau, de la musique, des invités : ce que Barnabé a dit en le
// donnant, src/adventure/histoire/prologue.ts). À la fin de chaque journée, ce que l'histoire a fait trouver s'y range.
// Une page 3D fabrique sa propre partie et ne sait pas ce qu'ont laissé les autres : le carnet est donc une TRACE du
// registre (src/annexes.ts), où chaque journée ajoute les siennes. Sans écran ici (essayé dans carnet.test.ts).
import type { Etat } from '../../../src/adventure/noyau/types'
import type { Journee } from './fin-journee.textes'

export const CASES = [
  { id: 'lumiere', nom: 'une lumière' },
  { id: 'gateau', nom: 'un gâteau' },
  { id: 'musique', nom: 'de la musique' },
  { id: 'invites', nom: 'des invités' },
] as const
export type Case = (typeof CASES)[number]['id']
/** Ce qui peut s'y ranger, et la journée qui le donne. `piste` : dessiné au crayon, on sait seulement où chercher ; sinon en couleurs. */
export const TROUVAILLES = {
  recette: { case: 'gateau', jour: 'tournee' },             // la recette rendue à Rosalie (tournée)
  lait: { case: 'gateau', jour: 'la-haut' },                // le lait promis par Gisèle (là-haut)
  amis: { case: 'invites', jour: 'tournee' },               // ceux à qui Plume a porté une lettre (tournée)
  ile: { case: 'invites', jour: 'nuit' },                   // ceux qui ont veillé ensemble (la nuit de tempête)
  gisele: { case: 'invites', jour: 'la-haut' },             // Gisèle a lu la lettre de Rosalie
  rose: { case: 'lumiere', jour: 'la-haut' },               // la lumière rose des miroirs entiers
  guirlande: { case: 'lumiere', jour: 'la-haut' },          // les éclats des miroirs, en guirlande
  poeme: { case: 'musique', jour: 'la-haut', piste: true }, // le poème bleu signé d'une note
  tarte: { case: 'gateau', jour: 'enquete' },               // la tarte aux mûres promise par Rosalie (l'enquête)
  pepin: { case: 'musique', jour: 'enquete' },              // Pépin rencontré, son poème signé ou non
} as const satisfies Record<string, { case: Case; jour: Journee; piste?: boolean }>
export type Trouvaille = keyof typeof TROUVAILLES
export const estTrouvaille = (x: unknown): x is Trouvaille => typeof x === 'string' && Object.hasOwn(TROUVAILLES, x)

/** Ce que l'histoire a fait trouver ce jour-là, d'après le moteur de la page. */
export function trouvaillesDe(jour: Journee, e: Etat): Trouvaille[] {
  const oui = (f: string) => e.faits[f] === true
  const l: [Trouvaille, boolean][] = jour === 'tournee' ? [['recette', oui('rosalie.a-retrouve-sa-recette')], ['amis', true]]
    : jour === 'nuit' ? [['ile', true]]
    : jour === 'enquete' ? [['tarte', oui('rosalie.tarte-offerte')], ['pepin', oui('pepin.rencontre')]]
    : jour === 'horloge' || jour === 'traversee' ? []
    : [['rose', e.faits['fete.lumiere'] === 'rose'], ['guirlande', e.faits['fete.lumiere'] === 'guirlande'], ['lait', oui('gisele.promet-le-lait')], ['poeme', e.sait.includes('indice.poeme-bleu')], ['gisele', oui('fete.invite.gisele')]]
  return l.filter(([, v]) => v).map(([t]) => t)
}
const ORDRE: Journee[] = ['tournee', 'traversee', 'nuit', 'la-haut', 'enquete', 'horloge']
/** Ce que les journées d'AVANT ont laissé dans la trace. Le reste vient d'une autre partie (une page rouverte par un lien
 *  direct, une journée rejouée) : une case ne doit pas se remplir pour ce que l'enfant n'a pas fait. */
export const desJoursDAvant = (jour: Journee, l: Trouvaille[]): Trouvaille[] => l.filter((t) => ORDRE.indexOf(TROUVAILLES[t].jour) < ORDRE.indexOf(jour))
/** Dans l'ordre des cases (elles se remplissent l'une après l'autre), sans doublon. */
export const ranger = (l: Trouvaille[]): Trouvaille[] => CASES.flatMap((c) => [...new Set(l)].filter((t) => TROUVAILLES[t].case === c.id))
