import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { AVENTURE } from '../../../src/adventure/histoire'
import { mayBeSpoken } from '../../../src/adventure/noyau/voix'
import { DEJA_LUES, peutSeDire } from './permis'

/** Écrits dans le décor, à lire par l'enfant : la voix a raison de les refuser. */
const A_LIRE = ['Ton pain est doux comme la lune. Je pense à toi.', 'Je dors le jour. Réveille-moi à 7 heures du soir.',
  // Le brouillon de Mamie Bérénice, au mur de son terrier : l'enfant le lit.
  'Viens à Mirabou. On a besoin de toi.',
  // Le catalogue des colis, au guichet de la gare ; la règle gravée sous la Grande Lanterne.
  'Roue d’horloge, douze dents : 12 gemmes. Le colis arrive par le train de 4 heures.', 'Allume-moi à la première étoile.',
  // Que dit Copeau : une des phrases à lire (la même est dans le mot d'Augustin, la nuit de tempête).
  'Je ne sais pas nager.']

describe('ce que la voix peut dire', () => {
  it('aucune phrase écrite dans une page n’est muette sans qu’on l’ait voulu', () => {
    const muettes: string[] = []
    let vues = 0
    for (const f of readdirSync(import.meta.dirname).filter((x) => x.endsWith('.ts') && !x.endsWith('.test.ts'))) {
      const code = readFileSync(join(import.meta.dirname, f), 'utf8').split('\n').filter((l) => !/^\s*(\/\/|\/?\*)/.test(l)).join('\n')
      for (const [, t] of code.matchAll(/'((?:[^'\\\n]|\\.)*[.!?…])'/g)) {
        vues++
        if (!A_LIRE.includes(t) && !peutSeDire(AVENTURE, t)) muettes.push(`${f} : ${t}`)
      }
    }
    expect(vues).toBeGreaterThan(300)
    expect(muettes).toEqual([])
  })
  it('la liste ne garde que des répliques qui en ont besoin', () => {
    expect([...DEJA_LUES].filter((t) => mayBeSpoken(AVENTURE, t))).toEqual([])
  })
})
