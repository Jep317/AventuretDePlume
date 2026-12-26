// Les parties d'essai du robot du souvenir (outils/jouer-souvenirs.cjs) : deux tableaux repris juste avant leur fin.
// Écrit la liste en JSON sur la sortie.
import type { Etat } from '../../../src/adventure/noyau/types'
import { filer, partieDeNuit } from '../src/nuit-partie'
import { partieDeLaHaut } from '../src/montagne-partie'

/** À la halte, le soir, Margot prévenue : la rive est finit aussitôt. */
const soir = partieDeNuit('aucune')
/** Le soir de la journée là-haut, tous les papiers au tableau : posé à la main, il ne reste que le coffre et le carnet. */
const la = filer(partieDeLaHaut({ voie: 'B', alpage: 'protege', observatoire: 'abime', pomme: true }).etat)
const INDICES = ['poeme-bleu', 'lettres-attachees', 'berenice-etoiles']
const haut: Etat = {
  ...la, lieu: 'village.poste', moment: 'soir', enCours: null,
  faits: { ...la.faits, chevrette: 'clochette', 'fete.lumiere': 'guirlande', 'fete.invite.gisele': true, 'gisele.promet-le-lait': true, ...Object.fromEntries(INDICES.map((i) => [`enquete.pose.${i}`, true])) },
  sait: [...la.sait, ...INDICES.map((i) => 'indice.' + i)],
}
console.log(JSON.stringify({ soir, haut }))
