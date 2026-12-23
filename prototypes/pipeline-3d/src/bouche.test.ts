import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { BoucheTexte, lireBouche, syllabes } from './bouche'

describe('la bouche mesurée sur le son', () => {
  // 1234 : la taille du fichier ; puis une ouverture tous les trentièmes de seconde.
  it('lit l’ouverture à l’instant du son, un peu en avance, et se ferme après la fin', () => {
    expect(lireBouche('1234:0z0', 1 / 30 - 0.03)).toBeCloseTo(1)
    expect(lireBouche('1234:0z0', 0.5 / 30 - 0.03)).toBeCloseTo(0.5)
    expect(lireBouche('1234:0z0', 5)).toBe(0)
  })
})

describe('la bouche d’un texte sans mesure', () => {
  it('compte les syllabes qu’on entend', () => {
    expect(syllabes('Une lettre !').temps).toHaveLength(2)
    expect(syllabes('Les bateaux').temps).toHaveLength(3)
    expect(syllabes('Le vent').temps).toHaveLength(2)
  })
  it('se ferme aux pauses et après la fin', () => {
    const b = new BoucheTexte('Papa. Papa.', 6.2)     // 4 syllabes et une pause de 2,2 : une syllabe par seconde
    expect(b.a(0.5)).toBeCloseTo(1)
    expect(b.a(3)).toBe(0)
    expect(b.a(4.7)).toBeCloseTo(1)
    expect(b.a(9)).toBe(0)
  })
  it('se recale au mot que le navigateur dit', () => {
    const b = new BoucheTexte('Papa. Papa.', 6.2)
    b.mot(6, 1)
    expect(b.a(1.5)).toBeCloseTo(1)
  })
})

describe('les voix du lien ★', () => {
  const racine = join(__dirname, '../apercus/prologue/voix')
  const dossiers = [racine, ...readdirSync(racine, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => join(racine, d.name))]
  it('ont toutes leur bouche mesurée (sinon : python3 outils/voix/bouches.py)', () => {
    const manque: string[] = []
    for (const d of dossiers) {
      const lire = (f: string) => JSON.parse(readFileSync(join(d, f), 'utf8'))
      const sons = lire('index.json') as Record<string, { fichier: string }>, bouches = lire('bouches.json') as Record<string, string>
      for (const [cle, { fichier }] of Object.entries(sons)) {
        const f = join(d, fichier)
        if (existsSync(f) && bouches[cle]?.split(':')[0] !== String(statSync(f).size)) manque.push(f)
      }
    }
    expect(manque).toEqual([])
  })
})
