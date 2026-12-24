// Essai sans navigateur du matin à la poste (lot JL0) : la nuit jouée par le moteur, puis ce qu'il propose à la poste.
// npx tsx outils/essai-matin-poste.ts [A|B|passe|aucune]
import { begin, listActions, step, waiting } from '../../../src/adventure/noyau/actions'
import type { Etat } from '../../../src/adventure/noyau/types'
import { ctx, filer, H, jouerMoment, partieDeNuit, veiller, type VoieNuit } from '../src/nuit-partie'

const voie = (process.argv[2] ?? 'A') as VoieNuit
let e: Etat = filer(partieDeNuit(voie))
const faire = (m: string, issue: string) => { e = filer(step(H, filer(jouerMoment(e, m)), ctx, issue)) }
for (const p of ['port', 'boulangerie', 'riviere']) { faire('partir-en-veille', p); e = filer(veiller(e, p)) }
const montre = () => console.log(e.lieu, e.moment, '| attend :', waiting(H, e, ctx)?.moment.id ?? '-', '| propose :', listActions(H, e, ctx).map((a) => (a.type === 'jouer' ? a.moment : a.type === 'aller' ? `→${a.vers}` : a.type)).join(', '))
montre()
console.log('sait :', [...e.sait].filter((s) => s.startsWith('indice.')).join(', '))
faire('lire-la-lettre-violette', 'lue')
montre()
console.log('sait :', [...e.sait].filter((s) => s.startsWith('indice.')).join(', '))
