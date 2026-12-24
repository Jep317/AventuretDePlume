// La grande horloge de la gare, partout où on la voit en dehors de son chapitre (lot JH3, 24/12) : la rue de Mirabou de la
// tournée et le quai du petit train la montrent à l'heure avant la tempête, arrêtée à 11 h 30 après, et comme l'enfant l'a
// réparée ensuite (juste, ou en retard de dix minutes avec la roue de bois). Tout vient du souvenir de la partie.
import type { EtatHorloge } from './gare-monde'
import { souvenirs, type Souvenirs } from './souvenirs'

/** Il est à peu près cette heure-là (minutes). */
export const heureDuMoment = (moment: string): number => (moment === 'matin' ? 9 : moment === 'soir' ? 19 : 16) * 60

/** `apres` : la page sait que la tempête est passée ; sinon on le voit aux bilans de la nuit. */
export function etatDeLHorloge(apres = false, s: Pick<Souvenirs, 'fait' | 'bilan'> = souvenirs): EtatHorloge {
  const e = s.fait('horloge.etat')
  if (e === 'juste' || e === 'lente') return e
  const passee = apres || (['port', 'boulangerie', 'riviere', 'alpage', 'observatoire'] as const).some((l) => s.bilan(l))
  return passee ? 'arretee' : 'juste'
}
/** L'enfant l'a remontée : elle sonne sur le village. */
export const horlogeReparee = (s: Pick<Souvenirs, 'fait'> = souvenirs): boolean => s.fait('horloge.etat') === 'juste' || s.fait('horloge.etat') === 'lente'
