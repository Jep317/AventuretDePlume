// Le pont en promenade : la voie de l'enfant est faite, et ce qui reste à faire autour du moulin est ouvert.
import { expect, it } from 'vitest'
import { listActions, play } from '../../../src/adventure/noyau/actions'
import { upToTranche } from '../../../src/adventure/noyau/tranche'
import { AVENTURE } from '../../../src/adventure/histoire'
import type { Contexte } from '../../../src/adventure/noyau/types'
import { partieDePromenade } from './pont-promenade'
import { auPont } from './rive-est-depart'

const H = upToTranche(AVENTURE, 3), c: Contexte = { compagnon: 'owl', portes: [], outils: [] }
const decouvert = auPont(H, c)
for (const voie of ['augustin', 'firmin', 'partagee', 'aucune']) it(`voie ${voie} : le radeau et les grottes sont ouverts, le radeau fini ramène au moulin`, () => {
  const e = partieDePromenade(H, c, decouvert, voie)
  expect([e.lieu, e.enCours, e.faits['riviere.voie']]).toEqual(['riviere.rive-ouest', null, voie])
  expect(e.faits['pont.etat'] === 'repare').toBe(voie === 'augustin' || voie === 'partagee')
  const vers = (x: typeof e) => listActions(H, x, c).flatMap((a) => (a.type === 'aller' ? [a.vers] : []))
  expect(vers(e)).toEqual(expect.arrayContaining(['riviere.grenier', 'riviere.berge-aux-saules', 'grottes.entree', 'village.place']))
  expect(vers(play(H, e, c, { type: 'aller', vers: 'riviere.berge-aux-saules' }))).toContain('riviere.rive-ouest')
})
