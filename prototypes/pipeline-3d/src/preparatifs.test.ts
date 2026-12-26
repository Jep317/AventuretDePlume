// Les préparatifs de la fête (lot JF1) : chaque fête possible part bien de la poste et arrive sur la place.
import { describe, expect, it } from 'vitest'
import { CARTONS, composerFete } from '../../../src/adventure/histoire/fete'
import { waiting } from '../../../src/adventure/noyau/actions'
import { motImpose, motsPossibles } from './ecrire'
import { aLaPlace, contexte, depuisLAdresse, H, partieDesPreparatifs, poserLEssai } from './preparatifs-partie'
import { PHRASES_PREPARATIFS } from './preparatifs.textes'

const ctx = contexte(motsPossibles())
const partie = (adresse: string) => partieDesPreparatifs(poserLEssai(depuisLAdresse(new URLSearchParams(adresse))), ctx)

describe('les préparatifs de la fête', () => {
  it.each([['voie=A', 'charrette'], ['voie=B', 'castors'], ['voie=passe', 'deux-familles'], ['voie=aucune', 'castors']])('%s : %s monte les provisions', (adresse, provisions) => {
    const e = partie(adresse)
    expect(e.lieu).toBe('village.poste')
    expect(composerFete({ faits: e.faits }).decor.provisions).toBe(provisions)
    const place = aLaPlace(e, ctx)
    expect(place.lieu).toBe('village.place')
    for (const c of Object.keys(CARTONS)) expect(place.joues[`carton.${c}`]).toBe(1)
    expect(waiting(H, place, ctx)).not.toBeNull()
  })
  it('sans miroir ni Pépin, la lentille reste : la fête n’est jamais empêchée', () => {
    expect(composerFete({ faits: partie('voie=A&miroir=eclats&pepin=0').faits }).lumieres).toEqual(['lentille'])
  })
  it('un mot imposé par la phrase s’écrit même s’il manque aux dictées ; sinon c’est celui des dictées', () => {
    expect(motImpose('soir').text).toBe('soir')
    expect(motImpose('ballon').id).not.toMatch(/^impose/)
  })
  it('les répliques proposées sont courtes et sans tiret long', () => {
    for (const { texte } of PHRASES_PREPARATIFS) { expect(texte.length).toBeLessThan(90); expect(texte).not.toMatch(/[—–]/) }
  })
})
