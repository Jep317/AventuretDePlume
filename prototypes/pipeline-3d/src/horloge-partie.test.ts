import { describe, expect, it } from 'vitest'
import { viewValue } from '../../../src/adventure/noyau/etat'
import { ctx, partieDeLaVoie, partieDeLHorloge } from './horloge-partie'
import { H, VOIES, type VoieNuit } from './nuit-partie'

describe('la partie fabriquée par la page de l’horloge', () => {
  it('suit la voie que l’enfant a prise à la rivière : Augustin ne prête sa roue que si le barrage est fermé', () => {
    for (const voie of Object.keys(VOIES) as VoieNuit[]) {
      const e = partieDeLHorloge(partieDeLaVoie(voie), null)
      expect(e.faits['riviere.voie'], voie).toBe(VOIES[voie])
      expect(viewValue(H, e, ctx, 'roue-de-rechange'), voie).toBe(voie === 'B' ? 'libre' : 'prise')
      expect([e.lieu, e.moment, e.compagnon], voie).toEqual(['village.rue-de-mirabou', 'matin', ctx.compagnon])
    }
  })
})
