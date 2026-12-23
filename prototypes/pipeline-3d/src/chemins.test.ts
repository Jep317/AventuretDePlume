import { expect, test } from 'vitest'
import { estChemin } from './navigation'

test('seuls les chemins ont un rond doré, jamais une lettre, une boîte ou un défi', () => {
  for (const vers of ['village.place', 'port.bout-du-quai', 'aller:riviere.grenier', 'chemin:est', 'train']) expect(estChemin({ vers }), vers).toBe(true)
  for (const vers of ['lire:l3', 'case:livrer.l3:l3', 'jouer:lettre-du-tilleul', 'jouer:trouver.l5:banc', 'annexe:album', 'bras:alpage', 'option:dormir', 'dormir', 'choix', 'attendre:soir', 'papier-bleu', 'gisele']) expect(estChemin({ vers }), vers).toBe(false)
  expect(estChemin({ vers: 'passerelle', repere: true })).toBe(true)
})

test('Plume dit les chemins ouverts, une seule fois à l’arrivée ; un seul chemin ne se dit qu’en relance', async () => {
  const { direLesChemins } = await import('./chemins-dits')
  const dit: string[] = [], ronds: (string | null)[] = []
  const h = (lieu: string, ouverts: string[]) => ({ lieu, ouverts: () => ouverts, parler: (v: string | null) => void ronds.push(v), dire: async (_: string, t: string) => void dit.push(t) })
  await direLesChemins(h('port.quai', ['village.place', 'port.ponton', 'lire:x']))
  expect(dit).toHaveLength(3)
  expect(ronds.filter(Boolean)).toEqual(['village.place', 'port.ponton'])
  await direLesChemins(h('port.quai', ['village.place', 'port.ponton']))
  expect(dit).toHaveLength(3)
  await direLesChemins(h('port.ponton', ['port.quai']))
  expect(dit).toHaveLength(3)
  await direLesChemins(h('port.ponton', ['port.quai']), true)
  expect(dit).toHaveLength(4)
})

test('à la halte, aucun mot des bras du poteau n’est dit : c’est ce que l’enfant lit', async () => {
  const { CHEMINS } = await import('./chemins-dits.textes')
  for (const d of Object.values(CHEMINS['riviere.rive-est'])) expect(d.texte).not.toMatch(/for[êe]t|alpage|montagne|observatoire/i)
})
