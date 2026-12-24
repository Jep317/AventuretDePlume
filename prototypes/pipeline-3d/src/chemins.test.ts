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

test('une clôture ne se passe que par son portillon, dans les deux sens ; un trajet qui ne la coupe pas ne change pas', async () => {
  const { jalonner, parLesPortillons } = await import('./navigation')
  const { Vector3 } = await import('three')
  const { default: rue } = await import('../scene/rue.lieu.json')
  const clotures = rue.clotures as unknown as Parameters<typeof parLesPortillons>[1], v = (x: number, z: number) => new Vector3(x, 0, z)
  for (const pts of [[v(0.8, -2.6), v(-3, 0.5)], [v(0.8, -2.6), v(0.8, -0.7), v(4.7, -0.7)], [v(-1.5, 0), v(1, -3)]]) {
    const t = parLesPortillons(jalonner(pts), clotures)
    let passe = 0
    for (let i = 1; i < t.length; i++) if ((t[i].z + 2.2) * (t[i - 1].z + 2.2) < 0) { passe++; expect(Math.abs(t[i].x)).toBeLessThan(0.2) }
    expect(passe).toBe(1)
    expect(t[0].distanceTo(pts[0]) + t.at(-1)!.distanceTo(pts.at(-1)!)).toBeLessThan(1e-6)
  }
  const libre = jalonner([v(-4, 0), v(3, 0)])
  expect(parLesPortillons(libre, clotures)).toBe(libre)
})

test('chaque chemin des fichiers de lieu dit où il mène, sauf là où le décor l’écrit ou l’enfant doit le lire', async () => {
  const { nomDuChemin } = await import('./chemins-noms')
  const { CHEMINS } = await import('./chemins-dits.textes')
  const lieux = Object.values(import.meta.glob('../scene/*.lieu.json', { eager: true, import: 'default' })) as import('./navigation').DeclLieu[]
  const tous = [...lieux.flatMap((l) => l.touchables.filter((t) => t.vers && estChemin(t)).map((t) => [l.lieu, t.vers])), ...Object.entries(CHEMINS).flatMap(([l, c]) => Object.keys(c).map((v) => [l, v]))]
  const sans = [...new Set(tous.filter(([l, v]) => !nomDuChemin(l, v)).map((x) => x.join(' > ')))].filter((x) => !x.startsWith('village.place > '))
  expect(sans.sort()).toEqual(['riviere.rive-est > montagne.observatoire'])
  expect(tous.filter(([l, v]) => l === 'village.place' && nomDuChemin(l, v))).toEqual([])
  for (const [l, v] of tous) if (l === 'riviere.rive-est') expect(nomDuChemin(l, v) ?? '').not.toMatch(/for[êe]t|alpage|montagne|observatoire/i)
})

test('la flèche suit le chemin là où est le rond, pas sa fin lointaine', async () => {
  const { sensDuChemin } = await import('./navigation')
  const { Vector3 } = await import('three')
  const { default: foret } = await import('../scene/murmures.lieu.json')
  const t = foret.touchables.find((x) => x.vers === 'montagne.alpage')!
  expect(sensDuChemin(t.chemin as [number, number][], new Vector3(...(t.zones![0].centre as [number, number, number])))!.x).toBeGreaterThan(0)
})
