// La carte à survoler (src/survol.ts) : le passage du repère d'un décor à celui de l'île, et le calcul des raccords.
import { describe, expect, it } from 'vitest'
import RUE from '../scene/rue.decor.json'
import VILLAGE from '../scene/village.json'
import { DECORS, EN_PLUS, parId, RUE_DANS_PLACE, surIle } from './survol-lieux'
import { memesObjets, sortiesVues, vent, vus } from './survol-raccords'
import { BATIMENTS, CHEMINS, LIEUX, PAVES, PORTE_GROTTES, RUISSEAUX, TERRIER, TOUR_HORLOGE, TUNNEL } from './ile-plan'
import { auPort, distLigne } from './ile-relief'
import { BOITE } from './souhaits-place'
import { entrees } from './survol-raccords'
import { litRuisseau, NICHE, RUISSEAU } from './grottes-relief'
import { RUISSEAU_JARDIN } from './ile-relief'
import { TRACE } from './ruisseau'
import { CARREFOURS, MONTEE, PONT, SENTIER } from './sentier-place'
import SENTIER_LIEU from '../scene/sentier.lieu.json'

describe('la carte à survoler', () => {
  it('pose la rue là où scene/village.json la met', () => {
    const r = VILLAGE.lieux['village.rue-de-mirabou']
    expect(RUE_DANS_PLACE.en).toEqual(r.en)
    expect(RUE_DANS_PLACE.lacet).toBeCloseTo(r.lacet, 3)
  })
  it('tourne comme three : la jetée du ponton (+x) avance vers la mer (+z), le quai regarde la mer', () => {
    const p = parId('ponton'), q = parId('quai')
    expect(surIle(p, [5, 0])[1] - p.en[1]).toBeCloseTo(5)
    expect(surIle(q, [0, -5])[1] - q.en[1]).toBeCloseTo(5)
  })
  it('dit les vents : le nord est vers -z', () => {
    expect(vent([0, -1])).toBe('au nord')
    expect(vent([1, 1])).toBe('au sud-est')
    expect(vent([-1, 0])).toBe("à l'ouest")
  })
  it('la halte voit la Grande Lanterne et l\'observatoire à leur place', () => {
    for (const v of vus().filter((x) => x.decor === 'halte')) expect(v.grave, v.quoi).toBe(false)
  })
  it('l\'alpage voit la Grande Lanterne et l\'observatoire exactement là où ils sont', () => {
    const l = vus().filter((x) => x.decor === 'alpage')
    expect(l.length).toBe(2)
    for (const v of l) expect(Math.hypot(v.montre[0] - v.vrai[0], v.montre[1] - v.vrai[1]), v.quoi).toBeLessThan(0.1)
  })
  it('le quai et le ponton voient le phare à sa place', () => {
    const l = vus().filter((x) => x.quoi === 'le phare')
    expect(l.map((x) => x.decor).sort()).toEqual(['ponton', 'quai'])
    for (const v of l) expect(v.grave, v.decor).toBe(false)
  })
  it('le quai de bois vu du ponton est celui du quai : mêmes objets, mêmes places sur l\'île', () => {
    const poses = (id: string, o: string) => entrees(parId(id).fichiers).filter((e) => e.objet === o && !(e as { scene?: string }).scene).map((e) => [...surIle(parId(id), e.en!), (e.lacet ?? 0) + parId(id).lacet])
    const bois = entrees(parId('ponton').fichiers).filter((e) => e.en && e.en[1] > 4.2 && e.en[0] < -1.2 && e.objet !== 'quai_nuage')
    expect(bois.map((e) => e.objet)).toContain('quai_bout')
    for (const e of bois) {
      const [x, z] = surIle(parId('ponton'), e.en!), l = (e.lacet ?? 0) + parId('ponton').lacet
      const ecart = Math.min(...poses('quai', e.objet).map(([a, b, c]) => Math.hypot(a - x, b - z) + Math.abs(Math.sin((c - l) / 2))))
      expect(ecart, e.objet).toBeLessThan(0.05)
    }
  })
  it('la montée du sommet : le pont de pierre est là où le sentier croise le torrent, les carrefours là où le lieu les met', () => {
    const e = entrees(parId('sentier').fichiers).find((x) => x.objet === 'sentier_pont')!
    const [x, z] = surIle(parId('sentier'), e.en!)
    expect([x, z]).toEqual(PONT.en)
    expect(distLigne(x, z, CHEMINS.sommet)).toBeLessThan(0.1)
    expect(distLigne(x, z, RUISSEAUX.alpage)).toBeLessThan(0.3)
    for (const [k, i] of Object.entries(CARREFOURS)) expect(SENTIER_LIEU.carrefours[k as keyof typeof CARREFOURS].en, k).toEqual([MONTEE[i][0] - SENTIER.en[0], MONTEE[i][1] - SENTIER.en[1]])
    const [l] = vus().filter((v) => v.decor === 'sentier')
    expect(Math.hypot(l.montre[0] - l.vrai[0], l.montre[1] - l.vrai[1])).toBeLessThan(0.1)
  })
  it('la boîte à souhaits est là où le jeu la pose', () => {
    const [b] = EN_PLUS.place
    expect([...b.en!, b.lacet]).toEqual(BOITE)
  })
  it('chaque lieu a des sorties ou des objets lus dans les fichiers, et des distances vraies', () => {
    expect(sortiesVues().length).toBeGreaterThan(20)
    for (const o of memesObjets(BATIMENTS)) expect(Number.isFinite(o.ecart)).toBe(true)
    expect(new Set(DECORS.map((d) => d.id)).size).toBe(DECORS.length)
  })
  it('la gare, les quais et la voie du bout de la rue sont ceux du petit train', () => {
    const poses = (id: string, o: string) => entrees(parId(id).fichiers).filter((e) => e.objet === o).map((e) => surIle(parId(id), e.en!))
    for (const o of ['train_gare', 'gare_tour', 'train_quai', 'voie_ferree']) {
      const vraies = poses('train', o)
      const rue = (RUE.decor as { objet: string; en: [number, number] }[]).filter((e) => e.objet === o).map((e) => surIle(parId('rue'), e.en))          // le fichier : la carte ne les montre pas deux fois
      expect(rue.length, o).toBeGreaterThan(0)
      for (const p of rue) expect(Math.min(...vraies.map((v) => Math.hypot(v[0] - p[0], v[1] - p[1]))), `${o} ${p}`).toBeLessThan(0.05)
    }
  })
  it('la tour de l\'horloge du plan est celle de la page du train', () => {
    const [x, z] = entrees(parId('train').fichiers).find((e) => e.objet === 'gare_tour')!.en!
    expect([x, z]).toEqual(TOUR_HORLOGE)
  })
  it('aucun chemin ne finit dans l\'herbe : chaque bout touche un autre chemin, un lieu ou un bâtiment', () => {
    for (const [nom, l] of Object.entries(CHEMINS)) for (const [x, z] of [l[0], l[l.length - 1]]) {
      if (auPort(x, z) === 1) continue
      const autres = Object.entries(CHEMINS).filter(([n]) => n !== nom).map(([, a]) => distLigne(x, z, a) - 0.4)
      const lieux = [...Object.values(LIEUX).map((v) => v.en), ...BATIMENTS.map((b) => b.en)].map(([a, b]) => Math.hypot(a - x, b - z) - 5)
      const places = PAVES.map(([a, b, r]) => Math.hypot(a - x, b - z) - r - 1)
      const passerelle = distLigne(x, z, [[-6, -19], [2, -19]]) - 1          // sur le barrage des castors, d'une rive à l'autre
      expect(Math.min(...autres, ...lieux, ...places, passerelle), `${nom} [${x}, ${z}]`).toBeLessThan(0)
    }
  })
  it('la rue du plan passe entre les deux rangées de maisons du décor', () => {
    const d = parId('rue'), maisons = entrees(d.fichiers).filter((e) => /maison/.test(e.objet) && e.en).map((e) => surIle(d, e.en!))
    for (const [x, z] of maisons) expect(distLigne(x, z, CHEMINS.rue)).toBeGreaterThan(1.9)
  })
  it('le ruisseau du jardin sort au pied des rochers des grottes, descend toujours, et passe au jardin', () => {
    const g = parId('grottes'), j = parId('jardin')
    const [x, z] = surIle(g, RUISSEAU[0])
    expect(Math.hypot(x - TRACE[0][0], z - TRACE[0][1])).toBeLessThan(0.05)
    expect(distLigne(...surIle(j, [3.7, 0.8]), TRACE.map(([a, b]) => [a, b]))).toBeLessThan(0.5)
    for (const fil of [RUISSEAU_JARDIN.fil(0.5), litRuisseau().fil(0.5)]) for (let i = 1; i < fil.length; i++) expect(fil[i].y).toBeLessThan(fil[i - 1].y + 0.05)
    for (let i = 1; i < TRACE.length; i++) expect(TRACE[i][3]).toBeLessThan(TRACE[i - 1][3])
  })
  it('le tunnel de Mamie Bérénice part de la poste, arrive par l\'est du terrier et finit à la porte de la galerie des grottes', () => {
    expect(Math.hypot(TUNNEL[0][0] - LIEUX.poste.en[0], TUNNEL[0][1] - LIEUX.poste.en[1])).toBeLessThan(3)
    // la galerie prolonge le décor de l'entrée : son origine est 4,7 m derrière celle des grottes
    const g = parId('grottes').en
    expect(PORTE_GROTTES[1]).toBeCloseTo(g[1] - 4.7 + NICHE.z, 1)
    expect(Math.sign(PORTE_GROTTES[0] - g[0])).toBe(NICHE.cote)
    const k = TUNNEL.indexOf(TERRIER)
    expect(TUNNEL[k + 1]).toBe(PORTE_GROTTES)
    expect(TUNNEL[k - 1][0]).toBeGreaterThan(TERRIER[0])
    expect(PORTE_GROTTES[0]).toBeLessThan(TERRIER[0])
  })
})
