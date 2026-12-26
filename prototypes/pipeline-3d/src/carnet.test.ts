import { describe, expect, it } from 'vitest'
import type { Etat } from '../../../src/adventure/noyau/types'
import { desJoursDAvant, estTrouvaille, ranger, trouvaillesDe } from './carnet'

const etat = (faits: Etat['faits'], sait: string[] = []) => ({ faits, sait }) as unknown as Etat

describe('le carnet de la fête', () => {
  it('chaque journée y range quelque chose, même la plus courte', () => {
    expect(trouvaillesDe('tournee', etat({}))).toEqual(['amis'])
    expect(trouvaillesDe('tournee', etat({ 'rosalie.a-retrouve-sa-recette': true }))).toEqual(['recette', 'amis'])
    expect(trouvaillesDe('nuit', etat({}))).toEqual(['ile'])
    expect(trouvaillesDe('la-haut', etat({ 'fete.lumiere': 'guirlande', 'gisele.promet-le-lait': true, 'fete.invite.gisele': true }, ['indice.poeme-bleu']))).toEqual(['guirlande', 'lait', 'poeme', 'gisele'])
    expect(trouvaillesDe('enquete', etat({ 'rosalie.tarte-offerte': true, 'pepin.rencontre': true }))).toEqual(['tarte', 'pepin'])
  })
  it('ne garde que les journées d’avant : ni la même journée rejouée, ni la fin d’une autre partie', () => {
    expect(desJoursDAvant('tournee', ['recette', 'amis', 'rose'])).toEqual([])
    expect(desJoursDAvant('nuit', ['recette', 'amis', 'ile', 'gisele'])).toEqual(['recette', 'amis'])
    expect(desJoursDAvant('la-haut', ['amis', 'ile', 'poeme'])).toEqual(['amis', 'ile'])
  })
  it('se range case par case, sans doublon ; ce qui est inconnu ne s’y lit pas', () => {
    expect(ranger(['amis', 'gisele', 'recette', 'amis', 'rose'])).toEqual(['rose', 'recette', 'amis', 'gisele'])
    expect(['rose', 'toString', 3, null].filter(estTrouvaille)).toEqual(['rose'])
  })
})
