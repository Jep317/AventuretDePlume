import { describe, expect, it } from 'vitest'
import { COMPARER } from '../../../src/adventure/histoire/mystere'
import { listActions, waiting } from '../../../src/adventure/noyau/actions'
import type { Etat } from '../../../src/adventure/noyau/types'
import textes from '../scene/comparer.textes.json'
import { ETAPES, partieDePepin, partieDuMystere, type Enquete, type Etape } from './mystere-partie'
import { ctx, H, type VoieNuit } from './nuit-partie'

const NUIT: Enquete = { voie: 'A', alpage: 'protege', observatoire: 'protege', pomme: true, poeme: true }
const proposes = (e: Etat) => listActions(H, e, ctx).map((a) => (a.type === 'jouer' ? a.moment : a.type === 'aller' ? `→${a.vers}` : a.type))
/** À chaque étape : où l'on est, quand, et ce que l'enfant peut faire. */
const ATTENDU: Record<Etape, [lieu: string, moment: string, propose: string]> = {
  soir: ['village.poste', 'soir', 'au-tableau.berenice-etoiles'],
  matin: ['village.poste', 'matin', 'pousser-le-meuble'],
  indices: ['village.poste', 'matin', 'guetter-ce-soir'],
  guet: ['village.poste', 'soir', 'se-cacher'],
  nom: ['village.poste', 'matin', 'deviner.berenice'],
  descente: ['village.poste', 'matin', '→village.sous-la-poste'],
  secret: ['grottes.terrier', 'matin', '→grottes.galerie'],
}

describe('la partie que les pages du mystère fabriquent', () => {
  for (const etape of ETAPES) it(`« ${etape} » attend l'enfant au bon endroit`, () => {
    const e = partieDuMystere(NUIT, etape)
    expect([e.lieu, e.moment, waiting(H, e, ctx)]).toEqual([...ATTENDU[etape].slice(0, 2), null])
    expect(proposes(e)).toContain(ATTENDU[etape][2])
  })

  for (const voie of ['B', 'passe', 'aucune'] as VoieNuit[]) it(`voie ${voie}, montagne abîmée, sans pomme ni poème : va jusqu’au secret, et jusqu’à Pépin`, () => {
    const nuit: Enquete = { voie, alpage: 'abime', observatoire: 'abime', pomme: false, poeme: false }
    expect(partieDuMystere(nuit, 'secret').faits['mystere.resolu']).toBe(true)
    expect(proposes(partieDePepin(nuit))).toContain('poser-le-poeme')
  }, 20_000)

  it('les phrases de la comparaison sont celles du geste (scene/comparer.textes.json)', () => {
    const t = textes.ecritures
    const jeu = { question: t.question, relance: t.relance, pareil: t.pareil, different: t.different, aides: t.aides, fin: t.fin }
    const moteur = { question: COMPARER.question, relance: COMPARER.relance, pareil: COMPARER.boutons['la-meme'], different: COMPARER.boutons['pas-la-meme'], aides: COMPARER.aides, fin: { pareil: COMPARER.fin['la-meme'], different: COMPARER.fin['pas-la-meme'] } }
    expect(JSON.stringify(moteur)).toBe(JSON.stringify(jeu).replace(/'/g, '’'))
  })
})
