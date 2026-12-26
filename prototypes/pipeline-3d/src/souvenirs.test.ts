import { readFileSync, readdirSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { AVENTURE } from '../../../src/adventure/histoire'
import { indexOf, newGame } from '../../../src/adventure/noyau/etat'
import type { Etat } from '../../../src/adventure/noyau/types'
import type { Stock } from './annexes'
import { partieDeLHorloge } from './horloge-partie'
import { partieDesPreparatifs } from './preparatifs-partie'
import { ctx, filer, partieDeNuit, auDernierGeste, voieDeLaNuit } from './nuit-partie'
import { ARRIVEES, arrivee, depart } from './rive-est-depart'
import { assainir, CLE_SOUVENIRS, memoire, pourLaFete, Souvenirs, TRAVERSEES } from './souvenirs'

const H = AVENTURE
const neuve = newGame(H, 'owl', 7)
const avec = (e: Etat, faits: Etat['faits'], sait: string[] = []): Etat => ({ ...e, faits: { ...e.faits, ...faits }, sait: [...e.sait, ...sait] })
const refuse: Stock = { getItem: () => null, setItem: () => { throw new Error('plein') }, removeItem: () => { throw new Error('non') } }

describe('le souvenir de la partie', () => {
  it('ne sait rien au début', () => {
    const s = new Souvenirs(memoire(), memoire())
    expect([s.voie(), s.bilan('port'), s.chevrette(), s.lumiere(), s.conductrice(), s.mamieAGuide()]).toEqual([null, null, null, null, null, false])
    expect([s.traversees(), s.invites(), s.indices()]).toEqual([[], [], { sus: [], poses: [] }])
  })

  it('garde ce que l’enfant a fait dans chaque tableau, et une autre page le relit', () => {
    const stock = memoire(), s = new Souvenirs(stock, memoire())
    s.retenir(H, neuve, avec(neuve, { 'riviere.voie': 'firmin', 'barrage.crans': 4 }), 'passerelle')
    s.retenir(H, neuve, avec(neuve, { 'mamie.a-guide-plume': true }, ['indice.odeur-de-mure', 'piste.radeau']), 'grottes')
    s.retenir(H, neuve, avec(neuve, { chevrette: 'clochette', 'fete.lumiere': 'rose', 'fete.invite.gisele': true, 'enquete.pose.poeme-bleu': true }))
    const lu = new Souvenirs(stock, memoire())
    expect([lu.voie(), lu.traversees(), lu.mamieAGuide(), lu.chevrette(), lu.lumiere()]).toEqual(['firmin', ['passerelle', 'grottes'], true, 'clochette', 'rose'])
    expect([lu.invites(), lu.indices()]).toEqual([['gisele'], { sus: ['indice.odeur-de-mure'], poses: ['indice.poeme-bleu'] }])
    expect(lu.fait('barrage.crans')).toBe(null)          // pas marqué pour la fête
  })

  it('ne garde pas ce que la page a supposé en fabriquant sa partie', () => {
    const s = new Souvenirs(memoire(), memoire())
    // La nuit : la voie est supposée, les bilans sont joués.
    const debut = partieDeNuit('B'), matin = filer(auDernierGeste('B'))
    s.retenir(H, debut, matin)
    expect(s.voie()).toBe(null)
    for (const l of ['port', 'boulangerie', 'riviere', 'alpage', 'observatoire'] as const) expect(s.bilan(l), l).toBe(matin.faits[`tempete.bilan.${l}`])
    // La rive est : celle qui conduit y est toujours Perle, quoi qu'ait choisi l'enfant.
    for (const a of ARRIVEES) {
      const d = depart(H, ctx, a), t = new Souvenirs(memoire(), memoire())
      expect(arrivee(H, ctx, d).lieu, a).toMatch(/riviere\.rive-est|foret\.lisiere/)
      t.retenir(H, arrivee(H, ctx, d), arrivee(H, ctx, d))
      expect(Object.keys(t.lire().faits), a).toEqual([])
    }
  }, 60000)

  it('un tableau qui ne sait pas n’efface pas ce qu’un autre a laissé', () => {
    const s = new Souvenirs(memoire(), memoire())
    s.retenir(H, neuve, avec(neuve, { 'bateau.conductrice': 'ondine' }), 'crique')
    s.retenir(H, avec(neuve, { 'bateau.conductrice': 'perle' }), neuve)
    expect(s.conductrice()).toBe('ondine')
  })

  it('se repose sur une partie fabriquée, sans ce que les fiches ne connaissent pas', () => {
    const m = memoire(), s = new Souvenirs(m, memoire())
    s.retenir(H, neuve, avec(neuve, { chevrette: 'clochette', 'fete.invite.gisele': true }, ['indice.odeur-de-mure']))
    const brut = JSON.parse(m.getItem(CLE_SOUVENIRS)!)
    m.setItem(CLE_SOUVENIRS, JSON.stringify({ ...brut, faits: { ...brut.faits, 'fait.disparu': true, 'fete.lumiere': 'mauve', 'barrage.crans': 4 } }))
    const e = s.reposer(H, avec(neuve, { chevrette: 'au-sommet', prologue: 'fini' }))
    expect([e.faits.chevrette, e.faits['fete.invite.gisele'], e.faits.prologue, e.faits['fete.lumiere'], 'fait.disparu' in e.faits, e.faits['barrage.crans']]).toEqual(['clochette', true, 'fini', 'aucune', false, neuve.faits['barrage.crans']])
    expect(e.sait).toContain('indice.odeur-de-mure')
    expect(neuve.sait).not.toContain('indice.odeur-de-mure')
  })

  it('ce qui s’est dit le matin d’après la tempête ne se redit pas des jours plus tard, quelle qu’ait été la nuit', () => {
    for (const bilan of ['protege', 'abime']) {
      const s = new Souvenirs(memoire(), memoire()), nuit = Object.fromEntries(['port', 'remise', 'boulangerie', 'riviere', 'alpage', 'observatoire'].map((l) => [`tempete.bilan.${l}`, bilan]))
      s.retenir(H, neuve, avec(neuve, { ...nuit, 'enquete.pose.porte-fermee': true, 'perle.a-conduit-plume': true }))
      for (const e of [s.reposer(H, partieDeLHorloge(null, null)), partieDesPreparatifs((x) => s.reposer(H, x), ctx)]) {
        const redits = H.moments.filter((m) => m.auto && (m.id.startsWith('matin.') || m.id === 'en-route-pour-la-haut') && !e.joues[m.id]).map((m) => m.id)
        expect(redits, bilan).toEqual([])
        expect(e.enCours?.moment ?? '').not.toMatch(/^matin\.|en-route-pour-la-haut/)
      }
    }
  })

  it('une voie jamais choisie devient « aucune » une fois la rivière passée', () => {
    const s = new Souvenirs(memoire(), memoire())
    s.retenir(H, neuve, neuve, 'radeau')
    expect(s.voie()).toBe('aucune')
    // L'adresse passe devant le souvenir ; sans rien, la voie A.
    expect([voieDeLaNuit('B', s.voie()), voieDeLaNuit(null, s.voie()), voieDeLaNuit(null, 'partagee'), voieDeLaNuit(null, null)]).toEqual(['B', 'aucune', 'passe', 'A'])
  })

  it('résiste à un contenu illisible, morceau par morceau', () => {
    for (const t of ['{oups', '3', 'null', '[]', JSON.stringify({ version: 99, faits: { chevrette: 'clochette' } })]) {
      const m = memoire()
      m.setItem(CLE_SOUVENIRS, t)
      expect(new Souvenirs(m, memoire()).lire(), t).toEqual({ version: 1, faits: {}, indices: [], traversees: [] })
    }
    const s = assainir({ version: 1, faits: { chevrette: 'clochette', x: { y: 1 }, 'fete.lumiere': 'verte' }, indices: ['indice.a', 4, 'indice.a', 'autre'], traversees: ['pont', 'fusée'] })
    expect(s).toEqual({ version: 1, faits: { chevrette: 'clochette', 'fete.lumiere': 'verte' }, indices: ['indice.a'], traversees: ['pont'] })
    const m = memoire()
    m.setItem(CLE_SOUVENIRS, JSON.stringify(s))
    expect(new Souvenirs(m, memoire()).lumiere()).toBe(null)      // une valeur inconnue vaut « on ne sait pas »
  })

  it('un essai, ou un navigateur qui refuse : la mémoire de la page ouverte, partagée par ses tableaux', () => {
    for (const stock of [null, refuse]) {
      const page = memoire()
      new Souvenirs(stock, page).retenir(H, neuve, avec(neuve, { 'bateau.conductrice': 'ondine' }), 'crique')
      const s = new Souvenirs(stock, page)
      expect(s.conductrice()).toBe('ondine')
      s.effacer()
      expect(s.conductrice()).toBe(null)
    }
  })

  it('une partie d’avant ce registre se complète avec ce que jouer.ts se transmettait', () => {
    const s = new Souvenirs(memoire(), memoire())
    s.completer({ voie: 'aucune', berenice: '1', conduit: '', laHaut: '&alpage=abime&observatoire=protege&pomme=1' })
    expect([s.voie(), s.mamieAGuide(), s.conductrice(), s.bilan('alpage'), s.bilan('observatoire'), s.bilan('port')]).toEqual(['aucune', true, null, 'abime', 'protege', null])
    s.completer({ voie: 'firmin' })
    expect(s.voie()).toBe('aucune')                       // un souvenir déjà là n'est pas remplacé
  })
})

describe('ce qui est gardé pour la fête', () => {
  it('les choix qui comptent sont marqués dans les fiches', () => {
    const faits = indexOf(H).faits
    for (const id of ['riviere.voie', 'pont.solidite', 'bateau.conductrice', 'mamie.a-guide-plume', 'voisins.reconcilies', 'chevrette', 'fete.lumiere', 'fete.invite.gisele', 'enquete.pose.poeme-bleu',
      ...['port', 'boulangerie', 'riviere', 'alpage', 'observatoire'].map((l) => `tempete.bilan.${l}`)]) expect(pourLaFete(faits.get(id)!), id).toBe(true)
    expect([...TRAVERSEES]).toEqual([...ARRIVEES])
  })
  it('chaque tableau de l’histoire l’écrit avant de dire qu’il est fini', () => {
    for (const p of ['arrivee', 'tri', 'tournee', 'pont', 'rive-est', 'nuit', 'montagne', 'grottes-jeu', 'bateau', 'poste-mystere', 'descente', 'horloge']) {
      // Un tableau découpé (tournee-matin.ts, pont-village.ts…) : tous ses fichiers.
      const code = readdirSync(new URL('.', import.meta.url)).filter((f) => f === `${p}.ts` || (f.startsWith(`${p}-`) && /^[\w-]+\.ts$/.test(f)))
        .map((f) => readFileSync(new URL(`./${f}`, import.meta.url), 'utf8')).join('\n')
      // (Les sorties de promenade, train compris, ne gardent rien : src/pont-promenade.ts.)
      const fins = [...code.matchAll(/signalerFin\((?!\{ courrier|\{ vers: '(?:pont|village|halte|halte-a-pied)' \}|\{ vers: gare === 'moulin')/g)].map((m) => code.slice(Math.max(0, m.index - 160), m.index))
      expect(fins.length, p).toBeGreaterThan(0)
      for (const avant of fins) expect(avant, p).toContain('souvenirs.retenir(')
    }
  })
})
