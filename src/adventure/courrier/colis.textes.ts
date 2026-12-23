import { DEFAULT_DICTEES } from '../../data/dictees'
import { single } from '../socle/dictables'
import type { Replique } from './fiches'

/**
 * Ce que Barnabé dit pour dicter le mot d'un colis (prototypes/pipeline-3d/src/ecrire.ts) : pour chaque mot d'un seul tenant
 * des dictées, la demande, puis le mot redit lentement. Seulement pour enregistrer les voix (outils/voix/repliques.ts).
 */
const dits = new Map(DEFAULT_DICTEES.flatMap((d) => d.words).reverse().filter((w) => single(w.text)).map((w) => [w.text.trim(), w.say ?? w.text]))
const barnabe = (texte: string): Replique => ({ qui: 'barnabe', texte, emotion: { nom: 'calme', force: 1 } })
export const DICTEES = [...dits.values()].flatMap((m) => [barnabe(`Écris : ${m}.`), { ...barnabe(`${m}.`), emotion: { nom: 'calme' as const, force: 1 as const, nuance: 'lentement' } }])
